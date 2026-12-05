import electron from "electron";
import { ipcMainHandle, validateIpcSender } from "../utils/electron.js";
import { validateIpcPayload } from "../utils/ipcPayload.js";
import type { QuotationAttachmentManager } from "../app/quotationAttachments.js";

const quotationAttachmentsHandlers = (manager: QuotationAttachmentManager) => {
    ipcMainHandle("attachment:createDraft", ({ mode, quotationId }) =>
        manager.createDraft(mode, quotationId));
    ipcMainHandle("attachment:getDraft", (draftId) => manager.getDraft(draftId));
    ipcMainHandle("attachment:rename", ({ draftId, attachmentId, baseName }) =>
        manager.rename(draftId, attachmentId, baseName));
    ipcMainHandle("attachment:remove", ({ draftId, attachmentId }) =>
        manager.remove(draftId, attachmentId));
    ipcMainHandle("attachment:discardDraft", (draftId) => manager.discardDraft(draftId));
    ipcMainHandle("attachment:commitDraft", ({ draftId, quotationId, mode }) =>
        manager.commitDraft(draftId, quotationId, mode));
    ipcMainHandle("attachment:list", (quotationId) => manager.list(quotationId));

    electron.ipcMain.handle("attachment:addFiles", (event, payload: unknown) => {
        validateIpcSender(event);
        validateIpcPayload("attachment:addFiles", payload);
        const { draftId, filePaths } = payload as EventRequestMapping["attachment:addFiles"];
        const sender = event.sender;
        const lastSentAt = new Map<string, number>();

        return manager.addFiles(draftId, filePaths, (progress) => {
            const now = Date.now();
            const isComplete = progress.bytesCopied >= progress.totalBytes;
            if (!isComplete && now - (lastSentAt.get(progress.attachmentId) ?? 0) < 100) return;
            lastSentAt.set(progress.attachmentId, now);
            if (!sender.isDestroyed()) sender.send("attachment:copyProgress", progress);
        });
    });
};

export default quotationAttachmentsHandlers;
