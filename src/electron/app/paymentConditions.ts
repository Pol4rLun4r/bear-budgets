import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { logError } from "../utils/logError.js";

const MAX_CONDITIONS = 100;
const MAX_CONDITION_LENGTH = 2_000;

const isErrorWithCode = (error: unknown, code: string): boolean =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code;

const validateCondition = (value: unknown): string => {
    if (typeof value !== "string") {
        throw new Error("Invalid payment condition: expected text.");
    }

    const condition = value.trim();
    if (condition.length === 0 || condition.length > MAX_CONDITION_LENGTH) {
        throw new Error(`Invalid payment condition: text must contain 1 to ${MAX_CONDITION_LENGTH} characters.`);
    }

    return condition;
};

const validateConditions = (value: unknown): string[] => {
    if (!Array.isArray(value) || value.length > MAX_CONDITIONS) {
        throw new Error(`Invalid payment conditions file: expected a list of up to ${MAX_CONDITIONS} entries.`);
    }

    const conditions = value.map(validateCondition);
    if (new Set(conditions.map((condition) => condition.toLowerCase())).size !== conditions.length) {
        throw new Error("Invalid payment conditions file: entries must be unique.");
    }

    return conditions;
};

const persistConditions = async (filePath: string, conditions: string[]): Promise<void> => {
    await mkdir(path.dirname(filePath), { recursive: true });

    const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporaryPath, `${JSON.stringify(conditions, null, 2)}\n`, {
            encoding: "utf8",
            flag: "wx",
        });
        await rename(temporaryPath, filePath);
    } catch (error) {
        try {
            await unlink(temporaryPath);
        } catch (cleanupError) {
            if (!isErrorWithCode(cleanupError, "ENOENT")) {
                logError("Failed to remove temporary payment conditions file.");
            }
        }
        throw error;
    }
};

export const createPaymentConditionsStore = (filePath: string) => {
    let currentConditions: string[] | undefined;
    let writeQueue = Promise.resolve();

    const initialize = async (): Promise<void> => {
        let contents: string;
        try {
            contents = await readFile(filePath, "utf8");
        } catch (error) {
            if (!isErrorWithCode(error, "ENOENT")) throw error;

            await persistConditions(filePath, []);
            currentConditions = [];
            return;
        }

        currentConditions = validateConditions(JSON.parse(contents) as unknown);
    };

    const get = (): string[] => {
        if (!currentConditions) {
            throw new Error("Payment conditions store has not been initialized.");
        }
        return [...currentConditions];
    };

    const add = (input: unknown): Promise<string[]> => {
        const operation = writeQueue.then(async () => {
            if (!currentConditions) {
                throw new Error("Payment conditions store has not been initialized.");
            }

            const condition = validateCondition(input);
            if (currentConditions.length >= MAX_CONDITIONS) {
                throw new Error(`A maximum of ${MAX_CONDITIONS} payment conditions can be saved.`);
            }
            if (currentConditions.some((existing) =>
                existing.toLowerCase() === condition.toLowerCase())) {
                throw new Error("A payment condition with this text already exists.");
            }

            const nextConditions = [...currentConditions, condition];
            await persistConditions(filePath, nextConditions);
            currentConditions = nextConditions;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    const remove = (input: unknown): Promise<string[]> => {
        const operation = writeQueue.then(async () => {
            if (!currentConditions) {
                throw new Error("Payment conditions store has not been initialized.");
            }

            const condition = validateCondition(input);
            const conditionIndex = currentConditions.findIndex((existing) =>
                existing.toLowerCase() === condition.toLowerCase());
            if (conditionIndex < 0) {
                throw new Error("Payment condition not found.");
            }

            const nextConditions = currentConditions.filter((_, index) => index !== conditionIndex);
            await persistConditions(filePath, nextConditions);
            currentConditions = nextConditions;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    return { initialize, get, add, remove };
};
