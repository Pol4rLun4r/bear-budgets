import { useEffect, useRef, useState } from "react";

// mantine
import { Text } from "@mantine/core";

// components
import Items from "./components/itemTable/@ItemTable";
import QuotationInfo from './components/quotationInfo/@QuotationInfo';

// redux
import { BudgetFormScope } from "./store/@rootReducer";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { setMode } from "./store/itemTableSwitch.slice";
import { setTagEditingEnabled } from "./store/itemTable.slice";
import { initializeStatus } from "./store/quotationInfo.slice";

// styles
import classes from './budgetForm.module.css';

interface BudgetFormProps {
  close?: () => void;
  scope: BudgetFormScope;
  readOnly?: boolean;
  submitPlacement?: "inline" | "external";
  attachmentsPosition?: BudgetAttachmentsPosition;
}

const BudgetForm = ({
  scope,
  close,
  readOnly = false,
  submitPlacement = "inline",
  attachmentsPosition = "itemActions",
}: BudgetFormProps) => {
  const dispatch = useAppDispatch();
  const defaultSimpleMode = useAppSelector(
    (state) => state.settings.value?.interface.budgetTable.defaultSimpleMode ?? true,
  );
  const defaultTagEditingEnabled = useAppSelector(
    (state) => state.settings.value?.interface.budgetTable.defaultTagEditingEnabled ?? true,
  );
  const defaultQuotationStatus = useAppSelector(
    (state) => state.settings.value?.interface.budgetTable.defaultQuotationStatus ?? 0,
  );
  const settingsLoadStatus = useAppSelector((state) => state.settings.loadStatus);
  const initializedTagScope = useRef<BudgetFormScope | null>(null);
  const [initialSimpleMode] = useState(defaultSimpleMode);

  useEffect(() => {
    dispatch(setMode(initialSimpleMode));
  }, [dispatch, initialSimpleMode]);

  useEffect(() => {
    if (settingsLoadStatus === "idle" || settingsLoadStatus === "loading") return;
    if (initializedTagScope.current === scope) return;

    dispatch(setTagEditingEnabled({ scope, enabled: defaultTagEditingEnabled }));
    initializedTagScope.current = scope;
  }, [dispatch, scope, defaultTagEditingEnabled, settingsLoadStatus]);

  useEffect(() => {
    if (scope !== "budget_form_create") {
      return;
    }
    if (settingsLoadStatus === "idle" || settingsLoadStatus === "loading") return;

    dispatch(initializeStatus({ scope, data: defaultQuotationStatus }));
  }, [dispatch, scope, defaultQuotationStatus, settingsLoadStatus]);

  return (
    <div className={classes.container}>
      {readOnly && (
        <Text w="100%" ta="left" c="blue" size="sm" mb="sm">
          Alterações feitas nesta tela não serão salvas. Para editar o orçamento, acesse a tela de orçamentos.
        </Text>
      )}
      <QuotationInfo
        scope={scope}
        close={close}
        readOnly={readOnly}
        showSubmitButton={submitPlacement === "inline"}
        attachmentsPosition={attachmentsPosition}
      />
      <Items
        scope={scope}
        attachmentsReadOnly={readOnly}
        attachmentsPosition={attachmentsPosition}
      />
    </div>
  )
}

export default BudgetForm;