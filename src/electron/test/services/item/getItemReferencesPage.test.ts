import { createDatabase } from "../../../db/connection.js";
import { createServices } from "../../../services/index.js";

describe("getItemReferencesPage service", () => {
    it("retorna páginas de até 20 itens com contagem e ordem estáveis", () => {
        const db = createDatabase(":memory:");
        const services = createServices(db);
        const insertItem = db.prepare(`
            INSERT INTO item_references (description, internal_code, created_at)
            VALUES (?, ?, '2026-01-01 10:00:00')
        `);

        for (let index = 1; index <= 45; index += 1) {
            insertItem.run(`Item ${String(index).padStart(2, "0")}`, `INT-${index}`);
        }

        const firstPage = services.item.getReferencesPage({ page: 1 });
        const secondPage = services.item.getReferencesPage({ page: 2 });
        const thirdPage = services.item.getReferencesPage({ page: 3 });
        const stalePage = services.item.getReferencesPage({ page: 99 });

        expect(firstPage).toMatchObject({
            success: true,
            data: {
                page: 1,
                pageSize: 20,
                totalCount: 45,
                items: expect.any(Array),
            },
        });
        expect(secondPage.success && secondPage.data.items.map(({ id }) => id)).toEqual(
            Array.from({ length: 20 }, (_, index) => 25 - index),
        );
        expect(thirdPage.success && thirdPage.data.items.map(({ id }) => id)).toEqual([5, 4, 3, 2, 1]);
        expect(stalePage.success && stalePage.data.page).toBe(3);
        expect(stalePage.success && stalePage.data.items).toHaveLength(5);
        if (firstPage.success) {
            expect(firstPage.data.items).toHaveLength(20);
            expect(firstPage.data.items[0].description).toBe("Item 45");
        }

        db.close();
    });

    it("aplica a busca por descrição e o filtro de marca antes de paginar", () => {
        const db = createDatabase(":memory:");
        const services = createServices(db);
        const brand = db.prepare(`
            INSERT INTO brands (name, name_key) VALUES ('Marca paginada', 'marca paginada')
        `).run();
        const insertItem = db.prepare(`
            INSERT INTO item_references (description, brand_id)
            VALUES (?, ?)
        `);

        for (let index = 1; index <= 27; index += 1) {
            insertItem.run(
                `Controle industrial ${index}`,
                index <= 23 ? brand.lastInsertRowid : null,
            );
        }

        const firstPage = services.item.getReferencesPage({
            query: "controle",
            brandId: Number(brand.lastInsertRowid),
            page: 1,
        });
        const secondPage = services.item.getReferencesPage({
            query: "controle",
            brandId: Number(brand.lastInsertRowid),
            page: 2,
        });

        expect(firstPage.success && firstPage.data.totalCount).toBe(23);
        expect(firstPage.success && firstPage.data.items).toHaveLength(20);
        expect(secondPage.success && secondPage.data.page).toBe(2);
        expect(secondPage.success && secondPage.data.items).toHaveLength(3);

        const stalePage = services.item.getReferencesPage({
            query: "controle",
            brandId: Number(brand.lastInsertRowid),
            page: 99,
        });
        expect(stalePage.success && stalePage.data.page).toBe(2);
        expect(stalePage.success && stalePage.data.totalCount).toBe(23);

        db.close();
    });

    it("rejeita números de página inválidos", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).item.getReferencesPage;

        expect(service({ page: 0 })).toMatchObject({
            success: false,
            code: "INVALID_PAGE",
        });
        expect(service({ page: Number.MAX_SAFE_INTEGER })).toMatchObject({
            success: false,
            code: "INVALID_PAGE",
        });

        db.close();
    });
});
