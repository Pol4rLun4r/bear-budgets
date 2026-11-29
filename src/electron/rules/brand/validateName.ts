import { failure, success } from "../../utils/handleSuccess.js";

export const rulesCode = {
    INVALID_NAME: "Informe um nome de marca com até 80 caracteres.",
    INVALID_ID: "O ID da marca é inválido.",
    NAME_ALREADY_EXISTS: "Já existe uma marca com esse nome.",
    BRAND_NOT_FOUND: "A marca não foi encontrada.",
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

export const validateBrandId = (id: unknown) => {
    if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) {
        return failure(rulesCode.INVALID_ID, "BRAND_ID_INVALID");
    }

    return success(id);
};

export const validateRenamePayload = (payload: unknown) => {
    if (!isRecord(payload)) {
        return failure(rulesCode.INVALID_ID, "BRAND_ID_INVALID");
    }

    const idResult = validateBrandId(payload.id);
    if (!idResult.success) return idResult;

    const nameResult = validateName(payload.name);
    if (!nameResult.success) return nameResult;

    return success({ id: idResult.data, name: nameResult.data });
};

export const validateDeletePayload = (payload: unknown) => {
    if (!isRecord(payload)) {
        return failure(rulesCode.INVALID_ID, "BRAND_ID_INVALID");
    }

    const idResult = validateBrandId(payload.id);
    if (!idResult.success) return idResult;
    const expectedItemCount = payload.expectedItemCount;
    if (
        typeof expectedItemCount !== "number"
        || !Number.isSafeInteger(expectedItemCount)
        || expectedItemCount < 0
    ) {
        return failure("A quantidade de itens associados é inválida.", "BRAND_ITEM_COUNT_INVALID");
    }

    return success({ id: idResult.data, expectedItemCount });
};

const validateName = (name: unknown) => {
    if (typeof name !== "string") return failure(rulesCode.INVALID_NAME);

    const normalizedName = name.trim();
    if (!normalizedName || normalizedName.length > 80) {
        return failure(rulesCode.INVALID_NAME);
    }

    return success(normalizedName);
};

export default validateName;
