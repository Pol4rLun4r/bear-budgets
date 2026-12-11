export type SimilarNameMatch<T> = {
    item: T;
    score: number;
};

const normalizeName = (name: string) =>
    name
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .toLocaleLowerCase("pt-BR")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
        .replace(/\s+/g, " ");

const getEditDistance = (left: string, right: string) => {
    let previousRow = Array.from({ length: right.length + 1 }, (_, index) => index);

    for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
        const currentRow = [leftIndex];
        for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
            currentRow[rightIndex] = Math.min(
                currentRow[rightIndex - 1] + 1,
                previousRow[rightIndex] + 1,
                previousRow[rightIndex - 1] + Number(left[leftIndex - 1] !== right[rightIndex - 1]),
            );
        }
        previousRow = currentRow;
    }

    return previousRow[right.length];
};

const getNameSimilarity = (left: string, right: string) => {
    const editSimilarity = 1 - getEditDistance(left, right) / Math.max(left.length, right.length);
    const leftWords = new Set(left.split(" "));
    const rightWords = new Set(right.split(" "));
    const sharedWords = [...leftWords].filter((word) => rightWords.has(word)).length;
    const smallerWordCount = Math.min(leftWords.size, rightWords.size);
    const containsAllWordsFromShorterName = sharedWords === smallerWordCount
        && Math.min(left.length, right.length) >= 4;

    return containsAllWordsFromShorterName
        ? Math.max(editSimilarity, 0.85)
        : editSimilarity;
};

export const findSimilarName = <T>(
    name: string,
    items: T[],
    getItemName: (item: T) => string,
): SimilarNameMatch<T> | null => {
    const normalizedName = normalizeName(name);
    if (!normalizedName) return null;

    let bestMatch: SimilarNameMatch<T> | null = null;
    for (const item of items) {
        const candidateName = normalizeName(getItemName(item));
        if (!candidateName) continue;

        const score = normalizedName === candidateName
            ? 1
            : getNameSimilarity(normalizedName, candidateName);
        if (score >= 0.78 && (!bestMatch || score > bestMatch.score)) {
            bestMatch = { item, score };
        }
    }

    return bestMatch;
};
