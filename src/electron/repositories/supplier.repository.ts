import type { Database } from "better-sqlite3";
import normalizeBrandName from "../utils/normalizeBrandName.js";

const fieldSelect = `
    sf.id,
    sf.supplier_id,
    sf.name,
    sf.value,
    sf.position,
    datetime(sf.created_at, 'localtime') AS created_at,
    datetime(sf.updated_at, 'localtime') AS updated_at
`;

const getUsage = (db: Database) => (id: number): SupplierOrderUsage[] => db.prepare(`
    SELECT id, description
    FROM orders
    WHERE supplier_id = ?
    ORDER BY id DESC
`).all(id) as SupplierOrderUsage[];

const getById = (db: Database) => (id: number): Supplier | undefined => {
    const supplier = db.prepare(`
        SELECT
            s.id,
            s.name,
            s.notes,
            COUNT(DISTINCT o.id) AS order_count,
            datetime(s.created_at, 'localtime') AS created_at,
            datetime(s.updated_at, 'localtime') AS updated_at
        FROM suppliers s
        LEFT JOIN orders o ON o.supplier_id = s.id
        WHERE s.id = ?
        GROUP BY s.id
    `).get(id) as (Omit<Supplier, "fields" | "orders"> & { order_count: number }) | undefined;

    if (!supplier) return undefined;

    const fields = db.prepare(`
        SELECT ${fieldSelect}
        FROM supplier_fields sf
        WHERE sf.supplier_id = ?
        ORDER BY sf.position, sf.id
    `).all(id) as SupplierField[];

    return {
        ...supplier,
        fields,
        orders: getUsage(db)(id),
    };
};

const getAll = (db: Database) => (): Supplier[] => {
    const suppliers = db.prepare(`
        SELECT
            s.id,
            s.name,
            s.notes,
            COUNT(DISTINCT o.id) AS order_count,
            datetime(s.created_at, 'localtime') AS created_at,
            datetime(s.updated_at, 'localtime') AS updated_at
        FROM suppliers s
        LEFT JOIN orders o ON o.supplier_id = s.id
        GROUP BY s.id
        ORDER BY s.name COLLATE NOCASE
    `).all() as Array<Omit<Supplier, "fields" | "orders">>;

    return suppliers.map((supplier) => ({
        ...supplier,
        fields: db.prepare(`
            SELECT ${fieldSelect}
            FROM supplier_fields sf
            WHERE sf.supplier_id = ?
            ORDER BY sf.position, sf.id
        `).all(supplier.id) as SupplierField[],
        orders: getUsage(db)(supplier.id),
    }));
};

const getByName = (db: Database) => (name: string, exceptId?: number): Supplier | undefined => {
    const nameKey = normalizeBrandName(name);
    const id = db.prepare(`
        SELECT id
        FROM suppliers
        WHERE name_key = ? AND (? IS NULL OR id != ?)
    `).get(nameKey, exceptId ?? null, exceptId ?? null) as { id: number } | undefined;
    return id ? getById(db)(id.id) : undefined;
};

const search = (db: Database) => (query: string): Supplier[] => {
    const normalized = normalizeBrandName(query.trim());
    if (!normalized) return getAll(db)();
    return getAll(db)().filter((supplier) =>
        normalizeBrandName(supplier.name).includes(normalized)
    );
};

const replaceFields = (db: Database) => (supplierId: number, fields: SupplierFieldInput[]) => {
    db.prepare("DELETE FROM supplier_fields WHERE supplier_id = ?").run(supplierId);
    const insert = db.prepare(`
        INSERT INTO supplier_fields (supplier_id, name, value, position)
        VALUES (?, ?, ?, ?)
    `);
    fields.forEach((field, position) => {
        insert.run(supplierId, field.name, field.value, position);
    });
};

const create = (db: Database) => (payload: SupplierCreatePayload): Supplier => {
    const persist = db.transaction(() => {
        const result = db.prepare(`
            INSERT INTO suppliers (name, name_key, notes)
            VALUES (?, ?, ?)
        `).run(payload.name, normalizeBrandName(payload.name), payload.notes ?? null);
        const supplierId = Number(result.lastInsertRowid);
        replaceFields(db)(supplierId, payload.fields ?? []);
        return getById(db)(supplierId)!;
    });
    return persist();
};

const update = (db: Database) => (payload: SupplierUpdatePayload): Supplier | undefined => {
    const persist = db.transaction(() => {
        const result = db.prepare(`
            UPDATE suppliers
            SET name = ?, name_key = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(payload.name, normalizeBrandName(payload.name), payload.notes ?? null, payload.id);
        if (result.changes === 0) return undefined;
        replaceFields(db)(payload.id, payload.fields ?? []);
        return getById(db)(payload.id);
    });
    return persist();
};

const deleteById = (db: Database) => (
    id: number,
    expectedOrderCount: number,
): { deleted: boolean; order_count: number; changed: boolean } => {
    const persist = db.transaction(() => {
        const supplier = getById(db)(id);
        if (!supplier) return { deleted: false, order_count: 0, changed: false };
        if (supplier.order_count !== expectedOrderCount) {
            return { deleted: false, order_count: supplier.order_count, changed: true };
        }
        if (supplier.order_count > 0) {
            return { deleted: false, order_count: supplier.order_count, changed: false };
        }
        const result = db.prepare("DELETE FROM suppliers WHERE id = ?").run(id);
        return { deleted: result.changes > 0, order_count: 0, changed: false };
    });
    return persist();
};

const supplierRepository = (db: Database) => ({
    getAll: getAll(db),
    getById: getById(db),
    getByName: getByName(db),
    search: search(db),
    create: create(db),
    update: update(db),
    deleteById: deleteById(db),
});

export default supplierRepository;
