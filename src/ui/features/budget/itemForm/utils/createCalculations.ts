// icons
import {
    IconCoins,
    IconCurrencyReal,
    IconPercentage,
    IconReceipt,
    IconReceiptTax,
    IconTag,
    IconTrendingUp,
    IconTruckDelivery,
} from "@tabler/icons-react";

// utils
import calcAddItem from "../../../../utils/calcAddItem";

type CalculationIcon =
    | typeof IconCoins
    | typeof IconCurrencyReal
    | typeof IconPercentage
    | typeof IconReceipt
    | typeof IconReceiptTax
    | typeof IconTag
    | typeof IconTrendingUp
    | typeof IconTruckDelivery;

type CalculationAccent = "discount" | "final" | "margin" | "marginAfterDiscount";

export interface Calculation {
    label: string;
    explanation: string;
    value: string;
    copyValue: number;
    percentageValue?: string;
    icon: CalculationIcon;
    primary: boolean;
    visible: boolean;
    highlight?: boolean;
    accent?: CalculationAccent;
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

const percentageFormatter = new Intl.NumberFormat("pt-BR", {
    style: "percent",
    maximumFractionDigits: 0,
});

const formatCurrency = (value: number) =>
    Number.isFinite(value) ? currencyFormatter.format(value) : "—";

interface CreateCalculationsOptions {
    itemValues: Partial<ItemValues>;
    switchStMode: boolean;
    isVisible: (field: ItemValuesVisibleField) => boolean;
}

export const createCalculations = ({
    itemValues,
    switchStMode,
    isVisible,
}: CreateCalculationsOptions): Calculation[] => {
    const {
        totalWithoutTaxes,
        ipiValue,
        stValue,
        totalWithIPIandST,
        markupBase,
        markupValue,
        totalAfterMarkup,
        totalExtrasAndShipping,
        customerShipping,
        discountValue,
        totalBeforeDiscount,
        totalWithAll,
        finalUnitValue,
    } = calcAddItem({ ...itemValues, switchStMode });

    const hasIPI = (itemValues.ipi ?? 0) > 0;
    const hasST = (itemValues.st ?? 0) > 0;
    const hasExtraValue = (itemValues.extra_value ?? 0) > 0;
    const hasPurchaseShipping = (itemValues.purchase_shipping ?? 0) > 0;
    const hasCustomerShipping = (itemValues.customer_shipping ?? 0) > 0;
    const hasDiscount = (itemValues.discount_value ?? 0) > 0;
    const marginAfterDiscount =
        Math.round((markupValue - discountValue + Number.EPSILON) * 100) / 100;
    const marginAfterDiscountPercentage = markupBase > 0
        ? marginAfterDiscount / markupBase
        : 0;
    const purchaseShippingBeforeMarkup =
        itemValues.purchase_shipping_before_markup ?? false;
    const customerShippingBeforeMarkup =
        itemValues.customer_shipping_before_markup ?? false;
    const marginBaseComponents = ["total com impostos"];
    if (purchaseShippingBeforeMarkup) marginBaseComponents.push("frete de compra");
    if (customerShippingBeforeMarkup) marginBaseComponents.push("frete de envio");
    const postMarkupComponents = [
        hasExtraValue ? "valor extra" : undefined,
        hasPurchaseShipping && !purchaseShippingBeforeMarkup ? "frete de compra" : undefined,
        hasCustomerShipping && !customerShippingBeforeMarkup ? "frete de envio" : undefined,
    ].filter((component): component is string => component !== undefined);
    const includedFreights = [
        purchaseShippingBeforeMarkup ? "frete de compra" : undefined,
        customerShippingBeforeMarkup ? "frete de envio" : undefined,
    ].filter((freight): freight is string => freight !== undefined);

    return [
        {
            label: "Total sem impostos",
            explanation: "Quantidade multiplicada pelo preço unitário. É a base dos impostos; fretes de compra ou envio podem ser somados após os impostos para compor a base da margem.",
            value: formatCurrency(totalWithoutTaxes),
            copyValue: totalWithoutTaxes,
            icon: IconReceipt,
            primary: true,
            visible: isVisible("totalWithoutTaxes"),
        },
        ...(hasIPI
            ? [{
                label: "Acréscimo de IPI",
                explanation: "Percentual de IPI aplicado sobre o valor-base (quantidade × preço unitário).",
                value: `+ ${formatCurrency(ipiValue)}`,
                copyValue: ipiValue,
                icon: IconPercentage,
                primary: false,
                visible: isVisible("ipiValue"),
            }]
            : []),
        ...(hasST
            ? [{
                label: "Acréscimo de ST",
                explanation: switchStMode
                    ? "Percentual de ST aplicado sobre o subtotal com IPI."
                    : "Valor fixo de ST informado, somado ao subtotal com IPI.",
                value: `+ ${formatCurrency(stValue)}`,
                copyValue: stValue,
                icon: IconReceiptTax,
                primary: false,
                visible: isVisible("stValue"),
            }]
            : []),
        {
            label: "Total com impostos",
            explanation: "Total sem impostos somado ao IPI e à ST. Os fretes de compra e de envio podem ser incluídos na base da margem logo após este subtotal.",
            value: formatCurrency(totalWithIPIandST),
            copyValue: totalWithIPIandST,
            icon: IconReceiptTax,
            primary: true,
            visible: isVisible("totalWithIPIandST"),
        },
        ...(purchaseShippingBeforeMarkup && hasPurchaseShipping
            ? [{
                label: "Frete de compra antes da margem",
                explanation: "Frete de compra somado após os impostos e incluído na base sobre a qual a margem será calculada.",
                value: `+ ${formatCurrency(itemValues.purchase_shipping ?? 0)}`,
                copyValue: itemValues.purchase_shipping ?? 0,
                icon: IconTruckDelivery,
                primary: false,
                visible: isVisible("purchaseShipping"),
            }]
            : []),
        ...(customerShippingBeforeMarkup && hasCustomerShipping
            ? [{
                label: "Frete de envio antes da margem",
                explanation: "Frete de envio cobrado do cliente incluído na base sobre a qual a margem será calculada.",
                value: `+ ${formatCurrency(itemValues.customer_shipping ?? 0)}`,
                copyValue: itemValues.customer_shipping ?? 0,
                icon: IconTruckDelivery,
                primary: false,
                visible: isVisible("customerShipping"),
            }]
            : []),
        {
            label: "Valor da margem",
            explanation: `Valor em reais acrescentado pela margem, calculada sobre o ${marginBaseComponents.join(" mais o ")}.`,
            value: `+ ${formatCurrency(markupValue)}`,
            copyValue: markupValue,
            icon: IconPercentage,
            accent: "margin" as const,
            highlight: true,
            primary: false,
            visible: isVisible("markupValue"),
        },
        {
            label: "Total com margem",
            explanation: `Total com impostos e margem${includedFreights.length
                ? `, considerando ${includedFreights.join(" e ")} na base`
                : ""}. Ainda não inclui ${postMarkupComponents.length
                    ? `os elementos adicionados após a margem: ${postMarkupComponents.join(", ")}`
                    : "valores extras ou fretes após a margem"}, nem desconto.`,
            value: formatCurrency(totalAfterMarkup),
            copyValue: totalAfterMarkup,
            icon: IconTrendingUp,
            accent: "margin" as const,
            highlight: true,
            primary: true,
            visible: isVisible("markupValue"),
        },
        ...((hasExtraValue
            || (hasPurchaseShipping && !purchaseShippingBeforeMarkup)
            || (hasCustomerShipping && !customerShippingBeforeMarkup))
            ? [{
                label: "Valor extra + Fretes",
                explanation: `Soma dos elementos adicionados após a margem: ${postMarkupComponents.join(", ")}.${includedFreights.length
                    ? ` O ${includedFreights.join(" e o ")} já compõe${includedFreights.length > 1 ? "m" : ""} a base da margem.`
                    : ""}`,
                value: `+ ${formatCurrency(totalExtrasAndShipping + (customerShippingBeforeMarkup ? 0 : customerShipping))}`,
                copyValue: totalExtrasAndShipping + (customerShippingBeforeMarkup ? 0 : customerShipping),
                icon: IconTruckDelivery,
                primary: false,
                visible: isVisible("extraValue")
                    || isVisible("purchaseShipping")
                    || isVisible("customerShipping"),
            }]
            : []),
        ...(hasDiscount
            ? [
                {
                    label: "Desconto",
                    explanation: itemValues.discount_type === "percentage"
                        ? "Percentual aplicado sobre o total com impostos, margem, valores extras e fretes. O desconto não ultrapassa esse total."
                        : "Valor em reais subtraído do total com impostos, margem, valores extras e fretes, sem permitir um total negativo.",
                    value: `− ${formatCurrency(discountValue)}`,
                    copyValue: discountValue,
                    icon: IconTag,
                    highlight: true,
                    accent: "discount" as const,
                    primary: false,
                    visible: true,
                },
                {
                    label: "Margem c/ desconto",
                    explanation: "À esquerda, o valor em reais da margem que sobra após subtrair o desconto da margem original. À direita, esse saldo como percentual da base sobre a qual a margem foi calculada.",
                    value: formatCurrency(marginAfterDiscount),
                    copyValue: marginAfterDiscount,
                    percentageValue: percentageFormatter.format(marginAfterDiscountPercentage),
                    icon: IconTrendingUp,
                    accent: "marginAfterDiscount" as const,
                    primary: false,
                    visible: true,
                },
            ]
            : []),
        {
            label: "Total sem desconto",
            explanation: "Total completo do cálculo, com impostos, margem, valores extras e fretes, antes de aplicar o desconto.",
            value: formatCurrency(totalBeforeDiscount),
            copyValue: totalBeforeDiscount,
            icon: IconCoins,
            primary: true,
            visible: true,
        },
        {
            label: "Total completo",
            explanation: "Total com impostos, margem, valores extras e fretes, menos o desconto aplicado.",
            value: formatCurrency(totalWithAll),
            copyValue: totalWithAll,
            icon: IconCoins,
            primary: true,
            visible: isVisible("totalWithAll"),
        },
        {
            label: "Valor unitário final",
            explanation: "Total completo dividido pela quantidade do item.",
            value: formatCurrency(finalUnitValue),
            copyValue: finalUnitValue,
            icon: IconCurrencyReal,
            accent: "final" as const,
            highlight: true,
            primary: true,
            visible: isVisible("finalUnitValue"),
        },
    ];
};
