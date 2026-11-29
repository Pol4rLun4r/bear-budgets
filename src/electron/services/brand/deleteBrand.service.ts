import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import {
    rulesCode,
    validateDeletePayload,
} from "../../rules/brand/validateName.js";
import { failure, success } from "../../utils/handleSuccess.js";

const deleteBrandService = (db: Database) => {
    const repo = createRepositories(db);

    return (payload: unknown): Result<{ deleted: boolean; item_count: number }> => {
        const validation = validateDeletePayload(payload);
        if (!validation.success) return validation;

        const { id, expectedItemCount } = validation.data;
        const result = repo.brand.deleteById(id, expectedItemCount);
        if (result.changed) {
            const itemLabel = result.item_count === 1 ? "item" : "itens";
            return failure(
                `Essa marca agora está associada a ${result.item_count} ${itemLabel}. Atualize a lista e confirme novamente.`,
                "BRAND_USAGE_CHANGED",
            );
        }

        return result.deleted
            ? success({ deleted: result.deleted, item_count: result.item_count })
            : failure(rulesCode.BRAND_NOT_FOUND, "BRAND_NOT_FOUND");
    };
};

export default deleteBrandService;
