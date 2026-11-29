// mantine
import { Divider, Grid, Stack } from "@mantine/core"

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
import Brand from "./inputs/Brand";
import NCM from "./inputs/Ncm";
import Notes from "./inputs/Notes";
import Links from "./inputs/links/@Links";

const ItemReference = ({ scope }: { scope: ItemFormScope }) => {
  const switchMode = useAppSelector(getSwitchModeReferenceForm);
  const simpleModeVisibleFields = useAppSelector(getSimpleModeVisibleReferenceFields);
  const visibleFields = new Set(simpleModeVisibleFields);

  const isVisible = (field: ItemReferenceVisibleField) =>
    !switchMode || visibleFields.has(field);

  const referenceFieldCount =
    Number(isVisible("internalCode")) +
    Number(isVisible("manufacturerCode")) +
    1;
  const referenceFieldSpan = 12 / referenceFieldCount;
  const hasAdditionalFields =
    isVisible("ncm") || isVisible("notes") || isVisible("links");
  const hasNcmOrNotes = isVisible("ncm") || isVisible("notes");

  return (
      <Stack gap="md">
        <Description scope={scope} />
        <Grid gap="sm">
          {isVisible("internalCode") && (
            <Grid.Col span={{ base: 12, sm: referenceFieldSpan }}>
              <InternalCode scope={scope} />
            </Grid.Col>
          )}
          {isVisible("manufacturerCode") && (
            <Grid.Col span={{ base: 12, sm: referenceFieldSpan }}>
              <ManufacturerCode scope={scope} />
            </Grid.Col>
          )}
          <Grid.Col span={{ base: 12, sm: referenceFieldSpan }}>
            <Brand scope={scope} />
          </Grid.Col>
        </Grid>
        {hasAdditionalFields && (
          <Stack gap="md">
            <Divider />
            {hasNcmOrNotes && (
              <Grid align="flex-start" gap="sm">
                {isVisible("notes") && (
                  <Grid.Col span={{ base: 12, sm: isVisible("ncm") ? 9 : 12 }}>
                    <Notes scope={scope} />
                  </Grid.Col>
                )}
                {isVisible("ncm") && (
                  <Grid.Col span={{ base: 12, sm: isVisible("notes") ? 3 : 12 }}>
                    <NCM scope={scope} />
                  </Grid.Col>
                )}
              </Grid>
            )}
            {isVisible("links") && <Links scope={scope} />}
          </Stack>
        )}
      </Stack>
  )
}

export default ItemReference