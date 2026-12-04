import { useEffect } from "react";

// mantine
import { Button } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";

// components
import Table from "./table/@Table";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setPage } from "../store/list.slice";

// api
import { useGetItemReferencesPageQuery } from "../store/items.api";

const Items = ({
    brandId,
    page,
    onPageChange,
}: {
    brandId: number | null;
    page: number;
    onPageChange: (page: number) => void;
}) => {
    const search = useAppSelector((state) => state.items.search);
    const [debouncedSearch] = useDebouncedValue(search ?? "", 250);
    const normalizedSearch = debouncedSearch.trim();

    const {
        currentData,
        error,
        isError,
        isFetching,
        refetch,
    } = useGetItemReferencesPageQuery({
        query: normalizedSearch,
        brandId,
        page,
    });

    const dispatch = useAppDispatch();

    useEffect(() => {
        if (currentData && currentData.page !== page) {
            dispatch(setPage(currentData.page));
        }
    }, [currentData, dispatch, page]);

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
            items={currentData?.items ?? []}
            totalCount={currentData?.totalCount ?? 0}
            pageSize={currentData?.pageSize ?? 20}
            page={currentData?.page ?? page}
            onPageChange={onPageChange}
            searchQuery={normalizedSearch}
            brandFiltered={brandId !== null}
            loading={isFetching || search.trim() !== normalizedSearch}
        />
    );
};

export default Items;