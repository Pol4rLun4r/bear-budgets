import { useEffect, useState } from "react";
import { Alert, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconAlertTriangle, IconDeviceFloppy, IconInfoCircle } from "@tabler/icons-react";
import SettingsGroup from "./SettingsGroup";

const readBackupState = () => window.api.data.getBackupState();

const formatBackupDate = (date: string) => new Date(date).toLocaleString();

const SettingsDataPanel = () => {
    const [backupState, setBackupState] = useState<DatabaseBackupState>();
    const [loadFailed, setLoadFailed] = useState(false);
    const [creating, setCreating] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [selectedBackup, setSelectedBackup] = useState<DatabaseBackupInfo | null>(null);

    useEffect(() => {
        let disposed = false;
        void readBackupState()
            .then((state) => {
                if (!disposed) setBackupState(state);
            })
            .catch(() => {
                if (!disposed) setLoadFailed(true);
            });

        return () => {
            disposed = true;
        };
    }, []);

    const createBackup = async () => {
        setCreating(true);
        try {
            await window.api.data.createBackup();
            setBackupState(await readBackupState());
            notifications.show({
                color: "green",
                title: "Backup criado",
                message: "Uma cópia local dos dados foi criada.",
            });
        } catch {
            notifications.show({
                color: "red",
                title: "Não foi possível criar o backup",
                message: "Verifique o espaço disponível e tente novamente.",
            });
        } finally {
            setCreating(false);
        }
    };

    const restoreBackup = async () => {
        if (!selectedBackup) return;

        setRestoring(true);
        try {
            await window.api.data.restoreBackup(selectedBackup.id);
            notifications.show({
                color: "blue",
                title: "Restaurando backup",
                message: "O aplicativo será reiniciado para concluir a restauração.",
            });
        } catch {
            notifications.show({
                color: "red",
                title: "Não foi possível restaurar o backup",
                message: "Os dados atuais foram mantidos. Tente novamente.",
            });
            setRestoring(false);
            setSelectedBackup(null);
        }
    };

    return (
        <>
            <SettingsGroup
                title="Dados e backups"
                description="Os orçamentos ficam neste dispositivo; backups automáticos são mantidos localmente."
                icon={<IconDeviceFloppy size={18} stroke={1.6} />}
            >
                <Stack gap="md">
                    <Alert
                        color="blue"
                        icon={<IconInfoCircle size={18} />}
                        title="Privacidade"
                    >
                        O Bear Budgets não envia orçamentos para servidores. Ele acessa o GitHub
                        para atualizações no Windows e o GitHub Pages para carregar novidades.
                        Links de referência só são abertos quando você clica neles.
                    </Alert>

                    {backupState?.enabled && (
                        <Stack gap={2}>
                            <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
                                Dados do aplicativo: {backupState.dataDirectory}
                            </Text>
                            <Text size="xs" c="dimmed" style={{ overflowWrap: "anywhere" }}>
                                Backups locais: {backupState.directory}
                            </Text>
                        </Stack>
                    )}

                    {loadFailed && (
                        <Text size="sm" c="red">
                            Não foi possível carregar o estado dos backups.
                        </Text>
                    )}

                    <Group justify="space-between" wrap="wrap">
                        <Text size="sm" c="dimmed">
                            {backupState?.enabled
                                ? `${backupState.backups.length} de 10 backups disponíveis`
                                : "Backups indisponíveis neste modo de execução."}
                        </Text>
                        <Button
                            size="xs"
                            leftSection={<IconDeviceFloppy size={16} />}
                            loading={creating}
                            disabled={!backupState?.enabled}
                            onClick={() => void createBackup()}
                        >
                            Criar backup agora
                        </Button>
                    </Group>

                    {backupState?.backups.map((backup) => (
                        <Group key={backup.id} justify="space-between" wrap="wrap" gap="xs">
                            <Text size="sm">{formatBackupDate(backup.createdAt)}</Text>
                            <Button
                                size="compact-xs"
                                variant="light"
                                color="orange"
                                leftSection={<IconAlertTriangle size={14} />}
                                disabled={restoring}
                                onClick={() => setSelectedBackup(backup)}
                            >
                                Restaurar
                            </Button>
                        </Group>
                    ))}

                    {backupState?.enabled && backupState.backups.length === 0 && (
                        <Text size="sm" c="dimmed">Ainda não há backups locais.</Text>
                    )}
                </Stack>
            </SettingsGroup>

            <Modal
                opened={selectedBackup !== null}
                onClose={() => setSelectedBackup(null)}
                title="Restaurar este backup?"
                centered
                size="sm"
            >
                <Stack gap="md">
                    <Alert color="orange" icon={<IconAlertTriangle size={18} />}>
                        O aplicativo criará um backup dos dados atuais, substituirá o banco pela
                        cópia selecionada e reiniciará.
                    </Alert>
                    <Text size="sm" c="dimmed">
                        Backup de {selectedBackup ? formatBackupDate(selectedBackup.createdAt) : ""}
                    </Text>
                    <Group justify="flex-end">
                        <Button variant="default" onClick={() => setSelectedBackup(null)}>
                            Cancelar
                        </Button>
                        <Button color="orange" loading={restoring} onClick={() => void restoreBackup()}>
                            Restaurar e reiniciar
                        </Button>
                    </Group>
                </Stack>
            </Modal>
        </>
    );
};

export default SettingsDataPanel;