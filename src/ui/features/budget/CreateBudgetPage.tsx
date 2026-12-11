// mantine
import { Box, Button, Group, Popover, Stack, Text, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconAdjustments,
  IconChevronDown,
  IconColumns3,
  IconReceipt,
  IconTag,
} from "@tabler/icons-react";

// components
import ButtonHandleBudget from "./budgetForm/components/quotationInfo/ButtonHandleBudget";
import BudgetForm from "./budgetForm/@BudgetForm";
import SettingsModal from "@/features/settings/SettingsModal";

// styles
import classes from "./CreateBudgetPage.module.css";

// settings
import {
  quotationStatusSettingsCategory,
  settingsCategories,
} from "@/features/settings/settings.data";

const budgetDefaultsCategory = settingsCategories.filter(
  (category) => category.value === "budget-settings",
);
const budgetTableCategory = settingsCategories.filter(
  (category) => category.value === "budget-columns",
);
const budgetStatusCategory = [quotationStatusSettingsCategory];

const CreateBudget = () => {
  const [defaultsOpened, { open: openDefaults, close: closeDefaults }] = useDisclosure(false);
  const [tableOpened, { open: openTable, close: closeTable }] = useDisclosure(false);
  const [statusOpened, { open: openStatus, close: closeStatus }] = useDisclosure(false);
  const [customizationOpened, { toggle: toggleCustomization, close: closeCustomization }] =
    useDisclosure(false);

  return (
    <Stack
      w="100%"
      h="100%"
      gap="md"
      style={{ minWidth: 0, minHeight: 0 }}
    >
      <Group justify="space-between" align="center" wrap="wrap" gap="md">
        <div>
          <Title order={1} className={classes.title}>Criar orçamento</Title>
          <Text c="dimmed" size="sm" mt={4}>
            Preencha as informações para criar um novo orçamento.
          </Text>
        </div>
        <Group gap="xs">
          <Popover
            opened={customizationOpened}
            onChange={(opened) => {
              if (!opened) closeCustomization();
            }}
            position="bottom-end"
            offset={8}
            withArrow
            transitionProps={{ transition: "pop-top-right", duration: 180 }}
            shadow="md"
            radius="lg"
            withinPortal
          >
            <Popover.Target>
              <Button
                variant="default"
                size="md"
                radius="lg"
                leftSection={<IconAdjustments size={17} />}
                rightSection={<IconChevronDown size={15} />}
                aria-label="Abrir customização do orçamento"
                aria-expanded={customizationOpened}
                onClick={toggleCustomization}
              >
                Customização
              </Button>
            </Popover.Target>
            <Popover.Dropdown p="sm" w={260}>
              <Stack gap={4}>
                <Text fw={600} size="sm" px="xs" pt={4}>
                  Customização
                </Text>
                <Text c="dimmed" size="xs" px="xs" mb={4}>
                  Ajuste as opções do orçamento.
                </Text>
                <Button
                  variant="subtle"
                  color="gray"
                  size="sm"
                  justify="flex-start"
                  leftSection={<IconReceipt size={17} />}
                  onClick={() => {
                    closeCustomization();
                    openDefaults();
                  }}
                >
                  Padrões do orçamento
                </Button>
                <Button
                  variant="subtle"
                  color="gray"
                  size="sm"
                  justify="flex-start"
                  leftSection={<IconColumns3 size={17} />}
                  onClick={() => {
                    closeCustomization();
                    openTable();
                  }}
                >
                  Colunas de itens
                </Button>
                <Button
                  variant="subtle"
                  color="gray"
                  size="sm"
                  justify="flex-start"
                  leftSection={<IconTag size={17} />}
                  onClick={() => {
                    closeCustomization();
                    openStatus();
                  }}
                >
                  Status dos orçamentos
                </Button>
              </Stack>
            </Popover.Dropdown>
          </Popover>
          <ButtonHandleBudget scope="budget_form_create" />
        </Group>
      </Group>
      <Box style={{ flex: 1, minHeight: 0 }}>
        <BudgetForm scope="budget_form_create" submitPlacement="external" />
      </Box>
      <SettingsModal
        opened={defaultsOpened}
        onClose={closeDefaults}
        title="Padrões do orçamento"
        categories={budgetDefaultsCategory}
        initialCategory="budget-settings"
        focused
      />
      <SettingsModal
        opened={tableOpened}
        onClose={closeTable}
        title="Colunas de itens"
        categories={budgetTableCategory}
        initialCategory="budget-columns"
        focused
      />
      <SettingsModal
        opened={statusOpened}
        onClose={closeStatus}
        title="Status dos orçamentos"
        categories={budgetStatusCategory}
        initialCategory="status-aliases"
        focused
        growToContent
      />
    </Stack>
  )
}

export default CreateBudget;