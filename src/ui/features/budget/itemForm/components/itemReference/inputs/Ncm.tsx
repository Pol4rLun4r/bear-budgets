// mantine
import { TextInput } from "@mantine/core";

// icons
import { IconIdBadge } from "@tabler/icons-react";

// redux
import { getItemFormState } from "../../../store/itemForm.selectors";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setReferenceField, type ItemFormScope } from "../../../store/itemForm.slice";

const NCM = ({ scope }: { scope: ItemFormScope }) => {
    const { item_reference } = useAppSelector((state) => getItemFormState(state, scope));
    const dispatch = useAppDispatch();

    return (
        <TextInput
            label="NCM"
            placeholder="opcional"
            radius='lg'
            styles={{ input: { textOverflow: "ellipsis" } }}
            leftSection={<IconIdBadge size={17} />}
            readOnly={!!item_reference.id} // desabilita se já tiver um item selecionado

            // configurações do valor do input
            value={item_reference.ncm ?? " "}
            onChange={(e) => dispatch(setReferenceField({ scope, key: 'ncm', value: e.currentTarget.value }))}
        />
    )
}

export default NCM