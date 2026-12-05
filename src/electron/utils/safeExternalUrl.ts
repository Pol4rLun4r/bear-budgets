export const parseSafeExternalUrl = (rawUrl: unknown): URL | undefined => {
    if (typeof rawUrl !== "string") return undefined;

    try {
        const url = new URL(rawUrl);
        if (
            (url.protocol !== "http:" && url.protocol !== "https:")
            || !url.hostname
            || url.username
            || url.password
        ) {
            return undefined;
        }

        return url;
    } catch {
        return undefined;
    }
};

export const parseSafeReferenceUrl = (rawUrl: unknown): URL | undefined => {
    if (typeof rawUrl !== "string") return undefined;

    const trimmedUrl = rawUrl.trim();
    if (!trimmedUrl) return undefined;

    return parseSafeExternalUrl(trimmedUrl);
};