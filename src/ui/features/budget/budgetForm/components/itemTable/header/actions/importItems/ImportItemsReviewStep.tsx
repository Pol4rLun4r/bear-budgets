import {
    Alert,
    Badge,
    Box,
    Button,
    Card,
    Collapse,
    Group,
    Select,
    SimpleGrid,
    Stack,
    Text,
    Tooltip,
} from "@mantine/core"
import { IconAlertCircle, IconEdit } from "@tabler/icons-react"
import { useState } from "react"

import {
    createNewReferenceValue,
    type ImportLineError,
    type ImportPreviewItem,
} from "../../../../../store/importItems.types"
import ImportItemsReviewEditor from "./ImportItemsReviewEditor"

interface ImportItemsReviewStepProps {
    items: ImportPreviewItem[];
    errors: ImportLineError[];
    searchError: string | null;
    onReferenceChange: (line: number, value: string | null) => void;
    onItemChange: (item: ImportPreviewItem) => void;
}

const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
})
const number = new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: 2,
})

interface TruncatedReviewTextProps {
    value: string | undefined;
    fw?: number;
    flex?: boolean;
}

const TruncatedReviewText = ({
    value,
    fw = 500,
    flex = false,
}: TruncatedReviewTextProps) => {
    if (value === undefined) return null

    return (
        <Tooltip
            label={value}
            multiline
            w={400}
            withArrow
            withinPortal
            events={{ hover: true, focus: true, touch: false }}
        >
            <Box
                tabIndex={0}
                style={{
                    width: "100%",
                    minWidth: 0,
                    overflow: "hidden",
                    ...(flex ? { flex: "1 1 0%" } : {}),
                }}
            >
                <Text
                    component="div"
                    size="sm"
                    fw={fw}
                    truncate="end"
                    style={{ width: "100%", minWidth: 0 }}
                >
                    {value}
                </Text>
            </Box>
        </Tooltip>
    )
}

const ImportItemsReviewStep = ({
    items,
    errors,
    searchError,
    onReferenceChange,
    onItemChange,
}: ImportItemsReviewStepProps) => {
    const [editingLine, setEditingLine] = useState<number | null>(null)
    const unresolvedReferences = items.some(
        (item) => item.candidates.length > 0 && item.selectedReferenceId === null,
    )
    const unresolvedCount = items.filter(
        (item) => item.candidates.length > 0 && item.selectedReferenceId === null,
    ).length

    const handleChooseSuggestedReferences = () => {
        items.forEach((item) => {
            const suggestedReference = item.candidates[0]
            if (suggestedReference) {
                onReferenceChange(item.line, String(suggestedReference.id))
            }
        })
    }

    const handleCreateNewReferences = () => {
        items.forEach((item) => {
            onReferenceChange(item.line, createNewReferenceValue)
        })
    }

    return (
        <Stack gap="md">
            {searchError && (
                <Alert
                    color="red"
                    title="Falha ao analisar referências"
                    icon={<IconAlertCircle size={18} />}
                    radius="lg"
                    variant="light"
                >
                    {searchError}
                </Alert>
            )}

            {errors.length > 0 && (
                <Alert
                    color="red"
                    title="Corrija os problemas antes de adicionar os itens"
                    radius="lg"
                    variant="light"
                >
                    <Stack gap={4}>
                        {errors.map((error) => (
                            <Text key={`${error.line}-${error.message}`} size="sm">
                                Linha {error.line}: {error.message}
                            </Text>
                        ))}
                    </Stack>
                </Alert>
            )}

            {items.length > 0 && (
                <>
                    <Group justify="space-between" align="center" wrap="wrap">
                        <Group gap="xs" wrap="wrap">
                            <Tooltip
                                label="Seleciona a primeira referência sugerida para cada item que tiver correspondências."
                                multiline
                                w={300}
                                withArrow
                                withinPortal
                            >
                                <Button
                                    variant="light"
                                    color="teal"
                                    size="sm"
                                    radius="lg"
                                    disabled={!items.some((item) => item.candidates.length > 0)}
                                    onClick={handleChooseSuggestedReferences}
                                >
                                    Escolher referências em todos os itens
                                </Button>
                            </Tooltip>
                            <Button
                                variant="light"
                                color="violet"
                                size="sm"
                                radius="lg"
                                onClick={handleCreateNewReferences}
                            >
                                Criar novas referências em todos os itens
                            </Button>
                        </Group>
                        <Badge color="violet" variant="light" size="lg" radius="lg">
                            {items.length} {items.length === 1 ? "item" : "itens"}
                        </Badge>
                    </Group>

                    {unresolvedReferences && (
                        <Alert
                            color="yellow"
                            variant="light"
                            radius="lg"
                            icon={<IconAlertCircle size={18} />}
                            title={`${unresolvedCount} ${unresolvedCount === 1 ? "referência precisa" : "referências precisam"} de uma escolha`}
                        >
                            Selecione uma referência existente ou escolha criar uma nova para cada item.
                        </Alert>
                    )}

                    <Box
                        mah="calc(100dvh - 360px)"
                        style={{
                            width: "100%",
                            minWidth: 0,
                            overflowY: "auto",
                            overflowX: "hidden",
                        }}
                    >
                        <Stack
                            gap="sm"
                            style={{ width: "100%", minWidth: 0, maxWidth: "100%" }}
                        >
                            {items.map((item) => {
                                const selectData = [
                                    ...item.candidates.map((candidate) => ({
                                        value: String(candidate.id),
                                        label: [
                                            candidate.description,
                                            candidate.internal_code && `Interno: ${candidate.internal_code}`,
                                            candidate.manufacturer_code && `Fabricante: ${candidate.manufacturer_code}`,
                                        ].filter(Boolean).join(" · "),
                                    })),
                                    {
                                        value: createNewReferenceValue,
                                        label: "Criar uma referência nova",
                                    },
                                ]
                                const details = [
                                    { label: "Código interno", value: item.item_reference.internal_code },
                                    { label: "Código fabricante", value: item.item_reference.manufacturer_code },
                                    {
                                        label: "Preço",
                                        value: brl.format(item.item_values.unit_price),
                                    },
                                    {
                                        label: "Quantidade",
                                        value: String(item.item_values.quantity),
                                    },
                                    {
                                        label: "Margem",
                                        value: `${item.item_values.markup}%`,
                                    },
                                    {
                                        label: "IPI",
                                        value: item.item_values.ipi === undefined
                                            ? undefined
                                            : `${number.format(item.item_values.ipi)}%`,
                                    },
                                    {
                                        label: "ST",
                                        value: item.item_values.st === undefined
                                            ? undefined
                                            : item.toggleStMode
                                                ? `${number.format(item.item_values.st)}%`
                                                : brl.format(item.item_values.st),
                                    },
                                    {
                                        label: "Frete de compra",
                                        value: item.item_values.purchase_shipping === undefined
                                            ? undefined
                                            : brl.format(item.item_values.purchase_shipping),
                                    },
                                    {
                                        label: "Frete de envio",
                                        value: item.item_values.customer_shipping === undefined
                                            ? undefined
                                            : brl.format(item.item_values.customer_shipping),
                                    },
                                    {
                                        label: "Valor extra",
                                        value: item.item_values.extra_value === undefined
                                            ? undefined
                                            : brl.format(item.item_values.extra_value),
                                    },
                                    {
                                        label: "Desconto",
                                        value: item.item_values.discount_value === undefined
                                            ? undefined
                                            : item.item_values.discount_type === "percentage"
                                                ? `${number.format(item.item_values.discount_value)}%`
                                                : brl.format(item.item_values.discount_value),
                                    },
                                ].filter((detail) => Boolean(detail.value))
                                const isNewReference =
                                    item.candidates.length === 0
                                    || item.selectedReferenceId === createNewReferenceValue
                                const referenceStatus = item.candidates.length === 0
                                    ? { label: "Nova referência", color: "gray" as const }
                                    : item.selectedReferenceId === null
                                        ? { label: "Escolha uma referência", color: "yellow" as const }
                                        : isNewReference
                                            ? { label: "Criar nova", color: "gray" as const }
                                            : { label: "Referência selecionada", color: "teal" as const }

                                return (
                                    <Card
                                        key={item.line}
                                        withBorder
                                        radius="lg"
                                        p="md"
                                        style={{
                                            width: "100%",
                                            minWidth: 0,
                                            maxWidth: "100%",
                                            boxSizing: "border-box",
                                        }}
                                    >
                                        <Stack
                                            gap="sm"
                                            style={{ width: "100%", minWidth: 0, maxWidth: "100%" }}
                                        >
                                            <Group
                                                justify="space-between"
                                                align="flex-start"
                                                wrap="wrap"
                                                style={{ width: "100%", minWidth: 0, maxWidth: "100%" }}
                                            >
                                                <Group
                                                    gap="xs"
                                                    align="flex-start"
                                                    wrap="nowrap"
                                                    style={{
                                                        flex: 1,
                                                        minWidth: 0,
                                                        maxWidth: "100%",
                                                        overflow: "hidden",
                                                    }}
                                                >
                                                    <Badge
                                                        color="gray"
                                                        variant="light"
                                                        radius="sm"
                                                        style={{ flexShrink: 0 }}
                                                    >
                                                        Linha {item.line}
                                                    </Badge>
                                                    <TruncatedReviewText
                                                        value={item.item_reference.description}
                                                        fw={600}
                                                        flex
                                                    />
                                                </Group>
                                                    <Group gap="xs" wrap="nowrap">
                                                        <Button
                                                            variant="subtle"
                                                            color="violet"
                                                            size="xs"
                                                            radius="lg"
                                                            leftSection={<IconEdit size={14} />}
                                                            aria-label={`Editar item da linha ${item.line}`}
                                                            aria-expanded={editingLine === item.line}
                                                            onClick={() => setEditingLine(
                                                                editingLine === item.line
                                                                    ? null
                                                                    : item.line,
                                                            )}
                                                        >
                                                            {editingLine === item.line ? "Fechar edição" : "Editar"}
                                                        </Button>
                                                        <Badge
                                                            color={referenceStatus.color}
                                                            variant="light"
                                                            radius="sm"
                                                            style={{ flexShrink: 0 }}
                                                        >
                                                            {referenceStatus.label}
                                                        </Badge>
                                                    </Group>
                                                </Group>
                                                <SimpleGrid
                                                cols={{ base: 2, sm: 3, md: 4 }}
                                                spacing="xs"
                                                style={{ width: "100%", minWidth: 0, maxWidth: "100%" }}
                                            >
                                                {details.map((detail) => (
                                                    <Stack
                                                        key={detail.label}
                                                        gap={2}
                                                        style={{ minWidth: 0, maxWidth: "100%" }}
                                                    >
                                                        <Text size="xs" c="dimmed">
                                                            {detail.label}
                                                        </Text>
                                                        <TruncatedReviewText value={detail.value} />
                                                    </Stack>
                                                ))}
                                            </SimpleGrid>
                                            <Collapse expanded={editingLine === item.line}>
                                                <ImportItemsReviewEditor
                                                    item={item}
                                                    onSave={(updatedItem) => {
                                                        onItemChange(updatedItem)
                                                        setEditingLine(null)
                                                    }}
                                                    onCancel={() => setEditingLine(null)}
                                                />
                                            </Collapse>
                                            {item.candidates.length > 0 && (
                                                <Select
                                                    label="Referência encontrada"
                                                    placeholder="Escolha uma referência ou crie uma nova"
                                                    data={selectData}
                                                    value={item.selectedReferenceId}
                                                    onChange={(value) => onReferenceChange(item.line, value)}
                                                    allowDeselect={false}
                                                    searchable
                                                    radius="lg"
                                                    styles={{
                                                        root: {
                                                            width: "100%",
                                                            minWidth: 0,
                                                            maxWidth: "100%",
                                                            boxSizing: "border-box",
                                                        },
                                                        wrapper: {
                                                            width: "100%",
                                                            minWidth: 0,
                                                            maxWidth: "100%",
                                                        },
                                                        input: {
                                                            width: "100%",
                                                            minWidth: 0,
                                                            maxWidth: "100%",
                                                            overflow: "hidden",
                                                            textOverflow: "ellipsis",
                                                            whiteSpace: "nowrap",
                                                        },
                                                    }}
                                                />
                                            )}
                                        </Stack>
                                    </Card>
                                )
                            })}
                        </Stack>
                    </Box>
                </>
            )}

            {!searchError && errors.length === 0 && items.length === 0 && (
                <Alert
                    color="yellow"
                    title="Nenhum item para conferir"
                    radius="lg"
                    variant="light"
                >
                    Informe ao menos um item na aba Lista de itens e analise a lista novamente.
                </Alert>
            )}
        </Stack>
    )
}

export default ImportItemsReviewStep
