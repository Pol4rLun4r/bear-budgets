import type { Database } from "better-sqlite3";
import { getPageOffset, PAGE_SIZE } from "../utils/pagination.js";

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
            const currentPage = Math.max(1, Math.min(page, Math.ceil(totalCount / PAGE_SIZE)));
            const items = db.prepare(`
                ${quotationSummaryQuery}
                ${where}
                ORDER BY quotations.created_at DESC, quotations.id DESC
                LIMIT ? OFFSET ?
            `).all(...parameters, PAGE_SIZE, getPageOffset(currentPage)) as Quotation[];

            return { items, page: currentPage, pageSize: PAGE_SIZE, totalCount };
        })();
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
        create: create(db),
        getById: getById(db),
        deleteById: deleteById(db),
        getAllSummary: getAllSummary(db),
        getSummaryPage: getSummaryPage(db),
        searchSummary: searchSummary(db),
        update: update(db)
    };
};
export default quotationRepository;