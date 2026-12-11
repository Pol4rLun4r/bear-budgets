import type { AppDispatch } from "@/app/store";
import { setItemTable } from "./itemTable.slice";
import { setOriginalBudget } from "./originalBudgetSlice";
import { setQuotation } from "./quotationInfo.slice";

export const loadQuotationIntoEditScope = (
    dispatch: AppDispatch,
    quotation: QuotationFull,
) => {
    const items = quotation.items.map((item) => ({
        ...item,
        temp_id: "",
        toggleStMode: false,
        is_highlight: false,
    }));

    dispatch(setItemTable({
        scope: "budget_form_edit",
        data: items,
    }));
    dispatch(setQuotation({
        scope: "budget_form_edit",
        data: quotation.quotation,
    }));
    dispatch(setOriginalBudget({
        scope: "budget_form_edit",
        data: { quotation: quotation.quotation, items },
    }));
};
