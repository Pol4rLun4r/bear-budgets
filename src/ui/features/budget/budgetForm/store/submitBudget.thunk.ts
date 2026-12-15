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

interface SubmitBudgetResult {
    warnings: string[];
    quotationId: number;
    recoveredFromQuotationId?: number;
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

const isQuotationNotFoundError = (error: unknown) =>
    typeof error === "object"
    && error !== null
    && "code" in error
    && error.code === "QUOTATION_NOT_FOUND";

export const submitBudget = createAsyncThunk<
    SubmitBudgetResult,
    SubmitBudgetArgs,
    { state: RootState; rejectValue: string }
>(
    "budgets/submitBudget",
    async ({ scope, keepOpen = false }, { dispatch, getState, rejectWithValue }) => {
        const state = getState();
        const quotation = selectBudgetQuotation(state, scope);
        const items = selectBudgetItems(state, scope);
        const attachmentState = state.budgetForm.attachments[scope];
        const quotationId = quotation.id ?? state.budgetForm.originalBudget[scope]?.quotation.id;
        const isCreatingQuotation = scope === "budget_form_create" && quotationId === undefined;

        if (selectBudgetAttachmentsBusy(state, scope)) {
            return rejectWithValue("Aguarde a conclusão do carregamento ou da cópia dos anexos.");
        }

        try {
            if (isCreatingQuotation) {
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

                if (!Number.isSafeInteger(result.data?.quotationId) || result.data.quotationId <= 0) {
                    return rejectWithValue("Não foi possível identificar o orçamento recém-criado.");
                }

                dispatch(resetBudgetsPageIfUnfiltered());
                dispatch(resetItemsPageIfUnfiltered(
                    Boolean(getState().items.search?.trim()),
                ));

                if (keepOpen) {
                    const savedQuotation = { ...quotation, id: result.data.quotationId };
                    dispatch(setQuotation({ scope, data: savedQuotation }));
                    dispatch(setOriginalBudget({
                        scope,
                        data: { quotation: savedQuotation, items },
                    }));
                    dispatch(resetBudgetAttachments(scope));
                } else {
                    dispatch(resetAllBudgetData());
                }

                return {
                    warnings: result.warnings ?? [],
                    quotationId: result.data.quotationId,
                };
            }

            if (quotationId === undefined || !Number.isSafeInteger(quotationId) || quotationId <= 0) {
                return rejectWithValue("Não foi possível identificar o orçamento para edição.");
            }

            const result = await dispatch(quotationApi.endpoints.updateQuotation.initiate({
                quotation: {
                    id: quotationId,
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
                const savedQuotation = { ...quotation, id: quotationId };
                dispatch(setQuotation({ scope, data: savedQuotation }));
                dispatch(setOriginalBudget({ scope, data: { quotation: savedQuotation, items } }));
                dispatch(resetBudgetAttachments(scope));
            }

            return {
                warnings: result.warnings ?? [],
                quotationId,
            };
        } catch (error) {
            if (scope === "budget_form_create" && quotationId !== undefined && isQuotationNotFoundError(error)) {
                const recoveryNote = `Recuperação automática: o orçamento original de ID ${quotationId} não foi encontrado. Um novo orçamento foi criado para preservar os dados.`;
                const notes = [quotation.notes?.trim(), recoveryNote]
                    .filter((note): note is string => Boolean(note))
                    .join("\n\n");

                try {
                    const result = await dispatch(quotationApi.endpoints.createQuotation.initiate({
                        quotation: {
                            notes,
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

                    if (!Number.isSafeInteger(result.data?.quotationId) || result.data.quotationId <= 0) {
                        return rejectWithValue("Não foi possível identificar o orçamento recriado.");
                    }

                    dispatch(resetBudgetsPageIfUnfiltered());
                    dispatch(resetItemsPageIfUnfiltered(
                        Boolean(getState().items.search?.trim()),
                    ));

                    if (keepOpen) {
                        const savedQuotation = { ...quotation, id: result.data.quotationId, notes };
                        dispatch(setQuotation({ scope, data: savedQuotation }));
                        dispatch(setOriginalBudget({
                            scope,
                            data: { quotation: savedQuotation, items },
                        }));
                        dispatch(resetBudgetAttachments(scope));
                    } else {
                        dispatch(resetAllBudgetData());
                    }

                    return {
                        warnings: result.warnings ?? [],
                        quotationId: result.data.quotationId,
                        recoveredFromQuotationId: quotationId,
                    };
                } catch (recoveryError) {
                    return rejectWithValue(getErrorMessage(recoveryError));
                }
            }

            return rejectWithValue(getErrorMessage(error));
        }
    },
);
