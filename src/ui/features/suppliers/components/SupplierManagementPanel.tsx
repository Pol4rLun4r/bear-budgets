import { useMemo, useState } from "react";
import { ActionIcon, Alert, Button, Group, Loader, Modal, Stack, Tabs, Text, TextInput, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconPencil, IconPlus, IconTrash, IconTruckDelivery } from "@tabler/icons-react";
import SettingsSectionHeader from "@/features/settings/components/SettingsSectionHeader";
import SettingsGroup from "@/features/settings/components/SettingsGroup";
import { getSettingsCategory } from "@/features/settings/settings.data";
import classes from "@/features/settings/Settings.module.css";
import { useDeleteSupplierMutation, useGetSuppliersQuery } from "../store/suppliers.api";
import SupplierImportModal from "./SupplierImportModal";
import SupplierFormModal from "./SupplierFormModal";

const errorMessage = (error: unknown) =>
    error && typeof error === "object" && "error" in error && typeof error.error === "string"
        ? error.error
        : error instanceof Error ? error.message : "Tente novamente.";

const SupplierManagementPanel = () => {
    const [query, setQuery] = useState("");
    const [formOpened, setFormOpened] = useState(false);
    const [importOpened, setImportOpened] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const [deletingSupplier, setDeletingSupplier] = useState<Supplier | null>(null);
    const { data: suppliers = [], error: loadError, isLoading, refetch } = useGetSuppliersQuery();
    const [deleteSupplier, { isLoading: isDeleting }] = useDeleteSupplierMutation();

    const exportSuppliers = () => {
        const transfer = {
            format: "bear-budgets-suppliers",
            version: 1,
            exportedAt: new Date().toISOString(),
            suppliers: suppliers.map(({ name, notes, fields }) => ({
                name,
                notes,
                fields: fields.map(({ name: fieldName, value }) => ({
                    name: fieldName,
                    value,
                })),
            })),
        };
        const blob = new Blob([JSON.stringify(transfer, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `fornecedores-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
        notifications.show({
            color: "green",
            title: "Arquivo de fornecedores criado",
            message: "O arquivo JSON contém os nomes, as observações e os campos extras.",
        });
    };

    const filteredSuppliers = useMemo(() => {
        const normalized = query.trim().toLocaleLowerCase();
        if (!normalized) return suppliers;
        return suppliers.filter((supplier) => supplier.name.toLocaleLowerCase().includes(normalized));
    }, [query, suppliers]);

    const confirmDelete = async () => {
        if (!deletingSupplier) return;
        try {
            await deleteSupplier({
                id: deletingSupplier.id,
                expectedOrderCount: deletingSupplier.order_count,
            }).unwrap();
            notifications.show({
                color: "green",
                title: "Fornecedor removido",
                message: "O fornecedor foi removido.",
            });
            setDeletingSupplier(null);
        } catch (error) {
            notifications.show({
                color: "red",
                title: "Não foi possível remover o fornecedor",
                message: errorMessage(error),
            });
            await refetch();
            setDeletingSupplier(null);
        }
    };

    return (
        <Tabs.Panel value="suppliers" className={classes.panel}>
            <Stack gap="lg">
                <SettingsSectionHeader category={getSettingsCategory("suppliers")} />

                <SettingsGroup
                    title="Fornecedores"
                    description="Pesquise e mantenha os fornecedores usados nos pedidos. Compartilhe nomes, observações e campos extras por JSON, sem incluir pedidos."
                    icon={<IconTruckDelivery size={18} stroke={1.6} />}
                >
                    <Stack gap="sm">
                        <Group justify="space-between" align="flex-end" wrap="wrap">
                            <TextInput
                                aria-label="Pesquisar fornecedores"
                                placeholder="Pesquisar fornecedor"
                                value={query}
                                style={{ flex: "1 1 16rem" }}
                                onChange={(event) => setQuery(event.currentTarget.value)}
                            />
                            <Group gap="xs" wrap="wrap">
                                <Button
                                    variant="light"
                                    disabled={isLoading || Boolean(loadError) || suppliers.length === 0}
                                    onClick={exportSuppliers}
                                >
                                    Exportar JSON
                                </Button>
                                <Button
                                    variant="light"
                                    disabled={isLoading || Boolean(loadError)}
                                    onClick={() => setImportOpened(true)}
                                >
                                    Importar JSON
                                </Button>
                                <Button
                                    leftSection={<IconPlus size={16} />}
                                    onClick={() => {
                                        setEditingSupplier(null);
                                        setFormOpened(true);
                                    }}
                                >
                                    Adicionar fornecedor
                                </Button>
                            </Group>
                        </Group>

                        {isLoading ? (
                            <Group gap="xs"><Loader size="sm" /><Text size="sm" c="dimmed">Carregando fornecedores…</Text></Group>
                        ) : loadError ? (
                            <Alert color="red" icon={<IconAlertCircle size={16} />}>
                                Não foi possível carregar os fornecedores. Reabra as configurações para tentar novamente.
                            </Alert>
                        ) : filteredSuppliers.length === 0 ? (
                            <Text size="sm" c="dimmed">
                                {suppliers.length === 0
                                    ? "Nenhum fornecedor cadastrado."
                                    : "Nenhum fornecedor corresponde à pesquisa."}
                            </Text>
                        ) : filteredSuppliers.map((supplier) => (
                            <Group key={supplier.id} justify="space-between" wrap="nowrap" gap="sm">
                                <Stack gap={2} style={{ minWidth: 0 }}>
                                    <Text size="sm" fw={600} truncate>{supplier.name}</Text>
                                    <Text size="xs" c="dimmed">
                                        {supplier.order_count} {supplier.order_count === 1 ? "pedido associado" : "pedidos associados"}
                                        {supplier.fields.length > 0
                                            ? ` · ${supplier.fields.length} ${supplier.fields.length === 1 ? "campo extra" : "campos extras"}`
                                            : ""}
                                    </Text>
                                </Stack>
                                <Group gap="xs" wrap="nowrap">
                                    <Tooltip label="Editar fornecedor">
                                        <ActionIcon
                                            aria-label={`Editar ${supplier.name}`}
                                            variant="subtle"
                                            onClick={() => {
                                                setEditingSupplier(supplier);
                                                setFormOpened(true);
                                            }}
                                        >
                                            <IconPencil size={16} />
                                        </ActionIcon>
                                    </Tooltip>
                                    <Tooltip label="Excluir fornecedor">
                                        <ActionIcon
                                            aria-label={`Excluir ${supplier.name}`}
                                            variant="subtle"
                                            color="red"
                                            disabled={supplier.order_count > 0}
                                            onClick={() => setDeletingSupplier(supplier)}
                                        >
                                            <IconTrash size={16} />
                                        </ActionIcon>
                                    </Tooltip>
                                </Group>
                            </Group>
                        ))}
                    </Stack>
                </SettingsGroup>
            </Stack>

            <SupplierFormModal
                opened={formOpened}
                supplier={editingSupplier}
                onClose={() => setFormOpened(false)}
            />
            <SupplierImportModal
                opened={importOpened}
                suppliers={suppliers}
                onClose={() => setImportOpened(false)}
            />

            <Modal
                opened={deletingSupplier !== null}
                onClose={() => {
                    if (!isDeleting) setDeletingSupplier(null);
                }}
                title="Excluir fornecedor?"
                centered
            >
                <Stack>
                    <Text size="sm">
                        O fornecedor {deletingSupplier?.name} será excluído. Essa ação não pode ser desfeita.
                    </Text>
                    <Group justify="flex-end">
                        <Button variant="default" disabled={isDeleting} onClick={() => setDeletingSupplier(null)}>
                            Cancelar
                        </Button>
                        <Button color="red" loading={isDeleting} onClick={() => void confirmDelete()}>
                            Excluir
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </Tabs.Panel>
    );
};

export default SupplierManagementPanel;
