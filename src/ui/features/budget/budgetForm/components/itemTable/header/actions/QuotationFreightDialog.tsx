import { Button, Modal, Stack, Switch, Text } from "@mantine/core"
import { notifications } from "@mantine/notifications"
import { IconTruck } from "@tabler/icons-react"
import { useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import type { BudgetFormScope } from "../../../../store/@rootReducer"
import { setQuotationFreight } from "../../../../store/quotationInfo.slice"
import {
    diluteItemShipping,
    getItemFreightDistributionBase,
} from "../../../../store/itemTable.slice"

interface QuotationFreightDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
})

const QuotationFreightDialog = ({
    scope,
    opened,
    onClose,
}: QuotationFreightDialogProps) => {
    const dispatch = useAppDispatch()
    const [beforeMarkup, setBeforeMarkup] = useState(false)
    const quotationFreight = useAppSelector(
        (state) => state.budgetForm.quotationInfo[scope].quotation_freight ?? 0,
    )
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const itemsFinalTotal = items.reduce(
        (sum, item) => sum + getItemFreightDistributionBase(item),
        0,
    )
    const freightCents = Math.round(quotationFreight * 100)
    const hasValidFreight = Number.isFinite(quotationFreight)
        && quotationFreight > 0
        && Number.isSafeInteger(freightCents)
    const canDilute = hasValidFreight
        && items.length > 0
        && Number.isFinite(itemsFinalTotal)
        && itemsFinalTotal > 0

    const handleDiluteFreight = () => {
        if (!canDilute) return

        dispatch(diluteItemShipping({
            scope,
            amount: quotationFreight,
            target: "all",
            field: "customer_shipping",
            beforeMarkup,
        }))
        dispatch(setQuotationFreight({ scope, data: 0 }))
        notifications.show({
            title: "Frete do orçamento diluído",
            message: `O frete de envio dos itens foi substituído e o frete do orçamento foi zerado. O valor distribuído será somado ${beforeMarkup ? "antes" : "depois"} da margem.`,
            position: "bottom-right",
            color: "teal",
        })
        onClose()
    }

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Diluir frete do orçamento nos itens"
            size="sm"
        >
            <Stack>
                <Text size="sm" c="dimmed">
                    O valor de {brl.format(quotationFreight)} será distribuído entre todos os itens,
                    proporcionalmente ao valor final de cada um. A distribuição substituirá o
                    frete de envio cobrado do cliente nos itens e zerará o campo Frete do orçamento.
                </Text>
                <Switch
                    label="Somar o frete antes da margem"
                    description={beforeMarkup
                        ? "O frete será somado após os impostos e incluído na base da margem."
                        : "O frete será somado depois da margem."}
                    checked={beforeMarkup}
                    onChange={(event) => setBeforeMarkup(event.currentTarget.checked)}
                />
                <Text
                    size="sm"
                    c={!items.length || itemsFinalTotal <= 0 ? "red" : "dimmed"}
                >
                    {!items.length
                        ? "Adicione itens ao orçamento antes de diluir o frete."
                        : itemsFinalTotal <= 0
                            ? "Os itens precisam ter valor final maior que zero."
                            : `${items.length} ${items.length === 1 ? "item" : "itens"} · valor final considerado: ${brl.format(itemsFinalTotal)}.`}
                </Text>
                {!hasValidFreight && (
                    <Text size="sm" c="red">
                        Informe um frete do orçamento maior que zero e dentro do limite permitido.
                    </Text>
                )}
                <Button
                    radius="lg"
                    variant="light"
                    leftSection={<IconTruck size={18} />}
                    disabled={!canDilute}
                    onClick={handleDiluteFreight}
                >
                    Distribuir e substituir frete de envio
                </Button>
            </Stack>
        </Modal>
    )
}

export default QuotationFreightDialog
