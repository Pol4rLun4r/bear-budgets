import { createAsyncThunk } from '@reduxjs/toolkit';

import type { RootState } from '@/app/store';
import {
    resetOrderAttachmentDraft,
    setAttachmentDraft,
    setAttachmentDraftLoading,
} from './orders.slice';

export const initializeOrderAttachmentDraft = createAsyncThunk(
    'orders/initializeOrderAttachmentDraft',
    async (
        { scope, orderId }: { scope: 'create' | 'edit'; orderId?: number },
        { dispatch, getState },
    ) => {
        const state = getState() as RootState;
        const current = state.orders.attachments[scope];
        const targetOrderId = orderId ?? null;
        if (
            current.draftId
            && current.status === 'ready'
            && current.orderId === targetOrderId
        ) {
            return { scope, draftId: current.draftId, items: current.items };
        }

        dispatch(resetOrderAttachmentDraft(scope));
        dispatch(setAttachmentDraftLoading({ scope, status: 'loading' }));
        try {
            if (current.draftId) await window.api.orders.discardAttachmentDraft(current.draftId);
            const draft = await window.api.orders.createAttachmentDraft(orderId);
            dispatch(setAttachmentDraft({
                scope,
                draftId: draft.id,
                orderId: targetOrderId ?? undefined,
                items: draft.items,
                originalItems: draft.items,
            }));
            return { scope, draftId: draft.id, items: draft.items };
        } catch (error) {
            dispatch(setAttachmentDraftLoading({
                scope,
                status: 'error',
                error: error instanceof Error ? error.message : String(error),
            }));
            throw error;
        }
    },
);

export const discardOrderAttachmentDraft = createAsyncThunk(
    'orders/discardOrderAttachmentDraft',
    async (scope: 'create' | 'edit', { dispatch, getState }) => {
        const state = getState() as RootState;
        const draftId = state.orders.attachments[scope].draftId;
        if (draftId) await window.api.orders.discardAttachmentDraft(draftId);
        dispatch(resetOrderAttachmentDraft(scope));
        return scope;
    },
);
