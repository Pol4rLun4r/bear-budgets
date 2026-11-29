// mantine
import { Button, Group, Menu, Modal, NumberInput, Paper, Select, SimpleGrid, Stack, Switch, Text, ThemeIcon, Tooltip } from "@mantine/core"
import { useDisclosure } from '@mantine/hooks';
import { useMemo, useState } from "react";
import dayjs from "dayjs";

// redux
import { BudgetFormScope } from "../../../store/@rootReducer";

// components
import ItemFormModal from "@/features/budget/itemForm/@ItemFormModal";
import CurrencyInput from "@/shared/inputs/CurrencyInput";
import SwitchMode from "./SwitchMode";
import DiscountTypeToggle from "@/features/budget/itemForm/components/ItemValues/inputs/DiscountTypeToggle";
import BoardingInput from "@/features/budget/itemForm/components/ItemValues/inputs/Boarding/BoardingInput";

// icons
import {
    IconChevronDown,
    IconCalendar,
    IconCircleFilled,
    IconCurrencyReal,
    IconPlus,
    IconPercentage,
    IconRotateClockwise,
    IconSettings,
    IconTrash,
    IconTruck,
    IconTag,
} from "@tabler/icons-react"
import { useAppDispatch, useAppSelector } from "@/app/reduxHooks";
import {
    diluteItemShipping,
    applyItemDiscount,
    getItemFreightDistributionBase,
    matchesItemTagTarget,
    replaceItemMarkup,
    resetItemTags,
    resetTable,
    updateItemDeliveryEstimate,
    type ItemTagTarget,
    type ItemShippingField,
} from "../../../store/itemTable.slice";
import { applyDefaultItemValues } from "@/features/budget/itemForm/store/itemForm.slice";
import { getMarkupOptions, isValidMarkupOptionValue } from "@/utils/markupList";
import { calendarDaysToBusinessDays } from "@/utils/boardingUtils";
import { getDeliveryTime } from "@/utils/deliveryTime";
import useCustomMargins from "@/hooks/useCustomMargins";

const isItemTagTarget = (
    value: string | null,
): value is ItemTagTarget => (
    value === "all"
    || value === "neutral"
    || value === "green"
    || value === "yellow"
    || value === "red"
);

const itemTagTargetColors: Record<ItemTagTarget, string> = {
    all: "violet",
    neutral: "gray",
    green: "green",
    yellow: "yellow",
    red: "red",
};

const isItemShippingField = (value: string | null): value is ItemShippingField =>
    value === "purchase_shipping" || value === "customer_shipping";

const itemShippingFieldLabels: Record<ItemShippingField, string> = {
    purchase_shipping: "frete de compra",
    customer_shipping: "frete de envio cobrado do cliente",
};

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
});

interface ButtonsProps {
    scope: BudgetFormScope;
    tagEditingEnabled: boolean;
    onTagEditingChange: (enabled: boolean) => void;
}

const Buttons = ({ scope, tagEditingEnabled, onTagEditingChange }: ButtonsProps) => {
    const [itemOpened, { open: itemOpen, close: itemClose }] = useDisclosure(false);
    const [deleteOpened, { open: deleteOpen, close: deleteClose }] = useDisclosure(false);
    const [freightOpened, { open: freightOpen, close: freightClose }] = useDisclosure(false);
    const [markupOpened, { open: markupOpen, close: markupClose }] = useDisclosure(false);
    const [discountOpened, { open: discountOpen, close: discountClose }] = useDisclosure(false);
    const [deliveryEstimateOpened, { open: deliveryEstimateOpen, close: deliveryEstimateClose }] = useDisclosure(false);
    const [freightAmount, setFreightAmount] = useState<number>();
    const [freightField, setFreightField] = useState<ItemShippingField>("purchase_shipping");
    const [freightTarget, setFreightTarget] = useState<ItemTagTarget>("all");
    const [markupTarget, setMarkupTarget] = useState<ItemTagTarget>("all");
    const [discountTarget, setDiscountTarget] = useState<ItemTagTarget>("all");
    const [newMarkup, setNewMarkup] = useState<string | null>(null);
    const [markupSearch, setMarkupSearch] = useState("");
    const [discountAmount, setDiscountAmount] = useState<number>();
    const [discountType, setDiscountType] = useState<ItemDiscountType>("fixed");
    const [deliveryEstimateTarget, setDeliveryEstimateTarget] = useState<ItemTagTarget>("all");
    const [boardingEnabled, setBoardingEnabled] = useState(false);
    const [deliveryEnabled, setDeliveryEnabled] = useState(false);
    const [boarding, setBoarding] = useState(0);
    const [delivery, setDelivery] = useState<number | string>(0);
    const dispatch = useAppDispatch();
    const customMargins = useCustomMargins(markupOpened);
    const selectedMarkupValue = newMarkup?.split(".")[0];
    const markupOptions = useMemo(
        () => getMarkupOptions(customMargins, markupSearch, selectedMarkupValue),
        [customMargins, markupSearch, selectedMarkupValue],
    );
    const items = useAppSelector((state) => state.budgetForm.itemTable[scope]);
    const defaultItemValues = useAppSelector(
        (state) => state.settings.value?.interface.itemForm.itemValues,
    );
    const defaultBoardingMode = useAppSelector(
        (state) => state.settings.value?.interface.itemForm.itemValues.defaultBoardingMode
            ?? "calendarDays",
    );
    const selectedItemCount = items.filter((item) =>
        matchesItemTagTarget(item, freightTarget),
    ).length;
    const selectedFinalTotal = items
        .filter((item) => matchesItemTagTarget(item, freightTarget))
        .reduce((sum, item) => sum + Math.max(0, getItemFreightDistributionBase(item)), 0);
    const selectedMarkupItemCount = items.filter((item) =>
        matchesItemTagTarget(item, markupTarget),
    ).length;
    const selectedDiscountItemCount = items.filter((item) =>
        matchesItemTagTarget(item, discountTarget),
    ).length;
    const selectedDeliveryEstimateItemCount = items.filter((item) =>
        matchesItemTagTarget(item, deliveryEstimateTarget),
    ).length;
    const previewBaseDate = new Date();
    const { totalCalendarDays, deliveryDate } = getDeliveryTime(
        previewBaseDate,
        boarding,
        typeof delivery === "number" ? delivery : 0,
    );
    const totalBusinessDays = calendarDaysToBusinessDays(
        previewBaseDate,
        totalCalendarDays,
    );

    const handleDelete = () => {
        dispatch(resetTable(scope))
        deleteClose()
    }

    const handleAddItemScope = () => {
        if (scope === 'budget_form_create') return 'item_form_add';
        return 'item_form_add_budget_edit';
    } 

    const handleOpenItem = () => {
        if (defaultItemValues) {
            dispatch(applyDefaultItemValues({
                scope: handleAddItemScope(),
                markup: defaultItemValues.defaultMarkup,
                boarding: defaultItemValues.defaultBoarding,
                delivery: defaultItemValues.defaultDelivery,
            }));
        }
        itemOpen();
    };

    const handleDiluteFreight = () => {
        if (freightAmount === undefined || selectedItemCount === 0) return;

        dispatch(diluteItemShipping({
            scope,
            amount: freightAmount,
            target: freightTarget,
            field: freightField,
        }));
        setFreightAmount(undefined);
        freightClose();
    };

    const handleReplaceMarkup = () => {
        if (newMarkup === null || selectedMarkupItemCount === 0) return;

        dispatch(replaceItemMarkup({
            scope,
            markup: newMarkup,
            target: markupTarget,
        }));
        setNewMarkup(null);
        markupClose();
    };

    const handleApplyDiscount = () => {
        if (discountAmount === undefined || selectedDiscountItemCount === 0) return;

        dispatch(applyItemDiscount({
            scope,
            value: discountAmount,
            type: discountType,
            target: discountTarget,
        }));
        setDiscountAmount(undefined);
        discountClose();
    };

    const handleApplyDeliveryEstimate = () => {
        if (
            (!boardingEnabled && !deliveryEnabled)
            || selectedDeliveryEstimateItemCount === 0
        ) return;

        dispatch(updateItemDeliveryEstimate({
            scope,
            target: deliveryEstimateTarget,
            ...(boardingEnabled ? { boarding } : {}),
            ...(deliveryEnabled && typeof delivery === "number" ? { delivery } : {}),
        }));
        setBoardingEnabled(false);
        setDeliveryEnabled(false);
        setDeliveryEstimateTarget("all");
        deliveryEstimateClose();
    };

    return (
        <>
            <Group>
                <Menu position="bottom-end" shadow="md" withinPortal>
                    <Menu.Target>
                        <Button
                            variant="light"
                            color="violet"
                            radius="lg"
                            leftSection={<IconSettings size={18} />}
                            rightSection={<IconChevronDown size={16} />}
                        >
                            Ajustes do orçamento
                        </Button>
                    </Menu.Target>
                    <Menu.Dropdown>
                        <Menu.Label>Caixas de seleção</Menu.Label>
                        <Menu.CheckboxItem
                            checked={tagEditingEnabled}
                            color={tagEditingEnabled ? "teal" : undefined}
                            onChange={onTagEditingChange}
                        >
                            {tagEditingEnabled
                                ? "Desativar caixas de seleção"
                                : "Ativar caixas de seleção"}
                        </Menu.CheckboxItem>
                        <Menu.Item
                            leftSection={<IconRotateClockwise size={16} />}
                            onClick={() => dispatch(resetItemTags(scope))}
                        >
                            Limpar caixas de seleção
                        </Menu.Item>
                        <Menu.Item
                            leftSection={<IconTruck size={16} />}
                            onClick={freightOpen}
                        >
                            Diluir frete nos itens
                        </Menu.Item>
                        <Menu.Item
                            leftSection={<IconTag size={16} />}
                            onClick={discountOpen}
                        >
                            Aplicar desconto em massa
                        </Menu.Item>
                        <Menu.Item
                            leftSection={<IconPercentage size={16} />}
                            onClick={markupOpen}
                        >
                            Alterar margem em massa
                        </Menu.Item>
                        <Menu.Item
                            leftSection={<IconCalendar size={16} />}
                            onClick={deliveryEstimateOpen}
                        >
                            Alterar previsão em massa
                        </Menu.Item>
                        <Menu.Divider />
                        <Menu.Label>Modo de visualização</Menu.Label>
                        <SwitchMode />
                        <Menu.Divider />
                        <Menu.Label>Itens do orçamento</Menu.Label>
                        <Menu.Item
                            color="red"
                            leftSection={<IconTrash size={16} />}
                            onClick={deleteOpen}
                        >
                            Excluir todos os itens
                        </Menu.Item>
                    </Menu.Dropdown>
                </Menu>
                <Tooltip label='Adicionar Item'>
                    <Button
                        leftSection={<IconPlus size={20} />}
                        radius="lg"
                        variant="light"
                        onClick={handleOpenItem}
                    >
                        Item
                    </Button>
                </Tooltip>
            </Group >
            {/* modal do botão para deletar lista */}
            < Modal
                opened={deleteOpened}
                onClose={deleteClose}
                title="Deseja realmente excluir todos os itens do orçamento?"
            >
                <Button
                    radius="lg"
                    variant="light"
                    color="red"
                    fullWidth
                    onClick={() => handleDelete()}
                >
                    Excluir todos os itens
                </Button>
            </ Modal>

            <Modal
                opened={freightOpened}
                onClose={freightClose}
                title="Diluir frete nos itens"
                size="sm"
            >
                <Stack>
                    <Text size="sm" c="dimmed">
                        Informe o frete total e escolha se ele será distribuído como frete de compra
                        ou como frete de envio cobrado do cliente. A divisão será proporcional ao
                        valor final de cada item, considerando impostos, margem, valores extras e os
                        fretes atuais. O valor escolhido será substituído nos itens selecionados.
                    </Text>
                    <CurrencyInput
                        value={freightAmount}
                        onValueChange={setFreightAmount}
                        label={`Valor total do ${itemShippingFieldLabels[freightField]}`}
                        placeholder="R$ 0,00"
                        withAsterisk
                    />
                    <Select
                        label="Tipo de frete a diluir"
                        value={freightField}
                        onChange={(value) => {
                            if (isItemShippingField(value)) setFreightField(value);
                        }}
                        data={[
                            { value: "purchase_shipping", label: "Frete de compra" },
                            { value: "customer_shipping", label: "Frete de envio (cobrado do cliente)" },
                        ]}
                        allowDeselect={false}
                    />
                    <Select
                        label="Diluir para"
                        value={freightTarget}
                        leftSection={
                            <ThemeIcon
                                size="sm"
                                radius="xl"
                                variant="light"
                                color={itemTagTargetColors[freightTarget]}
                            >
                                <IconCircleFilled size={8} />
                            </ThemeIcon>
                        }
                        onChange={(value) => {
                            if (isItemTagTarget(value)) setFreightTarget(value);
                        }}
                        data={[
                            { value: "all", label: "Todos os itens" },
                            { value: "neutral", label: "Itens neutros (sem tag)" },
                            { value: "green", label: "Itens marcados em verde" },
                            { value: "yellow", label: "Itens marcados em amarelo" },
                            { value: "red", label: "Itens marcados em vermelho" },
                        ]}
                        renderOption={({ option }) => {
                            const target = isItemTagTarget(option.value)
                                ? option.value
                                : "all";

                            return (
                                <Group gap="xs" wrap="nowrap">
                                    <ThemeIcon
                                        size="sm"
                                        radius="xl"
                                        variant="light"
                                        color={itemTagTargetColors[target]}
                                    >
                                        <IconCircleFilled size={8} />
                                    </ThemeIcon>
                                    <span>{option.label}</span>
                                </Group>
                            );
                        }}
                        allowDeselect={false}
                    />
                    <Text
                        size="sm"
                        c={selectedItemCount === 0 || selectedFinalTotal <= 0 ? "red" : "dimmed"}
                    >
                        {selectedItemCount === 0
                            ? "Nenhum item corresponde a esta opção."
                            : selectedFinalTotal <= 0
                                ? "Os itens selecionados precisam ter valor final maior que zero."
                                : `${selectedItemCount} ${selectedItemCount === 1 ? "item selecionado" : "itens selecionados"} · valor final considerado: ${brl.format(selectedFinalTotal)}.`}
                    </Text>
                    <Button
                        radius="lg"
                        variant="light"
                        leftSection={<IconTruck size={18} />}
                        disabled={
                            freightAmount === undefined
                            || !Number.isFinite(freightAmount)
                            || freightAmount <= 0
                            || selectedFinalTotal <= 0
                        }
                        onClick={handleDiluteFreight}
                    >
                        Distribuir e substituir {itemShippingFieldLabels[freightField]}
                    </Button>
                </Stack>
            </Modal>

            <Modal
                opened={markupOpened}
                onClose={markupClose}
                title="Alterar margem em massa"
                size="sm"
            >
                <Stack>
                    <Text size="sm" c="dimmed">
                        Escolha uma nova margem para substituir a margem atual dos itens selecionados.
                    </Text>
                    <Select
                        label="Nova margem"
                        placeholder="Selecione a margem"
                        radius="lg"
                        leftSection={<IconPercentage size={18} />}
                        value={
                            newMarkup && markupOptions.some((group) =>
                                group.items.some((option) => option.value === newMarkup),
                            )
                                ? newMarkup
                                : null
                        }
                        data={markupOptions}
                        searchable
                        selectFirstOptionOnChange
                        selectFirstOptionOnDropdownOpen
                        searchValue={markupSearch}
                        onSearchChange={setMarkupSearch}
                        onDropdownClose={() => setMarkupSearch("")}
                        maxDropdownHeight={360}
                        onChange={(value) => {
                            setNewMarkup(value);
                            setMarkupSearch("");
                        }}
                        renderOption={({ option }) => (
                            <Tooltip label={option.label} withArrow withinPortal>
                                <Text size="sm" truncate>{option.label}</Text>
                            </Tooltip>
                        )}
                        styles={{ input: { textOverflow: "ellipsis" } }}
                    />
                    <Select
                        label="Alterar em"
                        radius="lg"
                        value={markupTarget}
                        leftSection={
                            <ThemeIcon
                                size="sm"
                                radius="xl"
                                variant="light"
                                color={itemTagTargetColors[markupTarget]}
                            >
                                <IconCircleFilled size={8} />
                            </ThemeIcon>
                        }
                        onChange={(value) => {
                            if (isItemTagTarget(value)) setMarkupTarget(value);
                        }}
                        data={[
                            { value: "all", label: "Todos os itens" },
                            { value: "neutral", label: "Itens neutros (sem tag)" },
                            { value: "green", label: "Itens marcados em verde" },
                            { value: "yellow", label: "Itens marcados em amarelo" },
                            { value: "red", label: "Itens marcados em vermelho" },
                        ]}
                        renderOption={({ option }) => {
                            const target = isItemTagTarget(option.value)
                                ? option.value
                                : "all";

                            return (
                                <Group gap="xs" wrap="nowrap">
                                    <ThemeIcon
                                        size="sm"
                                        radius="xl"
                                        variant="light"
                                        color={itemTagTargetColors[target]}
                                    >
                                        <IconCircleFilled size={8} />
                                    </ThemeIcon>
                                    <span>{option.label}</span>
                                </Group>
                            );
                        }}
                        allowDeselect={false}
                    />
                    <Text size="sm" c={selectedMarkupItemCount === 0 ? "red" : "dimmed"}>
                        {selectedMarkupItemCount === 0
                            ? "Nenhum item corresponde a esta opção."
                            : `${selectedMarkupItemCount} ${selectedMarkupItemCount === 1 ? "item selecionado" : "itens selecionados"}.`}
                    </Text>
                    <Button
                        radius="lg"
                        variant="light"
                        leftSection={<IconPercentage size={18} />}
                        disabled={
                            newMarkup === null ||
                            !isValidMarkupOptionValue(newMarkup) ||
                            selectedMarkupItemCount === 0
                        }
                        onClick={handleReplaceMarkup}
                    >
                        Aplicar nova margem
                    </Button>
                </Stack>
            </Modal>

            <Modal
                opened={discountOpened}
                onClose={discountClose}
                title="Aplicar desconto em massa"
                size="sm"
            >
                <Stack>
                    <Text size="sm" c="dimmed">
                        Informe o mesmo desconto para os itens escolhidos. O valor digitado permanece
                        igual ao alternar entre reais e percentual.
                    </Text>
                    <Group align="flex-end" gap="xs" wrap="nowrap">
                        <div style={{ flex: 1, minWidth: 0 }}>
                            <CurrencyInput
                                width="100%"
                                value={discountAmount}
                                onValueChange={setDiscountAmount}
                                label="Valor do desconto"
                                placeholder="R$ 0,00"
                                mode={discountType === "percentage" ? "percentage" : "currency"}
                            />
                        </div>
                        <DiscountTypeToggle value={discountType} onChange={setDiscountType} />
                    </Group>
                    <Select
                        label="Aplicar em"
                        radius="lg"
                        value={discountTarget}
                        leftSection={
                            <ThemeIcon
                                size="sm"
                                radius="xl"
                                variant="light"
                                color={itemTagTargetColors[discountTarget]}
                            >
                                <IconCircleFilled size={8} />
                            </ThemeIcon>
                        }
                        onChange={(value) => {
                            if (isItemTagTarget(value)) setDiscountTarget(value);
                        }}
                        data={[
                            { value: "all", label: "Todos os itens" },
                            { value: "neutral", label: "Itens neutros (sem tag)" },
                            { value: "green", label: "Itens marcados em verde" },
                            { value: "yellow", label: "Itens marcados em amarelo" },
                            { value: "red", label: "Itens marcados em vermelho" },
                        ]}
                        renderOption={({ option }) => {
                            const target = isItemTagTarget(option.value) ? option.value : "all";

                            return (
                                <Group gap="xs" wrap="nowrap">
                                    <ThemeIcon
                                        size="sm"
                                        radius="xl"
                                        variant="light"
                                        color={itemTagTargetColors[target]}
                                    >
                                        <IconCircleFilled size={8} />
                                    </ThemeIcon>
                                    <span>{option.label}</span>
                                </Group>
                            );
                        }}
                        allowDeselect={false}
                    />
                    <Text size="sm" c={selectedDiscountItemCount === 0 ? "red" : "dimmed"}>
                        {selectedDiscountItemCount === 0
                            ? "Nenhum item corresponde a esta opção."
                            : `${selectedDiscountItemCount} ${selectedDiscountItemCount === 1 ? "item selecionado" : "itens selecionados"}.`}
                    </Text>
                    <Button
                        radius="lg"
                        variant="light"
                        color="teal"
                        leftSection={
                            discountType === "percentage"
                                ? <IconPercentage size={18} />
                                : <IconCurrencyReal size={18} />
                        }
                        disabled={
                            discountAmount === undefined
                            || !Number.isFinite(discountAmount)
                            || discountAmount <= 0
                            || selectedDiscountItemCount === 0
                        }
                        onClick={handleApplyDiscount}
                    >
                        Aplicar desconto
                    </Button>
                </Stack>
            </Modal>

            <Modal
                opened={deliveryEstimateOpened}
                onClose={deliveryEstimateClose}
                title="Alterar previsão em massa"
                size="md"
            >
                <Stack>
                    <Text size="sm" c="dimmed">
                        Ative os campos que deseja alterar. Os demais valores dos itens serão mantidos.
                    </Text>
                    <Stack gap="xs">
                        <Switch
                            label="Alterar embarque"
                            checked={boardingEnabled}
                            onChange={(event) => setBoardingEnabled(event.currentTarget.checked)}
                        />
                        {boardingEnabled && (
                            <BoardingInput
                                baseDate={new Date()}
                                defaultMode={defaultBoardingMode}
                                value={boarding}
                                onChange={setBoarding}
                            />
                        )}
                        <Switch
                            label="Alterar entrega"
                            checked={deliveryEnabled}
                            onChange={(event) => setDeliveryEnabled(event.currentTarget.checked)}
                        />
                        {deliveryEnabled && (
                            <NumberInput
                                w="100%"
                                size="sm"
                                label="Entrega (D/ úteis)"
                                placeholder="dias úteis"
                                radius="lg"
                                min={0}
                                value={delivery}
                                onChange={setDelivery}
                            />
                        )}
                    </Stack>
                    <Paper withBorder radius="lg" p="sm">
                        <Stack gap="xs">
                            <Text size="sm" fw={600}>Previsão calculada</Text>
                            <SimpleGrid cols={3} spacing="xs">
                                <Stack gap={2}>
                                    <Text size="xs" c="dimmed">Dias corridos</Text>
                                    <Text size="sm" fw={600}>
                                        {totalCalendarDays} {totalCalendarDays === 1 ? "dia" : "dias"}
                                    </Text>
                                </Stack>
                                <Stack gap={2}>
                                    <Text size="xs" c="dimmed">Dias úteis</Text>
                                    <Text size="sm" fw={600}>
                                        {totalBusinessDays} {totalBusinessDays === 1 ? "dia" : "dias"}
                                    </Text>
                                </Stack>
                                <Stack gap={2}>
                                    <Text size="xs" c="dimmed">Data prevista</Text>
                                    <Text size="sm" fw={600}>
                                        {dayjs(deliveryDate).format("DD/MM/YYYY")}
                                    </Text>
                                </Stack>
                            </SimpleGrid>
                        </Stack>
                    </Paper>
                    <Select
                        label="Alterar em"
                        radius="lg"
                        value={deliveryEstimateTarget}
                        leftSection={
                            <ThemeIcon
                                size="sm"
                                radius="xl"
                                variant="light"
                                color={itemTagTargetColors[deliveryEstimateTarget]}
                            >
                                <IconCircleFilled size={8} />
                            </ThemeIcon>
                        }
                        onChange={(value) => {
                            if (isItemTagTarget(value)) setDeliveryEstimateTarget(value);
                        }}
                        data={[
                            { value: "all", label: "Todos os itens" },
                            { value: "neutral", label: "Itens neutros (sem tag)" },
                            { value: "green", label: "Itens marcados em verde" },
                            { value: "yellow", label: "Itens marcados em amarelo" },
                            { value: "red", label: "Itens marcados em vermelho" },
                        ]}
                        renderOption={({ option }) => {
                            const target = isItemTagTarget(option.value) ? option.value : "all";

                            return (
                                <Group gap="xs" wrap="nowrap">
                                    <ThemeIcon
                                        size="sm"
                                        radius="xl"
                                        variant="light"
                                        color={itemTagTargetColors[target]}
                                    >
                                        <IconCircleFilled size={8} />
                                    </ThemeIcon>
                                    <span>{option.label}</span>
                                </Group>
                            );
                        }}
                        allowDeselect={false}
                    />
                    <Text
                        size="sm"
                        c={selectedDeliveryEstimateItemCount === 0 ? "red" : "dimmed"}
                    >
                        {selectedDeliveryEstimateItemCount === 0
                            ? "Nenhum item corresponde a esta opção."
                            : `${selectedDeliveryEstimateItemCount} ${selectedDeliveryEstimateItemCount === 1 ? "item selecionado" : "itens selecionados"}.`}
                    </Text>
                    <Button
                        radius="lg"
                        variant="light"
                        leftSection={<IconCalendar size={18} />}
                        disabled={
                            (!boardingEnabled && !deliveryEnabled)
                            || (deliveryEnabled && typeof delivery !== "number")
                            || selectedDeliveryEstimateItemCount === 0
                        }
                        onClick={handleApplyDeliveryEstimate}
                    >
                        Aplicar previsão
                    </Button>
                </Stack>
            </Modal>

            {/* modal do botão para adicionar um item */}
            <ItemFormModal
                opened={itemOpened}
                onClose={itemClose}
                title="Adicionar item"
                scope={handleAddItemScope()}
                budgetScope={scope}
            />
        </>
    )
}

export default Buttons