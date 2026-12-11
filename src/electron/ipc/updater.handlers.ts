// updater
import { downloadAppUpdate, getAppUpdateState, installAppUpdate } from "../app/updater.js";
import { ipcMainHandle } from "../utils/electron.js";

/** registra ações de atualização solicitadas pela interface */
const updaterHandlers = (prepareForRestart: () => Promise<void>) => {
    ipcMainHandle("update:getState", () => getAppUpdateState());
    ipcMainHandle("update:download", async () => {
        await downloadAppUpdate();
    });
    ipcMainHandle("update:install", async () => {
        await installAppUpdate(prepareForRestart);
    });
};

export default updaterHandlers;
