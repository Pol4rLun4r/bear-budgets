import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { validateSupplierId } from "../../rules/supplier/validateSupplier.js";
import { success } from "../../utils/handleSuccess.js";

const getSupplierByIdService = (db: Database) => {
    const repo = createRepositories(db);
    return (rawId: unknown): Result<Supplier | undefined> => {
        const validation = validateSupplierId(rawId);
        if (!validation.success) return validation;
        return success(repo.supplier.getById(validation.data));
    };
};

export default getSupplierByIdService;
