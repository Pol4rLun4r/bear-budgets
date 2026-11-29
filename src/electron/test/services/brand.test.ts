import { createDatabase } from "../../db/connection.js";
import { createServices } from "../../services/index.js";
import { createRepositories } from "../../repositories/index.js";

describe("brand service", () => {
    it("cria, renomeia, filtra e remove marcas sem excluir os itens associados", () => {
        const db = createDatabase(":memory:");
        const services = createServices(db);
        const repositories = createRepositories(db);

        const created = services.brand.create("  Acme  ");
        expect(created.success).toBe(true);
        if (!created.success) throw new Error(created.data);

        const duplicate = services.brand.create("acme");
        expect(duplicate).toMatchObject({
            success: false,
            code: "BRAND_NAME_ALREADY_EXISTS",
        });
        const referenceId = repositories.item.reference.create({
            description: "Peça de teste",
            brand_id: created.data.id,
        });
        const filtered = services.item.findItemReferences({ brandId: created.data.id });
        expect(filtered.success).toBe(true);
        if (!filtered.success || !filtered.data) throw new Error("Falha ao filtrar itens por marca.");
        expect(filtered.data).toHaveLength(1);
        expect(filtered.data[0]).toMatchObject({
            id: referenceId,
            brand_id: created.data.id,
            brand_name: "Acme",
        });
        const filteredByDescription = services.item.findItemReferences({
            query: "Peça",
            brandId: created.data.id,
        });
        expect(filteredByDescription.success).toBe(true);
        if (!filteredByDescription.success || !filteredByDescription.data) {
            throw new Error("Falha ao combinar busca e filtro por marca.");
        }
        expect(filteredByDescription.data).toHaveLength(1);

        const renamed = services.brand.rename({ id: created.data.id, name: "Acme Tools" });
        expect(renamed.success).toBe(true);
        if (!renamed.success) throw new Error(renamed.data);
        expect(renamed.data.name).toBe("Acme Tools");
        expect(repositories.item.reference.getByIdWithoutLinks(referenceId)?.brand_name).toBe("Acme Tools");

        const staleDeletion = services.brand.delete({
            id: created.data.id,
            expectedItemCount: 0,
        });
        expect(staleDeletion).toMatchObject({
            success: false,
            code: "BRAND_USAGE_CHANGED",
        });
        expect(repositories.brand.getById(created.data.id)?.item_count).toBe(1);

        const deleted = services.brand.delete({
            id: created.data.id,
            expectedItemCount: 1,
        });
        expect(deleted).toMatchObject({
            success: true,
            data: { deleted: true, item_count: 1 },
        });
        expect(repositories.item.reference.getByIdWithoutLinks(referenceId)).toMatchObject({
            id: referenceId,
            brand_id: null,
            brand_name: null,
        });
        expect(repositories.brand.getAll()).toEqual([]);
        db.close();
    });

    it("enforces case-insensitive uniqueness in SQLite, including accented names", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).brand;

        const created = service.create("Árvore");
        expect(created.success).toBe(true);
        if (!created.success) throw new Error(created.data);

        expect(service.create("árvore")).toMatchObject({
            success: false,
            code: "BRAND_NAME_ALREADY_EXISTS",
        });
        expect(() => db.prepare(`
            INSERT INTO brands (name, name_key) VALUES (?, ?)
        `).run("ÁRVORE", "árvore")).toThrow();

        db.close();
    });

    it("rejeita nomes vazios e nomes acima do limite", () => {
        const db = createDatabase(":memory:");
        const service = createServices(db).brand;

        expect(service.create("  ")).toMatchObject({ success: false });
        expect(service.create("a".repeat(81))).toMatchObject({ success: false });

        db.close();
    });
});
