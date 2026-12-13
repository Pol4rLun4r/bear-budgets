import { api } from "@/app/api";

type QuotationSaveResult<T> = {
    data: T;
    warnings?: string[];
};

export const quotationApi = api.injectEndpoints({
    endpoints: (build) => ({
        getNextQuotationId: build.query<number, void>({
            async queryFn() {
                const result = await window.api.quotation.getNextId();

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            providesTags: ["QuotationSummary"],
        }),
        getQuotationDashboardMetrics: build.query<QuotationDashboardData, string>({
            async queryFn(month) {
                const result = await window.api.quotation.getDashboardMetrics(month);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            providesTags: ["QuotationSummary"],
        }),
        getQuotationSummaries: build.query<Quotation[] | undefined, QuotationSummaryFilter>({
            async queryFn(filter) {
                const result = await window.api.quotation.getAllSummary(filter);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            providesTags: ["QuotationSummary", "Items"],
        }),
        getQuotationSummaryPage: build.query<PaginatedResult<Quotation>, QuotationSummaryPageFilter>({
            async queryFn(filter) {
                const result = await window.api.quotation.getSummaryPage(filter);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            providesTags: ["QuotationSummary", "Items"],
        }),
        getFullQuotation: build.query<QuotationFull | undefined, Quotation["id"]>({
            async queryFn(quotationId) {
                const result = await window.api.quotation.getFull(quotationId);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            providesTags: (_result, _error, quotationId) => [
                "Items",
                { type: "QuotationFull", id: quotationId },
            ],
        }),
        getQuotationByItemValuesId: build.query<QuotationFull, ItemValues["id"]>({
            async queryFn(itemValuesId) {
                const result = await window.api.quotation.getByItemValuesId(itemValuesId);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            providesTags: ["Items"],
        }),
        createQuotation: build.mutation<
            QuotationSaveResult<CreateQuotationResult>,
            CreateQuotation
        >({
            async queryFn(quotation) {
                const result = await window.api.quotation.create(quotation);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return {
                    data: { data: result.data, warnings: result.warnings },
                };
            },
            invalidatesTags: ["QuotationSummary", "QuotationFull", "Items", "Brands"],
        }),
        duplicateQuotation: build.mutation<QuotationFull | undefined, Quotation["id"]>({
            async queryFn(quotationId) {
                const result = await window.api.quotation.duplicate(quotationId);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            invalidatesTags: ["QuotationSummary", "QuotationFull", "Items"],
        }),
        deleteQuotation: build.mutation<boolean, Quotation["id"]>({
            async queryFn(quotationId) {
                const result = await window.api.quotation.delete(quotationId);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return { data: result.data };
            },
            invalidatesTags: ["QuotationSummary", "QuotationFull", "Items"],
        }),
        updateQuotation: build.mutation<
            QuotationSaveResult<QuotationFull | undefined>,
            UpdateQuotation
        >({
            async queryFn(quotation) {
                const result = await window.api.quotation.update(quotation);

                if (!result.success) {
                    return {
                        error: {
                            status: "CUSTOM_ERROR",
                            error: result.data,
                            code: result.code,
                        },
                    };
                }

                return {
                    data: { data: result.data, warnings: result.warnings },
                };
            },
            invalidatesTags: (_result, _error, { quotation }) => [
                "QuotationSummary",
                "Items",
                "Brands",
                { type: "QuotationFull", id: quotation.id },
            ],
        }),
    }),
});

export const {
    useGetNextQuotationIdQuery,
    useGetQuotationDashboardMetricsQuery,
    useGetFullQuotationQuery,
    useGetQuotationSummariesQuery,
    useGetQuotationSummaryPageQuery,
    useLazyGetQuotationByItemValuesIdQuery,
    useDuplicateQuotationMutation,
    useDeleteQuotationMutation,
} = quotationApi;
