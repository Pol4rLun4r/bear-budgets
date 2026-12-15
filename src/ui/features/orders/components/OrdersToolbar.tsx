import { Button, SegmentedControl, Select, TextInput } from '@mantine/core';
import { IconEraser, IconSearch } from '@tabler/icons-react';
import { IconCalendar, IconLayoutKanban, IconList } from '@tabler/icons-react';

import type { OrderStatus } from '../ordersData';
import { OrderSearchFilter } from './OrderSearchFilter';
import classes from '../OrdersPage.module.css';

export type OrdersViewMode = 'list' | 'kanban' | 'calendar';

interface OrdersToolbarProps {
    query: string;
    loadingOrders: boolean;
    hasActiveFilters: boolean;
    searchFields: OrderSearchField[];
    filterStatusId: string | null;
    deliverySort: OrderDeliverySort;
    statuses: OrderStatus[];
    view: OrdersViewMode;
    onQueryChange: (query: string) => void;
    onSearchFieldsChange: (fields: OrderSearchField[]) => void;
    onFilterStatusChange: (statusId: string | null) => void;
    onDeliverySortChange: (sort: OrderDeliverySort) => void;
    onClearFilters: () => void;
    onViewChange: (view: OrdersViewMode) => void;
}

const viewOptions = [
    { value: 'list', label: <span className={classes.viewLabel}><IconList size={16} />Lista</span> },
    { value: 'kanban', label: <span className={classes.viewLabel}><IconLayoutKanban size={16} />Kanban</span> },
    { value: 'calendar', label: <span className={classes.viewLabel}><IconCalendar size={16} />Calendário</span> },
];

export const OrdersToolbar = ({
    query,
    loadingOrders,
    hasActiveFilters,
    searchFields,
    filterStatusId,
    deliverySort,
    statuses,
    view,
    onQueryChange,
    onSearchFieldsChange,
    onFilterStatusChange,
    onDeliverySortChange,
    onClearFilters,
    onViewChange,
}: OrdersToolbarProps) => (
<section className={classes.toolbar} aria-label="Pesquisa e visualização dos pedidos">
                <TextInput
                    className={classes.searchInput}
                    size="md"
                    placeholder="Pesquisar por pedido, marca, fornecedor, descrição ou observações..."
                    aria-label="Pesquisar pedidos"
                    leftSection={<IconSearch size={17} />}
                    loading={loadingOrders}
                    value={query}
                    onChange={(event) => {
                        onQueryChange(event.currentTarget.value);
                    }}
                />
                <OrderSearchFilter
                    fields={searchFields}
                    onChange={(fields) => {
                        onSearchFieldsChange(fields);
                    }}
                />
                <Select
                    className={classes.statusFilter}
                    size="md"
                    aria-label="Filtrar por status"
                    placeholder="Todos os status"
                    data={statuses.map((status) => ({ value: status.id, label: status.name }))}
                    value={filterStatusId}
                    onChange={(statusId) => {
                        onFilterStatusChange(statusId);
                    }}
                    clearable
                />
                <Button
                    variant="default"
                    size="md"
                    leftSection={<IconEraser size={17} />}
                    disabled={!hasActiveFilters}
                    onClick={onClearFilters}
                >
                    Limpar filtros
                </Button>
                {view === 'list' && (
                    <Select
                        className={classes.deliverySort}
                        size="md"
                        aria-label="Ordenar por previsão de entrega"
                        data={[
                            { value: 'nearest', label: 'Previsão mais próxima' },
                            { value: 'farthest', label: 'Previsão mais distante' },
                        ]}
                        value={deliverySort}
                        onChange={(sort) => {
                            if (sort === 'nearest' || sort === 'farthest') {
                                onDeliverySortChange(sort);
                            }
                        }}
                        allowDeselect={false}
                    />
                )}
                <SegmentedControl
                    className={classes.viewControl}
                    aria-label="Modo de visualização"
                    data={viewOptions}
                    value={view}
                    onChange={(value) => onViewChange(value as OrdersViewMode)}
                />
            </section>
);
