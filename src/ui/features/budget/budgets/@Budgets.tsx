import { useEffect } from "react";

// mantine
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { Button, Group, Modal, Select, Text, TextInput, Title } from "@mantine/core";
import { IconEraser, IconSearch } from "@tabler/icons-react";

// components
import BudgetForm from "../budgetForm/@BudgetForm.tsx";
import List from "./List/@List.tsx";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks.ts";
import { useGetQuotationSummaryPageQuery } from "../budgetForm/store/quotation.api.ts";
import { selectBudgetEditHasChanges } from "../budgetForm/store/budgetForm.selectors.ts";
import { clearFilters, setPage, setSearch, setStatusFilter } from "./store/budgets.slice.ts";
import { resetBudgetAttachments } from "../budgetForm/store/attachments.slice.ts";
import { quotationStatusOptions } from "../quotationStatus";

// styles
import budgetFormClasses from "../budgetForm/budgetForm.module.css";
import classes from "./Budgets.module.css";

const Budgets = () => {
  const [formOpened, { open: formOpen, close: formClose }] = useDisclosure(false);
  const [requestOpened, { open: requestOpen, close: requestClose }] = useDisclosure(false);
  const dispatch = useAppDispatch();
  const search = useAppSelector((state) => state.budgets.search);
  const statusFilter = useAppSelector((state) => state.budgets.statusFilter);
  const page = useAppSelector((state) => state.budgets.page);
  const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
  const statusOptions = Object.values(quotationStatusOptions).map((status) => ({
    ...status,
    label: aliases[status.value] ?? status.label,
  }));
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const normalizedSearch = debouncedSearch.trim();

  const {
    currentData,
    error,
    isError,
    isFetching,
    refetch,
  } = useGetQuotationSummaryPageQuery({
    query: normalizedSearch || undefined,
    status: statusFilter ?? undefined,
    page,
  });

  useEffect(() => {
    if (currentData && currentData.page !== page) {
      dispatch(setPage(currentData.page));
    }
  }, [currentData, dispatch, page]);
  
  const hasChanges = useAppSelector(selectBudgetEditHasChanges);
  const attachmentState = useAppSelector(
    (state) => state.budgetForm.attachments.budget_form_edit,
  );

  type CloseReason = "requested" | "saved";

  const continueEditing = () => {
    requestClose();
  };

  const discardChangesAndClose = async () => {
    if (attachmentState.copying || attachmentState.mutating) {
      notifications.show({
        title: "Anexos em processamento",
        message: "Aguarde a conclusão da operação antes de descartar as alterações.",
        color: "orange",
        position: "bottom-right",
      });
      return;
    }

    try {
      if (attachmentState.draftId) {
        await window.api.attachments.discardDraft(attachmentState.draftId);
      }
      dispatch(resetBudgetAttachments("budget_form_edit"));
      requestClose();
      formClose();
    } catch (error) {
      notifications.show({
        title: "Não foi possível descartar os anexos",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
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

    void discardChangesAndClose();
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

  const budgetList = currentData?.items ?? [];
  const selectedStatus = statusOptions.find((status) => status.value === statusFilter);

  return (
    <div className={classes.page}>
      <header className={classes.header}>
        <div>
          <Title order={1} className={classes.title}>Orçamentos</Title>
          <Text c="dimmed" size="sm" mt={4}>Consulte, organize e gerencie seus orçamentos.</Text>
        </div>
      </header>

      <section className={classes.toolbar} aria-label="Pesquisa e filtros dos orçamentos">
        <TextInput
          className={classes.searchInput}
          size="md"
          placeholder="Buscar por ID ou anotações"
          aria-label="Buscar orçamentos por ID ou anotações"
          leftSection={<IconSearch size={17} />}
          value={search}
          onChange={(event) => dispatch(setSearch(event.currentTarget.value))}
        />
        <Select
          className={classes.statusFilter}
          size="md"
          aria-label="Filtrar orçamentos por status"
          placeholder="Todos os status"
          data={statusOptions.map(({ value, label }) => ({
            value: String(value),
            label,
          }))}
          renderOption={({ option }) => {
            const optionStatus = statusOptions.find(
              (status) => String(status.value) === option.value,
            );
            if (!optionStatus) return option.label;

            return (
              <Group
                gap="xs"
                wrap="nowrap"
                style={{ minWidth: 0, width: "100%" }}
              >
                <span
                  className={classes.statusIndicator}
                  style={{
                    backgroundColor: `var(--mantine-color-${optionStatus.color}-4)`,
                  }}
                />
                <span className={classes.statusOptionLabel}>{option.label}</span>
              </Group>
            );
          }}
          value={statusFilter === null ? null : String(statusFilter)}
          onChange={(value) => dispatch(setStatusFilter(
            statusOptions.find((status) => String(status.value) === value)?.value ?? null,
          ))}
          clearable
          leftSection={selectedStatus ? (
            <span
              className={classes.statusIndicator}
              style={{ backgroundColor: `var(--mantine-color-${selectedStatus.color}-4)` }}
            />
          ) : undefined}
          styles={{ input: { textOverflow: "ellipsis" } }}
        />
        <Button
          variant="default"
          size="md"
          leftSection={<IconEraser size={17} />}
          disabled={!search && statusFilter === null}
          onClick={() => dispatch(clearFilters())}
        >
          Limpar filtros
        </Button>
      </section>

      <List
        budgets={budgetList}
        totalCount={currentData?.totalCount ?? 0}
        pageSize={currentData?.pageSize ?? 20}
        page={currentData?.page ?? page}
        onPageChange={(nextPage) => dispatch(setPage(nextPage))}
        open={formOpen}
        searchQuery={normalizedSearch}
        loading={isFetching || search.trim() !== normalizedSearch}
      />
      {/* modal que mostra o formulário do orçamento */}
      <Modal
        size="100%"
        opened={formOpened}
        onClose={requestCloseModal}
        title="Informações do Orçamento"
        classNames={{
          inner: "app-modal-inner",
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
          {formOpened && (
            <BudgetForm
              scope="budget_form_edit"
              close={requestCloseModal}
            />
          )}
        </>
      </Modal>
    </div>
  )
}

export default Budgets