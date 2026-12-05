// mantine
import {
    ActionIcon,
    Alert,
    Badge,
    Box,
    Button,
    FileButton,
    Group,
    Loader,
    Modal,
    Paper,
    Progress,
    ScrollArea,
    Stack,
    Text,
    TextInput,
    Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useDisclosure } from "@mantine/hooks";

// icons
import {
    IconCheck,
    IconFile,
    IconFileCode2,
    IconFileDescription,
    IconFileMusic,
    IconFileTypeCsv,
    IconFileTypeDocx,
    IconFileTypeJpg,
    IconFileTypePdf,
    IconFileTypePng,
    IconFileTypePpt,
    IconFileTypeTxt,
    IconFileTypeXls,
    IconFileTypeZip,
    IconMovie,
    IconPaperclip,
    IconPencil,
    IconPhoto,
    IconTrash,
    IconUpload,
    IconX,
} from "@tabler/icons-react";

// react
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import type { BudgetFormScope } from "../../store/@rootReducer";
import { selectBudgetQuotation } from "../../store/budgetForm.selectors";
import {
    clearAttachmentProgress,
    setAttachmentCopying,
    setAttachmentItems,
    setAttachmentMutating,
    setAttachmentSnapshot,
    setAttachmentStatus,
    updateAttachmentProgress,
} from "../../store/attachments.slice";

// styles
import classes from "./QuotationAttachments.module.css";

interface QuotationAttachmentsProps {
    scope: BudgetFormScope;
}

type AttachmentItem = QuotationAttachmentDraftItem;

const formatFileSize = (size: number) => {
    if (size === 0) return "0 B";

    const units = ["B", "KB", "MB", "GB"];
    const unitIndex = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
    const value = size / (1024 ** unitIndex);

    return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`;
};

const getFileExtension = (fileName: string) => {
    const compoundExtensions = [".tar.gz", ".tar.xz", ".tar.bz2", ".tar.zst"];
    const lowerName = fileName.toLowerCase();
    const compoundExtension = compoundExtensions.find((extension) => lowerName.endsWith(extension));

    if (compoundExtension) return compoundExtension.slice(1).toUpperCase();

    const lastDotIndex = fileName.lastIndexOf(".");
    if (lastDotIndex <= 0 || lastDotIndex === fileName.length - 1) return "";

    return fileName.slice(lastDotIndex + 1).toUpperCase();
};

const getFileBaseName = (fileName: string) => {
    const compoundExtensions = [".tar.gz", ".tar.xz", ".tar.bz2", ".tar.zst"];
    const lowerName = fileName.toLowerCase();
    const compoundExtension = compoundExtensions.find((extension) => lowerName.endsWith(extension));

    if (compoundExtension) return fileName.slice(0, -compoundExtension.length);

    const lastDotIndex = fileName.lastIndexOf(".");
    if (lastDotIndex <= 0 || lastDotIndex === fileName.length - 1) return fileName;

    return fileName.slice(0, lastDotIndex);
};

const getErrorMessage = (error: unknown) =>
    error instanceof Error ? error.message : "Não foi possível acessar os anexos.";

const toDraftItem = (attachment: QuotationAttachment): AttachmentItem => ({
    ...attachment,
    staged: false,
    removed: false,
});

const getFileIcon = (mimeType: string | null, fileName: string) => {
    const lowerName = fileName.toLowerCase();
    const hasExtension = (extensions: string[]) =>
        extensions.some((extension) => lowerName.endsWith(extension));

    if (hasExtension([".pdf"]) || mimeType === "application/pdf") {
        return <IconFileTypePdf size={22} color="var(--mantine-color-red-6)" />;
    }
    if (hasExtension([".doc", ".docx", ".odt", ".rtf"]) || mimeType?.includes("wordprocessingml")) {
        return <IconFileTypeDocx size={22} color="var(--mantine-color-blue-6)" />;
    }
    if (hasExtension([".xls", ".xlsx", ".ods"]) || mimeType?.includes("spreadsheetml")) {
        return <IconFileTypeXls size={22} color="var(--mantine-color-green-7)" />;
    }
    if (hasExtension([".ppt", ".pptx", ".odp"]) || mimeType?.includes("presentation")) {
        return <IconFileTypePpt size={22} color="var(--mantine-color-orange-6)" />;
    }
    if (hasExtension([".csv"]) || mimeType === "text/csv") {
        return <IconFileTypeCsv size={22} color="var(--mantine-color-teal-6)" />;
    }
    if (hasExtension([".jpg", ".jpeg"])) {
        return <IconFileTypeJpg size={22} color="var(--mantine-color-pink-6)" />;
    }
    if (hasExtension([".png"])) {
        return <IconFileTypePng size={22} color="var(--mantine-color-pink-6)" />;
    }
    if (mimeType?.startsWith("image/")) {
        return <IconPhoto size={22} color="var(--mantine-color-pink-6)" />;
    }
    if (hasExtension([".txt", ".log"]) || mimeType?.startsWith("text/plain")) {
        return <IconFileTypeTxt size={22} color="var(--mantine-color-gray-6)" />;
    }
    if (hasExtension([".zip", ".rar", ".7z", ".tar", ".gz", ".xz", ".bz2", ".zst"])
        || mimeType?.includes("zip")
        || mimeType?.includes("compressed")) {
        return <IconFileTypeZip size={22} color="var(--mantine-color-yellow-7)" />;
    }
    if (mimeType?.startsWith("audio/") || hasExtension([".mp3", ".wav", ".ogg", ".flac", ".m4a"])) {
        return <IconFileMusic size={22} color="var(--mantine-color-violet-6)" />;
    }
    if (mimeType?.startsWith("video/") || hasExtension([".mp4", ".mov", ".avi", ".mkv", ".webm"])) {
        return <IconMovie size={22} color="var(--mantine-color-indigo-6)" />;
    }
    if (hasExtension([".js", ".jsx", ".ts", ".tsx", ".json", ".html", ".css", ".xml", ".sql"])) {
        return <IconFileCode2 size={22} color="var(--mantine-color-cyan-7)" />;
    }
    if (mimeType?.startsWith("text/") || hasExtension([".md", ".yaml", ".yml"])) {
        return <IconFileDescription size={22} color="var(--mantine-color-gray-6)" />;
    }

    return <IconFile size={22} />;
};

const QuotationAttachments = ({ scope }: QuotationAttachmentsProps) => {
    const [opened, { open, close }] = useDisclosure(false);
    const [dragging, setDragging] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState("");
    const [editingError, setEditingError] = useState("");
    const dispatch = useAppDispatch();
    const quotation = useAppSelector((state) => selectBudgetQuotation(state, scope));
    const quotationId = scope === "budget_form_edit" ? quotation.id ?? null : null;
    const attachmentsState = useAppSelector((state) => state.budgetForm.attachments[scope]);
    const initializationPromise = useRef<Promise<void> | null>(null);
    const ensureDraftPromise = useRef<Promise<string> | null>(null);
    const copyInProgress = useRef(false);
    const attachmentsStateRef = useRef(attachmentsState);
    const activeDraftIdRef = useRef(attachmentsState.draftId);
    const [reloadCounter, setReloadCounter] = useState(0);

    const attachmentLabel = useMemo(() => {
        const count = attachmentsState.items.filter((attachment) => !attachment.removed).length;
        return `${count} ${count === 1 ? "anexo" : "anexos"}`;
    }, [attachmentsState.items]);

    useEffect(() => {
        attachmentsStateRef.current = attachmentsState;
    }, [attachmentsState]);

    useEffect(() => {
        activeDraftIdRef.current = attachmentsState.draftId;
    }, [attachmentsState.draftId]);

    useEffect(() => {
        let active = true;
        const current = attachmentsStateRef.current;
        if (current.status === "ready" && current.quotationId === quotationId) return undefined;

        const initialize = async () => {
            dispatch(setAttachmentStatus({ scope, status: "loading" }));
            attachmentsStateRef.current = {
                ...current,
                status: "loading",
                error: null,
            };

            try {
                if (scope === "budget_form_edit" && quotationId === null) {
                    dispatch(setAttachmentStatus({ scope, status: "idle" }));
                    attachmentsStateRef.current = {
                        ...attachmentsStateRef.current,
                        status: "idle",
                        error: null,
                    };
                    return;
                }

                let draftId = current.draftId;
                if (
                    scope === "budget_form_edit"
                    && current.quotationId !== null
                    && current.quotationId !== quotationId
                ) {
                    if (draftId) await window.api.attachments.discardDraft(draftId);
                    draftId = null;
                }

                if (draftId) {
                    const [items, originalItems] = await Promise.all([
                        window.api.attachments.getDraft(draftId),
                        scope === "budget_form_edit" && quotationId !== null
                            ? window.api.attachments.list(quotationId).then((list) => list.map(toDraftItem))
                            : Promise.resolve([]),
                    ]);
                    if (!active) return;
                    activeDraftIdRef.current = draftId;
                    attachmentsStateRef.current = {
                        ...attachmentsStateRef.current,
                        draftId,
                        quotationId,
                        items,
                        originalItems,
                        status: "ready",
                        error: null,
                    };
                    dispatch(setAttachmentSnapshot({
                        scope,
                        draftId,
                        quotationId,
                        items,
                        originalItems,
                    }));
                    return;
                }

                const originalItems = scope === "budget_form_edit" && quotationId !== null
                    ? (await window.api.attachments.list(quotationId)).map(toDraftItem)
                    : [];
                if (!active) return;
                activeDraftIdRef.current = null;
                attachmentsStateRef.current = {
                    ...attachmentsStateRef.current,
                    draftId: null,
                    quotationId,
                    items: originalItems,
                    originalItems,
                    status: "ready",
                    error: null,
                };
                dispatch(setAttachmentSnapshot({
                    scope,
                    draftId: null,
                    quotationId,
                    items: originalItems,
                    originalItems,
                }));
            } catch (error) {
                if (!active) return;
                const message = getErrorMessage(error);
                dispatch(setAttachmentStatus({ scope, status: "error", error: message }));
                attachmentsStateRef.current = {
                    ...attachmentsStateRef.current,
                    status: "error",
                    error: message,
                };
                notifications.show({
                    title: "Não foi possível carregar os anexos",
                    message,
                    color: "red",
                    position: "bottom-right",
                });
            }
        };

        const request = initialize();
        initializationPromise.current = request;
        void request.finally(() => {
            if (initializationPromise.current === request) initializationPromise.current = null;
        });

        return () => {
            active = false;
        };
    }, [dispatch, quotationId, reloadCounter, scope]);

    const ensureDraft = useCallback(async () => {
        if (initializationPromise.current) await initializationPromise.current;
        const current = attachmentsStateRef.current;
        if (current.status !== "ready") {
            throw new Error(current.error ?? "Os anexos ainda não estão prontos.");
        }
        if (current.draftId) return current.draftId;
        if (ensureDraftPromise.current) return ensureDraftPromise.current;
        if (scope === "budget_form_edit" && quotationId === null) {
            throw new Error("Não foi possível identificar o orçamento para editar os anexos.");
        }

        dispatch(setAttachmentStatus({ scope, status: "loading" }));
        const request = (async () => {
            const draft = await window.api.attachments.createDraft(
                scope === "budget_form_create" ? "create" : "edit",
                quotationId ?? undefined,
            );
            const items = await window.api.attachments.getDraft(draft.id);
            activeDraftIdRef.current = draft.id;
            attachmentsStateRef.current = {
                ...attachmentsStateRef.current,
                draftId: draft.id,
                quotationId,
                items,
                status: "ready",
                error: null,
            };
            dispatch(setAttachmentSnapshot({
                scope,
                draftId: draft.id,
                quotationId,
                items,
                originalItems: current.originalItems,
            }));
            return draft.id;
        })();
        ensureDraftPromise.current = request;

        try {
            return await request;
        } catch (error) {
            const message = getErrorMessage(error);
            dispatch(setAttachmentStatus({ scope, status: "error", error: message }));
            attachmentsStateRef.current = {
                ...attachmentsStateRef.current,
                status: "error",
                error: message,
            };
            throw error;
        } finally {
            if (ensureDraftPromise.current === request) ensureDraftPromise.current = null;
        }
    }, [dispatch, quotationId, scope]);

    useEffect(() => window.api.attachments.onCopyProgress((progress) => {
        if (progress.draftId !== activeDraftIdRef.current) return;
        dispatch(updateAttachmentProgress({ scope, progress }));
    }), [dispatch, scope]);

    const addFiles = useCallback(async (files: File[]) => {
        if (files.length === 0) return;
        if (copyInProgress.current || attachmentsStateRef.current.copying) return;
        copyInProgress.current = true;

        try {
            dispatch(setAttachmentCopying({ scope, copying: true }));
            const draftId = await ensureDraft();
            const added = await window.api.attachments.addFiles(draftId, files);
            const items = await window.api.attachments.getDraft(draftId);
            dispatch(setAttachmentItems({ scope, items }));
            dispatch(clearAttachmentProgress({
                scope,
                attachmentIds: added.map((attachment) => attachment.id),
            }));
        } catch (error) {
            const message = getErrorMessage(error);
            dispatch(clearAttachmentProgress({ scope }));
            notifications.show({
                title: "Não foi possível adicionar os arquivos",
                message,
                color: "red",
                position: "bottom-right",
            });
            const draftId = attachmentsStateRef.current.draftId;
            if (draftId) {
                try {
                    const items = await window.api.attachments.getDraft(draftId);
                    dispatch(setAttachmentItems({ scope, items }));
                } catch (refreshError) {
                    notifications.show({
                        title: "Não foi possível atualizar a lista de anexos",
                        message: getErrorMessage(refreshError),
                        color: "red",
                        position: "bottom-right",
                    });
                }
            }
        } finally {
            dispatch(setAttachmentCopying({ scope, copying: false }));
            copyInProgress.current = false;
        }
    }, [dispatch, ensureDraft, scope]);

    useEffect(() => {
        if (!opened) return undefined;

        const handlePaste = (event: ClipboardEvent) => {
            const pastedFiles = Array.from(event.clipboardData?.files ?? []);
            if (pastedFiles.length > 0) {
                event.preventDefault();
                void addFiles(pastedFiles);
            }
        };

        window.addEventListener("paste", handlePaste);
        return () => window.removeEventListener("paste", handlePaste);
    }, [addFiles, opened]);

    const handleOpen = () => {
        open();
    };

    const startEditing = (attachment: AttachmentItem) => {
        setEditingId(attachment.id);
        setEditingName(getFileBaseName(attachment.display_name));
        setEditingError("");
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditingName("");
        setEditingError("");
    };

    const confirmEditing = async (attachment: AttachmentItem) => {
        const baseName = editingName.trim();
        if (!baseName || baseName.endsWith(".") || /[<>:"/\\|?*]/.test(baseName)) {
            setEditingError("Informe um nome válido.");
            return;
        }

        const hasControlCharacter = Array.from(baseName)
            .some((character) => character.charCodeAt(0) < 32);
        if (hasControlCharacter) {
            setEditingError("O nome contém caracteres não permitidos.");
            return;
        }

        dispatch(setAttachmentMutating({ scope, mutating: true }));
        try {
            const draftId = await ensureDraft();
            const result = await window.api.attachments.rename(draftId, attachment.id, baseName);
            const items = attachmentsStateRef.current.items.map((item) =>
                item.id === attachment.id
                    ? { ...item, display_name: result.display_name, removed: false }
                    : item,
            );
            dispatch(setAttachmentItems({ scope, items }));
            cancelEditing();
        } catch (error) {
            setEditingError(getErrorMessage(error));
        } finally {
            dispatch(setAttachmentMutating({ scope, mutating: false }));
        }
    };

    const refreshDraft = async (draftId: string) => {
        const items = await window.api.attachments.getDraft(draftId);
        dispatch(setAttachmentItems({ scope, items }));
    };

    const removeAttachment = async (attachment: AttachmentItem) => {
        dispatch(setAttachmentMutating({ scope, mutating: true }));
        try {
            const draftId = await ensureDraft();
            await window.api.attachments.remove(draftId, attachment.id);
            await refreshDraft(draftId);
            if (editingId === attachment.id) cancelEditing();
        } catch (error) {
            notifications.show({
                title: "Não foi possível remover o anexo",
                message: getErrorMessage(error),
                color: "red",
                position: "bottom-right",
            });
        } finally {
            dispatch(setAttachmentMutating({ scope, mutating: false }));
        }
    };

    const restoreAttachment = async (attachment: AttachmentItem) => {
        dispatch(setAttachmentMutating({ scope, mutating: true }));
        try {
            const draftId = await ensureDraft();
            await window.api.attachments.rename(
                draftId,
                attachment.id,
                getFileBaseName(attachment.display_name),
            );
            await refreshDraft(draftId);
        } catch (error) {
            notifications.show({
                title: "Não foi possível manter o anexo",
                message: getErrorMessage(error),
                color: "red",
                position: "bottom-right",
            });
        } finally {
            dispatch(setAttachmentMutating({ scope, mutating: false }));
        }
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setDragging(false);
        void addFiles(Array.from(event.dataTransfer.files));
    };

    const pendingItems = Object.values(attachmentsState.progress)
        .filter((progress) => !attachmentsState.items.some((item) => item.id === progress.attachmentId))
        .map((progress): AttachmentItem => ({
            id: progress.attachmentId,
            storage_name: "",
            original_name: progress.fileName,
            display_name: progress.fileName,
            mime_type: null,
            size_bytes: progress.totalBytes,
            availability: "available",
            staged: true,
            removed: false,
        }));
    const displayedItems = [...attachmentsState.items, ...pendingItems];
    const unavailableCount = attachmentsState.items.filter(
        (attachment) => attachment.availability !== "available" && !attachment.removed,
    ).length;

    return (
        <>
            <Tooltip label={attachmentLabel}>
                <Button
                    variant="light"
                    radius="lg"
                    size="md"
                    leftSection={<IconPaperclip size={20} />}
                    rightSection={
                        <Badge size="sm" circle variant="filled">
                            {attachmentsState.items.filter((attachment) => !attachment.removed).length}
                        </Badge>
                    }
                    onClick={handleOpen}
                >
                    Anexos
                </Button>
            </Tooltip>

            <Modal
                opened={opened}
                onClose={close}
                title={
                    <Group gap="xs">
                        <IconPaperclip size={21} />
                        <Text fw={700}>Anexos do orçamento</Text>
                        <Badge variant="light">{attachmentLabel}</Badge>
                    </Group>
                }
                size="90%"
                centered
                classNames={{ content: classes.modalContent, body: classes.modalBody }}
            >
                <div className={classes.layout}>
                    <div
                        className={`${classes.dropzone} ${dragging ? classes.dragging : ""}`}
                        onDragEnter={(event) => {
                            event.preventDefault();
                            setDragging(true);
                        }}
                        onDragOver={(event) => event.preventDefault()}
                        onDragLeave={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                                setDragging(false);
                            }
                        }}
                        onDrop={handleDrop}
                    >
                        <Stack align="center" gap="md">
                            <Box className={classes.uploadIcon}>
                                <IconUpload size={44} stroke={1.7} />
                            </Box>
                            <div className={classes.dropzoneText}>
                                <Text fw={700} size="lg">
                                    {dragging ? "Solte os arquivos aqui" : "Adicionar arquivos"}
                                </Text>
                                <Text c="dimmed" size="sm">
                                    Arraste e solte ou use um dos métodos abaixo
                                </Text>
                            </div>
                            <FileButton
                                onChange={(files) => {
                                    if (files) void addFiles(files);
                                }}
                                multiple
                                disabled={
                                    attachmentsState.status !== "ready"
                                    || attachmentsState.copying
                                    || attachmentsState.mutating
                                }
                            >
                                {(props) => (
                                    <Button
                                        {...props}
                                        radius="lg"
                                        leftSection={<IconUpload size={18} />}
                                        disabled={
                                            attachmentsState.status !== "ready"
                                            || attachmentsState.copying
                                            || attachmentsState.mutating
                                        }
                                    >
                                        Selecionar arquivos
                                    </Button>
                                )}
                            </FileButton>
                            <Text c="dimmed" size="xs">
                                Também é possível colar arquivos com Ctrl+V
                            </Text>
                        </Stack>
                    </div>

                    <div className={classes.attachmentsPanel}>
                        <Group justify="space-between" mb="sm">
                            <Text fw={700}>Arquivos adicionados</Text>
                            {attachmentsState.copying && <Text size="xs" c="dimmed">Copiando...</Text>}
                            {attachmentsState.status === "loading" && !attachmentsState.copying && (
                                <Group gap="xs">
                                    <Loader size="xs" />
                                    <Text size="xs" c="dimmed">Carregando...</Text>
                                </Group>
                            )}
                        </Group>

                        {attachmentsState.error && (
                            <Alert color="red" mb="sm" title="Não foi possível carregar os anexos">
                                <Stack gap="xs">
                                    <Text size="sm">{attachmentsState.error}</Text>
                                    <Button
                                        size="xs"
                                        variant="light"
                                        w="fit-content"
                                        onClick={() => setReloadCounter((current) => current + 1)}
                                    >
                                        Tentar novamente
                                    </Button>
                                </Stack>
                            </Alert>
                        )}
                        {unavailableCount > 0 && (
                            <Alert color="orange" mb="sm">
                                {unavailableCount === 1
                                    ? "Um anexo registrado não está disponível no local esperado."
                                    : `${unavailableCount} anexos registrados não estão disponíveis no local esperado.`}
                                {" "}Os registros foram mantidos e serão incluídos no orçamento.
                            </Alert>
                        )}

                        <ScrollArea className={classes.scrollArea} offsetScrollbars>
                            {displayedItems.length === 0 ? (
                                <Paper
                                    withBorder
                                    radius="lg"
                                    className={classes.emptyState}
                                    ta="center"
                                >
                                    <IconFile size={34} stroke={1.5} />
                                    <Text fw={600}>Nenhum anexo ainda</Text>
                                    <Text c="dimmed" size="sm">
                                        Adicione o primeiro arquivo para começar
                                    </Text>
                                </Paper>
                            ) : (
                                <Stack gap="xs">
                                    {displayedItems.map((attachment) => {
                                        const { id, display_name: displayName } = attachment;
                                        const isEditing = editingId === id;
                                        const extension = getFileExtension(displayName);
                                        const progress = attachmentsState.progress[id];
                                        const progressPercent = progress
                                            ? progress.totalBytes === 0
                                                ? 100
                                                : Math.min(
                                                    100,
                                                    Math.round(progress.bytesCopied / progress.totalBytes * 100),
                                                )
                                            : 100;

                                        return (
                                            <Paper
                                                key={id}
                                                withBorder
                                                radius="md"
                                                className={classes.fileRow}
                                                style={{ opacity: attachment.removed ? 0.6 : 1 }}
                                            >
                                                <Box className={classes.fileIcon}>
                                                    {getFileIcon(attachment.mime_type, attachment.original_name)}
                                                </Box>
                                                <div className={classes.fileInfo}>
                                                    {isEditing ? (
                                                        <TextInput
                                                            value={editingName}
                                                            onChange={(event) => {
                                                                setEditingName(event.currentTarget.value);
                                                                setEditingError("");
                                                            }}
                                                            onKeyDown={(event) => {
                                                                if (event.key === "Enter") {
                                                                    event.preventDefault();
                                                                    void confirmEditing(attachment);
                                                                }
                                                                if (event.key === "Escape") {
                                                                    event.preventDefault();
                                                                    cancelEditing();
                                                                }
                                                            }}
                                                            size="sm"
                                                            radius="md"
                                                            error={editingError || undefined}
                                                            rightSection={
                                                                extension
                                                                    ? <Badge size="xs" variant="light" mr={4}>{extension}</Badge>
                                                                    : undefined
                                                            }
                                                            rightSectionWidth={extension ? 54 : 24}
                                                            aria-label="Novo nome do anexo"
                                                            autoFocus
                                                        />
                                                    ) : (
                                                        <Text
                                                            fw={600}
                                                            size="sm"
                                                            truncate="end"
                                                            td={attachment.removed ? "line-through" : undefined}
                                                        >
                                                            {displayName}
                                                        </Text>
                                                    )}
                                                    <Group gap="xs" wrap="nowrap">
                                                        {!isEditing && extension && (
                                                            <Badge size="xs" variant="light">{extension}</Badge>
                                                        )}
                                                        <Text size="xs" c="dimmed">
                                                            {formatFileSize(attachment.size_bytes)}
                                                        </Text>
                                                        {attachment.removed && (
                                                            <Text size="xs" c="orange">
                                                                Será removido ao salvar
                                                            </Text>
                                                        )}
                                                        {!attachment.removed && attachment.availability === "missing" && (
                                                            <Badge size="xs" color="orange">Arquivo não encontrado</Badge>
                                                        )}
                                                        {!attachment.removed && attachment.availability === "inaccessible" && (
                                                            <Badge size="xs" color="red">Sem acesso ao arquivo</Badge>
                                                        )}
                                                    </Group>
                                                    {progress && (
                                                        <Progress
                                                            value={progressPercent}
                                                            size="xs"
                                                            mt={6}
                                                            animated
                                                            aria-label={`Progresso da cópia de ${displayName}`}
                                                        />
                                                    )}
                                                </div>
                                                <Group gap={4} wrap="nowrap" className={classes.fileActions}>
                                                    {isEditing ? (
                                                        <>
                                                            <Tooltip label="Confirmar nome">
                                                                <ActionIcon
                                                                    variant="light"
                                                                    color="teal"
                                                                    aria-label={`Confirmar nome de ${displayName}`}
                                                                    disabled={
                                                                        attachmentsState.copying
                                                                        || attachmentsState.mutating
                                                                    }
                                                                    onClick={() => void confirmEditing(attachment)}
                                                                >
                                                                    <IconCheck size={18} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            <Tooltip label="Cancelar edição">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="gray"
                                                                    aria-label={`Cancelar edição de ${displayName}`}
                                                                    onClick={cancelEditing}
                                                                >
                                                                    <IconX size={18} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                        </>
                                                    ) : attachment.removed ? (
                                                        <Tooltip label="Manter anexo">
                                                            <ActionIcon
                                                                variant="light"
                                                                color="teal"
                                                                aria-label={`Manter ${displayName}`}
                                                                onClick={() => void restoreAttachment(attachment)}
                                                            >
                                                                <IconCheck size={18} />
                                                            </ActionIcon>
                                                        </Tooltip>
                                                    ) : (
                                                        <>
                                                            <Tooltip label="Editar nome">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    aria-label={`Editar nome de ${displayName}`}
                                                                    disabled={
                                                                        attachmentsState.status !== "ready"
                                                                        || attachmentsState.copying
                                                                        || attachmentsState.mutating
                                                                    }
                                                                    onClick={() => startEditing(attachment)}
                                                                >
                                                                    <IconPencil size={18} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            <Tooltip label="Remover anexo">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    color="red"
                                                                    aria-label={`Remover ${displayName}`}
                                                                    disabled={
                                                                        attachmentsState.status !== "ready"
                                                                        || attachmentsState.copying
                                                                        || attachmentsState.mutating
                                                                    }
                                                                    onClick={() => void removeAttachment(attachment)}
                                                                >
                                                                    <IconTrash size={18} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                        </>
                                                    )}
                                                </Group>
                                            </Paper>
                                        );
                                    })}
                                </Stack>
                            )}
                        </ScrollArea>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default QuotationAttachments;
