// mantine
import {
    ActionIcon,
    CopyButton,
    Group,
    Paper,
    Stack,
    Text,
    ThemeIcon,
    Tooltip,
} from "@mantine/core";

// icons
import { IconExclamationCircle } from "@tabler/icons-react";

// utils
import formatNumberForClipboard from "@/utils/formatNumberForClipboard";

// styles
import classes from "./Calc.module.css";

// types
import type { Calculation } from "../../../utils/createCalculations";

interface CalculationCardProps {
    calculation: Calculation;
    compact?: boolean;
}

const CalculationCard = ({ calculation, compact = false }: CalculationCardProps) => {
    const {
        label,
        explanation,
        value,
        copyValue,
        percentageValue,
        highlight,
        accent,
        icon: CalculationIcon,
    } = calculation;

    const clipboardValue = formatNumberForClipboard(copyValue);

    const highlightClass =
        accent === "discount"
            ? classes.discountValue
            : accent === "marginAfterDiscount"
                ? classes.marginAfterDiscountValue
            : accent === "margin"
                ? classes.marginValue
                : highlight
                    ? classes.finalValue
                    : undefined;

    const iconColor =
        accent === "discount"
            ? "red"
            : accent === "marginAfterDiscount"
                ? "yellow"
            : accent === "margin"
                ? "green"
                : accent === "final"
                    ? "violet"
                    : highlight
                        ? "teal"
                        : "gray";

    return (
        <CopyButton value={clipboardValue ?? ""} timeout={1500}>
            {({ copied, copy }) => (
                <Tooltip
                    label={clipboardValue ? (copied ? "Valor copiado" : "Copiar valor") : ""}
                    position="top"
                    withArrow
                    withinPortal
                >
                    <Paper
                        className={[
                            clipboardValue ? classes.copyableCard : undefined,
                            highlightClass,
                        ]
                            .filter(Boolean)
                            .join(" ")}
                        withBorder
                        radius="lg"
                        p={compact ? "xs" : "sm"}
                        onClick={clipboardValue ? copy : undefined}
                        onKeyDown={(event) => {
                            if (!clipboardValue || event.target !== event.currentTarget) return;
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                copy();
                            }
                        }}
                        role={clipboardValue ? "button" : undefined}
                        tabIndex={clipboardValue ? 0 : undefined}
                        aria-label={
                            clipboardValue
                                ? copied
                                    ? `${label}: valor copiado`
                                    : `Copiar valor de ${label}`
                                : undefined
                        }
                    >
                        <Stack gap={compact ? 2 : 4}>
                            <Group gap={4} wrap="nowrap" align="center">
                                <ThemeIcon size={22} radius="xl" variant="light" color={iconColor}>
                                    <CalculationIcon size={14} stroke={1.8} />
                                </ThemeIcon>
                                <Text
                                    size="xs"
                                    fw={600}
                                    c="dimmed"
                                    style={{
                                        flex: 1,
                                        minWidth: 0,
                                        fontSize: "calc(var(--mantine-font-size-xs) * 1.1)",
                                    }}
                                >
                                    {label}
                                </Text>
                                <Tooltip
                                    label={explanation}
                                    position="top"
                                    withArrow
                                    withinPortal
                                    multiline
                                    maw={280}
                                    events={{ hover: true, focus: true, touch: false }}
                                >
                                    <ActionIcon
                                        variant="subtle"
                                        color="gray"
                                        size="xs"
                                        style={{ flexShrink: 0 }}
                                        aria-label={`Como é calculado: ${label}`}
                                        onClick={(event) => event.stopPropagation()}
                                    >
                                        <IconExclamationCircle size={15} />
                                    </ActionIcon>
                                </Tooltip>
                            </Group>
                            {percentageValue ? (
                                <Group justify="space-between" align="flex-end" wrap="nowrap" gap="xs">
                                    <Text
                                        size={compact ? "sm" : "lg"}
                                        fw={700}
                                        style={{
                                            overflowWrap: "anywhere",
                                            fontSize: `calc(var(--mantine-font-size-${compact ? "sm" : "lg"}) * 1.1)`,
                                        }}
                                    >
                                        {value}
                                    </Text>
                                    <Text
                                        size={compact ? "sm" : "lg"}
                                        fw={700}
                                        style={{
                                            fontSize: `calc(var(--mantine-font-size-${compact ? "sm" : "lg"}) * 1.1)`,
                                        }}
                                    >
                                        {percentageValue}
                                    </Text>
                                </Group>
                            ) : (
                                <Text
                                    size={compact ? "sm" : "lg"}
                                    fw={700}
                                    style={{
                                        overflowWrap: "anywhere",
                                        fontSize: `calc(var(--mantine-font-size-${compact ? "sm" : "lg"}) * 1.1)`,
                                    }}
                                >
                                    {value}
                                </Text>
                            )}
                        </Stack>
                    </Paper>
                </Tooltip>
            )}
        </CopyButton>
    );
};

export default CalculationCard;
