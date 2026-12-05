import path from "path";
import electron, { type IpcMainInvokeEvent, type WebFrameMain } from "electron";
import { fileURLToPath } from "url";

// utils
import { isDev } from "./env.js";
import { getUIPath } from "./pathResolver.js";
import { validateIpcPayload } from "./ipcPayload.js";

// tirar # e ? porque o Electron devolve por vezes .../index.html#/… e antes eu comparava string a string → IPC sempre “Malicious event” na prod
const frameTopDocumentPath = (frameUrlStr: string) => {
    const base = frameUrlStr.split(/[#?]/)[0] ?? frameUrlStr;
    return path.normalize(fileURLToPath(base));
};

// função para verificar se o webFrame é o correto, para evitar ataques maliciosos
export function validateEventFrame(frame: WebFrameMain) {
    if (isDev()) {
        try {
            const { origin } = new URL(frame.url);
            if (origin === "http://localhost:5173") return;
        } catch {
            /* compara pelo ficheiro abaixo */
        }
    }
    const ui = path.normalize(getUIPath());
    let senderPath: string;
    try {
        senderPath = frameTopDocumentPath(frame.url);
    } catch {
        throw new Error("Malicious event");
    }
    // no Windows dois paths equivalentes não batem por maiúsculas no drive — já me queimou nos invokes
    const same =
        process.platform === "win32"
            ? senderPath.toLowerCase() === ui.toLowerCase()
            : senderPath === ui;
    if (!same) {
        throw new Error("Malicious event");
    }
}

export const validateIpcSender = (event: IpcMainInvokeEvent) => {
    const frame = event.senderFrame;
    if (!frame || frame !== event.sender.mainFrame) {
        throw new Error("Malicious event");
    }

    validateEventFrame(frame);
};

// função para lidar com eventos do ipcMain, garantindo que o evento seja legítimo e passando o banco de dados para a função de manipulação
export const ipcMainHandle = <Key extends keyof EventPayloadMapping>(
    channels: Key,
    handle: (args: EventRequestMapping[Key]) => EventPayloadMapping[Key] | Promise<EventPayloadMapping[Key]>,
) => {
    electron.ipcMain.handle(channels, (event, args) => {
        validateIpcSender(event);
        validateIpcPayload(channels, args);
        return handle(args as EventRequestMapping[Key]);
    });
};