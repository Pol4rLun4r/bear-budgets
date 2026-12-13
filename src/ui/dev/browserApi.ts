import { DEFAULT_APP_SETTINGS, cloneSettings } from "../../electron/app/settings/defaults";

export const isBrowserPreview = import.meta.env.DEV &&
    typeof window !== "undefined" &&
    typeof window.api === "undefined";

const previewError = "Esta ação não está disponível na prévia do navegador. Execute o aplicativo no Electron para salvar dados.";

const failure = <T>(message = previewError): Result<T> => ({
    success: false,
    data: message,
});

const success = <T>(data: T): Result<T> => ({
    success: true,
    data,
});

const copyWithLegacyClipboard = ({ text, html }: ClipboardWritePayload) => {
    const clipboardElement = html === undefined
        ? document.createElement("textarea")
        : document.createElement("div");
    clipboardElement.style.position = "fixed";
    clipboardElement.style.left = "-9999px";
    clipboardElement.style.top = "0";
    clipboardElement.style.opacity = "0";

    if (clipboardElement instanceof HTMLTextAreaElement) {
        clipboardElement.value = text;
        clipboardElement.readOnly = true;
    } else {
        clipboardElement.contentEditable = "true";
        clipboardElement.innerHTML = html ?? "";
    }

    document.body.append(clipboardElement);
    if (clipboardElement instanceof HTMLTextAreaElement) {
        clipboardElement.focus();
        clipboardElement.select();
    } else {
        const range = document.createRange();
        range.selectNodeContents(clipboardElement);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
    }

    let copied: boolean;
    try {
        copied = document.execCommand("copy");
    } finally {
        clipboardElement.remove();
        window.getSelection()?.removeAllRanges();
    }

    if (!copied) throw new Error("O navegador não permitiu copiar para a área de transferência.");
};

const writeBrowserClipboard = async (payload: ClipboardWritePayload) => {
    try {
        if (
            payload.html !== undefined
            && navigator.clipboard?.write
            && typeof ClipboardItem !== "undefined"
        ) {
            await navigator.clipboard.write([
                new ClipboardItem({
                    "text/html": new Blob([payload.html], { type: "text/html" }),
                    "text/plain": new Blob([payload.text], { type: "text/plain" }),
                }),
            ]);
            return;
        }

        await navigator.clipboard.writeText(payload.text);
    } catch {
        copyWithLegacyClipboard(payload);
    }
};

const demoQuotations: Quotation[] = [
    {
        id: 1001,
        status: 0,
        notes: "Orçamento de demonstração — em análise",
        amount: 4,
        total_value: 2840,
        created_at: "2026-07-25 12:00:00",
        updated_at: "2026-07-28 15:30:00",
    },
    {
        id: 1002,
        status: 1,
        notes: "Orçamento de demonstração — aprovado",
        amount: 8,
        total_value: 7150.5,
        created_at: "2026-08-20 12:00:00",
        updated_at: "2026-08-29 10:15:00",
    },
    {
        id: 1003,
        status: 2,
        notes: "Orçamento de demonstração — aguardando retorno",
        amount: 3,
        total_value: 1980.75,
        created_at: "2026-09-18 12:00:00",
        updated_at: "2026-09-27 09:00:00",
    },
    {
        id: 1004,
        status: 3,
        notes: "Orçamento de demonstração — recusado",
        amount: 5,
        total_value: 4260,
        created_at: "2026-10-15 12:00:00",
        updated_at: "2026-10-22 14:45:00",
    },
    {
        id: 1005,
        status: 4,
        notes: "Orçamento de demonstração — enviado",
        amount: 2,
        total_value: 915.2,
        created_at: "2026-11-10 12:00:00",
        updated_at: "2026-11-21 11:20:00",
    },
];

const filterDemoQuotations = (filter?: string | QuotationSummaryFilter) => {
    const search = typeof filter === "string" ? filter : filter?.query;
    const status = typeof filter === "object" ? filter?.status : undefined;
    const query = search?.trim().toLocaleLowerCase();

    return demoQuotations.filter((quotation) => (
        (status === undefined || quotation.status === status) &&
        (!query ||
            String(quotation.id).includes(query) ||
            quotation.notes?.toLocaleLowerCase().includes(query))
    ));
};

const getDemoDashboardMetrics = (month: string): QuotationDashboardData => {
    const statuses: QuotationDashboardData["statuses"] = ([0, 1, 2, 3, 4, 5] as const).map(
        (status) => {
            const matchingQuotations = demoQuotations.filter(
                (quotation) => (quotation.status ?? 0) === status,
            );
            return {
                status,
                quotationCount: matchingQuotations.length,
                totalValue: matchingQuotations.reduce(
                    (total, quotation) => total + quotation.total_value,
                    0,
                ),
            };
        },
    );
    const monthsByKey = new Map<string, QuotationDashboardData["months"][number]>();

    demoQuotations.forEach((quotation) => {
        const month = quotation.created_at?.slice(0, 7);
        if (!month) return;

        const current = monthsByKey.get(month) ?? {
            month,
            quotationCount: 0,
            totalValue: 0,
        };
        current.quotationCount += 1;
        current.totalValue += quotation.total_value;
        monthsByKey.set(month, current);
    });

    const dailyByDate = new Map<string, QuotationDashboardData["daily"][number]>();

    demoQuotations.forEach((quotation) => {
        const date = quotation.created_at?.slice(0, 10);
        if (!date) return;

        const current = dailyByDate.get(date) ?? {
            date,
            quotationCount: 0,
            totalValue: 0,
        };
        current.quotationCount += 1;
        current.totalValue += quotation.total_value;
        dailyByDate.set(date, current);
    });

    const [year, monthNumber] = month.split("-").map(Number);
    const daysInMonth = new Date(year, monthNumber, 0).getDate();
    const daily = Array.from({ length: daysInMonth }, (_, index) => {
        const date = new Date(year, monthNumber - 1, index + 1);
        const key = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0"),
        ].join("-");

        return dailyByDate.get(key) ?? {
            date: key,
            quotationCount: 0,
            totalValue: 0,
        };
    });

    return {
        quotationCount: demoQuotations.length,
        totalValue: demoQuotations.reduce(
            (total, quotation) => total + quotation.total_value,
            0,
        ),
        statuses,
        months: [...monthsByKey.values()].sort((first, second) =>
            first.month.localeCompare(second.month),
        ),
        daily,
    };
};

export const createBrowserPreviewApi = (): API => {
    let settings = cloneSettings(DEFAULT_APP_SETTINGS);
    let aliases: QuotationStatusAliases = {};
    let margins: CustomMargin[] = [];
    let paymentConditions: string[] = [];
    let orderEmailSettings: OrderEmailSettings = {
        subject: "Pedido de venda",
        subject_suffix: "description",
        introduction: "",
        include_attachments: true,
        include_external_reference: true,
        include_notes: true,
        include_supplier_note: true,
    };
    let brands: ItemBrand[] = [];
    let suppliers: Supplier[] = [];
    let demoOrders: Order[] = [];
    let scripts: CustomPromptScript[] = [];
    let newsUnread = false;
    const orderAttachmentDrafts = new Map<string, OrderAttachmentDraftItem[]>();
    const getOrderAttachmentDraft = (draftId: string) => {
        const items = orderAttachmentDrafts.get(draftId);
        if (!items) throw new Error("O rascunho de anexos não existe mais.");
        return items;
    };

    return {
        orders: {
            async list(filter = {}) {
                const orders = filter.linkedQuotationIds === undefined
                    ? demoOrders
                    : demoOrders.filter((order) =>
                        order.linked_quotation_id !== null
                        && filter.linkedQuotationIds?.includes(order.linked_quotation_id));
                return success<Order[]>(orders);
            },
            async listPage(filter) {
                const items = demoOrders.map((order) => ({ ...order })) as OrderSummary[];
                const start = (filter.page - 1) * 20;
                return success({
                    items: items.slice(start, start + 20),
                    page: filter.page,
                    pageSize: 20,
                    totalCount: items.length,
                });
            },
            async listStatusPage(filter) {
                const items = demoOrders
                    .filter((order) => !filter.statusId || order.status_id === filter.statusId)
                    .map((order) => ({ ...order })) as OrderSummary[];
                const start = (filter.page - 1) * 10;
                return success({
                    items: items.slice(start, start + 10),
                    page: filter.page,
                    pageSize: 10,
                    totalCount: items.length,
                });
            },
            async listCalendarRange() {
                return success<OrderSummary[]>(demoOrders as OrderSummary[]);
            },
            async getStatuses() {
                const statuses: OrderStatus[] = [
                    { id: "requested", name: "Solicitado", color: "#4c6ef5", finalized: false, position: 0, is_default: true },
                    { id: "analysis", name: "Em análise", color: "#f59f00", finalized: false, position: 1, is_default: false },
                    { id: "separation", name: "Em separação", color: "#12b886", finalized: false, position: 2, is_default: false },
                    { id: "transport", name: "Em transporte", color: "#7950f2", finalized: false, position: 3, is_default: false },
                    { id: "delivered", name: "Finalizado", color: "#20a779", finalized: true, position: 4, is_default: false },
                ];
                return { statuses, defaultStatusId: "requested" };
            },
            async saveStatuses() {
                return failure<OrderStatusConfiguration>();
            },
            async create(payload) {
                const now = new Date().toISOString();
                const selectedSupplier = payload.supplier_id
                    ? suppliers.find((supplier) => supplier.id === payload.supplier_id)
                    : undefined;
                const order: Order = {
                    id: demoOrders.length + 1,
                    description: payload.description,
                    status_id: payload.status_id ?? "requested",
                    position: demoOrders.filter((item) => item.status_id === (payload.status_id ?? "requested")).length,
                    external_reference: payload.external_reference ?? null,
                    brand: payload.brand ?? null,
                    margin: payload.margin ?? null,
                    margin_note: payload.margin_note ?? null,
                    supplier: selectedSupplier?.name ?? payload.supplier ?? null,
                    supplier_id: payload.supplier_id ?? null,
                    supplier_note: payload.supplier_note ?? null,
                    carrier: payload.carrier ?? null,
                    freight_type: payload.freight_type ?? null,
                    freight_note: payload.freight_note ?? null,
                    payment_condition: payload.payment_condition ?? null,
                    attention: payload.attention ?? null,
                    notes: payload.notes ?? null,
                    request_date: payload.request_date ?? null,
                    deadline_days: payload.deadline_days ?? null,
                    linked_quotation_id: payload.linked_quotation_id ?? null,
                    attachments: [],
                    created_at: now,
                    updated_at: now,
                };
                demoOrders = [...demoOrders, order];
                if (payload.supplier_id) {
                    suppliers = suppliers.map((supplier) => supplier.id === payload.supplier_id
                        ? { ...supplier, order_count: supplier.order_count + 1, orders: [...supplier.orders, { id: order.id, description: order.description }] }
                        : supplier);
                }
                return success(order);
            },
            async update(payload) {
                const existing = demoOrders.find((order) => order.id === payload.id);
                if (!existing) return failure<Order | undefined>("O pedido não foi encontrado.");
                const selectedSupplier = payload.supplier_id
                    ? suppliers.find((supplier) => supplier.id === payload.supplier_id)
                    : undefined;
                const updated: Order = {
                    ...existing,
                    description: payload.description,
                    status_id: payload.status_id ?? existing.status_id,
                    external_reference: payload.external_reference ?? null,
                    brand: payload.brand ?? null,
                    margin: payload.margin ?? null,
                    margin_note: payload.margin_note ?? null,
                    supplier: selectedSupplier?.name ?? payload.supplier ?? null,
                    supplier_id: payload.supplier_id ?? null,
                    supplier_note: payload.supplier_note ?? null,
                    carrier: payload.carrier ?? null,
                    freight_type: payload.freight_type ?? null,
                    freight_note: payload.freight_note ?? null,
                    payment_condition: payload.payment_condition ?? null,
                    attention: payload.attention ?? null,
                    notes: payload.notes ?? null,
                    request_date: payload.request_date ?? null,
                    deadline_days: payload.deadline_days ?? null,
                    linked_quotation_id: payload.linked_quotation_id ?? null,
                    updated_at: new Date().toISOString(),
                };
                demoOrders = demoOrders.map((order) => order.id === payload.id ? updated : order);
                return success(updated);
            },
            async delete() {
                return failure<boolean>();
            },
            async move() {
                return failure<Order | undefined>();
            },
            async copyQuotationAttachments() {
                return failure<OrderQuotationAttachmentCopyResult>();
            },
            async openAttachment() {
                return;
            },
            onOpenError() {
                return () => undefined;
            },
            async createAttachmentDraft() {
                const id = crypto.randomUUID();
                orderAttachmentDrafts.set(id, []);
                return { id, items: [] };
            },
            async getAttachmentDraft(draftId) {
                return getOrderAttachmentDraft(draftId);
            },
            async addAttachmentFiles(draftId, files, replaceExisting = false) {
                const items = getOrderAttachmentDraft(draftId);
                const names = new Set(files.map((file) => file.name.normalize("NFC").toLowerCase()));
                const retained = items.filter((item) =>
                    !names.has(item.display_name.normalize("NFC").toLowerCase()));
                const additions = files.map((file, index): OrderAttachmentDraftItem => ({
                    id: crypto.randomUUID(),
                    storage_name: crypto.randomUUID(),
                    original_name: file.name,
                    display_name: file.name,
                    mime_type: file.type || null,
                    size_bytes: file.size,
                    position: retained.length + index,
                    created_at: new Date().toISOString(),
                    availability: "available",
                    staged: true,
                    removed: false,
                }));
                const next = replaceExisting ? [...retained, ...additions] : [...items, ...additions];
                orderAttachmentDrafts.set(draftId, next);
                return next;
            },
            async addClipboardImages() {
                throw new Error(previewError);
            },
            async pasteClipboardImage() {
                throw new Error(previewError);
            },
            async renameAttachment(draftId, attachmentId, displayName) {
                const next = getOrderAttachmentDraft(draftId).map((item) => item.id === attachmentId
                    ? { ...item, display_name: displayName, removed: false }
                    : item);
                orderAttachmentDrafts.set(draftId, next);
                return next;
            },
            async removeAttachment(draftId, attachmentId) {
                const next = getOrderAttachmentDraft(draftId).filter((item) =>
                    !(item.id === attachmentId && item.staged)).map((item) =>
                    item.id === attachmentId ? { ...item, removed: true } : item);
                orderAttachmentDrafts.set(draftId, next);
                return next;
            },
            async reorderAttachments(draftId, attachmentIds) {
                const items = getOrderAttachmentDraft(draftId);
                const order = new Map(attachmentIds.map((id, index) => [id, index]));
                const next = [...items].sort((a, b) =>
                    (order.get(a.id) ?? a.position) - (order.get(b.id) ?? b.position))
                    .map((item, position) => ({ ...item, position }));
                orderAttachmentDrafts.set(draftId, next);
                return next;
            },
            async discardAttachmentDraft(draftId) {
                return orderAttachmentDrafts.delete(draftId);
            },
            async copyQuotationAttachmentsToDraft(draftId) {
                return {
                    items: getOrderAttachmentDraft(draftId),
                    copied: 0,
                    skipped: 0,
                };
            },
            async exportAttachmentDraft(draftId) {
                getOrderAttachmentDraft(draftId);
                return null;
            },
            openDraftAttachment() {
                return;
            },
            async showDraftAttachmentInFolder() {
                return false;
            },
            async showInFolder() {
                return false;
            },
            async exportAttachments() {
                return null;
            },
        },
        clipboard: {
            write: writeBrowserClipboard,
        },
        quotation: {
            async getNextId() {
                const lastId = Math.max(0, ...demoQuotations.map(({ id }) => id ?? 0));
                return success(lastId + 1);
            },
            async getDashboardMetrics(month) {
                if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) {
                    return failure("O mês deve estar no formato AAAA-MM.");
                }
                return success(getDemoDashboardMetrics(month));
            },
            async getAllSummary(filter) {
                return success(filterDemoQuotations(filter));
            },
            async getSummaryPage(filter) {
                const quotations = filterDemoQuotations(filter);
                const pageSize = 20;
                const start = (filter.page - 1) * pageSize;

                return success({
                    items: quotations.slice(start, start + pageSize),
                    page: filter.page,
                    pageSize,
                    totalCount: quotations.length,
                });
            },
            async getFull(quotationId: Quotation["id"]) {
                const quotation = demoQuotations.find((item) => item.id === quotationId);
                if (!quotation) return success(undefined);

                return success({
                    quotation: { ...quotation },
                    items: [],
                });
            },
            async getByItemValuesId() {
                return failure("Os orçamentos de demonstração não possuem itens detalhados.");
            },
            async create(): Promise<
                Result<CreateQuotationResult> & { warnings?: string[] }
            > {
                return failure<CreateQuotationResult>();
            },
            async duplicate() {
                return failure();
            },
            async delete() {
                return failure();
            },
            async update() {
                return failure<QuotationFull | undefined>();
            },
        },
        attachments: {
            async createDraft() {
                return { id: crypto.randomUUID() };
            },
            async addFiles() {
                throw new Error(previewError);
            },
            async addClipboardImages() {
                throw new Error(previewError);
            },
            async pasteClipboardImage() {
                throw new Error(previewError);
            },
            async getDraft() {
                return [];
            },
            async rename() {
                throw new Error(previewError);
            },
            async remove() {
                throw new Error(previewError);
            },
            async reorder() {
                throw new Error(previewError);
            },
            async discardDraft() {
                return true;
            },
            async commitDraft(_draftId, quotationId) {
                return { committed: 0, quotationId };
            },
            async list() {
                return [];
            },
            async export() {
                return null;
            },
            async open() {
                throw new Error(previewError);
            },
            onOpenError() {
                return () => {};
            },
            async showInFolder() {
                throw new Error(previewError);
            },
            onCopyProgress() {
                return () => {};
            },
        },
        item: {
            async searchDescription() {
                return success([]);
            },
            async findItemReferences() {
                return success([]);
            },
            async getReferencesPage(filter) {
                return success({
                    items: [],
                    page: filter.page,
                    pageSize: 20,
                    totalCount: 0,
                });
            },
            async getReferenceLinks() {
                return success([]);
            },
            async getAllValuesByReferenceId() {
                return success([]);
            },
            async getValuesById() {
                return failure("Os itens não estão disponíveis na prévia do navegador.");
            },
            async getDetailsByReferenceId() {
                return success(undefined);
            },
            async updateReference() {
                return failure();
            },
            async deleteReference() {
                throw new Error(previewError);
            },
        },
        suppliers: {
            async getAll() {
                return success(suppliers);
            },
            async getById(id) {
                return success(suppliers.find((supplier) => supplier.id === id));
            },
            async search(query) {
                const normalized = query.trim().normalize("NFKC").toLocaleLowerCase();
                return success(normalized
                    ? suppliers.filter((supplier) => supplier.name.normalize("NFKC").toLocaleLowerCase().includes(normalized))
                    : suppliers);
            },
            async create(payload) {
                const duplicate = suppliers.find((supplier) =>
                    supplier.name.normalize("NFKC").toLocaleLowerCase()
                    === payload.name.normalize("NFKC").toLocaleLowerCase()
                );
                if (duplicate) return failure("Já existe um fornecedor com esse nome.");

                const id = Date.now();
                const now = new Date().toISOString();
                const supplier: Supplier = {
                    id,
                    name: payload.name.trim(),
                    notes: payload.notes?.trim() || null,
                    fields: (payload.fields ?? []).map((field, position) => ({
                        id: id * 100 + position,
                        supplier_id: id,
                        name: field.name.trim(),
                        value: field.value.trim(),
                        position,
                        created_at: now,
                        updated_at: now,
                    })),
                    order_count: 0,
                    orders: [],
                    created_at: now,
                    updated_at: now,
                };
                suppliers = [...suppliers, supplier];
                return success(supplier);
            },
            async update(payload) {
                const existing = suppliers.find((supplier) => supplier.id === payload.id);
                if (!existing) return failure("O fornecedor não foi encontrado.");
                const now = new Date().toISOString();
                const updated: Supplier = {
                    ...existing,
                    name: payload.name.trim(),
                    notes: payload.notes?.trim() || null,
                    fields: (payload.fields ?? []).map((field, position) => ({
                        id: existing.id * 100 + position,
                        supplier_id: existing.id,
                        name: field.name.trim(),
                        value: field.value.trim(),
                        position,
                        created_at: now,
                        updated_at: now,
                    })),
                    updated_at: now,
                };
                suppliers = suppliers.map((supplier) => supplier.id === payload.id ? updated : supplier);
                return success(updated);
            },
            async delete(payload) {
                const supplier = suppliers.find((entry) => entry.id === payload.id);
                if (!supplier) return failure("O fornecedor não foi encontrado.");
                if (supplier.order_count > 0) {
                    return failure("Não é possível excluir este fornecedor enquanto houver pedidos associados.");
                }
                suppliers = suppliers.filter((entry) => entry.id !== payload.id);
                return success({ deleted: true, order_count: 0 });
            },
        },
        brands: {
            async getAll() {
                return success(brands);
            },
            async create(name) {
                const brand = { id: Date.now(), name, item_count: 0 };
                brands = [...brands, brand];
                return success(brand);
            },
            async rename({ id, name }) {
                const brand = brands.find((entry) => entry.id === id);
                if (!brand) return failure("A marca não existe na prévia do navegador.");
                brand.name = name;
                return success(brand);
            },
            async delete({ id }) {
                const brand = brands.find((entry) => entry.id === id);
                if (!brand) return failure("A marca não existe na prévia do navegador.");
                brands = brands.filter((entry) => entry.id !== id);
                return success({ deleted: true, item_count: 0 });
            },
        },
        window: {
            async minimize() {},
            async maximizeToggle() {},
            async close() {},
        },
        updates: {
            async getState() {
                return { status: "unsupported" };
            },
            onStateChange() {
                return () => {};
            },
            async download() {
                throw new Error("Atualizações não estão disponíveis na prévia do navegador.");
            },
            async install() {
                throw new Error("Atualizações não estão disponíveis na prévia do navegador.");
            },
        },
        news: {
            async getState() {
                return { version: __APP_VERSION__, unread: newsUnread };
            },
            async markRead() {
                newsUnread = false;
            },
        },
        settings: {
            async get() {
                return cloneSettings(settings);
            },
            async consumeStartupAfterimage() {
                return null;
            },
            async update(update) {
                settings = {
                    ...settings,
                    ...update,
                    general: { ...settings.general, ...update.general },
                    appearance: { ...settings.appearance, ...update.appearance },
                    interface: {
                        ...settings.interface,
                        ...update.interface,
                        budgetHeaderPosition:
                            update.interface?.budgetHeaderPosition
                            ?? settings.interface.budgetHeaderPosition,
                        budgetCustomizationPosition:
                            update.interface?.budgetCustomizationPosition
                            ?? settings.interface.budgetCustomizationPosition,
                        budgetTable: {
                            ...settings.interface.budgetTable,
                            ...update.interface?.budgetTable,
                        },
                        itemForm: {
                            ...settings.interface.itemForm,
                            ...update.interface?.itemForm,
                            itemReference: {
                                ...settings.interface.itemForm.itemReference,
                                ...update.interface?.itemForm?.itemReference,
                            },
                            itemValues: {
                                ...settings.interface.itemForm.itemValues,
                                ...update.interface?.itemForm?.itemValues,
                            },
                        },
                    },
                };
                return cloneSettings(settings);
            },
        },
        margins: {
            async get() {
                return margins;
            },
            async add(margin) {
                margins = [...margins, { ...margin, id: crypto.randomUUID() }];
                return margins;
            },
            async remove(id) {
                margins = margins.filter((margin) => margin.id !== id);
                return margins;
            },
        },
        paymentConditions: {
            async get() {
                return paymentConditions;
            },
            async add(condition) {
                const normalizedCondition = condition.trim();
                if (!normalizedCondition || paymentConditions.length >= 100) {
                    throw new Error('Condição de pagamento inválida.');
                }
                if (paymentConditions.some((savedCondition) =>
                    savedCondition.toLowerCase() === normalizedCondition.toLowerCase())) {
                    throw new Error('Essa condição de pagamento já existe.');
                }
                paymentConditions = [...paymentConditions, normalizedCondition];
                return paymentConditions;
            },
            async remove(condition) {
                paymentConditions = paymentConditions.filter((savedCondition) =>
                    savedCondition.toLowerCase() !== condition.toLowerCase());
                return paymentConditions;
            },
        },
        orderEmailSettings: {
            async get() {
                return { ...orderEmailSettings };
            },
            async update(settings) {
                orderEmailSettings = {
                    ...settings,
                    subject: settings.subject.trim(),
                    introduction: settings.introduction.trim(),
                };
                return { ...orderEmailSettings };
            },
        },
        quotationStatusAliases: {
            async get() {
                return aliases;
            },
            async set({ status, alias }) {
                const next = { ...aliases };
                if (alias) next[status] = alias;
                else delete next[status];
                aliases = next;
                return aliases;
            },
        },
        promptScripts: {
            async get() {
                return scripts;
            },
            async add(script) {
                scripts = [...scripts, { ...script, id: crypto.randomUUID() }];
                return scripts;
            },
            async update(script) {
                scripts = scripts.map((entry) => entry.id === script.id ? script : entry);
                return scripts;
            },
            async remove(id) {
                scripts = scripts.filter((script) => script.id !== id);
                return scripts;
            },
        },
        data: {
            async getBackupState() {
                return {
                    enabled: false,
                    transferAvailable: false,
                    developmentMode: true,
                    dataDirectory: "",
                    directory: "",
                    backups: [],
                };
            },
            async createBackup() {
                throw new Error(previewError);
            },
            async restoreBackup() {
                throw new Error(previewError);
            },
            async exportTransfer() {
                throw new Error(previewError);
            },
            async importTransfer() {
                throw new Error(previewError);
            },
        },
    };
};

export const installBrowserPreviewApi = () => {
    if (!isBrowserPreview) return;

    window.api = createBrowserPreviewApi();
};
