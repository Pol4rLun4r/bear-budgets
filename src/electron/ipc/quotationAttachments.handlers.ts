import electron, { dialog, shell } from "electron";
import { ipcMainHandle, validateIpcSender } from "../utils/electron.js";
import { validateIpcPayload } from "../utils/ipcPayload.js";
import type { QuotationAttachmentManager } from "../app/quotationAttachments.js";
import { getNativeClipboardImages } from "../app/clipboardImages.js";
import { logError } from "../utils/logError.js";

const quotationAttachmentsHandlers = (manager: QuotationAttachmentManager) => {
    ipcMainHandle("attachment:createDraft", ({ mode, quotationId }) =>
        manager.createDraft(mode, quotationId));
    ipcMainHandle("attachment:getDraft", (draftId) => manager.getDraft(draftId));
    ipcMainHandle("attachment:addClipboardImages", ({ draftId, images }) =>
        manager.addClipboardImages(draftId, images));
    ipcMainHandle("attachment:pasteClipboardImage", ({ draftId }) => {
        const images = getNativeClipboardImages(electron.clipboard.readImage());
        return images ? manager.addClipboardImages(draftId, images) : null;
    });
    ipcMainHandle("attachment:rename", ({ draftId, attachmentId, baseName }) =>
        manager.rename(draftId, attachmentId, baseName));
    ipcMainHandle("attachment:remove", ({ draftId, attachmentId }) =>
        manager.remove(draftId, attachmentId));
    ipcMainHandle("attachment:reorder", ({ draftId, attachmentIds }) =>
        manager.reorder(draftId, attachmentIds));
    ipcMainHandle("attachment:discardDraft", (draftId) => manager.discardDraft(draftId));
    ipcMainHandle("attachment:commitDraft", ({ draftId, quotationId, mode }) =>
        manager.commitDraft(draftId, quotationId, mode));
    ipcMainHandle("attachment:list", (quotationId) => manager.list(quotationId));
    electron.ipcMain.on("attachment:open", (event, payload: unknown) => {
        try {
            validateIpcSender(event);
            validateIpcPayload("attachment:open", payload);
        } catch (error) {
            logError(`Rejected attachment open request: ${String(error)}`);
            return;
        }

        const { draftId, attachmentId } = payload as EventRequestMapping["attachment:open"];
        const sender = event.sender;
        void (async () => {
            const attachment = await manager.getFileForOpening(draftId, attachmentId);
            const error = await shell.openPath(attachment.path);
            if (error) throw new Error(`Não foi possível abrir o anexo: ${error}`);
        })().catch((error: unknown) => {
            if (!sender.isDestroyed()) {
                sender.send("attachment:openError", {
                    message: error instanceof Error ? error.message : "Não foi possível abrir o anexo.",
                });
            }
        });
    });
    ipcMainHandle("attachment:showInFolder", async ({ draftId, attachmentId }) => {
        const attachment = await manager.getFileForOpening(draftId, attachmentId);
        shell.showItemInFolder(attachment.path);
        return true;
    });
    ipcMainHandle("attachment:export", async (draftId) => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            title: "Exportar anexos do orçamento",
            buttonLabel: "Selecionar pasta",
            properties: ["openDirectory", "createDirectory"],
        });
        if (canceled || !filePaths[0]) return null;

        const exported = await manager.exportDraftToDirectory(draftId, filePaths[0]);
        const openError = await shell.openPath(exported.directory);
        if (openError) {
            throw new Error(`Os anexos foram exportados, mas não foi possível abrir a pasta: ${openError}`);
        }
        return exported.copied;
    });

    electron.ipcMain.handle("attachment:addFiles", (event, payload: unknown) => {
        validateIpcSender(event);
        validateIpcPayload("attachment:addFiles", payload);
        const { draftId, filePaths, replaceExisting } =
            payload as EventRequestMapping["attachment:addFiles"];
        const sender = event.sender;
        const lastSentAt = new Map<string, number>();

        return manager.addFiles(draftId, filePaths, (progress) => {
            const now = Date.now();
            const isComplete = progress.bytesCopied >= progress.totalBytes;
            if (!isComplete && now - (lastSentAt.get(progress.attachmentId) ?? 0) < 100) return;
            lastSentAt.set(progress.attachmentId, now);
            if (!sender.isDestroyed()) sender.send("attachment:copyProgress", progress);
        }, replaceExisting);
    });
};

export default quotationAttachmentsHandlers;
