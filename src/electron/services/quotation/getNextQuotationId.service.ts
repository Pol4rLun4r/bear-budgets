import type { Database } from "better-sqlite3";

import { createRepositories } from "../../repositories/index.js";
import { failure, success } from "../../utils/handleSuccess.js";

const getNextQuotationId = (db: Database) => () => {
    const nextId = createRepositories(db).quotation.base.getNextId();
    if (!Number.isSafeInteger(nextId) || nextId <= 0) {
        return failure("Não foi possível calcular o próximo ID do orçamento.", "INVALID_NEXT_QUOTATION_ID");
    }

    return success(nextId);
};

export default getNextQuotationId;
