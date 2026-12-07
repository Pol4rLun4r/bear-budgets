// electron
import { shell, type BrowserWindow } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";

// utils
import { isDev } from "../utils/env.js";
import { getUIPath } from "../utils/pathResolver.js";
import { parseSafeExternalUrl } from "../utils/safeExternalUrl.js";

export const isAppUrl = (rawUrl: string) => {
    try {
        const url = new URL(rawUrl);
        if (isDev()) {
            return url.origin === "http://localhost:5173";
        }

        if (url.protocol !== "file:") return false;
        return path.resolve(fileURLToPath(url)) === path.resolve(getUIPath());
    } catch {
        return false;
    }
};

const openExternal = (rawUrl: string) => {
    const url = parseSafeExternalUrl(rawUrl);
    if (!url) return false;

    void shell.openExternal(url.href).catch(() => undefined);
    return true;
};

/** Configura as proteções de navegação para a janela principal */
export const setupWindowNavigationGuards = (win: BrowserWindow) => {

    win.webContents.setWindowOpenHandler(({ url }) => {
        openExternal(url);
        return { action: "deny" };
    });

    win.webContents.on("will-navigate", (event, url) => {
        if (isAppUrl(url)) return;
        event.preventDefault();
    });
};
