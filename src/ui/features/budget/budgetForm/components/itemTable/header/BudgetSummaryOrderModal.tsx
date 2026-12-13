import { useRef, useState } from "react";

import { ActionIcon, Button, Divider, Group, Modal, Paper, Stack, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { DragDropProvider } from "@dnd-kit/react";
import { useSortable } from "@dnd-kit/react/sortable";
import { IconGripVertical, IconRestore } from "@tabler/icons-react";

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { updateSettings } from "@/features/settings/store/settings.slice";
import { DEFAULT_BUDGET_SUMMARY_ORDER } from "../../../../../../../utils/budgetSummaryCards";

import BudgetSummaryCard from "./BudgetSummaryCard";
import { selectBudgetSummary } from "../../../store/budgetForm.selectors";
import { createBudgetSummaryCards, type BudgetSummaryCardData } from "./budgetSummaryCards";
import classes from "./BudgetSummaryOrderModal.module.css";

interface SortableSummaryCardProps {
    card: BudgetSummaryCardData;
    index: number;
}

const SortableSummaryCard = ({ card, index }: SortableSummaryCardProps) => {
    const handleRef = useRef<HTMLButtonElement>(null);
    const { ref, isDragging } = useSortable({
        id: card.id,
        index,
        handle: handleRef,
    });

    return (
        <Paper
            ref={ref}
            className={`${classes.cardRow} ${isDragging ? classes.cardRowDragging : ""}`}
            withBorder
            radius="lg"
            p="xs"
        >
            <ActionIcon
                ref={handleRef}
                variant="subtle"
                color="gray"
                aria-label={`Arrastar ${card.label} para reordenar`}
                title="Arrastar para reordenar"
            >
                <IconGripVertical size={18} />
            </ActionIcon>
            <div className={classes.cardPreview}>
                <BudgetSummaryCard card={card} copyable={false} />
            </div>
        </Paper>
    );
};

interface BudgetSummaryOrderModalProps {
    opened: boolean;
    onClose: () => void;
}

const BudgetSummaryOrderModal = ({
    opened,
    onClose,
}: BudgetSummaryOrderModalProps) => {
    const dispatch = useAppDispatch();
    const summaryValues = useAppSelector((state) =>
        selectBudgetSummary(state, "budget_form_create"),
    );
    const cards = createBudgetSummaryCards(summaryValues);
    const savedOrder = useAppSelector(
        (state) => state.settings.value?.interface.budgetSummaryOrder
            ?? DEFAULT_BUDGET_SUMMARY_ORDER,
    );
    const pendingSettingsWrites = useAppSelector((state) => state.settings.pendingWrites);
    const [order, setOrder] = useState<BudgetSummaryCardId[]>(savedOrder);

    const orderedCards = order
        .map((id) => cards.find((card) => card.id === id))
        .filter((card): card is BudgetSummaryCardData => card !== undefined);
    const hasChanges = order.some((id, index) => id !== savedOrder[index]);

    const handleDragEnd: React.ComponentProps<typeof DragDropProvider>["onDragEnd"] = (event) => {
        if (event.canceled) return;

        const { source } = event.operation;
        if (!source) return;

        // @ts-expect-error sortable source indexes are missing from the event type.
        const oldIndex = source.initialIndex;
        // @ts-expect-error sortable source indexes are missing from the event type.
        const newIndex = source.index;

        if (
            typeof oldIndex !== "number"
            || typeof newIndex !== "number"
            || oldIndex === newIndex
            || oldIndex < 0
            || oldIndex >= order.length
            || newIndex < 0
            || newIndex >= order.length
        ) return;

        setOrder((currentOrder) => {
            const nextOrder = [...currentOrder];
            const [movedCard] = nextOrder.splice(oldIndex, 1);
            if (!movedCard) return currentOrder;
            nextOrder.splice(newIndex, 0, movedCard);
            return nextOrder;
        });
    };

    const saveOrder = async () => {
        try {
            await dispatch(updateSettings({
                interface: { budgetSummaryOrder: order },
            })).unwrap();
            onClose();
        } catch (error) {
            notifications.show({
                title: "Não foi possível salvar a ordem dos cards",
                message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
                color: "red",
                position: "bottom-right",
            });
        }
    };

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Ordem dos cards do orçamento"
            centered
            size="lg"
            closeButtonProps={{
                "aria-label": "Fechar ordem dos cards",
                disabled: pendingSettingsWrites > 0,
            }}
            closeOnEscape={pendingSettingsWrites === 0}
            closeOnClickOutside={pendingSettingsWrites === 0}
        >
            <Stack gap="sm">
                <Text size="sm" c="dimmed">
                    Arraste os cards para definir a ordem em que aparecem no carrossel do orçamento.
                </Text>
                <DragDropProvider onDragEnd={handleDragEnd}>
                    <Stack className={classes.cardList} gap="xs">
                        {orderedCards.map((card, index) => (
                            <SortableSummaryCard key={card.id} card={card} index={index} />
                        ))}
                    </Stack>
                </DragDropProvider>
                <Divider />
                <Group justify="space-between">
                    <Button
                        variant="default"
                        leftSection={<IconRestore size={16} />}
                        disabled={
                            pendingSettingsWrites > 0
                            || order.every((id, index) => id === DEFAULT_BUDGET_SUMMARY_ORDER[index])
                        }
                        onClick={() => setOrder([...DEFAULT_BUDGET_SUMMARY_ORDER])}
                    >
                        Restaurar padrão
                    </Button>
                    <Button
                        disabled={pendingSettingsWrites > 0 || !hasChanges}
                        onClick={() => void saveOrder()}
                    >
                        Salvar ordem
                    </Button>
                </Group>
            </Stack>
        </Modal>
    );
};

export default BudgetSummaryOrderModal;
