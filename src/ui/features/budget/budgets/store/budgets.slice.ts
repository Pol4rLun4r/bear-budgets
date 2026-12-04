import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface BudgetsState {
    search: string;
    statusFilter: QuotationStatus | null;
    page: number;
}

const initialState: BudgetsState = {
    search: "",
    statusFilter: null,
    page: 1,
};

const budgetsSlice = createSlice({
    name: "budgets",
    initialState,
    reducers: {
        setSearch: (state, action: PayloadAction<string>) => {
            state.search = action.payload;
            state.page = 1;
        },
        setStatusFilter: (state, action: PayloadAction<QuotationStatus | null>) => {
            state.statusFilter = action.payload;
            state.page = 1;
        },
        setPage: (state, action: PayloadAction<number>) => {
            state.page = action.payload;
        },
        resetPageIfUnfiltered: (state) => {
            if (state.search.trim() || state.statusFilter !== null) return;
            state.page = 1;
        },
        clearFilters: (state) => {
            state.search = "";
            state.statusFilter = null;
            state.page = 1;
        },
    },
});

export const {
    clearFilters,
    resetPageIfUnfiltered,
    setPage,
    setSearch,
    setStatusFilter,
} = budgetsSlice.actions;

export default budgetsSlice.reducer;
