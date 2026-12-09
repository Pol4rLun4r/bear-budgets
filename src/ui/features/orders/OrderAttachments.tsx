import { memo, useCallback, useEffect, useRef, useState, type DragEvent, type ReactNode } from 'react';

import { DragDropProvider } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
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
    ScrollArea,
    Stack,
    Text,
    TextInput,
    Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import {
    IconCheck,
    IconAlertTriangle,
    IconCopy,
    IconFile,
    IconFileOff,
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
} from '@tabler/icons-react';
import { useDisclosure } from '@mantine/hooks';

import {
    clipboardHasImageMimeType,
    getClipboardAttachmentFiles,
    readPastedAttachmentImages,
} from '@/utils/clipboardAttachments';
import classes from './OrderAttachments.module.css';

const OPENING_INDICATOR_DURATION_MS = 2000;

interface OrderAttachmentsProps {
    attachments: OrderAttachmentDraftItem[];
    draftId: string | null;
    linkedQuotationId: number | null;
    onChange: (attachments: OrderAttachmentDraftItem[]) => void;
    onMutatingChange: (mutating: boolean) => void;
    disabled?: boolean;
}

const formatFileSize = (size: number) => {
    if (size === 0) return '0 B';

    const units = ['B', 'KB', 'MB', 'GB'];
    const unitIndex = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
    const value = size / (1024 ** unitIndex);

    return `${value >= 10 || unitIndex === 0 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`;
};

const getFileExtension = (fileName: string) => {
    const compoundExtensions = ['.tar.gz', '.tar.xz', '.tar.bz2', '.tar.zst'];
    const lowerName = fileName.toLowerCase();
    const compoundExtension = compoundExtensions.find((extension) => lowerName.endsWith(extension));
    if (compoundExtension) return compoundExtension.slice(1).toUpperCase();

    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex <= 0 || lastDotIndex === fileName.length - 1) return '';
    return fileName.slice(lastDotIndex + 1).toUpperCase();
};

const getFileBaseName = (fileName: string) => {
    const compoundExtensions = ['.tar.gz', '.tar.xz', '.tar.bz2', '.tar.zst'];
    const compoundExtension = compoundExtensions.find((extension) => fileName.toLowerCase().endsWith(extension));
    if (compoundExtension) return fileName.slice(0, -compoundExtension.length);

    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex <= 0 || lastDotIndex === fileName.length - 1) return fileName;
    return fileName.slice(0, lastDotIndex);
};

const normalizeAttachmentName = (fileName: string) => fileName.normalize('NFC').toLowerCase();

const getFileIcon = (mimeType: string | null, fileName: string) => {
    const lowerName = fileName.toLowerCase();
    const hasExtension = (extensions: string[]) => extensions.some((extension) => lowerName.endsWith(extension));

    if (hasExtension(['.pdf']) || mimeType === 'application/pdf') return <IconFileTypePdf size={22} color="var(--mantine-color-red-6)" />;
    if (hasExtension(['.doc', '.docx', '.odt', '.rtf']) || mimeType?.includes('wordprocessingml')) return <IconFileTypeDocx size={22} color="var(--mantine-color-blue-6)" />;
    if (hasExtension(['.xls', '.xlsx', '.ods']) || mimeType?.includes('spreadsheetml')) return <IconFileTypeXls size={22} color="var(--mantine-color-green-7)" />;
    if (hasExtension(['.ppt', '.pptx', '.odp']) || mimeType?.includes('presentation')) return <IconFileTypePpt size={22} color="var(--mantine-color-orange-6)" />;
    if (hasExtension(['.csv']) || mimeType === 'text/csv') return <IconFileTypeCsv size={22} color="var(--mantine-color-teal-6)" />;
    if (hasExtension(['.jpg', '.jpeg'])) return <IconFileTypeJpg size={22} color="var(--mantine-color-pink-6)" />;
    if (hasExtension(['.png'])) return <IconFileTypePng size={22} color="var(--mantine-color-pink-6)" />;
    if (mimeType?.startsWith('image/')) return <IconPhoto size={22} color="var(--mantine-color-pink-6)" />;
    if (hasExtension(['.txt', '.log']) || mimeType?.startsWith('text/plain')) return <IconFileTypeTxt size={22} color="var(--mantine-color-gray-6)" />;
    if (hasExtension(['.zip', '.rar', '.7z', '.tar', '.gz', '.xz', '.bz2', '.zst']) || mimeType?.includes('zip') || mimeType?.includes('compressed')) return <IconFileTypeZip size={22} color="var(--mantine-color-yellow-7)" />;
    if (mimeType?.startsWith('audio/') || hasExtension(['.mp3', '.wav', '.ogg', '.flac', '.m4a'])) return <IconFileMusic size={22} color="var(--mantine-color-violet-6)" />;
    if (mimeType?.startsWith('video/') || hasExtension(['.mp4', '.mov', '.avi', '.mkv', '.webm'])) return <IconMovie size={22} color="var(--mantine-color-indigo-6)" />;
    if (hasExtension(['.js', '.jsx', '.ts', '.tsx', '.json', '.html', '.css', '.xml', '.sql'])) return <IconFileCode2 size={22} color="var(--mantine-color-cyan-7)" />;
    if (mimeType?.startsWith('text/') || hasExtension(['.md', '.yaml', '.yml'])) return <IconFileDescription size={22} color="var(--mantine-color-gray-6)" />;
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

const SortableAttachmentRow = ({ id, index, disabled, removed, onClick, children }: SortableAttachmentRowProps) => {
    const dragHandleRef = useRef<HTMLButtonElement>(null);
    const { ref } = useSortable({ id, index, handle: dragHandleRef, disabled });

    return (
        <Paper
            ref={ref}
            withBorder
            radius="md"
            className={`${classes.fileRow} ${onClick ? classes.fileRowInteractive : ''}`}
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

const OrderAttachments = ({
    attachments,
    draftId,
    linkedQuotationId,
    onChange,
    onMutatingChange,
    disabled = false,
}: OrderAttachmentsProps) => {
    const [opened, { open, close }] = useDisclosure(false);
    const [dragging, setDragging] = useState(false);
    const [duplicateImport, setDuplicateImport] = useState<{ files: File[]; names: string[] } | null>(null);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editingName, setEditingName] = useState('');
    const [editingError, setEditingError] = useState('');
    const [copyingQuotationAttachments, setCopyingQuotationAttachments] = useState(false);
    const [openingAttachmentId, setOpeningAttachmentId] = useState<string | null>(null);
    const openingTimer = useRef<number | null>(null);
    const reorderInProgress = useRef(false);
    const fileButtonResetRef = useRef<(() => void) | null>(null);
    const attachmentsRef = useRef(attachments);
    const pendingMutations = useRef(0);
    const activeAttachments = attachments.filter((attachment) => !attachment.removed);
    const attachmentLabel = `${activeAttachments.length} ${activeAttachments.length === 1 ? 'anexo' : 'anexos'}`;

    useEffect(() => {
        attachmentsRef.current = attachments;
    }, [attachments]);

    useEffect(() => () => {
        if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
    }, []);

    const runMutation = useCallback(async <T,>(operation: () => Promise<T>) => {
        pendingMutations.current += 1;
        onMutatingChange(true);
        try {
            return await operation();
        } finally {
            pendingMutations.current -= 1;
            onMutatingChange(pendingMutations.current > 0);
        }
    }, [onMutatingChange]);

    const openAttachment = useCallback((attachment: OrderAttachmentDraftItem) => {
        if (!draftId || attachment.removed || attachment.availability !== 'available') return;
        setOpeningAttachmentId(attachment.id);
        if (openingTimer.current !== null) window.clearTimeout(openingTimer.current);
        openingTimer.current = window.setTimeout(() => {
            setOpeningAttachmentId(null);
            openingTimer.current = null;
        }, OPENING_INDICATOR_DURATION_MS);
        window.api.orders.openDraftAttachment(draftId, attachment.id);
    }, [draftId]);

    useEffect(() => window.api.orders.onOpenError((error) => {
        notifications.show({
            title: 'Não foi possível abrir o anexo',
            message: error.message,
            color: 'red',
            position: 'bottom-right',
        });
    }), []);

    const addFiles = useCallback(async (files: File[], replaceDuplicates = false) => {
        if (disabled || !draftId || files.length === 0 || (duplicateImport && !replaceDuplicates)) return;

        const existingNames = new Set(attachmentsRef.current
            .filter((item) => !item.removed)
            .map((item) => normalizeAttachmentName(item.display_name)));
        const selectedCounts = new Map<string, number>();
        files.forEach((file) => {
            const name = normalizeAttachmentName(file.name);
            selectedCounts.set(name, (selectedCounts.get(name) ?? 0) + 1);
        });
        const duplicateNames = [...selectedCounts.keys()].filter((name) =>
            existingNames.has(name) || (selectedCounts.get(name) ?? 0) > 1);
        if (duplicateNames.length > 0 && !replaceDuplicates) {
            setDuplicateImport({
                files,
                names: duplicateNames.map((name) =>
                    files.find((file) => normalizeAttachmentName(file.name) === name)?.name ?? name),
            });
            return;
        }

        try {
            const updated = await runMutation(() => window.api.orders.addAttachmentFiles(
                draftId,
                files,
                replaceDuplicates,
            ));
            attachmentsRef.current = updated;
            onChange(updated);
            setDuplicateImport(null);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível adicionar os anexos',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
    }, [disabled, draftId, duplicateImport, onChange, runMutation]);

    const addClipboardImages = useCallback(async (
        files: File[],
        useSystemClipboard = false,
    ) => {
        if (disabled || !draftId || (files.length === 0 && !useSystemClipboard)) return;

        try {
            const updated = await runMutation(() => useSystemClipboard
                ? window.api.orders.pasteClipboardImage(draftId)
                : readPastedAttachmentImages(files).then((images) =>
                    window.api.orders.addClipboardImages(draftId, images)));
            if (!updated) return;
            attachmentsRef.current = updated;
            onChange(updated);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível colar as imagens',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
    }, [disabled, draftId, onChange, runMutation]);

    const confirmEditing = async (attachment: OrderAttachmentDraftItem) => {
        if (!draftId) return;
        const baseName = editingName.trim();
        if (!baseName || baseName.endsWith('.') || /[<>:"/\\|?*]/.test(baseName)) {
            setEditingError('Informe um nome válido.');
            return;
        }
        if (Array.from(baseName).some((character) => character.charCodeAt(0) < 32)) {
            setEditingError('O nome contém caracteres não permitidos.');
            return;
        }

        const extension = getFileExtension(attachment.display_name);
        const name = extension ? `${baseName}.${extension.toLowerCase()}` : baseName;
        const duplicate = attachmentsRef.current.some((item) =>
            !item.removed && item.id !== attachment.id
                && normalizeAttachmentName(item.display_name) === normalizeAttachmentName(name));
        if (duplicate) {
            setEditingError('Já existe um anexo com esse nome.');
            return;
        }

        try {
            const updated = await runMutation(() => window.api.orders.renameAttachment(
                draftId,
                attachment.id,
                name,
            ));
            attachmentsRef.current = updated;
            onChange(updated);
            setEditingId(null);
            setEditingName('');
            setEditingError('');
        } catch (error) {
            setEditingError(error instanceof Error ? error.message : String(error));
        }
    };

    const startEditing = (attachment: OrderAttachmentDraftItem) => {
        if (disabled) return;
        setEditingId(attachment.id);
        setEditingName(getFileBaseName(attachment.display_name));
        setEditingError('');
    };

    const cancelEditing = () => {
        setEditingId(null);
        setEditingName('');
        setEditingError('');
    };

    const removeAttachment = async (attachment: OrderAttachmentDraftItem) => {
        if (disabled || !draftId) return;
        try {
            const updated = await runMutation(() =>
                window.api.orders.removeAttachment(draftId, attachment.id));
            attachmentsRef.current = updated;
            onChange(updated);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível remover o anexo',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
        if (editingId === attachment.id) cancelEditing();
    };

    const restoreAttachment = async (attachment: OrderAttachmentDraftItem) => {
        if (disabled || !draftId) return;
        try {
            const updated = await runMutation(() => window.api.orders.renameAttachment(
                draftId,
                attachment.id,
                attachment.display_name,
            ));
            attachmentsRef.current = updated;
            onChange(updated);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível manter o anexo',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    const handleAttachmentDragEnd: React.ComponentProps<typeof DragDropProvider>['onDragEnd'] = (event) => {
        if (event.canceled || reorderInProgress.current) return;

        const { source } = event.operation;
        if (!source) return;

        // @ts-expect-error dnd-kit source type does not expose sortable indexes.
        const oldIndex = source.initialIndex;
        // @ts-expect-error dnd-kit source type does not expose sortable indexes.
        const newIndex = source.index;
        const currentItems = attachmentsRef.current;
        if (
            typeof oldIndex !== 'number'
            || typeof newIndex !== 'number'
            || oldIndex === newIndex
            || oldIndex < 0
            || oldIndex >= currentItems.length
            || newIndex < 0
            || newIndex >= currentItems.length
        ) return;

        const reordered = [...currentItems.filter((item) => !item.removed)];
        const [movedItem] = reordered.splice(oldIndex, 1);
        if (!movedItem) return;
        reordered.splice(newIndex, 0, movedItem);
        reorderInProgress.current = true;
        if (disabled || !draftId) return;
        void runMutation(() =>
            window.api.orders.reorderAttachments(draftId, reordered.map((item) => item.id)))
            .then((updated) => {
                attachmentsRef.current = updated;
                onChange(updated);
            })
            .catch((error: unknown) => notifications.show({
                title: 'Não foi possível ordenar os anexos',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            }))
            .finally(() => {
                reorderInProgress.current = false;
            });
    };

    const handleDrop = (event: DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setDragging(false);
        addFiles(Array.from(event.dataTransfer.files));
    };

    const handlePaste = useCallback((event: ClipboardEvent) => {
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
    }, [addClipboardImages, addFiles]);

    useEffect(() => {
        if (!opened) return undefined;
        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [handlePaste, opened]);

    const exportAttachments = async () => {
        if (disabled || !draftId) return;
        try {
            const exported = await window.api.orders.exportAttachmentDraft(draftId);
            if (exported === null) return;
            notifications.show({
                title: 'Exportação concluída',
                message: `${exported} ${exported === 1 ? 'anexo foi exportado' : 'anexos foram exportados'}.`,
                color: 'teal',
                position: 'bottom-right',
            });
        } catch (error) {
            notifications.show({
                title: 'Não foi possível exportar os anexos',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    const showAttachmentInFolder = async (attachment: OrderAttachmentDraftItem) => {
        if (!draftId) return;
        try {
            await window.api.orders.showDraftAttachmentInFolder(draftId, attachment.id);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível localizar o anexo',
                message: String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    const copyQuotationAttachments = async () => {
        if (disabled || !draftId || linkedQuotationId === null) return;
        setCopyingQuotationAttachments(true);
        try {
            const result = await runMutation(() => window.api.orders.copyQuotationAttachmentsToDraft(
                draftId,
                linkedQuotationId,
            ));
            const { items: updated, copied, skipped } = result;
            attachmentsRef.current = updated;
            onChange(updated);
            if (copied === 0) {
                notifications.show({
                    title: 'Nenhum novo anexo copiado',
                    message: skipped > 0
                        ? 'Os anexos do orçamento já estão no pedido ou o limite de 100 anexos foi atingido.'
                        : 'O orçamento vinculado não possui anexos.',
                    color: 'blue',
                    position: 'bottom-right',
                });
            } else {
                notifications.show({
                    title: 'Anexos copiados',
                    message: `${copied} ${copied === 1 ? 'arquivo foi copiado' : 'arquivos foram copiados'}${skipped > 0 ? `; ${skipped} ignorado(s) por duplicidade ou pelo limite de 100 anexos` : ''}.`,
                    color: 'teal',
                    position: 'bottom-right',
                });
            }
        } catch (error) {
            notifications.show({
                title: 'Não foi possível copiar os anexos',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        } finally {
            setCopyingQuotationAttachments(false);
        }
    };

    return (
        <>
            <Stack gap="xs">
                <Button
                    variant="light"
                    radius="lg"
                    size="md"
                    h={36}
                    w="100%"
                    aria-label={`Anexos, ${attachmentLabel}`}
                    leftSection={<IconPaperclip size={20} />}
                    rightSection={(
                        <Badge size="sm" w={28} px={0} variant="filled">
                            {activeAttachments.length > 9 ? '9+' : activeAttachments.length}
                        </Badge>
                    )}
                    onClick={open}
                >
                    Anexos
                </Button>

                {activeAttachments.length === 0 ? (
                    <Paper withBorder radius="md" p="sm" className={classes.previewEmpty}>
                        <IconFileOff size={20} stroke={1.6} />
                        <Text size="xs" c="dimmed">Nenhum anexo para mostrar.</Text>
                    </Paper>
                ) : (
                    <ScrollArea h={132} type="auto" offsetScrollbars className={classes.quickPreview}>
                        <Stack gap={4}>
                            {activeAttachments.map((attachment) => (
                                <Button
                                    key={attachment.id}
                                    fullWidth
                                    variant="subtle"
                                    color="gray"
                                    size="compact-sm"
                                    justify="flex-start"
                                    leftSection={getFileIcon(attachment.mime_type, attachment.display_name)}
                                    aria-label={`Abrir anexo ${attachment.display_name}`}
                                    title={attachment.display_name}
                                    className={classes.quickPreviewItem}
                                    disabled={attachment.availability !== 'available' || attachment.removed}
                                    onClick={() => openAttachment(attachment)}
                                >
                                    <Text size="xs" truncate>{attachment.display_name}</Text>
                                </Button>
                            ))}
                        </Stack>
                    </ScrollArea>
                )}
            </Stack>

            <Modal
                opened={opened}
                onClose={() => {
                    setDuplicateImport(null);
                    close();
                }}
                title={(
                    <Group gap="xs">
                        <IconPaperclip size={21} />
                        <Text fw={700}>Anexos do pedido</Text>
                        <Badge variant="light">{attachmentLabel}</Badge>
                    </Group>
                )}
                size="90%"
                centered
                classNames={{
                    inner: 'app-modal-inner',
                    content: classes.modalContent,
                    body: classes.modalBody,
                }}
            >
                <div className={classes.layout}>
                    <div
                        className={`${classes.dropzone} ${dragging ? classes.dragging : ''}`}
                        onDragEnter={(event) => {
                            event.preventDefault();
                            setDragging(true);
                        }}
                        onDragOver={(event) => event.preventDefault()}
                        onDragLeave={(event) => {
                            if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
                        }}
                        onDrop={handleDrop}
                    >
                        <Stack align="center" gap="md">
                            <div className={classes.uploadIcon}>
                                <IconUpload size={44} stroke={1.7} />
                            </div>
                            <div className={classes.dropzoneText}>
                                <Text fw={700} size="lg">
                                    {dragging ? 'Solte os arquivos aqui' : 'Adicionar arquivos'}
                                </Text>
                                <Text c="dimmed" size="sm">Arraste e solte ou use um dos métodos abaixo</Text>
                            </div>
                            <FileButton
                                resetRef={fileButtonResetRef}
                                onChange={(files) => {
                                    fileButtonResetRef.current?.();
                                    if (files) addFiles(files);
                                }}
                                multiple
                            >
                                {(props) => (
                                    <Button {...props} radius="lg" leftSection={<IconUpload size={18} />}>
                                        Selecionar arquivos
                                    </Button>
                                )}
                            </FileButton>
                            <Text c="dimmed" size="xs">Também é possível colar arquivos com Ctrl+V</Text>
                        </Stack>
                    </div>

                    <div className={classes.attachmentsPanel}>
                        <Group justify="space-between" mb="sm">
                            <Text fw={700}>Arquivos adicionados</Text>
                            <Group gap="xs">
                                {activeAttachments.some((attachment) => attachment.availability === 'available') && (
                                    <Button
                                        size="xs"
                                        variant="light"
                                        leftSection={<IconFolderOpen size={16} />}
                                        onClick={exportAttachments}
                                    >
                                        Exportar anexos
                                    </Button>
                                )}
                            </Group>
                        </Group>

                        <Paper withBorder radius="md" p="sm" className={classes.copyPanel}>
                            <Group justify="space-between" align="center" wrap="nowrap">
                                <div className={classes.copyInfo}>
                                    <Text size="sm" fw={600}>Anexos do orçamento</Text>
                                    <Text size="xs" c="dimmed">
                                        {linkedQuotationId === null
                                            ? 'Vincule um orçamento para habilitar a cópia.'
                                            : `Copie os arquivos do orçamento ${String(linkedQuotationId).padStart(6, '0')} para este pedido.`}
                                    </Text>
                                </div>
                                <Button
                                    size="xs"
                                    variant="light"
                                    leftSection={<IconCopy size={15} />}
                                    disabled={disabled || !draftId || linkedQuotationId === null || copyingQuotationAttachments}
                                    loading={copyingQuotationAttachments}
                                    onClick={copyQuotationAttachments}
                                >
                                    Copiar
                                </Button>
                            </Group>
                        </Paper>

                        {duplicateImport && (
                            <Alert
                                color="yellow"
                                icon={<IconAlertTriangle size={18} />}
                                title={duplicateImport.names.length === 1
                                    ? 'Há um nome de arquivo repetido'
                                    : 'Há nomes de arquivo repetidos'}
                                mt="sm"
                            >
                                <Stack gap="sm">
                                    <Text size="sm">{duplicateImport.names.join(', ')}</Text>
                                    <Text size="sm">
                                        Os nomes coincidem com anexos já adicionados ou com outros arquivos desta seleção.
                                        Ao substituir, os arquivos correspondentes serão trocados.
                                    </Text>
                                    <Group justify="flex-end">
                                        <Button size="xs" variant="default" onClick={() => setDuplicateImport(null)}>
                                            Cancelar importação
                                        </Button>
                                        <Button size="xs" color="orange" onClick={() => addFiles(duplicateImport.files, true)}>
                                            Substituir e adicionar
                                        </Button>
                                    </Group>
                                </Stack>
                            </Alert>
                        )}

                        <DragDropProvider onDragEnd={handleAttachmentDragEnd}>
                            <ScrollArea className={classes.scrollArea} offsetScrollbars>
                                {attachments.length === 0 ? (
                                    <Paper withBorder radius="lg" className={classes.emptyState} ta="center">
                                        <IconFile size={34} stroke={1.5} />
                                        <Text fw={600}>Nenhum anexo ainda</Text>
                                        <Text c="dimmed" size="sm">Adicione o primeiro arquivo para começar</Text>
                                    </Paper>
                                ) : (
                                    <>
                                        <Text size="xs" c="dimmed" className={classes.interactionHint}>
                                            Clique uma vez para abrir; use o ícone de pasta para localizar o arquivo no computador.
                                        </Text>
                                        <Stack gap="xs">
                                            {attachments.map((attachment, index) => {
                                                const isEditing = editingId === attachment.id;
                                                const canOpenAttachment = attachment.availability === 'available'
                                                    && !attachment.removed && !isEditing && !disabled;
                                                const extension = getFileExtension(attachment.display_name);

                                                return (
                                                    <SortableAttachmentRow
                                                        key={attachment.id}
                                                        id={attachment.id}
                                                        index={index}
                                                        disabled={Boolean(editingId) || disabled || attachment.removed}
                                                        removed={attachment.removed}
                                                        onClick={canOpenAttachment
                                                            ? (event) => {
                                                                if (event.detail > 1) return;
                                                                if (
                                                                    event.target instanceof Element
                                                                    && event.target.closest('button, input, [contenteditable="true"]')
                                                                ) return;
                                                                openAttachment(attachment);
                                                            }
                                                            : undefined}
                                                    >
                                                        <Box className={classes.fileIcon}>
                                                            {getFileIcon(attachment.mime_type, attachment.display_name)}
                                                        </Box>
                                                        <div className={classes.fileInfo}>
                                                            {isEditing ? (
                                                                <TextInput
                                                                    value={editingName}
                                                                    onChange={(event) => {
                                                                        setEditingName(event.currentTarget.value);
                                                                        setEditingError('');
                                                                    }}
                                                                    onKeyDown={(event) => {
                                                                        if (event.key === 'Enter') {
                                                                            event.preventDefault();
                                                                            confirmEditing(attachment);
                                                                        }
                                                                        if (event.key === 'Escape') {
                                                                            event.preventDefault();
                                                                            cancelEditing();
                                                                        }
                                                                    }}
                                                                    size="sm"
                                                                    radius="md"
                                                                    error={editingError || undefined}
                                                                    rightSection={extension
                                                                        ? <Badge size="xs" variant="light" mr={4}>{extension}</Badge>
                                                                        : undefined}
                                                                    rightSectionWidth={extension ? 54 : 24}
                                                                    aria-label="Novo nome do anexo"
                                                                    autoFocus
                                                                />
                                                            ) : (
                                                                <Text
                                                                    fw={600}
                                                                    size="sm"
                                                                    truncate="end"
                                                                    td={attachment.removed ? 'line-through' : undefined}
                                                                    c={attachment.removed ? 'dimmed' : undefined}
                                                                >
                                                                    {attachment.display_name}
                                                                </Text>
                                                            )}
                                                            <Group gap="xs" wrap="nowrap">
                                                                {!attachment.removed && attachment.availability === 'missing' && (
                                                                    <Badge size="xs" color="red" variant="light">Arquivo ausente</Badge>
                                                                )}
                                                                {!attachment.removed && attachment.availability === 'inaccessible' && (
                                                                    <Badge size="xs" color="orange" variant="light">Sem acesso</Badge>
                                                                )}
                                                                {!isEditing && extension && (
                                                                    <Badge size="xs" variant="light">{extension}</Badge>
                                                                )}
                                                                <Text size="xs" c="dimmed">{formatFileSize(attachment.size_bytes)}</Text>
                                                                {attachment.removed && (
                                                                    <Text size="xs" c="orange">Será removido ao salvar</Text>
                                                                )}
                                                            </Group>
                                                            {openingAttachmentId === attachment.id && (
                                                                <Group gap="xs" mt={6} role="status" aria-live="polite">
                                                                    <Loader size={14} />
                                                                    <Text size="xs" c="dimmed">Abrindo…</Text>
                                                                </Group>
                                                            )}
                                                        </div>
                                                        <Group gap={4} wrap="nowrap" className={classes.fileActions}>
                                                            {isEditing ? (
                                                                <>
                                                                    <Tooltip label="Confirmar nome">
                                                                        <ActionIcon
                                                                            variant="light"
                                                                            color="teal"
                                                                            aria-label={`Confirmar nome de ${attachment.display_name}`}
                                                                            disabled={!editingName.trim()}
                                                                            onClick={() => confirmEditing(attachment)}
                                                                        >
                                                                            <IconCheck size={18} />
                                                                        </ActionIcon>
                                                                    </Tooltip>
                                                                    <Tooltip label="Cancelar edição">
                                                                        <ActionIcon
                                                                            variant="subtle"
                                                                            color="gray"
                                                                            aria-label={`Cancelar edição de ${attachment.display_name}`}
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
                                                                        aria-label={`Manter ${attachment.display_name}`}
                                                                        disabled={disabled}
                                                                        onClick={() => restoreAttachment(attachment)}
                                                                    >
                                                                        <IconCheck size={18} />
                                                                    </ActionIcon>
                                                                </Tooltip>
                                                            ) : (
                                                                <>
                                                                    <Tooltip label="Abrir anexo">
                                                                        <ActionIcon
                                                                            variant="subtle"
                                                                            aria-label={`Abrir ${attachment.display_name}`}
                                                                            disabled={!canOpenAttachment}
                                                                            onClick={(event) => {
                                                                                if (event.detail > 1) return;
                                                                                openAttachment(attachment);
                                                                            }}
                                                                        >
                                                                            <IconEye size={18} />
                                                                        </ActionIcon>
                                                                    </Tooltip>
                                                                    <Tooltip label="Mostrar na pasta">
                                                                        <ActionIcon
                                                                            variant="subtle"
                                                                            aria-label={`Mostrar ${attachment.display_name} na pasta`}
                                                                            disabled={!canOpenAttachment}
                                                                            onClick={() => showAttachmentInFolder(attachment)}
                                                                        >
                                                                            <IconFolder size={18} />
                                                                        </ActionIcon>
                                                                    </Tooltip>
                                                                    <Tooltip label="Editar nome">
                                                                        <ActionIcon
                                                                            variant="subtle"
                                                                            aria-label={`Editar nome de ${attachment.display_name}`}
                                                                            disabled={disabled || attachment.removed}
                                                                            onClick={() => startEditing(attachment)}
                                                                        >
                                                                            <IconPencil size={18} />
                                                                        </ActionIcon>
                                                                    </Tooltip>
                                                                    <Tooltip label="Remover anexo">
                                                                        <ActionIcon
                                                                            variant="subtle"
                                                                            color="red"
                                                                            aria-label={`Remover ${attachment.display_name}`}
                                                                            disabled={disabled}
                                                                            onClick={() => removeAttachment(attachment)}
                                                                        >
                                                                            <IconTrash size={18} />
                                                                        </ActionIcon>
                                                                    </Tooltip>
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

export default memo(OrderAttachments);
