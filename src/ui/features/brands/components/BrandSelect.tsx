import { useEffect } from "react";
import { Select, type SelectProps } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconBuildingStore } from "@tabler/icons-react";
import { useGetBrandsQuery } from "../store/brands.api";

interface BrandSelectProps {
    value: number | null | undefined;
    onChange: (brandId: number | null, brandName: string | null) => void;
    disabled?: boolean;
    label?: string;
    placeholder?: string;
    size?: SelectProps["size"];
}

const BrandSelect = ({
    value,
    onChange,
    disabled,
    label = "Marca",
    placeholder = "(opcional)",
    size,
}: BrandSelectProps) => {
    const { data: brands = [], error, isLoading } = useGetBrandsQuery();

    useEffect(() => {
        if (!error) return;
        const errorMessage = "error" in error && typeof error.error === "string"
            ? error.error
            : "Tente novamente ao reabrir o formulário.";

        notifications.show({
            color: "red",
            title: "Não foi possível carregar as marcas",
            message: errorMessage,
        });
    }, [error]);

    return (
        <Select
            label={label}
            size={size}
            radius={"lg"}
            placeholder={isLoading ? "Carregando marcas..." : placeholder}
            leftSection={<IconBuildingStore size={17} />}
            data={brands.map((brand) => ({ value: String(brand.id), label: brand.name }))}
            value={value == null ? null : String(value)}
            onChange={(selected) => {
                const brandId = selected === null ? null : Number(selected);
                const brandName = brands.find((brand) => brand.id === brandId)?.name ?? null;
                onChange(brandId, brandName);
            }}
            clearable
            searchable
            disabled={disabled || isLoading || Boolean(error)}
            nothingFoundMessage="Nenhuma marca encontrada"
        />
    );
};

export default BrandSelect;
