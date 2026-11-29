import { describe, expect, it, vi } from "vitest"

vi.mock("./importItems.thunk", async () => {
    const { createAsyncThunk } = await import("@reduxjs/toolkit")

    return {
        analyzeImportItems: createAsyncThunk(
            "test/analyzeImportItems",
            async () => ({ items: [], errors: [] }),
        ),
    }
})

import importItemsReducer, {
    resetImportItems,
    setImportItemReference,
    setImportItemsStep,
    setImportItemsText,
} from "./importItems.slice"
import type { ExistingReference, ImportPreviewItem } from "./importItems.types"

describe("importItemsSlice", () => {
    it("resets the review when the pasted text changes", () => {
        const scope = "budget_form_create"
        const withText = importItemsReducer(
            undefined,
            setImportItemsText({ scope, text: "Descrição;COD-01" }),
        )
        const withReview = {
            ...withText,
            [scope]: {
                ...withText[scope],
                activeStep: "review" as const,
                items: [{
                    line: 1,
                    item_reference: { description: "Descrição" },
                    item_values: { unit_price: 0, quantity: 1, markup: 40 },
                    candidates: [],
                    selectedReferenceId: "new-reference",
                }] satisfies ImportPreviewItem[],
            },
        }

        const updated = importItemsReducer(
            withReview,
            setImportItemsText({ scope, text: "Outra descrição;COD-02" }),
        )

        expect(updated[scope]).toMatchObject({
            activeStep: "input",
            text: "Outra descrição;COD-02",
            items: [],
            errors: [],
            searchError: null,
            status: "idle",
        })
    })

    it("stores reference choice and step changes", () => {
        const scope = "budget_form_create"
        const candidate: ExistingReference = {
            id: 8,
            description: "Item cadastrado",
        }
        const initial = importItemsReducer(
            undefined,
            setImportItemsText({ scope, text: "Item cadastrado;COD-08" }),
        )
        const withCandidate = {
            ...initial,
            [scope]: {
                ...initial[scope],
                items: [{
                    line: 1,
                    item_reference: { description: "Item cadastrado" },
                    item_values: { unit_price: 0, quantity: 1, markup: 40 },
                    candidates: [candidate],
                    selectedReferenceId: null,
                }] satisfies ImportPreviewItem[],
            },
        }
        const withSelection = importItemsReducer(
            withCandidate,
            setImportItemReference({ scope, line: 1, referenceId: "8" }),
        )
        const withReviewTab = importItemsReducer(
            withSelection,
            setImportItemsStep({ scope, step: "review" }),
        )

        expect(withReviewTab[scope].items[0].selectedReferenceId).toBe("8")
        expect(withReviewTab[scope].activeStep).toBe("review")
    })

    it("clears the importer state for one budget scope", () => {
        const scope = "budget_form_create"
        const withText = importItemsReducer(
            undefined,
            setImportItemsText({ scope, text: "Descrição;COD-01" }),
        )

        const reset = importItemsReducer(withText, resetImportItems(scope))

        expect(reset[scope]).toMatchObject({
            activeStep: "input",
            text: "",
            items: [],
            errors: [],
            searchError: null,
            status: "idle",
        })
    })
})
