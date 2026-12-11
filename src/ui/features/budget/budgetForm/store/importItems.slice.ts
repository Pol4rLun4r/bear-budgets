import { createSlice, type PayloadAction } from "@reduxjs/toolkit"

import type { BudgetFormScope } from "./@rootReducer"
import { analyzeImportItems } from "./importItems.thunk"
import type {
    ImportItemsAnalysis,
    ImportPreviewItem,
    ImportItemsState,
} from "./importItems.types"

const createEmptyImportItemsState = (): ImportItemsState => ({
    activeStep: "input",
    text: "",
    items: [],
    errors: [],
    searchError: null,
    status: "idle",
})

const initialState: Record<BudgetFormScope, ImportItemsState> = {
    budget_form_create: createEmptyImportItemsState(),
    budget_form_edit: createEmptyImportItemsState(),
}

const importItemsSlice = createSlice({
    name: "budget-import-items",
    initialState,
    reducers: {
        setImportItemsText: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; text: string }>,
        ) => {
            const target = state[action.payload.scope]
            target.text = action.payload.text
            target.activeStep = "input"
            target.items = []
            target.errors = []
            target.searchError = null
            target.status = "idle"
            target.requestId = undefined
        },
        setImportItemsStep: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; step: ImportItemsState["activeStep"] }>,
        ) => {
            state[action.payload.scope].activeStep = action.payload.step
        },
        setImportItemReference: (
            state,
            action: PayloadAction<{
                scope: BudgetFormScope;
                line: number;
                referenceId: string | null;
            }>,
        ) => {
            const item = state[action.payload.scope].items.find(
                (current) => current.line === action.payload.line,
            )
            if (item) item.selectedReferenceId = action.payload.referenceId
        },
        updateImportItem: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; item: ImportPreviewItem }>,
        ) => {
            const index = state[action.payload.scope].items.findIndex(
                (item) => item.line === action.payload.item.line,
            )
            if (index >= 0) state[action.payload.scope].items[index] = action.payload.item
        },
        resetImportItems: (state, action: PayloadAction<BudgetFormScope>) => {
            state[action.payload] = createEmptyImportItemsState()
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(analyzeImportItems.pending, (state, action) => {
                const target = state[action.meta.arg.scope]
                target.status = "analyzing"
                target.searchError = null
                target.items = []
                target.requestId = action.meta.requestId
            })
            .addCase(analyzeImportItems.fulfilled, (state, action) => {
                const target = state[action.meta.arg.scope]
                if (target.requestId !== action.meta.requestId) return

                target.items = action.payload.items
                target.errors = action.payload.errors
                target.searchError = null
                target.status = "idle"
                target.activeStep = "review"
                target.requestId = undefined
            })
            .addCase(analyzeImportItems.rejected, (state, action) => {
                const target = state[action.meta.arg.scope]
                if (target.requestId !== action.meta.requestId) return

                target.searchError = action.payload
                    ?? "Não foi possível pesquisar as referências dos itens. Tente analisar a lista novamente."
                target.status = "failed"
                target.activeStep = "review"
                target.requestId = undefined
            })
    },
})

export const {
    setImportItemsText,
    setImportItemsStep,
    setImportItemReference,
    updateImportItem,
    resetImportItems,
} = importItemsSlice.actions

export type { ImportItemsAnalysis }

export default importItemsSlice.reducer
