import { describe, expect, it } from 'vitest';

import ordersReducer, {
    clearCreateFromQuotationRequest,
    requestCreateFromQuotation,
    setCreateOpened,
} from './orders.slice';

describe('orders create-from-quotation request', () => {
    it('stores the requested quotation id until the orders page consumes it', () => {
        let state = ordersReducer(undefined, { type: 'test' });

        state = ordersReducer(state, requestCreateFromQuotation(42));
        expect(state.createFromQuotationId).toBe(42);

        state = ordersReducer(state, clearCreateFromQuotationRequest());
        expect(state.createFromQuotationId).toBeNull();
    });

    it('tracks whether the create-order modal is open', () => {
        let state = ordersReducer(undefined, { type: 'test' });

        state = ordersReducer(state, setCreateOpened(true));
        expect(state.createOpened).toBe(true);

        state = ordersReducer(state, setCreateOpened(false));
        expect(state.createOpened).toBe(false);
    });
});