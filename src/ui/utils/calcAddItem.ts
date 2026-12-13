// utils
import { convertMarkupValue } from "./markupList";

interface CalAddItem extends Partial<ItemValues> {
    switchStMode?: boolean
}

const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const calcAddItem = ({
    ipi = 0,
    markup = "",
    purchase_shipping = 0,
    purchase_shipping_before_markup = false,
    customer_shipping = 0,
    customer_shipping_before_markup = false,
    quantity = 0,
    st = 0,
    unit_price = 0,
    extra_value = 0,
    discount_value = 0,
    discount_type = "fixed",
    switchStMode,
}: CalAddItem) => {
    // converte markup em um numero
    const markupNum = convertMarkupValue(markup);

    // total do orçamento sem impostos ou qualquer outro valor extra
    const totalWithoutTaxes = quantity * unit_price;

    // IPI em porcentagem convertido em real, calculado com base no valor do item
    const ipiValue = ipi !== 0 ? totalWithoutTaxes * (ipi / 100) : 0;

    // total do orçamento com IPI
    const totalWithIPI = ipiValue + totalWithoutTaxes;

    // ST convertido em real caso necessário
    const stValue = !switchStMode ? st : st !== 0 ? totalWithIPI * (st / 100) : 0;

    // total do orçamento com IPI e ST
    const totalWithIPIandST = totalWithIPI + stValue;

    // a base da margem pode incluir o frete de compra após os impostos
    const markupBase = totalWithIPIandST
        + (purchase_shipping_before_markup ? purchase_shipping : 0)
        + (customer_shipping_before_markup ? customer_shipping : 0);
    const markupValue = markupNum !== 0 ? markupBase * (markupNum / 100) : 0;

    // markup unitário do item
    const markupUnitValue = markupValue / quantity;

    // o frete de compra só entra neste grupo quando deve ser somado após a margem
    const totalAfterMarkup = markupBase + markupValue;
    const totalWithExtraValue = totalAfterMarkup + extra_value;
    const totalExtrasAndShipping = extra_value
        + (purchase_shipping_before_markup ? 0 : purchase_shipping);
    const customerShippingAfterMarkup = customer_shipping_before_markup ? 0 : customer_shipping;
    const totalBeforeDiscount =
        totalAfterMarkup + totalExtrasAndShipping + customerShippingAfterMarkup;
    const requestedDiscountValue = discount_type === "percentage"
        ? roundCurrency(totalBeforeDiscount * (discount_value / 100))
        : roundCurrency(discount_value);
    const discountValue = Math.min(
        Math.max(0, requestedDiscountValue),
        Math.max(0, totalBeforeDiscount),
    );

    // orçamento com todos os impostos, valores extras e desconto
    const totalWithAll = totalBeforeDiscount - discountValue;

    // valor unitário com todos os cálculos
    const finalUnitValue = totalWithAll / quantity;

    return {
        totalWithoutTaxes,
        unitPriceWithoutAdditions: unit_price,
        ipiValue,
        totalWithIPI,
        stValue,
        totalWithIPIandST,
        markupBase,
        markupValue,
        markupUnitValue,
        totalAfterMarkup,
        totalWithExtraValue,
        totalExtrasAndShipping,
        customerShipping: customer_shipping,
        totalBeforeDiscount,
        discountValue,
        totalWithAll,
        finalUnitValue,
    };
};

export default calcAddItem;