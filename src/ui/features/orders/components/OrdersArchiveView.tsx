import { Badge, Group, Pagination, Skeleton, Text, UnstyledButton } from '@mantine/core';
import { IconArchive, IconChevronDown } from '@tabler/icons-react';

import type { OrderView } from '../ordersData';
import type { OrderPageData } from '../ordersUtils';
import { OrderViewCard } from './OrderCards';
import classes from '../OrdersPage.module.css';

interface OrdersArchiveViewProps {
    archiveExpanded: boolean;
    onToggle: () => void;
    archivedOrders: OrderView[];
    archivedListPageData: OrderPageData | null;
    archivedDataFilterKey: string | null;
    ordersRequestKey: string;
    loadingArchivedList: boolean;
    archivedPage: number;
    onPageChange: (page: number) => void;
    onOpen: (order: OrderView) => void;
}

export const OrdersArchiveView = ({
    archiveExpanded,
    onToggle,
    archivedOrders,
    archivedListPageData,
    archivedDataFilterKey,
    ordersRequestKey,
    loadingArchivedList,
    archivedPage,
    onPageChange,
    onOpen,
}: OrdersArchiveViewProps) => (

                <section className={classes.archiveSection}>
                    <UnstyledButton
                        className={classes.archiveToggle}
                        onClick={onToggle}
                        aria-expanded={archiveExpanded}
                    >
                        <Group gap="sm">
                            <IconArchive size={18} />
                            <Text fw={650}>Finalizados</Text>
                            {loadingArchivedList
                                ? <Skeleton width={26} height={20} radius="xl" />
                                : archivedListPageData && archivedDataFilterKey === ordersRequestKey && (
                                    <Badge size="sm" variant="light" color="gray">
                                        {archivedListPageData.totalCount}
                                    </Badge>
                                )}
                        </Group>
                        <IconChevronDown className={archiveExpanded ? classes.chevronOpen : classes.chevron} size={18} />
                    </UnstyledButton>
                    {archiveExpanded && (
                        <div className={classes.archiveItems}>
                            {loadingArchivedList
                                ? Array.from({ length: 3 }, (_, index) => (
                                    <Skeleton
                                        key={index}
                                        className={classes.archiveSkeleton}
                                        height={82}
                                        radius="md"
                                    />
                                ))
                                : archivedOrders.length > 0
                                ? archivedOrders.map((order) => (
                                    <OrderViewCard
                                        key={order.id}
                                        order={order}
                                        compact
                                        showStatus={false}
                                        onOpen={onOpen}
                                    />
                                ))
                                : <Text size="sm" c="dimmed">Os pedidos finalizados aparecerão aqui.</Text>}
                            {!loadingArchivedList && archivedListPageData
                                && archivedListPageData.totalCount > archivedListPageData.pageSize && (
                                <Group justify="space-between" className={classes.paginationFooter}>
                                    <Text size="xs" c="dimmed">
                                        Mostrando {archivedOrders.length} de {archivedListPageData.totalCount} finalizados
                                    </Text>
                                    <Pagination
                                        total={Math.ceil(archivedListPageData.totalCount / archivedListPageData.pageSize)}
                                        value={archivedPage}
                                        onChange={onPageChange}
                                        size="sm"
                                    />
                                </Group>
                            )}
                        </div>
                    )}
                </section>
);
