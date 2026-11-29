import type { Database } from "better-sqlite3";

import { createRepositories } from "../../repositories/index.js";
import { failure, success } from "../../utils/handleSuccess.js";
import helpers from "../../utils/helpers.js";

const deleteQuotationService = (db: Database) => {
    const repo = createRepositories(db);

    return (rawQuotationId: unknown) => {
        if (
            typeof rawQuotationId !== "number"
            || !helpers.isValidPositiveInteger(rawQuotationId)
        ) {
            return failure("ID da cotação inválido.", "INVALID_QUOTATION_ID");
        }

        const deleted = repo.workFlows.deleteQuotation(rawQuotationId);
        if (!deleted) {
            return failure(`Cotação com ID ${rawQuotationId} não encontrada.`, "QUOTATION_NOT_FOUND");
        }

        return success(true);
    };
};

export default deleteQuotationService;
