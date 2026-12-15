import { startTransition, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';

import {
    Alert,
    Button,
    Group,
    Modal,
    Stack,
    Text,
    Title,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { DragDropProvider } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { notifications } from '@mantine/notifications';
import {
    IconPlus,
    IconSettings,
} from '@tabler/icons-react';

import {
    initialOrderStatuses,
    type OrderView,
    type OrderDraft,
    type OrderStatus,
} from './ordersData';
import { useAppDispatch, useAppSelector } from '@/app/reduxHooks';
import {
    clearEditDraft,
    resetCreateDraft,
    clearCreateFromQuotationRequest,
    clearOpenOrderRequest,
    resetOrderAttachmentDraft,
    setCreateOpened,
    setConfirmEditClose,
    setCreateDraft,
    setEditDraft,
    setAttachmentDraftItems,
    setAttachmentDraftMutating,
    updateEditDraft,
} from './orders.slice';
import {
    hasOrderDraftChanges,
    selectOrderConfirmEditClose,
    selectOrderCreateDraft,
    selectOrderCreateAttachmentDraft,
    selectOrderEditAttachmentDraft,
    selectOrderAttachmentDraftBusy,
    selectOrderEditDraft,
    selectOrderEditOriginal,
} from './orders.selectors';
import {
    discardOrderAttachmentDraft,
    initializeOrderAttachmentDraft,
} from './orders.thunks';
import { CalendarView } from './components/CalendarView';
import { OrderFormModal } from './components/OrderFormModal';
import { StatusSettingsModal } from './components/StatusSettingsModal';
import OrderEmailSettingsModal, {
    type OrderEmailSubjectSuffix,
} from './components/OrderEmailSettingsModal';
import { OrdersListView } from './components/OrdersListView';
import { OrdersArchiveView } from './components/OrdersArchiveView';
import { OrdersToolbar } from './components/OrdersToolbar';
import { KanbanView } from './components/KanbanView';
import classes from './OrdersPage.module.css';
import { hasOrderDraftContent, orderToDraft, toOrderPayload, toOrderView, type OrderPageData } from './ordersUtils';

type ViewMode = 'list' | 'kanban' | 'calendar';

const KANBAN_COLLAPSED_COLUMNS_STORAGE_KEY = 'bear-budgets.orders.kanban.collapsed-columns';
const ORDER_FILTERS_STORAGE_KEY = 'bear-budgets.orders.filters';
const DEFAULT_ORDER_SEARCH_FIELDS: OrderSearchField[] = [
    'number',
    'description',
    'brand',
    'supplier',
    'notes',
    'external_reference',
];

type OrderFilters = {
    query: string;
    searchFields: OrderSearchField[];
    filterStatusId: string | null;
    deliverySort: OrderDeliverySort;
};

const isOrderSearchField = (value: unknown): value is OrderSearchField =>
    DEFAULT_ORDER_SEARCH_FIELDS.some((field) => field === value);

const createDefaultOrderFilters = (): OrderFilters => ({
    query: '',
    searchFields: [...DEFAULT_ORDER_SEARCH_FIELDS],
    filterStatusId: null,
    deliverySort: 'nearest',
});

const readStoredOrderFilters = (): OrderFilters => {
    const storedFilters = window.localStorage.getItem(ORDER_FILTERS_STORAGE_KEY);
    if (!storedFilters) return createDefaultOrderFilters();

    try {
        const parsedFilters: unknown = JSON.parse(storedFilters);
        if (typeof parsedFilters !== 'object' || parsedFilters === null) {
            console.error('Os filtros salvos dos pedidos têm um formato inválido.');
            return createDefaultOrderFilters();
        }

        return {
            query: 'query' in parsedFilters && typeof parsedFilters.query === 'string'
                ? parsedFilters.query
                : '',
            searchFields: 'searchFields' in parsedFilters && Array.isArray(parsedFilters.searchFields)
                ? parsedFilters.searchFields.filter(isOrderSearchField)
                : [...DEFAULT_ORDER_SEARCH_FIELDS],
            filterStatusId: 'filterStatusId' in parsedFilters
                && typeof parsedFilters.filterStatusId === 'string'
                ? parsedFilters.filterStatusId
                : null,
            deliverySort: 'deliverySort' in parsedFilters
                && parsedFilters.deliverySort === 'farthest'
                ? 'farthest'
                : 'nearest',
        };
    } catch (error) {
        console.error('Não foi possível ler os filtros salvos dos pedidos.', error);
        return createDefaultOrderFilters();
    }
};

const DEFAULT_ORDER_EMAIL_SETTINGS: OrderEmailSettings = {
    subject: 'Pedido de venda',
    subject_suffix: 'description',
    introduction: '',
    include_attachments: true,
    include_external_reference: true,
    include_notes: true,
    include_supplier_note: true,
};

const OrdersPage = () => {
    const dispatch = useAppDispatch();
    const createDraft = useAppSelector(selectOrderCreateDraft);
    const createOpened = useAppSelector((state) => state.orders.createOpened);
    const createFromQuotationId = useAppSelector((state) => state.orders.createFromQuotationId);
    const editDraft = useAppSelector(selectOrderEditDraft);
    const editOriginal = useAppSelector(selectOrderEditOriginal);
    const pendingOpenOrder = useAppSelector((state) => state.orders.pendingOpenOrder);
    const confirmEditClose = useAppSelector(selectOrderConfirmEditClose);
    const createAttachmentDraft = useAppSelector(selectOrderCreateAttachmentDraft);
    const editAttachmentDraft = useAppSelector(selectOrderEditAttachmentDraft);
    const createAttachments = createAttachmentDraft.items;
    const editAttachments = editAttachmentDraft.items;
    const createAttachmentDraftId = createAttachmentDraft.draftId;
    const editAttachmentDraftId = editAttachmentDraft.draftId;
    const createAttachmentsBusy = useAppSelector((state) =>
        selectOrderAttachmentDraftBusy(state, 'create'));
    const editAttachmentsBusy = useAppSelector((state) =>
        selectOrderAttachmentDraftBusy(state, 'edit'));
    const [activeListPageData, setActiveListPageData] = useState<OrderPageData | null>(null);
    const [activeDataFilterKey, setActiveDataFilterKey] = useState<string | null>(null);
    const [archivedListPageData, setArchivedListPageData] = useState<OrderPageData | null>(null);
    const [archivedDataFilterKey, setArchivedDataFilterKey] = useState<string | null>(null);
    const [listPage, setListPage] = useState(1);
    const [archivedPage, setArchivedPage] = useState(1);
    const [kanbanOrdersByStatus, setKanbanOrdersByStatus] = useState<Record<string, OrderView[]>>({});
    const [kanbanCounts, setKanbanCounts] = useState<Record<string, number>>({});
    const [kanbanPages, setKanbanPages] = useState<Record<string, number>>({});
    const [calendarOrders, setCalendarOrders] = useState<OrderView[]>([]);
    const [statuses, setStatuses] = useState(initialOrderStatuses);
    const [defaultStatusId, setDefaultStatusId] = useState(initialOrderStatuses[0].id);
    const [statusesReady, setStatusesReady] = useState(false);
    const [loadedOrdersRequestKey, setLoadedOrdersRequestKey] = useState<string | null>(null);
    const [ordersError, setOrdersError] = useState<string | null>(null);
    const [refreshVersion, setRefreshVersion] = useState(0);
    const [view, setView] = useState<ViewMode>('kanban');
    const [collapsedColumns, setCollapsedColumns] = useState<Set<string>>(() => {
        const storedColumns = window.localStorage.getItem(KANBAN_COLLAPSED_COLUMNS_STORAGE_KEY);
        if (!storedColumns) return new Set();

        const parsedColumns: unknown = JSON.parse(storedColumns);
        return Array.isArray(parsedColumns)
            ? new Set(parsedColumns.filter((statusId): statusId is string => typeof statusId === 'string'))
            : new Set();
    });
    const [storedOrderFilters] = useState(readStoredOrderFilters);
    const [query, setQuery] = useState(storedOrderFilters.query);
    const [filterStatusId, setFilterStatusId] = useState<string | null>(
        storedOrderFilters.filterStatusId,
    );
    const [deliverySort, setDeliverySort] = useState<OrderDeliverySort>(
        storedOrderFilters.deliverySort,
    );
    const [searchFields, setSearchFields] = useState<OrderSearchField[]>(
        storedOrderFilters.searchFields,
    );
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const today = new Date();
        return new Date(today.getFullYear(), today.getMonth(), 1);
    });
    const [debouncedQuery] = useDebouncedValue(query, 250);
    const hasActiveFilters = query.trim().length > 0
        || filterStatusId !== null
        || deliverySort !== 'nearest'
        || searchFields.length !== DEFAULT_ORDER_SEARCH_FIELDS.length
        || DEFAULT_ORDER_SEARCH_FIELDS.some((field) => !searchFields.includes(field));
    const calendarMonthKey = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}`;
    const ordersFilterKey = JSON.stringify([
        debouncedQuery.trim(),
        searchFields,
        filterStatusId,
        view,
        view === 'list' ? deliverySort : null,
        view === 'calendar' ? calendarMonthKey : null,
    ]);
    const ordersRequestKey = JSON.stringify([
        ordersFilterKey,
        refreshVersion,
    ]);
    const [archiveExpanded, setArchiveExpanded] = useState(false);
    const loadingOrders = loadedOrdersRequestKey !== ordersFilterKey
        || query.trim() !== debouncedQuery.trim();
    const loadingActiveList = loadingOrders
        || activeDataFilterKey !== ordersFilterKey
        || activeListPageData?.page !== listPage;
    const loadingArchivedList = loadingOrders
        || (archiveExpanded && (
            archivedDataFilterKey !== ordersRequestKey
            || archivedListPageData?.page !== archivedPage
        ));
    const [deletingOrder, setDeletingOrder] = useState(false);
    const [savingOrder, setSavingOrder] = useState(false);
    const [settingsOpened, setSettingsOpened] = useState(false);
    const [emailSettingsOpened, setEmailSettingsOpened] = useState(false);
    const [emailSettings, setEmailSettings] =
        useState<OrderEmailSettings>(DEFAULT_ORDER_EMAIL_SETTINGS);
    const [savedEmailSettings, setSavedEmailSettings] =
        useState<OrderEmailSettings>(DEFAULT_ORDER_EMAIL_SETTINGS);
    const [emailSettingsReady, setEmailSettingsReady] = useState(false);
    const [savingEmailSettings, setSavingEmailSettings] = useState(false);
    const [loadingKanbanStatuses, setLoadingKanbanStatuses] = useState<Set<string>>(() => new Set());
    const statusSaveQueue = useRef(Promise.resolve());
    const loadedOrdersFilterKeyRef = useRef<string | null>(null);
    const kanbanPagesRef = useRef<Record<string, number>>({});

    useEffect(() => {
        window.localStorage.setItem(ORDER_FILTERS_STORAGE_KEY, JSON.stringify({
            query,
            searchFields,
            filterStatusId,
            deliverySort,
        }));
    }, [deliverySort, filterStatusId, query, searchFields]);
    const searchCriteria = useMemo(() => ({
        query: debouncedQuery.trim(),
        searchFields,
    }), [debouncedQuery, searchFields]);

    useEffect(() => {
        window.localStorage.setItem(
            KANBAN_COLLAPSED_COLUMNS_STORAGE_KEY,
            JSON.stringify([...collapsedColumns]),
        );
    }, [collapsedColumns]);

    useEffect(() => {
        let isMounted = true;
        window.api.orderEmailSettings.get().then((settings) => {
            if (isMounted) {
                setEmailSettings(settings);
                setSavedEmailSettings(settings);
                setEmailSettingsReady(true);
            }
        }).catch((error: unknown) => {
            notifications.show({
                title: 'Não foi possível carregar as configurações de e-mail',
                message: error instanceof Error ? error.message : 'Tente novamente.',
                color: 'red',
                position: 'bottom-right',
            });
        });

        return () => {
            isMounted = false;
        };
    }, []);

    const hasEmailSettingsChanges =
        emailSettings.subject.trim() !== savedEmailSettings.subject
        || emailSettings.subject_suffix !== savedEmailSettings.subject_suffix
        || emailSettings.introduction.trim() !== savedEmailSettings.introduction
        || emailSettings.include_attachments !== savedEmailSettings.include_attachments
        || emailSettings.include_external_reference !== savedEmailSettings.include_external_reference
        || emailSettings.include_notes !== savedEmailSettings.include_notes
        || emailSettings.include_supplier_note !== savedEmailSettings.include_supplier_note;
    const canSaveEmailSettings =
        emailSettingsReady
        && !savingEmailSettings
        && hasEmailSettingsChanges
        && emailSettings.subject.length <= 255
        && emailSettings.introduction.length <= 10_000;

    const saveEmailSettings = async () => {
        if (!canSaveEmailSettings) return;

        setSavingEmailSettings(true);
        try {
            const savedSettings = await window.api.orderEmailSettings.update(emailSettings);
            setEmailSettings(savedSettings);
            setSavedEmailSettings(savedSettings);
            notifications.show({
                title: 'Configurações de e-mail salvas',
                message: 'As alterações foram gravadas no arquivo de configurações do aplicativo.',
                color: 'green',
                position: 'bottom-right',
            });
        } catch (error) {
            notifications.show({
                title: 'Não foi possível salvar as configurações de e-mail',
                message: error instanceof Error ? error.message : 'Tente novamente.',
                color: 'red',
                position: 'bottom-right',
            });
        } finally {
            setSavingEmailSettings(false);
        }
    };
    const kanbanOrders = useMemo(
        () => statuses.flatMap((status) => kanbanOrdersByStatus[status.id] ?? []),
        [kanbanOrdersByStatus, statuses],
    );
    const hasKanbanData = Object.keys(kanbanOrdersByStatus).length > 0;
    const showInitialKanbanLoading = loadingOrders && !hasKanbanData;

    useEffect(() => {
        let active = true;
        window.api.orders.getStatuses()
            .then((configuration) => {
                if (!active) return;
                setStatuses(configuration.statuses);
                setDefaultStatusId(configuration.defaultStatusId);
                setStatusesReady(true);
            })
            .catch((error: unknown) => {
                if (!active) return;
                notifications.show({
                    title: 'Não foi possível carregar os status',
                    message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                    color: 'red',
                    position: 'bottom-right',
                });
                setStatusesReady(true);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (!statusesReady || createFromQuotationId === null) return;

        dispatch(setCreateDraft({
            ...createDraft,
            statusId: defaultStatusId,
            linkedQuotationId: createFromQuotationId,
        }));
        dispatch(clearCreateFromQuotationRequest());
        dispatch(setCreateOpened(true));
    }, [
        createDraft,
        createFromQuotationId,
        defaultStatusId,
        dispatch,
        statusesReady,
    ]);

    useEffect(() => {
        if (!pendingOpenOrder) return;
        if (editDraft) {
            if (editDraft.id === pendingOpenOrder.id) {
                dispatch(clearOpenOrderRequest());
            }
            return;
        }
        if (createOpened || editAttachmentDraft.status !== 'idle') return;

        dispatch(setEditDraft({
            draft: orderToDraft(pendingOpenOrder),
            original: pendingOpenOrder,
        }));
        dispatch(clearOpenOrderRequest());
    }, [createOpened, dispatch, editAttachmentDraft.status, editDraft, pendingOpenOrder]);

    const calendarRange = useMemo(() => {
        const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
        const gridStart = new Date(
            calendarMonth.getFullYear(),
            calendarMonth.getMonth(),
            1 - firstDay.getDay(),
        );
        const gridEnd = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + 41);
        const toDateKey = (date: Date) =>
            `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return { startDate: toDateKey(gridStart), endDate: toDateKey(gridEnd) };
    }, [calendarMonth]);

    useEffect(() => {
        let active = true;
        const isNewFilter = loadedOrdersFilterKeyRef.current !== ordersFilterKey;

        const loadOrders = async () => {
            try {
                if (view === 'list') {
                    const activeRequest = window.api.orders.listPage({
                        ...searchCriteria,
                        statusId: filterStatusId,
                        page: isNewFilter ? 1 : listPage,
                        finalized: false,
                        deliverySort,
                    });
                    const archivedRequest = archiveExpanded
                        ? window.api.orders.listPage({
                            ...searchCriteria,
                            statusId: filterStatusId,
                            page: isNewFilter ? 1 : archivedPage,
                            finalized: true,
                        })
                        : Promise.resolve(null);
                    const [activeResult, archivedResult] = await Promise.all([
                        activeRequest,
                        archivedRequest,
                    ]);
                    if (!active) return;
                    if (!activeResult.success) throw new Error(activeResult.data);
                    setActiveListPageData({
                        ...activeResult.data,
                        items: activeResult.data.items.map(toOrderView),
                    });
                    setActiveDataFilterKey(ordersFilterKey);
                    setListPage(activeResult.data.page);
                    if (archivedResult) {
                        if (!archivedResult.success) throw new Error(archivedResult.data);
                        setArchivedListPageData({
                            ...archivedResult.data,
                            items: archivedResult.data.items.map(toOrderView),
                        });
                        setArchivedDataFilterKey(ordersRequestKey);
                        setArchivedPage(archivedResult.data.page);
                    }
                } else if (view === 'kanban') {
                    const visibleStatuses = filterStatusId
                        ? statuses.filter(({ id }) => id === filterStatusId)
                        : statuses;
                    const responses = await Promise.all(visibleStatuses.map(async (status) => {
                        const lastPage = isNewFilter
                            ? 1
                            : Math.max(1, kanbanPagesRef.current[status.id] ?? 1);
                        const pages = await Promise.all(Array.from(
                            { length: lastPage },
                            (_, index) => window.api.orders.listStatusPage({
                                ...searchCriteria,
                                statusId: status.id,
                                page: index + 1,
                            }),
                        ));
                        return { statusId: status.id, pages };
                    }));
                    if (!active) return;
                    const nextOrders: Record<string, OrderView[]> = {};
                    const nextCounts: Record<string, number> = {};
                    const nextPages: Record<string, number> = {};
                    for (const { statusId, pages } of responses) {
                        for (const result of pages) {
                            if (!result.success) throw new Error(result.data);
                        }
                        const lastPage = pages[pages.length - 1];
                        if (!lastPage?.success) continue;
                        nextOrders[statusId] = pages.flatMap((result) =>
                            result.success ? result.data.items.map(toOrderView) : []);
                        nextCounts[statusId] = lastPage.data.totalCount;
                        nextPages[statusId] = lastPage.data.page;
                    }
                    setKanbanOrdersByStatus(nextOrders);
                    setKanbanCounts(nextCounts);
                    kanbanPagesRef.current = nextPages;
                    setKanbanPages(nextPages);
                } else {
                    const result = await window.api.orders.listCalendarRange({
                        ...searchCriteria,
                        ...calendarRange,
                        finalized: false,
                        statusId: filterStatusId,
                    });
                    if (!active) return;
                    if (!result.success) throw new Error(result.data);
                    setCalendarOrders(result.data.map(toOrderView));
                }
                setOrdersError(null);
            } catch (error) {
                if (!active) return;
                setOrdersError(error instanceof Error
                    ? error.message
                    : 'Não foi possível carregar os pedidos.');
            } finally {
                if (active) {
                    loadedOrdersFilterKeyRef.current = ordersFilterKey;
                    setLoadedOrdersRequestKey(ordersFilterKey);
                }
            }
        };

        void loadOrders();

        return () => {
            active = false;
        };
    }, [
        archiveExpanded,
        archivedPage,
        calendarRange,
        filterStatusId,
        listPage,
        ordersFilterKey,
        ordersRequestKey,
        refreshVersion,
        searchCriteria,
        debouncedQuery,
        statuses,
        deliverySort,
        view,
    ]);

    const statusesById = useMemo(
        () => new Map(statuses.map((status) => [status.id, status])),
        [statuses],
    );
    const activeOrders = activeListPageData?.items ?? [];
    const archivedOrders = archivedListPageData?.items ?? [];

    const prepareOrderAttachments = useCallback(async (scope: 'create' | 'edit', orderId?: number) => {
        try {
            await dispatch(initializeOrderAttachmentDraft({ scope, orderId })).unwrap();
        } catch (error) {
            notifications.show({
                title: 'Não foi possível preparar os anexos',
                message: error instanceof Error ? error.message : String(error),
                color: 'red',
                position: 'bottom-right',
            });
        }
    }, [dispatch]);
    const prepareCreateAttachments = useCallback(() => {
        void prepareOrderAttachments('create');
    }, [prepareOrderAttachments]);
    const prepareEditAttachments = useCallback((orderId?: number) => {
        void prepareOrderAttachments('edit', orderId);
    }, [prepareOrderAttachments]);
    const updateCreateDraft = useCallback((draft: OrderDraft) => {
        dispatch(setCreateDraft(draft));
    }, [dispatch]);
    const updateEditDraftFromModal = useCallback((draft: OrderDraft) => {
        dispatch(updateEditDraft(draft));
    }, [dispatch]);
    const updateCreateAttachments = useCallback((items: OrderAttachmentDraftItem[]) => {
        dispatch(setAttachmentDraftItems({ scope: 'create', items }));
    }, [dispatch]);
    const updateEditAttachments = useCallback((items: OrderAttachmentDraftItem[]) => {
        dispatch(setAttachmentDraftItems({ scope: 'edit', items }));
    }, [dispatch]);
    const setCreateAttachmentsMutating = useCallback((mutating: boolean) => {
        dispatch(setAttachmentDraftMutating({ scope: 'create', mutating }));
    }, [dispatch]);
    const setEditAttachmentsMutating = useCallback((mutating: boolean) => {
        dispatch(setAttachmentDraftMutating({ scope: 'edit', mutating }));
    }, [dispatch]);

    const openCreate = (initialStatusId = defaultStatusId) => {
        if (!hasOrderDraftContent(createDraft, createAttachments) && createDraft.statusId !== initialStatusId) {
            dispatch(setCreateDraft({ ...createDraft, statusId: initialStatusId }));
        }
        dispatch(setCreateOpened(true));
    };

    const openCreateForStatus = (statusId: string) => {
        openCreate(statusId);
    };

    const openOrder = useCallback((order: OrderView) => {
        dispatch(setEditDraft({ draft: orderToDraft(order), original: order }));
    }, [dispatch]);

    const discardEdit = () => {
        void dispatch(discardOrderAttachmentDraft('edit'));
        dispatch(clearEditDraft());
    };

    const requestCloseEdit = (draft: OrderDraft) => {
        if (editAttachmentsBusy) return;
        if (
            editOriginal
            && hasOrderDraftChanges(draft, editOriginal, editAttachmentDraft)
        ) {
            dispatch(updateEditDraft(draft));
            dispatch(setConfirmEditClose(true));
            return;
        }
        discardEdit();
    };

    const toggleColumn = (statusId: string) => {
        setCollapsedColumns((current) => {
            const next = new Set(current);
            if (next.has(statusId)) next.delete(statusId);
            else next.add(statusId);
            return next;
        });
    };

    const createOrder = async (event: FormEvent<HTMLFormElement>, draft: OrderDraft) => {
        event.preventDefault();
        const description = draft.description.trim();
        if (!description || !createAttachmentDraftId || createAttachmentsBusy) return;

        try {
            const result = await window.api.orders.create(
                {
                    ...toOrderPayload({ ...draft, description }),
                    attachment_draft_id: createAttachmentDraftId ?? undefined,
                },
            );
            if (!result.success) throw new Error(result.data);
            if (!result.data) throw new Error('O pedido foi criado, mas não retornou seus dados.');
            if (result.warnings?.length) {
                notifications.show({
                    title: 'Pedido criado com pendências',
                    message: result.warnings.join(' '),
                    color: 'orange',
                    position: 'bottom-right',
                });
            }
            setRefreshVersion((version) => version + 1);
            dispatch(setCreateOpened(false));
            dispatch(resetCreateDraft(defaultStatusId));
            dispatch(resetOrderAttachmentDraft('create'));
        } catch (error) {
            notifications.show({
                title: 'Não foi possível criar o pedido',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    const saveDetails = async (draft: OrderDraft, keepOpen = false) => {
        if (
            !editOriginal
            || !draft.description.trim()
            || !editAttachmentDraftId
            || editAttachmentsBusy
            || savingOrder
        ) return;

        setSavingOrder(true);
        try {
            const result = await window.api.orders.update({
                ...toOrderPayload({
                    ...draft,
                    description: draft.description.trim(),
                }),
                id: Number(editOriginal.id),
                attachment_draft_id: editAttachmentDraftId,
            });
            if (!result.success) throw new Error(result.data);
            if (!result.data) throw new Error('O pedido foi atualizado, mas não retornou seus dados.');
            if (result.warnings?.length) {
                notifications.show({
                    title: 'Pedido salvo com pendências nos anexos',
                    message: result.warnings.join(' '),
                    color: 'orange',
                    position: 'bottom-right',
                });
            }
            setRefreshVersion((version) => version + 1);
            if (!keepOpen) {
                dispatch(resetOrderAttachmentDraft('edit'));
                dispatch(clearEditDraft());
                return;
            }

            const updatedOrder = toOrderView(result.data);
            dispatch(resetOrderAttachmentDraft('edit'));
            dispatch(setEditDraft({
                draft: orderToDraft(updatedOrder),
                original: updatedOrder,
            }));

            try {
                await dispatch(initializeOrderAttachmentDraft({
                    scope: 'edit',
                    orderId: Number(updatedOrder.id),
                })).unwrap();
                notifications.show({
                    title: 'Pedido salvo',
                    message: 'Você pode continuar editando o pedido.',
                    color: 'green',
                    position: 'bottom-right',
                });
            } catch (error) {
                notifications.show({
                    title: 'Pedido salvo, mas os anexos não puderam ser preparados',
                    message: error instanceof Error ? error.message : 'Tente novamente.',
                    color: 'orange',
                    position: 'bottom-right',
                });
            }
        } catch (error) {
            notifications.show({
                title: 'Não foi possível salvar o pedido',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        } finally {
            setSavingOrder(false);
        }
    };

    const deleteOrder = async () => {
        if (!editOriginal || editAttachmentsBusy || deletingOrder) return;

        setDeletingOrder(true);
        try {
            const result = await window.api.orders.delete(Number(editOriginal.id));
            if (!result.success || !result.data) {
                throw new Error(result.success ? 'O pedido não foi excluído.' : result.data);
            }
            if (result.warnings?.length) {
                notifications.show({
                    title: 'Pedido excluído com pendências',
                    message: result.warnings.join(' '),
                    color: 'orange',
                    position: 'bottom-right',
                });
            } else {
                notifications.show({
                    title: 'Pedido excluído',
                    message: `O pedido #${editOriginal.id} e seus anexos foram removidos.`,
                    color: 'green',
                    position: 'bottom-right',
                });
            }
            setRefreshVersion((version) => version + 1);
            dispatch(resetOrderAttachmentDraft('edit'));
            dispatch(clearEditDraft());
        } catch (error) {
            notifications.show({
                title: 'Não foi possível excluir o pedido',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        } finally {
            setDeletingOrder(false);
        }
    };

    const updateStatus = (statusId: string, updates: Partial<OrderStatus>) => {
        const nextStatuses = statuses.map((status) => (
            status.id === statusId ? { ...status, ...updates } : status
        ));
        void saveStatusConfiguration(nextStatuses, defaultStatusId);
    };

    const deleteStatus = (statusId: string) => {
        if (statuses.length <= 1) return;
        const remainingStatuses = statuses.filter((status) => status.id !== statusId);
        const nextDefaultId = defaultStatusId === statusId ? remainingStatuses[0].id : defaultStatusId;
        if (filterStatusId === statusId) setFilterStatusId(null);
        void saveStatusConfiguration(remainingStatuses, nextDefaultId);
    };

    const addStatus = () => {
        const id = `custom-${crypto.randomUUID()}`;
        void saveStatusConfiguration([...statuses, {
            id,
            name: 'Novo status',
            color: '#748ffc',
            finalized: false,
        }], defaultStatusId);
    };

    const moveStatus = (index: number, direction: -1 | 1) => {
        const nextIndex = index + direction;
        if (nextIndex < 0 || nextIndex >= statuses.length) return;
        const next = [...statuses];
        [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
        void saveStatusConfiguration(next, defaultStatusId);
    };

    const saveStatusConfiguration = async (
        nextStatuses: OrderStatus[],
        nextDefaultStatusId: string,
    ) => {
        setStatuses(nextStatuses);
        setDefaultStatusId(nextDefaultStatusId);
        const operation = statusSaveQueue.current.then(async () => {
            const result = await window.api.orders.saveStatuses({
                statuses: nextStatuses.map(({ id, name, color, finalized }) => ({
                    id,
                    name,
                    color,
                    finalized,
                })),
                defaultStatusId: nextDefaultStatusId,
            });
            if (!result.success) throw new Error(result.data);
            setRefreshVersion((version) => version + 1);
        });
        statusSaveQueue.current = operation.then(() => undefined, () => undefined);

        try {
            await operation;
        } catch (error) {
            notifications.show({
                title: 'Não foi possível salvar os status',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        }
    };


    const loadMoreKanbanOrders = async (statusId: string) => {
        if (loadingKanbanStatuses.has(statusId)) return;
        const page = (kanbanPages[statusId] ?? 1) + 1;
        setLoadingKanbanStatuses((current) => new Set(current).add(statusId));

        try {
            const result = await window.api.orders.listStatusPage({
                ...searchCriteria,
                statusId,
                page,
            });
            if (!result.success) throw new Error(result.data);
            setKanbanOrdersByStatus((current) => ({
                ...current,
                [statusId]: [
                    ...(current[statusId] ?? []),
                    ...result.data.items.map(toOrderView),
                ],
            }));
            setKanbanCounts((current) => ({ ...current, [statusId]: result.data.totalCount }));
            kanbanPagesRef.current = { ...kanbanPagesRef.current, [statusId]: result.data.page };
            setKanbanPages((current) => ({ ...current, [statusId]: result.data.page }));
        } catch (error) {
            notifications.show({
                title: 'Não foi possível carregar mais pedidos',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        } finally {
            setLoadingKanbanStatuses((current) => {
                const next = new Set(current);
                next.delete(statusId);
                return next;
            });
        }
    };

    const handleOrderDragOver: React.ComponentProps<typeof DragDropProvider>['onDragOver'] = (event) => {
        const { source, target } = event.operation;
        if (!source || !target || !isSortable(source)) return;

        const targetGroup = isSortable(target)
            ? target.group
            : String(target.id).startsWith('column:')
                ? String(target.id).slice('column:'.length)
                : undefined;

        if (targetGroup !== undefined && String(source.group) !== String(targetGroup)) {
            event.preventDefault();
        }
    };

    const handleOrderDragEnd: React.ComponentProps<typeof DragDropProvider>['onDragEnd'] = async (event) => {
        if (event.canceled) return;

        const { source, target } = event.operation;
        if (!source || !isSortable(source)) return;

        const draggedOrderId = String(source.id);
        const targetId = target ? String(target.id) : '';
        if (targetId === draggedOrderId) return;
        const nativeEvent = event.nativeEvent;
        const rawClientX = nativeEvent && 'clientX' in nativeEvent ? nativeEvent.clientX : undefined;
        const rawClientY = nativeEvent && 'clientY' in nativeEvent ? nativeEvent.clientY : undefined;
        const clientX = typeof rawClientX === 'number' ? rawClientX : undefined;
        const clientY = typeof rawClientY === 'number' ? rawClientY : undefined;
        const hoveredColumn = clientX === undefined || clientY === undefined
            ? undefined
            : Array.from(document.querySelectorAll<HTMLElement>('[data-kanban-status]')).find((column) => {
                const rect = column.getBoundingClientRect();
                return clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
            });
        const targetStatusId = hoveredColumn?.dataset.kanbanStatus
            ?? kanbanOrders.find((order) => order.id === targetId)?.statusId
            ?? (targetId.startsWith('column:') ? targetId.slice('column:'.length) : undefined)
            ?? (source.group === undefined ? undefined : String(source.group));
        if (!targetStatusId) return;

        let targetOrderId: string | undefined;
        let insertAfter = false;

        if (hoveredColumn && clientY !== undefined) {
            const cards = Array.from(hoveredColumn.querySelectorAll<HTMLElement>('[data-kanban-order]'))
                .filter((card) => card.dataset.kanbanOrder !== draggedOrderId);
            const beforeCard = cards.find((card) => {
                const rect = card.getBoundingClientRect();
                return clientY < rect.top + rect.height / 2;
            });
            const anchorCard = beforeCard ?? cards[cards.length - 1];

            targetOrderId = anchorCard?.dataset.kanbanOrder;
            insertAfter = Boolean(anchorCard && anchorCard === cards[cards.length - 1] && !beforeCard);
        } else if (target && isSortable(target) && targetId !== draggedOrderId) {
            targetOrderId = targetId;
            const targetRect = target.element?.getBoundingClientRect();
            if (targetRect && clientY !== undefined) {
                insertAfter = clientY >= targetRect.top + targetRect.height / 2;
            }
        } else if (targetId.startsWith('column:') && target?.element) {
            const cards = Array.from(target.element.querySelectorAll<HTMLElement>('[data-kanban-order]'))
                .filter((card) => card.dataset.kanbanOrder !== draggedOrderId);
            const beforeCard = clientY === undefined
                ? cards[0]
                : cards.find((card) => {
                    const rect = card.getBoundingClientRect();
                    return clientY < rect.top + rect.height / 2;
                });
            const anchorCard = beforeCard ?? cards[cards.length - 1];

            targetOrderId = anchorCard?.dataset.kanbanOrder;
            insertAfter = Boolean(anchorCard && anchorCard === cards[cards.length - 1] && !beforeCard);
        }

        if (targetOrderId === draggedOrderId) return;
        const draggedOrder = kanbanOrders.find((order) => order.id === draggedOrderId);
        if (!draggedOrder) return;

        const previousOrders = kanbanOrdersByStatus;
        const next = kanbanOrders.filter((order) => order.id !== draggedOrderId);
        const anchorIndex = targetOrderId
            ? next.findIndex((order) => order.id === targetOrderId)
            : -1;
        let insertionIndex: number;

        if (anchorIndex >= 0) {
            insertionIndex = anchorIndex + Number(insertAfter);
        } else {
            const targetOrders = next.filter((order) => order.statusId === targetStatusId);
            insertionIndex = targetOrders.length > 0
                ? next.indexOf(targetOrders[0])
                : next.length;
        }

        next.splice(insertionIndex, 0, { ...draggedOrder, statusId: targetStatusId });
        setKanbanOrdersByStatus(Object.fromEntries(
            statuses.map((status) => [
                status.id,
                next.filter((order) => order.statusId === status.id),
            ]),
        ));

        try {
            const result = await window.api.orders.move({
                id: Number(draggedOrderId),
                statusId: targetStatusId,
                position: 0,
                ...(targetOrderId && { targetOrderId: Number(targetOrderId), insertAfter }),
            });
            if (!result.success) throw new Error(result.data);
            setRefreshVersion((version) => version + 1);
        } catch (error) {
            setKanbanOrdersByStatus(previousOrders);
            notifications.show({
                title: 'Não foi possível mover o pedido',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    return (
        <div className={classes.page}>
            <header className={classes.header}>
                <div>
                    <Group gap="sm" align="center">
                        <Title order={1} className={classes.title}>Pedidos</Title>
                    </Group>
                    <Text c="dimmed" size="sm" mt={4}>Acompanhe seus pedidos em um só lugar.</Text>
                </div>
                <Group gap="xs" className={classes.headerActions}>
                    <Button
                        variant="default"
                        size="md"
                        radius="lg"
                        leftSection={<IconSettings size={17} />}
                        onClick={() => setEmailSettingsOpened(true)}
                    >
                        E-mail
                    </Button>
                    <Button
                        variant="default"
                        size="md"
                        radius="lg"
                        leftSection={<IconSettings size={17} />}
                        onClick={() => setSettingsOpened(true)}
                    >
                        Status
                    </Button>
                    <Button
                        variant="gradient"
                        size="md"
                        radius="lg"
                        leftSection={<IconPlus size={17} />}
                        onClick={() => void openCreate()}
                    >
                        Novo pedido
                    </Button>
                </Group>
            </header>

            <OrdersToolbar
                query={query}
                loadingOrders={loadingOrders}
                searchFields={searchFields}
                filterStatusId={filterStatusId}
                deliverySort={deliverySort}
                statuses={statuses}
                view={view}
                hasActiveFilters={hasActiveFilters}
                onQueryChange={(value) => { setQuery(value); setListPage(1); setArchivedPage(1); }}
                onSearchFieldsChange={(fields) => { startTransition(() => { setSearchFields(fields); setListPage(1); setArchivedPage(1); }); }}
                onFilterStatusChange={(statusId) => { setFilterStatusId(statusId); setListPage(1); setArchivedPage(1); }}
                onDeliverySortChange={(sort) => { setDeliverySort(sort); setListPage(1); }}
                onClearFilters={() => {
                    setQuery('');
                    setSearchFields(DEFAULT_ORDER_SEARCH_FIELDS);
                    setFilterStatusId(null);
                    setDeliverySort('nearest');
                    setListPage(1);
                    setArchivedPage(1);
                }}
                onViewChange={(nextView) => setView(nextView)}
            />

            {ordersError && (
                <Alert color="red" title="Não foi possível carregar os pedidos">
                    <Group justify="space-between" align="center">
                        <Text size="sm">{ordersError}</Text>
                        <Button size="xs" variant="light" onClick={() => setRefreshVersion((version) => version + 1)}>
                            Tentar novamente
                        </Button>
                    </Group>
                </Alert>
            )}

            {view === 'list' && (
                <OrdersListView
                    activeListPageData={activeListPageData}
                    activeOrders={activeOrders}
                    loadingActiveList={loadingActiveList}
                    ordersError={ordersError}
                    query={query}
                    statusesById={statusesById}
                    listPage={listPage}
                    onPageChange={setListPage}
                    onOpen={openOrder}
                />
            )}

            {view === 'kanban' && (
                <KanbanView
                    statuses={statuses}
                    kanbanOrdersByStatus={kanbanOrdersByStatus}
                    kanbanCounts={kanbanCounts}
                    loadingKanbanStatuses={loadingKanbanStatuses}
                    collapsedColumns={collapsedColumns}
                    showInitialKanbanLoading={showInitialKanbanLoading}
                    loadingOrders={loadingOrders}
                    onToggleColumn={toggleColumn}
                    onCreateForStatus={openCreateForStatus}
                    onLoadMore={(statusId) => void loadMoreKanbanOrders(statusId)}
                    onOpen={openOrder}
                    onDragOver={handleOrderDragOver}
                    onDragEnd={handleOrderDragEnd}
                />
            )}

            {view === 'calendar' && (
                <CalendarView
                    month={calendarMonth}
                    onMonthChange={setCalendarMonth}
                    orders={calendarOrders}
                    statusesById={statusesById}
                    onOpen={openOrder}
                    loading={loadingOrders}
                />
            )}

            {view === 'list' && (
                <OrdersArchiveView
                    archiveExpanded={archiveExpanded}
                    onToggle={() => setArchiveExpanded((expanded) => !expanded)}
                    archivedOrders={archivedOrders}
                    archivedListPageData={archivedListPageData}
                    archivedDataFilterKey={archivedDataFilterKey}
                    ordersRequestKey={ordersRequestKey}
                    loadingArchivedList={loadingArchivedList}
                    archivedPage={archivedPage}
                    onPageChange={setArchivedPage}
                    onOpen={openOrder}
                />
            )}

            <OrderFormModal
                opened={createOpened}
                draft={createDraft}
                attachments={createAttachments}
                attachmentDraftId={createAttachmentDraftId}
                attachmentStatus={createAttachmentDraft.status}
                attachmentError={createAttachmentDraft.error}
                emailOrder={null}
                emailSettings={savedEmailSettings}
                emailSettingsReady={emailSettingsReady}
                onPrepareAttachments={prepareCreateAttachments}
                attachmentsBusy={createAttachmentsBusy}
                canSubmit={(draft) =>
                    Boolean(draft.description.trim())
                    && (!draft.supplier.trim() || draft.supplierId !== null)
                    && !createAttachmentsBusy
                    && Boolean(createAttachmentDraftId)}
                statuses={statuses}
                title="Novo pedido"
                submitLabel="Criar pedido"
                onDraftChange={updateCreateDraft}
                onAttachmentsChange={updateCreateAttachments}
                onAttachmentMutatingChange={setCreateAttachmentsMutating}
                onClose={() => dispatch(setCreateOpened(false))}
                onCancel={() => {
                    dispatch(resetCreateDraft(defaultStatusId));
                    void dispatch(discardOrderAttachmentDraft('create'));
                    dispatch(setCreateOpened(false));
                }}
                onSubmit={createOrder}
            />

            <OrderFormModal
                opened={Boolean(editDraft)}
                draft={editDraft}
                attachments={editAttachments}
                attachmentDraftId={editAttachmentDraftId}
                attachmentStatus={editAttachmentDraft.status}
                attachmentError={editAttachmentDraft.error}
                emailOrder={editOriginal}
                emailSettings={savedEmailSettings}
                emailSettingsReady={emailSettingsReady}
                onPrepareAttachments={prepareEditAttachments}
                attachmentsBusy={editAttachmentsBusy}
                canSubmit={(draft) =>
                    editOriginal !== null
                    && (!draft.supplier.trim() || draft.supplierId !== null)
                    && hasOrderDraftChanges(draft, editOriginal, editAttachmentDraft)
                    && !editAttachmentsBusy
                    && Boolean(editAttachmentDraftId)}
                statuses={statuses}
                title={editOriginal ? `Pedido #${editOriginal.id}` : ''}
                submitLabel="Salvar alterações"
                onDraftChange={updateEditDraftFromModal}
                onAttachmentsChange={updateEditAttachments}
                onAttachmentMutatingChange={setEditAttachmentsMutating}
                onClose={requestCloseEdit}
                onCancel={requestCloseEdit}
                onSubmit={(_event, draft) => saveDetails(draft)}
                onSubmitContinue={(draft) => void saveDetails(draft, true)}
                submitLoading={savingOrder}
                onDelete={() => void deleteOrder()}
                deleteLoading={deletingOrder}
            />

            <Modal
                opened={confirmEditClose}
                onClose={() => dispatch(setConfirmEditClose(false))}
                title="Alterações não salvas"
                centered
                size="min(94vw, 440px)"
                zIndex={400}
                withCloseButton={false}
                classNames={{ root: classes.modalControls, inner: 'app-modal-inner' }}
            >
                <Stack gap="md">
                    <Text size="sm" c="dimmed">
                        Deseja continuar editando ou descartar as alterações feitas?
                    </Text>
                    <Group className={classes.unsavedActions} grow>
                        <Button variant="default" onClick={() => dispatch(setConfirmEditClose(false))}>
                            Continuar editando
                        </Button>
                        <Button color="red" variant="light" onClick={discardEdit}>
                            Descartar alterações
                        </Button>
                    </Group>
                </Stack>
            </Modal>

            <StatusSettingsModal
                opened={settingsOpened}
                statuses={statuses}
                defaultStatusId={defaultStatusId}
                onClose={() => setSettingsOpened(false)}
                onDefaultChange={(statusId) => {
                    void saveStatusConfiguration(statuses, statusId);
                }}
                onUpdate={updateStatus}
                onMove={moveStatus}
                onAdd={addStatus}
                onDelete={deleteStatus}
            />

            <OrderEmailSettingsModal
                opened={emailSettingsOpened}
                subject={emailSettings.subject}
                subjectSuffix={emailSettings.subject_suffix}
                introduction={emailSettings.introduction}
                includeAttachments={emailSettings.include_attachments}
                includeExternalReference={emailSettings.include_external_reference}
                includeNotes={emailSettings.include_notes}
                includeSupplierNote={emailSettings.include_supplier_note}
                onSubjectChange={(subject) =>
                    setEmailSettings((current) => ({ ...current, subject }))}
                onSubjectSuffixChange={(subject_suffix: OrderEmailSubjectSuffix) =>
                    setEmailSettings((current) => ({ ...current, subject_suffix }))}
                onIntroductionChange={(introduction) =>
                    setEmailSettings((current) => ({ ...current, introduction }))}
                onIncludeAttachmentsChange={(include_attachments) =>
                    setEmailSettings((current) => ({ ...current, include_attachments }))}
                onIncludeExternalReferenceChange={(include_external_reference) =>
                    setEmailSettings((current) => ({ ...current, include_external_reference }))}
                onIncludeNotesChange={(include_notes) =>
                    setEmailSettings((current) => ({ ...current, include_notes }))}
                onIncludeSupplierNoteChange={(include_supplier_note) =>
                    setEmailSettings((current) => ({ ...current, include_supplier_note }))}
                saving={savingEmailSettings}
                settingsReady={emailSettingsReady}
                canSave={canSaveEmailSettings}
                onSave={() => void saveEmailSettings()}
                onClose={() => {
                    setEmailSettings(savedEmailSettings);
                    setEmailSettingsOpened(false);
                }}
            />
        </div>
    );
};

export default OrdersPage;
