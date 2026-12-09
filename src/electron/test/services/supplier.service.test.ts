import { createDatabase } from "../../db/connection.js";
import { createServices } from "../../services/index.js";

describe("supplier service", () => {
    let db: ReturnType<typeof createDatabase>;
    let services: ReturnType<typeof createServices>;

    beforeEach(() => {
        db = createDatabase(":memory:");
        services = createServices(db);
    });

    afterEach(() => {
        db.close();
    });

    it("creates, reads and updates a supplier with extra fields", () => {
        const created = services.supplier.create({
            name: "  Horizonte Distribuição  ",
            notes: "  Fornecedor preferencial  ",
            fields: [
                { name: "E-mail", value: " compras@horizonte.com " },
                { name: "Telefone", value: "+55 11 99999-0000" },
            ],
        });

        expect(created).toMatchObject({
            success: true,
            data: {
                name: "Horizonte Distribuição",
                notes: "Fornecedor preferencial",
                order_count: 0,
                fields: [
                    { name: "E-mail", value: "compras@horizonte.com", position: 0 },
                    { name: "Telefone", value: "+55 11 99999-0000", position: 1 },
                ],
            },
        });

        if (!created.success) throw new Error("O fornecedor não foi criado.");

        const updated = services.supplier.update({
            id: created.data.id,
            name: "Horizonte Norte",
            notes: null,
            fields: [{ name: "CNPJ", value: "12.345.678/0001-90" }],
        });

        expect(updated).toMatchObject({
            success: true,
            data: {
                name: "Horizonte Norte",
                notes: null,
                fields: [{ name: "CNPJ", value: "12.345.678/0001-90", position: 0 }],
            },
        });
    });

    it("rejects duplicate names and more than 100 extra fields", () => {
        const created = services.supplier.create({ name: "Fornecedor ABC", fields: [] });
        expect(created.success).toBe(true);

        expect(services.supplier.create({ name: " fornecedor abc ", fields: [] })).toMatchObject({
            success: false,
            code: "SUPPLIER_NAME_ALREADY_EXISTS",
        });

        const fields = Array.from({ length: 101 }, (_, index) => ({
            name: `Campo ${index + 1}`,
            value: `Valor ${index + 1}`,
        }));
        expect(services.supplier.create({ name: "Outro fornecedor", fields })).toMatchObject({
            success: false,
            code: "SUPPLIER_FIELDS_LIMIT",
        });
    });

    it("blocks deletion while associated with an order and reports the usage", () => {
        const created = services.supplier.create({
            name: "Fornecedor Horizonte",
            fields: [{ name: "E-mail", value: "horizonte@example.com" }],
        });
        if (!created.success) throw new Error("O fornecedor não foi criado.");

        const order = services.order.create({
            description: "Compra de componentes",
            supplier: created.data.name,
            supplier_id: created.data.id,
            attachments: [],
        });
        if (!order.success || !order.data) throw new Error("O pedido não foi criado.");

        const deleted = services.supplier.delete({
            id: created.data.id,
            expectedOrderCount: 0,
        });

        expect(deleted).toMatchObject({
            success: false,
            code: "SUPPLIER_USAGE_CHANGED",
        });
        expect(deleted.data).toContain(`#${order.data.id}`);

        const blocked = services.supplier.delete({
            id: created.data.id,
            expectedOrderCount: 1,
        });
        expect(blocked).toMatchObject({
            success: false,
            code: "SUPPLIER_IN_USE",
        });
        expect(blocked.data).toContain(`#${order.data.id}`);

        expect(services.supplier.getById(created.data.id)).toMatchObject({
            success: true,
            data: { order_count: 1 },
        });
    });

    it("deletes an unused supplier", () => {
        const created = services.supplier.create({ name: "Fornecedor sem uso", fields: [] });
        if (!created.success) throw new Error("O fornecedor não foi criado.");

        expect(services.supplier.delete({
            id: created.data.id,
            expectedOrderCount: 0,
        })).toEqual({
            success: true,
            data: { deleted: true, order_count: 0 },
        });

        expect(services.supplier.getById(created.data.id)).toEqual({
            success: true,
            data: undefined,
        });
    });
});
