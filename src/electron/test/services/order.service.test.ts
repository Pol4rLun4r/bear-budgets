/// <reference types="vitest/globals" />

import { createDatabase } from "../../db/connection.js";
import { createServices } from "../../services/index.js";

describe("order service", () => {
    let db: ReturnType<typeof createDatabase>;
    let service: ReturnType<typeof createServices>["order"];

    beforeEach(() => {
        db = createDatabase(":memory:");
        service = createServices(db).order;
    });

    afterEach(() => {
        db.close();
    });

    it("requires a description and applies the configured default status", () => {
        const invalid = service.create({ description: "  ", attachments: [] });
        expect(invalid).toMatchObject({
            success: false,
            code: "ORDER_DESCRIPTION_REQUIRED",
        });

        const created = service.create({
            description: "  Reposição de material  ",
            attachments: [],
        });

        expect(created).toMatchObject({
            success: true,
            data: {
                description: "Reposição de material",
                status_id: "requested",
                external_reference: null,
                brand: null,
                supplier: null,
                payment_condition: null,
                request_date: null,
                deadline_days: null,
            },
        });
    });

    it("stores and updates carrier and freight details", () => {
        const created = service.create({
            description: "Pedido com transporte",
            carrier: "Transportadora Aurora",
            freight_type: "CIF",
            freight_note: "Entrega agendada no período da manhã.",
            attachments: [],
        });
        if (!created.success || !created.data) {
            throw new Error("O pedido de transporte não foi criado.");
        }

        expect(created.data).toMatchObject({
            carrier: "Transportadora Aurora",
            freight_type: "CIF",
            freight_note: "Entrega agendada no período da manhã.",
        });

        const updated = service.update({
            id: created.data.id,
            description: created.data.description,
            status_id: created.data.status_id,
            carrier: "Transportadora Horizonte",
            freight_type: "FOB",
            freight_note: "Cliente retira na filial.",
            attachments: [],
        });

        expect(updated).toMatchObject({
            success: true,
            data: {
                carrier: "Transportadora Horizonte",
                freight_type: "FOB",
                freight_note: "Cliente retira na filial.",
            },
        });
    });

    it("stores and updates a free-text payment condition", () => {
        const created = service.create({
            description: "Reposição de material",
            payment_condition: "Pagamento em até 38 dias",
            attachments: [],
        });
        if (!created.success || !created.data) {
            throw new Error("O pedido de teste não foi criado.");
        }

        expect(created.data.payment_condition).toBe("Pagamento em até 38 dias");

        const updated = service.update({
            id: created.data.id,
            description: created.data.description,
            status_id: created.data.status_id,
            payment_condition: "Pagamento em duas parcelas",
            attachments: [],
        });
        expect(updated).toMatchObject({
            success: true,
            data: { payment_condition: "Pagamento em duas parcelas" },
        });
    });

    it("deletes an order and compacts the remaining positions in its Kanban column", () => {
        const orderIds = ["Primeiro", "Remover", "Último"].map((description) => {
            const result = service.create({ description, attachments: [] });
            if (!result.success || !result.data) {
                throw new Error(`O pedido "${description}" não foi criado.`);
            }
            return result.data.id;
        });

        expect(service.delete(orderIds[1])).toEqual({ success: true, data: true });
        const remainingOrders = service.getAll();
        if (!remainingOrders.success) throw new Error("Os pedidos restantes não foram carregados.");
        expect(remainingOrders.data.map(({ id, position }) => ({ id, position }))).toEqual([
            { id: orderIds[2], position: 0 },
            { id: orderIds[0], position: 1 },
        ]);
        expect(service.delete(orderIds[1])).toMatchObject({
            success: false,
            code: "ORDER_NOT_FOUND",
        });
    });

    it("searches order number, reference, description, brand, supplier and notes", () => {
        const created = service.create({
            description: "Conjunto hidráulico especial",
            external_reference: "EXT-4827",
            brand: "Marca Aurora",
            margin_note: "Faixa de margem",
            supplier: "Fornecedor Horizonte",
            notes: "Separar caixa azul",
            attachments: [],
        });
        if (!created.success || !created.data) throw new Error("O pedido de teste não foi criado.");

        for (const query of [
            "4827",
            "hidráulico",
            "auror",
            "horiz",
            "caixa azul",
            "Faixa de margem",
            String(created.data.id),
        ]) {
            expect(service.getAll({ query }).data).toContainEqual(
                expect.objectContaining({ id: created.data.id }),
            );
        }

        const updated = service.update({
            id: created.data.id,
            description: created.data.description,
            status_id: created.data.status_id,
            notes: "Revisar antes do envio",
            attachments: [],
        });
        expect(updated.success).toBe(true);
        expect(service.getAll({ query: "envio" }).data).toContainEqual(
            expect.objectContaining({ id: created.data.id }),
        );
    });

    it("pages list and Kanban orders and searches only selected fields", () => {
        const createdIds: number[] = [];
        for (let index = 1; index <= 25; index += 1) {
            const result = service.create({
                description: `Pedido catálogo ${index}`,
                brand: index === 1 ? "Marca exclusiva" : "Marca comum",
                attachments: [],
            });
            if (!result.success || !result.data) throw new Error("O pedido de teste não foi criado.");
            createdIds.push(result.data.id);
        }

        const firstListPage = service.getListPage({
            page: 1,
            finalized: false,
            query: "",
            searchFields: ["number"],
        });
        expect(firstListPage).toMatchObject({
            success: true,
            data: { page: 1, pageSize: 20, totalCount: 25, items: expect.any(Array) },
        });
        if (!firstListPage.success) throw new Error("A primeira página não foi carregada.");
        expect(firstListPage.data.items).toHaveLength(20);
        expect(firstListPage.data.items[0]).not.toHaveProperty("attachments");

        const secondListPage = service.getListPage({
            page: 2,
            finalized: false,
            query: "",
            searchFields: ["number"],
        });
        expect(secondListPage).toMatchObject({
            success: true,
            data: { page: 2, pageSize: 20, totalCount: 25 },
        });
        if (!secondListPage.success) throw new Error("A segunda página não foi carregada.");
        expect(secondListPage.data.items).toHaveLength(5);
        expect(secondListPage.data.items[0].id).toBe(createdIds[4]);

        const kanbanPage = service.getStatusPage({
            page: 1,
            statusId: "requested",
            query: "",
            searchFields: ["number"],
        });
        expect(kanbanPage).toMatchObject({
            success: true,
            data: { page: 1, pageSize: 10, totalCount: 25 },
        });

        expect(service.getListPage({
            page: 1,
            finalized: false,
            query: "exclusiva",
            searchFields: ["supplier"],
        })).toMatchObject({
            success: true,
            data: { totalCount: 0, items: [] },
        });
        const finalized = service.create({
            description: "Pedido finalizado na lista",
            status_id: "delivered",
            attachments: [],
        });
        if (!finalized.success) throw new Error("O pedido finalizado não foi criado.");
        expect(service.getListPage({
            page: 1,
            finalized: false,
            query: "",
            searchFields: ["number"],
        })).toMatchObject({ success: true, data: { totalCount: 25 } });
        expect(service.getListPage({
            page: 1,
            finalized: true,
            query: "",
            searchFields: ["number"],
        })).toMatchObject({ success: true, data: { totalCount: 1 } });
        expect(service.getListPage({
            page: 0,
            finalized: false,
            query: "",
            searchFields: [],
        })).toMatchObject({ success: false, code: "INVALID_ORDER_PAGE" });
        expect(service.getListPage({
            page: 1,
            finalized: false,
            query: "termo",
            searchFields: ["unknown" as OrderSearchField],
        })).toMatchObject({ success: false, code: "INVALID_ORDER_SEARCH_FIELDS" });
        expect(service.getListPage({
            page: 1,
            finalized: false,
            query: "termo",
            searchFields: ["brand", "supplier"],
        })).toMatchObject({ success: true });
        expect(service.getListPage({
            page: 1,
            finalized: false,
            query: "exclusiva",
            searchFields: ["brand"],
        })).toMatchObject({
            success: true,
            data: { totalCount: 1 },
        });
        expect(service.getListPage({
            page: 1,
            finalized: false,
            query: "exclusiva",
            searchFields: [],
        })).toMatchObject({
            success: true,
            data: { totalCount: 0, items: [] },
        });
    });

    it("sorts list orders by delivery forecast with overdue orders always first", () => {
        const createOrder = (
            description: string,
            requestDate: string | null,
            deadlineDays: number | null,
        ) => {
            const result = service.create({
                description,
                request_date: requestDate,
                deadline_days: deadlineDays,
                attachments: [],
            });
            if (!result.success || !result.data) {
                throw new Error(`O pedido "${description}" não foi criado.`);
            }
            return result.data.id;
        };
        const overdueId = createOrder("Atrasado", "2020-01-01", 1);
        const nearestId = createOrder("Mais próximo", "2099-01-01", 1);
        const farthestId = createOrder("Mais distante", "2101-01-01", 1);
        const noForecastId = createOrder("Sem previsão", null, null);
        const listFilter = {
            page: 1,
            finalized: false,
            query: "",
            searchFields: ["number"] as OrderSearchField[],
        };

        const nearest = service.getListPage({ ...listFilter, deliverySort: "nearest" });
        const farthest = service.getListPage({ ...listFilter, deliverySort: "farthest" });

        if (!nearest.success || !farthest.success) {
            throw new Error("Os pedidos não puderam ser ordenados por previsão.");
        }
        expect(nearest.data.items.map((order) => order.id)).toEqual([
            overdueId,
            nearestId,
            farthestId,
            noForecastId,
        ]);
        expect(farthest.data.items.map((order) => order.id)).toEqual([
            overdueId,
            farthestId,
            nearestId,
            noForecastId,
        ]);
        expect(service.getListPage({
            ...listFilter,
            deliverySort: "invalid" as OrderDeliverySort,
        })).toMatchObject({ success: false, code: "INVALID_ORDER_DELIVERY_SORT" });
    });

    it("returns only orders due within the calendar range and the requested completion state", () => {
        const first = service.create({
            description: "Pedido deste mês",
            request_date: "2026-03-01",
            deadline_days: 5,
            attachments: [],
        });
        const second = service.create({
            description: "Pedido fora do intervalo",
            request_date: "2026-03-10",
            deadline_days: 10,
            attachments: [],
        });
        const finalized = service.create({
            description: "Pedido finalizado",
            status_id: "delivered",
            request_date: "2026-03-01",
            deadline_days: 5,
            attachments: [],
        });
        if (!first.success || !first.data || !second.success || !second.data || !finalized.success || !finalized.data) {
            throw new Error("Os pedidos de teste não foram criados.");
        }

        const result = service.getCalendarRange({
            query: "",
            searchFields: ["number"],
            startDate: "2026-03-01",
            endDate: "2026-03-07",
            finalized: false,
        });
        expect(result).toMatchObject({ success: true, data: [{ id: first.data.id }] });
        expect(service.getCalendarRange({
            query: "",
            searchFields: ["number"],
            startDate: "2026-03-01",
            endDate: "2026-03-07",
            finalized: true,
        })).toMatchObject({ success: true, data: [{ id: finalized.data.id }] });
        expect(service.getCalendarRange({
            query: "",
            searchFields: ["number"],
            startDate: "2026-02-31",
            endDate: "2026-03-07",
            finalized: false,
        })).toMatchObject({ success: false, code: "INVALID_ORDER_DATE_RANGE" });
        expect(service.getCalendarRange({
            query: "",
            searchFields: ["number"],
            startDate: "2026-03-01",
            endDate: "2026-04-15",
            finalized: false,
        })).toMatchObject({ success: false, code: "INVALID_ORDER_DATE_RANGE" });
        expect(second.data.id).not.toBe(first.data.id);
    });

    it("moves orders between status columns and persists the requested position", () => {
        const create = (description: string, status_id?: string) => {
            const result = service.create({ description, status_id, attachments: [] });
            if (!result.success || !result.data) throw new Error("O pedido de teste não foi criado.");
            return result.data;
        };
        const first = create("Pedido A");
        const second = create("Pedido B");
        const analysisTop = create("Pedido C", "analysis");

        const moved = service.move({
            id: first.id,
            statusId: "analysis",
            position: 0,
            targetOrderId: analysisTop.id,
            insertAfter: false,
        });

        expect(moved).toMatchObject({
            success: true,
            data: { id: first.id, status_id: "analysis", position: 0 },
        });
        expect(service.getAll({ statusId: "analysis" }).data).toMatchObject([
            { id: first.id, position: 0 },
            { id: analysisTop.id, position: 1 },
        ]);
        expect(service.getAll({ statusId: "requested" }).data).toMatchObject([
            { id: second.id, position: 0 },
        ]);
    });

    it("rejects links to missing quotations and unknown statuses", () => {
        expect(service.create({
            description: "Pedido sem orçamento",
            linked_quotation_id: 999_999,
            attachments: [],
        })).toMatchObject({
            success: false,
            code: "QUOTATION_NOT_FOUND",
        });
        expect(service.create({
            description: "Pedido com status inválido",
            status_id: "missing",
            attachments: [],
        })).toMatchObject({
            success: false,
            code: "INVALID_ORDER_STATUS",
        });
    });

    it("lists orders linked to the requested quotations", () => {
        const quotationIds = [1, 2].map(() => Number(
            db.prepare("INSERT INTO quotations (amount) VALUES (0)").run().lastInsertRowid,
        ));
        const linkedOrder = service.create({
            description: "Pedido vinculado",
            linked_quotation_id: quotationIds[0],
            attachments: [],
        });
        const otherLinkedOrder = service.create({
            description: "Outro pedido vinculado",
            linked_quotation_id: quotationIds[1],
            attachments: [],
        });
        const unlinkedOrder = service.create({
            description: "Pedido sem vínculo",
            attachments: [],
        });
        if (
            !linkedOrder.success || !linkedOrder.data
            || !otherLinkedOrder.success || !otherLinkedOrder.data
            || !unlinkedOrder.success || !unlinkedOrder.data
        ) {
            throw new Error("Os pedidos de teste não foram criados.");
        }

        expect(service.getAll({ linkedQuotationIds: [quotationIds[0]] })).toMatchObject({
            success: true,
            data: [{ id: linkedOrder.data.id, description: "Pedido vinculado" }],
        });
        expect(service.getAll({ linkedQuotationIds: quotationIds })).toMatchObject({
            success: true,
            data: [
                { id: otherLinkedOrder.data.id },
                { id: linkedOrder.data.id },
            ],
        });
        expect(service.getAll({ linkedQuotationIds: [] })).toMatchObject({
            success: true,
            data: [],
        });
        expect(service.getAll({ linkedQuotationIds: [0] })).toMatchObject({
            success: false,
            code: "INVALID_ORDER_QUOTATION_FILTER",
        });
        expect(service.getAll({ linkedQuotationIds: Array.from({ length: 101 }, (_, index) => index + 1) }))
            .toMatchObject({
                success: false,
                code: "INVALID_ORDER_QUOTATION_FILTER",
            });
        expect(unlinkedOrder.data.id).not.toBe(linkedOrder.data.id);
    });
});
