// test
import { describe, expect, it } from "vitest";

// utils
import { createCalculations } from "./createCalculations";

describe("createCalculations", () => {
    it("builds the calculation summary with optional values and discounts", () => {
        const calculations = createCalculations({
            itemValues: {
                quantity: 2,
                unit_price: 10,
                ipi: 10,
                st: 5,
                markup: "20",
                extra_value: 3,
                purchase_shipping: 4,
                discount_value: 5.25,
                discount_type: "fixed",
            },
            switchStMode: true,
            isVisible: () => true,
        });

        expect(calculations.map(({ label }) => label)).toEqual([
            "Total sem impostos",
            "Acréscimo de IPI",
            "Acréscimo de ST",
            "Total com impostos",
            "Valor da margem",
            "Total com margem",
            "Valores extras + frete",
            "Desconto",
            "Total sem desconto",
            "Total completo",
            "Valor unitário final",
        ]);

        expect(calculations.find(({ label }) => label === "Acréscimo de ST")).toMatchObject({
            explanation: "Percentual de ST aplicado sobre o subtotal com IPI.",
            copyValue: 1.1,
        });

        const discount = calculations.find(({ label }) => label === "Desconto");

        expect(discount?.value).toContain("5,25");
        expect(discount?.copyValue).toBe(5.25);

        expect(calculations.find(({ label }) => label === "Valor unitário final")?.copyValue)
            .toBeCloseTo(14.735);
    });

    it("applies the configured visibility to eligible calculations", () => {
        const calculations = createCalculations({
            itemValues: { quantity: 1, unit_price: 10, markup: "0", ipi: 10 },
            switchStMode: false,
            isVisible: (field) => field !== "ipiValue" && field !== "totalWithoutTaxes",
        });

        expect(calculations.find(({ label }) => label === "Total sem impostos")?.visible).toBe(false);
        expect(calculations.find(({ label }) => label === "Acréscimo de IPI")?.visible).toBe(false);
        expect(calculations.find(({ label }) => label === "Total completo")?.visible).toBe(true);
    });
});
