// mantine
import CurrencyInput from "@/shared/inputs/CurrencyInput";
import ValueModeField from "./valueMode/ValueModeField";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setValuesField, type ItemFormScope } from "../../../store/itemForm.slice";

const Discount = ({ scope }: { scope: ItemFormScope }) => {
    const dispatch = useAppDispatch();
    const itemValues = useAppSelector((state) => state.itemForm.form[scope].item_values);
    const discountType = itemValues.discount_type ?? "fixed";
    const inputId = `discount-${scope}`;
    const mode = discountType === "percentage" ? "percentage" : "currency";

    return (
        <ValueModeField
            label="Desconto"
            inputId={inputId}
            mode={mode}
            ariaLabel="Modo do desconto"
            onModeChange={(value) =>
                dispatch(setValuesField({
                    scope,
                    key: "discount_type",
                    value: value === "percentage" ? "percentage" : "fixed",
                }))
            }
        >
            <CurrencyInput
                id={inputId}
                width="100%"
                value={itemValues.discount_value}
                onValueChange={(value) =>
                    dispatch(setValuesField({ scope, key: "discount_value", value }))
                }
                placeholder="opcional"
                mode={mode}
                hideModeIcon
                styles={{
                    input: {
                        background: "var(--input-bg)",
                        textOverflow: "ellipsis",
                    },
                }}
            />
        </ValueModeField>
    );
};

export default Discount;
