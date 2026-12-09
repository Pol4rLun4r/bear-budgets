// mantine
import { Grid, Group, Paper, Stack, Text, UnstyledButton } from "@mantine/core"

// icons
import {
  IconBarcode,
  IconFileDescription,
  IconNotes,
} from "@tabler/icons-react"

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"
import {
  getSimpleModeVisibleReferenceFields,
  getSwitchModeReferenceForm,
} from "../../store/itemForm.selectors"
import { resetItemReference, type ItemFormScope } from "../../store/itemForm.slice";

// components
import Description from "./inputs/description/@Description";
import InternalCode from "./inputs/InternalCode";
import ManufacturerCode from "./inputs/ManufacturerCode";
import Brand from "./inputs/Brand";
import NCM from "./inputs/Ncm";
import Notes from "./inputs/Notes";
import Links from "./inputs/links/@Links";

// styles
import classes from "./ItemReference.module.css";

interface ReferenceSectionProps {
  title: string;
  icon: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
}

const ReferenceSection = ({ title, icon, action, children }: ReferenceSectionProps) => (
  <Paper className={classes.referenceSection} withBorder p="xs" radius="lg">
    <Group className={classes.sectionHeader} justify="space-between">
      <Group gap="xs">
        <span className={classes.sectionIcon}>{icon}</span>
        <Text size="xs" fw={700}>{title}</Text>
      </Group>
      {action}
    </Group>
    {children}
  </Paper>
);

const ItemReference = ({
  scope,
  searchResultsTarget,
}: {
  scope: ItemFormScope;
  searchResultsTarget?: HTMLElement | null;
}) => {
  const dispatch = useAppDispatch();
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
  const hasAdditionalFields = isVisible("ncm") || isVisible("notes") || isVisible("links");
  const hasNcmOrNotes = isVisible("ncm") || isVisible("notes");

  return (
    <Stack className={classes.contentStack} gap={6}>
      <ReferenceSection
        title="Descrição do item"
        icon={<IconFileDescription size={16} />}
        action={(
          <UnstyledButton onClick={() => dispatch(resetItemReference(scope))}>
            <Text size="md" c="violet" fw={600}>Limpar dados</Text>
          </UnstyledButton>
        )}
      >
        <Description scope={scope} searchResultsTarget={searchResultsTarget} />
      </ReferenceSection>
      <ReferenceSection
        title="Identificação"
        icon={<IconBarcode size={16} />}
      >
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
      </ReferenceSection>
      {hasAdditionalFields && (
        <ReferenceSection
          title="Detalhes adicionais"
          icon={<IconNotes size={16} />}
        >
          <Stack gap="sm">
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
        </ReferenceSection>
      )}
    </Stack>
  )
}

export default ItemReference