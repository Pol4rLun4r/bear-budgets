import type { Repositories } from "../../repositories/index.js";
import { randomItem, shuffle } from "./random.js";

const FAKE_BRAND_NAMES = [
    "Dev Aurora",
    "Dev Boreal",
    "Dev Centelha",
    "Dev Farol",
    "Dev Vetor",
];

const BRAND_COVERAGE = 0.7;

export const createFakeItemReferences = (
    repo: Repositories,
    fakeItems: ItemReference[],
    referenceLinks: Pick<ReferenceLink, "content">[],
): ItemReference[] => {
    const brandIds = FAKE_BRAND_NAMES.map((name) =>
        repo.brand.getByName(name)?.id ?? repo.brand.create(name).id,
    );
    const brandedItemCount = Math.ceil(fakeItems.length * BRAND_COVERAGE);
    const brandedItemIndexes = new Set(
        shuffle(fakeItems.map((_, index) => index)).slice(0, brandedItemCount),
    );

    return fakeItems.map((item, index) => {
        const brandId = brandedItemIndexes.has(index) ? randomItem(brandIds) : null;
        const itemReferenceId = repo.item.reference.create({
            ...item,
            brand_id: brandId,
        });

        referenceLinks.forEach((link) => {
            repo.item.referenceLinks.create(itemReferenceId, {
                ...link,
                item_reference_id: itemReferenceId,
            });
        });

        return {
            ...item,
            id: itemReferenceId,
            brand_id: brandId,
        };
    });
};
