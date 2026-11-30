import { notifications } from "@mantine/notifications"

import {
    Button,
    Divider,
    Group,
    Modal,
    Stack,
    Tabs,
    Text,
    ThemeIcon,
} from "@mantine/core"
import { IconClipboardText, IconListCheck } from "@tabler/icons-react"

import { useAppDispatch, useAppSelector } from "@/app/reduxHooks"

import type { BudgetFormScope } from "../../../../store/@rootReducer"
import {
    selectCanImportItems,
    selectImportHasReview,
    selectImportItemsState,
} from "../../../../store/importItems.selectors"
import {
    resetImportItems,
    setImportItemReference,
    setImportItemsStep,
    setImportItemsText,
} from "../../../../store/importItems.slice"
import { addImportedItems, analyzeImportItems } from "../../../../store/importItems.thunk"
import ImportItemsInputStep from "./importItems/ImportItemsInputStep"
import ImportItemsReviewStep from "./importItems/ImportItemsReviewStep"

interface ImportItemsDialogProps {
    scope: BudgetFormScope;
    opened: boolean;
    onClose: () => void;
}

const ImportItemsDialog = ({ scope, opened, onClose }: ImportItemsDialogProps) => {
    const dispatch = useAppDispatch()
    const importState = useAppSelector((state) => selectImportItemsState(state, scope))
    const hasReview = useAppSelector((state) => selectImportHasReview(state, scope))
    const canImport = useAppSelector((state) => selectCanImportItems(state, scope))
    const isAnalyzing = importState.status === "analyzing"

    const handleClose = () => {
        onClose()
    }

    const handleAnalyze = () => {
        void dispatch(analyzeImportItems({ scope }))
    }

    const handleImport = async () => {
        try {
            await dispatch(addImportedItems({ scope })).unwrap()
            dispatch(resetImportItems(scope))
            handleClose()
        } catch (error) {
            notifications.show({
                title: "Não foi possível adicionar os itens",
                message: typeof error === "string"
                    ? error
                    : "Revise a lista e tente novamente.",
                position: "bottom-right",
                color: "red",
            })
        }
    }

    return (
        <Modal
            opened={opened}
            onClose={handleClose}
            title={(
                <Group gap="sm">
                    <ThemeIcon variant="light" color="violet" radius="md" size="lg">
                        <IconClipboardText size={20} />
                    </ThemeIcon>
                    <Stack gap={0}>
                        <Text fw={600}>Adicionar itens via texto</Text>
                        <Text size="xs" c="dimmed">Importe uma lista para o orçamento</Text>
                    </Stack>
                </Group>
            )}
            size="xl"
        >
            <Stack gap="md">
                <Tabs
                    value={importState.activeStep}
                    keepMounted={false}
                    variant="pills"
                    color="violet"
                    radius="lg"
                    onChange={(value) => {
                        if (value === "input" || (value === "review" && hasReview)) {
                            dispatch(setImportItemsStep({ scope, step: value }))
                        }
                    }}
                >
                    <Tabs.List grow>
                        <Tabs.Tab value="input" leftSection={<IconClipboardText size={17} />}>
                            Lista de itens
                        </Tabs.Tab>
                        <Tabs.Tab
                            value="review"
                            leftSection={<IconListCheck size={17} />}
                            disabled={!hasReview || isAnalyzing}
                        >
                            Conferência
                        </Tabs.Tab>
                    </Tabs.List>

                    <Tabs.Panel value="input" pt="md">
                        <ImportItemsInputStep
                            text={importState.text}
                            isAnalyzing={isAnalyzing}
                            onTextChange={(text) => dispatch(setImportItemsText({ scope, text }))}
                        />
                    </Tabs.Panel>
                    <Tabs.Panel value="review" pt="md">
                        <ImportItemsReviewStep
                            items={importState.items}
                            errors={importState.errors}
                            searchError={importState.searchError}
                            onReferenceChange={(line, referenceId) =>
                                dispatch(setImportItemReference({ scope, line, referenceId }))}
                        />
                    </Tabs.Panel>
                </Tabs>

                <Divider />
                <Group justify="space-between">
                    {importState.activeStep === "input" ? (
                        <>
                            <Button variant="default" radius="lg" onClick={handleClose}>
                                Fechar
                            </Button>
                            <Button
                                radius="lg"
                                variant="light"
                                leftSection={<IconClipboardText size={17} />}
                                loading={isAnalyzing}
                                disabled={!importState.text.trim()}
                                onClick={handleAnalyze}
                            >
                                Analisar lista
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button
                                variant="default"
                                radius="lg"
                                onClick={() =>
                                    dispatch(setImportItemsStep({ scope, step: "input" }))}
                            >
                                Voltar para a lista
                            </Button>
                            <Button
                                radius="lg"
                                variant="light"
                                leftSection={<IconListCheck size={18} />}
                                disabled={!canImport}
                                onClick={() => void handleImport()}
                            >
                                Adicionar itens ao orçamento
                            </Button>
                        </>
                    )}
                </Group>
            </Stack>
        </Modal>
    )
}

export default ImportItemsDialog
