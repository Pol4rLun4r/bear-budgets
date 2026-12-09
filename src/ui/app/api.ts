// redux
import { createApi, fakeBaseQuery } from "@reduxjs/toolkit/query/react";

export type IpcError = {
    status: "CUSTOM_ERROR";
    error: string;
    code?: string;
    quotations?: ItemReferenceQuotationUsage[];
};

export const api = createApi({
    reducerPath: "api",
    baseQuery: fakeBaseQuery<IpcError>(),
    tagTypes: ["QuotationSummary", "QuotationFull", "Items", "Brands", "Suppliers", "Orders"],
    endpoints: () => ({}),
});