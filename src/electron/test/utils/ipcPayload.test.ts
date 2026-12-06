import { validateIpcPayload } from "../../utils/ipcPayload.js";

describe("validateIpcPayload", () => {
    it("accepts channels without a payload only when none is provided", () => {
        expect(() => validateIpcPayload("window:close", undefined)).not.toThrow();
        expect(() => validateIpcPayload("window:close", {})).toThrow("Invalid IPC payload");
    });

    it("accepts positive safe integer identifiers", () => {
        expect(() => validateIpcPayload("quotation:getFull", 1)).not.toThrow();
        expect(() => validateIpcPayload("quotation:getFull", -1)).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("quotation:getFull", Number.MAX_SAFE_INTEGER + 1))
            .toThrow("Invalid IPC payload");
    });

    it("accepts object filters but rejects arrays and primitives", () => {
        expect(() => validateIpcPayload("quotation:getSummaryPage", { page: 1 })).not.toThrow();
        expect(() => validateIpcPayload("quotation:getSummaryPage", [])).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("quotation:getSummaryPage", "1"))
            .toThrow("Invalid IPC payload");
    });

    it("allows optional search filters but rejects non-record objects", () => {
        expect(() => validateIpcPayload("quotation:getAllSummary", undefined)).not.toThrow();
        expect(() => validateIpcPayload("quotation:getAllSummary", "query")).not.toThrow();
        expect(() => validateIpcPayload("quotation:getAllSummary", [])).toThrow("Invalid IPC payload");
    });

    it("validates temporary transfer passwords at the IPC boundary", () => {
        expect(() => validateIpcPayload("data:exportTransfer", {
            password: "temporary password",
        })).not.toThrow();
        expect(() => validateIpcPayload("data:importTransfer", {
            password: "too short",
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("data:importTransfer", {
            password: "x".repeat(1025),
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("data:importTransfer", [])).toThrow("Invalid IPC payload");
    });

    it("validates attachment draft and copy payloads", () => {
        const draftId = "9c2c6e6a-5e1b-4ace-bdb1-f25ac0f4e3b2";
        expect(() => validateIpcPayload("attachment:createDraft", { mode: "create" })).not.toThrow();
        expect(() => validateIpcPayload("attachment:createDraft", {
            mode: "edit",
            quotationId: 2,
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:createDraft", {
            mode: "edit",
            quotationId: -1,
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:addFiles", {
            draftId,
            filePaths: ["/tmp/example.pdf"],
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:addFiles", {
            draftId,
            filePaths: ["/tmp/example.pdf"],
            replaceExisting: true,
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:addFiles", {
            draftId,
            filePaths: ["/tmp/example.pdf"],
            replaceExisting: "yes",
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:addFiles", {
            draftId: "../../outside",
            filePaths: ["/tmp/example.pdf"],
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:commitDraft", {
            draftId,
            quotationId: 7,
            mode: "edit",
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:commitDraft", {
            draftId,
            quotationId: 7,
            mode: "other",
        })).toThrow("Invalid IPC payload");
    });

    it("validates attachment reorder payloads", () => {
        const draftId = "9c2c6e6a-5e1b-4ace-bdb1-f25ac0f4e3b2";
        const firstAttachmentId = "a3b2c1d0-5e1b-4ace-bdb1-f25ac0f4e3b2";
        const secondAttachmentId = "b3b2c1d0-5e1b-4ace-bdb1-f25ac0f4e3b2";

        expect(() => validateIpcPayload("attachment:reorder", {
            draftId,
            attachmentIds: [firstAttachmentId, secondAttachmentId],
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:reorder", {
            draftId: "../../outside",
            attachmentIds: [firstAttachmentId],
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:reorder", {
            draftId,
            attachmentIds: [firstAttachmentId, "not-a-uuid"],
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:reorder", {
            draftId,
            attachmentIds: [firstAttachmentId, firstAttachmentId],
        })).toThrow("Invalid IPC payload");
    });

    it("validates the draft identifier used to export attachments", () => {
        expect(() => validateIpcPayload(
            "attachment:export",
            "9c2c6e6a-5e1b-4ace-bdb1-f25ac0f4e3b2",
        )).not.toThrow();
        expect(() => validateIpcPayload("attachment:export", "../../outside"))
            .toThrow("Invalid IPC payload");
    });

    it("validates attachment open requests", () => {
        const draftId = "9c2c6e6a-5e1b-4ace-bdb1-f25ac0f4e3b2";
        const attachmentId = "a3b2c1d0-5e1b-4ace-bdb1-f25ac0f4e3b2";

        expect(() => validateIpcPayload("attachment:open", {
            draftId,
            attachmentId,
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:open", {
            draftId,
            attachmentId: "../../outside",
        })).toThrow("Invalid IPC payload");
    });

    it("validates attachment show-in-folder requests", () => {
        const draftId = "9c2c6e6a-5e1b-4ace-bdb1-f25ac0f4e3b2";
        const attachmentId = "a3b2c1d0-5e1b-4ace-bdb1-f25ac0f4e3b2";

        expect(() => validateIpcPayload("attachment:showInFolder", {
            draftId,
            attachmentId,
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:showInFolder", {
            draftId: "../../outside",
            attachmentId,
        })).toThrow("Invalid IPC payload");
    });
});