import type { Database } from "better-sqlite3";

type OrderRow = Omit<Order, "attachments"> & {
    attachments_json: string;
};

type OrderFields = Omit<
    Order,
    "id" | "position" | "attachments" | "created_at" | "updated_at"
>;

const SEARCH_COLUMNS: Record<OrderSearchField, string> = {
    number: "order_number",
    description: "description",
    brand: "brand",
    supplier: "supplier",
    notes: "notes",
    external_reference: "external_reference",
};

const orderSummarySelect = `
    SELECT
        id,
        description,
        status_id,
        position,
        external_reference,
        brand,
        margin,
        margin_note,
        supplier,
        supplier_id,
        supplier_note,
        carrier,
        freight_type,
        freight_note,
        payment_condition,
        attention,
        notes,
        request_date,
        deadline_days,
        linked_quotation_id,
        datetime(created_at, 'localtime') AS created_at,
        datetime(updated_at, 'localtime') AS updated_at
    FROM orders
`;

const mapOrder = (row: OrderRow): Order => {
    const { attachments_json, ...order } = row;
    const attachments: unknown = JSON.parse(attachments_json);
    if (!Array.isArray(attachments)) {
        throw new Error(`Pedido ${row.id} contém metadados de anexos inválidos.`);
    }

    return {
        ...order,
        attachments: attachments as OrderAttachment[],
    };
};

const orderSelect = `
    SELECT
        id,
        description,
        status_id,
        position,
        external_reference,
        brand,
        margin,
        margin_note,
        supplier,
        supplier_id,
        supplier_note,
        carrier,
        freight_type,
        freight_note,
        payment_condition,
        attention,
        notes,
        request_date,
        deadline_days,
        linked_quotation_id,
        attachments_json,
        datetime(created_at, 'localtime') AS created_at,
        datetime(updated_at, 'localtime') AS updated_at
    FROM orders
`;

const buildSearchExpression = (query: string, searchFields?: OrderSearchField[]) => {
    const terms = query.match(/[\p{L}\p{N}]+/gu) ?? [];
    const columns = searchFields === undefined
        ? [...Object.values(SEARCH_COLUMNS), "margin_note", "supplier_note", "attention"]
        : searchFields.map((field) => SEARCH_COLUMNS[field]);
    if (columns.length === 0) return null;

    return terms.map((term) => {
        const escapedTerm = `"${term.replaceAll('"', '""')}"*`;
        const matches = columns.map((column) => `${column} : ${escapedTerm}`);
        return `(${matches.join(" OR ")})`;
    }).join(" AND ");
};

const orderRepository = (db: Database) => {
    const getById = (id: number): Order | undefined => {
        const row = db.prepare(`${orderSelect} WHERE id = ?`).get(id) as OrderRow | undefined;
        return row ? mapOrder(row) : undefined;
    };

    const getStatusById = (id: string) =>
        db.prepare("SELECT id FROM order_statuses WHERE id = ?").get(id);

    const quotationExists = (id: number) =>
        Boolean(db.prepare("SELECT 1 FROM quotations WHERE id = ?").get(id));

    const getStatuses = (): OrderStatusConfiguration => {
        const statuses = db.prepare(`
            SELECT id, name, color, finalized, position, is_default
            FROM order_statuses
            ORDER BY position, id
        `).all() as OrderStatus[];
        const defaultStatus = statuses.find(({ is_default }) => Boolean(is_default));
        if (!defaultStatus) throw new Error("Nenhum status padrão de pedido está configurado.");

        return {
            statuses: statuses.map((status) => ({
                ...status,
                finalized: Boolean(status.finalized),
                is_default: Boolean(status.is_default),
            })),
            defaultStatusId: defaultStatus.id,
        };
    };

    const updatePositions = (statusId: string, ids: number[]) => {
        const update = db.prepare(`
            UPDATE orders
            SET status_id = ?, position = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `);
        ids.forEach((id, position) => update.run(statusId, position, id));
    };

    const create = (order: OrderFields): Order | undefined => {
        const createOrder = db.transaction(() => {
            db.prepare(`
                UPDATE orders
                SET position = position + 1, updated_at = CURRENT_TIMESTAMP
                WHERE status_id = ?
            `).run(order.status_id);

            const result = db.prepare(`
                INSERT INTO orders (
                    description, status_id, position, external_reference, brand, margin,
                    margin_note, supplier, supplier_id, supplier_note, carrier, freight_type,
                    freight_note, payment_condition, attention, notes, request_date, deadline_days,
                    linked_quotation_id
                ) VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                order.description,
                order.status_id,
                order.external_reference,
                order.brand,
                order.margin,
                order.margin_note,
                order.supplier,
                order.supplier_id,
                order.supplier_note,
                order.carrier,
                order.freight_type,
                order.freight_note,
                order.payment_condition,
                order.attention,
                order.notes,
                order.request_date,
                order.deadline_days,
                order.linked_quotation_id,
            );

            return getById(Number(result.lastInsertRowid));
        });

        return createOrder();
    };

    const buildFilter = (filter: OrderListFilter & {
        finalized?: boolean;
        startDate?: string;
        endDate?: string;
    }) => {
        const conditions: string[] = [];
        const parameters: (string | number)[] = [];

        if (filter.statusId) {
            conditions.push("orders.status_id = ?");
            parameters.push(filter.statusId);
        }

        if (filter.linkedQuotationIds !== undefined) {
            if (filter.linkedQuotationIds.length === 0) {
                conditions.push("0");
            } else {
                conditions.push(
                    `orders.linked_quotation_id IN (${filter.linkedQuotationIds.map(() => "?").join(", ")})`,
                );
                parameters.push(...filter.linkedQuotationIds);
            }
        }

        const query = filter.query?.trim();
        if (query) {
            const expression = buildSearchExpression(query, filter.searchFields);
            if (filter.searchFields?.length === 0 || expression === null) {
                conditions.push("0");
            } else if (expression) {
                if (filter.searchFields === undefined) {
                    conditions.push(`(
                        orders.id IN (
                            SELECT rowid FROM orders_search WHERE orders_search MATCH ?
                        )
                        OR EXISTS (
                            SELECT 1
                            FROM order_statuses AS matching_status
                            WHERE matching_status.id = orders.status_id
                                AND instr(lower(matching_status.name), lower(?)) > 0
                        )
                    )`);
                    parameters.push(expression, query);
                } else {
                    conditions.push(`
                        orders.id IN (
                            SELECT rowid FROM orders_search WHERE orders_search MATCH ?
                        )
                    `);
                    parameters.push(expression);
                }
            } else {
                conditions.push("0");
            }
        }

        if (filter.finalized !== undefined) {
            conditions.push(`
                EXISTS (
                    SELECT 1 FROM order_statuses
                    WHERE order_statuses.id = orders.status_id
                        AND order_statuses.finalized = ?
                )
            `);
            parameters.push(Number(filter.finalized));
        }

        if (filter.startDate && filter.endDate) {
            conditions.push(`
                date(orders.request_date, '+' || orders.deadline_days || ' days')
                    BETWEEN ? AND ?
            `);
            parameters.push(filter.startDate, filter.endDate);
        }

        const where = conditions.length > 0
            ? `WHERE ${conditions.join(" AND ")}`
            : "";

        return { where, parameters };
    };

    const getAll = (filter: OrderListFilter): Order[] => {
        const { where, parameters } = buildFilter(filter);
        const rows = db.prepare(`
            ${orderSelect}
            ${where}
            ORDER BY status_id, position, id
        `).all(...parameters) as OrderRow[];

        return rows.map(mapOrder);
    };

    const getPage = (
        filter: OrderListPageFilter | OrderStatusPageFilter,
        pageSize: number,
        finalized?: boolean,
    ): PaginatedResult<OrderSummary> => {
        const { where, parameters } = buildFilter({
            ...filter,
            ...(finalized === undefined ? {} : { finalized }),
        });
        const totalCount = (db.prepare(`
            SELECT COUNT(*) AS count FROM orders ${where}
        `).get(...parameters) as { count: number }).count;
        const page = Math.max(1, Math.min(filter.page, Math.ceil(totalCount / pageSize) || 1));
        const offset = (page - 1) * pageSize;
        const orderBy = "deliverySort" in filter && filter.deliverySort
            ? `
                CASE WHEN date(orders.request_date, '+' || orders.deadline_days || ' days')
                    < date('now', 'localtime') THEN 0 ELSE 1 END,
                CASE WHEN date(orders.request_date, '+' || orders.deadline_days || ' days')
                    IS NULL THEN 1 ELSE 0 END,
                CASE WHEN date(orders.request_date, '+' || orders.deadline_days || ' days')
                    < date('now', 'localtime')
                    THEN date(orders.request_date, '+' || orders.deadline_days || ' days') END ASC,
                CASE WHEN date(orders.request_date, '+' || orders.deadline_days || ' days')
                    >= date('now', 'localtime')
                    THEN date(orders.request_date, '+' || orders.deadline_days || ' days') END
                    ${filter.deliverySort === "farthest" ? "DESC" : "ASC"},
                status_id, position, id
            `
            : "status_id, position, id";
        const items = db.prepare(`
            ${orderSummarySelect}
            ${where}
            ORDER BY ${orderBy}
            LIMIT ? OFFSET ?
        `).all(...parameters, pageSize, offset) as OrderSummary[];

        return { items, page, pageSize, totalCount };
    };

    const getStatusPage = (filter: OrderStatusPageFilter): PaginatedResult<OrderSummary> =>
        getPage(filter, 10);

    const getListPage = (filter: OrderListPageFilter): PaginatedResult<OrderSummary> =>
        getPage(filter, 20, filter.finalized);

    const getCalendarRange = (filter: OrderCalendarRangeFilter): OrderSummary[] => {
        const { where, parameters } = buildFilter(filter);
        return db.prepare(`
            ${orderSummarySelect}
            ${where}
            ORDER BY date(request_date, '+' || deadline_days || ' days'), status_id, position, id
        `).all(...parameters) as OrderSummary[];
    };

    const update = (
        order: OrderFields & { id: number; attachments?: OrderAttachment[] },
    ): Order | undefined => {
        const updateOrder = db.transaction(() => {
            const current = db.prepare(`
                SELECT status_id FROM orders WHERE id = ?
            `).get(order.id) as { status_id: string } | undefined;
            if (!current) return undefined;

            db.prepare(`
                UPDATE orders
                SET description = ?,
                    external_reference = ?,
                    brand = ?,
                    margin = ?,
                    margin_note = ?,
                    supplier = ?,
                    supplier_id = ?,
                    supplier_note = ?,
                    carrier = ?,
                    freight_type = ?,
                    freight_note = ?,
                    payment_condition = ?,
                    attention = ?,
                    notes = ?,
                    request_date = ?,
                    deadline_days = ?,
                    linked_quotation_id = ?,
                    attachments_json = COALESCE(?, attachments_json),
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `).run(
                order.description,
                order.external_reference,
                order.brand,
                order.margin,
                order.margin_note,
                order.supplier,
                order.supplier_id,
                order.supplier_note,
                order.carrier,
                order.freight_type,
                order.freight_note,
                order.payment_condition,
                order.attention,
                order.notes,
                order.request_date,
                order.deadline_days,
                order.linked_quotation_id,
                order.attachments === undefined ? null : JSON.stringify(order.attachments),
                order.id,
            );

            if (current.status_id !== order.status_id) {
                const sourceIds = (db.prepare(`
                    SELECT id FROM orders
                    WHERE status_id = ? AND id != ?
                    ORDER BY position, id
                `).pluck().all(current.status_id, order.id) as number[]);
                const targetIds = (db.prepare(`
                    SELECT id FROM orders
                    WHERE status_id = ?
                    ORDER BY position, id
                `).pluck().all(order.status_id) as number[]);
                targetIds.unshift(order.id);
                updatePositions(current.status_id, sourceIds);
                updatePositions(order.status_id, targetIds);
            }

            return getById(order.id);
        });

        return updateOrder();
    };

    const updateAttachments = (id: number, attachments: OrderAttachment[]) => {
        const result = db.prepare(`
            UPDATE orders
            SET attachments_json = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(JSON.stringify(attachments), id);
        return result.changes === 1 ? getById(id) : undefined;
    };

    const move = (
        id: number,
        statusId: string,
        position: number,
        targetOrderId?: number,
        insertAfter = false,
    ): Order | undefined => {
        const moveOrder = db.transaction(() => {
            const current = db.prepare(`
                SELECT status_id FROM orders WHERE id = ?
            `).get(id) as { status_id: string } | undefined;
            if (!current) return undefined;

            const sourceIds = db.prepare(`
                SELECT id FROM orders
                WHERE status_id = ? AND id != ?
                ORDER BY position, id
            `).pluck().all(current.status_id, id) as number[];
            const targetIds = current.status_id === statusId
                ? sourceIds
                : db.prepare(`
                    SELECT id FROM orders
                    WHERE status_id = ?
                    ORDER BY position, id
                `).pluck().all(statusId) as number[];
            const anchorIndex = targetOrderId === undefined
                ? -1
                : targetIds.indexOf(targetOrderId);
            if (targetOrderId !== undefined && anchorIndex < 0) {
                throw new Error("O pedido de referência não pertence à coluna selecionada.");
            }
            const insertionIndex = anchorIndex >= 0
                ? anchorIndex + Number(insertAfter)
                : Math.max(0, Math.min(position, targetIds.length));
            targetIds.splice(insertionIndex, 0, id);

            updatePositions(current.status_id, sourceIds);
            updatePositions(statusId, targetIds);
            return getById(id);
        });

        return moveOrder();
    };

    const saveStatuses = (configuration: OrderStatusConfigurationInput): OrderStatusConfiguration => {
        const save = db.transaction(() => {
            const previousStatuses = db.prepare(`
                SELECT id FROM order_statuses
            `).pluck().all() as string[];
            const nextIds = new Set(configuration.statuses.map(({ id }) => id));
            const removedIds = previousStatuses.filter((id) => !nextIds.has(id));
            for (const removedId of removedIds) {
                const ids = db.prepare(`
                    SELECT id FROM orders
                    WHERE status_id = ?
                    ORDER BY position, id
                `).pluck().all(removedId) as number[];
                updatePositions(
                    configuration.defaultStatusId,
                    [...(db.prepare(`
                        SELECT id FROM orders
                        WHERE status_id = ?
                        ORDER BY position, id
                    `).pluck().all(configuration.defaultStatusId) as number[]), ...ids],
                );
            }

            db.prepare("UPDATE order_statuses SET is_default = 0").run();

            const upsert = db.prepare(`
                INSERT INTO order_statuses (id, name, color, finalized, position, is_default)
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    name = excluded.name,
                    color = excluded.color,
                    finalized = excluded.finalized,
                    position = excluded.position,
                    is_default = excluded.is_default,
                    updated_at = CURRENT_TIMESTAMP
            `);
            configuration.statuses.forEach((status, position) => {
                upsert.run(
                    status.id,
                    status.name.trim(),
                    status.color,
                    Number(status.finalized),
                    position,
                    Number(status.id === configuration.defaultStatusId),
                );
            });

            removedIds.forEach((id) => {
                db.prepare("DELETE FROM order_statuses WHERE id = ?").run(id);
            });

            const statuses = db.prepare(`
                SELECT id, name, color, finalized, position, is_default
                FROM order_statuses
                ORDER BY position, id
            `).all() as OrderStatus[];
            return {
                statuses: statuses.map((status) => ({
                    ...status,
                    finalized: Boolean(status.finalized),
                    is_default: Boolean(status.is_default),
                })),
                defaultStatusId: configuration.defaultStatusId,
            };
        });

        return save();
    };

    const deleteById = (id: number) => {
        const deleteOrder = db.transaction(() => {
            const order = db.prepare(`
                SELECT status_id FROM orders WHERE id = ?
            `).get(id) as { status_id: string } | undefined;
            if (!order) return false;

            const remainingIds = db.prepare(`
                SELECT id FROM orders
                WHERE status_id = ? AND id != ?
                ORDER BY position, id
            `).pluck().all(order.status_id, id) as number[];
            const deleted = db.prepare("DELETE FROM orders WHERE id = ?").run(id).changes > 0;
            if (!deleted) return false;

            updatePositions(order.status_id, remainingIds);
            return true;
        });

        return deleteOrder();
    };

    return {
        create,
        deleteById,
        getAll,
        getCalendarRange,
        getById,
        getListPage,
        getStatusById,
        getStatusPage,
        getStatuses,
        quotationExists,
        move,
        saveStatuses,
        update,
        updateAttachments,
    };
};

export default orderRepository;
