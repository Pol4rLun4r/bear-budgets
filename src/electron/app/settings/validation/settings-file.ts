/** valida arquivos de configurações carregados do disco e aplica migrações históricas */
import {
    DEFAULT_APP_SETTINGS,
    defaultItemValueDefaults,
    defaultItemValueModeOptions,
    defaultItemValuesSimpleFields,
    defaultItemReferenceSimpleFields,
} from "../defaults.js";
import {
    isAppColorScheme,
    isQuotationStatus,
    isRecord,
    hasOnlyKeys,
    validateColumns,
    validateDefaultItemValue,
    validateSimpleFields,
    itemReferenceSimpleFields,
    itemValuesSimpleFields,
    legacyItemReferenceSimpleFields,
    legacyItemValuesSimpleFields,
} from "./helpers.js";
import { migrateSettings } from "../migrations.js";

/** valida os campos de um formulário e completa valores ausentes com padrões */
const validateSimpleFormSettings = <
   T extends string,
   TDefaults extends {
       defaultSimpleMode: boolean;
       simpleModeVisibleFields: T[];
   },
>(
   value: unknown,
   allowedFields: Set<string>,
   settingName: string,
   defaults: TDefaults,
   numericDefaults: Record<string, number> = {},
   enumDefaults: Record<string, readonly string[]> = {},
): Omit<TDefaults, "simpleModeVisibleFields"> & {
   defaultSimpleMode: boolean;
   simpleModeVisibleFields: T[];
} => {
    if (value === undefined) {
        return { ...defaults, simpleModeVisibleFields: [...defaults.simpleModeVisibleFields] };
    }

    if (
        !isRecord(value) ||
        !hasOnlyKeys(value, [
            "defaultSimpleMode",
            "simpleModeVisibleFields",
            ...Object.keys(numericDefaults),
            ...Object.keys(enumDefaults),
        ]) ||
        typeof value.defaultSimpleMode !== "boolean"
    ) {
        throw new Error(`Invalid settings file: invalid ${settingName} settings.`);
    }

    const validatedSettings = {
        ...defaults,
        defaultSimpleMode: value.defaultSimpleMode,
        simpleModeVisibleFields: validateSimpleFields<T>(
            value.simpleModeVisibleFields,
            allowedFields,
            `${settingName}.simpleModeVisibleFields`,
        ),
    };
    for (const key of Object.keys(numericDefaults)) {
        const numericValue = validateDefaultItemValue(
            key,
            value[key],
            `Invalid settings file: ${settingName}`,
        );
        Object.assign(validatedSettings, { [key]: numericValue });
    }
    for (const [key, allowedValues] of Object.entries(enumDefaults)) {
        if (!(key in value)) continue;
        const selectedValue = value[key];
        if (
            typeof selectedValue !== "string" ||
            !allowedValues.some((allowedValue) => allowedValue === selectedValue)
        ) {
            throw new Error(`Invalid settings file: ${settingName}.${key} is invalid.`);
        }
        Object.assign(validatedSettings, { [key]: selectedValue });
    }

    return validatedSettings;
};

/** valida e normaliza um arquivo de configurações de qualquer versão suportada */
export const validateSettings = (value: unknown): AppSettings => {
    if (
        !isRecord(value) ||
        typeof value.version !== "number" ||
        !hasOnlyKeys(value, value.version >= 5 && value.version <= 9
            ? ["version", "general", "interface", ...(value.version >= 9 ? ["appearance"] : [])]
            : ["version", "interface"]) ||
        ![1, 2, 3, 4, 5, 6, 7, 8, 9].includes(value.version)
    ) {
        throw new Error("Invalid settings file: unsupported or missing version.");
    }
    const isLegacyVersion = value.version === 1;
    const hasItemValueDefaults = value.version >= 3;
    const hasTagVisibilityDefault = value.version >= 4;
    const generalSettings = value.version >= 5 ? value.general : undefined;
    if (
        value.version >= 5 &&
        (!isRecord(generalSettings) ||
            !hasOnlyKeys(generalSettings, ["automaticUpdates"]) ||
            typeof generalSettings.automaticUpdates !== "boolean")
    ) {
        throw new Error("Invalid settings file: invalid general settings.");
    }

    const appearanceSettings = value.version >= 9 ? value.appearance : undefined;
    if (
        value.version >= 9 &&
        (!isRecord(appearanceSettings) ||
            !hasOnlyKeys(appearanceSettings, ["colorScheme"]) ||
            !isAppColorScheme(appearanceSettings.colorScheme))
    ) {
        throw new Error("Invalid settings file: invalid appearance settings.");
    }

    const interfaceSettings = value.interface;
    if (
        !isRecord(interfaceSettings) ||
        !hasOnlyKeys(interfaceSettings, ["budgetTable", "itemForm"])
    ) {
        throw new Error("Invalid settings file: invalid interface settings.");
    }

    const budgetTable = interfaceSettings.budgetTable;
    if (
        !isRecord(budgetTable) ||
        !hasOnlyKeys(budgetTable, [
            "defaultSimpleMode",
            "defaultTagEditingEnabled",
            ...(value.version >= 7 ? ["defaultQuotationStatus"] : []),
            "simpleModeVisibleColumns",
        ]) ||
        typeof budgetTable.defaultSimpleMode !== "boolean" ||
        ("defaultTagEditingEnabled" in budgetTable &&
            typeof budgetTable.defaultTagEditingEnabled !== "boolean") ||
        (hasTagVisibilityDefault && typeof budgetTable.defaultTagEditingEnabled !== "boolean") ||
        (value.version >= 7 && !isQuotationStatus(budgetTable.defaultQuotationStatus))
    ) {
        throw new Error("Invalid settings file: invalid budget table settings.");
    }

    const itemForm = interfaceSettings.itemForm;
    if (
        itemForm !== undefined &&
        (!isRecord(itemForm) || !hasOnlyKeys(itemForm, ["itemReference", "itemValues"]))
    ) {
        throw new Error("Invalid settings file: invalid item form settings.");
    }

    const validatedSettings: AppSettings = {
        version: 9,
        general: {
            automaticUpdates: isRecord(generalSettings) &&
                typeof generalSettings.automaticUpdates === "boolean"
                ? generalSettings.automaticUpdates
                : DEFAULT_APP_SETTINGS.general.automaticUpdates,
        },
        appearance: {
            colorScheme: isRecord(appearanceSettings) &&
                isAppColorScheme(appearanceSettings.colorScheme)
                ? appearanceSettings.colorScheme
                : DEFAULT_APP_SETTINGS.appearance.colorScheme,
        },
        interface: {
            budgetTable: {
                defaultSimpleMode: budgetTable.defaultSimpleMode,
                defaultTagEditingEnabled: typeof budgetTable.defaultTagEditingEnabled === "boolean"
                    ? budgetTable.defaultTagEditingEnabled
                    : DEFAULT_APP_SETTINGS.interface.budgetTable.defaultTagEditingEnabled,
                defaultQuotationStatus: isQuotationStatus(budgetTable.defaultQuotationStatus)
                    ? budgetTable.defaultQuotationStatus
                    : DEFAULT_APP_SETTINGS.interface.budgetTable.defaultQuotationStatus,
                simpleModeVisibleColumns: validateColumns(budgetTable.simpleModeVisibleColumns),
            },
            itemForm: isLegacyVersion && itemForm === undefined
                ? {
                    itemReference: {
                        ...DEFAULT_APP_SETTINGS.interface.itemForm.itemReference,
                        simpleModeVisibleFields: [...defaultItemReferenceSimpleFields],
                    },
                    itemValues: {
                        ...DEFAULT_APP_SETTINGS.interface.itemForm.itemValues,
                        simpleModeVisibleFields: [...defaultItemValuesSimpleFields],
                    },
                }
                : {
                    itemReference: validateSimpleFormSettings<
                        ItemReferenceVisibleField,
                        typeof DEFAULT_APP_SETTINGS.interface.itemForm.itemReference
                    >(
                        isRecord(itemForm) ? itemForm.itemReference : undefined,
                        isLegacyVersion ? legacyItemReferenceSimpleFields : itemReferenceSimpleFields,
                        "itemReference",
                        isLegacyVersion
                            ? { defaultSimpleMode: false, simpleModeVisibleFields: [] }
                            : DEFAULT_APP_SETTINGS.interface.itemForm.itemReference,
                    ),
                    itemValues: validateSimpleFormSettings<
                        ItemValuesVisibleField,
                        typeof DEFAULT_APP_SETTINGS.interface.itemForm.itemValues
                    >(
                        isRecord(itemForm) ? itemForm.itemValues : undefined,
                        isLegacyVersion ? legacyItemValuesSimpleFields : itemValuesSimpleFields,
                        "itemValues",
                        isLegacyVersion
                            ? {
                                defaultSimpleMode: false,
                                simpleModeVisibleFields: [],
                                ...defaultItemValueDefaults,
                                defaultBoardingMode: "calendarDays",
                            }
                            : DEFAULT_APP_SETTINGS.interface.itemForm.itemValues,
                        hasItemValueDefaults ? defaultItemValueDefaults : {},
                        defaultItemValueModeOptions,
                    ),
                },
            },
    };

    return migrateSettings(validatedSettings, value.version);
};
