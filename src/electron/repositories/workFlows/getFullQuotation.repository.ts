import { Database } from "better-sqlite3";

/** pega os detalhes completos de uma cotação */
type QuotationLinkRows = {
    quotation_link_id: number;
    item_reference_id: number;
    item_values_id: number;
};

const getQuotationFullRepository = (db: Database) =>
    (quotation_id: number): QuotationFull | undefined => {

        // apenas os dados de quotation
        const quotation = db.prepare(`
            SELECT 
                id,
                status,
                notes,
                total_value,
                amount,
                quotation_freight,
                datetime(trim(created_at), 'localtime') AS created_at,
                datetime(trim(updated_at), 'localtime') AS updated_at
            FROM quotations
            WHERE quotations.id = ?
        `).get(quotation_id) as Quotation | undefined;

        if (!quotation) return undefined;

        // stmt = statement (instrução/comando)

        // comando para buscar os links da cotação
        const stmtLinks = db.prepare(`
            SELECT ql.id AS quotation_link_id, ql.item_reference_id AS item_reference_id, ql.item_values_id AS item_values_id
            FROM quotation_links ql
            WHERE ql.quotation_id = ?
        `);

        // comando para buscar as referências de itens
        const stmtItemReference = db.prepare(`
            SELECT
                ir.id,
                ir.description,
                ir.internal_code,
                ir.manufacturer_code,
                ir.brand_id,
                b.name AS brand_name,
                ir.ncm,
                ir.notes,
                datetime(ir.created_at, 'localtime') AS created_at,
                datetime(ir.updated_at, 'localtime') AS updated_at
            FROM item_references ir
            LEFT JOIN brands b ON b.id = ir.brand_id
            WHERE ir.id = ?
        `);

        // comando para buscar os links de referência de um item
        const stmtReferenceLinksForRef = db.prepare(`
            SELECT
                id,
                item_reference_id,
                content,
                datetime(created_at, 'localtime') AS created_at
            FROM reference_links
            WHERE item_reference_id = ?
            ORDER BY id ASC
        `);

        // item_values deste link (várias linhas podem repetir item_reference_id)
        const stmtItemValuesByLink = db.prepare(`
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
                datetime(created_at, 'localtime') AS created_at
            FROM item_values
            WHERE id = ?
            LIMIT 1
        `);

        const quotationLinks = stmtLinks.all(quotation_id) as QuotationLinkRows[];

        const items: QuotationDetailLine[] = [];

        for (const link of quotationLinks) {

            const item_reference = stmtItemReference.get(link.item_reference_id) as ItemReference | undefined;
            if (!item_reference?.id) continue;

            const reference_links = stmtReferenceLinksForRef.all(link.item_reference_id) as ReferenceLink[];

            const itemValuesRow = stmtItemValuesByLink.get(link.item_values_id) as (
                Omit<
                    ItemValues,
                    "purchase_shipping_before_markup" | "customer_shipping_before_markup"
                > & {
                    purchase_shipping_before_markup: number;
                    customer_shipping_before_markup: number;
                }
            ) | undefined;
            if (!itemValuesRow?.id) continue;
            const item_values: ItemValues = {
                ...itemValuesRow,
                purchase_shipping_before_markup:
                    itemValuesRow.purchase_shipping_before_markup === 1,
                customer_shipping_before_markup:
                    itemValuesRow.customer_shipping_before_markup === 1,
            };

            items.push({
                quotation_link_id: link.quotation_link_id,
                item_reference,
                item_values,
                reference_links,
            });
        }

        items.sort((a, b) => a.item_values.position - b.item_values.position);

        return {
            quotation,
            items,
        };
    };


export default getQuotationFullRepository;