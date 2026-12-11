import { useEffect } from "react";
import { Select, type SelectProps } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconBuildingStore } from "@tabler/icons-react";
import { useGetBrandsQuery } from "../store/brands.api";

export interface BrandSelectProps {
    value: number | null | undefined;
    brandName?: string | null;
    onChange: (brandId: number | null, brandName: string | null) => void;
    disabled?: boolean;
    label?: string;
    "aria-label"?: string;
    placeholder?: string;
    size?: SelectProps["size"];
    style?: React.CSSProperties;
    className?: string;
}

const BrandSelect = ({
    value,
    brandName,
    onChange,
    disabled,
    label = "Marca",
    "aria-label": ariaLabel,
    placeholder = "(opcional)",
    size,
    style,
    className,
}: BrandSelectProps) => {
    const { data: brands = [], error, isLoading } = useGetBrandsQuery();
    const matchingBrand = brandName
        ? brands.find((brand) => brand.name.trim().toLocaleLowerCase() === brandName.trim().toLocaleLowerCase())
        : undefined;
    const legacyBrandValue = brandName ? `legacy:${brandName}` : null;
    const selectedValue = value != null
        ? String(value)
        : matchingBrand
            ? String(matchingBrand.id)
            : legacyBrandValue;
    const data = [
        ...brands.map((brand) => ({ value: String(brand.id), label: brand.name })),
        ...(brandName && !matchingBrand && legacyBrandValue
            ? [{ value: legacyBrandValue, label: brandName }]
            : []),
    ];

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
            aria-label={ariaLabel}
            size={size}
            style={style}
            className={className}
            radius={"lg"}
            placeholder={isLoading ? "Carregando marcas..." : placeholder}
            leftSection={<IconBuildingStore size={17} />}
            data={data}
            value={selectedValue}
            onChange={(selected) => {
                if (selected === null) {
                    onChange(null, null);
                    return;
                }

                const selectedBrand = brands.find((brand) => String(brand.id) === selected);
                if (selectedBrand) {
                    onChange(selectedBrand.id, selectedBrand.name);
                    return;
                }

                onChange(null, selected === legacyBrandValue ? brandName ?? null : null);
            }}
            clearable
            searchable
            disabled={disabled || isLoading || Boolean(error)}
            nothingFoundMessage="Nenhuma marca encontrada"
        />
    );
};

export default BrandSelect;
