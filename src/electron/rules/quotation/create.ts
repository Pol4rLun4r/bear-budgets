// utils
import { success, failure } from "../../utils/handleSuccess.js";
import isQuotationStatus from "./isQuotationStatus.js";

export interface CreateQuotationRuleInput {
    notes?: string;
    status?: QuotationStatus;
    amount: number;
    total_value: number;
    quotation_freight?: number;
    itemsCount: number;
}

export const rulesCode = {
    AMOUNT_NOT_INFORMED: "Quantidade de itens não informado",
    TOTAL_VALUE_NOT_INFORMED: "Total do orçamento não informado",
    INVALID_QUOTATION_FREIGHT: "O frete do orçamento deve ser um valor válido e não negativo",
    AMOUNT_MISMATCH: "A quantidade de itens informada não corresponde ao número de itens enviados",
    INVALID_STATUS: "O status informado para a cotação é inválido",
}

const DEFAULT_STATUS = 0;

/** valida a cotação para "encapsular" os dados */
const create = ({
    notes,
    status,
    amount,
    total_value,
    quotation_freight,
    itemsCount,
}: CreateQuotationRuleInput) => {
    // validar quantidade
    if (amount === undefined || amount === null) {
        return failure(rulesCode.AMOUNT_NOT_INFORMED);
    }

    // validar valor total
    if (total_value === undefined || total_value === null) {
        return failure(rulesCode.TOTAL_VALUE_NOT_INFORMED);
    }

    if (
        quotation_freight !== undefined
        && (!Number.isFinite(quotation_freight) || quotation_freight < 0)
    ) {
        return failure(rulesCode.INVALID_QUOTATION_FREIGHT);
    }

    // validar se amount corresponde à quantidade de itens enviados
    if (amount !== itemsCount) {
        return failure(rulesCode.AMOUNT_MISMATCH);
    }

    if (status !== undefined && !isQuotationStatus(status)) {
        return failure(rulesCode.INVALID_STATUS);
    }

    // validar nota
    const notesData = (notes ?? "").trim();

    const data: Quotation = {
        notes: notesData.length !== 0 ? notesData : undefined,
        status: status ?? DEFAULT_STATUS,
        amount,
        total_value,
        quotation_freight: quotation_freight ?? 0,
    }

    return success(data);
};

export default create;
