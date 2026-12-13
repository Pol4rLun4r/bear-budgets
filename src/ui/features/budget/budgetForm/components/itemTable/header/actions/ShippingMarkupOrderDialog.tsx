import { Button, Modal, Stack, Switch, Text } from "@mantine/core"
import { IconArrowsLeftRight } from "@tabler/icons-react"
import { useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import type { BudgetFormScope } from "../../../../store/@rootReducer"
import {
    changeItemShippingMarkupOrder,
    matchesItemTagTarget,
    type ItemTagTarget,
} from "../../../../store/itemTable.slice"
import ItemTagTargetSelect from "./ItemTagTargetSelect"

interface ShippingMarkupOrderDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const ShippingMarkupOrderDialog = ({
    scope,
    opened,
    onClose,
}: ShippingMarkupOrderDialogProps) => {
    const [target, setTarget] = useState<ItemTagTarget>("all")
    const [purchaseShippingBeforeMarkup, setPurchaseShippingBeforeMarkup] = useState(false)
    const [customerShippingBeforeMarkup, setCustomerShippingBeforeMarkup] = useState(false)
    const dispatch = useAppDispatch()
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const eligibleItemCount = items.filter((item) =>
        matchesItemTagTarget(item, target)
        && (
            (item.item_values.purchase_shipping ?? 0) > 0
            || (item.item_values.customer_shipping ?? 0) > 0
        ),
    ).length

    const handleApply = () => {
        if (eligibleItemCount === 0) return

        dispatch(changeItemShippingMarkupOrder({
            scope,
            target,
            purchaseShippingBeforeMarkup,
            customerShippingBeforeMarkup,
        }))
        onClose()
    }

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Alterar modo do frete em massa"
            size="sm"
        >
            <Stack>
                <Text size="sm" c="dimmed">
                    Defina se cada tipo de frete será somado à base da margem após os impostos
                    ou depois da margem. A alteração afeta apenas itens que já possuem o
                    respectivo frete.
                </Text>
                <Switch
                    label="Frete de compra antes da margem"
                    description={purchaseShippingBeforeMarkup
                        ? "Será incluído na base usada para calcular a margem."
                        : "Será somado depois da margem."}
                    checked={purchaseShippingBeforeMarkup}
                    onChange={(event) =>
                        setPurchaseShippingBeforeMarkup(event.currentTarget.checked)
                    }
                />
                <Switch
                    label="Frete de envio antes da margem"
                    description={customerShippingBeforeMarkup
                        ? "Será incluído na base usada para calcular a margem."
                        : "Será somado depois da margem."}
                    checked={customerShippingBeforeMarkup}
                    onChange={(event) =>
                        setCustomerShippingBeforeMarkup(event.currentTarget.checked)
                    }
                />
                <ItemTagTargetSelect
                    label="Alterar em"
                    value={target}
                    onChange={setTarget}
                />
                <Text size="sm" c={eligibleItemCount === 0 ? "red" : "dimmed"}>
                    {eligibleItemCount === 0
                        ? "Nenhum item com frete corresponde a esta opção."
                        : `A configuração será atualizada nos fretes existentes de ${eligibleItemCount} ${eligibleItemCount === 1 ? "item" : "itens"}.`}
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    leftSection={<IconArrowsLeftRight size={18} />}
                    disabled={eligibleItemCount === 0}
                    onClick={handleApply}
                >
                    Aplicar modo do frete
                </Button>
            </Stack>
        </Modal>
    )
}

export default ShippingMarkupOrderDialog
