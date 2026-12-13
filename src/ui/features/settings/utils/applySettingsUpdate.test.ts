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

    it("updates the budget header position without changing other interface preferences", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: { budgetHeaderPosition: "bottom" },
        });

        expect(result.interface.budgetHeaderPosition).toBe("bottom");
        expect(result.interface.budgetTable).toEqual(settings.interface.budgetTable);
        expect(settings.interface.budgetHeaderPosition).toBe("top");
    });

    it("updates the customization button position without changing other interface preferences", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: { budgetCustomizationPosition: "afterId" },
        });

        expect(result.interface.budgetCustomizationPosition).toBe("afterId");
        expect(result.interface.budgetTable).toEqual(settings.interface.budgetTable);
        expect(settings.interface.budgetCustomizationPosition).toBe("right");
    });

    it("updates the attachment button position without changing other interface preferences", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: { budgetAttachmentsPosition: "saveButtons" },
        });

        expect(result.interface.budgetAttachmentsPosition).toBe("saveButtons");
        expect(result.interface.budgetCustomizationPosition).toBe("right");
        expect(settings.interface.budgetAttachmentsPosition).toBe("itemActions");
    });

    it("updates the budget summary card order without mutating the source", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);
        const budgetSummaryOrder: BudgetSummaryCardId[] = [
            "totalCost",
            "totalComplete",
            "margin",
            "taxes",
            "discount",
            "marginAfterDiscount",
        ];

        const result = applySettingsUpdate(settings, {
            interface: { budgetSummaryOrder },
        });

        expect(result.interface.budgetSummaryOrder).toEqual(budgetSummaryOrder);
        expect(result.interface.budgetSummaryOrder).not.toBe(budgetSummaryOrder);
        expect(settings.interface.budgetSummaryOrder).toEqual([
            "totalComplete",
            "totalCost",
            "margin",
            "taxes",
            "discount",
            "marginAfterDiscount",
        ]);
    });

    it("updates create-order button visibility without changing other interface preferences", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: { showCreateOrderButton: true },
        });

        expect(result.interface.showCreateOrderButton).toBe(true);
        expect(result.interface.budgetHeaderPosition).toBe("top");
        expect(settings.interface.showCreateOrderButton).toBe(false);
    });

    it("updates budget header title and description visibility", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: {
                showBudgetHeaderTitle: false,
                showBudgetHeaderDescription: false,
            },
        });

        expect(result.interface.showBudgetHeaderTitle).toBe(false);
        expect(result.interface.showBudgetHeaderDescription).toBe(false);
        expect(settings.interface.showBudgetHeaderTitle).toBe(true);
        expect(settings.interface.showBudgetHeaderDescription).toBe(true);
    });

    it("updates copied-field feedback without changing other interface preferences", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: { showCopiedFieldFeedback: true },
        });

        expect(result.interface.showCopiedFieldFeedback).toBe(true);
        expect(result.interface.budgetTable).toEqual(settings.interface.budgetTable);
        expect(settings.interface.showCopiedFieldFeedback).toBe(false);
    });

    it("updates each budget header button icon preference independently", () => {
        const settings = cloneSettings(DEFAULT_APP_SETTINGS);

        const result = applySettingsUpdate(settings, {
            interface: {
                budgetHeaderCustomizationIconOnly: true,
                budgetHeaderSaveContinueIconOnly: true,
            },
        });

        expect(result.interface.budgetHeaderCustomizationIconOnly).toBe(true);
        expect(result.interface.budgetHeaderSaveContinueIconOnly).toBe(true);
        expect(result.interface.budgetHeaderSavePrimaryIconOnly).toBe(false);
        expect(settings.interface.budgetHeaderCustomizationIconOnly).toBe(false);
    });
});
