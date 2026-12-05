import { describe, expect, it } from "vitest";
import { parseSafeExternalUrl, parseSafeReferenceUrl } from "../../utils/safeExternalUrl.js";

describe("parseSafeExternalUrl", () => {
    it.each([
        "https://example.com/path",
        "http://localhost:5173/path",
    ])("accepts web URL %s", (url) => {
        expect(parseSafeExternalUrl(url)?.protocol).toMatch(/^https?:$/);
    });

    it.each([
        "javascript:alert(1)",
        "file:///etc/passwd",
        "data:text/html,hello",
        "mailto:user@example.com",
        "https://user:password@example.com",
        "not a URL",
    ])("rejects unsafe URL %s", (url) => {
        expect(parseSafeExternalUrl(url)).toBeUndefined();
    });

    it("rejects non-string input", () => {
        expect(parseSafeExternalUrl({})).toBeUndefined();
    });

    it("requires an explicit protocol for reference links", () => {
        expect(parseSafeReferenceUrl("example.com")).toBeUndefined();
    });

    it("rejects unsupported reference protocols", () => {
        expect(parseSafeReferenceUrl("javascript:alert(1)")).toBeUndefined();
    });
});