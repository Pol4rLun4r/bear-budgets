// electron
import { app } from "electron";
import { createRequire } from "node:module";

// ipc
import { publishAppUpdateState } from "../ipc/updater.events.js";
import { logError } from "../utils/logError.js";

const require = createRequire(import.meta.url);
const electronUpdater: typeof import("electron-updater") = require("electron-updater");
const { autoUpdater } = electronUpdater;

let appUpdateState: AppUpdateState = { status: "idle" };

const setAppUpdateState = (state: AppUpdateState) => {
    appUpdateState = state;
    publishAppUpdateState(state);
};

/** Retorna o estado atual do updater para a interface */
export const getAppUpdateState = () => appUpdateState;

/** Inicia o download da atualização encontrada */
export const downloadAppUpdate = async () => {
    if (appUpdateState.status !== "available") return;

    setAppUpdateState({
        status: "downloading",
        version: appUpdateState.version,
        percent: 0,
        automatic: appUpdateState.automatic,
    });

    try {
        await autoUpdater.downloadUpdate();
    } catch {
        logError("Failed to download application update.");
        setAppUpdateState({
            status: "error",
            version: appUpdateState.version,
            error: "Não foi possível baixar a atualização.",
            automatic: appUpdateState.automatic,
        });
        throw new Error("Não foi possível baixar a atualização.");
    }
};

/** Fecha o aplicativo e inicia a instalação da atualização baixada */
export const installAppUpdate = async (prepareForRestart: () => Promise<void>) => {
    if (appUpdateState.status !== "downloaded") return;
    await prepareForRestart();
    autoUpdater.quitAndInstall(false, true);
};

const wait = (duration: number) => new Promise((resolve) => setTimeout(resolve, duration));

const isUpdateInStatus = (status: AppUpdateStatus) => appUpdateState.status === status;

const installAutomaticUpdate = async (
    version: string,
    prepareForRestart: () => Promise<void>,
) => {
    await wait(1200);
    if (!isUpdateInStatus("downloaded")) return;
    setAppUpdateState({ status: "preparing", version, automatic: true });

    await wait(1200);
    if (!isUpdateInStatus("preparing")) return;
    setAppUpdateState({ status: "installing", version, automatic: true });

    await wait(1200);
    if (!isUpdateInStatus("installing")) return;
    setAppUpdateState({ status: "finalizing", version, automatic: true });

    await wait(1200);
    if (!isUpdateInStatus("finalizing")) return;
    await prepareForRestart();
    autoUpdater.quitAndInstall(false, true);
};

/** Configura a verificação e o download de atualizações do aplicativo */
export const setupAutoUpdater = (
    automaticUpdates: boolean,
    prepareForRestart: () => Promise<void>,
) => {
    // a primeira versão do fluxo de atualização atende somente ao instalador Windows
    if (process.platform !== "win32") {
        setAppUpdateState({ status: "unsupported" });
        console.info("Application updates are currently supported only on Windows.");
        return;
    }

    // força o uso do feed de desenvolvimento para permitir testar updates fora do app empacotado
    autoUpdater.forceDevUpdateConfig = !app.isPackaged;
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = false;

    // registra os eventos antes de iniciar a verificação para não perder atualizações rápidas
    autoUpdater.on("checking-for-update", () => {
        setAppUpdateState({ status: "checking", automatic: automaticUpdates });
        console.info("Checking for application updates...");
    });

    autoUpdater.on("update-available", (updateInfo) => {
        setAppUpdateState({
            status: "available",
            version: updateInfo.version,
            automatic: automaticUpdates,
        });
        console.info(`Application update available: ${updateInfo.version}`);
        if (automaticUpdates) {
            void downloadAppUpdate().catch(() => {
                logError("Failed to download application update automatically.");
            });
        }
    });

    autoUpdater.on("update-not-available", (updateInfo) => {
        setAppUpdateState({ status: "not-available", version: updateInfo.version });
        console.info(`Application is up to date (${updateInfo.version}).`);
    });

    autoUpdater.on("download-progress", (progress) => {
        setAppUpdateState({
            status: "downloading",
            version: appUpdateState.version,
            percent: progress.percent,
            automatic: appUpdateState.automatic,
        });
        console.info(`Application update download: ${progress.percent.toFixed(1)}%`);
    });

    autoUpdater.on("update-downloaded", (updateInfo) => {
        setAppUpdateState({
            status: "downloaded",
            version: updateInfo.version,
            automatic: automaticUpdates,
        });
        console.info(`Application update downloaded: ${updateInfo.version}`);
        if (automaticUpdates) {
            void installAutomaticUpdate(updateInfo.version, prepareForRestart).catch((error: unknown) => {
                logError(`Failed to prepare automatic application update: ${String(error)}`);
                setAppUpdateState({
                    status: "error",
                    version: updateInfo.version,
                    error: "Não foi possível preparar a instalação da atualização.",
                    automatic: true,
                });
            });
        }
    });

    autoUpdater.on("error", () => {
        setAppUpdateState({
            status: "error",
            version: appUpdateState.version,
            error: "Ocorreu um erro ao verificar ou baixar a atualização.",
            automatic: appUpdateState.automatic,
        });
        logError("Application update error.");
    });

    const updateSource = app.isPackaged ? "GitHub Releases" : "development GitHub Releases";
    console.info(`Starting update check from ${updateSource}...`);
    setAppUpdateState({ status: "checking", automatic: automaticUpdates });

    // a checagem não bloqueia a inicialização do aplicativo
    void autoUpdater.checkForUpdates().catch(() => {
        setAppUpdateState({
            status: "error",
            error: "Não foi possível verificar se há atualizações.",
            automatic: automaticUpdates,
        });
        logError("Failed to check for application updates.");
    });
};
