import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BudgetFormScope } from "./@rootReducer";
import { deleteItem, resetTable, setItemTable } from "./itemTable.slice";

type CopiedFieldsState = Record<BudgetFormScope, Record<string, true>>;

const initialState: CopiedFieldsState = {
    budget_form_create: {},
    budget_form_edit: {},
};

const getCopiedFieldKey = (itemId: string, fieldId: string) => `${itemId}:${fieldId}`;

const copiedFieldsSlice = createSlice({
    name: "budget-copied-fields",
    initialState,
    reducers: {
        markFieldCopied: (
            state,
            action: PayloadAction<{
                scope: BudgetFormScope;
                itemId: string;
                fieldId: string;
            }>,
        ) => {
            const { scope, itemId, fieldId } = action.payload;
            const key = getCopiedFieldKey(itemId, fieldId);

            state[scope][key] = true;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(deleteItem, (state, action) => {
                const { scope, tempItemId } = action.payload;
                const prefix = `${tempItemId}:`;
                state[scope] = Object.fromEntries(
                    Object.entries(state[scope]).filter(([key]) => !key.startsWith(prefix)),
                );
            })
            .addCase(resetTable, (state, action) => {
                state[action.payload] = {};
            })
            .addCase(setItemTable, (state, action) => {
                state[action.payload.scope] = {};
            });
    },
});

export const { markFieldCopied } = copiedFieldsSlice.actions;
export default copiedFieldsSlice.reducer;
