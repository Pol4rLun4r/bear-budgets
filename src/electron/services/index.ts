import type { Database } from "better-sqlite3";

// quotation
import createQuotationService from "./quotation/createQuotation.service.js";
import getAllQuotationsSummaryService from "./quotation/getAllQuotationsSummary.service.js";
import getQuotationDashboardMetricsService from "./quotation/getQuotationDashboardMetrics.service.js";
import getQuotationSummaryPageService from "./quotation/getQuotationSummaryPage.service.js";
import getQuotationFullService from "./quotation/getQuotationFull.service.js";
import getQuotationByItemValuesIdService from "./quotation/getQuotationByItemValuesId.service.js";
import getNextQuotationIdService from "./quotation/getNextQuotationId.service.js";

// item
import searchDescriptionService from "./item/searchDescription.service.js";
import findItemReferences from "./item/findItemReferences.service.js";
import getItemReferencesPageService from "./item/getItemReferencesPage.service.js";
import getReferenceLinksService from "./item/getReferenceLinks.service.js";
import getAllItemValuesByReferenceIdService from "./item/getAllItemValuesByReferenceId.service.js";
import getItemValuesByIdService from "./item/getItemValuesById.service.js";
import getItemDetailsByReferenceIdService from "./item/getItemDetailsByReferenceId.service.js";
import updateItemReferenceService from "./item/updateItemReference.service.js";
import updateQuotation from "./quotation/updateQuotation.service.js";
import duplicateQuotationService from "./quotation/duplicateQuotation.service.js";
import deleteQuotationService from "./quotation/deleteQuotation.service.js";
import deleteItemReferenceService from "./item/deleteItemReference.service.js";
import brandService from "./brand.service.js";
import supplierService from "./supplier.service.js";
import orderService from "./order.service.js";

export const createServices = (db: Database) => ({
    quotation: {
        create: createQuotationService(db),
        getNextId: getNextQuotationIdService(db),
        getAllSummary: getAllQuotationsSummaryService(db),
        getDashboardMetrics: getQuotationDashboardMetricsService(db),
        getSummaryPage: getQuotationSummaryPageService(db),
        getFull: getQuotationFullService(db),
        getByItemValuesId: getQuotationByItemValuesIdService(db),
        duplicate: duplicateQuotationService(db),
        delete: deleteQuotationService(db),
        update: updateQuotation(db)
    },
    item: {
        searchDescription: searchDescriptionService(db),
        findItemReferences: findItemReferences(db),
        getReferencesPage: getItemReferencesPageService(db),
        getReferenceLinks: getReferenceLinksService(db),
        getAllItemValuesByReferenceId: getAllItemValuesByReferenceIdService(db),
        getItemValuesById: getItemValuesByIdService(db),
        getItemDetailsByReferenceId: getItemDetailsByReferenceIdService(db),
        updateItemReference: updateItemReferenceService(db),
        deleteItemReference: deleteItemReferenceService(db),
    },
    brand: brandService(db),
    supplier: supplierService(db),
    order: orderService(db),
})

export type Services = ReturnType<typeof createServices>;