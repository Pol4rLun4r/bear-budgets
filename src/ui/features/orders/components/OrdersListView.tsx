import { Badge, Group, Pagination, Skeleton, Text, UnstyledButton } from '@mantine/core';

import type { OrderStatus, OrderView } from '../ordersData';
import { differenceInDays, formatOrderDate } from '../ordersData';
import { getDeadlineLabel, statusColorStyle, type OrderPageData } from '../ordersUtils';
import { EmptyState } from './EmptyState';
import { OrderListSkeleton } from './OrderSkeletons';
import classes from '../OrdersPage.module.css';

interface OrdersListViewProps {
    activeListPageData: OrderPageData | null;
    activeOrders: OrderView[];
    loadingActiveList: boolean;
    ordersError: string | null;
    query: string;
    statusesById: Map<string, OrderStatus>;
    listPage: number;
    onPageChange: (page: number) => void;
    onOpen: (order: OrderView) => void;
}

export const OrdersListView = ({
    activeListPageData,
    activeOrders,
    loadingActiveList,
    ordersError,
    query,
    statusesById,
    listPage,
    onPageChange,
    onOpen,
}: OrdersListViewProps) => (

                <section className={classes.listView}>
                    <Group justify="space-between" mb="sm">
                        <Text fw={650}>Pedidos ativos</Text>
                        {loadingActiveList
                            ? <Skeleton width={76} height={12} />
                            : <Text size="xs" c="dimmed">
                                {activeListPageData?.totalCount ?? 0} {(activeListPageData?.totalCount ?? 0) === 1 ? 'pedido' : 'pedidos'}
                            </Text>}
                    </Group>
                    {loadingActiveList ? <OrderListSkeleton /> : activeOrders.length > 0 ? (
                        <div className={classes.listRows}>
                            {activeOrders.map((order) => {
                                const status = statusesById.get(order.statusId);
                                const days = differenceInDays(order.dueDate);
                                return (
                                    <UnstyledButton
                                        key={order.id}
                                        className={classes.listRow}
                                        onClick={() => onOpen(order)}
                                    >
                                        <span className={classes.listStatusDot} style={{ backgroundColor: status?.color }} />
                                        <span className={classes.listOrderInfo}>
                                            <span className={classes.listOrderHeading}>
                                                <span className={classes.listOrderReference}>#{order.id}</span>
                                                {order.reference && (
                                                    <span
                                                        className={classes.listOrderExternalReference}
                                                        title={order.reference}
                                                    >
                                                        · {order.reference}
                                                    </span>
                                                )}
                                                <strong>{order.description}</strong>
                                            </span>
                                            <span>{order.customer || 'Sem cliente'}{order.brand ? ` · ${order.brand}` : ''}</span>
                                        </span>
                                        <span className={classes.listDelivery}>
                                            <small>Previsão de entrega</small>
                                            <strong>{formatOrderDate(order.dueDate)}</strong>
                                        </span>
                                        <span className={`${classes.listDeadline} ${days === null ? '' : days < 0 ? classes.overdue : days <= 2 ? classes.dueSoon : classes.remaining}`}>
                                            {getDeadlineLabel(days)}
                                        </span>
                                        {status && (
                                            <Badge
                                                variant="light"
                                                className={classes.statusBadge}
                                                style={statusColorStyle(status.color)}
                                                title={status.name}
                                                maw={160}
                                            >
                                                <span className={classes.statusBadgeLabel}>{status.name}</span>
                                            </Badge>
                                        )}
                                    </UnstyledButton>
                                );
                            })}
                        </div>
                    ) : !ordersError ? <EmptyState query={query} /> : null}
                    {!loadingActiveList && activeListPageData && activeListPageData.totalCount > activeListPageData.pageSize && (
                        <Group justify="space-between" className={classes.paginationFooter}>
                            <Text size="xs" c="dimmed">
                                Mostrando {activeOrders.length} de {activeListPageData.totalCount} pedidos ativos
                            </Text>
                            <Pagination
                                total={Math.ceil(activeListPageData.totalCount / activeListPageData.pageSize)}
                                value={listPage}
                                onChange={onPageChange}
                                size="sm"
                            />
                        </Group>
                    )}
                </section>
);
