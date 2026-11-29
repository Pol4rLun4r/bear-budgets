import { describe, expect, it } from "vitest";

import { parseImportNumber, parseItemsText } from "./parseItemsText";

describe("parseImportNumber", () => {
    it.each([
        ["1234,56", 1234.56],
        ["1.234,56", 1234.56],
        ["1234.56", 1234.56],
        ["1,234.56", 1234.56],
        ["1.234", 1234],
        ["1,234", 1234],
        ["1.234.567", 1234567],
        ["R$ 3.339,00", 3339],
    ])("interprets %s as %s", (value, expected) => {
        expect(parseImportNumber(value)).toBe(expected);
    });

    it.each([
        "1.234.56",
        "1234.567",
        "1,23.456",
        "12,34,567",
        "abc",
        "-5",
        "1,",
        "999999999999999999999999",
    ])(
        "rejects malformed or unsupported number %s",
        (value) => {
            expect(parseImportNumber(value)).toBeUndefined();
        },
    );
});

describe("parseItemsText", () => {
    it("parses semicolon-delimited items and applies the configured default markup", () => {
        const result = parseItemsText(
            "Cabo, USB;CAB-01;FAB-778;1.234,56;2;\nDisjuntor;DIS-02;ABB-02;1,234.56;1;0%",
            40,
        );

        expect(result.errors).toEqual([]);
        expect(result.items).toEqual([
            {
                line: 1,
                item_reference: {
                    description: "Cabo, USB",
                    internal_code: "CAB-01",
                    manufacturer_code: "FAB-778",
                },
                item_values: { unit_price: 1234.56, quantity: 2, markup: 40 },
            },
            {
                line: 2,
                item_reference: {
                    description: "Disjuntor",
                    internal_code: "DIS-02",
                    manufacturer_code: "ABB-02",
                },
                item_values: { unit_price: 1234.56, quantity: 1, markup: 0 },
            },
        ]);
    });

    it("uses the internal code and then manufacturer code when description is missing", () => {
        const result = parseItemsText(" ;INT-01;FAB-01\n;;FAB-02", 25);

        expect(result.errors).toEqual([]);
        expect(result.items.map((item) => item.item_reference.description)).toEqual([
            "INT-01",
            "FAB-02",
        ]);
    });

    it("supports quoted semicolons and escaped quotes in fields", () => {
        const result = parseItemsText('"Peça; ""especial""";COD-01;;;', 40);

        expect(result.errors).toEqual([]);
        expect(result.items[0].item_reference.description).toBe('Peça; "especial"');
        expect(result.items[0].item_values).toEqual({
            unit_price: 0,
            quantity: 1,
            markup: 40,
        });
    });

    it("parses taxes, shipping, extra value, and fixed or percentage discount", () => {
        const result = parseItemsText(
            "Cabo;CAB-01;FAB-01;100,00;2;30%;5;12,5%;15;20,00;7,50;10%\n"
            + "Disjuntor;DIS-01;FAB-02;250;1;40%;8;12,50;5;6;3,25;15,75",
            40,
        );

        expect(result.errors).toEqual([]);
        expect(result.items.map((item) => ({
            item_values: item.item_values,
            toggleStMode: item.toggleStMode ?? false,
        }))).toEqual([
            {
                item_values: {
                    unit_price: 100,
                    quantity: 2,
                    markup: 30,
                    ipi: 5,
                    st: 12.5,
                    purchase_shipping: 15,
                    customer_shipping: 20,
                    extra_value: 7.5,
                    discount_value: 10,
                    discount_type: "percentage",
                },
                toggleStMode: true,
            },
            {
                item_values: {
                    unit_price: 250,
                    quantity: 1,
                    markup: 40,
                    ipi: 8,
                    st: 12.5,
                    purchase_shipping: 5,
                    customer_shipping: 6,
                    extra_value: 3.25,
                    discount_value: 15.75,
                    discount_type: "fixed",
                },
                toggleStMode: false,
            },
        ]);
    });

    it("leaves optional tax and shipping values empty when omitted", () => {
        const result = parseItemsText("Item;COD-01;;;;40%;;;;;;", 40);

        expect(result.errors).toEqual([]);
        expect(result.items[0].item_values).toEqual({
            unit_price: 0,
            quantity: 1,
            markup: 40,
        });
    });

    it("reports invalid lines without discarding other valid items", () => {
        const result = parseItemsText(
            "Válido;OK;;;\nDescrição;COD-01;;;;15\n;;;;;\nDescrição;COD-02;FAB-02;1.234,567;1",
            40,
        );

        expect(result.items).toHaveLength(1);
        expect(result.items[0].item_reference.description).toBe("Válido");
        expect(result.errors).toEqual([
            {
                line: 2,
                message: "Margem inválida. Informe a porcentagem com o símbolo %, por exemplo 15%.",
            },
            {
                line: 3,
                message: "Informe a descrição ou ao menos um dos códigos do item.",
            },
            {
                line: 4,
                message: "Preço inválido. Use até duas casas decimais.",
            },
        ]);
    });

    it("rejects extra columns and malformed quoting", () => {
        const result = parseItemsText(
            "Descrição;;;;;;;;;;;;\n\"Descrição;COD-01",
            40,
        );

        expect(result.errors).toEqual([
            { line: 1, message: "Use no máximo doze campos por item." },
            { line: 2, message: "Campo entre aspas não foi fechado." },
        ]);
    });

    it("rejects malformed optional tax, shipping, and discount values", () => {
        const result = parseItemsText(
            "Item;COD-01;;;;40%;texto\n"
            + "Item;COD-02;;;;40%;5;%\n"
            + "Item;COD-03;;;;40%;;;;;;desconto",
            40,
        );

        expect(result.errors).toEqual([
            {
                line: 1,
                message: "IPI inválido. Informe uma porcentagem, por exemplo 5 ou 5%.",
            },
            {
                line: 2,
                message: "ST inválido. Informe um valor em reais ou uma porcentagem terminada em %.",
            },
            {
                line: 3,
                message: "Desconto inválido. Informe um valor em reais ou uma porcentagem terminada em %.",
            },
        ]);
    });
});
