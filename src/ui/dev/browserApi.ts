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

export const createBrowserPreviewApi = (): API => {
    let settings = cloneSettings(DEFAULT_APP_SETTINGS);
    let aliases: QuotationStatusAliases = {};
    let margins: CustomMargin[] = [];
    let brands: ItemBrand[] = [];
    let scripts: CustomPromptScript[] = [];
    let newsUnread = false;

    return {
        quotation: {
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
            async getFull() {
                return success(undefined);
            },
            async getByItemValuesId() {
                return failure("Os orçamentos de demonstração não possuem itens detalhados.");
            },
            async create() {
                return failure();
            },
            async duplicate() {
                return failure();
            },
            async delete() {
                return failure();
            },
            async update() {
                return failure();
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
            async update(update) {
                settings = {
                    ...settings,
                    ...update,
                    general: { ...settings.general, ...update.general },
                    appearance: { ...settings.appearance, ...update.appearance },
                    interface: {
                        ...settings.interface,
                        ...update.interface,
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
    };
};

export const installBrowserPreviewApi = () => {
    if (!isBrowserPreview) return;

    window.api = createBrowserPreviewApi();
};
