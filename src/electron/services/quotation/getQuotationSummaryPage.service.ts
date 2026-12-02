import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { failure, success } from "../../utils/handleSuccess.js";
import { isValidPage } from "../../utils/pagination.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const isQuotationStatus = (value: unknown): value is QuotationStatus =>
    value === 0 || value === 1 || value === 2 || value === 3 || value === 4 || value === 5;

const getQuotationSummaryPage = (db: Database) => (rawFilter: unknown) => {
    if (!isRecord(rawFilter)) {
        return failure("Os filtros da página de cotações são inválidos.", "INVALID_QUOTATION_FILTER");
    }

    if (!isValidPage(rawFilter.page)) {
        return failure("A página solicitada é inválida.", "INVALID_PAGE");
    }

    const rawQuery = rawFilter.query;
    if (rawQuery !== undefined && typeof rawQuery !== "string") {
        return failure("A pesquisa deve ser um texto válido", "INVALID_SEARCH_QUERY");
    }

    const rawStatus = rawFilter.status;
    if (rawStatus !== undefined && !isQuotationStatus(rawStatus)) {
        return failure("O status deve ser válido", "INVALID_QUOTATION_STATUS");
    }

    const repo = createRepositories(db);
    return success(repo.quotation.base.getSummaryPage(
        rawQuery?.trim() || undefined,
        rawStatus,
        rawFilter.page,
    ));
};

export default getQuotationSummaryPage;
