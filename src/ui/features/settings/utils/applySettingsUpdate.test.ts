import { describe, expect, it } from "vitest";
import { DEFAULT_APP_SETTINGS, cloneSettings } from "../../../../electron/app/settings/defaults";
import applySettingsUpdate from "./applySettingsUpdate";

describe("applySettingsUpdate", () => {
    it("merges partial settings without mutating the source", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            general: { automaticUpdates: false },
            interface: {
                itemForm: {
                    itemReference: { cleanInternalCodeOnInput: true },
                },
            },
        });

        expect(result.general.automaticUpdates).toBe(false);
        expect(result.general.autoOpenNews).toBe(settings.general.autoOpenNews);
        expect(result.interface.itemForm.itemReference.cleanInternalCodeOnInput).toBe(true);
        expect(result.interface.itemForm.itemValues).toEqual(settings.interface.itemForm.itemValues);
        expect(settings.general.automaticUpdates).toBe(true);
        expect(settings.interface.itemForm.itemReference.cleanInternalCodeOnInput).toBe(false);
    });

    it("returns unchanged interface settings when only another category is updated", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            appearance: { colorScheme: "dark", showSidebarItemNames: false },
        });

        expect(result.appearance.colorScheme).toBe("dark");
        expect(result.appearance.showSidebarItemNames).toBe(false);
        expect(result.interface).toBe(settings.interface);
    });
});
