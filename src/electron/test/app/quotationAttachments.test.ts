/// <reference types="vitest/globals" />

import {
    mkdir,
    mkdtemp,
    readFile,
    rename,
    rm,
    stat,
    writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createQuotationAttachmentManager } from "../../app/quotationAttachments.js";
import { createDatabase } from "../../db/connection.js";

describe("quotation attachment manager", () => {
    let directory: string;
    let database: ReturnType<typeof createDatabase> | undefined;
    let manager: ReturnType<typeof createQuotationAttachmentManager>;
    let quotationId: number;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-attachments-test-"));
        database = createDatabase(":memory:");
        manager = createQuotationAttachmentManager(database, directory);
        const result = database.prepare(`
            INSERT INTO quotations (amount, total_value, quotation_freight)
            VALUES (1, 25, 0)
        `).run();
        quotationId = Number(result.lastInsertRowid);
    });

    afterEach(async () => {
        database?.close();
        await rm(directory, { recursive: true, force: true });
    });

    it("migrates the attachment draft recovery target with a valid quotation reference", () => {
        const columns = database!.prepare("PRAGMA table_info(attachment_drafts)").all() as Array<{
            name: string;
        }>;
        const foreignKeys = database!.prepare("PRAGMA foreign_key_list(attachment_drafts)").all();

        expect(columns.some((column) => column.name === "target_quotation_id")).toBe(true);
        expect(foreignKeys).toContainEqual(expect.objectContaining({
            table: "quotations",
            from: "target_quotation_id",
            to: "id",
        }));
        expect(database!.pragma("foreign_key_check")).toEqual([]);
    });

    it("stages, commits and lists copied files with their availability", async () => {
        const source = path.join(directory, "source.pdf");
        await writeFile(source, "quotation attachment");
        const draft = manager.createDraft("create");
        const progress: QuotationAttachmentCopyProgress[] = [];

        const [staged] = await manager.addFiles(draft.id, [source], (value) => progress.push(value));

        expect(staged?.original_name).toBe("source.pdf");
        expect(progress.at(-1)).toMatchObject({
            bytesCopied: Buffer.byteLength("quotation attachment"),
            totalBytes: Buffer.byteLength("quotation attachment"),
        });
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            staged!.storage_name,
        ), "utf8")).resolves.toBe("quotation attachment");

        await manager.commitDraft(draft.id, quotationId, "create");
        const [saved] = await manager.list(quotationId);

        expect(saved).toMatchObject({
            id: staged?.id,
            original_name: "source.pdf",
            display_name: "source.pdf",
            availability: "available",
        });

        await rm(path.join(manager.attachmentRoot, "quotations", String(quotationId), saved!.storage_name));
        expect(await manager.list(quotationId)).toMatchObject([
            { id: staged?.id, display_name: "source.pdf", availability: "missing" },
        ]);
    });

    it("keeps edit renames and removals in the draft until commit", async () => {
        const source = path.join(directory, "invoice.tar.gz");
        await writeFile(source, "archive");
        const createDraft = manager.createDraft("create");
        const [staged] = await manager.addFiles(createDraft.id, [source]);
        await manager.commitDraft(createDraft.id, quotationId, "create");

        const editDraft = manager.createDraft("edit", quotationId);
        await manager.rename(editDraft.id, staged!.id, "  Archive for client  ");
        expect(await manager.getDraft(editDraft.id)).toMatchObject([
            {
                id: staged?.id,
                display_name: "Archive for client.tar.gz",
                original_name: "invoice.tar.gz",
                removed: false,
            },
        ]);
        expect(() => manager.rename(editDraft.id, staged!.id, "   ")).toThrow("nome de arquivo");

        await manager.remove(editDraft.id, staged!.id);
        expect(await manager.getDraft(editDraft.id)).toMatchObject([
            { id: staged?.id, removed: true },
        ]);
        expect(await manager.list(quotationId)).toMatchObject([
            { id: staged?.id, display_name: "invoice.tar.gz", availability: "available" },
        ]);

        await manager.commitDraft(editDraft.id, quotationId, "edit");
        expect(await manager.list(quotationId)).toEqual([]);
        await expect(stat(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            staged!.storage_name,
        ))).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("discards staged files without changing committed attachments", async () => {
        const source = path.join(directory, "discard-me.png");
        await writeFile(source, "image");
        const draft = manager.createDraft("create");
        const [staged] = await manager.addFiles(draft.id, [source]);

        await manager.discardDraft(draft.id);

        expect(await manager.list(quotationId)).toEqual([]);
        await expect(stat(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            staged!.storage_name,
        ))).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("finishes a commit interrupted after moving a staged file", async () => {
        const source = path.join(directory, "recover-me.pdf");
        await writeFile(source, "recover attachment");
        const draft = manager.createDraft("create");
        const [staged] = await manager.addFiles(draft.id, [source]);
        const quotationDirectory = path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
        );
        const stagedPath = path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            staged!.storage_name,
        );
        const finalPath = path.join(quotationDirectory, staged!.storage_name);

        database!.prepare(`
            UPDATE attachment_drafts SET target_quotation_id = ? WHERE id = ?
        `).run(quotationId, draft.id);
        await mkdir(quotationDirectory, { recursive: true });
        await rename(stagedPath, finalPath);

        await manager.cleanupAbandonedDeletions();

        expect(await manager.list(quotationId)).toMatchObject([
            {
                id: staged?.id,
                display_name: "recover-me.pdf",
                availability: "available",
            },
        ]);
        await expect(manager.getDraft(draft.id)).rejects.toThrow("não existe mais");
        await expect(readFile(finalPath, "utf8")).resolves.toBe("recover attachment");
    });

    it("keeps a failed create commit draft available for retry", async () => {
        const source = path.join(directory, "retry-me.pdf");
        await writeFile(source, "retry attachment");
        const draft = manager.createDraft("create");
        const [staged] = await manager.addFiles(draft.id, [source]);

        database!.exec(`
            CREATE TRIGGER reject_attachment_commit
            BEFORE INSERT ON quotation_attachments
            BEGIN
                SELECT RAISE(FAIL, 'simulated database failure');
            END;
        `);

        await expect(manager.commitDraft(draft.id, quotationId, "create"))
            .rejects.toThrow("simulated database failure");

        expect(database!.prepare(`
            SELECT target_quotation_id FROM attachment_drafts WHERE id = ?
        `).pluck().get(draft.id)).toBeNull();
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            staged!.storage_name,
        ), "utf8")).resolves.toBe("retry attachment");
        await expect(manager.getDraft(draft.id)).resolves.toMatchObject([
            { id: staged?.id, availability: "available" },
        ]);

        database!.exec("DROP TRIGGER reject_attachment_commit");
        await manager.commitDraft(draft.id, quotationId, "create");
        await expect(manager.list(quotationId)).resolves.toMatchObject([
            { id: staged?.id, availability: "available" },
        ]);
    });

    it("preserves already-moved files when another pending staged file is missing", async () => {
        const firstSource = path.join(directory, "first.pdf");
        const secondSource = path.join(directory, "second.pdf");
        await writeFile(firstSource, "first attachment");
        await writeFile(secondSource, "second attachment");
        const draft = manager.createDraft("create");
        const staged = await manager.addFiles(draft.id, [firstSource, secondSource]);
        const quotationDirectory = path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
        );
        const stagedDirectory = path.join(manager.attachmentRoot, "staging", draft.id);
        const movedPath = path.join(quotationDirectory, staged[0]!.storage_name);

        database!.prepare(`
            UPDATE attachment_drafts SET target_quotation_id = ? WHERE id = ?
        `).run(quotationId, draft.id);
        await mkdir(quotationDirectory, { recursive: true });
        await rename(path.join(stagedDirectory, staged[0]!.storage_name), movedPath);
        await rm(path.join(stagedDirectory, staged[1]!.storage_name));

        await manager.cleanupAbandonedDeletions();

        await expect(readFile(movedPath, "utf8")).resolves.toBe("first attachment");
        const draftItems = await manager.getDraft(draft.id);
        expect(draftItems.find((item) => item.id === staged[0]!.id))
            .toMatchObject({ availability: "available" });
        expect(draftItems.find((item) => item.id === staged[1]!.id))
            .toMatchObject({ availability: "missing" });
    });

    it("removes committed attachment files when the owning quotation is deleted", async () => {
        const source = path.join(directory, "delete-me.txt");
        await writeFile(source, "text");
        const draft = manager.createDraft("create");
        const [staged] = await manager.addFiles(draft.id, [source]);
        await manager.commitDraft(draft.id, quotationId, "create");
        const record = () => {
            database!.prepare("DELETE FROM quotations WHERE id = ?").run(quotationId);
            return { success: true as const, data: true };
        };

        await manager.deleteQuotation(quotationId, record);

        await expect(stat(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            staged!.storage_name,
        ))).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("rejects invalid source paths and non-editable filename characters", async () => {
        const draft = manager.createDraft("create");
        await expect(manager.addFiles(draft.id, ["relative/file.pdf"])).rejects.toThrow("arquivo válido");
        const source = path.join(directory, "invoice.pdf");
        await writeFile(source, "pdf");
        const [staged] = await manager.addFiles(draft.id, [source]);

        expect(() => manager.rename(draft.id, staged!.id, "invalid/name")).toThrow("nome de arquivo");
    });
});
