/** coordena o estado em memória, a validação e a persistência das configurações */
import { DEFAULT_APP_SETTINGS, cloneSettings } from "./defaults.js";
import { isRecord, validateSettings, validateUpdate } from "./validation.js";
import { isErrorWithCode, persistSettings, readSettingsFile } from "./persistence.js";

/** cria um armazenamento de configurações associado ao caminho de arquivo informado */
export const createSettingsStore = (filePath: string) => {
    let currentSettings: AppSettings | undefined;

    /** ordena as gravações para impedir que atualizações concorrentes se sobrescrevam */
    let writeQueue = Promise.resolve();

    /** carrega, valida e migra as configurações ou cria o arquivo com os padrões */
    const initialize = async (): Promise<void> => {
        let contents: string;
        try {
            contents = await readSettingsFile(filePath);
        } catch (error) {
            if (!isErrorWithCode(error, "ENOENT")) {
                throw error;
            }

            const defaults = cloneSettings(DEFAULT_APP_SETTINGS);
            await persistSettings(filePath, defaults);
            currentSettings = defaults;
            return;
        }

        const parsedSettings: unknown = JSON.parse(contents);
        const settings = validateSettings(parsedSettings);
        if (isRecord(parsedSettings) && parsedSettings.version !== 9) {
            await persistSettings(filePath, settings);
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
            if (!currentSettings) {
                throw new Error("Settings store has not been initialized.");
            }

            const settingsUpdate = validateUpdate(input);
            const generalUpdate = settingsUpdate.general;
            const appearanceUpdate = settingsUpdate.appearance;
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

            await persistSettings(filePath, nextSettings);
            currentSettings = nextSettings;
            return cloneSettings(currentSettings);
        });

        writeQueue = operation.then(() => undefined, () => undefined);
        return operation;
    };

    return { initialize, get, update };
};
