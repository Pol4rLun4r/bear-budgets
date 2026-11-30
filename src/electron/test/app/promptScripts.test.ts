import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPromptScriptsStore } from "../../app/promptScripts.js";

describe("prompt scripts store", () => {
    let directory: string;
    let scriptsPath: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-prompt-scripts-"));
        scriptsPath = path.join(directory, "bear-budgets-prompt-scripts.json");
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("creates an empty JSON file when none exists", async () => {
        const store = createPromptScriptsStore(scriptsPath);
        await store.initialize();

        expect(store.get()).toEqual([]);
        expect(await readFile(scriptsPath, "utf8")).toBe("[]\n");
    });

    it("adds a normalized script and persists it after reopening", async () => {
        const store = createPromptScriptsStore(scriptsPath);
        await store.initialize();

        const added = await store.add({
            title: "  Prompt de rascunho  ",
            color: "#7950f2",
            prompt: "  Organize a lista de itens.  ",
        });
        expect(added).toHaveLength(1);
        expect(added[0]).toMatchObject({
            title: "Prompt de rascunho",
            color: "#7950F2",
            prompt: "Organize a lista de itens.",
        });
        expect(added[0]?.id).toBeTruthy();

        const reopenedStore = createPromptScriptsStore(scriptsPath);
        await reopenedStore.initialize();
        expect(reopenedStore.get()).toEqual(added);
    });

    it("updates and removes a script by ID", async () => {
        const store = createPromptScriptsStore(scriptsPath);
        await store.initialize();
        const [script] = await store.add({
            title: "Lista cliente",
            color: "#7950F2",
            prompt: "Organize os itens.",
        });

        const updated = await store.update({
            id: script!.id,
            title: "Itens cliente",
            color: "#228BE6",
            prompt: "Extraia os itens identificados.",
        });
        expect(updated[0]).toMatchObject({
            id: script!.id,
            title: "Itens cliente",
            color: "#228BE6",
            prompt: "Extraia os itens identificados.",
        });
        expect(await store.remove(script!.id)).toEqual([]);
        await expect(store.remove(script!.id)).rejects.toThrow("not found");
    });

    it("rejects invalid input without changing saved scripts", async () => {
        const store = createPromptScriptsStore(scriptsPath);
        await store.initialize();
        const saved = await store.add({
            title: "Lista cliente",
            color: "#7950F2",
            prompt: "Organize os itens.",
        });

        await expect(store.add({
            title: "Este título tem cinco palavras",
            color: "#7950F2",
            prompt: "Prompt.",
        })).rejects.toThrow("1 to 4 words");
        await expect(store.add({
            title: "Prompt inválido",
            color: "violet",
            prompt: "Prompt.",
        })).rejects.toThrow("hexadecimal color");
        await expect(store.add({
            title: "Prompt vazio",
            color: "#7950F2",
            prompt: " ",
        })).rejects.toThrow("prompt must contain");
        expect(store.get()).toEqual(saved);
    });

    it("rejects malformed or duplicate entries in the JSON file", async () => {
        const id = "123e4567-e89b-42d3-a456-426614174000";
        await writeFile(scriptsPath, JSON.stringify([
            { id, title: "Prompt A", color: "#7950F2", prompt: "Texto A" },
            { id, title: "Prompt B", color: "#228BE6", prompt: "Texto B" },
        ]));

        const store = createPromptScriptsStore(scriptsPath);
        await expect(store.initialize()).rejects.toThrow("IDs must be unique");
    });
});
