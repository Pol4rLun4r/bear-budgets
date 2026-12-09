import { describe, expect, it } from "vitest";

import {
    clipboardHasImageMimeType,
    getClipboardAttachmentFiles,
    readPastedAttachmentImages,
} from "./clipboardAttachments";

describe("clipboard attachment helpers", () => {
    it("separates pasted images from files that can be resolved to local paths", () => {
        const screenshot = new File(["image data"], "screenshot.png", { type: "image/png" });
        const document = new File(["document"], "document.pdf", { type: "application/pdf" });
        const clipboardData = {
            files: [screenshot, document],
            items: [{
                kind: "file",
                type: "image/png",
                getAsFile: () => screenshot,
            }],
        } as unknown as DataTransfer;

        expect(getClipboardAttachmentFiles(clipboardData)).toEqual({
            files: [document],
            images: [screenshot],
        });
    });

    it("reads image bytes for the attachment IPC request", async () => {
        const screenshot = new File(["image data"], "screenshot.png", { type: "image/png" });
        const images = await readPastedAttachmentImages([screenshot]);

        expect(images).toHaveLength(1);
        expect(images[0]?.mimeType).toBe("image/png");
        expect(images[0]?.data).toEqual(new Uint8Array([
            ...new TextEncoder().encode("image data"),
        ]));
    });

    it("detects image clipboard formats even when the browser exposes no file", () => {
        const clipboardData = {
            types: ["image/png"],
        } as unknown as DataTransfer;

        expect(clipboardHasImageMimeType(clipboardData)).toBe(true);
        expect(clipboardHasImageMimeType(null)).toBe(false);
    });
});
