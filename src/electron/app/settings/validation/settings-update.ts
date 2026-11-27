/** valida alterações parciais de configurações recebidas pela api ipc */
import { defaultItemValueDefaults, defaultItemValueModeOptions } from "../defaults.js";
import {
    isAppColorScheme,
    isBoardingInputMode,
    isQuotationStatus,
    isRecord,
    hasOnlyKeys,
    validateColumns,
    validateDefaultItemValue,
    validateSimpleFields,
    itemReferenceSimpleFields,
    itemValuesSimpleFields,
} from "./helpers.js";

/** valida as alterações permitidas para uma seção simples do formulário de item */
const validateSimpleFormUpdate = <T extends string>(
    value: unknown,
    allowedFields: Set<string>,
    settingName: string,
    allowItemValueDefaults = false,
): {
    defaultSimpleMode?: boolean;
    simpleModeVisibleFields?: T[];
    defaultMarkup?: number;
    defaultBoarding?: number;
    defaultBoardingMode?: BoardingInputMode;
    defaultDelivery?: number;
} => {
    const allowedSimpleFormKeys = [
        "defaultSimpleMode",
        "simpleModeVisibleFields",
        ...(allowItemValueDefaults ? Object.keys(defaultItemValueDefaults) : []),
        ...(allowItemValueDefaults ? Object.keys(defaultItemValueModeOptions) : []),
    ];
    if (
        !isRecord(value) ||
        !hasOnlyKeys(value, allowedSimpleFormKeys)
    ) {
        throw new Error(`Invalid settings update: invalid ${settingName} settings.`);
    }

    const update: {
        defaultSimpleMode?: boolean;
        simpleModeVisibleFields?: T[];
        defaultMarkup?: number;
        defaultBoarding?: number;
        defaultBoardingMode?: BoardingInputMode;
        defaultDelivery?: number;
    } = {};
    if ("defaultSimpleMode" in value) {
        if (typeof value.defaultSimpleMode !== "boolean") {
            throw new Error(
                `Invalid settings update: ${settingName}.defaultSimpleMode must be a boolean.`,
            );
        }
        update.defaultSimpleMode = value.defaultSimpleMode;
    }
    if ("simpleModeVisibleFields" in value) {
        update.simpleModeVisibleFields = validateSimpleFields(
            value.simpleModeVisibleFields,
            allowedFields,
            `${settingName}.simpleModeVisibleFields`,
        );
    }
    if (allowItemValueDefaults) {
        for (const key of Object.keys(defaultItemValueDefaults)) {
            if (!(key in value)) continue;

            const numericValue = validateDefaultItemValue(
                key,
                value[key],
                `Invalid settings update: ${settingName}`,
            );

            if (key === "defaultMarkup") update.defaultMarkup = numericValue;
            if (key === "defaultBoarding") update.defaultBoarding = numericValue;
            if (key === "defaultDelivery") update.defaultDelivery = numericValue;
        }
        if ("defaultBoardingMode" in value) {
            if (!isBoardingInputMode(value.defaultBoardingMode)) {
                throw new Error(
                    `Invalid settings update: ${settingName}.defaultBoardingMode is invalid.`,
                );
            }
            update.defaultBoardingMode = value.defaultBoardingMode;
        }
    }
    if (Object.keys(update).length === 0) {
        throw new Error(`Invalid settings update: ${settingName} settings are empty.`);
    }

    return update;
};

/** valida e normaliza uma atualização parcial completa das configurações */
export const validateUpdate = (value: unknown): AppSettingsUpdate => {
    const allowedBudgetTableKeys = [
        "defaultSimpleMode",
        "defaultTagEditingEnabled",
        "defaultQuotationStatus",
        "simpleModeVisibleColumns",
    ];
    if (
        !isRecord(value) ||
        !hasOnlyKeys(value, ["general", "appearance", "interface"])
    ) {
        throw new Error("Invalid settings update.");
    }

    const interfaceUpdate: NonNullable<AppSettingsUpdate["interface"]> = {};
    let generalUpdate: AppSettingsUpdate["general"];
    let appearanceUpdate: AppSettingsUpdate["appearance"];

    if ("general" in value) {
        if (
            !isRecord(value.general) ||
            !hasOnlyKeys(value.general, ["automaticUpdates"]) ||
            typeof value.general.automaticUpdates !== "boolean"
        ) {
            throw new Error("Invalid settings update: invalid general settings.");
        }
        generalUpdate = { automaticUpdates: value.general.automaticUpdates };
    }

    if ("appearance" in value) {
        if (
            !isRecord(value.appearance) ||
            !hasOnlyKeys(value.appearance, ["colorScheme"]) ||
            !isAppColorScheme(value.appearance.colorScheme)
        ) {
            throw new Error("Invalid settings update: invalid appearance settings.");
        }
        appearanceUpdate = { colorScheme: value.appearance.colorScheme };
    }

    if ("interface" in value && (
        !isRecord(value.interface) ||
        !hasOnlyKeys(value.interface, ["budgetTable", "itemForm"])
    )) {
        throw new Error("Invalid settings update: invalid interface settings.");
    }

    if (isRecord(value.interface) && "budgetTable" in value.interface) {
        const budgetTable = value.interface.budgetTable;
        if (
            !isRecord(budgetTable) ||
            !hasOnlyKeys(budgetTable, allowedBudgetTableKeys)
        ) {
            throw new Error("Invalid settings update: invalid budget table settings.");
        }

        const update: NonNullable<AppSettingsUpdate["interface"]>["budgetTable"] = {};
        if ("defaultSimpleMode" in budgetTable) {
            if (typeof budgetTable.defaultSimpleMode !== "boolean") {
                throw new Error("Invalid settings update: defaultSimpleMode must be a boolean.");
            }
            update.defaultSimpleMode = budgetTable.defaultSimpleMode;
        }
        if ("defaultTagEditingEnabled" in budgetTable) {
            if (typeof budgetTable.defaultTagEditingEnabled !== "boolean") {
                throw new Error("Invalid settings update: defaultTagEditingEnabled must be a boolean.");
            }
            update.defaultTagEditingEnabled = budgetTable.defaultTagEditingEnabled;
        }
        if ("defaultQuotationStatus" in budgetTable) {
            if (!isQuotationStatus(budgetTable.defaultQuotationStatus)) {
                throw new Error("Invalid settings update: defaultQuotationStatus is invalid.");
            }
            update.defaultQuotationStatus = budgetTable.defaultQuotationStatus;
        }
        if ("simpleModeVisibleColumns" in budgetTable) {
            update.simpleModeVisibleColumns = validateColumns(budgetTable.simpleModeVisibleColumns);
        }
        if (Object.keys(update).length === 0) {
            throw new Error("Invalid settings update: budget table settings are empty.");
        }
        interfaceUpdate.budgetTable = update;
    }

    if (isRecord(value.interface) && "itemForm" in value.interface) {
        const itemForm = value.interface.itemForm;
        if (
            !isRecord(itemForm) ||
            !hasOnlyKeys(itemForm, ["itemReference", "itemValues"])
        ) {
            throw new Error("Invalid settings update: invalid item form settings.");
        }

        const itemFormUpdate: NonNullable<AppSettingsUpdate["interface"]>["itemForm"] = {};
        if ("itemReference" in itemForm) {
            itemFormUpdate.itemReference = validateSimpleFormUpdate<ItemReferenceVisibleField>(
                itemForm.itemReference,
                itemReferenceSimpleFields,
                "itemReference",
            );
        }
        if ("itemValues" in itemForm) {
            itemFormUpdate.itemValues = validateSimpleFormUpdate<ItemValuesVisibleField>(
                itemForm.itemValues,
                itemValuesSimpleFields,
                "itemValues",
                true,
            );
        }
        if (Object.keys(itemFormUpdate).length === 0) {
            throw new Error("Invalid settings update: item form settings are empty.");
        }
        interfaceUpdate.itemForm = itemFormUpdate;
    }

    if (Object.keys(interfaceUpdate).length === 0 && !generalUpdate && !appearanceUpdate) {
        throw new Error("Invalid settings update: at least one setting is required.");
    }

    return {
        ...(generalUpdate && { general: generalUpdate }),
        ...(appearanceUpdate && { appearance: appearanceUpdate }),
        ...(Object.keys(interfaceUpdate).length > 0 && { interface: interfaceUpdate }),
    };
};
