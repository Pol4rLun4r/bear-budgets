// mantine
import { ActionIcon, Group, TextInput, Tooltip } from "@mantine/core";

// icons
import { IconEraser, IconSearch } from "@tabler/icons-react";
import BrandSelect from "@/features/brands/components/BrandSelect";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { resetSearch, setSearch } from "@/features/items/store/search.slice";

interface SearchFormProps {
    brandId: number | null;
    onBrandChange: (brandId: number | null) => void;
    onFilterChange: () => void;
}

const SearchForm = ({ brandId, onBrandChange, onFilterChange }: SearchFormProps) => {
    const search = useAppSelector((state) => state.items.search);
    const dispatch = useAppDispatch();

    return (
        <Group style={{ width: "100%" }} align="flex-end">
            <TextInput
                size="md"
                radius="lg"
                placeholder="Buscar por itens já cadastrados"
                leftSection={<IconSearch />}
                flex={1}

                // configurações do valor do input
                value={search || ''}
                onChange={(e) => {
                    onFilterChange();
                    dispatch(setSearch(e.currentTarget.value));
                }}
            />
            <div style={{ flex: "0 1 16rem" }}>
                <BrandSelect
                    value={brandId}
                    onChange={onBrandChange}
                    label="Filtrar por marca"
                    placeholder="Todas as marcas"
                    size="md"
                />
            </div>
            <Tooltip label="Limpar busca" position="bottom">
                <ActionIcon
                    size="xl"
                    radius="lg"
                    variant="light"
                    onClick={() => {
                        onFilterChange();
                        dispatch(resetSearch());
                    }}
                >
                    <IconEraser />
                </ActionIcon>
            </Tooltip>
        </Group>
    )
}

export default SearchForm;