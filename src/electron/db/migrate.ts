import type { Database as DatabaseType } from "better-sqlite3";
import { migrate as runMigrationsFromLib } from "@blackglory/better-sqlite3-migrations";
import normalizeBrandName from "../utils/normalizeBrandName.js";

const INITIAL_UP = `
    CREATE TABLE IF NOT EXISTS quotations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        status INTEGER NOT NULL CHECK (status IN (0, 1, 2, 3)) DEFAULT 0,
        notes TEXT,
        total_value REAL,
        amount INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS item_references (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        description TEXT NOT NULL,
        internal_code TEXT,
        manufacturer_code TEXT,
        ncm TEXT,
        notes TEXT,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_item_references_description ON item_references(description);

    CREATE TABLE IF NOT EXISTS item_values (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_reference_id INTEGER NOT NULL,
        position INTEGER NOT NULL,
        quantity INTEGER,
        unit_price REAL,
        markup TEXT,
        purchase_shipping REAL,
        ipi REAL,
        st REAL,
        boarding INTEGER,
        extra_value REAL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (item_reference_id) REFERENCES item_references(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS reference_links (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_reference_id INTEGER NOT NULL,
        content TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (item_reference_id)
            REFERENCES item_references(id)
            ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_reference_links_item_reference_id
        ON reference_links(item_reference_id);

    CREATE TABLE IF NOT EXISTS quotation_links (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quotation_id INTEGER NOT NULL,
        item_reference_id INTEGER NOT NULL,
        item_values_id INTEGER NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE,
        FOREIGN KEY (item_reference_id) REFERENCES item_references(id) ON DELETE CASCADE,
        FOREIGN KEY (item_values_id) REFERENCES item_values(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_quotation_links_quotation_id ON quotation_links(quotation_id);
`;

const INITIAL_DOWN = `
    DROP INDEX IF EXISTS idx_quotation_links_quotation_id;
    DROP TABLE IF EXISTS quotation_links;
    DROP INDEX IF EXISTS idx_reference_links_item_reference_id;
    DROP TABLE IF EXISTS reference_links;
    DROP TABLE IF EXISTS item_values;
    DROP INDEX IF EXISTS idx_item_references_description;
    DROP TABLE IF EXISTS item_references;
    DROP TABLE IF EXISTS quotations;
`;

const SEARCH_UP = `
    DROP INDEX IF EXISTS idx_item_references_description;

    CREATE VIRTUAL TABLE IF NOT EXISTS item_references_search USING fts5(
        description,
        content='item_references',
        content_rowid='id',
        tokenize='unicode61 remove_diacritics 2',
        prefix='2 3 4'
    );

    INSERT INTO item_references_search(rowid, description)
    SELECT id, description
    FROM item_references;

    CREATE TRIGGER IF NOT EXISTS item_references_ai AFTER INSERT ON item_references BEGIN
        INSERT INTO item_references_search(rowid, description)
        VALUES (new.id, new.description);
    END;

    CREATE TRIGGER IF NOT EXISTS item_references_ad AFTER DELETE ON item_references BEGIN
        INSERT INTO item_references_search(item_references_search, rowid, description)
        VALUES ('delete', old.id, old.description);
    END;

    CREATE TRIGGER IF NOT EXISTS item_references_au AFTER UPDATE ON item_references BEGIN
        INSERT INTO item_references_search(item_references_search, rowid, description)
        VALUES ('delete', old.id, old.description);

        INSERT INTO item_references_search(rowid, description)
        VALUES (new.id, new.description);
    END;
`;

const SEARCH_DOWN = `
    DROP TRIGGER IF EXISTS item_references_ai;
    DROP TRIGGER IF EXISTS item_references_ad;
    DROP TRIGGER IF EXISTS item_references_au;

    DROP TABLE IF EXISTS item_references_search;

    CREATE INDEX IF NOT EXISTS idx_item_references_description
    ON item_references(description);
`;

const SEARCH_TOKENIZER_FIX_UP = `
    DROP TRIGGER IF EXISTS item_references_ai;
    DROP TRIGGER IF EXISTS item_references_ad;
    DROP TRIGGER IF EXISTS item_references_au;
    DROP TABLE IF EXISTS item_references_search;

    CREATE VIRTUAL TABLE item_references_search USING fts5(
        description,
        content='item_references',
        content_rowid='id',
        tokenize='unicode61 remove_diacritics 2 tokenchars ''-.,/_''',
        prefix='2 3 4'
    );

    INSERT INTO item_references_search(rowid, description)
    SELECT id, description
    FROM item_references;

    CREATE TRIGGER item_references_ai AFTER INSERT ON item_references BEGIN
        INSERT INTO item_references_search(rowid, description)
        VALUES (new.id, new.description);
    END;

    CREATE TRIGGER item_references_ad AFTER DELETE ON item_references BEGIN
        INSERT INTO item_references_search(item_references_search, rowid, description)
        VALUES ('delete', old.id, old.description);
    END;

    CREATE TRIGGER item_references_au AFTER UPDATE ON item_references BEGIN
        INSERT INTO item_references_search(item_references_search, rowid, description)
        VALUES ('delete', old.id, old.description);

        INSERT INTO item_references_search(rowid, description)
        VALUES (new.id, new.description);
    END;
`;

const SEARCH_TOKENIZER_FIX_DOWN = `
    DROP TRIGGER IF EXISTS item_references_ai;
    DROP TRIGGER IF EXISTS item_references_ad;
    DROP TRIGGER IF EXISTS item_references_au;
    DROP TABLE IF EXISTS item_references_search;

    CREATE VIRTUAL TABLE item_references_search USING fts5(
        description,
        content='item_references',
        content_rowid='id',
        tokenize='unicode61 remove_diacritics 2',
        prefix='2 3 4'
    );

    INSERT INTO item_references_search(rowid, description)
    SELECT id, description
    FROM item_references;

    CREATE TRIGGER item_references_ai AFTER INSERT ON item_references BEGIN
        INSERT INTO item_references_search(rowid, description)
        VALUES (new.id, new.description);
    END;

    CREATE TRIGGER item_references_ad AFTER DELETE ON item_references BEGIN
        INSERT INTO item_references_search(item_references_search, rowid, description)
        VALUES ('delete', old.id, old.description);
    END;

    CREATE TRIGGER item_references_au AFTER UPDATE ON item_references BEGIN
        INSERT INTO item_references_search(item_references_search, rowid, description)
        VALUES ('delete', old.id, old.description);

        INSERT INTO item_references_search(rowid, description)
        VALUES (new.id, new.description);
    END;
`;

const ITEM_VALUES_DELIVERY_UP = `
    ALTER TABLE item_values ADD COLUMN delivery INTEGER;
`;

const ITEM_VALUES_DELIVERY_DOWN = `
    ALTER TABLE item_values DROP COLUMN delivery;
`;

const ITEM_VALUES_TAG_UP = `
    ALTER TABLE item_values
    ADD COLUMN tag INTEGER NOT NULL DEFAULT 0 CHECK (tag IN (0, 1, 2, 3));
`;

const ITEM_VALUES_TAG_DOWN = `
    ALTER TABLE item_values DROP COLUMN tag;
`;

const ITEM_VALUES_DISCOUNT_UP = `
    ALTER TABLE item_values
    ADD COLUMN discount_value REAL CHECK (discount_value IS NULL OR discount_value >= 0);

    ALTER TABLE item_values
    ADD COLUMN discount_type TEXT NOT NULL DEFAULT 'fixed'
        CHECK (discount_type IN ('fixed', 'percentage'));
`;

const ITEM_VALUES_DISCOUNT_DOWN = `
    ALTER TABLE item_values DROP COLUMN discount_type;
    ALTER TABLE item_values DROP COLUMN discount_value;
`;

const ITEM_VALUES_CUSTOMER_SHIPPING_UP = `
    ALTER TABLE item_values ADD COLUMN customer_shipping REAL;
`;

const ITEM_VALUES_CUSTOMER_SHIPPING_DOWN = `
    ALTER TABLE item_values DROP COLUMN customer_shipping;
`;

const ITEM_VALUES_PURCHASE_SHIPPING_BEFORE_MARKUP_UP = (db: DatabaseType) => {
    const columns = db.prepare("PRAGMA table_info(item_values)").all() as Array<{ name: string }>;
    if (columns.some(({ name }) => name === "purchase_shipping_before_markup")) return;
    if (columns.length === 0) return;

    db.exec(`
        ALTER TABLE item_values
        ADD COLUMN purchase_shipping_before_markup INTEGER NOT NULL DEFAULT 0
            CHECK (purchase_shipping_before_markup IN (0, 1));
    `);
};

const ITEM_VALUES_PURCHASE_SHIPPING_BEFORE_MARKUP_DOWN = (db: DatabaseType) => {
    const columns = db.prepare("PRAGMA table_info(item_values)").all() as Array<{ name: string }>;
    if (columns.some(({ name }) => name === "purchase_shipping_before_markup")) {
        db.exec("ALTER TABLE item_values DROP COLUMN purchase_shipping_before_markup;");
    }
};

const ITEM_VALUES_CUSTOMER_SHIPPING_BEFORE_MARKUP_UP = (db: DatabaseType) => {
    const columns = db.prepare("PRAGMA table_info(item_values)").all() as Array<{ name: string }>;
    if (columns.some(({ name }) => name === "customer_shipping_before_markup")) return;
    if (columns.length === 0) return;

    db.exec(`
        ALTER TABLE item_values
        ADD COLUMN customer_shipping_before_markup INTEGER NOT NULL DEFAULT 0
            CHECK (customer_shipping_before_markup IN (0, 1));
    `);
};

const ITEM_VALUES_CUSTOMER_SHIPPING_BEFORE_MARKUP_DOWN = (db: DatabaseType) => {
    const columns = db.prepare("PRAGMA table_info(item_values)").all() as Array<{ name: string }>;
    if (columns.some(({ name }) => name === "customer_shipping_before_markup")) {
        db.exec("ALTER TABLE item_values DROP COLUMN customer_shipping_before_markup;");
    }
};

const ITEM_BRANDS_UP = `
    CREATE TABLE brands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL COLLATE NOCASE UNIQUE,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    ALTER TABLE item_references
    ADD COLUMN brand_id INTEGER REFERENCES brands(id) ON DELETE SET NULL;

    CREATE INDEX idx_item_references_brand_id
    ON item_references(brand_id);
`;

const ITEM_BRANDS_DOWN = `
    DROP INDEX IF EXISTS idx_item_references_brand_id;
    ALTER TABLE item_references DROP COLUMN brand_id;
    DROP TABLE IF EXISTS brands;
`;

const ITEM_BRAND_NAME_KEY_UP = (db: DatabaseType) => {
    db.exec(`
        ALTER TABLE brands
        ADD COLUMN name_key TEXT NOT NULL DEFAULT '';
    `);

    const brands = db.prepare("SELECT id, name FROM brands").all() as Array<{
        id: number;
        name: string;
    }>;
    const updateNameKey = db.prepare("UPDATE brands SET name_key = ? WHERE id = ?");
    const namesByKey = new Map<string, string>();

    for (const brand of brands) {
        const nameKey = normalizeBrandName(brand.name);
        const existingName = namesByKey.get(nameKey);
        if (existingName !== undefined) {
            throw new Error(
                `As marcas "${existingName}" e "${brand.name}" diferem apenas por maiúsculas, minúsculas ou normalização Unicode. Renomeie uma delas antes de atualizar.`,
            );
        }

        namesByKey.set(nameKey, brand.name);
        updateNameKey.run(nameKey, brand.id);
    }

    db.exec(`
        CREATE UNIQUE INDEX idx_brands_name_key
        ON brands(name_key);
    `);
};

const ITEM_BRAND_NAME_KEY_DOWN = `
    DROP INDEX IF EXISTS idx_brands_name_key;
    ALTER TABLE brands DROP COLUMN name_key;
`;

const QUOTATION_FREIGHT_UP = `
    ALTER TABLE quotations
    ADD COLUMN quotation_freight REAL NOT NULL DEFAULT 0
        CHECK (quotation_freight >= 0);
`;

const QUOTATION_FREIGHT_DOWN = `
    ALTER TABLE quotations DROP COLUMN quotation_freight;
`;

const PAGINATION_INDEXES_UP = `
    CREATE INDEX idx_item_references_created_at_id
        ON item_references(created_at DESC, id DESC);
    CREATE INDEX idx_item_references_brand_created_at_id
        ON item_references(brand_id, created_at DESC, id DESC);
    CREATE INDEX idx_quotations_created_at_id
        ON quotations(created_at DESC, id DESC);
    CREATE INDEX idx_quotations_status_created_at_id
        ON quotations(status, created_at DESC, id DESC);
`;

const PAGINATION_INDEXES_DOWN = `
    DROP INDEX IF EXISTS idx_item_references_created_at_id;
    DROP INDEX IF EXISTS idx_item_references_brand_created_at_id;
    DROP INDEX IF EXISTS idx_quotations_created_at_id;
    DROP INDEX IF EXISTS idx_quotations_status_created_at_id;
`;

const QUOTATION_ATTACHMENTS_UP = `
    CREATE TABLE attachment_drafts (
        id TEXT PRIMARY KEY,
        mode TEXT NOT NULL CHECK (mode IN ('create', 'edit')),
        quotation_id INTEGER,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CHECK (
            (mode = 'create' AND quotation_id IS NULL)
            OR (mode = 'edit' AND quotation_id IS NOT NULL)
        ),
        FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE
    );

    CREATE INDEX idx_attachment_drafts_quotation_id
        ON attachment_drafts(quotation_id);

    CREATE TABLE quotation_attachments (
        id TEXT PRIMARY KEY,
        quotation_id INTEGER NOT NULL,
        storage_name TEXT NOT NULL,
        original_name TEXT NOT NULL,
        display_name TEXT NOT NULL,
        mime_type TEXT,
        size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE
    );

    CREATE INDEX idx_quotation_attachments_quotation_id
        ON quotation_attachments(quotation_id);

    CREATE UNIQUE INDEX idx_quotation_attachments_quotation_storage_name
        ON quotation_attachments(quotation_id, storage_name COLLATE NOCASE);

    CREATE TABLE staged_quotation_attachments (
        id TEXT PRIMARY KEY,
        draft_id TEXT NOT NULL,
        storage_name TEXT NOT NULL UNIQUE,
        original_name TEXT NOT NULL,
        display_name TEXT NOT NULL,
        mime_type TEXT,
        size_bytes INTEGER NOT NULL CHECK (size_bytes >= 0),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (draft_id) REFERENCES attachment_drafts(id) ON DELETE CASCADE
    );

    CREATE INDEX idx_staged_quotation_attachments_draft_id
        ON staged_quotation_attachments(draft_id);

    CREATE TABLE attachment_draft_changes (
        draft_id TEXT NOT NULL,
        attachment_id TEXT NOT NULL,
        display_name TEXT,
        is_removed INTEGER NOT NULL DEFAULT 0 CHECK (is_removed IN (0, 1)),
        PRIMARY KEY (draft_id, attachment_id),
        FOREIGN KEY (draft_id) REFERENCES attachment_drafts(id) ON DELETE CASCADE,
        FOREIGN KEY (attachment_id) REFERENCES quotation_attachments(id) ON DELETE CASCADE
    );
`;

const QUOTATION_ATTACHMENTS_DOWN = `
    DROP TABLE IF EXISTS attachment_draft_changes;
    DROP INDEX IF EXISTS idx_staged_quotation_attachments_draft_id;
    DROP TABLE IF EXISTS staged_quotation_attachments;
    DROP INDEX IF EXISTS idx_quotation_attachments_quotation_id;
    DROP TABLE IF EXISTS quotation_attachments;
    DROP INDEX IF EXISTS idx_attachment_drafts_quotation_id;
    DROP TABLE IF EXISTS attachment_drafts;
`;

const ATTACHMENT_DRAFT_TARGET_UP = `
    ALTER TABLE attachment_drafts
        ADD COLUMN target_quotation_id INTEGER
        REFERENCES quotations(id) ON DELETE CASCADE;
`;

const ATTACHMENT_DRAFT_TARGET_DOWN = `
    ALTER TABLE attachment_drafts DROP COLUMN target_quotation_id;
`;

const QUOTATION_ATTACHMENT_POSITION_UP = `
    ALTER TABLE quotation_attachments
        ADD COLUMN position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0);

    UPDATE quotation_attachments AS attachment
    SET position = (
        SELECT COUNT(*)
        FROM quotation_attachments AS earlier
        WHERE earlier.quotation_id = attachment.quotation_id
            AND (
                earlier.created_at < attachment.created_at
                OR (earlier.created_at = attachment.created_at AND earlier.id < attachment.id)
            )
    );

    ALTER TABLE staged_quotation_attachments
        ADD COLUMN position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0);

    UPDATE staged_quotation_attachments AS staged
    SET position = (
        SELECT COUNT(*)
        FROM quotation_attachments AS existing
        JOIN attachment_drafts AS draft ON draft.quotation_id = existing.quotation_id
        WHERE draft.id = staged.draft_id
    ) + (
        SELECT COUNT(*)
        FROM staged_quotation_attachments AS earlier
        WHERE earlier.draft_id = staged.draft_id
            AND (
                earlier.created_at < staged.created_at
                OR (earlier.created_at = staged.created_at AND earlier.id < staged.id)
            )
    );

    ALTER TABLE attachment_draft_changes
        ADD COLUMN position INTEGER CHECK (position IS NULL OR position >= 0);

    CREATE INDEX idx_quotation_attachments_quotation_position
        ON quotation_attachments(quotation_id, position, id);

    CREATE INDEX idx_staged_quotation_attachments_draft_position
        ON staged_quotation_attachments(draft_id, position, id);
`;

const QUOTATION_ATTACHMENT_POSITION_DOWN = `
    DROP INDEX IF EXISTS idx_staged_quotation_attachments_draft_position;
    DROP INDEX IF EXISTS idx_quotation_attachments_quotation_position;
    ALTER TABLE attachment_draft_changes DROP COLUMN position;
    ALTER TABLE staged_quotation_attachments DROP COLUMN position;
    ALTER TABLE quotation_attachments DROP COLUMN position;
`;

const ORDERS_UP = `
    CREATE TABLE order_statuses (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL COLLATE NOCASE UNIQUE,
        color TEXT NOT NULL CHECK (color GLOB '#[0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f]'),
        finalized INTEGER NOT NULL DEFAULT 0 CHECK (finalized IN (0, 1)),
        position INTEGER NOT NULL CHECK (position >= 0),
        is_default INTEGER NOT NULL DEFAULT 0 CHECK (is_default IN (0, 1)),
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE UNIQUE INDEX idx_order_statuses_single_default
        ON order_statuses(is_default)
        WHERE is_default = 1;

    INSERT INTO order_statuses (id, name, color, finalized, position, is_default) VALUES
        ('requested', 'Solicitado', '#4c6ef5', 0, 0, 1),
        ('analysis', 'Em análise', '#f59f00', 0, 1, 0),
        ('separation', 'Em separação', '#12b886', 0, 2, 0),
        ('transport', 'Em transporte', '#7950f2', 0, 3, 0),
        ('delivered', 'Finalizado', '#20a779', 1, 4, 0);

    CREATE TABLE orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        description TEXT NOT NULL CHECK (length(trim(description)) > 0),
        status_id TEXT NOT NULL DEFAULT 'requested',
        position INTEGER NOT NULL DEFAULT 0 CHECK (position >= 0),
        external_reference TEXT,
        brand TEXT,
        margin TEXT,
        margin_note TEXT,
        supplier TEXT,
        supplier_note TEXT,
        attention TEXT,
        notes TEXT,
        request_date TEXT,
        deadline_days INTEGER,
        linked_quotation_id INTEGER,
        attachments_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (status_id) REFERENCES order_statuses(id) ON DELETE RESTRICT,
        FOREIGN KEY (linked_quotation_id) REFERENCES quotations(id) ON DELETE SET NULL
    );

    CREATE INDEX idx_orders_status_position
        ON orders(status_id, position, id);
    CREATE INDEX idx_orders_linked_quotation_id
        ON orders(linked_quotation_id);

    CREATE VIRTUAL TABLE orders_search USING fts5(
        order_number,
        external_reference,
        description,
        brand,
        supplier,
        margin_note,
        supplier_note,
        attention,
        notes,
        tokenize='unicode61 remove_diacritics 2',
        prefix='2 3 4'
    );

    CREATE TRIGGER orders_search_ai AFTER INSERT ON orders BEGIN
        INSERT INTO orders_search (
            rowid, order_number, external_reference, description, brand, supplier,
            margin_note, supplier_note, attention, notes
        ) VALUES (
            new.id, CAST(new.id AS TEXT), COALESCE(new.external_reference, ''),
            new.description, COALESCE(new.brand, ''), COALESCE(new.supplier, ''),
            COALESCE(new.margin_note, ''), COALESCE(new.supplier_note, ''),
            COALESCE(new.attention, ''), COALESCE(new.notes, '')
        );
    END;

    CREATE TRIGGER orders_search_ad AFTER DELETE ON orders BEGIN
        DELETE FROM orders_search WHERE rowid = old.id;
    END;

    CREATE TRIGGER orders_search_au AFTER UPDATE OF
        external_reference, description, brand, supplier, margin_note, supplier_note, attention, notes
    ON orders BEGIN
        DELETE FROM orders_search WHERE rowid = old.id;

        INSERT INTO orders_search (
            rowid, order_number, external_reference, description, brand, supplier,
            margin_note, supplier_note, attention, notes
        ) VALUES (
            new.id, CAST(new.id AS TEXT), COALESCE(new.external_reference, ''),
            new.description, COALESCE(new.brand, ''), COALESCE(new.supplier, ''),
            COALESCE(new.margin_note, ''), COALESCE(new.supplier_note, ''),
            COALESCE(new.attention, ''), COALESCE(new.notes, '')
        );
    END;
`;

const ORDERS_DOWN = `
    DROP TRIGGER IF EXISTS orders_search_ai;
    DROP TRIGGER IF EXISTS orders_search_ad;
    DROP TRIGGER IF EXISTS orders_search_au;
    DROP TABLE IF EXISTS orders_search;
    DROP INDEX IF EXISTS idx_orders_linked_quotation_id;
    DROP INDEX IF EXISTS idx_orders_status_position;
    DROP TABLE IF EXISTS orders;
    DROP INDEX IF EXISTS idx_order_statuses_single_default;
    DROP TABLE IF EXISTS order_statuses;
`;

const ORDERS_SEARCH_TRIGGER_REPAIR = `
    DROP TRIGGER IF EXISTS orders_search_ai;
    DROP TRIGGER IF EXISTS orders_search_ad;
    DROP TRIGGER IF EXISTS orders_search_au;

    CREATE TRIGGER orders_search_ai AFTER INSERT ON orders BEGIN
        INSERT INTO orders_search (
            rowid, order_number, external_reference, description, brand, supplier,
            margin_note, supplier_note, attention, notes
        ) VALUES (
            new.id, CAST(new.id AS TEXT), COALESCE(new.external_reference, ''),
            new.description, COALESCE(new.brand, ''), COALESCE(new.supplier, ''),
            COALESCE(new.margin_note, ''), COALESCE(new.supplier_note, ''),
            COALESCE(new.attention, ''), COALESCE(new.notes, '')
        );
    END;

    CREATE TRIGGER orders_search_ad AFTER DELETE ON orders BEGIN
        DELETE FROM orders_search WHERE rowid = old.id;
    END;

    CREATE TRIGGER orders_search_au AFTER UPDATE OF
        external_reference, description, brand, supplier, margin_note, supplier_note, attention, notes
    ON orders BEGIN
        DELETE FROM orders_search WHERE rowid = old.id;

        INSERT INTO orders_search (
            rowid, order_number, external_reference, description, brand, supplier,
            margin_note, supplier_note, attention, notes
        ) VALUES (
            new.id, CAST(new.id AS TEXT), COALESCE(new.external_reference, ''),
            new.description, COALESCE(new.brand, ''), COALESCE(new.supplier, ''),
            COALESCE(new.margin_note, ''), COALESCE(new.supplier_note, ''),
            COALESCE(new.attention, ''), COALESCE(new.notes, '')
        );
    END;
`;

const ORDER_ATTACHMENT_DRAFTS_UP = `
    CREATE TABLE order_attachment_drafts (
        id TEXT PRIMARY KEY,
        order_id INTEGER,
        attachments_json TEXT NOT NULL DEFAULT '[]',
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE INDEX idx_order_attachment_drafts_order_id
        ON order_attachment_drafts(order_id);
`;

const ORDER_ATTACHMENT_DRAFTS_DOWN = `
    DROP INDEX IF EXISTS idx_order_attachment_drafts_order_id;
    DROP TABLE IF EXISTS order_attachment_drafts;
`;

const ORDERS_DUE_DATE_INDEX_UP = `
    CREATE INDEX idx_orders_due_date
        ON orders(date(request_date, '+' || deadline_days || ' days'));
`;

const ORDERS_DUE_DATE_INDEX_DOWN = `
    DROP INDEX IF EXISTS idx_orders_due_date;
`;

const rebuildQuotationStatusConstraint = (
    db: DatabaseType,
    statusConstraint: "0, 1" | "0, 1, 2, 3" | "0, 1, 2, 3, 4, 5",
    statusExpression: string,
) => {
    const previousSequence = db.prepare(
        "SELECT seq FROM sqlite_sequence WHERE name = 'quotations'",
    ).get() as { seq: number } | undefined;

    db.exec(`
        CREATE TABLE quotations_status_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            status INTEGER NOT NULL CHECK (status IN (${statusConstraint})) DEFAULT 0,
            notes TEXT,
            total_value REAL,
            amount INTEGER NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        INSERT INTO quotations_status_new (
            id, status, notes, total_value, amount, created_at, updated_at
        )
        SELECT
            id, ${statusExpression}, notes, total_value, amount, created_at, updated_at
        FROM quotations;

        CREATE TABLE quotation_links_status_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            quotation_id INTEGER NOT NULL,
            item_reference_id INTEGER NOT NULL,
            item_values_id INTEGER NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (quotation_id) REFERENCES quotations_status_new(id) ON DELETE CASCADE,
            FOREIGN KEY (item_reference_id) REFERENCES item_references(id) ON DELETE CASCADE,
            FOREIGN KEY (item_values_id) REFERENCES item_values(id) ON DELETE CASCADE
        );

        INSERT INTO quotation_links_status_new (
            id, quotation_id, item_reference_id, item_values_id, created_at, updated_at
        )
        SELECT id, quotation_id, item_reference_id, item_values_id, created_at, updated_at
        FROM quotation_links;

        DROP TABLE quotation_links;
        DROP TABLE quotations;

        ALTER TABLE quotations_status_new RENAME TO quotations;
        ALTER TABLE quotation_links_status_new RENAME TO quotation_links;

        CREATE INDEX idx_quotation_links_quotation_id ON quotation_links(quotation_id);
    `);

    if (previousSequence) {
        const updateSequence = db.prepare(`
            UPDATE sqlite_sequence
            SET seq = MAX(seq, ?)
            WHERE name = 'quotations'
        `);

        if (updateSequence.run(previousSequence.seq).changes === 0) {
            db.prepare("INSERT INTO sqlite_sequence (name, seq) VALUES ('quotations', ?)").run(previousSequence.seq);
        }
    }
};

const QUOTATION_STATUS_UP = (db: DatabaseType) => {
    rebuildQuotationStatusConstraint(db, "0, 1, 2, 3", "status");
};

const QUOTATION_STATUS_DOWN = (db: DatabaseType) => {
    rebuildQuotationStatusConstraint(db, "0, 1", "CASE WHEN status = 0 THEN 0 ELSE 1 END");
};

const QUOTATION_COLOR_STATUSES_UP = (db: DatabaseType) => {
    rebuildQuotationStatusConstraint(db, "0, 1, 2, 3, 4, 5", "status");
};

const QUOTATION_COLOR_STATUSES_DOWN = (db: DatabaseType) => {
    rebuildQuotationStatusConstraint(
        db,
        "0, 1, 2, 3",
        "CASE WHEN status IN (4, 5) THEN 3 ELSE status END",
    );
};

const ORDER_PAYMENT_CONDITION_UP = `
    ALTER TABLE orders ADD COLUMN payment_condition TEXT;
`;

const ORDER_PAYMENT_CONDITION_DOWN = `
    ALTER TABLE orders DROP COLUMN payment_condition;
`;

const SUPPLIERS_UP = (db: DatabaseType) => {
    db.exec(`
        CREATE TABLE IF NOT EXISTS suppliers (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL COLLATE NOCASE,
            name_key TEXT NOT NULL,
            notes TEXT,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE UNIQUE INDEX IF NOT EXISTS idx_suppliers_name_key
        ON suppliers(name_key);

        CREATE TABLE IF NOT EXISTS supplier_fields (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            supplier_id INTEGER NOT NULL,
            name TEXT NOT NULL,
            value TEXT NOT NULL DEFAULT '',
            position INTEGER NOT NULL CHECK (position >= 0),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE,
            UNIQUE (supplier_id, position)
        );

        CREATE INDEX IF NOT EXISTS idx_supplier_fields_supplier_position
        ON supplier_fields(supplier_id, position, id);

    `);

    const orderColumns = db.prepare("PRAGMA table_info(orders)").all() as Array<{ name: string }>;
    if (!orderColumns.some((column) => column.name === "supplier_id")) {
        db.exec(`
            ALTER TABLE orders
            ADD COLUMN supplier_id INTEGER REFERENCES suppliers(id) ON DELETE SET NULL;
        `);
    }

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_orders_supplier_id
        ON orders(supplier_id);
    `);

    const suppliers = db.prepare("SELECT id, supplier AS name FROM orders WHERE trim(COALESCE(supplier, '')) <> '' GROUP BY supplier COLLATE NOCASE").all() as Array<{
        id: number;
        name: string;
    }>;
    const supplierIdsByKey = new Map<string, number>();
    const insertSupplier = db.prepare(`
        INSERT INTO suppliers (name, name_key)
        VALUES (?, ?)
    `);
    const findSupplierByKey = db.prepare("SELECT id FROM suppliers WHERE name_key = ?");
    const updateOrderSupplier = db.prepare("UPDATE orders SET supplier_id = ? WHERE supplier = ? COLLATE NOCASE");

    for (const row of suppliers) {
        const displayName = row.name.trim();
        const nameKey = normalizeBrandName(displayName);
        let supplierId = supplierIdsByKey.get(nameKey);

        if (supplierId === undefined) {
            const existing = findSupplierByKey.get(nameKey) as { id: number } | undefined;
            if (existing) {
                supplierId = existing.id;
            } else {
                supplierId = Number(insertSupplier.run(displayName, nameKey).lastInsertRowid);
            }
            supplierIdsByKey.set(nameKey, supplierId);
        }

        updateOrderSupplier.run(supplierId, displayName);
    }
};

const ORDER_FREIGHT_FIELDS_UP = (db: DatabaseType) => {
    const orderColumns = db.prepare("PRAGMA table_info(orders)").all() as Array<{ name: string }>;
    if (!orderColumns.some((column) => column.name === "carrier")) {
        db.exec("ALTER TABLE orders ADD COLUMN carrier TEXT;");
    }
    if (!orderColumns.some((column) => column.name === "freight_type")) {
        db.exec(`
            ALTER TABLE orders ADD COLUMN freight_type TEXT
            CHECK (freight_type IS NULL OR freight_type IN ('FOB', 'CIF'));
        `);
    }
    if (!orderColumns.some((column) => column.name === "freight_note")) {
        db.exec("ALTER TABLE orders ADD COLUMN freight_note TEXT;");
    }
};

const ORDER_FREIGHT_FIELDS_DOWN = `
    ALTER TABLE orders DROP COLUMN freight_note;
    ALTER TABLE orders DROP COLUMN freight_type;
    ALTER TABLE orders DROP COLUMN carrier;
`;

const SUPPLIERS_DOWN = `
    DROP INDEX IF EXISTS idx_orders_supplier_id;
    ALTER TABLE orders DROP COLUMN supplier_id;
    DROP INDEX IF EXISTS idx_supplier_fields_supplier_position;
    DROP TABLE IF EXISTS supplier_fields;
    DROP INDEX IF EXISTS idx_suppliers_name_key;
    DROP TABLE IF EXISTS suppliers;
`;

const MIGRATIONS = [
    { version: 1, up: INITIAL_UP, down: INITIAL_DOWN },
    { version: 2, up: SEARCH_UP, down: SEARCH_DOWN },
    { version: 3, up: SEARCH_TOKENIZER_FIX_UP, down: SEARCH_TOKENIZER_FIX_DOWN },
    { version: 4, up: ITEM_VALUES_DELIVERY_UP, down: ITEM_VALUES_DELIVERY_DOWN },
    { version: 5, up: ITEM_VALUES_TAG_UP, down: ITEM_VALUES_TAG_DOWN },
    { version: 6, up: QUOTATION_STATUS_UP, down: QUOTATION_STATUS_DOWN },
    { version: 7, up: ITEM_VALUES_DISCOUNT_UP, down: ITEM_VALUES_DISCOUNT_DOWN },
    { version: 8, up: ITEM_VALUES_CUSTOMER_SHIPPING_UP, down: ITEM_VALUES_CUSTOMER_SHIPPING_DOWN },
    { version: 9, up: QUOTATION_COLOR_STATUSES_UP, down: QUOTATION_COLOR_STATUSES_DOWN },
    { version: 10, up: ITEM_BRANDS_UP, down: ITEM_BRANDS_DOWN },
    { version: 11, up: ITEM_BRAND_NAME_KEY_UP, down: ITEM_BRAND_NAME_KEY_DOWN },
    { version: 12, up: QUOTATION_FREIGHT_UP, down: QUOTATION_FREIGHT_DOWN },
    { version: 13, up: PAGINATION_INDEXES_UP, down: PAGINATION_INDEXES_DOWN },
    { version: 14, up: QUOTATION_ATTACHMENTS_UP, down: QUOTATION_ATTACHMENTS_DOWN },
    { version: 15, up: ATTACHMENT_DRAFT_TARGET_UP, down: ATTACHMENT_DRAFT_TARGET_DOWN },
    { version: 16, up: QUOTATION_ATTACHMENT_POSITION_UP, down: QUOTATION_ATTACHMENT_POSITION_DOWN },
    { version: 17, up: ORDERS_UP, down: ORDERS_DOWN },
    { version: 18, up: ORDERS_SEARCH_TRIGGER_REPAIR, down: ORDERS_SEARCH_TRIGGER_REPAIR },
    { version: 19, up: ORDER_ATTACHMENT_DRAFTS_UP, down: ORDER_ATTACHMENT_DRAFTS_DOWN },
    { version: 20, up: ORDERS_DUE_DATE_INDEX_UP, down: ORDERS_DUE_DATE_INDEX_DOWN },
    { version: 21, up: ORDER_PAYMENT_CONDITION_UP, down: ORDER_PAYMENT_CONDITION_DOWN },
    { version: 22, up: SUPPLIERS_UP, down: SUPPLIERS_DOWN },
    { version: 23, up: ORDER_FREIGHT_FIELDS_UP, down: ORDER_FREIGHT_FIELDS_DOWN },
    {
        version: 24,
        up: ITEM_VALUES_PURCHASE_SHIPPING_BEFORE_MARKUP_UP,
        down: ITEM_VALUES_PURCHASE_SHIPPING_BEFORE_MARKUP_DOWN,
    },
    {
        version: 25,
        up: ITEM_VALUES_CUSTOMER_SHIPPING_BEFORE_MARKUP_UP,
        down: ITEM_VALUES_CUSTOMER_SHIPPING_BEFORE_MARKUP_DOWN,
    },
];

export function runMigrations(db: DatabaseType): void {
    runMigrationsFromLib(db, MIGRATIONS);
}
