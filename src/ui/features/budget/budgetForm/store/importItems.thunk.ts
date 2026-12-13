import { createAsyncThunk } from "@reduxjs/toolkit"

import type { BudgetFormScope } from "./@rootReducer"
import { addItems } from "./itemTable.slice"
import {
    selectCanImportItems,
    selectImportDefaultMarkup,
    selectImportDefaultValues,
    selectImportItemsState,
} from "./importItems.selectors"
import type {
    ExistingReference,
    ImportItemsAnalysis,
    ImportPreviewItem,
} from "./importItems.types"
import { createNewReferenceValue } from "./importItems.types"
import { parseItemsText } from "../utils/parseItemsText"

import type { RootState } from "../../../../app/store"
import { itemReference } from "../../itemForm/store/item.api"
import type { ItemFormState } from "../../itemForm/store/itemForm.slice"

interface ImportItemsThunkConfig {
    state: RootState;
    rejectValue: string;
}

interface AnalyzeImportItemsArgs {
    scope: BudgetFormScope;
}

interface AddImportedItemsArgs {
    scope: BudgetFormScope;
}

const getSearchErrorMessage = (error: unknown) => {
    if (
        typeof error === "object"
        && error !== null
        && "error" in error
        && typeof error.error === "string"
    ) {
        return error.error
    }

    if (error instanceof Error) return error.message

    return "Não foi possível pesquisar as referências dos itens. Tente analisar a lista novamente."
}

const findExistingReferences = async (
    items: ImportPreviewItem[],
    searchReference: (query: SearchItemReferenceQuery) => Promise<ItemReference[] | undefined>,
): Promise<ImportPreviewItem[]> => {
    const analyzedItems: ImportPreviewItem[] = []

    for (const item of items) {
        const candidates = await searchReference({
            description: item.item_reference.description,
            internal_code: item.item_reference.internal_code,
            manufacturer_code: item.item_reference.manufacturer_code,
        })

        const existingReferences = (candidates ?? []).filter(
            (candidate): candidate is ExistingReference =>
                typeof candidate.id === "number" && candidate.id > 0,
        )

        analyzedItems.push({
            ...item,
            candidates: existingReferences,
            selectedReferenceId: existingReferences.length === 0
                ? createNewReferenceValue
                : null,
        })
    }

    return analyzedItems
}

export const analyzeImportItems = createAsyncThunk<
    ImportItemsAnalysis,
    AnalyzeImportItemsArgs,
    ImportItemsThunkConfig
>(
    "budgetForm/analyzeImportItems",
    async ({ scope }, { dispatch, getState, rejectWithValue }) => {
        const state = getState()
        const importState = selectImportItemsState(state, scope)
        const parsed = parseItemsText(importState.text, selectImportDefaultMarkup(state))
        const items: ImportPreviewItem[] = parsed.items.map((item) => ({
            ...item,
            candidates: [],
            selectedReferenceId: null,
        }))

        try {
            return {
                items: await findExistingReferences(
                    items,
                    (query) => dispatch(
                        itemReference.endpoints.searchItemDescription.initiate(
                            query,
                            { subscribe: false },
                        ),
                    ).unwrap(),
                ),
                errors: parsed.errors,
            }
        } catch (error) {
            return rejectWithValue(getSearchErrorMessage(error))
        }
    },
)

export const addImportedItems = createAsyncThunk<
    void,
    AddImportedItemsArgs,
    ImportItemsThunkConfig
>(
    "budgetForm/addImportedItems",
    async ({ scope }, { dispatch, getState, rejectWithValue }) => {
        const state = getState()

        if (!selectCanImportItems(state, scope)) {
            return rejectWithValue("Revise a conferência e escolha as referências antes de importar.")
        }

        const importState = selectImportItemsState(state, scope)
        const defaultValues = selectImportDefaultValues(state)
        const items: ItemFormState[] = importState.items.map((item) => {
            const selectedReference = item.selectedReferenceId === createNewReferenceValue
                ? undefined
                : item.candidates.find(
                    (candidate) => String(candidate.id) === item.selectedReferenceId,
                )

            return {
                temp_id: "",
                toggleStMode: item.toggleStMode ?? false,
                is_highlight: false,
                item_reference: selectedReference ?? item.item_reference,
                reference_links: [],
                item_values: {
                    unit_price: item.item_values.unit_price,
                    quantity: item.item_values.quantity,
                    markup: String(item.item_values.markup),
                    ipi: item.item_values.ipi,
                    st: item.item_values.st,
                    purchase_shipping: item.item_values.purchase_shipping,
                    purchase_shipping_before_markup:
                        defaultValues?.defaultPurchaseShippingBeforeMarkup ?? false,
                    customer_shipping_before_markup:
                        defaultValues?.defaultCustomerShippingBeforeMarkup ?? false,
                    customer_shipping: item.item_values.customer_shipping,
                    extra_value: item.item_values.extra_value,
                    discount_value: item.item_values.discount_value,
                    discount_type: item.item_values.discount_type ?? "fixed",
                    boarding: defaultValues?.defaultBoarding ?? 0,
                    delivery: defaultValues?.defaultDelivery ?? 3,
                    tag: 0,
                },
            }
        })
        dispatch(addItems({ scope, items }))
    },
)
