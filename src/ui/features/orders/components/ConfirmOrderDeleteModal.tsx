import { Button, Group, Modal, Stack, Text } from '@mantine/core';
import { IconTrash } from '@tabler/icons-react';

interface ConfirmOrderDeleteModalProps {
    opened: boolean;
    loading: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export const ConfirmOrderDeleteModal = ({
    opened,
    loading,
    onClose,
    onConfirm,
}: ConfirmOrderDeleteModalProps) => (
    <Modal
        opened={opened}
        onClose={onClose}
        title="Excluir pedido?"
        centered
        size="min(94vw, 440px)"
        zIndex={500}
        closeOnClickOutside={!loading}
        closeOnEscape={!loading}
    >
        <Stack gap="md">
            <Text size="sm" c="dimmed">
                Esta ação excluirá o pedido e todos os anexos associados. Não será possível desfazer.
            </Text>
            <Group justify="flex-end">
                <Button variant="default" onClick={onClose} disabled={loading}>
                    Cancelar
                </Button>
                <Button
                    color="red"
                    leftSection={<IconTrash size={16} />}
                    loading={loading}
                    onClick={onConfirm}
                >
                    Excluir pedido
                </Button>
            </Group>
        </Stack>
    </Modal>
);
