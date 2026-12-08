import { randomUUID } from "node:crypto";
import {
    constants as fsConstants,
    createReadStream,
    createWriteStream,
    promises as fsPromises,
} from "node:fs";
import {
    copyFile,
    lstat,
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
import { prepareClipboardImages } from "./clipboardImages.js";
import { logError } from "../utils/logError.js";

const COMPOUND_EXTENSIONS = [".tar.gz", ".tar.xz", ".tar.bz2", ".tar.zst"];
const INVALID_FILE_NAME_CHARACTERS = /[<>:"/\\|?*]/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const RESERVED_FILE_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;

const getExtension = (fileName: string) => {
    const lowerName = fileName.toLowerCase();
    const compound = COMPOUND_EXTENSIONS.find((extension) => lowerName.endsWith(extension));
    if (compound) return fileName.slice(-compound.length);

    const extension = path.extname(fileName);
    return extension.length > 1 ? extension : "";
};

const isValidFileName = (fileName: string) =>
    fileName.length > 0
    && fileName.length <= 255
    && fileName !== "."
    && fileName !== ".."
    && !fileName.endsWith(".")
    && !fileName.endsWith(" ")
    && !INVALID_FILE_NAME_CHARACTERS.test(fileName)
    && !RESERVED_FILE_NAME.test(fileName)
    && !Array.from(fileName).some((character) => character.charCodeAt(0) < 32);

const assertValidFileName = (fileName: string) => {
    if (!isValidFileName(fileName)) throw new Error("Informe um nome de arquivo válido.");
};

const getDisplayName = (baseName: string, fileName: string) => {
    const normalizedBaseName = baseName.trim();
    if (!normalizedBaseName) throw new Error("Informe um nome de arquivo válido.");
    const displayName = `${normalizedBaseName}${getExtension(fileName)}`;
    assertValidFileName(displayName);
    return displayName;
};

const normalizeAttachmentName = (fileName: string) =>
    fileName.normalize("NFC").toLowerCase();

const isValidStoredFileName = (fileName: string) =>
    isValidFileName(fileName)
    || /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?:\.[a-zA-Z0-9]{1,16})?$/i
        .test(fileName);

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
    const transactionRoot = path.join(attachmentRoot, "transactions");
    const quotationRoot = path.join(attachmentRoot, "quotations");

    const stagingDirectory = (draftId: string) => path.join(stagingRoot, draftId);
    const transactionDirectory = (draftId: string) =>
        path.join(attachmentRoot, "transactions", draftId);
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
        replaceExisting = false,
    ) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        if (!isValidPathList(filePaths)) {
            throw new Error("Selecione ao menos um arquivo válido.");
        }
        if (typeof replaceExisting !== "boolean") {
            throw new Error("A opção para substituir anexos é inválida.");
        }

        const existingItems = await getDraft(draft.id);
        const inputNameCounts = new Map<string, number>();
        const inputNames = filePaths.map((filePath) => {
            const originalName = path.basename(filePath);
            assertValidFileName(originalName);
            const name = normalizeAttachmentName(originalName);
            inputNameCounts.set(name, (inputNameCounts.get(name) ?? 0) + 1);
            return name;
        });
        const duplicateNames = new Set(
            inputNames.filter((name) =>
                (inputNameCounts.get(name) ?? 0) > 1
                || existingItems.some((item) =>
                    !item.removed && normalizeAttachmentName(item.display_name) === name,
                ),
            ),
        );

        if (duplicateNames.size > 0 && !replaceExisting) {
            const names = [...duplicateNames].map((name) =>
                path.basename(filePaths[inputNames.indexOf(name)]!));
            throw new Error(`Já existem anexos com estes nomes: ${names.join(", ")}`);
        }

        const lastInputIndexByName = new Map<string, number>();
        inputNames.forEach((name, index) => lastInputIndexByName.set(name, index));
        const pathsToAdd = replaceExisting
            ? filePaths.filter((_, index) =>
                lastInputIndexByName.get(inputNames[index]!) === index)
            : filePaths;

        const staged: QuotationAttachmentDraftItem[] = [];
        await mkdir(stagingDirectory(draft.id), { recursive: true, mode: 0o700 });

        for (const sourcePath of pathsToAdd) {
            const sourceInfo = await stat(sourcePath);
            if (!sourceInfo.isFile()) {
                throw new Error(`O caminho selecionado não é um arquivo: ${path.basename(sourcePath)}`);
            }

            const originalName = path.basename(sourcePath);
            assertValidFileName(originalName);
            const id = randomUUID();
            const storageName = id;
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
                    position: repo.getNextDraftPosition(draft.id),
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

        if (duplicateNames.size > 0) {
            const replacedItems = existingItems.filter((item) =>
                !item.removed && duplicateNames.has(normalizeAttachmentName(item.display_name)),
            );
            const removedStagedIds = new Set<string>();
            for (const item of replacedItems) {
                if (item.staged) {
                    if (repo.removeStaged(draft.id, item.id)) {
                        removedStagedIds.add(item.id);
                        await rm(stagedFilePath(draft.id, item.storage_name), { force: true });
                    }
                } else {
                    repo.setDraftChange(draft.id, item.id, { isRemoved: true });
                }
            }

            const replacementByName = new Map(
                staged.map((item) => [normalizeAttachmentName(item.display_name), item.id]),
            );
            const orderedIds: string[] = [];
            const insertedReplacementNames = new Set<string>();
            for (const item of existingItems) {
                if (removedStagedIds.has(item.id)) continue;

                const name = normalizeAttachmentName(item.display_name);
                if (duplicateNames.has(name) && replacementByName.has(name)) {
                    if (!insertedReplacementNames.has(name)) {
                        orderedIds.push(replacementByName.get(name)!);
                        insertedReplacementNames.add(name);
                    }
                    orderedIds.push(item.id);
                    continue;
                }
                orderedIds.push(item.id);
            }
            for (const item of staged) {
                if (!orderedIds.includes(item.id)) orderedIds.push(item.id);
            }
            repo.reorderDraft(draft.id, orderedIds);
        }

        return staged;
    };

    const addClipboardImages = async (draftId: unknown, images: unknown) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        const preparedImages = prepareClipboardImages(images);
        const created: Array<{ id: string; path: string; persisted: boolean }> = [];
        await mkdir(stagingDirectory(draft.id), { recursive: true, mode: 0o700 });

        try {
            for (const image of preparedImages) {
                const id = randomUUID();
                const destination = stagedFilePath(draft.id, id);
                const createdAttachment = { id, path: destination, persisted: false };
                created.push(createdAttachment);
                await fsPromises.writeFile(destination, image.bytes, { flag: "wx", mode: 0o600 });
                repo.createStaged(draft.id, {
                    id,
                    storage_name: id,
                    original_name: image.fileName,
                    display_name: image.fileName,
                    mime_type: image.mimeType,
                    size_bytes: image.bytes.byteLength,
                    position: repo.getNextDraftPosition(draft.id),
                });
                createdAttachment.persisted = true;
            }
        } catch (error) {
            for (const attachment of created) {
                if (attachment.persisted) repo.removeStaged(draft.id, attachment.id);
                await rm(attachment.path, { force: true });
            }
            throw error;
        }

        return getDraft(draft.id);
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
                    quotationFilePath(draft.target_quotation_id, attachment.display_name),
                );
            }
            return {
                id: attachment.id,
                storage_name: attachment.storage_name,
                original_name: attachment.original_name,
                display_name: attachment.display_name,
                mime_type: attachment.mime_type,
                size_bytes: attachment.size_bytes,
                position: attachment.position,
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
                    position: change?.position ?? attachment.position,
                    availability: await getAvailability(quotationFilePath(
                        draft.quotation_id!,
                        draft.target_quotation_id === null
                            ? attachment.storage_name
                            : change?.display_name ?? attachment.display_name,
                    )),
                    staged: false,
                    removed: change?.is_removed === 1,
                } satisfies QuotationAttachmentDraftItem;
            }),
        );

        return [...existing, ...stagedItems].sort((a, b) => a.position - b.position);
    };

    const getFileForOpening = async (draftId: unknown, attachmentId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (typeof attachmentId !== "string") {
            throw new Error("O identificador do anexo é inválido.");
        }

        const attachment = (await getDraft(draft.id)).find((item) =>
            item.id === attachmentId && !item.removed,
        );
        if (!attachment) throw new Error("O anexo não pertence a este rascunho.");
        if (attachment.availability !== "available") {
            throw new Error(`O anexo ${attachment.display_name} não está disponível para abertura.`);
        }
        if (!isValidStoredFileName(attachment.storage_name)) {
            throw new Error("O nome físico do anexo é inválido.");
        }

        const targetQuotationId = draft.target_quotation_id;
        let filePath: string | null;
        if (attachment.staged) {
            const stagedPath = stagedFilePath(draft.id, attachment.storage_name);
            filePath = await getAvailability(stagedPath) === "available"
                ? stagedPath
                : targetQuotationId === null
                    ? null
                    : quotationFilePath(targetQuotationId, attachment.display_name);
        } else {
            const pendingChange = targetQuotationId === null
                ? undefined
                : repo.getDraftChanges(draft.id).find((change) =>
                    change.attachment_id === attachment.id,
                );
            const quotationId = targetQuotationId ?? draft.quotation_id;
            const storageName = targetQuotationId === null
                ? attachment.storage_name
                : pendingChange?.display_name ?? attachment.display_name;
            filePath = quotationId === null
                ? null
                : quotationFilePath(quotationId, storageName);
        }
        if (!filePath) throw new Error("O anexo não pertence a um orçamento salvo.");

        const info = await lstat(filePath);
        if (!info.isFile() || info.isSymbolicLink()) {
            throw new Error("O anexo não é um arquivo regular.");
        }

        return {
            path: filePath,
            displayName: attachment.display_name,
            size: info.size,
        };
    };

    const reorder = async (draftId: unknown, attachmentIds: unknown) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        if (
            !Array.isArray(attachmentIds)
            || !attachmentIds.every((id): id is string => typeof id === "string")
            || new Set(attachmentIds).size !== attachmentIds.length
        ) {
            throw new Error("A nova ordem dos anexos é inválida.");
        }

        const items = await getDraft(draft.id);
        const expectedIds = new Set(items.map((item) => item.id));
        if (
            attachmentIds.length !== items.length
            || attachmentIds.some((id) => !expectedIds.has(id))
        ) {
            throw new Error("A nova ordem deve conter todos os anexos deste rascunho.");
        }

        repo.reorderDraft(draft.id, attachmentIds);
        return getDraft(draft.id);
    };

    const rename = (draftId: unknown, attachmentId: unknown, baseName: unknown) => {
        const draft = getDraftOrThrow(draftId);
        ensureDraftEditable(draft);
        if (typeof attachmentId !== "string" || typeof baseName !== "string") {
            throw new Error("Os dados para renomear o anexo são inválidos.");
        }

        const draftChanges = new Map(
            repo.getDraftChanges(draft.id).map((change) => [change.attachment_id, change]),
        );
        const items = repo.getStagedByDraftId(draft.id).map((item) => ({
            ...item,
            staged: true,
            removed: false,
        }));
        const fullItems = draft.mode === "edit" && draft.quotation_id !== null
            ? [...items, ...repo.getAttachmentsByQuotationId(draft.quotation_id).map((item) => {
                const change = draftChanges.get(item.id);
                return {
                    ...item,
                    display_name: change?.display_name ?? item.display_name,
                    staged: false,
                    removed: change?.is_removed === 1,
                };
            })]
            : items;

        const staged = repo.getStagedByDraftId(draft.id).find((item) => item.id === attachmentId);
        if (staged) {
            const displayName = getDisplayName(baseName, staged.original_name);
            if (fullItems.some((item) =>
                item.id !== staged.id
                && !item.removed
                && normalizeAttachmentName(item.display_name) === normalizeAttachmentName(displayName),
            )) {
                throw new Error("Já existe um anexo com esse nome neste orçamento.");
            }
            repo.updateStagedDisplayName(draft.id, staged.id, displayName);
            return { id: staged.id, display_name: displayName };
        }

        if (!draft.quotation_id) throw new Error("O anexo não pertence a este rascunho.");
        const attachment = repo.getAttachmentById(attachmentId);
        if (!attachment || attachment.quotation_id !== draft.quotation_id) {
            throw new Error("O anexo não pertence a este orçamento.");
        }

        const displayName = getDisplayName(baseName, attachment.original_name);
        if (fullItems.some((item) =>
            item.id !== attachment.id
            && !item.removed
            && normalizeAttachmentName(item.display_name) === normalizeAttachmentName(displayName),
        )) {
            throw new Error("Já existe um anexo com esse nome neste orçamento.");
        }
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
        await rm(transactionDirectory(draft.id), { recursive: true, force: true });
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
        const existingChanges = changes
            .map((change) => ({
                change,
                attachment: repo.getAttachmentById(change.attachment_id),
            }))
            .filter((entry): entry is typeof entry & {
                attachment: NonNullable<typeof entry.attachment>;
            } => entry.attachment !== undefined)
            .filter(({ change, attachment }) =>
                change.is_removed || (
                    change.display_name !== null
                    && change.display_name !== attachment.display_name
                ),
            );
        const moved: Array<{ source: string; destination: string }> = [];
        const markedTargetForThisAttempt = draft.target_quotation_id === null;
        if (markedTargetForThisAttempt) {
            repo.markDraftTarget(draft.id, quotationId);
        }

        try {
            await mkdir(quotationDirectory(quotationId), { recursive: true, mode: 0o700 });
            await mkdir(transactionRoot, { recursive: true, mode: 0o700 });
            await mkdir(transactionDirectory(draft.id), { recursive: true, mode: 0o700 });

            const finalNames = [
                ...staged.map((attachment) => normalizeAttachmentName(attachment.display_name)),
                ...existingChanges
                    .filter(({ change }) => !change.is_removed && change.display_name !== null)
                    .map(({ change }) => normalizeAttachmentName(change.display_name!)),
            ];
            for (const { attachment } of existingChanges) {
                const source = quotationFilePath(quotationId, attachment.storage_name);
                const backup = path.join(transactionDirectory(draft.id), attachment.id);
                const sourceAvailability = await getAvailability(source);
                const backupAvailability = await getAvailability(backup);
                if (sourceAvailability === "inaccessible" || backupAvailability === "inaccessible") {
                    throw new Error(`Não foi possível acessar o anexo ${attachment.display_name}.`);
                }
                if (sourceAvailability === "available" && backupAvailability === "available") {
                    if (!finalNames.includes(normalizeAttachmentName(attachment.storage_name))) {
                        throw new Error(`Há uma cópia temporária inesperada do anexo ${attachment.display_name}.`);
                    }
                    continue;
                }
                if (sourceAvailability === "available") {
                    await fsPromises.rename(source, backup);
                    moved.push({ source, destination: backup });
                } else if (backupAvailability === "available") {
                    moved.push({ source, destination: backup });
                }
            }

            for (const attachment of staged) {
                const source = stagedFilePath(draft.id, attachment.storage_name);
                const destination = quotationFilePath(quotationId, attachment.display_name);
                const sourceAvailability = await getAvailability(source);
                const destinationAvailability = await getAvailability(destination);
                if (sourceAvailability === "inaccessible" || destinationAvailability === "inaccessible") {
                    throw new Error(`Não foi possível acessar o anexo ${attachment.display_name}.`);
                }
                if (sourceAvailability === "available" && destinationAvailability === "available") {
                    throw new Error(`Já existe um arquivo chamado ${attachment.display_name} neste orçamento.`);
                }
                if (sourceAvailability === "available") {
                    await fsPromises.rename(source, destination);
                    moved.push({ source, destination });
                } else if (destinationAvailability !== "available") {
                    throw new Error(`O arquivo temporário não foi encontrado: ${attachment.original_name}`);
                }
            }

            for (const { change, attachment } of existingChanges) {
                if (change.is_removed || change.display_name === null) continue;

                const backup = path.join(transactionDirectory(draft.id), attachment.id);
                const destination = quotationFilePath(quotationId, change.display_name);
                const backupAvailability = await getAvailability(backup);
                const destinationAvailability = await getAvailability(destination);
                if (backupAvailability === "inaccessible" || destinationAvailability === "inaccessible") {
                    throw new Error(`Não foi possível acessar o anexo ${change.display_name}.`);
                }
                if (backupAvailability === "available") {
                    if (destinationAvailability === "available") {
                        throw new Error(`Já existe um arquivo chamado ${change.display_name} neste orçamento.`);
                    }
                    await fsPromises.rename(backup, destination);
                    moved.push({ source: backup, destination });
                } else if (
                    destinationAvailability === "available"
                    && await getAvailability(quotationFilePath(quotationId, attachment.storage_name)) === "missing"
                ) {
                    moved.push({
                        source: quotationFilePath(quotationId, attachment.storage_name),
                        destination: backup,
                    });
                    moved.push({ source: backup, destination });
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
        try {
            await rm(transactionDirectory(draft.id), { recursive: true, force: true });
        } catch (error) {
            const warning = "Não foi possível limpar completamente os arquivos temporários da confirmação.";
            warnings.push(warning);
            logError(`${warning} ${String(error)}`);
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

    const exportDraftToDirectory = async (draftId: unknown, destinationDirectory: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (typeof destinationDirectory !== "string" || !path.isAbsolute(destinationDirectory)) {
            throw new Error("Selecione uma pasta válida para exportar os anexos.");
        }

        const destinationInfo = await stat(destinationDirectory);
        if (!destinationInfo.isDirectory()) {
            throw new Error("A pasta selecionada para exportação não é válida.");
        }

        const draftItems = await getDraft(draft.id);
        const availableAttachments = draftItems.filter((attachment) =>
            !attachment.removed && attachment.availability === "available");
        if (availableAttachments.length === 0) {
            throw new Error("Não há anexos disponíveis para exportar.");
        }

        const baseName = `Orçamento ${draft.quotation_id ?? "novo"}`;
        let exportDirectory: string | undefined;
        for (let suffix = 1; suffix <= 100; suffix += 1) {
            const name = suffix === 1 ? baseName : `${baseName} (${suffix})`;
            const candidate = path.join(destinationDirectory, name);
            try {
                await mkdir(candidate, { mode: 0o700 });
                exportDirectory = candidate;
                break;
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
            }
        }
        if (!exportDirectory) {
            throw new Error("Não foi possível criar uma pasta exclusiva para os anexos exportados.");
        }

        try {
            for (const attachment of availableAttachments) {
                let sourcePath: string;
                if (attachment.staged) {
                    sourcePath = stagedFilePath(draft.id, attachment.storage_name);
                } else {
                    if (draft.quotation_id === null) {
                        throw new Error("O anexo exportado não pertence a um orçamento salvo.");
                    }
                    const committed = repo.getAttachmentById(attachment.id);
                    if (!committed || committed.quotation_id !== draft.quotation_id) {
                        throw new Error("O anexo não pertence mais a este orçamento.");
                    }
                    sourcePath = quotationFilePath(draft.quotation_id, committed.storage_name);
                }
                await copyFile(
                    sourcePath,
                    path.join(exportDirectory, attachment.display_name),
                    fsConstants.COPYFILE_EXCL,
                );
            }
        } catch (error) {
            try {
                await rm(exportDirectory, { recursive: true, force: true });
            } catch (cleanupError) {
                throw new AggregateError(
                    [error, cleanupError],
                    "Falha ao exportar os anexos e limpar a pasta incompleta.",
                    { cause: cleanupError },
                );
            }
            throw error;
        }

        return { directory: exportDirectory, copied: availableAttachments.length };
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
            ...draftIds.flatMap((id) => [stagingDirectory(id), transactionDirectory(id)]),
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
        await cleanDirectory(transactionRoot, (name) =>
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
                    || !isValidStoredFileName(file.name)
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
                if (!file.isFile() || trackedNames.has(file.name) || !UUID_PATTERN.test(file.name)) {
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
        addClipboardImages,
        getDraft,
        getFileForOpening,
        rename,
        remove,
        reorder,
        discardDraft,
        commitDraft,
        list,
        exportDraftToDirectory,
        deleteQuotation,
        cleanupAbandonedDeletions,
        attachmentRoot,
    };
};

export type QuotationAttachmentManager = ReturnType<typeof createQuotationAttachmentManager>;
