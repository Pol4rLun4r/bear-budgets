// mantine
import { Box, Button, Group, Stack, Text, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { IconSettings } from "@tabler/icons-react";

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
          <Button
            variant="default"
            size="md"
            radius="lg"
            leftSection={<IconSettings size={17} />}
            onClick={openDefaults}
          >
            Padrões
          </Button>
          <Button
            variant="default"
            size="md"
            radius="lg"
            leftSection={<IconSettings size={17} />}
            onClick={openTable}
          >
            Coluna de itens
          </Button>
          <Button
            variant="default"
            size="md"
            radius="lg"
            leftSection={<IconSettings size={17} />}
            onClick={openStatus}
          >
            Status
          </Button>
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