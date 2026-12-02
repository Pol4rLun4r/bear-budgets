import { getQuotationStatusOption, quotationStatusOptions } from "@/features/budget/quotationStatus";

export interface QuotationDashboardStatus {
    value: QuotationStatus;
    label: string;
    color: string;
    count: number;
    totalValue: number;
}

export interface QuotationDashboardMonth {
    month: string;
    label: string;
    quotationCount: number;
    totalValue: number;
}

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    timeZone: "UTC",
});

export const getQuotationDashboardMonths = (
    quotations: Pick<Quotation, "created_at" | "total_value">[],
): QuotationDashboardMonth[] => {
    const months = new Map<string, QuotationDashboardMonth>();

    quotations.forEach(({ created_at, total_value }) => {
        const match = created_at?.match(/^(\d{4})-(\d{2})-\d{2} \d{2}:\d{2}:\d{2}$/);
        if (!match) return;

        const [, year, month] = match;
        const key = `${year}-${month}`;
        const monthData = months.get(key) ?? {
            month: key,
            label: monthFormatter.format(new Date(Date.UTC(Number(year), Number(month) - 1, 1))),
            quotationCount: 0,
            totalValue: 0,
        };

        monthData.quotationCount += 1;
        monthData.totalValue += total_value;
        months.set(key, monthData);
    });

    return [...months.values()].sort((first, second) => first.month.localeCompare(second.month));
};

export const getQuotationDashboardMetrics = (
    quotations: Pick<Quotation, "status" | "total_value">[],
    aliases: QuotationStatusAliases = {},
) => {
    const statuses: QuotationDashboardStatus[] = Object.values(quotationStatusOptions).map(
        ({ value, color }) => {
            const matchingQuotations = quotations.filter(
                (quotation) => (quotation.status ?? 0) === value,
            );

            return {
                value,
                label: getQuotationStatusOption(value, aliases).label,
                color: `${color}.6`,
                count: matchingQuotations.length,
                totalValue: matchingQuotations.reduce(
                    (total, quotation) => total + quotation.total_value,
                    0,
                ),
            };
        },
    );

    return {
        quotationCount: quotations.length,
        totalValue: quotations.reduce((total, quotation) => total + quotation.total_value, 0),
        statuses,
    };
};
