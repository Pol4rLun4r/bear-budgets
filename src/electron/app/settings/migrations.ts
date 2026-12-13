/** migra configurações antigas para a estrutura atual sem perder preferências existentes */
import { DEFAULT_APP_SETTINGS } from "./defaults.js";

/** aplica as mudanças de compatibilidade necessárias conforme a versão de origem */
export const migrateSettings = (settings: AppSettings, version: number): AppSettings => {
    const withShippingMarkupPreferences: AppSettings = {
        ...settings,
        interface: {
            ...settings.interface,
            showCopiedFieldFeedback: version >= 25
                ? settings.interface.showCopiedFieldFeedback
                : DEFAULT_APP_SETTINGS.interface.showCopiedFieldFeedback,
            itemForm: {
                ...settings.interface.itemForm,
                itemValues: {
                    ...settings.interface.itemForm.itemValues,
                    defaultPurchaseShippingBeforeMarkup:
                        version >= 23
                            ? settings.interface.itemForm.itemValues
                                .defaultPurchaseShippingBeforeMarkup
                            : DEFAULT_APP_SETTINGS.interface.itemForm.itemValues
                                .defaultPurchaseShippingBeforeMarkup,
                    defaultCustomerShippingBeforeMarkup:
                        version >= 24
                            ? settings.interface.itemForm.itemValues
                                .defaultCustomerShippingBeforeMarkup
                            : DEFAULT_APP_SETTINGS.interface.itemForm.itemValues
                                .defaultCustomerShippingBeforeMarkup,
                },
            },
        },
    };

    if (version >= 22) return withShippingMarkupPreferences;

    const withBudgetInterfacePreferences: AppSettings = {
        ...withShippingMarkupPreferences,
        interface: {
            ...settings.interface,
            budgetHeaderPosition: version >= 19
                ? settings.interface.budgetHeaderPosition
                : DEFAULT_APP_SETTINGS.interface.budgetHeaderPosition,
            budgetCustomizationPosition:
                DEFAULT_APP_SETTINGS.interface.budgetCustomizationPosition,
            showCreateOrderButton: version >= 20
                ? settings.interface.showCreateOrderButton
                : DEFAULT_APP_SETTINGS.interface.showCreateOrderButton,
            showBudgetHeaderTitle: version >= 21
                ? settings.interface.showBudgetHeaderTitle
                : DEFAULT_APP_SETTINGS.interface.showBudgetHeaderTitle,
            showBudgetHeaderDescription: version >= 21
                ? settings.interface.showBudgetHeaderDescription
                : DEFAULT_APP_SETTINGS.interface.showBudgetHeaderDescription,
        },
    };

    if (version >= 15) return withBudgetInterfacePreferences;

    const withInternalCodeCleanupPreference: AppSettings = {
        ...withBudgetInterfacePreferences,
        interface: {
            ...withBudgetInterfacePreferences.interface,
            itemForm: {
                ...withBudgetInterfacePreferences.interface.itemForm,
                itemReference: {
                    ...withBudgetInterfacePreferences.interface.itemForm.itemReference,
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
