import { Badge, Group, Paper, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAdjustments, IconLock } from '@tabler/icons-react';
import SettingsOption from './SettingsOption';
import ItemFormDefaultValues from './ItemFormDefaultValues';
import SettingsGroup from './SettingsGroup';
import classes from '../Settings.module.css';

type SimpleFormField = ItemReferenceVisibleField | ItemValuesVisibleField;

interface ItemFormSettingsCardProps<T extends SimpleFormField> {
    view: 'defaults' | 'fields';
    title: string;
    description: string;
    requiredFields: {
        label: string;
        description: string;
    }[];
    defaultSimpleMode: boolean;
    visibleFields: T[];
    fields: {
        id: T;
        label: string;
        description: string;
    }[];
    onDefaultSimpleModeChange: (enabled: boolean) => void;
    onVisibleFieldsChange: (
        field: T,
        enabled: boolean,
    ) => void;
    defaultValues?: {
        markup: number;
        boarding: number;
        boardingMode: BoardingInputMode;
        delivery: number;
        purchaseShippingBeforeMarkup: boolean;
        customerShippingBeforeMarkup: boolean;
    };
    onDefaultValuesChange?: (values: {
        defaultMarkup?: number;
        defaultBoarding?: number;
        defaultBoardingMode?: BoardingInputMode;
        defaultDelivery?: number;
        defaultPurchaseShippingBeforeMarkup?: boolean;
        defaultCustomerShippingBeforeMarkup?: boolean;
    }) => void;
    additionalOption?: {
        label: string;
        description: string;
        checked: boolean;
        onChange: (enabled: boolean) => void;
    };
}

const ItemFormSettingsCard = <T extends SimpleFormField>({
    view,
    title,
    description,
    requiredFields,
    defaultSimpleMode,
    visibleFields,
    fields,
    onDefaultSimpleModeChange,
    onVisibleFieldsChange,
    defaultValues,
    onDefaultValuesChange,
    additionalOption,
}: ItemFormSettingsCardProps<T>) => {
    const activeFields = new Set(visibleFields);
    const isDefaultsView = view === 'defaults';

    return (
        <SettingsGroup
            title={title}
            description={description}
            icon={<IconAdjustments size={18} stroke={1.6} />}
        >
            <Stack gap="sm">
                {isDefaultsView ? (
                    <>
                        <SettingsOption
                            label="Iniciar no modo simples"
                            description="Este formulário começa no modo simples ao abrir."
                            checked={defaultSimpleMode}
                            onChange={onDefaultSimpleModeChange}
                        />
                        {defaultValues && onDefaultValuesChange && (
                            <ItemFormDefaultValues
                                values={{
                                    defaultMarkup: defaultValues.markup,
                                    defaultBoarding: defaultValues.boarding,
                                    defaultBoardingMode: defaultValues.boardingMode,
                                    defaultDelivery: defaultValues.delivery,
                                    defaultPurchaseShippingBeforeMarkup:
                                        defaultValues.purchaseShippingBeforeMarkup,
                                    defaultCustomerShippingBeforeMarkup:
                                        defaultValues.customerShippingBeforeMarkup,
                                }}
                                onChange={onDefaultValuesChange}
                            />
                        )}
                    </>
                ) : (
                    <>
                        <Paper className={classes.fieldGroup} radius="md" p="md">
                            <Stack gap="xs">
                                <Group justify="space-between" align="center">
                                    <Title order={5}>Campos sempre visíveis</Title>
                                    <Badge color="gray" variant="light">Fixos</Badge>
                                </Group>
                                <Text size="sm" c="dimmed">
                                    Estes campos são essenciais e não podem ser ocultados.
                                </Text>
                                {requiredFields.map((field) => (
                                    <Group key={field.label} gap="xs" wrap="nowrap">
                                        <ThemeIcon size="sm" radius="xl" color="gray" variant="light">
                                            <IconLock size={12} />
                                        </ThemeIcon>
                                        <Stack gap={0}>
                                            <Text size="sm" fw={600}>{field.label}</Text>
                                            <Text size="xs" c="dimmed">{field.description}</Text>
                                        </Stack>
                                    </Group>
                                ))}
                            </Stack>
                        </Paper>
                        {additionalOption && (
                            <SettingsOption
                                label={additionalOption.label}
                                description={additionalOption.description}
                                checked={additionalOption.checked}
                                onChange={additionalOption.onChange}
                            />
                        )}
                        <Paper className={classes.fieldGroup} radius="md" p="md">
                            <Stack gap="xs">
                                <Group justify="space-between" align="center">
                                    <Group gap="xs">
                                        <ThemeIcon size="sm" radius="xl" variant="light">
                                            <IconAdjustments size={14} />
                                        </ThemeIcon>
                                        <Title order={5}>Campos que você pode escolher</Title>
                                    </Group>
                                    <Badge color="gray" variant="light">Personalizáveis</Badge>
                                </Group>
                                <Text size="sm" c="dimmed">
                                    Ative para mostrar o campo no modo simples. Se desativado, ele aparece apenas no modo completo.
                                </Text>
                                <Stack gap={0}>
                                    {fields.map(({ id, label, description: fieldDescription }, index) => (
                                        <div
                                            key={id}
                                            className={index === 0 ? undefined : classes.optionDivider}
                                        >
                                            <SettingsOption
                                                label={label}
                                                description={fieldDescription}
                                                checked={activeFields.has(id)}
                                                onChange={(enabled) => onVisibleFieldsChange(id, enabled)}
                                            />
                                        </div>
                                    ))}
                                </Stack>
                            </Stack>
                        </Paper>
                    </>
                )}
            </Stack>
        </SettingsGroup>
    );
};

export default ItemFormSettingsCard;
