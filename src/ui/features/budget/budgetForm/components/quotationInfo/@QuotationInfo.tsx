// components
import ButtonHandleBudget from "./ButtonHandleBudget";
import QuotationFreight from "./QuotationFreight";
import QuotationNotes from "./QuotationNotes";
import QuotationStatus from "./QuotationStatus";
import QuotationAttachments from "./QuotationAttachments";

// redux
import { BudgetFormScope } from "../../store/@rootReducer";

// mantine
import { Group } from "@mantine/core";

interface QuotationInfoProps {
    close?: () => void;
    scope: BudgetFormScope;
}

const QuotationInfo = ({ scope, close }: QuotationInfoProps) => {
    return (
        <Group
            w="100%"
            mb='md'
            style={{
                alignItems: 'flex-end'

            }} >
            <QuotationNotes scope={scope} />
            <QuotationStatus scope={scope} />
            <QuotationFreight scope={scope} />
            <QuotationAttachments scope={scope} />
            <ButtonHandleBudget scope={scope} close={close} />
        </Group>
    )
}

export default QuotationInfo;