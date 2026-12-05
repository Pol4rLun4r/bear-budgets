import { randomUUID } from "node:crypto";
import { createReadStream, createWriteStream, promises as fsPromises } from "node:fs";
import {
    mkdir,
    readdir,
    rm,
    stat,
} from "node:fs/promises";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";
import type { Database } from "better-sqlite3";
import quotationAttachmentsRepository from "../repositories/quotationAttachments.repository.js";
import { logError } from "../utils/logError.js";

const COMPOUND_EXTENSIONS = [".tar.gz", ".tar.xz", ".tar.bz2", ".tar.zst"];
const INVALID_FILE_NAME_CHARACTERS = /[<>:"/\\|?*]/;
const STORAGE_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?:\.[a-zA-Z0-9]{1,16})?$/i;

const getExtension = (fileName: string) => {
    const lowerName = fileName.toLowerCase();
    const compound = COMPOUND_EXTENSIONS.find((extension) => lowerName.endsWith(extension));
    if (compound) return fileName.slice(-compound.length);

    const extension = path.extname(fileName);
    return extension.length > 1 ? extension : "";
};

const getDisplayName = (baseName: string, fileName: string) => {
    const extension = getExtension(fileName);
    const normalizedName = baseName.trim();
    if (
        !normalizedName
        || normalizedName.endsWith(".")
        || normalizedName.endsWith(" ")
        || INVALID_FILE_NAME_CHARACTERS.test(normalizedName)
        || Array.from(normalizedName).some((character) => character.charCodeAt(0) < 32)
    ) {
        throw new Error("Informe um nome de arquivo válido.");
    }

    return `${normalizedName}${extension}`;
};

const createStorageName = (id: string, fileName: string) => {
    const extension = getExtension(fileName).slice(1);
    const safeExtension = /^[a-zA-Z0-9]{1,16}$/.test(extension) ? `.${extension}` : "";
    return `${id}${safeExtension}`;
};

const getAvailability = async (
    filePath: string,
): Promise<QuotationAttachment["availability"]> => {
    try {
        const info = await stat(filePath);
        return info.isFile() ? "available" : "inaccessible";
    } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (code === "ENOENT") return "missing";
        if (code === "EACCES" || code === "EPERM") return "inaccessible";
        throw error;
    }
};

const isValidDraftId = (draftId: unknown): draftId is string =>
    typeof draftId === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(draftId);

const isValidPathList = (filePaths: unknown): filePaths is string[] =>
    Array.isArray(filePaths)
    && filePaths.length > 0
    && filePaths.length <= 100
    && filePaths.every((filePath) => typeof filePath === "string" && path.isAbsolute(filePath));

export const createQuotationAttachmentManager = (db: Database, dataDirectory: string) => {
    const repo = quotationAttachmentsRepository(db);
    const attachmentRoot = path.join(dataDirectory, "attachments");
    const stagingRoot = path.join(attachmentRoot, "staging");
    const quotationRoot = path.join(attachmentRoot, "quotations");

    const stagingDirectory = (draftId: string) => path.join(stagingRoot, draftId);
    const quotationDirectory = (quotationId: number) =>
        path.join(quotationRoot, String(quotationId));
    const stagedFilePath = (draftId: string, storageName: string) =>
        path.join(stagingDirectory(draftId), storageName);
    const quotationFilePath = (quotationId: number, storageName: string) =>
        path.join(quotationDirectory(quotationId), storageName);

    const getDraftOrThrow = (draftId: unknown) => {
        if (!isValidDraftId(draftId)) throw new Error("O identificador do rascunho é inválido.");
        const draft = repo.getDraft(draftId);
        if (!draft) throw new Error("O rascunho dos anexos não existe mais.");
        return draft;
    };

    const ensureDraftEditable = (draft: { target_quotation_id: number | null }) => {
        if (draft.target_quotation_id !== null) {
            throw new Error("Os anexos deste orçamento estão sendo finalizados e não podem ser alterados.");
        }
    };

    const createDraft = (mode: QuotationAttachmentDraftMode, quotationId?: number) => {
        if (mode !== "create" && mode !== "edit") {
            throw new Error("O modo do rascunho de anexos é inválido.");
        }
        if (
            (mode === "edit" && (
                typeof quotationId !== "number"
                || !Number.isSafeInteger(quotationId)
                || quotationId <= 0
            ))
            || (mode === "create" && quotationId !== undefined)
        ) {
            throw new Error("Os dados do rascunho de anexos são inválidos.");
        }
        if (mode === "edit" && !repo.quotationExists(quotationId!)) {
            throw new Error("O orçamento não foi encontrado.");
        }

        const id = randomUUID();
        repo.createDraft(id, mode, quotationId);
        return { id };
    };

    const addFiles = async (
        draftId: unknown,
        filePaths: unknown,
        onProgress?: (progress: QuotationAttachmentCopyProgress) => void,
    ) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        if (!isValidPathList(filePaths)) {
            throw new Error("Selecione ao menos um arquivo válido.");
        }

        const staged: QuotationAttachmentDraftItem[] = [];
        await mkdir(stagingDirectory(draft.id), { recursive: true, mode: 0o700 });

        for (const sourcePath of filePaths) {
            const sourceInfo = await stat(sourcePath);
            if (!sourceInfo.isFile()) {
                throw new Error(`O caminho selecionado não é um arquivo: ${path.basename(sourcePath)}`);
            }

            const originalName = path.basename(sourcePath);
            const id = randomUUID();
            const storageName = createStorageName(id, originalName);
            const destination = stagedFilePath(draft.id, storageName);
            let bytesCopied = 0;
            const progressTransform = new Transform({
                transform(chunk: Buffer, _encoding, callback) {
                    bytesCopied += chunk.length;
                    onProgress?.({
                        draftId: draft.id,
                        attachmentId: id,
                        fileName: originalName,
                        bytesCopied,
                        totalBytes: sourceInfo.size,
                    });
                    callback(null, chunk);
                },
            });

            try {
                onProgress?.({
                    draftId: draft.id,
                    attachmentId: id,
                    fileName: originalName,
                    bytesCopied: 0,
                    totalBytes: sourceInfo.size,
                });
                await pipeline(
                    createReadStream(sourcePath),
                    progressTransform,
                    createWriteStream(destination, { flags: "wx", mode: 0o600 }),
                );
                const copiedInfo = await stat(destination);
                if (copiedInfo.size !== sourceInfo.size) {
                    throw new Error(`O arquivo mudou durante a cópia: ${originalName}`);
                }

                const stagedAttachment = {
                    id,
                    storage_name: storageName,
                    original_name: originalName,
                    display_name: originalName,
                    mime_type: null,
                    size_bytes: copiedInfo.size,
                };
                repo.createStaged(draft.id, stagedAttachment);
                onProgress?.({
                    draftId: draft.id,
                    attachmentId: id,
                    fileName: originalName,
                    bytesCopied: copiedInfo.size,
                    totalBytes: sourceInfo.size,
                });
                staged.push({
                    ...stagedAttachment,
                    availability: "available",
                    staged: true,
                    removed: false,
                });
            } catch (error) {
                await rm(destination, { force: true });
                throw error;
            }
        }

        return staged;
    };

    const getDraft = async (draftId: unknown): Promise<QuotationAttachmentDraftItem[]> => {
        const draft = getDraftOrThrow(draftId);
        const staged = repo.getStagedByDraftId(draft.id);
        const stagedItems = await Promise.all(staged.map(async (attachment) => {
            let availability = await getAvailability(
                stagedFilePath(draft.id, attachment.storage_name),
            );
            if (availability === "missing" && draft.target_quotation_id !== null) {
                availability = await getAvailability(
                    quotationFilePath(draft.target_quotation_id, attachment.storage_name),
                );
            }
            return {
                id: attachment.id,
                storage_name: attachment.storage_name,
                original_name: attachment.original_name,
                display_name: attachment.display_name,
                mime_type: attachment.mime_type,
                size_bytes: attachment.size_bytes,
                availability,
                staged: true,
                removed: false,
            } satisfies QuotationAttachmentDraftItem;
        }));

        if (draft.mode === "create" || draft.quotation_id === null) return stagedItems;

        const changes = new Map(
            repo.getDraftChanges(draft.id).map((change) => [change.attachment_id, change]),
        );
        const existing = await Promise.all(
            repo.getAttachmentsByQuotationId(draft.quotation_id).map(async (attachment) => {
                const change = changes.get(attachment.id);
                return {
                    ...attachment,
                    display_name: change?.display_name ?? attachment.display_name,
                    availability: await getAvailability(
                        quotationFilePath(draft.quotation_id!, attachment.storage_name),
                    ),
                    staged: false,
                    removed: change?.is_removed === 1,
                } satisfies QuotationAttachmentDraftItem;
            }),
        );

        return [...existing, ...stagedItems];
    };

    const rename = (draftId: unknown, attachmentId: unknown, baseName: unknown) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        if (typeof attachmentId !== "string" || typeof baseName !== "string") {
            throw new Error("Os dados para renomear o anexo são inválidos.");
        }

        const staged = repo.getStagedByDraftId(draft.id).find((item) => item.id === attachmentId);
        if (staged) {
            const displayName = getDisplayName(baseName, staged.original_name);
            repo.updateStagedDisplayName(draft.id, staged.id, displayName);
            return { id: staged.id, display_name: displayName };
        }

        if (!draft.quotation_id) throw new Error("O anexo não pertence a este rascunho.");
        const attachment = repo.getAttachmentById(attachmentId);
        if (!attachment || attachment.quotation_id !== draft.quotation_id) {
            throw new Error("O anexo não pertence a este orçamento.");
        }

        const displayName = getDisplayName(baseName, attachment.original_name);
        repo.setDraftChange(draft.id, attachment.id, { displayName, isRemoved: false });
        return { id: attachment.id, display_name: displayName };
    };

    const remove = async (draftId: unknown, attachmentId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        if (typeof attachmentId !== "string") {
            throw new Error("O identificador do anexo é inválido.");
        }

        const staged = repo.getStagedByDraftId(draft.id).find((item) => item.id === attachmentId);
        if (staged) {
            const removed = repo.removeStaged(draft.id, staged.id);
            if (removed) {
                await rm(stagedFilePath(draft.id, staged.storage_name), { force: true });
            }
            return removed;
        }

        if (!draft.quotation_id) throw new Error("O anexo não pertence a este rascunho.");
        const attachment = repo.getAttachmentById(attachmentId);
        if (!attachment || attachment.quotation_id !== draft.quotation_id) {
            throw new Error("O anexo não pertence a este orçamento.");
        }

        repo.setDraftChange(draft.id, attachment.id, { isRemoved: true });
        return true;
    };

    const discardDraft = async (draftId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        await rm(stagingDirectory(draft.id), { recursive: true, force: true });
        repo.deleteDraft(draft.id);
        return true;
    };

    const commitDraft = async (
        draftId: unknown,
        quotationId: unknown,
        expectedMode: unknown,
    ) => {
        const draft = getDraftOrThrow(draftId);
        if (expectedMode !== "create" && expectedMode !== "edit") {
            throw new Error("O modo do rascunho de anexos é inválido.");
        }
        if (draft.mode !== expectedMode) {
            throw new Error("O rascunho não corresponde ao modo de salvamento do orçamento.");
        }
        if (!Number.isSafeInteger(quotationId) || !quotationId || typeof quotationId !== "number") {
            throw new Error("O identificador do orçamento é inválido.");
        }
        if (!repo.quotationExists(quotationId)) {
            throw new Error("O orçamento não foi encontrado.");
        }
        if (draft.mode === "edit" && draft.quotation_id !== quotationId) {
            throw new Error("O rascunho pertence a outro orçamento.");
        }
        if (
            draft.target_quotation_id !== null
            && draft.target_quotation_id !== quotationId
        ) {
            throw new Error("O rascunho já está vinculado a outro orçamento.");
        }

        const staged = repo.getStagedByDraftId(draft.id);
        const changes = draft.mode === "edit" ? repo.getDraftChanges(draft.id) : [];
        const removedAttachments = changes
            .filter((change) => change.is_removed)
            .map((change) => repo.getAttachmentById(change.attachment_id))
            .filter((attachment): attachment is NonNullable<typeof attachment> => attachment !== undefined);
        const moved: Array<{ source: string; destination: string }> = [];
        const markedTargetForThisAttempt = draft.target_quotation_id === null;
        if (markedTargetForThisAttempt) {
            repo.markDraftTarget(draft.id, quotationId);
        }

        try {
            await mkdir(quotationDirectory(quotationId), { recursive: true, mode: 0o700 });
            for (const attachment of staged) {
                const source = stagedFilePath(draft.id, attachment.storage_name);
                const destination = quotationFilePath(quotationId, attachment.storage_name);
                if (await getAvailability(source) === "available") {
                    await fsPromises.rename(source, destination);
                    moved.push({ source, destination });
                } else if (await getAvailability(destination) !== "available") {
                    throw new Error(`O arquivo temporário não foi encontrado: ${attachment.original_name}`);
                }
            }

            repo.commitDraft(draft.id, quotationId);
        } catch (error) {
            const rollbackErrors: unknown[] = [];
            for (const file of moved.reverse()) {
                try {
                    await mkdir(path.dirname(file.source), { recursive: true, mode: 0o700 });
                    await fsPromises.rename(file.destination, file.source);
                } catch (rollbackError) {
                    rollbackErrors.push(rollbackError);
                }
            }
            if (rollbackErrors.length > 0) {
                throw new AggregateError(
                    [error, ...rollbackErrors],
                    "Falha ao confirmar os anexos e restaurar os arquivos temporários.",
                    { cause: error },
                );
            }
            if (draft.mode === "create" && markedTargetForThisAttempt) {
                try {
                    repo.clearDraftTarget(draft.id, quotationId);
                } catch (resetError) {
                    throw new AggregateError(
                        [error, resetError],
                        "Falha ao confirmar os anexos e restaurar o rascunho de criação.",
                        { cause: resetError },
                    );
                }
            }
            throw error;
        }

        const warnings: string[] = [];
        for (const change of changes) {
            if (!change.is_removed) continue;
            const attachment = removedAttachments.find((item) => item.id === change.attachment_id);
            if (attachment) {
                try {
                    await rm(quotationFilePath(quotationId, attachment.storage_name), { force: true });
                } catch (error) {
                    const warning = `Não foi possível remover o arquivo ${attachment.display_name} do disco.`;
                    warnings.push(warning);
                    logError(`${warning} ${String(error)}`);
                }
            }
        }

        try {
            await rm(stagingDirectory(draft.id), { recursive: true, force: true });
        } catch (error) {
            const warning = "Não foi possível limpar completamente os arquivos temporários do rascunho.";
            warnings.push(warning);
            logError(`${warning} ${String(error)}`);
        }
        return {
            committed: staged.length,
            quotationId,
            ...(warnings.length === 0 ? {} : { warnings }),
        };
    };

    const list = async (quotationId: unknown): Promise<QuotationAttachment[]> => {
        if (typeof quotationId !== "number" || !Number.isSafeInteger(quotationId) || quotationId <= 0) {
            throw new Error("O identificador do orçamento é inválido.");
        }

        return Promise.all(repo.getAttachmentsByQuotationId(quotationId).map(async (attachment) => ({
            ...attachment,
            availability: await getAvailability(
                quotationFilePath(quotationId, attachment.storage_name),
            ),
        })));
    };

    const deleteQuotation = async <T extends { success: boolean }>(
        quotationId: unknown,
        deleteQuotationRecord: () => T,
    ): Promise<T> => {
        const draftIds = typeof quotationId === "number" && quotationId > 0
            ? repo.getDraftIdsByQuotationId(quotationId)
            : [];
        const result = deleteQuotationRecord();
        if (!result.success || typeof quotationId !== "number" || quotationId <= 0) return result;

        const directories = [
            quotationDirectory(quotationId),
            ...draftIds.map(stagingDirectory),
        ];
        await Promise.all(directories.map(async (directory) => {
            try {
                await rm(directory, { recursive: true, force: true });
            } catch (error) {
                logError(`Attachment cleanup failed after deleting quotation ${quotationId}: ${String(error)}`);
            }
        }));
        return result;
    };

    const cleanupOrphanedFiles = async () => {
        const cleanDirectory = async (
            directory: string,
            shouldKeep: (name: string) => boolean,
        ) => {
            let entries;
            try {
                entries = await readdir(directory, { withFileTypes: true });
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
                throw error;
            }

            for (const entry of entries) {
                if (!entry.isDirectory() || shouldKeep(entry.name)) continue;
                try {
                    await rm(path.join(directory, entry.name), { recursive: true, force: true });
                } catch (error) {
                    logError(`Orphaned attachment cleanup failed: ${String(error)}`);
                }
            }
        };

        await cleanDirectory(quotationRoot, (name) =>
            /^\d+$/.test(name)
            && Number.isSafeInteger(Number(name))
            && repo.quotationExists(Number(name)));
        await cleanDirectory(stagingRoot, (name) =>
            isValidDraftId(name) && repo.draftExists(name));

        const quotationDirectories = await readdir(quotationRoot, { withFileTypes: true })
            .catch((error: NodeJS.ErrnoException) => {
                if (error.code === "ENOENT") return [];
                throw error;
            });
        for (const directory of quotationDirectories) {
            if (!directory.isDirectory() || !/^\d+$/.test(directory.name)) continue;
            const quotationId = Number(directory.name);
            if (!Number.isSafeInteger(quotationId) || !repo.quotationExists(quotationId)) continue;
            const trackedNames = new Set(repo.getStorageNamesByQuotationId(quotationId));
            for (const storageName of repo.getPendingStorageNamesByQuotationId(quotationId)) {
                trackedNames.add(storageName);
            }
            const files = await readdir(path.join(quotationRoot, directory.name), {
                withFileTypes: true,
            });
            for (const file of files) {
                if (
                    !file.isFile()
                    || trackedNames.has(file.name)
                    || !STORAGE_NAME_PATTERN.test(file.name)
                ) continue;
                try {
                    await rm(path.join(quotationRoot, directory.name, file.name), { force: true });
                } catch (error) {
                    logError(`Untracked quotation attachment cleanup failed: ${String(error)}`);
                }
            }
        }

        const stagingDirectories = await readdir(stagingRoot, { withFileTypes: true })
            .catch((error: NodeJS.ErrnoException) => {
                if (error.code === "ENOENT") return [];
                throw error;
            });
        for (const directory of stagingDirectories) {
            if (!directory.isDirectory() || !isValidDraftId(directory.name)) continue;
            const trackedNames = new Set(repo.getStagedStorageNamesByDraftId(directory.name));
            const files = await readdir(path.join(stagingRoot, directory.name), {
                withFileTypes: true,
            });
            for (const file of files) {
                if (!file.isFile() || trackedNames.has(file.name) || !STORAGE_NAME_PATTERN.test(file.name)) {
                    continue;
                }
                try {
                    await rm(path.join(stagingRoot, directory.name, file.name), { force: true });
                } catch (error) {
                    logError(`Untracked staged attachment cleanup failed: ${String(error)}`);
                }
            }
        }
    };

    const cleanupAbandonedDeletions = async () => {
        let entries;
        try {
            entries = await readdir(attachmentRoot, { withFileTypes: true });
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
            throw error;
        }

        const abandoned = entries.filter((entry) =>
            entry.isDirectory() && /^\.deleting-[0-9a-f-]+$/i.test(entry.name));
        for (const entry of abandoned) {
            try {
                await rm(path.join(attachmentRoot, entry.name), { recursive: true, force: true });
            } catch (error) {
                logError(`Abandoned attachment cleanup failed: ${String(error)}`);
            }
        }

        for (const draft of repo.getPendingDrafts()) {
            if (draft.target_quotation_id === null) continue;
            try {
                await commitDraft(draft.id, draft.target_quotation_id, draft.mode);
            } catch (error) {
                logError(`Pending attachment commit recovery failed for draft ${draft.id}: ${String(error)}`);
            }
        }
        await cleanupOrphanedFiles();
    };

    return {
        createDraft,
        addFiles,
        getDraft,
        rename,
        remove,
        discardDraft,
        commitDraft,
        list,
        deleteQuotation,
        cleanupAbandonedDeletions,
        attachmentRoot,
    };
};

export type QuotationAttachmentManager = ReturnType<typeof createQuotationAttachmentManager>;
