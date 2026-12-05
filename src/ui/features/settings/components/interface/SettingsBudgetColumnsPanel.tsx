import { Badge, Group, Paper, Stack, Text, ThemeIcon, Title } from "@mantine/core";
import {
    IconAdjustments,
    IconColumns3,
    IconLock,
} from "@tabler/icons-react";
import {
    budgetTableColumns,
} from "@/features/budget/budgetForm/components/itemTable/budgetTableColumns";
import SettingsOption from "../SettingsOption";
import SettingsGroup from "../SettingsGroup";
import classes from "../../Settings.module.css";

interface SettingsBudgetColumnsPanelProps {
    settings: AppSettings["interface"]["budgetTable"];
    onChange: (update: AppSettingsUpdate) => void;
}

const SettingsBudgetColumnsPanel = ({
    settings,
    onChange,
}: SettingsBudgetColumnsPanelProps) => {
    const visibleColumns = new Set(settings.simpleModeVisibleColumns);

    return (
        <SettingsGroup
            title="Colunas do orçamento"
            description="Defina quais informações ficam visíveis no modo simples."
            icon={<IconColumns3 size={18} stroke={1.6} />}
        >
            <Stack gap="md">
                <Paper className={classes.fieldGroup} radius="md" p="md">
                    <Stack gap="xs">
                        <Group justify="space-between" align="center">
                            <Title order={5}>Sempre visível</Title>
                            <Badge color="gray" variant="light" leftSection={<IconLock size={12} />}>
                                Fixo
                            </Badge>
                        </Group>
                        <Text size="sm" c="dimmed">
                            A coluna Item identifica cada linha e não pode ser ocultada.
                        </Text>
                        <Group gap="xs" wrap="nowrap">
                            <ThemeIcon size="sm" radius="xl" color="gray" variant="light">
                                <IconLock size={12} />
                            </ThemeIcon>
                            <Stack gap={0}>
                                <Text size="sm" fw={600}>Item</Text>
                                <Text size="xs" c="dimmed">
                                    Identifica a posição do item na tabela.
                                </Text>
                            </Stack>
                        </Group>
                    </Stack>
                </Paper>
                <Stack gap="xs">
                    <Group justify="space-between" align="center">
                        <Group gap="xs">
                            <ThemeIcon size="sm" radius="xl" variant="light">
                                <IconAdjustments size={14} />
                            </ThemeIcon>
                            <Text size="sm" fw={600}>Colunas personalizáveis</Text>
                        </Group>
                        <Badge color="gray" variant="light">Modo simples</Badge>
                    </Group>
                    <Text size="sm" c="dimmed">
                        Ative para mostrar a coluna no modo simples. Desative para deixá-la disponível apenas no modo completo.
                    </Text>
                    <Stack gap={0}>
                        {budgetTableColumns.map(({ id, label, description }, index) => (
                            <div
                                key={id}
                                className={index === 0 ? undefined : classes.optionDivider}
                            >
                                <SettingsOption
                                    label={label}
                                    description={description}
                                    checked={visibleColumns.has(id)}
                                    onChange={(checked) => {
                                        const nextColumns = checked
                                            ? [...settings.simpleModeVisibleColumns, id]
                                            : settings.simpleModeVisibleColumns.filter(
                                                (column) => column !== id,
                                            );
                                        onChange({
                                            interface: {
                                                budgetTable: {
                                                    simpleModeVisibleColumns: nextColumns,
                                                },
                                            },
                                        });
                                    }}
                                />
                            </div>
                        ))}
                    </Stack>
                </Stack>
            </Stack>
        </SettingsGroup>
    );
};

export default SettingsBudgetColumnsPanel;
