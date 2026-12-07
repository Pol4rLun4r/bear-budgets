import { describe, expect, it } from 'vitest';
import {
    buildOrderEmailBody,
    formatOrderEmailMargin,
    getOrderEmailSubject,
} from './orderEmailContent';
import type { OrderView } from './ordersData';

const order: OrderView = {
    id: '42',
    position: 0,
    customer: '',
    description: 'Compra de <materiais>',
    brand: '',
    requestDate: '2026-12-01',
    dueDate: '2026-12-13',
    statusId: 'requested',
    reference: 'REF-42',
    margin: '40%',
    marginNote: 'Margem definida para reposição',
    supplier: 'Fornecedor Norte',
    supplierNote: 'Confirmar estoque',
    paymentCondition: 'Pagamento em 30 dias',
    attention: 'Entregar pela entrada lateral',
    notes: '',
    linkedQuotationId: null,
    attachments: [
        { id: 'a1', name: 'proposta.pdf', sizeBytes: 1200, mimeType: 'application/pdf' },
        { id: 'a2', name: 'especificacao.xlsx', sizeBytes: 1800, mimeType: null },
    ],
};

const settings: OrderEmailSettings = {
    subject: 'Pedido de venda',
    subject_suffix: 'description',
    introduction: 'Olá, fornecedor!',
    include_attachments: true,
};

describe('order email content', () => {
    it('formats numeric margins as one percentage for email output', () => {
        expect(formatOrderEmailMargin('40')).toBe('40%');
        expect(formatOrderEmailMargin('40%')).toBe('40%');
        expect(formatOrderEmailMargin('40 %%')).toBe('40%');
        expect(formatOrderEmailMargin('12,5')).toBe('12,5%');
        expect(formatOrderEmailMargin('negociável')).toBe('negociável');

        const body = buildOrderEmailBody({ ...order, margin: '40' }, settings);
        expect(body.htmlBody).toContain('>40%<');
        expect(body.plainText).toContain('Margem: 40%');
    });

    it('builds the configured subject from the saved order fields', () => {
        expect(getOrderEmailSubject(order, settings)).toBe(
            'Pedido de venda Compra de <materiais>',
        );
        expect(getOrderEmailSubject(order, {
            ...settings,
            subject_suffix: 'externalReference',
        })).toBe('Pedido de venda REF-42');
        expect(getOrderEmailSubject(order, {
            ...settings,
            subject_suffix: 'orderNumber',
        })).toBe('Pedido de venda #42');
    });

    it('builds HTML and plain-text bodies from order fields and lists attachments only when enabled', () => {
        const body = buildOrderEmailBody(order, settings);

        expect(body.htmlBody).toContain('Pagamento em 30 dias');
        expect(body.htmlBody).toContain('Margem definida para reposição');
        expect(body.htmlBody).toContain('Fornecedor Norte');
        expect(body.htmlBody).toContain('proposta.pdf');
        expect(body.htmlBody).not.toContain('Compra de &lt;materiais&gt;');
        expect(body.htmlBody).not.toContain('Informações do pedido');
        expect(body.htmlBody).not.toContain('Pedido <strong>#42</strong>');
        expect(body.htmlBody).toContain('border-radius:4px');
        expect(body.htmlBody).toContain('📅 Data da solicitação');
        expect(body.htmlBody).toContain('🚚 Previsão de entrega');
        expect(body.htmlBody).toContain('⏱️ Prazo (dias corridos)');
        expect(body.htmlBody).toContain('Observação');
        expect(body.htmlBody).not.toContain('<th');
        expect(body.plainText).toContain('Atenção: Entregar pela entrada lateral');
        expect(body.plainText).toContain('📎 Anexos');

        const bodyWithoutAttachments = buildOrderEmailBody(order, {
            ...settings,
            include_attachments: false,
        });
        expect(bodyWithoutAttachments.htmlBody).not.toContain('proposta.pdf');
        expect(bodyWithoutAttachments.plainText).not.toContain('especificacao.xlsx');
    });

    it('omits empty optional introduction and attention content', () => {
        const body = buildOrderEmailBody({
            ...order,
            attention: '',
            attachments: [],
        }, {
            ...settings,
            introduction: '  ',
            include_attachments: true,
        });

        expect(body.htmlBody).not.toContain('<strong>Atenção:</strong>');
        expect(body.htmlBody).not.toContain('<p style="white-space:pre-line');
        expect(body.htmlBody).not.toContain('📎 Anexos');
    });
});
