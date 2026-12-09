export interface OrderStatus {
    id: string;
    name: string;
    color: string;
    finalized: boolean;
}

export interface OrderAttachmentView {
    id: string;
    name: string;
    sizeBytes: number;
    mimeType: string | null;
    availability?: OrderAttachment['availability'];
    file?: File;
}

export interface OrderView {
    id: string;
    position: number;
    customer: string;
    description: string;
    brand: string;
    requestDate: string | null;
    dueDate: string | null;
    statusId: string;
    reference: string;
    margin: string;
    marginNote: string;
    supplier: string;
    supplierId: number | null;
    supplierNote: string;
    supplierFields: SupplierFieldInput[];
    carrier: string;
    freightType: "FOB" | "CIF" | null;
    freightNote: string;
    paymentCondition: string;
    attention: string;
    notes: string;
    linkedQuotationId: number | null;
    attachments: OrderAttachmentView[];
}

export type OrderDraft = Omit<OrderView, 'attachments' | 'position'> & {
    deadlineDays: number;
};

export const initialOrderStatuses: OrderStatus[] = [
    { id: 'requested', name: 'Solicitado', color: '#4c6ef5', finalized: false },
    { id: 'analysis', name: 'Em análise', color: '#f59f00', finalized: false },
    { id: 'separation', name: 'Em separação', color: '#12b886', finalized: false },
    { id: 'transport', name: 'Em transporte', color: '#7950f2', finalized: false },
    { id: 'delivered', name: 'Finalizado', color: '#20a779', finalized: true },
];

export const orderCustomers = [
    'Cliente ABC',
    'Cliente XYZ',
    'Cliente DEF',
    'Cliente GHI',
    'Cliente JKL',
    'Cliente MNO',
];

const formatDateInput = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

export const parseOrderDateInput = (value: string) => {
    const trimmedValue = value.trim();
    const brazilianDate = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmedValue);
    const isoDate = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmedValue);

    if (!brazilianDate && !isoDate) return null;

    const year = Number(brazilianDate?.[3] ?? isoDate?.[1]);
    const month = Number(brazilianDate?.[2] ?? isoDate?.[2]);
    const day = Number(brazilianDate?.[1] ?? isoDate?.[3]);
    const parsedDate = new Date(year, month - 1, day);

    if (
        parsedDate.getFullYear() !== year
        || parsedDate.getMonth() !== month - 1
        || parsedDate.getDate() !== day
    ) return null;

    return parsedDate;
};

export const normalizeOrderDateInput = (value: unknown) => {
    const date = value instanceof Date
        ? value
        : typeof value === 'string'
            ? parseOrderDateInput(value)
            : null;

    return date ? formatDateInput(date) : '';
};

export const addCalendarDays = (date: string, days: number) => {
    const [year, month, day] = date.split('-').map(Number);
    const shifted = new Date(year, month - 1, day + days);
    return formatDateInput(shifted);
};

export const formatOrderDate = (date: string | null, options?: Intl.DateTimeFormatOptions) => {
    if (!date) return '—';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '—';

    const [year, month, day] = date.split('-').map(Number);
    if (!year || !month || !day) return '—';
    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    if (
        parsedDate.getUTCFullYear() !== year ||
        parsedDate.getUTCMonth() !== month - 1 ||
        parsedDate.getUTCDate() !== day
    ) return '—';

    return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
        ...options,
    }).format(parsedDate);
};

export const differenceInDays = (date: string | null, referenceDate = formatDateInput(new Date())) => {
    if (!date || !referenceDate) return null;

    const toUtc = (value: string) => {
        const [year, month, day] = value.split('-').map(Number);
        return Date.UTC(year, month - 1, day);
    };

    return Math.round((toUtc(date) - toUtc(referenceDate)) / 86_400_000);
};

export const getTodayDateInput = () => formatDateInput(new Date());
