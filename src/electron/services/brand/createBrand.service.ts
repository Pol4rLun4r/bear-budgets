import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import validateName, { rulesCode } from "../../rules/brand/validateName.js";
import { failure, success } from "../../utils/handleSuccess.js";

const createBrandService = (db: Database) => {
    const repo = createRepositories(db);

    return (rawName: string): Result<ItemBrand> => {
        const validation = validateName(rawName);
        if (!validation.success) return validation;

        if (repo.brand.getByName(validation.data)) {
            return failure(rulesCode.NAME_ALREADY_EXISTS, "BRAND_NAME_ALREADY_EXISTS");
        }

        return success(repo.brand.create(validation.data));
    };
};

export default createBrandService;
