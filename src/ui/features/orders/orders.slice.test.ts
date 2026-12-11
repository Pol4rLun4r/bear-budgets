import { describe, expect, it } from 'vitest';

import type { OrderView } from './ordersData';
import ordersReducer, {
    clearOpenOrderRequest,
    clearCreateFromQuotationRequest,
    requestCreateFromQuotation,
    requestOpenOrder,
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

    describe('orders open-order request', () => {
        it('stores the selected order until the orders page can open it', () => {
            const order: OrderView = {
                id: '42',
                position: 0,
                customer: '',
                description: 'Pedido selecionado',
                brand: '',
                requestDate: null,
                dueDate: null,
                statusId: 'requested',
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
                linkedQuotationId: 1001,
                attachments: [],
            };
            let state = ordersReducer(undefined, { type: 'test' });

            state = ordersReducer(state, requestOpenOrder(order));
            expect(state.pendingOpenOrder).toEqual(order);

            state = ordersReducer(state, clearOpenOrderRequest());
            expect(state.pendingOpenOrder).toBeNull();
        });
    });

    it('tracks whether the create-order modal is open', () => {
        let state = ordersReducer(undefined, { type: 'test' });

        state = ordersReducer(state, setCreateOpened(true));
        expect(state.createOpened).toBe(true);

        state = ordersReducer(state, setCreateOpened(false));
        expect(state.createOpened).toBe(false);
    });
});