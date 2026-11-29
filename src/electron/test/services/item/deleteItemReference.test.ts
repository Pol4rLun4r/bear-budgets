/// <reference types="vitest/globals" />

import createTestContext from "../../utils/createTestContext.js";
import createQuotationForTest from "../../utils/quotation/createQuotationForTest.js";
import { fakeItens, fakeItemValues } from "../../fakeItens.js";

describe("Excluir referência de item", () => {
    const context = createTestContext();

    beforeEach(() => {
        context.db.prepare("DELETE FROM quotation_links").run();
        context.db.prepare("DELETE FROM item_values").run();
        context.db.prepare("DELETE FROM reference_links").run();
        context.db.prepare("DELETE FROM item_references").run();
        context.db.prepare("DELETE FROM quotations").run();
    });

    afterAll(() => context.close());

    it("rejeita IDs inválidos e referências inexistentes", () => {
        expect(context.services.item.deleteItemReference(0)).toMatchObject({
            success: false,
            code: "INVALID_ITEM_REFERENCE_ID",
        });
        expect(context.services.item.deleteItemReference(1.5)).toMatchObject({
            success: false,
            code: "INVALID_ITEM_REFERENCE_ID",
        });
        expect(context.services.item.deleteItemReference("1")).toMatchObject({
            success: false,
            code: "INVALID_ITEM_REFERENCE_ID",
        });
        expect(context.services.item.deleteItemReference(999999)).toMatchObject({
            success: false,
            code: "ITEM_REFERENCE_NOT_FOUND",
        });
    });

    it("preserva a referência e informa todos os orçamentos que a utilizam", () => {
        const [item] = createQuotationForTest(context, {
            quotation: { amount: 1, total_value: 10, notes: "Orçamento vinculado" },
            items: [{
                item_reference: { ...fakeItens[0] },
                item_values: fakeItemValues(0),
                reference_links: [],
            }],
        });

        const result = context.services.item.deleteItemReference(item.item_reference_id);

        expect(result).toEqual({
            success: false,
            data: {
                message: "Esta referência não pode ser excluída porque está sendo usada nos seguintes orçamentos:",
                quotations: [{ quotation_id: item.quotation_id }],
            },
            code: "ITEM_REFERENCE_IN_USE",
        });
        expect(context.repositories.item.reference.getById(item.item_reference_id)).toBeDefined();
    });

    it("remove uma referência órfã e seus dados dependentes", () => {
        const itemReferenceId = context.repositories.item.reference.create({
            description: "Referência sem orçamento",
        });
        context.repositories.item.referenceLinks.create(itemReferenceId, {
            item_reference_id: itemReferenceId,
            content: "https://example.com/item",
        });
        context.repositories.item.values.create(itemReferenceId, {
            position: 0,
            quantity: 1,
            unit_price: 2,
        });

        expect(context.services.item.deleteItemReference(itemReferenceId)).toEqual({
            success: true,
            data: true,
        });
        expect(context.repositories.item.reference.getById(itemReferenceId)).toBeUndefined();
        expect(context.repositories.item.values.getAllByReferenceId(itemReferenceId)).toEqual([]);
        expect(context.repositories.item.referenceLinks.getByReferenceId(itemReferenceId)).toEqual([]);
    });
});
