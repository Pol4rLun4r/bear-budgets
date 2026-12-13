import { ActionIcon, Group, Input, Stack, Tooltip } from "@mantine/core";
import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react";

// components
import CurrencyInput from "@/shared/inputs/CurrencyInput";
import modalClasses from "../../../ItemFormModal.module.css";
import fieldClasses from "./valueMode/ValueModeField.module.css";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setValuesField, type ItemFormScope } from "../../../store/itemForm.slice";

const PurchaseShipping = ({ scope }: { scope: ItemFormScope }) => {
    const dispatch = useAppDispatch();
    const value = useAppSelector((state) => state.itemForm.form[scope].item_values.purchase_shipping);
    const beforeMarkup = useAppSelector(
        (state) =>
            state.itemForm.form[scope].item_values.purchase_shipping_before_markup ?? false,
    );

    const tooltip = beforeMarkup
        ? "Frete de compra antes da margem: somado ao subtotal com impostos e incluído na base da margem."
        : "Frete de compra depois da margem: somado após calcular a margem.";

    return (
        <Stack gap={4} className={fieldClasses.field}>
            <Input.Label htmlFor={`purchase-shipping-${scope}`}>
                Frete de compra
            </Input.Label>
            <Group
                align="stretch"
                className={fieldClasses.control}
                gap={0}
                wrap="nowrap"
            >
                <Tooltip label={tooltip} withArrow multiline maw={280}>
                    <ActionIcon
                        type="button"
                        size="input-sm"
                        variant="light"
                        color={beforeMarkup ? "teal" : "violet"}
                        radius="lg"
                        className={modalClasses.proportionalActionIcon}
                        aria-label={tooltip}
                        aria-pressed={beforeMarkup}
                        onClick={() => dispatch(setValuesField({
                            scope,
                            key: "purchase_shipping_before_markup",
                            value: !beforeMarkup,
                        }))}
                        style={{
                            borderTopRightRadius: 0,
                            borderBottomRightRadius: 0,
                            flexShrink: 0,
                        }}
                    >
                        {beforeMarkup ? <IconArrowLeft size={18} /> : <IconArrowRight size={18} />}
                    </ActionIcon>
                </Tooltip>
                <div className={fieldClasses.input}>
                    <CurrencyInput
                        id={`purchase-shipping-${scope}`}
                        width="100%"
                        value={value}
                        onValueChange={(value) =>
                            dispatch(setValuesField({ scope, key: "purchase_shipping", value }))
                        }
                        placeholder="opcional"
                        styles={{
                            input: {
                                background: "var(--input-bg)",
                                textOverflow: "ellipsis",
                            },
                        }}
                    />
                </div>
            </Group>
        </Stack>
    )
}

export default PurchaseShipping;