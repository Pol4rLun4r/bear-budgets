import BrandSelect from "@/features/brands/components/BrandSelect";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { getItemFormState } from "../../../store/itemForm.selectors";
import { setReferenceField, type ItemFormScope } from "../../../store/itemForm.slice";

const Brand = ({ scope }: { scope: ItemFormScope }) => {
    const { item_reference } = useAppSelector((state) => getItemFormState(state, scope));
    const dispatch = useAppDispatch();

    return (
        <BrandSelect
            value={item_reference.brand_id}
            disabled={Boolean(item_reference.id)}
            onChange={(brandId) => dispatch(setReferenceField({
                scope,
                key: "brand_id",
                value: brandId,
            }))}
        />
    );
};

export default Brand;
