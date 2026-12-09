/// <reference types="vitest/globals" />

import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { createDatabase } from "../../db/connection.js";
import { createFakeData } from "../../utils/createFakeData.js";
import { fakeItens } from "../fakeItens.js";

describe("createFakeData", () => {
    it("cria orçamentos, pedidos e anexos de teste associados", async () => {
        const previousNodeEnv = process.env.NODE_ENV;
        process.env.NODE_ENV = "development";

        const db = createDatabase(":memory:");
        const dataDirectory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-fake-data-"));

        try {
            await createFakeData(db, dataDirectory);

            const quotations = db.prepare("SELECT COUNT(*) AS count FROM quotations").get() as { count: number };
            const itemReferences = db.prepare("SELECT COUNT(*) AS count FROM item_references").get() as { count: number };
            const quotationLinks = db.prepare("SELECT COUNT(*) AS count FROM quotation_links").get() as { count: number };
            const quotationAttachments = db.prepare(`
                SELECT COUNT(*) AS count, COUNT(DISTINCT quotation_id) AS quotation_count
                FROM quotation_attachments
            `).get() as { count: number; quotation_count: number };
            const orders = db.prepare(`
                SELECT COUNT(*) AS count, COUNT(DISTINCT status_id) AS status_count,
                    SUM(linked_quotation_id IS NOT NULL) AS linked_count
                FROM orders
            `).get() as { count: number; status_count: number; linked_count: number };
            const orderAttachments = db.prepare(`
                SELECT COUNT(*) AS count, COUNT(DISTINCT orders.id) AS order_count
                FROM orders, json_each(orders.attachments_json)
            `).get() as { count: number; order_count: number };
            const suppliers = db.prepare(`
                SELECT COUNT(*) AS count,
                    (SELECT COUNT(*) FROM supplier_fields) AS field_count
                FROM suppliers
            `).get() as { count: number; field_count: number };
            const freightData = db.prepare(`
                SELECT
                    SUM(carrier IS NOT NULL) AS carrier_count,
                    SUM(freight_type IN ('FOB', 'CIF')) AS freight_type_count
                FROM orders
            `).get() as { carrier_count: number; freight_type_count: number };
            const supplierConsistency = db.prepare(`
                SELECT COUNT(*) AS mismatched_count
                FROM orders o
                LEFT JOIN suppliers s ON s.id = o.supplier_id
                WHERE o.supplier_id IS NOT NULL
                    AND (o.supplier IS NULL OR o.supplier != s.name)
            `).get() as { mismatched_count: number };
            const dateDistribution = db.prepare(`
                SELECT
                    COUNT(DISTINCT strftime('%Y-%m', created_at)) AS month_count,
                    julianday(MAX(created_at)) - julianday(MIN(created_at)) AS date_span_days,
                    SUM(created_at >= date('now', 'localtime', '-29 days')) AS recent_count
                FROM quotations
            `).get() as {
                month_count: number;
                date_span_days: number;
                recent_count: number;
            };

            expect(quotations.count).toBe(500);
            expect(itemReferences.count).toBe(fakeItens.length);
            expect(quotationLinks.count).toBeGreaterThanOrEqual(500);
            expect(quotationAttachments.count).toBeGreaterThanOrEqual(20);
            expect(quotationAttachments.quotation_count).toBeLessThanOrEqual(20);
            expect(orders.count).toBeGreaterThanOrEqual(100);
            expect(orders.status_count).toBeGreaterThanOrEqual(3);
            expect(orders.linked_count).toBeGreaterThan(0);
            expect(suppliers.count).toBe(5);
            expect(suppliers.field_count).toBeGreaterThanOrEqual(15);
            expect(freightData.carrier_count).toBeGreaterThan(0);
            expect(freightData.freight_type_count).toBe(orders.count);
            expect(supplierConsistency.mismatched_count).toBe(0);
            expect(orderAttachments.count).toBeGreaterThanOrEqual(orders.count);
            expect(orderAttachments.order_count).toBe(orders.count);
            expect(dateDistribution.month_count).toBeGreaterThanOrEqual(10);
            expect(dateDistribution.date_span_days).toBeGreaterThan(300);
            expect(dateDistribution.recent_count).toBeGreaterThan(0);

            const quotationAttachment = db.prepare(`
                SELECT quotation_id, storage_name, mime_type
                FROM quotation_attachments LIMIT 1
            `).get() as { quotation_id: number; storage_name: string; mime_type: string };
            const orderWithAttachment = db.prepare(`
                SELECT id, attachments_json FROM orders
                WHERE json_array_length(attachments_json) > 0 LIMIT 1
            `).get() as { id: number; attachments_json: string };
            const orderAttachment = JSON.parse(orderWithAttachment.attachments_json) as OrderAttachment[];

            expect(quotationAttachment.mime_type).toBe("text/plain");
            await expect(readFile(path.join(
                dataDirectory,
                "attachments",
                "quotations",
                String(quotationAttachment.quotation_id),
                quotationAttachment.storage_name,
            ), "utf8")).resolves.toContain("Anexo de teste do orçamento");
            expect(orderAttachment[0]?.mime_type).toBe("text/plain");
            await expect(readFile(path.join(
                dataDirectory,
                "attachments",
                "orders",
                String(orderWithAttachment.id),
                orderAttachment[0]!.storage_name,
            ), "utf8")).resolves.toContain("Anexo de teste do pedido");
        } finally {
            db.close();
            await rm(dataDirectory, { recursive: true, force: true });
            if (previousNodeEnv === undefined) {
                delete process.env.NODE_ENV;
            } else {
                process.env.NODE_ENV = previousNodeEnv;
            }
        }
    });
});
