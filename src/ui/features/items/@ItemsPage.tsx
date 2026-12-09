// mantine
import { Stack, Text, Title } from "@mantine/core";

// components
import SearchForm from "./components/SearchForm.tsx";
import Items from "./components/Items.tsx";

// styles
import classes from "./ItemsPage.module.css";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks.ts";
import { setBrandId, setPage } from "./store/list.slice.ts";

const ItemsPage = () => {
    const dispatch = useAppDispatch();
    const { brandId, page } = useAppSelector((state) => state.items.list);

    return (
        <Stack className={classes.page} w="100%" h="100%" gap="md">
            <header className={classes.header}>
                <div>
                    <Title order={1} className={classes.title}>Itens</Title>
                    <Text c="dimmed" size="sm" mt={4}>
                        Consulte, pesquise e organize os itens cadastrados.
                    </Text>
                </div>
            </header>
            <section className={classes.toolbar} aria-label="Pesquisa e filtros dos itens">
                <SearchForm
                    brandId={brandId}
                    onBrandChange={(nextBrandId) => dispatch(setBrandId(nextBrandId))}
                    onFilterChange={() => dispatch(setPage(1))}
                />
            </section>
            <div className={classes.results}>
                <Items
                    brandId={brandId}
                    page={page}
                    onPageChange={(nextPage) => dispatch(setPage(nextPage))}
                />
            </div>
        </Stack>
    )
}

export default ItemsPage;