const isQuotationStatus = (status: unknown): status is QuotationStatus =>
    status === 0 ||
    status === 1 ||
    status === 2 ||
    status === 3 ||
    status === 4 ||
    status === 5;

export default isQuotationStatus;
