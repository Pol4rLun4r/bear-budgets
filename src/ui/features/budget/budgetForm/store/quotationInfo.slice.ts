// redux
import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { BudgetFormScope } from "./@rootReducer";

export interface QuotationInfoSate {
    budget_form_create: Quotation;
    budget_form_edit: Quotation;
    statusInitialized: Record<BudgetFormScope, boolean>;
}

export const createEmptyQuotationData = (): Quotation => {
    return {
        id: undefined,
        notes: undefined,
        status: 0,
        amount: 0,
        total_value: 0,
        quotation_freight: 0,
        created_at: undefined,
        updated_at: undefined
    }
};

const initialState: QuotationInfoSate = {
    budget_form_create: createEmptyQuotationData(),
    budget_form_edit: createEmptyQuotationData(),
    statusInitialized: {
        budget_form_create: false,
        budget_form_edit: false,
    },
}

const draft = (state: QuotationInfoSate, scope: BudgetFormScope): Quotation => {
    return state[scope];
};

const quotationInfoSlice = createSlice({
    name: "budget-quotation-info",
    initialState,
    reducers: {
        setNotes: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: Quotation['notes'] }>
        ) => {
            const quotation = draft(state, action.payload.scope);

            quotation.notes = action.payload.data;
        },
        setStatus: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: QuotationStatus }>
        ) => {
            const quotation = draft(state, action.payload.scope);

            quotation.status = action.payload.data;
            state.statusInitialized[action.payload.scope] = true;
        },
        initializeStatus: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: QuotationStatus }>
        ) => {
            if (state.statusInitialized[action.payload.scope]) return;

            draft(state, action.payload.scope).status = action.payload.data;
            state.statusInitialized[action.payload.scope] = true;
        },
        setAmount: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: Quotation['amount'] }>
        ) => {
            const quotation = draft(state, action.payload.scope);

            quotation.amount = action.payload.data;
        },
        setTotalValue: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: Quotation['total_value'] }>
        ) => {
            const quotation = draft(state, action.payload.scope);

            quotation.total_value = action.payload.data;
        },
        setQuotationFreight: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: number }>
        ) => {
            draft(state, action.payload.scope).quotation_freight = action.payload.data;
        },
        setQuotation: (
            state: QuotationInfoSate,
            action: PayloadAction<{ scope: BudgetFormScope, data: Quotation }>
        ) => {
            state[action.payload.scope] = action.payload.data
            state.statusInitialized[action.payload.scope] = true;
        },
        resetQuotation: (
            state: QuotationInfoSate,
            action: PayloadAction<BudgetFormScope>
        ) => {
            state[action.payload] = createEmptyQuotationData();
            state.statusInitialized[action.payload] = false;
        }
    }
})

export const {
    setNotes,
    setStatus,
    initializeStatus,
    setQuotation,
    resetQuotation,
    setAmount,
    setTotalValue,
    setQuotationFreight,
} = quotationInfoSlice.actions;

export default quotationInfoSlice.reducer;