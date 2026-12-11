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
    brandNameAlreadyExists,
    findSimilarBrand,
    parseBrandTransfer,
    type BrandTransferRecord,
    type SimilarBrand,
} from "../brandTransfer";
import {
    useCreateBrandMutation,
    useRenameBrandMutation,
} from "../store/brands.api";

type ImportChoice = "replace" | "create" | "ignore";

type BrandImportItem = {
    record: BrandTransferRecord;
    match: SimilarBrand | null;
    choice: ImportChoice | null;
    name: string;
    completed: boolean;
    error: string | null;
};

interface BrandImportModalProps {
    opened: boolean;
    brands: ItemBrand[];
    onClose: () => void;
}

const errorMessage = (error: unknown) =>
    error && typeof error === "object" && "error" in error && typeof error.error === "string"
        ? error.error
        : error instanceof Error ? error.message : "Tente novamente.";

const normalizeBrandName = (name: string) =>
    name.trim().normalize("NFKC").toLowerCase();

const BrandImportModal = ({ opened, brands, onClose }: BrandImportModalProps) => {
    const [file, setFile] = useState<File | null>(null);
    const [items, setItems] = useState<BrandImportItem[]>([]);
    const [fileError, setFileError] = useState<string | null>(null);
    const [isImporting, setIsImporting] = useState(false);
    const [createBrand] = useCreateBrandMutation();
    const [renameBrand] = useRenameBrandMutation();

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
            const records = parseBrandTransfer(await selectedFile.text());
            const matchedBrandIds = new Set<number>();
            setItems(records.map((record) => {
                const candidate = findSimilarBrand(record.name, brands);
                const match = candidate && !matchedBrandIds.has(candidate.brand.id)
                    ? candidate
                    : null;
                if (match) matchedBrandIds.add(match.brand.id);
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

    const updateItem = (index: number, update: Partial<BrandImportItem>) => {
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
    const hasDuplicateNames = items.some((item, index) => {
        if (item.completed || item.choice === "ignore" || !item.choice) return false;
        const conflictingBrandId = item.choice === "replace" ? item.match?.brand.id : undefined;
        const conflictsWithDatabase = brandNameAlreadyExists(
            item.name,
            brands,
            conflictingBrandId,
        );
        if (conflictsWithDatabase) return true;

        const nameKey = normalizeBrandName(item.name);
        return items.some((other, otherIndex) =>
            otherIndex !== index
            && !other.completed
            && other.choice !== "ignore"
            && other.choice !== null
            && normalizeBrandName(other.name) === nameKey
        );
    });

    const handleImport = async () => {
        if (unresolvedMatches || hasDuplicateNames || readyToImport === 0) return;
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
                    await renameBrand({
                        id: item.match.brand.id,
                        name: item.name,
                    }).unwrap();
                } else {
                    await createBrand(item.name).unwrap();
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
                message: `${importedCount} importada(s), ${ignoredCount} ignorada(s) e ${failedCount} com erro. Corrija os itens indicados e tente novamente.`,
            });
            return;
        }

        notifications.show({
            color: "green",
            title: "Marcas importadas",
            message: `${importedCount} importada(s) e ${ignoredCount} ignorada(s).`,
        });
        close();
    };

    return (
        <Modal
            opened={opened}
            onClose={close}
            title="Importar marcas"
            centered
            size="lg"
            closeOnClickOutside={!isImporting}
            closeOnEscape={!isImporting}
        >
            <Stack gap="md">
                <Text size="sm" c="dimmed">
                    Selecione um arquivo JSON exportado pelo Bear Budgets. Marcas com nomes
                    iguais ou parecidos serão destacadas para você escolher como importar.
                </Text>

                <FileInput
                    label="Arquivo JSON"
                    placeholder="Selecione o arquivo de marcas"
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
                            Substituir renomeia a marca existente e preserva as referências dos
                            itens já associadas a ela.
                        </Alert>

                        <Stack gap="xs" role="group" aria-label="Ações em massa da importação">
                            <Text size="sm" fw={600}>Ações em massa</Text>
                            <Text size="xs" c="dimmed">
                                A substituição se aplica apenas às marcas semelhantes encontradas;
                                as outras linhas mantêm a escolha atual. Itens já importados não
                                serão alterados.
                            </Text>
                            <Group gap="xs" wrap="wrap">
                                <Button
                                    size="xs"
                                    variant="light"
                                    color="orange"
                                    disabled={isImporting || !items.some((item) => item.match && !item.completed)}
                                    onClick={() => applyBulkChoice("replace")}
                                >
                                    Substituir todas as semelhantes
                                </Button>
                                <Button
                                    size="xs"
                                    variant="light"
                                    disabled={isImporting || !items.some((item) => !item.completed)}
                                    onClick={() => applyBulkChoice("create")}
                                >
                                    Criar novas com todas
                                </Button>
                                <Button
                                    size="xs"
                                    variant="default"
                                    disabled={isImporting || !items.some((item) => !item.completed)}
                                    onClick={() => applyBulkChoice("ignore")}
                                >
                                    Ignorar todas
                                </Button>
                            </Group>
                        </Stack>

                        <ScrollArea h={420} type="auto" offsetScrollbars>
                            <Stack gap="sm" pr="sm">
                                {items.map((item, index) => {
                                    const duplicateName = item.choice === "create"
                                        && brandNameAlreadyExists(item.name, brands);
                                    const conflictingName = item.choice === "replace"
                                        && brandNameAlreadyExists(
                                            item.name,
                                            brands,
                                            item.match?.brand.id,
                                        );
                                    const repeatedImportName = items.some((other, otherIndex) =>
                                        otherIndex !== index
                                        && !other.completed
                                        && other.choice !== "ignore"
                                        && other.choice !== null
                                        && item.choice !== "ignore"
                                        && item.choice !== null
                                        && normalizeBrandName(other.name) === normalizeBrandName(item.name)
                                    );

                                    return (
                                        <Paper key={`${index}-${item.record.name}`} withBorder p="sm" radius="sm">
                                            <Stack gap="xs">
                                                <Group justify="space-between" align="flex-start" wrap="wrap">
                                                    <Stack gap={2}>
                                                        <Text fw={600}>{item.record.name}</Text>
                                                        {item.match && (
                                                            <Text size="xs" c="dimmed">
                                                                Mais parecida: {item.match.brand.name}
                                                                {" "}({Math.round(item.match.score * 100)}% de similaridade)
                                                            </Text>
                                                        )}
                                                    </Stack>
                                                    {item.completed && (
                                                        <Text size="xs" c="teal">
                                                            {item.choice === "ignore" ? "Ignorada" : "Importada"}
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
                                                        <Radio value="create" label="Criar nova" />
                                                        <Radio value="ignore" label="Ignorar" />
                                                    </Group>
                                                </Radio.Group>

                                                {item.choice && item.choice !== "ignore" && (
                                                    <TextInput
                                                        label="Nome da marca"
                                                        value={item.name}
                                                        maxLength={80}
                                                        disabled={isImporting || item.completed}
                                                        error={duplicateName
                                                            ? "Essa marca já existe. Escolha um nome diferente."
                                                            : conflictingName
                                                                ? "Esse nome pertence a outra marca. Escolha outro nome."
                                                                : repeatedImportName
                                                                    ? "Esse nome está repetido em outra linha da importação."
                                                                    : undefined}
                                                        onChange={(event) =>
                                                            updateItem(index, { name: event.currentTarget.value })}
                                                    />
                                                )}

                                                {item.choice === "replace" && item.match && (
                                                    <Alert color="orange" icon={<IconAlertCircle size={16} />}>
                                                        “{item.match.brand.name}” será renomeada para “{item.name}”.
                                                        Os itens associados continuarão vinculados.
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
                            || hasDuplicateNames
                            || readyToImport === 0
                        }
                        onClick={() => void handleImport()}
                    >
                        Importar marcas
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
};

export default BrandImportModal;
