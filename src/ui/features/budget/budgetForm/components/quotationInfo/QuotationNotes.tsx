// redux
import { BudgetFormScope } from "../../store/@rootReducer";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setNotes } from "../../store/quotationInfo.slice";

// mantine
import { Group, Text } from "@mantine/core";
import { IconTag } from "@tabler/icons-react";

// components
import ExpandableTextarea from "@/shared/inputs/ExpandableTextarea";

const QuotationNotes = ({ scope }: { scope: BudgetFormScope }) => {
    const notes = useAppSelector((state) => state.budgetForm.quotationInfo[scope].notes);
    const quotationId = useAppSelector((state) => state.budgetForm.quotationInfo[scope].id);
    const dispatch = useAppDispatch();

    return (
        <ExpandableTextarea
            label={
                <Group component="span" gap="xs" wrap="nowrap">
                    <span>Anotações</span>
                    {quotationId !== undefined && (
                        <Group component="span" gap={4} wrap="nowrap" c="dimmed">
                            <IconTag size={14} aria-hidden="true" />
                            <Text component="span" size="xs">
                                {String(quotationId).padStart(6, "0")}
                            </Text>
                        </Group>
                    )}
                </Group>
            }
            placeholder="(Opcional)"
            overflowLabel="Ver mais"

            radius="lg"

            size="md"

            spellCheck={true}

            value={notes || ""}
            onChange={(e) => dispatch(setNotes({ scope, data: e.currentTarget.value }))}

            flex={1}
        />
    )
}

export default QuotationNotes