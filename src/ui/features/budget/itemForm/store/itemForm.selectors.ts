// redux
import { createSelector } from "@reduxjs/toolkit";

// types
import type { RootState } from "@/app/store";
import type { ItemFormScope } from "./itemForm.slice";
import type { BudgetFormScope } from "../../budgetForm/store/@rootReducer";

// utils
import { isDefinedMarkup, isDefinedNonNegative } from "@/utils/itemFormValidation";
import { hasItemChanged } from "@/utils/budgetComparison";
import { hasHiddenItemReferenceContent } from "./hiddenItemReferenceContent";
import { createCalculations } from "../utils/createCalculations";

// pega todo os dados do itemForm (formulário do item)
export const getItemFormState = (state: RootState, scope: ItemFormScope) =>
    state.itemForm.form[scope];

export const getSwitchModeReferenceForm = (state: RootState) =>
    state.itemForm.switch.item_reference.mode;

export const getSimpleModeVisibleReferenceFields = (state: RootState) =>
    state.settings.value?.interface.itemForm.itemReference.simpleModeVisibleFields ?? [];

export const getSwitchModeValuesForm = (state: RootState) =>
    state.itemForm.switch.item_values.mode;

const emptyVisibleItemValuesFields: ItemValuesVisibleField[] = [];

export const getSimpleModeVisibleValuesFields = (state: RootState) =>
    state.settings.value?.interface.itemForm.itemValues.simpleModeVisibleFields ??
    emptyVisibleItemValuesFields;

export const getDefaultItemValues = (state: RootState) =>
    state.settings.value?.interface.itemForm.itemValues;

export const getItemFormCalculationSummary = createSelector(
    [
        (state: RootState, scope: ItemFormScope) =>
            state.itemForm.form[scope].item_values,
        (state: RootState, scope: ItemFormScope) =>
            state.itemForm.form[scope].toggleStMode,
        getSwitchModeValuesForm,
        getSimpleModeVisibleValuesFields,
    ],
    (itemValues, switchStMode, simpleMode, simpleModeVisibleFields) => {
        const visibleFields = new Set(simpleModeVisibleFields);

        const isVisible = (field: ItemValuesVisibleField) =>
            !simpleMode || visibleFields.has(field);

        const calculations = createCalculations({
            itemValues,
            switchStMode,
            isVisible,
        }).filter(({ visible }) => visible);

        return {
            visibleCalculations: calculations,
            primaryCalculations: calculations.filter(({ primary }) => primary),
            detailCalculations: calculations.filter(({ primary }) => !primary),
            showDeliveryEstimate: isVisible("boarding") && isVisible("delivery"),
            boardingDays: itemValues.boarding ?? 0,
            deliveryDays: itemValues.delivery ?? 0,
        };
    },
);

export const getStepState = (state: RootState, scope: ItemFormScope) =>
    state.itemForm.steps[scope].step

export const isHiddenValueWarning = (state: RootState, scope: ItemFormScope) => {
    const step = state.itemForm.steps[scope].step;

    const itemValues = state.itemForm.form[scope].item_values;
    const switchMode = state.itemForm.switch.item_values.mode;
    const visibleFields = new Set(getSimpleModeVisibleValuesFields(state));

    const defaultDelivery =
        state.settings.value?.interface.itemForm.itemValues.defaultDelivery ?? 3;

    const hasHiddenValue =
        (Boolean(itemValues.ipi) && !visibleFields.has("ipi")) ||
        (Boolean(itemValues.st) && !visibleFields.has("st")) ||
        (Boolean(itemValues.extra_value) && !visibleFields.has("extraValue")) ||
        (Boolean(itemValues.discount_value) && !visibleFields.has("discount")) ||
        (Boolean(itemValues.boarding) && !visibleFields.has("boarding")) ||
        (itemValues.delivery != null &&
            itemValues.delivery !== defaultDelivery &&
            !visibleFields.has("delivery")) ||
        (Boolean(itemValues.purchase_shipping) && !visibleFields.has("purchaseShipping")) ||
        (Boolean(itemValues.customer_shipping) && !visibleFields.has("customerShipping"));

    return hasHiddenValue && step !== 0 && switchMode;
};

export const isHiddenReferenceWarning = (state: RootState, scope: ItemFormScope) => {
    const isReferenceStep = state.itemForm.steps[scope].step === 0;
    const switchMode = state.itemForm.switch.item_reference.mode;

    const visibleFields = getSimpleModeVisibleReferenceFields(state);
    const itemForm = state.itemForm.form[scope];

    return (
        isReferenceStep &&
        switchMode &&
        hasHiddenItemReferenceContent(
            itemForm.item_reference,
            itemForm.reference_links,
            state.itemForm.linkForm[scope].content,
            visibleFields,
        )
    );
};

export const isHasDescription = (state: RootState, scope: ItemFormScope) => {
    return state.itemForm.form[scope].item_reference.description!.trim().length > 0;
}

export const isHasNotes = (state: RootState, scope: ItemFormScope) => {
    const notes = state.itemForm.form[scope].item_reference.notes;

    const hasNotes = notes === null ? false : notes === undefined ? false : notes?.length <= 0 ? false : true;

    return hasNotes
}

export const isHasItemReferenceId = (state: RootState, scope: ItemFormScope) => {
    const itemReferenceId = state.itemForm.form[scope].item_reference.id;

    return itemReferenceId !== undefined && itemReferenceId !== null;
};

export const isCanSubmitItemForm = (
    state: RootState,
    scope: ItemFormScope,
    budgetScope: BudgetFormScope,
) => {
    const item = getItemFormState(state, scope);
    const { item_reference, item_values } = item;

    const isValid = Boolean(item_reference.description?.trim()) &&
        isDefinedNonNegative(item_values.quantity) &&
        isDefinedMarkup(item_values.markup);

    if (!isValid) return false;
    if (scope !== "item_form_edit") return true;

    const originalItem = state.budgetForm.itemTable[budgetScope]
        .find(({ temp_id }) => temp_id === item.temp_id);

    return originalItem !== undefined && hasItemChanged(originalItem, item);
};