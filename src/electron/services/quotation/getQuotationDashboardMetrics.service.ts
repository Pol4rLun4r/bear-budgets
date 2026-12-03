import type { Database } from "better-sqlite3";

import { createRepositories } from "../../repositories/index.js";
import { success } from "../../utils/handleSuccess.js";

const isValidMonth = (value: unknown): value is string => {
    if (typeof value !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(value)) {
        return false;
    }

    const year = Number(value.slice(0, 4));
    return year >= 1 && year <= 9998;
};

const getQuotationDashboardMetrics = (db: Database) => (rawMonth: unknown) => {
    if (!isValidMonth(rawMonth)) {
        return {
            success: false as const,
            data: "O mês deve estar no formato AAAA-MM.",
            code: "INVALID_DASHBOARD_MONTH",
        };
    }

    const repo = createRepositories(db);
    return success(repo.quotation.base.getDashboardMetrics(rawMonth));
};

export default getQuotationDashboardMetrics;
