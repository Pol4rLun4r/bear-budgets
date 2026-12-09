import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { logError } from "../utils/logError.js";

const DEFAULT_ORDER_EMAIL_SETTINGS: OrderEmailSettings = {
    subject: "Pedido de venda",
    subject_suffix: "description",
    introduction: "",
    include_attachments: true,
    include_external_reference: true,
    include_notes: true,
    include_supplier_note: true,
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const isErrorWithCode = (error: unknown, code: string): boolean =>
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code;

const validateSettings = (value: unknown): OrderEmailSettings => {
    if (
        !isRecord(value)
        || Object.keys(value).some((key) => ![
            "subject",
            "subject_suffix",
            "introduction",
            "include_attachments",
            "include_external_reference",
            "include_notes",
            "include_supplier_note",
        ].includes(key))
        || typeof value.subject !== "string"
        || value.subject.length > 255
        || (
            value.subject_suffix !== "description"
            && value.subject_suffix !== "externalReference"
            && value.subject_suffix !== "orderNumber"
        )
        || typeof value.introduction !== "string"
        || value.introduction.length > 10_000
        || typeof value.include_attachments !== "boolean"
        || (value.include_external_reference !== undefined && typeof value.include_external_reference !== "boolean")
        || (value.include_notes !== undefined && typeof value.include_notes !== "boolean")
        || (value.include_supplier_note !== undefined && typeof value.include_supplier_note !== "boolean")
    ) {
        throw new Error("Invalid order email settings.");
    }

    return {
        subject: value.subject.trim(),
        subject_suffix: value.subject_suffix,
        introduction: value.introduction.trim(),
        include_attachments: value.include_attachments,
        include_external_reference: value.include_external_reference !== undefined
            ? value.include_external_reference
            : true,
        include_notes: value.include_notes !== undefined
            ? value.include_notes
            : true,
        include_supplier_note: value.include_supplier_note !== undefined
            ? value.include_supplier_note
            : true,
    };
};

const persistSettings = async (
    filePath: string,
    settings: OrderEmailSettings,
): Promise<void> => {
    await mkdir(path.dirname(filePath), { recursive: true });

    const temporaryPath = `${filePath}.${process.pid}.${randomUUID()}.tmp`;
    try {
        await writeFile(temporaryPath, `${JSON.stringify(settings, null, 2)}\n`, {
            encoding: "utf8",
            flag: "wx",
        });
        await rename(temporaryPath, filePath);
    } catch (error) {
        try {
            await unlink(temporaryPath);
        } catch (cleanupError) {
            if (!isErrorWithCode(cleanupError, "ENOENT")) {
                logError("Failed to remove temporary order email settings file.");
            }
        }
        throw error;
    }
};

export const createOrderEmailSettingsStore = (filePath: string) => {
    let currentSettings: OrderEmailSettings | undefined;
    let writeQueue = Promise.resolve();

    const initialize = async (): Promise<void> => {
        let contents: string;
        try {
            contents = await readFile(filePath, "utf8");
        } catch (error) {
            if (!isErrorWithCode(error, "ENOENT")) throw error;

            await persistSettings(filePath, DEFAULT_ORDER_EMAIL_SETTINGS);
            currentSettings = { ...DEFAULT_ORDER_EMAIL_SETTINGS };
            return;
        }

        currentSettings = validateSettings(JSON.parse(contents) as unknown);
    };

    const get = (): OrderEmailSettings => {
        if (!currentSettings) {
            throw new Error("Order email settings store has not been initialized.");
        }
        return { ...currentSettings };
    };

    const update = (input: unknown): Promise<OrderEmailSettings> => {
        const operation = writeQueue.then(async () => {
            const settings = validateSettings(input);
            await persistSettings(filePath, settings);
            currentSettings = settings;
            return get();
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    return { initialize, get, update };
};
