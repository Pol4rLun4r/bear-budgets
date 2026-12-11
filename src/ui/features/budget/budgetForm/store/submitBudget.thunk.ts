import { createAsyncThunk } from "@reduxjs/toolkit";
import type { RootState } from "@/app/store";
import { quotationApi } from "./quotation.api";
import { resetAllBudgetData } from "./resetAllBudgetData.thunk";
import { setOriginalBudget } from "./originalBudgetSlice";
import { setQuotation } from "./quotationInfo.slice";
import type { BudgetFormScope } from "./@rootReducer";
import { resetPageIfUnfiltered as resetBudgetsPageIfUnfiltered } from "@/features/budget/budgets/store/budgets.slice";
import { resetPageIfUnfiltered as resetItemsPageIfUnfiltered } from "@/features/items/store/list.slice";
import {
    selectBudgetItems,
    selectBudgetAttachmentsBusy,
    selectBudgetQuotation,
} from "./budgetForm.selectors";
import { resetBudgetAttachments } from "./attachments.slice";

interface SubmitBudgetArgs {
    scope: BudgetFormScope;
    keepOpen?: boolean;
}

const getErrorMessage = (error: unknown) => {
    if (
        typeof error === "object" &&
        error !== null &&
        "error" in error &&
        typeof error.error === "string"
    ) {
        return error.error;
    }

    if (error instanceof Error) return error.message;

    return "Ocorreu um erro desconhecido ao salvar o orçamento.";
};

export const submitBudget = createAsyncThunk<
    string[],
    SubmitBudgetArgs,
    { state: RootState; rejectValue: string }
>(
    "budgets/submitBudget",
    async ({ scope, keepOpen = false }, { dispatch, getState, rejectWithValue }) => {
        const state = getState();
        const quotation = selectBudgetQuotation(state, scope);
        const items = selectBudgetItems(state, scope);
        const attachmentState = state.budgetForm.attachments[scope];

        if (selectBudgetAttachmentsBusy(state, scope)) {
            return rejectWithValue("Aguarde a conclusão do carregamento ou da cópia dos anexos.");
        }

        try {
            if (scope === "budget_form_create" && quotation.id === undefined) {
                const result = await dispatch(quotationApi.endpoints.createQuotation.initiate({
                    quotation: {
                        notes: quotation.notes,
                        status: quotation.status ?? 0,
                        amount: quotation.amount,
                        total_value: quotation.total_value,
                        quotation_freight: quotation.quotation_freight ?? 0,
                    },
                    ...(attachmentState.draftId
                        ? { attachmentDraftId: attachmentState.draftId }
                        : {}),
                    items,
                })).unwrap();

                dispatch(resetBudgetsPageIfUnfiltered());
                dispatch(resetItemsPageIfUnfiltered(
                    Boolean(getState().items.search?.trim()),
                ));

                if (keepOpen) {
                    const quotationId = result.data?.[0]?.quotation_id;
                    if (quotationId === undefined) {
                        return rejectWithValue("Não foi possível identificar o orçamento recém-criado.");
                    }

                    const savedQuotation = { ...quotation, id: quotationId };
                    dispatch(setQuotation({ scope, data: savedQuotation }));
                    dispatch(setOriginalBudget({
                        scope,
                        data: { quotation: savedQuotation, items },
                    }));
                    dispatch(resetBudgetAttachments(scope));
                } else {
                    dispatch(resetAllBudgetData());
                }

                return result.warnings ?? [];
            }

            if (quotation.id === undefined) {
                return rejectWithValue("Não foi possível identificar o orçamento para edição.");
            }

            const result = await dispatch(quotationApi.endpoints.updateQuotation.initiate({
                quotation: {
                    id: quotation.id,
                    status: quotation.status ?? 0,
                    amount: quotation.amount,
                    total_value: quotation.total_value,
                    notes: quotation.notes,
                    quotation_freight: quotation.quotation_freight ?? 0,
                },
                ...(attachmentState.draftId
                    ? { attachmentDraftId: attachmentState.draftId }
                    : {}),
                items,
            })).unwrap();

            if (scope === "budget_form_create" && !keepOpen) {
                dispatch(resetAllBudgetData());
            } else {
                dispatch(setOriginalBudget({ scope, data: { quotation, items } }));
                dispatch(resetBudgetAttachments(scope));
            }

            return result.warnings ?? [];
        } catch (error) {
            return rejectWithValue(getErrorMessage(error));
        }
    },
);
