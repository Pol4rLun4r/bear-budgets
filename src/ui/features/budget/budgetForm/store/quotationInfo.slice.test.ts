import { describe, expect, it } from "vitest";
import quotationInfoReducer, {
    initializeStatus,
    resetQuotation,
    setQuotationFreight,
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

    it("stores quotation freight and resets it with the rest of the quotation", () => {
        const scope = "budget_form_edit";
        const withFreight = quotationInfoReducer(
            undefined,
            setQuotationFreight({ scope, data: 25.5 }),
        );
        const resetState = quotationInfoReducer(withFreight, resetQuotation(scope));

        expect(withFreight.budget_form_edit.quotation_freight).toBe(25.5);
        expect(resetState.budget_form_edit.quotation_freight).toBe(0);
    });
});
