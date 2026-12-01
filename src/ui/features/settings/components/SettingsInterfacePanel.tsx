import {
    Badge,
    Box,
    Button,
    Group,
    ActionIcon,
    Checkbox,
    Paper,
    Select,
    Slider,
    Stack,
    Tabs,
    Text,
    ThemeIcon,
    Title,
} from '@mantine/core';
import {
    IconAdjustments,
    IconDeviceFloppy,
    IconFileInvoice,
    IconLock,
    IconReceipt,
    IconTrash,
    IconX,
} from '@tabler/icons-react';
import {
    budgetTableColumns,
    defaultSimpleModeVisibleColumns,
} from '@/features/budget/budgetForm/components/itemTable/budgetTableColumns';
import {
    defaultItemReferenceSimpleFields,
    defaultItemValuesSimpleFields,
    itemReferenceSimpleFields,
    itemReferenceRequiredFields,
    itemValuesSimpleFields,
    itemValuesRequiredFields,
} from '../itemFormSettings.data';
import { useAppSelector } from '@/app/reduxHooks';
import { quotationStatusOptions } from '@/features/budget/quotationStatus';
import SettingsOption from './SettingsOption';
import SettingsSaveStatus from './SettingsSaveStatus';
import ItemFormSettingsCard from './ItemFormSettingsCard';
import classes from '../Settings.module.css';

interface SettingsInterfacePanelProps {
    settings?: AppSettings['interface'];
    dirty: boolean;
    saving: boolean;
    onChange: (update: AppSettingsUpdate) => void;
    onSave: () => void;
    onRequestClose: () => void;
}

const SettingsInterfacePanel = ({
    settings,
    dirty,
    saving,
    onChange,
    onSave,
    onRequestClose,
}: SettingsInterfacePanelProps) => {
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const categorySettings = settings?.budgetTable;
    const itemFormSettings = settings?.itemForm;
    const autoScale = settings?.autoScale;
    const scalePercent = settings?.scalePercent;

    if (
        !categorySettings ||
        !itemFormSettings ||
        autoScale === undefined ||
        scalePercent === undefined
    ) return null;

    const visibleColumns = new Set(categorySettings.simpleModeVisibleColumns);
    const statusOptions = Object.values(quotationStatusOptions).map((option) => ({
        ...option,
        label: aliases[option.value] ?? option.label,
    }));
    const selectedQuotationStatus = statusOptions.find(
        ({ value }) => value === categorySettings.defaultQuotationStatus,
    );
    const hasDefaultFields = <T extends string,>(fields: T[], defaults: T[]) =>
        fields.length === defaults.length && defaults.every((field) => fields.includes(field));
    const hasDefaultColumns =
        categorySettings.simpleModeVisibleColumns.length === defaultSimpleModeVisibleColumns.length &&
        defaultSimpleModeVisibleColumns.every((column) => visibleColumns.has(column));
    const referenceSettings = itemFormSettings.itemReference;
    const valuesSettings = itemFormSettings.itemValues;
    const isDefault =
        autoScale &&
        scalePercent === 100 &&
        categorySettings.defaultSimpleMode &&
        categorySettings.defaultTagEditingEnabled &&
        categorySettings.defaultQuotationStatus === 0 &&
        hasDefaultColumns &&
        !referenceSettings.defaultSimpleMode &&
        !referenceSettings.cleanInternalCodeOnInput &&
        hasDefaultFields(referenceSettings.simpleModeVisibleFields, defaultItemReferenceSimpleFields) &&
        !valuesSettings.defaultSimpleMode &&
        hasDefaultFields(valuesSettings.simpleModeVisibleFields, defaultItemValuesSimpleFields) &&
        valuesSettings.defaultMarkup === 40 &&
        valuesSettings.defaultBoarding === 0 &&
        valuesSettings.defaultBoardingMode === "calendarDays" &&
        valuesSettings.defaultDelivery === 3;

    const restoreDefaults = () => onChange({
        interface: {
            autoScale: true,
            scalePercent: 100,
            budgetTable: {
                defaultSimpleMode: true,
                defaultTagEditingEnabled: true,
                defaultQuotationStatus: 0,
                simpleModeVisibleColumns: defaultSimpleModeVisibleColumns,
            },
            itemForm: {
                itemReference: {
                    defaultSimpleMode: false,
                    simpleModeVisibleFields: defaultItemReferenceSimpleFields,
                    cleanInternalCodeOnInput: false,
                },
                itemValues: {
                    defaultSimpleMode: false,
                    simpleModeVisibleFields: defaultItemValuesSimpleFields,
                    defaultMarkup: 40,
                    defaultBoarding: 0,
                    defaultBoardingMode: "calendarDays",
                    defaultDelivery: 3,
                },
            },
        },
    });

    return (
        <Tabs.Panel value="interface" className={classes.interfacePanel}>
            <GroupHeader
                dirty={dirty}
                saving={saving}
                isDefault={isDefault}
                onSave={onSave}
                onRestoreDefaults={restoreDefaults}
                onRequestClose={onRequestClose}
            />
            <div className={classes.interfaceScrollArea}>
                <Stack gap="lg">
                <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                    <Stack gap="sm">
                        <Group justify="space-between" align="flex-start" gap="md">
                            <Stack gap={4}>
                                <Title order={5}>Escala do aplicativo</Title>
                                <Text size="sm" c="dimmed">
                                    Ajuste o tamanho de toda a interface, incluindo textos e ícones.
                                    A barra de título e a navegação lateral também acompanham a escala.
                                </Text>
                            </Stack>
                            <Badge size="lg" variant="light">
                                {autoScale ? "Automático" : `${scalePercent}%`}
                            </Badge>
                        </Group>
                        <Checkbox
                            label="Ajustar escala automaticamente"
                            description="Em janelas de até 1280 × 670 px, a escala será reduzida para 80%. Nos demais tamanhos, será 100%."
                            checked={autoScale}
                            onChange={(event) => onChange({
                                interface: { autoScale: event.currentTarget.checked },
                            })}
                        />
                        <Slider
                            aria-label="Escala do aplicativo"
                            thumbLabel="Escala do aplicativo"
                            thumbValueText={(value) => `${value}%`}
                            min={75}
                            max={150}
                            step={5}
                            value={scalePercent}
                            disabled={autoScale}
                            label={(value) => `${value}%`}
                            marks={[
                                { value: 75, label: "75%" },
                                { value: 100, label: "100%" },
                                { value: 125, label: "125%" },
                                { value: 150, label: "150%" },
                            ]}
                            onChange={(value) => onChange({
                                interface: { scalePercent: value },
                            })}
                        />
                        <Text mt="sm" size="xs" c="dimmed">
                            A escala será aplicada ao salvar as alterações da interface. 100% é o tamanho padrão.
                        </Text>
                    </Stack>
                </Paper>
                <Tabs
                    defaultValue="budgets"
                    variant="outline"
                    radius="md"
                    keepMounted={false}
                >
                    <Tabs.List className={classes.subcategoryNavigation}>
                        <Tabs.Tab
                            value="budgets"
                            leftSection={<IconReceipt size={18} stroke={1.7} />}
                            fw={600}
                            fz="md"
                        >
                            Orçamentos
                        </Tabs.Tab>
                        <Tabs.Tab
                            value="item-form"
                            leftSection={<IconFileInvoice size={18} stroke={1.7} />}
                            fw={600}
                            fz="md"
                        >
                            Formulário do item
                        </Tabs.Tab>
                    </Tabs.List>

                    <Tabs.Panel value="budgets" pt="md">
                        <Stack gap="md">
                            <Stack gap={4}>
                                <Text size="sm" c="dimmed">
                                    Preferências da tabela e das colunas dos itens do orçamento.
                                </Text>
                            </Stack>
                                <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                                    <Stack gap="sm">
                                        <Stack gap={4}>
                                            <Title order={5}>Interface do orçamento</Title>
                                            <Text size="sm" c="dimmed">
                                                Defina como a tabela de itens será aberta por padrão.
                                            </Text>
                                        </Stack>
                                        <SettingsOption
                                            label="Iniciar no modo simples"
                                            description="Novas tabelas de orçamento começam no modo simples."
                                            checked={categorySettings.defaultSimpleMode}
                                            onChange={(checked) => onChange({
                                                interface: { budgetTable: { defaultSimpleMode: checked } },
                                            })}
                                        />
                                        <SettingsOption
                                            label="Iniciar com caixas de seleção habilitadas"
                                            description="Novos orçamentos e orçamentos abertos começam exibindo a coluna de caixas de seleção."
                                            checked={categorySettings.defaultTagEditingEnabled}
                                            onChange={(checked) => onChange({
                                                interface: { budgetTable: { defaultTagEditingEnabled: checked } },
                                            })}
                                        />
                                        <Group justify="space-between" align="center" gap="md">
                                            <Stack gap={2}>
                                                <Text size="sm" fw={500}>
                                                    Status padrão do orçamento
                                                </Text>
                                                <Text size="xs" c="dimmed">
                                                    Aplicado ao criar novos orçamentos. Você pode alterá-lo no formulário.
                                                </Text>
                                            </Stack>
                                            <Select
                                                aria-label="Status padrão de novos orçamentos"
                                                data={statusOptions.map(({ value, label }) => ({
                                                    value: String(value),
                                                    label,
                                                }))}
                                                value={String(categorySettings.defaultQuotationStatus)}
                                                onChange={(value) => {
                                                    const status = statusOptions.find(
                                                        (option) => String(option.value) === value,
                                                    );
                                                    if (!status) return;

                                                    onChange({
                                                        interface: {
                                                            budgetTable: {
                                                                defaultQuotationStatus: status.value,
                                                            },
                                                        },
                                                    });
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
                                                w={180}
                                            />
                                        </Group>
                                    </Stack>
                                </Paper>

                                <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                                    <Stack gap="sm">
                                        <Stack gap={4}>
                                            <Title order={5}>Colunas dos itens do orçamento</Title>
                                            <Text size="sm" c="dimmed">
                                                Escolha quais colunas aparecem no modo simples. A coluna Item é obrigatória.
                                            </Text>
                                        </Stack>
                                        <Paper className={classes.fieldGroup} radius="md" p="sm" withBorder>
                                            <Stack gap="xs">
                                                <Group justify="space-between" align="center">
                                                    <Title order={5}>Sempre visível no modo simples</Title>
                                                    <Badge
                                                        color="gray"
                                                        variant="light"
                                                        leftSection={<IconLock size={12} />}
                                                    >
                                                        Fixo
                                                    </Badge>
                                                </Group>
                                                <Text size="sm" c="dimmed">
                                                    Esta coluna identifica cada item e não pode ser ocultada.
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

                                        <Paper className={classes.fieldGroup} radius="md" p="sm" withBorder>
                                            <Stack gap="xs">
                                                <Group justify="space-between" align="center">
                                                    <Group gap="xs">
                                                        <ThemeIcon size="sm" radius="xl" color="gray" variant="light">
                                                            <IconAdjustments size={14} />
                                                        </ThemeIcon>
                                                        <Title order={5}>Colunas que você pode escolher</Title>
                                                    </Group>
                                                    <Badge color="gray" variant="light">
                                                        Personalizáveis
                                                    </Badge>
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
                                                                        ? [...categorySettings.simpleModeVisibleColumns, id]
                                                                        : categorySettings.simpleModeVisibleColumns.filter(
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
                                        </Paper>
                                    </Stack>
                                </Paper>
                        </Stack>
                    </Tabs.Panel>

                    <Tabs.Panel value="item-form" pt="md">
                            <Stack gap="md">
                                <Stack gap={4}>
                                    <Text size="sm" c="dimmed">
                                        Preferências dos dados de referência e dos valores do item.
                                    </Text>
                                </Stack>
                                <ItemFormSettingsCard
                                    title="Dados de referência"
                                    description="Preferências para descrição, códigos e informações relacionadas ao item."
                                    requiredFields={itemReferenceRequiredFields}
                                    defaultSimpleMode={referenceSettings.defaultSimpleMode}
                                    visibleFields={referenceSettings.simpleModeVisibleFields}
                                    fields={itemReferenceSimpleFields}
                                    onDefaultSimpleModeChange={(enabled) => onChange({
                                        interface: {
                                            itemForm: {
                                                itemReference: { defaultSimpleMode: enabled },
                                            },
                                        },
                                    })}
                                    additionalOption={{
                                        label: "Limpar código interno automaticamente",
                                        description: "Remove hífens, espaços e pontuação enquanto você digita. Desativado por padrão.",
                                        checked: referenceSettings.cleanInternalCodeOnInput,
                                        onChange: (enabled) => onChange({
                                            interface: {
                                                itemForm: {
                                                    itemReference: {
                                                        cleanInternalCodeOnInput: enabled,
                                                    },
                                                },
                                            },
                                        }),
                                    }}
                                    onVisibleFieldsChange={(field, enabled) => {
                                        const nextFields = enabled
                                            ? [...referenceSettings.simpleModeVisibleFields, field]
                                            : referenceSettings.simpleModeVisibleFields.filter(
                                                (currentField) => currentField !== field,
                                            );

                                        onChange({
                                            interface: {
                                                itemForm: {
                                                    itemReference: { simpleModeVisibleFields: nextFields },
                                                },
                                            },
                                        });
                                    }}
                                />
                                <ItemFormSettingsCard
                                    title="Valores do item"
                                    description="Preferências para preços, quantidades, impostos e custos adicionais."
                                    requiredFields={itemValuesRequiredFields}
                                    defaultSimpleMode={valuesSettings.defaultSimpleMode}
                                    visibleFields={valuesSettings.simpleModeVisibleFields}
                                    fields={itemValuesSimpleFields}
                                    defaultValues={{
                                        markup: valuesSettings.defaultMarkup,
                                        boarding: valuesSettings.defaultBoarding,
                                        boardingMode: valuesSettings.defaultBoardingMode,
                                        delivery: valuesSettings.defaultDelivery,
                                    }}
                                    onDefaultSimpleModeChange={(enabled) => onChange({
                                        interface: {
                                            itemForm: {
                                                itemValues: { defaultSimpleMode: enabled },
                                            },
                                        },
                                    })}
                                    onVisibleFieldsChange={(field, enabled) => {
                                        const nextFields = enabled
                                            ? [...valuesSettings.simpleModeVisibleFields, field]
                                            : valuesSettings.simpleModeVisibleFields.filter(
                                                (currentField) => currentField !== field,
                                            );

                                        onChange({
                                            interface: {
                                                itemForm: {
                                                    itemValues: { simpleModeVisibleFields: nextFields },
                                                },
                                            },
                                        });
                                    }}
                                    onDefaultValuesChange={(itemValuesUpdate) => {
                                        onChange({
                                            interface: {
                                                itemForm: { itemValues: itemValuesUpdate },
                                            },
                                        });
                                    }}
                                />
                            </Stack>
                    </Tabs.Panel>
                </Tabs>
                </Stack>
            </div>
        </Tabs.Panel>
    );
};

const GroupHeader = ({
    dirty,
    saving,
    isDefault,
    onSave,
    onRestoreDefaults,
    onRequestClose,
}: {
    dirty: boolean;
    saving: boolean;
    isDefault: boolean;
    onSave: () => void;
    onRestoreDefaults: () => void;
    onRequestClose: () => void;
}) => (
    <div className={classes.panelHeader}>
        <Title order={3}>Interface</Title>
        <Group gap="sm">
            <SettingsSaveStatus pendingWrites={saving ? 1 : 0} />
            <Button
                size="xs"
                color="green"
                variant="light"
                leftSection={<IconDeviceFloppy size={16} />}
                disabled={!dirty || saving}
                onClick={onSave}
            >
                Salvar alterações da interface
            </Button>
            <Button
                size="xs"
                color="red"
                variant="light"
                leftSection={<IconTrash size={16} />}
                disabled={saving || isDefault}
                onClick={onRestoreDefaults}
            >
                Restaurar padrões da interface
            </Button>
            <ActionIcon
                variant="light"
                color="gray"
                aria-label="Fechar configurações"
                disabled={saving}
                onClick={onRequestClose}
            >
                <IconX size={16} />
            </ActionIcon>
        </Group>
    </div>
);

export default SettingsInterfacePanel;
