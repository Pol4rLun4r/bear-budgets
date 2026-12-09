// mantine
import { Button, Group, TextInput } from "@mantine/core";

// icons
import { IconEraser, IconSearch } from "@tabler/icons-react";
import BrandSelect from "@/features/brands/components/BrandSelect";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { resetSearch, setSearch } from "@/features/items/store/search.slice";
import { setBrandId } from "../store/list.slice";

// styles
import classes from "../ItemsPage.module.css";

interface SearchFormProps {
    brandId: number | null;
    onBrandChange: (brandId: number | null) => void;
    onFilterChange: () => void;
}

const SearchForm = ({ brandId, onBrandChange, onFilterChange }: SearchFormProps) => {
    const search = useAppSelector((state) => state.items.search);
    const dispatch = useAppDispatch();

    return (
        <Group className={classes.filterControls} wrap="wrap" gap="xs">
            <TextInput
                className={classes.searchInput}
                size="md"
                radius="lg"
                placeholder="Buscar por itens já cadastrados"
                leftSection={<IconSearch />}
                aria-label="Buscar itens cadastrados"
                value={search || ''}
                onChange={(e) => {
                    onFilterChange();
                    dispatch(setSearch(e.currentTarget.value));
                }}
            />
            <div className={classes.brandFilter}>
                <BrandSelect
                    value={brandId}
                    onChange={onBrandChange}
                    label=""
                    aria-label="Filtrar por marca"
                    placeholder="Todas as marcas"
                    size="md"
                />
            </div>
            <Button
                variant="default"
                size="md"
                leftSection={<IconEraser size={17} />}
                disabled={!search && brandId === null}
                onClick={() => {
                    onFilterChange();
                    dispatch(setBrandId(null));
                    dispatch(resetSearch());
                }}
            >
                Limpar filtros
            </Button>
        </Group>
    )
}

export default SearchForm;