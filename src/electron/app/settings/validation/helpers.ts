/** reúne tipos permitidos e validações compartilhadas pelas entradas de configurações */

/** colunas que podem ser exibidas na tabela de orçamento */
export const budgetTableColumns = new Set<string>([
    "description",
    "internalCode",
    "unitPrice",
    "quantity",
    "totalWithAdditions",
    "shippingAndDelivery",
    "markupPercentage",
    "totalWithoutAdditions",
    "unitPriceWithoutAdditions",
    "unitMarkup",
    "totalMarkup",
    "st",
    "ipiPercentage",
    "ipiValue",
    "purchaseShipping",
    "extraValue",
    "totalWithIpiAndSt",
]);

/** campos de referência de item aceitos nas configurações atuais */
export const itemReferenceSimpleFields = new Set<string>([
    "internalCode",
    "manufacturerCode",
    "ncm",
    "notes",
    "links",
]);

/** campos de valores de item aceitos nas configurações atuais */
export const itemValuesSimpleFields = new Set<string>([
    "historyPrice",
    "ipi",
    "st",
    "extraValue",
    "discount",
    "boarding",
    "delivery",
    "purchaseShipping",
    "totalWithoutTaxes",
    "markupValue",
    "ipiValue",
    "stValue",
    "totalWithIPIandST",
    "totalWithAll",
    "finalUnitValue",
]);

/** campos de referência aceitos pelo formato legado da versão 1 */
export const legacyItemReferenceSimpleFields = new Set<string>([
    "manufacturerCode",
    "ncm",
    "notes",
    "links",
]);

/** campos de valores aceitos pelo formato legado da versão 1 */
export const legacyItemValuesSimpleFields = new Set<string>(["ipi", "st", "extraValue"]);

/** confere se o valor corresponde a um modo de entrada de prazo permitido */
export const isBoardingInputMode = (value: unknown): value is BoardingInputMode =>
    value === "calendarDays" || value === "businessDays" || value === "date";

/** confere se o valor corresponde a um status de orçamento conhecido */
export const isQuotationStatus = (value: unknown): value is QuotationStatus =>
    value === 0 || value === 1 || value === 2 || value === 3;

/** confere se o valor corresponde a um esquema de cores suportado */
export const isAppColorScheme = (value: unknown): value is AppColorScheme =>
    value === "auto" || value === "light" || value === "dark";

/** verifica se o valor é um objeto simples, adequado para validação de dados externos */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** verifica se um objeto contém somente as chaves permitidas */
export const hasOnlyKeys = (value: Record<string, unknown>, keys: string[]): boolean =>
    Object.keys(value).every((key) => keys.includes(key));

/** confere se o valor pertence à lista de colunas permitidas */
const isBudgetTableColumn = (value: unknown): value is BudgetTableColumn =>
    typeof value === "string" && budgetTableColumns.has(value);

/** valida uma lista de colunas e rejeita valores desconhecidos ou repetidos */
export const validateColumns = (value: unknown): BudgetTableColumn[] => {
    if (!Array.isArray(value) || !value.every(isBudgetTableColumn)) {
        throw new Error("Invalid settings: simpleModeVisibleColumns contains an unsupported column.");
    }

    if (new Set(value).size !== value.length) {
        throw new Error("Invalid settings: simpleModeVisibleColumns cannot contain duplicates.");
    }

    return [...value];
};

/** valida uma lista de campos permitidos e rejeita entradas repetidas */
export const validateSimpleFields = <T extends string>(
    value: unknown,
    allowedFields: Set<string>,
    settingName: string,
): T[] => {
    if (
        !Array.isArray(value) ||
        !value.every((field) => typeof field === "string" && allowedFields.has(field))
    ) {
        throw new Error(`Invalid settings: ${settingName} contains an unsupported field.`);
    }

    if (new Set(value).size !== value.length) {
        throw new Error(`Invalid settings: ${settingName} cannot contain duplicates.`);
    }

    return [...value] as T[];
};

/** valida os limites numéricos dos valores padrão associados ao formulário de item */
export const validateDefaultItemValue = (
    key: string,
    value: unknown,
    settingName: string,
): number => {
    const isMarkup = key === "defaultMarkup";
    if (
        typeof value !== "number" ||
        !Number.isSafeInteger(value) ||
        value < 0 ||
        (isMarkup && value > 1000)
    ) {
        throw new Error(`${settingName}.${key} is invalid.`);
    }

    return value;
};
