import { findSimilarName } from "@/utils/findSimilarName";

const BRAND_TRANSFER_FORMAT = "bear-budgets-brands";

export type BrandTransferRecord = {
    name: string;
};

export type SimilarBrand = {
    brand: ItemBrand;
    score: number;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

export const parseBrandTransfer = (contents: string): BrandTransferRecord[] => {
    let parsed: unknown;
    try {
        parsed = JSON.parse(contents);
    } catch (error) {
        if (error instanceof SyntaxError) {
            throw new Error("O arquivo selecionado não contém um JSON válido.", { cause: error });
        }
        throw error;
    }

    if (
        !isRecord(parsed)
        || parsed.format !== BRAND_TRANSFER_FORMAT
        || parsed.version !== 1
        || !Array.isArray(parsed.brands)
    ) {
        throw new Error("O arquivo não é uma exportação de marcas do Bear Budgets compatível.");
    }
    if (parsed.brands.length === 0) {
        throw new Error("O arquivo não contém marcas para importar.");
    }

    return parsed.brands.map((value: unknown, index: number) => {
        const label = `A marca ${index + 1}`;
        const name = isRecord(value) ? value.name : undefined;
        if (typeof name !== "string" || !name.trim() || name.trim().length > 80) {
            throw new Error(`${label} precisa ter um nome com até 80 caracteres.`);
        }
        return { name: name.trim() };
    });
};

export const findSimilarBrand = (
    name: string,
    brands: ItemBrand[],
): SimilarBrand | null => {
    const match = findSimilarName(name, brands, (brand) => brand.name);
    return match ? { brand: match.item, score: match.score } : null;
};

export const brandNameAlreadyExists = (
    name: string,
    brands: ItemBrand[],
    exceptId?: number,
) => brands.some((brand) =>
    brand.id !== exceptId
    && brand.name.trim().normalize("NFKC").toLowerCase()
        === name.trim().normalize("NFKC").toLowerCase()
);
