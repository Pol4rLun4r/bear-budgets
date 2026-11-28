import { describe, expect, it } from "vitest";
import { isDefinedMarkup } from "./itemFormValidation";

describe("isDefinedMarkup", () => {
    it("accepts standard markup percentages", () => {
        expect(isDefinedMarkup("40")).toBe(true);
        expect(isDefinedMarkup(40)).toBe(true);
        expect(isDefinedMarkup("0")).toBe(true);
        expect(isDefinedMarkup("1000")).toBe(true);
    });

    it("accepts a custom markup percentage with its UUID", () => {
        expect(isDefinedMarkup("40.123e4567-e89b-42d3-a456-426614174000")).toBe(true);
    });

    it.each([
        "",
        "40.not-a-uuid",
        "40.123e4567-e89b-42d3-a456-426614174000.extra",
        "1001",
        "-1",
        40.5,
        Number.NaN,
        null,
        undefined,
    ])("rejects invalid markup values: %s", (value) => {
        expect(isDefinedMarkup(value)).toBe(false);
    });
});
