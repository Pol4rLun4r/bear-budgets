// react
import { lazy, type ComponentType } from 'react';

// icons
import { IconChartBar, IconClipboardList, IconFiles, IconPencilPlus, IconShoppingCart } from '@tabler/icons-react';

// pages
import CreateBudgetPage from '@/features/budget/CreateBudgetPage';
import BudgetsPage from '@/features/budget/BudgetsPage';
import ItemsPages from '@/features/items/@ItemsPage';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage'));
const OrdersPage = lazy(() => import('@/features/orders/OrdersPage'));

export const pagesData = [
    { icon: IconPencilPlus, label: 'Criar orçamento', id: 'create-budget' },
    { icon: IconFiles, label: 'Orçamentos', id: 'budgets' },
    { icon: IconClipboardList, label: 'Itens', id: 'items' },
    { icon: IconShoppingCart, label: 'Pedidos', id: 'orders' },
    { icon: IconChartBar, label: 'Dashboard', id: 'dashboard', preview: true },
] as const;

export type PageId = typeof pagesData[number]['id'];

export const pageContentById: Record<PageId, ComponentType> = {
    'create-budget': CreateBudgetPage,
    'budgets': BudgetsPage,
    'items': ItemsPages,
    'orders': OrdersPage,
    'dashboard': DashboardPage,
};