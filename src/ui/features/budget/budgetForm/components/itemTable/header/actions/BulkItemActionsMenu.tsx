import { Button, Menu } from "@mantine/core"
import {
    IconCalendar,
    IconBuildingStore,
    IconChevronDown,
    IconPercentage,
    IconTag,
    IconTruck,
} from "@tabler/icons-react"

interface BulkItemActionsMenuProps {
    onAssignBrand: () => void;
    onDiluteFreight: () => void;
    onDiluteQuotationFreight: () => void;
    onApplyDiscount: () => void;
    onChangeMarkup: () => void;
    onChangeShippingMarkupOrder: () => void;
    onChangeDeliveryEstimate: () => void;
}

const BulkItemActionsMenu = ({
    onAssignBrand,
    onDiluteFreight,
    onDiluteQuotationFreight,
    onApplyDiscount,
    onChangeMarkup,
    onChangeShippingMarkupOrder,
    onChangeDeliveryEstimate,
}: BulkItemActionsMenuProps) => (
    <Menu position="bottom-end" shadow="md" withinPortal>
        <Menu.Target>
            <Button
                variant="light"
                color="teal"
                radius="lg"
                size="md"
                h={36}
                w="100%"
                leftSection={<IconTag size={18} />}
                rightSection={<IconChevronDown size={16} />}
            >
                Ações
            </Button>
        </Menu.Target>
        <Menu.Dropdown>
            <Menu.Label>Itens do orçamento</Menu.Label>
            <Menu.Item leftSection={<IconBuildingStore size={16} />} onClick={onAssignBrand}>
                Atribuir marca em massa
            </Menu.Item>
            <Menu.Item leftSection={<IconTruck size={16} />} onClick={onDiluteFreight}>
                Diluir frete nos itens
            </Menu.Item>
            <Menu.Item leftSection={<IconTruck size={16} />} onClick={onDiluteQuotationFreight}>
                Diluir frete do orçamento nos itens
            </Menu.Item>
            <Menu.Item leftSection={<IconTag size={16} />} onClick={onApplyDiscount}>
                Aplicar desconto em massa
            </Menu.Item>
            <Menu.Item leftSection={<IconPercentage size={16} />} onClick={onChangeMarkup}>
                Alterar margem em massa
            </Menu.Item>
            <Menu.Item leftSection={<IconTruck size={16} />} onClick={onChangeShippingMarkupOrder}>
                Alterar modo do frete em massa
            </Menu.Item>
            <Menu.Item
                leftSection={<IconCalendar size={16} />}
                onClick={onChangeDeliveryEstimate}
            >
                Alterar previsão em massa
            </Menu.Item>
        </Menu.Dropdown>
    </Menu>
)

export default BulkItemActionsMenu
