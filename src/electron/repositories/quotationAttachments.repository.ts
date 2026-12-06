import type { Database } from "better-sqlite3";

type AttachmentDraftRow = {
    id: string;
    mode: QuotationAttachmentDraftMode;
    quotation_id: number | null;
    target_quotation_id: number | null;
};

type AttachmentRow = Omit<QuotationAttachment, "availability">;

type StagedAttachmentRow = Omit<
    QuotationAttachmentDraftItem,
    "availability" | "staged" | "removed" | "created_at"
> & {
    draft_id: string;
    created_at: string;
};

type DraftChangeRow = {
    attachment_id: string;
    display_name: string | null;
    is_removed: number;
    position: number | null;
};

type NewStagedAttachment = Omit<
    StagedAttachmentRow,
    "draft_id" | "created_at"
>;

const quotationAttachmentsRepository = (db: Database) => ({
    quotationExists: (quotationId: number) =>
        Boolean(db.prepare("SELECT 1 FROM quotations WHERE id = ?").get(quotationId)),

    createDraft: (id: string, mode: QuotationAttachmentDraftMode, quotationId?: number) => {
        db.prepare(`
            INSERT INTO attachment_drafts (id, mode, quotation_id)
            VALUES (?, ?, ?)
        `).run(id, mode, quotationId ?? null);
    },

    getDraft: (id: string): AttachmentDraftRow | undefined =>
        db.prepare(`
            SELECT id, mode, quotation_id, target_quotation_id
            FROM attachment_drafts
            WHERE id = ?
        `).get(id) as AttachmentDraftRow | undefined,

    draftExists: (id: string) =>
        Boolean(db.prepare("SELECT 1 FROM attachment_drafts WHERE id = ?").get(id)),

    getAttachmentsByQuotationId: (quotationId: number): AttachmentRow[] =>
        db.prepare(`
            SELECT
                id,
                quotation_id,
                storage_name,
                original_name,
                display_name,
                mime_type,
                size_bytes,
                position,
                datetime(created_at, 'localtime') AS created_at
            FROM quotation_attachments
            WHERE quotation_id = ?
            ORDER BY position ASC, id ASC
        `).all(quotationId) as AttachmentRow[],

    getAttachmentById: (id: string): AttachmentRow | undefined =>
        db.prepare(`
            SELECT
                id,
                quotation_id,
                storage_name,
                original_name,
                display_name,
                mime_type,
                size_bytes,
                position,
                datetime(created_at, 'localtime') AS created_at
            FROM quotation_attachments
            WHERE id = ?
        `).get(id) as AttachmentRow | undefined,

    getStagedByDraftId: (draftId: string): StagedAttachmentRow[] =>
        db.prepare(`
            SELECT
                id,
                draft_id,
                storage_name,
                original_name,
                display_name,
                mime_type,
                size_bytes,
                position,
                datetime(created_at, 'localtime') AS created_at
            FROM staged_quotation_attachments
            WHERE draft_id = ?
            ORDER BY position ASC, id ASC
        `).all(draftId) as StagedAttachmentRow[],

    getNextDraftPosition: (draftId: string): number =>
        (db.prepare(`
            SELECT COALESCE(MAX(position), -1) + 1 AS next_position
            FROM (
                SELECT attachment.position
                FROM quotation_attachments AS attachment
                JOIN attachment_drafts AS draft ON draft.quotation_id = attachment.quotation_id
                WHERE draft.id = ?
                UNION ALL
                SELECT position
                FROM staged_quotation_attachments
                WHERE draft_id = ?
            )
        `).get(draftId, draftId) as { next_position: number }).next_position,

    createStaged: (draftId: string, attachment: NewStagedAttachment & { position: number }) => {
        db.prepare(`
            INSERT INTO staged_quotation_attachments (
                id, draft_id, storage_name, original_name, display_name, mime_type, size_bytes, position
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            attachment.id,
            draftId,
            attachment.storage_name,
            attachment.original_name,
            attachment.display_name,
            attachment.mime_type,
            attachment.size_bytes,
            attachment.position,
        );
    },

    reorderDraft: (draftId: string, attachmentIds: string[]) => {
        const updateStaged = db.prepare(`
            UPDATE staged_quotation_attachments
            SET position = ?
            WHERE draft_id = ? AND id = ?
        `);
        const updateExisting = db.prepare(`
            INSERT INTO attachment_draft_changes (draft_id, attachment_id, position)
            VALUES (?, ?, ?)
            ON CONFLICT (draft_id, attachment_id) DO UPDATE SET
                position = excluded.position
        `);
        const update = db.transaction(() => {
            attachmentIds.forEach((attachmentId, position) => {
                const staged = updateStaged.run(position, draftId, attachmentId);
                if (staged.changes > 0) return;

                const existing = db.prepare(`
                    SELECT 1
                    FROM quotation_attachments AS attachment
                    JOIN attachment_drafts AS draft ON draft.quotation_id = attachment.quotation_id
                    WHERE draft.id = ? AND attachment.id = ?
                `).get(draftId, attachmentId);
                if (!existing) throw new Error("O anexo não pertence a este rascunho.");
                updateExisting.run(draftId, attachmentId, position);
            });
        });

        update();
    },

    updateStagedDisplayName: (draftId: string, attachmentId: string, displayName: string) => {
        db.prepare(`
            UPDATE staged_quotation_attachments
            SET display_name = ?
            WHERE id = ? AND draft_id = ?
        `).run(displayName, attachmentId, draftId);
    },

    removeStaged: (draftId: string, attachmentId: string): boolean =>
        db.prepare(`
            DELETE FROM staged_quotation_attachments
            WHERE draft_id = ? AND id = ?
        `).run(draftId, attachmentId).changes > 0,

    getDraftChanges: (draftId: string): DraftChangeRow[] =>
        db.prepare(`
            SELECT attachment_id, display_name, is_removed, position
            FROM attachment_draft_changes
            WHERE draft_id = ?
        `).all(draftId) as DraftChangeRow[],

    getDraftIdsByQuotationId: (quotationId: number): string[] =>
        db.prepare(`
            SELECT id FROM attachment_drafts
            WHERE quotation_id = ? OR target_quotation_id = ?
        `).pluck().all(quotationId, quotationId) as string[],

    getPendingDrafts: (): AttachmentDraftRow[] =>
        db.prepare(`
            SELECT id, mode, quotation_id, target_quotation_id
            FROM attachment_drafts
            WHERE target_quotation_id IS NOT NULL
        `).all() as AttachmentDraftRow[],

    markDraftTarget: (draftId: string, quotationId: number) => {
        const result = db.prepare(`
            UPDATE attachment_drafts
            SET target_quotation_id = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND (target_quotation_id IS NULL OR target_quotation_id = ?)
        `).run(quotationId, draftId, quotationId);
        if (result.changes !== 1) {
            throw new Error("O rascunho já está associado a outro orçamento ou não existe.");
        }
    },

    clearDraftTarget: (draftId: string, quotationId: number) => {
        db.prepare(`
            UPDATE attachment_drafts
            SET target_quotation_id = NULL, updated_at = CURRENT_TIMESTAMP
            WHERE id = ? AND target_quotation_id = ?
        `).run(draftId, quotationId);
    },

    getStorageNamesByQuotationId: (quotationId: number): string[] =>
        db.prepare(`
            SELECT storage_name FROM quotation_attachments
            WHERE quotation_id = ?
        `).pluck().all(quotationId) as string[],

    getStagedStorageNamesByDraftId: (draftId: string): string[] =>
        db.prepare(`
            SELECT storage_name FROM staged_quotation_attachments
            WHERE draft_id = ?
        `).pluck().all(draftId) as string[],

    getPendingStorageNamesByQuotationId: (quotationId: number): string[] =>
        db.prepare(`
            SELECT staged.display_name
            FROM staged_quotation_attachments AS staged
            JOIN attachment_drafts AS draft ON draft.id = staged.draft_id
            WHERE draft.target_quotation_id = ?
            UNION
            SELECT change.display_name
            FROM attachment_draft_changes AS change
            JOIN attachment_drafts AS draft ON draft.id = change.draft_id
            WHERE draft.target_quotation_id = ?
                AND change.is_removed = 0
                AND change.display_name IS NOT NULL
        `).pluck().all(quotationId, quotationId) as string[],

    setDraftChange: (
        draftId: string,
        attachmentId: string,
        change: { displayName?: string; isRemoved: boolean; position?: number },
    ) => {
        if (
            change.displayName === undefined
            && !change.isRemoved
            && change.position === undefined
        ) {
            db.prepare(`
                DELETE FROM attachment_draft_changes
                WHERE draft_id = ? AND attachment_id = ? AND position IS NULL
            `).run(draftId, attachmentId);
            return;
        }

        db.prepare(`
            INSERT INTO attachment_draft_changes (
                draft_id, attachment_id, display_name, is_removed, position
            )
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT (draft_id, attachment_id) DO UPDATE SET
                display_name = COALESCE(excluded.display_name, attachment_draft_changes.display_name),
                is_removed = excluded.is_removed,
                position = COALESCE(excluded.position, attachment_draft_changes.position)
        `).run(
            draftId,
            attachmentId,
            change.displayName ?? null,
            Number(change.isRemoved),
            change.position ?? null,
        );
    },

    commitDraft: (draftId: string, quotationId: number) => {
        const commit = db.transaction(() => {
            const draft = db.prepare(`
                SELECT id, mode, quotation_id, target_quotation_id
                FROM attachment_drafts
                WHERE id = ?
            `).get(draftId) as AttachmentDraftRow | undefined;

            if (!draft) throw new Error("O rascunho dos anexos não existe mais.");
            if (draft.mode === "edit" && draft.quotation_id !== quotationId) {
                throw new Error("O rascunho pertence a outro orçamento.");
            }
            if (
                draft.target_quotation_id !== null
                && draft.target_quotation_id !== quotationId
            ) {
                throw new Error("O rascunho já está vinculado a outro orçamento.");
            }

            const staged = db.prepare(`
                SELECT
                    id, storage_name, original_name, display_name, mime_type, size_bytes, position
                FROM staged_quotation_attachments
                WHERE draft_id = ?
            `).all(draftId) as NewStagedAttachment[];

            const changes = db.prepare(`
                SELECT attachment_id, display_name, is_removed, position
                FROM attachment_draft_changes
                WHERE draft_id = ?
            `).all(draftId) as DraftChangeRow[];

            for (const change of changes) {
                if (!change.is_removed) continue;

                db.prepare(`
                    DELETE FROM quotation_attachments
                    WHERE id = ? AND quotation_id = ?
                `).run(change.attachment_id, quotationId);
            }

            const insertAttachment = db.prepare(`
                INSERT INTO quotation_attachments (
                    id, quotation_id, storage_name, original_name, display_name, mime_type, size_bytes, position
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `);

            for (const attachment of staged) {
                insertAttachment.run(
                    attachment.id,
                    quotationId,
                    attachment.display_name,
                    attachment.original_name,
                    attachment.display_name,
                    attachment.mime_type,
                    attachment.size_bytes,
                    attachment.position,
                );
            }

            for (const change of changes) {
                if (change.display_name !== null || change.position !== null) {
                    db.prepare(`
                        UPDATE quotation_attachments
                        SET storage_name = COALESCE(?, storage_name),
                            display_name = COALESCE(?, display_name),
                            position = COALESCE(?, position)
                        WHERE id = ? AND quotation_id = ?
                    `).run(
                        change.display_name,
                        change.display_name,
                        change.position,
                        change.attachment_id,
                        quotationId,
                    );
                }
            }

            const orderedIds = db.prepare(`
                SELECT id
                FROM quotation_attachments
                WHERE quotation_id = ?
                ORDER BY position ASC, id ASC
            `).pluck().all(quotationId) as string[];
            const updatePosition = db.prepare(`
                UPDATE quotation_attachments
                SET position = ?
                WHERE id = ? AND quotation_id = ?
            `);
            orderedIds.forEach((id, position) =>
                updatePosition.run(position, id, quotationId));

            db.prepare("DELETE FROM attachment_drafts WHERE id = ?").run(draftId);
            return staged;
        });

        return commit();
    },

    deleteDraft: (id: string): boolean =>
        db.prepare("DELETE FROM attachment_drafts WHERE id = ?").run(id).changes > 0,

    removeQuotationAttachments: (quotationId: number) => {
        db.prepare("DELETE FROM quotation_attachments WHERE quotation_id = ?").run(quotationId);
    },
});

export default quotationAttachmentsRepository;
