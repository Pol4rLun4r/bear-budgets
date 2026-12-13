import { Button, Divider, Modal, Select, Stack, Switch, Text } from "@mantine/core"
import { IconEraser, IconTruck } from "@tabler/icons-react"
import { useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import CurrencyInput from "@/shared/inputs/CurrencyInput"

import type { BudgetFormScope } from "../../../../store/@rootReducer"
import {
    clearItemShipping,
    diluteItemShipping,
    getItemFreightDistributionBase,
    matchesItemTagTarget,
    type ItemShippingField,
    type ItemTagTarget,
} from "../../../../store/itemTable.slice"
import ItemTagTargetSelect from "./ItemTagTargetSelect"
import { brl, isItemShippingField, itemShippingFieldLabels } from "./actionUtils"

interface FreightDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const FreightDialog = ({ scope, opened, onClose }: FreightDialogProps) => {
    const [freightAmount, setFreightAmount] = useState<number>()
    const [freightField, setFreightField] = useState<ItemShippingField>("purchase_shipping")
    const [freightTarget, setFreightTarget] = useState<ItemTagTarget>("all")
    const [beforeMarkup, setBeforeMarkup] = useState(false)
    const dispatch = useAppDispatch()
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const selectedItems = items.filter((item) => matchesItemTagTarget(item, freightTarget))
    const selectedItemCount = selectedItems.length
    const selectedFinalTotal = selectedItems.reduce(
        (sum, item) => sum + Math.max(0, getItemFreightDistributionBase(item)),
        0,
    )

    const handleDiluteFreight = () => {
        if (freightAmount === undefined || selectedItemCount === 0) return

        dispatch(diluteItemShipping({
            scope,
            amount: freightAmount,
            target: freightTarget,
            field: freightField,
            beforeMarkup,
        }))
        setFreightAmount(undefined)
        onClose()
    }

    const handleClearFreight = () => {
        if (selectedItemCount === 0) return

        dispatch(clearItemShipping({
            scope,
            target: freightTarget,
            field: freightField,
        }))
        setFreightAmount(undefined)
        onClose()
    }

    return (
        <Modal opened={opened} onClose={onClose} title="Diluir frete nos itens" size="sm">
            <Stack>
                <Text size="sm" c="dimmed">
                    Informe o frete total e escolha se ele será distribuído como frete de compra
                    ou como frete de envio cobrado do cliente. A divisão será proporcional ao
                    valor final de cada item, considerando impostos, margem, valores extras e os
                    fretes atuais. O valor escolhido será substituído nos itens selecionados.
                </Text>
                <CurrencyInput
                    value={freightAmount}
                    onValueChange={setFreightAmount}
                    label={`Valor total do ${itemShippingFieldLabels[freightField]}`}
                    placeholder="R$ 0,00"
                    withAsterisk
                />
                <Select
                    label="Tipo de frete a diluir"
                    value={freightField}
                    onChange={(value) => {
                        if (isItemShippingField(value)) setFreightField(value)
                    }}
                    data={[
                        { value: "purchase_shipping", label: "Frete de compra" },
                        { value: "customer_shipping", label: "Frete de envio (cobrado do cliente)" },
                    ]}
                    allowDeselect={false}
                />
                <Switch
                    label="Somar o frete antes da margem"
                    description={beforeMarkup
                        ? "O frete será somado após os impostos e incluído na base da margem."
                        : "O frete será somado depois da margem."}
                    checked={beforeMarkup}
                    onChange={(event) => setBeforeMarkup(event.currentTarget.checked)}
                />
                <ItemTagTargetSelect
                    label="Diluir para"
                    value={freightTarget}
                    onChange={setFreightTarget}
                />
                <Text
                    size="sm"
                    c={selectedItemCount === 0 || selectedFinalTotal <= 0 ? "red" : "dimmed"}
                >
                    {selectedItemCount === 0
                        ? "Nenhum item corresponde a esta opção."
                        : selectedFinalTotal <= 0
                            ? "Os itens selecionados precisam ter valor final maior que zero."
                            : `${selectedItemCount} ${selectedItemCount === 1 ? "item selecionado" : "itens selecionados"} · valor final considerado: ${brl.format(selectedFinalTotal)}.`}
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    leftSection={<IconTruck size={18} />}
                    disabled={
                        freightAmount === undefined
                        || !Number.isFinite(freightAmount)
                        || freightAmount <= 0
                        || selectedFinalTotal <= 0
                    }
                    onClick={handleDiluteFreight}
                >
                    Distribuir e substituir {itemShippingFieldLabels[freightField]}
                </Button>
                <Divider />
                <Text size="sm" c="dimmed">
                    Remove o {itemShippingFieldLabels[freightField]} dos itens definidos na opção acima.
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    color="red"
                    leftSection={<IconEraser size={18} />}
                    disabled={selectedItemCount === 0}
                    onClick={handleClearFreight}
                >
                    Zerar {itemShippingFieldLabels[freightField]}
                </Button>
            </Stack>
        </Modal>
    )
}

export default FreightDialog
