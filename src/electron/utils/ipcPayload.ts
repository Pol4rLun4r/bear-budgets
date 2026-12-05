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

export const validateIpcPayload = <Key extends keyof EventRequestMapping>(
    channel: Key,
    payload: unknown,
) => {
    const valid = NO_PAYLOAD_CHANNELS.has(channel)
        ? payload === undefined
        : STRING_CHANNELS.has(channel)
            ? typeof payload === "string"
            : ID_CHANNELS.has(channel)
                ? typeof payload === "number" && Number.isSafeInteger(payload) && payload > 0
                : channel === "data:exportTransfer" || channel === "data:importTransfer"
                    ? isTransferPasswordPayload(payload)
                    : OBJECT_CHANNELS.has(channel)
                    ? isRecord(payload)
                    : OPTIONAL_FILTER_CHANNELS.has(channel)
                        ? payload === undefined || typeof payload === "string" || isRecord(payload)
                        : false;

    if (!valid) throw new Error("Invalid IPC payload");
};