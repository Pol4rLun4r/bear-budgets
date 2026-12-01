// mantine
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { Button, Group, Modal, Stack, TextInput } from "@mantine/core";
import { IconEraser, IconSearch } from "@tabler/icons-react";

// components
import BudgetForm from "../budgetForm/@BudgetForm.tsx";
import List from "./List/@List.tsx";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks.ts";
import { useGetQuotationSummariesQuery } from "../budgetForm/store/quotation.api.ts";
import { selectBudgetEditHasChanges } from "../budgetForm/store/budgetForm.selectors.ts";
import { clearFilters, setSearch } from "./store/budgets.slice.ts";

// styles
import budgetFormClasses from "../budgetForm/budgetForm.module.css";

const Budgets = () => {
  const [formOpened, { open: formOpen, close: formClose }] = useDisclosure(false);
  const [requestOpened, { open: requestOpen, close: requestClose }] = useDisclosure(false);
  const dispatch = useAppDispatch();
  const search = useAppSelector((state) => state.budgets.search);
  const statusFilter = useAppSelector((state) => state.budgets.statusFilter);
  const [debouncedSearch] = useDebouncedValue(search, 250);

  const {
    data: budgets,
    error,
    isError,
    isFetching,
    refetch,
  } = useGetQuotationSummariesQuery({
    query: debouncedSearch.trim() || undefined,
    status: statusFilter ?? undefined,
  });
  
  const hasChanges = useAppSelector(selectBudgetEditHasChanges);

  type CloseReason = "requested" | "saved";

  const continueEditing = () => {
    requestClose();
  };

  const discardChangesAndClose = () => {
    requestClose();
    formClose();
  };

  const requestCloseModal = (reason: CloseReason = "requested") => {
    if (reason === "saved") {
      requestClose();
      formClose();
      return;
    }

    if (hasChanges) {
      requestOpen();
      return;
    }

    requestClose();
    formClose();
  };

  if (isError) {
    const errorMessage = error && "error" in error && typeof error.error === "string"
      ? error.error
      : "Ocorreu um erro desconhecido.";

    return (
      <div role="alert">
        <p>Não foi possível carregar os orçamentos: {errorMessage}</p>
        <Button onClick={() => refetch()}>Tentar novamente</Button>
      </div>
    );
  }

  const budgetList = budgets ?? [];

  return (
    <Stack w="100%" h="100%" gap="md" style={{ minWidth: 0 }}>
      <Group wrap="nowrap" gap="sm">
        <TextInput
          size="md"
          radius="lg"
          placeholder="Buscar por ID ou anotações"
          aria-label="Buscar orçamentos por ID ou anotações"
          leftSection={<IconSearch />}
          value={search}
          onChange={(event) => dispatch(setSearch(event.currentTarget.value))}
          style={{ flex: 1, minWidth: 0 }}
        />
        <Button
          size="md"
          radius="lg"
          color="violet"
          variant="light"
          leftSection={<IconEraser size={18} />}
          disabled={!search && statusFilter === null}
          onClick={() => dispatch(clearFilters())}
        >
          Limpar filtros
        </Button>
      </Group>

      <List
        budgets={budgetList}
        open={formOpen}
        searchQuery={debouncedSearch.trim()}
        loading={isFetching || search.trim() !== debouncedSearch.trim()}
      />

      {/* modal que mostra o formulário do orçamento */}
      <Modal
        size="100%"
        opened={formOpened}
        onClose={requestCloseModal}
        title={"Informações do Orçamento"}
        classNames={{
          content: budgetFormClasses.modalContent,
          body: budgetFormClasses.modalBody,
        }}
      >
        <>
          <Modal
            withCloseButton={false}
            opened={requestOpened}
            onClose={requestClose}
            title={"Deseja fechar o orçamento sem salvar?"}
          >
            <Group>
              <Button bg={"teal"} onClick={() => continueEditing()} >
                não, continuar editando
              </Button>
              <Button bg={"red"} onClick={() => discardChangesAndClose()}>
                sim, sair sem salvar
              </Button>
            </Group>
          </Modal>
          {formOpened && <BudgetForm scope="budget_form_edit" close={requestCloseModal} />}
        </>
      </Modal>
    </Stack>
  )
}

export default Budgets