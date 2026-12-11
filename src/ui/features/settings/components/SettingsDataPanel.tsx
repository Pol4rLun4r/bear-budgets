import { useEffect, useState } from "react";
import {
    Alert,
    Button,
    Group,
    ScrollArea,
    Stack,
    Tabs,
    Text,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
    IconAlertTriangle,
    IconDeviceFloppy,
    IconInfoCircle,
} from "@tabler/icons-react";
import SettingsGroup from "./SettingsGroup";
import SettingsSectionHeader from "./SettingsSectionHeader";
import SettingsRestoreBackupModal from "./SettingsRestoreBackupModal";
import SettingsTransferModal from "./SettingsTransferModal";
import { getSettingsCategory } from "../settings.data";
import formatBackupDate from "../utils/formatBackupDate";
import classes from "../Settings.module.css";

const readBackupState = () => window.api.data.getBackupState();

const SettingsDataPanel = () => {
    const [backupState, setBackupState] = useState<DatabaseBackupState>();
    const [loadFailed, setLoadFailed] = useState(false);
    const [creating, setCreating] = useState(false);
    const [restoring, setRestoring] = useState(false);
    const [selectedBackup, setSelectedBackup] = useState<DatabaseBackupInfo | null>(null);
    const [transferAction, setTransferAction] = useState<"export" | "import" | null>(null);
    const [transferPassword, setTransferPassword] = useState("");
    const [transferPasswordConfirmation, setTransferPasswordConfirmation] = useState("");
    const [transferring, setTransferring] = useState(false);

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

    const closeTransferDialog = () => {
        setTransferAction(null);
        setTransferPassword("");
        setTransferPasswordConfirmation("");
    };

    const transferDatabase = async () => {
        if (!transferAction) return;
        if (!backupState?.transferAvailable) {
            notifications.show({
                color: "blue",
                title: "Operação indisponível neste ambiente",
                message: backupState?.developmentMode
                    ? "A transferência real está desativada no modo de desenvolvimento."
                    : "A transferência não está disponível neste modo de execução.",
            });
            return;
        }

        setTransferring(true);
        try {
            const completed = transferAction === "export"
                ? await window.api.data.exportTransfer(transferPassword)
                : await window.api.data.importTransfer(transferPassword);

            if (!completed) return;

            if (transferAction === "export") {
                notifications.show({
                    color: "green",
                    title: "Arquivo de transferência criado",
                    message: "Guarde o arquivo e compartilhe a senha por outro canal.",
                });
                closeTransferDialog();
            } else {
                notifications.show({
                    color: "blue",
                    title: "Transferência preparada",
                    message: "O aplicativo será reiniciado para concluir a importação.",
                });
                closeTransferDialog();
            }
        } catch (error) {
            notifications.show({
                color: "red",
                title: transferAction === "export"
                    ? "Não foi possível exportar os dados"
                    : "Não foi possível importar os dados",
                message: error instanceof Error
                    ? error.message
                    : "Ocorreu um erro inesperado. Tente novamente.",
            });
        } finally {
            setTransferring(false);
        }
    };

    return (
        <Tabs.Panel value="data-backups" className={classes.interfacePanel}>
            <div className={classes.panelHeader}>
                <SettingsSectionHeader category={getSettingsCategory("data-backups")} />
            </div>
            <div className={`${classes.interfaceScrollArea} ${classes.nativeInterfaceScrollArea}`}>
                <Stack gap="lg">
                    <SettingsGroup
                        title="Criar e gerenciar backups"
                        description="Crie cópias locais dos dados e consulte ou restaure os backups existentes."
                        icon={<IconDeviceFloppy size={18} stroke={1.6} />}
                    >
                        <Stack gap="md">
                            <Alert
                                color="blue"
                                icon={<IconInfoCircle size={18} />}
                                title="Privacidade"
                            >
                                O Bear Budgets não envia orçamentos para servidores. Ele acessa o
                                GitHub para atualizações no Windows e o GitHub Pages para carregar
                                novidades. Links de referência só são abertos quando você clica neles.
                            </Alert>

                            {backupState?.enabled && (
                                <Stack gap={2}>
                                    <Text
                                        size="xs"
                                        c="dimmed"
                                        style={{ overflowWrap: "anywhere" }}
                                    >
                                        Dados do aplicativo: {backupState.dataDirectory}
                                    </Text>
                                    <Text
                                        size="xs"
                                        c="dimmed"
                                        style={{ overflowWrap: "anywhere" }}
                                    >
                                        Backups locais: {backupState.directory}
                                    </Text>
                                </Stack>
                            )}

                            {backupState?.enabled && (
                                <Alert
                                    color="gray"
                                    icon={<IconInfoCircle size={18} />}
                                    title="Backups automáticos"
                                >
                                    O aplicativo verifica se um backup é necessário ao iniciar e,
                                    enquanto estiver aberto, a cada 24 horas.
                                </Alert>
                            )}

                            {backupState && !backupState.enabled && (
                                <Alert
                                    color="gray"
                                    icon={<IconInfoCircle size={18} />}
                                    title="Backups locais indisponíveis"
                                >
                                    Os backups locais não estão disponíveis neste modo de execução.
                                    Os controles permanecem visíveis, mas desativados.
                                </Alert>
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

                            {backupState?.enabled && backupState.backups.length > 0 && (
                                <ScrollArea
                                    h={132}
                                    type="auto"
                                    scrollbars="y"
                                    offsetScrollbars="present"
                                    role="region"
                                    aria-label="Lista de backups locais"
                                >
                                    <Stack gap={0}>
                                        {backupState.backups.map((backup) => (
                                            <Group
                                                key={backup.id}
                                                justify="space-between"
                                                wrap="nowrap"
                                                gap="xs"
                                                className={classes.backupRow}
                                            >
                                                <Text size="sm">
                                                    {formatBackupDate(backup.createdAt)}
                                                </Text>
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
                                    </Stack>
                                </ScrollArea>
                            )}

                            {backupState?.enabled && backupState.backups.length === 0 && (
                                <Text size="sm" c="dimmed">Ainda não há backups locais.</Text>
                            )}

                            {backupState && !backupState.enabled && (
                                <Text size="sm" c="dimmed">
                                    A lista de backups locais não está disponível neste modo.
                                </Text>
                            )}
                        </Stack>
                    </SettingsGroup>

                    <SettingsGroup
                        title="Trocar de computador"
                        description="Transfira orçamentos, itens e anexos para outro computador, sem confundir a transferência com os backups locais."
                        icon={<IconDeviceFloppy size={18} stroke={1.6} />}
                    >
                        <Stack gap="md">
                            <Text size="sm" c="dimmed">
                                Exporte os orçamentos, itens e anexos em um arquivo de
                                transferência. A senha protege o banco; os bytes dos anexos
                                não são criptografados. No computador novo, importe esse
                                arquivo; o banco local será substituído após a criação de um
                                backup. Preferências e scripts personalizados não são incluídos.
                            </Text>
                            {backupState && !backupState.transferAvailable && (
                                <Alert color="gray" icon={<IconInfoCircle size={18} />}>
                                    {backupState.developmentMode
                                        ? "Modo de desenvolvimento: a interface está disponível para visualização, mas as operações reais de transferência estão desativadas."
                                        : "A transferência não está disponível neste modo de execução."}
                                    {" "}Os botões permanecem visíveis, mas desativados.
                                </Alert>
                            )}
                            {backupState?.transferAvailable && (
                                <Alert color="orange" icon={<IconAlertTriangle size={18} />}>
                                    Guarde a senha e mantenha o computador antigo intacto até
                                    confirmar que os dados foram importados corretamente.
                                </Alert>
                            )}
                            <Group wrap="wrap">
                                <Button
                                    size="xs"
                                    variant="light"
                                    disabled={
                                        transferring ||
                                        restoring
                                    }
                                    onClick={() => setTransferAction("export")}
                                >
                                    Exportar para outro computador
                                </Button>
                                <Button
                                    size="xs"
                                    variant="light"
                                    color="teal"
                                    disabled={
                                        transferring ||
                                        restoring
                                    }
                                    onClick={() => setTransferAction("import")}
                                >
                                    Importar de outro computador
                                </Button>
                            </Group>
                        </Stack>
                    </SettingsGroup>
                </Stack>
            </div>

            <SettingsRestoreBackupModal
                backup={selectedBackup}
                restoring={restoring}
                onClose={() => setSelectedBackup(null)}
                onRestore={() => void restoreBackup()}
            />
            <SettingsTransferModal
                action={transferAction}
                available={backupState?.transferAvailable === true}
                password={transferPassword}
                passwordConfirmation={transferPasswordConfirmation}
                transferring={transferring}
                onClose={closeTransferDialog}
                onPasswordChange={setTransferPassword}
                onPasswordConfirmationChange={setTransferPasswordConfirmation}
                onSubmit={() => void transferDatabase()}
            />
        </Tabs.Panel>
    );
};

export default SettingsDataPanel;