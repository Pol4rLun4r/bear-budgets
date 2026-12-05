import { app, dialog } from "electron";
import path from "node:path";
import { ipcMainHandle } from "../utils/electron.js";
import type { createDatabaseBackupManager } from "../app/databaseBackups.js";
import type { createDatabaseTransferManager } from "../app/databaseTransfer.js";

const restartApplication = () => {
    setTimeout(() => {
        app.relaunch();
        app.quit();
    }, 250);
};

const dataHandlers = (
    backupManager: ReturnType<typeof createDatabaseBackupManager>,
    transferManager: ReturnType<typeof createDatabaseTransferManager>,
) => {
    ipcMainHandle("data:getBackupState", () => backupManager.getState());
    ipcMainHandle("data:createBackup", () => backupManager.createBackup());
    ipcMainHandle("data:restoreBackup", async (id) => {
        await backupManager.prepareRestore(id);
        restartApplication();
        return true;
    });
    ipcMainHandle("data:exportTransfer", async ({ password }) => {
        if (!transferManager.enabled) {
            throw new Error("A transferência não está disponível neste ambiente.");
        }
        const { canceled, filePath } = await dialog.showSaveDialog({
            title: "Exportar dados para outro computador",
            defaultPath: path.join(
                app.getPath("documents"),
                "bear-budgets-transfer.bbtransfer",
            ),
            filters: [{ name: "Transferência do Bear Budgets", extensions: ["bbtransfer"] }],
        });
        if (canceled || !filePath) return false;
        await transferManager.exportTransfer(filePath, password);
        return true;
    });
    ipcMainHandle("data:importTransfer", async ({ password }) => {
        if (!transferManager.enabled) {
            throw new Error("A transferência não está disponível neste ambiente.");
        }
        const { canceled, filePaths } = await dialog.showOpenDialog({
            title: "Importar dados de outro computador",
            properties: ["openFile"],
            filters: [{ name: "Transferência do Bear Budgets", extensions: ["bbtransfer"] }],
        });
        if (canceled || !filePaths[0]) return false;
        await transferManager.prepareTransferImport(filePaths[0], password);
        restartApplication();
        return true;
    });
};

export default dataHandlers;