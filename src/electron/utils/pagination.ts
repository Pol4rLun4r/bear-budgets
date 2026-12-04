export const PAGE_SIZE = 20;

export const getPageOffset = (page: number): number =>
    (page - 1) * PAGE_SIZE;

export const getCurrentPage = (page: number, totalCount: number): number =>
    Math.max(1, Math.min(page, Math.ceil(totalCount / PAGE_SIZE)));

export const isValidPage = (page: unknown): page is number =>
    typeof page === "number"
    && Number.isSafeInteger(page)
    && page > 0
    && Number.isSafeInteger(getPageOffset(page));
