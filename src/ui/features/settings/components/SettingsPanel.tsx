import { Tabs } from '@mantine/core';
import type { SettingsCategory } from '../settings.data';
import SettingsSectionHeader from './SettingsSectionHeader';
import classes from '../Settings.module.css';

interface SettingsPanelProps {
    category: SettingsCategory;
}

const SettingsPanel = ({ category }: SettingsPanelProps) => (
    <Tabs.Panel value={category.value} className={classes.panel}>
        <SettingsSectionHeader category={category} />
    </Tabs.Panel>
);

export default SettingsPanel;
