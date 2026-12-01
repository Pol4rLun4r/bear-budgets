// components
import Table from "./table/@Table";

// mantine
import { Button } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";

// redux
import { useAppSelector } from "@/app/reduxHooks";

// api
import { useFindItemReferencesQuery } from "../store/items.api";

const Items = ({ brandId }: { brandId: number | null }) => {
    const search = useAppSelector((state) => state.items.search);
    const [debouncedSearch] = useDebouncedValue(search ?? "", 250);

    const {
        data,
        error,
        isError,
        isFetching,
        refetch,
    } = useFindItemReferencesQuery({ query: debouncedSearch.trim(), brandId });

    if (isError) {
        const errorMessage = error && "error" in error && typeof error.error === "string"
            ? error.error
            : "Ocorreu um erro desconhecido.";

        return (
            <div role="alert">
                <p>Não foi possível carregar os itens: {errorMessage}</p>
                <Button onClick={() => refetch()}>Tentar novamente</Button>
            </div>
        );
    }

    return (
        <Table
            items={data ?? []}
            searchQuery={debouncedSearch.trim()}
            brandFiltered={brandId !== null}
            loading={isFetching || search.trim() !== debouncedSearch.trim()}
        />
    );
};

export default Items;