import { afterEach, describe, expect, it, vi } from "vitest"

const { createQuotationMock, updateQuotationMock } = vi.hoisted(() => ({
    createQuotationMock: vi.fn(),
    updateQuotationMock: vi.fn(),
}))

vi.mock("./quotation.api", async () => {
    const { createAsyncThunk } = await import("@reduxjs/toolkit")
    const createQuotation = createAsyncThunk(
        "test/createQuotation",
        async (payload: CreateQuotation) => {
            createQuotationMock(payload)
            return { data: { quotationId: 77, links: [] }, warnings: [] }
        },
    )
    const updateQuotation = createAsyncThunk(
        "test/updateQuotation",
        async (payload: UpdateQuotation) => {
            updateQuotationMock(payload)
            return { data: undefined, warnings: [] }
        },
    )

    return {
        quotationApi: {
            endpoints: {
                createQuotation: { initiate: createQuotation },
                updateQuotation: { initiate: updateQuotation },
            },
        },
    }
})

import store from "@/app/store"

import { resetAllBudgetData } from "./resetAllBudgetData.thunk"
import { setOriginalBudget } from "./originalBudgetSlice"
import { setQuotation } from "./quotationInfo.slice"
import { submitBudget } from "./submitBudget.thunk"
import { addItem } from "./itemTable.slice"
import { setAttachmentSnapshot } from "./attachments.slice"
import { createEmptyItemData } from "../../itemForm/store/itemForm.slice"
import { requestCreateFromQuotation } from "@/features/orders/orders.slice"

const scope = "budget_form_create"
const editScope = "budget_form_edit"
const quotation: Quotation = {
    id: 42,
    notes: "Alteração pendente",
    status: 0,
    amount: 0,
    total_value: 0,
    quotation_freight: 0,
}

const setExistingCreateBudget = () => {
    store.dispatch(setQuotation({ scope, data: quotation }))
    store.dispatch(setOriginalBudget({
        scope,
        data: {
            quotation: { ...quotation, notes: "Notas anteriores" },
            items: [],
        },
    }))
}

const setRecoverableCreateBudget = () => {
    setExistingCreateBudget()
    store.dispatch(setQuotation({
        scope,
        data: { ...quotation, amount: 1, total_value: 100 },
    }))

    const item = createEmptyItemData()
    item.item_reference.description = "Item preservado"
    item.item_values.unit_price = 50
    item.item_values.quantity = 2
    store.dispatch(addItem({ scope, data: item }))
    store.dispatch(setAttachmentSnapshot({
        scope,
        draftId: "attachment-draft-42",
        quotationId: null,
        items: [],
        originalItems: [],
    }))
}

afterEach(() => {
    store.dispatch(resetAllBudgetData())
    createQuotationMock.mockClear()
    updateQuotationMock.mockClear()
})

describe("submitBudget", () => {
    it("resets the create screen after requesting an order from an existing budget", () => {
        setExistingCreateBudget()

        store.dispatch(requestCreateFromQuotation(42))
        store.dispatch(resetAllBudgetData())

        const state = store.getState()
        expect(state.budgetForm.quotationInfo[scope].id).toBeUndefined()
        expect(state.budgetForm.quotationInfo[scope].notes).toBeUndefined()
        expect(state.budgetForm.itemTable[scope]).toEqual([])
        expect(state.budgetForm.originalBudget[scope]).toBeNull()
        expect(state.orders.createFromQuotationId).toBe(42)
    })

    it("resets the create screen after saving changes to an existing budget", async () => {
        setExistingCreateBudget()

        await expect(store.dispatch(submitBudget({ scope })).unwrap()).resolves.toEqual({
            warnings: [],
            quotationId: 42,
        })

        const state = store.getState().budgetForm
        expect(state.quotationInfo[scope].id).toBeUndefined()
        expect(state.quotationInfo[scope].notes).toBeUndefined()
        expect(state.itemTable[scope]).toEqual([])
        expect(state.originalBudget[scope]).toBeNull()
    })

    it("keeps the existing create form when saving and continuing", async () => {
        setExistingCreateBudget()

        await expect(
            store.dispatch(submitBudget({ scope, keepOpen: true })).unwrap(),
        ).resolves.toEqual({
            warnings: [],
            quotationId: 42,
        })

        const state = store.getState().budgetForm
        expect(state.quotationInfo[scope].id).toBe(42)
        expect(state.quotationInfo[scope].notes).toBe("Alteração pendente")
        expect(state.originalBudget[scope]?.quotation.notes).toBe("Alteração pendente")
    })

    it("keeps the explicit ID returned by the create service", async () => {
        await expect(
            store.dispatch(submitBudget({ scope, keepOpen: true })).unwrap(),
        ).resolves.toEqual({
            warnings: [],
            quotationId: 77,
        })

        expect(createQuotationMock).toHaveBeenCalledOnce()
        expect(store.getState().budgetForm.quotationInfo[scope].id).toBe(77)
        expect(store.getState().budgetForm.originalBudget[scope]?.quotation.id).toBe(77)
    })

    it("returns the created ID after resetting the form", async () => {
        await expect(store.dispatch(submitBudget({ scope })).unwrap()).resolves.toEqual({
            warnings: [],
            quotationId: 77,
        })

        expect(store.getState().budgetForm.quotationInfo[scope].id).toBeUndefined()
    })

    it("recovers the edit ID from the original budget snapshot", async () => {
        setExistingCreateBudget()
        store.dispatch(setQuotation({ scope, data: { ...quotation, id: undefined } }))

        await expect(
            store.dispatch(submitBudget({ scope, keepOpen: true })).unwrap(),
        ).resolves.toEqual({
            warnings: [],
            quotationId: 42,
        })

        expect(createQuotationMock).not.toHaveBeenCalled()
        expect(updateQuotationMock).toHaveBeenCalledOnce()
        expect(store.getState().budgetForm.quotationInfo[scope].id).toBe(42)
    })

    it("recreates a missing quotation and records the recovery in its notes", async () => {
        setRecoverableCreateBudget()
        updateQuotationMock.mockImplementationOnce(() => {
            throw { code: "QUOTATION_NOT_FOUND", error: "Cotação com ID 42 não encontrada." }
        })

        await expect(
            store.dispatch(submitBudget({ scope, keepOpen: true })).unwrap(),
        ).resolves.toEqual({
            warnings: [],
            quotationId: 77,
            recoveredFromQuotationId: 42,
        })

        expect(createQuotationMock).toHaveBeenCalledOnce()
        expect(createQuotationMock.mock.calls[0]?.[0]).toMatchObject({
            attachmentDraftId: "attachment-draft-42",
            quotation: {
                amount: 1,
                total_value: 100,
                notes: "Alteração pendente\n\nRecuperação automática: o orçamento original de ID 42 não foi encontrado. Um novo orçamento foi criado para preservar os dados.",
            },
            items: [{
                item_reference: { description: "Item preservado" },
                item_values: { quantity: 2, unit_price: 50 },
            }],
        })
        expect(store.getState().budgetForm.quotationInfo[scope]).toMatchObject({
            id: 77,
            notes: "Alteração pendente\n\nRecuperação automática: o orçamento original de ID 42 não foi encontrado. Um novo orçamento foi criado para preservar os dados.",
        })
        expect(store.getState().budgetForm.attachments[scope].draftId).toBeNull()
    })

    it("recreates a missing quotation and clears the form after creating it", async () => {
        setRecoverableCreateBudget()
        updateQuotationMock.mockImplementationOnce(() => {
            throw { code: "QUOTATION_NOT_FOUND", error: "Cotação com ID 42 não encontrada." }
        })

        await expect(store.dispatch(submitBudget({ scope })).unwrap()).resolves.toEqual({
            warnings: [],
            quotationId: 77,
            recoveredFromQuotationId: 42,
        })

        const state = store.getState().budgetForm
        expect(createQuotationMock).toHaveBeenCalledOnce()
        expect(state.quotationInfo[scope].id).toBeUndefined()
        expect(state.itemTable[scope]).toEqual([])
        expect(state.originalBudget[scope]).toBeNull()
        expect(state.attachments[scope].draftId).toBeNull()
    })

    it("preserves all form data when creating the recovery quotation fails", async () => {
        setRecoverableCreateBudget()
        updateQuotationMock.mockImplementationOnce(() => {
            throw { code: "QUOTATION_NOT_FOUND", error: "Cotação com ID 42 não encontrada." }
        })
        createQuotationMock.mockImplementationOnce(() => {
            throw new Error("Falha ao criar o orçamento recuperado")
        })

        await expect(
            store.dispatch(submitBudget({ scope })).unwrap(),
        ).rejects.toBe("Ocorreu um erro desconhecido ao salvar o orçamento.")

        const state = store.getState().budgetForm
        expect(state.quotationInfo[scope].id).toBe(42)
        expect(state.quotationInfo[scope].notes).toBe("Alteração pendente")
        expect(state.itemTable[scope]).toHaveLength(1)
        expect(state.attachments[scope].draftId).toBe("attachment-draft-42")
    })

    it("does not try to recreate a quotation for other update errors", async () => {
        setRecoverableCreateBudget()
        updateQuotationMock.mockImplementationOnce(() => {
            throw { code: "AMOUNT_MISMATCH", error: "A quantidade de itens não corresponde." }
        })

        await expect(
            store.dispatch(submitBudget({ scope })).unwrap(),
        ).rejects.toBe("Ocorreu um erro desconhecido ao salvar o orçamento.")

        expect(createQuotationMock).not.toHaveBeenCalled()
        expect(store.getState().budgetForm.itemTable[scope]).toHaveLength(1)
        expect(store.getState().budgetForm.attachments[scope].draftId).toBe("attachment-draft-42")
    })

    it("does not recreate a missing quotation from the edit form", async () => {
        store.dispatch(setQuotation({
            scope: editScope,
            data: { ...quotation, amount: 1, total_value: 100 },
        }))
        store.dispatch(setOriginalBudget({
            scope: editScope,
            data: {
                quotation,
                items: [],
            },
        }))
        updateQuotationMock.mockImplementationOnce(() => {
            throw { code: "QUOTATION_NOT_FOUND", error: "Cotação com ID 42 não encontrada." }
        })

        await expect(
            store.dispatch(submitBudget({ scope: editScope })).unwrap(),
        ).rejects.toBe("Ocorreu um erro desconhecido ao salvar o orçamento.")

        expect(createQuotationMock).not.toHaveBeenCalled()
        expect(store.getState().budgetForm.quotationInfo[editScope].id).toBe(42)
    })

    it("uses the original ID when editing a budget in the edit form", async () => {
        store.dispatch(setQuotation({ scope: editScope, data: { ...quotation, id: undefined } }))
        store.dispatch(setOriginalBudget({
            scope: editScope,
            data: {
                quotation,
                items: [],
            },
        }))

        await expect(
            store.dispatch(submitBudget({ scope: editScope, keepOpen: true })).unwrap(),
        ).resolves.toEqual({
            warnings: [],
            quotationId: 42,
        })

        expect(updateQuotationMock).toHaveBeenCalledOnce()
        expect(store.getState().budgetForm.quotationInfo[editScope].id).toBe(42)
    })
})
