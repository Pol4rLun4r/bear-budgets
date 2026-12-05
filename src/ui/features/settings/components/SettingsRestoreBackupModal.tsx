import { Alert, Button, Group, Modal, Stack, Text } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import formatBackupDate from "../utils/formatBackupDate";

interface SettingsRestoreBackupModalProps {
    backup: DatabaseBackupInfo | null;
    restoring: boolean;
    onClose: () => void;
    onRestore: () => void;
}

const SettingsRestoreBackupModal = ({
    backup,
    restoring,
    onClose,
    onRestore,
}: SettingsRestoreBackupModalProps) => (
    <Modal
        opened={backup !== null}
        onClose={onClose}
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
                Backup de {backup ? formatBackupDate(backup.createdAt) : ""}
            </Text>
            <Group justify="flex-end">
                <Button variant="default" onClick={onClose}>
                    Cancelar
                </Button>
                <Button color="orange" loading={restoring} onClick={onRestore}>
                    Restaurar e reiniciar
                </Button>
            </Group>
        </Stack>
    </Modal>
);

export default SettingsRestoreBackupModal;
