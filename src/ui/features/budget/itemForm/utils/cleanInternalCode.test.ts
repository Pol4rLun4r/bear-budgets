import { describe, expect, it } from "vitest";

import { cleanInternalCode } from "./cleanInternalCode";

describe("cleanInternalCode", () => {
    it("removes punctuation and spacing while preserving letters and digits", () => {
        expect(cleanInternalCode("FRYH-577.8900/976(55)")).toBe("FRYH577890097655");
        expect(cleanInternalCode("á-ß 123")).toBe("áß123");
    });

    it("returns an unchanged code when it contains only letters and digits", () => {
        expect(cleanInternalCode("FRYH577890097655")).toBe("FRYH577890097655");
    });
});
