import { memo, useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { ActionIcon, Alert, Autocomplete, Badge, Button, Divider, Group, Modal, Paper, Popover, SegmentedControl, Select, Stack, Text, Textarea, TextInput, ThemeIcon, Transition } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconCalendarStats, IconEye, IconNotes, IconPlus, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';

import BoardingInput from '@/features/budget/itemForm/components/ItemValues/inputs/Boarding/BoardingInput';
import BrandSelectWithCreate from '@/features/brands/components/BrandSelectWithCreate';
import ExpandableTextarea from '@/shared/inputs/ExpandableTextarea';

import OrderAttachments from '../OrderAttachments';
import type { OrderAttachmentDraftState } from '../orders.slice';
import type { OrderDraft, OrderStatus, OrderView } from '../ordersData';
import { resolveOrderEmailSupplierDetails } from '../orderEmailContent';
import {
    orderCustomers,
    addCalendarDays,
    differenceInDays,
    formatOrderDate,
    normalizeOrderDateInput,
    parseOrderDateInput,
} from '../ordersData';
import { getDeadlineLabel } from '../ordersUtils';
import { OrderBudgetLink } from './OrderBudgetLink';
import { ConfirmOrderDeleteModal } from './ConfirmOrderDeleteModal';
import OrderEmailActions from './OrderEmailActions';
import classes from '../OrdersPage.module.css';
import { OrderAttachmentsSkeleton } from './OrderSkeletons';
import SupplierFormModal from '@/features/suppliers/components/SupplierFormModal';
import { useGetSuppliersQuery } from '@/features/suppliers/store/suppliers.api';

const getErrorMessage = (error: unknown) =>
    error instanceof Error ? error.message : 'Tente novamente.';

const OrderDeliveryPreview = memo(({
    requestDate,
    deadlineDays,
    onRequestDateChange,
    onDeadlineDaysChange,
}: {
    requestDate: string | null;
    deadlineDays: number;
    onRequestDateChange: (value: string) => void;
    onDeadlineDaysChange: (value: number) => void;
}) => {
    const requestDateValue = requestDate
        ? new Date(`${requestDate}T00:00:00`)
        : new Date();
    const predictedDate = requestDate ? addCalendarDays(requestDate, deadlineDays) : '';
    const remainingDays = predictedDate ? differenceInDays(predictedDate) : null;

    return (
        <Paper className={classes.deliveryPreview} radius="lg" p="sm" withBorder>
            <Stack gap={6}>
                <Group gap="xs" wrap="nowrap">
                    <ThemeIcon size={24} radius="xl" variant="light" color="blue">
                        <IconCalendarStats size={15} stroke={1.8} />
                    </ThemeIcon>
                    <Text size="xs" fw={600} c="dimmed">Prazo e entrega</Text>
                </Group>
                <DateInput
                    size="xs"
                    label="Solicitação do pedido"
                    value={requestDate || null}
                    onChange={(value) => onRequestDateChange(normalizeOrderDateInput(value))}
                    valueFormat="DD/MM/YYYY"
                    dateParser={parseOrderDateInput}
                    clearable
                    popoverProps={{ withinPortal: true }}
                />
                <BoardingInput
                    baseDate={requestDateValue}
                    value={deadlineDays}
                    defaultMode="calendarDays"
                    label="Previsão de entrega"
                    size="xs"
                    onChange={onDeadlineDaysChange}
                />
                <Text size="xs" c="dimmed">Entrega prevista</Text>
                <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
                    <Text fw={700} size="sm">{formatOrderDate(predictedDate)}</Text>
                    {remainingDays !== null && (
                        <Badge
                            size="xs"
                            variant="light"
                            color={remainingDays < 0 ? 'red' : 'teal'}
                            style={{ flexShrink: 0 }}
                        >
                            {getDeadlineLabel(remainingDays)}
                        </Badge>
                    )}
                </Group>
            </Stack>
        </Paper>
    );
});

export const OrderFormModal = ({
    opened,
    draft: sourceDraft,
    attachments,
    attachmentDraftId,
    attachmentStatus,
    attachmentError,
    emailOrder,
    emailSettings,
    emailSettingsReady,
    onPrepareAttachments,
    attachmentsBusy,
    canSubmit,
    statuses,
    title,
    submitLabel,
    onDraftChange,
    onAttachmentsChange,
    onAttachmentMutatingChange,
    onClose,
    onCancel,
    onSubmit,
    onSubmitContinue,
    onDelete,
    deleteLoading = false,
    submitLoading = false,
}: {
    opened: boolean;
    draft: OrderDraft | null;
    attachments: OrderAttachmentDraftItem[];
    attachmentDraftId: string | null;
    attachmentStatus: OrderAttachmentDraftState['status'];
    attachmentError: string | null;
    emailOrder: OrderView | null;
    emailSettings: OrderEmailSettings;
    emailSettingsReady: boolean;
    onPrepareAttachments: (orderId?: number) => void;
    attachmentsBusy: boolean;
    canSubmit: (draft: OrderDraft) => boolean;
    statuses: OrderStatus[];
    title: string;
    submitLabel: string;
    onDraftChange: (draft: OrderDraft) => void;
    onAttachmentsChange: (attachments: OrderAttachmentDraftItem[]) => void;
    onAttachmentMutatingChange: (mutating: boolean) => void;
    onClose: (draft: OrderDraft) => void;
    onCancel: (draft: OrderDraft) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>, draft: OrderDraft) => void;
    onSubmitContinue?: (draft: OrderDraft) => void;
    onDelete?: () => void;
    deleteLoading?: boolean;
    submitLoading?: boolean;
}) => {
    const [formState, setFormState] = useState(() => ({
        sourceDraft,
        draft: sourceDraft,
    }));
    const [deleteConfirmOpened, setDeleteConfirmOpened] = useState(false);
    const [supplierModalOpened, setSupplierModalOpened] = useState(false);
    const [supplierDetailsOpened, setSupplierDetailsOpened] = useState(false);
    const [paymentConditions, setPaymentConditions] = useState<string[]>([]);
    const { data: suppliers = [] } = useGetSuppliersQuery();
    if (formState.sourceDraft !== sourceDraft) {
        setFormState({ sourceDraft, draft: sourceDraft });
    }

    useEffect(() => {
        if (!opened || !formState.draft || formState.draft === sourceDraft) return undefined;
        const draft = formState.draft;
        const timer = window.setTimeout(() => onDraftChange(draft), 250);
        return () => window.clearTimeout(timer);
    }, [formState.draft, onDraftChange, opened, sourceDraft]);

    useEffect(() => {
        if (!opened) return undefined;

        let isMounted = true;
        window.api.paymentConditions.get().then((conditions) => {
            if (isMounted) setPaymentConditions(conditions);
        }).catch((error: unknown) => {
            if (isMounted) {
                notifications.show({
                    color: 'red',
                    title: 'Não foi possível carregar as condições de pagamento',
                    message: getErrorMessage(error),
                });
            }
        });

        return () => {
            isMounted = false;
        };
    }, [opened]);

    const attachmentOrderId = sourceDraft?.id ?? null;
    useEffect(() => {
        if (opened && attachmentOrderId !== null) {
            onPrepareAttachments(attachmentOrderId ? Number(attachmentOrderId) : undefined);
        }
    }, [attachmentOrderId, onPrepareAttachments, opened]);

    const draft = formState.draft ?? sourceDraft;
    const supplierQuery = draft?.supplier.trim().toLocaleLowerCase() ?? "";
    const supplierOptions = supplierQuery
        ? suppliers.filter((supplier) =>
            supplier.name.toLocaleLowerCase().includes(supplierQuery)
        )
        : suppliers;
    const update = useCallback((changes: Partial<OrderDraft>) =>
        setFormState((current) => ({
            ...current,
            draft: current.draft ? { ...current.draft, ...changes } : current.draft,
        })), []);
    const handleBrandChange = useCallback((_brandId: number | null, brandName: string | null) => {
        update({ brand: brandName ?? '' });
    }, [update]);
    const handleRequestDateChange = useCallback((requestDate: string) => {
        update({ requestDate });
    }, [update]);
    const handleDeadlineDaysChange = useCallback((deadlineDays: number) => {
        update({ deadlineDays });
    }, [update]);
    const handleBudgetLink = useCallback((linkedQuotationId: number | null) => {
        update({ linkedQuotationId });
    }, [update]);
    const emailActionOrder = useMemo(() => {
        if (!emailOrder) return null;

        const supplier = suppliers.find((current) => current.id === draft?.supplierId);
        return {
            ...emailOrder,
            ...resolveOrderEmailSupplierDetails(emailOrder, supplier),
            attachments: attachments
                .filter((attachment) => !attachment.removed)
                .map((attachment) => ({
                    id: attachment.id,
                    name: attachment.display_name,
                    sizeBytes: attachment.size_bytes,
                    mimeType: attachment.mime_type,
                    availability: attachment.availability,
                })),
        };
    }, [attachments, draft?.supplierId, emailOrder, suppliers]);

    if (!sourceDraft || !draft) return null;
    const syncDraft = () => onDraftChange(draft);
    const close = () => {
        syncDraft();
        onClose(draft);
    };
    const cancel = () => {
        syncDraft();
        onCancel(draft);
    };

    return (
        <>
        <Modal.Root
            opened={opened}
            onClose={close}
            centered
            size="lg"
            padding={0}
            radius="lg"
            transitionProps={{ transition: 'pop', duration: 180 }}
            classNames={{
                root: classes.modalControls,
                inner: `${classes.createOrderModalInner} app-modal-inner`,
                content: classes.createOrderModalContent,
            }}
        >
            <Modal.Overlay backgroundOpacity={0.55} />
            <Modal.Content radius="lg">
                <div className={classes.createOrderPane}>
                    <Modal.Header px="lg" pt="md" pb="sm">
                        <Modal.Title>{title}</Modal.Title>
                        <Modal.CloseButton />
                    </Modal.Header>
                    <form
                        className={classes.createOrderFormShell}
                        onSubmit={(event) => {
                            event.preventDefault();
                            syncDraft();
                            onSubmit(event, draft);
                        }}
                    >
                        <div className={classes.createOrderScrollableContent}>
                            <Modal.Body p="lg" pt={0} className={classes.formModalBody}>
                            <Stack gap="sm" className={classes.createOrderForm}>
                                <div className={classes.createOrderPrimaryFields}>
                                    <TextInput
                                        label="Descrição do pedido"
                                        placeholder="Descreva brevemente o pedido..."
                                        value={draft.description}
                                        onChange={(event) => update({ description: event.currentTarget.value })}
                                        required
                                        data-autofocus
                                    />
                                    <Select
                                        className={classes.createOrderStatusField}
                                        title={statuses.find((status) => status.id === draft.statusId)?.name}
                                        label="Status"
                                        data={statuses.map((status) => ({ value: status.id, label: status.name }))}
                                        value={draft.statusId}
                                        onChange={(value) => update({ statusId: value ?? statuses[0]?.id ?? '' })}
                                        leftSection={(
                                            <span
                                                className={classes.selectStatusDot}
                                                style={{ backgroundColor: statuses.find((status) => status.id === draft.statusId)?.color }}
                                            />
                                        )}
                                        renderOption={({ option }) => {
                                            const status = statuses.find((item) => item.id === option.value);
                                            return (
                                                <Group gap="xs" wrap="nowrap" className={classes.statusSelectOption} title={option.label}>
                                                    <span className={classes.selectStatusDot} style={{ backgroundColor: status?.color }} />
                                                    <span className={classes.statusSelectLabel}>{option.label}</span>
                                                </Group>
                                            );
                                        }}
                                    />
                                </div>
                                <div className={classes.createOrderFields}>
                                    <Select
                                        label="Cliente"
                                        placeholder="Opcional"
                                        data={orderCustomers}
                                        value={draft.customer || null}
                                        onChange={(value) => update({ customer: value ?? '' })}
                                        searchable
                                        clearable
                                        disabled
                                    />
                                    <BrandSelectWithCreate
                                        value={undefined}
                                        brandName={draft.brand || null}
                                        placeholder="Opcional"
                                        onChange={handleBrandChange}
                                    />
                                    <TextInput
                                        label="Referência externa"
                                        placeholder="Ex.: REF-2026-001"
                                        value={draft.reference}
                                        onChange={(event) => update({ reference: event.currentTarget.value })}
                                    />
                                </div>
                                <div className={classes.createOrderFinancialFields}>
                                    <Group gap={0} align="flex-end" wrap="nowrap">
                                        <TextInput
                                            className={classes.inputWithNote}
                                            label="Margem (%)"
                                            placeholder="Opcional"
                                            value={draft.margin}
                                            onChange={(event) => update({ margin: event.currentTarget.value })}
                                        />
                                        <Popover position="bottom-end" withinPortal>
                                            <Popover.Target>
                                                <ActionIcon
                                                    className={classes.noteButton}
                                                    type="button"
                                                    variant="light"
                                                    color={draft.marginNote.trim() ? 'teal' : 'violet'}
                                                    aria-label="Adicionar justificativa da margem"
                                                    title="Justificativa da margem"
                                                >
                                                    <IconNotes size={17} />
                                                </ActionIcon>
                                            </Popover.Target>
                                            <Popover.Dropdown p="sm" w={280}>
                                                <Textarea
                                                    label="Justificativa da margem"
                                                    placeholder="Explique o motivo desta margem..."
                                                    minRows={3}
                                                    maxRows={3}
                                                    autosize
                                                    value={draft.marginNote}
                                                    onChange={(event) => update({ marginNote: event.currentTarget.value })}
                                                />
                                            </Popover.Dropdown>
                                        </Popover>
                                    </Group>
                                    <Group gap={0} align="flex-end" wrap="nowrap">
                                        <Popover
                                            opened={Boolean(
                                                draft.supplier.trim()
                                                && draft.supplierId === null
                                                && supplierOptions.length === 0
                                            )}
                                            position="bottom-start"
                                            withinPortal
                                            withArrow
                                        >
                                            <Popover.Target>
                                                <Autocomplete
                                                    className={classes.inputWithNote}
                                                    label="Fornecedor"
                                                    placeholder="Opcional"
                                                    data={supplierOptions.map((supplier) => supplier.name)}
                                                    value={draft.supplier}
                                                    onChange={(value) => {
                                                        const selected = suppliers.find((supplier) => supplier.name === value);
                                                        update({
                                                            supplier: value,
                                                            supplierId: selected?.id ?? null,
                                                            supplierFields: selected?.fields.map(({ name, value: fieldValue }) => ({
                                                                name,
                                                                value: fieldValue,
                                                            })) ?? [],
                                                        });
                                                    }}
                                                />
                                            </Popover.Target>
                                            <Popover.Dropdown>
                                                <Text size="sm" c="red">Fornecedor não encontrado.</Text>
                                            </Popover.Dropdown>
                                        </Popover>
                                        {draft.supplierId !== null ? (
                                            <ActionIcon
                                                className={classes.noteButton}
                                                type="button"
                                                variant="light"
                                                color="green"
                                                aria-label="Editar fornecedor"
                                                title="Editar fornecedor"
                                                onClick={() => setSupplierDetailsOpened(true)}
                                            >
                                                <IconEye size={17} />
                                            </ActionIcon>
                                        ) : (
                                            <ActionIcon
                                                className={classes.noteButton}
                                                type="button"
                                                variant="light"
                                                color="violet"
                                                aria-label="Adicionar fornecedor"
                                                title="Adicionar fornecedor"
                                                onClick={() => setSupplierModalOpened(true)}
                                            >
                                                <IconPlus size={17} />
                                            </ActionIcon>
                                        )}
                                    </Group>

                                    <SupplierFormModal
                                        opened={supplierDetailsOpened}
                                        supplier={suppliers.find((supplier) => supplier.id === draft.supplierId) ?? null}
                                        onSaved={(supplier) => update({
                                            supplier: supplier.name,
                                            supplierId: supplier.id,
                                            supplierFields: supplier.fields.map(({ name, value }) => ({ name, value })),
                                        })}
                                        onClose={() => setSupplierDetailsOpened(false)}
                                    />
                                    <SupplierFormModal
                                        opened={supplierModalOpened}
                                        onClose={() => setSupplierModalOpened(false)}
                                        onSaved={(supplier) => update({
                                            supplier: supplier.name,
                                            supplierId: supplier.id,
                                            supplierFields: supplier.fields.map(({ name, value }) => ({ name, value })),
                                        })}
                                    />
                                    <Autocomplete
                                        label="Condição de pagamento"
                                        placeholder="Opcional"
                                        data={paymentConditions}
                                        value={draft.paymentCondition}
                                        maxLength={2_000}
                                        onChange={(paymentCondition) => update({ paymentCondition })}
                                    />
                                </div>
                                <Divider />
                                <div className={classes.createOrderFreightLayout}>
                                    <ExpandableTextarea
                                        label="Atenção"
                                        placeholder="Pontos importantes para este pedido..."
                                        minRows={3}
                                        compactRows={3}
                                        overflowLabel="Ver mais"
                                        radius="lg"
                                        value={draft.attention}
                                        onChange={(event) => update({ attention: event.currentTarget.value })}
                                    />
                                    <div className={classes.createOrderFreightFields}>
                                        <Group gap={0} align="flex-end" wrap="nowrap">
                                            <TextInput
                                                className={classes.inputWithNote}
                                                label="Nome da transportadora"
                                                placeholder="Opcional"
                                                value={draft.carrier}
                                                maxLength={255}
                                                onChange={(event) => update({ carrier: event.currentTarget.value })}
                                            />
                                            <Popover position="bottom-end" withinPortal>
                                                <Popover.Target>
                                                    <ActionIcon
                                                        className={classes.noteButton}
                                                        type="button"
                                                        variant="light"
                                                        color={draft.freightNote.trim() ? 'teal' : 'violet'}
                                                        aria-label="Adicionar observação do frete"
                                                        title="Observação do frete"
                                                    >
                                                        <IconNotes size={17} />
                                                    </ActionIcon>
                                                </Popover.Target>
                                                <Popover.Dropdown p="sm" w={560}>
                                                    <Textarea
                                                        label="Observação do frete"
                                                        placeholder="Adicione uma observação sobre o frete..."
                                                        minRows={6}
                                                        maxRows={6}
                                                        autosize
                                                        maxLength={10_000}
                                                        value={draft.freightNote}
                                                        onChange={(event) => update({ freightNote: event.currentTarget.value })}
                                                    />
                                                </Popover.Dropdown>
                                            </Popover>
                                        </Group>
                                        <SegmentedControl
                                            fullWidth
                                            value={draft.freightType ?? ''}
                                            onChange={(value) => update({
                                                freightType: value === 'FOB' || value === 'CIF'
                                                    ? value
                                                    : null,
                                            })}
                                            data={[
                                                { value: 'FOB', label: 'FOB' },
                                                { value: 'CIF', label: 'CIF' },
                                            ]}
                                        />
                                    </div>
                                    <div className={classes.createOrderNotesFullWidth}>
                                        <ExpandableTextarea
                                            label="Observações"
                                            placeholder="Anotações adicionais..."
                                            minRows={4}
                                            compactRows={4}
                                            expandToAvailableSpace
                                            overflowLabel="Ver mais"
                                            radius="lg"
                                            value={draft.notes}
                                            onChange={(event) => update({ notes: event.currentTarget.value })}
                                        />
                                    </div>
                                </div>
                            </Stack>
                            </Modal.Body>
                            <aside className={classes.createOrderAside}>
                                <Transition mounted={opened} transition="fade-left" duration={220} timingFunction="ease">
                                    {(transitionStyles) => (
                                        <div style={transitionStyles}>
                                            <OrderDeliveryPreview
                                                requestDate={draft.requestDate}
                                                deadlineDays={draft.deadlineDays}
                                                onRequestDateChange={handleRequestDateChange}
                                                onDeadlineDaysChange={handleDeadlineDaysChange}
                                            />
                                        </div>
                                    )}
                                </Transition>
                                <Paper className={classes.detailPanel} radius="lg" p="md" withBorder>
                                    <OrderBudgetLink
                                        quotationId={draft.linkedQuotationId}
                                        onLink={handleBudgetLink}
                                    />
                                    <Divider my="sm" />
                                    {attachmentStatus === 'error' ? (
                                        <Alert color="red" title="Não foi possível carregar os anexos">
                                            <Stack gap="xs">
                                                <Text size="sm">{attachmentError || 'Ocorreu um erro desconhecido.'}</Text>
                                                <Button
                                                    size="xs"
                                                    variant="light"
                                                    onClick={() => onPrepareAttachments(
                                                        sourceDraft.id ? Number(sourceDraft.id) : undefined,
                                                    )}
                                                >
                                                    Tentar novamente
                                                </Button>
                                            </Stack>
                                        </Alert>
                                    ) : attachmentStatus !== 'ready' ? (
                                        <OrderAttachmentsSkeleton />
                                    ) : (
                                        <OrderAttachments
                                            attachments={attachments}
                                            draftId={attachmentDraftId}
                                            linkedQuotationId={draft.linkedQuotationId}
                                            onChange={onAttachmentsChange}
                                            onMutatingChange={onAttachmentMutatingChange}
                                            disabled={attachmentsBusy || !attachmentDraftId}
                                        />
                                    )}
                                </Paper>
                            </aside>
                        </div>
                        <div className={classes.createOrderFooter}>
                            <Group justify="space-between">
                                <Group gap="xs">
                                    {emailActionOrder && (
                                        <OrderEmailActions
                                            order={emailActionOrder}
                                            settings={emailSettings}
                                            disabled={
                                                !emailSettingsReady
                                                || attachmentStatus !== 'ready'
                                                || deleteLoading
                                                || submitLoading
                                            }
                                        />
                                    )}
                                    {onDelete ? (
                                        <Button
                                            type="button"
                                            color="red"
                                            variant="light"
                                            leftSection={<IconTrash size={16} />}
                                            disabled={attachmentsBusy || deleteLoading || submitLoading}
                                            onClick={() => setDeleteConfirmOpened(true)}
                                        >
                                            Excluir
                                        </Button>
                                    ) : null}
                                </Group>
                                <Group gap="sm">
                                    {title === 'Novo pedido' && (
                                        <Button type="button" variant="default" onClick={cancel} disabled={submitLoading}>
                                            Cancelar
                                        </Button>
                                    )}
                                    {onSubmitContinue && (
                                        <Button
                                            type="button"
                                            variant="light"
                                            disabled={!canSubmit(draft) || !draft.description.trim() || deleteLoading || submitLoading}
                                            loading={submitLoading}
                                            onClick={() => {
                                                syncDraft();
                                                onSubmitContinue(draft);
                                            }}
                                        >
                                            Salvar e continuar
                                        </Button>
                                    )}
                                    <Button
                                        type="submit"
                                        variant="gradient"
                                        disabled={!canSubmit(draft) || !draft.description.trim() || deleteLoading || submitLoading}
                                        loading={submitLoading && !onSubmitContinue}
                                    >
                                        {submitLabel}
                                    </Button>
                                </Group>
                            </Group>
                        </div>
                    </form>
                </div>
            </Modal.Content>
        </Modal.Root>
        {onDelete && (
            <ConfirmOrderDeleteModal
                opened={deleteConfirmOpened}
                loading={deleteLoading}
                onClose={() => setDeleteConfirmOpened(false)}
                onConfirm={() => {
                    setDeleteConfirmOpened(false);
                    onDelete();
                }}
            />
        )}
        </>
    );
};
