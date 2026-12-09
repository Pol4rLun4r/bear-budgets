import electron, { dialog, shell } from "electron";
import type { Database } from "better-sqlite3";
import type { OrderAttachmentManager } from "../app/orderAttachments.js";
import { createServices } from "../services/index.js";
import { ipcMainHandle, validateIpcSender } from "../utils/electron.js";
import { validateIpcPayload } from "../utils/ipcPayload.js";
import { failure, success } from "../utils/handleSuccess.js";
import { getNativeClipboardImages } from "../app/clipboardImages.js";
import { logError } from "../utils/logError.js";

const orderHandlers = (
    db: Database,
    attachmentManager: OrderAttachmentManager,
) => {
    const services = createServices(db);

    ipcMainHandle("order:list", async (filter) => {
        const result = services.order.getAll(filter);
        if (!result.success) return result;
        return {
            ...result,
            data: await attachmentManager.withAvailability(result.data),
        };
    });
    ipcMainHandle("order:listPage", (filter) => services.order.getListPage(filter));
    ipcMainHandle("order:listStatusPage", (filter) => services.order.getStatusPage(filter));
    ipcMainHandle("order:listCalendarRange", (filter) => services.order.getCalendarRange(filter));
    ipcMainHandle("order:getStatuses", () => services.order.getStatuses());
    ipcMainHandle("order:saveStatuses", (configuration) =>
        services.order.saveStatuses(configuration));

    ipcMainHandle<"order:create">("order:create", async (payload) => {
        const { attachment_draft_id: attachmentDraftId, ...orderPayload } = payload;
        const result = services.order.create({
            ...orderPayload,
            attachments: attachmentDraftId ? [] : orderPayload.attachments,
        });
        if (!result.success || !result.data) return result;

        const orderId = result.data.id;
        try {
            const attachmentResult: Result<Order | undefined> & { warnings?: string[] } =
                attachmentDraftId
                    ? await attachmentManager.commitDraft(
                        attachmentDraftId,
                        orderId,
                        async (attachments) => success(
                            services.order.updateAttachments(orderId, attachments),
                        ),
                    )
                    : await attachmentManager.save(
                        orderId,
                        payload.attachments,
                        async (attachments): Promise<Result<Order | undefined>> => success(
                            services.order.updateAttachments(orderId, attachments),
                        ),
                    );
            if (!attachmentResult.success) {
                await attachmentManager.deleteOrder(orderId, () => services.order.delete(orderId));
                return attachmentResult;
            }
            if (!attachmentResult.data) {
                await attachmentManager.deleteOrder(orderId, () => services.order.delete(orderId));
                return failure("O pedido não foi encontrado após salvar os anexos.", "ORDER_NOT_FOUND");
            }
            const [order] = await attachmentManager.withAvailability([attachmentResult.data]);
            if (!order) throw new Error("O pedido não foi encontrado após salvar os anexos.");
            return {
                success: true,
                data: order,
                ...(attachmentResult.warnings && { warnings: attachmentResult.warnings }),
            };
        } catch (error) {
            const rollback = await attachmentManager.deleteOrder(
                orderId,
                () => services.order.delete(orderId),
            );
            if (!rollback.success) {
                throw new AggregateError(
                    [error],
                    "Não foi possível salvar os anexos nem remover o pedido recém-criado.",
                    { cause: error },
                );
            }
            return failure(
                `O pedido não foi salvo porque os anexos não puderam ser finalizados: ${String(error)}`,
                "ORDER_ATTACHMENT_SAVE_FAILED",
            );
        }
    });

    ipcMainHandle("order:update", async (payload) => {
        const { attachment_draft_id: attachmentDraftId, ...orderPayload } = payload;
        const result = attachmentDraftId
            ? await attachmentManager.commitDraft(
                attachmentDraftId,
                payload.id,
                async (attachments) => services.order.updateWithAttachments({
                    ...orderPayload,
                    attachments: [],
                }, attachments),
            )
            : await attachmentManager.save(
                payload.id,
                payload.attachments,
                async (attachments) => services.order.updateWithAttachments(orderPayload, attachments),
            );
        if (!result.success || !result.data) return result;
        const [order] = await attachmentManager.withAvailability([result.data]);
        return { ...result, data: order };
    });

    ipcMainHandle("order:delete", (orderId) =>
        attachmentManager.deleteOrder(orderId, () => services.order.delete(orderId)));
    ipcMainHandle("order:move", (payload) => services.order.move(payload));
    ipcMainHandle("order:copyQuotationAttachments", ({ orderId, quotationId, existingNames }) =>
        attachmentManager.copyQuotationAttachments(
            orderId,
            quotationId,
            existingNames,
            async (attachments) => success(services.order.updateAttachments(orderId, attachments)),
        ));

    ipcMainHandle("orderAttachment:createDraft", (payload) =>
        attachmentManager.createDraft(payload.orderId));
    ipcMainHandle("orderAttachment:getDraft", (draftId) => attachmentManager.getDraft(draftId));
    ipcMainHandle("orderAttachment:addClipboardImages", ({ draftId, images }) =>
        attachmentManager.addClipboardImages(draftId, images));
    ipcMainHandle("orderAttachment:pasteClipboardImage", ({ draftId }) => {
        const images = getNativeClipboardImages(electron.clipboard.readImage());
        return images ? attachmentManager.addClipboardImages(draftId, images) : null;
    });
    ipcMainHandle("orderAttachment:addFiles", ({ draftId, filePaths, replaceExisting }) =>
        attachmentManager.addDraftFiles(draftId, filePaths, replaceExisting));
    ipcMainHandle("orderAttachment:rename", ({ draftId, attachmentId, displayName }) =>
        attachmentManager.renameDraftAttachment(draftId, attachmentId, displayName));
    ipcMainHandle("orderAttachment:remove", ({ draftId, attachmentId }) =>
        attachmentManager.removeDraftAttachment(draftId, attachmentId));
    ipcMainHandle("orderAttachment:reorder", ({ draftId, attachmentIds }) =>
        attachmentManager.reorderDraftAttachments(draftId, attachmentIds));
    ipcMainHandle("orderAttachment:discardDraft", (draftId) => attachmentManager.discardDraft(draftId));
    ipcMainHandle("orderAttachment:copyQuotation", ({ draftId, quotationId }) =>
        attachmentManager.copyQuotationAttachmentsToDraft(draftId, quotationId));
    ipcMainHandle("orderAttachment:export", async (draftId) => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            title: "Exportar anexos do pedido",
            buttonLabel: "Selecionar pasta",
            properties: ["openDirectory", "createDirectory"],
        });
        if (canceled || !filePaths[0]) return null;
        const exported = await attachmentManager.exportDraftToDirectory(draftId, filePaths[0]);
        const openError = await shell.openPath(exported.directory);
        if (openError) {
            throw new Error(`Os anexos foram exportados, mas não foi possível abrir a pasta: ${openError}`);
        }
        return exported.copied;
    });
    ipcMainHandle("orderAttachment:showInFolder", async ({ draftId, attachmentId }) => {
        const file = await attachmentManager.openDraftAttachment(draftId, attachmentId);
        shell.showItemInFolder(file.path);
        return true;
    });

    electron.ipcMain.on("orderAttachment:open", (event, payload: unknown) => {
        try {
            validateIpcSender(event);
            validateIpcPayload("orderAttachment:open", payload);
        } catch (error) {
            logError(`Rejected staged order attachment open request: ${String(error)}`);
            return;
        }

        const { draftId, attachmentId } =
            payload as EventRequestMapping["orderAttachment:open"];
        const sender = event.sender;
        void (async () => {
            const file = await attachmentManager.openDraftAttachment(draftId, attachmentId);
            const error = await shell.openPath(file.path);
            if (error) throw new Error(`Não foi possível abrir o anexo: ${error}`);
        })().catch((error: unknown) => {
            if (!sender.isDestroyed()) {
                sender.send("order:openAttachmentError", {
                    message: error instanceof Error ? error.message : "Não foi possível abrir o anexo.",
                });
            }
        });
    });

    electron.ipcMain.on("order:openAttachment", (event, payload: unknown) => {
        try {
            validateIpcSender(event);
            validateIpcPayload("order:openAttachment", payload);
        } catch (error) {
            logError(`Rejected order attachment open request: ${String(error)}`);
            return;
        }

        const { orderId, attachmentId } =
            payload as EventRequestMapping["order:openAttachment"];
        const sender = event.sender;
        void (async () => {
            const file = await attachmentManager.getFileForOpening(orderId, attachmentId);
            const error = await shell.openPath(file.path);
            if (error) throw new Error(`Não foi possível abrir o anexo: ${error}`);
        })().catch((error: unknown) => {
            if (!sender.isDestroyed()) {
                sender.send("order:openAttachmentError", {
                    message: error instanceof Error ? error.message : "Não foi possível abrir o anexo.",
                });
            }
        });
        return true;
    });

    ipcMainHandle("order:showAttachmentInFolder", async ({ orderId, attachmentId }) => {
        const file = await attachmentManager.getFileForOpening(orderId, attachmentId);
        shell.showItemInFolder(file.path);
        return true;
    });

    ipcMainHandle("order:exportAttachments", async (orderId) => {
        const { canceled, filePaths } = await dialog.showOpenDialog({
            title: "Exportar anexos do pedido",
            buttonLabel: "Selecionar pasta",
            properties: ["openDirectory", "createDirectory"],
        });
        if (canceled || !filePaths[0]) return null;

        const exported = await attachmentManager.exportToDirectory(orderId, filePaths[0]);
        const openError = await shell.openPath(exported.directory);
        if (openError) {
            throw new Error(`Os anexos foram exportados, mas não foi possível abrir a pasta: ${openError}`);
        }
        return exported.copied;
    });
};

export default orderHandlers;
