// tipos centrais do domínio de cotações e itens

// --------------- Quotation ---------------

/** dados da cotação */
type Quotation = {
    id?: number;
    status?: QuotationStatus | undefined;
    notes?: string;
    total_value: number;
    amount: number;
    quotation_freight?: number;
    created_at?: string;
    updated_at?: string;
};

/** status da cotação: 0 = neutro, 1 = verde, 2 = amarelo, 3 = vermelho, 4 = azul, 5 = violeta */
type QuotationStatus = 0 | 1 | 2 | 3 | 4 | 5;

/** dados de um item preparados para inclusão em uma cotação. */
type QuotationItemToAdd = {
    item_reference: ItemReference;
    item_values: Omit<ItemValues, "id" | "item_reference_id" | "created_at" | "updated_at" | "tag"> & {
        tag?: ItemValueTag;
    };
    reference_links: Pick<ReferenceLink, "content">[];
};

/** link da cotação, representando uma associação entre uma cotação e um item */
type QuotationLink = {
    id?: number;
    quotation_id: number;
    item_reference_id: number;
    item_values_id: number;
    created_at?: string;
    updated_at?: string;
};

type ItemReferenceQuotationUsage = {
    quotation_id: number;
};

/** uma linha da cotação completa */
type QuotationDetailLine = {
    quotation_link_id: number;
    item_reference: ItemReference;
    item_values: ItemValues;
    reference_links: ReferenceLink[];
};

/** Cotação completa */
type QuotationFull = {
    quotation: Quotation;
    items: QuotationDetailLine[];
};

type QuotationAttachmentDraftMode = "create" | "edit";

type QuotationAttachment = {
    id: string;
    quotation_id: number;
    position: number;
    storage_name: string;
    original_name: string;
    display_name: string;
    mime_type: string | null;
    size_bytes: number;
    created_at: string;
    availability: "available" | "missing" | "inaccessible";
};

type QuotationAttachmentDraftItem = Omit<QuotationAttachment, "quotation_id" | "created_at"> & {
    staged: boolean;
    removed: boolean;
};

type QuotationAttachmentCopyProgress = {
    draftId: string;
    attachmentId: string;
    fileName: string;
    bytesCopied: number;
    totalBytes: number;
};

// --------------- Order ---------------

type OrderStatus = {
    id: string;
    name: string;
    color: string;
    finalized: boolean;
    position: number;
    is_default: boolean;
};

type OrderStatusConfiguration = {
    statuses: OrderStatus[];
    defaultStatusId: string;
};

type OrderAttachment = {
    id: string;
    storage_name: string;
    original_name: string;
    display_name: string;
    mime_type: string | null;
    size_bytes: number;
    position: number;
    created_at: string;
    availability: "available" | "missing" | "inaccessible";
};

type OrderAttachmentDraftItem = OrderAttachment & {
    staged: boolean;
    removed: boolean;
};

type Order = {
    id: number;
    description: string;
    status_id: string;
    position: number;
    external_reference: string | null;
    brand: string | null;
    margin: string | null;
    margin_note: string | null;
    supplier: string | null;
    supplier_id: number | null;
    supplier_note: string | null;
    carrier: string | null;
    freight_type: "FOB" | "CIF" | null;
    freight_note: string | null;
    payment_condition: string | null;
    attention: string | null;
    notes: string | null;
    request_date: string | null;
    deadline_days: number | null;
    linked_quotation_id: number | null;
    attachments: OrderAttachment[];
    created_at: string;
    updated_at: string;
};

type OrderSummary = Omit<Order, "attachments">;

type OrderEmailSubjectSuffix = "description" | "externalReference" | "orderNumber";

type OrderEmailSettings = {
    subject: string;
    subject_suffix: OrderEmailSubjectSuffix;
    introduction: string;
    include_attachments: boolean;
    include_external_reference: boolean;
    include_notes: boolean;
    include_supplier_note: boolean;
};

type OrderAttachmentInput = {
    id?: string;
    display_name: string;
    mime_type: string | null;
    original_name?: string;
    file_path?: string;
};

type OrderQuotationAttachmentCopyResult = {
    attachments: OrderAttachment[];
    copied: number;
    skipped: number;
};

type OrderAttachmentDraftCopyResult = {
    items: OrderAttachmentDraftItem[];
    copied: number;
    skipped: number;
};

type OrderAttachmentSaveInput = Omit<OrderAttachmentInput, "file_path"> & {
    file?: File;
};

type OrderData = Omit<
    Order,
    "id" | "position" | "attachments" | "created_at" | "updated_at"
> & {
    id?: number;
    attachments: OrderAttachmentInput[];
};

// --------------- Item ---------------

/** referência do item – dados mestres (descrição, código, NCM). Criada uma vez */
type ItemReference = {
    id?: number;
    description: string;
    internal_code?: string;
    manufacturer_code?: string;
    brand_id?: number | null;
    brand_name?: string | null;
    ncm?: string;
    notes?: string;
    created_at?: string;
    updated_at?: string;
};

type ItemBrand = {
    id: number;
    name: string;
    item_count: number;
    created_at?: string;
    updated_at?: string;
};

type SupplierFieldInput = {
    name: string;
    value: string;
};

type SupplierField = SupplierFieldInput & {
    id: number;
    supplier_id: number;
    position: number;
    created_at: string;
    updated_at: string;
};

type Supplier = {
    id: number;
    name: string;
    notes: string | null;
    fields: SupplierField[];
    order_count: number;
    orders: SupplierOrderUsage[];
    created_at: string;
    updated_at: string;
};

type SupplierOrderUsage = {
    id: number;
    description: string;
};

type SupplierCreatePayload = {
    name: string;
    notes?: string | null;
    fields?: SupplierFieldInput[];
};

type SupplierUpdatePayload = SupplierCreatePayload & {
    id: number;
};

type SupplierDeletePayload = {
    id: number;
    expectedOrderCount: number;
};

/** link da referência do item */
type ReferenceLink = {
    id?: number;
    item_reference_id: number;
    content: string;
    created_at?: string;
}

/** tag do valor do item */
type ItemValueTag = 0 | 1 | 2 | 3;

/** tipo de desconto do item */
type ItemDiscountType = "fixed" | "percentage";

/** valores do item – dados de preço, quantidade, impostos, etc. Criados a cada cotação */
type ItemValues = {
    id?: number;
    item_reference_id: number;
    position: number; // posição do item na cotação (ordem)
    quantity: number;
    tag: ItemValueTag; // 0 = sem tag, 1 = tag verde, 2 = tag amarela, 3 = tag vermelha
    unit_price?: number;
    markup?: string;
    purchase_shipping?: number;
    purchase_shipping_before_markup?: boolean;
    customer_shipping?: number;
    customer_shipping_before_markup?: boolean;
    ipi?: number;
    st?: number;
    extra_value?: number;
    discount_value?: number;
    discount_type?: ItemDiscountType;
    boarding?: number; // tempo para embarcar o item
    delivery?: number; // tempo para entregar o item
    created_at?: string;
    updated_at?: string;
};

/** type que apresenta os dados de um item, incluindo referência, valores e links */
type ItemWithReferenceLinks = ItemReference & {
    reference_links: ReferenceLink[];
};

/** dados de referência atualizáveis; campos opcionais podem ser omitidos ou definidos como null para limpar o valor. */
type UpdatableItemReference = Omit<
    ItemReference,
    "internal_code" | "manufacturer_code" | "ncm" | "notes"
> & {
    internal_code?: string | null;
    manufacturer_code?: string | null;
    ncm?: string | null;
    notes?: string | null;
};

/** payload para atualizar a referência do item */
type UpdateItemReferencePayload = {
    item_reference: UpdatableItemReference;
    reference_links: Pick<ReferenceLink, "id" | "content">[];
};

/** type que apresenta os dados de um item */
type ItemData = {
    item_reference: ItemReference;
    item_values: ItemValues;
    reference_links: ReferenceLink[];
};

/** type que apresenta os detalhes de um item */
type ItemDetails = {
    item_with_reference_links: ItemWithReferenceLinks;
    item_values_records: number | undefined;
    latest_price: ItemValues | undefined;
}