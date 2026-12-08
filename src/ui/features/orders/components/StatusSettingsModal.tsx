import { ActionIcon, Button, Checkbox, ColorInput, Group, Modal, Paper, Radio, Stack, Text, TextInput } from '@mantine/core';
import { IconChevronLeft, IconChevronRight, IconPlus, IconX } from '@tabler/icons-react';

import type { OrderStatus } from '../ordersData';
import classes from '../OrdersPage.module.css';

export const StatusSettingsModal = ({
    opened,
    statuses,
    defaultStatusId,
    onClose,
    onDefaultChange,
    onUpdate,
    onMove,
    onAdd,
    onDelete,
}: {
    opened: boolean;
    statuses: OrderStatus[];
    defaultStatusId: string;
    onClose: () => void;
    onDefaultChange: (statusId: string) => void;
    onUpdate: (statusId: string, updates: Partial<OrderStatus>) => void;
    onMove: (index: number, direction: -1 | 1) => void;
    onAdd: () => void;
    onDelete: (statusId: string) => void;
}) => (
    <Modal
        opened={opened}
        onClose={onClose}
        title="Configurar status"
        size="min(94vw, 760px)"
        classNames={{ root: classes.modalControls, inner: 'app-modal-inner' }}
    >
        <Stack gap="md">
            <Text size="sm" c="dimmed">Personalize as etapas do quadro e marque quais representam pedidos finalizados.</Text>
            <div className={classes.statusSettingsList}>
                {statuses.map((status, index) => (
                    <Paper key={status.id} className={classes.statusSettingCard} p="sm" radius="md" withBorder>
                        <Group align="flex-end" wrap="nowrap" gap="xs">
                            <div className={classes.statusOrderControls}>
                                <ActionIcon variant="subtle" size="sm" aria-label="Mover status para cima" disabled={index === 0} onClick={() => onMove(index, -1)}>
                                    <IconChevronLeft className={classes.rotateUp} size={15} />
                                </ActionIcon>
                                <ActionIcon variant="subtle" size="sm" aria-label="Mover status para baixo" disabled={index === statuses.length - 1} onClick={() => onMove(index, 1)}>
                                    <IconChevronRight className={classes.rotateDown} size={15} />
                                </ActionIcon>
                            </div>
                            <TextInput
                                className={classes.statusNameInput}
                                label={index === 0 ? 'Nome do status' : undefined}
                                aria-label={`Nome do status ${status.name}`}
                                value={status.name}
                                onChange={(event) => onUpdate(status.id, { name: event.currentTarget.value })}
                            />
                            <ColorInput
                                className={classes.statusColorInput}
                                label={index === 0 ? 'Cor' : undefined}
                                aria-label={`Cor do status ${status.name}`}
                                value={status.color}
                                onChange={(color) => onUpdate(status.id, { color })}
                                withEyeDropper={false}
                            />
                            <Checkbox
                                className={classes.statusFinalizedToggle}
                                label={index === 0 ? 'Finalizado' : undefined}
                                aria-label={`Marcar ${status.name} como finalizado`}
                                checked={status.finalized}
                                onChange={(event) => onUpdate(status.id, { finalized: event.currentTarget.checked })}
                                size="sm"
                            />
                            <Radio
                                className={classes.statusDefaultToggle}
                                label={index === 0 ? 'Padrão' : undefined}
                                aria-label={`Usar ${status.name} como status padrão`}
                                checked={defaultStatusId === status.id}
                                onChange={() => onDefaultChange(status.id)}
                                size="sm"
                            />
                            <ActionIcon
                                variant="subtle"
                                color="red"
                                aria-label={`Excluir status ${status.name}`}
                                disabled={statuses.length <= 1}
                                onClick={() => onDelete(status.id)}
                            >
                                <IconX size={17} />
                            </ActionIcon>
                        </Group>
                    </Paper>
                ))}
            </div>
            <Group justify="space-between">
                <Button variant="light" leftSection={<IconPlus size={16} />} onClick={onAdd}>Adicionar status</Button>
                <Button onClick={onClose}>Concluir</Button>
            </Group>
        </Stack>
    </Modal>
);
