// tipos das configurações e preferências do aplicativo

/** colunas da tabela de orçamento */
type BudgetTableColumn =
    | "description"
    | "brand"
    | "internalCode"
    | "unitPrice"
    | "quantity"
    | "totalWithAdditions"
    | "shippingAndDelivery"
    | "markupPercentage"
    | "totalWithoutAdditions"
    | "unitPriceWithoutAdditions"
    | "unitMarkup"
    | "totalMarkup"
    | "st"
    | "ipiPercentage"
    | "ipiValue"
    | "purchaseShipping"
    | "customerShipping"
    | "extraValue"
    | "totalWithIpiAndSt";

/** campos visíveis no formulário de referência do item */
type ItemReferenceVisibleField =
    | "internalCode"
    | "manufacturerCode"
    | "ncm"
    | "notes"
    | "links";

/** campos visíveis no formulário de valores do item */
type ItemValuesVisibleField =
    | "historyPrice"
    | "ipi"
    | "st"
    | "extraValue"
    | "discount"
    | "boarding"
    | "delivery"
    | "purchaseShipping"
    | "customerShipping"
    | "totalWithoutTaxes"
    | "markupValue"
    | "ipiValue"
    | "stValue"
    | "totalWithIPIandST"
    | "totalWithAll"
    | "finalUnitValue";

/** modos de entrada para o campo de embarque */
type BoardingInputMode = "calendarDays" | "businessDays" | "date";

/** esquema de cores do aplicativo */
type AppColorScheme = "auto" | "light" | "dark";

/** configurações completas do aplicativo, com todos os valores definidos. */
type AppSettings = {
    version: 18;
    sans: boolean;
    updatePending: boolean;
    general: {
        automaticUpdates: boolean;
        autoOpenNews: boolean;
        previewFeaturesEnabled: boolean;
    };
    appearance: {
        colorScheme: AppColorScheme;
        showSidebarItemNames: boolean;
    };
    interface: {
        autoScale: boolean;
        scalePercent: number;
        budgetTable: {
            defaultSimpleMode: boolean;
            defaultTagEditingEnabled: boolean;
            defaultQuotationStatus: QuotationStatus;
            simpleModeVisibleColumns: BudgetTableColumn[];
        };
        itemForm: {
            itemReference: {
                defaultSimpleMode: boolean;
                simpleModeVisibleFields: ItemReferenceVisibleField[];
                cleanInternalCodeOnInput: boolean;
            };
            itemValues: {
                defaultSimpleMode: boolean;
                simpleModeVisibleFields: ItemValuesVisibleField[];
                defaultMarkup: number;
                defaultBoarding: number;
                defaultBoardingMode: BoardingInputMode;
                defaultDelivery: number;
            };
        };
    };
};

/** atualização parcial das configurações; somente os campos informados são alterados. */
type AppSettingsUpdate = {
    general?: {
        automaticUpdates?: boolean;
        autoOpenNews?: boolean;
        previewFeaturesEnabled?: boolean;
    };
    appearance?: {
        colorScheme?: AppColorScheme;
        showSidebarItemNames?: boolean;
    };
    interface?: {
        autoScale?: boolean;
        scalePercent?: number;
        budgetTable?: {
            defaultSimpleMode?: boolean;
            defaultTagEditingEnabled?: boolean;
            defaultQuotationStatus?: QuotationStatus;
            simpleModeVisibleColumns?: BudgetTableColumn[];
        };
        itemForm?: {
            itemReference?: {
                defaultSimpleMode?: boolean;
                simpleModeVisibleFields?: ItemReferenceVisibleField[];
                cleanInternalCodeOnInput?: boolean;
            };
            itemValues?: {
                defaultSimpleMode?: boolean;
                simpleModeVisibleFields?: ItemValuesVisibleField[];
                defaultMarkup?: number;
                defaultBoarding?: number;
                defaultBoardingMode?: BoardingInputMode;
                defaultDelivery?: number;
            };
        };
    };
};
