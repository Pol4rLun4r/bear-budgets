import * as Database from "better-sqlite3";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
    createDatabaseBackupManager,
    restorePendingDatabaseBackup,
} from "../../app/databaseBackups.js";

describe("database backup manager", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-backup-test-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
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
});