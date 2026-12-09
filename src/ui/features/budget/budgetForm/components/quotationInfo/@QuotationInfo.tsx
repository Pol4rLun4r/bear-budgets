// components
import ButtonHandleBudget from "./ButtonHandleBudget";
import QuotationFreight from "./QuotationFreight";
import QuotationNotes from "./QuotationNotes";
import QuotationStatus from "./QuotationStatus";

// redux
import { BudgetFormScope } from "../../store/@rootReducer";

// mantine
import { Group } from "@mantine/core";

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
            {!readOnly && showSubmitButton && <ButtonHandleBudget scope={scope} close={close} />}
        </Group>
    )
}

export default QuotationInfo;