/// <reference types="vitest/globals" />

// utils
import { fakeItens, fakeItemValues } from "../../../fakeItens.js";
import createTestContext from "../../../utils/createTestContext.js";
import createQuotationForTest from "../../../utils/quotation/createQuotationForTest.js";
import quotationUpdatePayloadUtils from "../../../utils/quotation/quotationUpdatePayload.js";
import { expectQuotationBaseToMatch, expectQuotationItemsToMatch } from "../../../utils/quotation/quotationAssertions.js";

describe("Sucessos ao atualizar cotação (completa)", () => {
    let context: ReturnType<typeof createTestContext>;

    let fullQuotation: QuotationFull;

    // criar cotação completa para teste
    beforeEach(() => {
        context = createTestContext();

        const quotationData = createQuotationForTest(context);
        const quotationId = quotationData[0].quotation_id;
        fullQuotation = context.services.quotation.getFull(quotationId).data as QuotationFull;
    });

    // fechar contexto de teste
    afterEach(() => {
        context.close();
    });

    it("deve atualizar as notas da cotação com sucesso", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        const payload = quotationUpdatePayloadUtils.withQuotationNotes(quotation, "Novo texto");

        const result = context.services.quotation.update(payload);

        if (!result.success) {
            throw new Error(result.data);
        }

        expectQuotationBaseToMatch(
            result.data as QuotationFull,
            payload.quotation,
        );
    });

    it("deve atualizar a cotação para cada status válido", () => {
        for (const status of [1, 2, 3, 4, 5] as const) {
            const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
            const payload = quotationUpdatePayloadUtils.withQuotationStatus(quotation, status);
            const result = context.services.quotation.update(payload);

            if (!result.success) {
                throw new Error(result.data);
            }

            expectQuotationBaseToMatch(
                result.data as QuotationFull,
                payload.quotation,
            );
        }
    });

    it("deve rejeitar um status inválido", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const payload = quotationUpdatePayloadUtils.withQuotationStatus(quotation, 0);
        Object.assign(payload.quotation, { status: 6 });

        const result = context.services.quotation.update(payload);

        expect(result).toMatchObject({
            success: false,
            data: "O status informado para a cotação é inválido",
        });
    });

    it("deve persistir o frete do orçamento alterado", () => {
        const currentPayload = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const payload: UpdateQuotation = {
            ...currentPayload,
            quotation: {
                ...currentPayload.quotation,
                quotation_freight: 42.5,
            },
        };

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success || !result.data) return;

        expect(result.data.quotation.quotation_freight).toBe(42.5);
        expect(context.repositories.quotation.base.getById(payload.quotation.id)?.quotation_freight).toBe(42.5);
    });

    it("deve rejeitar frete do orçamento negativo", () => {
        const currentPayload = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const payload: UpdateQuotation = {
            ...currentPayload,
            quotation: {
                ...currentPayload.quotation,
                quotation_freight: -1,
            },
        };

        expect(context.services.quotation.update(payload)).toMatchObject({
            success: false,
            data: "O frete do orçamento deve ser um valor válido e não negativo",
        });
    });

    it("deve preservar o frete salvo quando ele não for enviado na atualização", () => {
        const currentPayload = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const payloadWithFreight: UpdateQuotation = {
            ...currentPayload,
            quotation: {
                ...currentPayload.quotation,
                quotation_freight: 42.5,
            },
        };
        const freightResult = context.services.quotation.update(payloadWithFreight);
        if (!freightResult.success || !freightResult.data) {
            throw new Error(freightResult.success ? "Cotação atualizada sem dados." : freightResult.data);
        }

        const payloadWithoutFreight = quotationUpdatePayloadUtils
            .makeQuotationUpdatePayload(freightResult.data);
        delete payloadWithoutFreight.quotation.quotation_freight;

        const result = context.services.quotation.update(payloadWithoutFreight);

        expect(result.success).toBe(true);
        if (!result.success || !result.data) return;

        expect(result.data.quotation.quotation_freight).toBe(42.5);
    });

    it("deve adicionar uma linha (novo item na cotação) com uma nova referência", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        const position = Math.max(...fullQuotation.items.map((item) => item.item_values.position)) + 1;

        const newItem: UpdateQuotation["items"][number] = {
            item_reference: { ...fakeItens[0] },
            item_values: fakeItemValues(position, { quantity: 3, unit_price: 12 }),
            reference_links: [{ content: "https://example.com/novo-item" }],
        };

        const payload = quotationUpdatePayloadUtils.addQuotationItem(quotation, newItem);

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;
        expectQuotationItemsToMatch(updated, [...quotation.items, newItem]);
    });

    it("deve adicionar uma linha (novo item na cotação) reutilizando uma referência existente sem atualizar seus dados", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        const existingReference = fullQuotation.items[0].item_reference;

        const position = Math.max(...fullQuotation.items.map((item) => item.item_values.position)) + 1;

        const newItem: UpdateQuotation["items"][number] = {
            item_reference: { ...existingReference, description: "Descrição adulterada" },
            item_values: fakeItemValues(position, { quantity: 1, unit_price: 8 }),
            reference_links: [],
        };

        const payload = quotationUpdatePayloadUtils.addQuotationItem(quotation, newItem);

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;
        expectQuotationItemsToMatch(updated, [...quotation.items, { ...newItem, item_reference: existingReference }]);
    });

    it("deve remover uma linha e seus valores sem remover a referência do item", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        // escolhe a primeira linha para remover (quotation_link)
        const removedItem = fullQuotation.items[0];

        // mantém as linhas restantes para comparação após a atualização
        const remainingItems = fullQuotation.items.slice(1);

        const payload = quotationUpdatePayloadUtils.removeQuotationItem(
            quotation,
            removedItem.quotation_link_id,
        );

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;
        expectQuotationItemsToMatch(updated, remainingItems);
        expect(context.repositories.quotation.links.getById(removedItem.quotation_link_id)).toBeUndefined(); // o vínculo/linha (quotation_link) deve ser removido
        expect(context.repositories.item.values.getById(removedItem.item_values.id!)).toBeUndefined(); // os valores do item devem ser removidos
        expect(context.repositories.item.reference.getByIdWithoutLinks(removedItem.item_reference.id!)).toBeDefined(); // a referência do item não deve ser removida
    });

    it("deve atualizar um item_values de um item/linha com sucesso", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        // escolhe a primeira linha para alterar o item_values
        const editItem = fullQuotation.items[0];

        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            editItem.quotation_link_id,
            {
                ...editItem,
                item_values: fakeItemValues(editItem.item_values.position, { quantity: 30, boarding: 19, delivery: 25, unit_price: 1.2 })
            }
        );

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;

        expectQuotationItemsToMatch(updated, payload.items);
    })

    it("deve persistir a opção de frete de compra antes da margem", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const item = fullQuotation.items[0];
        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            item.quotation_link_id,
            {
                item_values: {
                    purchase_shipping_before_markup: true,
                },
            },
        );

        const result = context.services.quotation.update(payload);
        expect(result.success).toBe(true);
        if (!result.success || !result.data) return;

        const updatedItem = result.data.items.find(
            (entry) => entry.quotation_link_id === item.quotation_link_id,
        );
        expect(updatedItem?.item_values.purchase_shipping_before_markup).toBe(true);
        expect(context.repositories.item.values.getById(item.item_values.id!)
            ?.purchase_shipping_before_markup).toBe(true);
    });

    it("deve persistir a opção de frete de envio antes da margem", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const item = fullQuotation.items[0];
        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            item.quotation_link_id,
            {
                item_values: {
                    customer_shipping_before_markup: true,
                },
            },
        );

        const result = context.services.quotation.update(payload);
        expect(result.success).toBe(true);
        if (!result.success || !result.data) return;

        const updatedItem = result.data.items.find(
            (entry) => entry.quotation_link_id === item.quotation_link_id,
        );
        expect(updatedItem?.item_values.customer_shipping_before_markup).toBe(true);
        expect(context.repositories.item.values.getById(item.item_values.id!)
            ?.customer_shipping_before_markup).toBe(true);
    });

    it("deve persistir zero como prazo de entrega", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const item = fullQuotation.items[0];

        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            item.quotation_link_id,
            { item_values: { delivery: 0 } },
        );

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;
        const updatedItem = updated.items.find((entry) => entry.quotation_link_id === item.quotation_link_id);

        expect(updatedItem?.item_values.delivery).toBe(0);
    });

    it("deve salvar e depois remover um desconto nos valores do item", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const item = fullQuotation.items[0];
        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            item.quotation_link_id,
            {
                item_values: {
                    discount_value: 10.33,
                    discount_type: "percentage",
                },
            },
        );

        const updatedResult = context.services.quotation.update(payload);
        expect(updatedResult.success).toBe(true);
        if (!updatedResult.success) return;

        const updated = updatedResult.data as QuotationFull;
        const updatedItem = updated.items.find((entry) => entry.quotation_link_id === item.quotation_link_id);
        expect(updatedItem?.item_values).toMatchObject({
            discount_value: 10.33,
            discount_type: "percentage",
        });

        const clearPayload = quotationUpdatePayloadUtils.editQuotationItem(
            quotationUpdatePayloadUtils.makeQuotationUpdatePayload(updated),
            item.quotation_link_id,
            { item_values: { discount_value: undefined } },
        );
        const clearedResult = context.services.quotation.update(clearPayload);
        expect(clearedResult.success).toBe(true);
        if (!clearedResult.success) return;

        const clearedItem = (clearedResult.data as QuotationFull).items
            .find((entry) => entry.quotation_link_id === item.quotation_link_id);
        expect(clearedItem?.item_values.discount_value).toBeNull();
    });

    it("deve atualizar tag e preservá-la quando não for enviada em uma atualização", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);
        const item = fullQuotation.items[0];
        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            item.quotation_link_id,
            { item_values: { tag: 3 } },
        );

        const updateResult = context.services.quotation.update(payload);
        expect(updateResult.success).toBe(true);
        if (!updateResult.success) return;

        const updatedQuotation = updateResult.data as QuotationFull;
        const updatedItem = updatedQuotation.items.find((entry) => entry.quotation_link_id === item.quotation_link_id);
        expect(updatedItem?.item_values.tag).toBe(3);

        const payloadWithoutTag = quotationUpdatePayloadUtils.editQuotationItem(
            quotationUpdatePayloadUtils.makeQuotationUpdatePayload(updatedQuotation),
            item.quotation_link_id,
            { item_values: { tag: undefined } },
        );
        const secondUpdateResult = context.services.quotation.update(payloadWithoutTag);

        expect(secondUpdateResult.success).toBe(true);
        if (!secondUpdateResult.success) return;

        const resultItem = (secondUpdateResult.data as QuotationFull).items.find(
            (entry) => entry.quotation_link_id === item.quotation_link_id,
        );
        expect(resultItem?.item_values.tag).toBe(3);
    });

    it("deve atualizar as posições item_values, o item 1 ganhar a segunda posição e o item 2 ganhar a primeira posição com sucesso", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        const itemOne = fullQuotation.items[0];
        const itemTwo = fullQuotation.items[1];

        // payload onde troca a posição do item 1 com o item 2
        const payloadWithItemOneMoved = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            itemOne.quotation_link_id,
            { item_values: { position: itemTwo.item_values.position } },
        );

        // payload onde troca a posição do item 2 com o item 1
        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            payloadWithItemOneMoved,
            itemTwo.quotation_link_id,
            { item_values: { position: itemOne.item_values.position } },
        );

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;

        expect(updated.items.map((item) => item.quotation_link_id)).toEqual([
            itemTwo.quotation_link_id,
            itemOne.quotation_link_id,
        ]);
        expect(updated.items.map((item) => item.item_values.position)).toEqual([
            itemOne.item_values.position,
            itemTwo.item_values.position,
        ]);
        expect(updated.items.map((item) => item.item_values.id)).toEqual([
            itemTwo.item_values.id,
            itemOne.item_values.id,
        ]);

    });

    it("deve atualizar um item/linha com um novo item_reference com sucesso", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        // escolhe a primeira linha para alterar o item_reference
        const editItem = fullQuotation.items[0];

        const itemReferenceEmpty: Partial<ItemReference> = {
            id: undefined,
            description: undefined,
            internal_code: undefined,
            manufacturer_code: undefined,
            ncm: undefined,
            notes: undefined,
            created_at: undefined,
            updated_at: undefined,
        };

        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            editItem.quotation_link_id,
            {
                ...editItem,
                item_reference: { ...itemReferenceEmpty, description: "Descrição alterada", },
                reference_links: [{ content: "https://example.com/novo-link" }],
            }
        );

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;
        const expectedItems = payload.items.map((item) => item.quotation_link_id === editItem.quotation_link_id
            ? {
                ...item,
                item_reference: { description: "Descrição alterada" },
                item_values: {
                    ...item.item_values,
                    item_reference_id: updated.items.find(
                        (updatedItem) => updatedItem.quotation_link_id === editItem.quotation_link_id,
                    )?.item_reference.id,
                },
            }
            : item);

        expectQuotationItemsToMatch(updated, expectedItems);

        const updatedItem = updated.items.find((item) => item.quotation_link_id === editItem.quotation_link_id);
        expect(updatedItem?.item_reference.id).toBeDefined();
        expect(updatedItem?.item_reference.id).not.toBe(editItem.item_reference.id);
        expect(updatedItem?.item_values.item_reference_id).toBe(updatedItem?.item_reference.id);
        expect(
            context.repositories.item.values.getById(editItem.item_values.id!)?.item_reference_id,
        ).toBe(updatedItem?.item_reference.id);
    });


    it("deve atualizar um item/linha com usando outro item_reference existente com sucesso", () => {
        const quotation = quotationUpdatePayloadUtils.makeQuotationUpdatePayload(fullQuotation);

        const anotherItem = fullQuotation.items[1];
        const anotherItemReference = anotherItem.item_reference;
        const anotherItemReferenceId = anotherItemReference.id!;

        // escolhe a primeira linha para alterar o item_reference
        const editItem = fullQuotation.items[0];

        const payload = quotationUpdatePayloadUtils.editQuotationItem(
            quotation,
            editItem.quotation_link_id,
            {
                item_reference: {
                    id: anotherItemReferenceId,
                    description: "Descrição adulterada",
                },
                reference_links: [{ content: "https://example.com/link-adulterado" }],
            },
        );

        const result = context.services.quotation.update(payload);

        expect(result.success).toBe(true);
        if (!result.success) return;

        const updated = result.data as QuotationFull;
        const updatedItem = updated.items.find((item) => item.quotation_link_id === editItem.quotation_link_id);
        const updatedAnotherItem = updated.items.find((item) => item.quotation_link_id === anotherItem.quotation_link_id);

        expect(updatedItem?.item_reference.id).toBe(anotherItemReferenceId);
        expect(updatedItem?.item_reference.description).toBe(anotherItemReference.description);
        expect(updatedItem?.reference_links).toEqual(anotherItem.reference_links);
        expect(updatedAnotherItem?.item_reference.id).toBe(anotherItemReferenceId);
        expect(updatedItem?.item_values.item_reference_id).toBe(anotherItemReferenceId);
        expect(
            context.repositories.item.values.getById(editItem.item_values.id!)?.item_reference_id,
        ).toBe(anotherItemReferenceId);

    });

});
