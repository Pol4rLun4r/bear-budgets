// mantine
import CurrencyInput from "@/shared/inputs/CurrencyInput";
import ValueModeField from "./valueMode/ValueModeField";

// redux
import { getItemFormState } from "../../../store/itemForm.selectors";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { ItemFormScope, setValuesField, switchStMode } from "../../../store/itemForm.slice";

const ST = ({ scope }: { scope: ItemFormScope }) => {
    const { toggleStMode, item_values } = useAppSelector((state) => getItemFormState(state, scope));
    const dispatch = useAppDispatch();
    const inputId = `st-${scope}`;
    const mode = toggleStMode ? "percentage" : "currency";

    return (
        <ValueModeField
            label="ST"
            inputId={inputId}
            mode={mode}
            ariaLabel="Modo do ST"
            onModeChange={() => dispatch(switchStMode({ scope }))}
        >
            <CurrencyInput
                id={inputId}
                width="100%"
                value={item_values.st}
                onValueChange={(value) =>
                    dispatch(setValuesField({ scope, key: "st", value }))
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
    )
}

export default ST;