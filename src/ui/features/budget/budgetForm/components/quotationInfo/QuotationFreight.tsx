import { ActionIcon, Group, Text, Tooltip } from "@mantine/core";
import { IconExclamationCircle } from "@tabler/icons-react";

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import CurrencyInput from "@/shared/inputs/CurrencyInput";
import type { BudgetFormScope } from "../../store/@rootReducer";
import { setQuotationFreight } from "../../store/quotationInfo.slice";

const QuotationFreight = ({ scope }: { scope: BudgetFormScope }) => {
    const dispatch = useAppDispatch();
    const quotationFreight = useAppSelector(
        (state) => state.budgetForm.quotationInfo[scope].quotation_freight ?? 0,
    );

    return (
        <CurrencyInput
            value={quotationFreight === 0 ? undefined : quotationFreight}
            onValueChange={(value) => dispatch(setQuotationFreight({
                scope,
                data: value ?? 0,
            }))}
            label={(
                <Group component="span" gap={4} wrap="nowrap">
                    <Text component="span" size="sm">Frete do orçamento</Text>
                    <Tooltip
                        label="Valor adicional de frete cobrado no orçamento. É somado ao Total completo e não compõe o Total de custo dos itens."
                        position="top"
                        withArrow
                        withinPortal
                        multiline
                        maw={280}
                        events={{ hover: true, focus: true, touch: false }}
                    >
                        <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="xs"
                            aria-label="Sobre o frete do orçamento"
                        >
                            <IconExclamationCircle size={13} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            )}
            aria-label="Frete do orçamento"
            placeholder="(Opcional)"
            size="md"
            width={180}
        />
    );
};

export default QuotationFreight;
