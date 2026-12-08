// redux
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

// types
import type { PageId } from "../pages";

interface LayoutState {
    activePage: PageId;
}

const initialState: LayoutState = {
    activePage: "create-budget"
};

const layoutSlice = createSlice({
    name: "layout",
    initialState,
    reducers: {
        setActivePage: (state, action: PayloadAction<PageId>) => {
            state.activePage = action.payload;
        }
    },
});

export const { setActivePage } = layoutSlice.actions;
export default layoutSlice.reducer;
