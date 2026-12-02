import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { createRules } from "../../rules/index.js";
import { failure, success } from "../../utils/handleSuccess.js";
import { isValidPage } from "../../utils/pagination.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const getItemReferencesPage = (db: Database) => (payload: unknown) => {
    const rules = createRules();
    const validation = rules.item.findItemReferences(payload);
    if (!validation.success) return validation;

    if (!isRecord(payload) || !isValidPage(payload.page)) {
        return failure("A página solicitada é inválida.", "INVALID_PAGE");
    }

    const repo = createRepositories(db);
    return success(repo.item.reference.getPage(
        validation.data.query,
        validation.data.brandId,
        payload.page,
    ));
};

export default getItemReferencesPage;
