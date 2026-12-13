// tipos globais da comunicação ipc entre processos e da api exposta ao renderer

// --------------- Quotation IPC ---------------

/** dados da cotação aceitos na criação. O status é opcional e inicia como rascunho. */
type CreateQuotationData = Pick<
    Quotation,
    "notes" | "amount" | "total_value" | "status" | "quotation_freight"
>;

type CreateQuotationResult = {
    quotationId: number;
    links: QuotationLink[];
};

/** dados da cotação aceitos na criação. */
interface CreateQuotation {
    quotation: CreateQuotationData;
    attachmentDraftId?: string;
    items: {
        item_reference: Partial<ItemReference>;
        item_values: Partial<ItemValues>;
        reference_links: Partial<ReferenceLink>[];
    }[];
};

/** dados da cotação aceitos na atualização. */
type UpdateQuotationData = Required<
    Omit<Quotation, "notes" | "created_at" | "updated_at" | "quotation_freight">
> & Pick<Quotation, "notes" | "quotation_freight">;

/** dados da cotação completa esperados na atualização */
interface UpdateQuotation {
    quotation: UpdateQuotationData;
    attachmentDraftId?: string;
    items: {
        quotation_link_id?: QuotationLink['id'];
        item_reference: Partial<ItemReference>;
        item_values: Partial<ItemValues>;
        reference_links: Partial<ReferenceLink>[];
    }[];
};

// --------------- Item IPC ---------------
type GetReferenceLinks = ReferenceLink['item_reference_id'];

type GetByReferenceId = ItemValues['item_reference_id'];

type SearchItemDescription = Pick<ItemReference, "description">['description'];

type SearchItemReferenceFields = {
    description?: string;
    internal_code?: string;
    manufacturer_code?: string;
};

type SearchItemReferenceQuery = SearchItemDescription | SearchItemReferenceFields;

type SearchItemDescriptionIsOptional = SearchItemDescription | undefined;

type FindItemReferencesPayload = {
    query?: SearchItemDescription;
    brandId?: ItemBrand["id"] | null;
};

type PaginatedResult<T> = {
    items: T[];
    page: number;
    pageSize: number;
    totalCount: number;
};

type ItemReferencesPageFilter = FindItemReferencesPayload & {
    page: number;
};

type QuotationSummaryPageFilter = QuotationSummaryFilter & {
    page: number;
};

type OrderListFilter = {
    query?: string;
    statusId?: string | null;
    searchFields?: OrderSearchField[];
    linkedQuotationIds?: number[];
};

type OrderSearchField =
    | "number"
    | "description"
    | "brand"
    | "supplier"
    | "notes"
    | "external_reference";

type OrderSearchCriteria = {
    query?: string;
    searchFields: OrderSearchField[];
};

type OrderListPageFilter = OrderSearchCriteria & {
    page: number;
    finalized: boolean;
    statusId?: string | null;
    deliverySort?: OrderDeliverySort;
};

type OrderDeliverySort = "nearest" | "farthest";

type OrderStatusPageFilter = OrderSearchCriteria & {
    page: number;
    statusId: string;
};

type OrderCalendarRangeFilter = OrderSearchCriteria & {
    startDate: string;
    endDate: string;
    finalized: boolean;
    statusId?: string | null;
};

type OrderInputFields = {
    description: string;
    status_id?: string;
    external_reference?: string | null;
    brand?: string | null;
    margin?: string | null;
    margin_note?: string | null;
    supplier?: string | null;
    supplier_id?: number | null;
    supplier_note?: string | null;
    carrier?: string | null;
    freight_type?: "FOB" | "CIF" | null;
    freight_note?: string | null;
    payment_condition?: string | null;
    attention?: string | null;
    notes?: string | null;
    request_date?: string | null;
    deadline_days?: number | null;
    linked_quotation_id?: number | null;
    attachments: OrderAttachmentInput[];
};

type CreateOrderPayload = OrderInputFields & { attachment_draft_id?: string };

type UpdateOrderPayload = OrderInputFields & {
    id: number;
    status_id: string;
    attachment_draft_id?: string;
};

type OrderStatusConfigurationInput = {
    statuses: Omit<OrderStatus, "is_default" | "position">[];
    defaultStatusId: string;
};

type QuotationDashboardData = {
    quotationCount: number;
    totalValue: number;
    statuses: {
        status: QuotationStatus;
        quotationCount: number;
        totalValue: number;
    }[];
    months: {
        month: string;
        quotationCount: number;
        totalValue: number;
    }[];
    daily: {
        date: string;
        quotationCount: number;
        totalValue: number;
    }[];
};

type AddToQuotationPayload = {
    quotation: {
        id: Quotation['id'];
        amount: Quotation['amount'];
        total_value: Quotation['total_value'];
    }
    items: {
        item_reference: Partial<ItemReference>;
        item_values: Partial<ItemValues>;
        reference_links: Partial<ReferenceLink>[];
    }[];
};

type ItemReferenceDeleteResult = Result<boolean> | {
    success: false;
    data: {
        message: string;
        quotations: ItemReferenceQuotationUsage[];
    };
    code: "ITEM_REFERENCE_IN_USE";
};

// --------------- IPC channels and API ---------------
type ClipboardWritePayload = { text: string; html?: string };
type ClipboardPastedImage = { mimeType: string; data: Uint8Array };

type EventRequestMapping = {
    "clipboard:write": ClipboardWritePayload;
    "quotation:create": CreateQuotation;
    "quotation:getNextId": undefined;
    "quotation:getAllSummary": string | QuotationSummaryFilter | undefined;
    "quotation:getDashboardMetrics": string;
    "quotation:getSummaryPage": QuotationSummaryPageFilter;
    "quotation:getFull": Quotation["id"];
    "quotation:getByItemValuesId": ItemValues["id"];
    "quotation:duplicate": Quotation["id"];
    "quotation:delete": Quotation["id"];
    "quotation:update": UpdateQuotation;
    "order:list": OrderListFilter;
    "order:listPage": OrderListPageFilter;
    "order:listStatusPage": OrderStatusPageFilter;
    "order:listCalendarRange": OrderCalendarRangeFilter;
    "order:getStatuses": undefined;
    "order:saveStatuses": OrderStatusConfigurationInput;
    "order:create": CreateOrderPayload;
    "order:update": UpdateOrderPayload;
    "order:delete": number;
    "order:move": {
        id: number;
        statusId: string;
        position: number;
        targetOrderId?: number;
        insertAfter?: boolean;
    };
    "order:copyQuotationAttachments": {
        orderId: number;
        quotationId: number;
        existingNames: string[];
    };
    "orderAttachment:createDraft": { orderId?: number };
    "orderAttachment:getDraft": string;
    "orderAttachment:addFiles": { draftId: string; filePaths: string[]; replaceExisting?: boolean };
    "orderAttachment:addClipboardImages": { draftId: string; images: ClipboardPastedImage[] };
    "orderAttachment:pasteClipboardImage": { draftId: string };
    "orderAttachment:rename": { draftId: string; attachmentId: string; displayName: string };
    "orderAttachment:remove": { draftId: string; attachmentId: string };
    "orderAttachment:reorder": { draftId: string; attachmentIds: string[] };
    "orderAttachment:discardDraft": string;
    "orderAttachment:copyQuotation": { draftId: string; quotationId: number };
    "orderAttachment:export": string;
    "orderAttachment:open": { draftId: string; attachmentId: string };
    "orderAttachment:showInFolder": { draftId: string; attachmentId: string };
    "order:openAttachment": { orderId: number; attachmentId: string };
    "order:showAttachmentInFolder": { orderId: number; attachmentId: string };
    "order:exportAttachments": number;
    "attachment:createDraft": { mode: QuotationAttachmentDraftMode; quotationId?: number };
    "attachment:addFiles": {
        draftId: string;
        filePaths: string[];
        replaceExisting?: boolean;
    };
    "attachment:addClipboardImages": { draftId: string; images: ClipboardPastedImage[] };
    "attachment:pasteClipboardImage": { draftId: string };
    "attachment:getDraft": string;
    "attachment:rename": { draftId: string; attachmentId: string; baseName: string };
    "attachment:remove": { draftId: string; attachmentId: string };
    "attachment:reorder": { draftId: string; attachmentIds: string[] };
    "attachment:discardDraft": string;
    "attachment:commitDraft": {
        draftId: string;
        quotationId: number;
        mode: QuotationAttachmentDraftMode;
    };
    "attachment:list": number;
    "attachment:export": string;
    "attachment:open": { draftId: string; attachmentId: string };
    "attachment:showInFolder": { draftId: string; attachmentId: string };
    "item:searchDescription": SearchItemReferenceQuery;
    "item:getReferenceLinks": GetReferenceLinks;
    "item:findItemReferences": SearchItemDescriptionIsOptional | FindItemReferencesPayload;
    "item:getReferencesPage": ItemReferencesPageFilter;
    "item:getAllValuesByReferenceId": GetByReferenceId;
    "item:getValuesById": ItemValues["id"];
    "item:getDetailsByReferenceId": GetByReferenceId;
    "item:updateReference": UpdateItemReferencePayload;
    "item:deleteReference": GetByReferenceId;
    "brand:getAll": undefined;
    "brand:create": string;
    "brand:rename": { id: ItemBrand["id"]; name: string };
    "brand:delete": { id: ItemBrand["id"]; expectedItemCount: number };
    "supplier:getAll": undefined;
    "supplier:getById": number;
    "supplier:search": string;
    "supplier:create": SupplierCreatePayload;
    "supplier:update": SupplierUpdatePayload;
    "supplier:delete": SupplierDeletePayload;
    "window:minimize": undefined;
    "window:maximizeToggle": undefined;
    "window:close": undefined;
    "update:getState": undefined;
    "update:download": undefined;
    "update:install": undefined;
    "news:getState": undefined;
    "news:markRead": undefined;
    "settings:get": undefined;
    "settings:consumeStartupAfterimage": undefined;
    "settings:update": AppSettingsUpdate;
    "margins:get": undefined;
    "margins:add": NewCustomMargin;
    "margins:remove": string;
    "paymentConditions:get": undefined;
    "paymentConditions:add": string;
    "paymentConditions:remove": string;
    "orderEmailSettings:get": undefined;
    "orderEmailSettings:update": OrderEmailSettings;
    "quotationStatusAliases:get": undefined;
    "quotationStatusAliases:set": { status: QuotationStatus; alias: string | null };
    "promptScripts:get": undefined;
    "promptScripts:add": NewCustomPromptScript;
    "promptScripts:update": CustomPromptScript;
    "promptScripts:remove": string;
    "data:getBackupState": undefined;
    "data:createBackup": undefined;
    "data:restoreBackup": string;
    "data:exportTransfer": { password: string };
    "data:importTransfer": { password: string };
};

type EventPayloadMapping = {
    "clipboard:write": void;
    // quotation
    "quotation:create": Result<CreateQuotationResult> & { warnings?: string[] };
    "quotation:getNextId": Result<number>;
    "quotation:getAllSummary": Result<Quotation[] | undefined>;
    "quotation:getDashboardMetrics": Result<QuotationDashboardData>;
    "quotation:getSummaryPage": Result<PaginatedResult<Quotation>>;
    "quotation:getFull": Result<QuotationFull | undefined>;
    "quotation:getByItemValuesId": Result<QuotationFull>;
    "quotation:duplicate": Result<QuotationFull | undefined>;
    "quotation:delete": Result<boolean>;
    "quotation:update": Result<QuotationFull | undefined> & { warnings?: string[] };
    "order:list": Result<Order[]>;
    "order:listPage": Result<PaginatedResult<OrderSummary>>;
    "order:listStatusPage": Result<PaginatedResult<OrderSummary>>;
    "order:listCalendarRange": Result<OrderSummary[]>;
    "order:getStatuses": OrderStatusConfiguration;
    "order:saveStatuses": Result<OrderStatusConfiguration>;
    "order:create": Result<Order | undefined> & { warnings?: string[] };
    "order:update": Result<Order | undefined> & { warnings?: string[] };
    "order:delete": Result<boolean>;
    "order:move": Result<Order | undefined>;
    "order:copyQuotationAttachments": Result<OrderQuotationAttachmentCopyResult>;
    "order:openAttachment": void;
    "order:showAttachmentInFolder": boolean;
    "order:exportAttachments": number | null;
    "orderAttachment:createDraft": { id: string; items: OrderAttachmentDraftItem[] };
    "orderAttachment:getDraft": OrderAttachmentDraftItem[];
    "orderAttachment:addFiles": OrderAttachmentDraftItem[];
    "orderAttachment:addClipboardImages": OrderAttachmentDraftItem[];
    "orderAttachment:pasteClipboardImage": OrderAttachmentDraftItem[] | null;
    "orderAttachment:rename": OrderAttachmentDraftItem[];
    "orderAttachment:remove": OrderAttachmentDraftItem[];
    "orderAttachment:reorder": OrderAttachmentDraftItem[];
    "orderAttachment:discardDraft": boolean;
    "orderAttachment:copyQuotation": OrderAttachmentDraftCopyResult;
    "orderAttachment:export": number | null;
    "orderAttachment:open": void;
    "orderAttachment:showInFolder": boolean;
    "attachment:createDraft": { id: string };
    "attachment:addFiles": QuotationAttachmentDraftItem[];
    "attachment:addClipboardImages": QuotationAttachmentDraftItem[];
    "attachment:pasteClipboardImage": QuotationAttachmentDraftItem[] | null;
    "attachment:getDraft": QuotationAttachmentDraftItem[];
    "attachment:rename": { id: string; display_name: string };
    "attachment:remove": boolean;
    "attachment:reorder": QuotationAttachmentDraftItem[];
    "attachment:discardDraft": boolean;
    "attachment:commitDraft": { committed: number; quotationId: number; warnings?: string[] };
    "attachment:list": QuotationAttachment[];
    "attachment:export": number | null;
    "attachment:open": void;
    "attachment:showInFolder": boolean;

    // item
    "item:searchDescription": Result<ItemReference[] | undefined>;
    "item:getReferenceLinks": Result<ReferenceLink[] | undefined>;
    "item:findItemReferences": Result<ItemReference[] | undefined>;
    "item:getReferencesPage": Result<PaginatedResult<ItemReference>>;
    "item:getAllValuesByReferenceId": Result<ItemValues[] | undefined>;
    "item:getValuesById": Result<ItemValues>;
    "item:getDetailsByReferenceId": Result<ItemDetails | undefined>;
    "item:updateReference": Result<ItemWithReferenceLinks | undefined>;
    "item:deleteReference": ItemReferenceDeleteResult;

    // brands
    "brand:getAll": Result<ItemBrand[]>;
    "brand:create": Result<ItemBrand>;
    "brand:rename": Result<ItemBrand>;
    "brand:delete": Result<{ deleted: boolean; item_count: number }>;
    "supplier:getAll": Result<Supplier[]>;
    "supplier:getById": Result<Supplier | undefined>;
    "supplier:search": Result<Supplier[]>;
    "supplier:create": Result<Supplier>;
    "supplier:update": Result<Supplier>;
    "supplier:delete": Result<{ deleted: boolean; order_count: number }>;

    // janela (frame personalizado)
    "window:minimize": void;
    "window:maximizeToggle": void;
    "window:close": void;

    // application updates
    "update:getState": AppUpdateState;
    "update:download": void;
    "update:install": void;

    // application news
    "news:getState": ChangeLogState;
    "news:markRead": void;

    // application settings
    "settings:get": AppSettings;
    "settings:consumeStartupAfterimage": {
        triggered: boolean;
        reason: "update" | "launch";
    } | null;
    "settings:update": AppSettings;

    // custom margins
    "margins:get": CustomMargin[];
    "margins:add": CustomMargin[];
    "margins:remove": CustomMargin[];

    // custom payment conditions
    "paymentConditions:get": string[];
    "paymentConditions:add": string[];
    "paymentConditions:remove": string[];

    // order email settings
    "orderEmailSettings:get": OrderEmailSettings;
    "orderEmailSettings:update": OrderEmailSettings;

    // quotation status aliases
    "quotationStatusAliases:get": QuotationStatusAliases;
    "quotationStatusAliases:set": QuotationStatusAliases;

    // custom prompt scripts
    "promptScripts:get": CustomPromptScript[];
    "promptScripts:add": CustomPromptScript[];
    "promptScripts:update": CustomPromptScript[];
    "promptScripts:remove": CustomPromptScript[];

    // database backups
    "data:getBackupState": DatabaseBackupState;
    "data:createBackup": DatabaseBackupInfo;
    "data:restoreBackup": boolean;
    "data:exportTransfer": boolean;
    "data:importTransfer": boolean;
}

// --------------- IPC API ---------------
type SuccessResponse<T> = {
    success: true;
    data: T;
    code?: string;
};
type FailureResponse = {
    success: false;
    data: string;
    code?: string;
};

type Result<T> = FailureResponse | SuccessResponse<T>;

interface DatabaseBackupInfo {
    id: string;
    createdAt: string;
}

interface DatabaseBackupState {
    enabled: boolean;
    transferAvailable: boolean;
    developmentMode: boolean;
    dataDirectory: string;
    directory: string;
    backups: DatabaseBackupInfo[];
}

interface QuotationAPI {
    create(quotation: CreateQuotation): Promise<
        Result<CreateQuotationResult> & { warnings?: string[] }
    >;
    getNextId(): Promise<Result<number>>;
    getAllSummary(filter?: string | QuotationSummaryFilter): Promise<Result<Quotation[] | undefined>>;
    getDashboardMetrics(month: string): Promise<Result<QuotationDashboardData>>;
    getSummaryPage(filter: QuotationSummaryPageFilter): Promise<Result<PaginatedResult<Quotation>>>;
    getFull(quotationId: Quotation['id']): Promise<Result<QuotationFull | undefined>>;
    getByItemValuesId(itemValuesId: ItemValues["id"]): Promise<Result<QuotationFull>>;
    duplicate(quotationId: Quotation["id"]): Promise<Result<QuotationFull | undefined>>;
    delete(quotationId: Quotation["id"]): Promise<Result<boolean>>;
    update(quotation: UpdateQuotation): Promise<Result<QuotationFull | undefined> & { warnings?: string[] }>;
}

interface QuotationAttachmentsAPI {
    createDraft(mode: QuotationAttachmentDraftMode, quotationId?: number): Promise<{ id: string }>;
    addFiles(
        draftId: string,
        files: File[],
        replaceExisting?: boolean,
    ): Promise<QuotationAttachmentDraftItem[]>;
    addClipboardImages(
        draftId: string,
        images: ClipboardPastedImage[],
    ): Promise<QuotationAttachmentDraftItem[]>;
    pasteClipboardImage(draftId: string): Promise<QuotationAttachmentDraftItem[] | null>;
    getDraft(draftId: string): Promise<QuotationAttachmentDraftItem[]>;
    rename(draftId: string, attachmentId: string, baseName: string): Promise<{
        id: string;
        display_name: string;
    }>;
    remove(draftId: string, attachmentId: string): Promise<boolean>;
    reorder(draftId: string, attachmentIds: string[]): Promise<QuotationAttachmentDraftItem[]>;
    discardDraft(draftId: string): Promise<boolean>;
    commitDraft(
        draftId: string,
        quotationId: number,
        mode: QuotationAttachmentDraftMode,
    ): Promise<{
        committed: number;
        quotationId: number;
        warnings?: string[];
    }>;
    list(quotationId: number): Promise<QuotationAttachment[]>;
    export(draftId: string): Promise<number | null>;
    open(draftId: string, attachmentId: string): void;
    onOpenError(callback: (error: { message: string }) => void): () => void;
    showInFolder(draftId: string, attachmentId: string): Promise<boolean>;
    onCopyProgress(callback: (progress: QuotationAttachmentCopyProgress) => void): () => void;
}

type QuotationSummaryFilter = {
    query?: string;
    status?: QuotationStatus;
};

interface OrdersAPI {
    list(filter?: OrderListFilter): Promise<Result<Order[]>>;
    listPage(filter: OrderListPageFilter): Promise<Result<PaginatedResult<OrderSummary>>>;
    listStatusPage(filter: OrderStatusPageFilter): Promise<Result<PaginatedResult<OrderSummary>>>;
    listCalendarRange(filter: OrderCalendarRangeFilter): Promise<Result<OrderSummary[]>>;
    getStatuses(): Promise<OrderStatusConfiguration>;
    saveStatuses(configuration: OrderStatusConfigurationInput): Promise<Result<OrderStatusConfiguration>>;
    create(payload: Omit<CreateOrderPayload, "attachments"> & {
        attachments: OrderAttachmentSaveInput[];
    }): Promise<Result<Order | undefined> & { warnings?: string[] }>;
    update(payload: Omit<UpdateOrderPayload, "attachments"> & {
        attachments: OrderAttachmentSaveInput[];
    }): Promise<Result<Order | undefined> & { warnings?: string[] }>;
    delete(orderId: number): Promise<Result<boolean> & { warnings?: string[] }>;
    move(payload: {
        id: number;
        statusId: string;
        position: number;
        targetOrderId?: number;
        insertAfter?: boolean;
    }): Promise<Result<Order | undefined>>;
    copyQuotationAttachments(
        orderId: number,
        quotationId: number,
        existingNames: string[],
    ): Promise<Result<OrderQuotationAttachmentCopyResult>>;
    openAttachment(orderId: number, attachmentId: string): void;
    onOpenError(callback: (error: { message: string }) => void): () => void;
    createAttachmentDraft(orderId?: number): Promise<{ id: string; items: OrderAttachmentDraftItem[] }>;
    getAttachmentDraft(draftId: string): Promise<OrderAttachmentDraftItem[]>;
    addAttachmentFiles(draftId: string, files: File[], replaceExisting?: boolean): Promise<OrderAttachmentDraftItem[]>;
    addClipboardImages(
        draftId: string,
        images: ClipboardPastedImage[],
    ): Promise<OrderAttachmentDraftItem[]>;
    pasteClipboardImage(draftId: string): Promise<OrderAttachmentDraftItem[] | null>;
    renameAttachment(draftId: string, attachmentId: string, displayName: string): Promise<OrderAttachmentDraftItem[]>;
    removeAttachment(draftId: string, attachmentId: string): Promise<OrderAttachmentDraftItem[]>;
    reorderAttachments(draftId: string, attachmentIds: string[]): Promise<OrderAttachmentDraftItem[]>;
    discardAttachmentDraft(draftId: string): Promise<boolean>;
    copyQuotationAttachmentsToDraft(draftId: string, quotationId: number): Promise<OrderAttachmentDraftCopyResult>;
    exportAttachmentDraft(draftId: string): Promise<number | null>;
    openDraftAttachment(draftId: string, attachmentId: string): void;
    showDraftAttachmentInFolder(draftId: string, attachmentId: string): Promise<boolean>;
    showInFolder(orderId: number, attachmentId: string): Promise<boolean>;
    exportAttachments(orderId: number): Promise<number | null>;
}

interface ItemAPI {
    searchDescription(query: SearchItemReferenceQuery): Promise<Result<ItemReference[] | undefined>>;
    findItemReferences(query: SearchItemDescriptionIsOptional | FindItemReferencesPayload): Promise<Result<ItemReference[] | undefined>>;
    getReferencesPage(filter: ItemReferencesPageFilter): Promise<Result<PaginatedResult<ItemReference>>>;
    getReferenceLinks(itemReferenceId: GetReferenceLinks): Promise<Result<ReferenceLink[] | undefined>>;
    getAllValuesByReferenceId(itemReferenceId: GetByReferenceId): Promise<Result<ItemValues[] | undefined>>;
    getValuesById(itemValuesId: ItemValues["id"]): Promise<Result<ItemValues>>;
    getDetailsByReferenceId(itemReferenceId: GetByReferenceId): Promise<Result<ItemDetails | undefined>>;
    updateReference(payload: UpdateItemReferencePayload): Promise<Result<ItemWithReferenceLinks | undefined>>;
    deleteReference(itemReferenceId: GetByReferenceId): Promise<ItemReferenceDeleteResult>;
}

interface BrandAPI {
    getAll(): Promise<Result<ItemBrand[]>>;
    create(name: string): Promise<Result<ItemBrand>>;
    rename(payload: { id: ItemBrand["id"]; name: string }): Promise<Result<ItemBrand>>;
    delete(payload: { id: ItemBrand["id"]; expectedItemCount: number }): Promise<Result<{ deleted: boolean; item_count: number }>>;
}

interface WindowAPI {
    minimize(): Promise<void>;
    maximizeToggle(): Promise<void>;
    close(): Promise<void>;
}

interface AppUpdateAPI {
    getState(): Promise<AppUpdateState>;
    onStateChange(callback: (state: AppUpdateState) => void): () => void;
    download(): Promise<void>;
    install(): Promise<void>;
}

interface NewsAPI {
    getState(): Promise<ChangeLogState>;
    markRead(): Promise<void>;
}

interface SettingsAPI {
    get(): Promise<AppSettings>;
    consumeStartupAfterimage(): Promise<{
        triggered: boolean;
        reason: "update" | "launch";
    } | null>;
    update(settings: AppSettingsUpdate): Promise<AppSettings>;
}

interface MarginsAPI {
    get(): Promise<CustomMargin[]>;
    add(margin: NewCustomMargin): Promise<CustomMargin[]>;
    remove(id: string): Promise<CustomMargin[]>;
}

interface PaymentConditionsAPI {
    get(): Promise<string[]>;
    add(condition: string): Promise<string[]>;
    remove(condition: string): Promise<string[]>;
}

interface OrderEmailSettingsAPI {
    get(): Promise<OrderEmailSettings>;
    update(settings: OrderEmailSettings): Promise<OrderEmailSettings>;
}

interface ClipboardAPI {
    write(payload: ClipboardWritePayload): Promise<void>;
}

interface QuotationStatusAliasesAPI {
    get(): Promise<QuotationStatusAliases>;
    set(alias: { status: QuotationStatus; alias: string | null }): Promise<QuotationStatusAliases>;
}

interface PromptScriptsAPI {
    get(): Promise<CustomPromptScript[]>;
    add(script: NewCustomPromptScript): Promise<CustomPromptScript[]>;
    update(script: CustomPromptScript): Promise<CustomPromptScript[]>;
    remove(id: string): Promise<CustomPromptScript[]>;
}

interface DataAPI {
    getBackupState(): Promise<DatabaseBackupState>;
    createBackup(): Promise<DatabaseBackupInfo>;
    restoreBackup(id: string): Promise<boolean>;
    exportTransfer(password: string): Promise<boolean>;
    importTransfer(password: string): Promise<boolean>;
}

interface SupplierAPI {
    getAll(): Promise<Result<Supplier[]>>;
    getById(id: number): Promise<Result<Supplier | undefined>>;
    search(query: string): Promise<Result<Supplier[]>>;
    create(payload: SupplierCreatePayload): Promise<Result<Supplier>>;
    update(payload: SupplierUpdatePayload): Promise<Result<Supplier>>;
    delete(payload: SupplierDeletePayload): Promise<Result<{ deleted: boolean; order_count: number }>>;
}

interface API {
    quotation: QuotationAPI;
    attachments: QuotationAttachmentsAPI;
    orders: OrdersAPI;
    item: ItemAPI;
    brands: BrandAPI;
    suppliers: SupplierAPI;
    window: WindowAPI;
    updates: AppUpdateAPI;
    news: NewsAPI;
    settings: SettingsAPI;
    margins: MarginsAPI;
    paymentConditions: PaymentConditionsAPI;
    orderEmailSettings: OrderEmailSettingsAPI;
    clipboard: ClipboardAPI;
    quotationStatusAliases: QuotationStatusAliasesAPI;
    promptScripts: PromptScriptsAPI;
    data: DataAPI;
};

interface Window {
    api: API;
};