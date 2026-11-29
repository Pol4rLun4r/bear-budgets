// mantine
import { useState } from "react";
import { Stack } from "@mantine/core";

// components
import SearchForm from "./components/SearchForm.tsx";
import Items from "./components/Items.tsx";

const ItemsPage = () => {
    const [brandId, setBrandId] = useState<number | null>(null);

    return (
        <Stack w={"100%"} h={"100%"}>
            <SearchForm brandId={brandId} onBrandChange={setBrandId} />
            <Items brandId={brandId} />
        </Stack>
    )
}

export default ItemsPage;