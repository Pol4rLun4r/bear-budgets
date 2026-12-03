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

export interface QuotationDashboardDay {
    date: string;
    label: string;
    quotationCount: number;
    totalValue: number;
}

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    timeZone: "UTC",
});

const dayFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "UTC",
});

export const getQuotationDashboardMetrics = (
    dashboard: QuotationDashboardData | undefined,
    aliases: QuotationStatusAliases = {},
) => {
    const statuses: QuotationDashboardStatus[] = Object.values(quotationStatusOptions).map(
        ({ value, color }) => {
            const matchingStatus = dashboard?.statuses.find(
                (status) => status.status === value,
            );

            return {
                value,
                label: getQuotationStatusOption(value, aliases).label,
                color: `${color}.6`,
                count: matchingStatus?.quotationCount ?? 0,
                totalValue: matchingStatus?.totalValue ?? 0,
            };
        },
    );

    return {
        quotationCount: dashboard?.quotationCount ?? 0,
        totalValue: dashboard?.totalValue ?? 0,
        statuses,
    };
};

export const getQuotationDashboardMonths = (
    months: QuotationDashboardData["months"] = [],
): QuotationDashboardMonth[] => months.map(({ month, quotationCount, totalValue }) => {
    const [year, monthNumber] = month.split("-").map(Number);
    return {
        month,
        label: monthFormatter.format(new Date(Date.UTC(year, monthNumber - 1, 1))),
        quotationCount,
        totalValue,
    };
});

export const getQuotationDashboardDays = (
    days: QuotationDashboardData["daily"] = [],
): QuotationDashboardDay[] => days.map(({ date, quotationCount, totalValue }) => {
    const [year, month, day] = date.split("-").map(Number);
    return {
        date,
        label: dayFormatter.format(new Date(Date.UTC(year, month - 1, day))),
        quotationCount,
        totalValue,
    };
});
