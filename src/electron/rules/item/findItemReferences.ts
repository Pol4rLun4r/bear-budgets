// utils
import { failure, success } from "../../utils/handleSuccess.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** valida os critérios de busca da lista de referências de item. */
const findItemReferencesRules = (payload: unknown) => {
    let query: string | undefined;
    let brandId: number | undefined;

    if (typeof payload === "string" || payload === undefined) {
        query = payload;
    } else if (isRecord(payload)) {
        const criteria = payload;
        const rawQuery = criteria.query;
        const rawBrandId = criteria.brandId;
        if (rawQuery !== undefined && typeof rawQuery !== "string") {
            return failure("O termo de busca deve ser um texto válido.", "SEARCH_QUERY_INVALID");
        }
        if (
            rawBrandId !== undefined
            && rawBrandId !== null
            && (typeof rawBrandId !== "number"
                || !Number.isSafeInteger(rawBrandId)
                || rawBrandId <= 0)
        ) {
            return failure("A marca selecionada é inválida.", "BRAND_ID_INVALID");
        }
        query = typeof rawQuery === "string" ? rawQuery : undefined;
        brandId = typeof rawBrandId === "number" ? rawBrandId : undefined;
    } else {
        return failure("Os filtros da lista de itens são inválidos.", "ITEM_FILTER_INVALID");
    }

    if (query !== undefined && typeof query !== "string") {
        return failure("O termo de busca deve ser um texto válido.", "SEARCH_QUERY_INVALID");
    }
    if (brandId !== undefined && (!Number.isSafeInteger(brandId) || brandId <= 0)) {
        return failure("A marca selecionada é inválida.", "BRAND_ID_INVALID");
    }

    const normalizedQuery = query?.trim() || undefined;
    return success({ query: normalizedQuery, brandId }, normalizedQuery ? undefined : "GET_ALL");
};

export default findItemReferencesRules;