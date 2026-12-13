import { useEffect, useRef } from "react";

// mantine
import {
  Box,
  Button,
  CopyButton,
  Divider,
  Group,
  Modal,
  Popover,
  SegmentedControl,
  Stack,
  Text,
  Title,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useDisclosure } from "@mantine/hooks";
import {
  IconAdjustments,
  IconArrowsSort,
  IconCheck,
  IconChevronDown,
  IconColumns3,
  IconCopy,
  IconLayoutBottombar,
  IconReceipt,
  IconTag,
} from "@tabler/icons-react";

// components
import ButtonHandleBudget from "./budgetForm/components/quotationInfo/ButtonHandleBudget";
import BudgetForm from "./budgetForm/@BudgetForm";
import QuotationAttachments from "./budgetForm/components/quotationInfo/QuotationAttachments";
import BudgetSummaryOrderModal from "./budgetForm/components/itemTable/header/BudgetSummaryOrderModal";
import SettingsModal from "@/features/settings/SettingsModal";
import SettingsOption from "@/features/settings/components/SettingsOption";

// redux
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { useGetNextQuotationIdQuery } from "./budgetForm/store/quotation.api";
import { updateSettings } from "@/features/settings/store/settings.slice";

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
  const dispatch = useAppDispatch();
  const quotationId = useAppSelector(
    (state) => state.budgetForm.quotationInfo.budget_form_create.id,
  );
  const budgetHeaderPosition = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderPosition ?? "top",
  );
  const budgetCustomizationPosition = useAppSelector(
    (state) => state.settings.value?.interface.budgetCustomizationPosition ?? "right",
  );
  const budgetAttachmentsPosition = useAppSelector(
    (state) => state.settings.value?.interface.budgetAttachmentsPosition ?? "itemActions",
  );
  const showCreateOrderButton = useAppSelector(
    (state) => state.settings.value?.interface.showCreateOrderButton ?? false,
  );
  const showBudgetHeaderTitle = useAppSelector(
    (state) => state.settings.value?.interface.showBudgetHeaderTitle ?? true,
  );
  const showBudgetHeaderDescription = useAppSelector(
    (state) => state.settings.value?.interface.showBudgetHeaderDescription ?? true,
  );
  const showCopiedFieldFeedback = useAppSelector(
    (state) => state.settings.value?.interface.showCopiedFieldFeedback ?? false,
  );
  const customizationIconOnly = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderCustomizationIconOnly ?? false,
  );
  const saveContinueIconOnly = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderSaveContinueIconOnly ?? false,
  );
  const savePrimaryIconOnly = useAppSelector(
    (state) => state.settings.value?.interface.budgetHeaderSavePrimaryIconOnly ?? false,
  );
  const headerRef = useRef<HTMLDivElement>(null);
  const pendingSettingsWrites = useAppSelector((state) => state.settings.pendingWrites);
  const {
    currentData: nextQuotationId,
    isError: previewFailed,
    isLoading: previewLoading,
    refetch: refetchNextQuotationId,
  } = useGetNextQuotationIdQuery();
  const [defaultsOpened, { open: openDefaults, close: closeDefaults }] = useDisclosure(false);
  const [tableOpened, { open: openTable, close: closeTable }] = useDisclosure(false);
  const [statusOpened, { open: openStatus, close: closeStatus }] = useDisclosure(false);
  const [summaryOrderOpened, { open: openSummaryOrder, close: closeSummaryOrder }] =
    useDisclosure(false);
  const [headerSettingsOpened, { open: openHeaderSettings, close: closeHeaderSettings }] =
    useDisclosure(false);
  const [customizationOpened, { toggle: toggleCustomization, close: closeCustomization }] =
    useDisclosure(false);

  useEffect(() => {
    const headerElement = headerRef.current;
    if (budgetHeaderPosition !== "bottom" || !headerElement) return;

    const updateNotificationPosition = () => {
      const headerTop = headerElement.getBoundingClientRect().top;
      const bottomOffset = Math.max(0, window.innerHeight - headerTop + 16);
      document.body.dataset.createBudgetHeaderPosition = "bottom";
      document.body.style.setProperty(
        "--create-budget-notifications-bottom",
        `${bottomOffset}px`,
      );
    };

    updateNotificationPosition();
    const resizeObserver = new ResizeObserver(updateNotificationPosition);
    resizeObserver.observe(headerElement);
    window.addEventListener("resize", updateNotificationPosition);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateNotificationPosition);
      delete document.body.dataset.createBudgetHeaderPosition;
      document.body.style.removeProperty("--create-budget-notifications-bottom");
    };
  }, [budgetHeaderPosition]);

  const displayedQuotationId = quotationId ?? nextQuotationId;
  const formattedQuotationId = displayedQuotationId === undefined
    ? null
    : String(displayedQuotationId);

  const changeBudgetHeaderPosition = async (position: BudgetHeaderPosition) => {
    try {
      await dispatch(updateSettings({
        interface: { budgetHeaderPosition: position },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a posição do cabeçalho",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeBudgetCustomizationPosition = async (
    position: BudgetCustomizationPosition,
  ) => {
    try {
      await dispatch(updateSettings({
        interface: { budgetCustomizationPosition: position },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a posição da customização",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeBudgetAttachmentsPosition = async (position: BudgetAttachmentsPosition) => {
    try {
      await dispatch(updateSettings({
        interface: { budgetAttachmentsPosition: position },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a posição dos anexos",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeCreateOrderButtonVisibility = async (show: boolean) => {
    try {
      await dispatch(updateSettings({
        interface: { showCreateOrderButton: show },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a personalização",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeBudgetHeaderTitleVisibility = async (show: boolean) => {
    try {
      await dispatch(updateSettings({
        interface: { showBudgetHeaderTitle: show },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a personalização",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeBudgetHeaderDescriptionVisibility = async (show: boolean) => {
    try {
      await dispatch(updateSettings({
        interface: { showBudgetHeaderDescription: show },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a personalização",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeCopiedFieldFeedbackVisibility = async (show: boolean) => {
    try {
      await dispatch(updateSettings({
        interface: { showCopiedFieldFeedback: show },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a preferência de cópia",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const changeHeaderButtonIconOnly = async (
    preference:
      | "budgetHeaderCustomizationIconOnly"
      | "budgetHeaderSaveContinueIconOnly"
      | "budgetHeaderSavePrimaryIconOnly",
    iconOnly: boolean,
  ) => {
    try {
      await dispatch(updateSettings({
        interface: { [preference]: iconOnly },
      })).unwrap();
    } catch (error) {
      notifications.show({
        title: "Não foi possível salvar a personalização",
        message: error instanceof Error ? error.message : "Ocorreu um erro desconhecido.",
        color: "red",
        position: "bottom-right",
      });
    }
  };

  const customizationButton = (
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
        <Tooltip label="Customização do orçamento" withArrow disabled={!customizationIconOnly}>
          <Button
            data-testid="budget-customization-button"
            variant="default"
            size="md"
            radius="lg"
            leftSection={customizationIconOnly ? undefined : <IconAdjustments size={17} />}
            rightSection={customizationIconOnly ? undefined : <IconChevronDown size={15} />}
            aria-label="Abrir customização do orçamento"
            aria-expanded={customizationOpened}
            onClick={toggleCustomization}
          >
            {customizationIconOnly ? <IconAdjustments size={22} aria-hidden="true" /> : "Customização"}
          </Button>
        </Tooltip>
      </Popover.Target>
      <Popover.Dropdown p="sm" w={280}>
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
            leftSection={<IconLayoutBottombar size={17} />}
            onClick={() => {
              closeCustomization();
              openHeaderSettings();
            }}
          >
            Cabeçalho
          </Button>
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
          <Button
            variant="subtle"
            color="gray"
            size="sm"
            justify="flex-start"
            leftSection={<IconArrowsSort size={17} />}
            onClick={() => {
              closeCustomization();
              openSummaryOrder();
            }}
          >
            Ordem dos cards
          </Button>
          <Divider my={4} />
          <SettingsOption
            label="Feedback visual de cópia"
            description="Mantém um check nos campos copiados durante esta sessão."
            checked={showCopiedFieldFeedback}
            disabled={pendingSettingsWrites > 0}
            onChange={(checked) => void changeCopiedFieldFeedbackVisibility(checked)}
          />
        </Stack>
      </Popover.Dropdown>
    </Popover>
  );

  const header = (
    <Group
      ref={headerRef}
      data-testid="create-budget-header"
      justify="space-between"
      align="center"
      wrap="wrap"
      gap="md"
    >
      <div>
        <Group align="center" gap="md" wrap="wrap">
          {budgetCustomizationPosition === "beforeTitle" && customizationButton}
          {showBudgetHeaderTitle && (
            <Title
              order={1}
              className={classes.title}
              data-testid="create-budget-title"
            >
              Criar orçamento:
            </Title>
          )}
          {formattedQuotationId ? (
            <Group gap="xs" data-testid="create-budget-id">
              <Text component="span" className={classes.title} fw={700} c="dimmed">
                ID
              </Text>
              <CopyButton value={formattedQuotationId} timeout={1200}>
                {({ copied, copy }) => (
                  <Tooltip
                    label={copied ? "ID copiado" : "Clique para copiar o ID"}
                    withArrow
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
                      <Text component="span" className={classes.title} fw={700} c="inherit">
                        {formattedQuotationId}
                      </Text>
                      {copied
                        ? <IconCheck size={24} aria-hidden="true" />
                        : <IconCopy size={24} aria-hidden="true" />}
                    </UnstyledButton>
                  </Tooltip>
                )}
              </CopyButton>
            </Group>
          ) : previewLoading ? (
            <Text size="xs" c="dimmed">Carregando prévia do próximo ID...</Text>
          ) : (
            <Group gap="xs">
              <Text size="xs" c="red" role="alert">
                {previewFailed
                  ? "Não foi possível carregar a prévia do ID."
                  : "A prévia do próximo ID ainda não está disponível."}
              </Text>
              <Button variant="subtle" size="compact-xs" onClick={() => void refetchNextQuotationId()}>
                Tentar novamente
              </Button>
            </Group>
          )}
          {budgetCustomizationPosition === "afterId" && customizationButton}
        </Group>
        {showBudgetHeaderDescription && (
          <Text c="dimmed" size="sm" mt={4}>
            Preencha as informações para criar um novo orçamento.
          </Text>
        )}
      </div>
      <Group gap="xs">
        {budgetCustomizationPosition === "right" && customizationButton}
        {budgetAttachmentsPosition === "saveButtons" && (
          <Box w={160}>
            <QuotationAttachments scope="budget_form_create" buttonHeight={42} />
          </Box>
        )}
        <ButtonHandleBudget
          scope="budget_form_create"
          saveAndContinueIconOnly={saveContinueIconOnly}
          saveIconOnly={savePrimaryIconOnly}
        />
      </Group>
    </Group>
  );

  return (
    <Stack
      data-testid="create-budget-page"
      w="100%"
      h="100%"
      gap="md"
      style={{ minWidth: 0, minHeight: 0 }}
    >
      {budgetHeaderPosition === "top" && header}
      <Box data-testid="create-budget-form" style={{ flex: 1, minHeight: 0 }}>
        <BudgetForm
          scope="budget_form_create"
          submitPlacement="external"
          attachmentsPosition={budgetAttachmentsPosition}
        />
      </Box>
      {budgetHeaderPosition === "bottom" && header}
      <Modal
        opened={headerSettingsOpened}
        onClose={closeHeaderSettings}
        title="Cabeçalho do orçamento"
        size="lg"
        centered
      >
        <Stack gap="sm">
          <Stack gap="xs" w="100%">
            <Stack gap={4}>
              <Text size="md" fw={500}>Posição do cabeçalho</Text>
              <Text size="sm" c="dimmed">
                Escolha onde o cabeçalho aparece na tela de criação.
              </Text>
            </Stack>
            <SegmentedControl
              aria-label="Posição do cabeçalho"
              fullWidth
              radius="lg"
              value={budgetHeaderPosition}
              disabled={pendingSettingsWrites > 0}
              data={[
                { label: "Parte superior", value: "top" },
                { label: "Parte inferior", value: "bottom" },
              ]}
              onChange={(value) => {
                if (value === "top" || value === "bottom") {
                  void changeBudgetHeaderPosition(value);
                }
              }}
            />
          </Stack>
          <Divider />
          <Stack gap="xs" w="100%">
            <Stack gap={4}>
              <Text size="md" fw={500}>Posição da customização</Text>
              <Text size="sm" c="dimmed">
                Escolha onde o botão aparece em relação ao título e ao ID.
              </Text>
            </Stack>
            <SegmentedControl
              aria-label="Posição da customização"
              fullWidth
              radius="lg"
              value={budgetCustomizationPosition}
              disabled={pendingSettingsWrites > 0}
              data={[
                { label: "Antes do título", value: "beforeTitle" },
                { label: "Depois do ID", value: "afterId" },
                { label: "À direita", value: "right" },
              ]}
              onChange={(value) => {
                if (
                  value === "right" ||
                  value === "beforeTitle" ||
                  value === "afterId"
                ) {
                  void changeBudgetCustomizationPosition(value);
                }
              }}
            />
          </Stack>
          <Divider />
          <Stack gap="xs" w="100%">
            <Stack gap={4}>
              <Text size="md" fw={500}>Posição do botão de anexos</Text>
              <Text size="sm" c="dimmed">
                Escolha onde o botão de anexos aparece durante a criação do orçamento.
              </Text>
            </Stack>
            <SegmentedControl
              aria-label="Posição do botão de anexos"
              fullWidth
              radius="lg"
              value={budgetAttachmentsPosition}
              disabled={pendingSettingsWrites > 0}
              data={[
                { label: "Padrão", value: "itemActions" },
                { label: "Junto ao frete", value: "quotationFreight" },
                { label: "Junto ao salvamento", value: "saveButtons" },
              ]}
              onChange={(value) => {
                if (
                  value === "itemActions" ||
                  value === "quotationFreight" ||
                  value === "saveButtons"
                ) {
                  void changeBudgetAttachmentsPosition(value);
                }
              }}
            />
          </Stack>
          <Divider />
          <SettingsOption
            label="Exibir botão Criar pedido"
            description="Mostra a opção de criar um pedido diretamente pelo orçamento."
            checked={showCreateOrderButton}
            disabled={pendingSettingsWrites > 0}
            focused
            onChange={(checked) => void changeCreateOrderButtonVisibility(checked)}
          />
          <Divider />
          <SettingsOption
            label="Exibir título"
            description="O ID do orçamento continua visível mesmo com o título oculto."
            checked={showBudgetHeaderTitle}
            disabled={pendingSettingsWrites > 0}
            focused
            onChange={(checked) => void changeBudgetHeaderTitleVisibility(checked)}
          />
          <Divider />
          <SettingsOption
            label="Exibir descrição"
            description="Mostra o texto auxiliar abaixo do título do orçamento."
            checked={showBudgetHeaderDescription}
            disabled={pendingSettingsWrites > 0}
            focused
            onChange={(checked) => void changeBudgetHeaderDescriptionVisibility(checked)}
          />
          <Divider />
          <SettingsOption
            label="Customização apenas com ícone"
            description="Oculta o texto do botão Customização no cabeçalho."
            checked={customizationIconOnly}
            disabled={pendingSettingsWrites > 0}
            focused
            onChange={(checked) => void changeHeaderButtonIconOnly("budgetHeaderCustomizationIconOnly", checked)}
          />
          <Divider />
          <SettingsOption
            label="Salvar e continuar apenas com ícone"
            description="Oculta o texto do botão Salvar e continuar."
            checked={saveContinueIconOnly}
            disabled={pendingSettingsWrites > 0}
            focused
            onChange={(checked) => void changeHeaderButtonIconOnly("budgetHeaderSaveContinueIconOnly", checked)}
          />
          <Divider />
          <SettingsOption
            label="Criar orçamento apenas com ícone"
            description="Oculta o texto do botão principal de criação."
            checked={savePrimaryIconOnly}
            disabled={pendingSettingsWrites > 0}
            focused
            onChange={(checked) => void changeHeaderButtonIconOnly("budgetHeaderSavePrimaryIconOnly", checked)}
          />
        </Stack>
      </Modal>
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
      <BudgetSummaryOrderModal
        opened={summaryOrderOpened}
        onClose={closeSummaryOrder}
      />
    </Stack>
  )
}

export default CreateBudget;