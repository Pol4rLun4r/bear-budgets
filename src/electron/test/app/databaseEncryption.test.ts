import type { safeStorage } from "electron";
import { mkdtemp, readFile, rm, stat, unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createDatabase } from "../../db/connection.js";
import { getDatabaseEncryptionKey } from "../../app/databaseEncryption.js";

type KeyStorage = typeof safeStorage;

const createStorage = (
    backend: ReturnType<KeyStorage["getSelectedStorageBackend"]>,
): KeyStorage => ({
    decryptString: (encrypted) => encrypted.toString("utf8").replace(/^protected:/, ""),
    encryptString: (plainText) => Buffer.from(`protected:${plainText}`),
    getSelectedStorageBackend: () => backend,
    isEncryptionAvailable: () => true,
    setUsePlainTextEncryption: () => undefined,
});

describe("database encryption key storage", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-key-test-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("uses the OS safe-storage provider and reuses the generated key", async () => {
        const databasePath = path.join(directory, "bear-budgets.db");
        const storage = createStorage("gnome_libsecret");
        const firstKey = await getDatabaseEncryptionKey(
            databasePath,
            path.join(directory, "profile"),
            storage,
            "linux",
        );
        const stored = JSON.parse(await readFile(
            path.join(directory, "profile", "bear-budgets-database-key.json"),
            "utf8",
        )) as { storage: string; key: string };
        const secondKey = await getDatabaseEncryptionKey(
            databasePath,
            path.join(directory, "profile"),
            storage,
            "linux",
        );

        expect(stored.storage).toBe("electron-safe-storage");
        expect(stored.key).not.toContain(firstKey.toString("base64"));
        expect(secondKey).toEqual(firstKey);
    });

    it("uses restricted file permissions when Linux has only basic text storage", async () => {
        const databasePath = path.join(directory, "bear-budgets.db");
        const profilePath = path.join(directory, "profile");
        const key = await getDatabaseEncryptionKey(
            databasePath,
            profilePath,
            createStorage("basic_text"),
            "linux",
        );
        const keyPath = path.join(profilePath, "bear-budgets-database-key.json");
        const stored = JSON.parse(await readFile(keyPath, "utf8")) as {
            storage: string;
            key: string;
        };

        expect(stored.storage).toBe("restricted-file");
        expect((await stat(keyPath)).mode & 0o777).toBe(0o600);
        expect(await getDatabaseEncryptionKey(
            databasePath,
            profilePath,
            createStorage("basic_text"),
            "linux",
        )).toEqual(key);
    });

    it("does not replace a missing key for an encrypted database", async () => {
        const databasePath = path.join(directory, "bear-budgets.db");
        const profilePath = path.join(directory, "profile");
        const keyPath = path.join(profilePath, "bear-budgets-database-key.json");
        const key = await getDatabaseEncryptionKey(
            databasePath,
            profilePath,
            createStorage("gnome_libsecret"),
            "linux",
        );
        createDatabase(databasePath, key).close();
        await unlink(keyPath);

        await expect(getDatabaseEncryptionKey(
            databasePath,
            profilePath,
            createStorage("gnome_libsecret"),
            "linux",
        )).rejects.toThrow("parece criptografado");
        await expect(readFile(keyPath)).rejects.toMatchObject({ code: "ENOENT" });
    });
});
