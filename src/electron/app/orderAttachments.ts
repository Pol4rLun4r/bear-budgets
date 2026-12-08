import { randomUUID } from "node:crypto";
import { constants as fsConstants } from "node:fs";
import {
    copyFile,
    lstat,
    mkdir,
    readdir,
    rename,
    rm,
    stat,
    writeFile,
} from "node:fs/promises";
import path from "node:path";
import type { Database } from "better-sqlite3";
import { createRepositories } from "../repositories/index.js";
import { success } from "../utils/handleSuccess.js";
import { prepareClipboardImages } from "./clipboardImages.js";
import { logError } from "../utils/logError.js";

const INVALID_FILE_NAME_CHARACTERS = /[<>:"/\\|?*]/;
const RESERVED_FILE_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const UUID_FILE_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?:\.[a-zA-Z0-9]{1,16})?$/i;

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

const isValidStoredFileName = (fileName: string) =>
    isValidFileName(fileName) || UUID_FILE_PATTERN.test(fileName);

const assertValidFileName = (fileName: string) => {
    if (!isValidFileName(fileName)) throw new Error("Informe um nome de arquivo válido.");
};

const getExtension = (fileName: string) => {
    const lowerName = fileName.toLowerCase();
    const compound = [".tar.gz", ".tar.xz", ".tar.bz2", ".tar.zst"]
        .find((extension) => lowerName.endsWith(extension));
    if (compound) return fileName.slice(-compound.length);

    const extension = path.extname(fileName);
    return extension.length > 1 ? extension : "";
};

const normalizeName = (name: string) => name.normalize("NFC").toLocaleLowerCase("pt-BR");

const getAvailability = async (
    filePath: string,
): Promise<OrderAttachment["availability"]> => {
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

export const createOrderAttachmentManager = (db: Database, dataDirectory: string) => {
    const repository = createRepositories(db).order;
    const root = path.join(dataDirectory, "attachments", "orders");
    const quotationRoot = path.join(dataDirectory, "attachments", "quotations");
    const stagingRoot = path.join(root, "staging");
    const orderDirectory = (orderId: number) => path.join(root, String(orderId));
    const storedFilePath = (orderId: number, storageName: string) =>
        path.join(orderDirectory(orderId), storageName);

    const withAvailability = async (orders: Order[]) => Promise.all(orders.map(async (order) => ({
        ...order,
        attachments: await Promise.all(order.attachments.map(async (attachment) => ({
            ...attachment,
            availability: await getAvailability(storedFilePath(order.id, attachment.storage_name)),
        }))),
    })));

    const getAttachment = (orderId: number, attachmentId: string) => {
        if (!Number.isSafeInteger(orderId) || orderId <= 0 || !UUID_PATTERN.test(attachmentId)) {
            throw new Error("O identificador do anexo é inválido.");
        }

        const order = repository.getById(orderId);
        const attachment = order?.attachments.find(({ id }) => id === attachmentId);
        if (!attachment || !isValidStoredFileName(attachment.storage_name)) {
            throw new Error("O anexo não foi encontrado neste pedido.");
        }

        const filePath = storedFilePath(orderId, attachment.storage_name);
        return { attachment, filePath };
    };

    const getDraftOrThrow = (draftId: unknown) => {
        if (typeof draftId !== "string" || !UUID_PATTERN.test(draftId)) {
            throw new Error("O identificador do rascunho de anexos é inválido.");
        }
        const row = db.prepare(`
            SELECT id, order_id, attachments_json
            FROM order_attachment_drafts WHERE id = ?
        `).get(draftId) as { id: string; order_id: number | null; attachments_json: string } | undefined;
        if (!row) throw new Error("O rascunho de anexos não existe mais.");
        const items: unknown = JSON.parse(row.attachments_json);
        if (!Array.isArray(items)) throw new Error("O rascunho contém metadados inválidos.");
        return { ...row, items: items as OrderAttachmentDraftItem[] };
    };

    const saveDraftItems = (draftId: string, items: OrderAttachmentDraftItem[]) => {
        db.prepare("UPDATE order_attachment_drafts SET attachments_json = ? WHERE id = ?")
            .run(JSON.stringify(items), draftId);
    };

    const draftDirectory = (draftId: string) => path.join(stagingRoot, draftId);
    const draftFilePath = (draftId: string, storageName: string) =>
        path.join(draftDirectory(draftId), storageName);

    const getDraft = async (draftId: unknown): Promise<OrderAttachmentDraftItem[]> => {
        const draft = getDraftOrThrow(draftId);
        return Promise.all(draft.items.map(async (item) => {
            if (!item.staged && draft.order_id !== null) {
                return {
                    ...item,
                    availability: await getAvailability(storedFilePath(draft.order_id, item.storage_name)),
                };
            }
            return {
                ...item,
                availability: await getAvailability(draftFilePath(draft.id, item.storage_name)),
            };
        }));
    };

    const createDraft = async (orderId?: number) => {
        if (orderId !== undefined && (!Number.isSafeInteger(orderId) || orderId <= 0)) {
            throw new Error("O identificador do pedido é inválido.");
        }
        const order = orderId === undefined ? undefined : repository.getById(orderId);
        if (orderId !== undefined && !order) throw new Error("O pedido não foi encontrado.");
        const id = randomUUID();
        const items: OrderAttachmentDraftItem[] = [];

        for (const attachment of order?.attachments ?? []) {
            items.push({
                ...attachment,
                availability: await getAvailability(storedFilePath(orderId!, attachment.storage_name)),
                staged: false,
                removed: false,
            });
        }
        db.prepare(`
            INSERT INTO order_attachment_drafts (id, order_id, attachments_json)
            VALUES (?, ?, ?)
        `).run(id, orderId ?? null, JSON.stringify(items));
        return { id, items };
    };

    const addDraftFiles = async (draftId: unknown, filePaths: unknown, replaceExisting = false) => {
        const draft = getDraftOrThrow(draftId);
        if (
            !Array.isArray(filePaths)
            || filePaths.length === 0
            || filePaths.length > 100
            || !filePaths.every((filePath) => typeof filePath === "string" && path.isAbsolute(filePath))
        ) throw new Error("Selecione ao menos um arquivo válido.");
        if (typeof replaceExisting !== "boolean") throw new Error("A opção de substituição é inválida.");

        const items = await getDraft(draft.id);
        const counts = new Map<string, number>();
        filePaths.forEach((filePath) => {
            const name = normalizeName(path.basename(filePath));
            counts.set(name, (counts.get(name) ?? 0) + 1);
        });
        const duplicateNames = [...counts.keys()].filter((name) =>
            (counts.get(name) ?? 0) > 1 || items.some((item) =>
                !item.removed && normalizeName(item.display_name) === name));
        if (duplicateNames.length > 0 && !replaceExisting) {
            throw new Error(`Já existem anexos com estes nomes: ${duplicateNames.map((name) =>
                path.basename(filePaths.find((filePath) => normalizeName(path.basename(filePath)) === name) ?? name),
            ).join(", ")}`);
        }

        const namesToReplace = new Set(duplicateNames);
        const baseItems = items.filter((item) =>
            !item.staged || !namesToReplace.has(normalizeName(item.display_name)),
        ).map((item) => namesToReplace.has(normalizeName(item.display_name))
            ? { ...item, removed: true }
            : item);
        const additions: OrderAttachmentDraftItem[] = [];
        await mkdir(draftDirectory(draft.id), { recursive: true, mode: 0o700 });
        try {
            for (const filePath of filePaths) {
                const originalName = path.basename(filePath);
                assertValidFileName(originalName);
                if (replaceExisting && duplicateNames.includes(normalizeName(originalName))
                    && additions.some((item) => normalizeName(item.display_name) === normalizeName(originalName))) continue;
                const info = await lstat(filePath);
                if (!info.isFile() || info.isSymbolicLink()) {
                    throw new Error(`O caminho selecionado não é um arquivo: ${originalName}`);
                }
                const id = randomUUID();
                const storageName = `${randomUUID()}${getExtension(originalName)}`;
                await copyFile(filePath, draftFilePath(draft.id, storageName));
                additions.push({
                    id,
                    storage_name: storageName,
                    original_name: originalName,
                    display_name: originalName,
                    mime_type: null,
                    size_bytes: info.size,
                    position: baseItems.length + additions.length,
                    created_at: new Date().toISOString(),
                    availability: "available",
                    staged: true,
                    removed: false,
                });
            }
        } catch (error) {
            await Promise.all(additions.map((item) =>
                rm(draftFilePath(draft.id, item.storage_name), { force: true }),
            ));
            throw error;
        }
        const next = [...baseItems, ...additions].map((item, position) => ({ ...item, position }));
        saveDraftItems(draft.id, next);
        return getDraft(draft.id);
    };

    const addClipboardImages = async (draftId: unknown, images: unknown) => {
        const draft = getDraftOrThrow(draftId);
        const preparedImages = prepareClipboardImages(images);
        const currentItems = await getDraft(draft.id);
        const additions: OrderAttachmentDraftItem[] = [];

        await mkdir(draftDirectory(draft.id), { recursive: true, mode: 0o700 });
        try {
            for (const image of preparedImages) {
                const id = randomUUID();
                const storageName = `${randomUUID()}${getExtension(image.fileName)}`;
                const addition: OrderAttachmentDraftItem = {
                    id,
                    storage_name: storageName,
                    original_name: image.fileName,
                    display_name: image.fileName,
                    mime_type: image.mimeType,
                    size_bytes: image.bytes.byteLength,
                    position: currentItems.length + additions.length,
                    created_at: new Date().toISOString(),
                    availability: "available",
                    staged: true,
                    removed: false,
                };
                additions.push(addition);
                await writeFile(
                    draftFilePath(draft.id, storageName),
                    image.bytes,
                    { flag: "wx", mode: 0o600 },
                );
            }
        } catch (error) {
            await Promise.all(additions.map((item) =>
                rm(draftFilePath(draft.id, item.storage_name), { force: true }),
            ));
            throw error;
        }

        const next = [...currentItems, ...additions].map((item, position) => ({
            ...item,
            position,
        }));
        try {
            saveDraftItems(draft.id, next);
        } catch (error) {
            await Promise.all(additions.map((item) =>
                rm(draftFilePath(draft.id, item.storage_name), { force: true }),
            ));
            throw error;
        }

        return getDraft(draft.id);
    };

    const renameDraftAttachment = async (draftId: unknown, attachmentId: unknown, displayName: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (typeof attachmentId !== "string" || typeof displayName !== "string") {
            throw new Error("Os dados para renomear o anexo são inválidos.");
        }
        assertValidFileName(displayName);
        const item = draft.items.find((candidate) => candidate.id === attachmentId);
        if (!item) throw new Error("O anexo não pertence a este rascunho.");
        if (getExtension(displayName).toLocaleLowerCase("pt-BR")
            !== getExtension(item.original_name).toLocaleLowerCase("pt-BR")) {
            throw new Error("O anexo deve manter a extensão do arquivo original.");
        }
        if (draft.items.some((candidate) => candidate.id !== attachmentId && !candidate.removed
            && normalizeName(candidate.display_name) === normalizeName(displayName))) {
            throw new Error("Já existe um anexo com esse nome.");
        }
        saveDraftItems(draft.id, draft.items.map((candidate) =>
            candidate.id === attachmentId
                ? { ...candidate, display_name: displayName, removed: false }
                : candidate,
        ));
        return getDraft(draft.id);
    };

    const removeDraftAttachment = async (draftId: unknown, attachmentId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (typeof attachmentId !== "string") throw new Error("O identificador do anexo é inválido.");
        const item = draft.items.find((candidate) => candidate.id === attachmentId && !candidate.removed);
        if (!item) throw new Error("O anexo não pertence a este rascunho.");
        if (item.staged) {
            await rm(draftFilePath(draft.id, item.storage_name), { force: true });
            saveDraftItems(draft.id, draft.items.filter((candidate) => candidate.id !== attachmentId));
        } else {
            saveDraftItems(draft.id, draft.items.map((candidate) =>
                candidate.id === attachmentId ? { ...candidate, removed: true } : candidate,
            ));
        }
        return getDraft(draft.id);
    };

    const reorderDraftAttachments = async (draftId: unknown, attachmentIds: unknown) => {
        const draft = getDraftOrThrow(draftId);
        const current = draft.items.filter((item) => !item.removed);
        if (
            !Array.isArray(attachmentIds)
            || attachmentIds.length !== current.length
            || !attachmentIds.every((id): id is string => typeof id === "string")
            || new Set(attachmentIds).size !== attachmentIds.length
            || attachmentIds.some((id) => !current.some((item) => item.id === id))
        ) throw new Error("A nova ordem dos anexos é inválida.");
        const order = new Map(attachmentIds.map((id, index) => [id, index]));
        saveDraftItems(draft.id, draft.items.map((item) => ({
            ...item,
            position: order.get(item.id) ?? item.position,
        })).sort((a, b) => a.position - b.position));
        return getDraft(draft.id);
    };

    const discardDraft = async (draftId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        db.prepare("DELETE FROM order_attachment_drafts WHERE id = ?").run(draft.id);
        await rm(draftDirectory(draft.id), { recursive: true, force: true });
        return true;
    };

    const openDraftAttachment = async (draftId: unknown, attachmentId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (typeof attachmentId !== "string") throw new Error("O identificador do anexo é inválido.");
        const item = draft.items.find((candidate) => candidate.id === attachmentId && !candidate.removed);
        if (!item) throw new Error("O anexo não pertence a este rascunho.");
        const filePath = item.staged
            ? draftFilePath(draft.id, item.storage_name)
            : draft.order_id === null
                ? null
                : storedFilePath(draft.order_id, item.storage_name);
        if (!filePath || await getAvailability(filePath) !== "available") {
            throw new Error(`O arquivo "${item.display_name}" não está disponível.`);
        }
        const info = await lstat(filePath);
        if (!info.isFile() || info.isSymbolicLink()) throw new Error("O anexo não é um arquivo regular.");
        return { path: filePath, displayName: item.display_name };
    };

    const showDraftAttachmentInFolder = async (draftId: unknown, attachmentId: unknown) =>
        openDraftAttachment(draftId, attachmentId);

    const copyQuotationAttachmentsToDraft = async (draftId: unknown, quotationId: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (!Number.isSafeInteger(quotationId) || Number(quotationId) <= 0) {
            throw new Error("O identificador do orçamento é inválido.");
        }
        if (draft.order_id !== null && repository.getById(draft.order_id)?.linked_quotation_id !== quotationId) {
            throw new Error("O orçamento informado não está vinculado a este pedido.");
        }
        let attachmentCount = draft.items.filter((item) => !item.removed).length;
        const quoteAttachments = db.prepare(`
            SELECT storage_name, original_name, display_name, mime_type, size_bytes
            FROM quotation_attachments WHERE quotation_id = ? ORDER BY position, id
        `).all(quotationId) as Array<{
            storage_name: string; original_name: string; display_name: string;
            mime_type: string | null; size_bytes: number;
        }>;
        const names = new Set(draft.items.filter((item) => !item.removed)
            .map((item) => normalizeName(item.display_name)));
        const additions: OrderAttachmentDraftItem[] = [];
        await mkdir(draftDirectory(draft.id), { recursive: true, mode: 0o700 });
        try {
            for (const attachment of quoteAttachments) {
                if (names.has(normalizeName(attachment.display_name))) continue;
                if (attachmentCount >= 100) continue;
                if (!isValidStoredFileName(attachment.storage_name)) {
                    throw new Error(`O nome físico do anexo "${attachment.display_name}" é inválido.`);
                }
                const id = randomUUID();
                const storageName = `${randomUUID()}${getExtension(attachment.original_name)}`;
                await copyFile(
                    path.join(quotationRoot, String(quotationId), attachment.storage_name),
                    draftFilePath(draft.id, storageName),
                );
                names.add(normalizeName(attachment.display_name));
                attachmentCount += 1;
                additions.push({
                    id,
                    storage_name: storageName,
                    original_name: attachment.original_name,
                    display_name: attachment.display_name,
                    mime_type: attachment.mime_type,
                    size_bytes: attachment.size_bytes,
                    position: draft.items.length + additions.length,
                    created_at: new Date().toISOString(),
                    availability: "available",
                    staged: true,
                    removed: false,
                });
            }
        } catch (error) {
            await Promise.all(additions.map((item) =>
                rm(draftFilePath(draft.id, item.storage_name), { force: true }),
            ));
            throw error;
        }
        saveDraftItems(draft.id, [...draft.items, ...additions]);
        return {
            items: await getDraft(draft.id),
            copied: additions.length,
            skipped: quoteAttachments.length - additions.length,
        };
    };

    const exportDraftToDirectory = async (draftId: unknown, targetDirectory: unknown) => {
        const draft = getDraftOrThrow(draftId);
        if (typeof targetDirectory !== "string" || !path.isAbsolute(targetDirectory)) {
            throw new Error("Selecione uma pasta válida para exportar os anexos.");
        }
        const targetInfo = await stat(targetDirectory);
        if (!targetInfo.isDirectory()) throw new Error("A pasta selecionada para exportação não é válida.");
        const items = (await getDraft(draft.id)).filter((item) =>
            !item.removed && item.availability === "available");
        if (items.length === 0) throw new Error("Não há anexos disponíveis para exportar.");

        let exportDirectory: string | undefined;
        const baseName = `Pedido ${draft.order_id ?? "novo"}`;
        for (let suffix = 1; suffix <= 100; suffix += 1) {
            const name = suffix === 1 ? baseName : `${baseName} (${suffix})`;
            try {
                exportDirectory = path.join(targetDirectory, name);
                await mkdir(exportDirectory, { mode: 0o700 });
                break;
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
            }
        }
        if (!exportDirectory) throw new Error("Não foi possível criar a pasta dos anexos exportados.");

        try {
            for (const item of items) {
                const stagedPath = draftFilePath(draft.id, item.storage_name);
                const source = await getAvailability(stagedPath) === "available"
                    ? stagedPath
                    : draft.order_id === null
                        ? null
                        : storedFilePath(draft.order_id, item.storage_name);
                if (!source) throw new Error(`O arquivo "${item.display_name}" não está disponível.`);
                await copyFile(source, path.join(exportDirectory, item.display_name));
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
        return { directory: exportDirectory, copied: items.length };
    };

    const commitDraft = async (
        draftId: unknown,
        orderId: number,
        persist: (attachments: OrderAttachment[]) => Promise<Result<Order | undefined>>,
    ) => {
        const draft = getDraftOrThrow(draftId);
        if (draft.order_id !== null && draft.order_id !== orderId) {
            throw new Error("O rascunho pertence a outro pedido.");
        }
        const inputs = await Promise.all(draft.items.filter((item) => !item.removed).map(async (item) => {
            const stagedPath = draftFilePath(draft.id, item.storage_name);
            if (await getAvailability(stagedPath) === "available") {
                return {
                    id: item.staged ? undefined : item.id,
                    display_name: item.display_name,
                    mime_type: item.mime_type,
                    original_name: item.original_name,
                    file_path: stagedPath,
                };
            }
            if (!item.staged && draft.order_id !== null) {
                return { id: item.id, display_name: item.display_name, mime_type: item.mime_type };
            }
            throw new Error(`O arquivo "${item.display_name}" não está disponível.`);
        }));
        const result = await save(orderId, inputs, persist);
        if (!result.success) return result;
        await discardDraft(draft.id);
        return result;
    };

    const save = async (
        orderId: number,
        inputs: OrderAttachmentInput[],
        persist: (attachments: OrderAttachment[]) => Promise<Result<Order | undefined>>,
    ) => {
        const order = repository.getById(orderId);
        if (!order) throw new Error("O pedido não foi encontrado.");
        if (!Array.isArray(inputs) || inputs.length > 100) {
            throw new Error("A lista de anexos do pedido é inválida.");
        }

        const existingById = new Map(order.attachments.map((attachment) => [attachment.id, attachment]));
        const seenIds = new Set<string>();
        const seenNames = new Set<string>();
        const nextAttachments: OrderAttachment[] = [];
        const newFiles: Array<{ source: string; storageName: string }> = [];
        const stagingDirectory = path.join(stagingRoot, `${orderId}-${randomUUID()}`);
        const destinationDirectory = orderDirectory(orderId);

        for (const [position, input] of inputs.entries()) {
            assertValidFileName(input.display_name);
            const normalizedName = normalizeName(input.display_name);
            if (seenNames.has(normalizedName)) {
                throw new Error(`Já existe um anexo com o nome "${input.display_name}".`);
            }
            seenNames.add(normalizedName);

            if (input.file_path !== undefined) {
                if (!path.isAbsolute(input.file_path)) {
                    throw new Error("O caminho de um novo anexo é inválido.");
                }
                const originalName = input.original_name ?? path.basename(input.file_path);
                assertValidFileName(originalName);
                const extension = getExtension(originalName);
                if (getExtension(input.display_name).toLocaleLowerCase("pt-BR") !== extension.toLocaleLowerCase("pt-BR")) {
                    throw new Error("O anexo deve manter a extensão do arquivo original.");
                }

                const sourceInfo = await lstat(input.file_path);
                if (!sourceInfo.isFile()) {
                    throw new Error(`O caminho selecionado não é um arquivo: ${originalName}`);
                }

                const id = randomUUID();
                const storageName = input.display_name;
                newFiles.push({ source: input.file_path, storageName });
                nextAttachments.push({
                    id,
                    storage_name: storageName,
                    original_name: originalName,
                    display_name: input.display_name,
                    mime_type: input.mime_type,
                    size_bytes: sourceInfo.size,
                    position,
                    created_at: new Date().toISOString(),
                    availability: "available",
                });
                continue;
            }

            if (!input.id || seenIds.has(input.id)) {
                throw new Error("Um anexo existente do pedido é inválido.");
            }
            const existing = existingById.get(input.id);
            if (!existing) throw new Error("O anexo informado não pertence a este pedido.");
            if (getExtension(input.display_name).toLocaleLowerCase("pt-BR")
                !== getExtension(existing.original_name).toLocaleLowerCase("pt-BR")) {
                throw new Error("O anexo deve manter a extensão do arquivo original.");
            }
            seenIds.add(input.id);
            const existingPath = storedFilePath(orderId, existing.storage_name);
            const availability = await getAvailability(existingPath);
            if (availability === "inaccessible") {
                throw new Error(`Não foi possível acessar o anexo "${existing.display_name}".`);
            }
            nextAttachments.push({
                ...existing,
                storage_name: availability === "available" ? input.display_name : existing.storage_name,
                display_name: input.display_name,
                position,
            });
        }

        await mkdir(stagingDirectory, { recursive: true, mode: 0o700 });
        await mkdir(destinationDirectory, { recursive: true, mode: 0o700 });
        const movedExisting: Array<{ id: string; originalPath: string; backupPath: string }> = [];
        const installedFiles: Array<{ sourcePath: string; destinationPath: string }> = [];
        const retainedIds = new Set(nextAttachments.map(({ id }) => id));
        const nextById = new Map(nextAttachments.map((attachment) => [attachment.id, attachment]));
        const existingToMove: Array<{ attachment: OrderAttachment; backupPath: string }> = [];

        for (const attachment of order.attachments) {
            const nextAttachment = nextById.get(attachment.id);
            if (nextAttachment && nextAttachment.storage_name === attachment.storage_name) continue;

            const originalPath = storedFilePath(orderId, attachment.storage_name);
            const availability = await getAvailability(originalPath);
            if (availability === "inaccessible") {
                throw new Error(`Não foi possível acessar o anexo "${attachment.display_name}".`);
            }
            if (availability === "available") {
                existingToMove.push({
                    attachment,
                    backupPath: path.join(stagingDirectory, `existing-${randomUUID()}`),
                });
            }
        }

        const movingSourcePaths = new Set(existingToMove.map(({ attachment }) =>
            storedFilePath(orderId, attachment.storage_name)));
        const destinations = [
            ...newFiles.map(({ storageName }) => storedFilePath(orderId, storageName)),
            ...existingToMove.flatMap(({ attachment }) => {
                const nextAttachment = nextById.get(attachment.id);
                return nextAttachment ? [storedFilePath(orderId, nextAttachment.storage_name)] : [];
            }),
        ];
        for (const destination of destinations) {
            const availability = await getAvailability(destination);
            if (
                availability === "inaccessible"
                || (availability === "available" && !movingSourcePaths.has(destination))
            ) {
                throw new Error(`Já existe um arquivo físico chamado "${path.basename(destination)}" neste pedido.`);
            }
        }

        const rollback = async () => {
            const errors: unknown[] = [];
            for (const file of [...installedFiles].reverse()) {
                try {
                    await rename(file.destinationPath, file.sourcePath);
                } catch (error) {
                    errors.push(error);
                }
            }
            for (const file of [...movedExisting].reverse()) {
                try {
                    await rename(file.backupPath, file.originalPath);
                } catch (error) {
                    errors.push(error);
                }
            }
            installedFiles.length = 0;
            movedExisting.length = 0;
            if (errors.length > 0) {
                throw new AggregateError(errors, "Não foi possível restaurar os arquivos dos anexos.");
            }
        };

        try {
            for (const { attachment, backupPath } of existingToMove) {
                const originalPath = storedFilePath(orderId, attachment.storage_name);
                await rename(originalPath, backupPath);
                movedExisting.push({ id: attachment.id, originalPath, backupPath });
            }

            for (const file of newFiles) {
                const stagedPath = path.join(stagingDirectory, `new-${randomUUID()}`);
                await copyFile(file.source, stagedPath);
                const destinationPath = storedFilePath(orderId, file.storageName);
                await rename(stagedPath, destinationPath);
                installedFiles.push({ sourcePath: stagedPath, destinationPath });
            }

            for (const { attachment, backupPath } of existingToMove) {
                const nextAttachment = nextById.get(attachment.id);
                if (!nextAttachment) continue;
                const destinationPath = storedFilePath(orderId, nextAttachment.storage_name);
                await rename(backupPath, destinationPath);
                installedFiles.push({ sourcePath: backupPath, destinationPath });
            }

            const result = await persist(nextAttachments);
            if (!result.success) {
                await rollback();
                return result;
            }

            for (const file of movedExisting) {
                if (nextById.has(file.id)) continue;
                try {
                    await rm(file.backupPath, { force: true });
                } catch (error) {
                    logError(`Order attachment cleanup failed for order ${orderId}: ${String(error)}`);
                }
            }

            const warnings: string[] = [];
            for (const oldAttachment of order.attachments) {
                if (retainedIds.has(oldAttachment.id)) continue;
                if (existingToMove.some(({ attachment }) => attachment.id === oldAttachment.id)) continue;
                try {
                    await rm(storedFilePath(orderId, oldAttachment.storage_name), { force: true });
                } catch (error) {
                    logError(`Order attachment cleanup failed for order ${orderId}: ${String(error)}`);
                    warnings.push(`O anexo "${oldAttachment.display_name}" não pôde ser removido do disco.`);
                }
            }

            return warnings.length > 0 ? { ...result, warnings } : result;
        } catch (error) {
            try {
                await rollback();
            } catch (rollbackError) {
                throw new AggregateError(
                    [error, rollbackError],
                    "Falha ao salvar os anexos e restaurar os arquivos originais.",
                    { cause: rollbackError },
                );
            }
            throw error;
        } finally {
            await rm(stagingDirectory, { recursive: true, force: true });
        }
    };

    const copyQuotationAttachments = async (
        orderId: number,
        quotationId: number,
        existingNames: string[],
        persist: (attachments: OrderAttachment[]) => Promise<Result<Order | undefined>>,
    ): Promise<Result<OrderQuotationAttachmentCopyResult> & { warnings?: string[] }> => {
        if (!Number.isSafeInteger(quotationId) || quotationId <= 0) {
            throw new Error("O identificador do orçamento é inválido.");
        }
        if (!Array.isArray(existingNames) || existingNames.length > 100) {
            throw new Error("A lista de anexos atuais é inválida.");
        }

        const order = repository.getById(orderId);
        if (!order) throw new Error("O pedido não foi encontrado.");
        if (order.linked_quotation_id !== quotationId) {
            throw new Error("O orçamento informado não está vinculado a este pedido.");
        }

        const quotationAttachments = db.prepare(`
            SELECT storage_name, original_name, display_name, mime_type
            FROM quotation_attachments
            WHERE quotation_id = ?
            ORDER BY position, id
        `).all(quotationId) as Array<{
            storage_name: string;
            original_name: string;
            display_name: string;
            mime_type: string | null;
        }>;

        const namesInUse = new Set([
            ...order.attachments.map(({ display_name }) =>
                normalizeName(display_name),
            ),
            ...existingNames.map(normalizeName),
        ]);
        const availableSlots = Math.max(0, 100 - namesInUse.size);
        const inputs = quotationAttachments
            .filter(({ display_name }) => {
                const normalizedName = normalizeName(display_name);
                if (namesInUse.has(normalizedName)) return false;
                namesInUse.add(normalizedName);
                return true;
            })
            .slice(0, availableSlots)
            .map((attachment) => {
                if (!isValidStoredFileName(attachment.storage_name)) {
                    throw new Error("Um arquivo do orçamento possui um identificador inválido.");
                }
                return {
                    display_name: attachment.display_name,
                    mime_type: attachment.mime_type,
                    original_name: attachment.original_name,
                    file_path: path.join(
                        quotationRoot,
                        String(quotationId),
                        attachment.storage_name,
                    ),
                };
            });
        const skipped = quotationAttachments.length - inputs.length;
        if (inputs.length === 0) {
            return success({
                attachments: [],
                copied: 0,
                skipped,
            });
        }

        const existingIds = new Set(order.attachments.map(({ id }) => id));
        const result = await save(orderId, [
            ...order.attachments.map(({ id, display_name, mime_type }) => ({
                id,
                display_name,
                mime_type,
            })),
            ...inputs,
        ], persist);
        if (!result.success) return result;
        if (!result.data) throw new Error("O pedido não foi encontrado após copiar os anexos.");

        return {
            ...result,
            data: {
                attachments: result.data.attachments.filter(({ id }) => !existingIds.has(id)),
                copied: inputs.length,
                skipped,
            },
        };
    };

    const deleteOrder = async (
        orderId: number,
        deleteRecord: () => Result<boolean>,
    ): Promise<Result<boolean> & { warnings?: string[] }> => {
        if (!Number.isSafeInteger(orderId) || orderId <= 0) {
            throw new Error("O identificador do pedido é inválido.");
        }
        const draftIds = db.prepare(`
            SELECT id FROM order_attachment_drafts WHERE order_id = ?
        `).pluck().all(orderId) as string[];
        const directories = [
            orderDirectory(orderId),
            ...draftIds.map(draftDirectory),
        ];
        const movedDirectories: Array<{ source: string; destination: string }> = [];
        const moveDirectoriesToTemporary = async () => {
            try {
                for (const source of directories) {
                    const destination = path.join(root, `.deleting-${randomUUID()}`);
                    try {
                        await rename(source, destination);
                        movedDirectories.push({ source, destination });
                    } catch (error) {
                        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
                    }
                }
            } catch (error) {
                for (const directory of [...movedDirectories].reverse()) {
                    await rename(directory.destination, directory.source);
                }
                movedDirectories.length = 0;
                throw error;
            }
        };
        const restoreDirectories = async () => {
            const errors: unknown[] = [];
            for (const directory of [...movedDirectories].reverse()) {
                try {
                    await rename(directory.destination, directory.source);
                } catch (error) {
                    errors.push(error);
                }
            }
            movedDirectories.length = 0;
            if (errors.length > 0) {
                throw new AggregateError(errors, "Não foi possível restaurar os anexos do pedido.");
            }
        };

        await moveDirectoriesToTemporary();

        try {
            const result = deleteRecord();
            if (!result.success) {
                await restoreDirectories();
                return result;
            }

            const warnings: string[] = [];
            for (const directory of movedDirectories) {
                try {
                    await rm(directory.destination, { recursive: true, force: true });
                } catch (error) {
                    logError(`Order attachment cleanup failed for order ${orderId}: ${String(error)}`);
                    warnings.push("O pedido foi excluído, mas alguns arquivos de anexos não puderam ser removidos.");
                }
            }
            movedDirectories.length = 0;
            return warnings.length > 0 ? { ...result, warnings } : result;
        } catch (error) {
            try {
                await restoreDirectories();
            } catch (rollbackError) {
                throw new AggregateError(
                    [error, rollbackError],
                    "Não foi possível remover nem restaurar os anexos do pedido.",
                    { cause: rollbackError },
                );
            }
            throw error;
        }
    };

    const getFileForOpening = async (orderId: number, attachmentId: string) => {
        const { attachment, filePath } = getAttachment(orderId, attachmentId);
        if (await getAvailability(filePath) !== "available") {
            throw new Error(`O arquivo "${attachment.display_name}" não está disponível.`);
        }
        const info = await lstat(filePath);
        if (!info.isFile() || info.isSymbolicLink()) {
            throw new Error("O caminho do anexo não aponta para um arquivo válido.");
        }
        return { path: filePath, displayName: attachment.display_name };
    };

    const exportToDirectory = async (orderId: number, targetDirectory: string) => {
        const order = repository.getById(orderId);
        if (!order) throw new Error("O pedido não foi encontrado.");
        if (!path.isAbsolute(targetDirectory)) throw new Error("A pasta de destino é inválida.");
        const targetInfo = await stat(targetDirectory);
        if (!targetInfo.isDirectory()) throw new Error("A pasta selecionada para exportação não é válida.");

        const availableAttachments = [];
        for (const attachment of order.attachments) {
            if (await getAvailability(storedFilePath(orderId, attachment.storage_name)) === "available") {
                availableAttachments.push(attachment);
            }
        }
        if (availableAttachments.length === 0) {
            throw new Error("Não há anexos disponíveis para exportar.");
        }

        let exportDirectory: string | undefined;
        const baseName = `Pedido ${orderId}`;
        for (let suffix = 1; suffix <= 100; suffix += 1) {
            const name = suffix === 1 ? baseName : `${baseName} (${suffix})`;
            const candidate = path.join(targetDirectory, name);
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
                await copyFile(
                    storedFilePath(orderId, attachment.storage_name),
                    path.join(exportDirectory, attachment.display_name),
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

    const normalizeStoredFileNames = async (order: Order) => {
        const candidates: Array<{ attachment: OrderAttachment; source: string }> = [];
        for (const attachment of order.attachments) {
            if (
                attachment.storage_name === attachment.display_name
                || !isValidStoredFileName(attachment.storage_name)
                || !isValidFileName(attachment.display_name)
            ) continue;
            const source = storedFilePath(order.id, attachment.storage_name);
            const sourceInfo = await lstat(source).catch((error: NodeJS.ErrnoException) => {
                if (error.code === "ENOENT") return null;
                throw error;
            });
            if (!sourceInfo || !sourceInfo.isFile() || sourceInfo.isSymbolicLink()) continue;
            candidates.push({ attachment, source });
        }
        if (candidates.length === 0) return;

        const safeCandidates: Array<{ attachment: OrderAttachment; source: string; destination: string }> = [];
        for (const candidate of candidates) {
            const destination = storedFilePath(order.id, candidate.attachment.display_name);
            const availability = await getAvailability(destination);
            if (availability === "inaccessible") continue;
            if (availability === "available") continue;
            safeCandidates.push({ ...candidate, destination });
        }
        if (safeCandidates.length === 0) return;

        const copied: string[] = [];
        try {
            for (const file of safeCandidates) {
                await copyFile(file.source, file.destination, fsConstants.COPYFILE_EXCL);
                copied.push(file.destination);
            }
            const movedIds = new Set(safeCandidates.map(({ attachment }) => attachment.id));
            const normalized = order.attachments.map((attachment) => movedIds.has(attachment.id)
                ? { ...attachment, storage_name: attachment.display_name }
                : attachment);
            const updated = repository.updateAttachments(order.id, normalized);
            if (!updated) throw new Error(`Não foi possível atualizar os anexos do pedido ${order.id}.`);
        } catch (error) {
            const cleanupErrors: unknown[] = [];
            for (const filePath of copied) {
                try {
                    await rm(filePath, { force: true });
                } catch (cleanupError) {
                    cleanupErrors.push(cleanupError);
                }
            }
            if (cleanupErrors.length > 0) {
                throw new AggregateError(
                    [error, ...cleanupErrors],
                    `Não foi possível normalizar os anexos nem remover cópias incompletas do pedido ${order.id}.`,
                    { cause: error },
                );
            }
            throw error;
        }

        for (const file of safeCandidates) {
            try {
                await rm(file.source, { force: true });
            } catch (error) {
                logError(`Legacy order attachment cleanup failed for order ${order.id}: ${String(error)}`);
            }
        }
    };

    const cleanupAbandonedFiles = async () => {
        db.prepare("DELETE FROM order_attachment_drafts").run();
        await rm(stagingRoot, { recursive: true, force: true });
        const entries = await readdir(root, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
            if (error.code === "ENOENT") return [];
            throw error;
        });

        for (const entry of entries) {
            const entryPath = path.join(root, entry.name);
            if ((entry.name === ".staging" || entry.name === "staging") && entry.isDirectory()) {
                await rm(entryPath, { recursive: true, force: true });
                continue;
            }
            if (!entry.isDirectory()) continue;
            if (/^\.deleting-order-\d+-[0-9a-f-]+$/i.test(entry.name)) {
                await rm(entryPath, { recursive: true, force: true });
                continue;
            }
            if (!/^\d+$/.test(entry.name)) continue;

            const orderId = Number(entry.name);
            const order = Number.isSafeInteger(orderId) ? repository.getById(orderId) : undefined;
            if (!order) {
                await rm(entryPath, { recursive: true, force: true });
                continue;
            }
            await normalizeStoredFileNames(order);
            const normalizedOrder = repository.getById(orderId);
            const tracked = new Set(normalizedOrder?.attachments.map(({ storage_name }) => storage_name));
            const files = await readdir(entryPath, { withFileTypes: true });
            for (const file of files) {
                if (
                    !file.isFile()
                    || tracked.has(file.name)
                    || !UUID_FILE_PATTERN.test(file.name)
                ) continue;
                try {
                    await rm(path.join(entryPath, file.name), { force: true });
                } catch (error) {
                    logError(`Untracked order attachment cleanup failed: ${String(error)}`);
                }
            }
        }
    };

    return {
        addDraftFiles,
        addClipboardImages,
        cleanupAbandonedFiles,
        copyQuotationAttachmentsToDraft,
        copyQuotationAttachments,
        createDraft,
        discardDraft,
        deleteOrder,
        exportToDirectory,
        exportDraftToDirectory,
        getDraft,
        getFileForOpening,
        openDraftAttachment,
        removeDraftAttachment,
        renameDraftAttachment,
        reorderDraftAttachments,
        save,
        commitDraft,
        showDraftAttachmentInFolder,
        withAvailability,
    };
};

export type OrderAttachmentManager = ReturnType<typeof createOrderAttachmentManager>;
