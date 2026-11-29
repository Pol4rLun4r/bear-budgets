const calculationSummaryFields: ItemValuesVisibleField[] = [
    "totalWithoutTaxes",
    "markupValue",
    "ipiValue",
    "stValue",
    "discount",
    "totalWithIPIandST",
    "totalWithAll",
    "finalUnitValue",
];

const calculationDetailFields: ItemValuesVisibleField[] = [
    "ipiValue",
    "stValue",
    "totalWithIPIandST",
    "markupValue",
    "extraValue",
    "purchaseShipping",
    "customerShipping",
    "discount",
];

// indica se o resumo do cálculo deve aparecer, conforme o modo simples e os campos visíveis
const hasVisibleCalculationSummary = (
    simpleMode: boolean,
    visibleFields: readonly ItemValuesVisibleField[],
) => {
    if (!simpleMode) return true;

    const visible = new Set(visibleFields);

    return (
        calculationSummaryFields.some((field) => visible.has(field)) ||
        visible.has("customerShipping") ||
        (visible.has("boarding") && visible.has("delivery"))
    );
};

export const hasVisibleCalculationDetails = (
    simpleMode: boolean,
    visibleFields: readonly ItemValuesVisibleField[],
) =>
    !simpleMode ||
    calculationDetailFields.some((field) => visibleFields.includes(field)) ||
    (visibleFields.includes("boarding") && visibleFields.includes("delivery"));

export default hasVisibleCalculationSummary;
