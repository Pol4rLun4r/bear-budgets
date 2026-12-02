// mantine
import { useState } from "react";
import { Stack } from "@mantine/core";

// components
import SearchForm from "./components/SearchForm.tsx";
import Items from "./components/Items.tsx";

const ItemsPage = () => {
    const [brandId, setBrandId] = useState<number | null>(null);
    const [page, setPage] = useState(1);

    return (
        <Stack w={"100%"} h={"100%"}>
            <SearchForm
                brandId={brandId}
                onBrandChange={(nextBrandId) => {
                    setBrandId(nextBrandId);
                    setPage(1);
                }}
                onFilterChange={() => setPage(1)}
            />
            <Items brandId={brandId} page={page} onPageChange={setPage} />
        </Stack>
    )
}

export default ItemsPage;