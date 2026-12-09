import { failure, success } from "../../utils/handleSuccess.js";

const ORDER_STATUS_ID_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ValidatedOrderInput = {
    description: string;
    status_id: string;
    external_reference: string | null;
    brand: string | null;
    margin: string | null;
    margin_note: string | null;
    supplier: string | null;
    supplier_id: number | null;
    supplier_note: string | null;
    carrier: string | null;
    freight_type: "FOB" | "CIF" | null;
    freight_note: string | null;
    payment_condition: string | null;
    attention: string | null;
    notes: string | null;
    request_date: string | null;
    deadline_days: number | null;
    linked_quotation_id: number | null;
};

const isValidDate = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
        && date.getUTCMonth() === month - 1
        && date.getUTCDate() === day;
};

const normalizeOptionalText = (value: string | null | undefined) =>
    typeof value === "string" && value.trim() ? value.trim() : null;

const validateOrder = (
    payload: OrderInputFields,
    defaultStatusId: string,
    requireStatus = false,
) => {
    if (typeof payload.description !== "string" || !payload.description.trim()) {
        return failure("A descrição do pedido é obrigatória.", "ORDER_DESCRIPTION_REQUIRED");
    }
    if (payload.description.trim().length > 10_000) {
        return failure("A descrição do pedido excede o limite permitido.", "INVALID_ORDER");
    }

    const statusId = payload.status_id ?? (requireStatus ? "" : defaultStatusId);
    if (!ORDER_STATUS_ID_PATTERN.test(statusId)) {
        return failure("O status informado para o pedido é inválido.", "INVALID_ORDER_STATUS");
    }

    const textFields = [
        ["external_reference", payload.external_reference, 255],
        ["brand", payload.brand, 255],
        ["margin", payload.margin, 100],
        ["margin_note", payload.margin_note, 10_000],
        ["supplier", payload.supplier, 255],
        ["supplier_note", payload.supplier_note, 10_000],
        ["carrier", payload.carrier, 255],
        ["freight_note", payload.freight_note, 10_000],
        ["payment_condition", payload.payment_condition, 2_000],
        ["attention", payload.attention, 10_000],
        ["notes", payload.notes, 20_000],
    ] as const;
    for (const [field, value, maxLength] of textFields) {
        if (value !== undefined && value !== null && typeof value !== "string") {
            return failure(`O campo ${field} do pedido é inválido.`, "INVALID_ORDER");
        }
        if (typeof value === "string" && value.length > maxLength) {
            return failure(`O campo ${field} excede o limite permitido.`, "INVALID_ORDER");
        }
    }

    const requestDate = payload.request_date;
    if (
        requestDate !== undefined
        && requestDate !== null
        && (typeof requestDate !== "string" || !isValidDate(requestDate))
    ) {
        return failure("A data de solicitação do pedido é inválida.", "INVALID_ORDER_DATE");
    }

    const deadlineDays = payload.deadline_days;
    if (
        deadlineDays !== undefined
        && deadlineDays !== null
        && (!Number.isSafeInteger(deadlineDays) || Math.abs(deadlineDays) > 36_500)
    ) {
        return failure("A previsão de entrega deve ser informada em dias corridos.", "INVALID_ORDER_DEADLINE");
    }

    const freightType = payload.freight_type;
    if (
        freightType !== undefined
        && freightType !== null
        && freightType !== "FOB"
        && freightType !== "CIF"
    ) {
        return failure("O tipo de frete deve ser FOB ou CIF.", "INVALID_ORDER_FREIGHT_TYPE");
    }

    const supplierId = payload.supplier_id;
    if (
        supplierId !== undefined
        && supplierId !== null
        && (!Number.isSafeInteger(supplierId) || supplierId <= 0)
    ) {
        return failure("O fornecedor selecionado é inválido.", "INVALID_ORDER_SUPPLIER");
    }

    const supplierText = normalizeOptionalText(payload.supplier);
    if (supplierText !== null && supplierId === null) {
        return failure("Selecione um fornecedor cadastrado.", "INVALID_ORDER_SUPPLIER");
    }

    const linkedQuotationId = payload.linked_quotation_id;
    if (
        linkedQuotationId !== undefined
        && linkedQuotationId !== null
        && (!Number.isSafeInteger(linkedQuotationId) || linkedQuotationId <= 0)
    ) {
        return failure("O vínculo com o orçamento é inválido.", "INVALID_ORDER_QUOTATION");
    }

    if (!Array.isArray(payload.attachments) || payload.attachments.length > 100) {
        return failure("A lista de anexos do pedido é inválida.", "INVALID_ORDER_ATTACHMENTS");
    }
    for (const attachment of payload.attachments) {
        if (
            !attachment
            || typeof attachment.display_name !== "string"
            || !attachment.display_name.trim()
            || attachment.display_name.length > 255
            || (attachment.id !== undefined && (
                typeof attachment.id !== "string" || attachment.id.length > 64
            ))
            || (attachment.mime_type !== null && (
                typeof attachment.mime_type !== "string" || attachment.mime_type.length > 255
            ))
            || (attachment.file_path !== undefined && (
                typeof attachment.file_path !== "string" || attachment.file_path.length > 4096
            ))
        ) {
            return failure("Um dos anexos do pedido contém dados inválidos.", "INVALID_ORDER_ATTACHMENTS");
        }
        if (attachment.file_path === undefined && !UUID_PATTERN.test(attachment.id ?? "")) {
            return failure("Um anexo existente do pedido é inválido.", "INVALID_ORDER_ATTACHMENTS");
        }
    }

    const data: ValidatedOrderInput = {
        description: payload.description.trim(),
        status_id: statusId,
        external_reference: normalizeOptionalText(payload.external_reference),
        brand: normalizeOptionalText(payload.brand),
        margin: normalizeOptionalText(payload.margin),
        margin_note: normalizeOptionalText(payload.margin_note),
        supplier: supplierText,
        supplier_id: supplierId ?? null,
        supplier_note: normalizeOptionalText(payload.supplier_note),
        carrier: normalizeOptionalText(payload.carrier),
        freight_type: freightType ?? null,
        freight_note: normalizeOptionalText(payload.freight_note),
        payment_condition: normalizeOptionalText(payload.payment_condition),
        attention: normalizeOptionalText(payload.attention),
        notes: normalizeOptionalText(payload.notes),
        request_date: requestDate ?? null,
        deadline_days: deadlineDays ?? null,
        linked_quotation_id: linkedQuotationId ?? null,
    };

    return success(data);
};

export default validateOrder;
