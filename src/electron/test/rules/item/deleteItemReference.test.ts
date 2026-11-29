/// <reference types="vitest/globals" />

import deleteItemReference, { rulesCode } from "../../../rules/item/deleteItemReference.js";

describe("deleteItemReference rule", () => {
    it("allows deleting a reference with no quotation usages", () => {
        expect(deleteItemReference({ quotations: [] })).toEqual({
            success: true,
            data: true,
        });
    });

    it("blocks deletion when quotations use the reference", () => {
        expect(deleteItemReference({ quotations: [{ quotation_id: 42 }] })).toEqual({
            success: false,
            data: rulesCode.ITEM_REFERENCE_IN_USE,
            code: "ITEM_REFERENCE_IN_USE",
        });
    });
});
