import { randomUUID } from "node:crypto";
import type { NativeImage } from "electron";

const IMAGE_EXTENSIONS = new Map([
    ["image/png", ".png"],
    ["image/jpeg", ".jpg"],
    ["image/gif", ".gif"],
    ["image/webp", ".webp"],
    ["image/bmp", ".bmp"],
]);

const MAX_IMAGE_BYTES = 25 * 1024 * 1024;
const MAX_TOTAL_BYTES = 50 * 1024 * 1024;
const MAX_IMAGE_COUNT = 5;

export interface PreparedClipboardImage {
    fileName: string;
    mimeType: string;
    bytes: Buffer;
}

export const getNativeClipboardImages = (
    image: Pick<NativeImage, "isEmpty" | "toPNG">,
) => {
    if (image.isEmpty()) return null;

    return [{
        mimeType: "image/png",
        data: new Uint8Array(image.toPNG()),
    }];
};

export const prepareClipboardImages = (value: unknown): PreparedClipboardImage[] => {
    if (!Array.isArray(value) || value.length === 0 || value.length > MAX_IMAGE_COUNT) {
        throw new Error("Selecione entre 1 e 5 imagens da área de transferência.");
    }

    let totalBytes = 0;
    const now = new Date().toISOString().replace(/[:.]/g, "-");

    return value.map((image) => {
        if (
            typeof image !== "object"
            || image === null
            || Array.isArray(image)
            || !("mimeType" in image)
            || !("data" in image)
        ) {
            throw new Error("Os dados da imagem colada são inválidos.");
        }

        const { mimeType, data } = image;
        if (
            typeof mimeType !== "string"
            || !(data instanceof Uint8Array)
            || data.byteLength === 0
            || data.byteLength > MAX_IMAGE_BYTES
        ) {
            throw new Error("A imagem colada é inválida ou excede o limite de 25 MB.");
        }

        const normalizedMimeType = mimeType.toLowerCase();
        const extension = IMAGE_EXTENSIONS.get(normalizedMimeType);
        if (!extension) {
            throw new Error("O formato desta imagem não é compatível.");
        }

        totalBytes += data.byteLength;
        if (totalBytes > MAX_TOTAL_BYTES) {
            throw new Error("O conjunto de imagens coladas excede o limite de 50 MB.");
        }

        return {
            fileName: `Imagem colada ${now}-${randomUUID().slice(0, 8)}${extension}`,
            mimeType: normalizedMimeType,
            bytes: Buffer.from(data),
        };
    });
};
