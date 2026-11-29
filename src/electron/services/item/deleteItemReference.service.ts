import type { Database } from "better-sqlite3";

import { createRepositories } from "../../repositories/index.js";
import { createRules } from "../../rules/index.js";
import { failure, success } from "../../utils/handleSuccess.js";
import helpers from "../../utils/helpers.js";

const deleteItemReferenceService = (db: Database) => {
    const repo = createRepositories(db);
    const rules = createRules();

    return (rawItemReferenceId: unknown): ItemReferenceDeleteResult => {
        if (
            typeof rawItemReferenceId !== "number"
            || !helpers.isValidPositiveInteger(rawItemReferenceId)
        ) {
            return failure("ID da referência inválido.", "INVALID_ITEM_REFERENCE_ID");
        }

        return db.transaction((itemReferenceId: number): ItemReferenceDeleteResult => {
            const quotations = repo.item.reference.getQuotationUsages(itemReferenceId);
            const validation = rules.item.deleteItemReference({ quotations });

            if (!validation.success) {
                return {
                    success: false,
                    data: { message: validation.data, quotations },
                    code: validation.code,
                };
            }

            const deleted = repo.item.reference.deleteById(itemReferenceId);
            if (!deleted) {
                return failure(`Referência com ID ${itemReferenceId} não encontrada.`, "ITEM_REFERENCE_NOT_FOUND");
            }

            return success(true);
        })(rawItemReferenceId);
    };
};

export default deleteItemReferenceService;
