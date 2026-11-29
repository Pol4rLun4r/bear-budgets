import type { Database } from "better-sqlite3";
import { createServices } from "../services/index.js";
import { ipcMainHandle } from "../utils/electron.js";

const brandHandlers = (db: Database) => {
    const service = createServices(db).brand;

    ipcMainHandle("brand:getAll", service.getAll);
    ipcMainHandle("brand:create", service.create);
    ipcMainHandle("brand:rename", service.rename);
    ipcMainHandle("brand:delete", service.delete);
};

export default brandHandlers;
