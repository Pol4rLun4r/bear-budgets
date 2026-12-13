import electron from "electron";

// função handle dos ipcRenderer.invoke
export const ipcInvoke = <Key extends keyof EventPayloadMapping>(
    channels: Key, data?: EventRequestMapping[Key]
): Promise<EventPayloadMapping[Key]> => {
    return electron.ipcRenderer.invoke(channels, data);
}

// funções que o react irá chamar
const api: API = {
    orders: {
        list: (filter = {}) => ipcInvoke('order:list', filter),
        listPage: (filter) => ipcInvoke('order:listPage', filter),
        listStatusPage: (filter) => ipcInvoke('order:listStatusPage', filter),
        listCalendarRange: (filter) => ipcInvoke('order:listCalendarRange', filter),
        getStatuses: () => ipcInvoke('order:getStatuses'),
        saveStatuses: (configuration) => ipcInvoke('order:saveStatuses', configuration),
        create: ({ attachments, ...order }) => ipcInvoke('order:create', {
            ...order,
            attachments: attachments.map(({ file, ...attachment }) => ({
                ...attachment,
                ...(file ? { file_path: electron.webUtils.getPathForFile(file) } : {}),
            })),
        }),
        update: ({ attachments, ...order }) => ipcInvoke('order:update', {
            ...order,
            attachments: attachments.map(({ file, ...attachment }) => ({
                ...attachment,
                ...(file ? { file_path: electron.webUtils.getPathForFile(file) } : {}),
            })),
        }),
        delete: (orderId) => ipcInvoke('order:delete', orderId),
        move: (payload) => ipcInvoke('order:move', payload),
        copyQuotationAttachments: (orderId, quotationId, existingNames) =>
            ipcInvoke('order:copyQuotationAttachments', { orderId, quotationId, existingNames }),
        openAttachment: (orderId, attachmentId) =>
            electron.ipcRenderer.send('order:openAttachment', { orderId, attachmentId }),
        onOpenError: (callback) => {
            const listener = (
                _event: Electron.IpcRendererEvent,
                error: { message: string },
            ) => callback(error);
            electron.ipcRenderer.on('order:openAttachmentError', listener);
            return () => electron.ipcRenderer.removeListener('order:openAttachmentError', listener);
        },
        createAttachmentDraft: (orderId) => ipcInvoke('orderAttachment:createDraft', {
            ...(orderId === undefined ? {} : { orderId }),
        }),
        getAttachmentDraft: (draftId) => ipcInvoke('orderAttachment:getDraft', draftId),
        addAttachmentFiles: (draftId, files, replaceExisting = false) =>
            ipcInvoke('orderAttachment:addFiles', {
                draftId,
                filePaths: files.map((file) => electron.webUtils.getPathForFile(file)),
                replaceExisting,
            }),
        addClipboardImages: (draftId, images) =>
            ipcInvoke('orderAttachment:addClipboardImages', { draftId, images }),
        pasteClipboardImage: (draftId) =>
            ipcInvoke('orderAttachment:pasteClipboardImage', { draftId }),
        renameAttachment: (draftId, attachmentId, displayName) =>
            ipcInvoke('orderAttachment:rename', { draftId, attachmentId, displayName }),
        removeAttachment: (draftId, attachmentId) =>
            ipcInvoke('orderAttachment:remove', { draftId, attachmentId }),
        reorderAttachments: (draftId, attachmentIds) =>
            ipcInvoke('orderAttachment:reorder', { draftId, attachmentIds }),
        discardAttachmentDraft: (draftId) => ipcInvoke('orderAttachment:discardDraft', draftId),
        copyQuotationAttachmentsToDraft: (draftId, quotationId) =>
            ipcInvoke('orderAttachment:copyQuotation', { draftId, quotationId }),
        exportAttachmentDraft: (draftId) => ipcInvoke('orderAttachment:export', draftId),
        openDraftAttachment: (draftId, attachmentId) =>
            electron.ipcRenderer.send('orderAttachment:open', { draftId, attachmentId }),
        showDraftAttachmentInFolder: (draftId, attachmentId) =>
            ipcInvoke('orderAttachment:showInFolder', { draftId, attachmentId }),
        showInFolder: (orderId, attachmentId) =>
            ipcInvoke('order:showAttachmentInFolder', { orderId, attachmentId }),
        exportAttachments: (orderId) => ipcInvoke('order:exportAttachments', orderId),
    },
    quotation: {
        create: (quotation) => ipcInvoke('quotation:create', quotation),
        getNextId: () => ipcInvoke('quotation:getNextId'),
        getAllSummary: (query) => ipcInvoke('quotation:getAllSummary', query),
        getDashboardMetrics: (month) => ipcInvoke('quotation:getDashboardMetrics', month),
        getSummaryPage: (filter) => ipcInvoke('quotation:getSummaryPage', filter),
        getFull: (quotationId: Quotation['id']) => ipcInvoke('quotation:getFull', quotationId),
        getByItemValuesId: (itemValuesId: ItemValues["id"]) => ipcInvoke('quotation:getByItemValuesId', itemValuesId),
        duplicate: (quotationId: Quotation["id"]) => ipcInvoke('quotation:duplicate', quotationId),
        delete: (quotationId: Quotation["id"]) => ipcInvoke('quotation:delete', quotationId),
        update: (quotation) => ipcInvoke('quotation:update', quotation),
    },
    attachments: {
        createDraft: (mode, quotationId) => ipcInvoke("attachment:createDraft", {
            mode,
            ...(quotationId === undefined ? {} : { quotationId }),
        }),
        addFiles: (draftId, files, replaceExisting = false) => ipcInvoke("attachment:addFiles", {
            draftId,
            filePaths: files.map((file) => electron.webUtils.getPathForFile(file)),
            replaceExisting,
        }),
        addClipboardImages: (draftId, images) =>
            ipcInvoke("attachment:addClipboardImages", { draftId, images }),
        pasteClipboardImage: (draftId) =>
            ipcInvoke("attachment:pasteClipboardImage", { draftId }),
        getDraft: (draftId) => ipcInvoke("attachment:getDraft", draftId),
        rename: (draftId, attachmentId, baseName) =>
            ipcInvoke("attachment:rename", { draftId, attachmentId, baseName }),
        remove: (draftId, attachmentId) =>
            ipcInvoke("attachment:remove", { draftId, attachmentId }),
        reorder: (draftId, attachmentIds) =>
            ipcInvoke("attachment:reorder", { draftId, attachmentIds }),
        discardDraft: (draftId) => ipcInvoke("attachment:discardDraft", draftId),
        commitDraft: (draftId, quotationId, mode) =>
            ipcInvoke("attachment:commitDraft", { draftId, quotationId, mode }),
        list: (quotationId) => ipcInvoke("attachment:list", quotationId),
        export: (quotationId) => ipcInvoke("attachment:export", quotationId),
        open: (draftId, attachmentId) =>
            electron.ipcRenderer.send("attachment:open", { draftId, attachmentId }),
        onOpenError: (callback) => {
            const listener = (
                _event: Electron.IpcRendererEvent,
                error: { message: string },
            ) => callback(error);
            electron.ipcRenderer.on("attachment:openError", listener);
            return () => electron.ipcRenderer.removeListener("attachment:openError", listener);
        },
        showInFolder: (draftId, attachmentId) =>
            ipcInvoke("attachment:showInFolder", { draftId, attachmentId }),
        onCopyProgress: (callback) => {
            const listener = (
                _event: Electron.IpcRendererEvent,
                progress: QuotationAttachmentCopyProgress,
            ) => callback(progress);
            electron.ipcRenderer.on("attachment:copyProgress", listener);
            return () => electron.ipcRenderer.removeListener("attachment:copyProgress", listener);
        },
    },
    item: {
        searchDescription: (description) => ipcInvoke('item:searchDescription', description),
        findItemReferences: (description) => ipcInvoke('item:findItemReferences', description),
        getReferencesPage: (filter) => ipcInvoke('item:getReferencesPage', filter),
        getReferenceLinks: (itemReferenceId) => ipcInvoke('item:getReferenceLinks', itemReferenceId),
        getAllValuesByReferenceId: (itemReferenceId) => ipcInvoke('item:getAllValuesByReferenceId', itemReferenceId),
        getValuesById: (itemValuesId) => ipcInvoke('item:getValuesById', itemValuesId),
        getDetailsByReferenceId: (itemReferenceId) => ipcInvoke('item:getDetailsByReferenceId', itemReferenceId),
        updateReference: (payload) => ipcInvoke('item:updateReference', payload),
        deleteReference: (itemReferenceId) => ipcInvoke('item:deleteReference', itemReferenceId),
     },
    brands: {
        getAll: () => ipcInvoke('brand:getAll'),
        create: (name) => ipcInvoke('brand:create', name),
        rename: (payload) => ipcInvoke('brand:rename', payload),
        delete: (payload) => ipcInvoke('brand:delete', payload),
    },
    suppliers: {
        getAll: () => ipcInvoke('supplier:getAll'),
        getById: (id) => ipcInvoke('supplier:getById', id),
        search: (query) => ipcInvoke('supplier:search', query),
        create: (payload) => ipcInvoke('supplier:create', payload),
        update: (payload) => ipcInvoke('supplier:update', payload),
        delete: (payload) => ipcInvoke('supplier:delete', payload),
    },
    window: {
        minimize: () => ipcInvoke('window:minimize'),
        maximizeToggle: () => ipcInvoke('window:maximizeToggle'),
        close: () => ipcInvoke('window:close'),
    },
    updates: {
        getState: () => ipcInvoke('update:getState'),
        onStateChange: (callback) => {
            const listener = (_event: Electron.IpcRendererEvent, state: AppUpdateState) => callback(state);
            electron.ipcRenderer.on('update:stateChanged', listener);
            return () => electron.ipcRenderer.removeListener('update:stateChanged', listener);
        },
        download: () => ipcInvoke('update:download'),
        install: () => ipcInvoke('update:install'),
    },
    news: {
        getState: () => ipcInvoke('news:getState'),
        markRead: () => ipcInvoke('news:markRead'),
    },
    settings: {
        get: () => ipcInvoke('settings:get'),
        consumeStartupAfterimage: () => ipcInvoke('settings:consumeStartupAfterimage'),
        update: (settings) => ipcInvoke('settings:update', settings),
    },
    margins: {
        get: () => ipcInvoke('margins:get'),
        add: (margin) => ipcInvoke('margins:add', margin),
        remove: (id) => ipcInvoke('margins:remove', id),
    },
    paymentConditions: {
        get: () => ipcInvoke('paymentConditions:get'),
        add: (condition) => ipcInvoke('paymentConditions:add', condition),
        remove: (condition) => ipcInvoke('paymentConditions:remove', condition),
    },
    orderEmailSettings: {
        get: () => ipcInvoke('orderEmailSettings:get'),
        update: (settings) => ipcInvoke('orderEmailSettings:update', settings),
    },
    clipboard: {
        write: (payload) => ipcInvoke('clipboard:write', payload),
    },
    quotationStatusAliases: {
        get: () => ipcInvoke('quotationStatusAliases:get'),
        set: (alias) => ipcInvoke('quotationStatusAliases:set', alias),
    },
    promptScripts: {
        get: () => ipcInvoke('promptScripts:get'),
        add: (script) => ipcInvoke('promptScripts:add', script),
        update: (script) => ipcInvoke('promptScripts:update', script),
        remove: (id) => ipcInvoke('promptScripts:remove', id),
    },
    data: {
        getBackupState: () => ipcInvoke('data:getBackupState'),
        createBackup: () => ipcInvoke('data:createBackup'),
        restoreBackup: (id) => ipcInvoke('data:restoreBackup', id),
        exportTransfer: (password) => ipcInvoke('data:exportTransfer', { password }),
        importTransfer: (password) => ipcInvoke('data:importTransfer', { password }),
    },
}

// expondo as APIs do Electron para o renderer process de forma segura
electron.contextBridge.exposeInMainWorld("api", api);