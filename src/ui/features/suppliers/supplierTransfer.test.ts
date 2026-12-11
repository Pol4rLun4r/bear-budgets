import { describe, expect, it } from "vitest";
import {
    findSimilarSupplier,
    parseSupplierTransfer,
    supplierNameAlreadyExists,
} from "./supplierTransfer";

const createSupplier = (id: number, name: string): Supplier => ({
    id,
    name,
    notes: null,
    fields: [],
    order_count: 0,
    orders: [],
    created_at: "",
    updated_at: "",
});

describe("supplier transfer", () => {
    it("parses supplier exports and keeps only transferable data", () => {
        expect(parseSupplierTransfer(JSON.stringify({
            format: "bear-budgets-suppliers",
            version: 1,
            suppliers: [{
                id: 32,
                name: "  Horizonte  ",
                notes: "  Preferencial  ",
                fields: [{ id: 4, name: " E-mail ", value: " compras@example.com " }],
            }],
        }))).toEqual([{
            name: "Horizonte",
            notes: "Preferencial",
            fields: [{ name: "E-mail", value: "compras@example.com" }],
        }]);
    });

    it("rejects malformed or unsupported supplier files", () => {
        expect(() => parseSupplierTransfer("{")).toThrow("JSON válido");
        expect(() => parseSupplierTransfer(JSON.stringify({
            format: "other",
            version: 1,
            suppliers: [],
        }))).toThrow("não é uma exportação");
        expect(() => parseSupplierTransfer(JSON.stringify({
            format: "bear-budgets-suppliers",
            version: 1,
            suppliers: [{ name: "Fornecedor", fields: [{ name: "", value: "" }] }],
        }))).toThrow("campo extra 1");
    });

    it("finds a close supplier name while ignoring accents and punctuation", () => {
        const supplier = createSupplier(1, "Horizonte Distribuição");

        expect(findSimilarSupplier("Horizonte Distribuicao", [supplier])).toMatchObject({
            supplier,
            score: 1,
        });
        expect(findSimilarSupplier("Horizonte Distribuicãoo", [supplier])?.supplier).toBe(supplier);
    });

    it("does not flag unrelated names as similar", () => {
        expect(findSimilarSupplier("Oficina Central", [
            createSupplier(1, "Horizonte Distribuição"),
        ])).toBeNull();
    });

    it("matches a shorter name with legal suffixes added", () => {
        const supplier = createSupplier(1, "Horizonte Distribuição Ltda");

        expect(findSimilarSupplier("Horizonte", [supplier])?.supplier).toBe(supplier);
    });

    it("matches database name uniqueness rules and can exclude a supplier", () => {
        const supplier = createSupplier(1, "Horizonte");

        expect(supplierNameAlreadyExists(" horizonte ", [supplier])).toBe(true);
        expect(supplierNameAlreadyExists("Horizonte", [supplier], supplier.id)).toBe(false);
    });
});
