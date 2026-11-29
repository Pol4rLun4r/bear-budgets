// mantine
import { Divider, Group, Stack, Text, UnstyledButton } from "@mantine/core";

// components
import UnitPrice from "./inputs/UnitPrice";
import Calc from "./Calc";
import Quantity from "./inputs/Quantity";
import IPI from "./inputs/IPI";
import ST from "./inputs/ST";
import Markup from "./inputs/Markup";
import PurchaseShipping from "./inputs/PurchaseShipping";
import ShippingFee from "./inputs/ShippingFee";
import Discount from "./inputs/Discount";
import ExtraValue from "./inputs/ExtraValue";
import Boarding from "./inputs/Boarding/@Boarding";
import Delivery from "./inputs/Delivery";
import HistoryPrice from "./HistoryPrice/@HistoryPrice";

// redux
import { ItemFormScope, resetItemValues } from "../../store/itemForm.slice";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { applyDefaultItemValues } from "../../store/itemForm.slice";
import {
    getDefaultItemValues,
    getSimpleModeVisibleValuesFields,
    getSwitchModeValuesForm,
} from "../../store/itemForm.selectors";

import hasVisibleCalculationSummary from "../../utils/hasVisibleCalculationSummary";

const ItemValues = ({
    scope,
    showInlineCalc = true,
}: {
    scope: ItemFormScope;
    showInlineCalc?: boolean;
}) => {
    const switchMode = useAppSelector(getSwitchModeValuesForm);

    const simpleModeVisibleFields = useAppSelector(getSimpleModeVisibleValuesFields);

    const defaultItemValues = useAppSelector(getDefaultItemValues);

    const visibleFields = new Set(simpleModeVisibleFields);

    const isVisible = (field: ItemValuesVisibleField) =>
        !switchMode || visibleFields.has(field);

    const optionalInputFields: ItemValuesVisibleField[] = [
        "ipi",
        "st",
        "purchaseShipping",
        "customerShipping",
    ];

    const deliveryFields: ItemValuesVisibleField[] = [
        "boarding",
        "delivery",
    ];

    const hasOptionalInputFields = optionalInputFields.some(isVisible);
    const hasDeliveryFields = deliveryFields.some(isVisible);
    const hasAdditionalFields =
        isVisible("extraValue") || isVisible("discount");

    const hasVisibleCalculations = hasVisibleCalculationSummary(
        switchMode,
        simpleModeVisibleFields,
    );
    const dispatch = useAppDispatch();

    const handleClear = () => {
        dispatch(resetItemValues(scope));
        if (scope !== "item_form_edit" && defaultItemValues) {
            dispatch(applyDefaultItemValues({
                scope,
                markup: defaultItemValues.defaultMarkup,
                boarding: defaultItemValues.defaultBoarding,
                delivery: defaultItemValues.defaultDelivery,
            }));
        }
    };

    return (
        <Stack gap="md">
            <Stack gap="xs">
                <Group align="flex-end" style={{ position: "relative" }}>
                    <UnstyledButton style={{ position: "absolute", right: 0, top: 0 }} onClick={handleClear}>
                        <Text c="violet">Limpar dados</Text>
                    </UnstyledButton>
                    {isVisible("historyPrice") && <HistoryPrice scope={scope} />}
                    <UnitPrice scope={scope} />
                    <Quantity scope={scope} />
                    <Markup scope={scope} />
                </Group>
                {hasOptionalInputFields && (
                    <>
                        <Divider my={0} />
                        <Group grow justify="center" align="flex-end">
                            {isVisible("ipi") && <IPI scope={scope} />}
                            {isVisible("st") && <ST scope={scope} />}
                            {isVisible("purchaseShipping") && <PurchaseShipping scope={scope} />}
                            {isVisible("customerShipping") && <ShippingFee scope={scope} />}
                        </Group>
                    </>
                )}
                {hasDeliveryFields && (
                    <>
                        <Divider my={0} />
                        <Group grow justify="center" align="flex-end">
                            {isVisible("boarding") && <Boarding scope={scope} />}
                            {isVisible("delivery") && <Delivery scope={scope} />}
                        </Group>
                    </>
                )}
                {hasAdditionalFields && (
                    <>
                        <Divider my={0} />
                        <Group grow justify="center" align="flex-end">
                            {isVisible("extraValue") && <ExtraValue scope={scope} />}
                            {isVisible("discount") && <Discount scope={scope} />}
                        </Group>
                    </>
                )}
            </Stack>
            {showInlineCalc && hasVisibleCalculations && (
                <>
                    <Divider />
                    <Calc scope={scope} />
                </>
            )}
        </Stack>
    )
}

export default ItemValues;