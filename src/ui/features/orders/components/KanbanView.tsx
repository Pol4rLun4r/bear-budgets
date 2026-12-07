import type { ComponentProps } from 'react';
import { ActionIcon, Alert, Badge, Button, Group, Skeleton, Text } from '@mantine/core';
import { DragDropProvider } from '@dnd-kit/react';
import { IconChevronLeft, IconChevronRight, IconPlus } from '@tabler/icons-react';

import type { OrderStatus, OrderView } from '../ordersData';
import { KanbanCardsDropTarget, KanbanColumnDropTarget, SortableKanbanOrderCard } from './OrderCards';
import classes from '../OrdersPage.module.css';

interface KanbanViewProps {
    statuses: OrderStatus[];
    kanbanOrdersByStatus: Record<string, OrderView[]>;
    kanbanCounts: Record<string, number>;
    loadingKanbanStatuses: Set<string>;
    collapsedColumns: Set<string>;
    showInitialKanbanLoading: boolean;
    loadingOrders: boolean;
    onToggleColumn: (statusId: string) => void;
    onCreateForStatus: (statusId: string) => void;
    onLoadMore: (statusId: string) => void;
    onOpen: (order: OrderView) => void;
    onDragOver: ComponentProps<typeof DragDropProvider>['onDragOver'];
    onDragEnd: ComponentProps<typeof DragDropProvider>['onDragEnd'];
}

export const KanbanView = ({
    statuses,
    kanbanOrdersByStatus,
    kanbanCounts,
    loadingKanbanStatuses,
    collapsedColumns,
    showInitialKanbanLoading,
    loadingOrders,
    onToggleColumn,
    onCreateForStatus,
    onLoadMore,
    onOpen,
    onDragOver,
    onDragEnd,
}: KanbanViewProps) => (

                <section className={classes.kanbanView} aria-label="Quadro Kanban">
                    <DragDropProvider onDragOver={onDragOver} onDragEnd={onDragEnd}>
                    {statuses.map((status) => {
                        const statusOrders = kanbanOrdersByStatus[status.id] ?? [];
                        const statusCount = kanbanCounts[status.id] ?? 0;
                        const hasMoreOrders = statusOrders.length < statusCount;
                        const loadingMoreOrders = loadingKanbanStatuses.has(status.id);
                        const isCollapsed = collapsedColumns.has(status.id);
                        return (
                            <KanbanColumnDropTarget key={status.id} status={status} collapsed={isCollapsed}>
                                <Group
                                    justify="space-between"
                                    className={`${classes.kanbanHeading} ${isCollapsed ? classes.kanbanHeadingCollapsed : ''}`}
                                    gap="xs"
                                >
                                    <Group
                                        gap="xs"
                                        wrap="nowrap"
                                        className={`${classes.kanbanHeadingInfo} ${isCollapsed ? classes.kanbanHeadingInfoCollapsed : ''}`}
                                    >
                                        <span className={classes.statusDot} />
                                        <Text
                                            className={classes.kanbanHeadingTitle}
                                            fw={650}
                                            size="sm"
                                            truncate={!isCollapsed}
                                            title={status.name}
                                        >
                                            {status.name}
                                        </Text>
                                        {showInitialKanbanLoading
                                            ? <Skeleton width={24} height={18} radius="xl" />
                                            : <Badge size="xs" variant="light" className={classes.columnCount}>{statusCount}</Badge>}
                                        <ActionIcon
                                            size="sm"
                                            variant="subtle"
                                            aria-label={`${isCollapsed ? 'Expandir' : 'Recolher'} coluna ${status.name}`}
                                            aria-expanded={!isCollapsed}
                                            onClick={() => onToggleColumn(status.id)}
                                        >
                                            {isCollapsed ? <IconChevronRight size={16} /> : <IconChevronLeft size={16} />}
                                        </ActionIcon>
                                    </Group>
                                    {!isCollapsed && (
                                        <ActionIcon
                                            size="sm"
                                            variant="subtle"
                                            aria-label={`Criar pedido em ${status.name}`}
                                            onClick={() => onCreateForStatus(status.id)}
                                        >
                                            <IconPlus size={16} />
                                        </ActionIcon>
                                    )}
                                </Group>
                                {!isCollapsed && (
                                    <KanbanCardsDropTarget status={status}>
                                        {showInitialKanbanLoading
                                            ? Array.from({ length: 3 }, (_, index) => (
                                                <Skeleton
                                                    key={index}
                                                    className={classes.kanbanSkeletonCard}
                                                    height={82}
                                                    radius="md"
                                                />
                                            ))
                                            : statusOrders.map((order, index) => (
                                            <SortableKanbanOrderCard
                                                key={order.id}
                                                order={order}
                                                status={status}
                                                index={index}
                                                onOpen={onOpen}
                                            />
                                        ))}
                                        {!loadingOrders && statusOrders.length === 0 && (
                                            <div className={classes.dropHint}>Solte um pedido aqui</div>
                                        )}
                                        {!loadingOrders && hasMoreOrders && (
                                            <Button
                                                variant="subtle"
                                                size="xs"
                                                fullWidth
                                                loading={loadingMoreOrders}
                                                onClick={() => onLoadMore(status.id)}
                                            >
                                                Carregar mais pedidos
                                            </Button>
                                        )}
                                    </KanbanCardsDropTarget>
                                )}
                            </KanbanColumnDropTarget>
                        );
                    })}
                    </DragDropProvider>
                    {statuses.length === 0 && (
                        <Alert color="gray" title="Sem status">Adicione um status para exibir as colunas do Kanban.</Alert>
                    )}
                </section>
);
