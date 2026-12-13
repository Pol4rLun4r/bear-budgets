import { describe, expect, it } from "vitest";
import { createEmptyItemData } from "../../itemForm/store/itemForm.slice";
import itemTableReducer, {
    addItem,
    addItems,
    applyItemDiscount,
    clearItemDiscount,
    clearItemShipping,
    changeItemShippingMarkupOrder,
    cycleAllItemTags,
    deleteItem,
    diluteItemShipping,
    replaceItemMarkup,
    resetItemTags,
    resetTable,
    setItemTag,
    assignItemBrand,
    setItemTable,
    setTagEditingEnabled,
    updateItemDeliveryEstimate,
} from "./itemTable.slice";

const createPricedItem = (unitPrice: number) => {
    const item = createEmptyItemData();
    item.item_values.unit_price = unitPrice;
    return item;
};

describe("item table tags", () => {
    it("appends multiple imported items with sequential positions", () => {
        const scope = "budget_form_create";
        const firstItem = createPricedItem(10);
        firstItem.toggleStMode = true;
        firstItem.item_values.ipi = 5;
        firstItem.item_values.st = 12.5;
        firstItem.item_values.purchase_shipping = 15;
        firstItem.item_values.customer_shipping = 20;
        firstItem.item_values.extra_value = 7.5;
        firstItem.item_values.discount_value = 10;
        firstItem.item_values.discount_type = "percentage";
        const secondItem = createPricedItem(20);
        const state = itemTableReducer(
            undefined,
            addItems({ scope, items: [firstItem, secondItem] }),
        );

        expect(state[scope]).toHaveLength(2);
        expect(state[scope].map((item) => item.item_values.position)).toEqual([0, 1]);
        expect(state[scope].map((item) => item.item_values.unit_price)).toEqual([10, 20]);
        expect(state[scope][0]).toMatchObject({
            toggleStMode: true,
            item_values: {
                ipi: 5,
                st: 12.5,
                purchase_shipping: 15,
                customer_shipping: 20,
                extra_value: 7.5,
                discount_value: 10,
                discount_type: "percentage",
            },
        });
    });

    it("stores tag selections in item values", () => {
        const scope = "budget_form_create";
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const item = state[scope][0];

        const updatedState = itemTableReducer(
            state,
            setItemTag({ scope, itemId: item.temp_id, tag: 3 }),
        );

        expect(updatedState[scope][0].item_values.tag).toBe(3);
    });

    it("assigns a brand to items matching the selected tag target without changing other items", () => {
        const scope = "budget_form_create";
        const neutralData = createEmptyItemData();
        neutralData.item_reference.id = 1;
        const greenData = createEmptyItemData();
        greenData.item_reference.id = 2;
        const redData = createEmptyItemData();
        redData.item_reference.id = 3;
        const withItems = itemTableReducer(
            itemTableReducer(
                itemTableReducer(undefined, addItem({ scope, data: neutralData })),
                addItem({ scope, data: greenData }),
            ),
            addItem({ scope, data: redData }),
        );
        const [, greenItem, redItem] = withItems[scope];
        const taggedState = itemTableReducer(
            itemTableReducer(
                withItems,
                setItemTag({ scope, itemId: greenItem.temp_id, tag: 1 }),
            ),
            setItemTag({ scope, itemId: redItem.temp_id, tag: 3 }),
        );

        const updatedState = itemTableReducer(
            taggedState,
            assignItemBrand({
                scope,
                target: "green",
                brandId: 7,
                brandName: "Marca de teste",
            }),
        );

        expect(updatedState[scope][0].item_reference).toMatchObject({ id: 1 });
        expect(updatedState[scope][1].item_reference).toMatchObject({
            brand_id: 7,
            brand_name: "Marca de teste",
        });
        expect(updatedState[scope][1].item_reference.id).toBeUndefined();
        expect(updatedState[scope][2].item_reference).toMatchObject({ id: 3 });
        expect(updatedState[scope].map((item) => item.item_values.tag)).toEqual([0, 1, 3]);
    });

    it("clears the tag and editing state when the table is reset", () => {
        const scope = "budget_form_create";
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const item = state[scope][0];
        const updatedState = itemTableReducer(
            itemTableReducer(
                itemTableReducer(
                    state,
                    setTagEditingEnabled({ scope, enabled: true }),
                ),
                setItemTag({ scope, itemId: item.temp_id, tag: 2 }),
            ),
            resetTable(scope),
        );

        expect(updatedState[scope]).toEqual([]);
        expect(updatedState.tagEditingEnabled[scope]).toBe(false);
    });

    it("removes an item and its tag from the table", () => {
        const scope = "budget_form_create";
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const item = state[scope][0];
        const updatedState = itemTableReducer(
            itemTableReducer(
                state,
                setItemTag({ scope, itemId: item.temp_id, tag: 1 }),
            ),
            deleteItem({ scope, tempItemId: item.temp_id }),
        );

        expect(updatedState[scope]).toEqual([]);
    });

    it("cycles all item tags while preserving their relative states", () => {
        const scope = "budget_form_create";
        const withFirstItem = itemTableReducer(
            undefined,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const withTwoItems = itemTableReducer(
            withFirstItem,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const [firstItem, secondItem] = withTwoItems[scope];
        const customTagState = itemTableReducer(
            itemTableReducer(
                withTwoItems,
                setItemTag({ scope, itemId: firstItem.temp_id, tag: 1 }),
            ),
            setItemTag({ scope, itemId: secondItem.temp_id, tag: 3 }),
        );

        const updatedState = itemTableReducer(
            customTagState,
            cycleAllItemTags(scope),
        );

        expect(updatedState[scope].map((item) => item.item_values.tag)).toEqual([2, 0]);
    });

    it("resets all item tags to zero without changing checkbox visibility", () => {
        const scope = "budget_form_create";
        const withFirstItem = itemTableReducer(
            undefined,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const withTwoItems = itemTableReducer(
            withFirstItem,
            addItem({ scope, data: createEmptyItemData() }),
        );
        const [firstItem, secondItem] = withTwoItems[scope];
        const taggedState = itemTableReducer(
            itemTableReducer(
                itemTableReducer(
                    withTwoItems,
                    setTagEditingEnabled({ scope, enabled: true }),
                ),
                setItemTag({ scope, itemId: firstItem.temp_id, tag: 2 }),
            ),
            setItemTag({ scope, itemId: secondItem.temp_id, tag: 3 }),
        );

        const updatedState = itemTableReducer(taggedState, resetItemTags(scope));

        expect(updatedState[scope].map((item) => item.item_values.tag)).toEqual([0, 0]);
        expect(updatedState.tagEditingEnabled[scope]).toBe(true);
    });

    it("loads stored item tags and defaults missing tags to zero", () => {
        const taggedItem = createEmptyItemData();
        taggedItem.item_values.tag = 2;
        const state = itemTableReducer(
            itemTableReducer(
                undefined,
                setTagEditingEnabled({ scope: "budget_form_edit", enabled: true }),
            ),
            setItemTable({
                scope: "budget_form_edit",
                data: [taggedItem, createEmptyItemData()],
            }),
        );

        expect(state.budget_form_edit.map((item) => item.item_values.tag)).toEqual([2, 0]);
        expect(state.tagEditingEnabled.budget_form_edit).toBe(true);
    });

    it("distributes freight by final total and replaces existing freight", () => {
        const scope = "budget_form_create";
        const firstItem = createPricedItem(100);
        firstItem.item_values.purchase_shipping = 2;
        const withFirstItem = itemTableReducer(
            undefined,
            addItem({ scope, data: firstItem }),
        );
        const withSecondItem = itemTableReducer(
            withFirstItem,
            addItem({ scope, data: createPricedItem(100) }),
        );
        const withThreeItems = itemTableReducer(
            withSecondItem,
            addItem({ scope, data: createPricedItem(100) }),
        );

        const updatedState = itemTableReducer(
            withThreeItems,
            diluteItemShipping({ scope, amount: 10, target: "all", field: "purchase_shipping" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.purchase_shipping)).toEqual([
            3.36,
            3.32,
            3.32,
        ]);
    });

    it("weights freight by each item's final total and replaces current shipping", () => {
        const scope = "budget_form_create";
        const firstItem = createPricedItem(100);
        firstItem.item_values.ipi = 10;
        firstItem.item_values.st = 5;
        firstItem.item_values.markup = "200";
        firstItem.item_values.extra_value = 100;
        firstItem.item_values.purchase_shipping = 7;

        const secondItem = createPricedItem(200);
        secondItem.item_values.markup = "10";
        secondItem.item_values.extra_value = 1000;
        secondItem.item_values.purchase_shipping = 8;

        const withFirstItem = itemTableReducer(
            undefined,
            addItem({ scope, data: firstItem }),
        );
        const withBothItems = itemTableReducer(
            withFirstItem,
            addItem({ scope, data: secondItem }),
        );

        const updatedState = itemTableReducer(
            withBothItems,
            diluteItemShipping({ scope, amount: 31.5, target: "all", field: "purchase_shipping" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.purchase_shipping)).toEqual([
            8.48,
            23.02,
        ]);
    });

    it("distributes freight to customer shipping without changing purchase shipping", () => {
        const scope = "budget_form_create";
        const firstItem = createPricedItem(100);
        firstItem.item_values.purchase_shipping = 2;
        const secondItem = createPricedItem(100);
        secondItem.item_values.purchase_shipping = 8;

        const withFirstItem = itemTableReducer(
            undefined,
            addItem({ scope, data: firstItem }),
        );
        const withBothItems = itemTableReducer(
            withFirstItem,
            addItem({ scope, data: secondItem }),
        );

        const updatedState = itemTableReducer(
            withBothItems,
            diluteItemShipping({
                scope,
                amount: 10,
                target: "all",
                field: "customer_shipping",
            }),
        );

        expect(updatedState[scope].map((item) => item.item_values.purchase_shipping)).toEqual([2, 8]);
        expect(updatedState[scope].map((item) => item.item_values.customer_shipping)).toEqual([
            4.9,
            5.1,
        ]);
    });

    it("sets the margin order of the diluted freight without changing the other freight option", () => {
        const scope = "budget_form_create";
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        const withPurchaseFreightBeforeMarkup = itemTableReducer(
            state,
            diluteItemShipping({
                scope,
                amount: 10,
                target: "all",
                field: "purchase_shipping",
                beforeMarkup: true,
            }),
        );
        const withCustomerFreightBeforeMarkup = itemTableReducer(
            withPurchaseFreightBeforeMarkup,
            diluteItemShipping({
                scope,
                amount: 10,
                target: "all",
                field: "customer_shipping",
                beforeMarkup: true,
            }),
        );
        const withPurchaseFreightAfterMarkup = itemTableReducer(
            withCustomerFreightBeforeMarkup,
            diluteItemShipping({
                scope,
                amount: 10,
                target: "all",
                field: "purchase_shipping",
                beforeMarkup: false,
            }),
        );

        expect(withPurchaseFreightAfterMarkup[scope][0].item_values).toMatchObject({
            purchase_shipping_before_markup: false,
            customer_shipping_before_markup: true,
        });
    });

    it("changes the margin order of existing freights in bulk without touching items outside the target", () => {
        const scope = "budget_form_create";
        const firstItem = createPricedItem(100);
        firstItem.item_values.purchase_shipping = 5;
        const secondItem = createPricedItem(200);
        secondItem.item_values.customer_shipping = 8;
        const thirdItem = createPricedItem(300);
        thirdItem.item_values.purchase_shipping = 4;
        thirdItem.item_values.customer_shipping = 6;

        let state = itemTableReducer(undefined, addItem({ scope, data: firstItem }));
        state = itemTableReducer(state, addItem({ scope, data: secondItem }));
        state = itemTableReducer(state, addItem({ scope, data: thirdItem }));
        const [first, second, third] = state[scope];
        state = itemTableReducer(state, setItemTag({ scope, itemId: first.temp_id, tag: 1 }));
        state = itemTableReducer(state, setItemTag({ scope, itemId: second.temp_id, tag: 3 }));
        state = itemTableReducer(state, setItemTag({ scope, itemId: third.temp_id, tag: 1 }));

        const updatedState = itemTableReducer(
            state,
            changeItemShippingMarkupOrder({
                scope,
                target: "green",
                purchaseShippingBeforeMarkup: true,
                customerShippingBeforeMarkup: true,
            }),
        );

        expect(updatedState[scope].map(({ item_values }) => ({
            purchase_shipping_before_markup: item_values.purchase_shipping_before_markup,
            customer_shipping_before_markup: item_values.customer_shipping_before_markup,
        }))).toEqual([
            { purchase_shipping_before_markup: true, customer_shipping_before_markup: false },
            { purchase_shipping_before_markup: false, customer_shipping_before_markup: false },
            { purchase_shipping_before_markup: true, customer_shipping_before_markup: true },
        ]);
    });

    it("distributes freight only across items with the selected tag", () => {
        const scope = "budget_form_create";
        const withFirstItem = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        const withSecondItem = itemTableReducer(
            withFirstItem,
            addItem({ scope, data: createPricedItem(100) }),
        );
        const withThirdItem = itemTableReducer(
            withSecondItem,
            addItem({ scope, data: createPricedItem(100) }),
        );
        const withFourthItem = itemTableReducer(
            withThirdItem,
            addItem({ scope, data: createPricedItem(100) }),
        );
        const [first, second, third, fourth] = withFourthItem[scope];
        const taggedFirst = itemTableReducer(
            withFourthItem,
            setItemTag({ scope, itemId: first.temp_id, tag: 1 }),
        );
        const taggedSecond = itemTableReducer(
            taggedFirst,
            setItemTag({ scope, itemId: second.temp_id, tag: 2 }),
        );
        const taggedThird = itemTableReducer(
            taggedSecond,
            setItemTag({ scope, itemId: third.temp_id, tag: 1 }),
        );
        const taggedState = itemTableReducer(
            taggedThird,
            setItemTag({ scope, itemId: fourth.temp_id, tag: 3 }),
        );

        const updatedState = itemTableReducer(
            taggedState,
            diluteItemShipping({ scope, amount: 5, target: "green", field: "purchase_shipping" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.purchase_shipping)).toEqual([
            2.5,
            undefined,
            2.5,
            undefined,
        ]);
    });

    it.each([
        ["neutral", "neutral", 0],
        ["yellow", "yellow", 2],
        ["red", "red", 3],
    ] as const)("supports the %s tag filter", (_label, target, tag) => {
        const scope = "budget_form_create";
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        for (let index = 1; index < 4; index += 1) {
            state = itemTableReducer(
                state,
                addItem({ scope, data: createPricedItem(100) }),
            );
        }

        const tags = [0, 1, 2, 3] as const;
        state[scope].forEach((item, index) => {
            state = itemTableReducer(
                state,
                setItemTag({ scope, itemId: item.temp_id, tag: tags[index] }),
            );
        });

        const updatedState = itemTableReducer(
            state,
            diluteItemShipping({ scope, amount: 8, target, field: "purchase_shipping" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.purchase_shipping)).toEqual(
            tags.map((itemTag) => itemTag === tag ? 8 : undefined),
        );
    });

    it("does not change items when the amount is invalid or no items match", () => {
        const scope = "budget_form_create";
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );

        const invalidAmountState = itemTableReducer(
            state,
            diluteItemShipping({ scope, amount: 0, target: "all", field: "purchase_shipping" }),
        );
        const noMatchingItemsState = itemTableReducer(
            state,
            diluteItemShipping({ scope, amount: 10, target: "red", field: "purchase_shipping" }),
        );

        expect(invalidAmountState[scope][0].item_values.purchase_shipping).toBeUndefined();
        expect(noMatchingItemsState[scope][0].item_values.purchase_shipping).toBeUndefined();
    });

    it("does not change items when all selected final totals are zero", () => {
        const scope = "budget_form_create";
        const item = createEmptyItemData();
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: item }),
        );

        const updatedState = itemTableReducer(
            state,
            diluteItemShipping({ scope, amount: 20, target: "all", field: "purchase_shipping" }),
        );

        expect(updatedState[scope][0].item_values.purchase_shipping).toBeUndefined();
    });

    it("clears only the selected freight field for items matching the selected tag", () => {
        const scope = "budget_form_create";
        const greenItem = createPricedItem(100);
        greenItem.item_values.purchase_shipping = 5;
        greenItem.item_values.customer_shipping = 7;
        const redItem = createPricedItem(200);
        redItem.item_values.purchase_shipping = 11;
        redItem.item_values.customer_shipping = 13;

        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: greenItem }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: redItem }),
        );
        const [first, second] = state[scope];
        state = itemTableReducer(
            state,
            setItemTag({ scope, itemId: first.temp_id, tag: 1 }),
        );
        state = itemTableReducer(
            state,
            setItemTag({ scope, itemId: second.temp_id, tag: 3 }),
        );

        const updatedState = itemTableReducer(
            state,
            clearItemShipping({ scope, target: "green", field: "purchase_shipping" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.purchase_shipping)).toEqual([
            undefined,
            11,
        ]);
        expect(updatedState[scope].map((item) => item.item_values.customer_shipping)).toEqual([
            7,
            13,
        ]);
    });

    it("replaces markup only for items matching the selected tag", () => {
        const scope = "budget_form_create";
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(200) }),
        );
        state[scope].forEach((item, index) => {
            state = itemTableReducer(
                state,
                setItemTag({ scope, itemId: item.temp_id, tag: index === 0 ? 1 : 2 }),
            );
        });

        const updatedState = itemTableReducer(
            state,
            replaceItemMarkup({ scope, markup: "75", target: "green" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.markup)).toEqual(["75", "40"]);
        expect(updatedState[scope].map((item) => item.item_values.unit_price)).toEqual([100, 200]);
    });

    it("replaces markup on every item for the all-items target", () => {
        const scope = "budget_form_create";
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(200) }),
        );

        const updatedState = itemTableReducer(
            state,
            replaceItemMarkup({ scope, markup: "0", target: "all" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.markup)).toEqual(["0", "0"]);
    });

    it("applies a percentage discount only to items with the selected tag", () => {
        const scope = "budget_form_create";
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(200) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(300) }),
        );
        state[scope].forEach((item, index) => {
            state = itemTableReducer(
                state,
                setItemTag({
                    scope,
                    itemId: item.temp_id,
                    tag: index === 1 ? 2 : 1,
                }),
            );
        });

        const updatedState = itemTableReducer(
            state,
            applyItemDiscount({
                scope,
                value: 10.33,
                type: "percentage",
                target: "green",
            }),
        );

        expect(updatedState[scope].map((item) => item.item_values.discount_value)).toEqual([
            10.33,
            undefined,
            10.33,
        ]);
        expect(updatedState[scope].map((item) => item.item_values.discount_type)).toEqual([
            "percentage",
            "fixed",
            "percentage",
        ]);
    });

    it("distributes a fixed discount proportionally across all items", () => {
        const scope = "budget_form_create";
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(200) }),
        );

        const updatedState = itemTableReducer(
            state,
            applyItemDiscount({ scope, value: 12.5, type: "fixed", target: "all" }),
        );
        const unchangedState = itemTableReducer(
            state,
            applyItemDiscount({ scope, value: 10.123, type: "fixed", target: "all" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.discount_value)).toEqual([
            4.17,
            8.33,
        ]);
        expect(updatedState[scope].map((item) => item.item_values.discount_type)).toEqual([
            "fixed",
            "fixed",
        ]);
        expect(unchangedState[scope].map((item) => item.item_values.discount_value)).toEqual([
            undefined,
            undefined,
        ]);
    });

    it("distributes fixed discounts without losing cents and rejects totals above the selected items", () => {
        const scope = "budget_form_create";
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: createPricedItem(100) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(200) }),
        );
        state = itemTableReducer(
            state,
            addItem({ scope, data: createPricedItem(300) }),
        );

        const updatedState = itemTableReducer(
            state,
            applyItemDiscount({ scope, value: 10, type: "fixed", target: "all" }),
        );
        const unchangedState = itemTableReducer(
            state,
            applyItemDiscount({ scope, value: 1000, type: "fixed", target: "all" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.discount_value)).toEqual([
            1.67,
            3.33,
            5,
        ]);
        expect(updatedState[scope].reduce(
            (sum, item) => sum + (item.item_values.discount_value ?? 0),
            0,
        )).toBe(10);
        expect(unchangedState[scope].map((item) => item.item_values.discount_value)).toEqual([
            undefined,
            undefined,
            undefined,
        ]);
    });

    it("clears discounts only from items matching the selected tag", () => {
        const scope = "budget_form_create";
        const greenItem = createPricedItem(100);
        greenItem.item_values.tag = 1;
        greenItem.item_values.discount_value = 10;
        greenItem.item_values.discount_type = "percentage";
        const yellowItem = createPricedItem(200);
        yellowItem.item_values.tag = 2;
        yellowItem.item_values.discount_value = 15;
        yellowItem.item_values.discount_type = "fixed";
        let state = itemTableReducer(undefined, addItem({ scope, data: greenItem }));
        state = itemTableReducer(state, addItem({ scope, data: yellowItem }));
        state = itemTableReducer(
            state,
            setItemTag({ scope, itemId: state[scope][0].temp_id, tag: 1 }),
        );
        state = itemTableReducer(
            state,
            setItemTag({ scope, itemId: state[scope][1].temp_id, tag: 2 }),
        );

        const updatedState = itemTableReducer(
            state,
            clearItemDiscount({ scope, target: "green" }),
        );

        expect(updatedState[scope].map((item) => item.item_values.discount_value)).toEqual([
            undefined,
            15,
        ]);
        expect(updatedState[scope].map((item) => item.item_values.discount_type)).toEqual([
            "fixed",
            "fixed",
        ]);
    });

    it("updates only enabled delivery estimate values for matching tags", () => {
        const scope = "budget_form_create";
        const firstItem = createEmptyItemData();
        firstItem.item_values.boarding = 4;
        firstItem.item_values.delivery = 8;
        const secondItem = createEmptyItemData();
        secondItem.item_values.boarding = 5;
        secondItem.item_values.delivery = 9;
        let state = itemTableReducer(
            undefined,
            addItem({ scope, data: firstItem }),
        );
        state = itemTableReducer(state, addItem({ scope, data: secondItem }));
        state = itemTableReducer(
            itemTableReducer(
                state,
                setItemTag({ scope, itemId: state[scope][0].temp_id, tag: 1 }),
            ),
            setItemTag({ scope, itemId: state[scope][1].temp_id, tag: 2 }),
        );

        const updatedState = itemTableReducer(
            state,
            updateItemDeliveryEstimate({
                scope,
                boarding: 2,
                target: "green",
            }),
        );

        expect(updatedState[scope].map((item) => item.item_values.boarding)).toEqual([2, 5]);
        expect(updatedState[scope].map((item) => item.item_values.delivery)).toEqual([8, 9]);
    });

    it("updates delivery without changing boarding and ignores invalid values", () => {
        const scope = "budget_form_create";
        const item = createEmptyItemData();
        item.item_values.boarding = 4;
        item.item_values.delivery = 8;
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: item }),
        );

        const updatedState = itemTableReducer(
            state,
            updateItemDeliveryEstimate({ scope, delivery: 3, target: "all" }),
        );
        const invalidState = itemTableReducer(
            state,
            updateItemDeliveryEstimate({ scope, boarding: -1, target: "all" }),
        );
        const emptyUpdateState = itemTableReducer(
            state,
            updateItemDeliveryEstimate({ scope, target: "all" }),
        );

        expect(updatedState[scope][0].item_values).toMatchObject({
            boarding: 4,
            delivery: 3,
        });
        expect(invalidState[scope][0].item_values).toMatchObject({
            boarding: 4,
            delivery: 8,
        });
        expect(emptyUpdateState[scope][0].item_values).toMatchObject({
            boarding: 4,
            delivery: 8,
        });
    });

    it.each(["", "-1", "1001", "1.5", "invalid"])(
        "does not replace markup with invalid value %s",
        (markup) => {
            const scope = "budget_form_create";
            const item = createPricedItem(100);
            item.item_values.markup = "40";
            const state = itemTableReducer(
                undefined,
                addItem({ scope, data: item }),
            );

            const updatedState = itemTableReducer(
                state,
                replaceItemMarkup({ scope, markup, target: "all" }),
            );

            expect(updatedState[scope][0].item_values.markup).toBe("40");
        },
    );

    it("replaces item markup with a named custom margin", () => {
        const scope = "budget_form_create";
        const item = createPricedItem(100);
        const state = itemTableReducer(
            undefined,
            addItem({ scope, data: item }),
        );
        const markup = "40.123e4567-e89b-42d3-a456-426614174000";

        const updatedState = itemTableReducer(
            state,
            replaceItemMarkup({ scope, markup, target: "all" }),
        );

        expect(updatedState[scope][0].item_values.markup).toBe(markup);
    });
});
