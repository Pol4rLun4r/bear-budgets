import { success } from "../../utils/handleSuccess.js";

export const rulesCode = {
    ITEM_REFERENCE_IN_USE: "Esta referência não pode ser excluída porque está sendo usada nos seguintes orçamentos:",
} as const;

interface DeleteItemReferenceInput {
    quotations: ItemReferenceQuotationUsage[];
}

const deleteItemReference = ({ quotations }: DeleteItemReferenceInput) => {
    if (quotations.length > 0) {
        return {
            success: false as const,
            data: rulesCode.ITEM_REFERENCE_IN_USE,
            code: "ITEM_REFERENCE_IN_USE" as const,
        };
    }

    return success(true);
};

export default deleteItemReference;
