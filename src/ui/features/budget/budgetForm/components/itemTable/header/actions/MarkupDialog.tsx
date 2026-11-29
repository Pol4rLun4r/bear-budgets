import { Button, Modal, Select, Stack, Text, Tooltip } from "@mantine/core"
import { IconPercentage } from "@tabler/icons-react"
import { useMemo, useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import useCustomMargins from "@/hooks/useCustomMargins"
import { getMarkupOptions, isValidMarkupOptionValue } from "@/utils/markupList"

import type { BudgetFormScope } from "../../../../store/@rootReducer"
import { matchesItemTagTarget, replaceItemMarkup, type ItemTagTarget } from "../../../../store/itemTable.slice"
import ItemTagTargetSelect from "./ItemTagTargetSelect"

interface MarkupDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const MarkupDialog = ({ scope, opened, onClose }: MarkupDialogProps) => {
    const [markupTarget, setMarkupTarget] = useState<ItemTagTarget>("all")
    const [newMarkup, setNewMarkup] = useState<string | null>(null)
    const [markupSearch, setMarkupSearch] = useState("")
    const dispatch = useAppDispatch()
    const customMargins = useCustomMargins(opened)
    const selectedMarkupValue = newMarkup?.split(".")[0]
    const markupOptions = useMemo(
        () => getMarkupOptions(customMargins, markupSearch, selectedMarkupValue),
        [customMargins, markupSearch, selectedMarkupValue],
    )
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const selectedMarkupItemCount = items.filter((item) =>
        matchesItemTagTarget(item, markupTarget),
    ).length

    const handleReplaceMarkup = () => {
        if (newMarkup === null || selectedMarkupItemCount === 0) return

        dispatch(replaceItemMarkup({
            scope,
            markup: newMarkup,
            target: markupTarget,
        }))
        setNewMarkup(null)
        onClose()
    }

    return (
        <Modal opened={opened} onClose={onClose} title="Alterar margem em massa" size="sm">
            <Stack>
                <Text size="sm" c="dimmed">
                    Escolha uma nova margem para substituir a margem atual dos itens selecionados.
                </Text>
                <Select
                    label="Nova margem"
                    placeholder="Selecione a margem"
                    radius="lg"
                    leftSection={<IconPercentage size={18} />}
                    value={
                        newMarkup && markupOptions.some((group) =>
                            group.items.some((option) => option.value === newMarkup),
                        )
                            ? newMarkup
                            : null
                    }
                    data={markupOptions}
                    searchable
                    selectFirstOptionOnChange
                    selectFirstOptionOnDropdownOpen
                    searchValue={markupSearch}
                    onSearchChange={setMarkupSearch}
                    onDropdownClose={() => setMarkupSearch("")}
                    maxDropdownHeight={360}
                    onChange={(value) => {
                        setNewMarkup(value)
                        setMarkupSearch("")
                    }}
                    renderOption={({ option }) => (
                        <Tooltip label={option.label} withArrow withinPortal>
                            <Text size="sm" truncate>{option.label}</Text>
                        </Tooltip>
                    )}
                    styles={{ input: { textOverflow: "ellipsis" } }}
                />
                <ItemTagTargetSelect
                    label="Alterar em"
                    value={markupTarget}
                    onChange={setMarkupTarget}
                />
                <Text size="sm" c={selectedMarkupItemCount === 0 ? "red" : "dimmed"}>
                    {selectedMarkupItemCount === 0
                        ? "Nenhum item corresponde a esta opção."
                        : `${selectedMarkupItemCount} ${selectedMarkupItemCount === 1 ? "item selecionado" : "itens selecionados"}.`}
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    leftSection={<IconPercentage size={18} />}
                    disabled={
                        newMarkup === null
                        || !isValidMarkupOptionValue(newMarkup)
                        || selectedMarkupItemCount === 0
                    }
                    onClick={handleReplaceMarkup}
                >
                    Aplicar nova margem
                </Button>
            </Stack>
        </Modal>
    )
}

export default MarkupDialog
