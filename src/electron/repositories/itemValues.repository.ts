import { Database } from "better-sqlite3";

type ItemValuesRow = Omit<
    ItemValues,
    "purchase_shipping_before_markup" | "customer_shipping_before_markup"
> & {
    purchase_shipping_before_markup: number;
    customer_shipping_before_markup: number;
};

const toItemValues = (row: ItemValuesRow): ItemValues => ({
    ...row,
    purchase_shipping_before_markup: row.purchase_shipping_before_markup === 1,
    customer_shipping_before_markup: row.customer_shipping_before_markup === 1,
});

/**  busca item_values pelo id */
const getById = (db: Database) =>
    (item_values_id: number): ItemValues | undefined => {
        const row = db.prepare(`
            SELECT
                id,
                item_reference_id,
                position,
                quantity,
                unit_price,
                markup,
                purchase_shipping,
                purchase_shipping_before_markup,
                customer_shipping,
                customer_shipping_before_markup,
                ipi,
                st,
                extra_value,
                discount_value,
                discount_type,
                boarding,
                delivery,
                tag,
                datetime(created_at, 'localtime') AS created_at,
                datetime(updated_at, 'localtime') AS updated_at
            FROM item_values
            WHERE id = ?
            LIMIT 1
        `).get(item_values_id) as ItemValuesRow | undefined;

        return row ? toItemValues(row) : undefined;
    };

/** busca item_values pelos ids e retorna um array de objetos */
const getByIds = (db: Database) =>
    (item_values_ids: number[]): ItemValues[] => {
        if (item_values_ids.length === 0) return [];

        const placeholders = item_values_ids.map(() => "?").join(", ");
        const rows = db.prepare(`
            SELECT
                id,
                item_reference_id,
                position,
                quantity,
                unit_price,
                markup,
                purchase_shipping,
                purchase_shipping_before_markup,
                customer_shipping,
                customer_shipping_before_markup,
                ipi,
                st,
                extra_value,
                discount_value,
                discount_type,
                boarding,
                delivery,
                tag,
                datetime(created_at, 'localtime') AS created_at,
                datetime(updated_at, 'localtime') AS updated_at
            FROM item_values
            WHERE id IN (${placeholders})
        `).all(...item_values_ids) as ItemValuesRow[];
        return rows.map(toItemValues);
    };

/** deleta item_values pelo id */
const deleteById = (db: Database) =>
    (item_values_id: number): void => {
        db.prepare(`
            DELETE FROM item_values
            WHERE id = ?
        `).run(item_values_id);
    }

/**  busca todos os values do item pelo id */
const getAllByReferenceId = (db: Database) =>
    (item_reference_id: number): ItemValues[] => {
        const values = db.prepare(`
            SELECT
                id,
                item_reference_id,
                position,
                quantity,
                unit_price,
                markup,
                purchase_shipping,
                purchase_shipping_before_markup,
                customer_shipping,
                customer_shipping_before_markup,
                ipi,
                st,
                extra_value,
                discount_value,
                discount_type,
                boarding,
                delivery,
                tag,
                datetime(created_at, 'localtime') AS created_at,
                datetime(updated_at, 'localtime') AS updated_at
            FROM item_values
            WHERE item_reference_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT 5
        `).all(item_reference_id) as ItemValuesRow[];

        return values.map(toItemValues);
    };

/** busca o registro mais recente dos valores de um item */
const getLatestByReferenceId = (db: Database) =>
    (item_reference_id: number): ItemValues | undefined => {
        const row = db.prepare(`
            SELECT
                id,
                item_reference_id,
                position,
                quantity,
                unit_price,
                markup,
                purchase_shipping,
                purchase_shipping_before_markup,
                customer_shipping,
                customer_shipping_before_markup,
                ipi,
                st,
                extra_value,
                discount_value,
                discount_type,
                boarding,
                delivery,
                tag,
                datetime(created_at, 'localtime') AS created_at,
                datetime(updated_at, 'localtime') AS updated_at
            FROM item_values
            WHERE item_reference_id = ?
            ORDER BY created_at DESC, id DESC
            LIMIT 1
        `).get(item_reference_id) as ItemValuesRow | undefined;
        return row ? toItemValues(row) : undefined;
    };

/** conta todos os registros de valores associados ao item */
const countByReferenceId = (db: Database) =>
    (item_reference_id: number): number => {
        const result = db.prepare(`
            SELECT COUNT(*) AS count
            FROM item_values
            WHERE item_reference_id = ?
        `).get(item_reference_id) as { count: number };

        return result.count;
    };


/** cria um item_value */
const create = (db: Database) =>
    (item_reference_id: number, data: Omit<ItemValues, "id" | "item_reference_id" | "created_at" | "updated_at" | "tag"> & { tag?: ItemValueTag }): number => {
        const row = db.prepare(`
            INSERT INTO item_values (item_reference_id, position, quantity, unit_price, markup, purchase_shipping, purchase_shipping_before_markup, customer_shipping, customer_shipping_before_markup, ipi, st, extra_value, discount_value, discount_type, boarding, delivery, tag)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            item_reference_id,
            data.position,
            data.quantity ?? 1,
            data.unit_price ?? undefined,
            data.markup ?? undefined,
            data.purchase_shipping ?? undefined,
            data.purchase_shipping_before_markup ? 1 : 0,
            data.customer_shipping ?? undefined,
            data.customer_shipping_before_markup ? 1 : 0,
            data.ipi ?? undefined,
            data.st ?? undefined,
            data.extra_value ?? undefined,
            data.discount_value ?? undefined,
            data.discount_type ?? "fixed",
            data.boarding ?? undefined,
            data.delivery ?? undefined,
            data.tag ?? 0
        );
        return row.lastInsertRowid as number;
    };

/** atualiza um item_value */
const update = (db: Database) => (id: ItemValues['id'], data: Partial<ItemValues>) => {
    const fields: string[] = [];
    const values: unknown[] = [];

    if (data.item_reference_id !== undefined) {
        fields.push("item_reference_id = ?");
        values.push(data.item_reference_id);
    }

    if (data.position !== undefined) {
        fields.push("position = ?");
        values.push(data.position);
    }

    if (data.quantity !== undefined) {
        fields.push("quantity = ?");
        values.push(data.quantity);
    }

    if (data.unit_price !== undefined) {
        fields.push("unit_price = ?");
        values.push(data.unit_price);
    }

    if (data.markup !== undefined) {
        fields.push("markup = ?");
        values.push(data.markup);
    }

    if (data.purchase_shipping !== undefined) {
        fields.push("purchase_shipping = ?");
        values.push(data.purchase_shipping);
    }

    if (data.purchase_shipping_before_markup !== undefined) {
        fields.push("purchase_shipping_before_markup = ?");
        values.push(data.purchase_shipping_before_markup ? 1 : 0);
    }

    if (Object.hasOwn(data, "customer_shipping")) {
        fields.push("customer_shipping = ?");
        values.push(data.customer_shipping ?? null);
    }

    if (data.customer_shipping_before_markup !== undefined) {
        fields.push("customer_shipping_before_markup = ?");
        values.push(data.customer_shipping_before_markup ? 1 : 0);
    }

    if (data.ipi !== undefined) {
        fields.push("ipi = ?");
        values.push(data.ipi);
    }

    if (data.st !== undefined) {
        fields.push("st = ?");
        values.push(data.st);
    }

    if (data.extra_value !== undefined) {
        fields.push("extra_value = ?");
        values.push(data.extra_value);
    }

    if (Object.hasOwn(data, "discount_value")) {
        fields.push("discount_value = ?");
        values.push(data.discount_value ?? null);
    }

    if (data.discount_type !== undefined) {
        fields.push("discount_type = ?");
        values.push(data.discount_type);
    }

    if (data.boarding !== undefined) {
        fields.push("boarding = ?");
        values.push(data.boarding);
    }

    if (data.delivery !== undefined) {
        fields.push("delivery = ?");
        values.push(data.delivery);
    }

    if (data.tag !== undefined) {
        fields.push("tag = ?");
        values.push(data.tag);
    }

    if (!fields.length) return;

    values.push(id);

    db.prepare(`
      UPDATE item_values
      SET ${fields.join(", ")}, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(...values);

    return getById(db)(id!);
}

const itemValuesRepository = (db: Database) => {
    return {
        getById: getById(db),
        getByIds: getByIds(db),
        getAllByReferenceId: getAllByReferenceId(db),
        getLatestByReferenceId: getLatestByReferenceId(db),
        countByReferenceId: countByReferenceId(db),
        create: create(db),
        update: update(db),
        deleteById: deleteById(db)
    };
};

export default itemValuesRepository;