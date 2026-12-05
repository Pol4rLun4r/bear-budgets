import { BrowserWindow, ipcMain, type WebContents } from "electron";

// utils
import { validateIpcSender } from "../utils/electron.js";
import { validateIpcPayload } from "../utils/ipcPayload.js";

// função para obter a janela a partir do sender
const targetWindowFrom = (sender: WebContents) =>
    BrowserWindow.fromWebContents(sender);

// função para lidar com eventos de janela de forma segura
const safeHandle = <Key extends keyof EventPayloadMapping>(
    channel: Key,
    run: (win: BrowserWindow) => void,
) => {
    ipcMain.handle(channel, (event) => {
        validateIpcSender(event);
        validateIpcPayload(channel, undefined);
        const win = targetWindowFrom(event.sender);
        if (win) run(win);
    });
};

const windowHandlers = () => {
    safeHandle("window:minimize", (win) => win.minimize());

    safeHandle("window:maximizeToggle", (win) => {
        if (win.isMaximized()) win.unmaximize();
        else win.maximize();
    });

    safeHandle("window:close", (win) => win.close());
};

export default windowHandlers;
