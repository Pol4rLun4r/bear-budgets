import type { Database } from "better-sqlite3";

// handlers
import quotationHandlers from "./quotation.handlers.js";
import itemHandlers from "./item.handlers.js";
import windowHandlers from "./window.handlers.js";
import updaterHandlers from "./updater.handlers.js";
import changeLogHandlers from "./changeLog.handlers.js";
import settingsHandlers from "./settings.handlers.js";
import marginsHandlers from "./margins.handlers.js";
import quotationStatusAliasesHandlers from "./quotationStatusAliases.handlers.js";
import promptScriptsHandlers from "./promptScripts.handlers.js";
import brandHandlers from "./brand.handlers.js";
import dataHandlers from "./data.handlers.js";
import quotationAttachmentsHandlers from "./quotationAttachments.handlers.js";
import type { createDatabaseBackupManager } from "../app/databaseBackups.js";
import type { createDatabaseTransferManager } from "../app/databaseTransfer.js";
import type { createSettingsStore } from "../app/settings.js";
import type { createMarginsStore } from "../app/margins.js";
import type { createQuotationStatusAliasesStore } from "../app/quotationStatusAliases.js";
import type { createPromptScriptsStore } from "../app/promptScripts.js";
import type { setApplicationScaleSettings } from "../windows/mainWindow.js";
import type { QuotationAttachmentManager } from "../app/quotationAttachments.js";

const ipcHandlers = (
    db: Database,
    settingsStore: ReturnType<typeof createSettingsStore>,
    marginsStore: ReturnType<typeof createMarginsStore>,
    quotationStatusAliasesStore: ReturnType<typeof createQuotationStatusAliasesStore>,
    promptScriptsStore: ReturnType<typeof createPromptScriptsStore>,
    applyApplicationScale: typeof setApplicationScaleSettings,
    backupManager: ReturnType<typeof createDatabaseBackupManager>,
    transferManager: ReturnType<typeof createDatabaseTransferManager>,
    attachmentManager: QuotationAttachmentManager,
) => {
    windowHandlers();
    updaterHandlers();
    changeLogHandlers();
    settingsHandlers(settingsStore, applyApplicationScale);
    marginsHandlers(marginsStore);
    quotationStatusAliasesHandlers(quotationStatusAliasesStore);
    promptScriptsHandlers(promptScriptsStore);
    quotationHandlers(db, attachmentManager);
    quotationAttachmentsHandlers(attachmentManager);
    itemHandlers(db);
    brandHandlers(db);
    dataHandlers(backupManager, transferManager);
};

export default ipcHandlers;