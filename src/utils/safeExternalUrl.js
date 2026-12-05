export const parseSafeExternalUrl = (rawUrl) => {
    if (typeof rawUrl !== "string")
        return undefined;
    try {
        const url = new URL(rawUrl);
        if ((url.protocol !== "http:" && url.protocol !== "https:")
            || !url.hostname
            || url.username
            || url.password) {
            return undefined;
        }
        return url;
    }
    catch {
        return undefined;
    }
};
export const parseSafeReferenceUrl = (rawUrl) => {
    if (typeof rawUrl !== "string")
        return undefined;
    const trimmedUrl = rawUrl.trim();
    if (!trimmedUrl)
        return undefined;
    const hasProtocol = /^[a-z][a-z\d+.-]*:/i.test(trimmedUrl);
    return parseSafeExternalUrl(hasProtocol ? trimmedUrl : `https://${trimmedUrl}`);
};
