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

const renderEmailCard = (label: string, value: string, width: string, note?: string) => `
    <td style="width:${width};height:100%;padding:5px;vertical-align:top;">
        <table role="presentation" style="width:100%;height:100%;border-collapse:separate;border-spacing:0;border:1px solid #dcdcdc;border-radius:4px;">
            <tbody>
                <tr>
                    <td style="padding:12px 12px 4px;color:#666;font-size:11px;font-weight:bold;text-transform:uppercase;">${escapeHtml(label)}</td>
                </tr>
                <tr>
                    <td style="padding:0 12px 12px;color:#333;font-size:12px;overflow-wrap:anywhere;">${escapeHtml(value || '—')}</td>
                </tr>
                ${note ? `
                    <tr>
                        <td style="padding:0 12px 4px;color:#666;font-size:11px;font-weight:bold;">Observação</td>
                    </tr>
                    <tr>
                        <td style="padding:0 12px 12px;color:#333;font-size:12px;overflow-wrap:anywhere;">${escapeHtml(note)}</td>
                    </tr>
                ` : ''}
            </tbody>
        </table>
    </td>
`;

const renderEmailCardRow = (cards: string[]) => `
    <table role="presentation" style="width:100%;height:100%;border-collapse:collapse;table-layout:fixed;margin:0 0 4px;">
        <tbody>
            <tr>${cards.join('')}</tr>
        </tbody>
    </table>
`;

export const buildOrderEmailBody = (
    order: OrderView,
    settings: OrderEmailSettings,
) => {
    const deadlineDays = getDeadlineDays(order);
    const attachments = order.attachments.map(({ name }) => name).filter(Boolean);
    const margin = formatOrderEmailMargin(order.margin);
    const plainDetails = [
        `📅 Data da solicitação: ${formatOrderDate(order.requestDate)}`,
        `🚚 Previsão de entrega: ${formatOrderDate(order.dueDate)}`,
        `⏱️ Prazo (dias corridos): ${deadlineDays === null ? '' : `${deadlineDays} dias`}`,
        `Margem: ${margin}`,
        `Observação da margem: ${order.marginNote}`,
        `Condição de pagamento: ${order.paymentCondition}`,
        `Fornecedor: ${order.supplier}`,
        `Observação do fornecedor: ${order.supplierNote}`,
    ].filter((line) => line.split(': ').slice(1).join(': ').trim());
    const htmlIntroduction = settings.introduction.trim()
        ? `<p style="white-space:pre-line;margin:0 0 16px;">${escapeHtml(settings.introduction.trim())}</p>`
        : '';
    const plainIntroduction = settings.introduction.trim()
        ? `${settings.introduction.trim()}\n\n`
        : '';
    const htmlAttention = order.attention.trim()
        ? `<div style="margin:16px 0;padding:10px 14px;color:#b42318;background:#fef3f2;border-left:4px solid #d92d20;"><strong>Atenção:</strong> ${escapeHtml(order.attention)}</div>`
        : '';
    const plainAttention = order.attention.trim()
        ? `Atenção: ${order.attention}\n\n`
        : '';
    const htmlAttachments = settings.include_attachments && attachments.length > 0
        ? `<div style="margin-top:14px;padding:12px 14px;border:1px dashed #b8c0c8;border-radius:4px;"><strong>📎 Anexos</strong><ul style="margin:8px 0 0;padding-left:22px;color:#333;font-size:12px;">${attachments.map((name) => `<li>${escapeHtml(name)}</li>`).join('')}</ul></div>`
        : '';
    const plainAttachments = settings.include_attachments && attachments.length > 0
        ? `\n📎 Anexos\n${attachments.map((name) => `• ${name}`).join('\n')}`
        : '';

    const htmlBody = `
        <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#333;line-height:1.55;margin:0;padding:20px;background:#fff;">
            ${htmlIntroduction}
            ${htmlAttention}
            ${renderEmailCardRow([
                renderEmailCard('📅 Data da solicitação', formatOrderDate(order.requestDate), '33.333%'),
                renderEmailCard('🚚 Previsão de entrega', formatOrderDate(order.dueDate), '33.333%'),
                renderEmailCard('⏱️ Prazo (dias corridos)', deadlineDays === null ? '' : `${deadlineDays} dias`, '33.333%'),
    ])}
            ${renderEmailCardRow([
                renderEmailCard('Margem', margin, '50%', order.marginNote),
                renderEmailCard('Condição de pagamento', order.paymentCondition, '50%'),
    ])}
            ${renderEmailCardRow([
                renderEmailCard('Fornecedor', order.supplier, '100%', order.supplierNote),
    ])}
            ${htmlAttachments}
        </div>
    `.trim();
    const plainText = `${plainIntroduction}${plainAttention}${plainDetails.join('\n')}${plainAttachments}`;
    const htmlDocument = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;padding:0;background:#fff;">${htmlBody}</body></html>`;

    return { htmlBody, htmlDocument, plainText };
};
