import type { Database } from "better-sqlite3";
import createSupplierService from "./supplier/createSupplier.service.js";
import getAllSuppliersService from "./supplier/getAllSuppliers.service.js";
import getSupplierByIdService from "./supplier/getSupplierById.service.js";
import updateSupplierService from "./supplier/updateSupplier.service.js";
import deleteSupplierService from "./supplier/deleteSupplier.service.js";
import searchSuppliersService from "./supplier/searchSuppliers.service.js";

const supplierService = (db: Database) => ({
    getAll: getAllSuppliersService(db),
    getById: getSupplierByIdService(db),
    create: createSupplierService(db),
    update: updateSupplierService(db),
    delete: deleteSupplierService(db),
    search: searchSuppliersService(db),
});

export default supplierService;
