// components
import CurrencyInput from "@/shared/inputs/CurrencyInput";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setValuesField, type ItemFormScope } from "../../../store/itemForm.slice";

const ShippingFee = ({ scope }: { scope: ItemFormScope }) => {
    const dispatch = useAppDispatch();
    const value = useAppSelector((state) => state.itemForm.form[scope].item_values.customer_shipping);

    return (
        <CurrencyInput
            width={"25%"}
            value={value}
            onValueChange={(value) =>
                dispatch(setValuesField({ scope, key: "customer_shipping", value }))
            }
            label="Frete de envio"
            placeholder="(opcional)"
        />
    );
};

export default ShippingFee;
