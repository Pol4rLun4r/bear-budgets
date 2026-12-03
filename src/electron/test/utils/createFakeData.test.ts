/// <reference types="vitest/globals" />

import { createDatabase } from "../../db/connection.js";
import { createFakeData } from "../../utils/createFakeData.js";
import { fakeItens } from "../fakeItens.js";

describe("createFakeData", () => {
    it("cria 500 orçamentos com datas distribuídas no último ano", () => {
        const previousNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = "development";

        const db = createDatabase(":memory:");

        try {
            createFakeData(db);

            const quotations = db.prepare("SELECT COUNT(*) AS count FROM quotations").get() as { count: number };
            const itemReferences = db.prepare("SELECT COUNT(*) AS count FROM item_references").get() as { count: number };
            const quotationLinks = db.prepare("SELECT COUNT(*) AS count FROM quotation_links").get() as { count: number };
            const dateDistribution = db.prepare(`
                SELECT
                    COUNT(DISTINCT strftime('%Y-%m', created_at)) AS month_count,
                    julianday(MAX(created_at)) - julianday(MIN(created_at)) AS date_span_days,
                    SUM(created_at >= date('now', 'localtime', '-29 days')) AS recent_count
                FROM quotations
            `).get() as {
                month_count: number;
                date_span_days: number;
                recent_count: number;
            };

            expect(quotations.count).toBe(500);
            expect(itemReferences.count).toBe(fakeItens.length);
            expect(quotationLinks.count).toBeGreaterThanOrEqual(500);
            expect(dateDistribution.month_count).toBeGreaterThanOrEqual(10);
            expect(dateDistribution.date_span_days).toBeGreaterThan(300);
            expect(dateDistribution.recent_count).toBeGreaterThan(0);
        } finally {
            db.close();
            if (previousNodeEnv === undefined) {
                delete process.env.NODE_ENV;
            } else {
                process.env.NODE_ENV = previousNodeEnv;
            }
        }
    });
});
