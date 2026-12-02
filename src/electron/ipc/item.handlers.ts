// database
import type { Database } from "better-sqlite3";

// services
import { createServices } from "../services/index.js";

// utils
import { ipcMainHandle } from "../utils/electron.js";

const itemHandlers = (db: Database) => {
    const services = createServices(db);

    ipcMainHandle('item:searchDescription', services.item.searchDescription);
    ipcMainHandle('item:findItemReferences', services.item.findItemReferences);
    ipcMainHandle('item:getReferencesPage', services.item.getReferencesPage);
    ipcMainHandle('item:getAllValuesByReferenceId', services.item.getAllItemValuesByReferenceId);
    ipcMainHandle('item:getValuesById', services.item.getItemValuesById);
    ipcMainHandle('item:getReferenceLinks', services.item.getReferenceLinks);
    ipcMainHandle('item:getDetailsByReferenceId', services.item.getItemDetailsByReferenceId);
    ipcMainHandle('item:updateReference', services.item.updateItemReference);
    ipcMainHandle('item:deleteReference', services.item.deleteItemReference);
};

export default itemHandlers;