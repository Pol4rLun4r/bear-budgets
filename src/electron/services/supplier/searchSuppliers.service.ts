import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { failure, success } from "../../utils/handleSuccess.js";

const searchSuppliersService = (db: Database) => {
    const repo = createRepositories(db);

    return (rawQuery: unknown): Result<Supplier[]> => {
        if (rawQuery !== undefined && (typeof rawQuery !== "string" || rawQuery.length > 200)) {
            return failure("O termo de pesquisa de fornecedores é inválido.", "SUPPLIER_SEARCH_INVALID");
        }
        return success(repo.supplier.search(rawQuery || ""));
    };
};

export default searchSuppliersService;
