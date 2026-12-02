/** migra configurações antigas para a estrutura atual sem perder preferências existentes */
import { DEFAULT_APP_SETTINGS } from "./defaults.js";

/** aplica as mudanças de compatibilidade necessárias conforme a versão de origem */
export const migrateSettings = (settings: AppSettings, version: number): AppSettings => {
    if (version >= 15) return settings;

    const withInternalCodeCleanupPreference: AppSettings = {
        ...settings,
        version: 15,
        interface: {
            ...settings.interface,
            itemForm: {
                ...settings.interface.itemForm,
                itemReference: {
                    ...settings.interface.itemForm.itemReference,
                    cleanInternalCodeOnInput: false,
                },
            },
        },
    };

    if (version >= 13) return withInternalCodeCleanupPreference;

    const withCustomerShipping = {
        ...withInternalCodeCleanupPreference,
        interface: {
            ...withInternalCodeCleanupPreference.interface,
            itemForm: {
                ...withInternalCodeCleanupPreference.interface.itemForm,
                itemValues: {
                    ...withInternalCodeCleanupPreference.interface.itemForm.itemValues,
                    simpleModeVisibleFields: [
                        ...new Set([
                            ...settings.interface.itemForm.itemValues.simpleModeVisibleFields,
                            "customerShipping" as const,
                        ]),
                    ],
                },
            },
        },
    };

    if (version >= 8) return withCustomerShipping;

    // a versão 8 passou a incluir desconto entre os campos visíveis de valores do item
    const withDiscount = {
        ...withCustomerShipping,
        interface: {
            ...withCustomerShipping.interface,
            itemForm: {
                ...withCustomerShipping.interface.itemForm,
                itemValues: {
                    ...withCustomerShipping.interface.itemForm.itemValues,
                    simpleModeVisibleFields: [
                        ...new Set([
                            ...withCustomerShipping.interface.itemForm.itemValues.simpleModeVisibleFields,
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
