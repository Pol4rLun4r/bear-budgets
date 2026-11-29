import { Button, Modal, NumberInput, Paper, SimpleGrid, Stack, Switch, Text } from "@mantine/core"
import { IconCalendar } from "@tabler/icons-react"
import dayjs from "dayjs"
import { useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import BoardingInput from "@/features/budget/itemForm/components/ItemValues/inputs/Boarding/BoardingInput"
import { calendarDaysToBusinessDays } from "@/utils/boardingUtils"
import { getDeliveryTime } from "@/utils/deliveryTime"

import type { BudgetFormScope } from "../../../../store/@rootReducer"
import {
    matchesItemTagTarget,
    updateItemDeliveryEstimate,
    type ItemTagTarget,
} from "../../../../store/itemTable.slice"
import ItemTagTargetSelect from "./ItemTagTargetSelect"

interface DeliveryEstimateDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const DeliveryEstimateDialog = ({
    scope,
    opened,
    onClose,
}: DeliveryEstimateDialogProps) => {
    const [deliveryEstimateTarget, setDeliveryEstimateTarget] = useState<ItemTagTarget>("all")
    const [boardingEnabled, setBoardingEnabled] = useState(false)
    const [deliveryEnabled, setDeliveryEnabled] = useState(false)
    const [boarding, setBoarding] = useState(0)
    const [delivery, setDelivery] = useState<number | string>(0)
    const dispatch = useAppDispatch()
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const defaultBoardingMode = useAppSelector(
        (state) => state.settings.value?.interface.itemForm.itemValues.defaultBoardingMode
            ?? "calendarDays",
    )
    const selectedDeliveryEstimateItemCount = items.filter((item) =>
        matchesItemTagTarget(item, deliveryEstimateTarget),
    ).length
    const previewBaseDate = new Date()
    const { totalCalendarDays, deliveryDate } = getDeliveryTime(
        previewBaseDate,
        boarding,
        typeof delivery === "number" ? delivery : 0,
    )
    const totalBusinessDays = calendarDaysToBusinessDays(previewBaseDate, totalCalendarDays)

    const handleApplyDeliveryEstimate = () => {
        if (
            (!boardingEnabled && !deliveryEnabled)
            || selectedDeliveryEstimateItemCount === 0
        ) return

        dispatch(updateItemDeliveryEstimate({
            scope,
            target: deliveryEstimateTarget,
            ...(boardingEnabled ? { boarding } : {}),
            ...(deliveryEnabled && typeof delivery === "number" ? { delivery } : {}),
        }))
        setBoardingEnabled(false)
        setDeliveryEnabled(false)
        setDeliveryEstimateTarget("all")
        onClose()
    }

    return (
        <Modal opened={opened} onClose={onClose} title="Alterar previsão em massa" size="md">
            <Stack>
                <Text size="sm" c="dimmed">
                    Ative os campos que deseja alterar. Os demais valores dos itens serão mantidos.
                </Text>
                <Stack gap="xs">
                    <Switch
                        label="Alterar embarque"
                        checked={boardingEnabled}
                        onChange={(event) => setBoardingEnabled(event.currentTarget.checked)}
                    />
                    {boardingEnabled && (
                        <BoardingInput
                            baseDate={new Date()}
                            defaultMode={defaultBoardingMode}
                            value={boarding}
                            onChange={setBoarding}
                        />
                    )}
                    <Switch
                        label="Alterar entrega"
                        checked={deliveryEnabled}
                        onChange={(event) => setDeliveryEnabled(event.currentTarget.checked)}
                    />
                    {deliveryEnabled && (
                        <NumberInput
                            w="100%"
                            size="sm"
                            label="Entrega (D/ úteis)"
                            placeholder="dias úteis"
                            radius="lg"
                            min={0}
                            value={delivery}
                            onChange={setDelivery}
                        />
                    )}
                </Stack>
                <Paper withBorder radius="lg" p="sm">
                    <Stack gap="xs">
                        <Text size="sm" fw={600}>Previsão calculada</Text>
                        <SimpleGrid cols={3} spacing="xs">
                            <Stack gap={2}>
                                <Text size="xs" c="dimmed">Dias corridos</Text>
                                <Text size="sm" fw={600}>
                                    {totalCalendarDays} {totalCalendarDays === 1 ? "dia" : "dias"}
                                </Text>
                            </Stack>
                            <Stack gap={2}>
                                <Text size="xs" c="dimmed">Dias úteis</Text>
                                <Text size="sm" fw={600}>
                                    {totalBusinessDays} {totalBusinessDays === 1 ? "dia" : "dias"}
                                </Text>
                            </Stack>
                            <Stack gap={2}>
                                <Text size="xs" c="dimmed">Data prevista</Text>
                                <Text size="sm" fw={600}>
                                    {dayjs(deliveryDate).format("DD/MM/YYYY")}
                                </Text>
                            </Stack>
                        </SimpleGrid>
                    </Stack>
                </Paper>
                <ItemTagTargetSelect
                    label="Alterar em"
                    value={deliveryEstimateTarget}
                    onChange={setDeliveryEstimateTarget}
                />
                <Text
                    size="sm"
                    c={selectedDeliveryEstimateItemCount === 0 ? "red" : "dimmed"}
                >
                    {selectedDeliveryEstimateItemCount === 0
                        ? "Nenhum item corresponde a esta opção."
                        : `${selectedDeliveryEstimateItemCount} ${selectedDeliveryEstimateItemCount === 1 ? "item selecionado" : "itens selecionados"}.`}
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    leftSection={<IconCalendar size={18} />}
                    disabled={
                        (!boardingEnabled && !deliveryEnabled)
                        || (deliveryEnabled && typeof delivery !== "number")
                        || selectedDeliveryEstimateItemCount === 0
                    }
                    onClick={handleApplyDeliveryEstimate}
                >
                    Aplicar previsão
                </Button>
            </Stack>
        </Modal>
    )
}

export default DeliveryEstimateDialog
