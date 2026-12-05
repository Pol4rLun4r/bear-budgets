import Database from "better-sqlite3";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createDatabase } from "../../db/connection.js";

describe("encrypted database connection", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-encryption-test-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("encrypts existing plaintext data without changing it", () => {
        const databasePath = path.join(directory, "legacy.db");
        const key = Buffer.alloc(32, 7);
        const legacyDatabase = createDatabase(databasePath);
        legacyDatabase.prepare(`
            INSERT INTO item_references (description, internal_code)
            VALUES (?, ?)
        `).run("Preserved reference", "LEGACY-1");
        legacyDatabase.close();

        const encryptedDatabase = createDatabase(databasePath, key);
        expect(encryptedDatabase.prepare(`
            SELECT description, internal_code FROM item_references
        `).get()).toEqual({
            description: "Preserved reference",
            internal_code: "LEGACY-1",
        });
        encryptedDatabase.close();

        const unkeyedDatabase = new Database(databasePath);
        expect(() => unkeyedDatabase.prepare("SELECT * FROM item_references").all()).toThrow();
        unkeyedDatabase.close();

        const reopenedDatabase = createDatabase(databasePath, key);
        expect(reopenedDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Preserved reference");
        reopenedDatabase.close();
    });

    it("encrypts new database files and rejects an incorrect key", () => {
        const databasePath = path.join(directory, "new.db");
        const key = Buffer.alloc(32, 9);
        const database = createDatabase(databasePath, key);
        database.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Encrypted reference");
        database.close();

        expect(() => createDatabase(databasePath, Buffer.alloc(32, 3))).toThrow();
        const reopenedDatabase = createDatabase(databasePath, key);
        expect(reopenedDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Encrypted reference");
        reopenedDatabase.close();
    });
});
