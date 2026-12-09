import { useEffect, useState } from "react";
import {
    ActionIcon,
    Button,
    Group,
    Modal,
    Paper,
    Stack,
    Textarea,
    TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { IconPlus, IconTrash } from "@tabler/icons-react";
import { useCreateSupplierMutation, useUpdateSupplierMutation } from "../store/suppliers.api";

interface SupplierFormModalProps {
    opened: boolean;
    onClose: () => void;
    supplier?: Supplier | null;
    readOnly?: boolean;
    onSaved?: (supplier: Supplier) => void;
}

const errorMessage = (error: unknown) =>
    error && typeof error === "object" && "error" in error && typeof error.error === "string"
        ? error.error
        : error instanceof Error ? error.message : "Tente novamente.";

const SupplierFormModal = ({ opened, onClose, supplier, readOnly = false, onSaved }: SupplierFormModalProps) => {
    const [name, setName] = useState("");
    const [notes, setNotes] = useState("");
    const [fields, setFields] = useState<SupplierFieldInput[]>([]);
    const [initialDraft, setInitialDraft] = useState<{
        name: string;
        notes: string | null;
        fields: SupplierFieldInput[];
    } | null>(null);
    const [createSupplier, { isLoading: isCreating }] = useCreateSupplierMutation();
    const [updateSupplier, { isLoading: isUpdating }] = useUpdateSupplierMutation();

    useEffect(() => {
        if (!opened) return;

        const frame = window.requestAnimationFrame(() => {
            const initialName = supplier?.name ?? "";
            const initialNotes = supplier?.notes?.trim() || null;
            const initialFields = supplier?.fields.map(({ name: fieldName, value }) => ({
                name: fieldName.trim(),
                value: value.trim(),
            })) ?? [];
            setName(initialName);
            setNotes(initialNotes ?? "");
            setFields(initialFields);
            setInitialDraft(supplier ? {
                name: initialName.trim(),
                notes: initialNotes,
                fields: initialFields,
            } : null);
        });

        return () => window.cancelAnimationFrame(frame);
    }, [opened, supplier]);

    const save = async () => {
        if (!name.trim()) return;
        try {
            const result = supplier
                ? await updateSupplier({ id: supplier.id, name, notes, fields }).unwrap()
                : await createSupplier({ name, notes, fields }).unwrap();
            notifications.show({
                color: "green",
                title: supplier ? "Fornecedor atualizado" : "Fornecedor criado",
                message: "Os dados foram salvos.",
            });
            onSaved?.(result);
            onClose();
        } catch (error) {
            notifications.show({
                color: "red",
                title: "Não foi possível salvar o fornecedor",
                message: errorMessage(error),
            });
        }
    };

    const updateField = (index: number, field: SupplierFieldInput) => {
        setFields((current) => current.map((item, itemIndex) => itemIndex === index ? field : item));
    };

    const normalizedNotes = notes.trim() || null;
    const normalizedFields = fields.map((field) => ({
        name: field.name.trim(),
        value: field.value.trim(),
    }));
    const draftSnapshot = JSON.stringify({
        name: name.trim(),
        notes: normalizedNotes,
        fields: normalizedFields,
    });
    const initialSnapshot = initialDraft
        ? JSON.stringify(initialDraft)
        : null;
    const normalizedFieldNames = new Set(
        normalizedFields.map((field) => field.name.normalize("NFKC").toLocaleLowerCase()),
    );
    const fieldsValid = normalizedFields.length <= 100
        && normalizedFieldNames.size === normalizedFields.length
        && normalizedFields.every((field) =>
            field.name.length > 0
            && field.name.length <= 80
            && field.value.length <= 10_000
        );
    const hasLegitimateChanges = supplier
        ? draftSnapshot !== initialSnapshot
        : name.trim().length > 0;
    const loading = isCreating || isUpdating;

    return (
        <Modal
            opened={opened}
            onClose={() => {
                if (!loading) onClose();
            }}
            title={readOnly ? "Fornecedor" : supplier ? "Editar fornecedor" : "Adicionar fornecedor"}
            centered
            size="lg"
            closeOnClickOutside={!loading}
            closeOnEscape={!loading}
        >
            <Stack gap="md">
                <TextInput
                    label="Nome ou apelido"
                    placeholder="Ex.: Horizonte Distribuição"
                    value={name}
                    maxLength={255}
                    required
                    disabled={loading || readOnly}
                    onChange={(event) => setName(event.currentTarget.value)}
                />
                <Textarea
                    label="Observação"
                    placeholder="Adicione uma observação opcional"
                    value={notes}
                    maxLength={10_000}
                    minRows={3}
                    disabled={loading || readOnly}
                    onChange={(event) => setNotes(event.currentTarget.value)}
                />

                <Stack gap="xs">
                    {fields.map((field, index) => (
                        <Paper key={index} withBorder p="sm" radius="sm">
                            <Group align="flex-end" gap="sm" wrap="nowrap">
                                <TextInput
                                    label="Nome do campo"
                                    placeholder="Ex.: E-mail"
                                    value={field.name}
                                    maxLength={80}
                                    disabled={loading || readOnly}
                                    style={{ flex: "1 1 12rem" }}
                                    onChange={(event) => updateField(index, {
                                        ...field,
                                        name: event.currentTarget.value,
                                    })}
                                />
                                <TextInput
                                    label="Conteúdo"
                                    placeholder="Informação do campo"
                                    value={field.value}
                                    maxLength={10_000}
                                    disabled={loading || readOnly}
                                    style={{ flex: "1 1 16rem" }}
                                    onChange={(event) => updateField(index, {
                                        ...field,
                                        value: event.currentTarget.value,
                                    })}
                                />
                                {!readOnly && (
                                    <ActionIcon
                                        aria-label="Remover campo"
                                        color="red"
                                        variant="subtle"
                                        disabled={loading}
                                        onClick={() => setFields((current) => current.filter((_, fieldIndex) => fieldIndex !== index))}
                                    >
                                        <IconTrash size={16} />
                                    </ActionIcon>
                                )}
                            </Group>
                        </Paper>
                    ))}

                    {!readOnly && <Button
                        variant="light"
                        leftSection={<IconPlus size={16} />}
                        disabled={loading || fields.length >= 100}
                        onClick={() => setFields((current) => [...current, { name: "", value: "" }])}
                    >
                        Adicionar novo campo
                    </Button>}
                </Stack>

                <Group justify="flex-end">
                    {readOnly ? (
                        <Button onClick={onClose}>Fechar</Button>
                    ) : (
                        <>
                    <Button variant="default" disabled={loading} onClick={onClose}>Cancelar</Button>
                    <Button
                        disabled={!name.trim() || name.trim().length > 255
                            || notes.length > 10_000 || !fieldsValid
                            || !hasLegitimateChanges || loading}
                        loading={loading}
                        onClick={() => void save()}
                    >
                        {supplier ? "Salvar alterações" : "Adicionar fornecedor"}
                    </Button>
                        </>
                    )}
                </Group>
            </Stack>
        </Modal>
    );
};

export default SupplierFormModal;
