import { describe, expect, it } from "vitest";

import {
    getQuotationDashboardDays,
    getQuotationDashboardMetrics,
    getQuotationDashboardMonths,
} from "./dashboardMetrics";

describe("getQuotationDashboardMetrics", () => {
    it("groups database aggregates by status and applies status aliases", () => {
        const metrics = getQuotationDashboardMetrics({
            quotationCount: 4,
            totalValue: 175.5,
            statuses: [
                { status: 0, quotationCount: 1, totalValue: 50 },
                { status: 1, quotationCount: 2, totalValue: 125.5 },
                { status: 4, quotationCount: 1, totalValue: 0 },
            ],
            months: [],
            daily: [],
        }, { 1: "Aprovados" });

        expect(metrics.quotationCount).toBe(4);
        expect(metrics.totalValue).toBe(175.5);
        expect(metrics.statuses).toHaveLength(6);
        expect(metrics.statuses.find(({ value }) => value === 0)).toMatchObject({
            label: "Neutro",
            count: 1,
            totalValue: 50,
            color: "gray.6",
        });
        expect(metrics.statuses.find(({ value }) => value === 1)).toMatchObject({
            label: "Aprovados",
            count: 2,
            totalValue: 125.5,
            color: "green.6",
        });
        expect(metrics.statuses.find(({ value }) => value === 5)).toMatchObject({
            count: 0,
            totalValue: 0,
        });
    });

    it("returns empty aggregates when the endpoint has not returned data", () => {
        const metrics = getQuotationDashboardMetrics(undefined);

        expect(metrics.quotationCount).toBe(0);
        expect(metrics.totalValue).toBe(0);
        expect(metrics.statuses.every(({ count, totalValue }) =>
            count === 0 && totalValue === 0,
        )).toBe(true);
    });

    it("formats monthly and daily series without changing their aggregate values", () => {
        expect(getQuotationDashboardMonths([
            { month: "2026-01", quotationCount: 1, totalValue: 25.5 },
            { month: "2026-03", quotationCount: 2, totalValue: 150 },
        ])).toEqual([
            {
                month: "2026-01",
                label: "jan.",
                quotationCount: 1,
                totalValue: 25.5,
            },
            {
                month: "2026-03",
                label: "mar.",
                quotationCount: 2,
                totalValue: 150,
            },
        ]);
        expect(getQuotationDashboardDays([
            { date: "2026-03-01", quotationCount: 5, totalValue: 40 },
            { date: "2026-03-02", quotationCount: 0, totalValue: 0 },
        ])).toEqual([
            { date: "2026-03-01", label: "01/03", quotationCount: 5, totalValue: 40 },
            { date: "2026-03-02", label: "02/03", quotationCount: 0, totalValue: 0 },
        ]);
    });
});
