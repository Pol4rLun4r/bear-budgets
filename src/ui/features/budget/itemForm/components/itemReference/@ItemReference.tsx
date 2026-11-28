// mantine
import { Divider, SimpleGrid, Stack } from "@mantine/core"

// redux
import { useAppSelector } from "@/app/reduxHooks"
import {
  getSimpleModeVisibleReferenceFields,
  getSwitchModeReferenceForm,
} from "../../store/itemForm.selectors"
import type { ItemFormScope } from "../../store/itemForm.slice";

// components
import Description from "./inputs/description/@Description";
import InternalCode from "./inputs/InternalCode";
import ManufacturerCode from "./inputs/ManufacturerCode";
import NCM from "./inputs/Ncm";
import Notes from "./inputs/Notes";
import Links from "./inputs/links/@Links";

const ItemReference = ({ scope }: { scope: ItemFormScope }) => {
  const switchMode = useAppSelector(getSwitchModeReferenceForm);
  const simpleModeVisibleFields = useAppSelector(getSimpleModeVisibleReferenceFields);
  const visibleFields = new Set(simpleModeVisibleFields);

  const isVisible = (field: ItemReferenceVisibleField) =>
    !switchMode || visibleFields.has(field);

  const gridFields: ItemReferenceVisibleField[] = ["internalCode", "manufacturerCode", "ncm"];

  const visibleGridFields = gridFields.filter(isVisible);
  const hasGridFields = visibleGridFields.length > 0;

  const hasAdditionalFields = isVisible("notes") || isVisible("links");

  return (
      <Stack gap="md">
        <Description scope={scope} />
        {hasGridFields && (
          <SimpleGrid cols={visibleGridFields.length} spacing="sm">
            {isVisible("internalCode") && <InternalCode scope={scope} />}
            {isVisible("manufacturerCode") && <ManufacturerCode scope={scope} />}
            {isVisible("ncm") && <NCM scope={scope} />}
          </SimpleGrid>
        )}
        {hasAdditionalFields && (
          <Stack gap="md">
            <Divider />
            {isVisible("notes") && <Notes scope={scope} />}
            {isVisible("links") && <Links scope={scope} />}
          </Stack>
        )}
      </Stack>
  )
}

export default ItemReference