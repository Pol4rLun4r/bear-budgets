import { createDatabase } from "../../../db/connection.js";
import { createServices } from "../../../services/index.js";

describe("getQuotationSummaryPage service", () => {
    it("retorna resumos de 20 em 20 sem carregar os itens das cotações", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).quotation.getSummaryPage;
        const insertQuotation = db.prepare(`
            INSERT INTO quotations (status, notes, total_value, amount, created_at)
            VALUES (?, ?, ?, 1, '2026-01-01 10:00:00')
        `);

        for (let index = 1; index <= 47; index += 1) {
            insertQuotation.run(index % 2 === 0 ? 0 : 5, `Orçamento ${index}`, index * 10);
        }

        const firstPage = service({ page: 1 });
        const secondPage = service({ page: 2 });
        const thirdPage = service({ page: 3 });
        const stalePage = service({ page: 99 });

        expect(firstPage.success && firstPage.data.items).toHaveLength(20);
        expect(firstPage.success && firstPage.data.totalCount).toBe(47);
        expect(secondPage.success && secondPage.data.items.map(({ id }) => id)).toEqual(
            Array.from({ length: 20 }, (_, index) => 27 - index),
        );
        expect(thirdPage.success && thirdPage.data.items.map(({ id }) => id)).toEqual([7, 6, 5, 4, 3, 2, 1]);
        expect(stalePage.success && stalePage.data.page).toBe(3);
        expect(stalePage.success && stalePage.data.items).toHaveLength(7);
        if (firstPage.success) {
            expect(firstPage.data.items[0]).toMatchObject({ id: 47, notes: "Orçamento 47" });
            expect(firstPage.data.items[0]).not.toHaveProperty("items");
        }

        db.close();
    });

    it("combina pesquisa e status antes de determinar a contagem e os resultados", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).quotation.getSummaryPage;
        const insertQuotation = db.prepare(`
            INSERT INTO quotations (status, notes, total_value, amount)
            VALUES (?, ?, 0, 1)
        `);

        for (let index = 1; index <= 168; index += 1) {
            const notes = index % 3 === 0 ? `Projeto Acme ${index}` : `Outro orçamento ${index}`;
            insertQuotation.run(index % 2 === 1 ? 5 : 0, notes);
        }

        const filtered = service({ query: "acme", status: 5, page: 1 });
        const filteredSecondPage = service({ query: "acme", status: 5, page: 2 });
        const staleFilteredPage = service({ query: "acme", status: 5, page: 99 });

        expect(filtered.success && filtered.data.totalCount).toBe(28);
        expect(filtered.success && filtered.data.items.map(({ id }) => id)).toEqual([
            165, 159, 153, 147, 141, 135, 129, 123, 117, 111,
            105, 99, 93, 87, 81, 75, 69, 63, 57, 51,
        ]);
        expect(filteredSecondPage.success && filteredSecondPage.data.page).toBe(2);
        expect(filteredSecondPage.success && filteredSecondPage.data.items.map(({ id }) => id)).toEqual([
            45, 39, 33, 27, 21, 15, 9, 3,
        ]);
        expect(staleFilteredPage.success && staleFilteredPage.data.page).toBe(2);

        db.close();
    });

    it("rejeita página e status inválidos", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).quotation.getSummaryPage;

        expect(service({ page: 0 })).toMatchObject({ success: false, code: "INVALID_PAGE" });
        expect(service({ page: 1, status: 6 })).toMatchObject({
            success: false,
            code: "INVALID_QUOTATION_STATUS",
        });

        db.close();
    });
});
