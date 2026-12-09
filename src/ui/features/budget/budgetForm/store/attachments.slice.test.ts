import { describe, expect, it } from "vitest";

import attachmentsReducer, {
    resetBudgetAttachments,
    setAttachmentSnapshot,
} from "./attachments.slice";

describe("budget attachments state", () => {
    it("starts a quotation creation ready for a new attachment draft", () => {
        const state = attachmentsReducer(undefined, { type: "test" });

        expect(state.budget_form_create.status).toBe("ready");
        expect(state.budget_form_create.draftId).toBeNull();
        expect(state.budget_form_edit.status).toBe("idle");
    });

    it("resets a created quotation to a fresh, ready attachment state", () => {
        const state = attachmentsReducer(
            undefined,
            setAttachmentSnapshot({
                scope: "budget_form_create",
                draftId: "draft-id",
                quotationId: null,
                items: [],
                originalItems: [],
            }),
        );

        const resetState = attachmentsReducer(
            state,
            resetBudgetAttachments("budget_form_create"),
        );

        expect(resetState.budget_form_create).toMatchObject({
            draftId: null,
            quotationId: null,
            items: [],
            originalItems: [],
            status: "ready",
            error: null,
            copying: false,
            mutating: false,
            reordering: false,
            progress: {},
        });
    });
});
