const NO_PAYLOAD_CHANNELS = new Set<keyof EventRequestMapping>([
    "brand:getAll",
    "supplier:getAll",
    "quotation:getNextId",
    "order:getStatuses",
    "window:minimize",
    "window:maximizeToggle",
    "window:close",
    "update:getState",
    "update:download",
    "update:install",
    "news:getState",
    "news:markRead",
    "settings:get",
    "settings:consumeStartupAfterimage",
    "margins:get",
    "paymentConditions:get",
    "orderEmailSettings:get",
    "quotationStatusAliases:get",
    "promptScripts:get",
    "data:getBackupState",
    "data:createBackup",
]);

const STRING_CHANNELS = new Set<keyof EventRequestMapping>([
    "quotation:getDashboardMetrics",
    "brand:create",
    "supplier:search",
    "margins:remove",
    "paymentConditions:add",
    "paymentConditions:remove",
    "promptScripts:remove",
    "data:restoreBackup",
    "attachment:getDraft",
    "attachment:discardDraft",
    "attachment:export",
    "orderAttachment:getDraft",
    "orderAttachment:discardDraft",
    "orderAttachment:export",
]);

const ID_CHANNELS = new Set<keyof EventRequestMapping>([
    "quotation:getFull",
    "quotation:getByItemValuesId",
    "quotation:duplicate",
    "quotation:delete",
    "item:getReferenceLinks",
    "item:getAllValuesByReferenceId",
    "item:getValuesById",
    "item:getDetailsByReferenceId",
    "item:deleteReference",
    "supplier:getById",
    "attachment:list",
    "order:delete",
    "order:exportAttachments",
]);

const OBJECT_CHANNELS = new Set<keyof EventRequestMapping>([
    "clipboard:write",
    "quotation:create",
    "quotation:getSummaryPage",
    "quotation:update",
    "item:getReferencesPage",
    "item:updateReference",
    "brand:rename",
    "brand:delete",
    "supplier:create",
    "supplier:update",
    "supplier:delete",
    "order:list",
    "order:listPage",
    "order:listStatusPage",
    "order:listCalendarRange",
    "order:saveStatuses",
    "order:create",
    "order:update",
    "order:move",
    "order:copyQuotationAttachments",
    "order:openAttachment",
    "order:showAttachmentInFolder",
    "orderAttachment:createDraft",
    "orderAttachment:addFiles",
    "orderAttachment:addClipboardImages",
    "orderAttachment:pasteClipboardImage",
    "orderAttachment:rename",
    "orderAttachment:remove",
    "orderAttachment:reorder",
    "orderAttachment:copyQuotation",
    "orderAttachment:open",
    "orderAttachment:showInFolder",
    "settings:update",
    "orderEmailSettings:update",
    "margins:add",
    "quotationStatusAliases:set",
    "promptScripts:add",
    "promptScripts:update",
    "attachment:createDraft",
    "attachment:addFiles",
    "attachment:addClipboardImages",
    "attachment:pasteClipboardImage",
    "attachment:rename",
    "attachment:remove",
    "attachment:reorder",
    "attachment:commitDraft",
    "attachment:open",
    "attachment:showInFolder",
]);

const OPTIONAL_FILTER_CHANNELS = new Set<keyof EventRequestMapping>([
    "quotation:getAllSummary",
    "item:searchDescription",
    "item:findItemReferences",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

const isTransferPasswordPayload = (value: unknown): value is { password: string } =>
    isRecord(value) &&
    typeof value.password === "string" &&
    value.password.length >= 12 &&
    value.password.length <= 1024;

const isOrderEmailSettingsPayload = (value: Record<string, unknown>) =>
    typeof value.subject === "string"
    && value.subject.length <= 255
    && (
        value.subject_suffix === "description"
        || value.subject_suffix === "externalReference"
        || value.subject_suffix === "orderNumber"
    )
    && typeof value.introduction === "string"
    && value.introduction.length <= 10_000
    && typeof value.include_attachments === "boolean"
    && (value.include_external_reference === undefined || typeof value.include_external_reference === "boolean")
    && (value.include_notes === undefined || typeof value.include_notes === "boolean")
    && (value.include_supplier_note === undefined || typeof value.include_supplier_note === "boolean")
    && Object.keys(value).every((key) =>
        ["subject", "subject_suffix", "introduction", "include_attachments", "include_external_reference", "include_notes", "include_supplier_note"].includes(key));

const isClipboardWritePayload = (value: Record<string, unknown>) =>
    typeof value.text === "string"
    && value.text.length <= 1_000_000
    && (value.html === undefined || (
        typeof value.html === "string"
        && value.html.length <= 2_000_000
    ))
    && Object.keys(value).every((key) => ["text", "html"].includes(key));

const isUuid = (value: unknown): value is string =>
    typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const isPositiveSafeInteger = (value: unknown): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value > 0;

const isOptionalString = (value: unknown) =>
    value === undefined || value === null || typeof value === "string";

const isOrderAttachmentInput = (value: unknown) =>
    isRecord(value)
    && (value.id === undefined || typeof value.id === "string")
    && typeof value.display_name === "string"
    && value.display_name.length > 0
    && value.display_name.length <= 255
    && (value.original_name === undefined || (
        typeof value.original_name === "string"
        && value.original_name.length > 0
        && value.original_name.length <= 255
    ))
    && (value.mime_type === null || typeof value.mime_type === "string")
    && (value.file_path === undefined || (
        typeof value.file_path === "string" && value.file_path.length > 0
    ));

const isOrderFieldsPayload = (value: Record<string, unknown>) =>
    typeof value.description === "string"
    && (value.status_id === undefined || typeof value.status_id === "string")
    && isOptionalString(value.external_reference)
    && isOptionalString(value.brand)
    && isOptionalString(value.margin)
    && isOptionalString(value.margin_note)
    && isOptionalString(value.supplier)
    && (value.supplier_id === undefined || value.supplier_id === null || isPositiveSafeInteger(value.supplier_id))
    && isOptionalString(value.supplier_note)
    && isOptionalString(value.carrier)
    && (value.freight_type === undefined || value.freight_type === null
        || value.freight_type === "FOB" || value.freight_type === "CIF")
    && isOptionalString(value.freight_note)
    && isOptionalString(value.payment_condition)
    && isOptionalString(value.attention)
    && isOptionalString(value.notes)
    && isOptionalString(value.request_date)
    && (value.deadline_days === undefined || value.deadline_days === null || (
        typeof value.deadline_days === "number" && Number.isSafeInteger(value.deadline_days)
    ))
    && (value.linked_quotation_id === undefined || value.linked_quotation_id === null || (
        isPositiveSafeInteger(value.linked_quotation_id)
    ))
    && Array.isArray(value.attachments)
    && value.attachments.length <= 100
    && value.attachments.every(isOrderAttachmentInput);

const isSupplierFieldPayload = (value: unknown) =>
    isRecord(value)
    && typeof value.name === "string"
    && value.name.trim().length > 0
    && value.name.length <= 80
    && typeof value.value === "string"
    && value.value.length <= 10_000;

const isSupplierCreatePayload = (value: Record<string, unknown>) =>
    typeof value.name === "string"
    && value.name.trim().length > 0
    && value.name.length <= 255
    && (value.notes === undefined || value.notes === null || (
        typeof value.notes === "string" && value.notes.length <= 10_000
    ))
    && (value.fields === undefined || (
        Array.isArray(value.fields)
        && value.fields.length <= 100
        && value.fields.every(isSupplierFieldPayload)
    ));

const isSupplierUpdatePayload = (value: Record<string, unknown>) =>
    isPositiveSafeInteger(value.id)
    && isSupplierCreatePayload(value);

const isSupplierDeletePayload = (value: Record<string, unknown>) =>
    isPositiveSafeInteger(value.id)
    && typeof value.expectedOrderCount === "number"
    && Number.isSafeInteger(value.expectedOrderCount)
    && value.expectedOrderCount >= 0;

const isOrderStatusConfiguration = (value: unknown) =>
    isRecord(value)
    && typeof value.defaultStatusId === "string"
    && Array.isArray(value.statuses)
    && value.statuses.length > 0
    && value.statuses.length <= 50
    && value.statuses.every((status) =>
        isRecord(status)
        && typeof status.id === "string"
        && typeof status.name === "string"
        && typeof status.color === "string"
        && typeof status.finalized === "boolean",
    );

const ORDER_SEARCH_FIELDS = new Set<OrderSearchField>([
    "number",
    "description",
    "brand",
    "supplier",
    "notes",
    "external_reference",
]);

const isOrderSearchCriteria = (value: Record<string, unknown>) =>
    (value.query === undefined || (
        typeof value.query === "string" && value.query.length <= 200
    ))
    && Array.isArray(value.searchFields)
    && value.searchFields.length <= ORDER_SEARCH_FIELDS.size
    && value.searchFields.every((field) =>
        typeof field === "string" && ORDER_SEARCH_FIELDS.has(field as OrderSearchField),
    )
    && new Set(value.searchFields).size === value.searchFields.length;

const isClipboardImagesPayload = (value: Record<string, unknown>) => {
    if (
        !isUuid(value.draftId)
        || !Array.isArray(value.images)
        || value.images.length === 0
        || value.images.length > 5
        || !Object.keys(value).every((key) => ["draftId", "images"].includes(key))
    ) return false;

    let totalBytes = 0;
    const validImages = value.images.every((image) => {
        if (
            !isRecord(image)
            || typeof image.mimeType !== "string"
            || !Object.keys(image).every((key) => ["mimeType", "data"].includes(key))
            || !["image/png", "image/jpeg", "image/gif", "image/webp", "image/bmp"]
                .includes(image.mimeType.toLowerCase())
            || !(image.data instanceof Uint8Array)
            || image.data.byteLength === 0
            || image.data.byteLength > 25 * 1024 * 1024
        ) return false;

        totalBytes += image.data.byteLength;
        return totalBytes <= 50 * 1024 * 1024;
    });

    return validImages;
};

const isAttachmentPayload = (channel: keyof EventRequestMapping, value: unknown) => {
    if (!isRecord(value)) return false;

    switch (channel) {
        case "quotation:create":
        case "quotation:update":
            return value.attachmentDraftId === undefined || isUuid(value.attachmentDraftId);
        case "attachment:createDraft":
            return (value.mode === "create" && value.quotationId === undefined)
                || (value.mode === "edit" && isPositiveSafeInteger(value.quotationId));
        case "attachment:addFiles":
            return isUuid(value.draftId)
                && (value.replaceExisting === undefined || typeof value.replaceExisting === "boolean")
                && Array.isArray(value.filePaths)
                && value.filePaths.length > 0
                && value.filePaths.length <= 100
                && value.filePaths.every((filePath) =>
                    typeof filePath === "string" && filePath.length > 0,
                );
        case "attachment:addClipboardImages":
        case "orderAttachment:addClipboardImages":
            return isClipboardImagesPayload(value);
        case "attachment:pasteClipboardImage":
        case "orderAttachment:pasteClipboardImage":
            return isUuid(value.draftId)
                && Object.keys(value).every((key) => key === "draftId");
        case "attachment:rename":
            return isUuid(value.draftId)
                && typeof value.attachmentId === "string"
                && value.attachmentId.length > 0
                && typeof value.baseName === "string"
                && value.baseName.length <= 255;
        case "attachment:remove":
            return isUuid(value.draftId)
                && typeof value.attachmentId === "string"
                && value.attachmentId.length > 0;
        case "attachment:reorder":
            return isUuid(value.draftId)
                && Array.isArray(value.attachmentIds)
                && value.attachmentIds.length <= 10_000
                && value.attachmentIds.every(isUuid)
                && new Set(value.attachmentIds).size === value.attachmentIds.length;
        case "attachment:commitDraft":
            return isUuid(value.draftId)
                && isPositiveSafeInteger(value.quotationId)
                && (value.mode === "create" || value.mode === "edit");
        case "attachment:open":
        case "attachment:showInFolder":
            return isUuid(value.draftId) && isUuid(value.attachmentId);
        case "order:list":
            return (value.query === undefined || typeof value.query === "string")
                && (value.statusId === undefined || value.statusId === null
                    || typeof value.statusId === "string")
                && (value.searchFields === undefined || (
                    Array.isArray(value.searchFields)
                    && value.searchFields.length <= ORDER_SEARCH_FIELDS.size
                    && value.searchFields.every((field) =>
                        typeof field === "string" && ORDER_SEARCH_FIELDS.has(field as OrderSearchField),
                    )
                    && new Set(value.searchFields).size === value.searchFields.length
                ));
        case "order:listPage":
            return isOrderSearchCriteria(value)
                && Number.isSafeInteger(value.page)
                && Number(value.page) >= 1
                && typeof value.finalized === "boolean"
                && (value.deliverySort === undefined
                    || value.deliverySort === "nearest"
                    || value.deliverySort === "farthest")
                && (value.statusId === undefined || value.statusId === null
                    || typeof value.statusId === "string");
        case "order:listStatusPage":
            return isOrderSearchCriteria(value)
                && Number.isSafeInteger(value.page)
                && Number(value.page) >= 1
                && typeof value.statusId === "string"
                && value.statusId.length > 0;
        case "order:listCalendarRange":
            return isOrderSearchCriteria(value)
                && typeof value.startDate === "string"
                && /^\d{4}-\d{2}-\d{2}$/.test(value.startDate)
                && typeof value.endDate === "string"
                && /^\d{4}-\d{2}-\d{2}$/.test(value.endDate)
                && typeof value.finalized === "boolean"
                && (value.statusId === undefined || value.statusId === null
                    || typeof value.statusId === "string");
        case "order:saveStatuses":
            return isOrderStatusConfiguration(value);
        case "order:create":
            return isOrderFieldsPayload(value)
                && (value.attachment_draft_id === undefined || isUuid(value.attachment_draft_id));
        case "order:update":
            return isPositiveSafeInteger(value.id)
                && typeof value.status_id === "string"
                && (value.attachment_draft_id === undefined || isUuid(value.attachment_draft_id))
                && isOrderFieldsPayload(value);
        case "order:move":
            return isPositiveSafeInteger(value.id)
                && typeof value.statusId === "string"
                && Number.isSafeInteger(value.position)
                && Number(value.position) >= 0
                && (value.targetOrderId === undefined || isPositiveSafeInteger(value.targetOrderId))
                && (value.insertAfter === undefined || typeof value.insertAfter === "boolean");
        case "order:copyQuotationAttachments":
            return isPositiveSafeInteger(value.orderId)
                && isPositiveSafeInteger(value.quotationId)
                && Array.isArray(value.existingNames)
                && value.existingNames.length <= 100
                && value.existingNames.every((name) =>
                    typeof name === "string" && name.length > 0 && name.length <= 255,
                );
        case "order:openAttachment":
        case "order:showAttachmentInFolder":
            return isPositiveSafeInteger(value.orderId)
                && typeof value.attachmentId === "string"
                && value.attachmentId.length > 0;
        case "orderAttachment:createDraft":
            return value.orderId === undefined || isPositiveSafeInteger(value.orderId);
        case "orderAttachment:addFiles":
            return isUuid(value.draftId)
                && Array.isArray(value.filePaths)
                && value.filePaths.length > 0
                && value.filePaths.length <= 100
                && value.filePaths.every((filePath) =>
                    typeof filePath === "string" && filePath.length > 0,
                )
                && (value.replaceExisting === undefined || typeof value.replaceExisting === "boolean");
        case "orderAttachment:rename":
            return isUuid(value.draftId)
                && isUuid(value.attachmentId)
                && typeof value.displayName === "string"
                && value.displayName.length > 0
                && value.displayName.length <= 255;
        case "orderAttachment:remove":
        case "orderAttachment:open":
        case "orderAttachment:showInFolder":
            return isUuid(value.draftId) && isUuid(value.attachmentId);
        case "orderAttachment:reorder":
            return isUuid(value.draftId)
                && Array.isArray(value.attachmentIds)
                && value.attachmentIds.length <= 100
                && value.attachmentIds.every(isUuid)
                && new Set(value.attachmentIds).size === value.attachmentIds.length;
        case "orderAttachment:copyQuotation":
            return isUuid(value.draftId) && isPositiveSafeInteger(value.quotationId);
        default:
            return false;
    }
};

export const validateIpcPayload = <Key extends keyof EventRequestMapping>(
    channel: Key,
    payload: unknown,
) => {
    const valid = NO_PAYLOAD_CHANNELS.has(channel)
        ? payload === undefined
        : STRING_CHANNELS.has(channel)
            ? channel === "attachment:export"
                || channel === "orderAttachment:export"
                || channel === "orderAttachment:getDraft"
                || channel === "orderAttachment:discardDraft"
                ? isUuid(payload)
                : typeof payload === "string"
            : ID_CHANNELS.has(channel)
                ? typeof payload === "number" && Number.isSafeInteger(payload) && payload > 0
                : channel === "data:exportTransfer" || channel === "data:importTransfer"
                    ? isTransferPasswordPayload(payload)
                    : OBJECT_CHANNELS.has(channel)
                        ? isRecord(payload) && (
                            channel === "clipboard:write"
                                ? isClipboardWritePayload(payload)
                                : channel === "orderEmailSettings:update"
                                    ? isOrderEmailSettingsPayload(payload)
                                : channel === "supplier:create"
                                    ? isSupplierCreatePayload(payload)
                                : channel === "supplier:update"
                                    ? isSupplierUpdatePayload(payload)
                                : channel === "supplier:delete"
                                    ? isSupplierDeletePayload(payload)
                                : channel === "quotation:create"
                            || channel === "quotation:update"
                            || channel === "attachment:createDraft"
                            || channel === "attachment:addFiles"
                            || channel === "attachment:addClipboardImages"
                            || channel === "attachment:pasteClipboardImage"
                            || channel === "attachment:rename"
                            || channel === "attachment:remove"
                            || channel === "attachment:reorder"
                            || channel === "attachment:commitDraft"
                            || channel === "attachment:open"
                            || channel === "attachment:showInFolder"
                            || channel === "order:list"
                            || channel === "order:listPage"
                            || channel === "order:listStatusPage"
                            || channel === "order:listCalendarRange"
                            || channel === "order:saveStatuses"
                            || channel === "order:create"
                            || channel === "order:update"
                            || channel === "order:move"
                            || channel === "order:copyQuotationAttachments"
                            || channel === "order:openAttachment"
                            || channel === "order:showAttachmentInFolder"
                            || channel === "orderAttachment:createDraft"
                            || channel === "orderAttachment:addFiles"
                            || channel === "orderAttachment:addClipboardImages"
                            || channel === "orderAttachment:pasteClipboardImage"
                            || channel === "orderAttachment:rename"
                            || channel === "orderAttachment:remove"
                            || channel === "orderAttachment:reorder"
                            || channel === "orderAttachment:copyQuotation"
                            || channel === "orderAttachment:open"
                            || channel === "orderAttachment:showInFolder"
                                ? isAttachmentPayload(channel, payload)
                                : true
                        )
                    : OPTIONAL_FILTER_CHANNELS.has(channel)
                        ? payload === undefined || typeof payload === "string" || isRecord(payload)
                        : false;

    if (!valid) throw new Error("Invalid IPC payload");
};