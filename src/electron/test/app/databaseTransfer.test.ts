import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
    createDatabaseBackupManager,
    restorePendingDatabaseBackup,
} from "../../app/databaseBackups.js";
import { createDatabaseTransferManager } from "../../app/databaseTransfer.js";
import { createDatabase } from "../../db/connection.js";

describe("database transfer", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-transfer-test-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("exports an encrypted transfer and imports it with the destination's local key", async () => {
        const sourcePath = path.join(directory, "source.db");
        const sourceKey = Buffer.alloc(32, 21);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        sourceDatabase.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Imported reference");
        const transferPath = path.join(directory, "budgets.bbtransfer");
        const password = "temporary migration password";
        const sourceTransfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "source-backups"),
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });

        await sourceTransfer.exportTransfer(transferPath, password);
        expect((await readFile(transferPath)).subarray(0, 8).toString()).toBe("BBTRANS1");
        expect(sourceDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Imported reference");
        sourceDatabase.close();

        const targetPath = path.join(directory, "target.db");
        const targetKey = Buffer.alloc(32, 22);
        const targetDatabase = createDatabase(targetPath, targetKey);
        targetDatabase.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Existing target reference");
        const backupDirectory = path.join(directory, "target-backups");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const backupManager = createDatabaseBackupManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        });
        const targetTransfer = createDatabaseTransferManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            encryptionKey: targetKey,
            prepareRestore: backupManager.prepareRestore,
        });

        await targetTransfer.prepareTransferImport(transferPath, password);
        targetDatabase.close();

        await expect(restorePendingDatabaseBackup({
            databasePath: targetPath,
            backupDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        })).resolves.toBe(true);

        const restoredDatabase = createDatabase(targetPath, targetKey);
        expect(restoredDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().all()).toEqual(["Imported reference"]);
        restoredDatabase.close();

        const backupFiles = await readdir(backupDirectory);
        expect(backupFiles).toHaveLength(2);
    }, 30_000);

    it("rejects a wrong password without changing the existing database", async () => {
        const sourcePath = path.join(directory, "source.db");
        const sourceKey = Buffer.alloc(32, 31);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        const transferPath = path.join(directory, "budgets.bbtransfer");
        const sourceTransfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "source-backups"),
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });
        await sourceTransfer.exportTransfer(transferPath, "valid transfer password");
        sourceDatabase.close();

        const targetPath = path.join(directory, "target.db");
        const targetKey = Buffer.alloc(32, 32);
        const targetDatabase = createDatabase(targetPath, targetKey);
        targetDatabase.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Keep this reference");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const backupDirectory = path.join(directory, "target-backups");
        const backupManager = createDatabaseBackupManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        });
        const targetTransfer = createDatabaseTransferManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            encryptionKey: targetKey,
            prepareRestore: backupManager.prepareRestore,
        });

        await expect(targetTransfer.prepareTransferImport(
            transferPath,
            "incorrect transfer password",
        )).rejects.toThrow("Confira a senha");
        expect(targetDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Keep this reference");
        await expect(readFile(restoreRequestPath)).rejects.toMatchObject({ code: "ENOENT" });
        expect(await readdir(backupDirectory)).toEqual([]);
        targetDatabase.close();
    }, 30_000);

    it("rejects a password shorter than the minimum before exporting", async () => {
        const sourcePath = path.join(directory, "source.db");
        const sourceKey = Buffer.alloc(32, 41);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        const transfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "backups"),
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });

        await expect(transfer.exportTransfer(
            path.join(directory, "transfer.bbtransfer"),
            "too short",
        )).rejects.toThrow("12 a 1024 caracteres");
        sourceDatabase.close();
    });

    it("disables transfer operations when configured", async () => {
        const databasePath = path.join(directory, "disabled.db");
        const database = createDatabase(databasePath, Buffer.alloc(32, 51));
        const transfer = createDatabaseTransferManager({
            database,
            databasePath,
            backupDirectory: path.join(directory, "backups"),
            encryptionKey: Buffer.alloc(32, 51),
            prepareRestore: async () => {},
            enabled: false,
        });

        expect(transfer.enabled).toBe(false);
        await expect(transfer.exportTransfer(
            path.join(directory, "transfer.bbtransfer"),
            "valid transfer password",
        )).rejects.toThrow("não está disponível");
        await expect(transfer.prepareTransferImport(
            path.join(directory, "transfer.bbtransfer"),
            "valid transfer password",
        )).rejects.toThrow("não está disponível");
        database.close();
    });

});
