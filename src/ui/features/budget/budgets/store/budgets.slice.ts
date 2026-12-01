import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

interface BudgetsState {
    search: string;
    statusFilter: QuotationStatus | null;
}

const initialState: BudgetsState = {
    search: "",
    statusFilter: null,
};

const budgetsSlice = createSlice({
    name: "budgets",
    initialState,
    reducers: {
        setSearch: (state, action: PayloadAction<string>) => {
            state.search = action.payload;
        },
        setStatusFilter: (state, action: PayloadAction<QuotationStatus | null>) => {
            state.statusFilter = action.payload;
        },
        clearFilters: (state) => {
            state.search = "";
            state.statusFilter = null;
        },
    },
});

export const { clearFilters, setSearch, setStatusFilter } = budgetsSlice.actions;

export default budgetsSlice.reducer;
