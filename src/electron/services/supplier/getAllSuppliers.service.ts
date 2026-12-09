import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { success } from "../../utils/handleSuccess.js";

const getAllSuppliersService = (db: Database) => {
    const repo = createRepositories(db);
    return (): Result<Supplier[]> => success(repo.supplier.getAll());
};

export default getAllSuppliersService;
