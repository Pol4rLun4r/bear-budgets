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
            "Margem c/ desconto",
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
        expect(calculations.find(({ label }) => label === "Margem c/ desconto")).toMatchObject({
            copyValue: -0.63,
            percentageValue: "-3%",
        });
        expect(calculations.find(({ label }) => label === "Valor extra + Fretes")).toMatchObject({
            copyValue: 12,
            explanation: "Soma dos elementos adicionados após a margem: valor extra, frete de compra, frete de envio.",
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
        expect(calculations.some(({ label }) => label === "Margem c/ desconto")).toBe(false);
    });

    it("shows the margin left after the discount in reais and as a whole percentage", () => {
        const calculations = createCalculations({
            itemValues: {
                quantity: 1,
                unit_price: 100,
                markup: "100",
                discount_value: 1,
                discount_type: "fixed",
            },
            switchStMode: false,
            isVisible: () => true,
        });

        expect(calculations.find(({ label }) => label === "Margem c/ desconto")).toMatchObject({
            value: expect.stringContaining("99,00"),
            copyValue: 99,
            percentageValue: "99%",
            accent: "marginAfterDiscount",
        });
        expect(calculations.find(({ label }) => label === "Valor da margem")?.accent).toBe("margin");
    });

    it("shows a negative remaining margin when the discount exceeds the markup", () => {
        const calculations = createCalculations({
            itemValues: {
                quantity: 1,
                unit_price: 100,
                markup: "100",
                discount_value: 110,
                discount_type: "fixed",
            },
            switchStMode: false,
            isVisible: () => true,
        });

        const marginAfterDiscount = calculations.find(({ label }) => label === "Margem c/ desconto");

        expect(marginAfterDiscount).toMatchObject({
            copyValue: -10,
            percentageValue: "-10%",
        });
        expect(marginAfterDiscount?.value).toContain("10,00");
        expect(marginAfterDiscount?.value.startsWith("-")).toBe(true);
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

    it("explains purchase shipping added before markup and updates the markup base", () => {
        const calculations = createCalculations({
            itemValues: {
                quantity: 1,
                unit_price: 100,
                ipi: 10,
                markup: "20",
                purchase_shipping: 20,
                purchase_shipping_before_markup: true,
                extra_value: 5,
            },
            switchStMode: false,
            isVisible: () => true,
        });

        expect(calculations.map(({ label }) => label)).toContain("Frete de compra antes da margem");
        expect(calculations.find(({ label }) => label === "Valor da margem")).toMatchObject({
            copyValue: 26,
            explanation: "Valor em reais acrescentado pela margem, calculada sobre o total com impostos mais o frete de compra.",
        });
        expect(calculations.find(({ label }) => label === "Valor extra + Fretes")).toMatchObject({
            copyValue: 5,
            explanation: "Soma dos elementos adicionados após a margem: valor extra. O frete de compra já compõe a base da margem.",
        });
    });

    it("shows customer shipping before markup as a separate step, not as a post-markup addition", () => {
        const calculations = createCalculations({
            itemValues: {
                quantity: 1,
                unit_price: 100,
                markup: "20",
                customer_shipping: 20,
                customer_shipping_before_markup: true,
            },
            switchStMode: false,
            isVisible: () => true,
        });

        expect(calculations.map(({ label }) => label)).toContain("Frete de envio antes da margem");
        expect(calculations.find(({ label }) => label === "Valor da margem")).toMatchObject({
            copyValue: 24,
            explanation: "Valor em reais acrescentado pela margem, calculada sobre o total com impostos mais o frete de envio.",
        });
        expect(calculations.find(({ label }) => label === "Valor extra + Fretes")).toBeUndefined();
        expect(calculations.find(({ label }) => label === "Total completo")?.copyValue).toBe(144);
    });
});
