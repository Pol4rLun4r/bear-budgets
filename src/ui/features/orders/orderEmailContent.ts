import { formatOrderDate } from './ordersData';
import type { OrderView } from './ordersData';

const escapeHtml = (value: string) => value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const getSubjectSuffix = (order: OrderView, suffix: OrderEmailSubjectSuffix) => {
    if (suffix === 'description') return order.description;
    if (suffix === 'externalReference') return order.reference;
    return `#${order.id}`;
};

export const getOrderEmailSubject = (
    order: OrderView,
    settings: OrderEmailSettings,
) => [settings.subject.trim(), getSubjectSuffix(order, settings.subject_suffix).trim()]
    .filter(Boolean)
    .join(' ');

export const resolveOrderEmailSupplierDetails = (
    order: Pick<OrderView, 'supplierNote' | 'supplierFields'>,
    supplier?: { notes: string | null; fields: SupplierFieldInput[] } | null,
) => ({
    supplierNote: supplier?.notes?.trim() || order.supplierNote,
    supplierFields: supplier?.fields.map(({ name, value }) => ({ name, value }))
        ?? order.supplierFields,
});

const getDeadlineDays = (order: OrderView) => {
    if (!order.requestDate || !order.dueDate) return null;
    const requestTimestamp = new Date(`${order.requestDate}T00:00:00Z`).getTime();
    const dueTimestamp = new Date(`${order.dueDate}T00:00:00Z`).getTime();
    return Math.round((dueTimestamp - requestTimestamp) / 86_400_000);
};

export const formatOrderEmailMargin = (margin: string) => {
    const trimmedMargin = margin.trim();
    const percentage = trimmedMargin.match(/^(\d+(?:[.,]\d+)?)\s*%*$/);
    return percentage ? `${percentage[1]}%` : trimmedMargin;
};

export const buildOrderEmailBody = (
    order: OrderView,
    settings: OrderEmailSettings,
) => {
    const deadlineDays = getDeadlineDays(order);
    const attachments = order.attachments.map(({ name }) => name).filter(Boolean);
    const margin = formatOrderEmailMargin(order.margin);
    const freightType = order.freightType ?? '';

    const plainDetails = [
        `📅 Data da solicitação: ${formatOrderDate(order.requestDate)}`,
        `🚚 Previsão de entrega: ${formatOrderDate(order.dueDate)}`,
        `⏱️ Prazo (dias corridos): ${deadlineDays === null ? '' : `${deadlineDays} dias`}`,
        `Margem: ${margin}`,
        `Observação da margem: ${order.marginNote}`,
        `Condição de pagamento: ${order.paymentCondition}`,
        ...(settings.include_external_reference
            ? [`Referência externa: ${order.reference}`]
            : []),
        `Fornecedor: ${order.supplier}`,
        ...(settings.include_supplier_note
            ? [`Observação do fornecedor: ${order.supplierNote}`]
            : []),
        ...order.supplierFields.map((field) => `${field.name}: ${field.value}`),
        `Transportadora: ${order.carrier}`,
        `Tipo de frete: ${freightType}`,
        `Observação do frete: ${order.freightNote}`,
        ...(settings.include_notes
            ? [`Observações: ${order.notes}`]
            : []),
    ].filter((line) => line.split(': ').slice(1).join(': ').trim());

    const htmlIntroduction = settings.introduction.trim()
        ? `<p style="margin:0 0 14px;font-size:13px;color:#333333;line-height:1.5;white-space:pre-line;">${escapeHtml(settings.introduction.trim())}</p>`
        : '';
    const plainIntroduction = settings.introduction.trim()
        ? `${settings.introduction.trim()}\n\n`
        : '';

    const htmlAttention = order.attention.trim()
        ? `<div style="background-color:#fff8f6;border:1px solid #f5c2b8;border-left:5px solid #d93025;border-radius:4px;padding:14px 16px;margin:0 0 18px;">
                <div style="font-size:12px;font-weight:bold;color:#b31412;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;">⚠️ Atenção Especial neste Pedido</div>
                <div style="margin:0;color:#222222;font-size:13px;line-height:1.5;white-space:pre-line;">${escapeHtml(order.attention)}</div>
            </div>`
        : '';
    const plainAttention = order.attention.trim()
        ? `Atenção especial neste pedido:\n${order.attention}\n\n`
        : '';

    const htmlAttachments = settings.include_attachments && attachments.length > 0
        ? `<div style="background-color:#f8f9fa;border:1px dashed #bbbbbb;border-radius:4px;padding:10px 14px;font-size:12px;color:#444444;margin-top:15px;">
                <strong style="display:block;margin-bottom:4px;">📎 Documentos em Anexo:</strong>
                <ul style="margin:0;padding-left:18px;font-size:11px;color:#555555;">${attachments.map((name) => `<li>${escapeHtml(name)}</li>`).join('')}</ul>
            </div>`
        : '';
    const plainAttachments = settings.include_attachments && attachments.length > 0
        ? `\n📎 Documentos em anexo:\n${attachments.map((name) => `• ${name}`).join('\n')}`
        : '';

    const supplierFields = order.supplierFields
        .filter((field) => field.name.trim() && field.value.trim())
        .map((field) => `<li><strong>${escapeHtml(field.name)}:</strong> ${escapeHtml(field.value)}</li>`)
        .join('');
    const supplierNote = settings.include_supplier_note && order.supplierNote.trim()
        ? `<br><span style="font-size:11px;color:#555555;">Observação: ${escapeHtml(order.supplierNote)}</span>`
        : '';
    const freightNote = order.freightNote.trim()
        ? `<br><span style="font-size:11px;color:#555555;">Observação: ${escapeHtml(order.freightNote)}</span>`
        : '';
    const marginNote = order.marginNote.trim()
        ? `<span style="display:block;margin-top:4px;font-size:11px;color:#555555;">${escapeHtml(order.marginNote)}</span>`
        : '';

    const htmlBody = `
        <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#333333;line-height:1.5;max-width:750px;margin:0 auto;">
            ${htmlIntroduction}
            ${htmlAttention}

            <table role="presentation" style="width:100%;border-collapse:separate;border-spacing:0;margin:0 0 15px;table-layout:fixed;">
                <tr>
                    <td style="width:32%;border:1px solid #dcdcdc;border-radius:4px;padding:12px;vertical-align:top;background-color:#fafafa;">
                        <span style="font-size:11px;color:#666666;display:block;margin-bottom:4px;">📅 Solicitação do Pedido</span>
                        <strong style="font-size:14px;color:#222222;">${escapeHtml(formatOrderDate(order.requestDate))}</strong>
                    </td>
                    <td style="width:2%;font-size:0;line-height:0;">&nbsp;</td>
                    <td style="width:32%;border:1px solid #dcdcdc;border-radius:4px;padding:12px;vertical-align:top;background-color:#fafafa;">
                        <span style="font-size:11px;color:#666666;display:block;margin-bottom:4px;">🚚 Entrega Prevista</span>
                        <strong style="font-size:14px;color:#222222;">${escapeHtml(formatOrderDate(order.dueDate))}</strong>
                    </td>
                    <td style="width:2%;font-size:0;line-height:0;">&nbsp;</td>
                    <td style="width:32%;border:1px solid #007a53;border-radius:4px;padding:12px;vertical-align:top;background-color:#f2f9f6;">
                        <span style="font-size:11px;color:#005a3c;display:block;margin-bottom:4px;">🛻 Prazo Total</span>
                        <strong style="font-size:14px;color:#005a3c;">${deadlineDays === null ? 'Não informado' : `${deadlineDays} dias corridos`}</strong>
                    </td>
                </tr>
            </table>

            <div style="background-color:#f4f6f8;border-left:4px solid #007a53;padding:12px 15px;margin:0 0 15px;border-radius:0 4px 4px 0;">
                <table role="presentation" style="width:100%;border-collapse:collapse;table-layout:fixed;">
                    <tr>
                        <td style="width:50%;vertical-align:middle;padding:0;">
                            <span style="font-size:11px;color:#666666;display:block;">Margem do Pedido</span>
                            <strong style="font-size:15px;color:#005a3c;">${escapeHtml(margin || '—')}</strong>
                            ${marginNote}
                        </td>
                        <td style="width:50%;vertical-align:middle;border-left:1px solid #dcdcdc;padding:0 0 0 15px;">
                            <span style="font-size:11px;color:#666666;display:block;">Condição de Pagamento</span>
                            <strong style="font-size:14px;color:#222222;">${escapeHtml(order.paymentCondition || 'Não informada')}</strong>
                        </td>
                    </tr>
                </table>
            </div>

            <div style="border:1px solid #dcdcdc;border-radius:4px;padding:14px;margin:0 0 15px;">
                <strong style="display:block;margin-bottom:10px;font-size:13px;color:#222222;border-bottom:1px solid #eeeeee;padding-bottom:6px;">Dados de Cotação e Transporte</strong>
                <table role="presentation" style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;">
                    <tr>
                        <td style="padding:6px 0;width:140px;color:#666666;vertical-align:top;"><strong>Fornecedor:</strong></td>
                        <td style="padding:6px 0;color:#222222;">
                            <strong>${escapeHtml(order.supplier || 'Não informado')}</strong>${supplierFields ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:11px;color:#555555;">${supplierFields}</ul>` : ''}${supplierNote}
                        </td>
                    </tr>
                    ${settings.include_external_reference ? `
                    <tr>
                        <td style="padding:6px 0;width:140px;color:#666666;vertical-align:top;border-top:1px solid #f4f4f4;"><strong>Referência externa:</strong></td>
                        <td style="padding:6px 0;color:#222222;border-top:1px solid #f4f4f4;">${escapeHtml(order.reference || 'Não informada')}</td>
                    </tr>` : ''}
                    <tr>
                        <td style="padding:6px 0;width:140px;color:#666666;vertical-align:top;border-top:1px solid #f4f4f4;"><strong>Transportadora:</strong></td>
                        <td style="padding:6px 0;color:#222222;border-top:1px solid #f4f4f4;">
                            ${escapeHtml(order.carrier || 'Não informada')}${freightNote}
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:6px 0;width:140px;color:#666666;vertical-align:top;border-top:1px solid #f4f4f4;"><strong>Tipo de frete:</strong></td>
                        <td style="padding:6px 0;color:#222222;border-top:1px solid #f4f4f4;">${escapeHtml(freightType || 'Não informado')}</td>
                    </tr>
                    ${settings.include_notes && order.notes.trim() ? `
                    <tr>
                        <td style="padding:6px 0;width:140px;color:#666666;vertical-align:top;border-top:1px solid #f4f4f4;"><strong>Observações:</strong></td>
                        <td style="padding:6px 0;color:#222222;border-top:1px solid #f4f4f4;white-space:pre-line;">${escapeHtml(order.notes)}</td>
                    </tr>` : ''}
                </table>
            </div>

            ${htmlAttachments}
        </div>
    `.trim();

    const plainText = `${plainIntroduction}${plainAttention}${plainDetails.join('\n')}${plainAttachments}`;
    const htmlDocument = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#fff;">${htmlBody}</body></html>`;

    return { htmlBody, htmlDocument, plainText };
};
