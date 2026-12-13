import { validateIpcPayload } from "../../utils/ipcPayload.js";

describe("validateIpcPayload", () => {
    it("validates clipboard write payloads", () => {
        expect(() => validateIpcPayload("clipboard:write", { text: "Pedido de venda" }))
            .not.toThrow();
        expect(() => validateIpcPayload("clipboard:write", {
            text: "Informações do pedido",
            html: "<p>Informações do pedido</p>",
        })).not.toThrow();
        expect(() => validateIpcPayload("clipboard:write", { text: 42 }))
            .toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("clipboard:write", {
            text: "text",
            unexpected: true,
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("clipboard:write", {
            text: "x".repeat(1_000_001),
        })).toThrow("Invalid IPC payload");
    });

    it("accepts channels without a payload only when none is provided", () => {
        expect(() => validateIpcPayload("window:close", undefined)).not.toThrow();
        expect(() => validateIpcPayload("quotation:getNextId", undefined)).not.toThrow();
        expect(() => validateIpcPayload("quotation:getNextId", {})).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("window:close", {})).toThrow("Invalid IPC payload");
    });

    it("validates supplier channels and supplier IDs", () => {
        expect(() => validateIpcPayload("supplier:getAll", undefined)).not.toThrow();
        expect(() => validateIpcPayload("supplier:getById", 7)).not.toThrow();
        expect(() => validateIpcPayload("supplier:search", "Horizonte")).not.toThrow();
        expect(() => validateIpcPayload("supplier:create", {
            name: "Fornecedor Horizonte",
            notes: "Observação",
            fields: [{ name: "E-mail", value: "compras@horizonte.com" }],
        })).not.toThrow();
        expect(() => validateIpcPayload("supplier:update", {
            id: 7,
            name: "Fornecedor Horizonte",
            notes: null,
            fields: [],
        })).not.toThrow();
        expect(() => validateIpcPayload("supplier:delete", {
            id: 7,
            expectedOrderCount: 0,
        })).not.toThrow();
        expect(() => validateIpcPayload("supplier:getAll", {}))
            .toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("order:create", {
            description: "Pedido teste",
            supplier: "Fornecedor Horizonte",
            supplier_id: 7,
            attachments: [],
        })).not.toThrow();
        expect(() => validateIpcPayload("order:create", {
            description: "Pedido teste",
            supplier: "Fornecedor inexistente",
            supplier_id: null,
            attachments: [],
        })).not.toThrow();
        expect(() => validateIpcPayload("order:create", {
            description: "Pedido teste",
            supplier_id: -1,
            attachments: [],
        })).toThrow("Invalid IPC payload");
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
            password: "valid password",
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

    it("validates binary images pasted into attachment drafts", () => {
        const draftId = "9c2c6e6a-5e1b-4ace-bdb1-f25ac0f4e3b2";
        const images = [{
            mimeType: "image/png",
            data: new Uint8Array([1, 2, 3]),
        }];

        expect(() => validateIpcPayload("attachment:addClipboardImages", {
            draftId,
            images,
        })).not.toThrow();
        expect(() => validateIpcPayload("orderAttachment:addClipboardImages", {
            draftId,
            images,
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:pasteClipboardImage", {
            draftId,
        })).not.toThrow();
        expect(() => validateIpcPayload("orderAttachment:pasteClipboardImage", {
            draftId,
        })).not.toThrow();
        expect(() => validateIpcPayload("attachment:pasteClipboardImage", {
            draftId: "../../outside",
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:addClipboardImages", {
            draftId: "../../outside",
            images,
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:addClipboardImages", {
            draftId,
            images: [{ mimeType: "text/plain", data: new Uint8Array([1]) }],
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("attachment:addClipboardImages", {
            draftId,
            images: [{ mimeType: "image/png", data: [1, 2, 3] }],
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

    it("validates paginated order list payloads", () => {
        const searchFields: OrderSearchField[] = ["number"];

        expect(() => validateIpcPayload("order:listPage", {
            query: "",
            searchFields,
            statusId: null,
            page: 1,
            finalized: false,
            deliverySort: "nearest",
        })).not.toThrow();
        expect(() => validateIpcPayload("order:listPage", {
            query: "",
            searchFields,
            page: 1,
            finalized: false,
            deliverySort: "invalid",
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("order:listPage", {
            query: "",
            searchFields,
            statusId: null,
            page: 0,
            finalized: false,
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("order:listStatusPage", {
            query: "marca",
            searchFields,
            statusId: "requested",
            page: 1,
        })).not.toThrow();
        expect(() => validateIpcPayload("order:listStatusPage", {
            query: "marca",
            searchFields: ["invalid" as OrderSearchField],
            statusId: "requested",
            page: 1,
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("order:listStatusPage", {
            query: "marca",
            searchFields: ["brand", "supplier"],
            statusId: "requested",
            page: 1,
        })).not.toThrow();
        expect(() => validateIpcPayload("order:listCalendarRange", {
            query: "",
            searchFields,
            startDate: "2026-12-01",
            endDate: "2027-01-11",
            finalized: false,
            statusId: null,
        })).not.toThrow();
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

    it("validates custom payment condition payloads", () => {
        expect(() => validateIpcPayload("paymentConditions:get", undefined)).not.toThrow();
        expect(() => validateIpcPayload("paymentConditions:get", "unexpected"))
            .toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("paymentConditions:add", "Pagamento em 30 dias"))
            .not.toThrow();
        expect(() => validateIpcPayload("paymentConditions:add", {}))
            .toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("paymentConditions:remove", "Pagamento em 30 dias"))
            .not.toThrow();
    });

    it("validates order email settings payloads", () => {
        expect(() => validateIpcPayload("orderEmailSettings:get", undefined)).not.toThrow();
        expect(() => validateIpcPayload("orderEmailSettings:update", {
            subject: "Pedido de venda",
            subject_suffix: "description",
            introduction: "",
            include_attachments: true,
        })).not.toThrow();
        expect(() => validateIpcPayload("orderEmailSettings:update", {
            subject: "Pedido de venda",
            subject_suffix: "invalid",
            introduction: "",
            include_attachments: true,
        })).toThrow("Invalid IPC payload");
        expect(() => validateIpcPayload("orderEmailSettings:update", {
            subject: "Pedido de venda",
            subject_suffix: "description",
            introduction: "",
            include_attachments: true,
            extra: true,
        })).toThrow("Invalid IPC payload");
    });
});