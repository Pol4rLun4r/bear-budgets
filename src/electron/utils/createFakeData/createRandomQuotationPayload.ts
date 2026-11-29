import { randomInteger, randomItem, randomMoney, randomOptionalMoney } from "./random.js";

const QUOTATION_STATUSES: QuotationStatus[] = [0, 1, 2, 3, 4, 5];

const createRandomItemValues = (position: number): QuotationItemToAdd["item_values"] => {
    const discountValue = randomOptionalMoney(0.35, 100);

    return {
        position,
        quantity: randomInteger(1, 5),
        unit_price: randomMoney(1, 100),
        markup: String(randomInteger(0, 1000)),
        purchase_shipping: randomOptionalMoney(0.4, 100),
        customer_shipping: randomOptionalMoney(0.3, 100),
        ipi: randomOptionalMoney(0.4, 30),
        st: randomOptionalMoney(0.35, 100),
        extra_value: randomOptionalMoney(0.3, 100),
        discount_value: discountValue,
        discount_type: discountValue === undefined
            ? "fixed"
            : randomItem(["fixed", "percentage"] as const),
        boarding: randomInteger(0, 100),
        delivery: randomInteger(0, 100),
    };
};

const calculateItemTotal = ({ item_values: itemValues }: QuotationItemToAdd): number => {
    const {
        quantity,
        unit_price = 0,
        ipi = 0,
        st = 0,
        markup = "0",
        purchase_shipping = 0,
        customer_shipping = 0,
        extra_value = 0,
        discount_value = 0,
        discount_type = "fixed",
    } = itemValues;

    const subtotal = quantity * unit_price;
    // O modo do ST não é persistido por item, então a cotação usa o modo fixo padrão.
    const totalWithTaxes = subtotal * (1 + ipi / 100) + st;
    const totalAfterMarkup = totalWithTaxes * (1 + Number(markup) / 100);
    const totalBeforeDiscount = totalAfterMarkup + extra_value + purchase_shipping + customer_shipping;
    const requestedDiscount = discount_type === "percentage"
        ? Math.round((totalBeforeDiscount * (discount_value / 100) + Number.EPSILON) * 100) / 100
        : discount_value;
    const discount = Math.min(Math.max(0, requestedDiscount), Math.max(0, totalBeforeDiscount));

    return totalBeforeDiscount - discount;
};

export const createRandomQuotationPayload = (
    itemReferences: ItemReference[],
    quotationIndex: number,
): CreateQuotation => {
    const itemCount = randomInteger(1, 5);
    const items: QuotationItemToAdd[] = Array.from({ length: itemCount }, (_, position) => ({
        item_reference: { ...randomItem(itemReferences) },
        item_values: createRandomItemValues(position),
        reference_links: [],
    }));
    const totalValue = Number(items.reduce((sum, item) => sum + calculateItemTotal(item), 0).toFixed(2));
    const status = QUOTATION_STATUSES[quotationIndex]
        ?? QUOTATION_STATUSES[randomInteger(0, QUOTATION_STATUSES.length - 1)]!;

    return {
        items,
        quotation: {
            amount: items.length,
            total_value: totalValue,
            status,
            notes: `Orçamento aleatório ${randomInteger(0, 999)}`,
        },
    };
};
