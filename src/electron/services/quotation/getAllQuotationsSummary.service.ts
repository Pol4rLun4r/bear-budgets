// database
import type { Database } from "better-sqlite3";

// utils
import { success, failure } from "../../utils/handleSuccess.js";

// repositories
import { createRepositories } from "../../repositories/index.js";

const isQuotationStatus = (value: unknown): value is QuotationStatus =>
    value === 0 || value === 1 || value === 2 || value === 3 || value === 4 || value === 5;

/** pegar resumo de todas as cotações (dados base) */
const getAllQuotationsSummary = (db: Database) => (rawFilter?: unknown) => {
    const repo = createRepositories(db);
    let rawQuery: unknown;
    let rawStatus: unknown;

    if (typeof rawFilter === "string") {
        rawQuery = rawFilter;
    } else if (rawFilter !== undefined && typeof rawFilter === "object" && rawFilter !== null) {
        rawQuery = "query" in rawFilter ? rawFilter.query : undefined;
        rawStatus = "status" in rawFilter ? rawFilter.status : undefined;
    } else if (rawFilter !== undefined) {
        return failure("A pesquisa deve ser um texto válido", "INVALID_SEARCH_QUERY");
    }

    if (rawQuery !== undefined && typeof rawQuery !== "string") {
        return failure("A pesquisa deve ser um texto válido", "INVALID_SEARCH_QUERY");
    }

    if (rawStatus !== undefined && !isQuotationStatus(rawStatus)) {
        return failure("O status deve ser válido", "INVALID_QUOTATION_STATUS");
    }

    const query = rawQuery?.trim();
    const status = rawStatus;
    const quotations = query
        ? repo.quotation.base.searchSummary(query, status)
        : repo.quotation.base.getAllSummary(status);

    if (quotations === undefined) {
        return failure("Erro interno ao buscar cotações");
    }

    return success(quotations);
}

export default getAllQuotationsSummary;