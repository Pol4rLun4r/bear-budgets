import { describe, expect, it } from "vitest";
import quotationInfoReducer, {
    initializeStatus,
    resetQuotation,
    setStatus,
} from "./quotationInfo.slice";

describe("quotation status initialization", () => {
    it("preserves the selected status when the form is initialized again", () => {
        const scope = "budget_form_create";
        const initializedState = quotationInfoReducer(
            undefined,
            initializeStatus({ scope, data: 1 }),
        );
        const selectedState = quotationInfoReducer(
            initializedState,
            setStatus({ scope, data: 2 }),
        );
        const reopenedState = quotationInfoReducer(
            selectedState,
            initializeStatus({ scope, data: 1 }),
        );

        expect(reopenedState.budget_form_create.status).toBe(2);
    });

    it("applies the configured status again after the quotation is reset", () => {
        const scope = "budget_form_create";
        const initializedState = quotationInfoReducer(
            undefined,
            initializeStatus({ scope, data: 1 }),
        );
        const resetState = quotationInfoReducer(
            initializedState,
            resetQuotation(scope),
        );
        const nextState = quotationInfoReducer(
            resetState,
            initializeStatus({ scope, data: 2 }),
        );

        expect(nextState.budget_form_create.status).toBe(2);
    });
});
