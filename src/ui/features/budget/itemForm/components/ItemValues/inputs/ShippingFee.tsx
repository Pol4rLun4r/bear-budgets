// components
import CurrencyInput from "@/shared/inputs/CurrencyInput";

const ShippingFee = () => (
    <CurrencyInput
        width="25%"
        value={undefined}
        onValueChange={() => {}}
        label="Frete de envio"
        placeholder="Em breve"
        disabled
    />
);

export default ShippingFee;
