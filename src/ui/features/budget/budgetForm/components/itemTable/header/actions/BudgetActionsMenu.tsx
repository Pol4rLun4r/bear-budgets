import { Button, Menu } from "@mantine/core"
import {
    IconCalendar,
    IconChevronDown,
    IconFileText,
    IconPercentage,
    IconRotateClockwise,
    IconSettings,
    IconTag,
    IconTrash,
    IconTruck,
} from "@tabler/icons-react"

import SwitchMode from "../SwitchMode"

interface BudgetActionsMenuProps {
    tagEditingEnabled: boolean;
    onTagEditingChange: (enabled: boolean) => void;
    onClearTags: () => void;
    onDiluteFreight: () => void;
    onApplyDiscount: () => void;
    onChangeMarkup: () => void;
    onChangeDeliveryEstimate: () => void;
    onImportItems: () => void;
    onDeleteItems: () => void;
}

const BudgetActionsMenu = ({
    tagEditingEnabled,
    onTagEditingChange,
    onClearTags,
    onDiluteFreight,
    onApplyDiscount,
    onChangeMarkup,
    onChangeDeliveryEstimate,
    onImportItems,
    onDeleteItems,
}: BudgetActionsMenuProps) => (
    <Menu position="bottom-end" shadow="md" withinPortal>
        <Menu.Target>
            <Button
                variant="light"
                color="violet"
                radius="lg"
                leftSection={<IconSettings size={18} />}
                rightSection={<IconChevronDown size={16} />}
            >
                Ajustes do orçamento
            </Button>
        </Menu.Target>
        <Menu.Dropdown>
            <Menu.Label>Caixas de seleção</Menu.Label>
            <Menu.CheckboxItem
                checked={tagEditingEnabled}
                color={tagEditingEnabled ? "teal" : undefined}
                onChange={onTagEditingChange}
            >
                {tagEditingEnabled
                    ? "Desativar caixas de seleção"
                    : "Ativar caixas de seleção"}
            </Menu.CheckboxItem>
            <Menu.Item leftSection={<IconRotateClockwise size={16} />} onClick={onClearTags}>
                Limpar caixas de seleção
            </Menu.Item>
            <Menu.Item leftSection={<IconTruck size={16} />} onClick={onDiluteFreight}>
                Diluir frete nos itens
            </Menu.Item>
            <Menu.Item leftSection={<IconTag size={16} />} onClick={onApplyDiscount}>
                Aplicar desconto em massa
            </Menu.Item>
            <Menu.Item leftSection={<IconPercentage size={16} />} onClick={onChangeMarkup}>
                Alterar margem em massa
            </Menu.Item>
            <Menu.Item
                leftSection={<IconCalendar size={16} />}
                onClick={onChangeDeliveryEstimate}
            >
                Alterar previsão em massa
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
