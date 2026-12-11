import { useState } from "react";
import {
    Alert,
    Button,
    FileInput,
    Group,
    Modal,
    Paper,
    Radio,
    ScrollArea,
    Stack,
    Text,
    TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertCircle, IconInfoCircle } from "@tabler/icons-react";
import {
    findSimilarSupplier,
    parseSupplierTransfer,
    supplierNameAlreadyExists,
    type SimilarSupplier,
    type SupplierTransferRecord,
} from "../supplierTransfer";
import {
    useCreateSupplierMutation,
    useUpdateSupplierMutation,
} from "../store/suppliers.api";

type ImportChoice = "replace" | "create" | "ignore";

type SupplierImportItem = {
    record: SupplierTransferRecord;
    match: SimilarSupplier | null;
    choice: ImportChoice | null;
    name: string;
    completed: boolean;
    error: string | null;
};

interface SupplierImportModalProps {
    opened: boolean;
    suppliers: Supplier[];
    onClose: () => void;
}

const errorMessage = (error: unknown) =>
    error && typeof error === "object" && "error" in error && typeof error.error === "string"
        ? error.error
        : error instanceof Error ? error.message : "Tente novamente.";

const SupplierImportModal = ({
    opened,
    suppliers,
    onClose,
}: SupplierImportModalProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [items, setItems] = useState<SupplierImportItem[]>([]);
    const [fileError, setFileError] = useState<string | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [createSupplier] = useCreateSupplierMutation();
    const [updateSupplier] = useUpdateSupplierMutation();

    const close = () => {
        setFile(null);
        setItems([]);
        setFileError(null);
        onClose();
    };

    const handleFileChange = async (selectedFile: File | null) => {
        setFile(selectedFile);
        setItems([]);
        setFileError(null);
        if (!selectedFile) return;

        try {
            const records = parseSupplierTransfer(await selectedFile.text());
            setItems(records.map((record) => {
                const match = findSimilarSupplier(record.name, suppliers);
                return {
                    record,
                    match,
                    choice: match ? null : "create",
                    name: record.name,
                    completed: false,
                    error: null,
                };
            }));
        } catch (error) {
            setFileError(errorMessage(error));
        }
    };

    const updateItem = (index: number, update: Partial<SupplierImportItem>) => {
        setItems((current) => current.map((item, itemIndex) =>
            itemIndex === index
                ? { ...item, ...update, completed: false, error: null }
                : item
        ));
    };

    const applyBulkChoice = (choice: ImportChoice) => {
        setItems((current) => current.map((item) => {
            if (item.completed || (choice === "replace" && !item.match)) return item;
            return { ...item, choice, completed: false, error: null };
        }));
    };

    const unresolvedMatches = items.some((item) => item.match && !item.choice);
    const readyToImport = items.filter((item) => !item.completed && item.choice !== null).length;
    const duplicateCreateName = items.some((item) =>
        !item.completed
        && item.choice === "create"
        && supplierNameAlreadyExists(item.name, suppliers)
    );

    const handleImport = async () => {
        if (unresolvedMatches || duplicateCreateName || readyToImport === 0) return;
        setIsImporting(true);

        let importedCount = 0;
        let ignoredCount = 0;
        let failedCount = 0;

        for (const [index, item] of items.entries()) {
            if (item.completed || item.choice === null) continue;
            if (item.choice === "ignore") {
                setItems((current) => current.map((entry, itemIndex) =>
                    itemIndex === index ? { ...entry, completed: true, error: null } : entry
                ));
                ignoredCount += 1;
                continue;
            }

            try {
                if (item.choice === "replace" && item.match) {
                    await updateSupplier({
                        id: item.match.supplier.id,
                        name: item.name,
                        notes: item.record.notes,
                        fields: item.record.fields,
                    }).unwrap();
                } else {
                    await createSupplier({
                        name: item.name,
                        notes: item.record.notes,
                        fields: item.record.fields,
                    }).unwrap();
                }

                setItems((current) => current.map((entry, itemIndex) =>
                    itemIndex === index ? { ...entry, completed: true, error: null } : entry
                ));
                importedCount += 1;
            } catch (error) {
                setItems((current) => current.map((entry, itemIndex) =>
                    itemIndex === index
                        ? { ...entry, error: errorMessage(error) }
                        : entry
                ));
                failedCount += 1;
            }
        }

        setIsImporting(false);
        if (failedCount > 0) {
            notifications.show({
                color: "red",
                title: "Importação parcial",
                message: `${importedCount} importado(s), ${ignoredCount} ignorado(s) e ${failedCount} com erro. Corrija os itens indicados e tente novamente.`,
            });
            return;
        }

        notifications.show({
            color: "green",
            title: "Fornecedores importados",
            message: `${importedCount} importado(s) e ${ignoredCount} ignorado(s).`,
        });
        close();
    };

    return (
        <Modal
            opened={opened}
            onClose={close}
            title="Importar fornecedores"
            centered
            size="xl"
            closeOnClickOutside={!isImporting}
            closeOnEscape={!isImporting}
        >
            <Stack gap="md">
                <Text size="sm" c="dimmed">
                    Selecione um arquivo JSON exportado pelo Bear Budgets. Nomes iguais ou
                    parecidos serão destacados para você decidir o que fazer com cada fornecedor.
                </Text>

                <FileInput
                    label="Arquivo JSON"
                    placeholder="Selecione o arquivo de fornecedores"
                    accept="application/json,.json"
                    value={file}
                    disabled={isImporting}
                    onChange={(selectedFile) => void handleFileChange(selectedFile)}
                />

                {fileError && (
                    <Alert color="red" icon={<IconAlertCircle size={18} />}>
                        {fileError}
                    </Alert>
                )}

                {items.length > 0 && (
                    <>
                        <Alert color="blue" icon={<IconInfoCircle size={18} />}>
                            A substituição atualiza o nome, as observações e todos os campos
                            extras do fornecedor existente. Os pedidos vinculados e os dados
                            salvos neles não são alterados.
                        </Alert>

                        <Stack gap="xs" role="group" aria-label="Ações em massa da importação">
                            <Text size="sm" fw={600}>Ações em massa</Text>
                            <Text size="xs" c="dimmed">
                                A substituição se aplica apenas aos fornecedores semelhantes
                                encontrados; as outras linhas mantêm a escolha atual. Itens já
                                importados não serão alterados.
                            </Text>
                            <Group gap="xs" wrap="wrap">
                                <Button
                                    size="xs"
                                    variant="light"
                                    color="orange"
                                    disabled={isImporting || !items.some((item) => item.match && !item.completed)}
                                    onClick={() => applyBulkChoice("replace")}
                                >
                                    Substituir todos os semelhantes
                                </Button>
                                <Button
                                    size="xs"
                                    variant="light"
                                    disabled={isImporting || !items.some((item) => !item.completed)}
                                    onClick={() => applyBulkChoice("create")}
                                >
                                    Criar novos com todos
                                </Button>
                                <Button
                                    size="xs"
                                    variant="default"
                                    disabled={isImporting || !items.some((item) => !item.completed)}
                                    onClick={() => applyBulkChoice("ignore")}
                                >
                                    Ignorar todos
                                </Button>
                            </Group>
                        </Stack>

                        <ScrollArea h={460} type="auto" offsetScrollbars>
                            <Stack gap="sm" pr="sm">
                                {items.map((item, index) => {
                                    const duplicateName = item.choice === "create"
                                        && supplierNameAlreadyExists(item.name, suppliers);
                                    const excludedSupplierId = item.choice === "replace"
                                        ? item.match?.supplier.id
                                        : undefined;
                                    const conflictingName = item.choice === "replace"
                                        && supplierNameAlreadyExists(
                                            item.name,
                                            suppliers,
                                            excludedSupplierId,
                                        );

                                    return (
                                        <Paper key={`${index}-${item.record.name}`} withBorder p="sm" radius="sm">
                                            <Stack gap="xs">
                                                <Group justify="space-between" align="flex-start" wrap="wrap">
                                                    <Stack gap={2}>
                                                        <Text fw={600}>{item.record.name}</Text>
                                                        {item.match && (
                                                            <Text size="xs" c="dimmed">
                                                                Mais parecido: {item.match.supplier.name}
                                                                {" "}({Math.round(item.match.score * 100)}% de similaridade)
                                                            </Text>
                                                        )}
                                                        <Text size="xs" c="dimmed">
                                                            {item.record.fields.length > 0
                                                                ? `${item.record.fields.length} campo(s) extra`
                                                                : "Sem campos extras"}
                                                            {item.record.notes ? ` · ${item.record.notes}` : ""}
                                                        </Text>
                                                    </Stack>
                                                    {item.completed && (
                                                        <Text size="xs" c="teal">
                                                            {item.choice === "ignore" ? "Ignorado" : "Importado"}
                                                        </Text>
                                                    )}
                                                </Group>

                                                <Radio.Group
                                                    label={item.match
                                                        ? "Como deseja resolver?"
                                                        : "O que deseja fazer?"}
                                                    value={item.choice ?? ""}
                                                    onChange={(value) => {
                                                        if (
                                                            value === "replace"
                                                            || value === "create"
                                                            || value === "ignore"
                                                        ) {
                                                            updateItem(index, { choice: value });
                                                        }
                                                    }}
                                                >
                                                    <Group gap="md" mt="xs" wrap="wrap">
                                                        {item.match && (
                                                            <Radio value="replace" label="Substituir existente" />
                                                        )}
                                                        <Radio value="create" label="Criar novo" />
                                                        <Radio value="ignore" label="Ignorar" />
                                                    </Group>
                                                </Radio.Group>

                                                {item.choice && item.choice !== "ignore" && (
                                                    <TextInput
                                                        label="Nome ou apelido"
                                                        value={item.name}
                                                        maxLength={255}
                                                        disabled={isImporting || item.completed}
                                                        error={duplicateName
                                                            ? "Esse nome já existe. Altere-o para criar outro fornecedor."
                                                            : conflictingName
                                                                ? "Esse nome pertence a outro fornecedor. Escolha outro nome."
                                                                : undefined}
                                                        onChange={(event) =>
                                                            updateItem(index, { name: event.currentTarget.value })}
                                                    />
                                                )}

                                                {item.choice === "replace" && item.match && (
                                                    <Alert color="orange" icon={<IconAlertCircle size={16} />}>
                                                        Os dados de “{item.match.supplier.name}” serão substituídos
                                                        pelos dados do arquivo.
                                                    </Alert>
                                                )}

                                                {item.error && (
                                                    <Alert color="red" icon={<IconAlertCircle size={16} />}>
                                                        Não foi possível importar: {item.error}
                                                    </Alert>
                                                )}
                                            </Stack>
                                        </Paper>
                                    );
                                })}
                            </Stack>
                        </ScrollArea>
                    </>
                )}

                <Group justify="space-between">
                    <Button variant="default" disabled={isImporting} onClick={close}>
                        Cancelar
                    </Button>
                    <Button
                        loading={isImporting}
                        disabled={
                            items.length === 0
                            || unresolvedMatches
                            || duplicateCreateName
                            || readyToImport === 0
                        }
                        onClick={() => void handleImport()}
                    >
                        Importar fornecedores
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
};

export default SupplierImportModal;
