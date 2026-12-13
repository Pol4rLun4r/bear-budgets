import { ActionIcon, CopyButton, Group, Paper, Stack, Text, ThemeIcon, Tooltip } from "@mantine/core";
import { IconExclamationCircle } from "@tabler/icons-react";

import formatNumberForClipboard from "@/utils/formatNumberForClipboard";

import classes from "./Values.module.css";
import type { BudgetSummaryCardData } from "./budgetSummaryCards";

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

const BudgetSummaryCard = ({
    card,
    copyable = true,
}: {
    card: BudgetSummaryCardData;
    copyable?: boolean;
}) => {
    const { label, explanation, value, icon: SummaryIcon, prefix, highlight, accent } = card;
    const clipboardValue = copyable ? formatNumberForClipboard(value) : null;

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
                        withBorder
                        radius="lg"
                        p="sm"
                        mih={72}
                        style={{ display: "flex", alignItems: "center" }}
                        className={[
                            clipboardValue ? classes.copyableCard : undefined,
                            accent === "discount"
                                ? classes.discountTotal
                                : accent === "marginAfterDiscount"
                                    ? classes.marginAfterDiscountTotal
                                    : accent === "margin"
                                        ? classes.marginTotal
                                        : accent === "cost"
                                            ? classes.costTotal
                                            : highlight ? classes.totalComplete : undefined,
                        ].filter(Boolean).join(" ")}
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
                        <Stack gap={2}>
                            <Group gap={2} wrap="nowrap" align="center">
                                <ThemeIcon
                                    size={18}
                                    radius="xl"
                                    variant="light"
                                    color={
                                        accent === "discount"
                                            ? "red"
                                            : accent === "marginAfterDiscount"
                                                ? "yellow"
                                                : accent === "margin"
                                                    ? "green"
                                                    : accent === "cost"
                                                        ? "blue"
                                                        : highlight ? "violet" : "gray"
                                    }
                                >
                                    <SummaryIcon size={12} stroke={1.8} />
                                </ThemeIcon>
                                <Text
                                    size="xs"
                                    fw={600}
                                    c="dimmed"
                                    style={{
                                        flex: 1,
                                        minWidth: 0,
                                        fontSize: "var(--mantine-font-size-xs)",
                                    }}
                                >
                                    {label}
                                </Text>
                                <Tooltip
                                    label={explanation}
                                    position="right"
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
                                        <IconExclamationCircle size={13} />
                                    </ActionIcon>
                                </Tooltip>
                            </Group>
                            <Text
                                size="sm"
                                fw={700}
                                style={{
                                    overflowWrap: "anywhere",
                                    fontSize: "calc(var(--mantine-font-size-sm) * 1.05)",
                                }}
                            >
                                {prefix ? `${prefix} ${brl.format(value)}` : brl.format(value)}
                            </Text>
                        </Stack>
                    </Paper>
                </Tooltip>
            )}
        </CopyButton>
    );
};

export default BudgetSummaryCard;
