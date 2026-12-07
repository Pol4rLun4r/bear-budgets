import { useEffect, useState } from 'react';
import {
    ActionIcon,
    Alert,
    Button,
    Group,
    Loader,
    Stack,
    Tabs,
    Text,
    Textarea,
    Tooltip,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconAlertCircle, IconReceipt, IconTrash } from '@tabler/icons-react';
import SettingsGroup from './SettingsGroup';
import SettingsSectionHeader from './SettingsSectionHeader';
import { getSettingsCategory } from '../settings.data';
import errorMessage from '../utils/errorMessage';
import classes from '../Settings.module.css';

const MAX_CONDITION_LENGTH = 2_000;

const SettingsPaymentConditionsPanel = () => {
    const [conditions, setConditions] = useState<string[]>([]);
    const [condition, setCondition] = useState('');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [reloadCount, setReloadCount] = useState(0);

    useEffect(() => {
        let isMounted = true;
        window.api.paymentConditions.get().then((savedConditions) => {
            if (isMounted) setConditions(savedConditions);
        }).catch((error: unknown) => {
            if (isMounted) setLoadError(errorMessage(error));
        }).finally(() => {
            if (isMounted) setLoading(false);
        });

        return () => {
            isMounted = false;
        };
    }, [reloadCount]);

    const addCondition = async () => {
        if (saving || !condition.trim()) return;

        setSaving(true);
        try {
            const savedConditions = await window.api.paymentConditions.add(condition);
            setConditions(savedConditions);
            setCondition('');
            notifications.show({
                color: 'green',
                title: 'Condição adicionada',
                message: 'A condição já pode ser usada nos pedidos.',
            });
        } catch (error) {
            notifications.show({
                color: 'red',
                title: 'Não foi possível adicionar a condição',
                message: errorMessage(error),
            });
        } finally {
            setSaving(false);
        }
    };

    const removeCondition = async (value: string) => {
        if (saving) return;

        setSaving(true);
        try {
            setConditions(await window.api.paymentConditions.remove(value));
            notifications.show({
                color: 'green',
                title: 'Condição removida',
                message: 'A condição não aparecerá mais como sugestão. Pedidos salvos não são alterados.',
            });
        } catch (error) {
            notifications.show({
                color: 'red',
                title: 'Não foi possível remover a condição',
                message: errorMessage(error),
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <Tabs.Panel value="payment-conditions" className={classes.panel}>
            <Stack gap="lg">
                <SettingsSectionHeader category={getSettingsCategory('payment-conditions')} />

                <SettingsGroup
                    title="Adicionar condição"
                    description="Cadastre textos reutilizáveis. Nos pedidos, você também poderá digitar uma condição que não esteja salva aqui."
                    icon={<IconReceipt size={18} stroke={1.6} />}
                >
                    <Stack gap="sm">
                        <Textarea
                            label="Condição de pagamento"
                            placeholder="Ex.: Pagamento em até 30 dias após o recebimento."
                            value={condition}
                            maxLength={MAX_CONDITION_LENGTH}
                            minRows={2}
                            maxRows={5}
                            autosize
                            disabled={saving || loading || loadError !== null}
                            onChange={(event) => setCondition(event.currentTarget.value)}
                        />
                        <Button
                            w="fit-content"
                            onClick={() => void addCondition()}
                            loading={saving}
                            disabled={
                                !condition.trim()
                                || loading
                                || loadError !== null
                                || conditions.length >= 100
                            }
                        >
                            Adicionar condição
                        </Button>
                    </Stack>
                </SettingsGroup>

                <SettingsGroup
                    title="Condições salvas"
                    description="Remover uma sugestão não modifica os pedidos que já usam esse texto."
                    icon={<IconReceipt size={18} stroke={1.6} />}
                >
                    <Stack gap="sm">
                        <Text size="sm" c="dimmed">{conditions.length} de 100</Text>
                        {loading ? (
                            <Group gap="xs">
                                <Loader size="sm" />
                                <Text size="sm" c="dimmed">Carregando condições…</Text>
                            </Group>
                        ) : loadError ? (
                            <Alert color="red" icon={<IconAlertCircle size={16} />}>
                                <Stack gap="xs">
                                    <Text size="sm">{loadError}</Text>
                                    <Button
                                        size="xs"
                                        variant="light"
                                        w="fit-content"
                                        onClick={() => {
                                            setLoading(true);
                                            setLoadError(null);
                                            setReloadCount((count) => count + 1);
                                        }}
                                    >
                                        Tentar novamente
                                    </Button>
                                </Stack>
                            </Alert>
                        ) : conditions.length === 0 ? (
                            <Text size="sm" c="dimmed">
                                Nenhuma condição cadastrada. Adicione uma acima para começar.
                            </Text>
                        ) : (
                            <Stack gap="xs">
                                {conditions.map((savedCondition) => (
                                    <Group
                                        key={savedCondition}
                                        justify="space-between"
                                        wrap="nowrap"
                                        gap="sm"
                                    >
                                        <Tooltip label={savedCondition} withArrow multiline maw={360}>
                                            <Text
                                                size="sm"
                                                truncate
                                                style={{ minWidth: 0, flex: 1 }}
                                            >
                                                {savedCondition}
                                            </Text>
                                        </Tooltip>
                                        <ActionIcon
                                            variant="subtle"
                                            color="red"
                                            aria-label={`Remover condição: ${savedCondition}`}
                                            disabled={saving}
                                            onClick={() => void removeCondition(savedCondition)}
                                        >
                                            <IconTrash size={16} />
                                        </ActionIcon>
                                    </Group>
                                ))}
                            </Stack>
                        )}
                    </Stack>
                </SettingsGroup>
            </Stack>
        </Tabs.Panel>
    );
};

export default SettingsPaymentConditionsPanel;
