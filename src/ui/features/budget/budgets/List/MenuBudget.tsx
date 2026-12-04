import { useState } from "react";

// mantine
import { useDisclosure } from "@mantine/hooks";
import { ActionIcon, Button, Group, Loader, Menu, Modal, Text } from "@mantine/core";
import type { ReactElement } from "react";
import { notifications } from "@mantine/notifications";

// icons
import { IconCopyPlus, IconEyeSpark, IconTrash } from "@tabler/icons-react";
import services from '../../../../services/index';

// redux
import { useAppDispatch } from "@/app/reduxHooks";
import { setOriginalBudget } from "../../budgetForm/store/originalBudgetSlice";
import { setItemTable } from "../../budgetForm/store/itemTable.slice";
import { setQuotation } from "../../budgetForm/store/quotationInfo.slice";
import {
    useDeleteQuotationMutation,
    useDuplicateQuotationMutation,
} from "../../budgetForm/store/quotation.api";

// types para o menu de contexto
interface ContextMenuTargetHandlers {
    onContextMenu: React.MouseEventHandler<HTMLElement>; // função para lidar com o evento de clique com o botão direito do mouse
}

type seeBudgetType = (quotationId: Quotation['id']) => ReactElement;

interface MenuBudgetType {
    open: () => void; // função para abrir o modal
    children: (
        handlers: ContextMenuTargetHandlers,
        seeBudget: seeBudgetType,
        openBudget: (quotationId: Quotation['id']) => void,
    ) => React.ReactElement
}

const MenuBudget = ({ open, children }: MenuBudgetType) => {
    const dispatch = useAppDispatch();
    const [duplicateQuotation, { isLoading: isDuplicating }] = useDuplicateQuotationMutation();
    const [deleteQuotation, { isLoading: isDeleting }] = useDeleteQuotationMutation();
    const [duplicateOpened, { open: openDuplicate, close: closeDuplicate }] = useDisclosure(false);
    const [deleteOpened, { open: openDelete, close: closeDelete }] = useDisclosure(false);

    // estado para armazenar o id da cotação ativa (selecionada) ao menu de contexto
    const [loadingQuotationIds, setLoadingQuotationIds] = useState<Set<Quotation['id']>>(new Set());
    const [selectedQuotationId, setSelectedQuotationId] = useState<Quotation['id']>();

    // função para obter o id do orçamento a partir do alvo do evento (target)
    const getQuotationIdFromTarget = (target: EventTarget | null) => {
        const row = target instanceof Element ? target.closest<HTMLElement>("[data-budget-id]") : null; // procura o elemento mais próximo com o atributo data-budget-id
        const quotationId = row?.dataset.budgetId; // obtém o valor do atributo data-budget-id
        return quotationId === undefined ? undefined : Number(quotationId); // retorna o id do orçamento
    }

    // função para lidar com o evento de clique com o botão direito do mouse
    const handleContextMenu: React.MouseEventHandler<HTMLElement> = (event) => {
        const quotationId = getQuotationIdFromTarget(event.target);
        if (quotationId === undefined) {
            event.preventDefault();
            return;
        }

        setSelectedQuotationId(quotationId);
    }

    const loadQuotationData = (quotation: QuotationFull) => {
        const items = quotation.items.map((item) => ({
            ...item,
            temp_id: "",
            toggleStMode: false,
            is_highlight: false,
        }));

        dispatch(setItemTable({
            scope: 'budget_form_edit',
            data: items
        }));

        dispatch(setQuotation({
            scope: 'budget_form_edit',
            data: quotation.quotation
        }));

        dispatch(setOriginalBudget({
            quotation: quotation.quotation,
            items,
        }));
    }

    // função para buscar os dados do orçamento e atualizar o estado do redux
    const handleSeeData = async (quotationId: Quotation['id']) => {
        open();
        setLoadingQuotationIds((current) => new Set(current).add(quotationId)); // adiciona o id do orçamento ao set de loading
        dispatch(setOriginalBudget(null));

        try {
            const result = await services.quotation.getFull(quotationId);

            if (!result.success || !result.data) return;

            loadQuotationData(result.data);

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.';

            notifications.show({
                title: 'Algo deu errado!',
                message: errorMessage,
                color: 'pink',
                position: 'bottom-right'
            })
        } finally {
            setLoadingQuotationIds((current) => {
                const next = new Set(current);
                next.delete(quotationId);
                return next;
            });
        }
    }

    const handleDuplicate = async () => {
        if (selectedQuotationId === undefined) return;

        const notificationId = `duplicate-quotation-${selectedQuotationId}`;
        notifications.show({
            id: notificationId,
            title: 'Duplicando orçamento',
            message: 'Aguarde enquanto a cópia é criada.',
            loading: true,
            autoClose: false,
            allowClose: false,
            position: 'bottom-right'
        });

        try {
            const quotation = await duplicateQuotation(selectedQuotationId).unwrap();
            if (!quotation) throw new Error("O orçamento duplicado não foi retornado.");

            open();
            dispatch(setOriginalBudget(null));
            loadQuotationData(quotation);

            notifications.update({
                id: notificationId,
                loading: false,
                color: 'green',
                title: 'Orçamento duplicado',
                message: `Foi criada uma cópia como orçamento ${String(quotation.quotation.id).padStart(6, "0")}.`,
                autoClose: 4000,
                allowClose: true,
                position: 'bottom-right'
            });
            closeDuplicate();
            setSelectedQuotationId(undefined);
        } catch (error) {
            const errorMessage = typeof error === "object" && error !== null && "error" in error
                && typeof error.error === "string"
                ? error.error
                : error instanceof Error
                    ? error.message
                    : 'Ocorreu um erro desconhecido.';

            notifications.update({
                id: notificationId,
                loading: false,
                color: 'pink',
                title: 'Não foi possível duplicar o orçamento',
                message: errorMessage,
                autoClose: 6000,
                allowClose: true,
                position: 'bottom-right'
            });
        }
    }

    const handleDelete = async () => {
        if (selectedQuotationId === undefined) return;

        const quotationId = selectedQuotationId;
        const notificationId = `delete-quotation-${quotationId}`;
        notifications.show({
            id: notificationId,
            title: "Excluindo orçamento",
            message: "Aguarde enquanto o orçamento é removido.",
            loading: true,
            autoClose: false,
            allowClose: false,
            position: "bottom-right",
        });

        try {
            const deleted = await deleteQuotation(quotationId).unwrap();
            if (!deleted) throw new Error("O orçamento não foi excluído.");

            notifications.update({
                id: notificationId,
                loading: false,
                color: "green",
                title: "Orçamento excluído",
                message: `O orçamento ${String(quotationId).padStart(6, "0")} foi removido.`,
                autoClose: 4000,
                allowClose: true,
                position: "bottom-right",
            });
            closeDelete();
            setSelectedQuotationId(undefined);
        } catch (error) {
            const errorMessage = typeof error === "object" && error !== null && "error" in error
                && typeof error.error === "string"
                ? error.error
                : error instanceof Error
                    ? error.message
                    : "Ocorreu um erro desconhecido.";

            notifications.update({
                id: notificationId,
                loading: false,
                color: "pink",
                title: "Não foi possível excluir o orçamento",
                message: errorMessage,
                autoClose: 6000,
                allowClose: true,
                position: "bottom-right",
            });
        }
    }

    // função para renderizar o botão de ver orçamento
    const seeBudget: seeBudgetType = (quotationId) => (
        <ActionIcon
            aria-label={`Abrir orçamento ${String(quotationId).padStart(6, "0")}`}
            onClick={(event) => {
                event.stopPropagation();
                handleSeeData(quotationId);
            }}
            variant="transparent"
        >
            {loadingQuotationIds.has(quotationId) ? <Loader size={16} /> : <IconEyeSpark />}
        </ActionIcon>
    );

    // itens do menu de contexto
    const menuItems = (
        <>
            <Menu.Item
                leftSection={<IconCopyPlus size={14} />}
                disabled={
                    selectedQuotationId === undefined
                    || isDuplicating
                    || isDeleting
                    || loadingQuotationIds.has(selectedQuotationId)
                }
                onClick={openDuplicate}
            >
                Duplicar Orçamento
            </Menu.Item>
            <Menu.Item
                color="red"
                leftSection={<IconTrash size={14} />}
                disabled={
                    selectedQuotationId === undefined
                    || isDuplicating
                    || isDeleting
                    || loadingQuotationIds.has(selectedQuotationId)
                }
                onClick={openDelete}
            >
                Deletar Orçamento
            </Menu.Item>
        </>
    );

    return (
        <>
            <Menu shadow="md" withArrow offset={-1}>
                <Menu.ContextMenu>
                    {/* passa os handlers e as funções de abertura aos filhos */}
                    {children({ onContextMenu: handleContextMenu }, seeBudget, handleSeeData)}
                </Menu.ContextMenu>

                <Menu.Dropdown>{menuItems}</Menu.Dropdown>
            </Menu>

            <Modal
                opened={duplicateOpened}
                onClose={closeDuplicate}
                title="Deseja realmente duplicar este orçamento?"
            >
                <Text>
                    Orçamento {selectedQuotationId === undefined
                        ? ""
                        : String(selectedQuotationId).padStart(6, "0")}
                </Text>
                <Text c="dimmed" size="sm" mt="xs">
                    Os dados e itens deste orçamento serão copiados para um novo orçamento.
                </Text>
                <Group justify="flex-end" mt="lg">
                    <Button variant="default" disabled={isDuplicating} onClick={closeDuplicate}>
                        Cancelar
                    </Button>
                    <Button
                        loading={isDuplicating}
                        disabled={selectedQuotationId === undefined}
                        onClick={handleDuplicate}
                    >
                        Duplicar orçamento
                    </Button>
                </Group>
            </Modal>

            <Modal
                opened={deleteOpened}
                onClose={closeDelete}
                title="Deseja realmente excluir este orçamento?"
            >
                <Text>
                    Orçamento {selectedQuotationId === undefined
                        ? ""
                        : String(selectedQuotationId).padStart(6, "0")}
                </Text>
                <Text c="dimmed" size="sm" mt="xs">
                    Os valores dos itens exclusivos deste orçamento serão apagados. As referências
                    dos itens e seus links serão mantidos.
                </Text>
                <Group justify="flex-end" mt="lg">
                    <Button variant="default" disabled={isDeleting} onClick={closeDelete}>
                        Cancelar
                    </Button>
                    <Button
                        color="red"
                        loading={isDeleting}
                        disabled={selectedQuotationId === undefined}
                        onClick={handleDelete}
                    >
                        Excluir orçamento
                    </Button>
                </Group>
            </Modal>
        </>
    )
}

export default MenuBudget