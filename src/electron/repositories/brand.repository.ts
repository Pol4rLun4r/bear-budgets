import type { Database } from "better-sqlite3";
import normalizeBrandName from "../utils/normalizeBrandName.js";

const getAll = (db: Database) =>
    (): ItemBrand[] => db.prepare(`
        SELECT
            b.id,
            b.name,
            COUNT(ir.id) AS item_count,
            datetime(b.created_at, 'localtime') AS created_at,
            datetime(b.updated_at, 'localtime') AS updated_at
        FROM brands b
        LEFT JOIN item_references ir ON ir.brand_id = b.id
        GROUP BY b.id
        ORDER BY b.name COLLATE NOCASE
    `).all() as ItemBrand[];

const getById = (db: Database) =>
    (id: number): ItemBrand | undefined => db.prepare(`
        SELECT
            b.id,
            b.name,
            COUNT(ir.id) AS item_count,
            datetime(b.created_at, 'localtime') AS created_at,
            datetime(b.updated_at, 'localtime') AS updated_at
        FROM brands b
        LEFT JOIN item_references ir ON ir.brand_id = b.id
        WHERE b.id = ?
        GROUP BY b.id
    `).get(id) as ItemBrand | undefined;

const getByName = (db: Database) =>
    (name: string, exceptId?: number): ItemBrand | undefined => db.prepare(`
        SELECT
            b.id,
            b.name,
            COUNT(ir.id) AS item_count,
            datetime(b.created_at, 'localtime') AS created_at,
            datetime(b.updated_at, 'localtime') AS updated_at
        FROM brands b
        LEFT JOIN item_references ir ON ir.brand_id = b.id
        WHERE (b.name_key = ? OR b.name = ? COLLATE NOCASE)
            AND (? IS NULL OR b.id != ?)
        GROUP BY b.id
    `).get(
        normalizeBrandName(name),
        name,
        exceptId ?? null,
        exceptId ?? null,
    ) as ItemBrand | undefined;

const create = (db: Database) =>
    (name: string): ItemBrand => {
        const result = db.prepare("INSERT INTO brands (name, name_key) VALUES (?, ?)").run(
            name,
            normalizeBrandName(name),
        );
        return getById(db)(Number(result.lastInsertRowid))!;
    };

const rename = (db: Database) =>
    (id: number, name: string): ItemBrand | undefined => {
        const result = db.prepare(`
            UPDATE brands
            SET name = ?, name_key = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(name, normalizeBrandName(name), id);

        return result.changes > 0 ? getById(db)(id) : undefined;
    };

const deleteById = (db: Database) =>
    (id: number, expectedItemCount: number): { deleted: boolean; item_count: number; changed: boolean } => {
        const remove = db.transaction(() => {
            const brand = getById(db)(id);
            if (!brand) return { deleted: false, item_count: 0, changed: false };
            if (brand.item_count !== expectedItemCount) {
                return { deleted: false, item_count: brand.item_count, changed: true };
            }

            db.prepare(`
                UPDATE item_references
                SET brand_id = NULL, updated_at = CURRENT_TIMESTAMP
                WHERE brand_id = ?
            `).run(id);
            const result = db.prepare("DELETE FROM brands WHERE id = ?").run(id);
            return { deleted: result.changes > 0, item_count: brand.item_count, changed: false };
        });

        return remove();
    };

const brandRepository = (db: Database) => ({
    getAll: getAll(db),
    getById: getById(db),
    getByName: getByName(db),
    create: create(db),
    rename: rename(db),
    deleteById: deleteById(db),
});

export default brandRepository;
