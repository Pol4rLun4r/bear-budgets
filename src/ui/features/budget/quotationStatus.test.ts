import { describe, expect, it } from "vitest";
import { quotationStatusOptions } from "./quotationStatus";

describe("quotation status colors", () => {
    it("maps blue and violet statuses to their matching colors", () => {
        expect(quotationStatusOptions[4]).toMatchObject({
            label: "Azul",
            color: "blue",
        });
        expect(quotationStatusOptions[5]).toMatchObject({
            label: "Violeta",
            color: "violet",
        });
    });
});
