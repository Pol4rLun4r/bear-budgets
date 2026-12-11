import { describe, expect, it } from "vitest";
import {
    brandNameAlreadyExists,
    findSimilarBrand,
    parseBrandTransfer,
} from "./brandTransfer";

const createBrand = (id: number, name: string): ItemBrand => ({
    id,
    name,
    item_count: 0,
});

describe("brand transfer", () => {
    it("parses transferable brand names without preserving database ids", () => {
        expect(parseBrandTransfer(JSON.stringify({
            format: "bear-budgets-brands",
            version: 1,
            brands: [{ id: 22, name: "  Acme  " }],
        }))).toEqual([{ name: "Acme" }]);
    });

    it("rejects malformed, unsupported and invalid brand exports", () => {
        expect(() => parseBrandTransfer("{")).toThrow("JSON válido");
        expect(() => parseBrandTransfer(JSON.stringify({
            format: "other",
            version: 1,
            brands: [],
        }))).toThrow("não é uma exportação");
        expect(() => parseBrandTransfer(JSON.stringify({
            format: "bear-budgets-brands",
            version: 1,
            brands: [{ name: " " }],
        }))).toThrow("nome com até 80 caracteres");
    });

    it("finds similar names ignoring accents and legal suffixes", () => {
        const brand = createBrand(1, "Horizonte Distribuição Ltda");

        expect(findSimilarBrand("Horizonte Distribuicao", [brand])?.brand).toBe(brand);
        expect(findSimilarBrand("Horizonte", [brand])?.brand).toBe(brand);
    });

    it("does not match unrelated names and checks database uniqueness", () => {
        const brand = createBrand(1, "Horizonte Distribuição");

        expect(findSimilarBrand("Oficina Central", [brand])).toBeNull();
        expect(brandNameAlreadyExists(" horizonte distribuição ", [brand])).toBe(true);
        expect(brandNameAlreadyExists("Horizonte Distribuição", [brand], brand.id)).toBe(false);
    });
});
