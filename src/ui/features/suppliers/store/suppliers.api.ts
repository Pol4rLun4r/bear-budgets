import { api } from "@/app/api";

const suppliersApi = api.injectEndpoints({
    endpoints: (build) => ({
        getSuppliers: build.query<Supplier[], void>({
            async queryFn() {
                const result = await window.api.suppliers.getAll();
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            providesTags: ["Suppliers"],
        }),
        createSupplier: build.mutation<Supplier, SupplierCreatePayload>({
            async queryFn(payload) {
                const result = await window.api.suppliers.create(payload);
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            invalidatesTags: ["Suppliers", "Orders"],
        }),
        updateSupplier: build.mutation<Supplier, SupplierUpdatePayload>({
            async queryFn(payload) {
                const result = await window.api.suppliers.update(payload);
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            invalidatesTags: ["Suppliers", "Orders"],
        }),
        deleteSupplier: build.mutation<{ deleted: boolean; order_count: number }, SupplierDeletePayload>({
            async queryFn(payload) {
                const result = await window.api.suppliers.delete(payload);
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            invalidatesTags: ["Suppliers", "Orders"],
        }),
    }),
});

export const {
    useGetSuppliersQuery,
    useCreateSupplierMutation,
    useUpdateSupplierMutation,
    useDeleteSupplierMutation,
} = suppliersApi;
