import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSettingsStore, DEFAULT_APP_SETTINGS } from "../../app/settings.js";
import { validateUpdate } from "../../app/settings/validation/settings-update.js";

const legacyBudgetTableSettings = () => ({
    defaultSimpleMode: DEFAULT_APP_SETTINGS.interface.budgetTable.defaultSimpleMode,
    defaultTagEditingEnabled: DEFAULT_APP_SETTINGS.interface.budgetTable.defaultTagEditingEnabled,
    simpleModeVisibleColumns: [...DEFAULT_APP_SETTINGS.interface.budgetTable.simpleModeVisibleColumns],
});

const legacyAppearanceSettings = () => ({
    colorScheme: DEFAULT_APP_SETTINGS.appearance.colorScheme,
});

const legacyItemReferenceSettings = () => ({
    defaultSimpleMode: DEFAULT_APP_SETTINGS.interface.itemForm.itemReference.defaultSimpleMode,
    simpleModeVisibleFields: [
        ...DEFAULT_APP_SETTINGS.interface.itemForm.itemReference.simpleModeVisibleFields,
    ],
});

const legacyInterfaceSettings = (version: number) => ({
    ...(version >= 10 && { scalePercent: DEFAULT_APP_SETTINGS.interface.scalePercent }),
    ...(version >= 11 && { autoScale: DEFAULT_APP_SETTINGS.interface.autoScale }),
    budgetTable: DEFAULT_APP_SETTINGS.interface.budgetTable,
    itemForm: {
        itemReference: legacyItemReferenceSettings(),
        itemValues: DEFAULT_APP_SETTINGS.interface.itemForm.itemValues,
    },
});

const legacySettings = (version: number) => ({
    version,
    general: {
        automaticUpdates: DEFAULT_APP_SETTINGS.general.automaticUpdates,
    },
    interface: legacyInterfaceSettings(version),
});

describe("settings store", () => {
    let directory: string;
    let settingsPath: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-settings-"));
        settingsPath = path.join(directory, "bear-budgets-settings.json");
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("creates the default settings file when it does not exist", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const savedSettings = JSON.parse(await readFile(settingsPath, "utf8")) as AppSettings;
        expect(savedSettings).toEqual(DEFAULT_APP_SETTINGS);
        expect(store.get()).toEqual(DEFAULT_APP_SETTINGS);
        expect(store.get().sans).toBe(false);
        expect(store.get().updatePending).toBe(false);
        expect(store.get().general.automaticUpdates).toBe(true);
        expect(store.get().general.autoOpenNews).toBe(true);
        expect(store.get().general.previewFeaturesEnabled).toBe(false);
        expect(store.get().appearance.showSidebarItemNames).toBe(true);
        expect(store.get().interface.showCreateOrderButton).toBe(false);
        expect(store.get().interface.showBudgetHeaderTitle).toBe(true);
        expect(store.get().interface.showBudgetHeaderDescription).toBe(true);
        expect(store.get().interface.showCopiedFieldFeedback).toBe(false);
        expect(store.get().interface.budgetAttachmentsPosition).toBe("itemActions");
        expect(store.get().interface.budgetSummaryOrder).toEqual([
            "totalComplete",
            "totalCost",
            "margin",
            "taxes",
            "discount",
            "marginAfterDiscount",
        ]);
        expect(store.get().interface.budgetCustomizationPosition).toBe("right");
        expect(store.get().interface.itemForm).toEqual({
            itemReference: {
                defaultSimpleMode: false,
                simpleModeVisibleFields: ["internalCode"],
                cleanInternalCodeOnInput: false,
            },
            itemValues: {
                defaultSimpleMode: false,
                simpleModeVisibleFields: [
                    "historyPrice",
                    "discount",
                    "boarding",
                    "delivery",
                    "purchaseShipping",
                    "customerShipping",
                    "totalWithoutTaxes",
                    "markupValue",
                    "ipiValue",
                    "stValue",
                    "totalWithIPIandST",
                    "totalWithAll",
                    "finalUnitValue",
                ],
                defaultMarkup: 40,
                defaultBoarding: 0,
                defaultBoardingMode: "calendarDays",
                defaultDelivery: 3,
                defaultPurchaseShippingBeforeMarkup: false,
                defaultCustomerShippingBeforeMarkup: false,
            },
        });
    });

    it("persists the copied-field feedback preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const updatedSettings = await store.update({
            interface: { showCopiedFieldFeedback: true },
        });

        expect(updatedSettings.interface.showCopiedFieldFeedback).toBe(true);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(updatedSettings);
    });

    it("migrates version 24 files with copied-field feedback disabled", async () => {
        const version24Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 24,
        };
        Reflect.deleteProperty(version24Settings.interface, "showCopiedFieldFeedback");
        await writeFile(settingsPath, JSON.stringify(version24Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.showCopiedFieldFeedback).toBe(false);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("adds the default budget summary order to existing settings files", async () => {
        const previousSettings = structuredClone(DEFAULT_APP_SETTINGS);
        Reflect.deleteProperty(previousSettings.interface, "budgetSummaryOrder");
        await writeFile(settingsPath, JSON.stringify(previousSettings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().interface.budgetSummaryOrder).toEqual([
            "totalComplete",
            "totalCost",
            "margin",
            "taxes",
            "discount",
            "marginAfterDiscount",
        ]);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 18 files with the header at the top and the order button hidden", async () => {
        const version18Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 18,
        };
        Reflect.deleteProperty(version18Settings.interface, "budgetHeaderPosition");
        await writeFile(settingsPath, JSON.stringify(version18Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.budgetHeaderPosition).toBe("top");
        expect(store.get().interface.showCreateOrderButton).toBe(false);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 23 with the default customer shipping position disabled", async () => {
        const version23Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 23,
            interface: {
                ...structuredClone(DEFAULT_APP_SETTINGS.interface),
                itemForm: {
                    ...structuredClone(DEFAULT_APP_SETTINGS.interface.itemForm),
                    itemValues: {
                        ...structuredClone(DEFAULT_APP_SETTINGS.interface.itemForm.itemValues),
                        defaultPurchaseShippingBeforeMarkup: true,
                    },
                },
            },
        };
        Reflect.deleteProperty(
            version23Settings.interface.itemForm.itemValues,
            "defaultCustomerShippingBeforeMarkup",
        );
        await writeFile(settingsPath, JSON.stringify(version23Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.itemForm.itemValues).toMatchObject({
            defaultPurchaseShippingBeforeMarkup: true,
            defaultCustomerShippingBeforeMarkup: false,
        });
    });

    it("migrates version 19 files without changing header settings and adds header visibility defaults", async () => {
        const version19Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 19,
            interface: {
                ...structuredClone(DEFAULT_APP_SETTINGS.interface),
                budgetHeaderPosition: "bottom" as const,
            },
        };
        Reflect.deleteProperty(version19Settings.interface, "showCreateOrderButton");
        await writeFile(settingsPath, JSON.stringify(version19Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.budgetHeaderPosition).toBe("bottom");
        expect(store.get().interface.showCreateOrderButton).toBe(false);
        expect(store.get().interface.showBudgetHeaderTitle).toBe(true);
        expect(store.get().interface.showBudgetHeaderDescription).toBe(true);
    });

    it("migrates version 20 files without changing existing budget header preferences", async () => {
        const version20Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 20,
            interface: {
                ...structuredClone(DEFAULT_APP_SETTINGS.interface),
                budgetHeaderPosition: "bottom" as const,
                showCreateOrderButton: true,
            },
        };
        Reflect.deleteProperty(version20Settings.interface, "showBudgetHeaderTitle");
        Reflect.deleteProperty(version20Settings.interface, "showBudgetHeaderDescription");
        await writeFile(settingsPath, JSON.stringify(version20Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.budgetHeaderPosition).toBe("bottom");
        expect(store.get().interface.showCreateOrderButton).toBe(true);
        expect(store.get().interface.showBudgetHeaderTitle).toBe(true);
        expect(store.get().interface.showBudgetHeaderDescription).toBe(true);
    });

    it("migrates version 21 files with customized header visibility and the default customization position", async () => {
        const version21Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 21,
            interface: {
                ...structuredClone(DEFAULT_APP_SETTINGS.interface),
                showBudgetHeaderTitle: false,
                showBudgetHeaderDescription: false,
            },
        };
        Reflect.deleteProperty(version21Settings.interface, "budgetCustomizationPosition");
        await writeFile(settingsPath, JSON.stringify(version21Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.showBudgetHeaderTitle).toBe(false);
        expect(store.get().interface.showBudgetHeaderDescription).toBe(false);
        expect(store.get().interface.budgetCustomizationPosition).toBe("right");
    });

    it("persists the selected budget header position in the JSON file", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: { budgetHeaderPosition: "bottom" },
        });

        expect(settings.interface.budgetHeaderPosition).toBe("bottom");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetHeaderPosition).toBe("bottom");
    });

    it("persists the selected customization button position in the JSON file", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: { budgetCustomizationPosition: "afterId" },
        });

        expect(settings.interface.budgetCustomizationPosition).toBe("afterId");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetCustomizationPosition).toBe("afterId");
    });

    it("persists the selected attachment button position in the JSON file", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: { budgetAttachmentsPosition: "quotationFreight" },
        });

        expect(settings.interface.budgetAttachmentsPosition).toBe("quotationFreight");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetAttachmentsPosition).toBe("quotationFreight");
    });

    it("persists and restores the budget summary card order", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const budgetSummaryOrder: BudgetSummaryCardId[] = [
            "totalCost",
            "totalComplete",
            "margin",
            "taxes",
            "discount",
            "marginAfterDiscount",
        ];

        const settings = await store.update({
            interface: { budgetSummaryOrder },
        });

        expect(settings.interface.budgetSummaryOrder).toEqual(budgetSummaryOrder);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetSummaryOrder).toEqual(budgetSummaryOrder);
    });

    it("rejects incomplete or duplicate budget summary card orders", () => {
        expect(() => validateUpdate({
            interface: { budgetSummaryOrder: ["totalComplete"] as BudgetSummaryCardId[] },
        })).toThrow("invalid budget summary order");
        expect(() => validateUpdate({
            interface: {
                budgetSummaryOrder: [
                    "totalComplete",
                    "totalComplete",
                    "margin",
                    "taxes",
                    "discount",
                    "marginAfterDiscount",
                ],
            },
        })).toThrow("invalid budget summary order");
    });

    it("uses the default attachment button position for older settings files", async () => {
        const version22Settings = {
            ...structuredClone(DEFAULT_APP_SETTINGS),
            version: 22,
        };
        Reflect.deleteProperty(version22Settings.interface, "budgetAttachmentsPosition");
        Reflect.deleteProperty(
            version22Settings.interface.itemForm.itemValues,
            "defaultPurchaseShippingBeforeMarkup",
        );
        await writeFile(settingsPath, JSON.stringify(version22Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().interface.budgetAttachmentsPosition).toBe("itemActions");
        expect(store.get().interface.itemForm.itemValues.defaultPurchaseShippingBeforeMarkup).toBe(false);
        expect(store.get().interface.itemForm.itemValues.defaultCustomerShippingBeforeMarkup).toBe(false);
    });

    it("persists the create-order button visibility in the JSON file", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: { showCreateOrderButton: true },
        });

        expect(settings.interface.showCreateOrderButton).toBe(true);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.showCreateOrderButton).toBe(true);
    });

    it("persists header title and description visibility in the JSON file", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: {
                showBudgetHeaderTitle: false,
                showBudgetHeaderDescription: false,
            },
        });

        expect(settings.interface.showBudgetHeaderTitle).toBe(false);
        expect(settings.interface.showBudgetHeaderDescription).toBe(false);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.showBudgetHeaderTitle).toBe(false);
        expect(restartedStore.get().interface.showBudgetHeaderDescription).toBe(false);
    });

    it("persists the budget header icon-only button preferences", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: {
                budgetHeaderCustomizationIconOnly: true,
                budgetHeaderSaveContinueIconOnly: true,
            },
        });

        expect(settings.interface.budgetHeaderCustomizationIconOnly).toBe(true);
        expect(settings.interface.budgetHeaderSaveContinueIconOnly).toBe(true);
        expect(settings.interface.budgetHeaderSavePrimaryIconOnly).toBe(false);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetHeaderCustomizationIconOnly).toBe(true);
        expect(restartedStore.get().interface.budgetHeaderSaveContinueIconOnly).toBe(true);
    });

    it("rejects a non-boolean create-order button visibility", () => {
        expect(() => validateUpdate({
            interface: { showCreateOrderButton: "yes" },
        })).toThrow("showCreateOrderButton must be a boolean");
    });

    it("rejects non-boolean header visibility preferences", () => {
        expect(() => validateUpdate({
            interface: { showBudgetHeaderTitle: "yes" },
        })).toThrow("showBudgetHeaderTitle must be a boolean");
        expect(() => validateUpdate({
            interface: { showBudgetHeaderDescription: "no" },
        })).toThrow("showBudgetHeaderDescription must be a boolean");
    });

    it("rejects unsupported budget header positions without changing settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    budgetHeaderPosition: "middle" as BudgetHeaderPosition,
                },
            }),
        ).rejects.toThrow("budgetHeaderPosition must be top or bottom");
        expect(store.get()).toEqual(initialSettings);
    });

    it("rejects unsupported customization button positions without changing settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    budgetCustomizationPosition: "left" as BudgetCustomizationPosition,
                },
            }),
        ).rejects.toThrow("invalid budget customization position");
        expect(store.get()).toEqual(initialSettings);
    });

    it("rejects unsupported attachment button positions without changing settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    budgetAttachmentsPosition: "above" as BudgetAttachmentsPosition,
                },
            }),
        ).rejects.toThrow("invalid budget attachments position");
        expect(store.get()).toEqual(initialSettings);
    });

    it("uses a one-time 1-in-3 chance after an update, then 1-in-50 after the first cue", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        await store.prepareUpdateRestart();
        await store.resolveStartupAfterimage(() => 0.32);

        expect(store.get()).toMatchObject({ sans: true, updatePending: false });
        expect(store.consumeStartupAfterimage()).toEqual({
            triggered: true,
            reason: "update",
        });
        expect(store.consumeStartupAfterimage()).toBeNull();

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        await restartedStore.prepareUpdateRestart();
        await restartedStore.resolveStartupAfterimage(() => 0.019);
        expect(restartedStore.consumeStartupAfterimage()).toEqual({
            triggered: true,
            reason: "update",
        });
    });

    it("uses a 1-in-500 chance on ordinary launches and resolves only once", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        let randomCalls = 0;
        await store.resolveStartupAfterimage(() => {
            randomCalls += 1;
            return 0.001;
        });
        await store.resolveStartupAfterimage(() => {
            randomCalls += 1;
            return 0;
        });

        expect(randomCalls).toBe(1);
        expect(store.get().sans).toBe(true);
        expect(store.consumeStartupAfterimage()).toEqual({
            triggered: true,
            reason: "launch",
        });
    });

    it("does not mark the first update cue as seen when the chance misses", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        await store.prepareUpdateRestart();
        await store.resolveStartupAfterimage(() => 1 / 3);

        expect(store.get()).toMatchObject({ sans: false, updatePending: false });
        expect(store.consumeStartupAfterimage()).toEqual({
            triggered: false,
            reason: "update",
        });
    });

    it("fills item form defaults when loading a settings file from an older version", async () => {
        await writeFile(settingsPath, JSON.stringify({
            version: 1,
            interface: {
                budgetTable: legacyBudgetTableSettings(),
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().interface.itemForm).toEqual(
            DEFAULT_APP_SETTINGS.interface.itemForm,
        );
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(
            DEFAULT_APP_SETTINGS,
        );
    });

    it("enables automatic changelog opening when migrating version 11 settings", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...legacySettings(11),
            version: 11,
            appearance: legacyAppearanceSettings(),
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().general.autoOpenNews).toBe(true);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("adds customer shipping to existing version 12 item-form preferences", async () => {
        const settings = legacySettings(12);
        const itemValues = settings.interface.itemForm.itemValues;
        await writeFile(settingsPath, JSON.stringify({
            ...settings,
            general: {
                ...settings.general,
                autoOpenNews: true,
            },
            appearance: legacyAppearanceSettings(),
            interface: {
                ...settings.interface,
                itemForm: {
                    ...settings.interface.itemForm,
                    itemValues: {
                        ...itemValues,
                        simpleModeVisibleFields: itemValues.simpleModeVisibleFields
                            .filter((field) => field !== "customerShipping"),
                    },
                },
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.itemForm.itemValues.simpleModeVisibleFields)
            .toContain("customerShipping");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("adds the disabled internal code cleanup preference when migrating version 13 settings", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...DEFAULT_APP_SETTINGS,
            sans: undefined,
            updatePending: undefined,
            version: 13,
            appearance: legacyAppearanceSettings(),
            general: {
                automaticUpdates: true,
                autoOpenNews: true,
            },
            interface: {
                ...DEFAULT_APP_SETTINGS.interface,
                itemForm: {
                    ...DEFAULT_APP_SETTINGS.interface.itemForm,
                    itemReference: {
                        defaultSimpleMode: true,
                        simpleModeVisibleFields: ["ncm"],
                    },
                },
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.itemForm.itemReference).toEqual({
            defaultSimpleMode: true,
            simpleModeVisibleFields: ["ncm"],
            cleanInternalCodeOnInput: false,
        });
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("persists the automatic changelog opening preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({ general: { autoOpenNews: false } });

        expect(settings.general.autoOpenNews).toBe(false);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);
    });

    it("migrates version 14 settings with preview features disabled", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...DEFAULT_APP_SETTINGS,
            sans: undefined,
            updatePending: undefined,
            version: 14,
            appearance: legacyAppearanceSettings(),
            general: {
                automaticUpdates: true,
                autoOpenNews: true,
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().general.previewFeaturesEnabled).toBe(false);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("removes the legacy internal attachment preference from version 16 settings", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...DEFAULT_APP_SETTINGS,
            sans: undefined,
            updatePending: undefined,
            version: 16,
            files: { openAttachmentsInternally: true },
            appearance: legacyAppearanceSettings(),
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().appearance.showSidebarItemNames).toBe(true);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("persists the preview features preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            general: { previewFeaturesEnabled: true },
        });

        expect(settings.general.previewFeaturesEnabled).toBe(true);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().general.previewFeaturesEnabled).toBe(true);
    });

    it("rejects a non-boolean preview features preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                general: {
                    previewFeaturesEnabled: "true" as unknown as boolean,
                },
            }),
        ).rejects.toThrow("invalid general settings");
        expect(store.get()).toEqual(initialSettings);
    });

    it("migrates existing item form preferences while preserving their selections", async () => {
        await writeFile(settingsPath, JSON.stringify({
            version: 1,
            interface: {
                budgetTable: legacyBudgetTableSettings(),
                itemForm: {
                    itemReference: {
                        defaultSimpleMode: true,
                        simpleModeVisibleFields: ["ncm"],
                    },
                    itemValues: {
                        defaultSimpleMode: true,
                        simpleModeVisibleFields: ["ipi"],
                    },
                },
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.budgetTable.defaultTagEditingEnabled).toBe(true);
        expect(store.get().interface.itemForm).toEqual({
            itemReference: {
                defaultSimpleMode: true,
                simpleModeVisibleFields: ["internalCode", "ncm"],
                cleanInternalCodeOnInput: false,
            },
            itemValues: {
                defaultSimpleMode: true,
                simpleModeVisibleFields: [
                    "historyPrice",
                    "discount",
                    "boarding",
                    "delivery",
                    "purchaseShipping",
                    "customerShipping",
                    "totalWithoutTaxes",
                    "markupValue",
                    "ipiValue",
                    "stValue",
                    "totalWithIPIandST",
                    "totalWithAll",
                    "finalUnitValue",
                    "ipi",
                ],
                defaultMarkup: 40,
                defaultBoarding: 0,
                defaultBoardingMode: "calendarDays",
                defaultDelivery: 3,
                defaultPurchaseShippingBeforeMarkup: false,
                defaultCustomerShippingBeforeMarkup: false,
            },
        });
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 2 settings and adds the current item value defaults", async () => {
        const version2Settings = {
            version: 2,
            interface: {
                ...legacyInterfaceSettings(2),
                budgetTable: legacyBudgetTableSettings(),
                itemForm: {
                    itemReference: legacyItemReferenceSettings(),
                    itemValues: {
                        defaultSimpleMode: true,
                        simpleModeVisibleFields: ["ipi"] as ItemValuesVisibleField[],
                    },
                },
            },
        };
        await writeFile(settingsPath, JSON.stringify(version2Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.itemForm.itemValues).toEqual({
            defaultSimpleMode: true,
            simpleModeVisibleFields: ["ipi", "customerShipping", "discount"],
            defaultMarkup: 40,
            defaultBoarding: 0,
            defaultBoardingMode: "calendarDays",
            defaultDelivery: 3,
            defaultPurchaseShippingBeforeMarkup: false,
            defaultCustomerShippingBeforeMarkup: false,
        });
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 3 settings with tag editing enabled by default", async () => {
        const version3Settings = {
            version: 3,
            interface: {
                ...legacyInterfaceSettings(3),
                budgetTable: {
                    defaultSimpleMode: true,
                    simpleModeVisibleColumns: [...DEFAULT_APP_SETTINGS.interface.budgetTable.simpleModeVisibleColumns],
                },
            },
        };
        await writeFile(settingsPath, JSON.stringify(version3Settings));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.budgetTable.defaultTagEditingEnabled).toBe(true);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 4 settings and enables automatic updates by default", async () => {
        await writeFile(settingsPath, JSON.stringify({
            version: 4,
            interface: {
                ...legacyInterfaceSettings(4),
                budgetTable: legacyBudgetTableSettings(),
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().general.automaticUpdates).toBe(true);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates the boarding display mode into existing version 5 settings", async () => {
        const version5ItemValues = Object.fromEntries(
            Object.entries(DEFAULT_APP_SETTINGS.interface.itemForm.itemValues)
                .filter(([key]) => key !== "defaultBoardingMode"),
        );
        await writeFile(settingsPath, JSON.stringify({
            ...legacySettings(5),
            version: 5,
            interface: {
                ...legacyInterfaceSettings(5),
                budgetTable: legacyBudgetTableSettings(),
                itemForm: {
                    itemReference: legacyItemReferenceSettings(),
                    itemValues: version5ItemValues,
                },
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.itemForm.itemValues.defaultBoardingMode).toBe("calendarDays");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("adds the draft status default when migrating version 6 settings", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...legacySettings(6),
            version: 6,
            interface: {
                ...legacyInterfaceSettings(6),
                budgetTable: legacyBudgetTableSettings(),
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.budgetTable.defaultQuotationStatus).toBe(0);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("adds the discount field to existing version 7 simple-mode preferences", async () => {
        const existingFields = DEFAULT_APP_SETTINGS.interface.itemForm.itemValues
            .simpleModeVisibleFields
            .filter((field) => field !== "discount");
        await writeFile(settingsPath, JSON.stringify({
            ...legacySettings(7),
            version: 7,
            interface: {
                ...legacyInterfaceSettings(7),
                itemForm: {
                    itemReference: legacyItemReferenceSettings(),
                    itemValues: {
                        ...DEFAULT_APP_SETTINGS.interface.itemForm.itemValues,
                        simpleModeVisibleFields: existingFields,
                    },
                },
            },
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().version).toBe(25);
        expect(store.get().interface.itemForm.itemValues.simpleModeVisibleFields).toContain("discount");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 8 settings and defaults to the system color scheme", async () => {
        await writeFile(settingsPath, JSON.stringify(legacySettings(8)));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().appearance.colorScheme).toBe("auto");
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(DEFAULT_APP_SETTINGS);
    });

    it("migrates version 9 settings with the default application scale", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...legacySettings(9),
            appearance: legacyAppearanceSettings(),
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().interface.scalePercent).toBe(100);
        expect(store.get().interface.autoScale).toBe(true);
        expect(store.get().version).toBe(25);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("migrates version 10 settings with automatic scaling enabled", async () => {
        await writeFile(settingsPath, JSON.stringify({
            ...legacySettings(10),
            appearance: legacyAppearanceSettings(),
        }));

        const store = createSettingsStore(settingsPath);
        await store.initialize();

        expect(store.get().interface.scalePercent).toBe(100);
        expect(store.get().interface.autoScale).toBe(true);
        expect(store.get().version).toBe(25);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(store.get());
    });

    it("persists the automatic scale preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: { autoScale: false },
        });

        expect(settings.interface.autoScale).toBe(false);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.autoScale).toBe(false);
    });

    it("persists the selected application scale", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: { scalePercent: 125 },
        });

        expect(settings.interface.scalePercent).toBe(125);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.scalePercent).toBe(125);
    });

    it("rejects application scales outside the supported range", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        for (const scalePercent of [0, 74, 151, 100.5]) {
            await expect(
                store.update({
                    interface: { scalePercent },
                }),
            ).rejects.toThrow("scalePercent must be between 75 and 150");
        }

        expect(store.get()).toEqual(initialSettings);
    });

    it("rejects a non-boolean automatic scale preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: { autoScale: "true" as unknown as boolean },
            }),
        ).rejects.toThrow("autoScale must be a boolean");
        expect(store.get()).toEqual(initialSettings);
    });

    it("persists the automatic update preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            general: { automaticUpdates: false },
        });

        expect(settings.general.automaticUpdates).toBe(false);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().general.automaticUpdates).toBe(false);
    });

    it("rejects a non-boolean automatic update preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                general: { automaticUpdates: "false" as unknown as boolean },
            }),
        ).rejects.toThrow("invalid general settings");
        expect(store.get()).toEqual(initialSettings);
    });

    it("rejects unknown keys in settings updates", () => {
        expect(() =>
            validateUpdate({
                general: {
                    automaticUpdates: false,
                    unexpected: true,
                },
            }),
        ).toThrow("invalid general settings");
    });

    it("persists the selected color scheme", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            appearance: { colorScheme: "dark" },
        });

        expect(settings.appearance.colorScheme).toBe("dark");

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().appearance.colorScheme).toBe("dark");
    });

    it("persists the sidebar item names preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            appearance: { showSidebarItemNames: false },
        });

        expect(settings.appearance.showSidebarItemNames).toBe(false);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().appearance.showSidebarItemNames).toBe(false);
    });

    it("rejects a non-boolean sidebar item names preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                appearance: {
                    showSidebarItemNames: "false" as unknown as boolean,
                },
            }),
        ).rejects.toThrow("invalid appearance settings");
        expect(store.get()).toEqual(initialSettings);
    });

    it("rejects unsupported color schemes without changing settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                appearance: { colorScheme: "sepia" as AppColorScheme },
            }),
        ).rejects.toThrow("invalid appearance settings");
        expect(store.get()).toEqual(initialSettings);
    });

    it("persists the default tag editing preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: {
                budgetTable: { defaultTagEditingEnabled: true },
            },
        });

        expect(settings.interface.budgetTable.defaultTagEditingEnabled).toBe(true);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetTable.defaultTagEditingEnabled).toBe(true);
    });

    it("rejects a non-boolean default tag editing preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    budgetTable: {
                        defaultTagEditingEnabled: "true" as unknown as boolean,
                    },
                },
            }),
        ).rejects.toThrow("defaultTagEditingEnabled must be a boolean");
        expect(store.get()).toEqual(initialSettings);
    });

    it("persists the default quotation status", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        for (const defaultQuotationStatus of [2, 4, 5] as const) {
            const settings = await store.update({
                interface: {
                    budgetTable: { defaultQuotationStatus },
                },
            });

            expect(settings.interface.budgetTable.defaultQuotationStatus).toBe(defaultQuotationStatus);
        }

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.budgetTable.defaultQuotationStatus).toBe(5);
    });

    it("rejects unsupported default quotation statuses", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    budgetTable: {
                        defaultQuotationStatus: 6 as QuotationStatus,
                    },
                },
            }),
        ).rejects.toThrow("defaultQuotationStatus is invalid");
        expect(store.get()).toEqual(initialSettings);
    });

    it("persists partial updates while preserving other preferences", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        await store.update({
            interface: { budgetTable: { defaultSimpleMode: false } },
        });
        const settings = await store.update({
            interface: { budgetTable: { simpleModeVisibleColumns: [] } },
        });

        expect(settings.interface.budgetTable).toEqual({
            defaultSimpleMode: false,
            defaultTagEditingEnabled: true,
            defaultQuotationStatus: 0,
            simpleModeVisibleColumns: [],
        });
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get()).toEqual(settings);
    });

    it("serializes concurrent updates without losing changes", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        await Promise.all([
            store.update({ interface: { budgetTable: { defaultSimpleMode: false } } }),
            store.update({ interface: { budgetTable: { simpleModeVisibleColumns: [] } } }),
        ]);

        expect(store.get().interface.budgetTable).toEqual({
            defaultSimpleMode: false,
            defaultTagEditingEnabled: true,
            defaultQuotationStatus: 0,
            simpleModeVisibleColumns: [],
        });
    });

    it("persists separate simple mode preferences for reference and values", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: {
                itemForm: {
                    itemReference: {
                        defaultSimpleMode: true,
                        simpleModeVisibleFields: ["manufacturerCode", "notes"],
                    },
                    itemValues: {
                        defaultSimpleMode: true,
                        simpleModeVisibleFields: ["ipi", "extraValue"],
                    },
                },
            },
        });

        expect(settings.interface.itemForm).toEqual({
            itemReference: {
                defaultSimpleMode: true,
                simpleModeVisibleFields: ["manufacturerCode", "notes"],
                cleanInternalCodeOnInput: false,
            },
            itemValues: {
                defaultSimpleMode: true,
                simpleModeVisibleFields: ["ipi", "extraValue"],
                defaultMarkup: 40,
                defaultBoarding: 0,
                defaultBoardingMode: "calendarDays",
                defaultDelivery: 3,
                defaultPurchaseShippingBeforeMarkup: false,
                defaultCustomerShippingBeforeMarkup: false,
            },
        });
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);
    });

    it("persists the automatic internal code cleanup preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: {
                itemForm: {
                    itemReference: { cleanInternalCodeOnInput: true },
                },
            },
        });

        expect(settings.interface.itemForm.itemReference.cleanInternalCodeOnInput).toBe(true);

        const restartedStore = createSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get().interface.itemForm.itemReference.cleanInternalCodeOnInput)
            .toBe(true);
    });

    it("rejects a non-boolean internal code cleanup preference", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    itemForm: {
                        itemReference: {
                            cleanInternalCodeOnInput: "true" as unknown as boolean,
                        },
                    },
                },
            }),
        ).rejects.toThrow("cleanInternalCodeOnInput must be a boolean");
        expect(store.get()).toEqual(initialSettings);
    });

    it("persists custom default values for new items", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();

        const settings = await store.update({
            interface: {
                itemForm: {
                    itemValues: {
                        defaultMarkup: 55,
                        defaultBoarding: 4,
                        defaultBoardingMode: "businessDays",
                        defaultDelivery: 8,
                        defaultPurchaseShippingBeforeMarkup: true,
                        defaultCustomerShippingBeforeMarkup: true,
                    },
                },
            },
        });

        expect(settings.interface.itemForm.itemValues).toMatchObject({
            defaultMarkup: 55,
            defaultBoarding: 4,
            defaultBoardingMode: "businessDays",
            defaultDelivery: 8,
            defaultPurchaseShippingBeforeMarkup: true,
            defaultCustomerShippingBeforeMarkup: true,
        });
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(settings);
    });

    it("rejects out-of-range or fractional default values without changing settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        const invalidValues = [
            { defaultMarkup: -1 },
            { defaultMarkup: 1001 },
            { defaultMarkup: 40.5 },
            { defaultBoarding: -1 },
            { defaultBoarding: 2.5 },
            { defaultBoarding: Number.MAX_SAFE_INTEGER + 1 },
            { defaultBoardingMode: "unknown" as BoardingInputMode },
            { defaultDelivery: -1 },
            { defaultDelivery: 1.5 },
            { defaultDelivery: Number.MAX_SAFE_INTEGER + 1 },
            { defaultPurchaseShippingBeforeMarkup: "true" as unknown as boolean },
            { defaultCustomerShippingBeforeMarkup: "true" as unknown as boolean },
        ];

        for (const value of invalidValues) {
            await expect(
                store.update({
                    interface: {
                        itemForm: { itemValues: value },
                    },
                }),
            ).rejects.toThrow(
                Object.hasOwn(value, "defaultPurchaseShippingBeforeMarkup")
                    || Object.hasOwn(value, "defaultCustomerShippingBeforeMarkup")
                    ? "must be a boolean"
                    : "is invalid",
            );
            expect(store.get()).toEqual(initialSettings);
        }
    });

    it("rejects duplicate columns without changing the saved settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    budgetTable: {
                        simpleModeVisibleColumns: ["description", "description"],
                    },
                },
            }),
        ).rejects.toThrow("cannot contain duplicates");

        expect(store.get()).toEqual(initialSettings);
    });

    it("rejects invalid item form fields without changing the saved settings", async () => {
        const store = createSettingsStore(settingsPath);
        await store.initialize();
        const initialSettings = store.get();

        await expect(
            store.update({
                interface: {
                    itemForm: {
                        itemValues: {
                            simpleModeVisibleFields: ["unknown-field" as ItemValuesVisibleField],
                        },
                    },
                },
            }),
        ).rejects.toThrow("contains an unsupported field");

        expect(store.get()).toEqual(initialSettings);
    });

    it("does not overwrite an invalid existing settings file", async () => {
        await writeFile(settingsPath, "{invalid json", "utf8");
        const store = createSettingsStore(settingsPath);

        await expect(store.initialize()).rejects.toThrow();
        expect(await readFile(settingsPath, "utf8")).toBe("{invalid json");
    });

    it("rejects unknown keys in an existing settings file", async () => {
        const invalidSettings = {
            ...DEFAULT_APP_SETTINGS,
            interface: {
                ...DEFAULT_APP_SETTINGS.interface,
                budgetTable: {
                    ...DEFAULT_APP_SETTINGS.interface.budgetTable,
                    unexpected: true,
                },
            },
        };
        const contents = JSON.stringify(invalidSettings);
        await writeFile(settingsPath, contents, "utf8");
        const store = createSettingsStore(settingsPath);

        await expect(store.initialize()).rejects.toThrow("invalid budget table settings");
        expect(await readFile(settingsPath, "utf8")).toBe(contents);
    });
});
