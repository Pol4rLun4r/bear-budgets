import { useEffect, useMemo, useState } from "react";

// mantine
import { useDebouncedValue, useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  Box,
  Button,
  CopyButton,
  Group,
  Modal,
  Select,
  Text,
  TextInput,
  Title,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { IconCheck, IconCopy, IconEraser, IconSearch } from "@tabler/icons-react";

// components
import BudgetForm from "../budgetForm/@BudgetForm.tsx";
import ButtonHandleBudget from "../budgetForm/components/quotationInfo/ButtonHandleBudget.tsx";
import QuotationAttachments from "../budgetForm/components/quotationInfo/QuotationAttachments.tsx";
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
import createBudgetClasses from "../CreateBudgetPage.module.css";
import classes from "./Budgets.module.css";

const Budgets = () => {
  const [formOpened, { open: formOpen, close: formClose }] = useDisclosure(false);
  const [requestOpened, { open: requestOpen, close: requestClose }] = useDisclosure(false);
  const dispatch = useAppDispatch();
  const search = useAppSelector((state) => state.budgets.search);
  const statusFilter = useAppSelector((state) => state.budgets.statusFilter);
  const page = useAppSelector((state) => state.budgets.page);
  const aliases = useAppSelector((state) => state.quotationStatusAliases.value);
  const budgetHeaderPosition = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderPosition ?? "top",
  );
  const budgetAttachmentsPosition = useAppSelector(
    (state) => state.settings.value?.interface.budgetAttachmentsPosition ?? "itemActions",
  );
  const saveContinueIconOnly = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderSaveContinueIconOnly ?? false,
  );
  const savePrimaryIconOnly = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderSavePrimaryIconOnly ?? false,
  );
  const statusOptions = Object.values(quotationStatusOptions).map((status) => ({
    ...status,
    label: aliases[status.value] ?? status.label,
  }));
  const [debouncedSearch] = useDebouncedValue(search, 250);
  const normalizedSearch = debouncedSearch.trim();
  const [linkedOrdersData, setLinkedOrdersData] = useState<{
    quotationIdsKey: string;
    orders: Order[];
  } | null>(null);
  const [linkedOrdersErrorKey, setLinkedOrdersErrorKey] = useState<string | null>(null);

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

  const quotationIds = useMemo(
    () => currentData?.items.flatMap(({ id }) => id === undefined ? [] : [id]) ?? [],
    [currentData],
  );
  const quotationIdsKey = quotationIds.join(",");

  useEffect(() => {
    let active = true;
    if (quotationIds.length === 0) return () => {
      active = false;
    };

    window.api.orders.list({ linkedQuotationIds: quotationIds })
      .then((result) => {
        if (!result.success) throw new Error(result.data);
        if (active) {
          setLinkedOrdersData({ quotationIdsKey, orders: result.data });
          setLinkedOrdersErrorKey(null);
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLinkedOrdersErrorKey(quotationIdsKey);

        notifications.show({
          title: "Não foi possível carregar os pedidos vinculados",
          message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
          color: "red",
          position: "bottom-right",
        });
      });

    return () => {
      active = false;
    };
  }, [quotationIds, quotationIdsKey]);

  const linkedOrdersLoading = quotationIds.length > 0
    && linkedOrdersData?.quotationIdsKey !== quotationIdsKey
    && linkedOrdersErrorKey !== quotationIdsKey;
  const linkedOrdersByQuotation = useMemo(() => {
    const grouped: Record<number, Order[]> = {};
    const orders = linkedOrdersData?.quotationIdsKey === quotationIdsKey
      ? linkedOrdersData.orders
      : [];
    for (const order of orders) {
      if (order.linked_quotation_id === null) continue;
      (grouped[order.linked_quotation_id] ??= []).push(order);
    }
    return grouped;
  }, [linkedOrdersData, quotationIdsKey]);
  
  const hasChanges = useAppSelector(selectBudgetEditHasChanges);
  const quotationId = useAppSelector(
    (state) => state.budgetForm.quotationInfo.budget_form_edit.id,
  );
  const formattedQuotationId = quotationId === undefined
    ? null
    : String(quotationId);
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
  const editBudgetHeader = (
    <Group
      justify="space-between"
      w="100%"
      wrap="wrap"
      gap="sm"
      data-testid="edit-budget-header"
    >
      <Group gap={4} wrap="nowrap" data-testid="edit-budget-id">
        <Text component="span" className={createBudgetClasses.title} fw={700} c="dimmed">
          ID
        </Text>
        {formattedQuotationId && (
          <CopyButton value={formattedQuotationId} timeout={1200}>
            {({ copied, copy }) => (
              <Tooltip
                label={copied ? "ID copiado" : "Clique para copiar o ID"}
                withArrow
                withinPortal
              >
                <UnstyledButton
                  type="button"
                  onClick={copy}
                  aria-label={copied
                    ? "ID do orçamento copiado"
                    : `Copiar ID do orçamento ${formattedQuotationId}`}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: copied
                      ? "var(--mantine-color-teal-6)"
                      : "var(--mantine-color-text)",
                    cursor: "pointer",
                  }}
                >
                  <Text component="span" className={createBudgetClasses.title} fw={700} c="inherit">
                    {formattedQuotationId}
                  </Text>
                  {copied
                    ? <IconCheck size={24} aria-hidden="true" />
                    : <IconCopy size={24} aria-hidden="true" />}
                </UnstyledButton>
              </Tooltip>
            )}
          </CopyButton>
        )}
      </Group>
      <Group gap="xs" wrap="nowrap">
        {budgetAttachmentsPosition === "saveButtons" && (
          <Box w={160}>
            <QuotationAttachments scope="budget_form_edit" buttonHeight={42} />
          </Box>
        )}
        <ButtonHandleBudget
          scope="budget_form_edit"
          close={requestCloseModal}
          saveAndContinueIconOnly={saveContinueIconOnly}
          saveIconOnly={savePrimaryIconOnly}
        />
      </Group>
    </Group>
  );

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
        linkedOrdersByQuotation={linkedOrdersByQuotation}
        linkedOrdersLoading={linkedOrdersLoading}
      />
      {/* modal que mostra o formulário do orçamento */}
      <Modal
        size="100%"
        opened={formOpened}
        onClose={requestCloseModal}
        title={budgetHeaderPosition === "top" ? editBudgetHeader : null}
        classNames={{
          inner: "app-modal-inner",
          content: budgetFormClasses.modalContent,
          body: budgetFormClasses.modalBody,
        }}
        styles={{
          header: {
            gap: "var(--mantine-spacing-sm)",
          },
          title: { flex: 1, minWidth: 0 },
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
            <Box style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
              <Box style={{ flex: 1, minHeight: 0 }}>
                <BudgetForm
                  scope="budget_form_edit"
                  close={requestCloseModal}
                  submitPlacement="external"
                  attachmentsPosition={budgetAttachmentsPosition}
                />
              </Box>
              {budgetHeaderPosition === "bottom" && (
                <Box mt="md">{editBudgetHeader}</Box>
              )}
            </Box>
          )}
        </>
      </Modal>
    </div>
  )
}

export default Budgets