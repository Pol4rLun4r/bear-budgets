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
            storage_name: "source.pdf",
            availability: "available",
        });

        await rm(path.join(manager.attachmentRoot, "quotations", String(quotationId), saved!.storage_name));
        expect(await manager.list(quotationId)).toMatchObject([
            { id: staged?.id, display_name: "source.pdf", availability: "missing" },
        ]);
    });

    it("stages pasted images while a new quotation is still a draft", async () => {
        const draft = manager.createDraft("create");

        const items = await manager.addClipboardImages(draft.id, [{
            mimeType: "image/png",
            data: new Uint8Array([137, 80, 78, 71]),
        }]);
        const image = items[0];

        expect(items).toHaveLength(1);
        expect(image).toMatchObject({
            original_name: expect.stringMatching(/^Imagem colada .+\.png$/),
            display_name: expect.stringMatching(/^Imagem colada .+\.png$/),
            mime_type: "image/png",
            size_bytes: 4,
            staged: true,
            removed: false,
        });
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            image!.storage_name,
        ))).resolves.toEqual(Buffer.from([137, 80, 78, 71]));

        await manager.commitDraft(draft.id, quotationId, "create");
        await expect(manager.list(quotationId)).resolves.toMatchObject([
            { id: image?.id, display_name: image?.display_name, mime_type: "image/png" },
        ]);
    });

    it("resolves attachment files for opening from staging and saved quotations", async () => {
        const source = path.join(directory, "open-me.pdf");
        await writeFile(source, "%PDF-1.7");
        const draft = manager.createDraft("create");
        const [staged] = await manager.addFiles(draft.id, [source]);

        await expect(manager.getFileForOpening(draft.id, staged!.id)).resolves.toMatchObject({
            path: path.join(
                manager.attachmentRoot,
                "staging",
                draft.id,
                staged!.storage_name,
            ),
            displayName: "open-me.pdf",
        });

        await manager.commitDraft(draft.id, quotationId, "create");
        const saved = await manager.createDraft("edit", quotationId);
        const [committed] = await manager.getDraft(saved.id);
        await expect(manager.getFileForOpening(saved.id, committed!.id)).resolves.toMatchObject({
            path: path.join(
                manager.attachmentRoot,
                "quotations",
                String(quotationId),
                "open-me.pdf",
            ),
            displayName: "open-me.pdf",
        });
    });

    it("replaces existing files with matching names only after explicit confirmation", async () => {
        const originalDirectory = path.join(directory, "original");
        const replacementDirectory = path.join(directory, "replacement");
        await Promise.all([
            mkdir(originalDirectory),
            mkdir(replacementDirectory),
        ]);
        const originalPath = path.join(originalDirectory, "invoice.pdf");
        const replacementPath = path.join(replacementDirectory, "invoice.pdf");
        await Promise.all([
            writeFile(originalPath, "old invoice"),
            writeFile(replacementPath, "new invoice"),
        ]);

        const createDraft = manager.createDraft("create");
        const [original] = await manager.addFiles(createDraft.id, [originalPath]);
        await manager.commitDraft(createDraft.id, quotationId, "create");

        const editDraft = manager.createDraft("edit", quotationId);
        await expect(manager.addFiles(editDraft.id, [replacementPath]))
            .rejects.toThrow("Já existem anexos");

        const [replacement] = await manager.addFiles(
            editDraft.id,
            [replacementPath],
            undefined,
            true,
        );
        await expect(manager.getDraft(editDraft.id)).resolves.toMatchObject([
            { id: replacement?.id, removed: false, display_name: "invoice.pdf" },
            { id: original?.id, removed: true, display_name: "invoice.pdf" },
        ]);

        await manager.commitDraft(editDraft.id, quotationId, "edit");

        await expect(manager.list(quotationId)).resolves.toMatchObject([
            { id: replacement?.id, display_name: "invoice.pdf", position: 0 },
        ]);
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            replacement!.display_name,
        ), "utf8")).resolves.toBe("new invoice");
    });

    it("keeps the last selected file when a batch contains duplicate names", async () => {
        const firstDirectory = path.join(directory, "first");
        const lastDirectory = path.join(directory, "last");
        await Promise.all([
            mkdir(firstDirectory),
            mkdir(lastDirectory),
        ]);
        const firstPath = path.join(firstDirectory, "shared.txt");
        const lastPath = path.join(lastDirectory, "shared.txt");
        await Promise.all([
            writeFile(firstPath, "first file"),
            writeFile(lastPath, "last file"),
        ]);
        const draft = manager.createDraft("create");

        await expect(manager.addFiles(draft.id, [firstPath, lastPath]))
            .rejects.toThrow("Já existem anexos");

        const staged = await manager.addFiles(
            draft.id,
            [firstPath, lastPath],
            undefined,
            true,
        );
        expect(staged).toHaveLength(1);
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            staged[0]!.storage_name,
        ), "utf8")).resolves.toBe("last file");
    });

    it("replaces a duplicate that was added to the same draft earlier", async () => {
        const firstDirectory = path.join(directory, "first-upload");
        const replacementDirectory = path.join(directory, "replacement-upload");
        await Promise.all([
            mkdir(firstDirectory),
            mkdir(replacementDirectory),
        ]);
        const firstPath = path.join(firstDirectory, "report.pdf");
        const replacementPath = path.join(replacementDirectory, "report.pdf");
        await Promise.all([
            writeFile(firstPath, "first report"),
            writeFile(replacementPath, "replacement report"),
        ]);
        const draft = manager.createDraft("create");
        const [first] = await manager.addFiles(draft.id, [firstPath]);

        const [replacement] = await manager.addFiles(
            draft.id,
            [replacementPath],
            undefined,
            true,
        );

        await expect(manager.getDraft(draft.id)).resolves.toMatchObject([
            { id: replacement?.id, display_name: "report.pdf", removed: false },
        ]);
        await expect(stat(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            first!.storage_name,
        ))).rejects.toMatchObject({ code: "ENOENT" });
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "staging",
            draft.id,
            replacement!.storage_name,
        ), "utf8")).resolves.toBe("replacement report");
    });

    it("reorders existing and staged attachments and saves their positions", async () => {
        const firstSource = path.join(directory, "first.pdf");
        const secondSource = path.join(directory, "second.pdf");
        const thirdSource = path.join(directory, "third.pdf");
        await Promise.all([
            writeFile(firstSource, "first"),
            writeFile(secondSource, "second"),
            writeFile(thirdSource, "third"),
        ]);
        const createDraft = manager.createDraft("create");
        const [first, second] = await manager.addFiles(createDraft.id, [firstSource, secondSource]);
        await manager.commitDraft(createDraft.id, quotationId, "create");

        const editDraft = manager.createDraft("edit", quotationId);
        const [third] = await manager.addFiles(editDraft.id, [thirdSource]);
        await manager.rename(editDraft.id, second!.id, "renamed-second");

        await expect(manager.reorder(editDraft.id, [first!.id, first!.id, third!.id]))
            .rejects.toThrow("ordem dos anexos é inválida");

        const reordered = await manager.reorder(
            editDraft.id,
            [third!.id, second!.id, first!.id],
        );
        expect(reordered.map(({ id, position }) => ({ id, position }))).toEqual([
            { id: third?.id, position: 0 },
            { id: second?.id, position: 1 },
            { id: first?.id, position: 2 },
        ]);
        expect(reordered.find(({ id }) => id === second?.id)?.display_name)
            .toBe("renamed-second.pdf");

        await manager.commitDraft(editDraft.id, quotationId, "edit");

        const saved = await manager.list(quotationId);
        expect(saved.map(({ id, position }) => ({ id, position }))).toEqual([
            { id: third?.id, position: 0 },
            { id: second?.id, position: 1 },
            { id: first?.id, position: 2 },
        ]);
        expect(saved[1]?.display_name).toBe("renamed-second.pdf");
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
            "invoice.tar.gz",
        ))).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("keeps accents and spaces in physical names and renames files on commit", async () => {
        const source = path.join(directory, "relatório final.pdf");
        await writeFile(source, "report");
        const draft = manager.createDraft("create");
        const [staged] = await manager.addFiles(draft.id, [source]);

        expect(staged?.storage_name).toMatch(/^[0-9a-f-]{36}$/i);
        await manager.commitDraft(draft.id, quotationId, "create");

        const physicalPath = path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            "relatório final.pdf",
        );
        await expect(readFile(physicalPath, "utf8")).resolves.toBe("report");
        await expect(manager.list(quotationId)).resolves.toMatchObject([
            { storage_name: "relatório final.pdf", display_name: "relatório final.pdf" },
        ]);

        const editDraft = manager.createDraft("edit", quotationId);
        await manager.rename(editDraft.id, staged!.id, "documento do cliente");
        await manager.commitDraft(editDraft.id, quotationId, "edit");

        await expect(stat(physicalPath)).rejects.toMatchObject({ code: "ENOENT" });
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            "documento do cliente.pdf",
        ), "utf8")).resolves.toBe("report");
    });

    it("rejects renaming an attachment to a case-insensitive duplicate name", async () => {
        const firstPath = path.join(directory, "flower.png");
        const secondPath = path.join(directory, "other.png");
        await Promise.all([
            writeFile(firstPath, "first"),
            writeFile(secondPath, "second"),
        ]);
        const draft = manager.createDraft("create");
        const [first, second] = await manager.addFiles(draft.id, [firstPath, secondPath]);

        expect(() => manager.rename(draft.id, second!.id, "FLOWER"))
            .toThrow("Já existe um anexo com esse nome");
        const flowerPdf = path.join(directory, "flower.pdf");
        await writeFile(flowerPdf, "pdf");
        await expect(manager.addFiles(draft.id, [flowerPdf])).resolves.toHaveLength(1);
        expect(first?.display_name).toBe("flower.png");
    });

    it("exports the current draft contents to a new folder without overwriting prior exports", async () => {
        const source = path.join(directory, "relatório final.pdf");
        const removedSource = path.join(directory, "removed.txt");
        await Promise.all([
            writeFile(source, "report"),
            writeFile(removedSource, "removed"),
        ]);
        const draft = manager.createDraft("create");
        const staged = await manager.addFiles(draft.id, [source, removedSource]);
        await manager.remove(draft.id, staged[1]!.id);

        const firstExport = await manager.exportDraftToDirectory(draft.id, directory);
        expect(firstExport.copied).toBe(1);
        await expect(readFile(path.join(firstExport.directory, "relatório final.pdf"), "utf8"))
            .resolves.toBe("report");
        await expect(stat(path.join(firstExport.directory, "removed.txt")))
            .rejects.toMatchObject({ code: "ENOENT" });

        const secondExport = await manager.exportDraftToDirectory(draft.id, directory);
        expect(path.basename(secondExport.directory)).toBe("Orçamento novo (2)");
    });

    it("recovers an interrupted replacement without confusing the backup and new file", async () => {
        const originalPath = path.join(directory, "original", "invoice.pdf");
        const replacementPath = path.join(directory, "replacement", "invoice.pdf");
        await Promise.all([
            mkdir(path.dirname(originalPath)),
            mkdir(path.dirname(replacementPath)),
        ]);
        await Promise.all([
            writeFile(originalPath, "old invoice"),
            writeFile(replacementPath, "new invoice"),
        ]);
        const createDraft = manager.createDraft("create");
        const [original] = await manager.addFiles(createDraft.id, [originalPath]);
        await manager.commitDraft(createDraft.id, quotationId, "create");

        const editDraft = manager.createDraft("edit", quotationId);
        const [replacement] = await manager.addFiles(
            editDraft.id,
            [replacementPath],
            undefined,
            true,
        );
        const quotationDirectory = path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
        );
        const transactionDirectory = path.join(
            manager.attachmentRoot,
            "transactions",
            editDraft.id,
        );
        const replacementStagedPath = path.join(
            manager.attachmentRoot,
            "staging",
            editDraft.id,
            replacement!.storage_name,
        );
        const replacementFinalPath = path.join(quotationDirectory, "invoice.pdf");

        database!.prepare(`
            UPDATE attachment_drafts SET target_quotation_id = ? WHERE id = ?
        `).run(quotationId, editDraft.id);
        await mkdir(transactionDirectory, { recursive: true });
        await rename(
            path.join(quotationDirectory, "invoice.pdf"),
            path.join(transactionDirectory, original!.id),
        );
        await rename(replacementStagedPath, replacementFinalPath);

        database!.exec(`
            CREATE TRIGGER reject_interrupted_replacement
            BEFORE INSERT ON quotation_attachments
            BEGIN
                SELECT RAISE(FAIL, 'simulated database failure');
            END;
        `);
        await manager.cleanupAbandonedDeletions();

        await expect(readFile(replacementFinalPath, "utf8")).resolves.toBe("new invoice");
        await expect(readFile(path.join(transactionDirectory, original!.id), "utf8"))
            .resolves.toBe("old invoice");
        database!.exec("DROP TRIGGER reject_interrupted_replacement");
        await manager.cleanupAbandonedDeletions();

        await expect(manager.list(quotationId)).resolves.toMatchObject([
            { id: replacement?.id, storage_name: "invoice.pdf" },
        ]);
        await expect(readFile(replacementFinalPath, "utf8")).resolves.toBe("new invoice");
        await expect(stat(path.join(transactionDirectory, original!.id)))
            .rejects.toMatchObject({ code: "ENOENT" });
    });

    it("restores a renamed file when the database commit fails", async () => {
        const source = path.join(directory, "original.pdf");
        await writeFile(source, "original contents");
        const createDraft = manager.createDraft("create");
        const [attachment] = await manager.addFiles(createDraft.id, [source]);
        await manager.commitDraft(createDraft.id, quotationId, "create");

        const editDraft = manager.createDraft("edit", quotationId);
        await manager.rename(editDraft.id, attachment!.id, "renamed");
        database!.exec(`
            CREATE TRIGGER reject_attachment_rename
            BEFORE UPDATE ON quotation_attachments
            BEGIN
                SELECT RAISE(FAIL, 'simulated database failure');
            END;
        `);

        await expect(manager.commitDraft(editDraft.id, quotationId, "edit"))
            .rejects.toThrow("simulated database failure");

        await expect(readFile(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            "original.pdf",
        ), "utf8")).resolves.toBe("original contents");
        await expect(stat(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            "renamed.pdf",
        ))).rejects.toMatchObject({ code: "ENOENT" });

        database!.exec("DROP TRIGGER reject_attachment_rename");
        await manager.commitDraft(editDraft.id, quotationId, "edit");
        await expect(readFile(path.join(
            manager.attachmentRoot,
            "quotations",
            String(quotationId),
            "renamed.pdf",
        ), "utf8")).resolves.toBe("original contents");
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
        const finalPath = path.join(quotationDirectory, staged!.display_name);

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
        const movedPath = path.join(quotationDirectory, staged[0]!.display_name);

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
            staged!.display_name,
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
