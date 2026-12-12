// database
import type { Database } from "better-sqlite3";

// rules
import { createRules } from "../../rules/index.js";

// utils
import { failure, success } from "../../utils/handleSuccess.js";

// repositories
import { createRepositories } from "../../repositories/index.js";

/** criar cotação (completa) */
const createQuotation = (db: Database) => (payload: CreateQuotation) => {
    const repo = createRepositories(db);
    const rules = createRules();

    // validar regras para criar cotação
    const validateQuotation = rules.quotation.create({
        notes: payload.quotation.notes,
        status: payload.quotation.status,
        amount: payload.quotation.amount,
        total_value: payload.quotation.total_value,
        quotation_freight: payload.quotation.quotation_freight,
        itemsCount: payload.items.length,
    });

    // quotation errors
    if (!validateQuotation.success) {
        return validateQuotation;
    };

    // validar regras para criar items
    const validateItems = rules.item.createAndAdd({
        // @ts-expect-error - precisa ajustar o tipo de items no payload para ser compatível com o que a regra espera
        items: payload.items,
        quotationExists: true,
    });

    // items errors
    if (!validateItems.success) {
        return validateItems;
    }

    for (const item of validateItems.data.items) {
        const brandId = item.item_reference.brand_id;
        if (brandId != null && !repo.brand.getById(brandId)) {
            return failure("A marca selecionada não foi encontrada.", "BRAND_NOT_FOUND");
        }
    }

    return db.transaction(() => {
        const quotation = repo.quotation.base.create(validateQuotation.data);
        if (
            !quotation?.id
            || !Number.isSafeInteger(quotation.id)
            || quotation.id <= 0
        ) {
            throw new Error("A cotação foi criada sem um identificador válido.");
        }

        const links = repo.workFlows.addItemToQuotation(
            quotation.id,
            validateItems.data.items,
        );
        if (
            links.length !== validateItems.data.items.length
            || links.some((link) => link.id === undefined || link.quotation_id !== quotation.id)
        ) {
            throw new Error("Não foi possível confirmar os vínculos dos itens com a cotação criada.");
        }

        return success({ quotationId: quotation.id, links });
    })();
};

export default createQuotation;
