import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

import {
    addCalendarDays,
    getTodayDateInput,
    initialOrderStatuses,
    type OrderView,
    type OrderDraft,
} from './ordersData';

interface OrdersState {
    createDraft: OrderDraft;
    editDraft: OrderDraft | null;
    editOriginal: OrderView | null;
    pendingOpenOrder: OrderView | null;
    confirmEditClose: boolean;
    createOpened: boolean;
    createFromQuotationId: number | null;
    attachments: {
        create: OrderAttachmentDraftState;
        edit: OrderAttachmentDraftState;
    };
}

export interface OrderAttachmentDraftState {
    draftId: string | null;
    orderId: number | null;
    items: OrderAttachmentDraftItem[];
    originalItems: OrderAttachmentDraftItem[];
    status: 'idle' | 'loading' | 'ready' | 'error';
    error: string | null;
    mutating: boolean;
}

const createEmptyAttachmentState = (): OrderAttachmentDraftState => ({
    draftId: null,
    orderId: null,
    items: [],
    originalItems: [],
    status: 'idle',
    error: null,
    mutating: false,
});

const createBlankDraft = (statusId: string): OrderDraft => {
    const requestDate = getTodayDateInput();

    return {
        id: '',
        customer: '',
        description: '',
        brand: '',
        requestDate,
        dueDate: addCalendarDays(requestDate, 12),
        statusId,
        reference: '',
        margin: '',
        marginNote: '',
        supplier: '',
        supplierId: null,
        supplierNote: '',
        supplierFields: [],
        carrier: '',
        freightType: null,
        freightNote: '',
        paymentCondition: '',
        attention: '',
        notes: '',
        linkedQuotationId: null,
        deadlineDays: 12,
    };
};

const initialState: OrdersState = {
    createDraft: createBlankDraft(initialOrderStatuses[0].id),
    editDraft: null,
    editOriginal: null,
    pendingOpenOrder: null,
    confirmEditClose: false,
    createOpened: false,
    createFromQuotationId: null,
    attachments: {
        create: createEmptyAttachmentState(),
        edit: createEmptyAttachmentState(),
    },
};

const ordersSlice = createSlice({
    name: 'orders',
    initialState,
    reducers: {
        setCreateDraft: (state, action: PayloadAction<OrderDraft>) => {
            state.createDraft = action.payload;
        },
        setCreateOpened: (state, action: PayloadAction<boolean>) => {
            state.createOpened = action.payload;
        },
        requestCreateFromQuotation: (state, action: PayloadAction<number>) => {
            state.createFromQuotationId = action.payload;
        },
        clearCreateFromQuotationRequest: (state) => {
            state.createFromQuotationId = null;
        },
        resetCreateDraft: (state, action: PayloadAction<string>) => {
            state.createDraft = createBlankDraft(action.payload);
        },
        setEditDraft: (state, action: PayloadAction<{ draft: OrderDraft; original: OrderView }>) => {
            state.editDraft = action.payload.draft;
            state.editOriginal = action.payload.original;
            state.confirmEditClose = false;
        },
        requestOpenOrder: (state, action: PayloadAction<OrderView>) => {
            state.pendingOpenOrder = action.payload;
        },
        clearOpenOrderRequest: (state) => {
            state.pendingOpenOrder = null;
        },
        updateEditDraft: (state, action: PayloadAction<OrderDraft>) => {
            state.editDraft = action.payload;
        },
        clearEditDraft: (state) => {
            state.editDraft = null;
            state.editOriginal = null;
            state.confirmEditClose = false;
        },
        setAttachmentDraftLoading: (state, action: PayloadAction<{
            scope: 'create' | 'edit';
            status: OrderAttachmentDraftState['status'];
            error?: string | null;
        }>) => {
            const target = state.attachments[action.payload.scope];
            target.status = action.payload.status;
            target.error = action.payload.error ?? null;
        },
        setAttachmentDraft: (state, action: PayloadAction<{
            scope: 'create' | 'edit';
            draftId: string;
            orderId?: number;
            items: OrderAttachmentDraftItem[];
            originalItems?: OrderAttachmentDraftItem[];
        }>) => {
            const target = state.attachments[action.payload.scope];
            target.draftId = action.payload.draftId;
            target.orderId = action.payload.orderId ?? null;
            target.items = action.payload.items;
            target.originalItems = action.payload.originalItems ?? action.payload.items;
            target.status = 'ready';
            target.error = null;
        },
        setAttachmentDraftItems: (state, action: PayloadAction<{
            scope: 'create' | 'edit';
            items: OrderAttachmentDraftItem[];
        }>) => {
            state.attachments[action.payload.scope].items = action.payload.items;
        },
        setAttachmentDraftMutating: (state, action: PayloadAction<{
            scope: 'create' | 'edit';
            mutating: boolean;
        }>) => {
            state.attachments[action.payload.scope].mutating = action.payload.mutating;
        },
        resetOrderAttachmentDraft: (state, action: PayloadAction<'create' | 'edit'>) => {
            state.attachments[action.payload] = createEmptyAttachmentState();
        },
        setConfirmEditClose: (state, action: PayloadAction<boolean>) => {
            state.confirmEditClose = action.payload;
        },
    },
});

export const {
    clearEditDraft,
    clearCreateFromQuotationRequest,
    clearOpenOrderRequest,
    resetCreateDraft,
    requestCreateFromQuotation,
    setCreateOpened,
    setConfirmEditClose,
    setCreateDraft,
    setEditDraft,
    setAttachmentDraft,
    setAttachmentDraftItems,
    setAttachmentDraftLoading,
    setAttachmentDraftMutating,
    resetOrderAttachmentDraft,
    requestOpenOrder,
    updateEditDraft,
} = ordersSlice.actions;

export default ordersSlice.reducer;
