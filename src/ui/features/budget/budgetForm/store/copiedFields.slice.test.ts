import { describe, expect, it } from "vitest";
import { resetTable, deleteItem } from "./itemTable.slice";
import copiedFieldsReducer, { markFieldCopied } from "./copiedFields.slice";

describe("copied fields", () => {
    it("tracks copied fields independently by budget scope and clears them with their item", () => {
        const scope = "budget_form_create";
        const itemId = "item-1";
        const copied = copiedFieldsReducer(undefined, markFieldCopied({
            scope,
            itemId,
            fieldId: "description",
        }));
        const withAnotherScope = copiedFieldsReducer(copied, markFieldCopied({
            scope: "budget_form_edit",
            itemId,
            fieldId: "description",
        }));

        expect(withAnotherScope[scope]).toEqual({ "item-1:description": true });
        expect(withAnotherScope.budget_form_edit).toEqual({ "item-1:description": true });

        const afterDelete = copiedFieldsReducer(withAnotherScope, deleteItem({
            scope,
            tempItemId: itemId,
        }));
        expect(afterDelete[scope]).toEqual({});
        expect(afterDelete.budget_form_edit).toEqual({ "item-1:description": true });
    });

    it("clears copied fields when the budget table is reset", () => {
        const copied = copiedFieldsReducer(undefined, markFieldCopied({
            scope: "budget_form_edit",
            itemId: "item-2",
            fieldId: "quantity",
        }));

        expect(copiedFieldsReducer(copied, resetTable("budget_form_edit")).budget_form_edit)
            .toEqual({});
    });
});
