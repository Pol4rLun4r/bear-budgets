import { createSelector } from "@reduxjs/toolkit"

import type { RootState } from "@/app/store"

import type { BudgetFormScope } from "./@rootReducer"
import { createNewReferenceValue } from "./importItems.types"

export const selectImportItemsState = (
    state: RootState,
    scope: BudgetFormScope,
) => state.budgetForm.importItems[scope]

export const selectImportDefaultMarkup = (state: RootState) =>
    state.settings.value?.interface.itemForm.itemValues.defaultMarkup ?? 40

export const selectImportDefaultValues = (state: RootState) =>
    state.settings.value?.interface.itemForm.itemValues

export const selectImportHasReview = createSelector(
    [selectImportItemsState],
    (importState) =>
        importState.errors.length > 0
        || importState.items.length > 0
        || importState.searchError !== null,
)

export const selectImportHasUnresolvedReferences = createSelector(
    [selectImportItemsState],
    (importState) => importState.items.some(
        (item) => item.candidates.length > 0 && item.selectedReferenceId === null,
    ),
)

export const selectCanImportItems = createSelector(
    [selectImportItemsState, selectImportHasUnresolvedReferences],
    (importState, hasUnresolvedReferences) =>
        importState.activeStep === "review"
        && importState.status === "idle"
        && importState.searchError === null
        && importState.errors.length === 0
        && importState.items.length > 0
        && !hasUnresolvedReferences
        && importState.items.every(
            (item) => item.selectedReferenceId === createNewReferenceValue
                || item.candidates.some(
                    (candidate) => String(candidate.id) === item.selectedReferenceId,
                ),
        ),
)
