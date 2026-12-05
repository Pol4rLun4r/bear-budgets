import {
    Button,
    Group,
    Radio,
    Stack,
    Tabs,
} from '@mantine/core';
import {
    IconColorSwatch,
    IconDeviceFloppy,
    IconMoon,
    IconSun,
    IconTrash,
} from '@tabler/icons-react';
import SettingsSaveStatus from './SettingsSaveStatus';
import SettingsSectionHeader from './SettingsSectionHeader';
import SettingsGroup from './SettingsGroup';
import SettingsScalePanel from './interface/SettingsScalePanel';
import { getSettingsCategory } from '../settings.data';
import classes from '../Settings.module.css';

interface SettingsAppearancePanelProps {
    settings?: AppSettings['appearance'];
    interfaceSettings?: Pick<AppSettings['interface'], 'autoScale' | 'scalePercent'>;
    dirty: boolean;
    saving: boolean;
    onChange: (update: AppSettingsUpdate) => void;
    onSave: () => void;
}

const SettingsAppearancePanel = ({
    settings,
    interfaceSettings,
    dirty,
    saving,
    onChange,
    onSave,
}: SettingsAppearancePanelProps) => {
    const restoreDefaults = () => onChange({
        appearance: { colorScheme: 'auto' },
    });

    return (
        <Tabs.Panel value="appearance" className={classes.interfacePanel}>
            <div className={classes.panelHeader}>
                <SettingsSectionHeader category={getSettingsCategory('appearance')} />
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
                        Salvar alterações de aparência
                    </Button>
                    <Button
                        size="xs"
                        color="red"
                        variant="light"
                        leftSection={<IconTrash size={16} />}
                        disabled={saving || settings?.colorScheme === 'auto'}
                        onClick={restoreDefaults}
                    >
                        Restaurar padrão
                    </Button>
                </Group>
            </div>
            <div className={classes.interfaceScrollArea}>
                <Stack gap="lg">
                    {interfaceSettings && (
                        <SettingsScalePanel
                            autoScale={interfaceSettings.autoScale}
                            scalePercent={interfaceSettings.scalePercent}
                            onChange={onChange}
                        />
                    )}
                    <SettingsGroup
                        title="Tema"
                        description="Escolha como o Bear Budgets deve aparecer. A opção do sistema acompanha automaticamente a preferência do seu dispositivo."
                        icon={<IconColorSwatch size={18} stroke={1.6} />}
                    >
                            <Radio.Group
                                label="Aparência do aplicativo"
                                value={settings?.colorScheme ?? 'auto'}
                                onChange={(value) => {
                                    if (value === 'auto' || value === 'light' || value === 'dark') {
                                        onChange({ appearance: { colorScheme: value } });
                                    }
                                }}
                            >
                                <Stack gap="xs" mt="xs">
                                    <Radio
                                        value="auto"
                                        label="Seguir o sistema"
                                        description="Usa o modo claro ou escuro definido no dispositivo."
                                    />
                                    <Radio
                                        value="light"
                                        label="Modo claro"
                                        description="Mantém a interface clara."
                                        icon={IconSun}
                                    />
                                    <Radio
                                        value="dark"
                                        label="Modo escuro"
                                        description="Mantém a interface escura."
                                        icon={IconMoon}
                                    />
                                </Stack>
                            </Radio.Group>
                    </SettingsGroup>
                </Stack>
            </div>
        </Tabs.Panel>
    );
};

export default SettingsAppearancePanel;
