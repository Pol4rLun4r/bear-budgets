import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createOrderEmailSettingsStore } from "../../app/orderEmailSettings.js";

describe("order email settings store", () => {
    let directory: string;
    let settingsPath: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-order-email-"));
        settingsPath = path.join(directory, "bear-budgets-order-email.json");
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("creates and reads default settings when the JSON file does not exist", async () => {
        const store = createOrderEmailSettingsStore(settingsPath);
        await store.initialize();

        const defaults: OrderEmailSettings = {
            subject: "Pedido de venda",
            subject_suffix: "description",
            introduction: "",
            include_attachments: true,
            include_external_reference: true,
            include_notes: true,
            include_supplier_note: true,
        };
        expect(store.get()).toEqual(defaults);
        expect(JSON.parse(await readFile(settingsPath, "utf8"))).toEqual(defaults);
    });

    it("persists updated settings and loads them after restart", async () => {
        const store = createOrderEmailSettingsStore(settingsPath);
        await store.initialize();
        const updatedSettings: OrderEmailSettings = {
            subject: "  Compra confirmada ",
            subject_suffix: "orderNumber",
            introduction: "  Olá, fornecedor! ",
            include_attachments: false,
            include_external_reference: false,
            include_notes: false,
            include_supplier_note: false,
        };

        expect(await store.update(updatedSettings)).toEqual({
            ...updatedSettings,
            subject: "Compra confirmada",
            introduction: "Olá, fornecedor!",
        });

        const restartedStore = createOrderEmailSettingsStore(settingsPath);
        await restartedStore.initialize();
        expect(restartedStore.get()).toEqual({
            ...updatedSettings,
            subject: "Compra confirmada",
            introduction: "Olá, fornecedor!",
        });
    });

    it("rejects malformed or oversized settings without overwriting the JSON file", async () => {
        const store = createOrderEmailSettingsStore(settingsPath);
        await store.initialize();
        const initialContents = await readFile(settingsPath, "utf8");

        await expect(store.update({
            subject: "Pedido",
            subject_suffix: "invalid",
            introduction: "",
            include_attachments: true,
            include_external_reference: true,
            include_notes: true,
            include_supplier_note: true,
        })).rejects.toThrow("Invalid order email settings");
        await expect(store.update({
            subject: "Pedido",
            subject_suffix: "description",
            introduction: "x".repeat(10_001),
            include_attachments: true,
            include_external_reference: true,
            include_notes: true,
            include_supplier_note: true,
        })).rejects.toThrow("Invalid order email settings");
        expect(await readFile(settingsPath, "utf8")).toBe(initialContents);
    });

    it("rejects a malformed settings file instead of replacing it", async () => {
        await writeFile(settingsPath, JSON.stringify({
            subject: "Pedido",
            subject_suffix: "invalid",
            introduction: "",
            include_attachments: true,
        }));

        const store = createOrderEmailSettingsStore(settingsPath);
        await expect(store.initialize()).rejects.toThrow("Invalid order email settings");
    });
});
