import { describe, expect, it } from "vitest";
import { getApplicationZoomFactor } from "../../windows/applicationScale.js";

describe("application scale", () => {
    it("reduces zoom to 80% when both constrained dimensions are reached", () => {
        expect(getApplicationZoomFactor({
            autoScale: true,
            scalePercent: 125,
            width: 1280,
            height: 670,
        })).toBe(0.8);
    });

    it("keeps the default zoom when either dimension is above its threshold", () => {
        expect(getApplicationZoomFactor({
            autoScale: true,
            scalePercent: 125,
            width: 1281,
            height: 670,
        })).toBe(1);
        expect(getApplicationZoomFactor({
            autoScale: true,
            scalePercent: 125,
            width: 1280,
            height: 671,
        })).toBe(1);
    });

    it("uses the saved manual scale when automatic scaling is disabled", () => {
        expect(getApplicationZoomFactor({
            autoScale: false,
            scalePercent: 125,
            width: 1280,
            height: 670,
        })).toBe(1.25);
    });
});
