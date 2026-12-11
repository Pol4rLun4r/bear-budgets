import {
    Alert,
    Button,
    Group,
    NumberInput,
    SimpleGrid,
    Stack,
    Switch,
    Text,
    TextInput,
} from "@mantine/core"
import { useState } from "react"

import {
    createNewReferenceValue,
    type ImportPreviewItem,
} from "../../../../../store/importItems.types"
import { parseItemsText } from "../../../../../utils/parseItemsText"

interface ImportItemDraft {
    description: string;
    internalCode: string;
    manufacturerCode: string;
    unitPrice: string;
    quantity: string;
    markup: string;
    ipi: string;
    st: string;
    stIsPercentage: boolean;
    purchaseShipping: string;
    customerShipping: string;
    extraValue: string;
    discount: string;
    discountIsPercentage: boolean;
}

interface ImportItemsReviewEditorProps {
    item: ImportPreviewItem;
    onSave: (item: ImportPreviewItem) => void;
    onCancel: () => void;
}

const createDraft = (item: ImportPreviewItem): ImportItemDraft => ({
    description: item.item_reference.description,
    internalCode: item.item_reference.internal_code ?? "",
    manufacturerCode: item.item_reference.manufacturer_code ?? "",
    unitPrice: String(item.item_values.unit_price),
    quantity: String(item.item_values.quantity),
    markup: String(item.item_values.markup),
    ipi: item.item_values.ipi === undefined ? "" : String(item.item_values.ipi),
    st: item.item_values.st === undefined ? "" : String(item.item_values.st),
    stIsPercentage: item.toggleStMode ?? false,
    purchaseShipping: item.item_values.purchase_shipping === undefined
        ? ""
        : String(item.item_values.purchase_shipping),
    customerShipping: item.item_values.customer_shipping === undefined
        ? ""
        : String(item.item_values.customer_shipping),
    extraValue: item.item_values.extra_value === undefined
        ? ""
        : String(item.item_values.extra_value),
    discount: item.item_values.discount_value === undefined
        ? ""
        : String(item.item_values.discount_value),
    discountIsPercentage: item.item_values.discount_type === "percentage",
})

const escapeDelimitedField = (value: string) =>
    /[;"]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value

const ImportItemsReviewEditor = ({
    item,
    onSave,
    onCancel,
}: ImportItemsReviewEditorProps) => {
    const [draft, setDraft] = useState(() => createDraft(item))
    const [error, setError] = useState<string | null>(null)

    const updateDraft = <K extends keyof ImportItemDraft>(
        key: K,
        value: ImportItemDraft[K],
    ) => {
        setDraft((current) => ({ ...current, [key]: value }))
        setError(null)
    }

    const handleSave = () => {
        const fields = [
            draft.description,
            draft.internalCode,
            draft.manufacturerCode,
            draft.unitPrice,
            draft.quantity,
            draft.markup ? `${draft.markup}%` : "",
            draft.ipi,
            draft.st ? `${draft.st}${draft.stIsPercentage ? "%" : ""}` : "",
            draft.purchaseShipping,
            draft.customerShipping,
            draft.extraValue,
            draft.discount
                ? `${draft.discount}${draft.discountIsPercentage ? "%" : ""}`
                : "",
        ]
        const parsed = parseItemsText(
            fields.map(escapeDelimitedField).join(";"),
            item.item_values.markup,
        )

        if (parsed.errors.length > 0) {
            setError(parsed.errors[0].message)
            return
        }

        const updatedItem = parsed.items[0]
        if (!updatedItem) {
            setError("Não foi possível validar os dados deste item.")
            return
        }

        const codesChanged =
            updatedItem.item_reference.internal_code !== item.item_reference.internal_code
            || updatedItem.item_reference.manufacturer_code
                !== item.item_reference.manufacturer_code
        const descriptionChanged =
            updatedItem.item_reference.description !== item.item_reference.description
        const identityChanged = codesChanged
            || (
                descriptionChanged
                && !item.item_reference.internal_code
                && !item.item_reference.manufacturer_code
            )

        onSave({
            ...updatedItem,
            line: item.line,
            candidates: identityChanged ? [] : item.candidates,
            selectedReferenceId: identityChanged
                ? createNewReferenceValue
                : item.selectedReferenceId,
        })
    }

    return (
        <Stack gap="sm" p="sm" style={{
            border: "1px solid var(--mantine-color-default-border)",
            borderRadius: "var(--mantine-radius-lg)",
        }}>
            <Text size="xs" c="dimmed">
                Alterar os códigos remove as sugestões atuais. Se o item não tiver códigos,
                alterar a descrição também marca uma nova referência.
            </Text>
            <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="sm">
                <TextInput
                    label="Descrição"
                    value={draft.description}
                    onChange={(event) => updateDraft("description", event.currentTarget.value)}
                />
                <TextInput
                    label="Código interno"
                    value={draft.internalCode}
                    onChange={(event) => updateDraft("internalCode", event.currentTarget.value)}
                />
                <TextInput
                    label="Código fabricante"
                    value={draft.manufacturerCode}
                    onChange={(event) =>
                        updateDraft("manufacturerCode", event.currentTarget.value)}
                />
                <NumberInput
                    label="Preço unitário (R$)"
                    value={draft.unitPrice}
                    onChange={(value) => updateDraft("unitPrice", String(value))}
                    min={0}
                    decimalScale={2}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <NumberInput
                    label="Quantidade"
                    value={draft.quantity}
                    onChange={(value) => updateDraft("quantity", String(value))}
                    min={1}
                    allowDecimal={false}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <NumberInput
                    label="Margem (%)"
                    value={draft.markup}
                    onChange={(value) => updateDraft("markup", String(value))}
                    min={0}
                    max={1000}
                    allowDecimal={false}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <NumberInput
                    label="IPI (%)"
                    value={draft.ipi}
                    onChange={(value) => updateDraft("ipi", String(value))}
                    min={0}
                    decimalScale={2}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <Group align="end" wrap="nowrap">
                    <NumberInput
                        label={`ST (${draft.stIsPercentage ? "%" : "R$"})`}
                        value={draft.st}
                        onChange={(value) => updateDraft("st", String(value))}
                        min={0}
                        decimalScale={2}
                        decimalSeparator=","
                        thousandSeparator="."
                        style={{ flex: 1 }}
                    />
                    <Switch
                        label="Percentual"
                        aria-label="Informar ST como percentual"
                        checked={draft.stIsPercentage}
                        onChange={(event) =>
                            updateDraft("stIsPercentage", event.currentTarget.checked)}
                    />
                </Group>
                <NumberInput
                    label="Frete de compra (R$)"
                    value={draft.purchaseShipping}
                    onChange={(value) => updateDraft("purchaseShipping", String(value))}
                    min={0}
                    decimalScale={2}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <NumberInput
                    label="Frete de envio (R$)"
                    value={draft.customerShipping}
                    onChange={(value) => updateDraft("customerShipping", String(value))}
                    min={0}
                    decimalScale={2}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <NumberInput
                    label="Valor extra (R$)"
                    value={draft.extraValue}
                    onChange={(value) => updateDraft("extraValue", String(value))}
                    min={0}
                    decimalScale={2}
                    decimalSeparator=","
                    thousandSeparator="."
                />
                <Group align="end" wrap="nowrap">
                    <NumberInput
                        label={`Desconto (${draft.discountIsPercentage ? "%" : "R$"})`}
                        value={draft.discount}
                        onChange={(value) => updateDraft("discount", String(value))}
                        min={0}
                        decimalScale={2}
                        decimalSeparator=","
                        thousandSeparator="."
                        style={{ flex: 1 }}
                    />
                    <Switch
                        label="Percentual"
                        aria-label="Informar desconto como percentual"
                        checked={draft.discountIsPercentage}
                        onChange={(event) =>
                            updateDraft("discountIsPercentage", event.currentTarget.checked)}
                    />
                </Group>
            </SimpleGrid>

            {error && <Alert color="red" role="alert">{error}</Alert>}

            <Group justify="flex-end">
                <Button variant="default" radius="lg" onClick={onCancel}>
                    Cancelar
                </Button>
                <Button variant="light" color="violet" radius="lg" onClick={handleSave}>
                    Salvar alterações
                </Button>
            </Group>
        </Stack>
    )
}

export default ImportItemsReviewEditor
