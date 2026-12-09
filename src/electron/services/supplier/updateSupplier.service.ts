import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { supplierRulesCode, validateUpdateSupplierPayload } from "../../rules/supplier/validateSupplier.js";
import { failure, success } from "../../utils/handleSuccess.js";

const updateSupplierService = (db: Database) => {
    const repo = createRepositories(db);

    return (payload: unknown): Result<Supplier> => {
        const validation = validateUpdateSupplierPayload(payload);
        if (!validation.success) return validation;

        const { id, name, notes, fields } = validation.data;
        if (!repo.supplier.getById(id)) {
            return failure(supplierRulesCode.SUPPLIER_NOT_FOUND, "SUPPLIER_NOT_FOUND");
        }
        if (repo.supplier.getByName(name, id)) {
            return failure(supplierRulesCode.NAME_ALREADY_EXISTS, "SUPPLIER_NAME_ALREADY_EXISTS");
        }

        const supplier = repo.supplier.update({ id, name, notes, fields });
        return supplier
            ? success(supplier)
            : failure(supplierRulesCode.SUPPLIER_NOT_FOUND, "SUPPLIER_NOT_FOUND");
    };
};

export default updateSupplierService;
