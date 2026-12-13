/** gerencia o ciclo de vida das configurações, da leitura e validação até a persistência */
import ElectronStore from "electron-store";
import { existsSync } from "node:fs";
import path from "node:path";
import { DEFAULT_APP_SETTINGS, cloneSettings } from "./defaults.js";
import { isRecord, validateSettings, validateUpdate } from "./validation.js";

/** cria um armazenamento de configurações associado ao caminho de arquivo informado */
export const createSettingsStore = (filePath: string) => {
    let currentSettings: AppSettings | undefined;
    let persistedSettings: ElectronStore<AppSettings> | undefined;

    /** serializa as gravações para impedir que atualizações concorrentes se sobrescrevam */
    let writeQueue = Promise.resolve();

    /** carrega, valida e migra as configurações ou cria o arquivo com os padrões */
    const initialize = async (): Promise<void> => {
        const resolvedFilePath = path.resolve(filePath);
        const store = new ElectronStore<AppSettings>({
            name: path.basename(resolvedFilePath, path.extname(resolvedFilePath)),
            cwd: path.dirname(resolvedFilePath),
            fileExtension: path.extname(resolvedFilePath).slice(1) || "json",
            clearInvalidConfig: false,
        });
        persistedSettings = store;

        if (!existsSync(store.path)) {
            const defaults = cloneSettings(DEFAULT_APP_SETTINGS);
            store.store = defaults;
            currentSettings = defaults;
            return;
        }

        const parsedSettings: unknown = store.store;
        const settings = validateSettings(parsedSettings);

        // regrava somente arquivos antigos que foram convertidos para a versão atual
        if (isRecord(parsedSettings) && parsedSettings.version !== 19) {
            store.store = settings;
        }
        currentSettings = settings;
    };

    /** retorna uma cópia das configurações atuais e exige inicialização prévia do store */
    const get = (): AppSettings => {
        if (!currentSettings) {
            throw new Error("Settings store has not been initialized.");
        }
        return cloneSettings(currentSettings);
    };

    /** valida, aplica e persiste uma atualização, mantendo a ordem das gravações */
    const update = (input: AppSettingsUpdate): Promise<AppSettings> => {
        const operation = writeQueue.then(async () => {
            if (!currentSettings || !persistedSettings) {
                throw new Error("Settings store has not been initialized.");
            }

            const settingsUpdate = validateUpdate(input);
            const generalUpdate = settingsUpdate.general;
            const appearanceUpdate = settingsUpdate.appearance;
            const interfaceAutoScaleUpdate = settingsUpdate.interface?.autoScale;
            const interfaceScaleUpdate = settingsUpdate.interface?.scalePercent;
            const budgetHeaderPositionUpdate = settingsUpdate.interface?.budgetHeaderPosition;
            const budgetCustomizationPositionUpdate =
                settingsUpdate.interface?.budgetCustomizationPosition;
            const budgetAttachmentsPositionUpdate =
                settingsUpdate.interface?.budgetAttachmentsPosition;
            const budgetSummaryOrderUpdate = settingsUpdate.interface?.budgetSummaryOrder;
            const showCreateOrderButtonUpdate = settingsUpdate.interface?.showCreateOrderButton;
            const showBudgetHeaderTitleUpdate = settingsUpdate.interface?.showBudgetHeaderTitle;
            const showBudgetHeaderDescriptionUpdate =
                settingsUpdate.interface?.showBudgetHeaderDescription;
            const showCopiedFieldFeedbackUpdate =
                settingsUpdate.interface?.showCopiedFieldFeedback;
            const budgetHeaderCustomizationIconOnlyUpdate =
                settingsUpdate.interface?.budgetHeaderCustomizationIconOnly;
            const budgetHeaderSaveContinueIconOnlyUpdate =
                settingsUpdate.interface?.budgetHeaderSaveContinueIconOnly;
            const budgetHeaderSavePrimaryIconOnlyUpdate =
                settingsUpdate.interface?.budgetHeaderSavePrimaryIconOnly;
            const budgetTableUpdate = settingsUpdate.interface?.budgetTable;
            const itemFormUpdate = settingsUpdate.interface?.itemForm;
            const nextSettings = validateSettings({
                ...currentSettings,
                ...(generalUpdate && {
                    general: {
                        ...currentSettings.general,
                        ...generalUpdate,
                    },
                }),
                ...(appearanceUpdate && {
                    appearance: {
                        ...currentSettings.appearance,
                        ...appearanceUpdate,
                    },
                }),
                interface: {
                    ...currentSettings.interface,
                    ...(interfaceAutoScaleUpdate !== undefined && {
                        autoScale: interfaceAutoScaleUpdate,
                    }),
                    ...(interfaceScaleUpdate !== undefined && {
                        scalePercent: interfaceScaleUpdate,
                    }),
                    ...(budgetHeaderPositionUpdate !== undefined && {
                        budgetHeaderPosition: budgetHeaderPositionUpdate,
                    }),
                    ...(budgetCustomizationPositionUpdate !== undefined && {
                        budgetCustomizationPosition: budgetCustomizationPositionUpdate,
                    }),
                    ...(budgetAttachmentsPositionUpdate !== undefined && {
                        budgetAttachmentsPosition: budgetAttachmentsPositionUpdate,
                    }),
                    ...(budgetSummaryOrderUpdate !== undefined && {
                        budgetSummaryOrder: budgetSummaryOrderUpdate,
                    }),
                    ...(showCreateOrderButtonUpdate !== undefined && {
                        showCreateOrderButton: showCreateOrderButtonUpdate,
                    }),
                    ...(showBudgetHeaderTitleUpdate !== undefined && {
                        showBudgetHeaderTitle: showBudgetHeaderTitleUpdate,
                    }),
                    ...(showBudgetHeaderDescriptionUpdate !== undefined && {
                        showBudgetHeaderDescription: showBudgetHeaderDescriptionUpdate,
                    }),
                    ...(showCopiedFieldFeedbackUpdate !== undefined && {
                        showCopiedFieldFeedback: showCopiedFieldFeedbackUpdate,
                    }),
                    ...(budgetHeaderCustomizationIconOnlyUpdate !== undefined && {
                        budgetHeaderCustomizationIconOnly: budgetHeaderCustomizationIconOnlyUpdate,
                    }),
                    ...(budgetHeaderSaveContinueIconOnlyUpdate !== undefined && {
                        budgetHeaderSaveContinueIconOnly: budgetHeaderSaveContinueIconOnlyUpdate,
                    }),
                    ...(budgetHeaderSavePrimaryIconOnlyUpdate !== undefined && {
                        budgetHeaderSavePrimaryIconOnly: budgetHeaderSavePrimaryIconOnlyUpdate,
                    }),
                    ...(budgetTableUpdate && {
                        budgetTable: {
                            ...currentSettings.interface.budgetTable,
                            ...budgetTableUpdate,
                        },
                    }),
                    ...(itemFormUpdate && {
                        itemForm: {
                            itemReference: {
                                ...currentSettings.interface.itemForm.itemReference,
                                ...itemFormUpdate.itemReference,
                            },
                            itemValues: {
                                ...currentSettings.interface.itemForm.itemValues,
                                ...itemFormUpdate.itemValues,
                            },
                        },
                    }),
                },
            });

            persistedSettings.store = nextSettings;
            currentSettings = nextSettings;
            return cloneSettings(currentSettings);
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    const prepareUpdateRestart = (): Promise<void> => {
        const operation = writeQueue.then(() => {
            if (!currentSettings || !persistedSettings) {
                throw new Error("Settings store has not been initialized.");
            }

            const nextSettings = { ...currentSettings, updatePending: true };
            persistedSettings.store = nextSettings;
            currentSettings = nextSettings;
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    let startupAfterimageResolved = false;
    let startupAfterimageConsumed = false;
    let startupAfterimage: { triggered: boolean; reason: "update" | "launch" } | null = null;

    const resolveStartupAfterimage = (random: () => number = Math.random): Promise<void> => {
        const operation = writeQueue.then(() => {
            if (!currentSettings || !persistedSettings) {
                throw new Error("Settings store has not been initialized.");
            }
            if (startupAfterimageResolved) return;

            const reason = currentSettings.updatePending ? "update" : "launch";
            const probability = reason === "update"
                ? (currentSettings.sans ? 1 / 50 : 1 / 3)
                : 1 / 500;
            const triggered = random() < probability;
            const nextSettings: AppSettings = {
                ...currentSettings,
                sans: currentSettings.sans || triggered,
                updatePending: false,
            };

            persistedSettings.store = nextSettings;
            currentSettings = nextSettings;
            startupAfterimage = { triggered, reason };
            startupAfterimageResolved = true;
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    const consumeStartupAfterimage = () => {
        if (!startupAfterimageResolved) {
            throw new Error("Startup afterimage has not been resolved.");
        }
        if (startupAfterimageConsumed) return null;

        startupAfterimageConsumed = true;
        return startupAfterimage;
    };

    return {
        initialize,
        get,
        update,
        prepareUpdateRestart,
        resolveStartupAfterimage,
        consumeStartupAfterimage,
    };
};
