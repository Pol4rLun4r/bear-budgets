import { memo, useState } from 'react';
import {
    Button,
    Group,
    Menu,
    Modal,
    Paper,
    Text,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { IconChevronDown, IconClipboard, IconEye, IconMail } from '@tabler/icons-react';
import type { OrderView } from '../ordersData';
import { buildOrderEmailBody, getOrderEmailSubject } from '../orderEmailContent';
import classes from './OrderEmailActions.module.css';

interface OrderEmailActionsProps {
    order: OrderView;
    settings: OrderEmailSettings;
    disabled?: boolean;
}

const OrderEmailActions = ({
    order,
    settings,
    disabled = false,
}: OrderEmailActionsProps) => {
    const [previewOpened, setPreviewOpened] = useState(false);
    const subject = getOrderEmailSubject(order, settings);
    const body = buildOrderEmailBody(order, settings);

    const copySubject = async () => {
        try {
            await window.api.clipboard.write({ text: subject });
            notifications.show({
                color: 'green',
                title: 'Assunto copiado',
                message: 'O assunto do e-mail foi copiado para a área de transferência.',
            });
        } catch (error) {
            notifications.show({
                color: 'red',
                title: 'Não foi possível copiar o assunto',
                message: error instanceof Error ? error.message : 'Tente novamente.',
            });
        }
    };

    const copyBody = async () => {
        try {
            await window.api.clipboard.write({
                text: body.plainText,
                html: body.htmlBody,
            });
            notifications.show({
                color: 'green',
                title: 'Corpo do e-mail copiado',
                message: 'O corpo formatado foi copiado para a área de transferência.',
            });
        } catch (error) {
            notifications.show({
                color: 'red',
                title: 'Não foi possível copiar o corpo do e-mail',
                message: error instanceof Error ? error.message : 'Tente novamente.',
            });
        }
    };

    return (
        <>
            <Menu position="top-start" withinPortal>
                <Menu.Target>
                    <Button
                        type="button"
                        color="blue"
                        variant="light"
                        leftSection={<IconMail size={16} />}
                        rightSection={<IconChevronDown size={14} />}
                        disabled={disabled}
                    >
                        E-mail
                    </Button>
                </Menu.Target>
                <Menu.Dropdown>
                    <Menu.Item
                        leftSection={<IconClipboard size={16} />}
                        onClick={() => void copySubject()}
                    >
                        Copiar assunto do e-mail
                    </Menu.Item>
                    <Menu.Item
                        leftSection={<IconClipboard size={16} />}
                        onClick={() => void copyBody()}
                    >
                        Copiar corpo do e-mail
                    </Menu.Item>
                    <Menu.Divider />
                    <Menu.Item
                        leftSection={<IconEye size={16} />}
                        onClick={() => setPreviewOpened(true)}
                    >
                        Ver prévia do e-mail
                    </Menu.Item>
                </Menu.Dropdown>
            </Menu>

            <Modal
                opened={previewOpened}
                onClose={() => setPreviewOpened(false)}
                title={`Prévia do e-mail — Pedido #${order.id}`}
                centered
                size="min(94vw, 860px)"
            >
                <Group gap={4} mb="sm" align="flex-start">
                    <Text size="sm" fw={600}>Assunto:</Text>
                    <Text size="sm" style={{ overflowWrap: 'anywhere' }}>
                        {subject || 'Assunto não configurado'}
                    </Text>
                </Group>
                <Paper withBorder radius="md" className={classes.previewFrame}>
                    <iframe
                        title={`Prévia do corpo do e-mail do pedido ${order.id}`}
                        srcDoc={body.htmlDocument}
                        sandbox=""
                        scrolling="auto"
                        className={classes.previewIframe}
                    />
                </Paper>
            </Modal>
        </>
    );
};

export default memo(OrderEmailActions);
