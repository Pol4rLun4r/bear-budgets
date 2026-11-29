import { Button, Modal } from "@mantine/core"

import { useAppDispatch } from "@/app/reduxHooks"
import type { BudgetFormScope } from "../../../../store/@rootReducer"
import { resetTable } from "../../../../store/itemTable.slice"

interface DeleteItemsDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const DeleteItemsDialog = ({ scope, opened, onClose }: DeleteItemsDialogProps) => {
    const dispatch = useAppDispatch()

    const handleDelete = () => {
        dispatch(resetTable(scope))
        onClose()
    }

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Deseja realmente excluir todos os itens do orçamento?"
        >
            <Button
                radius="lg"
                variant="light"
                color="red"
                fullWidth
                onClick={handleDelete}
            >
                Excluir todos os itens
            </Button>
        </Modal>
    )
}

export default DeleteItemsDialog
