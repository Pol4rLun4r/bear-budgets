// database
import type { Database } from "better-sqlite3";

// services
import { createServices } from "../services/index.js";

// utils
import { ipcMainHandle } from "../utils/electron.js";
import type { QuotationAttachmentManager } from "../app/quotationAttachments.js";
import { failure } from "../utils/handleSuccess.js";

const quotationHandlers = (db: Database, attachmentManager: QuotationAttachmentManager) => {
    const services = createServices(db);

    ipcMainHandle('quotation:create', async (payload) => {
        const result = services.quotation.create(payload);
        if (!result.success || !payload.attachmentDraftId) return result;

        const quotationId = result.data.quotationId;
        if (!quotationId) {
            return failure("O orçamento foi criado, mas não foi possível identificar seus anexos.", "ATTACHMENT_COMMIT_FAILED");
        }

        try {
            const attachmentResult = await attachmentManager.commitDraft(
                payload.attachmentDraftId,
                quotationId,
                "create",
            );
            if (attachmentResult.warnings?.length) {
                return {
                    ...result,
                    warnings: attachmentResult.warnings,
                };
            }
            return result;
        } catch (error) {
            if (error instanceof AggregateError) {
                return {
                    ...result,
                    warnings: [
                        "O orçamento foi criado, mas alguns anexos ficaram pendentes de recuperação. O aplicativo tentará finalizá-los na próxima inicialização.",
                    ],
                };
            }

            const rollback = await attachmentManager.deleteQuotation(
                quotationId,
                () => services.quotation.delete(quotationId),
            );
            if (!rollback.success) {
                throw new AggregateError(
                    [error],
                    "Não foi possível concluir os anexos nem reverter o orçamento recém-criado.",
                    { cause: error },
                );
            }

            return failure(
                `O orçamento não foi salvo porque os anexos não puderam ser finalizados: ${String(error)}`,
                "ATTACHMENT_COMMIT_FAILED",
            );
        }
    });
    ipcMainHandle('quotation:getNextId', services.quotation.getNextId);
    ipcMainHandle('quotation:getAllSummary', services.quotation.getAllSummary);
    ipcMainHandle('quotation:getDashboardMetrics', services.quotation.getDashboardMetrics);
    ipcMainHandle('quotation:getSummaryPage', services.quotation.getSummaryPage);
    ipcMainHandle('quotation:getFull', services.quotation.getFull);
    ipcMainHandle('quotation:getByItemValuesId', services.quotation.getByItemValuesId);
    ipcMainHandle('quotation:duplicate', services.quotation.duplicate);
    ipcMainHandle('quotation:delete', (quotationId) =>
        attachmentManager.deleteQuotation(quotationId, () => services.quotation.delete(quotationId)));
    ipcMainHandle('quotation:update', async (payload) => {
        const result = services.quotation.update(payload);
        if (!result.success || !payload.attachmentDraftId) return result;

        try {
            const attachmentResult = await attachmentManager.commitDraft(
                payload.attachmentDraftId,
                payload.quotation.id,
                "edit",
            );
            return attachmentResult.warnings?.length
                ? { ...result, warnings: attachmentResult.warnings }
                : result;
        } catch (error) {
            return {
                ...result,
                warnings: [
                    `O orçamento foi salvo, mas os anexos não foram finalizados: ${String(error)}`,
                ],
            };
        }
    });
}

export default quotationHandlers;