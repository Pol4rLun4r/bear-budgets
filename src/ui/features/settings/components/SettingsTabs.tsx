import { useEffect, useState } from 'react';
import { Tabs } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useAppDispatch, useAppSelector } from '@/app/reduxHooks';
import SettingsNavigation from './SettingsNavigation';
import SettingsPanel from './SettingsPanel';
import SettingsGeneralPanel from './SettingsGeneralPanel';
import SettingsInterfacePanel from './SettingsInterfacePanel';
import SettingsAppearancePanel from './SettingsAppearancePanel';
import SettingsMarginsPanel from './SettingsMarginsPanel';
import SettingsPaymentConditionsPanel from './SettingsPaymentConditionsPanel';
import SettingsDataPanel from './SettingsDataPanel';
import BrandManagementPanel from '@/features/brands/components/BrandManagementPanel';
import SupplierManagementPanel from '@/features/suppliers/components/SupplierManagementPanel';
import SettingsQuotationStatusAliasesPanel from './SettingsQuotationStatusAliasesPanel';
import SettingsPromptScriptsPanel from './SettingsPromptScriptsPanel';
import { appSettingsCategories } from '../settings.data';
import type { SettingsCategory } from '../settings.data';
import { updateSettings } from '../store/settings.slice';
import applySettingsUpdate from '../utils/applySettingsUpdate';
import classes from '../Settings.module.css';

interface SettingsTabsProps {
    onDirtyChange: (dirty: boolean) => void;
    categories?: SettingsCategory[];
    initialCategory?: string;
    focused?: boolean;
    growToContent?: boolean;
}

const SettingsTabs = ({
    onDirtyChange,
    categories = appSettingsCategories,
    initialCategory,
    focused = false,
    growToContent = false,
}: SettingsTabsProps) => {
    const dispatch = useAppDispatch();
    const settings = useAppSelector((state) => state.settings.value);
    const pendingWrites = useAppSelector((state) => state.settings.pendingWrites);
    const [draft, setDraft] = useState<AppSettings | null>(settings);
    const dirty = Boolean(draft && settings && JSON.stringify(draft) !== JSON.stringify(settings));

    useEffect(() => {
        onDirtyChange(dirty);
    }, [dirty, onDirtyChange]);

    const updateDraft = (update: AppSettingsUpdate) => {
        setDraft((current) => current ? applySettingsUpdate(current, update) : current);
    };

    const saveDraft = async () => {
        if (!draft || !dirty || pendingWrites > 0) return;

        try {
            const savedSettings = await dispatch(
                updateSettings({
                    general: draft.general,
                    appearance: draft.appearance,
                    interface: draft.interface,
                }),
            ).unwrap();
            setDraft(savedSettings);
        } catch (error) {
            notifications.show({
                color: 'red',
                title: 'Erro ao salvar configurações',
                message: error instanceof Error ? error.message : 'Tente novamente.',
            });
        }
    };

    return (
        <Tabs
            defaultValue={initialCategory ?? categories[0]?.value}
            orientation="vertical"
            variant="pills"
            keepMounted={false}
            className={focused
                ? `${classes.tabs} ${classes.focusedTabs}${growToContent ? ` ${classes.growToContentTabs}` : ''}`
                : classes.tabs}
        >
            {!focused && <SettingsNavigation categories={categories} />}
            {categories.map((category) => category.value === 'general'
                ? (
                    <SettingsGeneralPanel
                        key={category.value}
                        settings={draft?.general}
                        dirty={dirty}
                        saving={pendingWrites > 0}
                        onChange={updateDraft}
                        onSave={() => void saveDraft()}
                    />
                )
                : category.value === 'data-backups'
                ? (
                    <SettingsDataPanel
                        key={category.value}
                    />
                )
                : [
                    'budget-settings',
                    'budget-columns',
                    'item-form-settings',
                    'item-form-fields',
                ].includes(category.value)
                ? (
                    <SettingsInterfacePanel
                        key={category.value}
                        category={category.value}
                        settings={draft?.interface}
                        dirty={dirty}
                        saving={pendingWrites > 0}
                        onChange={updateDraft}
                        onSave={() => void saveDraft()}
                        focused={focused}
                    />
                )
                : category.value === 'appearance'
                ? (
                    <SettingsAppearancePanel
                        key={category.value}
                        settings={draft?.appearance}
                        interfaceSettings={draft?.interface}
                        dirty={dirty}
                        saving={pendingWrites > 0}
                        onChange={updateDraft}
                        onSave={() => void saveDraft()}
                    />
                )
                : category.value === 'margins'
                ? <SettingsMarginsPanel key={category.value} />
                : category.value === 'payment-conditions'
                ? <SettingsPaymentConditionsPanel key={category.value} />
                : category.value === 'brands'
                ? <BrandManagementPanel key={category.value} />
                : category.value === 'suppliers'
                ? <SupplierManagementPanel key={category.value} />
                : category.value === 'status-aliases'
                ? (
                    <SettingsQuotationStatusAliasesPanel
                        key={category.value}
                        focused={focused}
                        growToContent={growToContent}
                    />
                )
                : category.value === 'prompts'
                ? <SettingsPromptScriptsPanel key={category.value} />
                : <SettingsPanel key={category.value} category={category} />
            )}
        </Tabs>
    );
};

export default SettingsTabs;
