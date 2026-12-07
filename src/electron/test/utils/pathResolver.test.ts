import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("electron", () => ({
    app: {
        getPath: (name: string) =>
            name === "documents" ? "/home/test/Documents" : "/home/test/AppData",
    },
}));

import {
    getAppDataDirectoryPath,
    getDBPath,
    getMarginsPath,
    getOrderEmailSettingsPath,
    getPaymentConditionsPath,
    getPromptScriptsPath,
    getQuotationStatusAliasesPath,
    getSettingsPath,
} from "../../utils/pathResolver.js";

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("application data paths", () => {
    it("stores production data files in the application folder under Documents", () => {
        vi.stubEnv("NODE_ENV", "production");

        const directory = "/home/test/Documents/bear-budgets-folder";
        const dbPath = `${directory}/bear-budgets.db`;

        expect(getAppDataDirectoryPath()).toBe(directory);
        expect(getDBPath()).toBe(dbPath);
        expect(getSettingsPath(dbPath)).toBe(`${directory}/bear-budgets-settings.json`);
        expect(getMarginsPath(dbPath)).toBe(`${directory}/bear-budgets-margins.json`);
        expect(getPaymentConditionsPath(dbPath)).toBe(
            `${directory}/bear-budgets-payment-conditions.json`,
        );
        expect(getOrderEmailSettingsPath(dbPath)).toBe(
            `${directory}/bear-budgets-order-email.json`,
        );
        expect(getQuotationStatusAliasesPath(dbPath)).toBe(
            `${directory}/bear-budgets-status-aliases.json`,
        );
        expect(getPromptScriptsPath(dbPath)).toBe(
            `${directory}/bear-budgets-prompt-scripts.json`,
        );
    });

    it("places the test database inside the same application folder", () => {
        vi.stubEnv("NODE_ENV", "database");

        expect(getDBPath()).toBe(
            "/home/test/Documents/bear-budgets-folder/bear-budgets-test-database.db",
        );
    });

    it("keeps in-memory development settings in the application folder", () => {
        vi.stubEnv("NODE_ENV", "development");

        expect(getDBPath()).toBe(":memory:");
        expect(getSettingsPath()).toBe(
            "/home/test/Documents/bear-budgets-folder/bear-budgets-settings.json",
        );
    });
});
