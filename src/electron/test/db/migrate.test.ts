/// <reference types="vitest/globals" />

import Database from "better-sqlite3";
import { runMigrations } from "../../db/migrate.js";

describe("runMigrations", () => {
    it("preserva o banco legado e não mexe em boarding", () => {
        const db = new Database(":memory:");
        db.pragma("foreign_keys = ON");

        db.exec(`
            CREATE TABLE item_references (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE item_values (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                item_reference_id INTEGER NOT NULL,
                position INTEGER NOT NULL,
                quantity INTEGER,
                unit_price REAL,
                markup TEXT,
                purchase_shipping REAL,
                ipi REAL,
                st REAL,
                boarding TEXT,
                extra_value REAL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (item_reference_id) REFERENCES item_references(id) ON DELETE CASCADE
            );
        `);

        db.exec(`
            INSERT INTO item_references (description) VALUES ('Ref 1'), ('Ref 2');

            INSERT INTO item_values (
                item_reference_id, position, quantity, unit_price, markup, purchase_shipping, ipi, st, boarding, extra_value, created_at, updated_at
            ) VALUES
                (1, 1, 1, 10.0, NULL, NULL, NULL, NULL, '3 dias úteis', NULL, '2024-01-01', '2024-01-01'),
                (2, 1, 1, 12.0, NULL, NULL, NULL, NULL, '7', NULL, '2024-01-01', '2024-01-01'),
                (2, 2, 1, 15.0, NULL, NULL, NULL, NULL, 12, NULL, '2024-01-01', '2024-01-01');
        `);

        runMigrations(db);

        const boardingColumn = db.prepare("PRAGMA table_info(item_values)").all() as Array<{ name: string; type: string }>;
        const rows = db.prepare("SELECT id, boarding FROM item_values ORDER BY id").all() as Array<{ id: number; boarding: string | number | null }>;

        expect(boardingColumn.find((column) => column.name === "boarding")?.type).toBe("TEXT");
        expect(boardingColumn.find((column) => column.name === "delivery")?.type).toBe("INTEGER");
        expect(rows).toEqual([
            { id: 1, boarding: "3 dias úteis" },
            { id: 2, boarding: "7" },
            { id: 3, boarding: "12" },
        ]);

        const deliveryRows = db.prepare("SELECT id, delivery FROM item_values ORDER BY id").all() as Array<{ id: number; delivery: number | null }>;
        expect(deliveryRows).toEqual([
            { id: 1, delivery: null },
            { id: 2, delivery: null },
            { id: 3, delivery: null },
        ]);

        const tagRows = db.prepare("SELECT id, tag FROM item_values ORDER BY id").all() as Array<{ id: number; tag: number }>;
        expect(tagRows).toEqual([
            { id: 1, tag: 0 },
            { id: 2, tag: 0 },
            { id: 3, tag: 0 },
        ]);
        expect(() => db.prepare("UPDATE item_values SET tag = 4 WHERE id = 1").run()).toThrow();
        expect(() => db.prepare("UPDATE item_values SET tag = NULL WHERE id = 1").run()).toThrow();
        const shippingPositionRows = db.prepare(`
            SELECT id, purchase_shipping_before_markup
            FROM item_values
            ORDER BY id
        `).all() as Array<{ id: number; purchase_shipping_before_markup: number }>;
        expect(shippingPositionRows).toEqual([
            { id: 1, purchase_shipping_before_markup: 0 },
            { id: 2, purchase_shipping_before_markup: 0 },
            { id: 3, purchase_shipping_before_markup: 0 },
        ]);
        const customerShippingPositionRows = db.prepare(`
            SELECT id, customer_shipping_before_markup
            FROM item_values
            ORDER BY id
        `).all() as Array<{ id: number; customer_shipping_before_markup: number }>;
        expect(customerShippingPositionRows).toEqual([
            { id: 1, customer_shipping_before_markup: 0 },
            { id: 2, customer_shipping_before_markup: 0 },
            { id: 3, customer_shipping_before_markup: 0 },
        ]);
        expect(() => db.prepare(`
            UPDATE item_values SET customer_shipping_before_markup = 2 WHERE id = 1
        `).run()).toThrow();
        expect(() => db.prepare(`
            UPDATE item_values SET purchase_shipping_before_markup = 2 WHERE id = 1
        `).run()).toThrow();
        const discountColumns = db.prepare("PRAGMA table_info(item_values)").all() as Array<{ name: string; dflt_value: string | null }>;
        expect(discountColumns.find((column) => column.name === "discount_value")).toMatchObject({
            name: "discount_value",
        });
        expect(discountColumns.find((column) => column.name === "discount_type")).toMatchObject({
            name: "discount_type",
            dflt_value: "'fixed'",
        });
        expect(db.prepare("SELECT discount_value, discount_type FROM item_values WHERE id = 1").get()).toEqual({
            discount_value: null,
            discount_type: "fixed",
        });
        expect(() => db.prepare("UPDATE item_values SET discount_type = 'cash' WHERE id = 1").run()).toThrow();
        expect(() => db.prepare("UPDATE item_values SET discount_value = -1 WHERE id = 1").run()).toThrow();

        db.close();
    });

    it("cria item_values com delivery, tag e desconto em banco novo", () => {
        const db = new Database(":memory:");
        db.pragma("foreign_keys = ON");

        runMigrations(db);

        const columns = db.prepare("PRAGMA table_info(item_values)").all() as Array<{
            name: string;
            type: string;
            notnull: number;
            dflt_value: string | null;
        }>;
        expect(columns.find((column) => column.name === "delivery")?.type).toBe("INTEGER");
        expect(columns.find((column) => column.name === "tag")).toMatchObject({
            type: "INTEGER",
            notnull: 1,
            dflt_value: "0",
        });
        expect(columns.find((column) => column.name === "discount_value")?.type).toBe("REAL");
        expect(columns.find((column) => column.name === "discount_type")).toMatchObject({
            type: "TEXT",
            notnull: 1,
            dflt_value: "'fixed'",
        });
        expect(columns.find((column) => column.name === "customer_shipping")?.type).toBe("REAL");
        expect(columns.find((column) => column.name === "purchase_shipping_before_markup")).toMatchObject({
            type: "INTEGER",
            notnull: 1,
            dflt_value: "0",
        });
        expect(columns.find((column) => column.name === "customer_shipping_before_markup")).toMatchObject({
            type: "INTEGER",
            notnull: 1,
            dflt_value: "0",
        });
        const quotationColumns = db.prepare("PRAGMA table_info(quotations)").all() as Array<{
            name: string;
            type: string;
            notnull: number;
            dflt_value: string | null;
        }>;
        expect(quotationColumns.find((column) => column.name === "quotation_freight")).toMatchObject({
            type: "REAL",
            notnull: 1,
            dflt_value: "0",
        });
        expect(() => db.prepare(`
            INSERT INTO quotations (amount, quotation_freight) VALUES (1, -1)
        `).run()).toThrow();
        const paginationIndexes = db.prepare(`
            SELECT name FROM sqlite_master
            WHERE type = 'index' AND name IN (
                'idx_item_references_created_at_id',
                'idx_item_references_brand_created_at_id',
                'idx_quotations_created_at_id',
                'idx_quotations_status_created_at_id'
            )
            ORDER BY name
        `).all() as Array<{ name: string }>;
        expect(paginationIndexes.map(({ name }) => name)).toEqual([
            "idx_item_references_brand_created_at_id",
            "idx_item_references_created_at_id",
            "idx_quotations_created_at_id",
            "idx_quotations_status_created_at_id",
        ]);
        const orderDueDateIndex = db.prepare(`
            SELECT name FROM sqlite_master
            WHERE type = 'index' AND name = 'idx_orders_due_date'
        `).get();
        expect(orderDueDateIndex).toEqual({ name: "idx_orders_due_date" });
        const paymentConditionColumn = db.prepare("PRAGMA table_info(orders)").all() as Array<{
            name: string;
            type: string;
            notnull: number;
        }>;
        expect(paymentConditionColumn.find((column) => column.name === "payment_condition")).toMatchObject({
            name: "payment_condition",
            type: "TEXT",
            notnull: 0,
        });
        const calendarQueryPlan = db.prepare(`
            EXPLAIN QUERY PLAN
            SELECT id FROM orders
            WHERE date(request_date, '+' || deadline_days || ' days') BETWEEN ? AND ?
        `).all("2026-03-01", "2026-04-11") as Array<{ detail: string }>;
        expect(calendarQueryPlan.some(({ detail }) => detail.includes("idx_orders_due_date"))).toBe(true);

        db.close();
    });

    it("permite nomes físicos iguais em orçamentos diferentes", () => {
        const db = new Database(":memory:");
        db.pragma("foreign_keys = ON");
        runMigrations(db);

        const quotationIds = [1, 2].map(() => Number(db.prepare(`
            INSERT INTO quotations (amount, total_value, quotation_freight)
            VALUES (1, 0, 0)
        `).run().lastInsertRowid));
        const insertAttachment = db.prepare(`
            INSERT INTO quotation_attachments (
                id, quotation_id, storage_name, original_name, display_name, size_bytes
            )
            VALUES (?, ?, ?, ?, ?, 0)
        `);

        quotationIds.forEach((quotationId, index) => {
            insertAttachment.run(
                `11111111-1111-4111-8111-11111111111${index + 1}`,
                quotationId,
                "relatório final.pdf",
                "relatório final.pdf",
                "relatório final.pdf",
            );
        });
        expect(() => insertAttachment.run(
            "22222222-2222-4222-8222-222222222222",
            quotationIds[0],
            "relatório final.pdf",
            "relatório final.pdf",
            "relatório final.pdf",
        )).toThrow();

        db.close();
    });

    it("backfills committed and staged attachment positions in creation order", () => {
        const db = new Database(":memory:");
        db.pragma("foreign_keys = ON");
        runMigrations(db);

        const quotationId = Number(db.prepare(`
            INSERT INTO quotations (amount, total_value, quotation_freight)
            VALUES (1, 0, 0)
        `).run().lastInsertRowid);
        const draftId = "11111111-1111-4111-8111-111111111111";
        db.prepare(`
            INSERT INTO attachment_drafts (id, mode, quotation_id)
            VALUES (?, 'edit', ?)
        `).run(draftId, quotationId);
        const insertAttachment = db.prepare(`
            INSERT INTO quotation_attachments (
                id, quotation_id, storage_name, original_name, display_name, size_bytes, created_at
            )
            VALUES (?, ?, ?, ?, ?, 0, ?)
        `);
        insertAttachment.run(
            "22222222-2222-4222-8222-222222222222",
            quotationId,
            "22222222-2222-4222-8222-222222222222.pdf",
            "later.pdf",
            "later.pdf",
            "2025-02-02",
        );
        insertAttachment.run(
            "33333333-3333-4333-8333-333333333333",
            quotationId,
            "33333333-3333-4333-8333-333333333333.pdf",
            "earlier.pdf",
            "earlier.pdf",
            "2025-02-01",
        );
        const insertStagedAttachment = db.prepare(`
            INSERT INTO staged_quotation_attachments (
                id, draft_id, storage_name, original_name, display_name, size_bytes, created_at
            )
            VALUES (?, ?, ?, ?, ?, 0, ?)
        `);
        insertStagedAttachment.run(
            "44444444-4444-4444-8444-444444444444",
            draftId,
            "44444444-4444-4444-8444-444444444444.pdf",
            "staged-later.pdf",
            "staged-later.pdf",
            "2025-02-04",
        );
        insertStagedAttachment.run(
            "55555555-5555-4555-8555-555555555555",
            draftId,
            "55555555-5555-4555-8555-555555555555.pdf",
            "staged-earlier.pdf",
            "staged-earlier.pdf",
            "2025-02-03",
        );

        db.exec(`
            DROP TRIGGER IF EXISTS orders_search_ai;
            DROP TRIGGER IF EXISTS orders_search_ad;
            DROP TRIGGER IF EXISTS orders_search_au;
            DROP TABLE IF EXISTS orders_search;
            DROP INDEX IF EXISTS idx_orders_linked_quotation_id;
            DROP INDEX IF EXISTS idx_orders_status_position;
            DROP TABLE IF EXISTS orders;
            DROP INDEX IF EXISTS idx_order_attachment_drafts_order_id;
            DROP TABLE IF EXISTS order_attachment_drafts;
            DROP INDEX IF EXISTS idx_order_statuses_single_default;
            DROP TABLE IF EXISTS order_statuses;
            DROP INDEX idx_staged_quotation_attachments_draft_position;
            DROP INDEX idx_quotation_attachments_quotation_position;
            ALTER TABLE attachment_draft_changes DROP COLUMN position;
            ALTER TABLE staged_quotation_attachments DROP COLUMN position;
            ALTER TABLE quotation_attachments DROP COLUMN position;
            PRAGMA user_version = 15;
        `);
        runMigrations(db);

        expect(db.prepare(`
            SELECT original_name, position
            FROM quotation_attachments
            WHERE quotation_id = ?
            ORDER BY position
        `).all(quotationId)).toEqual([
            { original_name: "earlier.pdf", position: 0 },
            { original_name: "later.pdf", position: 1 },
        ]);
        expect(db.prepare(`
            SELECT original_name, position
            FROM staged_quotation_attachments
            WHERE draft_id = ?
            ORDER BY position
        `).all(draftId)).toEqual([
            { original_name: "staged-earlier.pdf", position: 2 },
            { original_name: "staged-later.pdf", position: 3 },
        ]);
        db.close();
    });

    it("adiciona marcas sem perder referências existentes e mantém a exclusão desvinculada", () => {
        const db = new Database(":memory:");
        db.pragma("foreign_keys = ON");

        db.exec(`
            CREATE TABLE item_references (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            INSERT INTO item_references (description) VALUES ('Item antigo');
        `);

        runMigrations(db);

        expect(db.prepare("SELECT id, description, brand_id FROM item_references").get()).toEqual({
            id: 1,
            description: "Item antigo",
            brand_id: null,
        });
        const brand = db.prepare("INSERT INTO brands (name) VALUES (?)").run("Marca teste");
        db.prepare("UPDATE item_references SET brand_id = ? WHERE id = 1").run(brand.lastInsertRowid);
        db.prepare("DELETE FROM brands WHERE id = ?").run(brand.lastInsertRowid);
        expect(db.prepare("SELECT brand_id FROM item_references WHERE id = 1").get()).toEqual({
            brand_id: null,
        });

        db.exec(`
            DROP INDEX IF EXISTS idx_item_references_brand_created_at_id;
            DROP INDEX IF EXISTS idx_item_references_brand_id;
            ALTER TABLE item_references DROP COLUMN brand_id;
            DROP TABLE IF EXISTS brands;
        `);
        const referenceColumns = db.prepare("PRAGMA table_info(item_references)").all() as Array<{ name: string }>;
        expect(referenceColumns.some((column) => column.name === "brand_id")).toBe(false);
        expect(db.prepare("SELECT description FROM item_references WHERE id = 1").get()).toEqual({
            description: "Item antigo",
        });

        db.close();
    });

    it("migra marcas existentes para uma chave única sem diferenciar caixa e acentos", () => {
        const db = new Database(":memory:");
        db.exec(`
            CREATE TABLE quotations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                status INTEGER NOT NULL CHECK (status IN (0, 1, 2, 3, 4, 5)) DEFAULT 0,
                notes TEXT,
                total_value REAL,
                amount INTEGER NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE item_references (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT NOT NULL,
                brand_id INTEGER,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE brands (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL COLLATE NOCASE UNIQUE,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            INSERT INTO brands (name) VALUES ('Árvore');
            PRAGMA user_version = 10;
        `);

        runMigrations(db);

        expect(db.prepare("SELECT name_key FROM brands WHERE id = 1").get()).toEqual({
            name_key: "árvore",
        });
        expect(() => db.prepare(`
            INSERT INTO brands (name, name_key) VALUES (?, ?)
        `).run("ÁRVORE", "árvore")).toThrow();

        db.close();
    });

    it("preserva o banco e explica quando existem marcas que passam a colidir na normalização", () => {
        const db = new Database(":memory:");
        db.exec(`
            CREATE TABLE brands (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL COLLATE NOCASE UNIQUE,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            INSERT INTO brands (name) VALUES ('Árvore'), ('áRVore');
            PRAGMA user_version = 10;
        `);

        let migrationError: unknown;
        try {
            runMigrations(db);
        } catch (error) {
            migrationError = error;
        }

        expect(migrationError).toBeInstanceOf(Error);
        expect(migrationError).toMatchObject({
            cause: expect.objectContaining({
                message: expect.stringMatching(/Renomeie uma delas antes de atualizar/),
            }),
        });
        expect(db.pragma("user_version")).toEqual([{ user_version: 10 }]);
        const columns = db.prepare("PRAGMA table_info(brands)").all() as Array<{ name: string }>;
        expect(columns.some((column) => column.name === "name_key")).toBe(false);

        db.close();
    });

    it("amplia os status das cotações sem perder vínculos ou a sequência de IDs", () => {
        const db = new Database(":memory:");
        db.pragma("foreign_keys = ON");

        db.exec(`
            CREATE TABLE quotations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                status INTEGER NOT NULL CHECK (status IN (0, 1)) DEFAULT 0,
                notes TEXT,
                total_value REAL,
                amount INTEGER NOT NULL,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE item_references (
                id INTEGER PRIMARY KEY,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE item_values (
                id INTEGER PRIMARY KEY,
                item_reference_id INTEGER NOT NULL REFERENCES item_references(id)
            );
            CREATE TABLE quotation_links (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                quotation_id INTEGER NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
                item_reference_id INTEGER NOT NULL REFERENCES item_references(id) ON DELETE CASCADE,
                item_values_id INTEGER NOT NULL REFERENCES item_values(id) ON DELETE CASCADE,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX idx_quotation_links_quotation_id ON quotation_links(quotation_id);

            INSERT INTO quotations (id, status, notes, total_value, amount)
            VALUES (17, 0, 'rascunho existente', 25.5, 1), (18, 0, NULL, 0, 1);
            INSERT INTO item_references (id) VALUES (4);
            INSERT INTO item_values (id, item_reference_id) VALUES (9, 4);
            INSERT INTO quotation_links (id, quotation_id, item_reference_id, item_values_id)
            VALUES (7, 17, 4, 9);
            DELETE FROM quotations WHERE id = 18;
            PRAGMA user_version = 5;
        `);

        runMigrations(db);

        const quotation = db.prepare(`
            SELECT id, status, notes, total_value, amount, quotation_freight
            FROM quotations
            WHERE id = 17
        `).get();
        expect(quotation).toMatchObject({
            id: 17,
            status: 0,
            notes: "rascunho existente",
            total_value: 25.5,
            amount: 1,
            quotation_freight: 0,
        });
        expect(db.prepare("SELECT id, quotation_id FROM quotation_links").all()).toEqual([
            { id: 7, quotation_id: 17 },
        ]);
        expect(db.pragma("foreign_key_check")).toEqual([]);

        db.prepare("UPDATE quotations SET status = ? WHERE id = 17").run(2);
        db.prepare("UPDATE quotations SET status = ? WHERE id = 17").run(3);
        db.prepare("UPDATE quotations SET status = ? WHERE id = 17").run(4);
        db.prepare("UPDATE quotations SET status = ? WHERE id = 17").run(5);
        expect(() => db.prepare("UPDATE quotations SET status = 6 WHERE id = 17").run()).toThrow();

        const nextQuotation = db.prepare(`
            INSERT INTO quotations (status, total_value, amount)
            VALUES (0, 0, 1)
        `).run();
        expect(nextQuotation.lastInsertRowid).toBe(19);

        db.close();
    });
});
