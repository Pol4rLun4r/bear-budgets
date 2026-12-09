export interface PastedAttachmentImage {
    mimeType: string;
    data: Uint8Array;
}

export const getClipboardAttachmentFiles = (clipboardData: DataTransfer | null) => {
    if (!clipboardData) return { files: [], images: [] };

    const files = Array.from(clipboardData.files);
    const imageItems = Array.from(clipboardData.items)
        .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((file): file is File => file !== null);
    const images = imageItems.length > 0
        ? imageItems
        : files.filter((file) => file.type.startsWith("image/"));

    return {
        files: files.filter((file) => !file.type.startsWith("image/")),
        images,
    };
};

export const clipboardHasImageMimeType = (clipboardData: DataTransfer | null) =>
    Array.from(clipboardData?.types ?? []).some((type) => type.toLowerCase().startsWith("image/"));

export const readPastedAttachmentImages = async (
    files: File[],
): Promise<PastedAttachmentImage[]> => Promise.all(
    files.map(async (file) => ({
        mimeType: file.type,
        data: new Uint8Array(await file.arrayBuffer()),
    })),
);
