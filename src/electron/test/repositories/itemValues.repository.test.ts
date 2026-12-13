/// <reference types="vitest/globals" />

import { createDatabase } from "../../db/connection.js";
import { createRepositories } from "../../repositories/index.js";

describe("itemValuesRepository tag", () => {
    const db = createDatabase(":memory:");
    const repository = createRepositories(db).item.values;
    const itemReferenceId = createRepositories(db).item.reference.create({
        description: "Referência para testar tag",
    });

    afterAll(() => {
        db.close();
    });

    it("usa zero quando tag não é informada e persiste os quatro valores permitidos", () => {
        const defaultId = repository.create(itemReferenceId, { position: 0, quantity: 1 });
        expect(repository.getById(defaultId)?.tag).toBe(0);

        for (const tag of [0, 1, 2, 3] as const) {
            const id = repository.create(itemReferenceId, {
                position: tag + 1,
                quantity: 1,
                tag,
            });

            expect(repository.getById(id)?.tag).toBe(tag);
        }
    });

    it("atualiza tag sem alterar os demais dados e rejeita valores inválidos", () => {
        const id = repository.create(itemReferenceId, {
            position: 5,
            quantity: 3,
            unit_price: 18,
        });

        const updated = repository.update(id, { tag: 2 });
        expect(updated).toMatchObject({
            id,
            position: 5,
            quantity: 3,
            unit_price: 18,
            tag: 2,
        });

        expect(() => db.prepare("UPDATE item_values SET tag = 4 WHERE id = ?").run(id)).toThrow();
    });

    it("persists and clears fixed and percentage discounts", () => {
        const id = repository.create(itemReferenceId, {
            position: 6,
            quantity: 2,
            discount_value: 10.33,
            discount_type: "percentage",
        });

        expect(repository.getById(id)).toMatchObject({
            discount_value: 10.33,
            discount_type: "percentage",
        });

        const cleared = repository.update(id, { discount_value: undefined, discount_type: "fixed" });
        expect(cleared).toMatchObject({
            discount_value: null,
            discount_type: "fixed",
        });
    });

    it("persists and clears customer shipping separately from purchase shipping", () => {
        const id = repository.create(itemReferenceId, {
            position: 7,
            quantity: 1,
            purchase_shipping: 8,
            customer_shipping: 12.5,
        });

        expect(repository.getById(id)).toMatchObject({
            purchase_shipping: 8,
            customer_shipping: 12.5,
        });
        expect(repository.update(id, { customer_shipping: undefined })).toMatchObject({
            purchase_shipping: 8,
            customer_shipping: null,
        });
    });

    it("persists the purchase freight position relative to markup", () => {
        const id = repository.create(itemReferenceId, {
            position: 8,
            quantity: 1,
            purchase_shipping: 10,
            purchase_shipping_before_markup: true,
        });

        expect(repository.getById(id)?.purchase_shipping_before_markup).toBe(true);

        expect(repository.update(id, { purchase_shipping_before_markup: false }))
            .toMatchObject({ purchase_shipping_before_markup: false });
    });

    it("persists the customer freight position relative to markup", () => {
        const id = repository.create(itemReferenceId, {
            position: 9,
            quantity: 1,
            customer_shipping: 10,
            customer_shipping_before_markup: true,
        });

        expect(repository.getById(id)?.customer_shipping_before_markup).toBe(true);

        expect(repository.update(id, { customer_shipping_before_markup: false }))
            .toMatchObject({ customer_shipping_before_markup: false });
    });
});
