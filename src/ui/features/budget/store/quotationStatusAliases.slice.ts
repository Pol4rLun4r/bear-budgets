import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

export const loadQuotationStatusAliases = createAsyncThunk(
    "quotationStatusAliases/load",
    async () => window.api.quotationStatusAliases.get(),
);

export const setQuotationStatusAlias = createAsyncThunk(
    "quotationStatusAliases/set",
    async (alias: { status: QuotationStatus; alias: string | null }) =>
        window.api.quotationStatusAliases.set(alias),
);

interface QuotationStatusAliasesState {
    value: QuotationStatusAliases;
    loadStatus: "idle" | "loading" | "loaded" | "error";
    loadError: string | null;
    pendingWrites: number;
}

const initialState: QuotationStatusAliasesState = {
    value: {},
    loadStatus: "idle",
    loadError: null,
    pendingWrites: 0,
};

const quotationStatusAliasesSlice = createSlice({
    name: "quotationStatusAliases",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder
            .addCase(loadQuotationStatusAliases.pending, (state) => {
                state.loadStatus = "loading";
                state.loadError = null;
            })
            .addCase(loadQuotationStatusAliases.fulfilled, (state, action) => {
                state.value = action.payload;
                state.loadStatus = "loaded";
            })
            .addCase(loadQuotationStatusAliases.rejected, (state, action) => {
                state.loadStatus = "error";
                state.loadError = action.error.message
                    ?? "Não foi possível carregar os apelidos dos status.";
            })
            .addCase(setQuotationStatusAlias.pending, (state) => {
                state.pendingWrites += 1;
            })
            .addCase(setQuotationStatusAlias.fulfilled, (state, action) => {
                state.value = action.payload;
                state.pendingWrites = Math.max(0, state.pendingWrites - 1);
            })
            .addCase(setQuotationStatusAlias.rejected, (state) => {
                state.pendingWrites = Math.max(0, state.pendingWrites - 1);
            });
    },
});

export default quotationStatusAliasesSlice.reducer;
