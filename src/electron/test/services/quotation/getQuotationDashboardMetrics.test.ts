import { createDatabase } from "../../../db/connection.js";
import { createServices } from "../../../services/index.js";

describe("getQuotationDashboardMetrics service", () => {
    it("agrega toda a base e retorna todos os dias do mês selecionado com zeros", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).quotation.getDashboardMetrics;
        const month = db.prepare(`
            SELECT strftime('%Y-%m', 'now', 'localtime') AS month
        `).get() as { month: string };
        const firstDay = `${month.month}-01`;
        const insertQuotation = db.prepare(`
            INSERT INTO quotations (status, notes, total_value, amount, created_at)
            VALUES (?, ?, ?, 1, ?)
        `);
        const today = db.prepare(`
            SELECT
                date('now', 'localtime') AS date,
                datetime('now', 'localtime', 'start of day', 'utc') AS start_of_day
        `).get() as { date: string; start_of_day: string };

        for (let index = 0; index < 75; index += 1) {
            insertQuotation.run(
                index % 2 === 0 ? 1 : 0,
                `Orçamento ${index}`,
                index + 10,
                index === 0 ? "2020-01-15 12:00:00" : today.start_of_day,
            );
        }

        db.prepare(`
            INSERT INTO quotations (status, notes, total_value, amount, created_at)
            VALUES (5, 'Orçamento recente', 900, 1, ?)
        `).run(today.start_of_day);

        const result = service(month.month);

        expect(result.success).toBe(true);
        if (result.success) {
            expect(result.data.quotationCount).toBe(76);
            expect(result.data.totalValue).toBe(
                Array.from({ length: 75 }, (_, index) => index + 10).reduce(
                    (total, value) => total + value,
                    0,
                ) + 900,
            );
            expect(result.data.statuses).toEqual(expect.arrayContaining([
                { status: 0, quotationCount: 37, totalValue: 37 * 10 + (1 + 73) * 37 / 2 },
                { status: 1, quotationCount: 38, totalValue: 38 * 10 + (0 + 74) * 19 },
                { status: 5, quotationCount: 1, totalValue: 900 },
            ]));
            expect(result.data.months.find(({ month }) => month === "2020-01")).toMatchObject({
                quotationCount: 1,
                totalValue: 10,
            });
            const monthDayCount = db.prepare(
                "SELECT strftime('%d', date(?, '+1 month', '-1 day')) AS days",
            ).get(firstDay) as { days: string } | undefined;
            const lastDay = db.prepare(
                "SELECT date(?, '+1 month', '-1 day') AS date",
            ).get(firstDay) as { date: string } | undefined;
            const monthDays = Number(monthDayCount?.days);
            expect(result.data.daily).toHaveLength(monthDays);
            expect(result.data.daily.at(-1)?.date).toBe(lastDay?.date);
            expect(result.data.daily.find(({ date }) => date === today.date)?.quotationCount).toBe(75);
            expect(result.data.daily.filter(({ date }) => date !== today.date)
                .every(({ quotationCount }) => quotationCount === 0)).toBe(true);
        }

        db.close();
    });

    it("retorna métricas zeradas e a série completa quando a base está vazia", () => {
        const db = createDatabase(":memory:");
        const month = "2026-02";

        const result = createServices(db).quotation.getDashboardMetrics(month);

        expect(result).toEqual({
            success: true,
            data: {
                quotationCount: 0,
                totalValue: 0,
                statuses: [],
                months: [],
                daily: expect.arrayContaining([
                    expect.objectContaining({
                        date: "2026-02-01",
                        quotationCount: 0,
                        totalValue: 0,
                    }),
                    expect.objectContaining({
                        date: "2026-02-28",
                        quotationCount: 0,
                        totalValue: 0,
                    }),
                ]),
            },
        });
        if (result.success) {
            expect(result.data.daily).toHaveLength(28);
        }

        db.close();
    });

    it("rejeita formatos e meses inválidos", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).quotation.getDashboardMetrics;

        expect(service("2026-13")).toMatchObject({
            success: false,
            code: "INVALID_DASHBOARD_MONTH",
        });
        expect(service("dezembro")).toMatchObject({
            success: false,
            code: "INVALID_DASHBOARD_MONTH",
        });

        db.close();
    });
});
