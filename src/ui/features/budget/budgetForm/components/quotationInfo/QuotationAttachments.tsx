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

// dnd-kit
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";

// icons
import {
    IconCheck,
    IconAlertTriangle,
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
    IconEye,
    IconFolder,
    IconFolderOpen,
    IconGripVertical,
    IconMovie,
    IconPaperclip,
    IconPencil,
    IconPhoto,
    IconTrash,
    IconUpload,
    IconX,
} from "@tabler/icons-react";

// react
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import type { BudgetFormScope } from "../../store/@rootReducer";
import { selectBudgetQuotation } from "../../store/budgetForm.selectors";
import {
    clearAttachmentProgress,
    setAttachmentCopying,
    setAttachmentItems,
    setAttachmentMutating,
    setAttachmentReordering,
    setAttachmentSnapshot,
    setAttachmentStatus,
    updateAttachmentProgress,
} from "../../store/attachments.slice";
import {
    clipboardHasImageMimeType,
    getClipboardAttachmentFiles,
    readPastedAttachmentImages,
} from "@/utils/clipboardAttachments";

// styles
import classes from "./QuotationAttachments.module.css";

interface QuotationAttachmentsProps {
    scope: BudgetFormScope;
    readOnly?: boolean;
    buttonHeight?: number;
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

const normalizeAttachmentName = (fileName: string) =>
    fileName.normalize("NFC").toLowerCase();

const OPENING_INDICATOR_DURATION_MS = 2000;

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

interface SortableAttachmentRowProps {
    id: string;
    index: number;
    disabled: boolean;
    removed: boolean;
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
    children: ReactNode;
}

const SortableAttachmentRow = ({
    id,
    index,
    disabled,
    removed,
    onClick,
    children,
}: SortableAttachmentRowProps) => {
    const dragHandleRef = useRef<HTMLButtonElement>(null);
    const { ref } = useSortable({ id, index, handle: dragHandleRef, disabled });

    return (
        <Paper
            ref={ref}
            withBorder
            radius="md"
            className={`${classes.fileRow} ${onClick ? classes.fileRowInteractive : ""}`}
            style={{ opacity: removed ? 0.6 : 1 }}
            onClick={onClick}
        >
            <ActionIcon
                ref={dragHandleRef}
                size="sm"
                variant="subtle"
                color="gray"
                aria-label={`Arrastar anexo ${index + 1} para reordenar`}
                title="Arrastar para reordenar anexo"
                disabled={disabled}
            >
                <IconGripVertical size={18} />
            </ActionIcon>
            {children}
        </Paper>
    );
};

const QuotationAttachments = ({
    scope,
    readOnly = false,
    buttonHeight = 36,
}: QuotationAttachmentsProps) => {
    const [opened, { open, close }] = useDisclosure(false);
    const [dragging, setDragging] = useState(false);
    const [duplicateImport, setDuplicateImport] = useState<{
        files: File[];
        names: string[];
    } | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState("");
    const [editingError, setEditingError] = useState("");
    const [exporting, setExporting] = useState(false);
    const dispatch = useAppDispatch();
    const quotation = useAppSelector((state) => selectBudgetQuotation(state, scope));
    const quotationId = scope === "budget_form_edit" ? quotation.id ?? null : null;
    const attachmentsState = useAppSelector((state) => state.budgetForm.attachments[scope]);
    const initializationPromise = useRef<Promise<void> | null>(null);
    const ensureDraftPromise = useRef<Promise<string> | null>(null);
    const copyInProgress = useRef(false);
    const reorderInProgress = useRef(false);
    const fileButtonResetRef = useRef<(() => void) | null>(null);
    const openingTimer = useRef<number | null>(null);
    const attachmentsStateRef = useRef(attachmentsState);
    const activeDraftIdRef = useRef(attachmentsState.draftId);
    const [reloadCounter, setReloadCounter] = useState(0);
    const [openingAttachmentId, setOpeningAttachmentId] = useState<string | null>(null);

    const activeAttachmentCount = attachmentsState.items.filter(
        (attachment) => !attachment.removed,
    ).length;
    const attachmentLabel = useMemo(() => {
        return `${activeAttachmentCount} ${activeAttachmentCount === 1 ? "anexo" : "anexos"}`;
    }, [activeAttachmentCount]);

    useEffect(() => {
        attachmentsStateRef.current = attachmentsState;
    }, [attachmentsState]);

    useEffect(() => {
        activeDraftIdRef.current = attachmentsState.draftId;
    }, [attachmentsState.draftId]);

    useEffect(() => () => {
        if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
    }, []);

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

    const openAttachment = async (attachment: AttachmentItem) => {
        setOpeningAttachmentId(attachment.id);
        if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
        openingTimer.current = window.setTimeout(() => {
            setOpeningAttachmentId(null);
            openingTimer.current = null;
        }, OPENING_INDICATOR_DURATION_MS);

        try {
            const draftId = await ensureDraft();
            await window.api.attachments.open(draftId, attachment.id);
        } catch (error) {
            notifications.show({
                title: "Não foi possível abrir o anexo",
                message: getErrorMessage(error),
                color: "red",
                position: "bottom-right",
            });
        }
    };

    const showAttachmentInFolder = async (attachment: AttachmentItem) => {
        try {
            const draftId = await ensureDraft();
            await window.api.attachments.showInFolder(draftId, attachment.id);
        } catch (error) {
            notifications.show({
                title: "Não foi possível localizar o anexo",
                message: getErrorMessage(error),
                color: "red",
                position: "bottom-right",
            });
        }
    };

    useEffect(() => {
        const removeCopyListener = window.api.attachments.onCopyProgress((progress) => {
            if (progress.draftId !== activeDraftIdRef.current) return;
            dispatch(updateAttachmentProgress({ scope, progress }));
        });
        const removeOpenErrorListener = window.api.attachments.onOpenError((error) => {
            notifications.show({
                title: "Não foi possível abrir o anexo",
                message: error.message,
                color: "red",
                position: "bottom-right",
            });
        });

        return () => {
            removeCopyListener();
            removeOpenErrorListener();
        };
    }, [dispatch, scope]);

    const addFiles = useCallback(async (files: File[], replaceExisting = false) => {
        if (readOnly || files.length === 0) return;
        if (duplicateImport && !replaceExisting) return;
        if (copyInProgress.current || attachmentsStateRef.current.copying) return;
        copyInProgress.current = true;
        let copyingStarted = false;

        try {
            const draftId = await ensureDraft();
            if (!replaceExisting) {
                const currentNames = new Set(
                    attachmentsStateRef.current.items
                        .filter((attachment) => !attachment.removed)
                        .map((attachment) => normalizeAttachmentName(attachment.display_name)),
                );
                const selectedCounts = new Map<string, number>();
                files.forEach((file) => {
                    const name = normalizeAttachmentName(file.name);
                    selectedCounts.set(name, (selectedCounts.get(name) ?? 0) + 1);
                });
                const duplicates = [...selectedCounts.keys()].filter((name) =>
                    currentNames.has(name) || (selectedCounts.get(name) ?? 0) > 1,
                );

                if (duplicates.length > 0) {
                    setDuplicateImport({
                        files,
                        names: duplicates.map((name) =>
                            files.find((file) => normalizeAttachmentName(file.name) === name)?.name ?? name),
                    });
                    return;
                }
            }

            dispatch(setAttachmentCopying({ scope, copying: true }));
            copyingStarted = true;
            const added = await window.api.attachments.addFiles(
                draftId,
                files,
                replaceExisting,
            );
            const items = await window.api.attachments.getDraft(draftId);
            attachmentsStateRef.current = {
                ...attachmentsStateRef.current,
                items,
            };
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
            if (copyingStarted) dispatch(setAttachmentCopying({ scope, copying: false }));
            copyInProgress.current = false;
        }
    }, [dispatch, duplicateImport, ensureDraft, readOnly, scope]);

    const addClipboardImages = useCallback(async (
        files: File[],
        useSystemClipboard = false,
    ) => {
        if (
            readOnly
            ||
            (files.length === 0 && !useSystemClipboard)
            || copyInProgress.current
            || attachmentsStateRef.current.copying
        ) return;

        copyInProgress.current = true;
        let copyingStarted = false;
        try {
            const draftId = await ensureDraft();
            const items = useSystemClipboard
                ? await window.api.attachments.pasteClipboardImage(draftId)
                : await window.api.attachments.addClipboardImages(
                    draftId,
                    await readPastedAttachmentImages(files),
                );
            if (!items) return;
            dispatch(setAttachmentCopying({ scope, copying: true }));
            copyingStarted = true;
            attachmentsStateRef.current = {
                ...attachmentsStateRef.current,
                items,
            };
            dispatch(setAttachmentItems({ scope, items }));
        } catch (error) {
            notifications.show({
                title: "Não foi possível colar as imagens",
                message: getErrorMessage(error),
                color: "red",
                position: "bottom-right",
            });
        } finally {
            if (copyingStarted) dispatch(setAttachmentCopying({ scope, copying: false }));
            copyInProgress.current = false;
        }
    }, [dispatch, ensureDraft, readOnly, scope]);

    const cancelDuplicateImport = () => setDuplicateImport(null);

    const replaceDuplicateImport = () => {
        if (!duplicateImport) return;
        const { files } = duplicateImport;
        setDuplicateImport(null);
        void addFiles(files, true);
    };

    const handleAttachmentDragEnd: React.ComponentProps<typeof DragDropProvider>["onDragEnd"] = (event) => {
        if (readOnly || event.canceled || reorderInProgress.current) return;

        const { source } = event.operation;
        if (!source) return;

        // @ts-expect-error dnd-kit source type does not expose sortable indexes.
        const oldIndex = source.initialIndex;
        // @ts-expect-error dnd-kit source type does not expose sortable indexes.
        const newIndex = source.index;
        const currentItems = attachmentsStateRef.current.items;

        if (
            typeof oldIndex !== "number"
            || typeof newIndex !== "number"
            || oldIndex === newIndex
            || oldIndex < 0
            || oldIndex >= currentItems.length
            || newIndex < 0
            || newIndex >= currentItems.length
        ) return;

        const reorderedItems = [...currentItems];
        const [movedItem] = reorderedItems.splice(oldIndex, 1);
        if (!movedItem) return;
        reorderedItems.splice(newIndex, 0, movedItem);

        reorderInProgress.current = true;
        dispatch(setAttachmentReordering({ scope, reordering: true }));

        void (async () => {
            try {
                const draftId = await ensureDraft();
                const items = await window.api.attachments.reorder(
                    draftId,
                    reorderedItems.map((attachment) => attachment.id),
                );
                attachmentsStateRef.current = {
                    ...attachmentsStateRef.current,
                    items,
                };
                dispatch(setAttachmentItems({ scope, items }));
            } catch (error) {
                notifications.show({
                    title: "Não foi possível reordenar os anexos",
                    message: getErrorMessage(error),
                    color: "red",
                    position: "bottom-right",
                });
            } finally {
                reorderInProgress.current = false;
                dispatch(setAttachmentReordering({ scope, reordering: false }));
            }
        })();
    };

    useEffect(() => {
        if (!opened || readOnly) return undefined;

        const handlePaste = (event: ClipboardEvent) => {
            const { files, images } = getClipboardAttachmentFiles(event.clipboardData);
            const useSystemClipboard = files.length === 0
                && images.length === 0
                && clipboardHasImageMimeType(event.clipboardData);
            if (files.length === 0 && images.length === 0 && !useSystemClipboard) return;

            event.preventDefault();
            void (async () => {
                if (images.length > 0) await addClipboardImages(images);
                else if (useSystemClipboard) await addClipboardImages([], true);
                if (files.length > 0) await addFiles(files);
            })();
        };

        window.addEventListener("paste", handlePaste);
        return () => window.removeEventListener("paste", handlePaste);
    }, [addClipboardImages, addFiles, opened, readOnly]);

    const handleOpen = () => {
        open();
    };

    const exportAttachments = async () => {
        setExporting(true);
        try {
            const draftId = await ensureDraft();
            const copied = await window.api.attachments.export(draftId);
            if (copied === null) return;
            notifications.show({
                title: "Anexos exportados",
                message: `${copied} ${copied === 1 ? "arquivo foi copiado" : "arquivos foram copiados"} e a pasta foi aberta.`,
                color: "teal",
                position: "bottom-right",
            });
        } catch (error) {
            notifications.show({
                title: "Não foi possível exportar os anexos",
                message: getErrorMessage(error),
                color: "red",
                position: "bottom-right",
            });
        } finally {
            setExporting(false);
        }
    };

    const handleClose = () => {
        setDuplicateImport(null);
        close();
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
        if (readOnly) return;
        void addFiles(Array.from(event.dataTransfer.files));
    };

    const pendingItems = Object.values(attachmentsState.progress)
        .filter((progress) => !attachmentsState.items.some((item) => item.id === progress.attachmentId))
        .map((progress, index): AttachmentItem => ({
            id: progress.attachmentId,
            storage_name: "",
            original_name: progress.fileName,
            display_name: progress.fileName,
            mime_type: null,
            size_bytes: progress.totalBytes,
            position: attachmentsState.items.length + index,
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
                    h={buttonHeight}
                    w="100%"
                    className={classes.attachmentsButton}
                    aria-label={`Anexos, ${attachmentLabel}`}
                    leftSection={<IconPaperclip size={20} />}
                    rightSection={
                        <Badge size="sm" w={28} px={0} variant="filled">
                            {activeAttachmentCount > 9 ? "9+" : activeAttachmentCount}
                        </Badge>
                    }
                    onClick={handleOpen}
                >
                    Anexos
                </Button>
            </Tooltip>

            <Modal
                opened={opened}
                onClose={handleClose}
                title={
                    <Group gap="xs">
                        <IconPaperclip size={21} />
                        <Text fw={700}>Anexos do orçamento</Text>
                        <Badge variant="light">{attachmentLabel}</Badge>
                    </Group>
                }
                size="90%"
                centered
                classNames={{
                    inner: 'app-modal-inner',
                    content: classes.modalContent,
                    body: classes.modalBody,
                }}
            >
                <div className={`${classes.layout} ${readOnly ? classes.layoutReadOnly : ""}`}>
                    {!readOnly && (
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
                                    resetRef={fileButtonResetRef}
                                    onChange={(files) => {
                                        fileButtonResetRef.current?.();
                                        if (files) void addFiles(files);
                                    }}
                                    multiple
                                    disabled={
                                        readOnly
                                        || attachmentsState.status !== "ready"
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
                    )}

                    <div className={classes.attachmentsPanel}>
                        <Group justify="space-between" mb="sm">
                            <Text fw={700}>Arquivos adicionados</Text>
                            <Group gap="xs">
                                {attachmentsState.copying && <Text size="xs" c="dimmed">Copiando...</Text>}
                                {attachmentsState.status === "loading" && !attachmentsState.copying && (
                                    <Group gap="xs">
                                        <Loader size="xs" />
                                        <Text size="xs" c="dimmed">Carregando...</Text>
                                    </Group>
                                )}
                                {attachmentsState.items.some((attachment) => !attachment.removed) && (
                                    <Button
                                        size="xs"
                                        variant="light"
                                        leftSection={<IconFolderOpen size={16} />}
                                        loading={exporting}
                                        disabled={
                                            attachmentsState.status !== "ready"
                                            || attachmentsState.copying
                                            || attachmentsState.mutating
                                            || !attachmentsState.items.some((attachment) =>
                                                !attachment.removed && attachment.availability === "available")
                                        }
                                        onClick={() => void exportAttachments()}
                                    >
                                        Exportar anexos
                                    </Button>
                                )}
                            </Group>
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
                        {duplicateImport && (
                            <Alert
                                color="yellow"
                                icon={<IconAlertTriangle size={18} />}
                                title={
                                    duplicateImport.names.length === 1
                                        ? "Há um nome de arquivo repetido"
                                        : "Há nomes de arquivo repetidos"
                                }
                                mb="sm"
                            >
                                <Stack gap="sm">
                                    <div>
                                        <Text size="sm">
                                            {duplicateImport.names.join(", ")}
                                        </Text>
                                        <Text size="sm" mt={4}>
                                            Os nomes coincidem com anexos já adicionados ou com outros arquivos desta seleção.
                                            Ao substituir, os arquivos correspondentes serão trocados e os demais serão adicionados.
                                            Se a seleção contiver nomes repetidos, somente o último será mantido.
                                        </Text>
                                    </div>
                                    <Group justify="flex-end">
                                        <Button
                                            size="xs"
                                            variant="default"
                                            onClick={cancelDuplicateImport}
                                        >
                                            Cancelar importação
                                        </Button>
                                        <Button
                                            size="xs"
                                            color="orange"
                                            onClick={replaceDuplicateImport}
                                        >
                                            Substituir e adicionar
                                        </Button>
                                    </Group>
                                </Stack>
                            </Alert>
                        )}

                        <DragDropProvider onDragEnd={handleAttachmentDragEnd}>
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
                                    <>
                                        <Text size="xs" c="dimmed" className={classes.interactionHint}>
                                            Clique no cartão para abrir; use o ícone de pasta para localizar o arquivo no computador.
                                        </Text>
                                        <Stack gap="xs">
                                        {displayedItems.map((attachment, index) => {
                                        const { id, display_name: displayName } = attachment;
                                        const isEditing = !readOnly && editingId === id;
                                        const canOpenAttachment =
                                            !attachment.removed
                                            && attachment.availability === "available"
                                            && attachmentsState.status === "ready"
                                            && !attachmentsState.copying
                                            && !attachmentsState.mutating
                                            && !isEditing;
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
                                            <SortableAttachmentRow
                                                key={id}
                                                id={id}
                                                index={index}
                                                disabled={
                                                    attachmentsState.status !== "ready"
                                                    || attachmentsState.copying
                                                    || attachmentsState.mutating
                                                    || Object.keys(attachmentsState.progress).length > 0
                                                }
                                                removed={attachment.removed}
                                                onClick={canOpenAttachment
                                                    ? (event) => {
                                                        if (event.detail > 1) return;
                                                        if (
                                                            event.target instanceof Element
                                                            && event.target.closest(
                                                                "button, input, [contenteditable='true']",
                                                            )
                                                        ) return;
                                                        void openAttachment(attachment);
                                                    }
                                                    : undefined}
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
                                                    {openingAttachmentId === attachment.id && (
                                                        <Group gap="xs" mt={6} role="status" aria-live="polite">
                                                            <Loader size={14} />
                                                            <Text size="xs" c="dimmed">Abrindo…</Text>
                                                        </Group>
                                                    )}
                                                </div>
                                                <Group gap={4} wrap="nowrap" className={classes.fileActions}>
                                                    {!readOnly && isEditing ? (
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
                                                        !readOnly && (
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
                                                        )
                                                    ) : (
                                                        <>
                                                            <Tooltip label="Abrir anexo">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    aria-label={`Abrir ${displayName}`}
                                                                    disabled={!canOpenAttachment}
                                                                    onClick={(event) => {
                                                                        if (event.detail > 1) return;
                                                                        void openAttachment(attachment);
                                                                    }}
                                                                >
                                                                    <IconEye size={18} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            <Tooltip label="Mostrar na pasta">
                                                                <ActionIcon
                                                                    variant="subtle"
                                                                    aria-label={`Mostrar ${displayName} na pasta`}
                                                                    disabled={!canOpenAttachment}
                                                                    onClick={() => void showAttachmentInFolder(attachment)}
                                                                >
                                                                    <IconFolder size={18} />
                                                                </ActionIcon>
                                                            </Tooltip>
                                                            {!readOnly && (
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
                                                        </>
                                                    )}
                                                </Group>
                                            </SortableAttachmentRow>
                                        );
                                    })}
                                        </Stack>
                                    </>
                                )}
                            </ScrollArea>
                        </DragDropProvider>
                    </div>
                </div>
            </Modal>
        </>
    );
};

export default QuotationAttachments;
