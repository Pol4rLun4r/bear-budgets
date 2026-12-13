/** valida alterações parciais de configurações recebidas pela api ipc */
import { z } from "zod";
import {
    budgetTableColumnsSchema,
    itemReferenceFieldsSchema,
    itemValuesFieldsSchema,
    nonNegativeIntegerSchema,
} from "./helpers.js";

/** valida os modos aceitos para a entrada do prazo de embarque */
const boardingInputModeSchema = z.enum(["calendarDays", "businessDays", "date"], {
    error: "Invalid settings update: itemValues.defaultBoardingMode is invalid.",
});

/** valida os status de cotação aceitos em uma atualização */
const quotationStatusSchema = z.union(
    [
        z.literal(0),
        z.literal(1),
        z.literal(2),
        z.literal(3),
        z.literal(4),
        z.literal(5),
    ],
    { error: "Invalid settings update: defaultQuotationStatus is invalid." },
);

/** valida atualizações não vazias das preferências de referência de item */
const itemReferenceUpdateSchema = z.strictObject(
    {
        defaultSimpleMode: z.boolean({
            error: "Invalid settings update: itemReference.defaultSimpleMode must be a boolean.",
        }).optional(),
        simpleModeVisibleFields: itemReferenceFieldsSchema.optional(),
        cleanInternalCodeOnInput: z.boolean({
            error: "Invalid settings update: itemReference.cleanInternalCodeOnInput must be a boolean.",
        }).optional(),
    },
    { error: "Invalid settings update: invalid itemReference settings." },
).refine(
    (settings) => Object.keys(settings).length > 0,
    { error: "Invalid settings update: itemReference settings are empty." },
);

/** valida atualizações não vazias dos valores padrão do formulário de item */
const itemValuesUpdateSchema = z.strictObject(
    {
        defaultSimpleMode: z.boolean({
            error: "Invalid settings update: itemValues.defaultSimpleMode must be a boolean.",
        }).optional(),
        simpleModeVisibleFields: itemValuesFieldsSchema.optional(),
        defaultMarkup: nonNegativeIntegerSchema(
            "Invalid settings update: itemValues.defaultMarkup is invalid.",
        ).max(1000, {
            error: "Invalid settings update: itemValues.defaultMarkup is invalid.",
        }).optional(),
        defaultBoarding: nonNegativeIntegerSchema(
            "Invalid settings update: itemValues.defaultBoarding is invalid.",
        ).optional(),
        defaultBoardingMode: boardingInputModeSchema.optional(),
        defaultDelivery: nonNegativeIntegerSchema(
            "Invalid settings update: itemValues.defaultDelivery is invalid.",
        ).optional(),
        defaultPurchaseShippingBeforeMarkup: z.boolean({
            error: "Invalid settings update: itemValues.defaultPurchaseShippingBeforeMarkup must be a boolean.",
        }).optional(),
        defaultCustomerShippingBeforeMarkup: z.boolean({
            error: "Invalid settings update: itemValues.defaultCustomerShippingBeforeMarkup must be a boolean.",
        }).optional(),
    },
    { error: "Invalid settings update: invalid itemValues settings." },
).refine(
    (settings) => Object.keys(settings).length > 0,
    { error: "Invalid settings update: itemValues settings are empty." },
);

/** valida atualizações não vazias das preferências da tabela de orçamento */
const budgetTableUpdateSchema = z.strictObject(
    {
        defaultSimpleMode: z.boolean({
            error: "Invalid settings update: defaultSimpleMode must be a boolean.",
        }).optional(),
        defaultTagEditingEnabled: z.boolean({
            error: "Invalid settings update: defaultTagEditingEnabled must be a boolean.",
        }).optional(),
        defaultQuotationStatus: quotationStatusSchema.optional(),
        simpleModeVisibleColumns: budgetTableColumnsSchema.optional(),
    },
    { error: "Invalid settings update: invalid budget table settings." },
).refine(
    (settings) => Object.keys(settings).length > 0,
    { error: "Invalid settings update: budget table settings are empty." },
);

/** valida atualizações não vazias das preferências do formulário de item */
const itemFormUpdateSchema = z.strictObject(
    {
        itemReference: itemReferenceUpdateSchema.optional(),
        itemValues: itemValuesUpdateSchema.optional(),
    },
    { error: "Invalid settings update: invalid item form settings." },
).refine(
    (settings) => Object.keys(settings).length > 0,
    { error: "Invalid settings update: item form settings are empty." },
);

/** valida a estrutura completa permitida para atualizações parciais */
const settingsUpdateSchema = z.strictObject(
    {
        general: z.strictObject(
            {
                automaticUpdates: z.boolean({
                    error: "Invalid settings update: invalid general settings.",
                }).optional(),
                autoOpenNews: z.boolean({
                    error: "Invalid settings update: invalid general settings.",
                }).optional(),
                previewFeaturesEnabled: z.boolean({
                    error: "Invalid settings update: invalid general settings.",
                }).optional(),
            },
            { error: "Invalid settings update: invalid general settings." },
        ).refine(
            (settings) => Object.keys(settings).length > 0,
            { error: "Invalid settings update: general settings are empty." },
        ).optional(),
        appearance: z.strictObject(
            {
                colorScheme: z.enum(["auto", "light", "dark"], {
                    error: "Invalid settings update: invalid appearance settings.",
                }).optional(),
                showSidebarItemNames: z.boolean({
                    error: "Invalid settings update: invalid appearance settings.",
                }).optional(),
            },
            { error: "Invalid settings update: invalid appearance settings." },
        ).refine(
            (settings) => Object.keys(settings).length > 0,
            { error: "Invalid settings update: appearance settings are empty." },
        ).optional(),
        interface: z.strictObject(
            {
                autoScale: z.boolean({
                    error: "Invalid settings update: autoScale must be a boolean.",
                }).optional(),
                scalePercent: z.number({
                    error: "Invalid settings update: scalePercent must be between 75 and 150.",
                }).int({
                    error: "Invalid settings update: scalePercent must be between 75 and 150.",
                }).min(75, {
                    error: "Invalid settings update: scalePercent must be between 75 and 150.",
                }).max(150, {
                    error: "Invalid settings update: scalePercent must be between 75 and 150.",
                }).optional(),
                budgetHeaderPosition: z.enum(["top", "bottom"], {
                    error: "Invalid settings update: budgetHeaderPosition must be top or bottom.",
                }).optional(),
                budgetCustomizationPosition: z.enum(["right", "beforeTitle", "afterId"], {
                    error: "Invalid settings update: invalid budget customization position.",
                }).optional(),
                budgetAttachmentsPosition: z.enum([
                    "itemActions",
                    "quotationFreight",
                    "saveButtons",
                ], {
                    error: "Invalid settings update: invalid budget attachments position.",
                }).optional(),
                budgetSummaryOrder: z.array(z.enum([
                    "totalComplete",
                    "totalCost",
                    "margin",
                    "taxes",
                    "discount",
                    "marginAfterDiscount",
                ], {
                    error: "Invalid settings update: invalid budget summary order.",
                }), {
                    error: "Invalid settings update: invalid budget summary order.",
                }).length(6, {
                    error: "Invalid settings update: invalid budget summary order.",
                }).refine(
                    (order) => new Set(order).size === 6,
                    { error: "Invalid settings update: invalid budget summary order." },
                ).optional(),
                showCreateOrderButton: z.boolean({
                    error: "Invalid settings update: showCreateOrderButton must be a boolean.",
                }).optional(),
                showBudgetHeaderTitle: z.boolean({
                    error: "Invalid settings update: showBudgetHeaderTitle must be a boolean.",
                }).optional(),
                showBudgetHeaderDescription: z.boolean({
                    error: "Invalid settings update: showBudgetHeaderDescription must be a boolean.",
                }).optional(),
                showCopiedFieldFeedback: z.boolean({
                    error: "Invalid settings update: showCopiedFieldFeedback must be a boolean.",
                }).optional(),
                budgetHeaderCustomizationIconOnly: z.boolean().optional(),
                budgetHeaderSaveContinueIconOnly: z.boolean().optional(),
                budgetHeaderSavePrimaryIconOnly: z.boolean().optional(),
                budgetTable: budgetTableUpdateSchema.optional(),
                itemForm: itemFormUpdateSchema.optional(),
            },
            { error: "Invalid settings update: invalid interface settings." },
        ).optional(),
    },
    { error: "Invalid settings update." },
).refine(
    (settings) =>
        settings.general !== undefined ||
        settings.appearance !== undefined ||
        settings.interface?.autoScale !== undefined ||
        settings.interface?.scalePercent !== undefined ||
        settings.interface?.budgetHeaderPosition !== undefined ||
        settings.interface?.budgetCustomizationPosition !== undefined ||
        settings.interface?.budgetAttachmentsPosition !== undefined ||
        settings.interface?.budgetSummaryOrder !== undefined ||
        settings.interface?.showCreateOrderButton !== undefined ||
        settings.interface?.showBudgetHeaderTitle !== undefined ||
        settings.interface?.showBudgetHeaderDescription !== undefined ||
        settings.interface?.showCopiedFieldFeedback !== undefined ||
        settings.interface?.budgetHeaderCustomizationIconOnly !== undefined ||
        settings.interface?.budgetHeaderSaveContinueIconOnly !== undefined ||
        settings.interface?.budgetHeaderSavePrimaryIconOnly !== undefined ||
        settings.interface?.budgetTable !== undefined ||
        settings.interface?.itemForm !== undefined,
    { error: "Invalid settings update: at least one setting is required." },
);

/** associa caminhos de erro dos schemas às mensagens públicas da validação */
const strictObjectErrorMessages: Record<string, string> = {
    "": "Invalid settings update.",
    general: "Invalid settings update: invalid general settings.",
    appearance: "Invalid settings update: invalid appearance settings.",
    interface: "Invalid settings update: invalid interface settings.",
    "interface.budgetHeaderPosition":
        "Invalid settings update: invalid interface settings.",
    "interface.budgetCustomizationPosition":
        "Invalid settings update: invalid interface settings.",
    "interface.budgetAttachmentsPosition":
        "Invalid settings update: invalid interface settings.",
    "interface.budgetSummaryOrder":
        "Invalid settings update: invalid interface settings.",
    "interface.showCreateOrderButton":
        "Invalid settings update: invalid interface settings.",
    "interface.showBudgetHeaderTitle":
        "Invalid settings update: invalid interface settings.",
    "interface.showBudgetHeaderDescription":
        "Invalid settings update: invalid interface settings.",
    "interface.showCopiedFieldFeedback":
        "Invalid settings update: invalid interface settings.",
    "interface.budgetTable": "Invalid settings update: invalid budget table settings.",
    "interface.itemForm": "Invalid settings update: invalid item form settings.",
    "interface.itemForm.itemReference":
        "Invalid settings update: invalid itemReference settings.",
    "interface.itemForm.itemValues":
        "Invalid settings update: invalid itemValues settings.",
};

/** valida e normaliza uma atualização parcial completa das configurações */
export const validateUpdate = (value: unknown): AppSettingsUpdate => {
    const result = settingsUpdateSchema.safeParse(value);
    if (!result.success) {
        const issue = result.error.issues[0];
        if (issue?.code === "unrecognized_keys") {
            throw new Error(
                strictObjectErrorMessages[issue.path.join(".")] ??
                    "Invalid settings update.",
            );
        }

        throw new Error(issue?.message ?? "Invalid settings update.");
    }

    return result.data;
};
