import { describe, expect, it } from "vitest";

import { formatSqliteDateTime } from "@/utils/formatSqliteDateTime";

import { createBrowserPreviewApi } from "./browserApi";

describe("createBrowserPreviewApi", () => {
    it("provides dashboard examples with valid SQLite dates and status filters", async () => {
        const api = createBrowserPreviewApi();
        const nextQuotationId = await api.quotation.getNextId();
        const dashboardMetrics = await api.quotation.getDashboardMetrics("2026-08");
        const allQuotations = await api.quotation.getAllSummary({});
        const approvedQuotations = await api.quotation.getAllSummary({ status: 1 });

        expect(dashboardMetrics).toMatchObject({ success: true });
        expect(nextQuotationId).toEqual({ success: true, data: 1006 });
        expect(allQuotations).toMatchObject({ success: true });
        expect(approvedQuotations).toMatchObject({ success: true });
        if (!dashboardMetrics.success || !allQuotations.success || !approvedQuotations.success) return;

        expect(dashboardMetrics.data.quotationCount).toBe(5);
        expect(dashboardMetrics.data.statuses.find(({ status }) => status === 1)?.quotationCount).toBe(1);
        expect(dashboardMetrics.data.daily).toHaveLength(31);
        expect(dashboardMetrics.data.daily.find(({ date }) =>
            date === "2026-08-20",
        )?.quotationCount).toBe(1);
        expect(allQuotations.data).toHaveLength(5);
        expect(approvedQuotations.data).toHaveLength(1);
        expect(approvedQuotations.data?.[0].status).toBe(1);
        allQuotations.data?.forEach((quotation) => {
            expect(() => formatSqliteDateTime(quotation.created_at ?? "")).not.toThrow();
            expect(() => formatSqliteDateTime(quotation.updated_at ?? "")).not.toThrow();
        });
    });

    it("keeps settings and status aliases in memory for UI exploration", async () => {
        const api = createBrowserPreviewApi();

        const settings = await api.settings.update({
            appearance: { colorScheme: "dark" },
            interface: { budgetCustomizationPosition: "afterId" },
        });
        const aliases = await api.quotationStatusAliases.set({
            status: 1,
            alias: "Aprovado",
        });

        expect(settings.appearance.colorScheme).toBe("dark");
        expect((await api.settings.get()).appearance.colorScheme).toBe("dark");
        expect(settings.interface.budgetCustomizationPosition).toBe("afterId");
        expect((await api.settings.get()).interface.budgetCustomizationPosition).toBe("afterId");
        expect(aliases[1]).toBe("Aprovado");
        expect((await api.quotationStatusAliases.get())[1]).toBe("Aprovado");
        expect(await api.updates.getState()).toEqual({ status: "unsupported" });
    });

    it("filters browser-preview orders by linked quotation ids", async () => {
        const api = createBrowserPreviewApi();
        await api.orders.create({
            description: "Pedido vinculado ao orçamento 1001",
            linked_quotation_id: 1001,
            attachments: [],
        });
        await api.orders.create({
            description: "Pedido vinculado ao orçamento 1002",
            linked_quotation_id: 1002,
            attachments: [],
        });

        const result = await api.orders.list({ linkedQuotationIds: [1001] });

        expect(result).toMatchObject({
            success: true,
            data: [{ description: "Pedido vinculado ao orçamento 1001", linked_quotation_id: 1001 }],
        });
    });
});
