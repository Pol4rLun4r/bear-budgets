import { useMemo } from 'react';
import { ActionIcon, Button, Group, ScrollArea, Skeleton, Text, Title, UnstyledButton } from '@mantine/core';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';

import type { OrderStatus, OrderView } from '../ordersData';
import { getTodayDateInput } from '../ordersData';
import { statusColorStyle } from '../ordersUtils';
import classes from '../OrdersPage.module.css';

export const CalendarView = ({
    month,
    onMonthChange,
    orders,
    statusesById,
    onOpen,
    loading,
}: {
    month: Date;
    onMonthChange: (date: Date) => void;
    orders: OrderView[];
    statusesById: Map<string, OrderStatus>;
    onOpen: (order: OrderView) => void;
    loading: boolean;
}) => {
    const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(month);
    const today = getTodayDateInput();
    const dayCells = useMemo(() => {
        const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
        const gridStart = new Date(month.getFullYear(), month.getMonth(), 1 - firstDay.getDay());

        return Array.from({ length: 42 }, (_, index) => {
            const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
            return {
                date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
                day: date.getDate(),
                inMonth: date.getMonth() === month.getMonth(),
            };
        });
    }, [month]);
    const ordersByDueDate = useMemo(() => {
        const result = new Map<string, OrderView[]>();
        for (const order of orders) {
            if (!order.dueDate) continue;
            const dayOrders = result.get(order.dueDate);
            if (dayOrders) dayOrders.push(order);
            else result.set(order.dueDate, [order]);
        }
        return result;
    }, [orders]);

    return (
        <section className={classes.calendarView}>
            <Group justify="space-between" mb="sm">
                <Group gap="xs">
                    <ActionIcon variant="default" aria-label="Mês anterior" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>
                        <IconChevronLeft size={17} />
                    </ActionIcon>
                    <Title order={4} className={classes.monthTitle}>{monthName}</Title>
                    <ActionIcon variant="default" aria-label="Próximo mês" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>
                        <IconChevronRight size={17} />
                    </ActionIcon>
                </Group>
                <Button variant="subtle" size="xs" onClick={() => {
                    const date = new Date();
                    onMonthChange(new Date(date.getFullYear(), date.getMonth(), 1));
                }}>Hoje</Button>
            </Group>
            <ScrollArea
                className={classes.calendarGrid}
                classNames={{
                    viewport: classes.calendarGridViewport,
                    content: classes.calendarGridContent,
                    scrollbar: 'app-scrollbar',
                    thumb: 'app-scrollbar-thumb',
                    corner: 'app-scrollbar-corner',
                }}
                type="always"
                scrollbars="y"
                offsetScrollbars={false}
                scrollbarSize={6}
                scrollHideDelay={700}
            >
                {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((day) => <div key={day} className={classes.weekday}>{day}</div>)}
                {dayCells.map((cell) => {
                    const dayOrders = ordersByDueDate.get(cell.date) ?? [];
                    return (
                        <div
                            key={cell.date}
                            className={`${classes.calendarDay} ${cell.inMonth ? '' : classes.otherMonth} ${cell.date === today ? classes.today : ''}`}
                        >
                            {loading
                                ? <Skeleton width={22} height={22} circle />
                                : <span className={classes.calendarDayNumber}>{cell.day}</span>}
                            <div className={classes.calendarEvents}>
                                {loading
                                    ? (cell.day % 3 === 0 ? (
                                        <>
                                            <Skeleton height={12} radius="sm" />
                                            <Skeleton height={12} radius="sm" />
                                        </>
                                    ) : null)
                                    : dayOrders.slice(0, 3).map((order) => {
                                    const status = statusesById.get(order.statusId);
                                    return (
                                        <UnstyledButton
                                            key={order.id}
                                            className={classes.calendarEvent}
                                            style={statusColorStyle(status?.color ?? '#868e96')}
                                            onClick={() => onOpen(order)}
                                            title={`Pedido #${order.id}: ${order.description}`}
                                        >
                                            <span className={classes.statusDot} />
                                            <span>#{order.id} {order.customer || order.description}</span>
                                        </UnstyledButton>
                                    );
                                })}
                                {!loading && dayOrders.length > 3 && (
                                    <Text size="xs" c="dimmed">+{dayOrders.length - 3} pedidos</Text>
                                )}
                            </div>
                        </div>
                    );
                })}
            </ScrollArea>
        </section>
    );
};
