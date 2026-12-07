import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPaymentConditionsStore } from "../../app/paymentConditions.js";

describe("payment conditions store", () => {
    let directory: string;
    let conditionsPath: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-payment-conditions-"));
        conditionsPath = path.join(directory, "bear-budgets-payment-conditions.json");
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("creates an empty JSON file when none exists", async () => {
        const store = createPaymentConditionsStore(conditionsPath);
        await store.initialize();

        expect(store.get()).toEqual([]);
        expect(await readFile(conditionsPath, "utf8")).toBe("[]\n");
    });

    it("adds normalized text and preserves it after reopening the store", async () => {
        const store = createPaymentConditionsStore(conditionsPath);
        await store.initialize();

        expect(await store.add("  Pagamento em 38 dias  ")).toEqual(["Pagamento em 38 dias"]);

        const reopenedStore = createPaymentConditionsStore(conditionsPath);
        await reopenedStore.initialize();
        expect(reopenedStore.get()).toEqual(["Pagamento em 38 dias"]);
    });

    it("rejects empty and duplicate values without changing saved conditions", async () => {
        const store = createPaymentConditionsStore(conditionsPath);
        await store.initialize();
        const saved = await store.add("Pagamento em 38 dias");

        await expect(store.add(" pagamento EM 38 dias ")).rejects.toThrow("already exists");
        await expect(store.add("   ")).rejects.toThrow("1 to 2000 characters");
        expect(store.get()).toEqual(saved);
    });

    it("removes a saved condition without requiring case-sensitive matching", async () => {
        const store = createPaymentConditionsStore(conditionsPath);
        await store.initialize();
        await store.add("Pagamento em 38 dias");

        expect(await store.remove("pagamento em 38 DIAS")).toEqual([]);
        await expect(store.remove("Pagamento em 38 dias")).rejects.toThrow("not found");
    });

    it("rejects malformed or duplicate entries in the JSON file", async () => {
        await writeFile(conditionsPath, JSON.stringify(["À vista", " à VISTA "]));

        const store = createPaymentConditionsStore(conditionsPath);
        await expect(store.initialize()).rejects.toThrow("entries must be unique");
    });
});
