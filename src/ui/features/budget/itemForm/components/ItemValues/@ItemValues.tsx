// mantine
import { Divider, Group, Paper, Stack, Text, UnstyledButton } from "@mantine/core";

// icons
import {
    IconAdjustmentsDollar,
    IconCoin,
    IconReceiptTax,
    IconTruckDelivery,
} from "@tabler/icons-react";

// types
import type { ReactNode } from "react";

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

// styles
import classes from "./ItemValues.module.css";

import hasVisibleCalculationSummary from "../../utils/hasVisibleCalculationSummary";

interface ValueSectionProps {
    title: string;
    icon: ReactNode;
    action?: ReactNode;
    children: ReactNode;
}

const ValueSection = ({ title, icon, action, children }: ValueSectionProps) => (
    <Paper className={classes.valueSection} withBorder p="xs" radius="lg">
        <Group className={classes.sectionHeader} justify="space-between">
            <Group gap="xs">
                <span className={classes.sectionIcon}>{icon}</span>
                <Text size="xs" fw={700}>{title}</Text>
            </Group>
            {action}
        </Group>
        {children}
    </Paper>
);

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
                purchaseShippingBeforeMarkup:
                    defaultItemValues.defaultPurchaseShippingBeforeMarkup,
                customerShippingBeforeMarkup:
                    defaultItemValues.defaultCustomerShippingBeforeMarkup,
            }));
        }
    };

    return (
        <Stack className={classes.contentStack} gap="md">
            <Stack className={classes.cardsStack} gap={6}>
                <ValueSection
                    title="Preço e margem"
                    icon={<IconCoin size={16} />}
                    action={(
                        <UnstyledButton onClick={handleClear}>
                            <Text size="md" c="violet" fw={600}>Limpar dados</Text>
                        </UnstyledButton>
                    )}
                >
                    <Group align="flex-end" gap="sm">
                        {isVisible("historyPrice") && <HistoryPrice scope={scope} />}
                        <UnitPrice scope={scope} />
                        <Quantity scope={scope} />
                        <Markup scope={scope} />
                    </Group>
                </ValueSection>
                {hasOptionalInputFields && (
                    <ValueSection
                        title="Tributos e frete"
                        icon={<IconReceiptTax size={16} />}
                    >
                        <Group grow justify="center" align="flex-end">
                            {isVisible("ipi") && <IPI scope={scope} />}
                            {isVisible("st") && <ST scope={scope} />}
                            {isVisible("purchaseShipping") && <PurchaseShipping scope={scope} />}
                            {isVisible("customerShipping") && <ShippingFee scope={scope} />}
                        </Group>
                    </ValueSection>
                )}
                {hasDeliveryFields && (
                    <ValueSection
                        title="Prazos e logística"
                        icon={<IconTruckDelivery size={16} />}
                    >
                        <Group grow justify="center" align="flex-end">
                            {isVisible("boarding") && <Boarding scope={scope} />}
                            {isVisible("delivery") && <Delivery scope={scope} />}
                        </Group>
                    </ValueSection>
                )}
                {hasAdditionalFields && (
                    <ValueSection
                        title="Valores adicionais"
                        icon={<IconAdjustmentsDollar size={16} />}
                    >
                        <Group grow justify="center" align="flex-end">
                            {isVisible("extraValue") && <ExtraValue scope={scope} />}
                            {isVisible("discount") && <Discount scope={scope} />}
                        </Group>
                    </ValueSection>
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