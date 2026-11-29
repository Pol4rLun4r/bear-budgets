import { api } from "@/app/api";

const brandsApi = api.injectEndpoints({
    endpoints: (build) => ({
        getBrands: build.query<ItemBrand[], void>({
            async queryFn() {
                const result = await window.api.brands.getAll();
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            providesTags: ["Brands"],
        }),
        createBrand: build.mutation<ItemBrand, string>({
            async queryFn(name) {
                const result = await window.api.brands.create(name);
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            invalidatesTags: ["Brands"],
        }),
        renameBrand: build.mutation<ItemBrand, { id: number; name: string }>({
            async queryFn(payload) {
                const result = await window.api.brands.rename(payload);
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            invalidatesTags: ["Brands", "Items"],
        }),
        deleteBrand: build.mutation<
            { deleted: boolean; item_count: number },
            { id: number; expectedItemCount: number }
        >({
            async queryFn(payload) {
                const result = await window.api.brands.delete(payload);
                return result.success
                    ? { data: result.data }
                    : { error: { status: "CUSTOM_ERROR", error: result.data, code: result.code } };
            },
            invalidatesTags: ["Brands", "Items"],
        }),
    }),
});

export const {
    useGetBrandsQuery,
    useCreateBrandMutation,
    useRenameBrandMutation,
    useDeleteBrandMutation,
} = brandsApi;
