export interface ParsedTextItem {
    line: number;
    item_reference: Pick<ItemReference, "description">
        & Partial<Pick<ItemReference, "internal_code" | "manufacturer_code">>;
    item_values: {
        unit_price: number;
        quantity: number;
        markup: number;
        ipi?: number;
        st?: number;
        purchase_shipping?: number;
        customer_shipping?: number;
        extra_value?: number;
        discount_value?: number;
        discount_type?: ItemDiscountType;
    };
    toggleStMode?: boolean;
}

export interface ItemsTextParseResult {
    items: ParsedTextItem[];
    errors: { line: number; message: string }[];
}

const parseDelimitedLine = (line: string): string[] | string => {
    const fields: string[] = [];
    let value = "";
    let insideQuotes = false;
    let closedQuotes = false;

    for (let index = 0; index < line.length; index += 1) {
        const character = line[index];

        if (character === '"') {
            if (insideQuotes && line[index + 1] === '"') {
                value += '"';
                index += 1;
            } else if (insideQuotes) {
                insideQuotes = false;
                closedQuotes = true;
            } else if (!closedQuotes && value.trim() === "") {
                value = "";
                insideQuotes = true;
            } else {
                return "Aspas em posição inválida.";
            }

            continue;
        }

        if (character === ";" && !insideQuotes) {
            fields.push(value.trim());
            value = "";
            closedQuotes = false;
            continue;
        }

        if (closedQuotes && !/\s/.test(character)) {
            return "Há texto após o fechamento das aspas.";
        }

        value += character;
    }

    if (insideQuotes) return "Campo entre aspas não foi fechado.";

    fields.push(value.trim());
    return fields;
};

const normalizeIntegerPart = (value: string): string | undefined => {
    if (/^\d+$/.test(value)) return value;

    const separators = value.match(/[.,]/g) ?? [];
    const separator = separators[0];
    if (!separator || separators.some((current) => current !== separator)) {
        return undefined;
    }

    const groups = value.split(separator);
    if (!/^\d{1,3}$/.test(groups[0]) || groups.slice(1).some((group) => !/^\d{3}$/.test(group))) {
        return undefined;
    }

    return groups.join("");
};

export const parseImportNumber = (rawValue: string): number | undefined => {
    const value = rawValue.trim().replace(/^R\$\s*/i, "");
    if (!value) return undefined;

    if (!/^\d[\d.,]*$/.test(value)) return undefined;

    const asNumber = (normalized: string) => {
        const parsed = Number(normalized);
        return Number.isFinite(parsed) && Number.isSafeInteger(Math.round(parsed * 100))
            ? parsed
            : undefined;
    };

    const commaIndex = value.lastIndexOf(",");
    const dotIndex = value.lastIndexOf(".");
    const hasComma = commaIndex >= 0;
    const hasDot = dotIndex >= 0;

    if (hasComma && hasDot) {
        const decimalIndex = Math.max(commaIndex, dotIndex);
        const fraction = value.slice(decimalIndex + 1);
        const integer = normalizeIntegerPart(value.slice(0, decimalIndex));

        if (!integer || !/^\d{1,2}$/.test(fraction)) return undefined;
        return asNumber(`${integer}.${fraction}`);
    }

    const separator = hasComma ? "," : hasDot ? "." : undefined;
    if (!separator) return asNumber(value);

    const occurrences = [...value].filter((character) => character === separator).length;
    if (occurrences > 1) {
        const integer = normalizeIntegerPart(value);
        return integer ? asNumber(integer) : undefined;
    }

    const [integerPart, trailingPart] = value.split(separator);
    if (!integerPart || !trailingPart) return undefined;

    if (/^\d{1,2}$/.test(trailingPart)) {
        return /^\d+$/.test(integerPart)
            ? asNumber(`${integerPart}.${trailingPart}`)
            : undefined;
    }

    if (/^\d{3}$/.test(trailingPart) && /^\d{1,3}$/.test(integerPart)) {
        return asNumber(`${integerPart}${trailingPart}`);
    }

    return undefined;
};

const parseOptionalNumber = (rawValue: string): number | undefined =>
    rawValue ? parseImportNumber(rawValue) : undefined;

const parseOptionalPercentage = (
    rawValue: string,
    allowMissingSymbol = false,
): number | undefined => {
    if (!rawValue) return undefined;

    const match = rawValue.match(allowMissingSymbol ? /^(.+?)%?$/ : /^(.+)%$/);
    if (!match) return undefined;

    return parseImportNumber(match[1]);
};

const isValidOptionalAmount = (rawValue: string, value: number | undefined): boolean =>
    !rawValue
    || (
        value !== undefined
        && value >= 0
        && Number.isSafeInteger(Math.round(value * 100))
    );

export const parseItemsText = (
    text: string,
    defaultMarkup: number,
): ItemsTextParseResult => {
    const items: ParsedTextItem[] = [];
    const errors: ItemsTextParseResult["errors"] = [];
    const lines = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/);

    lines.forEach((rawLine, index) => {
        if (!rawLine.trim()) return;

        const lineNumber = index + 1;
        const parsedFields = parseDelimitedLine(rawLine);
        if (typeof parsedFields === "string") {
            errors.push({ line: lineNumber, message: parsedFields });
            return;
        }

        if (parsedFields.length > 12) {
            errors.push({ line: lineNumber, message: "Use no máximo doze campos por item." });
            return;
        }

        const [
            rawDescription = "",
            rawInternalCode = "",
            rawManufacturerCode = "",
            rawUnitPrice = "",
            rawQuantity = "",
            rawMarkup = "",
            rawIpi = "",
            rawSt = "",
            rawPurchaseShipping = "",
            rawCustomerShipping = "",
            rawExtraValue = "",
            rawDiscount = "",
        ] = parsedFields;
        const internalCode = rawInternalCode || undefined;
        const manufacturerCode = rawManufacturerCode || undefined;
        const description = rawDescription || internalCode || manufacturerCode;

        if (!description) {
            errors.push({
                line: lineNumber,
                message: "Informe a descrição ou ao menos um dos códigos do item.",
            });
            return;
        }

        const unitPrice = rawUnitPrice ? parseImportNumber(rawUnitPrice) : 0;
        if (
            unitPrice === undefined
            || unitPrice < 0
            || !Number.isSafeInteger(Math.round(unitPrice * 100))
        ) {
            errors.push({
                line: lineNumber,
                message: "Preço inválido. Use até duas casas decimais.",
            });
            return;
        }

        const quantity = rawQuantity ? parseImportNumber(rawQuantity) : 1;
        if (
            quantity === undefined
            || !Number.isSafeInteger(quantity)
            || quantity < 1
        ) {
            errors.push({
                line: lineNumber,
                message: "Quantidade inválida. Informe um número inteiro maior que zero.",
            });
            return;
        }

        let markup = defaultMarkup;
        if (rawMarkup) {
            const markupValue = rawMarkup.match(/^(\d+)%$/);
            if (!markupValue) {
                errors.push({
                    line: lineNumber,
                    message: "Margem inválida. Informe a porcentagem com o símbolo %, por exemplo 15%.",
                });
                return;
            }

            markup = Number(markupValue[1]);
            if (!Number.isSafeInteger(markup) || markup > 1000) {
                errors.push({
                    line: lineNumber,
                    message: "A margem deve ser um número inteiro entre 0% e 1000%.",
                });
                return;
            }
        }

        const ipi = parseOptionalPercentage(rawIpi, true);
        if (!isValidOptionalAmount(rawIpi, ipi)) {
            errors.push({
                line: lineNumber,
                message: "IPI inválido. Informe uma porcentagem, por exemplo 5 ou 5%.",
            });
            return;
        }

        const stUsesPercentage = rawSt.endsWith("%");
        const st = stUsesPercentage
            ? parseOptionalPercentage(rawSt)
            : parseOptionalNumber(rawSt);
        if (!isValidOptionalAmount(rawSt, st)) {
            errors.push({
                line: lineNumber,
                message: "ST inválido. Informe um valor em reais ou uma porcentagem terminada em %.",
            });
            return;
        }

        const purchaseShipping = parseOptionalNumber(rawPurchaseShipping);
        if (!isValidOptionalAmount(rawPurchaseShipping, purchaseShipping)) {
            errors.push({
                line: lineNumber,
                message: "Frete de compra inválido. Informe um valor monetário não negativo.",
            });
            return;
        }

        const customerShipping = parseOptionalNumber(rawCustomerShipping);
        if (!isValidOptionalAmount(rawCustomerShipping, customerShipping)) {
            errors.push({
                line: lineNumber,
                message: "Frete de envio inválido. Informe um valor monetário não negativo.",
            });
            return;
        }

        const extraValue = parseOptionalNumber(rawExtraValue);
        if (!isValidOptionalAmount(rawExtraValue, extraValue)) {
            errors.push({
                line: lineNumber,
                message: "Valor extra inválido. Informe um valor monetário não negativo.",
            });
            return;
        }

        const discountUsesPercentage = rawDiscount.endsWith("%");
        const discountValue = discountUsesPercentage
            ? parseOptionalPercentage(rawDiscount)
            : parseOptionalNumber(rawDiscount);
        if (!isValidOptionalAmount(rawDiscount, discountValue)) {
            errors.push({
                line: lineNumber,
                message: "Desconto inválido. Informe um valor em reais ou uma porcentagem terminada em %.",
            });
            return;
        }

        items.push({
            line: lineNumber,
            item_reference: {
                description,
                ...(internalCode ? { internal_code: internalCode } : {}),
                ...(manufacturerCode ? { manufacturer_code: manufacturerCode } : {}),
            },
            item_values: {
                unit_price: unitPrice,
                quantity,
                markup,
                ...(ipi !== undefined ? { ipi } : {}),
                ...(st !== undefined ? { st } : {}),
                ...(purchaseShipping !== undefined ? { purchase_shipping: purchaseShipping } : {}),
                ...(customerShipping !== undefined ? { customer_shipping: customerShipping } : {}),
                ...(extraValue !== undefined ? { extra_value: extraValue } : {}),
                ...(discountValue !== undefined
                    ? {
                        discount_value: discountValue,
                        discount_type: discountUsesPercentage ? "percentage" : "fixed",
                    }
                    : {}),
            },
            ...(stUsesPercentage ? { toggleStMode: true } : {}),
        });
    });

    return { items, errors };
};
