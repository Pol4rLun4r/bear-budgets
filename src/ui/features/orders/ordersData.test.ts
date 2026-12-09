import { describe, expect, it } from "vitest";

import { normalizeOrderDateInput, parseOrderDateInput } from "./ordersData";

describe("parseOrderDateInput", () => {
    it("parses Brazilian dates and keeps their local calendar day", () => {
        expect(parseOrderDateInput("07/12/2026")).toEqual(new Date(2026, 11, 7));
        expect(parseOrderDateInput("7/2/2026")).toEqual(new Date(2026, 1, 7));
    });

    it("also accepts ISO dates and rejects invalid or ambiguous values", () => {
        expect(parseOrderDateInput("2026-12-07")).toEqual(new Date(2026, 11, 7));
        expect(parseOrderDateInput("31/02/2026")).toBeNull();
        expect(parseOrderDateInput("2026-13-07")).toBeNull();
        expect(parseOrderDateInput("12/07/26")).toBeNull();
    });
});

describe("normalizeOrderDateInput", () => {
    it("stores DateInput values as local ISO dates", () => {
        expect(normalizeOrderDateInput(new Date(2026, 0, 31))).toBe("2026-01-31");
        expect(normalizeOrderDateInput("31/01/2026")).toBe("2026-01-31");
        expect(normalizeOrderDateInput(null)).toBe("");
    });
});
