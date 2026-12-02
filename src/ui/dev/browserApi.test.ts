import { describe, expect, it } from "vitest";

import { formatSqliteDateTime } from "@/utils/formatSqliteDateTime";

import { createBrowserPreviewApi } from "./browserApi";

describe("createBrowserPreviewApi", () => {
    it("provides dashboard examples with valid SQLite dates and status filters", async () => {
        const api = createBrowserPreviewApi();
        const allQuotations = await api.quotation.getAllSummary({});
        const approvedQuotations = await api.quotation.getAllSummary({ status: 1 });

        expect(allQuotations).toMatchObject({ success: true });
        expect(approvedQuotations).toMatchObject({ success: true });
        if (!allQuotations.success || !approvedQuotations.success) return;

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
        });
        const aliases = await api.quotationStatusAliases.set({
            status: 1,
            alias: "Aprovado",
        });

        expect(settings.appearance.colorScheme).toBe("dark");
        expect((await api.settings.get()).appearance.colorScheme).toBe("dark");
        expect(aliases[1]).toBe("Aprovado");
        expect((await api.quotationStatusAliases.get())[1]).toBe("Aprovado");
        expect(await api.updates.getState()).toEqual({ status: "unsupported" });
    });
});
