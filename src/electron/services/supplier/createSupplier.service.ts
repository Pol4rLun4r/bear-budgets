import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { supplierRulesCode, validateSupplierPayload } from "../../rules/supplier/validateSupplier.js";
import { failure, success } from "../../utils/handleSuccess.js";

const createSupplierService = (db: Database) => {
    const repo = createRepositories(db);

    return (payload: unknown): Result<Supplier> => {
        const validation = validateSupplierPayload(payload);
        if (!validation.success) return validation;
        if (repo.supplier.getByName(validation.data.name)) {
            return failure(supplierRulesCode.NAME_ALREADY_EXISTS, "SUPPLIER_NAME_ALREADY_EXISTS");
        }
        return success(repo.supplier.create(validation.data));
    };
};

export default createSupplierService;
