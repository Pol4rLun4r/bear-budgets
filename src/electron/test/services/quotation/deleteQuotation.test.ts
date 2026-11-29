/// <reference types="vitest/globals" />

import createTestContext from "../../utils/createTestContext.js";
import makeCreateQuotation from "../../utils/makeCreateQuotation.js";
import createQuotationForTest from "../../utils/quotation/createQuotationForTest.js";
import { fakeItens, fakeItemValues } from "../../fakeItens.js";

describe("Excluir cotação", () => {
    const context = createTestContext();

    beforeEach(() => {
        context.db.prepare("DELETE FROM quotation_links").run();
        context.db.prepare("DELETE FROM item_values").run();
        context.db.prepare("DELETE FROM reference_links").run();
        context.db.prepare("DELETE FROM item_references").run();
        context.db.prepare("DELETE FROM quotations").run();
    });

    afterAll(() => context.close());

    it("rejeita IDs inválidos e cotações inexistentes", () => {
        expect(context.services.quotation.delete(0)).toMatchObject({
            success: false,
            code: "INVALID_QUOTATION_ID",
        });
        expect(context.services.quotation.delete(1.5)).toMatchObject({
            success: false,
            code: "INVALID_QUOTATION_ID",
        });
        expect(context.services.quotation.delete("1")).toMatchObject({
            success: false,
            code: "INVALID_QUOTATION_ID",
        });
        expect(context.services.quotation.delete(999999)).toMatchObject({
            success: false,
            code: "QUOTATION_NOT_FOUND",
        });
    });

    it("remove a cotação e seus valores sem apagar referências ou valores usados por outra cotação", () => {
        const item = {
            item_reference: { ...fakeItens[0] },
            reference_links: [{ content: "https://example.com/item" }],
            item_values: fakeItemValues(0),
        };
        const firstQuotation = createQuotationForTest(
            context,
            makeCreateQuotation({
                quotation: { amount: 1, total_value: 10, notes: "Orçamento a excluir" },
                items: [item],
            }),
        );
        const secondQuotation = createQuotationForTest(
            context,
            makeCreateQuotation({
                quotation: { amount: 1, total_value: 10, notes: "Outro orçamento" },
                items: [{
                    ...item,
                    reference_links: [],
                    item_values: fakeItemValues(1),
                }],
            }),
        );
        const firstLink = firstQuotation[0];
        const secondLink = secondQuotation[0];

        context.repositories.quotation.links.create(
            secondLink.quotation_id,
            secondLink.item_reference_id,
            firstLink.item_values_id,
        );

        const result = context.services.quotation.delete(firstLink.quotation_id);

        expect(result).toEqual({ success: true, data: true });
        expect(context.repositories.quotation.base.getById(firstLink.quotation_id)).toBeUndefined();
        expect(context.repositories.quotation.base.getById(secondLink.quotation_id)).toBeDefined();
        expect(context.repositories.item.reference.getById(firstLink.item_reference_id)).toBeDefined();
        expect(context.db.prepare(`
            SELECT content FROM reference_links WHERE item_reference_id = ?
        `).all(firstLink.item_reference_id)).toEqual([
            { content: "https://example.com/item" },
        ]);
        expect(context.repositories.item.values.getById(firstLink.item_values_id)).toBeDefined();
        expect(context.repositories.item.values.getById(secondLink.item_values_id)).toBeDefined();
        expect(context.repositories.quotation.links.getAllByQuotationId(firstLink.quotation_id)).toEqual([]);
    });

    it("apaga valores exclusivos da cotação removida", () => {
        const firstQuotation = createQuotationForTest(context);
        const itemValueIds = firstQuotation.map(({ item_values_id }) => item_values_id);
        const quotationId = firstQuotation[0].quotation_id;

        const result = context.services.quotation.delete(quotationId);

        expect(result).toEqual({ success: true, data: true });
        itemValueIds.forEach((id) => {
            expect(context.repositories.item.values.getById(id)).toBeUndefined();
        });
        expect(context.repositories.quotation.links.getAllByQuotationId(quotationId)).toEqual([]);
    });
});
