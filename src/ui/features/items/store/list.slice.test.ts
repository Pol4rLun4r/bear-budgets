import { describe, expect, it } from "vitest";
import listReducer, { resetPageIfUnfiltered, setBrandId, setPage } from "./list.slice";
import { resetSearch, setSearch } from "./search.slice";

describe("item list pagination", () => {
    it("keeps the selected page and brand filter in the item list state", () => {
        const state = listReducer(
            listReducer(undefined, setBrandId(12)),
            setPage(3),
        );

        expect(state).toEqual({ brandId: 12, page: 3 });
    });

    it("resets to the first page when search or brand filters change", () => {
        const afterSearch = listReducer(
            listReducer(undefined, setPage(3)),
            setSearch("motor"),
        );
        const afterBrand = listReducer(afterSearch, setBrandId(12));
        const afterClearingSearch = listReducer(
            listReducer(afterBrand, setPage(2)),
            resetSearch(),
        );

        expect(afterSearch.page).toBe(1);
        expect(afterBrand.page).toBe(1);
        expect(afterClearingSearch.page).toBe(1);
    });

    it("resets the page after creating a budget only when no item filters are active", () => {
        const unfiltered = listReducer(
            listReducer(undefined, setPage(4)),
            resetPageIfUnfiltered(false),
        );
        const withSearch = listReducer(
            listReducer(undefined, setPage(3)),
            resetPageIfUnfiltered(true),
        );
        const withBrand = listReducer(
            listReducer(
                listReducer(undefined, setBrandId(12)),
                setPage(2),
            ),
            resetPageIfUnfiltered(false),
        );

        expect(unfiltered.page).toBe(1);
        expect(withSearch.page).toBe(3);
        expect(withBrand.page).toBe(2);
    });
});
