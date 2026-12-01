import { useState } from "react";

// mantine
import { Button, Center, Group, Modal, Paper, Skeleton, Stack, Table as MantineTable, Text, VisuallyHidden } from "@mantine/core";
import {
    IconBarcode,
    IconBuildingStore,
    IconCalendarPlus,
    IconClockEdit,
    IconFileText,
    IconHash,
    IconSearch,
} from "@tabler/icons-react";
import { useDisclosure } from "@mantine/hooks";

// components
import Rows from "./Rows";
import MenuItem from "../Menu/@MenuItem";

// style
import classes from "./Items.module.css"
import ItemDetails from "../itemDetails/@ItemDetails";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { selectBudgetEditHasChanges } from "@/features/budget/budgetForm/store/budgetForm.selectors";
import { setOriginalBudget } from "@/features/budget/budgetForm/store/originalBudgetSlice";

// styles
import budgetFormClasses from "@/features/budget/budgetForm/budgetForm.module.css";

const Table = ({
    items,
    searchQuery,
    brandFiltered,
    loading,
}: {
    items: ItemReference[];
    searchQuery: string;
    brandFiltered: boolean;
    loading: boolean;
}) => {
    const iconSize = 20;
    const [itemDetailsOpened, { open: openItemDetails, close: closeItemDetails }] = useDisclosure(false);
    const [confirmOpened, { open: openConfirm, close: closeConfirm }] = useDisclosure(false);
    const [viewingBudget, setViewingBudget] = useState(false);
    const [pendingExit, setPendingExit] = useState<"details" | "budget" | null>(null);
    const dispatch = useAppDispatch();
    const hasBudgetChanges = useAppSelector(selectBudgetEditHasChanges);

    const handleOpenItemDetails = () => {
        setViewingBudget(false);
        dispatch(setOriginalBudget(null));
        openItemDetails();
    };

    const closeDetails = () => {
        closeConfirm();
        setPendingExit(null);
        setViewingBudget(false);
        dispatch(setOriginalBudget(null));
        closeItemDetails();
    };

    const closeBudgetAfterSave = () => {
        closeDetails();
    };

    const requestCloseDetails = () => {
        if (viewingBudget && hasBudgetChanges) {
            setPendingExit("details");
            openConfirm();
            return;
        }

        closeDetails();
    };

    const requestBackToDetails = () => {
        if (hasBudgetChanges) {
            setPendingExit("budget");
            openConfirm();
            return;
        }

        setViewingBudget(false);
        dispatch(setOriginalBudget(null));
    };

    const continueEditing = () => {
        closeConfirm();
        setPendingExit(null);
    };

    const discardBudgetChanges = () => {
        closeConfirm();
        if (pendingExit === "details") {
            closeDetails();
            return;
        }

        if (pendingExit === "budget") {
            setViewingBudget(false);
            dispatch(setOriginalBudget(null));
        }
        setPendingExit(null);
    };

    return (
        <>
            <Paper withBorder radius="lg" w={'100%'} h={'100%'} className={classes.items}>
                <MenuItem>
                    {(handlers) => (
                        <MantineTable.ScrollContainer
                            minWidth={1268}
                            w={'100%'}
                            h={'100%'}
                            onContextMenu={handlers.onContextMenu}
                        >
                            <MantineTable
                                layout="fixed"
                                highlightOnHover={!loading}
                                stickyHeader
                                w={'100%'}
                                h={'100%'}
                                aria-busy={loading}
                            >
                                <MantineTable.Thead h="3.5rem">
                                    <MantineTable.Tr>
                                        <MantineTable.Th w={48}><VisuallyHidden /></MantineTable.Th>
                                        <MantineTable.Th w={300}><Group gap="xs" wrap="nowrap"><IconFileText size={iconSize} />Descrição</Group></MantineTable.Th>
                                        <MantineTable.Th w={150}><Group gap="xs" wrap="nowrap"><IconBarcode size={iconSize} />Código interno</Group></MantineTable.Th>
                                        <MantineTable.Th w={200}><Group gap="xs" wrap="nowrap"><IconHash size={iconSize} />Código do fabricante</Group></MantineTable.Th>
                                        <MantineTable.Th w={170}><Group gap="xs" wrap="nowrap"><IconBuildingStore size={iconSize} />Marca</Group></MantineTable.Th>
                                        <MantineTable.Th w={200}><Group gap="xs" wrap="nowrap"><IconCalendarPlus size={iconSize} />Criado em</Group></MantineTable.Th>
                                        <MantineTable.Th w={200}><Group gap="xs" wrap="nowrap"><IconClockEdit size={iconSize} />Atualizado em</Group></MantineTable.Th>
                                    </MantineTable.Tr>
                                </MantineTable.Thead>
                                <MantineTable.Tbody>
                                    {loading ? (
                                        Array.from({ length: 8 }, (_, index) => (
                                            <MantineTable.Tr key={`skeleton-${index}`} aria-hidden="true" h="4rem">
                                                <MantineTable.Td align="center">
                                                    <Skeleton circle height={24} />
                                                </MantineTable.Td>
                                                <MantineTable.Td><Skeleton height={14} width="85%" /></MantineTable.Td>
                                                <MantineTable.Td><Skeleton height={14} width="70%" /></MantineTable.Td>
                                                <MantineTable.Td><Skeleton height={14} width="75%" /></MantineTable.Td>
                                                <MantineTable.Td><Skeleton height={14} width="70%" /></MantineTable.Td>
                                                <MantineTable.Td><Skeleton height={14} width="80%" /></MantineTable.Td>
                                                <MantineTable.Td><Skeleton height={14} width="80%" /></MantineTable.Td>
                                            </MantineTable.Tr>
                                        ))
                                    ) : items.length > 0 ? (
                                        <Rows references={items} openItemDetails={handleOpenItemDetails} />
                                    ) : (
                                        <MantineTable.Tr>
                                            <MantineTable.Td colSpan={7}>
                                                <Center py="xl">
                                                    <Stack align="center" gap="xs">
                                                        <IconSearch
                                                            size={40}
                                                            stroke={1.5}
                                                            color="var(--mantine-color-dimmed)"
                                                        />
                                                        <Text c="dimmed" ta="center">
                                                            {searchQuery || brandFiltered
                                                                ? searchQuery && brandFiltered
                                                                    ? `Nenhum item encontrado para “${searchQuery}” com a marca selecionada.`
                                                                    : searchQuery
                                                                        ? `Nenhum item encontrado para “${searchQuery}”.`
                                                                        : "Nenhum item encontrado para a marca selecionada."
                                                                : "Nenhum item cadastrado ainda."}
                                                        </Text>
                                                    </Stack>
                                                </Center>
                                            </MantineTable.Td>
                                        </MantineTable.Tr>
                                    )}
                                </MantineTable.Tbody>
                            </MantineTable>
                        </MantineTable.ScrollContainer>
                    )}
                </MenuItem>
            </Paper>

            {/* modal que da informações detalhadas sobre o item*/}
            <Modal
                size='100%'
                opened={itemDetailsOpened}
                onClose={requestCloseDetails}
                // title="Detalhes do item"
                withCloseButton={false}
                classNames={viewingBudget
                    ? {
                        content: budgetFormClasses.modalContent,
                        body: budgetFormClasses.modalBody,
                    }
                    : undefined}
            >
                <>
                    <Modal
                        withCloseButton={false}
                        opened={confirmOpened}
                        onClose={continueEditing}
                        title={pendingExit === "budget"
                            ? "Deseja sair da edição sem salvar?"
                            : "Deseja fechar o orçamento sem salvar?"}
                    >
                        <Group>
                            <Button color="teal" onClick={continueEditing}>
                                Não, continuar editando
                            </Button>
                            <Button color="red" onClick={discardBudgetChanges}>
                                Sim, sair sem salvar
                            </Button>
                        </Group>
                    </Modal>
                    <ItemDetails
                        viewingBudget={viewingBudget}
                        onViewBudget={() => setViewingBudget(true)}
                        onRequestBack={requestBackToDetails}
                        closeBudget={closeBudgetAfterSave}
                    />
                </>
            </Modal>
        </>
    )
}

export default Table;