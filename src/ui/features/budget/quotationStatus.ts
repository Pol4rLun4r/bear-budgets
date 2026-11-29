interface QuotationStatusOption {
    value: QuotationStatus;
    label: string;
    color: "gray" | "green" | "yellow" | "red" | "blue" | "violet";
}

export const quotationStatusOptions: Record<QuotationStatus, QuotationStatusOption> = {
    0: { value: 0, label: "Neutro", color: "gray" },
    1: { value: 1, label: "Verde", color: "green" },
    2: { value: 2, label: "Amarelo", color: "yellow" },
    3: { value: 3, label: "Vermelho", color: "red" },
    4: { value: 4, label: "Azul", color: "blue" },
    5: { value: 5, label: "Violeta", color: "violet" },
};

export const getQuotationStatusOption = (
    status?: QuotationStatus,
    aliases: QuotationStatusAliases = {},
) => {
    const option = quotationStatusOptions[status ?? 0];
    return {
        ...option,
        label: aliases[option.value] ?? option.label,
    };
};
