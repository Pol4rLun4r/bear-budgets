import { Group, Select, ThemeIcon } from "@mantine/core"
import { IconCircleFilled } from "@tabler/icons-react"

import type { ItemTagTarget } from "../../../../store/itemTable.slice"
import { isItemTagTarget, itemTagTargetColors } from "./actionUtils"

interface ItemTagTargetSelectProps {
    label: string;
    value: ItemTagTarget;
    onChange: (value: ItemTagTarget) => void;
}

const targetOptions = [
    { value: "all", label: "Todos os itens" },
    { value: "neutral", label: "Itens neutros (sem tag)" },
    { value: "green", label: "Itens marcados em verde" },
    { value: "yellow", label: "Itens marcados em amarelo" },
    { value: "red", label: "Itens marcados em vermelho" },
]

const ItemTagTargetSelect = ({ label, value, onChange }: ItemTagTargetSelectProps) => (
    <Select
        label={label}
        radius="lg"
        value={value}
        leftSection={
            <ThemeIcon size="sm" radius="xl" variant="light" color={itemTagTargetColors[value]}>
                <IconCircleFilled size={8} />
            </ThemeIcon>
        }
        onChange={(nextValue) => {
            if (isItemTagTarget(nextValue)) onChange(nextValue)
        }}
        data={targetOptions}
        renderOption={({ option }) => {
            const target = isItemTagTarget(option.value) ? option.value : "all"

            return (
                <Group gap="xs" wrap="nowrap">
                    <ThemeIcon
                        size="sm"
                        radius="xl"
                        variant="light"
                        color={itemTagTargetColors[target]}
                    >
                        <IconCircleFilled size={8} />
                    </ThemeIcon>
                    <span>{option.label}</span>
                </Group>
            )
        }}
        allowDeselect={false}
    />
)

export default ItemTagTargetSelect
