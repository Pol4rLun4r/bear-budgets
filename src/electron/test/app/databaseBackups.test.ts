import * as Database from "better-sqlite3";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
    createDatabaseBackupManager,
    migrateLegacyDatabaseBackups,
    restorePendingDatabaseBackup,
} from "../../app/databaseBackups.js";
import { createDatabase } from "../../db/connection.js";

describe("database backup manager", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-backup-test-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("moves existing database and attachment backups to the new backup directory", async () => {
        const legacyDirectory = path.join(directory, "documents", "backups");
        const backupDirectory = path.join(directory, "user-data", "bear-budgets-backups");
        const backupId = "backup-1760000000000-00000000-0000-4000-8000-000000000000";
        const backupFile = path.join(legacyDirectory, `${backupId}.db`);
        const attachmentsFile = path.join(legacyDirectory, `${backupId}.attachments`, "file.pdf");
        await mkdir(path.dirname(attachmentsFile), { recursive: true });
        await writeFile(backupFile, "database");
        await writeFile(attachmentsFile, "attachment");

        await migrateLegacyDatabaseBackups(legacyDirectory, backupDirectory);

        await expect(readFile(path.join(backupDirectory, `${backupId}.db`), "utf8"))
            .resolves.toBe("database");
        await expect(readFile(path.join(backupDirectory, `${backupId}.attachments`, "file.pdf"), "utf8"))
            .resolves.toBe("attachment");
        await expect(readdir(legacyDirectory)).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("does not overwrite a backup when its destination already exists", async () => {
        const legacyDirectory = path.join(directory, "legacy-backups");
        const backupDirectory = path.join(directory, "user-data", "bear-budgets-backups");
        const backupName = "backup-1760000000000-00000000-0000-4000-8000-000000000000.db";
        await mkdir(legacyDirectory, { recursive: true });
        await mkdir(backupDirectory, { recursive: true });
        await writeFile(path.join(legacyDirectory, backupName), "legacy");
        await writeFile(path.join(backupDirectory, backupName), "existing");

        await expect(migrateLegacyDatabaseBackups(legacyDirectory, backupDirectory))
            .rejects.toThrow("já contém");
        await expect(readFile(path.join(legacyDirectory, backupName), "utf8"))
            .resolves.toBe("legacy");
        await expect(readFile(path.join(backupDirectory, backupName), "utf8"))
            .resolves.toBe("existing");
    });

    it("creates a validated backup and lists it", async () => {
        const databasePath = path.join(directory, "source.db");
        const database = new Database.default(databasePath);
        database.exec("CREATE TABLE quotations (id INTEGER PRIMARY KEY); CREATE TABLE item_references (id INTEGER PRIMARY KEY);");

        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory: path.join(directory, "backups"),
            restoreRequestPath: path.join(directory, "restore-request.json"),
        });

        await manager.createBackup();
        const state = await manager.getState();

        expect(state.backups).toHaveLength(1);
        expect(state.backups[0].id).toMatch(/^backup-/);
        database.close();
    });

    it("restores a selected backup only after restart is requested", async () => {
        const databasePath = path.join(directory, "source.db");
        const backupDirectory = path.join(directory, "backups");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const database = new Database.default(databasePath);
        database.exec("CREATE TABLE quotations (id INTEGER PRIMARY KEY); CREATE TABLE item_references (id INTEGER PRIMARY KEY); CREATE TABLE values_table (value TEXT);");
        database.prepare("INSERT INTO values_table (value) VALUES (?)").run("old");

        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory,
            restoreRequestPath,
        });
        const selectedBackup = await manager.createBackup();
        database.prepare("INSERT INTO values_table (value) VALUES (?)").run("new");
        await manager.prepareRestore(selectedBackup.id);
        database.close();

        expect(JSON.parse(await readFile(restoreRequestPath, "utf8"))).toEqual({ id: selectedBackup.id });
        expect(await restorePendingDatabaseBackup({
            databasePath,
            backupDirectory,
            restoreRequestPath,
        })).toBe(true);

        const restoredDatabase = new Database.default(databasePath, { readonly: true });
        expect(restoredDatabase.prepare("SELECT value FROM values_table").all()).toEqual([{ value: "old" }]);
        restoredDatabase.close();
    });

    it("backs up and restores the attachment directory with the database", async () => {
        const databasePath = path.join(directory, "source.db");
        const backupDirectory = path.join(directory, "backups");
        const attachmentsDirectory = path.join(directory, "attachments");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const attachmentPath = path.join(attachmentsDirectory, "quotations", "7", "file.pdf");
        await mkdir(path.dirname(attachmentPath), { recursive: true });
        await writeFile(attachmentPath, "original attachment");

        const database = new Database.default(databasePath);
        database.exec("CREATE TABLE quotations (id INTEGER PRIMARY KEY); CREATE TABLE item_references (id INTEGER PRIMARY KEY);");
        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory,
            attachmentsDirectory,
            restoreRequestPath,
        });
        const backup = await manager.createBackup();
        await writeFile(attachmentPath, "changed attachment");
        await manager.prepareRestore(backup.id);
        database.close();

        await expect(restorePendingDatabaseBackup({
            databasePath,
            backupDirectory,
            attachmentsDirectory,
            restoreRequestPath,
        })).resolves.toBe(true);

        await expect(readFile(attachmentPath, "utf8")).resolves.toBe("original attachment");
    });

    it("rejects backup identifiers that could address arbitrary paths", async () => {
        const databasePath = path.join(directory, "source.db");
        const database = new Database.default(databasePath);
        database.exec("CREATE TABLE quotations (id INTEGER PRIMARY KEY); CREATE TABLE item_references (id INTEGER PRIMARY KEY);");
        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory: path.join(directory, "backups"),
            restoreRequestPath: path.join(directory, "restore-request.json"),
        });

        await expect(manager.prepareRestore("../../outside")).rejects.toThrow("backup selecionado");
        expect(await readdir(directory)).toContain("source.db");
        database.close();
    });

    it("creates encrypted backups that remain unreadable without the key", async () => {
        const databasePath = path.join(directory, "source.db");
        const backupDirectory = path.join(directory, "backups");
        const encryptionKey = Buffer.alloc(32, 11);
        const database = createDatabase(databasePath, encryptionKey);
        database.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Encrypted backup reference");

        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory,
            restoreRequestPath: path.join(directory, "restore-request.json"),
            encryptionKey,
        });

        const backup = await manager.createBackup();
        const backupPath = path.join(backupDirectory, `${backup.id}.db`);
        const unkeyedDatabase = new Database.default(backupPath);
        expect(() => unkeyedDatabase.prepare("SELECT * FROM item_references").all()).toThrow();
        unkeyedDatabase.close();

        const encryptedBackup = createDatabase(backupPath, encryptionKey);
        expect(encryptedBackup.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Encrypted backup reference");
        encryptedBackup.close();
        database.close();
    });

    it("migrates legacy plaintext backups before they are exposed for restore", async () => {
        const databasePath = path.join(directory, "source.db");
        const backupDirectory = path.join(directory, "backups");
        const encryptionKey = Buffer.alloc(32, 13);
        const database = createDatabase(databasePath, encryptionKey);
        await mkdir(backupDirectory, { recursive: true });
        const backupId = `backup-${Date.now()}-00000000-0000-4000-8000-000000000000`;
        const legacyBackupPath = path.join(backupDirectory, `${backupId}.db`);
        const legacyBackup = createDatabase(legacyBackupPath);
        legacyBackup.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Legacy backup");
        legacyBackup.close();

        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory,
            restoreRequestPath: path.join(directory, "restore-request.json"),
            encryptionKey,
        });
        await manager.migrateExistingBackups(() => {
            throw new Error("A valid legacy backup should be migrated.");
        });

        const unkeyedDatabase = new Database.default(legacyBackupPath);
        expect(() => unkeyedDatabase.prepare("SELECT * FROM item_references").all()).toThrow();
        unkeyedDatabase.close();

        const encryptedBackup = createDatabase(legacyBackupPath, encryptionKey);
        expect(encryptedBackup.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Legacy backup");
        encryptedBackup.close();
        database.close();
    });

    it("restores an encrypted backup after application restart", async () => {
        const databasePath = path.join(directory, "source.db");
        const backupDirectory = path.join(directory, "backups");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const encryptionKey = Buffer.alloc(32, 17);
        const database = createDatabase(databasePath, encryptionKey);
        database.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Saved before restore");
        const manager = createDatabaseBackupManager({
            database,
            databasePath,
            backupDirectory,
            restoreRequestPath,
            encryptionKey,
        });
        const selectedBackup = await manager.createBackup();
        database.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Added after backup");
        await manager.prepareRestore(selectedBackup.id);
        database.close();

        await expect(restorePendingDatabaseBackup({
            databasePath,
            backupDirectory,
            restoreRequestPath,
            encryptionKey,
        })).resolves.toBe(true);

        const restoredDatabase = createDatabase(databasePath, encryptionKey);
        expect(restoredDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().all()).toEqual(["Saved before restore"]);
        restoredDatabase.close();
    });
});