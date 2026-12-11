import { describe, expect, it } from "vitest";

import { createEmptyItemData, type ItemFormState } from "@/features/budget/itemForm/store/itemForm.slice";
import budgetFormReducer from "./@rootReducer";
import {
    selectBudgetAttachmentsBusy,
    selectBudgetEditHasChanges,
    selectBudgetHasChanges,
    selectBudgetSummary,
    selectCanSubmitBudget,
} from "./budgetForm.selectors";
import itemTableReducer, { addItems } from "./itemTable.slice";
import {
    createEmptyQuotationData,
    setNotes,
    setQuotation,
} from "./quotationInfo.slice";
import { setOriginalBudget } from "./originalBudgetSlice";
import {
    setAttachmentItems,
    setAttachmentReordering,
    setAttachmentSnapshot,
} from "./attachments.slice";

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

describe("budget edit change selector", () => {
    const attachment: QuotationAttachmentDraftItem = {
        id: "11111111-1111-4111-8111-111111111111",
        position: 0,
        storage_name: "22222222-2222-4222-8222-222222222222.pdf",
        original_name: "original.pdf",
        display_name: "original.pdf",
        mime_type: "application/pdf",
        size_bytes: 128,
        availability: "available",
        staged: false,
        removed: false,
    };

    it("detects attachment rename and removal without changes to the budget fields", () => {
        const quotation = createEmptyQuotationData();
        let budgetForm = budgetFormReducer(
            undefined,
            setOriginalBudget({
                scope: "budget_form_edit",
                data: { quotation, items: [] },
            }),
        );
        budgetForm = budgetFormReducer(
            budgetForm,
            setAttachmentSnapshot({
                scope: "budget_form_edit",
                draftId: null,
                quotationId: 10,
                items: [attachment],
                originalItems: [attachment],
            }),
        );

        expect(selectBudgetEditHasChanges({ budgetForm })).toBe(false);

        budgetForm = budgetFormReducer(
            budgetForm,
            setAttachmentItems({
                scope: "budget_form_edit",
                items: [{ ...attachment, position: 1 }],
            }),
        );
        expect(selectBudgetEditHasChanges({ budgetForm })).toBe(true);

        budgetForm = budgetFormReducer(
            budgetForm,
            setAttachmentItems({
                scope: "budget_form_edit",
                items: [{ ...attachment, display_name: "renamed.pdf" }],
            }),
        );
        expect(selectBudgetEditHasChanges({ budgetForm })).toBe(true);

        budgetForm = budgetFormReducer(
            budgetForm,
            setAttachmentItems({
                scope: "budget_form_edit",
                items: [{ ...attachment, removed: true }],
            }),
        );
        expect(selectBudgetEditHasChanges({ budgetForm })).toBe(true);
    });

    it("keeps budget submission busy while attachment order is being saved", () => {
        let budgetForm = budgetFormReducer(undefined, { type: "test" });

        budgetForm = budgetFormReducer(
            budgetForm,
            setAttachmentReordering({
                scope: "budget_form_edit",
                reordering: true,
            }),
        );

        expect(selectBudgetAttachmentsBusy({ budgetForm }, "budget_form_edit")).toBe(true);
        expect(selectBudgetEditHasChanges({ budgetForm })).toBe(true);
    });

    it("enables saving a linked budget after its details change", () => {
        const editScope = "budget_form_edit";
        const quotation = {
            ...createEmptyQuotationData(),
            id: 10,
            notes: "Anotações originais",
        };
        let budgetForm = budgetFormReducer(
            undefined,
            setQuotation({ scope: editScope, data: quotation }),
        );
        budgetForm = budgetFormReducer(
            budgetForm,
            setOriginalBudget({
                scope: editScope,
                data: { quotation, items: [] },
            }),
        );
        budgetForm = budgetFormReducer(
            budgetForm,
            setAttachmentSnapshot({
                scope: editScope,
                draftId: null,
                quotationId: quotation.id ?? null,
                items: [],
                originalItems: [],
            }),
        );

        expect(selectCanSubmitBudget({ budgetForm }, editScope)).toBe(false);

        budgetForm = budgetFormReducer(
            budgetForm,
            setNotes({ scope: editScope, data: "Anotações atualizadas" }),
        );

        expect(selectCanSubmitBudget({ budgetForm }, editScope)).toBe(true);
    });

    it("tracks changes after a newly created budget is kept open", () => {
        const createScope = "budget_form_create";
        const quotation = {
            ...createEmptyQuotationData(),
            id: 11,
            notes: "Orçamento salvo",
        };
        let budgetForm = budgetFormReducer(
            undefined,
            setQuotation({ scope: createScope, data: quotation }),
        );
        budgetForm = budgetFormReducer(
            budgetForm,
            setOriginalBudget({
                scope: createScope,
                data: { quotation, items: [] },
            }),
        );

        expect(selectBudgetHasChanges({ budgetForm }, createScope)).toBe(false);
        expect(selectCanSubmitBudget({ budgetForm }, createScope)).toBe(false);

        budgetForm = budgetFormReducer(
            budgetForm,
            setNotes({ scope: createScope, data: "Nova anotação" }),
        );

        expect(selectBudgetHasChanges({ budgetForm }, createScope)).toBe(true);
        expect(selectCanSubmitBudget({ budgetForm }, createScope)).toBe(true);
    });
});
