import { memo } from "react";

// mantine
import {
    Box,
    Center,
    Group,
    Pagination,
    Paper,
    Skeleton,
    Stack,
    Table,
    Text,
    VisuallyHidden,
} from "@mantine/core";
import {
    IconCalendarPlus,
    IconClockEdit,
    IconCurrencyReal,
    IconBox,
    IconNotes,
    IconFilter,
    IconSearch,
    IconTag,
    IconLink,
} from "@tabler/icons-react";

// components
import Rows from "./Rows.tsx";
import MenuBudget from "./MenuBudget.tsx";
import { quotationStatusOptions } from "../../quotationStatus";
import { useAppSelector } from "@/app/reduxHooks";

// style
import classes from "./Items.module.css"

interface ListType {
    budgets: Quotation[];
    totalCount: number;
    pageSize: number;
    page: number;
    onPageChange: (page: number) => void;
    open: () => void;
    searchQuery: string;
    loading: boolean;
    linkedOrdersByQuotation: Record<number, Order[]>;
    linkedOrdersLoading: boolean;
}

const iconSize = 20

const List = ({
    budgets,
    totalCount,
    pageSize,
    page,
    onPageChange,
    open,
    searchQuery,
    loading,
    linkedOrdersByQuotation,
    linkedOrdersLoading,
}: ListType) => {
    const statusFilter = useAppSelector((state) => state.budgets.statusFilter);
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const statusOptions = Object.values(quotationStatusOptions).map((status) => ({
        ...status,
        label: aliases[status.value] ?? status.label,
    }));
    const selectedStatus = statusFilter === null
        ? undefined
        : statusOptions.find((status) => status.value === statusFilter);
    const totalPages = Math.ceil(totalCount / pageSize);
    const firstBudget = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
    const lastBudget = Math.min(page * pageSize, totalCount);

    return (
        <Paper withBorder radius="lg" w={'100%'} h={'100%'} miw={0} className={classes.items}>
            <Stack h="100%" w="100%" gap={0}>
                <Box style={{ flex: 1, minHeight: 0 }}>
                    <MenuBudget open={open}>
                        {(handlers, seeBudget, openBudget) => (
                            <Table.ScrollContainer
                                minWidth={1360}
                                w={'100%'}
                                h={'100%'}
                                style={{ overflowY: "auto" }}
                                onContextMenu={handlers.onContextMenu}
                            >
                                <Table
                                    layout="fixed"
                                    highlightOnHover={!loading}
                                    stickyHeader
                                    w={'100%'}
                                    h={'100%'}
                                    aria-busy={loading}
                                >
                                    <Table.Thead h={"3.5rem"}>
                                        <Table.Tr>
                                            <Table.Th w={48}><VisuallyHidden /></Table.Th>
                                            <Table.Th w={96}><Group gap="xs" wrap="nowrap"><IconTag size={iconSize} />ID</Group></Table.Th>
                                            <Table.Th w={160}>
                                                <Group gap="xs" wrap="nowrap">
                                                    <IconLink size={iconSize} />
                                                    Pedidos vinculados
                                                </Group>
                                            </Table.Th>
                                            <Table.Th w={190}>
                                                <Group gap="xs" wrap="nowrap">
                                                    <IconFilter size={iconSize} />
                                                    Status
                                                </Group>
                                            </Table.Th>
                                            <Table.Th w={220}><Group gap="xs" wrap="nowrap"><IconNotes size={iconSize} />Anotações</Group></Table.Th>
                                            <Table.Th w={150}><Group gap="xs" wrap="nowrap"><IconCurrencyReal size={iconSize} />Valor Total</Group></Table.Th>
                                            <Table.Th w={80}><Group gap="xs" wrap="nowrap"><IconBox size={iconSize} />Itens</Group></Table.Th>
                                            <Table.Th w={200}><Group gap="xs" wrap="nowrap"><IconCalendarPlus size={iconSize} />Data de criação</Group></Table.Th>
                                            <Table.Th w={200}><Group gap="xs" wrap="nowrap"><IconClockEdit size={iconSize} />Última atualização</Group></Table.Th>
                                        </Table.Tr>
                                    </Table.Thead>
                                    <Table.Tbody>
                                        {loading ? (
                                            Array.from({ length: 8 }, (_, index) => (
                                                <Table.Tr key={`skeleton-${index}`} aria-hidden="true" h="4rem">
                                                    <Table.Td align="center">
                                                        <Skeleton circle height={24} />
                                                    </Table.Td>
                                                    <Table.Td><Skeleton height={14} width="70%" /></Table.Td>
                                                    <Table.Td><Skeleton height={20} width="45%" /></Table.Td>
                                                    <Table.Td><Skeleton height={20} width="72%" /></Table.Td>
                                                    <Table.Td><Skeleton height={14} width="85%" /></Table.Td>
                                                    <Table.Td><Skeleton height={14} width="75%" /></Table.Td>
                                                    <Table.Td><Skeleton height={14} width="40%" /></Table.Td>
                                                    <Table.Td><Skeleton height={14} width="80%" /></Table.Td>
                                                    <Table.Td><Skeleton height={14} width="80%" /></Table.Td>
                                                </Table.Tr>
                                            ))
                                        ) : budgets.length > 0 ? (
                                            <Rows
                                                seeBudget={seeBudget}
                                                openBudget={openBudget}
                                                budgets={budgets}
                                                linkedOrdersByQuotation={linkedOrdersByQuotation}
                                                linkedOrdersLoading={linkedOrdersLoading}
                                            />
                                        ) : (
                                            <Table.Tr>
                                                <Table.Td colSpan={9}>
                                                    <Center py="xl">
                                                        <Stack align="center" gap="xs">
                                                            <IconSearch
                                                                size={40}
                                                                stroke={1.5}
                                                                color="var(--mantine-color-dimmed)"
                                                            />
                                                            <Text c="dimmed" ta="center">
                                                                {selectedStatus && searchQuery
                                                                    ? `Nenhum orçamento com status “${selectedStatus.label}” foi encontrado para “${searchQuery}”.`
                                                                    : selectedStatus
                                                                        ? `Nenhum orçamento com status “${selectedStatus.label}”.`
                                                                        : searchQuery
                                                                            ? `Nenhum orçamento encontrado para “${searchQuery}”.`
                                                                            : "Nenhum orçamento cadastrado ainda."}
                                                            </Text>
                                                        </Stack>
                                                    </Center>
                                                </Table.Td>
                                            </Table.Tr>
                                        )}
                                    </Table.Tbody>
                                </Table>
                            </Table.ScrollContainer>
                        )}
                    </MenuBudget>
                </Box>
                <Group
                    justify="space-between"
                    align="center"
                    wrap="wrap"
                    gap="md"
                    px="md"
                    py="sm"
                    className={classes.paginationFooter}
                >
                    <Text size="sm" c="dimmed" aria-live="polite">
                        {loading
                            ? "Carregando orçamentos..."
                            : totalCount === 0
                                ? "0 orçamentos"
                                : `Exibindo ${firstBudget}–${lastBudget} de ${totalCount} orçamentos`}
                    </Text>
                    {!loading && totalPages > 1 && (
                        <Pagination
                            total={totalPages}
                            value={page}
                            onChange={onPageChange}
                            size="sm"
                            radius="md"
                            color="violet"
                            aria-label="Paginação dos orçamentos"
                        />
                    )}
                </Group>
            </Stack>
        </Paper >
    )
}

export default memo(List);