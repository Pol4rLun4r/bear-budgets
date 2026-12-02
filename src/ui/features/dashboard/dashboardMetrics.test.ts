import { describe, expect, it } from "vitest";

import {
    getQuotationDashboardMetrics,
    getQuotationDashboardMonths,
} from "./dashboardMetrics";

describe("getQuotationDashboardMetrics", () => {
    it("groups quotation counts and totals by status, applying status aliases", () => {
        const metrics = getQuotationDashboardMetrics(
            [
                { status: 1, total_value: 100 },
                { status: 1, total_value: 25.5 },
                { status: undefined, total_value: 50 },
                { status: 4, total_value: 0 },
            ],
            { 1: "Aprovados" },
        );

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
    });

    it("returns empty status totals when there are no quotations", () => {
        const metrics = getQuotationDashboardMetrics([]);

        expect(metrics.quotationCount).toBe(0);
        expect(metrics.totalValue).toBe(0);
        expect(metrics.statuses.every(({ count, totalValue }) =>
            count === 0 && totalValue === 0,
        )).toBe(true);
    });

    it("aggregates real quotation totals by creation month", () => {
        expect(getQuotationDashboardMonths([
            { created_at: "2026-03-20 12:00:00", total_value: 100 },
            { created_at: "2026-01-03 09:00:00", total_value: 25.5 },
            { created_at: "2026-03-25 16:00:00", total_value: 50 },
            { created_at: undefined, total_value: 1000 },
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
    });
});
