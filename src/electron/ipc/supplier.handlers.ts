import type { Database } from "better-sqlite3";
import { createServices } from "../services/index.js";
import { ipcMainHandle } from "../utils/electron.js";

const supplierHandlers = (db: Database) => {
    const service = createServices(db).supplier;

    ipcMainHandle("supplier:getAll", service.getAll);
    ipcMainHandle("supplier:getById", service.getById);
    ipcMainHandle("supplier:search", service.search);
    ipcMainHandle("supplier:create", service.create);
    ipcMainHandle("supplier:update", service.update);
    ipcMainHandle("supplier:delete", service.delete);
};

export default supplierHandlers;
