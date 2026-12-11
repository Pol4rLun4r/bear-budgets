import {
    Button,
    Group,
    Modal,
    Paper,
    Select,
    Stack,
    Switch,
    Text,
    Textarea,
    TextInput,
} from '@mantine/core';

import type { OrderView } from '../ordersData';
import { buildOrderEmailBody, getOrderEmailSubject } from '../orderEmailContent';
import classes from './OrderEmailSettingsModal.module.css';

export type OrderEmailSubjectSuffix = 'description' | 'externalReference' | 'orderNumber';

interface OrderEmailSettingsModalProps {
    opened: boolean;
    subject: string;
    subjectSuffix: OrderEmailSubjectSuffix;
    introduction: string;
    includeAttachments: boolean;
    includeExternalReference: boolean;
    includeNotes: boolean;
    includeSupplierNote: boolean;
    saving: boolean;
    settingsReady: boolean;
    canSave: boolean;
    onSubjectChange: (subject: string) => void;
    onSubjectSuffixChange: (suffix: OrderEmailSubjectSuffix) => void;
    onIntroductionChange: (introduction: string) => void;
    onIncludeAttachmentsChange: (includeAttachments: boolean) => void;
    onIncludeExternalReferenceChange: (includeExternalReference: boolean) => void;
    onIncludeNotesChange: (includeNotes: boolean) => void;
    onIncludeSupplierNoteChange: (includeSupplierNote: boolean) => void;
    onSave: () => void;
    onClose: () => void;
}

const previewOrder: OrderView = {
    id: '123',
    position: 0,
    customer: '',
    description: 'Solicitação de compra de materiais elétricos',
    brand: '',
    requestDate: '2026-12-06',
    dueDate: '2026-12-18',
    statusId: 'requested',
    reference: 'REF-2026-041',
    margin: '40%',
    marginNote: 'Margem aplicada para esta compra',
    supplier: 'Fornecedor Exemplo',
    supplierId: null,
    supplierNote: 'Confirmar disponibilidade antes do envio',
    supplierFields: [
        { name: 'E-mail', value: 'compras@fornecedor.com.br' },
        { name: 'Telefone', value: '(11) 4002-8922' },
    ],
    carrier: 'Transportadora Exemplo',
    freightType: 'CIF',
    freightNote: 'Entrega pela manhã',
    paymentCondition: 'Pagamento em 30 dias',
    attention: 'Responsável pelo pedido',
    notes: 'Confirmar prazo de entrega antes do faturamento.',
    linkedQuotationId: null,
    attachments: [
        { id: 'preview-attachment-1', name: 'pedido_compra.pdf', sizeBytes: 0, mimeType: null },
        { id: 'preview-attachment-2', name: 'especificacao_tecnica.xlsx', sizeBytes: 0, mimeType: null },
    ],
};

const OrderEmailSettingsModal = ({
    opened,
    subject,
    subjectSuffix,
    introduction,
    includeAttachments,
    includeExternalReference,
    includeNotes,
    includeSupplierNote,
    saving,
    settingsReady,
    canSave,
    onSubjectChange,
    onSubjectSuffixChange,
    onIntroductionChange,
    onIncludeAttachmentsChange,
    onIncludeExternalReferenceChange,
    onIncludeNotesChange,
    onIncludeSupplierNoteChange,
    onSave,
    onClose,
}: OrderEmailSettingsModalProps) => {
    const previewSettings: OrderEmailSettings = {
        subject,
        subject_suffix: subjectSuffix,
        introduction,
        include_attachments: includeAttachments,
        include_external_reference: includeExternalReference,
        include_notes: includeNotes,
        include_supplier_note: includeSupplierNote,
    };
    const previewSubject = getOrderEmailSubject(previewOrder, previewSettings);
    const previewBody = buildOrderEmailBody(previewOrder, previewSettings);

    return (
        <Modal
            opened={opened}
            onClose={onClose}
            title="Configurações de e-mail"
            centered
            size="min(96vw, 1280px)"
            classNames={{ root: classes.modalControls, inner: 'app-modal-inner' }}
        >
            <div className={classes.panes}>
                <Paper className={classes.configurationPane} withBorder radius="lg" p="lg">
                    <Stack gap="md">
                        <div>
                            <Text fw={600}>Configuração</Text>
                            <Text size="sm" c="dimmed">
                                Defina o assunto e o texto de abertura do e-mail.
                            </Text>
                        </div>

                        <div className={classes.subjectFields}>
                            <TextInput
                                label="Assunto do e-mail"
                                placeholder="Ex.: Pedido de venda"
                                value={subject}
                                maxLength={255}
                                onChange={(event) => onSubjectChange(event.currentTarget.value)}
                                data-autofocus
                            />
                            <Select
                                label="Pós-fixo do assunto"
                                radius="lg"
                                data={[
                                    { value: 'description', label: 'Descrição do pedido' },
                                    { value: 'externalReference', label: 'Referência externa' },
                                    { value: 'orderNumber', label: 'Número do pedido no app' },
                                ]}
                                value={subjectSuffix}
                                onChange={(value) => {
                                    if (
                                        value === 'description'
                                        || value === 'externalReference'
                                        || value === 'orderNumber'
                                    ) {
                                        onSubjectSuffixChange(value);
                                    }
                                }}
                                allowDeselect={false}
                            />
                        </div>
                        <Textarea
                            label="Abertura do e-mail"
                            description="Opcional. Se ficar vazia, o e-mail não terá texto de abertura."
                            placeholder={'Olá, Fornecedor! Bom dia,\n\nEstamos confirmando a compra conforme as informações do pedido abaixo. Por favor, confira a solicitação e a previsão de entrega.'}
                            value={introduction}
                            maxLength={10_000}
                            onChange={(event) => onIntroductionChange(event.currentTarget.value)}
                            rows={3}
                            autosize={false}
                        />
                        <Switch
                            label="Citar anexos no e-mail"
                            description="Inclui os nomes dos arquivos do pedido na mensagem."
                            checked={includeAttachments}
                            onChange={(event) =>
                                onIncludeAttachmentsChange(event.currentTarget.checked)}
                        />
                        <Switch
                            label="Mostrar referência externa"
                            description="Inclui a referência externa do pedido no e-mail."
                            checked={includeExternalReference}
                            onChange={(event) => onIncludeExternalReferenceChange(event.currentTarget.checked)}
                        />
                        <Switch
                            label="Mostrar observações"
                            description="Inclui as observações gerais do pedido no e-mail."
                            checked={includeNotes}
                            onChange={(event) => onIncludeNotesChange(event.currentTarget.checked)}
                        />
                        <Switch
                            label="Mostrar observação do fornecedor"
                            description="Inclui a observação cadastrada no fornecedor."
                            checked={includeSupplierNote}
                            onChange={(event) => onIncludeSupplierNoteChange(event.currentTarget.checked)}
                        />
                        {!settingsReady && (
                            <Text size="xs" c="dimmed">
                                As configurações ainda não foram carregadas; salve novamente após carregarem.
                            </Text>
                        )}
                        <Button
                            fullWidth
                            loading={saving}
                            disabled={!canSave}
                            onClick={onSave}
                        >
                            Salvar configuração
                        </Button>
                    </Stack>
                </Paper>

                <Paper className={classes.previewPane} withBorder radius="lg" p="lg">
                    <Stack gap="md" className={classes.previewContent}>
                        <div>
                            <Text fw={600}>Prévia do e-mail</Text>
                        </div>

                        <Paper withBorder radius="md" className={classes.emailPreview}>
                            <Group gap={4} p="sm" align="flex-start" className={classes.subjectLine}>
                                <Text size="sm" fw={600}>Assunto:</Text>
                                <Text size="sm" className={classes.subjectValue}>
                                    {previewSubject || 'Assunto não configurado'}
                                </Text>
                            </Group>
                            <iframe
                                title="Prévia do corpo do e-mail configurado"
                                srcDoc={previewBody.htmlDocument}
                                sandbox=""
                                className={classes.previewIframe}
                            />
                        </Paper>
                    </Stack>
                </Paper>
            </div>
        </Modal>
    );
};

export default OrderEmailSettingsModal;
