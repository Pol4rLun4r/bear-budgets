// redux
import { createSelector } from "@reduxjs/toolkit";
import { RootState } from "@/app/store";
import type { BudgetFormScope } from "./@rootReducer";

// utils
import { hasBudgetChanged } from "@/utils/budgetComparison";
import calcAddItem from "@/utils/calcAddItem";
import { getDeliveryTime } from "@/utils/deliveryTime";
import dayjs from "dayjs";

export const selectBudgetItems = (
    state: Pick<RootState, "budgetForm">,
    scope: BudgetFormScope,
) => state.budgetForm.itemTable[scope];

const selectBudgetSummaryItems = (
    state: Pick<RootState, "budgetForm">,
    scope: BudgetFormScope,
) => state.budgetForm.itemTable[scope];

const selectQuotationFreight = (
    state: Pick<RootState, "budgetForm">,
    scope: BudgetFormScope,
) => state.budgetForm.quotationInfo[scope].quotation_freight ?? 0;

export const selectBudgetSummary = createSelector(
    [selectBudgetSummaryItems, selectQuotationFreight],
    (items, quotationFreight) => {
        const summary = items.reduce(
            (total, item) => {
                const calculation = calcAddItem(item.item_values);

                total.totalBudget += calculation.totalWithAll;
                total.totalCost += calculation.totalWithoutTaxes + (item.item_values.purchase_shipping ?? 0);
                total.totalMarkup += calculation.markupValue;
                total.totalWithTaxes += calculation.totalWithIPIandST;
                total.totalDiscounts += calculation.discountValue;
                total.totalMarginAfterDiscount += calculation.markupValue - calculation.discountValue;
                total.itemCount += 1;
                total.showMargin ||= calculation.markupValue > 0;
                total.showTaxes ||= calculation.ipiValue > 0 || calculation.stValue > 0;
                total.showDiscount ||= calculation.discountValue > 0;

                return total;
            },
            {
                totalBudget: quotationFreight,
                totalCost: 0,
                totalMarkup: 0,
                totalWithTaxes: 0,
                totalDiscounts: 0,
                totalMarginAfterDiscount: 0,
                itemCount: 0,
                showMargin: false,
                showTaxes: false,
                showDiscount: false,
                showMarginAfterDiscount: false,
            },
        );

        summary.showMarginAfterDiscount = summary.showMargin && summary.showDiscount;

        return summary;
    },
);

export const selectBudgetQuotation = (
    state: RootState,
    scope: BudgetFormScope,
) => state.budgetForm.quotationInfo[scope];

export const selectOriginalBudget = (
    state: RootState,
    scope: BudgetFormScope = "budget_form_edit",
) => state.budgetForm.originalBudget[scope];

export const selectBudgetHasChanges = (
    state: Pick<RootState, "budgetForm">,
    scope: BudgetFormScope,
) => {
    const originalBudget = state.budgetForm.originalBudget[scope];

    const attachments = state.budgetForm.attachments[scope];
    const originalAttachments = new Map(
        attachments.originalItems.map((attachment) => [attachment.id, attachment]),
    );
    const hasAttachmentChanges = attachments.items.some((attachment) => {
        if (attachment.staged || attachment.removed) return true;
        const original = originalAttachments.get(attachment.id);
        return original?.display_name !== attachment.display_name
            || original?.position !== attachment.position;
    }) || attachments.copying
        || attachments.mutating
        || attachments.reordering
        || Object.keys(attachments.progress).length > 0
        || (attachments.draftId !== null && attachments.status === "loading");

    return hasAttachmentChanges || (
        originalBudget !== null
        && hasBudgetChanged(originalBudget, {
            quotation: state.budgetForm.quotationInfo[scope],
            items: state.budgetForm.itemTable[scope],
        })
    );
};

export const selectBudgetEditHasChanges = (state: Pick<RootState, "budgetForm">) =>
    selectBudgetHasChanges(state, "budget_form_edit");

export const selectBudgetAttachmentsBusy = (
    state: Pick<RootState, "budgetForm">,
    scope: BudgetFormScope,
) => state.budgetForm.attachments[scope].copying
    || state.budgetForm.attachments[scope].mutating
    || state.budgetForm.attachments[scope].reordering
    || state.budgetForm.attachments[scope].status === "loading";

export const selectCanSubmitBudget = (
    state: Pick<RootState, "budgetForm">,
    scope: BudgetFormScope,
) => {
    if (selectBudgetAttachmentsBusy(state, scope)) return false;
    const quotation = state.budgetForm.quotationInfo[scope];
    return quotation.id === undefined
        ? scope === "budget_form_create" && selectBudgetItems(state, scope).length > 0
        : selectBudgetHasChanges(state, scope);
};

const selectBoardingDays = (
    _state: RootState,
    item: Pick<Partial<ItemValues>, "boarding" | "delivery">,
) => item.boarding ?? 0;

const selectDeliveryDays = (
    _state: RootState,
    item: Pick<Partial<ItemValues>, "boarding" | "delivery">,
) => item.delivery ?? 0;

const selectDeliveryBaseDate = (
    _state: RootState,
    _item: Pick<Partial<ItemValues>, "boarding" | "delivery">,
    baseDate: Date,
) => baseDate;

export const selectItemDeliveryInfo = createSelector(
    [selectBoardingDays, selectDeliveryDays, selectDeliveryBaseDate],
    (boardingDays, deliveryDays, baseDate) => {
        const { totalCalendarDays, deliveryDate: targetDeliveryDate } = getDeliveryTime(
            baseDate,
            boardingDays,
            deliveryDays,
        );

        return {
            deliveryDateLabel: totalCalendarDays > 0
                ? `${totalCalendarDays} dia(s) corrido(s)`
                : "Sem embarque",
            deliveryDate: dayjs(targetDeliveryDate).format("DD/MM/YYYY"),
            hasDeliveryDate: boardingDays > 0 || deliveryDays > 0,
        };
    }
);

export const budgetEditHasChanges = selectBudgetEditHasChanges;
