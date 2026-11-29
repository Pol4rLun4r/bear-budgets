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
                customer_shipping: 5,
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
            "Valor extra + Fretes",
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
        expect(calculations.find(({ label }) => label === "Valor extra + Fretes")).toMatchObject({
            copyValue: 12,
            explanation: "Soma do valor extra, do frete de compra e do frete de envio cobrado do cliente, adicionados após a margem.",
        });

        expect(calculations.find(({ label }) => label === "Valor unitário final")?.copyValue)
            .toBeCloseTo(17.235);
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

    it("groups customer shipping with extra value and purchase shipping", () => {
        const calculations = createCalculations({
            itemValues: {
                quantity: 1,
                unit_price: 10,
                markup: "0",
                extra_value: 2,
                purchase_shipping: 3,
                customer_shipping: 5,
            },
            switchStMode: false,
            isVisible: () => true,
        });

        expect(calculations.filter(({ label }) =>
            label === "Valor extra + Fretes" || label === "Frete de envio"
        )).toHaveLength(1);
        expect(calculations.find(({ label }) => label === "Valor extra + Fretes")).toMatchObject({
            copyValue: 10,
            visible: true,
        });
        expect(calculations.find(({ label }) => label === "Total completo")?.copyValue).toBe(20);
    });
});
