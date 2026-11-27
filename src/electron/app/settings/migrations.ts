/** converte as configurações de versões antigas para o formato atual */
import { DEFAULT_APP_SETTINGS } from "./defaults.js";

/** aplica as mudanças de compatibilidade necessárias conforme a versão de origem */
export const migrateSettings = (settings: AppSettings, version: number): AppSettings => {
    if (version >= 8) return settings;

    const withDiscount = {
        ...settings,
        interface: {
            ...settings.interface,
            itemForm: {
                ...settings.interface.itemForm,
                itemValues: {
                    ...settings.interface.itemForm.itemValues,
                    simpleModeVisibleFields: [
                        ...new Set([
                            ...settings.interface.itemForm.itemValues.simpleModeVisibleFields,
                            "discount" as const,
                        ]),
                    ],
                },
            },
        },
    };

    if (version !== 1) return withDiscount;

    return {
        ...withDiscount,
        interface: {
            ...withDiscount.interface,
            itemForm: {
                itemReference: {
                    ...withDiscount.interface.itemForm.itemReference,
                    simpleModeVisibleFields: [
                        ...new Set([
                            ...DEFAULT_APP_SETTINGS.interface.itemForm.itemReference.simpleModeVisibleFields,
                            ...withDiscount.interface.itemForm.itemReference.simpleModeVisibleFields,
                        ]),
                    ],
                },
                itemValues: {
                    ...withDiscount.interface.itemForm.itemValues,
                    simpleModeVisibleFields: [
                        ...new Set([
                            ...DEFAULT_APP_SETTINGS.interface.itemForm.itemValues.simpleModeVisibleFields,
                            ...withDiscount.interface.itemForm.itemValues.simpleModeVisibleFields,
                        ]),
                    ],
                },
            },
        },
    };
};
