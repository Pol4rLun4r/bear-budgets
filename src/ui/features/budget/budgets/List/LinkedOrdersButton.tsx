import { Group, Popover, Stack, Text, UnstyledButton } from "@mantine/core";
import { IconChevronRight, IconLink } from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setActivePage } from "@/app/layout/store/layout.slice";
import { requestOpenOrder } from "@/features/orders/orders.slice";
import { toOrderView } from "@/features/orders/ordersUtils";

import classes from "./Items.module.css";

const LinkedOrdersButton = ({ orders }: { orders: Order[] }) => {
    const dispatch = useAppDispatch();
    const editDraft = useAppSelector((state) => state.orders.editDraft);
    const createOpened = useAppSelector((state) => state.orders.createOpened);

    const openOrder = (order: Order) => {
        const orderView = toOrderView(order);
        const hasDifferentOrderOpen = editDraft !== null && editDraft.id !== orderView.id;

        if (hasDifferentOrderOpen || createOpened) {
            notifications.show({
                title: "Pedido selecionado",
                message: "Feche o pedido aberto para visualizar o pedido selecionado.",
                color: "teal",
                position: "bottom-right",
            });
        }

        dispatch(requestOpenOrder(orderView));
        dispatch(setActivePage("orders"));
    };

    return (
        <Popover position="bottom-start" withArrow shadow="md" withinPortal>
            <Popover.Target>
                <UnstyledButton
                    type="button"
                    className={classes.linkedOrdersTrigger}
                    aria-label={`Ver ${orders.length} pedidos vinculados`}
                    onClick={(event) => event.stopPropagation()}
                >
                    <IconLink size={17} aria-hidden="true" />
                    <Text component="span" size="sm" fw={600}>{orders.length}</Text>
                </UnstyledButton>
            </Popover.Target>
            <Popover.Dropdown p="xs" miw={280} maw={360}>
                <Stack gap={4}>
                    <Text size="xs" fw={700} c="dimmed" px={6} pb={4}>
                        Pedidos vinculados
                    </Text>
                    {orders.map((order) => (
                        <UnstyledButton
                            key={order.id}
                            type="button"
                            className={classes.linkedOrderItem}
                            onClick={() => openOrder(order)}
                        >
                            <Group justify="space-between" align="center" wrap="nowrap" gap="xs">
                                <Stack gap={2} style={{ minWidth: 0 }}>
                                    <Text size="sm" fw={600}>
                                        Pedido #{String(order.id).padStart(6, "0")}
                                    </Text>
                                    <Text size="xs" c="dimmed" lineClamp={2}>
                                        {order.description}
                                    </Text>
                                </Stack>
                                <IconChevronRight size={16} aria-hidden="true" />
                            </Group>
                        </UnstyledButton>
                    ))}
                    {orders.length === 0 && (
                        <Text size="xs" c="dimmed" px={6} py={4}>
                            Nenhum pedido vinculado a este orçamento.
                        </Text>
                    )}
                </Stack>
            </Popover.Dropdown>
        </Popover>
    );
};

export default LinkedOrdersButton;
