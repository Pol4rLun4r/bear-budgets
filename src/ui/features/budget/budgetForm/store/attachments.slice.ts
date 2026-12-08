import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { BudgetFormScope } from "./@rootReducer";

type AttachmentItem = QuotationAttachmentDraftItem;

type AttachmentProgress = Pick<
    QuotationAttachmentCopyProgress,
    "attachmentId" | "fileName" | "bytesCopied" | "totalBytes"
>;

interface BudgetAttachmentsScopeState {
    draftId: string | null;
    quotationId: number | null;
    items: AttachmentItem[];
    originalItems: AttachmentItem[];
    status: "idle" | "loading" | "ready" | "error";
    error: string | null;
    copying: boolean;
    mutating: boolean;
    reordering: boolean;
    progress: Record<string, AttachmentProgress>;
}

export type BudgetAttachmentsState = Record<BudgetFormScope, BudgetAttachmentsScopeState>;

const createEmptyScopeState = (
    status: BudgetAttachmentsScopeState["status"] = "idle",
): BudgetAttachmentsScopeState => ({
    draftId: null,
    quotationId: null,
    items: [],
    originalItems: [],
    status,
    error: null,
    copying: false,
    mutating: false,
    reordering: false,
    progress: {},
});

const initialState: BudgetAttachmentsState = {
    budget_form_create: createEmptyScopeState("ready"),
    budget_form_edit: createEmptyScopeState(),
};

const attachmentsSlice = createSlice({
    name: "budget-attachments",
    initialState,
    reducers: {
        setAttachmentStatus: (
            state,
            action: PayloadAction<{
                scope: BudgetFormScope;
                status: BudgetAttachmentsScopeState["status"];
                error?: string | null;
            }>,
        ) => {
            const target = state[action.payload.scope];
            target.status = action.payload.status;
            target.error = action.payload.error ?? null;
        },
        setAttachmentSnapshot: (
            state,
            action: PayloadAction<{
                scope: BudgetFormScope;
                draftId: string | null;
                quotationId: number | null;
                items: AttachmentItem[];
                originalItems: AttachmentItem[];
            }>,
        ) => {
            const target = state[action.payload.scope];
            target.draftId = action.payload.draftId;
            target.quotationId = action.payload.quotationId;
            target.items = action.payload.items;
            target.originalItems = action.payload.originalItems;
            target.status = "ready";
            target.error = null;
        },
        setAttachmentItems: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; items: AttachmentItem[] }>,
        ) => {
            state[action.payload.scope].items = action.payload.items;
        },
        setAttachmentCopying: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; copying: boolean }>,
        ) => {
            state[action.payload.scope].copying = action.payload.copying;
            if (!action.payload.copying) state[action.payload.scope].progress = {};
        },
        setAttachmentMutating: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; mutating: boolean }>,
        ) => {
            state[action.payload.scope].mutating = action.payload.mutating;
        },
        setAttachmentReordering: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; reordering: boolean }>,
        ) => {
            state[action.payload.scope].reordering = action.payload.reordering;
        },
        updateAttachmentProgress: (
            state,
            action: PayloadAction<{
                scope: BudgetFormScope;
                progress: AttachmentProgress;
            }>,
        ) => {
            const { attachmentId } = action.payload.progress;
            state[action.payload.scope].progress[attachmentId] = action.payload.progress;
        },
        clearAttachmentProgress: (
            state,
            action: PayloadAction<{ scope: BudgetFormScope; attachmentIds?: string[] }>,
        ) => {
            const target = state[action.payload.scope];
            if (!action.payload.attachmentIds) {
                target.progress = {};
                return;
            }
            action.payload.attachmentIds.forEach((id) => {
                delete target.progress[id];
            });
        },
        resetBudgetAttachments: (state, action: PayloadAction<BudgetFormScope>) => {
            state[action.payload] = createEmptyScopeState(
                action.payload === "budget_form_create" ? "ready" : "idle",
            );
        },
    },
});

export const {
    clearAttachmentProgress,
    resetBudgetAttachments,
    setAttachmentCopying,
    setAttachmentItems,
    setAttachmentMutating,
    setAttachmentReordering,
    setAttachmentSnapshot,
    setAttachmentStatus,
    updateAttachmentProgress,
} = attachmentsSlice.actions;

export default attachmentsSlice.reducer;
