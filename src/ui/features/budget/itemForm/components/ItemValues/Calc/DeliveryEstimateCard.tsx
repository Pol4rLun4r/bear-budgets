// mantine
import { ActionIcon, Group, Paper, Stack, Text, ThemeIcon, Tooltip } from "@mantine/core";

// icons
import { IconCalendarStats, IconExclamationCircle } from "@tabler/icons-react";

// styles
import classes from "./Calc.module.css";

interface DeliveryEstimateCardProps {
    days: number;
    compact?: boolean;
}

const DeliveryEstimateCard = ({ days, compact = false }: DeliveryEstimateCardProps) => (
    <Paper
        className={classes.deliveryEstimate}
        withBorder
        radius="lg"
        p={compact ? "xs" : "sm"}
    >
        <Stack gap={compact ? 2 : 4}>
            <Group gap={4} wrap="nowrap" align="center">
                <ThemeIcon size={22} radius="xl" variant="light" color="blue">
                    <IconCalendarStats size={14} stroke={1.8} />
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
                    Previsão de entrega
                </Text>
                <Tooltip
                    label="O embarque conta em dias corridos; a entrega, em dias úteis, sem fins de semana e feriados nacionais. O resultado é apresentado como o total de dias corridos a partir de hoje."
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
                        aria-label="Como é calculada a previsão de entrega"
                    >
                        <IconExclamationCircle size={15} />
                    </ActionIcon>
                </Tooltip>
            </Group>
            <Text
                size={compact ? "sm" : "lg"}
                fw={700}
                style={{
                    fontSize: `calc(var(--mantine-font-size-${compact ? "sm" : "lg"}) * 1.1)`,
                }}
            >
                {days} {days === 1 ? "dia corrido" : "dias corridos"}
            </Text>
        </Stack>
    </Paper>
);

export default DeliveryEstimateCard;
