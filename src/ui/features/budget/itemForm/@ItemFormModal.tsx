// mantine
import {
    ActionIcon,
    Box,
    Divider,
    Group,
    Modal,
    Paper,
    Popover,
    ScrollArea,
    Stack,
    Text,
} from "@mantine/core";
import { useCallback, useMemo, useState } from "react";
import { IconHelpCircle, IconSearch } from "@tabler/icons-react";

// redux
import { useAppSelector } from "@/app/reduxHooks";
import type { ItemFormScope } from "./store/itemForm.slice";
import { BudgetFormScope } from "../budgetForm/store/@rootReducer";
import {
    getSimpleModeVisibleValuesFields,
    getItemFormState,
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
import { createCalculations } from "./utils/createCalculations";

const calculationOrder = [
    "Total sem impostos",
    "Acréscimo de IPI",
    "Acréscimo de ST",
    "Total com impostos",
    "Frete de compra antes da margem",
    "Frete de envio antes da margem",
    "Valor da margem",
    "Total com margem",
    "Valor extra + Fretes",
    "Total sem desconto",
    "Desconto",
    "Margem c/ desconto",
    "Total completo",
    "Valor unitário final",
];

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
    const { item_reference, item_values, toggleStMode } = useAppSelector(
        (state) => getItemFormState(state, scope),
    );
    const simpleMode = useAppSelector(getSwitchModeValuesForm);
    const simpleModeVisibleFields = useAppSelector(getSimpleModeVisibleValuesFields);
    const showAsideCalc =
        step === 1 &&
        hasVisibleCalculationSummary(simpleMode, simpleModeVisibleFields);
    const showDetailsCalc =
        showAsideCalc && hasVisibleCalculationDetails(simpleMode, simpleModeVisibleFields);
    const hasSearchTerm = Boolean(
        item_reference.description?.trim() ||
        item_reference.internal_code?.trim() ||
        item_reference.manufacturer_code?.trim(),
    );
    const showSearchResults = step === 0 && !item_reference.id && hasSearchTerm;
    const [searchResultsTarget, setSearchResultsTarget] = useState<HTMLDivElement | null>(null);
    const [calculationHelpOpened, setCalculationHelpOpened] = useState(false);
    const setSearchResultsRef = useCallback((element: HTMLDivElement | null) => {
        setSearchResultsTarget(element);
    }, []);
    const calculationGuide = useMemo(
        () =>
            createCalculations({
                itemValues: item_values,
                switchStMode: toggleStMode,
                isVisible: () => true,
            }),
        [item_values, toggleStMode],
    );
    const orderedCalculationGuide = useMemo(
        () =>
            [...calculationGuide].sort(
                (first, second) =>
                    calculationOrder.indexOf(first.label)
                    - calculationOrder.indexOf(second.label),
            ),
        [calculationGuide],
    );

    return (
        <Modal.Root
            opened={opened}
            onClose={onClose}
            size="lg"
            padding={0}
            radius="lg"
            classNames={{
                inner: `${classes.inner} app-modal-inner`,
                content: showSearchResults
                    ? `${classes.content} ${classes.contentWithSearch}`
                    : classes.content,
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
                            <Popover
                                opened={calculationHelpOpened}
                                onChange={setCalculationHelpOpened}
                                position="bottom-end"
                                withinPortal
                                withArrow
                                shadow="md"
                            >
                                <Popover.Target>
                                    <ActionIcon
                                        type="button"
                                        size="sm"
                                        variant="subtle"
                                        color="gray"
                                        aria-label="Como funciona o cálculo deste item"
                                        aria-expanded={calculationHelpOpened}
                                        onClick={() =>
                                            setCalculationHelpOpened((current) => !current)
                                        }
                                    >
                                        <IconHelpCircle size={24} />
                                    </ActionIcon>
                                </Popover.Target>
                                <Popover.Dropdown p="sm" w={360} maw="calc(100vw - 2rem)">
                                    <Stack gap="xs">
                                        <Text size="sm" fw={700}>
                                            Ordem do cálculo
                                        </Text>
                                        <Text size="xs" c="dimmed">
                                            As etapas aparecem na ordem em que entram no cálculo, com os resultados atuais deste item.
                                            {item_values.purchase_shipping_before_markup
                                                ? " O frete de compra compõe a base da margem."
                                                : " O frete de compra é somado após a margem."}
                                            {item_values.customer_shipping_before_markup
                                                ? " O frete de envio compõe a base da margem."
                                                : " O frete de envio é somado após a margem."}
                                            {simpleMode
                                                ? " Campos ocultos pelo modo simples também entram no cálculo se tiverem valores preenchidos."
                                                : ""}
                                        </Text>
                                        <Divider />
                                        <ScrollArea.Autosize mah="min(60vh, 28rem)" type="auto">
                                            <Stack gap="xs">
                                                {orderedCalculationGuide.map((calculation, index) => (
                                                    <Group
                                                        key={calculation.label}
                                                        justify="space-between"
                                                        gap="xs"
                                                        wrap="nowrap"
                                                    >
                                                        <Group
                                                            gap="xs"
                                                            wrap="nowrap"
                                                            style={{ minWidth: 0 }}
                                                        >
                                                            <Text
                                                                size="xs"
                                                                fw={700}
                                                                c="violet"
                                                                w={20}
                                                                ta="center"
                                                            >
                                                                {index + 1}.
                                                            </Text>
                                                            <Text size="xs" fw={600}>
                                                                {calculation.label}
                                                            </Text>
                                                        </Group>
                                                        <Text size="xs" fw={600} ta="right">
                                                            {calculation.percentageValue
                                                                ? `${calculation.value} · ${calculation.percentageValue}`
                                                                : calculation.value}
                                                        </Text>
                                                    </Group>
                                                ))}
                                            </Stack>
                                        </ScrollArea.Autosize>
                                    </Stack>
                                </Popover.Dropdown>
                            </Popover>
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
                                searchResultsTarget={searchResultsTarget}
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
                    {opened && showSearchResults && (
                        <Paper
                            className={`${classes.aside} ${classes.asideDetails} ${classes.searchAside}`}
                            radius="lg"
                            p="md"
                            withBorder
                        >
                            <Group gap="xs" mb="sm">
                                <span className={classes.searchIcon}>
                                    <IconSearch size={16} />
                                </span>
                                <Text size="sm" fw={700}>Resultados da busca</Text>
                            </Group>
                            <div ref={setSearchResultsRef} className={classes.searchResults} />
                        </Paper>
                    )}
                </Box>
            </Modal.Content>
        </Modal.Root>
    );
};

export default ItemFormModal;
