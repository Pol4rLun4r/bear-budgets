import type { Database } from "better-sqlite3";

// item
import itemReferenceRepository from "./itemReference.repository.js";
import itemValuesRepository from "./itemValues.repository.js";
import referenceLinksRepository from "./referenceLinks.repository.js";
import brandRepository from "./brand.repository.js";
import supplierRepository from "./supplier.repository.js";

// quotation
import quotationRepository from "./quotation.repository.js";
import quotationLinksRepository from "./quotationLinks.repository.js";
import quotationAttachmentsRepository from "./quotationAttachments.repository.js";
import orderRepository from "./order.repository.js";

// workflows
import addItemToQuotationRepository from "./workFlows/addToQuotation.repository.js";
import duplicateQuotationRepository from "./workFlows/duplicateQuotation.repository.js";
import deleteQuotationRepository from "./workFlows/deleteQuotation.repository.js";
import getQuotationFullRepository from "./workFlows/getFullQuotation.repository.js";
import updateItemReferenceRepository from "./workFlows/updateItemReference.repository.js";

export const createRepositories = (db: Database) => {
    const itemReference = itemReferenceRepository(db);

    return {
        quotation: {
            base: quotationRepository(db),
            links: quotationLinksRepository(db),
            attachments: quotationAttachmentsRepository(db),
        },
        order: orderRepository(db),
        item: {
            reference: itemReference,
            values: itemValuesRepository(db),
            referenceLinks: referenceLinksRepository(db),
        },
        brand: brandRepository(db),
        supplier: supplierRepository(db),
        workFlows: {
            addItemToQuotation: addItemToQuotationRepository(db),
            duplicateQuotation: duplicateQuotationRepository(db),
            deleteQuotation: deleteQuotationRepository(db),
            getQuotationFull: getQuotationFullRepository(db),
            updateItemReference: updateItemReferenceRepository(db),
        }
    };
};

export type Repositories = ReturnType<typeof createRepositories>;