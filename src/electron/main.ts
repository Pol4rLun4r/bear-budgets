// electron
import { app, session } from "electron";
import { mkdir } from "node:fs/promises";
import path from "node:path";

// utils
import {
    getDBPath,
    getAppDataDirectoryPath,
    getMarginsPath,
    getOrderEmailSettingsPath,
    getPaymentConditionsPath,
    getPromptScriptsPath,
    getQuotationStatusAliasesPath,
    getSettingsPath,
} from "./utils/pathResolver.js";
import { createFakeData } from "./utils/createFakeData.js";

// database
import { createDatabase } from "./db/connection.js";
import {
    createDatabaseBackupManager,
    migrateLegacyDatabaseBackups,
    restorePendingDatabaseBackup,
} from "./app/databaseBackups.js";
import { createDatabaseTransferManager } from "./app/databaseTransfer.js";
import { createQuotationAttachmentManager } from "./app/quotationAttachments.js";
import { createOrderAttachmentManager } from "./app/orderAttachments.js";
import { getDatabaseEncryptionKey } from "./app/databaseEncryption.js";
import { createSettingsStore } from "./app/settings.js";
import { createMarginsStore } from "./app/margins.js";
import { createPaymentConditionsStore } from "./app/paymentConditions.js";
import { createOrderEmailSettingsStore } from "./app/orderEmailSettings.js";
import { createQuotationStatusAliasesStore } from "./app/quotationStatusAliases.js";
import { createPromptScriptsStore } from "./app/promptScripts.js";

// electron components
import ipcHandlers from "./ipc/index.js";

// windows
import { windowEvents } from "./app/windowEvents.js";
import {
    createMainWindow,
    focusOrCreateMainWindow,
    setApplicationScaleSettings,
} from "./windows/mainWindow.js";
import { isAppUrl } from "./windows/navigation.js";

// setups
import { setupSingleInstance } from "./app/singleInstance.js";
import { setupAppLifeCycle } from "./app/lifeCycle.js";
import { setupAutoUpdater } from "./app/updater.js";
import { logError } from "./utils/logError.js";
import { isDev, isTestDatabase } from "./utils/env.js";

// database
let db: ReturnType<typeof createDatabase> | undefined;

const main = () => {
    // configura o ciclo de vida do aplicativo, garantindo que o banco de dados seja fechado corretamente e capturando erros não tratados
    setupAppLifeCycle(() => db);

    // garante que só uma instancia do app roda, se o usuário tentar abrir outra, a janela da instância existente é focada
    if (!setupSingleInstance(focusOrCreateMainWindow)) {
        return;
    }

    // quando o app estiver pronto, cria a janela principal, inicializa o banco de dados e registra os handlers do IPC
    app.whenReady().then(async () => {
        session.defaultSession.setPermissionCheckHandler((_webContents, permission, _origin, details) => (
            (
                permission === "clipboard-read"
                || permission === "clipboard-sanitized-write"
                || permission === "deprecated-sync-clipboard-read"
            )
            && details.isMainFrame
            && Boolean(details.requestingUrl && isAppUrl(details.requestingUrl))
        ));
        session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback, details) => {
            callback(
                (
                    permission === "clipboard-read"
                    || permission === "clipboard-sanitized-write"
                )
                && details.isMainFrame
                && isAppUrl(details.requestingUrl)
            );
        });

        await mkdir(getAppDataDirectoryPath(), { recursive: true });

        const dbPath = getDBPath();
        const backupDirectory = path.join(app.getPath("userData"), "bear-budgets-backups");
        await migrateLegacyDatabaseBackups(
            path.join(getAppDataDirectoryPath(), "backups"),
            backupDirectory,
        );
        const attachmentsDirectory = path.join(getAppDataDirectoryPath(), "attachments");
        const attachmentDataDirectory = isDev()
            ? path.join(getAppDataDirectoryPath(), "development")
            : getAppDataDirectoryPath();
        const restoreRequestPath = path.join(
            getAppDataDirectoryPath(),
            "database-restore-request.json",
        );
        const encryptionKey = dbPath === ":memory:"
            ? undefined
            : await getDatabaseEncryptionKey(dbPath);
        try {
            await restorePendingDatabaseBackup({
                databasePath: dbPath,
                backupDirectory,
                attachmentsDirectory,
                restoreRequestPath,
                encryptionKey,
            });
        } catch {
            logError("Database backup restoration failed; the existing database was kept.");
        }

        const settingsStore = createSettingsStore(getSettingsPath(dbPath));
        const marginsStore = createMarginsStore(getMarginsPath(dbPath));
        const paymentConditionsStore = createPaymentConditionsStore(getPaymentConditionsPath(dbPath));
        const orderEmailSettingsStore = createOrderEmailSettingsStore(getOrderEmailSettingsPath(dbPath));
        const quotationStatusAliasesStore = createQuotationStatusAliasesStore(
            getQuotationStatusAliasesPath(dbPath),
        );
        const promptScriptsStore = createPromptScriptsStore(getPromptScriptsPath(dbPath));

        db = createDatabase(dbPath, encryptionKey); // cria a conexão com o banco de dados
        const attachmentManager = createQuotationAttachmentManager(db, attachmentDataDirectory);
        const orderAttachmentManager = createOrderAttachmentManager(db, attachmentDataDirectory);
        try {
            await attachmentManager.cleanupAbandonedDeletions();
        } catch (error) {
            logError(`Attachment startup recovery failed: ${String(error)}`);
        }
        try {
            await orderAttachmentManager.cleanupAbandonedFiles();
        } catch (error) {
            logError(`Order attachment startup recovery failed: ${String(error)}`);
        }
        const transferAvailable = dbPath !== ":memory:" && !isTestDatabase() && !isDev();
        const backupManager = createDatabaseBackupManager({
            database: db,
            databasePath: dbPath,
            backupDirectory,
            attachmentsDirectory,
            restoreRequestPath,
            encryptionKey,
            enabled: !isTestDatabase(),
            transferAvailable,
            developmentMode: isDev(),
        });
        const transferManager = createDatabaseTransferManager({
            database: db,
            databasePath: dbPath,
            backupDirectory,
            attachmentsDirectory,
            encryptionKey,
            prepareRestore: backupManager.prepareRestore,
            enabled: transferAvailable,
        });
        await backupManager.migrateExistingBackups((error) => {
            logError(`Legacy database backup encryption failed: ${String(error)}`);
        });
        backupManager.startAutomaticBackups(() => {
            logError("Automatic database backup failed.");
        });
        await settingsStore.initialize();
        await settingsStore.resolveStartupAfterimage();
        await marginsStore.initialize();
        await paymentConditionsStore.initialize();
        await orderEmailSettingsStore.initialize();
        await quotationStatusAliasesStore.initialize();
        await promptScriptsStore.initialize();
        setApplicationScaleSettings(
            settingsStore.get().interface.scalePercent,
            settingsStore.get().interface.autoScale,
        );

        // função para dev
        await createFakeData(db, attachmentDataDirectory); // cria dados fake em modo de desenvolvimento

        // funções principais do app
        ipcHandlers(
            db,
            settingsStore,
            marginsStore,
            paymentConditionsStore,
            orderEmailSettingsStore,
            quotationStatusAliasesStore,
            promptScriptsStore,
            setApplicationScaleSettings,
            backupManager,
            transferManager,
            attachmentManager,
            orderAttachmentManager,
        ); // registro dos handlers antes de abrir a janela
        windowEvents(focusOrCreateMainWindow); // registro dos eventos da janela
        createMainWindow(); // cria a janela principal do aplicativo
        setupAutoUpdater(
            settingsStore.get().general.automaticUpdates,
            settingsStore.prepareUpdateRestart,
        ); // verifica atualizações, inclusive durante o desenvolvimento
    }).catch((error: unknown) => {
        logError(`Failed to initialize application: ${String(error)}`);
        app.quit();
    });
}

main();