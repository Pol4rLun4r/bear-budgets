import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BudgetComparisonData } from "@/utils/budgetComparison";
import type { BudgetFormScope } from "./@rootReducer";

type OriginalBudgetState = Record<BudgetFormScope, BudgetComparisonData | null>;

const originalBudgetSlice = createSlice({
    name: "budget-original",
    initialState: {
        budget_form_create: null,
        budget_form_edit: null,
    } as OriginalBudgetState,
    reducers: {
        setOriginalBudget: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; data: BudgetComparisonData | null }>,
        ) => {
            state[action.payload.scope] = action.payload.data;
        },
    },
});

export const { setOriginalBudget } = originalBudgetSlice.actions;

export default originalBudgetSlice.reducer;
