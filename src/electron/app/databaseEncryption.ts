import { app, safeStorage } from "electron";
import { randomBytes, randomUUID } from "node:crypto";
import { chmod, mkdir, open, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const KEY_FILE_NAME = "bear-budgets-database-key.json";
const SQLITE_HEADER = Buffer.from("SQLite format 3\0");

type KeyStorage = typeof safeStorage;
type KeyFile =
    | { version: 1; storage: "electron-safe-storage"; key: string }
    | { version: 1; storage: "restricted-file"; key: string };

const isKeyFile = (value: unknown): value is KeyFile =>
    typeof value === "object" &&
    value !== null &&
    "version" in value &&
    value.version === 1 &&
    "storage" in value &&
    (value.storage === "electron-safe-storage" || value.storage === "restricted-file") &&
    "key" in value &&
    typeof value.key === "string";

const decodeKey = (value: string): Buffer => {
    const key = Buffer.from(value, "base64");
    if (key.length !== 32 || key.toString("base64") !== value) {
        throw new Error("A chave de criptografia do banco de dados é inválida.");
    }
    return key;
};

const assertDatabaseIsNotEncrypted = async (databasePath: string) => {
    let file;
    try {
        file = await open(databasePath, "r");
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
        throw error;
    }

    try {
        const { size } = await file.stat();
        if (size === 0) return;
        if (size < SQLITE_HEADER.length) {
            throw new Error(
                "O banco existente não pode ser verificado. A chave de criptografia foi removida?",
            );
        }

        const header = Buffer.alloc(SQLITE_HEADER.length);
        const { bytesRead } = await file.read(header, 0, header.length, 0);
        if (bytesRead !== header.length || !header.equals(SQLITE_HEADER)) {
            throw new Error(
                "O banco existente parece criptografado, mas a chave local não foi encontrada.",
            );
        }
    } finally {
        await file.close();
    }
};

const shouldUseSafeStorage = (storage: KeyStorage, platform: NodeJS.Platform) =>
    storage.isEncryptionAvailable() &&
    !(platform === "linux" && storage.getSelectedStorageBackend() === "basic_text");

const writeKeyFile = async (keyPath: string, value: KeyFile) => {
    const temporaryPath = `${keyPath}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporaryPath, JSON.stringify(value), { mode: 0o600, flag: "wx" });
        if (process.platform !== "win32") await chmod(temporaryPath, 0o600);
        await rename(temporaryPath, keyPath);
    } catch (error) {
        await rm(temporaryPath, { force: true });
        throw error;
    }
};

export const getDatabaseEncryptionKey = async (
    databasePath: string,
    keyDirectory = app.getPath("userData"),
    storage: KeyStorage = safeStorage,
    platform: NodeJS.Platform = process.platform,
): Promise<Buffer> => {
    if (databasePath === ":memory:") {
        throw new Error("Um banco em memória não precisa de uma chave persistente.");
    }

    await mkdir(keyDirectory, { recursive: true, mode: 0o700 });
    const keyPath = path.join(keyDirectory, KEY_FILE_NAME);

    let serializedKey: string;
    try {
        serializedKey = await readFile(keyPath, "utf8");
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;

        await assertDatabaseIsNotEncrypted(databasePath);
        const key = randomBytes(32);
        const useSafeStorage = shouldUseSafeStorage(storage, platform);
        const keyValue = key.toString("base64");
        const keyFile: KeyFile = useSafeStorage
            ? {
                version: 1,
                storage: "electron-safe-storage",
                key: storage.encryptString(keyValue).toString("base64"),
            }
            : { version: 1, storage: "restricted-file", key: keyValue };
        await writeKeyFile(keyPath, keyFile);
        return key;
    }

    let parsedKey: unknown;
    try {
        parsedKey = JSON.parse(serializedKey);
    } catch (error) {
        throw new Error("O arquivo da chave de criptografia não contém JSON válido.", {
            cause: error,
        });
    }
    if (!isKeyFile(parsedKey)) {
        throw new Error("O arquivo da chave de criptografia tem um formato desconhecido.");
    }

    if (parsedKey.storage === "restricted-file") return decodeKey(parsedKey.key);
    if (!storage.isEncryptionAvailable()) {
        throw new Error("O cofre do sistema operacional não está disponível para abrir a chave.");
    }

    let decryptedKey: string;
    try {
        decryptedKey = storage.decryptString(Buffer.from(parsedKey.key, "base64"));
    } catch (error) {
        throw new Error("Não foi possível abrir a chave do banco no cofre do sistema.", {
            cause: error,
        });
    }
    return decodeKey(decryptedKey);
};
