import { Database } from "better-sqlite3";
import { createRepositories } from "../index.js";

const duplicateQuotationRepository = (db: Database) => {
    return db.transaction((quotationId: number): QuotationFull | undefined => {
        const repo = createRepositories(db);
        const original = repo.workFlows.getQuotationFull(quotationId);
        if (!original) return undefined;

        const originalNumber = String(original.quotation.id);
        const notes = `Cópia do orçamento ${originalNumber}${
            original.quotation.notes ? `\n\n${original.quotation.notes}` : ""
        }`;

        const quotation = repo.quotation.base.create({
            status: original.quotation.status,
            notes,
            amount: original.quotation.amount,
            total_value: original.quotation.total_value,
            quotation_freight: original.quotation.quotation_freight ?? 0,
        });

        if (!quotation?.id) {
            throw new Error(`Não foi possível criar a cópia do orçamento ${originalNumber}.`);
        }

        for (const { item_reference: itemReference, item_values: itemValues } of original.items) {
            if (!itemReference.id) {
                throw new Error(`O orçamento ${originalNumber} contém uma referência de item sem ID.`);
            }

            const itemValuesId = repo.item.values.create(itemReference.id, {
                position: itemValues.position,
                quantity: itemValues.quantity,
                tag: itemValues.tag,
                unit_price: itemValues.unit_price,
                markup: itemValues.markup,
                purchase_shipping: itemValues.purchase_shipping,
                purchase_shipping_before_markup: itemValues.purchase_shipping_before_markup,
                customer_shipping: itemValues.customer_shipping,
                customer_shipping_before_markup: itemValues.customer_shipping_before_markup,
                ipi: itemValues.ipi,
                st: itemValues.st,
                extra_value: itemValues.extra_value,
                discount_value: itemValues.discount_value,
                discount_type: itemValues.discount_type,
                boarding: itemValues.boarding,
                delivery: itemValues.delivery,
            });

            repo.quotation.links.create(quotation.id, itemReference.id, itemValuesId);
        }

        return repo.workFlows.getQuotationFull(quotation.id);
    });
};

export default duplicateQuotationRepository;
