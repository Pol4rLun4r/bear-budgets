// redux
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type EditableReferenceField = Pick<
    ItemReference,
    "description" | "internal_code" | "manufacturer_code" | "ncm" | "notes"
> & Pick<ItemReference, "brand_id">;

type EditItemReferenceState = (ItemWithReferenceLinks & {
    originalItem: ItemWithReferenceLinks;
}) | null;

const initialState = null as EditItemReferenceState;

const editItemReferenceSlice = createSlice({
    name: "item-reference",
    initialState,
    reducers: {
        setItemReference: (_state, action: PayloadAction<ItemWithReferenceLinks>) => {
            return {
                ...action.payload,
                reference_links: action.payload.reference_links.map((link) => ({ ...link })),
                originalItem: {
                    ...action.payload,
                    reference_links: action.payload.reference_links.map((link) => ({ ...link })),
                },
            };
        },
        updateItemReferenceField: (
            state,
            action: PayloadAction<{
                key: keyof EditableReferenceField;
                value: EditableReferenceField[keyof EditableReferenceField];
            }>,
        ) => {
            if (state) {
                if (action.payload.key === "brand_id") {
                    if (typeof action.payload.value === "number" || action.payload.value === null) {
                        state.brand_id = action.payload.value;
                    }
                } else if (typeof action.payload.value === "string") {
                    state[action.payload.key] = action.payload.value;
                }
            }
        },
        addReferenceLink: (state) => {
            if (state?.id === undefined) return;

            state.reference_links.unshift({
                item_reference_id: state.id,
                content: "",
            });
        },
        updateReferenceLink: (
            state,
            action: PayloadAction<{ index: number; content: string }>,
        ) => {
            const link = state?.reference_links[action.payload.index];
            if (link) link.content = action.payload.content;
        },
        removeReferenceLink: (state, action: PayloadAction<number>) => {
            state?.reference_links.splice(action.payload, 1);
        },
        resetItemReference: () => initialState,
    },
});

export const {
    setItemReference,
    updateItemReferenceField,
    addReferenceLink,
    updateReferenceLink,
    removeReferenceLink,
    resetItemReference,
} = editItemReferenceSlice.actions;

export default editItemReferenceSlice.reducer;