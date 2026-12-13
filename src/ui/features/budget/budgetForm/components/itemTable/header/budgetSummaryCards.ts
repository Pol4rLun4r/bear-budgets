import {
    IconCoins,
    IconPercentage,
    IconReceiptTax,
    IconShoppingBag,
    IconTag,
    IconTrendingUp,
} from "@tabler/icons-react";

type SummaryIcon =
    | typeof IconCoins
    | typeof IconPercentage
    | typeof IconReceiptTax
    | typeof IconShoppingBag
    | typeof IconTag
    | typeof IconTrendingUp;

interface BudgetSummaryValues {
    totalBudget: number;
    totalCost: number;
    totalMarkup: number;
    totalWithTaxes: number;
    totalDiscounts: number;
    totalMarginAfterDiscount: number;
    showMargin: boolean;
    showTaxes: boolean;
    showDiscount: boolean;
    showMarginAfterDiscount: boolean;
}

export interface BudgetSummaryCardData {
    id: BudgetSummaryCardId;
    label: string;
    explanation: string;
    value: number;
    icon: SummaryIcon;
    visible: boolean;
    prefix?: string;
    highlight?: boolean;
    accent?: "cost" | "discount" | "margin" | "marginAfterDiscount";
}

export const createBudgetSummaryCards = ({
    totalBudget,
    totalCost,
    totalMarkup,
    totalWithTaxes,
    totalDiscounts,
    totalMarginAfterDiscount,
    showMargin,
    showTaxes,
    showDiscount,
    showMarginAfterDiscount,
}: BudgetSummaryValues): BudgetSummaryCardData[] => [
    {
        id: "totalComplete",
        label: "Total completo",
        explanation: "Soma do total completo de cada item, mais o frete do orçamento. Em cada item, os fretes de compra e de envio podem ser somados antes ou depois da margem; quando configurados antes, entram na base da margem após os impostos.",
        value: totalBudget,
        icon: IconCoins,
        visible: true,
        highlight: true,
    },
    {
        id: "totalCost",
        label: "Total de custo",
        explanation: "Soma da quantidade multiplicada pelo preço unitário de cada item, mais o frete de compra de cada item. Não inclui impostos, margem, valores extras, frete de envio cobrado do cliente, frete do orçamento ou descontos.",
        value: totalCost,
        icon: IconShoppingBag,
        visible: Math.round(totalBudget * 100) !== Math.round(totalCost * 100),
        accent: "cost",
    },
    {
        id: "margin",
        label: "Valor da margem",
        explanation: "Soma dos valores acrescentados pela margem em cada item. A base considera, além do total com impostos, os fretes de compra e/ou de envio configurados antes da margem; os configurados depois não recebem margem.",
        value: totalMarkup,
        icon: IconPercentage,
        visible: showMargin,
        prefix: "+",
        highlight: true,
        accent: "margin",
    },
    {
        id: "taxes",
        label: "Total com impostos",
        explanation: "Soma do total sem impostos com IPI e ST de cada item. Os fretes não compõem os impostos: após IPI e ST, cada um pode entrar na base da margem ou ser somado depois dela, conforme a opção do item.",
        value: totalWithTaxes,
        icon: IconReceiptTax,
        visible: showTaxes,
    },
    {
        id: "discount",
        label: "Total de descontos",
        explanation: "Soma dos descontos aplicados a todos os itens do orçamento.",
        value: totalDiscounts,
        icon: IconTag,
        visible: showDiscount,
        accent: "discount",
    },
    {
        id: "marginAfterDiscount",
        label: "Margem c/ desconto",
        explanation: "Soma da margem de cada item após subtrair o desconto aplicado. A base utilizada pode incluir os fretes de compra e/ou de envio configurados antes da margem em cada item.",
        value: totalMarginAfterDiscount,
        icon: IconTrendingUp,
        visible: showMarginAfterDiscount,
        accent: "marginAfterDiscount",
    },
];
