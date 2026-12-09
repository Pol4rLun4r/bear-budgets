import { Box, Divider, Group, Select, Stack, Text } from "@mantine/core";
import { IconReceipt } from "@tabler/icons-react";
import { useAppSelector } from "@/app/reduxHooks";
import { quotationStatusOptions } from "@/features/budget/quotationStatus";
import SettingsOption from "../SettingsOption";
import SettingsGroup from "../SettingsGroup";
import classes from "../../Settings.module.css";

interface SettingsBudgetDefaultsPanelProps {
    settings: AppSettings["interface"]["budgetTable"];
    onChange: (update: AppSettingsUpdate) => void;
    focused?: boolean;
}

const SettingsBudgetDefaultsPanel = ({
    settings,
    onChange,
    focused = false,
}: SettingsBudgetDefaultsPanelProps) => {
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const statusOptions = Object.values(quotationStatusOptions).map((option) => ({
        ...option,
        label: aliases[option.value] ?? option.label,
    }));
    const selectedQuotationStatus = statusOptions.find(
        ({ value }) => value === settings.defaultQuotationStatus,
    );

    const content = (
        <Stack gap="sm">
            <SettingsOption
                label="Iniciar no modo simples"
                description="Novas tabelas de orçamento começam no modo simples."
                checked={settings.defaultSimpleMode}
                focused={focused}
                onChange={(checked) => onChange({
                    interface: { budgetTable: { defaultSimpleMode: checked } },
                })}
            />
            {focused && <Divider />}
            <SettingsOption
                label="Iniciar com caixas de seleção habilitadas"
                description="Novos orçamentos e orçamentos abertos começam exibindo a coluna de caixas de seleção."
                checked={settings.defaultTagEditingEnabled}
                focused={focused}
                onChange={(checked) => onChange({
                    interface: { budgetTable: { defaultTagEditingEnabled: checked } },
                })}
            />
            {focused && <Divider />}
            <Group
                className={classes.settingControlRow}
                justify="space-between"
                align="center"
                gap="md"
            >
                <Stack gap={2}>
                    <Text size={focused ? "md" : "sm"} fw={500}>
                        Status padrão do orçamento
                    </Text>
                    <Text size={focused ? "sm" : "xs"} c="dimmed">
                        Aplicado ao criar novos orçamentos. Você pode alterá-lo no formulário.
                    </Text>
                </Stack>
                <Select
                    aria-label="Status padrão de novos orçamentos"
                    data={statusOptions.map(({ value, label }) => ({
                        value: String(value),
                        label,
                    }))}
                    value={String(settings.defaultQuotationStatus)}
                    onChange={(value) => {
                        const status = statusOptions.find(
                            (option) => String(option.value) === value,
                        );
                        if (status) {
                            onChange({
                                interface: {
                                    budgetTable: {
                                        defaultQuotationStatus: status.value,
                                    },
                                },
                            });
                        }
                    }}
                    leftSection={selectedQuotationStatus ? (
                        <Box
                            aria-hidden="true"
                            w={10}
                            h={10}
                            style={{
                                backgroundColor: `var(--mantine-color-${selectedQuotationStatus.color}-4)`,
                                borderRadius: "50%",
                            }}
                        />
                    ) : undefined}
                    renderOption={({ option }) => {
                        const status = statusOptions.find(
                            (item) => String(item.value) === option.value,
                        );
                        if (!status) return option.label;

                        return (
                            <Group gap="xs" wrap="nowrap">
                                <Box
                                    aria-hidden="true"
                                    w={10}
                                    h={10}
                                    style={{
                                        backgroundColor: `var(--mantine-color-${status.color}-4)`,
                                        borderRadius: "50%",
                                        flexShrink: 0,
                                    }}
                                />
                                {status.label}
                            </Group>
                        );
                    }}
                    size="sm"
                    radius="md"
                    w={focused ? 200 : 180}
                />
            </Group>
        </Stack>
    );

    if (focused) return content;

    return (
        <SettingsGroup
            title="Orçamento ao abrir"
            description="Escolha o modo e o status usados por padrão nos orçamentos."
            icon={<IconReceipt size={18} stroke={1.6} />}
        >
            {content}
        </SettingsGroup>
    );
};

export default SettingsBudgetDefaultsPanel;
