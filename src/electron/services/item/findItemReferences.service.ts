// utils
import { success } from "../../utils/handleSuccess.js";

// repositories
import { createRepositories } from "../../repositories/index.js";

// types
import { Database } from "better-sqlite3";

// rules
import { createRules } from "../../rules/index.js";

const findItemReferences = (db: Database) => {
    const repo = createRepositories(db);
    const rules = createRules();

    return db.transaction((payload: unknown): Result<ItemReference[] | undefined> => {
        const validation = rules.item.findItemReferences(payload);
        if (!validation.success) return validation;

        const { query, brandId } = validation.data;
        if (validation.code === "GET_ALL" || !query) {
            const allItems = repo.item.reference.getAll(brandId);
            return success(allItems);
        }

        const itemsSearched = repo.item.reference.searchByDescriptionOrCodes(query, brandId);

        return success(itemsSearched);
    });
}

export default findItemReferences;