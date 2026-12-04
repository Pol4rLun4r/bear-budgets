import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { resetSearch, setSearch } from "./search.slice";

interface ItemListState {
    brandId: number | null;
    page: number;
}

const initialState: ItemListState = {
    brandId: null,
    page: 1,
};

const itemListSlice = createSlice({
    name: "itemList",
    initialState,
    reducers: {
        setBrandId: (state, action: PayloadAction<number | null>) => {
            state.brandId = action.payload;
            state.page = 1;
        },
        setPage: (state, action: PayloadAction<number>) => {
            state.page = action.payload;
        },
        resetPageIfUnfiltered: (state, action: PayloadAction<boolean>) => {
            if (state.brandId !== null || action.payload) return;
            state.page = 1;
        },
    },
    extraReducers: (builder) => {
        builder
            .addCase(setSearch, (state) => {
                state.page = 1;
            })
            .addCase(resetSearch, (state) => {
                state.page = 1;
            });
    },
});

export const { resetPageIfUnfiltered, setBrandId, setPage } = itemListSlice.actions;

export default itemListSlice.reducer;
