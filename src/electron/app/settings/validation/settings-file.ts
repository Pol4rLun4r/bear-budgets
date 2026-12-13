/** valida arquivos de configurações carregados do disco e aplica migrações históricas */
import { z } from "zod";
import {
    DEFAULT_APP_SETTINGS,
    defaultItemValueDefaults,
    defaultItemValuesSimpleFields,
    defaultItemReferenceSimpleFields,
} from "../defaults.js";
import { migrateSettings } from "../migrations.js";
import {
    budgetTableColumnsSchema,
    itemReferenceFieldsSchema,
    itemValuesFieldsSchema,
    legacyItemReferenceFieldValues,
    legacyItemValuesFieldValues,
    nonNegativeIntegerSchema,
} from "./helpers.js";

const fileSchemaError = "Invalid settings file: unsupported or missing version.";

/** valida as opções aceitas para o modo de entrada do prazo de embarque */
const boardingInputModeSchema = z.enum(["calendarDays", "businessDays", "date"], {
    error: "Invalid settings file: itemValues.defaultBoardingMode is invalid.",
});

/** valida os status de cotação que podem ser salvos nas configurações */
const quotationStatusSchema = z.union(
    [
        z.literal(0),
        z.literal(1),
        z.literal(2),
        z.literal(3),
        z.literal(4),
        z.literal(5),
    ],
    { error: "Invalid settings file: invalid budget table settings." },
);

/** valida os campos de exibição das configurações de referência de item */
const itemReferenceSchema = z.strictObject(
    {
        defaultSimpleMode: z.boolean(),
        simpleModeVisibleFields: itemReferenceFieldsSchema,
        cleanInternalCodeOnInput: z.boolean().optional(),
    },
    { error: "Invalid settings file: invalid itemReference settings." },
);

/** valida os campos de exibição e valores padrão do formulário de item */
const itemValuesSchema = z.strictObject(
    {
        defaultSimpleMode: z.boolean(),
        simpleModeVisibleFields: itemValuesFieldsSchema,
        defaultMarkup: nonNegativeIntegerSchema(
            "Invalid settings file: itemValues.defaultMarkup is invalid.",
        ).max(1000, {
            error: "Invalid settings file: itemValues.defaultMarkup is invalid.",
        }).optional(),
        defaultBoarding: nonNegativeIntegerSchema(
            "Invalid settings file: itemValues.defaultBoarding is invalid.",
        ).optional(),
        defaultBoardingMode: boardingInputModeSchema.optional(),
        defaultDelivery: nonNegativeIntegerSchema(
            "Invalid settings file: itemValues.defaultDelivery is invalid.",
        ).optional(),
        defaultPurchaseShippingBeforeMarkup: z.boolean().optional(),
        defaultCustomerShippingBeforeMarkup: z.boolean().optional(),
    },
    { error: "Invalid settings file: invalid itemValues settings." },
);

/** valida a estrutura e as versões históricas conhecidas do arquivo */
const settingsFileSchema = z.strictObject(
    {
        version: z.number({
            error: fileSchemaError,
        }).int({
            error: fileSchemaError,
        }).refine((version) => version >= 1 && version <= 25, {
            error: fileSchemaError,
        }),
        sans: z.boolean().optional(),
        updatePending: z.boolean().optional(),
        files: z.strictObject(
            {
                openAttachmentsInternally: z.boolean({
                    error: "Invalid settings file: invalid files settings.",
                }),
            },
            { error: "Invalid settings file: invalid files settings." },
        ).optional(),
        general: z.strictObject(
            {
                automaticUpdates: z.boolean({
                    error: "Invalid settings file: invalid general settings.",
                }),
                autoOpenNews: z.boolean({
                    error: "Invalid settings file: invalid general settings.",
                }).optional(),
                previewFeaturesEnabled: z.boolean({
                    error: "Invalid settings file: invalid general settings.",
                }).optional(),
            },
            { error: "Invalid settings file: invalid general settings." },
        ).optional(),
        appearance: z.strictObject(
            {
                colorScheme: z.enum(["auto", "light", "dark"], {
                    error: "Invalid settings file: invalid appearance settings.",
                }),
                showSidebarItemNames: z.boolean({
                    error: "Invalid settings file: invalid appearance settings.",
                }).optional(),
            },
            { error: "Invalid settings file: invalid appearance settings." },
        ).optional(),
        interface: z.strictObject(
            {
                autoScale: z.boolean().optional(),
                scalePercent: z.number().int().min(75).max(150).optional(),
                budgetHeaderPosition: z.enum(["top", "bottom"]).optional(),
                budgetCustomizationPosition: z.enum(["right", "beforeTitle", "afterId"]).optional(),
                budgetAttachmentsPosition: z.enum([
                    "itemActions",
                    "quotationFreight",
                    "saveButtons",
                ]).optional(),
                budgetSummaryOrder: z.array(z.enum([
                    "totalComplete",
                    "totalCost",
                    "margin",
                    "taxes",
                    "discount",
                    "marginAfterDiscount",
                ])).length(6).refine(
                    (order) => new Set(order).size === 6,
                ).optional(),
                showCreateOrderButton: z.boolean().optional(),
                showBudgetHeaderTitle: z.boolean().optional(),
                showBudgetHeaderDescription: z.boolean().optional(),
                showCopiedFieldFeedback: z.boolean().optional(),
                budgetHeaderCustomizationIconOnly: z.boolean().optional(),
                budgetHeaderSaveContinueIconOnly: z.boolean().optional(),
                budgetHeaderSavePrimaryIconOnly: z.boolean().optional(),
                budgetTable: z.strictObject(
                    {
                        defaultSimpleMode: z.boolean(),
                        defaultTagEditingEnabled: z.boolean().optional(),
                        defaultQuotationStatus: quotationStatusSchema.optional(),
                        simpleModeVisibleColumns: budgetTableColumnsSchema,
                    },
                    { error: "Invalid settings file: invalid budget table settings." },
                ),
                itemForm: z.strictObject(
                    {
                        itemReference: itemReferenceSchema.optional(),
                        itemValues: itemValuesSchema.optional(),
                    },
                    { error: "Invalid settings file: invalid item form settings." },
                ).optional(),
            },
            { error: "Invalid settings file: invalid interface settings." },
        ),
    },
    { error: fileSchemaError },
).superRefine((settings, context) => {
    // exige campos conforme a versão do formato em que cada configuração foi introduzida
    const { version, files, general, appearance, interface: interfaceSettings } = settings;
    const budgetTable = interfaceSettings.budgetTable;
    const itemValues = interfaceSettings.itemForm?.itemValues;
    const itemReference = interfaceSettings.itemForm?.itemReference;

    if (version < 5 && general !== undefined) {
        context.addIssue({
            code: "custom",
            path: ["general"],
            message: "Invalid settings file: invalid general settings.",
        });
    } else if (version >= 5 && general === undefined) {
        context.addIssue({
            code: "custom",
            path: ["general"],
            message: "Invalid settings file: invalid general settings.",
        });
    }

    if (
        (version < 12 && general?.autoOpenNews !== undefined) ||
        (version >= 12 && general?.autoOpenNews === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["general", "autoOpenNews"],
            message: "Invalid settings file: invalid general settings.",
        });
    }

    if (
        (version < 15 && general?.previewFeaturesEnabled !== undefined) ||
        (version >= 15 && general?.previewFeaturesEnabled === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["general", "previewFeaturesEnabled"],
            message: "Invalid settings file: invalid general settings.",
        });
    }

    if (
        (version < 16 && files !== undefined) ||
        (version === 16 && files === undefined) ||
        (version > 16 && files !== undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["files"],
            message: "Invalid settings file: invalid files settings.",
        });
    }

    if ((version < 9 && appearance !== undefined) || (version >= 9 && appearance === undefined)) {
        context.addIssue({
            code: "custom",
            path: ["appearance"],
            message: "Invalid settings file: invalid appearance settings.",
        });
    }

    if (
        (version < 17 && appearance?.showSidebarItemNames !== undefined) ||
        (version >= 17 && appearance?.showSidebarItemNames === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["appearance", "showSidebarItemNames"],
            message: "Invalid settings file: invalid appearance settings.",
        });
    }

    if (
        (version < 18 && (settings.sans !== undefined || settings.updatePending !== undefined)) ||
        (version >= 18 && (
            settings.sans === undefined || settings.updatePending === undefined
        ))
    ) {
        context.addIssue({
            code: "custom",
            path: ["sans"],
            message: "Invalid settings file: invalid startup afterimage settings.",
        });
    }

    if (
        (version < 10 && interfaceSettings.scalePercent !== undefined) ||
        (version >= 10 && interfaceSettings.scalePercent === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["interface", "scalePercent"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (
        (version < 11 && interfaceSettings.autoScale !== undefined) ||
        (version >= 11 && interfaceSettings.autoScale === undefined)
    ) {
        context.addIssue({
            code: "custom",
            path: ["interface", "autoScale"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (version >= 19 && interfaceSettings.budgetHeaderPosition === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "budgetHeaderPosition"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (version >= 22 && interfaceSettings.budgetCustomizationPosition === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "budgetCustomizationPosition"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (version >= 23 && itemValues?.defaultPurchaseShippingBeforeMarkup === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "itemForm", "itemValues", "defaultPurchaseShippingBeforeMarkup"],
            message: "Invalid settings file: itemValues.defaultPurchaseShippingBeforeMarkup is invalid.",
        });
    }

    if (version >= 24 && itemValues?.defaultCustomerShippingBeforeMarkup === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "itemForm", "itemValues", "defaultCustomerShippingBeforeMarkup"],
            message: "Invalid settings file: itemValues.defaultCustomerShippingBeforeMarkup is invalid.",
        });
    }

    if (version >= 20 && interfaceSettings.showCreateOrderButton === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "showCreateOrderButton"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (version >= 21 && (
        interfaceSettings.showBudgetHeaderTitle === undefined ||
        interfaceSettings.showBudgetHeaderDescription === undefined
    )) {
        context.addIssue({
            code: "custom",
            path: ["interface", "showBudgetHeaderTitle"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (version >= 25 && interfaceSettings.showCopiedFieldFeedback === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "showCopiedFieldFeedback"],
            message: "Invalid settings file: invalid interface settings.",
        });
    }

    if (version >= 4 && budgetTable.defaultTagEditingEnabled === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "budgetTable"],
            message: "Invalid settings file: invalid budget table settings.",
        });
    }

    if (version >= 7 && budgetTable.defaultQuotationStatus === undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "budgetTable"],
            message: "Invalid settings file: invalid budget table settings.",
        });
    }

    if (version < 7 && budgetTable.defaultQuotationStatus !== undefined) {
        context.addIssue({
            code: "custom",
            path: ["interface", "budgetTable"],
            message: "Invalid settings file: invalid budget table settings.",
        });
    }

    if (version === 1 && itemReference) {
        for (const field of itemReference.simpleModeVisibleFields) {
            if (!legacyItemReferenceFieldValues.some((legacyField) => legacyField === field)) {
                context.addIssue({
                    code: "custom",
                    path: ["interface", "itemForm", "itemReference", "simpleModeVisibleFields"],
                    message: "Invalid settings: itemReference.simpleModeVisibleFields contains an unsupported field.",
                });
                break;
            }
        }
    }

    if (version === 1 && itemValues) {
        for (const field of itemValues.simpleModeVisibleFields) {
            if (!legacyItemValuesFieldValues.some((legacyField) => legacyField === field)) {
                context.addIssue({
                    code: "custom",
                    path: ["interface", "itemForm", "itemValues", "simpleModeVisibleFields"],
                    message: "Invalid settings: itemValues.simpleModeVisibleFields contains an unsupported field.",
                });
                break;
            }
        }
    }

    if (version < 3 && itemValues) {
        if (
            itemValues.defaultMarkup !== undefined ||
            itemValues.defaultBoarding !== undefined ||
            itemValues.defaultDelivery !== undefined
        ) {
            context.addIssue({
                code: "custom",
                path: ["interface", "itemForm", "itemValues"],
                message: "Invalid settings file: invalid itemValues settings.",
            });
        }
    }

    if (version >= 3 && itemValues) {
        if (
            itemValues.defaultMarkup === undefined ||
            itemValues.defaultBoarding === undefined ||
            itemValues.defaultDelivery === undefined
        ) {
            context.addIssue({
                code: "custom",
                path: ["interface", "itemForm", "itemValues"],
                message: "Invalid settings file: invalid itemValues settings.",
            });
        }

        if (
            (version < 14 && itemReference?.cleanInternalCodeOnInput !== undefined) ||
            (version >= 14 && itemReference?.cleanInternalCodeOnInput === undefined)
        ) {
            context.addIssue({
                code: "custom",
                path: ["interface", "itemForm", "itemReference", "cleanInternalCodeOnInput"],
                message: "Invalid settings file: invalid itemReference settings.",
            });
        }
    }
});

/** valida e normaliza um arquivo de configurações de qualquer versão suportada */
export const validateSettings = (value: unknown): AppSettings => {
    const result = settingsFileSchema.safeParse(value);
    if (!result.success) {
        throw new Error(result.error.issues[0]?.message ?? fileSchemaError);
    }

    const { version, general, appearance, interface: interfaceSettings } = result.data;
    const budgetTable = interfaceSettings.budgetTable;
    const itemReference = interfaceSettings.itemForm?.itemReference;
    const itemValues = interfaceSettings.itemForm?.itemValues;

    // completa campos introduzidos em versões posteriores e padroniza a versão atual
    const validatedSettings: AppSettings = {
        version: 25,
        sans: result.data.sans ?? DEFAULT_APP_SETTINGS.sans,
        updatePending: result.data.updatePending ?? DEFAULT_APP_SETTINGS.updatePending,
        general: {
            automaticUpdates: general?.automaticUpdates ??
                DEFAULT_APP_SETTINGS.general.automaticUpdates,
            autoOpenNews: general?.autoOpenNews ??
                DEFAULT_APP_SETTINGS.general.autoOpenNews,
            previewFeaturesEnabled: general?.previewFeaturesEnabled ??
                DEFAULT_APP_SETTINGS.general.previewFeaturesEnabled,
        },
        appearance: {
            colorScheme: appearance?.colorScheme ??
                DEFAULT_APP_SETTINGS.appearance.colorScheme,
            showSidebarItemNames: appearance?.showSidebarItemNames ??
                DEFAULT_APP_SETTINGS.appearance.showSidebarItemNames,
        },
        interface: {
            autoScale: interfaceSettings.autoScale ??
                DEFAULT_APP_SETTINGS.interface.autoScale,
            scalePercent: interfaceSettings.scalePercent ??
                DEFAULT_APP_SETTINGS.interface.scalePercent,
            budgetHeaderPosition: interfaceSettings.budgetHeaderPosition ??
                DEFAULT_APP_SETTINGS.interface.budgetHeaderPosition,
            budgetCustomizationPosition: interfaceSettings.budgetCustomizationPosition ??
                DEFAULT_APP_SETTINGS.interface.budgetCustomizationPosition,
            budgetAttachmentsPosition: interfaceSettings.budgetAttachmentsPosition ??
                DEFAULT_APP_SETTINGS.interface.budgetAttachmentsPosition,
            budgetSummaryOrder: interfaceSettings.budgetSummaryOrder ??
                [...DEFAULT_APP_SETTINGS.interface.budgetSummaryOrder],
            showCreateOrderButton: interfaceSettings.showCreateOrderButton ??
                DEFAULT_APP_SETTINGS.interface.showCreateOrderButton,
            showBudgetHeaderTitle: interfaceSettings.showBudgetHeaderTitle ??
                DEFAULT_APP_SETTINGS.interface.showBudgetHeaderTitle,
            showBudgetHeaderDescription: interfaceSettings.showBudgetHeaderDescription ??
                DEFAULT_APP_SETTINGS.interface.showBudgetHeaderDescription,
            showCopiedFieldFeedback: interfaceSettings.showCopiedFieldFeedback ??
                DEFAULT_APP_SETTINGS.interface.showCopiedFieldFeedback,
            budgetHeaderCustomizationIconOnly: interfaceSettings.budgetHeaderCustomizationIconOnly ??
                DEFAULT_APP_SETTINGS.interface.budgetHeaderCustomizationIconOnly,
            budgetHeaderSaveContinueIconOnly: interfaceSettings.budgetHeaderSaveContinueIconOnly ??
                DEFAULT_APP_SETTINGS.interface.budgetHeaderSaveContinueIconOnly,
            budgetHeaderSavePrimaryIconOnly: interfaceSettings.budgetHeaderSavePrimaryIconOnly ??
                DEFAULT_APP_SETTINGS.interface.budgetHeaderSavePrimaryIconOnly,
            budgetTable: {
                defaultSimpleMode: budgetTable.defaultSimpleMode,
                defaultTagEditingEnabled: budgetTable.defaultTagEditingEnabled ??
                    DEFAULT_APP_SETTINGS.interface.budgetTable.defaultTagEditingEnabled,
                defaultQuotationStatus: budgetTable.defaultQuotationStatus ??
                    DEFAULT_APP_SETTINGS.interface.budgetTable.defaultQuotationStatus,
                simpleModeVisibleColumns: budgetTable.simpleModeVisibleColumns,
            },
            itemForm: {
                itemReference: {
                    defaultSimpleMode: itemReference?.defaultSimpleMode ??
                        DEFAULT_APP_SETTINGS.interface.itemForm.itemReference.defaultSimpleMode,
                    simpleModeVisibleFields: itemReference
                        ? [...itemReference.simpleModeVisibleFields]
                        : [...defaultItemReferenceSimpleFields],
                    cleanInternalCodeOnInput: itemReference?.cleanInternalCodeOnInput ??
                        DEFAULT_APP_SETTINGS.interface.itemForm.itemReference.cleanInternalCodeOnInput,
                },
                itemValues: {
                    defaultSimpleMode: itemValues?.defaultSimpleMode ??
                        DEFAULT_APP_SETTINGS.interface.itemForm.itemValues.defaultSimpleMode,
                    simpleModeVisibleFields: itemValues
                        ? [...itemValues.simpleModeVisibleFields]
                        : [...defaultItemValuesSimpleFields],
                    defaultMarkup: itemValues?.defaultMarkup ??
                        defaultItemValueDefaults.defaultMarkup,
                    defaultBoarding: itemValues?.defaultBoarding ??
                        defaultItemValueDefaults.defaultBoarding,
                    defaultBoardingMode: itemValues?.defaultBoardingMode ??
                        DEFAULT_APP_SETTINGS.interface.itemForm.itemValues.defaultBoardingMode,
                    defaultDelivery: itemValues?.defaultDelivery ??
                        defaultItemValueDefaults.defaultDelivery,
                    defaultPurchaseShippingBeforeMarkup:
                        itemValues?.defaultPurchaseShippingBeforeMarkup ??
                        DEFAULT_APP_SETTINGS.interface.itemForm.itemValues
                            .defaultPurchaseShippingBeforeMarkup,
                    defaultCustomerShippingBeforeMarkup:
                        itemValues?.defaultCustomerShippingBeforeMarkup ??
                        DEFAULT_APP_SETTINGS.interface.itemForm.itemValues
                            .defaultCustomerShippingBeforeMarkup,
                },
            },
        },
    };

    return migrateSettings(validatedSettings, version);
};
