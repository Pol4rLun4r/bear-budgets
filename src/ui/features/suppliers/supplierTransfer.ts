import { findSimilarName } from "@/utils/findSimilarName";

const SUPPLIER_TRANSFER_FORMAT = "bear-budgets-suppliers";

export type SupplierTransferRecord = {
    name: string;
    notes: string | null;
    fields: SupplierFieldInput[];
};

export type SimilarSupplier = {
    supplier: Supplier;
    score: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const normalizeSupplierNameKey = (name: string) =>
    name.trim().normalize("NFKC").toLowerCase();

const validateTransferRecord = (
    value: unknown,
    index: number,
): SupplierTransferRecord => {
    const label = `O fornecedor ${index + 1}`;
    if (!isRecord(value) || typeof value.name !== "string") {
        throw new Error(`${label} não tem um nome válido.`);
    }

    const name = value.name.trim();
    if (!name || name.length > 255) {
        throw new Error(`${label} precisa ter um nome com até 255 caracteres.`);
    }

    const notes = value.notes === undefined ? null : value.notes;
    if (notes !== null && (typeof notes !== "string" || notes.length > 10_000)) {
        throw new Error(`${label} tem observações inválidas.`);
    }

    const fields = value.fields === undefined ? [] : value.fields;
    if (!Array.isArray(fields) || fields.length > 100) {
        throw new Error(`${label} tem uma lista de campos extras inválida.`);
    }

    const fieldNames = new Set<string>();
    const validatedFields = fields.map((field: unknown, fieldIndex: number) => {
        if (
            !isRecord(field)
            || typeof field.name !== "string"
            || typeof field.value !== "string"
        ) {
            throw new Error(`${label}, campo extra ${fieldIndex + 1}: conteúdo inválido.`);
        }

        const fieldName = field.name.trim();
        const fieldKey = fieldName.normalize("NFKC").toLowerCase();
        if (!fieldName || fieldName.length > 80 || field.value.length > 10_000) {
            throw new Error(`${label}, campo extra ${fieldIndex + 1}: nome ou conteúdo inválido.`);
        }
        if (fieldNames.has(fieldKey)) {
            throw new Error(`${label} repete o nome de um campo extra.`);
        }
        fieldNames.add(fieldKey);
        return { name: fieldName, value: field.value.trim() };
    });

    return {
        name,
        notes: typeof notes === "string" ? notes.trim() || null : null,
        fields: validatedFields,
    };
};

export const parseSupplierTransfer = (contents: string): SupplierTransferRecord[] => {
    let parsed: unknown;
    try {
        parsed = JSON.parse(contents);
    } catch (error) {
        if (error instanceof SyntaxError) {
            throw new Error("O arquivo selecionado não contém um JSON válido.", { cause: error });
        }
        throw error;
    }

    if (
        !isRecord(parsed)
        || parsed.format !== SUPPLIER_TRANSFER_FORMAT
        || parsed.version !== 1
        || !Array.isArray(parsed.suppliers)
    ) {
        throw new Error("O arquivo não é uma exportação de fornecedores do Bear Budgets compatível.");
    }
    if (parsed.suppliers.length === 0) {
        throw new Error("O arquivo não contém fornecedores para importar.");
    }

    return parsed.suppliers.map(validateTransferRecord);
};

export const findSimilarSupplier = (
    name: string,
    suppliers: Supplier[],
): SimilarSupplier | null => {
    const match = findSimilarName(name, suppliers, (supplier) => supplier.name);
    return match ? { supplier: match.item, score: match.score } : null;
};

export const supplierNameAlreadyExists = (
    name: string,
    suppliers: Supplier[],
    exceptId?: number,
) => suppliers.some((supplier) =>
    supplier.id !== exceptId
    && normalizeSupplierNameKey(supplier.name) === normalizeSupplierNameKey(name)
);
