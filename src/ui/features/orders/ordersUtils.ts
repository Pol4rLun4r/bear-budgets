import type { CSSProperties } from 'react';

import {
    addCalendarDays,
    getTodayDateInput,
    type OrderDraft,
    type OrderView,
} from './ordersData';

export type StatusStyle = CSSProperties & { '--status-color': string };
export type OrderPageData = PaginatedResult<OrderView>;

export const hasOrderDraftContent = (
    draft: OrderDraft,
    attachments: OrderAttachmentDraftItem[],
) => Boolean(
    draft.description.trim()
    || draft.customer
    || draft.brand
    || draft.reference.trim()
    || draft.margin.trim()
    || draft.marginNote.trim()
    || draft.supplier.trim()
    || draft.supplierNote.trim()
    || draft.paymentCondition.trim()
    || draft.attention.trim()
    || draft.notes.trim()
    || draft.linkedQuotationId
    || attachments.some((attachment) => !attachment.removed)
    || draft.requestDate !== getTodayDateInput()
    || draft.deadlineDays !== 12,
);

export const orderToDraft = (order: OrderView): OrderDraft => {
    const requestTimestamp = order.requestDate
        ? new Date(`${order.requestDate}T00:00:00Z`).getTime()
        : undefined;
    const dueTimestamp = order.dueDate
        ? new Date(`${order.dueDate}T00:00:00Z`).getTime()
        : undefined;

    return {
        id: order.id,
        customer: order.customer,
        description: order.description,
        brand: order.brand,
        requestDate: order.requestDate,
        dueDate: order.dueDate,
        statusId: order.statusId,
        reference: order.reference,
        margin: order.margin,
        marginNote: order.marginNote,
        supplier: order.supplier,
        supplierId: order.supplierId,
        supplierNote: order.supplierNote,
        supplierFields: order.supplierFields,
        carrier: order.carrier,
        freightType: order.freightType,
        freightNote: order.freightNote,
        paymentCondition: order.paymentCondition,
        attention: order.attention,
        notes: order.notes,
        linkedQuotationId: order.linkedQuotationId,
        deadlineDays: requestTimestamp === undefined || dueTimestamp === undefined
            ? 12
            : Math.round((dueTimestamp - requestTimestamp) / 86_400_000),
    };
};

export const toOrderView = (order: Order | OrderSummary): OrderView => ({
    id: String(order.id),
    position: order.position,
    customer: '',
    description: order.description,
    brand: order.brand ?? '',
    requestDate: order.request_date,
    dueDate: order.request_date && order.deadline_days !== null
        ? addCalendarDays(order.request_date, order.deadline_days)
        : null,
    statusId: order.status_id,
    reference: order.external_reference ?? '',
    margin: order.margin ?? '',
    marginNote: order.margin_note ?? '',
    supplier: order.supplier ?? '',
    supplierId: order.supplier_id,
    supplierNote: order.supplier_note ?? '',
    supplierFields: [],
    carrier: order.carrier ?? '',
    freightType: order.freight_type,
    freightNote: order.freight_note ?? '',
    paymentCondition: order.payment_condition ?? '',
    attention: order.attention ?? '',
    notes: order.notes ?? '',
    linkedQuotationId: order.linked_quotation_id,
    attachments: ('attachments' in order ? order.attachments : []).map((attachment) => ({
        id: attachment.id,
        name: attachment.display_name,
        sizeBytes: attachment.size_bytes,
        mimeType: attachment.mime_type,
        availability: attachment.availability,
    })),
});

export const toOrderPayload = (draft: OrderDraft) => ({
    description: draft.description,
    status_id: draft.statusId,
    external_reference: draft.reference,
    brand: draft.brand,
    margin: draft.margin,
    margin_note: draft.marginNote,
    supplier: draft.supplier,
    supplier_id: draft.supplierId,
    supplier_note: draft.supplierNote,
    carrier: draft.carrier,
    freight_type: draft.freightType,
    freight_note: draft.freightNote,
    payment_condition: draft.paymentCondition,
    attention: draft.attention,
    notes: draft.notes,
    request_date: draft.requestDate || null,
    deadline_days: draft.deadlineDays,
    linked_quotation_id: draft.linkedQuotationId,
    attachments: [],
});

export const statusColorStyle = (color: string): StatusStyle => ({
    '--status-color': color,
});

export const getDeadlineLabel = (days: number | null) => {
    if (days === null) return 'Sem previsão';
    if (days < 0) return `Atrasado ${Math.abs(days)} ${Math.abs(days) === 1 ? 'dia' : 'dias'}`;
    if (days === 0) return 'Entrega hoje';
    return `${days} ${days === 1 ? 'dia restante' : 'dias restantes'}`;
};
