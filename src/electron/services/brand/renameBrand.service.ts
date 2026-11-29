import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import {
    rulesCode,
    validateRenamePayload,
} from "../../rules/brand/validateName.js";
import { failure, success } from "../../utils/handleSuccess.js";

const renameBrandService = (db: Database) => {
    const repo = createRepositories(db);

    return (payload: unknown): Result<ItemBrand> => {
        const validation = validateRenamePayload(payload);
        if (!validation.success) return validation;

        const { id, name } = validation.data;
        if (!repo.brand.getById(id)) {
            return failure(rulesCode.BRAND_NOT_FOUND, "BRAND_NOT_FOUND");
        }
        if (repo.brand.getByName(name, id)) {
            return failure(rulesCode.NAME_ALREADY_EXISTS, "BRAND_NAME_ALREADY_EXISTS");
        }

        const brand = repo.brand.rename(id, name);
        return brand
            ? success(brand)
            : failure(rulesCode.BRAND_NOT_FOUND, "BRAND_NOT_FOUND");
    };
};

export default renameBrandService;
