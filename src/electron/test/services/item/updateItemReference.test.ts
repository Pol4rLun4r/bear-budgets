import { createDatabase } from "../../../db/connection.js";
import { createRepositories } from "../../../repositories/index.js";
import { createServices } from "../../../services/index.js";

describe("update item reference brand", () => {
    it("associates a valid brand with the existing reference", () => {
        const db = createDatabase(":memory:");
        const repositories = createRepositories(db);
        const services = createServices(db);
        const brand = services.brand.create("Northstar");
        if (!brand.success) throw new Error(brand.data);
        const itemReferenceId = repositories.item.reference.create({
            description: "Luminária",
        });

        const result = services.item.updateItemReference({
            item_reference: {
                id: itemReferenceId,
                description: "Luminária",
                brand_id: brand.data.id,
            },
            reference_links: [],
        });

        expect(result.success).toBe(true);
        expect(repositories.item.reference.getByIdWithoutLinks(itemReferenceId)).toMatchObject({
            brand_id: brand.data.id,
            brand_name: "Northstar",
        });
        db.close();
    });

    it("rejects a brand id that does not exist", () => {
        const db = createDatabase(":memory:");
        const repositories = createRepositories(db);
        const services = createServices(db);
        const itemReferenceId = repositories.item.reference.create({
            description: "Luminária",
        });

        const result = services.item.updateItemReference({
            item_reference: {
                id: itemReferenceId,
                description: "Luminária",
                brand_id: 999,
            },
            reference_links: [],
        });

        expect(result).toMatchObject({
            success: false,
            code: "BRAND_NOT_FOUND",
        });
        db.close();
    });
});
