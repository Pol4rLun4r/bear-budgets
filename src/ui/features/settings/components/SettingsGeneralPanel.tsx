import { useState } from 'react';
import { ActionIcon, Alert, Button, Group, Modal, Paper, Stack, Tabs, Text, Title } from '@mantine/core';
import { IconAlertTriangle, IconDeviceFloppy, IconTrash, IconX } from '@tabler/icons-react';
import SettingsOption from './SettingsOption';
import SettingsSaveStatus from './SettingsSaveStatus';
import classes from '../Settings.module.css';

interface SettingsGeneralPanelProps {
    settings?: AppSettings['general'];
    dirty: boolean;
    saving: boolean;
    onChange: (update: AppSettingsUpdate) => void;
    onSave: () => void;
    onRequestClose: () => void;
}

interface PreviewFeaturesOptionProps {
    enabled: boolean;
    disabled: boolean;
    onChange: (enabled: boolean) => void;
}

const PreviewFeaturesOption = ({
    enabled,
    disabled,
    onChange,
}: PreviewFeaturesOptionProps) => {
    const [warningOpened, setWarningOpened] = useState(false);

    const handleChange = (nextValue: boolean) => {
        if (nextValue) {
            setWarningOpened(true);
            return;
        }

        onChange(false);
    };

    const confirmEnable = () => {
        onChange(true);
        setWarningOpened(false);
    };

    return (
        <>
            <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                <Stack gap="sm">
                    <Stack gap={4}>
                        <Title order={5}>Melhorias e correções em prévia</Title>
                        <Text size="sm" c="dimmed">
                            Ative para testar melhorias e correções experimentais do Bear Budgets em
                            produção. Elas não têm garantia de fazer parte da versão final.
                        </Text>
                    </Stack>
                    <SettingsOption
                        label="Habilitar melhorias e correções em prévia"
                        description="Ativa mudanças experimentais disponibilizadas para teste."
                        checked={enabled}
                        disabled={disabled}
                        onChange={handleChange}
                    />
                </Stack>
            </Paper>
            <Modal
                opened={warningOpened}
                onClose={() => setWarningOpened(false)}
                title="Habilitar melhorias e correções em prévia?"
                centered
                size="md"
            >
                <Stack gap="md">
                    <Alert
                        color="orange"
                        icon={<IconAlertTriangle size={18} />}
                        title="Versão experimental"
                    >
                        Ao usar funções em prévia, alguns bugs podem aparecer e corrupções
                        imprevisíveis podem acontecer com os dados já salvos.
                    </Alert>
                    <Text size="sm" c="dimmed">
                        Essas funcionalidades são disponibilizadas para serem testadas em produção.
                        A prévia não significa que algo será incluído na versão final do aplicativo.
                    </Text>
                    <Group justify="flex-end">
                        <Button
                            variant="default"
                            onClick={() => setWarningOpened(false)}
                        >
                            Cancelar
                        </Button>
                        <Button color="orange" onClick={confirmEnable}>
                            Entendi, habilitar
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </>
    );
};

const SettingsGeneralPanel = ({
    settings,
    dirty,
    saving,
    onChange,
    onSave,
    onRequestClose,
}: SettingsGeneralPanelProps) => (
    <Tabs.Panel value="general" className={classes.interfacePanel}>
        <div className={classes.panelHeader}>
            <Title order={3}>Geral</Title>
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
                    Salvar alterações gerais
                </Button>
                <Button
                    size="xs"
                    color="red"
                    variant="light"
                    leftSection={<IconTrash size={16} />}
                    disabled={saving || (
                        settings?.automaticUpdates === true &&
                        settings?.autoOpenNews === true &&
                        settings?.previewFeaturesEnabled === false
                    )}
                    onClick={() => onChange({
                        general: {
                            automaticUpdates: true,
                            autoOpenNews: true,
                            previewFeaturesEnabled: false,
                        },
                    })}
                >
                    Restaurar padrões gerais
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
        <div className={classes.interfaceScrollArea}>
            <Stack gap="lg">
                <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                    <Stack gap={4}>
                        <Title order={5}>Versão do aplicativo</Title>
                        <Text size="sm" c="dimmed">
                            Bear Budgets {__APP_VERSION__}
                        </Text>
                    </Stack>
                </Paper>
                <Paper className={classes.exampleCard} radius="lg" p="md" withBorder>
                    <Stack gap="sm">
                        <Stack gap={4}>
                            <Title order={5}>Atualizações do aplicativo</Title>
                            <Text size="sm" c="dimmed">
                                Escolha como o Bear Budgets deve instalar novas versões.
                            </Text>
                        </Stack>
                        <SettingsOption
                            label="Atualizar o aplicativo automaticamente"
                            description="Verifica, baixa e instala novas versões ao iniciar o aplicativo."
                            checked={settings?.automaticUpdates ?? true}
                            disabled={!settings}
                            onChange={(automaticUpdates) => onChange({
                                general: { automaticUpdates },
                            })}
                        />
                        <SettingsOption
                            label="Abrir novidades após uma atualização"
                            description="Abre o diário automaticamente ao iniciar a nova versão. Se desativado, você recebe uma notificação."
                            checked={settings?.autoOpenNews ?? true}
                            disabled={!settings}
                            onChange={(autoOpenNews) => onChange({
                                general: { autoOpenNews },
                            })}
                        />
                    </Stack>
                </Paper>
                <PreviewFeaturesOption
                    enabled={settings?.previewFeaturesEnabled ?? false}
                    disabled={!settings}
                    onChange={(previewFeaturesEnabled) => onChange({
                        general: { previewFeaturesEnabled },
                    })}
                />
            </Stack>
        </div>
    </Tabs.Panel>
);

export default SettingsGeneralPanel;
