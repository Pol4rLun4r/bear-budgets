// mantine
import { Stack } from "@mantine/core";

// components
import SearchForm from "./components/SearchForm.tsx";
import Items from "./components/Items.tsx";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks.ts";
import { setBrandId, setPage } from "./store/list.slice.ts";

const ItemsPage = () => {
    const dispatch = useAppDispatch();
    const { brandId, page } = useAppSelector((state) => state.items.list);

    return (
        <Stack w={"100%"} h={"100%"}>
            <SearchForm
                brandId={brandId}
                onBrandChange={(nextBrandId) => dispatch(setBrandId(nextBrandId))}
                onFilterChange={() => dispatch(setPage(1))}
            />
            <Items brandId={brandId} page={page} onPageChange={(nextPage) => dispatch(setPage(nextPage))} />
        </Stack>
    )
}

export default ItemsPage;