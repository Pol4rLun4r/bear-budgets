import * as Database from "better-sqlite3";
import type { Database as DatabaseType } from "better-sqlite3";
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback } from "node:crypto";
import {
    chmod,
    lstat,
    mkdir,
    open,
    rename,
    rm,
    writeFile,
} from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const TRANSFER_MAGIC_V1 = Buffer.from("BBTRANS1");
const TRANSFER_MAGIC_V2 = Buffer.from("BBTRANS2");
const TRANSFER_SALT_LENGTH = 16;
const TRANSFER_BASE_HEADER_LENGTH = TRANSFER_MAGIC_V1.length + TRANSFER_SALT_LENGTH;
const TRANSFER_V2_HEADER_LENGTH = TRANSFER_BASE_HEADER_LENGTH + 8;
const ATTACHMENT_HASH_LENGTH = 32;
const MAX_MANIFEST_LENGTH = 16 * 1024 * 1024;
const MAX_ATTACHMENT_COUNT = 100_000;
const UUID_STORAGE_NAME_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}(?:\.[a-zA-Z0-9]{1,16})?$/i;
const INVALID_STORAGE_NAME_CHARACTERS = /[<>:"/\\|?*]/;
const RESERVED_STORAGE_NAME = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const MINIMUM_PASSWORD_LENGTH = 12;
const MAXIMUM_PASSWORD_LENGTH = 1024;

const isValidStorageName = (storageName: string) => (
    storageName.length > 0
    && storageName.length <= 255
    && storageName !== "."
    && storageName !== ".."
    && !storageName.endsWith(".")
    && !storageName.endsWith(" ")
    && !INVALID_STORAGE_NAME_CHARACTERS.test(storageName)
    && !RESERVED_STORAGE_NAME.test(storageName)
    && !Array.from(storageName).some((character) => character.charCodeAt(0) < 32)
) || UUID_STORAGE_NAME_PATTERN.test(storageName);

const normalizeStorageName = (storageName: string) =>
    storageName.normalize("NFC").toLowerCase();

interface TransferAttachmentEntry {
    quotationId: number;
    storageName: string;
    sizeBytes: number;
}

interface TransferAttachmentFile extends TransferAttachmentEntry {
    sourcePath: string;
}

const configureSqlCipher = (database: DatabaseType, key: Buffer) => {
    database.pragma("cipher='sqlcipher'");
    database.pragma("legacy=4");
    database.key(key);
};

const validateTransferDatabase = (database: DatabaseType) => {
    const integrity = database.pragma("integrity_check") as Array<{
        integrity_check: string;
    }>;
    const expectedTables = database.prepare(`
        SELECT COUNT(*) AS count
        FROM sqlite_master
        WHERE type = 'table' AND name IN ('quotations', 'item_references')
    `).pluck().get() as number;

    if (integrity[0]?.integrity_check !== "ok" || expectedTables !== 2) {
        throw new Error("O arquivo não contém um banco Bear Budgets válido.");
    }
};

const getTransferKey = async (password: string, salt: Buffer) => {
    if (
        typeof password !== "string" ||
        password.length < MINIMUM_PASSWORD_LENGTH ||
        password.length > MAXIMUM_PASSWORD_LENGTH
    ) {
        throw new Error("Use uma senha de transferência com 12 a 1024 caracteres.");
    }

    return new Promise<Buffer>((resolve, reject) => {
        scryptCallback(
            password,
            salt,
            32,
            { N: 32_768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 },
            (error, key) => {
                if (error) {
                    reject(error);
                    return;
                }
                resolve(key);
            },
        );
    });
};

const createTemporaryDatabasePath = (directory: string) =>
    path.join(directory, `database-transfer-${randomUUID()}.tmp`);

const readAt = async (file: FileHandle, position: number, length: number) => {
    const buffer = Buffer.alloc(length);
    let bytesRead = 0;
    while (bytesRead < length) {
        const result = await file.read(
            buffer,
            bytesRead,
            length - bytesRead,
            position + bytesRead,
        );
        if (result.bytesRead === 0) {
            throw new Error("O arquivo de transferência está incompleto.");
        }
        bytesRead += result.bytesRead;
    }
    return buffer;
};

const isSafeDirectory = async (directory: string) => {
    try {
        const info = await lstat(directory);
        if (info.isSymbolicLink() || !info.isDirectory()) {
            throw new Error(`O diretório de anexos não é seguro: ${directory}`);
        }
        return true;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        throw error;
    }
};

const listTransferAttachments = async (
    database: DatabaseType,
    attachmentsDirectory: string,
): Promise<TransferAttachmentFile[]> => {
    if (!await isSafeDirectory(attachmentsDirectory)) return [];

    const quotationRoot = path.join(attachmentsDirectory, "quotations");
    if (!await isSafeDirectory(quotationRoot)) return [];

    const rows = database.prepare(`
        SELECT quotation_id, storage_name
        FROM quotation_attachments
        ORDER BY quotation_id, storage_name
    `).all() as Array<{ quotation_id: number; storage_name: string }>;
    if (rows.length > MAX_ATTACHMENT_COUNT) {
        throw new Error("A transferência excede o limite de anexos suportado.");
    }

    const attachments: TransferAttachmentFile[] = [];
    const seenNames = new Set<string>();
    for (const row of rows) {
        if (
            !Number.isSafeInteger(row.quotation_id)
            || row.quotation_id <= 0
            || !isValidStorageName(row.storage_name)
        ) {
            throw new Error("O banco contém uma identificação de anexo inválida.");
        }
        const key = `${row.quotation_id}/${normalizeStorageName(row.storage_name)}`;
        if (seenNames.has(key)) {
            throw new Error("O banco contém nomes de anexos repetidos no mesmo orçamento.");
        }
        seenNames.add(key);

        const quotationDirectory = path.join(quotationRoot, String(row.quotation_id));
        if (!await isSafeDirectory(quotationDirectory)) continue;
        const sourcePath = path.join(quotationDirectory, row.storage_name);
        let info;
        try {
            info = await lstat(sourcePath);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
            throw error;
        }
        if (info.isSymbolicLink() || !info.isFile()) {
            throw new Error(`O anexo não é um arquivo regular: ${row.storage_name}`);
        }
        if (!Number.isSafeInteger(info.size) || info.size < 0) {
            throw new Error(`O tamanho do anexo não é suportado: ${row.storage_name}`);
        }

        attachments.push({
            quotationId: row.quotation_id,
            storageName: row.storage_name,
            sizeBytes: info.size,
            sourcePath,
        });
    }
    return attachments;
};

const parseManifest = (contents: Buffer): TransferAttachmentEntry[] => {
    let value: unknown;
    try {
        value = JSON.parse(contents.toString("utf8"));
    } catch (error) {
        throw new Error("O manifesto dos anexos da transferência está inválido.", { cause: error });
    }
    if (!Array.isArray(value) || value.length > MAX_ATTACHMENT_COUNT) {
        throw new Error("O manifesto dos anexos da transferência está inválido.");
    }

    const seen = new Set<string>();
    return value.map((entry: unknown) => {
        if (
            typeof entry !== "object"
            || entry === null
            || !("quotationId" in entry)
            || !("storageName" in entry)
            || !("sizeBytes" in entry)
        ) {
            throw new Error("O manifesto dos anexos da transferência está inválido.");
        }
        const { quotationId, storageName, sizeBytes } = entry;
        if (
            typeof quotationId !== "number"
            || !Number.isSafeInteger(quotationId)
            || quotationId <= 0
            || typeof storageName !== "string"
            || !isValidStorageName(storageName)
            || typeof sizeBytes !== "number"
            || !Number.isSafeInteger(sizeBytes)
            || sizeBytes < 0
        ) {
            throw new Error("O manifesto dos anexos da transferência está inválido.");
        }
        const key = `${quotationId}/${normalizeStorageName(storageName)}`;
        if (seen.has(key)) {
            throw new Error("O manifesto contém anexos duplicados.");
        }
        seen.add(key);
        return { quotationId, storageName, sizeBytes };
    });
};

const extractTransferAttachments = async (
    sourcePath: string,
    destinationRoot: string,
    attachments: TransferAttachmentEntry[],
    startPosition: number,
) => {
    const source = await open(sourcePath, "r");
    let position = startPosition;
    try {
        for (const attachment of attachments) {
            const directory = path.join(
                destinationRoot,
                "quotations",
                String(attachment.quotationId),
            );
            await mkdir(directory, { recursive: true, mode: 0o700 });
            const destination = path.join(directory, attachment.storageName);
            const hash = createHash("sha256");

            if (attachment.sizeBytes === 0) {
                await writeFile(destination, Buffer.alloc(0), { flag: "wx", mode: 0o600 });
            } else {
                let bytesCopied = 0;
                const hashTransform = new Transform({
                    transform(chunk: Buffer, _encoding, callback) {
                        bytesCopied += chunk.length;
                        hash.update(chunk);
                        callback(null, chunk);
                    },
                });
                await pipeline(
                    createReadStream(sourcePath, {
                        start: position,
                        end: position + attachment.sizeBytes - 1,
                    }),
                    hashTransform,
                    createWriteStream(destination, { flags: "wx", mode: 0o600 }),
                );
                if (bytesCopied !== attachment.sizeBytes) {
                    throw new Error("Um anexo da transferência está incompleto.");
                }
            }

            position += attachment.sizeBytes;
            const expectedHash = await readAt(source, position, ATTACHMENT_HASH_LENGTH);
            position += ATTACHMENT_HASH_LENGTH;
            if (!hash.digest().equals(expectedHash)) {
                throw new Error(`A integridade do anexo ${attachment.storageName} não foi confirmada.`);
            }
        }
    } finally {
        await source.close();
    }
};

interface DatabaseTransferOptions {
    database: DatabaseType;
    databasePath: string;
    backupDirectory: string;
    attachmentsDirectory: string;
    encryptionKey?: Buffer;
    prepareRestore: (id: unknown) => Promise<void>;
    enabled?: boolean;
}

export const createDatabaseTransferManager = ({
    database,
    databasePath,
    backupDirectory,
    attachmentsDirectory,
    encryptionKey,
    prepareRestore,
    enabled: transfersEnabled = true,
}: DatabaseTransferOptions) => {
    const enabled = databasePath !== ":memory:" && transfersEnabled;

    const exportTransfer = async (destinationPath: string, password: string) => {
        if (!enabled || !encryptionKey) {
            throw new Error("A transferência não está disponível neste modo.");
        }
        if (path.resolve(destinationPath) === path.resolve(databasePath)) {
            throw new Error("Escolha um arquivo diferente do banco de dados atual.");
        }

        const salt = randomBytes(TRANSFER_SALT_LENGTH);
        const transferKey = await getTransferKey(password, salt);
        const snapshotPath = createTemporaryDatabasePath(path.dirname(databasePath));
        const temporaryDestination = `${destinationPath}.${randomUUID()}.tmp`;
        let snapshot: DatabaseType | undefined;

        try {
            database.exec(`VACUUM INTO '${snapshotPath.replace(/'/g, "''")}'`);
            snapshot = new Database.default(snapshotPath, { fileMustExist: true });
            configureSqlCipher(snapshot, encryptionKey);
            validateTransferDatabase(snapshot);
            snapshot.pragma("foreign_keys = ON");
            snapshot.prepare("DELETE FROM attachment_drafts").run();

            const attachments = await listTransferAttachments(snapshot, attachmentsDirectory);
            const manifest = Buffer.from(JSON.stringify(
                attachments.map(({ quotationId, storageName, sizeBytes }) => ({
                    quotationId,
                    storageName,
                    sizeBytes,
                })),
            ));
            if (manifest.length > MAX_MANIFEST_LENGTH) {
                throw new Error("O manifesto dos anexos excede o limite suportado.");
            }
            const manifestLength = Buffer.alloc(4);
            manifestLength.writeUInt32BE(manifest.length);

            if (snapshot.rekey(transferKey) !== 0) {
                throw new Error("Não foi possível proteger o banco para a transferência.");
            }
            validateTransferDatabase(snapshot);
            snapshot.close();
            snapshot = undefined;

            const databaseSize = (await lstat(snapshotPath)).size;
            if (!Number.isSafeInteger(databaseSize) || databaseSize <= 0) {
                throw new Error("O tamanho do banco para transferência não é válido.");
            }
            const databaseLength = Buffer.alloc(8);
            databaseLength.writeBigUInt64BE(BigInt(databaseSize));

            await pipeline(
                Readable.from((async function* () {
                    yield TRANSFER_MAGIC_V2;
                    yield salt;
                    yield databaseLength;
                    yield* createReadStream(snapshotPath);
                    yield manifestLength;
                    yield manifest;

                    for (const attachment of attachments) {
                        const info = await lstat(attachment.sourcePath);
                        if (info.isSymbolicLink() || !info.isFile()) {
                            throw new Error(`O anexo não é um arquivo regular: ${attachment.storageName}`);
                        }
                        if (info.size !== attachment.sizeBytes) {
                            throw new Error(`O anexo mudou durante a transferência: ${attachment.storageName}`);
                        }

                        const hash = createHash("sha256");
                        let bytesCopied = 0;
                        for await (const chunk of createReadStream(attachment.sourcePath)) {
                            bytesCopied += chunk.length;
                            if (bytesCopied > attachment.sizeBytes) {
                                throw new Error(`O anexo mudou durante a transferência: ${attachment.storageName}`);
                            }
                            hash.update(chunk);
                            yield chunk;
                        }
                        if (bytesCopied !== attachment.sizeBytes) {
                            throw new Error(`O anexo mudou durante a transferência: ${attachment.storageName}`);
                        }
                        yield hash.digest();
                    }
                })()),
                createWriteStream(temporaryDestination, { flags: "wx", mode: 0o600 }),
            );
            await chmod(temporaryDestination, 0o600);
            await rename(temporaryDestination, destinationPath);
        } catch (error) {
            snapshot?.close();
            await rm(temporaryDestination, { force: true });
            throw error;
        } finally {
            await rm(snapshotPath, { force: true });
        }
    };

    const prepareTransferImport = async (sourcePath: string, password: string) => {
        if (!enabled || !encryptionKey) {
            throw new Error("A transferência não está disponível neste modo.");
        }

        const source = await open(sourcePath, "r");
        let transferVersion: 1 | 2;
        let salt: Buffer;
        let databaseStart: number;
        let databaseSize: number;
        let manifest: TransferAttachmentEntry[] = [];
        let attachmentStart = 0;
        try {
            const fileInfo = await source.stat();
            if (!Number.isSafeInteger(fileInfo.size) || fileInfo.size < TRANSFER_BASE_HEADER_LENGTH) {
                throw new Error("O arquivo selecionado não é uma transferência do Bear Budgets.");
            }
            const magic = await readAt(source, 0, TRANSFER_MAGIC_V1.length);
            if (magic.equals(TRANSFER_MAGIC_V1)) {
                transferVersion = 1;
                databaseStart = TRANSFER_BASE_HEADER_LENGTH;
                databaseSize = fileInfo.size - databaseStart;
            } else if (magic.equals(TRANSFER_MAGIC_V2)) {
                transferVersion = 2;
                if (fileInfo.size < TRANSFER_V2_HEADER_LENGTH) {
                    throw new Error("O arquivo de transferência está incompleto.");
                }
                databaseStart = TRANSFER_V2_HEADER_LENGTH;
                const databaseLength = await readAt(source, TRANSFER_BASE_HEADER_LENGTH, 8);
                const databaseSizeBigInt = databaseLength.readBigUInt64BE();
                if (databaseSizeBigInt > BigInt(Number.MAX_SAFE_INTEGER)) {
                    throw new Error("O tamanho do banco da transferência não é suportado.");
                }
                databaseSize = Number(databaseSizeBigInt);
                const manifestLengthOffset = databaseStart + databaseSize;
                if (
                    databaseSize <= 0
                    || manifestLengthOffset + 4 > fileInfo.size
                ) {
                    throw new Error("O arquivo de transferência está incompleto.");
                }
                const manifestLengthBuffer = await readAt(source, manifestLengthOffset, 4);
                const manifestLength = manifestLengthBuffer.readUInt32BE();
                if (
                    manifestLength > MAX_MANIFEST_LENGTH
                    || manifestLengthOffset + 4 + manifestLength > fileInfo.size
                ) {
                    throw new Error("O manifesto dos anexos da transferência está inválido.");
                }
                const manifestBuffer = await readAt(source, manifestLengthOffset + 4, manifestLength);
                manifest = parseManifest(manifestBuffer);
                attachmentStart = manifestLengthOffset + 4 + manifestLength;

                let expectedEnd = attachmentStart;
                for (const attachment of manifest) {
                    expectedEnd += attachment.sizeBytes + ATTACHMENT_HASH_LENGTH;
                    if (!Number.isSafeInteger(expectedEnd)) {
                        throw new Error("O tamanho dos anexos da transferência não é suportado.");
                    }
                }
                if (expectedEnd !== fileInfo.size) {
                    throw new Error("O arquivo de transferência está incompleto ou contém dados extras.");
                }
            } else {
                throw new Error("O arquivo selecionado não é uma transferência do Bear Budgets.");
            }

            if (databaseSize <= 0) {
                throw new Error("O arquivo de transferência não contém um banco de dados.");
            }
            salt = await readAt(source, TRANSFER_MAGIC_V1.length, TRANSFER_SALT_LENGTH);
        } finally {
            await source.close();
        }

        const transferKey = await getTransferKey(password, salt);
        await mkdir(backupDirectory, { recursive: true, mode: 0o700 });
        const backupId = `backup-${Date.now()}-${randomUUID()}`;
        const importedPath = path.join(backupDirectory, `${backupId}.db`);
        const importedAttachmentsPath = path.join(backupDirectory, `${backupId}.attachments`);
        const temporaryPath = createTemporaryDatabasePath(backupDirectory);
        const temporaryAttachmentsPath = `${temporaryPath}.attachments`;
        let importedDatabase: DatabaseType | undefined;

        try {
            await pipeline(
                createReadStream(sourcePath, {
                    start: databaseStart,
                    end: databaseStart + databaseSize - 1,
                }),
                createWriteStream(temporaryPath, { flags: "wx", mode: 0o600 }),
            );

            importedDatabase = new Database.default(temporaryPath, { fileMustExist: true });
            configureSqlCipher(importedDatabase, transferKey);
            validateTransferDatabase(importedDatabase);

            if (transferVersion === 2) {
                const attachmentTable = importedDatabase.prepare(`
                    SELECT 1 FROM sqlite_master
                    WHERE type = 'table' AND name = 'quotation_attachments'
                `).get();
                if (!attachmentTable) {
                    throw new Error("O banco não possui a tabela de anexos esperada.");
                }
                const attachmentExists = importedDatabase.prepare(`
                    SELECT 1 FROM quotation_attachments
                    WHERE quotation_id = ? AND storage_name = ?
                `);
                for (const attachment of manifest) {
                    if (!attachmentExists.get(attachment.quotationId, attachment.storageName)) {
                        throw new Error("O manifesto contém um anexo que não pertence ao banco.");
                    }
                }
            }

            if (importedDatabase.rekey(encryptionKey) !== 0) {
                throw new Error("Não foi possível adaptar o banco a este computador.");
            }
            validateTransferDatabase(importedDatabase);
            importedDatabase.close();
            importedDatabase = undefined;

            await mkdir(temporaryAttachmentsPath, { recursive: false, mode: 0o700 });
            if (transferVersion === 2) {
                await extractTransferAttachments(
                    sourcePath,
                    temporaryAttachmentsPath,
                    manifest,
                    attachmentStart,
                );
            }
            await chmod(temporaryPath, 0o600);
            await rename(temporaryPath, importedPath);
            await rename(temporaryAttachmentsPath, importedAttachmentsPath);

            try {
                await prepareRestore(backupId);
            } catch (error) {
                await rm(importedPath, { force: true });
                await rm(importedAttachmentsPath, { recursive: true, force: true });
                throw error;
            }
        } catch (error) {
            importedDatabase?.close();
            await rm(temporaryPath, { force: true });
            await rm(temporaryAttachmentsPath, { recursive: true, force: true });
            await rm(importedPath, { force: true });
            await rm(importedAttachmentsPath, { recursive: true, force: true });
            throw new Error(
                "Não foi possível validar a transferência. Confira a senha e escolha um arquivo válido.",
                { cause: error },
            );
        }
    };

    return { enabled, exportTransfer, prepareTransferImport };
};
