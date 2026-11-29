import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { createRules } from "../../rules/index.js";
import { failure, success } from "../../utils/handleSuccess.js";

const duplicateQuotationService = (db: Database) => {
    const repo = createRepositories(db);
    const rules = createRules();

    return (quotationId: Quotation["id"]) => {
        if (!Number.isSafeInteger(quotationId) || !quotationId || quotationId < 1) {
            return failure("ID da cotação não informado.");
        }

        const quotationExists = repo.quotation.base.getById(quotationId) !== undefined;
        const validation = rules.quotation.getFull({
            quotationExists,
            quotation_id: quotationId,
        });

        if (!validation.success) return validation;

        const duplicatedQuotation = repo.workFlows.duplicateQuotation(validation.data);
        if (!duplicatedQuotation) {
            return failure(`Cotação com ID ${quotationId} não encontrada.`);
        }

        return success(duplicatedQuotation);
    };
};

export default duplicateQuotationService;
