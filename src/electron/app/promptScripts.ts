import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { logError } from "../utils/logError.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const hasOnlyKeys = (value: Record<string, unknown>, keys: string[]): boolean =>
    Object.keys(value).every((key) => keys.includes(key));

const isErrorWithCode = (error: unknown, code: string): boolean =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code;

const isPromptScriptId = (value: unknown): value is string =>
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const validatePromptScriptContent = (value: unknown): NewCustomPromptScript => {
    if (
        !isRecord(value) ||
        !hasOnlyKeys(value, ["title", "color", "prompt"]) ||
        typeof value.title !== "string" ||
        typeof value.color !== "string" ||
        typeof value.prompt !== "string"
    ) {
        throw new Error("Invalid prompt script: provide a title, color, and prompt.");
    }

    const title = value.title.trim();
    const words = title.split(/\s+/);
    if (title.length === 0 || title.length > 40 || words.length > 4) {
        throw new Error("Invalid prompt script: the title must contain 1 to 4 words and at most 40 characters.");
    }

    if (!/^#[0-9a-f]{6}$/i.test(value.color)) {
        throw new Error("Invalid prompt script: the color must be a hexadecimal color.");
    }

    const prompt = value.prompt.trim();
    if (prompt.length === 0 || prompt.length > 50000) {
        throw new Error("Invalid prompt script: the prompt must contain 1 to 50000 characters.");
    }

    return { title, color: value.color.toUpperCase(), prompt };
};

const validatePromptScripts = (value: unknown): CustomPromptScript[] => {
    if (!Array.isArray(value)) {
        throw new Error("Invalid prompt scripts file: expected a list of prompt scripts.");
    }

    const scripts = value.map((entry): CustomPromptScript => {
        if (
            !isRecord(entry) ||
            !hasOnlyKeys(entry, ["id", "title", "color", "prompt"]) ||
            !isPromptScriptId(entry.id)
        ) {
            throw new Error("Invalid prompt scripts file: a prompt script entry is malformed.");
        }

        return {
            id: entry.id,
            ...validatePromptScriptContent({
                title: entry.title,
                color: entry.color,
                prompt: entry.prompt,
            }),
        };
    });

    if (new Set(scripts.map(({ id }) => id)).size !== scripts.length) {
        throw new Error("Invalid prompt scripts file: IDs must be unique.");
    }

    return scripts;
};

const persistPromptScripts = async (
    filePath: string,
    scripts: CustomPromptScript[],
): Promise<void> => {
    await mkdir(path.dirname(filePath), { recursive: true });

    const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporaryPath, `${JSON.stringify(scripts, null, 2)}\n`, {
            encoding: "utf8",
            flag: "wx",
        });
        await rename(temporaryPath, filePath);
    } catch (error) {
        try {
            await unlink(temporaryPath);
        } catch (cleanupError) {
            if (!isErrorWithCode(cleanupError, "ENOENT")) {
                logError("Failed to remove temporary prompt scripts file.");
            }
        }
        throw error;
    }
};

export const createPromptScriptsStore = (filePath: string) => {
    let currentScripts: CustomPromptScript[] | undefined;
    let writeQueue = Promise.resolve();

    const initialize = async (): Promise<void> => {
        let contents: string;
        try {
            contents = await readFile(filePath, "utf8");
        } catch (error) {
            if (!isErrorWithCode(error, "ENOENT")) {
                throw error;
            }

            await persistPromptScripts(filePath, []);
            currentScripts = [];
            return;
        }

        currentScripts = validatePromptScripts(JSON.parse(contents));
    };

    const get = (): CustomPromptScript[] => {
        if (!currentScripts) {
            throw new Error("Prompt scripts store has not been initialized.");
        }
        return currentScripts.map((script) => ({ ...script }));
    };

    const add = (input: unknown): Promise<CustomPromptScript[]> => {
        const operation = writeQueue.then(async () => {
            if (!currentScripts) {
                throw new Error("Prompt scripts store has not been initialized.");
            }

            const script = validatePromptScriptContent(input);
            const nextScripts = [...currentScripts, { id: randomUUID(), ...script }];
            await persistPromptScripts(filePath, nextScripts);
            currentScripts = nextScripts;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    const update = (input: unknown): Promise<CustomPromptScript[]> => {
        const operation = writeQueue.then(async () => {
            if (!currentScripts) {
                throw new Error("Prompt scripts store has not been initialized.");
            }
            if (
                !isRecord(input) ||
                !hasOnlyKeys(input, ["id", "title", "color", "prompt"]) ||
                !isPromptScriptId(input.id)
            ) {
                throw new Error("Invalid prompt script: provide a valid prompt script ID.");
            }

            const index = currentScripts.findIndex(({ id }) => id === input.id);
            if (index === -1) {
                throw new Error("Custom prompt script not found.");
            }

            const updatedScript = {
                id: input.id,
                ...validatePromptScriptContent({
                    title: input.title,
                    color: input.color,
                    prompt: input.prompt,
                }),
            };
            const nextScripts = [...currentScripts];
            nextScripts[index] = updatedScript;
            await persistPromptScripts(filePath, nextScripts);
            currentScripts = nextScripts;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    const remove = (id: unknown): Promise<CustomPromptScript[]> => {
        const operation = writeQueue.then(async () => {
            if (!currentScripts) {
                throw new Error("Prompt scripts store has not been initialized.");
            }
            if (!isPromptScriptId(id)) {
                throw new Error("Invalid prompt script ID.");
            }

            const nextScripts = currentScripts.filter((script) => script.id !== id);
            if (nextScripts.length === currentScripts.length) {
                throw new Error("Custom prompt script not found.");
            }

            await persistPromptScripts(filePath, nextScripts);
            currentScripts = nextScripts;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    return { initialize, get, add, update, remove };
};
