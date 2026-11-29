import type { Database } from "better-sqlite3";
import createBrandService from "./brand/createBrand.service.js";
import deleteBrandService from "./brand/deleteBrand.service.js";
import getAllBrandsService from "./brand/getAllBrands.service.js";
import renameBrandService from "./brand/renameBrand.service.js";

const brandService = (db: Database) => ({
    getAll: getAllBrandsService(db),
    create: createBrandService(db),
    rename: renameBrandService(db),
    delete: deleteBrandService(db),
});

export default brandService;
