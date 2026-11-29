import BrandSelect from "@/features/brands/components/BrandSelect";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { changeItemReferenceField } from "@/features/items/store/ItemReferenceFieldChange.thunk";

const Brand = () => {
    const itemReference = useAppSelector((state) => state.items.editItemReference);
    const dispatch = useAppDispatch();

    return (
        <BrandSelect
            value={itemReference?.brand_id}
            onChange={(brandId) => dispatch(changeItemReferenceField({
                key: "brand_id",
                value: brandId,
            }))}
        />
    );
};

export default Brand;
