// tipos globais da comunicação ipc entre processos e da api exposta ao renderer

// --------------- Quotation IPC ---------------

/** dados da cotação aceitos na criação. O status é opcional e inicia como rascunho. */
type CreateQuotationData = Pick<
    Quotation,
    "notes" | "amount" | "total_value" | "status" | "quotation_freight"
>;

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
type EventRequestMapping = {
    "quotation:create": CreateQuotation;
    "quotation:getAllSummary": string | QuotationSummaryFilter | undefined;
    "quotation:getDashboardMetrics": string;
    "quotation:getSummaryPage": QuotationSummaryPageFilter;
    "quotation:getFull": Quotation["id"];
    "quotation:getByItemValuesId": ItemValues["id"];
    "quotation:duplicate": Quotation["id"];
    "quotation:delete": Quotation["id"];
    "quotation:update": UpdateQuotation;
    "attachment:createDraft": { mode: QuotationAttachmentDraftMode; quotationId?: number };
    "attachment:addFiles": {
        draftId: string;
        filePaths: string[];
        replaceExisting?: boolean;
    };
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
    "window:minimize": undefined;
    "window:maximizeToggle": undefined;
    "window:close": undefined;
    "update:getState": undefined;
    "update:download": undefined;
    "update:install": undefined;
    "news:getState": undefined;
    "news:markRead": undefined;
    "settings:get": undefined;
    "settings:update": AppSettingsUpdate;
    "margins:get": undefined;
    "margins:add": NewCustomMargin;
    "margins:remove": string;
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
    // quotation
    "quotation:create": Result<QuotationLink[] | undefined> & { warnings?: string[] };
    "quotation:getAllSummary": Result<Quotation[] | undefined>;
    "quotation:getDashboardMetrics": Result<QuotationDashboardData>;
    "quotation:getSummaryPage": Result<PaginatedResult<Quotation>>;
    "quotation:getFull": Result<QuotationFull | undefined>;
    "quotation:getByItemValuesId": Result<QuotationFull>;
    "quotation:duplicate": Result<QuotationFull | undefined>;
    "quotation:delete": Result<boolean>;
    "quotation:update": Result<QuotationFull | undefined> & { warnings?: string[] };
    "attachment:createDraft": { id: string };
    "attachment:addFiles": QuotationAttachmentDraftItem[];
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
    "settings:update": AppSettings;

    // custom margins
    "margins:get": CustomMargin[];
    "margins:add": CustomMargin[];
    "margins:remove": CustomMargin[];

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
        Result<QuotationLink[] | undefined> & { warnings?: string[] }
    >;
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
    update(settings: AppSettingsUpdate): Promise<AppSettings>;
}

interface MarginsAPI {
    get(): Promise<CustomMargin[]>;
    add(margin: NewCustomMargin): Promise<CustomMargin[]>;
    remove(id: string): Promise<CustomMargin[]>;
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

interface API {
    quotation: QuotationAPI;
    attachments: QuotationAttachmentsAPI;
    item: ItemAPI;
    brands: BrandAPI;
    window: WindowAPI;
    updates: AppUpdateAPI;
    news: NewsAPI;
    settings: SettingsAPI;
    margins: MarginsAPI;
    quotationStatusAliases: QuotationStatusAliasesAPI;
    promptScripts: PromptScriptsAPI;
    data: DataAPI;
};

interface Window {
    api: API;
};