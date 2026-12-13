/// <reference types="vitest/globals" />

import createTestContext from "../../utils/createTestContext.js";
import makeCreateQuotation from "../../utils/makeCreateQuotation.js";

describe("Duplicar cotação", () => {
    const context = createTestContext();

    afterAll(() => context.close());

    it("cria uma cotação com novos valores e preserva os dados originais", () => {
        const createPayload = makeCreateQuotation({
            quotation: {
                notes: "Anotações originais\nmantidas",
                status: 3,
                amount: 2,
                total_value: 123.45,
                quotation_freight: 38.5,
            },
        });
        createPayload.items[0].item_values.purchase_shipping_before_markup = true;
        createPayload.items[0].item_values.customer_shipping_before_markup = true;
        const created = context.services.quotation.create(createPayload);

        if (!created.success || !created.data.quotationId) {
            throw new Error("Não foi possível preparar a cotação original.");
        }

        const originalId = created.data.quotationId;
        const originalResult = context.services.quotation.getFull(originalId);
        if (!originalResult.success || !originalResult.data) {
            throw new Error("Não foi possível consultar a cotação original.");
        }

        const duplicated = context.services.quotation.duplicate(originalId);

        expect(duplicated.success).toBe(true);
        if (!duplicated.success || !duplicated.data) return;

        const original = originalResult.data;
        const copy = duplicated.data;

        expect(copy.quotation.id).not.toBe(original.quotation.id);
        expect(copy.quotation.status).toBe(original.quotation.status);
        expect(copy.quotation.amount).toBe(original.quotation.amount);
        expect(copy.quotation.total_value).toBe(original.quotation.total_value);
        expect(copy.quotation.quotation_freight).toBe(original.quotation.quotation_freight);
        expect(copy.quotation.notes).toBe(
            `Cópia do orçamento ${originalId}\n\n${original.quotation.notes}`,
        );
        expect(copy.items).toHaveLength(original.items.length);

        for (const [index, originalItem] of original.items.entries()) {
            const copiedItem = copy.items[index];
            expect(copiedItem.item_reference.id).toBe(originalItem.item_reference.id);
            expect(copiedItem.quotation_link_id).not.toBe(originalItem.quotation_link_id);
            expect(copiedItem.item_values.id).not.toBe(originalItem.item_values.id);
            expect(copiedItem.item_values).toMatchObject({
                item_reference_id: originalItem.item_values.item_reference_id,
                position: originalItem.item_values.position,
                quantity: originalItem.item_values.quantity,
                tag: originalItem.item_values.tag,
                unit_price: originalItem.item_values.unit_price,
                markup: originalItem.item_values.markup,
                purchase_shipping: originalItem.item_values.purchase_shipping,
                purchase_shipping_before_markup:
                    originalItem.item_values.purchase_shipping_before_markup,
                customer_shipping: originalItem.item_values.customer_shipping,
                customer_shipping_before_markup:
                    originalItem.item_values.customer_shipping_before_markup,
                ipi: originalItem.item_values.ipi,
                st: originalItem.item_values.st,
                extra_value: originalItem.item_values.extra_value,
                discount_value: originalItem.item_values.discount_value,
                discount_type: originalItem.item_values.discount_type,
                boarding: originalItem.item_values.boarding,
                delivery: originalItem.item_values.delivery,
            });
            expect(copiedItem.reference_links.map(({ content }) => content)).toEqual(
                originalItem.reference_links.map(({ content }) => content),
            );
        }
    });

    it("falha quando o orçamento original não existe", () => {
        const result = context.services.quotation.duplicate(9999);

        expect(result).toMatchObject({
            success: false,
            data: "Cotação com ID 9999 não encontrada.",
        });
    });

    it("reverte a cópia inteira quando uma gravação de item falha", () => {
        const created = context.services.quotation.create(makeCreateQuotation());
        if (!created.success || !created.data.quotationId) {
            throw new Error("Não foi possível preparar a cotação original.");
        }

        const before = context.services.quotation.getAllSummary();
        if (!before.success || !before.data) throw new Error("Não foi possível listar cotações.");

        context.db.exec(`
            CREATE TRIGGER reject_duplicated_item_values
            BEFORE INSERT ON item_values
            BEGIN
                SELECT RAISE(ABORT, 'clone failed');
            END;
        `);

        expect(() => context.services.quotation.duplicate(created.data.quotationId)).toThrow("clone failed");

        const after = context.services.quotation.getAllSummary();
        expect(after.success && after.data).toHaveLength(before.data.length);
    });
});
