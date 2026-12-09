// mantine
import { Stepper } from "@mantine/core";
import { useEffect } from "react";

// redux
import type { ItemFormScope } from "./store/itemForm.slice";
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import { getStepState } from "./store/itemForm.selectors";
import { setSwitchModes } from "./store/switch.slice";

// styles
import classes from "./ItemFormModal.module.css";

// components
import ItemReference from "./components/itemReference/@ItemReference";
import ItemValues from "./components/ItemValues/@ItemValues";

interface ItemFormProps {
  opened: boolean,
  scope: ItemFormScope,
  showInlineCalc?: boolean,
  searchResultsTarget?: HTMLElement | null,
}

const ItemForm = ({
  opened,
  scope,
  showInlineCalc = true,
  searchResultsTarget,
}: ItemFormProps) => {
  const dispatch = useAppDispatch();
  const step = useAppSelector((state) => getStepState(state, scope));
  const referenceDefaultSimpleMode = useAppSelector(
    (state) => state.settings.value?.interface.itemForm.itemReference.defaultSimpleMode ?? false,
  );
  const valuesDefaultSimpleMode = useAppSelector(
    (state) => state.settings.value?.interface.itemForm.itemValues.defaultSimpleMode ?? false,
  );

  useEffect(() => {
    if (!opened) return;

    dispatch(setSwitchModes({
      item_reference: referenceDefaultSimpleMode,
      item_values: valuesDefaultSimpleMode,
    }));
  }, [dispatch, opened, referenceDefaultSimpleMode, valuesDefaultSimpleMode]);

  return (
    <Stepper
      className={classes.stepper}
      active={step}
      size="xs"
      iconSize={28}
      contentPadding={6}
      radius="xl"
    >
      <Stepper.Step label="Dados básicos" description="Informações iniciais do item" >
        <ItemReference scope={scope} searchResultsTarget={searchResultsTarget} />
      </Stepper.Step>
      <Stepper.Step label="Valores" description="Defina os valores do item">
        <ItemValues scope={scope} showInlineCalc={showInlineCalc} />
      </Stepper.Step>
    </Stepper>
  )
}

export default ItemForm;