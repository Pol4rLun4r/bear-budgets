import { Button, Modal, Stack, Text } from "@mantine/core"
import { IconBuildingStore } from "@tabler/icons-react"
import { useState } from "react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import BrandSelect from "@/features/brands/components/BrandSelect"
import { useGetBrandsQuery } from "@/features/brands/store/brands.api"

import type { BudgetFormScope } from "../../../../store/@rootReducer"
import {
    assignItemBrand,
    matchesItemTagTarget,
    type ItemTagTarget,
} from "../../../../store/itemTable.slice"
import ItemTagTargetSelect from "./ItemTagTargetSelect"

interface ItemBrandDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const ItemBrandDialog = ({ scope, opened, onClose }: ItemBrandDialogProps) => {
    const [brandId, setBrandId] = useState<number | null | undefined>(undefined)
    const [tagTarget, setTagTarget] = useState<ItemTagTarget>("all")
    const dispatch = useAppDispatch()
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope])
    const { data: brands = [], error, isLoading } = useGetBrandsQuery()
    const selectedItemCount = items.filter((item) => matchesItemTagTarget(item, tagTarget)).length
    const selectedBrand = brands.find((brand) => brand.id === brandId)
    const canApply = brandId !== undefined
        && selectedItemCount > 0
        && !isLoading
        && !error
        && (brandId === null || selectedBrand !== undefined)

    const handleApplyBrand = () => {
        if (!canApply) return

        dispatch(assignItemBrand({
            scope,
            target: tagTarget,
            brandId,
            brandName: selectedBrand?.name ?? null,
        }))
        setBrandId(undefined)
        setTagTarget("all")
        onClose()
    }

    return (
        <Modal opened={opened} onClose={onClose} title="Atribuir marca em massa" size="sm">
            <Stack>
                <Text size="sm" c="dimmed">
                    Escolha uma marca cadastrada para atribuir aos itens. Ao alterar a marca
                    de uma referência existente, será criada uma referência separada para
                    preservar a marca original no cadastro.
                </Text>
                <BrandSelect
                    value={brandId}
                    onChange={setBrandId}
                    label="Marca para atribuir"
                    placeholder={isLoading ? "Carregando marcas..." : "Selecione uma marca"}
                />
                <ItemTagTargetSelect
                    label="Aplicar em"
                    value={tagTarget}
                    onChange={setTagTarget}
                />
                <Text size="sm" c={selectedItemCount === 0 ? "red" : "dimmed"}>
                    {selectedItemCount === 0
                        ? "Nenhum item corresponde a esta opção."
                        : `${selectedItemCount} ${selectedItemCount === 1 ? "item selecionado" : "itens selecionados"}.`}
                </Text>
                <Button
                    radius="lg"
                    variant="light"
                    leftSection={<IconBuildingStore size={18} />}
                    disabled={!canApply}
                    onClick={handleApplyBrand}
                >
                    Aplicar marca
                </Button>
            </Stack>
        </Modal>
    )
}

export default ItemBrandDialog
