import { describe, expect, it } from "vitest";

import { getNativeClipboardImages } from "../../app/clipboardImages.js";

describe("native clipboard images", () => {
    it("converts a native clipboard image to the PNG attachment format", () => {
        const imageBytes = Buffer.from([137, 80, 78, 71]);
        const images = getNativeClipboardImages({
            isEmpty: () => false,
            toPNG: () => imageBytes,
        });

        expect(images).toEqual([{
            mimeType: "image/png",
            data: new Uint8Array(imageBytes),
        }]);
    });

    it("returns null when the system clipboard has no image", () => {
        expect(getNativeClipboardImages({
            isEmpty: () => true,
            toPNG: () => Buffer.alloc(0),
        })).toBeNull();
    });
});
