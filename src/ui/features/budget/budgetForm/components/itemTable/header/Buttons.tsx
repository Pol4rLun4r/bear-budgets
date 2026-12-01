import { Button, Group, Stack, Tooltip } from "@mantine/core"
import { useDisclosure } from "@mantine/hooks"
import { IconPlus } from "@tabler/icons-react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import ItemFormModal from "@/features/budget/itemForm/@ItemFormModal"
import { applyDefaultItemValues } from "@/features/budget/itemForm/store/itemForm.slice"
import CurrencyInput from "@/shared/inputs/CurrencyInput"

import type { BudgetFormScope } from "../../../store/@rootReducer"
import { setQuotationFreight } from "../../../store/quotationInfo.slice"
import { resetItemTags } from "../../../store/itemTable.slice"

import BulkItemActionsMenu from "./actions/BulkItemActionsMenu"
import BudgetActionsMenu from "./actions/BudgetActionsMenu"
import DeleteItemsDialog from "./actions/DeleteItemsDialog"
import DeliveryEstimateDialog from "./actions/DeliveryEstimateDialog"
import DiscountDialog from "./actions/DiscountDialog"
import FreightDialog from "./actions/FreightDialog"
import ImportItemsDialog from "./actions/ImportItemsDialog"
import ItemBrandDialog from "./actions/ItemBrandDialog"
import MarkupDialog from "./actions/MarkupDialog"
import QuotationFreightDialog from "./actions/QuotationFreightDialog"

interface ButtonsProps {
    scope: BudgetFormScope;
    tagEditingEnabled: boolean;
    onTagEditingChange: (enabled: boolean) => void;
}

const Buttons = ({ scope, tagEditingEnabled, onTagEditingChange }: ButtonsProps) => {
    const [itemOpened, { open: itemOpen, close: itemClose }] = useDisclosure(false)
    const [importOpened, { open: importOpen, close: importClose }] = useDisclosure(false)
    const [deleteOpened, { open: deleteOpen, close: deleteClose }] = useDisclosure(false)
    const [itemBrandOpened, { open: itemBrandOpen, close: itemBrandClose }] = useDisclosure(false)
    const [freightOpened, { open: freightOpen, close: freightClose }] = useDisclosure(false)
    const [quotationFreightOpened, { open: quotationFreightOpen, close: quotationFreightClose }] =
        useDisclosure(false)
    const [markupOpened, { open: markupOpen, close: markupClose }] = useDisclosure(false)
    const [discountOpened, { open: discountOpen, close: discountClose }] = useDisclosure(false)
    const [deliveryEstimateOpened, { open: deliveryEstimateOpen, close: deliveryEstimateClose }] =
        useDisclosure(false)
    const dispatch = useAppDispatch()
    const defaultItemValues = useAppSelector(
        (state) => state.settings.value?.interface.itemForm.itemValues,
    )
    const quotationFreight = useAppSelector(
        (state) => state.budgetForm.quotationInfo[scope].quotation_freight ?? 0,
    )
    const itemFormScope = scope === "budget_form_create"
        ? "item_form_add"
        : "item_form_add_budget_edit"

    const handleOpenItem = () => {
        if (defaultItemValues) {
            dispatch(applyDefaultItemValues({
                scope: itemFormScope,
                markup: defaultItemValues.defaultMarkup,
                boarding: defaultItemValues.defaultBoarding,
                delivery: defaultItemValues.defaultDelivery,
            }))
        }

        itemOpen()
    }

    return (
        <>
            <Stack gap="xs" align="flex-end">
                <CurrencyInput
                    value={quotationFreight}
                    onValueChange={(value) => dispatch(setQuotationFreight({
                        scope,
                        data: value ?? 0,
                    }))}
                    label="Frete do orçamento"
                    placeholder="R$ 0,00"
                    width={240}
                />
                <Group>
                    <BudgetActionsMenu
                        tagEditingEnabled={tagEditingEnabled}
                        onTagEditingChange={onTagEditingChange}
                        onClearTags={() => dispatch(resetItemTags(scope))}
                        onImportItems={importOpen}
                        onDeleteItems={deleteOpen}
                    />
                    <BulkItemActionsMenu
                        onAssignBrand={itemBrandOpen}
                        onDiluteFreight={freightOpen}
                        onDiluteQuotationFreight={quotationFreightOpen}
                        onApplyDiscount={discountOpen}
                        onChangeMarkup={markupOpen}
                        onChangeDeliveryEstimate={deliveryEstimateOpen}
                    />
                    <Tooltip label="Adicionar Item">
                        <Button
                            leftSection={<IconPlus size={20} />}
                            radius="lg"
                            variant="light"
                            onClick={handleOpenItem}
                        >
                            Item
                        </Button>
                    </Tooltip>
                </Group>
            </Stack>

            <DeleteItemsDialog
                scope={scope}
                opened={deleteOpened}
                onClose={deleteClose}
            />
            <ItemBrandDialog
                scope={scope}
                opened={itemBrandOpened}
                onClose={itemBrandClose}
            />
            <FreightDialog scope={scope} opened={freightOpened} onClose={freightClose} />
            <QuotationFreightDialog
                scope={scope}
                opened={quotationFreightOpened}
                onClose={quotationFreightClose}
            />
            <MarkupDialog scope={scope} opened={markupOpened} onClose={markupClose} />
            <DiscountDialog scope={scope} opened={discountOpened} onClose={discountClose} />
            <DeliveryEstimateDialog
                scope={scope}
                opened={deliveryEstimateOpened}
                onClose={deliveryEstimateClose}
            />
            <ImportItemsDialog
                scope={scope}
                opened={importOpened}
                onClose={importClose}
            />

            <ItemFormModal
                opened={itemOpened}
                onClose={itemClose}
                title="Adicionar item"
                scope={itemFormScope}
                budgetScope={scope}
            />
        </>
    )
}

export default Buttons
