import type { Database } from "better-sqlite3";

// handlers
import quotationHandlers from "./quotation.handlers.js";
import itemHandlers from "./item.handlers.js";
import windowHandlers from "./window.handlers.js";
import updaterHandlers from "./updater.handlers.js";
import changeLogHandlers from "./changeLog.handlers.js";
import settingsHandlers from "./settings.handlers.js";
import marginsHandlers from "./margins.handlers.js";
import paymentConditionsHandlers from "./paymentConditions.handlers.js";
import quotationStatusAliasesHandlers from "./quotationStatusAliases.handlers.js";
import promptScriptsHandlers from "./promptScripts.handlers.js";
import brandHandlers from "./brand.handlers.js";
import supplierHandlers from "./supplier.handlers.js";
import dataHandlers from "./data.handlers.js";
import quotationAttachmentsHandlers from "./quotationAttachments.handlers.js";
import orderHandlers from "./order.handlers.js";
import orderEmailSettingsHandlers from "./orderEmailSettings.handlers.js";
import clipboardHandlers from "./clipboard.handlers.js";
import type { createDatabaseBackupManager } from "../app/databaseBackups.js";
import type { createDatabaseTransferManager } from "../app/databaseTransfer.js";
import type { createSettingsStore } from "../app/settings.js";
import type { createMarginsStore } from "../app/margins.js";
import type { createPaymentConditionsStore } from "../app/paymentConditions.js";
import type { createOrderEmailSettingsStore } from "../app/orderEmailSettings.js";
import type { createQuotationStatusAliasesStore } from "../app/quotationStatusAliases.js";
import type { createPromptScriptsStore } from "../app/promptScripts.js";
import type { setApplicationScaleSettings } from "../windows/mainWindow.js";
import type { QuotationAttachmentManager } from "../app/quotationAttachments.js";
import type { OrderAttachmentManager } from "../app/orderAttachments.js";

const ipcHandlers = (
    db: Database,
    settingsStore: ReturnType<typeof createSettingsStore>,
    marginsStore: ReturnType<typeof createMarginsStore>,
    paymentConditionsStore: ReturnType<typeof createPaymentConditionsStore>,
    orderEmailSettingsStore: ReturnType<typeof createOrderEmailSettingsStore>,
    quotationStatusAliasesStore: ReturnType<typeof createQuotationStatusAliasesStore>,
    promptScriptsStore: ReturnType<typeof createPromptScriptsStore>,
    applyApplicationScale: typeof setApplicationScaleSettings,
    backupManager: ReturnType<typeof createDatabaseBackupManager>,
    transferManager: ReturnType<typeof createDatabaseTransferManager>,
    attachmentManager: QuotationAttachmentManager,
    orderAttachmentManager: OrderAttachmentManager,
) => {
    windowHandlers();
    updaterHandlers(settingsStore.prepareUpdateRestart);
    changeLogHandlers();
    settingsHandlers(settingsStore, applyApplicationScale);
    marginsHandlers(marginsStore);
    paymentConditionsHandlers(paymentConditionsStore);
    quotationStatusAliasesHandlers(quotationStatusAliasesStore);
    promptScriptsHandlers(promptScriptsStore);
    quotationHandlers(db, attachmentManager);
    quotationAttachmentsHandlers(attachmentManager);
    orderHandlers(db, orderAttachmentManager);
    orderEmailSettingsHandlers(orderEmailSettingsStore);
    clipboardHandlers();
    itemHandlers(db);
    brandHandlers(db);
    supplierHandlers(db);
    dataHandlers(backupManager, transferManager);
};

export default ipcHandlers;