import { memo, type ReactNode } from 'react';

import { ActionIcon, Badge, Divider, Group, Paper, Text } from '@mantine/core';
import { useDroppable } from '@dnd-kit/react';
import { useSortable } from '@dnd-kit/react/sortable';
import { IconCalendar, IconChevronRight } from '@tabler/icons-react';

import type { OrderStatus, OrderView } from '../ordersData';
import { differenceInDays, formatOrderDate } from '../ordersData';
import { getDeadlineLabel, statusColorStyle } from '../ordersUtils';
import classes from '../OrdersPage.module.css';

interface OrderViewCardProps {
    order: OrderView;
    status?: OrderStatus;
    compact?: boolean;
    showStatus: boolean;
    onOpen: (order: OrderView) => void;
    cardRef?: (element: Element | null) => void;
    isDragging?: boolean;
    draggable?: boolean;
}

export const OrderViewCard = memo(({
    order,
    status,
    compact = false,
    showStatus,
    onOpen,
    cardRef,
    isDragging = false,
    draggable = false,
}: OrderViewCardProps) => {
    const remainingDays = differenceInDays(order.dueDate);

    return (
        <Paper
            ref={cardRef}
            data-kanban-order={draggable ? order.id : undefined}
            className={`${classes.orderCard} ${compact ? classes.compactCard : ''} ${draggable ? classes.sortableOrderCard : ''} ${isDragging ? classes.orderCardDragging : ''}`}
            style={statusColorStyle(status?.color ?? '#868e96')}
            radius="md"
            p="sm"
            withBorder
            role="button"
            tabIndex={0}
            aria-label={`Abrir pedido #${order.id}: ${order.description}`}
            onClick={() => onOpen(order)}
            onKeyDown={(event) => {
                if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
                event.preventDefault();
                onOpen(order);
            }}
        >
            <Group justify="space-between" align="flex-start" gap="xs">
                <Group gap={4} align="center" wrap="nowrap" className={classes.orderCardHeading}>
                    <Text size="sm" fw={700} className={classes.orderReference}>#{order.id}</Text>
                    {order.reference && (
                        <Text
                            size="xs"
                            c="dimmed"
                            truncate
                            title={order.reference}
                            className={classes.orderExternalReference}
                        >
                            · {order.reference}
                        </Text>
                    )}
                </Group>
                <Text fw={650} size="sm" lineClamp={2} mt={4}>{order.description}</Text>
                {compact && (
                    <ActionIcon
                        size="sm"
                        variant="subtle"
                        aria-label="Abrir pedido"
                        onClick={(event) => {
                            event.stopPropagation();
                            onOpen(order);
                        }}
                    >
                        <IconChevronRight size={15} />
                    </ActionIcon>
                )}
            </Group>
            <Group justify="space-between" gap="xs" mt="sm" wrap="nowrap">
                <Text size="xs" c="dimmed" truncate>{order.customer || 'Sem cliente'}</Text>
                {showStatus && status && (
                    <Badge
                        className={classes.statusBadge}
                        variant="light"
                        style={statusColorStyle(status.color)}
                        title={status.name}
                        maw={160}
                    >
                        <span className={classes.statusBadgeLabel}>{status.name}</span>
                    </Badge>
                )}
            </Group>
            <Divider my="xs" />
            <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
                <Group gap={5} wrap="nowrap">
                    <IconCalendar size={14} className={classes.metaIcon} />
                    <Text size="xs" c="dimmed">{formatOrderDate(order.dueDate, { year: undefined, month: 'short' })}</Text>
                </Group>
                <Text
                    size="xs"
                    fw={600}
                    className={`${classes.deadlineBadge} ${remainingDays === null ? '' : remainingDays < 0 ? classes.overdue : remainingDays <= 2 ? classes.dueSoon : classes.remaining}`}
                >
                    {getDeadlineLabel(remainingDays)}
                </Text>
            </Group>
            {!compact && order.brand && (
                <Text size="xs" c="dimmed" mt={6}>Marca · {order.brand}</Text>
            )}
        </Paper>
    );
});

export const SortableKanbanOrderCard = memo(({
    order,
    status,
    index,
    onOpen,
}: {
    order: OrderView;
    status: OrderStatus;
    index: number;
    onOpen: (order: OrderView) => void;
}) => {
    const { ref, isDragging } = useSortable({
        id: order.id,
        index,
        group: status.id,
    });

    return (
        <OrderViewCard
            order={order}
            status={status}
            showStatus={false}
            onOpen={onOpen}
            cardRef={ref}
            isDragging={isDragging}
            draggable
        />
    );
});

export const KanbanColumnDropTarget = ({
    status,
    collapsed,
    children,
}: {
    status: OrderStatus;
    collapsed: boolean;
    children: ReactNode;
}) => {
    return (
        <div
            className={`${classes.kanbanColumn} ${collapsed ? classes.kanbanColumnCollapsed : ''}`}
            style={statusColorStyle(status.color)}
        >
            {children}
        </div>
    );
};

export const KanbanCardsDropTarget = ({
    status,
    children,
}: {
    status: OrderStatus;
    children: ReactNode;
}) => {
    const { ref, isDropTarget } = useDroppable({ id: `column:${status.id}` });

    return (
        <div
            ref={ref}
            className={`${classes.kanbanCards} ${isDropTarget ? classes.kanbanCardsDropTarget : ''}`}
            data-kanban-status={status.id}
            style={statusColorStyle(status.color)}
        >
            {children}
        </div>
    );
};
