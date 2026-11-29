import { Database } from "better-sqlite3";

const deleteQuotationRepository = (db: Database) =>
    db.transaction((quotationId: number): boolean => {
        const itemValues = db.prepare(`
            SELECT item_values_id
            FROM quotation_links
            WHERE quotation_id = ?
        `).all(quotationId) as { item_values_id: number }[];

        const result = db.prepare(`
            DELETE FROM quotations
            WHERE id = ?
        `).run(quotationId);

        if (result.changes === 0) return false;

        const deleteUnusedItemValue = db.prepare(`
            DELETE FROM item_values
            WHERE id = ?
                AND NOT EXISTS (
                    SELECT 1
                    FROM quotation_links
                    WHERE item_values_id = ?
                )
        `);

        for (const { item_values_id } of itemValues) {
            deleteUnusedItemValue.run(item_values_id, item_values_id);
        }

        return true;
    });

export default deleteQuotationRepository;
