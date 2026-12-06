import { Button, Menu } from "@mantine/core"
import {
    IconChevronDown,
    IconFileText,
    IconRotateClockwise,
    IconSettings,
    IconTrash,
} from "@tabler/icons-react"

import SwitchMode from "../SwitchMode"

interface BudgetActionsMenuProps {
    tagEditingEnabled: boolean;
    onTagEditingChange: (enabled: boolean) => void;
    onClearTags: () => void;
    onImportItems: () => void;
    onDeleteItems: () => void;
}

const BudgetActionsMenu = ({
    tagEditingEnabled,
    onTagEditingChange,
    onClearTags,
    onImportItems,
    onDeleteItems,
}: BudgetActionsMenuProps) => (
    <Menu position="bottom-end" shadow="md" withinPortal>
        <Menu.Target>
            <Button
                variant="light"
                color="blue"
                radius="lg"
                size="md"
                h={36}
                w="100%"
                leftSection={<IconSettings size={18} />}
                rightSection={<IconChevronDown size={16} />}
            >
                Ajustes
            </Button>
        </Menu.Target>
        <Menu.Dropdown>
            <Menu.Label>Marcadores coloridos</Menu.Label>
            <Menu.CheckboxItem
                checked={tagEditingEnabled}
                color={tagEditingEnabled ? "teal" : undefined}
                onChange={onTagEditingChange}
            >
                {tagEditingEnabled
                    ? "Ocultar marcadores coloridos"
                    : "Mostrar marcadores coloridos"}
            </Menu.CheckboxItem>
            <Menu.Item leftSection={<IconRotateClockwise size={16} />} onClick={onClearTags}>
                Limpar marcadores coloridos de todos os itens
            </Menu.Item>
            <Menu.Divider />
            <Menu.Label>Modo de visualização</Menu.Label>
            <SwitchMode />
            <Menu.Divider />
            <Menu.Label>Itens do orçamento</Menu.Label>
            <Menu.Item
                leftSection={<IconFileText size={16} />}
                onClick={onImportItems}
            >
                Adicionar itens via texto
            </Menu.Item>
            <Menu.Item color="red" leftSection={<IconTrash size={16} />} onClick={onDeleteItems}>
                Excluir todos os itens
            </Menu.Item>
        </Menu.Dropdown>
    </Menu>
)

export default BudgetActionsMenu
