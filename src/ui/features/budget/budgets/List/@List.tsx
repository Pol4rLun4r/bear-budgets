import { memo } from "react";

// mantine
import {
    Box,
    Center,
    Group,
    Pagination,
    Paper,
    Select,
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
} from "@tabler/icons-react";

// components
import Rows from "./Rows.tsx";
import MenuBudget from "./MenuBudget.tsx";
import { quotationStatusOptions } from "../../quotationStatus";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setStatusFilter } from "../store/budgets.slice";

// style
import classes from "./Items.module.css"

interface ListType {
    budgets: Quotation[];
    totalCount: number;
    pageSize: number;
    page: number;
    onPageChange: (page: number) => void;
    onFilterChange: () => void;
    open: () => void;
    searchQuery: string;
    loading: boolean;
}

const iconSize = 20

const List = ({
    budgets,
    totalCount,
    pageSize,
    page,
    onPageChange,
    onFilterChange,
    open,
    searchQuery,
    loading,
}: ListType) => {
    const dispatch = useAppDispatch();
    const statusFilter = useAppSelector((state) => state.budgets.statusFilter);
    const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
    const statusOptions = Object.values(quotationStatusOptions).map((status) => ({
        ...status,
        label: aliases[status.value] ?? status.label,
    }));
    const selectedStatus = statusFilter === null
        ? undefined
        : statusOptions.find((status) => status.value === statusFilter);
    const statusFilterOptions = statusOptions.map(({ value, label }) => ({
        value: String(value),
        label: value === statusFilter && label.length > 6
            ? `${label.slice(0, 5)}…`
            : label,
    }));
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
                                minWidth={1180}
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
                                            <Table.Th w={190}>
                                                <Select
                                                    aria-label="Filtrar orçamentos por status"
                                                    placeholder="Status"
                                                    data={statusFilterOptions}
                                                    value={statusFilter === null ? null : String(statusFilter)}
                                                    onChange={(value) => {
                                                        onFilterChange();
                                                        dispatch(setStatusFilter(
                                                            statusOptions.find((status) => String(status.value) === value)?.value ?? null,
                                                        ));
                                                    }}
                                                    clearable
                                                    allowDeselect={false}
                                                    size="md"
                                                    w={170}
                                                    title={selectedStatus?.label ?? "Filtrar por status"}
                                                    leftSection={selectedStatus ? (
                                                        <Box
                                                            w={10}
                                                            h={10}
                                                            style={{
                                                                borderRadius: "50%",
                                                                backgroundColor: `var(--mantine-color-${selectedStatus.color}-4)`,
                                                            }}
                                                        />
                                                    ) : <IconFilter size={16} />}
                                                    renderOption={({ option }) => {
                                                        const status = statusOptions.find(
                                                            (item) => String(item.value) === option.value,
                                                        );

                                                        if (!status) return option.label;

                                                        return (
                                                            <Group gap="xs" wrap="nowrap">
                                                                <Box
                                                                    w={10}
                                                                    h={10}
                                                                    style={{
                                                                        flexShrink: 0,
                                                                        borderRadius: "50%",
                                                                        backgroundColor: `var(--mantine-color-${status.color}-4)`,
                                                                    }}
                                                                />
                                                                {status.label}
                                                            </Group>
                                                        );
                                                    }}
                                                />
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
                                            />
                                        ) : (
                                            <Table.Tr>
                                                <Table.Td colSpan={8}>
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