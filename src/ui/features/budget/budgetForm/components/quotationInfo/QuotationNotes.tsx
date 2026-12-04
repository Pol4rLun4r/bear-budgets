// redux
import { BudgetFormScope } from "../../store/@rootReducer";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setNotes } from "../../store/quotationInfo.slice";

// mantine
import { CopyButton, Group, Text, Tooltip, UnstyledButton } from "@mantine/core";
import { IconCheck, IconCopy, IconTag } from "@tabler/icons-react";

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
                            <CopyButton value={String(quotationId).padStart(6, "0")} timeout={1200}>
                                {({ copied, copy }) => (
                                    <Tooltip
                                        label={copied ? "ID copiado" : "Clique para copiar o ID"}
                                        withArrow
                                        withinPortal
                                    >
                                        <UnstyledButton
                                            type="button"
                                            onClick={copy}
                                            aria-label={copied ? "ID do orçamento copiado" : "Copiar ID do orçamento"}
                                            style={{
                                                display: "inline-flex",
                                                alignItems: "center",
                                                gap: 4,
                                                color: copied ? "var(--mantine-color-teal-6)" : "inherit",
                                                cursor: "pointer",
                                            }}
                                        >
                                            <Text component="span" size="xs" c="inherit">
                                                {String(quotationId).padStart(6, "0")}
                                            </Text>
                                            {copied ? (
                                                <IconCheck
                                                    size={12}
                                                    aria-hidden="true"
                                                    style={{ transition: "transform 150ms ease", transform: "scale(1.15)" }}
                                                />
                                            ) : (
                                                <IconCopy size={12} aria-hidden="true" />
                                            )}
                                        </UnstyledButton>
                                    </Tooltip>
                                )}
                            </CopyButton>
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