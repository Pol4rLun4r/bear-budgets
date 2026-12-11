import { memo, useEffect, useRef, useState } from 'react';
import { ActionIcon, Alert, Button, Group, Loader, Modal, Popover, ScrollArea, Stack, Text, TextInput, Transition } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { notifications } from '@mantine/notifications';
import { IconCheck, IconLink, IconSearch, IconX } from '@tabler/icons-react';

import BudgetForm from '@/features/budget/budgetForm/@BudgetForm';
import budgetFormClasses from '@/features/budget/budgetForm/budgetForm.module.css';
import { resetItemForm } from '@/features/budget/itemForm/store/itemForm.slice';
import { resetStep } from '@/features/budget/itemForm/store/steps.slice';
import { resetReferenceLink } from '@/features/budget/itemForm/store/linkForm.slice';
import { useAppDispatch, useAppSelector } from '@/app/reduxHooks';
import { selectBudgetAttachmentsBusy, selectBudgetEditHasChanges } from '@/features/budget/budgetForm/store/budgetForm.selectors';
import { resetBudgetAttachments } from '@/features/budget/budgetForm/store/attachments.slice';
import { resetTable } from '@/features/budget/budgetForm/store/itemTable.slice';
import { resetImportItems } from '@/features/budget/budgetForm/store/importItems.slice';
import { resetQuotation } from '@/features/budget/budgetForm/store/quotationInfo.slice';
import { setOriginalBudget } from '@/features/budget/budgetForm/store/originalBudgetSlice';
import { loadQuotationIntoEditScope } from '@/features/budget/budgetForm/store/loadQuotationIntoEditScope';
import { useGetFullQuotationQuery, useGetQuotationSummariesQuery } from '@/features/budget/budgetForm/store/quotation.api';

import classes from '../OrdersPage.module.css';

export const OrderBudgetLink = memo(({
    quotationId,
    onLink,
}: {
    quotationId: number | null;
    onLink: (quotationId: number | null) => void;
}) => {
    const dispatch = useAppDispatch();
    const [searchOpened, setSearchOpened] = useState(false);
    const [search, setSearch] = useState('');
    const [selectedQuotationId, setSelectedQuotationId] = useState<number | null>(null);
    const [activeBudgetId, setActiveBudgetId] = useState<number | null>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);
    const [debouncedSearch] = useDebouncedValue(search, 250);
    const hasChanges = useAppSelector(selectBudgetEditHasChanges);
    const currentEditQuotationId = useAppSelector(
        (state) => state.budgetForm.quotationInfo.budget_form_edit.id,
    );
    const attachmentsBusy = useAppSelector((state) => selectBudgetAttachmentsBusy(state, 'budget_form_edit'));
    const attachmentState = useAppSelector((state) => state.budgetForm.attachments.budget_form_edit);
    const {
        currentData: quotations,
        isFetching: searching,
        isError: searchError,
    } = useGetQuotationSummariesQuery(
        { query: debouncedSearch.trim() },
        { skip: !searchOpened || !debouncedSearch.trim() },
    );
    const {
        currentData: fullQuotation,
        isFetching: loadingBudget,
        isError: budgetError,
        refetch: retryBudgetLoad,
    } = useGetFullQuotationQuery(activeBudgetId ?? 0, {
        skip: activeBudgetId === null,
        refetchOnMountOrArgChange: true,
    });

    useEffect(() => {
        if (searchOpened) {
            searchInputRef.current?.focus();
        }
    }, [searchOpened]);

    useEffect(() => {
        if (
            activeBudgetId !== null
            && !loadingBudget
            && !budgetError
            && currentEditQuotationId !== activeBudgetId
            && fullQuotation?.quotation.id === activeBudgetId
        ) {
            loadQuotationIntoEditScope(dispatch, fullQuotation);
        }
    }, [activeBudgetId, budgetError, currentEditQuotationId, dispatch, fullQuotation, loadingBudget]);

    const resetBudgetEditState = () => {
        dispatch(resetItemForm('item_form_edit'));
        dispatch(resetStep('item_form_edit'));
        dispatch(resetReferenceLink('item_form_edit'));
        dispatch(resetTable('budget_form_edit'));
        dispatch(resetImportItems('budget_form_edit'));
        dispatch(resetQuotation('budget_form_edit'));
        dispatch(resetBudgetAttachments('budget_form_edit'));
            dispatch(setOriginalBudget({ scope: "budget_form_edit", data: null }));
    };

    const openLinkedBudget = async () => {
        if (hasChanges || attachmentsBusy) {
            notifications.show({
                title: 'Formulário de orçamento ocupado',
                message: 'Feche ou conclua a edição de outro orçamento antes de abrir este.',
                color: 'orange',
                position: 'bottom-right',
            });
            return;
        }

        try {
            if (attachmentState.draftId) {
                await window.api.attachments.discardDraft(attachmentState.draftId);
            }
            resetBudgetEditState();
            setActiveBudgetId(quotationId);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível abrir o orçamento',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    const discardAndCloseBudget = async () => {
        if (attachmentsBusy) {
            notifications.show({
                title: 'Anexos em processamento',
                message: 'Aguarde a conclusão da operação antes de fechar o orçamento.',
                color: 'orange',
                position: 'bottom-right',
            });
            return;
        }

        try {
            if (attachmentState.draftId) {
                await window.api.attachments.discardDraft(attachmentState.draftId);
            }
            resetBudgetEditState();
            setActiveBudgetId(null);
        } catch (error) {
            notifications.show({
                title: 'Não foi possível descartar as alterações',
                message: error instanceof Error ? error.message : 'Ocorreu um erro desconhecido.',
                color: 'red',
                position: 'bottom-right',
            });
        }
    };

    const requestCloseBudget = () => {
        if (attachmentsBusy) {
            notifications.show({
                title: 'Anexos em processamento',
                message: 'Aguarde a conclusão da operação antes de fechar o orçamento.',
                color: 'orange',
                position: 'bottom-right',
            });
            return;
        }

        void discardAndCloseBudget();
    };

    const searchResults = (quotations ?? []).filter((quotation) => (
        quotation.id !== undefined
        && (String(quotation.id).includes(debouncedSearch.trim())
            || String(quotation.id).padStart(6, '0').includes(debouncedSearch.trim()))
    ));

    const formatQuotationId = (id: number) => String(id).padStart(6, '0');

    return (
        <>
            <Stack gap="xs">
                {quotationId !== null ? (
                    <Group gap="xs" wrap="nowrap">
                        <Button
                            fullWidth
                            variant="light"
                            color="teal"
                            leftSection={<IconLink size={16} />}
                            onClick={() => void openLinkedBudget()}
                        >
                            Orçamento {formatQuotationId(quotationId)}
                        </Button>
                        <ActionIcon
                            variant="light"
                            color="red"
                            size="lg"
                            aria-label="Remover vínculo do orçamento"
                            title="Remover vínculo do orçamento"
                            onClick={() => onLink(null)}
                        >
                            <IconX size={16} />
                        </ActionIcon>
                    </Group>
                ) : (
                        <Popover
                            opened={searchOpened}
                            onChange={setSearchOpened}
                            position="bottom-start"
                            width="target"
                            withinPortal
                            shadow="md"
                            closeOnClickOutside={false}
                        >
                            <Popover.Target>
                                <div className={classes.budgetLinkMorph}>
                                    <Transition
                                        mounted={!searchOpened}
                                        transition="fade-right"
                                        duration={180}
                                        timingFunction="ease"
                                        keepMounted
                                    >
                                        {(transitionStyles) => (
                                            <Button
                                                className={classes.budgetLinkMorphLayer}
                                                style={{
                                                    ...transitionStyles,
                                                    pointerEvents: searchOpened ? 'none' : 'auto',
                                                }}
                                                fullWidth
                                                variant="light"
                                                color="violet"
                                                leftSection={<IconLink size={16} />}
                                                aria-hidden={searchOpened}
                                                tabIndex={searchOpened ? -1 : 0}
                                                onClick={() => {
                                                    setSearch('');
                                                    setSelectedQuotationId(null);
                                                    setSearchOpened(true);
                                                }}
                                            >
                                                Vincular a um orçamento
                                            </Button>
                                        )}
                                    </Transition>
                                    <Transition
                                        mounted={searchOpened}
                                        transition="fade-left"
                                        duration={180}
                                        timingFunction="ease"
                                        keepMounted
                                    >
                                        {(transitionStyles) => (
                                            <TextInput
                                                ref={searchInputRef}
                                                className={classes.budgetLinkMorphLayer}
                                                style={{
                                                    ...transitionStyles,
                                                    pointerEvents: searchOpened ? 'auto' : 'none',
                                                }}
                                                size="sm"
                                                placeholder="Número do orçamento"
                                                aria-label="Buscar orçamento pelo número"
                                                aria-hidden={!searchOpened}
                                                tabIndex={searchOpened ? 0 : -1}
                                                disabled={!searchOpened}
                                                inputMode="numeric"
                                                leftSection={<IconSearch size={15} />}
                                                rightSection={(
                                                    <Group gap={2} wrap="nowrap">
                                                        <ActionIcon
                                                            size="sm"
                                                            variant="light"
                                                            color="teal"
                                                            aria-label="Confirmar vínculo do orçamento"
                                                            disabled={selectedQuotationId === null}
                                                            onClick={() => {
                                                                if (selectedQuotationId === null) return;
                                                                onLink(selectedQuotationId);
                                                                setSearchOpened(false);
                                                            }}
                                                        >
                                                            <IconCheck size={15} />
                                                        </ActionIcon>
                                                        <ActionIcon
                                                            size="sm"
                                                            variant="subtle"
                                                            color="gray"
                                                            aria-label="Cancelar busca de orçamento"
                                                            onClick={() => {
                                                                setSearchOpened(false);
                                                                setSearch('');
                                                                setSelectedQuotationId(null);
                                                            }}
                                                        >
                                                            <IconX size={15} />
                                                        </ActionIcon>
                                                    </Group>
                                                )}
                                                rightSectionWidth={64}
                                                rightSectionPointerEvents="all"
                                                value={search}
                                                onChange={(event) => {
                                                    setSearch(event.currentTarget.value.replace(/\D/g, ''));
                                                    setSelectedQuotationId(null);
                                                }}
                                            />
                                        )}
                                    </Transition>
                                </div>
                            </Popover.Target>
                            <Popover.Dropdown p="xs">
                                {searching && <Loader size="sm" mx="auto" />}
                                {searchError && <Text size="xs" c="red">Não foi possível buscar os orçamentos.</Text>}
                                {!searching && !searchError && debouncedSearch.trim() && searchResults.length === 0 && (
                                    <Text size="xs" c="dimmed">Nenhum orçamento encontrado.</Text>
                                )}
                                {!debouncedSearch.trim() && (
                                    <Text size="xs" c="dimmed">Digite o número para buscar.</Text>
                                )}
                                {searchResults.length > 0 && (
                                    <ScrollArea h={160} type="auto" offsetScrollbars>
                                        <Stack gap={4}>
                                            {searchResults.map((quotation) => {
                                                const id = quotation.id;
                                                if (id === undefined) return null;

                                                return (
                                                    <Button
                                                        key={id}
                                                        fullWidth
                                                        variant={selectedQuotationId === id ? 'light' : 'subtle'}
                                                        color={selectedQuotationId === id ? 'violet' : 'gray'}
                                                        justify="flex-start"
                                                        size="sm"
                                                        className={classes.quotationOption}
                                                        onClick={() => setSelectedQuotationId(id)}
                                                    >
                                                        <Stack gap={2} align="flex-start" w="100%">
                                                            <Text size="sm" fw={600}>
                                                                Orçamento {formatQuotationId(id)}
                                                            </Text>
                                                            {quotation.notes && (
                                                                <Text size="xs" c="dimmed" lineClamp={2} title={quotation.notes}>
                                                                    {quotation.notes}
                                                                </Text>
                                                            )}
                                                        </Stack>
                                                    </Button>
                                                );
                                            })}
                                        </Stack>
                                    </ScrollArea>
                                )}
                            </Popover.Dropdown>
                        </Popover>
                )}
            </Stack>

            <Modal
                opened={activeBudgetId !== null}
                onClose={requestCloseBudget}
                title={(
                    <>
                        Orçamento {activeBudgetId === null ? '' : formatQuotationId(activeBudgetId)}
                        <Text span inherit fw={600} c="blue">
                            {' · disponível apenas para consulta'}
                        </Text>
                    </>
                )}
                size="100%"
                classNames={{
                    inner: 'app-modal-inner',
                    content: budgetFormClasses.modalContent,
                    body: budgetFormClasses.modalBody,
                }}
            >
                {loadingBudget && <Loader mx="auto" my="xl" />}
                {budgetError && (
                    <Stack align="center" py="xl">
                        <Text c="red">Não foi possível carregar este orçamento.</Text>
                        <Button onClick={() => void retryBudgetLoad()}>Tentar novamente</Button>
                    </Stack>
                )}
                {!loadingBudget && !budgetError && !fullQuotation && activeBudgetId !== null && (
                    <Alert color="red">
                        O orçamento {formatQuotationId(activeBudgetId)} não foi encontrado.
                    </Alert>
                )}
                {activeBudgetId !== null
                    && currentEditQuotationId === activeBudgetId
                    && fullQuotation?.quotation.id === activeBudgetId && (
                    <BudgetForm scope="budget_form_edit" close={requestCloseBudget} readOnly />
                )}
            </Modal>
        </>
    );
});
