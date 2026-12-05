import * as Database from "better-sqlite3";
import type { Database as DatabaseType } from "better-sqlite3";
import { randomBytes, randomUUID, scrypt as scryptCallback } from "node:crypto";
import {
    chmod,
    mkdir,
    open,
    rename,
    rm,
} from "node:fs/promises";
import { createReadStream, createWriteStream } from "node:fs";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const TRANSFER_MAGIC = Buffer.from("BBTRANS1");
const TRANSFER_SALT_LENGTH = 16;
const TRANSFER_HEADER_LENGTH = TRANSFER_MAGIC.length + TRANSFER_SALT_LENGTH;
const MINIMUM_PASSWORD_LENGTH = 12;
const MAXIMUM_PASSWORD_LENGTH = 1024;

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

interface DatabaseTransferOptions {
    database: DatabaseType;
    databasePath: string;
    backupDirectory: string;
    encryptionKey?: Buffer;
    prepareRestore: (id: unknown) => Promise<void>;
    enabled?: boolean;
}

export const createDatabaseTransferManager = ({
    database,
    databasePath,
    backupDirectory,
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
            if (snapshot.rekey(transferKey) !== 0) {
                throw new Error("Não foi possível proteger o banco para a transferência.");
            }
            validateTransferDatabase(snapshot);
            snapshot.close();
            snapshot = undefined;

            await pipeline(
                Readable.from((async function* () {
                    yield TRANSFER_MAGIC;
                    yield salt;
                    for await (const chunk of createReadStream(snapshotPath)) yield chunk;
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
        const header = Buffer.alloc(TRANSFER_HEADER_LENGTH);
        let bytesRead: number;
        try {
            const result = await source.read(header, 0, header.length, 0);
            bytesRead = result.bytesRead;
        } finally {
            await source.close();
        }

        if (
            bytesRead !== TRANSFER_HEADER_LENGTH ||
            !header.subarray(0, TRANSFER_MAGIC.length).equals(TRANSFER_MAGIC)
        ) {
            throw new Error("O arquivo selecionado não é uma transferência do Bear Budgets.");
        }

        const salt = header.subarray(TRANSFER_MAGIC.length);
        const transferKey = await getTransferKey(password, salt);
        await mkdir(backupDirectory, { recursive: true, mode: 0o700 });
        const backupId = `backup-${Date.now()}-${randomUUID()}`;
        const importedPath = path.join(backupDirectory, `${backupId}.db`);
        const temporaryPath = createTemporaryDatabasePath(backupDirectory);
        let importedDatabase: DatabaseType | undefined;

        try {
            await pipeline(
                createReadStream(sourcePath, { start: TRANSFER_HEADER_LENGTH }),
                createWriteStream(temporaryPath, { flags: "wx", mode: 0o600 }),
            );

            importedDatabase = new Database.default(temporaryPath, { fileMustExist: true });
            configureSqlCipher(importedDatabase, transferKey);
            validateTransferDatabase(importedDatabase);
            if (importedDatabase.rekey(encryptionKey) !== 0) {
                throw new Error("Não foi possível adaptar o banco a este computador.");
            }
            validateTransferDatabase(importedDatabase);
            importedDatabase.close();
            importedDatabase = undefined;

            await chmod(temporaryPath, 0o600);
            await rename(temporaryPath, importedPath);
            try {
                await prepareRestore(backupId);
            } catch (error) {
                await rm(importedPath, { force: true });
                throw error;
            }
        } catch (error) {
            importedDatabase?.close();
            await rm(temporaryPath, { force: true });
            throw new Error(
                "Não foi possível validar a transferência. Confira a senha e escolha um arquivo válido.",
                { cause: error },
            );
        }
    };

    return { enabled, exportTransfer, prepareTransferImport };
};
