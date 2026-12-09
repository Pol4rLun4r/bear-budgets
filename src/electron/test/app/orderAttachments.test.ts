/// <reference types="vitest/globals" />

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { createOrderAttachmentManager } from "../../app/orderAttachments.js";
import { createDatabase } from "../../db/connection.js";
import { createServices } from "../../services/index.js";
import { success } from "../../utils/handleSuccess.js";

describe("order attachment manager", () => {
    let directory: string;
    let database: ReturnType<typeof createDatabase> | undefined;
    let manager: ReturnType<typeof createOrderAttachmentManager>;
    let order: Order;
    let quotationId: number;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-order-attachments-test-"));
        database = createDatabase(":memory:");
        manager = createOrderAttachmentManager(database, directory);

        const quotation = database.prepare(`
            INSERT INTO quotations (amount, total_value, quotation_freight)
            VALUES (1, 25, 0)
        `).run();
        quotationId = Number(quotation.lastInsertRowid);

        const created = createServices(database).order.create({
            description: "Pedido vinculado ao orçamento",
            linked_quotation_id: quotationId,
            attachments: [],
        });
        if (!created.success || !created.data) throw new Error("O pedido de teste não foi criado.");
        order = created.data;
    });

    afterEach(async () => {
        database?.close();
        await rm(directory, { recursive: true, force: true });
    });

    it("stages pasted images on an unsaved order", async () => {
        const draft = await manager.createDraft();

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
            directory,
            "attachments",
            "orders",
            "staging",
            draft.id,
            image!.storage_name,
        ))).resolves.toEqual(Buffer.from([137, 80, 78, 71]));
    });

    it("deletes saved and staged order attachments with the order", async () => {
        const orderDirectory = path.join(directory, "attachments", "orders", String(order.id));
        const draft = await manager.createDraft(order.id);
        const stagingDirectory = path.join(
            directory,
            "attachments",
            "orders",
            "staging",
            draft.id,
        );
        await mkdir(orderDirectory, { recursive: true });
        await mkdir(stagingDirectory, { recursive: true });
        await writeFile(path.join(orderDirectory, "saved.pdf"), "saved attachment");
        await writeFile(path.join(stagingDirectory, "staged.pdf"), "staged attachment");

        const deleted = await manager.deleteOrder(
            order.id,
            () => createServices(database!).order.delete(order.id),
        );

        expect(deleted).toEqual({ success: true, data: true });
        await expect(readFile(path.join(orderDirectory, "saved.pdf"))).rejects.toMatchObject({
            code: "ENOENT",
        });
        await expect(readFile(path.join(stagingDirectory, "staged.pdf"))).rejects.toMatchObject({
            code: "ENOENT",
        });
        expect(database!.prepare(`
            SELECT id FROM order_attachment_drafts WHERE id = ?
        `).get(draft.id)).toBeUndefined();
    });

    it("copies linked quotation files using normal order storage and skips duplicate names", async () => {
        const storageName = "anexo legado.pdf";
        const sourceDirectory = path.join(directory, "attachments", "quotations", String(quotationId));
        await mkdir(sourceDirectory, { recursive: true });
        await writeFile(path.join(sourceDirectory, storageName), "quotation document");
        database!.prepare(`
            INSERT INTO quotation_attachments (
                id, quotation_id, storage_name, original_name, display_name, mime_type,
                size_bytes, position
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            "123e4567-e89b-42d3-a456-426614174001",
            quotationId,
            storageName,
            "original-quote.pdf",
            "Especificação.pdf",
            "application/pdf",
            Buffer.byteLength("quotation document"),
            0,
        );

        const quotationDraft = await manager.createDraft(order.id);
        const draftCopy = await manager.copyQuotationAttachmentsToDraft(quotationDraft.id, quotationId);
        expect(draftCopy).toMatchObject({
            copied: 1,
            skipped: 0,
            items: [{
                original_name: "original-quote.pdf",
                display_name: "Especificação.pdf",
                staged: true,
                availability: "available",
            }],
        });
        const stagedFile = await manager.openDraftAttachment(quotationDraft.id, draftCopy.items[0].id);
        await expect(readFile(stagedFile.path, "utf8")).resolves.toBe("quotation document");
        await manager.discardDraft(quotationDraft.id);

        const copy = () => manager.copyQuotationAttachments(
            order.id,
            quotationId,
            [],
            async (attachments) => success(
                createServices(database!).order.updateAttachments(order.id, attachments),
            ),
        );
        const copied = await copy();

        expect(copied).toMatchObject({
            success: true,
            data: {
                copied: 1,
                skipped: 0,
                attachments: [{
                    original_name: "original-quote.pdf",
                    display_name: "Especificação.pdf",
                    mime_type: "application/pdf",
                    storage_name: "Especificação.pdf",
                }],
            },
        });
        const stored = copied.success ? copied.data.attachments[0] : undefined;
        expect(stored).toBeDefined();
        await expect(readFile(path.join(
            directory,
            "attachments",
            "orders",
            String(order.id),
            "Especificação.pdf",
        ), "utf8")).resolves.toBe("quotation document");

        const exported = await manager.exportToDirectory(order.id, directory);
        expect(exported).toMatchObject({
            directory: path.join(directory, `Pedido ${order.id}`),
            copied: 1,
        });
        await expect(readFile(path.join(exported.directory, "Especificação.pdf"), "utf8"))
            .resolves.toBe("quotation document");

        const exportedAgain = await manager.exportToDirectory(order.id, directory);
        expect(exportedAgain.directory).toBe(path.join(directory, `Pedido ${order.id} (2)`));

        const repeated = await copy();
        expect(repeated).toMatchObject({
            success: true,
            data: { copied: 0, skipped: 1, attachments: [] },
        });

        const draft = await manager.createDraft(order.id);
        const draftItems = await manager.getDraft(draft.id);
        expect(draftItems).toHaveLength(1);
        expect(draftItems[0]).toMatchObject({
            display_name: "Especificação.pdf",
            staged: false,
            removed: false,
            availability: "available",
        });
        const draftFile = await manager.openDraftAttachment(draft.id, draftItems[0].id);
        expect(draftFile.path).toBe(path.join(
            directory,
            "attachments",
            "orders",
            String(order.id),
            "Especificação.pdf",
        ));
        await expect(readFile(draftFile.path, "utf8")).resolves.toBe("quotation document");

        const removed = await manager.removeDraftAttachment(draft.id, draftItems[0].id);
        expect(removed[0]?.removed).toBe(true);
        const restored = await manager.renameDraftAttachment(
            draft.id,
            draftItems[0].id,
            draftItems[0].display_name,
        );
        expect(restored[0]?.removed).toBe(false);
        const stagedExport = await manager.exportDraftToDirectory(draft.id, directory);
        expect(stagedExport.copied).toBe(1);
        await expect(readFile(
            path.join(stagedExport.directory, "Especificação.pdf"),
            "utf8",
        )).resolves.toBe("quotation document");
        const renamed = await manager.renameDraftAttachment(
            draft.id,
            draftItems[0].id,
            "Pedido finalizado.pdf",
        );
        expect(renamed[0]?.display_name).toBe("Pedido finalizado.pdf");
        const committed = await manager.commitDraft(draft.id, order.id, async (attachments) => success(
            createServices(database!).order.updateAttachments(order.id, attachments),
        ));
        expect(committed.success).toBe(true);
        if (!committed.success || !committed.data || typeof committed.data === "string") {
            throw new Error("Os anexos do pedido não foram salvos.");
        }
        expect(committed.data.attachments[0]?.storage_name).toBe("Pedido finalizado.pdf");
        await expect(readFile(path.join(
            directory,
            "attachments",
            "orders",
            String(order.id),
            "Pedido finalizado.pdf",
        ), "utf8")).resolves.toBe("quotation document");
        await expect(readFile(path.join(
            directory,
            "attachments",
            "orders",
            String(order.id),
            "Especificação.pdf",
        ))).rejects.toMatchObject({ code: "ENOENT" });

        const removalDraft = await manager.createDraft(order.id);
        const [savedAttachment] = await manager.getDraft(removalDraft.id);
        const removalPath = path.join(
            directory,
            "attachments",
            "orders",
            String(order.id),
            "Pedido finalizado.pdf",
        );
        expect((await manager.removeDraftAttachment(removalDraft.id, savedAttachment.id))[0]?.removed)
            .toBe(true);
        await expect(readFile(removalPath, "utf8")).resolves.toBe("quotation document");

        const removalResult = await manager.commitDraft(removalDraft.id, order.id, async (attachments) => success(
            createServices(database!).order.updateAttachments(order.id, attachments),
        ));
        expect(removalResult.success).toBe(true);
        await expect(readFile(removalPath)).rejects.toMatchObject({ code: "ENOENT" });
    });

    it("normalizes legacy ID filenames without copying saved files into draft staging", async () => {
        const legacyStorageName = "123e4567-e89b-42d3-a456-426614174099.pdf";
        const orderDirectory = path.join(directory, "attachments", "orders", String(order.id));
        await mkdir(orderDirectory, { recursive: true });
        await writeFile(path.join(orderDirectory, legacyStorageName), "legacy attachment");
        const attachment: OrderAttachment = {
            id: "123e4567-e89b-42d3-a456-426614174098",
            storage_name: legacyStorageName,
            original_name: "original.pdf",
            display_name: "pedido-final.pdf",
            mime_type: "application/pdf",
            size_bytes: Buffer.byteLength("legacy attachment"),
            position: 0,
            created_at: new Date().toISOString(),
            availability: "available",
        };
        database!.prepare("UPDATE orders SET attachments_json = ? WHERE id = ?")
            .run(JSON.stringify([attachment]), order.id);

        const draft = await manager.createDraft(order.id);
        const [draftItem] = await manager.getDraft(draft.id);
        expect(draftItem).toMatchObject({
            storage_name: legacyStorageName,
            staged: false,
            availability: "available",
        });
        const opened = await manager.openDraftAttachment(draft.id, attachment.id);
        expect(opened.path).toBe(path.join(orderDirectory, legacyStorageName));
        await expect(readFile(path.join(
            directory,
            "attachments",
            "orders",
            "staging",
            draft.id,
            legacyStorageName,
        ))).rejects.toMatchObject({ code: "ENOENT" });
        await manager.discardDraft(draft.id);

        await manager.cleanupAbandonedFiles();
        const normalizedOrder = database!.prepare("SELECT attachments_json FROM orders WHERE id = ?")
            .get(order.id) as { attachments_json: string };
        const normalizedAttachments = JSON.parse(normalizedOrder.attachments_json) as OrderAttachment[];
        expect(normalizedAttachments[0]?.storage_name).toBe("pedido-final.pdf");
        await expect(readFile(path.join(orderDirectory, "pedido-final.pdf"), "utf8"))
            .resolves.toBe("legacy attachment");
        await expect(readFile(path.join(orderDirectory, legacyStorageName)))
            .rejects.toMatchObject({ code: "ENOENT" });
    });

    it("stages uploaded files and removes their bytes when the draft item is removed", async () => {
        const source = path.join(directory, "uploaded.txt");
        await writeFile(source, "staged file");
        const draft = await manager.createDraft(order.id);
        const [added] = await manager.addDraftFiles(draft.id, [source]);

        expect(added).toMatchObject({
            display_name: "uploaded.txt",
            staged: true,
            removed: false,
            availability: "available",
        });
        const file = await manager.openDraftAttachment(draft.id, added.id);
        await expect(readFile(file.path, "utf8")).resolves.toBe("staged file");

        expect(await manager.removeDraftAttachment(draft.id, added.id)).toEqual([]);
        await expect(readFile(file.path)).rejects.toMatchObject({ code: "ENOENT" });
        await manager.discardDraft(draft.id);
    });

    it("does not copy files from an unlinked quotation", async () => {
        const otherQuotation = database!.prepare(`
            INSERT INTO quotations (amount, total_value, quotation_freight)
            VALUES (1, 10, 0)
        `).run();

        await expect(manager.copyQuotationAttachments(
            order.id,
            Number(otherQuotation.lastInsertRowid),
            [],
            async (attachments) => success(
                createServices(database!).order.updateAttachments(order.id, attachments),
            ),
        )).rejects.toThrow("não está vinculado");
    });
});
