// components
import ButtonHandleBudget from "./ButtonHandleBudget";
import QuotationFreight from "./QuotationFreight";
import QuotationNotes from "./QuotationNotes";
import QuotationStatus from "./QuotationStatus";

// redux
import { BudgetFormScope } from "../../store/@rootReducer";

// mantine
import { Button, Group, Tooltip } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setActivePage } from "@/app/layout/store/layout.slice";
import { selectBudgetHasChanges } from "../../store/budgetForm.selectors";
import { resetAllBudgetData } from "../../store/resetAllBudgetData.thunk";
import { requestCreateFromQuotation } from "@/features/orders/orders.slice";

interface QuotationInfoProps {
    close?: () => void;
    scope: BudgetFormScope;
    readOnly?: boolean;
    showSubmitButton?: boolean;
}

const QuotationInfo = ({
    scope,
    close,
    readOnly = false,
    showSubmitButton = true,
}: QuotationInfoProps) => {
    const dispatch = useAppDispatch();
    const quotationId = useAppSelector((state) => state.budgetForm.quotationInfo[scope].id);
    const hasBudgetChanges = useAppSelector((state) => selectBudgetHasChanges(state, scope));
    const createOrderDisabledReason = quotationId === undefined
        ? "Salve o orçamento antes de criar um pedido."
        : hasBudgetChanges
            ? "Salve as alterações do orçamento antes de criar um pedido."
            : null;

    return (
        <Group
            w="100%"
            mb='md'
            wrap="wrap"
            style={{
                alignItems: 'flex-end'

            }} >
            <QuotationNotes scope={scope} />
            <QuotationStatus scope={scope} />
            <QuotationFreight scope={scope} />
            {!readOnly && (
                <Tooltip
                    label={createOrderDisabledReason}
                    disabled={createOrderDisabledReason === null}
                    events={{ hover: true, focus: true, touch: false }}
                >
                    <span>
                        <Button
                            variant="light"
                            size="md"
                            radius="lg"
                            leftSection={<IconPlus size={16} />}
                            disabled={createOrderDisabledReason !== null}
                            onClick={() => {
                                if (quotationId === undefined) return;
                                dispatch(requestCreateFromQuotation(quotationId));
                                if (scope === "budget_form_create") {
                                    dispatch(resetAllBudgetData());
                                }
                                dispatch(setActivePage("orders"));
                            }}
                        >
                            Criar pedido
                        </Button>
                    </span>
                </Tooltip>
            )}
            {!readOnly && showSubmitButton && <ButtonHandleBudget scope={scope} close={close} />}
        </Group>
    )
}

export default QuotationInfo;