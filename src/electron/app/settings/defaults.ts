/** define as configurações padrão do aplicativo e funções para copiá-las com segurança */

const DEFAULT_BUDGET_SUMMARY_ORDER: BudgetSummaryCardId[] = [
    "totalComplete",
    "totalCost",
    "margin",
    "taxes",
    "discount",
    "marginAfterDiscount",
];

/** campos de referência de item exibidos por padrão no modo simples */
export const defaultItemReferenceSimpleFields: ItemReferenceVisibleField[] = ["internalCode"];

/** campos de valores do item exibidos por padrão no modo simples */
export const defaultItemValuesSimpleFields: ItemValuesVisibleField[] = [
    "historyPrice",
    "discount",
    "boarding",
    "delivery",
    "purchaseShipping",
    "customerShipping",
    "totalWithoutTaxes",
    "markupValue",
    "ipiValue",
    "stValue",
    "totalWithIPIandST",
    "totalWithAll",
    "finalUnitValue",
];

/** valores numéricos padrão usados ao criar itens */
export const defaultItemValueDefaults = {
    defaultMarkup: 40,
    defaultBoarding: 0,
    defaultDelivery: 3,
};

/** opções válidas para os modos de entrada de valores padrão do item */
export const defaultItemValueModeOptions = {
    defaultBoardingMode: ["calendarDays", "businessDays", "date"],
} as const;

/** configuração inicial completa usada na primeira execução do aplicativo */
export const DEFAULT_APP_SETTINGS: AppSettings = {
    version: 25,
    sans: false,
    updatePending: false,
    general: {
        automaticUpdates: true,
        autoOpenNews: true,
        previewFeaturesEnabled: false,
    },
    appearance: {
        colorScheme: "auto",
        showSidebarItemNames: true,
    },
    interface: {
        autoScale: true,
        scalePercent: 100,
        budgetHeaderPosition: "top",
        budgetCustomizationPosition: "right",
        budgetAttachmentsPosition: "itemActions",
        budgetSummaryOrder: [...DEFAULT_BUDGET_SUMMARY_ORDER],
        showCreateOrderButton: false,
        showBudgetHeaderTitle: true,
        showBudgetHeaderDescription: true,
        showCopiedFieldFeedback: false,
        budgetHeaderCustomizationIconOnly: false,
        budgetHeaderSaveContinueIconOnly: false,
        budgetHeaderSavePrimaryIconOnly: false,
        budgetTable: {
            defaultSimpleMode: true,
            defaultTagEditingEnabled: true,
            defaultQuotationStatus: 0,
            simpleModeVisibleColumns: [
                "description",
                "brand",
                "internalCode",
                "unitPrice",
                "quantity",
                "totalWithAdditions",
                "shippingAndDelivery",
                "markupPercentage",
            ],
        },
        itemForm: {
            itemReference: {
                defaultSimpleMode: false,
                simpleModeVisibleFields: [...defaultItemReferenceSimpleFields],
                cleanInternalCodeOnInput: false,
            },
            itemValues: {
                defaultSimpleMode: false,
                simpleModeVisibleFields: [...defaultItemValuesSimpleFields],
                ...defaultItemValueDefaults,
                defaultBoardingMode: "calendarDays",
                defaultPurchaseShippingBeforeMarkup: false,
                defaultCustomerShippingBeforeMarkup: false,
            },
        },
    },
};

/** cria uma cópia independente das configurações para evitar mutações externas */
export const cloneSettings = (settings: AppSettings): AppSettings => ({
    version: settings.version,
    sans: settings.sans,
    updatePending: settings.updatePending,
    general: {
        automaticUpdates: settings.general.automaticUpdates,
        autoOpenNews: settings.general.autoOpenNews,
        previewFeaturesEnabled: settings.general.previewFeaturesEnabled,
    },
    appearance: {
        colorScheme: settings.appearance.colorScheme,
        showSidebarItemNames: settings.appearance.showSidebarItemNames,
    },
    interface: {
        autoScale: settings.interface.autoScale,
        scalePercent: settings.interface.scalePercent,
        budgetHeaderPosition: settings.interface.budgetHeaderPosition,
        budgetCustomizationPosition: settings.interface.budgetCustomizationPosition,
        budgetAttachmentsPosition: settings.interface.budgetAttachmentsPosition,
        budgetSummaryOrder: [...settings.interface.budgetSummaryOrder],
        showCreateOrderButton: settings.interface.showCreateOrderButton,
        showBudgetHeaderTitle: settings.interface.showBudgetHeaderTitle,
        showBudgetHeaderDescription: settings.interface.showBudgetHeaderDescription,
        showCopiedFieldFeedback: settings.interface.showCopiedFieldFeedback,
        budgetHeaderCustomizationIconOnly: settings.interface.budgetHeaderCustomizationIconOnly,
        budgetHeaderSaveContinueIconOnly: settings.interface.budgetHeaderSaveContinueIconOnly,
        budgetHeaderSavePrimaryIconOnly: settings.interface.budgetHeaderSavePrimaryIconOnly,
        budgetTable: {
            defaultSimpleMode: settings.interface.budgetTable.defaultSimpleMode,
            defaultTagEditingEnabled: settings.interface.budgetTable.defaultTagEditingEnabled,
            defaultQuotationStatus: settings.interface.budgetTable.defaultQuotationStatus,
            simpleModeVisibleColumns: [...settings.interface.budgetTable.simpleModeVisibleColumns],
        },
        itemForm: {
            itemReference: {
                defaultSimpleMode: settings.interface.itemForm.itemReference.defaultSimpleMode,
                simpleModeVisibleFields: [
                    ...settings.interface.itemForm.itemReference.simpleModeVisibleFields,
                ],
                cleanInternalCodeOnInput:
                    settings.interface.itemForm.itemReference.cleanInternalCodeOnInput,
            },
            itemValues: {
                defaultSimpleMode: settings.interface.itemForm.itemValues.defaultSimpleMode,
                simpleModeVisibleFields: [
                    ...settings.interface.itemForm.itemValues.simpleModeVisibleFields,
                ],
                defaultMarkup: settings.interface.itemForm.itemValues.defaultMarkup,
                defaultBoarding: settings.interface.itemForm.itemValues.defaultBoarding,
                defaultBoardingMode: settings.interface.itemForm.itemValues.defaultBoardingMode,
                defaultDelivery: settings.interface.itemForm.itemValues.defaultDelivery,
                defaultPurchaseShippingBeforeMarkup:
                    settings.interface.itemForm.itemValues.defaultPurchaseShippingBeforeMarkup,
                defaultCustomerShippingBeforeMarkup:
                    settings.interface.itemForm.itemValues.defaultCustomerShippingBeforeMarkup,
            },
        },
    },
});
