import { app } from "electron";
import { ipcMainHandle } from "../utils/electron.js";
import type { createDatabaseBackupManager } from "../app/databaseBackups.js";

const dataHandlers = (backupManager: ReturnType<typeof createDatabaseBackupManager>) => {
    ipcMainHandle("data:getBackupState", () => backupManager.getState());
    ipcMainHandle("data:createBackup", () => backupManager.createBackup());
    ipcMainHandle("data:restoreBackup", async (id) => {
        await backupManager.prepareRestore(id);
        setTimeout(() => {
            app.relaunch();
            app.quit();
        }, 250);
        return true;
    });
};

export default dataHandlers;