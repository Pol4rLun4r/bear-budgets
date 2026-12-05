import * as Database from "better-sqlite3";
import type { Database as DatabaseType } from "better-sqlite3";
import { runMigrations } from "./migrate.js";

const configureSqlCipher = (database: DatabaseType) => {
    database.pragma("cipher='sqlcipher'");
    database.pragma("legacy=4");
};

const assertDatabaseIsReadable = (database: DatabaseType) => {
    database.prepare("SELECT COUNT(*) FROM sqlite_master").get();
};

const assertLegacyDatabase = (database: DatabaseType) => {
    const integrity = database.pragma("integrity_check") as Array<{
        integrity_check: string;
    }>;
    const expectedTables = database.prepare(`
        SELECT COUNT(*) AS count
        FROM sqlite_master
        WHERE type = 'table' AND name IN ('quotations', 'item_references')
    `).pluck().get() as number;

    if (integrity[0]?.integrity_check !== "ok" || expectedTables !== 2) {
        throw new Error("O banco existente não é um banco Bear Budgets válido.");
    }
};

export const encryptLegacyDatabase = (
    databasePath: string,
    key: Buffer,
): DatabaseType => {
    const database = new Database.default(databasePath, { fileMustExist: true });
    try {
        configureSqlCipher(database);
        assertLegacyDatabase(database);
        if (database.rekey(key) !== 0) {
            throw new Error("O SQLite não conseguiu criptografar o banco existente.");
        }
        assertDatabaseIsReadable(database);
        assertLegacyDatabase(database);
        return database;
    } catch (error) {
        database.close();
        throw error;
    }
};

const openEncryptedDatabase = (databasePath: string, key: Buffer): DatabaseType => {
    const database = new Database.default(databasePath);
    try {
        configureSqlCipher(database);
        database.key(key);
        assertDatabaseIsReadable(database);
        return database;
    } catch (encryptedOpenError) {
        database.close();
        try {
            return encryptLegacyDatabase(databasePath, key);
        } catch (legacyEncryptionError) {
            throw new AggregateError(
                [encryptedOpenError],
                "O banco não pôde ser aberto com a chave e não passou pela migração de criptografia.",
                { cause: legacyEncryptionError },
            );
        }
    }
};

export const createDatabase = (
    dbPath: string,
    encryptionKey?: Buffer,
): DatabaseType => {
    const db = encryptionKey && dbPath !== ":memory:"
        ? openEncryptedDatabase(dbPath, encryptionKey)
        : new Database.default(dbPath);

    try {
        db.pragma("foreign_keys = ON");
        runMigrations(db);
        return db;
    } catch (error) {
        db.close();
        throw error;
    }
};