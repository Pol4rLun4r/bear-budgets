import { useState } from "react";
import {
    ActionIcon,
    Alert,
    Button,
    Group,
    Loader,
    Modal,
    Stack,
    Tabs,
    Text,
    TextInput,
    Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
    IconAlertCircle,
    IconBuildingStore,
    IconCheck,
    IconPencil,
    IconTrash,
    IconX,
} from "@tabler/icons-react";
import BrandImportModal from "./BrandImportModal";
import {
    useCreateBrandMutation,
    useDeleteBrandMutation,
    useGetBrandsQuery,
    useRenameBrandMutation,
} from "../store/brands.api";
import SettingsSectionHeader from "@/features/settings/components/SettingsSectionHeader";
import SettingsGroup from "@/features/settings/components/SettingsGroup";
import { getSettingsCategory } from "@/features/settings/settings.data";
import classes from "@/features/settings/Settings.module.css";

const errorMessage = (error: unknown) =>
    error && typeof error === "object" && "error" in error && typeof error.error === "string"
        ? error.error
        : error instanceof Error ? error.message : "Tente novamente.";

const BrandManagementPanel = () => {
    const [newName, setNewName] = useState("");
    const [importOpened, setImportOpened] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editingName, setEditingName] = useState("");
    const [deletingBrand, setDeletingBrand] = useState<ItemBrand | null>(null);
    const { data: brands = [], error: loadError, isLoading, refetch } = useGetBrandsQuery();
    const [createBrand, { isLoading: isCreating }] = useCreateBrandMutation();
    const [renameBrand, { isLoading: isRenaming }] = useRenameBrandMutation();
    const [deleteBrand, { isLoading: isDeleting }] = useDeleteBrandMutation();
    const isSaving = isCreating || isRenaming || isDeleting;

    const exportBrands = () => {
        const transfer = {
            format: "bear-budgets-brands",
            version: 1,
            exportedAt: new Date().toISOString(),
            brands: brands.map(({ name }) => ({ name })),
        };
        const blob = new Blob([JSON.stringify(transfer, null, 2)], {
            type: "application/json",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `marcas-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
        notifications.show({
            color: "green",
            title: "Arquivo de marcas criado",
            message: "O arquivo JSON contém os nomes das marcas, sem os itens associados.",
        });
    };

    const addBrand = async () => {
        if (!newName.trim() || isSaving) return;
        try {
            await createBrand(newName).unwrap();
            setNewName("");
            notifications.show({ color: "green", title: "Marca adicionada", message: "A marca já pode ser associada aos itens." });
        } catch (error) {
            notifications.show({ color: "red", title: "Não foi possível adicionar a marca", message: errorMessage(error) });
        }
    };

    const saveBrandName = async (brand: ItemBrand) => {
        if (!editingName.trim() || isSaving) return;
        try {
            await renameBrand({ id: brand.id, name: editingName }).unwrap();
            setEditingId(null);
            notifications.show({ color: "green", title: "Marca renomeada", message: "O novo nome foi salvo." });
        } catch (error) {
            notifications.show({ color: "red", title: "Não foi possível renomear a marca", message: errorMessage(error) });
        }
    };

    const confirmDelete = async () => {
        if (!deletingBrand || isSaving) return;
        try {
            await deleteBrand({
                id: deletingBrand.id,
                expectedItemCount: deletingBrand.item_count,
            }).unwrap();
            notifications.show({
                color: "green",
                title: "Marca removida",
                message: deletingBrand.item_count
                    ? `${deletingBrand.item_count} ${deletingBrand.item_count === 1 ? "item foi desvinculado" : "itens foram desvinculados"} da marca.`
                    : "A marca foi removida.",
            });
            setDeletingBrand(null);
        } catch (error) {
            notifications.show({ color: "red", title: "Não foi possível remover a marca", message: errorMessage(error) });
            void refetch();
            setDeletingBrand(null);
        }
    };

    return (
        <Tabs.Panel value="brands" className={classes.panel}>
            <Stack gap="lg">
                <SettingsSectionHeader category={getSettingsCategory("brands")} />

                <SettingsGroup
                    title="Adicionar marca"
                    description="Cadastre marcas para associá-las às referências dos itens."
                    icon={<IconBuildingStore size={18} stroke={1.6} />}
                >
                        <Group align="flex-end" wrap="wrap">
                            <TextInput
                                label="Nome da marca"
                                placeholder="Ex.: Acme"
                                value={newName}
                                maxLength={80}
                                disabled={isSaving}
                                style={{ flex: "1 1 14rem" }}
                                onChange={(event) => setNewName(event.currentTarget.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter") void addBrand();
                                }}
                            />
                            <Button onClick={() => void addBrand()} loading={isCreating} disabled={!newName.trim() || isSaving}>
                                Adicionar marca
                            </Button>
                        </Group>
                </SettingsGroup>

                <SettingsGroup
                    title="Marcas cadastradas"
                    description="Exporte e compartilhe marcas por JSON. Ao remover uma marca, os itens permanecem cadastrados, mas ficam sem marca."
                    icon={<IconBuildingStore size={18} stroke={1.6} />}
                >
                    <Stack gap="sm">
                        <Group justify="space-between" wrap="wrap">
                            <Text size="sm" c="dimmed">{brands.length} cadastrada(s)</Text>
                            <Group gap="xs">
                                <Button
                                    size="xs"
                                    variant="light"
                                    disabled={isLoading || Boolean(loadError) || brands.length === 0}
                                    onClick={exportBrands}
                                >
                                    Exportar JSON
                                </Button>
                                <Button
                                    size="xs"
                                    variant="light"
                                    disabled={isLoading || Boolean(loadError)}
                                    onClick={() => setImportOpened(true)}
                                >
                                    Importar JSON
                                </Button>
                            </Group>
                        </Group>
                        {isLoading ? (
                            <Group gap="xs"><Loader size="sm" /><Text size="sm" c="dimmed">Carregando marcas…</Text></Group>
                        ) : loadError ? (
                            <Alert color="red" icon={<IconAlertCircle size={16} />}>
                                Não foi possível carregar as marcas. Reabra as configurações para tentar novamente.
                            </Alert>
                        ) : brands.length === 0 ? (
                            <Text size="sm" c="dimmed">Nenhuma marca cadastrada. Adicione uma marca acima para começar.</Text>
                        ) : brands.map((brand) => (
                            <Group key={brand.id} justify="space-between" wrap="nowrap" gap="sm">
                                {editingId === brand.id ? (
                                    <TextInput
                                        aria-label={`Nome da marca ${brand.name}`}
                                        value={editingName}
                                        maxLength={80}
                                        disabled={isSaving}
                                        style={{ flex: 1 }}
                                        onChange={(event) => setEditingName(event.currentTarget.value)}
                                        onKeyDown={(event) => {
                                            if (event.key === "Enter") void saveBrandName(brand);
                                            if (event.key === "Escape") setEditingId(null);
                                        }}
                                    />
                                ) : (
                                    <Text size="sm" style={{ minWidth: 0 }} truncate>
                                        <strong>{brand.name}</strong>
                                        <Text component="span" size="xs" c="dimmed"> · {brand.item_count} {brand.item_count === 1 ? "item" : "itens"}</Text>
                                    </Text>
                                )}
                                <Group gap="xs" wrap="nowrap">
                                    {editingId === brand.id ? (
                                        <>
                                            <Tooltip label="Salvar nome">
                                                <ActionIcon
                                                    aria-label={`Salvar nome de ${brand.name}`}
                                                    variant="subtle"
                                                    color="green"
                                                    disabled={!editingName.trim() || isSaving}
                                                    loading={isRenaming}
                                                    onClick={() => void saveBrandName(brand)}
                                                >
                                                    <IconCheck size={16} />
                                                </ActionIcon>
                                            </Tooltip>
                                            <ActionIcon aria-label="Cancelar edição" variant="subtle" disabled={isSaving} onClick={() => setEditingId(null)}>
                                                <IconX size={16} />
                                            </ActionIcon>
                                        </>
                                    ) : (
                                        <>
                                            <ActionIcon
                                                aria-label={`Renomear ${brand.name}`}
                                                variant="subtle"
                                                disabled={isSaving}
                                                onClick={() => {
                                                    setEditingId(brand.id);
                                                    setEditingName(brand.name);
                                                }}
                                            >
                                                <IconPencil size={16} />
                                            </ActionIcon>
                                            <ActionIcon
                                                aria-label={`Remover ${brand.name}`}
                                                variant="subtle"
                                                color="red"
                                                disabled={isSaving}
                                                onClick={() => setDeletingBrand(brand)}
                                            >
                                                <IconTrash size={16} />
                                            </ActionIcon>
                                        </>
                                    )}
                                </Group>
                            </Group>
                        ))}
                    </Stack>
                </SettingsGroup>
            </Stack>

            <BrandImportModal
                opened={importOpened}
                brands={brands}
                onClose={() => setImportOpened(false)}
            />

            <Modal
                opened={deletingBrand !== null}
                onClose={() => {
                    if (!isDeleting) setDeletingBrand(null);
                }}
                title="Remover marca?"
                centered
            >
                <Stack>
                    <Text>
                        {deletingBrand?.item_count
                            ? `A marca “${deletingBrand.name}” está associada a ${deletingBrand.item_count} ${deletingBrand.item_count === 1 ? "item" : "itens"}. Ao removê-la, esses itens continuarão cadastrados, mas ficarão sem marca.`
                            : `A marca “${deletingBrand?.name}” não está associada a nenhum item.`}
                    </Text>
                    <Text fw={600}>Tem certeza de que deseja remover esta marca?</Text>
                    <Group justify="flex-end">
                        <Button variant="default" disabled={isDeleting} onClick={() => setDeletingBrand(null)}>Cancelar</Button>
                        <Button color="red" loading={isDeleting} leftSection={<IconTrash size={16} />} onClick={() => void confirmDelete()}>
                            Remover marca
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </Tabs.Panel>
    );
};

export default BrandManagementPanel;
