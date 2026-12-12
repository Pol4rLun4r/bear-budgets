import * as Database from "better-sqlite3";
import type { Database as DatabaseType } from "better-sqlite3";
import { randomUUID } from "node:crypto";
import {
    copyFile,
    chmod,
    cp,
    mkdir,
    readFile,
    readdir,
    rename,
    rmdir,
    rm,
    stat,
    unlink,
    writeFile,
} from "node:fs/promises";
import path from "node:path";
import { encryptLegacyDatabase } from "../db/connection.js";
import { logError } from "../utils/logError.js";

const BACKUP_FILE_PATTERN = /^backup-\d{13}-[0-9a-f-]{36}\.db$/;
const BACKUP_RETENTION_COUNT = 10;
const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;

const configureSqlCipher = (database: DatabaseType, key: Buffer) => {
    database.pragma("cipher='sqlcipher'");
    database.pragma("legacy=4");
    database.key(key);
};

const validateDatabaseFile = (filePath: string, key?: Buffer) => {
    const database = new Database.default(filePath, {
        readonly: true,
        fileMustExist: true,
    });

    try {
        if (key) configureSqlCipher(database, key);
        const integrity = database.pragma("integrity_check") as Array<{ integrity_check: string }>;
        const hasExpectedTables = database.prepare(`
            SELECT COUNT(*) AS count
            FROM sqlite_master
            WHERE type = 'table' AND name IN ('quotations', 'item_references')
        `).get() as { count: number };

        if (integrity[0]?.integrity_check !== "ok" || hasExpectedTables.count !== 2) {
            throw new Error("O arquivo de backup não passou na validação do banco de dados.");
        }
    } finally {
        database.close();
    }
};

const validateOrEncryptDatabaseFile = (filePath: string, key?: Buffer) => {
    try {
        validateDatabaseFile(filePath, key);
    } catch (encryptedFileError) {
        if (!key) throw encryptedFileError;

        try {
            const database = encryptLegacyDatabase(filePath, key);
            database.close();
            validateDatabaseFile(filePath, key);
        } catch (legacyFileError) {
            throw new AggregateError(
                [encryptedFileError],
                "O arquivo não é um backup válido nem pôde ser migrado para o formato criptografado.",
                { cause: legacyFileError },
            );
        }
    }
};

export interface DatabaseBackupInfo {
    id: string;
    createdAt: string;
}

export interface DatabaseBackupState {
    enabled: boolean;
    transferAvailable: boolean;
    developmentMode: boolean;
    dataDirectory: string;
    directory: string;
    backups: DatabaseBackupInfo[];
}

interface DatabaseBackupManagerOptions {
    database: DatabaseType;
    databasePath: string;
    backupDirectory: string;
    attachmentsDirectory?: string;
    restoreRequestPath: string;
    encryptionKey?: Buffer;
    enabled?: boolean;
    transferAvailable?: boolean;
    developmentMode?: boolean;
}

const isBackupId = (id: unknown): id is string =>
    typeof id === "string" && BACKUP_FILE_PATTERN.test(`${id}.db`);

const pathExists = async (target: string) => {
    try {
        await stat(target);
        return true;
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        throw error;
    }
};

export const migrateLegacyDatabaseBackups = async (
    legacyDirectory: string,
    backupDirectory: string,
) => {
    if (path.resolve(legacyDirectory) === path.resolve(backupDirectory)) return;

    let entries;
    try {
        entries = await readdir(legacyDirectory, { withFileTypes: true });
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
        throw error;
    }

    if (entries.length === 0) {
        await rmdir(legacyDirectory);
        return;
    }

    await mkdir(backupDirectory, { recursive: true, mode: 0o700 });
    for (const entry of entries) {
        const source = path.join(legacyDirectory, entry.name);
        const destination = path.join(backupDirectory, entry.name);
        if (await pathExists(destination)) {
            throw new Error(`O destino do backup existente já contém "${entry.name}".`);
        }

        try {
            await rename(source, destination);
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "EXDEV") throw error;
            await cp(source, destination, {
                recursive: true,
                errorOnExist: true,
                force: false,
            });
            await rm(source, { recursive: true, force: false });
        }
    }
    await rmdir(legacyDirectory);
};

export const restorePendingDatabaseBackup = async ({
    databasePath,
    backupDirectory,
    restoreRequestPath,
    encryptionKey,
    attachmentsDirectory,
}: Omit<DatabaseBackupManagerOptions, "database" | "enabled">): Promise<boolean> => {
    if (databasePath === ":memory:") return false;

    let request: unknown;
    try {
        request = JSON.parse(await readFile(restoreRequestPath, "utf8"));
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
        await rm(restoreRequestPath, { force: true });
        throw new Error("Não foi possível ler a solicitação de restauração.", { cause: error });
    }

    const backupId =
        typeof request === "object" && request !== null && "id" in request
            ? request.id
            : undefined;
    if (!isBackupId(backupId)) {
        await rm(restoreRequestPath, { force: true });
        throw new Error("A solicitação de restauração é inválida.");
    }

    const sourcePath = path.resolve(backupDirectory, `${backupId}.db`);
    const temporaryPath = `${databasePath}.restore-${randomUUID()}.tmp`;
    const previousPath = `${databasePath}.before-restore-${randomUUID()}`;
    const attachmentSource = path.join(backupDirectory, `${backupId}.attachments`);
    const temporaryAttachmentsPath = attachmentsDirectory
        ? `${attachmentsDirectory}.restore-${randomUUID()}.tmp`
        : undefined;
    const previousAttachmentsPath = attachmentsDirectory
        ? `${attachmentsDirectory}.before-restore-${randomUUID()}`
        : undefined;
    let previousDatabaseMoved = false;
    let previousAttachmentsMoved = false;
    let restoredAttachments = false;
    let hasAttachmentSnapshot = false;

    try {
        validateOrEncryptDatabaseFile(sourcePath, encryptionKey);
        await copyFile(sourcePath, temporaryPath);
        validateDatabaseFile(temporaryPath, encryptionKey);
        if (attachmentsDirectory && temporaryAttachmentsPath) {
            hasAttachmentSnapshot = await pathExists(attachmentSource);
            if (hasAttachmentSnapshot) {
                await cp(attachmentSource, temporaryAttachmentsPath, {
                    recursive: true,
                    errorOnExist: true,
                    force: false,
                });
            }
        }

        try {
            await rename(databasePath, previousPath);
            previousDatabaseMoved = true;
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }

        if (
            hasAttachmentSnapshot
            && attachmentsDirectory
            && previousAttachmentsPath
            && temporaryAttachmentsPath
        ) {
            try {
                await rename(attachmentsDirectory, previousAttachmentsPath);
                previousAttachmentsMoved = true;
            } catch (error) {
                if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
            }
        }

        await rename(temporaryPath, databasePath);
        if (
            attachmentsDirectory
            && temporaryAttachmentsPath
            && previousAttachmentsPath
            && hasAttachmentSnapshot
        ) {
            await rename(temporaryAttachmentsPath, attachmentsDirectory);
            restoredAttachments = true;
        }
        await unlink(restoreRequestPath);

        if (previousDatabaseMoved) {
            await rm(previousPath, { force: true }).catch((error: unknown) =>
                logError(`Database restore cleanup failed: ${String(error)}`));
        }
        if (previousAttachmentsMoved && previousAttachmentsPath) {
            await rm(previousAttachmentsPath, { recursive: true, force: true }).catch((error: unknown) =>
                logError(`Attachment restore cleanup failed: ${String(error)}`));
        }
        return true;
    } catch (error) {
        await rm(temporaryPath, { force: true });
        if (restoredAttachments && attachmentsDirectory) {
            await rm(attachmentsDirectory, { recursive: true, force: true });
        }
        if (previousAttachmentsMoved && previousAttachmentsPath && attachmentsDirectory) {
            await rename(previousAttachmentsPath, attachmentsDirectory);
        }
        if (previousDatabaseMoved) {
            await rm(databasePath, { force: true });
            await rename(previousPath, databasePath);
        }
        if (temporaryAttachmentsPath) {
            await rm(temporaryAttachmentsPath, { recursive: true, force: true });
        }
        await rm(restoreRequestPath, { force: true });
        throw error;
    }
};

export const createDatabaseBackupManager = ({
    database,
    databasePath,
    backupDirectory,
    restoreRequestPath,
    attachmentsDirectory,
    encryptionKey,
    enabled: backupsEnabled = true,
    transferAvailable = false,
    developmentMode = false,
}: DatabaseBackupManagerOptions) => {
    const enabled = databasePath !== ":memory:" && backupsEnabled;
    let activeBackup: Promise<DatabaseBackupInfo> | undefined;

    const listBackups = async (): Promise<DatabaseBackupInfo[]> => {
        if (!enabled) return [];

        let entries;
        try {
            entries = await readdir(backupDirectory, { withFileTypes: true });
        } catch (error) {
            if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
            throw error;
        }

        const backups = await Promise.all(entries
            .filter((entry) => entry.isFile() && BACKUP_FILE_PATTERN.test(entry.name))
            .map(async (entry) => {
                const filePath = path.join(backupDirectory, entry.name);
                const fileInfo = await stat(filePath);
                return {
                    id: entry.name.slice(0, -3),
                    createdAt: fileInfo.mtime.toISOString(),
                };
            }));

        return backups.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    };

    const createBackup = (preserveId?: string): Promise<DatabaseBackupInfo> => {
        if (!enabled) {
            return Promise.reject(new Error("Backups não estão disponíveis para o banco em memória."));
        }
        if (activeBackup) return activeBackup;

        activeBackup = (async () => {
            await mkdir(backupDirectory, { recursive: true, mode: 0o700 });
            const id = `backup-${Date.now()}-${randomUUID()}`;
            const destination = path.join(backupDirectory, `${id}.db`);
            const temporaryPath = `${destination}.tmp`;
            const attachmentsDestination = path.join(backupDirectory, `${id}.attachments`);
            const temporaryAttachmentsPath = `${attachmentsDestination}.tmp`;

            try {
                database.exec(`VACUUM INTO '${temporaryPath.replace(/'/g, "''")}'`);
                validateDatabaseFile(temporaryPath, encryptionKey);
                await chmod(temporaryPath, 0o600);
                if (attachmentsDirectory) {
                    if (await pathExists(attachmentsDirectory)) {
                        await cp(attachmentsDirectory, temporaryAttachmentsPath, {
                            recursive: true,
                            errorOnExist: true,
                            force: false,
                        });
                    } else {
                        await mkdir(temporaryAttachmentsPath, { recursive: true, mode: 0o700 });
                    }
                }
                if (attachmentsDirectory) {
                    await rename(temporaryAttachmentsPath, attachmentsDestination);
                }
                await rename(temporaryPath, destination);
            } catch (error) {
                await rm(temporaryPath, { force: true });
                await rm(temporaryAttachmentsPath, { recursive: true, force: true });
                await rm(destination, { force: true });
                await rm(attachmentsDestination, { recursive: true, force: true });
                throw error;
            }

            const backups = await listBackups();
            const retained = backups.filter((backup) => backup.id !== preserveId);
            const removable = retained.slice(BACKUP_RETENTION_COUNT - (preserveId ? 1 : 0));
            await Promise.all(removable.map((backup) =>
                Promise.all([
                    rm(path.join(backupDirectory, `${backup.id}.db`), { force: true }),
                    rm(path.join(backupDirectory, `${backup.id}.attachments`), {
                        recursive: true,
                        force: true,
                    }),
                ]),
            ));

            return { id, createdAt: new Date().toISOString() };
        })().finally(() => {
            activeBackup = undefined;
        });

        return activeBackup;
    };

    const getState = async (): Promise<DatabaseBackupState> => ({
        enabled,
        transferAvailable: enabled && transferAvailable,
        developmentMode,
        dataDirectory: enabled ? path.dirname(databasePath) : "",
        directory: backupDirectory,
        backups: await listBackups(),
    });

    const createAutomaticBackupIfDue = async () => {
        if (!enabled) return undefined;
        const backups = await listBackups();
        const latest = backups[0];
        if (latest && Date.now() - Date.parse(latest.createdAt) < BACKUP_INTERVAL_MS) {
            return undefined;
        }
        return createBackup();
    };

    const migrateExistingBackups = async (onError: (error: unknown) => void) => {
        if (!enabled || !encryptionKey) return;

        for (const backup of await listBackups()) {
            const backupPath = path.join(backupDirectory, `${backup.id}.db`);
            try {
                validateOrEncryptDatabaseFile(backupPath, encryptionKey);
            } catch (error) {
                onError(error);
            }
        }
    };

    const startAutomaticBackups = (onError: (error: unknown) => void) => {
        if (!enabled) return;

        const run = () => void createAutomaticBackupIfDue().catch(onError);
        run();
        const timer = setInterval(run, BACKUP_INTERVAL_MS);
        timer.unref();
    };

    const prepareRestore = async (id: unknown) => {
        if (!enabled || !isBackupId(id)) {
            throw new Error("O backup selecionado não é válido.");
        }

        const sourcePath = path.resolve(backupDirectory, `${id}.db`);
        validateOrEncryptDatabaseFile(sourcePath, encryptionKey);
        await createBackup(id);

        const requestTemporaryPath = `${restoreRequestPath}.tmp`;
        await writeFile(requestTemporaryPath, JSON.stringify({ id }), { mode: 0o600 });
        await rename(requestTemporaryPath, restoreRequestPath);
    };

    return {
        getState,
        createBackup: () => createBackup(),
        createAutomaticBackupIfDue,
        migrateExistingBackups,
        startAutomaticBackups,
        prepareRestore,
    };
};