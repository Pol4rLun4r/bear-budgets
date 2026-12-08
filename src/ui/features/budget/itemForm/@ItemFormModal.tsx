// mantine
import { Box, Group, Modal, ScrollArea } from "@mantine/core";

// redux
import { useAppSelector } from "@/app/reduxHooks";
import type { ItemFormScope } from "./store/itemForm.slice";
import { BudgetFormScope } from "../budgetForm/store/@rootReducer";
import {
    getSimpleModeVisibleValuesFields,
    getStepState,
    getSwitchModeValuesForm,
} from "./store/itemForm.selectors";

// components
import ItemForm from "./@ItemForm";
import HiddenContentWarning from "./components/HiddenContentWarning";
import CalcAside from "./components/ItemValues/CalcAside";
import StepsButtons from "./components/StepsButtons";
import SwitchMode from "./components/SwitchMode";

// styles
import classes from "./ItemFormModal.module.css";

// utils
import hasVisibleCalculationSummary, {
    hasVisibleCalculationDetails,
} from "./utils/hasVisibleCalculationSummary";

interface ItemFormModalProps {
    opened: boolean;
    onClose: () => void;
    title: string;
    scope: ItemFormScope;
    budgetScope: BudgetFormScope;
}

const ItemFormModal = ({
    opened,
    onClose,
    title,
    scope,
    budgetScope,
}: ItemFormModalProps) => {
    const step = useAppSelector((state) => getStepState(state, scope));
    const simpleMode = useAppSelector(getSwitchModeValuesForm);
    const simpleModeVisibleFields = useAppSelector(getSimpleModeVisibleValuesFields);
    const showAsideCalc =
        step === 1 &&
        hasVisibleCalculationSummary(simpleMode, simpleModeVisibleFields);
    const showDetailsCalc =
        showAsideCalc && hasVisibleCalculationDetails(simpleMode, simpleModeVisibleFields);

    return (
        <Modal.Root
            opened={opened}
            onClose={onClose}
            centered
            size="lg"
            padding={0}
            radius="lg"
            classNames={{
                inner: `${classes.inner} app-modal-inner`,
                content: classes.content,
            }}
        >
            <Modal.Overlay backgroundOpacity={0.55} />
            <Modal.Content radius="lg">
                <HiddenContentWarning scope={scope} />
                <Box className={classes.formPane}>
                    <Modal.Header className={classes.header} px="lg" py="xs">
                        <Modal.Title>{title}</Modal.Title>
                        <Group gap="sm" wrap="nowrap">
                            <SwitchMode mode={step === 0 ? "item_reference" : "item_values"} />
                            <Modal.CloseButton size="sm" aria-label="Fechar formulário" />
                        </Group>
                    </Modal.Header>
                    <Modal.Body px="lg" pt={0} pb={0}>
                        <ScrollArea
                            className={classes.formScrollArea}
                            type="auto"
                            scrollbars="y"
                            scrollbarSize={6}
                            classNames={{ thumb: classes.scrollThumb }}
                        >
                            <ItemForm
                                opened={opened}
                                scope={scope}
                                showInlineCalc={false}
                            />
                        </ScrollArea>
                    </Modal.Body>
                    <Box className={classes.footer}>
                        <StepsButtons
                            scope={scope}
                            closeModal={onClose}
                            budgetScope={budgetScope}
                        />
                    </Box>
                    <CalcAside
                        scope={scope}
                        mounted={opened && showDetailsCalc}
                        variant="details"
                        placement="left"
                    />
                    <CalcAside
                        scope={scope}
                        mounted={opened && showAsideCalc}
                        variant="primary"
                        placement="right"
                    />
                </Box>
            </Modal.Content>
        </Modal.Root>
    );
};

export default ItemFormModal;
