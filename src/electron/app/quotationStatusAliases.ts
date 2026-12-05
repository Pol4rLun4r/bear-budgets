import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { logError } from "../utils/logError.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const isErrorWithCode = (error: unknown, code: string): boolean =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code;

const isQuotationStatus = (value: number): value is QuotationStatus =>
    Number.isInteger(value) && value >= 0 && value <= 5;

const validateAliases = (value: unknown): QuotationStatusAliases => {
    if (!isRecord(value)) {
        throw new Error("Invalid quotation status aliases file: expected an object.");
    }

    const aliases: QuotationStatusAliases = {};
    for (const [statusKey, aliasValue] of Object.entries(value)) {
        const status = Number(statusKey);
        if (
            !/^[0-5]$/.test(statusKey) ||
            !isQuotationStatus(status) ||
            typeof aliasValue !== "string"
        ) {
            throw new Error("Invalid quotation status aliases file: an alias entry is malformed.");
        }

        const alias = aliasValue.trim();
        if (alias.length === 0 || alias.length > 80) {
            throw new Error("Invalid quotation status alias: the name must contain 1 to 80 characters.");
        }

        aliases[status] = alias;
    }

    return aliases;
};

const persistAliases = async (
    filePath: string,
    aliases: QuotationStatusAliases,
): Promise<void> => {
    await mkdir(path.dirname(filePath), { recursive: true });

    const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporaryPath, `${JSON.stringify(aliases, null, 2)}\n`, {
            encoding: "utf8",
            flag: "wx",
        });
        await rename(temporaryPath, filePath);
    } catch (error) {
        try {
            await unlink(temporaryPath);
        } catch (cleanupError) {
            if (!isErrorWithCode(cleanupError, "ENOENT")) {
                logError("Failed to remove temporary quotation status aliases file.");
            }
        }
        throw error;
    }
};

export const createQuotationStatusAliasesStore = (filePath: string) => {
    let currentAliases: QuotationStatusAliases | undefined;
    let writeQueue = Promise.resolve();

    const initialize = async (): Promise<void> => {
        let contents: string;
        try {
            contents = await readFile(filePath, "utf8");
        } catch (error) {
            if (!isErrorWithCode(error, "ENOENT")) {
                throw error;
            }

            await persistAliases(filePath, {});
            currentAliases = {};
            return;
        }

        currentAliases = validateAliases(JSON.parse(contents));
    };

    const get = (): QuotationStatusAliases => {
        if (!currentAliases) {
            throw new Error("Quotation status aliases store has not been initialized.");
        }
        return { ...currentAliases };
    };

    const set = (
        input: unknown,
    ): Promise<QuotationStatusAliases> => {
        const operation = writeQueue.then(async () => {
            if (!currentAliases) {
                throw new Error("Quotation status aliases store has not been initialized.");
            }
            if (
                !isRecord(input) ||
                Object.keys(input).some((key) => key !== "status" && key !== "alias") ||
                typeof input.status !== "number" ||
                !isQuotationStatus(input.status) ||
                (input.alias !== null && typeof input.alias !== "string")
            ) {
                throw new Error("Invalid quotation status alias: provide a valid status and name.");
            }

            const nextAliases = { ...currentAliases };
            if (input.alias === null || input.alias.trim().length === 0) {
                delete nextAliases[input.status];
            } else {
                const alias = input.alias.trim();
                if (alias.length > 80) {
                    throw new Error("Invalid quotation status alias: the name must contain 1 to 80 characters.");
                }
                nextAliases[input.status] = alias;
            }

            await persistAliases(filePath, nextAliases);
            currentAliases = nextAliases;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    return { initialize, get, set };
};
