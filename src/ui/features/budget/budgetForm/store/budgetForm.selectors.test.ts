import { describe, expect, it } from "vitest";

import { createEmptyItemData, type ItemFormState } from "@/features/budget/itemForm/store/itemForm.slice";
import budgetFormReducer from "./@rootReducer";
import { selectBudgetSummary } from "./budgetForm.selectors";
import itemTableReducer, { addItems } from "./itemTable.slice";

const scope = "budget_form_create";

const createItem = (values: Partial<ItemValues>): ItemFormState => {
    const item = createEmptyItemData();
    item.item_values = {
        ...item.item_values,
        unit_price: 100,
        quantity: 1,
        markup: "0",
        ipi: 0,
        st: 0,
        discount_value: 0,
        ...values,
    };

    return item;
};

const selectSummaryFor = (items: ItemFormState[], quotationFreight = 0) => {
    const itemTable = itemTableReducer(
        undefined,
        addItems({ scope, items }),
    );
    const budgetFormState = budgetFormReducer(undefined, { type: "test" });
    const state = {
        budgetForm: {
            ...budgetFormState,
            itemTable,
            quotationInfo: {
                ...budgetFormState.quotationInfo,
                [scope]: {
                    ...budgetFormState.quotationInfo[scope],
                    quotation_freight: quotationFreight,
                },
            },
        },
    };

    return selectBudgetSummary(state, scope);
};

describe("budget summary selector", () => {
    it("hides optional cards when the budget has no margin, taxes, or discount", () => {
        const summary = selectSummaryFor([createItem({})]);

        expect(summary).toMatchObject({
            totalBudget: 100,
            totalCost: 100,
            itemCount: 1,
            showMargin: false,
            showTaxes: false,
            showDiscount: false,
            showMarginAfterDiscount: false,
        });
    });

    it("keeps the discount card without showing margin or margin-after-discount cards", () => {
        const summary = selectSummaryFor([createItem({
            discount_value: 10,
            discount_type: "fixed",
        })]);

        expect(summary).toMatchObject({
            totalBudget: 90,
            totalDiscounts: 10,
            showMargin: false,
            showTaxes: false,
            showDiscount: true,
            showMarginAfterDiscount: false,
        });
    });

    it("shows each optional card when its corresponding values exist", () => {
        const summary = selectSummaryFor([createItem({
            markup: "20",
            ipi: 10,
            discount_value: 5,
            discount_type: "fixed",
        })]);

        expect(summary).toMatchObject({
            totalBudget: 127,
            totalCost: 100,
            totalMarkup: 22,
            totalWithTaxes: 110,
            totalDiscounts: 5,
            totalMarginAfterDiscount: 17,
            showMargin: true,
            showTaxes: true,
            showDiscount: true,
            showMarginAfterDiscount: true,
        });
    });

    it("includes purchase freight in total cost without other additions", () => {
        const summary = selectSummaryFor([createItem({
            unit_price: 45,
            quantity: 3,
            markup: "20",
            ipi: 10,
            st: 15,
            extra_value: 50,
            purchase_shipping: 10,
            customer_shipping: 30,
            discount_value: 5,
        })]);

        expect(summary.totalCost).toBe(145);
    });

    it("adds quotation freight to the full budget total without changing item cost", () => {
        const summary = selectSummaryFor([createItem({})], 35.5);

        expect(summary).toMatchObject({
            totalBudget: 135.5,
            totalCost: 100,
        });
    });
});
