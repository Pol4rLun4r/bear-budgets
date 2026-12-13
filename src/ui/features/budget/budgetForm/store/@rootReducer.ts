import { combineReducers } from "@reduxjs/toolkit";

// slicers
import itemTableSlice from "./itemTable.slice";
import itemTableSwitchSlice from "./itemTableSwitch.slice";
import importItemsSlice from "./importItems.slice";
import quotationInfoSlice from './quotationInfo.slice';
import originalBudgetSlice from "./originalBudgetSlice";
import attachmentsSlice from "./attachments.slice";
import copiedFieldsSlice from "./copiedFields.slice";

export type BudgetFormScope = "budget_form_create" | "budget_form_edit";

const budgetFormReducer = combineReducers({
    quotationInfo: quotationInfoSlice,
    attachments: attachmentsSlice,
    copiedFields: copiedFieldsSlice,
    itemTable: itemTableSlice,
    importItems: importItemsSlice,
    itemTableSwitch: itemTableSwitchSlice,
    originalBudget: originalBudgetSlice,
});

export default budgetFormReducer;
