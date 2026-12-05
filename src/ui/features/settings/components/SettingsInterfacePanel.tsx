import {
    Button,
    Group,
    Stack,
    Tabs,
} from '@mantine/core';
import {
    IconDeviceFloppy,
    IconTrash,
} from '@tabler/icons-react';
import { defaultSimpleModeVisibleColumns } from '@/features/budget/budgetForm/components/itemTable/budgetTableColumns';
import {
    defaultItemReferenceSimpleFields,
    defaultItemValuesSimpleFields,
} from '../itemFormSettings.data';
import SettingsSaveStatus from './SettingsSaveStatus';
import SettingsSectionHeader from './SettingsSectionHeader';
import SettingsBudgetDefaultsPanel from './interface/SettingsBudgetDefaultsPanel';
import SettingsBudgetColumnsPanel from './interface/SettingsBudgetColumnsPanel';
import SettingsItemFormPanel from './interface/SettingsItemFormPanel';
import { getSettingsCategory } from '../settings.data';
import classes from '../Settings.module.css';

interface SettingsInterfacePanelProps {
    category: string;
    settings?: AppSettings['interface'];
    dirty: boolean;
    saving: boolean;
    onChange: (update: AppSettingsUpdate) => void;
    onSave: () => void;
}

interface InterfacePanelFrameProps {
    category: string;
    dirty: boolean;
    saving: boolean;
    isDefault: boolean;
    onSave: () => void;
    onRestoreDefaults: () => void;
    children: React.ReactNode;
}

const InterfacePanelFrame = ({
    category,
    dirty,
    saving,
    isDefault,
    onSave,
    onRestoreDefaults,
    children,
}: InterfacePanelFrameProps) => (
    <Tabs.Panel value={category} className={classes.interfacePanel}>
        <div className={classes.panelHeader}>
            <SettingsSectionHeader category={getSettingsCategory(category)} />
            <Group gap="sm" className={classes.panelActions}>
                <SettingsSaveStatus pendingWrites={saving ? 1 : 0} />
                <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconDeviceFloppy size={16} />}
                    disabled={!dirty || saving}
                    onClick={onSave}
                >
                    Salvar
                </Button>
                <Button
                    size="xs"
                    variant="subtle"
                    color="gray"
                    leftSection={<IconTrash size={16} />}
                    disabled={saving || isDefault}
                    onClick={onRestoreDefaults}
                >
                    Restaurar padrões
                </Button>
            </Group>
        </div>
        <div className={classes.interfaceScrollArea}>
            <Stack gap="xl">{children}</Stack>
        </div>
    </Tabs.Panel>
);

const SettingsInterfacePanel = ({
    category,
    settings,
    dirty,
    saving,
    onChange,
    onSave,
}: SettingsInterfacePanelProps) => {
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

    const frameProps = {
        category,
        dirty,
        saving,
        isDefault,
        onSave,
        onRestoreDefaults: restoreDefaults,
    };

    if (category === 'budget-settings') {
        return (
            <InterfacePanelFrame {...frameProps}>
                <SettingsBudgetDefaultsPanel
                    settings={categorySettings}
                    onChange={onChange}
                />
            </InterfacePanelFrame>
        );
    }

    if (category === 'budget-columns') {
        return (
            <InterfacePanelFrame {...frameProps}>
                <SettingsBudgetColumnsPanel
                    settings={categorySettings}
                    onChange={onChange}
                />
            </InterfacePanelFrame>
        );
    }

    if (category === 'item-form-settings' || category === 'item-form-fields') {
        return (
            <InterfacePanelFrame {...frameProps}>
                <SettingsItemFormPanel
                    view={category === 'item-form-settings' ? 'defaults' : 'fields'}
                    settings={itemFormSettings}
                    onChange={onChange}
                />
            </InterfacePanelFrame>
        );
    }

    return null;
};

export default SettingsInterfacePanel;
