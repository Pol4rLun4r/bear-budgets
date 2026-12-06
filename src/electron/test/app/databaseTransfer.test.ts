import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
    createDatabaseBackupManager,
    restorePendingDatabaseBackup,
} from "../../app/databaseBackups.js";
import { createDatabaseTransferManager } from "../../app/databaseTransfer.js";
import { createDatabase } from "../../db/connection.js";

describe("database transfer", () => {
    let directory: string;

    beforeEach(async () => {
        directory = await mkdtemp(path.join(os.tmpdir(), "bear-budgets-transfer-test-"));
    });

    afterEach(async () => {
        await rm(directory, { recursive: true, force: true });
    });

    it("exports an encrypted transfer and imports it with the destination's local key", async () => {
        const sourcePath = path.join(directory, "source.db");
        const sourceKey = Buffer.alloc(32, 21);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        sourceDatabase.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Imported reference");
        const quotationId = Number(sourceDatabase.prepare(`
            INSERT INTO quotations (amount, total_value, quotation_freight)
            VALUES (1, 25, 0)
        `).run().lastInsertRowid);
        const sourceAttachmentsDirectory = path.join(directory, "source-data", "attachments");
        const attachmentStorageName = "Relatório final.pdf";
        const attachmentContents = "un-encrypted attachment bytes";
        await mkdir(path.join(sourceAttachmentsDirectory, "quotations", String(quotationId)), {
            recursive: true,
        });
        await writeFile(
            path.join(sourceAttachmentsDirectory, "quotations", String(quotationId), attachmentStorageName),
            attachmentContents,
        );
        sourceDatabase.prepare(`
            INSERT INTO quotation_attachments (
                id, quotation_id, storage_name, original_name, display_name, size_bytes, position
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
            "22222222-2222-4222-8222-222222222222",
            quotationId,
            attachmentStorageName,
            "source.pdf",
            "source.pdf",
            Buffer.byteLength(attachmentContents),
            1,
        );
        sourceDatabase.prepare(`
            INSERT INTO quotation_attachments (
                id, quotation_id, storage_name, original_name, display_name, size_bytes, position
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
            "33333333-3333-4333-8333-333333333333",
            quotationId,
            "44444444-4444-4444-8444-444444444444.txt",
            "missing.txt",
            "missing.txt",
            15,
            0,
        );
        const transferPath = path.join(directory, "budgets.bbtransfer");
        const password = "temporary migration password";
        const sourceTransfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "source-backups"),
            attachmentsDirectory: sourceAttachmentsDirectory,
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });

        await sourceTransfer.exportTransfer(transferPath, password);
        const transferContents = await readFile(transferPath);
        expect(transferContents.subarray(0, 8).toString()).toBe("BBTRANS2");
        expect(transferContents.includes(Buffer.from(attachmentContents))).toBe(true);
        expect(sourceDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Imported reference");
        sourceDatabase.close();

        const targetPath = path.join(directory, "target.db");
        const targetKey = Buffer.alloc(32, 22);
        const targetDatabase = createDatabase(targetPath, targetKey);
        targetDatabase.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Existing target reference");
        const targetAttachmentsDirectory = path.join(directory, "target-data", "attachments");
        const targetAttachmentPath = path.join(targetAttachmentsDirectory, "local-only.txt");
        await mkdir(targetAttachmentsDirectory, { recursive: true });
        await writeFile(targetAttachmentPath, "Keep in target backup");
        const backupDirectory = path.join(directory, "target-backups");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const backupManager = createDatabaseBackupManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory: targetAttachmentsDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        });
        const targetTransfer = createDatabaseTransferManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory: targetAttachmentsDirectory,
            encryptionKey: targetKey,
            prepareRestore: backupManager.prepareRestore,
        });

        const corruptedTransfer = Buffer.from(transferContents);
        const databaseSize = Number(corruptedTransfer.readBigUInt64BE(24));
        const manifestOffset = 32 + databaseSize;
        const manifestLength = corruptedTransfer.readUInt32BE(manifestOffset);
        const firstAttachmentOffset = manifestOffset + 4 + manifestLength;
        corruptedTransfer[firstAttachmentOffset] =
            corruptedTransfer[firstAttachmentOffset]! ^ 0xff;
        const corruptedTransferPath = path.join(directory, "corrupted.bbtransfer");
        await writeFile(corruptedTransferPath, corruptedTransfer);
        await expect(targetTransfer.prepareTransferImport(corruptedTransferPath, password))
            .rejects.toThrow("Confira a senha");
        expect(await readdir(backupDirectory)).toEqual([]);

        await targetTransfer.prepareTransferImport(transferPath, password);
        targetDatabase.close();

        await expect(restorePendingDatabaseBackup({
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory: targetAttachmentsDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        })).resolves.toBe(true);

        const restoredDatabase = createDatabase(targetPath, targetKey);
        expect(restoredDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().all()).toEqual(["Imported reference"]);
        expect(restoredDatabase.prepare(
            "SELECT original_name FROM quotation_attachments ORDER BY original_name",
        ).pluck().all()).toEqual(["missing.txt", "source.pdf"]);
        expect(restoredDatabase.prepare(`
            SELECT original_name, position
            FROM quotation_attachments
            ORDER BY position
        `).all()).toEqual([
            { original_name: "missing.txt", position: 0 },
            { original_name: "source.pdf", position: 1 },
        ]);
        restoredDatabase.close();
        await expect(readFile(path.join(
            targetAttachmentsDirectory,
            "quotations",
            String(quotationId),
            attachmentStorageName,
        ), "utf8")).resolves.toBe(attachmentContents);
        await expect(readFile(targetAttachmentPath)).rejects.toMatchObject({ code: "ENOENT" });

        const backupFiles = await readdir(backupDirectory);
        expect(backupFiles.filter((file) => file.endsWith(".db"))).toHaveLength(2);
        const sidecarContents = await Promise.all(
            backupFiles
                .filter((file) => file.endsWith(".attachments"))
                .map((file) => readdir(path.join(backupDirectory, file))),
        );
        expect(sidecarContents).toHaveLength(2);
        expect(sidecarContents).toContainEqual(["local-only.txt"]);
    }, 30_000);

    it("imports legacy transfers without attachment payloads", async () => {
        const sourcePath = path.join(directory, "legacy-source.db");
        const sourceKey = Buffer.alloc(32, 61);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        const modernTransferPath = path.join(directory, "modern.bbtransfer");
        const password = "legacy transfer password";
        const sourceTransfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "legacy-source-backups"),
            attachmentsDirectory: path.join(directory, "legacy-source-data", "attachments"),
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });
        await sourceTransfer.exportTransfer(modernTransferPath, password);
        const modernTransfer = await readFile(modernTransferPath);
        const databaseSize = Number(modernTransfer.readBigUInt64BE(24));
        const legacyTransferPath = path.join(directory, "legacy.bbtransfer");
        await writeFile(legacyTransferPath, Buffer.concat([
            Buffer.from("BBTRANS1"),
            modernTransfer.subarray(8, 24),
            modernTransfer.subarray(32, 32 + databaseSize),
        ]));
        sourceDatabase.close();

        const targetPath = path.join(directory, "legacy-target.db");
        const targetKey = Buffer.alloc(32, 62);
        const targetDatabase = createDatabase(targetPath, targetKey);
        const attachmentsDirectory = path.join(directory, "legacy-target-data", "attachments");
        await mkdir(attachmentsDirectory, { recursive: true });
        const existingAttachment = path.join(attachmentsDirectory, "old-file.txt");
        await writeFile(existingAttachment, "destination file");
        const backupDirectory = path.join(directory, "legacy-target-backups");
        const restoreRequestPath = path.join(directory, "legacy-restore-request.json");
        const backupManager = createDatabaseBackupManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        });
        const targetTransfer = createDatabaseTransferManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory,
            encryptionKey: targetKey,
            prepareRestore: backupManager.prepareRestore,
        });

        await targetTransfer.prepareTransferImport(legacyTransferPath, password);
        targetDatabase.close();
        await expect(restorePendingDatabaseBackup({
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        })).resolves.toBe(true);

        await expect(readFile(existingAttachment)).rejects.toMatchObject({ code: "ENOENT" });
        expect((await readdir(backupDirectory)).filter((file) => file.endsWith(".attachments")))
            .toHaveLength(2);
    }, 30_000);

    it("rejects a wrong password without changing the existing database", async () => {
        const sourcePath = path.join(directory, "source.db");
        const sourceKey = Buffer.alloc(32, 31);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        const transferPath = path.join(directory, "budgets.bbtransfer");
        const sourceTransfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "source-backups"),
            attachmentsDirectory: path.join(directory, "source-data", "attachments"),
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });
        await sourceTransfer.exportTransfer(transferPath, "valid transfer password");
        sourceDatabase.close();

        const targetPath = path.join(directory, "target.db");
        const targetKey = Buffer.alloc(32, 32);
        const targetDatabase = createDatabase(targetPath, targetKey);
        targetDatabase.prepare("INSERT INTO item_references (description) VALUES (?)")
            .run("Keep this reference");
        const restoreRequestPath = path.join(directory, "restore-request.json");
        const backupDirectory = path.join(directory, "target-backups");
        const backupManager = createDatabaseBackupManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            restoreRequestPath,
            encryptionKey: targetKey,
        });
        const targetTransfer = createDatabaseTransferManager({
            database: targetDatabase,
            databasePath: targetPath,
            backupDirectory,
            attachmentsDirectory: path.join(directory, "target-data", "attachments"),
            encryptionKey: targetKey,
            prepareRestore: backupManager.prepareRestore,
        });

        await expect(targetTransfer.prepareTransferImport(
            transferPath,
            "incorrect transfer password",
        )).rejects.toThrow("Confira a senha");
        expect(targetDatabase.prepare(
            "SELECT description FROM item_references",
        ).pluck().get()).toBe("Keep this reference");
        await expect(readFile(restoreRequestPath)).rejects.toMatchObject({ code: "ENOENT" });
        expect(await readdir(backupDirectory)).toEqual([]);
        targetDatabase.close();
    }, 30_000);

    it("rejects a password shorter than the minimum before exporting", async () => {
        const sourcePath = path.join(directory, "source.db");
        const sourceKey = Buffer.alloc(32, 41);
        const sourceDatabase = createDatabase(sourcePath, sourceKey);
        const transfer = createDatabaseTransferManager({
            database: sourceDatabase,
            databasePath: sourcePath,
            backupDirectory: path.join(directory, "backups"),
            attachmentsDirectory: path.join(directory, "data", "attachments"),
            encryptionKey: sourceKey,
            prepareRestore: async () => {},
        });

        await expect(transfer.exportTransfer(
            path.join(directory, "transfer.bbtransfer"),
            "too short",
        )).rejects.toThrow("12 a 1024 caracteres");
        sourceDatabase.close();
    });

    it("disables transfer operations when configured", async () => {
        const databasePath = path.join(directory, "disabled.db");
        const database = createDatabase(databasePath, Buffer.alloc(32, 51));
        const transfer = createDatabaseTransferManager({
            database,
            databasePath,
            backupDirectory: path.join(directory, "backups"),
            attachmentsDirectory: path.join(directory, "attachments"),
            encryptionKey: Buffer.alloc(32, 51),
            prepareRestore: async () => {},
            enabled: false,
        });

        expect(transfer.enabled).toBe(false);
        await expect(transfer.exportTransfer(
            path.join(directory, "transfer.bbtransfer"),
            "valid transfer password",
        )).rejects.toThrow("não está disponível");
        await expect(transfer.prepareTransferImport(
            path.join(directory, "transfer.bbtransfer"),
            "valid transfer password",
        )).rejects.toThrow("não está disponível");
        database.close();
    });

});
