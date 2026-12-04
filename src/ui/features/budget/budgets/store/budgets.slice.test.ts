import { describe, expect, it } from "vitest";
import budgetsReducer, {
    clearFilters,
    resetPageIfUnfiltered,
    setPage,
    setSearch,
    setStatusFilter,
} from "./budgets.slice";

describe("budgets list filters and pagination", () => {
    it("keeps the search and status filter in state", () => {
        const state = budgetsReducer(
            budgetsReducer(
                budgetsReducer(undefined, setSearch("obra")),
                setStatusFilter(1),
            ),
            setPage(3),
        );

        expect(state).toEqual({ search: "obra", statusFilter: 1, page: 3 });
    });

    it("resets the selected page when the search or status filter changes", () => {
        const afterSearch = budgetsReducer(
            budgetsReducer(undefined, setPage(3)),
            setSearch("obra"),
        );
        const afterStatus = budgetsReducer(
            budgetsReducer(afterSearch, setPage(2)),
            setStatusFilter(1),
        );

        expect(afterSearch.page).toBe(1);
        expect(afterStatus.page).toBe(1);
    });

    it("clears the status filter without clearing the search", () => {
        const state = budgetsReducer(
            budgetsReducer(
                budgetsReducer(undefined, setSearch("obra")),
                setStatusFilter(1),
            ),
            setStatusFilter(null),
        );

        expect(state).toEqual({ search: "obra", statusFilter: null, page: 1 });
    });

    it("clears the search and status filter together", () => {
        const state = budgetsReducer(
            budgetsReducer(
                budgetsReducer(undefined, setSearch("obra")),
                setStatusFilter(1),
            ),
            clearFilters(),
        );

        expect(state).toEqual({ search: "", statusFilter: null, page: 1 });
    });

    it("resets the page after creating a budget only when no filters are active", () => {
        const unfiltered = budgetsReducer(
            budgetsReducer(undefined, setPage(4)),
            resetPageIfUnfiltered(),
        );
        const withSearch = budgetsReducer(
            budgetsReducer(
                budgetsReducer(undefined, setSearch("obra")),
                setPage(3),
            ),
            resetPageIfUnfiltered(),
        );
        const withStatus = budgetsReducer(
            budgetsReducer(
                budgetsReducer(undefined, setStatusFilter(1)),
                setPage(2),
            ),
            resetPageIfUnfiltered(),
        );

        expect(unfiltered.page).toBe(1);
        expect(withSearch.page).toBe(3);
        expect(withStatus.page).toBe(2);
    });
});
