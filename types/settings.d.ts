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

/** posição do cabeçalho da tela de criação de orçamento */
type BudgetHeaderPosition = "top" | "bottom";

/** posição do botão de customização no cabeçalho de criação de orçamento */
type BudgetCustomizationPosition = "right" | "beforeTitle" | "afterId";

/** identificadores dos cards de resumo do orçamento */
type BudgetSummaryCardId =
    | "totalComplete"
    | "totalCost"
    | "margin"
    | "taxes"
    | "discount"
    | "marginAfterDiscount";

/** posição do botão de anexos na tela de criação de orçamento */
type BudgetAttachmentsPosition = "itemActions" | "quotationFreight" | "saveButtons";

/** configurações completas do aplicativo, com todos os valores definidos. */
type AppSettings = {
    version: 25;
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
        budgetHeaderPosition: BudgetHeaderPosition;
        budgetCustomizationPosition: BudgetCustomizationPosition;
        budgetAttachmentsPosition: BudgetAttachmentsPosition;
        budgetSummaryOrder: BudgetSummaryCardId[];
        showCreateOrderButton: boolean;
        showBudgetHeaderTitle: boolean;
        showBudgetHeaderDescription: boolean;
        showCopiedFieldFeedback: boolean;
        budgetHeaderCustomizationIconOnly: boolean;
        budgetHeaderSaveContinueIconOnly: boolean;
        budgetHeaderSavePrimaryIconOnly: boolean;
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
                defaultPurchaseShippingBeforeMarkup: boolean;
                defaultCustomerShippingBeforeMarkup: boolean;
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
        budgetHeaderPosition?: BudgetHeaderPosition;
        budgetCustomizationPosition?: BudgetCustomizationPosition;
        budgetAttachmentsPosition?: BudgetAttachmentsPosition;
        budgetSummaryOrder?: BudgetSummaryCardId[];
        showCreateOrderButton?: boolean;
        showBudgetHeaderTitle?: boolean;
        showBudgetHeaderDescription?: boolean;
        showCopiedFieldFeedback?: boolean;
        budgetHeaderCustomizationIconOnly?: boolean;
        budgetHeaderSaveContinueIconOnly?: boolean;
        budgetHeaderSavePrimaryIconOnly?: boolean;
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
                defaultPurchaseShippingBeforeMarkup?: boolean;
                defaultCustomerShippingBeforeMarkup?: boolean;
            };
        };
    };
};
