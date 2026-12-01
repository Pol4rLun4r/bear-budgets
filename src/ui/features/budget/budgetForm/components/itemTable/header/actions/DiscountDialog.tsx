import { Button, Divider, Group, Modal, Stack, Text } from "@mantine/core"
import { IconCurrencyReal, IconEraser, IconPercentage } from "@tabler/icons-react"
import { useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import DiscountTypeToggle from "@/features/budget/itemForm/components/ItemValues/inputs/DiscountTypeToggle"
import CurrencyInput from "@/shared/inputs/CurrencyInput"

import type { BudgetFormScope } from "../../../../store/@rootReducer"
import {
    applyItemDiscount,
    clearItemDiscount,
    getItemDiscountDistributionBase,
    matchesItemTagTarget,
    type ItemTagTarget,
} from "../../../../store/itemTable.slice"
import ItemTagTargetSelect from "./ItemTagTargetSelect"
import { brl } from "./actionUtils"

interface DiscountDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const DiscountDialog = ({ scope, opened, onClose }: DiscountDialogProps) => {
    const [discountTarget, setDiscountTarget] = useState<ItemTagTarget>("all")
    const [discountAmount, setDiscountAmount] = useState<number>()
    const [discountType, setDiscountType] = useState<ItemDiscountType>("fixed")
    const dispatch = useAppDispatch()
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const selectedDiscountItems = items.filter((item) =>
        matchesItemTagTarget(item, discountTarget),
    )
    const selectedDiscountItemCount = selectedDiscountItems.length
    const selectedDiscountDistributionBase = selectedDiscountItems.reduce(
        (sum, item) => sum + getItemDiscountDistributionBase(item),
        0,
    )
    const discountExceedsSelectedTotal = discountAmount !== undefined
        && discountAmount > Math.round(selectedDiscountDistributionBase * 100) / 100

    const handleApplyDiscount = () => {
        if (discountAmount === undefined || selectedDiscountItemCount === 0) return

        dispatch(applyItemDiscount({
            scope,
            value: discountAmount,
            type: discountType,
            target: discountTarget,
        }))
        setDiscountAmount(undefined)
        onClose()
    }

    const handleClearDiscount = () => {
        if (selectedDiscountItemCount === 0) return

        dispatch(clearItemDiscount({ scope, target: discountTarget }))
        setDiscountAmount(undefined)
        onClose()
    }

    return (
        <Modal opened={opened} onClose={onClose} title="Descontos em massa" size="sm">
            <Stack>
                <Text size="sm" c="dimmed">
                    Em reais, informe o desconto total: ele será distribuído proporcionalmente
                    ao valor de cada item. Em percentual, a mesma porcentagem será aplicada
                    separadamente a cada item.
                </Text>
                <Group align="flex-end" gap="xs" wrap="nowrap">
                    <div style={{ flex: 1, minWidth: 0 }}>
                        <CurrencyInput
                            width="100%"
                            value={discountAmount}
                            onValueChange={setDiscountAmount}
                            label={discountType === "percentage"
                                ? "Desconto percentual por item"
                                : "Desconto total em reais"}
                            placeholder={discountType === "percentage" ? "0%" : "R$ 0,00"}
                            mode={discountType === "percentage" ? "percentage" : "currency"}
                        />
                    </div>
                    <DiscountTypeToggle value={discountType} onChange={setDiscountType} />
                </Group>
                <ItemTagTargetSelect
                    label="Aplicar em"
                    value={discountTarget}
                    onChange={setDiscountTarget}
                />
                <Text
                    size="sm"
                    c={
                        selectedDiscountItemCount === 0
                        || (discountType === "fixed" && selectedDiscountDistributionBase <= 0)
                        || (discountType === "fixed" && discountExceedsSelectedTotal)
                            ? "red"
                            : "dimmed"
                    }
                >
                    {selectedDiscountItemCount === 0
                        ? "Nenhum item corresponde a esta opção."
                        : discountType === "fixed" && selectedDiscountDistributionBase <= 0
                            ? "Os itens selecionados precisam ter valor antes do desconto maior que zero para distribuir um desconto em reais."
                            : discountType === "fixed" && discountExceedsSelectedTotal
                                ? `O desconto total não pode ser maior que o valor dos itens selecionados (${brl.format(selectedDiscountDistributionBase)}).`
                                : `${selectedDiscountItemCount} ${selectedDiscountItemCount === 1 ? "item selecionado" : "itens selecionados"}${discountType === "fixed" ? ` · valor total antes do desconto: ${brl.format(selectedDiscountDistributionBase)}` : ""}.`}
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    color="teal"
                    leftSection={
                        discountType === "percentage"
                            ? <IconPercentage size={18} />
                            : <IconCurrencyReal size={18} />
                    }
                    disabled={
                        discountAmount === undefined
                        || !Number.isFinite(discountAmount)
                        || discountAmount <= 0
                        || selectedDiscountItemCount === 0
                        || (discountType === "fixed" && selectedDiscountDistributionBase <= 0)
                        || (discountType === "fixed" && discountExceedsSelectedTotal)
                    }
                    onClick={handleApplyDiscount}
                >
                    Aplicar desconto
                </Button>
                <Divider />
                <Text size="sm" c="dimmed">
                    Remove o desconto dos itens definidos na opção acima.
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    color="red"
                    leftSection={<IconEraser size={18} />}
                    disabled={selectedDiscountItemCount === 0}
                    onClick={handleClearDiscount}
                >
                    Zerar descontos
                </Button>
            </Stack>
        </Modal>
    )
}

export default DiscountDialog
