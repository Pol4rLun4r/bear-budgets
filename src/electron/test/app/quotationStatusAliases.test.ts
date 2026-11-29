import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createQuotationStatusAliasesStore } from "../../app/quotationStatusAliases.js";

describe("quotation status aliases store", () => {
    let directory: string;
    let aliasesPath: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-status-aliases-"));
        aliasesPath = path.join(directory, "bear-budgets-status-aliases.json");
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("creates an empty JSON object when none exists", async () => {
        const store = createQuotationStatusAliasesStore(aliasesPath);
        await store.initialize();

        expect(store.get()).toEqual({});
        expect(await readFile(aliasesPath, "utf8")).toBe("{}\n");
    });

    it("saves normalized aliases and preserves them after reopening", async () => {
        const store = createQuotationStatusAliasesStore(aliasesPath);
        await store.initialize();

        expect(await store.set({ status: 1, alias: "  Aguardando  " })).toEqual({
            1: "Aguardando",
        });

        const reopenedStore = createQuotationStatusAliasesStore(aliasesPath);
        await reopenedStore.initialize();
        expect(reopenedStore.get()).toEqual({ 1: "Aguardando" });
    });

    it("removes an alias when it is cleared", async () => {
        const store = createQuotationStatusAliasesStore(aliasesPath);
        await store.initialize();
        await store.set({ status: 2, alias: "Prioridade" });

        expect(await store.set({ status: 2, alias: null })).toEqual({});
    });

    it("rejects invalid aliases and malformed files", async () => {
        const store = createQuotationStatusAliasesStore(aliasesPath);
        await store.initialize();

        await expect(store.set({ status: 6, alias: "Outro" })).rejects.toThrow("valid status");
        await expect(store.set({ status: 1, alias: "x".repeat(81) })).rejects.toThrow(
            "1 to 80 characters",
        );
        expect(store.get()).toEqual({});

        await writeFile(aliasesPath, JSON.stringify({ 6: "Inválido" }));
        const reopenedStore = createQuotationStatusAliasesStore(aliasesPath);
        await expect(reopenedStore.initialize()).rejects.toThrow("malformed");
    });
});
