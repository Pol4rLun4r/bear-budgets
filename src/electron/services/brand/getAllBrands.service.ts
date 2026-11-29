import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { success } from "../../utils/handleSuccess.js";

const getAllBrandsService = (db: Database) => {
    const repo = createRepositories(db);

    return (): Result<ItemBrand[]> => success(repo.brand.getAll());
};

export default getAllBrandsService;
