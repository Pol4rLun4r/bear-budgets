import type { Database } from "better-sqlite3";
import { getCurrentPage, getPageOffset, PAGE_SIZE } from "../utils/pagination.js";

const quotationSummaryQuery = `
    SELECT
        id,
        status,
        notes,
        total_value,
        amount,
        quotation_freight,
        datetime(created_at, 'localtime') AS created_at,
        datetime(updated_at, 'localtime') AS updated_at
    FROM quotations
`;

const getNextId = (db: Database) => () => {
    const result = db.prepare(`
        SELECT MAX(
            COALESCE((SELECT seq FROM sqlite_sequence WHERE name = 'quotations'), 0),
            COALESCE((SELECT MAX(id) FROM quotations), 0)
        ) + 1 AS next_id
    `).get() as { next_id: number };

    return result.next_id;
};

/** cria uma nova cotação "a casca do orçamento" */
const create = (db: Database) =>
    ({ notes, status, amount, total_value, quotation_freight }: Quotation) => {
        const result = db.transaction(() => {

            // cria a cotação
            const quotation = db.prepare(`
                INSERT INTO quotations (status, notes, total_value, amount, quotation_freight)
                VALUES (?, ?, ?, ?, ?)
            `).run(status ?? 0, notes, total_value, amount, quotation_freight ?? 0);

            const quotationId = quotation.lastInsertRowid as number;

            // pega os dados da cotação criada
            const quotationData = db.prepare(`
                SELECT
                    id,
                    status,
                    notes,
                    total_value,
                    amount,
                    quotation_freight,
                    datetime(created_at, 'localtime') AS created_at,
                    datetime(updated_at, 'localtime') AS updated_at
                FROM quotations
                WHERE id = ?
            `).get(quotationId) as Quotation | undefined;

            // retorna a cotação
            return quotationData;
        })

        return result();
    };

/** deleta uma cotação baseada no ID */
const deleteById = (db: Database) =>
    ({ id }: Pick<Quotation, 'id'>) => {
        return db.prepare(`
        DELETE FROM quotations WHERE id = ?
    `).run(id);

    };

/** pega todas as cotações resumidas */
const getAllSummary = (db: Database) =>
    (status?: QuotationStatus) => {
        const statusFilter = status === undefined ? "" : "WHERE status = ?";
        const resultLimit = status === undefined ? "LIMIT 50" : "";

        return db.prepare(`
            ${quotationSummaryQuery}
            ${statusFilter}
            ORDER BY quotations.created_at DESC, quotations.id DESC
            ${resultLimit}
        `).all(...(status === undefined ? [] : [status])) as Quotation[];
    };

/** pesquisa o resumo das cotações pelo ID exibido ou pelas anotações */
const searchSummary = (db: Database) =>
    (query: string, status?: QuotationStatus) => {
        const statusFilter = status === undefined ? "" : "AND status = ?";

        return db.prepare(`
            ${quotationSummaryQuery}
            WHERE
                (
                    instr(CAST(id AS TEXT), ?) > 0
                    OR instr(printf('%06d', id), ?) > 0
                    OR instr(LOWER(COALESCE(notes, '')), LOWER(?)) > 0
                )
                ${statusFilter}
            ORDER BY quotations.created_at DESC, quotations.id DESC
        `).all(query, query, query, ...(status === undefined ? [] : [status])) as Quotation[];
    };

/** consulta uma página de resumos mantendo a contagem alinhada aos filtros */
const getSummaryPage = (db: Database) =>
    (
        query: string | undefined,
        status: QuotationStatus | undefined,
        page: number,
    ): PaginatedResult<Quotation> => {
        const conditions: string[] = [];
        const parameters: (string | number)[] = [];

        if (query) {
            conditions.push(`(
                instr(CAST(id AS TEXT), ?) > 0
                OR instr(printf('%06d', id), ?) > 0
                OR instr(LOWER(COALESCE(notes, '')), LOWER(?)) > 0
            )`);
            parameters.push(query, query, query);
        }

        if (status !== undefined) {
            conditions.push("status = ?");
            parameters.push(status);
        }

        const where = conditions.length > 0
            ? `WHERE ${conditions.join(" AND ")}`
            : "";
        return db.transaction(() => {
            const totalCount = (db.prepare(`
                SELECT COUNT(*) AS total_count
                FROM quotations
                ${where}
            `).get(...parameters) as { total_count: number }).total_count;
            const currentPage = getCurrentPage(page, totalCount);
            const items = db.prepare(`
                ${quotationSummaryQuery}
                ${where}
                ORDER BY quotations.created_at DESC, quotations.id DESC
                LIMIT ? OFFSET ?
            `).all(...parameters, PAGE_SIZE, getPageOffset(currentPage)) as Quotation[];

            return { items, page: currentPage, pageSize: PAGE_SIZE, totalCount };
        })();
    };

const getDashboardMetrics = (db: Database) => (month: string): QuotationDashboardData => {
    const summary = db.prepare(`
        SELECT
            COUNT(*) AS quotation_count,
            COALESCE(SUM(total_value), 0) AS total_value
        FROM quotations
    `).get() as {
        quotation_count: number;
        total_value: number;
    };

    const statuses = db.prepare(`
        SELECT
            status,
            COUNT(*) AS quotation_count,
            COALESCE(SUM(total_value), 0) AS total_value
        FROM quotations
        GROUP BY status
    `).all() as Array<{
        status: QuotationStatus;
        quotation_count: number;
        total_value: number;
    }>;

    const months = db.prepare(`
        SELECT
            strftime('%Y-%m', created_at, 'localtime') AS month,
            COUNT(*) AS quotation_count,
            COALESCE(SUM(total_value), 0) AS total_value
        FROM quotations
        WHERE created_at IS NOT NULL
            AND strftime('%Y-%m', created_at, 'localtime') IS NOT NULL
        GROUP BY month
        ORDER BY month
    `).all() as Array<{
        month: string;
        quotation_count: number;
        total_value: number;
    }>;

    const daily = db.prepare(`
        WITH RECURSIVE calendar(day, day_offset) AS (
            SELECT date(?), 1
            UNION ALL
            SELECT date(day, '+1 day'), day_offset + 1
            FROM calendar
            WHERE day < date(?, '+1 month', '-1 day')
        ),
        totals AS (
            SELECT
                date(created_at, 'localtime') AS day,
                COUNT(*) AS quotation_count,
                COALESCE(SUM(total_value), 0) AS total_value
            FROM quotations
            WHERE created_at >= datetime(?, 'utc')
                AND created_at < datetime(date(?, '+1 month'), 'utc')
            GROUP BY day
        )
        SELECT
            calendar.day AS date,
            COALESCE(totals.quotation_count, 0) AS quotation_count,
            COALESCE(totals.total_value, 0) AS total_value
        FROM calendar
        LEFT JOIN totals ON totals.day = calendar.day
        ORDER BY calendar.day
    `).all(
        `${month}-01`,
        `${month}-01`,
        `${month}-01 00:00:00`,
        `${month}-01`,
    ) as Array<{
        date: string;
        quotation_count: number;
        total_value: number;
    }>;

    return {
        quotationCount: summary.quotation_count,
        totalValue: summary.total_value,
        statuses: statuses.map(({ status, quotation_count, total_value }) => ({
            status,
            quotationCount: quotation_count,
            totalValue: total_value,
        })),
        months: months.map(({ month, quotation_count, total_value }) => ({
            month,
            quotationCount: quotation_count,
            totalValue: total_value,
        })),
        daily: daily.map(({ date, quotation_count, total_value }) => ({
            date,
            quotationCount: quotation_count,
            totalValue: total_value,
        })),
    };
};

/** pega a cotação pelo id */
const getById = (db: Database) =>
    (quotation_id: Quotation['id']) => {
        return db.prepare(`
        SELECT
            id,
            status,
            notes,
            total_value,
            amount,
            quotation_freight,
            datetime(created_at, 'localtime') AS created_at,
            datetime(updated_at, 'localtime') AS updated_at
        FROM quotations
        WHERE id = ?
        LIMIT 1
    `).get(quotation_id) as Quotation | undefined;
};

/** atualiza uma cotação baseada no ID */
const update = (db: Database) =>
    ({ id, notes, amount, total_value, status, quotation_freight }: Partial<Quotation> & Pick<Quotation, 'id'>) => {
        const fields: string[] = [];
        const values: unknown[] = [];

        if (notes !== undefined) {
            fields.push("notes = ?");
            values.push(notes);
        }

        if (amount !== undefined) {
            fields.push("amount = ?");
            values.push(amount);
        }

        if (total_value !== undefined) {
            fields.push("total_value = ?");
            values.push(total_value);
        }

        if (status !== undefined) {
            fields.push("status = ?");
            values.push(status);
        }

        if (quotation_freight !== undefined) {
            fields.push("quotation_freight = ?");
            values.push(quotation_freight);
        }

        if (!fields.length) {
            return db.prepare(`
                UPDATE quotations
                SET updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            `).run(id);
        }

        values.push(id);

        db.prepare(`
            UPDATE quotations
            SET ${fields.join(", ")}, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        `).run(...values);

        return getById(db)(id);
    };

const quotationRepository = (db: Database) => {
    return {
        getNextId: getNextId(db),
        create: create(db),
        getById: getById(db),
        deleteById: deleteById(db),
        getAllSummary: getAllSummary(db),
        getSummaryPage: getSummaryPage(db),
        getDashboardMetrics: getDashboardMetrics(db),
        searchSummary: searchSummary(db),
        update: update(db)
    };
};
export default quotationRepository;