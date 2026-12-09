import { failure, success } from "../../utils/handleSuccess.js";

export const supplierRulesCode = {
    INVALID_SUPPLIER_ID: "O ID do fornecedor é inválido.",
    INVALID_NAME: "Informe o nome ou apelido do fornecedor com até 255 caracteres.",
    INVALID_NOTES: "As observações do fornecedor excedem o limite permitido.",
    INVALID_FIELDS: "Os campos extras do fornecedor são inválidos.",
    INVALID_FIELD_NAME: "Cada campo extra deve ter um nome com até 80 caracteres.",
    INVALID_FIELD_VALUE: "O conteúdo de um campo extra excede o limite permitido.",
    NAME_ALREADY_EXISTS: "Já existe um fornecedor com esse nome.",
    SUPPLIER_NOT_FOUND: "O fornecedor não foi encontrado.",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

export const validateSupplierId = (id: unknown) => {
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
        return failure(supplierRulesCode.INVALID_SUPPLIER_ID, "SUPPLIER_ID_INVALID");
    }
    return success(id);
};

export const validateSupplierName = (name: unknown) => {
    if (typeof name !== "string") return failure(supplierRulesCode.INVALID_NAME, "SUPPLIER_NAME_INVALID");
    const normalized = name.trim();
    if (!normalized || normalized.length > 255) {
        return failure(supplierRulesCode.INVALID_NAME, "SUPPLIER_NAME_INVALID");
    }
    return success(normalized);
};

const normalizeOptionalNotes = (notes: unknown) => {
    if (notes === undefined || notes === null) return success<string | null>(null);
    if (typeof notes !== "string" || notes.length > 10_000) {
        return failure(supplierRulesCode.INVALID_NOTES, "SUPPLIER_NOTES_INVALID");
    }
    const normalized = notes.trim();
    return success(normalized || null);
};

const validateFields = (fields: unknown) => {
    if (!Array.isArray(fields)) {
        return failure(supplierRulesCode.INVALID_FIELDS, "SUPPLIER_FIELDS_INVALID");
    }
    if (fields.length > 100) {
        return failure(supplierRulesCode.INVALID_FIELDS, "SUPPLIER_FIELDS_LIMIT");
    }

    const validated: SupplierFieldInput[] = [];
    const names = new Set<string>();

    for (const field of fields) {
        if (!isRecord(field)) {
            return failure(supplierRulesCode.INVALID_FIELDS, "SUPPLIER_FIELDS_INVALID");
        }
        if (typeof field.name !== "string") {
            return failure(supplierRulesCode.INVALID_FIELD_NAME, "SUPPLIER_FIELD_NAME_INVALID");
        }
        const name = field.name.trim();
        if (!name || name.length > 80) {
            return failure(supplierRulesCode.INVALID_FIELD_NAME, "SUPPLIER_FIELD_NAME_INVALID");
        }
        if (typeof field.value !== "string" || field.value.length > 10_000) {
            return failure(supplierRulesCode.INVALID_FIELD_VALUE, "SUPPLIER_FIELD_VALUE_INVALID");
        }

        const nameKey = name.normalize("NFKC").toLowerCase();
        if (names.has(nameKey)) {
            return failure("Não repita os nomes dos campos extras.", "SUPPLIER_FIELD_NAME_DUPLICATE");
        }
        names.add(nameKey);
        validated.push({ name, value: field.value.trim() });
    }

    return success(validated);
};

export const validateSupplierPayload = (payload: unknown) => {
    if (!isRecord(payload)) {
        return failure(supplierRulesCode.INVALID_FIELDS, "SUPPLIER_PAYLOAD_INVALID");
    }

    const nameResult = validateSupplierName(payload.name);
    if (!nameResult.success) return nameResult;

    const notesResult = normalizeOptionalNotes(payload.notes);
    if (!notesResult.success) return notesResult;

    const fieldsResult = validateFields(payload.fields ?? []);
    if (!fieldsResult.success) return fieldsResult;

    return success({
        name: nameResult.data,
        notes: notesResult.data,
        fields: fieldsResult.data,
    });
};

export const validateUpdateSupplierPayload = (payload: unknown) => {
    if (!isRecord(payload)) {
        return failure(supplierRulesCode.INVALID_SUPPLIER_ID, "SUPPLIER_ID_INVALID");
    }
    const idResult = validateSupplierId(payload.id);
    if (!idResult.success) return idResult;

    const supplierResult = validateSupplierPayload(payload);
    if (!supplierResult.success) return supplierResult;

    return success({ id: idResult.data, ...supplierResult.data });
};

export const validateDeleteSupplierPayload = (payload: unknown) => {
    if (!isRecord(payload)) {
        return failure(supplierRulesCode.INVALID_SUPPLIER_ID, "SUPPLIER_ID_INVALID");
    }
    const idResult = validateSupplierId(payload.id);
    if (!idResult.success) return idResult;

    if (
        typeof payload.expectedOrderCount !== "number"
        || !Number.isSafeInteger(payload.expectedOrderCount)
        || payload.expectedOrderCount < 0
    ) {
        return failure("A quantidade de pedidos associados é inválida.", "SUPPLIER_ORDER_COUNT_INVALID");
    }

    return success({
        id: idResult.data,
        expectedOrderCount: payload.expectedOrderCount,
    });
};
