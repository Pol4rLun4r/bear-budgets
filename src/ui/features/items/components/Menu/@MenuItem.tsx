import { useState } from "react";

// mantine
import { List, Loader, Menu, Modal, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";

// icons
import { IconCopyPlus, IconPencilMinus, IconTrash } from "@tabler/icons-react";

// redux
import { useDeleteItemReferenceMutation } from "@/features/items/store/items.api";

// hooks
import useCustomModal from "@/hooks/useCustomModal";

// components
import EditItemReference from "./EditItemReference/@EditItemReference";

// obsoleto?
export interface MenuProps {
    itemReferenceId: ItemReference['id'];
    open: () => void
}

// types para o menu de contexto
interface ContextMenuTargetHandlers {
    onContextMenu: React.MouseEventHandler<HTMLElement>; // função para lidar com o evento de clique com o botão direito do mouse
}

interface MenuItemProps {
    children: (handlers: ContextMenuTargetHandlers) => React.ReactElement // função que recebe os handlers retorna um elemento React
}

const MenuItem = ({ children }: MenuItemProps) => {
    // estado para armazenar o id do item reference ativo (selecionado) ao menu de contexto
    const [itemReferenceId, setItemReferenceId] = useState<ItemReference['id'] | null>(null);
    const [deleteItemReference, { isLoading: isDeleting }] = useDeleteItemReferenceMutation();
    const [blockedQuotations, setBlockedQuotations] = useState<ItemReferenceQuotationUsage[]>([]);
    const [usageModalOpened, usageModalHandlers] = useDisclosure(false);

    // função para obter o id do orçamento a partir do alvo do evento (target)
    const getItemReferenceIdFromTarget = (target: EventTarget | null) => {
        const row = target instanceof Element ? target.closest<HTMLElement>("[data-item-reference-id]") : null; // procura o elemento mais próximo com o atributo data-budget-id
        const id = row?.dataset.itemReferenceId; // obtém o valor do atributo data-item-reference-id
        return id === undefined ? undefined : Number(id); // retorna o id do item reference
    }

    // função para lidar com o evento de clique com o botão direito do mouse
    const handleContextMenu: React.MouseEventHandler<HTMLElement> = (event) => {
        const id = getItemReferenceIdFromTarget(event.target)
        if (id === undefined) event.preventDefault();
        setItemReferenceId(id);
    }

    const handleDeleteReference = async () => {
        if (itemReferenceId === null || itemReferenceId === undefined) return;

        try {
            await deleteItemReference(itemReferenceId).unwrap();
            notifications.show({
                title: "Referência excluída",
                message: "A referência do item foi removida.",
                position: "bottom-right",
                color: "teal",
            });
        } catch (error) {
            if (isItemReferenceInUseError(error)) {
                setBlockedQuotations(error.quotations);
                usageModalHandlers.open();
                return;
            }

            const message = error instanceof Error
                ? error.message
                : error && typeof error === "object" && "error" in error && typeof error.error === "string"
                    ? error.error
                    : "Não foi possível excluir a referência. Tente novamente.";

            notifications.show({
                title: "Erro ao excluir referência",
                message,
                position: "bottom-right",
                color: "pink",
            });
        }
    };

    // editItemReference
    const { handlers: handlersEdit, modal: modalEdit } = useCustomModal({
        children: ({ close }) => (
            <EditItemReference itemReferenceId={itemReferenceId as number | undefined} onSaved={close} />
        ),
        size: "lg",
        withCloseButton: false,
    });

    // itens do menu de contexto
    const menuItems = (
        <>
            <Menu.Item
                leftSection={<IconPencilMinus size={14} />}
                onClick={handlersEdit.open}
            >
                Editar referencia do item
            </Menu.Item>
            <Menu.Item
                leftSection={<IconCopyPlus size={14} />}
                disabled
            >
                Duplicar referencia
            </Menu.Item>
            <Menu.Item
                c="red"
                leftSection={<IconTrash size={14} />}
                rightSection={isDeleting ? <Loader size={14} /> : undefined}
                disabled={isDeleting}
                onClick={handleDeleteReference}
            >
                Deletar referência
            </Menu.Item>
        </>
    )

    return (
        <>
            {modalEdit}
            <Modal
                opened={usageModalOpened}
                onClose={usageModalHandlers.close}
                title="Referência em uso"
                centered
                size="sm"
            >
                <Text mb="sm">
                    Não foi possível excluir esta referência porque ela ainda está sendo usada nos seguintes orçamentos:
                </Text>
                <List>
                    {blockedQuotations.map(({ quotation_id }) => (
                        <List.Item key={quotation_id}>
                            Orçamento {String(quotation_id).padStart(6, "0")}
                        </List.Item>
                    ))}
                </List>
            </Modal>
            <Menu shadow="md" withArrow offset={-1}>
                <Menu.ContextMenu>
                    {/* passa os handlers para os filhos */}
                    {children({ onContextMenu: handleContextMenu })}
                </Menu.ContextMenu>

                <Menu.Dropdown>{menuItems}</Menu.Dropdown>
            </Menu>
        </>
    )
}

export default MenuItem;

const isItemReferenceInUseError = (
    error: unknown,
): error is { code: "ITEM_REFERENCE_IN_USE"; quotations: ItemReferenceQuotationUsage[] } => {
    if (
        typeof error !== "object"
        || error === null
        || !("code" in error)
        || error.code !== "ITEM_REFERENCE_IN_USE"
        || !("quotations" in error)
        || !Array.isArray(error.quotations)
    ) {
        return false;
    }

    return error.quotations.every((quotation: unknown): quotation is ItemReferenceQuotationUsage => (
        typeof quotation === "object"
        && quotation !== null
        && "quotation_id" in quotation
        && typeof quotation.quotation_id === "number"
        && Number.isSafeInteger(quotation.quotation_id)
    ));
};