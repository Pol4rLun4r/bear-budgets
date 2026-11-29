/** reúne valores permitidos e schemas reutilizados na validação das configurações */
import { z } from "zod";

/** lista as colunas aceitas para exibição na tabela de orçamento */
export const budgetTableColumnValues = [
    "description",
    "brand",
    "internalCode",
    "unitPrice",
    "quantity",
    "totalWithAdditions",
    "shippingAndDelivery",
    "markupPercentage",
    "totalWithoutAdditions",
    "unitPriceWithoutAdditions",
    "unitMarkup",
    "totalMarkup",
    "st",
    "ipiPercentage",
    "ipiValue",
    "purchaseShipping",
    "customerShipping",
    "extraValue",
    "totalWithIpiAndSt",
] as const;

/** lista os campos de referência de item aceitos no formato atual */
export const itemReferenceFieldValues = [
    "internalCode",
    "manufacturerCode",
    "ncm",
    "notes",
    "links",
] as const;

/** lista os campos de valores de item aceitos no formato atual */
export const itemValuesFieldValues = [
    "historyPrice",
    "ipi",
    "st",
    "extraValue",
    "discount",
    "boarding",
    "delivery",
    "purchaseShipping",
    "customerShipping",
    "totalWithoutTaxes",
    "markupValue",
    "ipiValue",
    "stValue",
    "totalWithIPIandST",
    "totalWithAll",
    "finalUnitValue",
] as const;

/** lista os campos de referência permitidos no formato legado da versão 1 */
export const legacyItemReferenceFieldValues = [
    "manufacturerCode",
    "ncm",
    "notes",
    "links",
] as const;

/** lista os campos de valores permitidos no formato legado da versão 1 */
export const legacyItemValuesFieldValues = ["ipi", "st", "extraValue"] as const;

/** confere se o valor recebido é um objeto simples */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/** cria um schema para validar listas sem valores repetidos */
export const uniqueArray = <T extends z.ZodType>(
    itemSchema: T,
    duplicateMessage: string,
    invalidItemMessage: string,
) =>
    z.array(itemSchema, { error: invalidItemMessage }).refine(
        (items) => new Set(items).size === items.length,
        { error: duplicateMessage },
    );

/** valida as colunas da tabela de orçamento sem permitir valores repetidos */
export const budgetTableColumnsSchema = uniqueArray(
    z.enum(budgetTableColumnValues, {
        error: "Invalid settings: simpleModeVisibleColumns contains an unsupported column.",
    }),
    "Invalid settings: simpleModeVisibleColumns cannot contain duplicates.",
    "Invalid settings: simpleModeVisibleColumns contains an unsupported column.",
);

/** valida os campos de referência de item sem permitir valores repetidos */
export const itemReferenceFieldsSchema = uniqueArray(
    z.enum(itemReferenceFieldValues, {
        error: "Invalid settings: itemReference.simpleModeVisibleFields contains an unsupported field.",
    }),
    "Invalid settings: itemReference.simpleModeVisibleFields cannot contain duplicates.",
    "Invalid settings: itemReference.simpleModeVisibleFields contains an unsupported field.",
);

/** valida os campos de valores de item sem permitir valores repetidos */
export const itemValuesFieldsSchema = uniqueArray(
    z.enum(itemValuesFieldValues, {
        error: "Invalid settings: itemValues.simpleModeVisibleFields contains an unsupported field.",
    }),
    "Invalid settings: itemValues.simpleModeVisibleFields cannot contain duplicates.",
    "Invalid settings: itemValues.simpleModeVisibleFields contains an unsupported field.",
);

/** cria um schema para validar números inteiros não negativos */
export const nonNegativeIntegerSchema = (message: string) =>
    z.number({ error: message })
        .int({ error: message })
        .min(0, { error: message })
        .max(Number.MAX_SAFE_INTEGER, { error: message });
