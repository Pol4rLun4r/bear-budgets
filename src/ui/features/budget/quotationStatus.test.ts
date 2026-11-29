import { describe, expect, it } from "vitest";
import {
    getQuotationStatusOption,
    quotationStatusOptions,
} from "./quotationStatus";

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

    it("uses a custom alias when present and the color name otherwise", () => {
        expect(getQuotationStatusOption(1, { 1: "Aguardando" }).label).toBe("Aguardando");
        expect(getQuotationStatusOption(1, {}).label).toBe("Verde");
    });
});
