const NO_PAYLOAD_CHANNELS = new Set<keyof EventRequestMapping>([
    "brand:getAll",
    "window:minimize",
    "window:maximizeToggle",
    "window:close",
    "update:getState",
    "update:download",
    "update:install",
    "news:getState",
    "news:markRead",
    "settings:get",
    "margins:get",
    "quotationStatusAliases:get",
    "promptScripts:get",
    "data:getBackupState",
    "data:createBackup",
]);

const STRING_CHANNELS = new Set<keyof EventRequestMapping>([
    "quotation:getDashboardMetrics",
    "brand:create",
    "margins:remove",
    "promptScripts:remove",
    "data:restoreBackup",
    "attachment:getDraft",
    "attachment:discardDraft",
    "attachment:export",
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
    "attachment:list",
]);

const OBJECT_CHANNELS = new Set<keyof EventRequestMapping>([
    "quotation:create",
    "quotation:getSummaryPage",
    "quotation:update",
    "item:getReferencesPage",
    "item:updateReference",
    "brand:rename",
    "brand:delete",
    "settings:update",
    "margins:add",
    "quotationStatusAliases:set",
    "promptScripts:add",
    "promptScripts:update",
    "attachment:createDraft",
    "attachment:addFiles",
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

const isUuid = (value: unknown): value is string =>
    typeof value === "string"
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

const isPositiveSafeInteger = (value: unknown): value is number =>
    typeof value === "number" && Number.isSafeInteger(value) && value > 0;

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
            ? channel === "attachment:export" ? isUuid(payload) : typeof payload === "string"
            : ID_CHANNELS.has(channel)
                ? typeof payload === "number" && Number.isSafeInteger(payload) && payload > 0
                : channel === "data:exportTransfer" || channel === "data:importTransfer"
                    ? isTransferPasswordPayload(payload)
                    : OBJECT_CHANNELS.has(channel)
                        ? isRecord(payload) && (
                            channel === "quotation:create"
                            || channel === "quotation:update"
                            || channel === "attachment:createDraft"
                            || channel === "attachment:addFiles"
                            || channel === "attachment:rename"
                            || channel === "attachment:remove"
                            || channel === "attachment:reorder"
                            || channel === "attachment:commitDraft"
                            || channel === "attachment:open"
                            || channel === "attachment:showInFolder"
                                ? isAttachmentPayload(channel, payload)
                                : true
                        )
                    : OPTIONAL_FILTER_CHANNELS.has(channel)
                        ? payload === undefined || typeof payload === "string" || isRecord(payload)
                        : false;

    if (!valid) throw new Error("Invalid IPC payload");
};