import { createSelector } from '@reduxjs/toolkit';

import type { RootState } from '@/app/store';
import type { OrderView, OrderDraft } from './ordersData';

const selectEditDraft = (state: RootState) => state.orders.editDraft;
const selectEditOriginal = (state: RootState) => state.orders.editOriginal;
const selectEditAttachments = (state: RootState) => state.orders.attachments.edit;

export const selectOrderCreateDraft = (state: RootState) => state.orders.createDraft;
export const selectOrderEditDraft = selectEditDraft;
export const selectOrderEditOriginal = selectEditOriginal;
export const selectOrderConfirmEditClose = (state: RootState) => state.orders.confirmEditClose;

const normalizeDraft = (draft: OrderDraft) => ({
    description: draft.description,
    brand: draft.brand,
    requestDate: draft.requestDate,
    dueDate: draft.dueDate,
    statusId: draft.statusId,
    reference: draft.reference,
    margin: draft.margin,
    marginNote: draft.marginNote,
    supplier: draft.supplier,
    supplierId: draft.supplierId,
    supplierNote: draft.supplierNote,
    supplierFields: draft.supplierFields,
    carrier: draft.carrier,
    freightType: draft.freightType,
    freightNote: draft.freightNote,
    paymentCondition: draft.paymentCondition,
    attention: draft.attention,
    notes: draft.notes,
    linkedQuotationId: draft.linkedQuotationId,
    deadlineDays: draft.deadlineDays,
});

export const hasOrderDraftChanges = (
    draft: OrderDraft,
    original: OrderView,
    attachments: {
        items: OrderAttachmentDraftItem[];
        originalItems: OrderAttachmentDraftItem[];
        mutating: boolean;
        status: 'idle' | 'loading' | 'ready' | 'error';
    },
) => {
    if (JSON.stringify(normalizeDraft(draft)) !== JSON.stringify(normalizeDraft({
        ...original,
        deadlineDays: original.requestDate && original.dueDate
            ? Math.round((
                new Date(`${original.dueDate}T00:00:00Z`).getTime()
                - new Date(`${original.requestDate}T00:00:00Z`).getTime()
            ) / 86_400_000)
            : 12,
    }))) return true;

    const originalById = new Map(attachments.originalItems.map((item) => [item.id, item]));
    if (attachments.items.length !== attachments.originalItems.length) return true;
    if (attachments.items.some((item, index) => {
        const originalItem = originalById.get(item.id);
        return item.staged
            || item.removed
            || !originalItem
            || item.display_name !== originalItem.display_name
            || item.position !== index;
    })) return true;

    return attachments.mutating || attachments.status === 'loading';
};

export const selectOrderEditHasChanges = createSelector(
    [selectEditDraft, selectEditOriginal, selectEditAttachments],
    (draft, original, attachments) =>
        Boolean(draft && original && hasOrderDraftChanges(draft, original, attachments)),
);

export const selectOrderAttachmentDraft = (
    state: RootState,
    scope: 'create' | 'edit',
) => state.orders.attachments[scope];

export const selectOrderCreateAttachmentDraft = (state: RootState) =>
    state.orders.attachments.create;

export const selectOrderEditAttachmentDraft = (state: RootState) =>
    state.orders.attachments.edit;

export const selectOrderAttachmentDraftBusy = createSelector(
    [selectOrderAttachmentDraft],
    (attachments) => attachments.status === 'loading' || attachments.mutating,
);
