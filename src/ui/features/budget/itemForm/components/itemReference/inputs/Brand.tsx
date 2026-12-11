import BrandSelectWithCreate from "@/features/brands/components/BrandSelectWithCreate";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { getItemFormState } from "../../../store/itemForm.selectors";
import { setReferenceBrand, type ItemFormScope } from "../../../store/itemForm.slice";

const Brand = ({ scope }: { scope: ItemFormScope }) => {
    const { item_reference } = useAppSelector((state) => getItemFormState(state, scope));
    const dispatch = useAppDispatch();

    return (
        <BrandSelectWithCreate
            value={item_reference.brand_id}
            disabled={Boolean(item_reference.id)}
            onChange={(brandId, brandName) => dispatch(setReferenceBrand({
                scope,
                brandId,
                brandName,
            }))}
        />
    );
};

export default Brand;
