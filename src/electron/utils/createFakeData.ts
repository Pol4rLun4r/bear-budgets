import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Database } from "better-sqlite3";

// utils
import { isDev } from "./env.js";
import { createRepositories } from "../repositories/index.js";
import { fakeItens } from "../test/fakeItens.js";
import { createServices } from "../services/index.js";
import { createFakeItemReferences } from "./createFakeData/createFakeItemReferences.js";
import { createRandomQuotationPayload } from "./createFakeData/createRandomQuotationPayload.js";
import { randomDateInPast, randomInteger, randomItem, shuffle } from "./createFakeData/random.js";

const FAKE_QUOTATION_COUNT = 500;
const FAKE_QUOTATION_DATE_RANGE_DAYS = 365;
const FAKE_ORDER_COUNT = 120;
const FAKE_QUOTATION_ATTACHMENT_COUNT = 20;

const fakeBrands = ["Aurora", "Bravox", "Delta", "Evolut", "Fênix", "Horizonte"];
const fakeSuppliers: Array<SupplierCreatePayload> = [
    {
        name: "Alfa Distribuição",
        notes: "Atende pedidos em até 2 dias úteis e mantém estoque local de componentes.",
        fields: [
            { name: "E-mail", value: "compras@alfadistribuicao.com.br" },
            { name: "Telefone", value: "(11) 4002-8922" },
            { name: "CNPJ", value: "12.345.678/0001-90" },
        ],
    },
    {
        name: "Comercial Brasil",
        notes: "Fornecedor nacional de materiais operacionais.",
        fields: [
            { name: "E-mail", value: "vendas@comercialbrasil.com.br" },
            { name: "WhatsApp", value: "(21) 98888-1122" },
            { name: "Prazo padrão", value: "5 dias úteis" },
        ],
    },
    {
        name: "Delta Supply",
        notes: "Especialista em componentes elétricos e reposição técnica.",
        fields: [
            { name: "E-mail", value: "atendimento@deltasupply.com.br" },
            { name: "Telefone", value: "(31) 3322-4477" },
            { name: "Contato técnico", value: "Marcos Andrade" },
        ],
    },
    {
        name: "Norte Atacado",
        notes: "Atendimento regional e entrega consolidada.",
        fields: [
            { name: "E-mail", value: "pedidos@norteatacado.com.br" },
            { name: "Telefone", value: "(92) 3612-8000" },
            { name: "Regiões", value: "Norte e Nordeste" },
        ],
    },
    {
        name: "Horizonte Industrial",
        notes: "Fornecedor de equipamentos e peças industriais.",
        fields: [
            { name: "E-mail", value: "comercial@horizonteindustrial.com.br" },
            { name: "Representante", value: "Ana Ribeiro" },
            { name: "Código cliente", value: "CLI-HI-2048" },
        ],
    },
];
const fakeOrderDescriptions = [
    "Reposição de materiais de escritório",
    "Compra de equipamentos para equipe",
    "Pedido de itens para manutenção",
    "Aquisição de periféricos",
    "Materiais para novo projeto",
    "Reposição de estoque",
    "Compra de componentes elétricos",
    "Pedido de suprimentos operacionais",
];
const fakeAttentionNotes = [
    "Confirmar disponibilidade antes do envio",
    "Entrega parcial permitida",
    "Priorizar despacho",
    "Conferir especificações do produto",
];

const createTextAttachment = async (
    directory: string,
    fileName: string,
    content: string,
) => {
    await mkdir(directory, { recursive: true });
    const filePath = path.join(directory, fileName);
    await writeFile(filePath, content, "utf8");
    return Buffer.byteLength(content);
};

export const createFakeData = async (db: Database, dataDirectory: string) => {
    if (!isDev()) return;

    const repo = createRepositories(db);
    const services = createServices(db);
    const attachmentInsert = db.prepare(`
        INSERT INTO quotation_attachments (
            id, quotation_id, storage_name, original_name, display_name, mime_type, size_bytes, position
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const fakeReferenceLinks: Pick<ReferenceLink, "content">[] = [
        { content: "https://mantine.dev/llms/getting-started.md" },
        { content: "https://mantine.dev/llms/error-page.md" },
    ];
    const itemReferences = createFakeItemReferences(repo, fakeItens, fakeReferenceLinks);
    const setQuotationDate = db.prepare(`
        UPDATE quotations
        SET created_at = ?, updated_at = ?
        WHERE id = ?
    `);
    const quotationIds: number[] = [];

    // Cria falsos orçamentos
    for (let index = 0; index < FAKE_QUOTATION_COUNT; index++) {
        const result = services.quotation.create(createRandomQuotationPayload(itemReferences, index));

        if (!result.success) {
            throw new Error(`Falha ao criar orçamento falso: ${result.data}`);
        }

        const quotationId = result.data[0]?.quotation_id;
        if (quotationId === undefined) {
            throw new Error("Falha ao identificar o orçamento falso criado.");
        }

        const createdAt = randomDateInPast(FAKE_QUOTATION_DATE_RANGE_DAYS);
        setQuotationDate.run(createdAt, createdAt, quotationId);
        quotationIds.push(quotationId);
    }

    const quotationAttachmentIds = shuffle(quotationIds).slice(0, FAKE_QUOTATION_ATTACHMENT_COUNT);
    for (const quotationId of quotationAttachmentIds) {
        const attachmentCount = randomInteger(1, 2);
        for (let position = 0; position < attachmentCount; position += 1) {
            const fileName = `referencia-orcamento-${quotationId}-${position + 1}.txt`;
            const content = [
                `Anexo de teste do orçamento #${quotationId}.`,
                `Arquivo ${position + 1} de ${attachmentCount}.`,
                "Conteúdo fictício para testar abertura, renomeação e remoção de anexos.",
            ].join("\n");
            const sizeBytes = await createTextAttachment(
                path.join(dataDirectory, "attachments", "quotations", String(quotationId)),
                fileName,
                content,
            );
            attachmentInsert.run(
                randomUUID(),
                quotationId,
                fileName,
                fileName,
                fileName,
                "text/plain",
                sizeBytes,
                position,
            );
        }
    }

    const seededSuppliers: Supplier[] = [];
    for (const supplierPayload of fakeSuppliers) {
        const existing = repo.supplier.getByName(supplierPayload.name);
        if (existing) {
            seededSuppliers.push(existing);
            continue;
        }

        const result = services.supplier.create(supplierPayload);
        if (!result.success) {
            throw new Error(`Falha ao criar fornecedor falso: ${result.data}`);
        }
        seededSuppliers.push(result.data);
    }

    const orderStatuses = services.order.getStatuses().statuses;
    if (orderStatuses.length === 0) throw new Error("Não há status disponíveis para criar pedidos falsos.");
    const seededStatuses = shuffle(orderStatuses);

    for (let index = 0; index < FAKE_ORDER_COUNT; index += 1) {
        const requestDate = randomDateInPast(90).slice(0, 10);
        const linkedQuotationId = index === 0 || Math.random() < 0.7
            ? randomItem(quotationIds)
            : null;
        const selectedSupplier = Math.random() < 0.8
            ? randomItem(seededSuppliers)
            : null;
        const result = services.order.create({
            description: `${randomItem(fakeOrderDescriptions)} (${index + 1})`,
            status_id: seededStatuses[index]?.id ?? randomItem(orderStatuses).id,
            external_reference: Math.random() < 0.65 ? `EXT-${randomInteger(10000, 99999)}` : null,
            brand: Math.random() < 0.75 ? randomItem(fakeBrands) : null,
            margin: Math.random() < 0.5 ? `${randomInteger(5, 45)}%` : null,
            margin_note: Math.random() < 0.25 ? "Margem definida para teste de pedidos." : null,
            supplier: selectedSupplier?.name ?? null,
            supplier_id: selectedSupplier?.id ?? null,
            supplier_note: Math.random() < 0.2 ? "Solicitar confirmação de prazo." : null,
            carrier: Math.random() < 0.75
                ? randomItem(["Transportadora Aurora", "TransSul", "Logística Horizonte", "Rota Norte"])
                : null,
            freight_type: Math.random() < 0.5 ? "FOB" : "CIF",
            freight_note: Math.random() < 0.3
                ? randomItem([
                    "Entrega agendada no período da manhã.",
                    "Confirmar acesso da transportadora no endereço.",
                    "Cliente retira o pedido na filial.",
                    "Conferir volumes antes da liberação.",
                ])
                : null,
            attention: Math.random() < 0.25 ? randomItem(fakeAttentionNotes) : null,
            notes: Math.random() < 0.45 ? `Observação de teste do pedido ${index + 1}.` : null,
            request_date: requestDate,
            deadline_days: Math.random() < 0.85 ? randomInteger(1, 60) : null,
            linked_quotation_id: linkedQuotationId,
            attachments: [],
        });
        if (!result.success || !result.data) {
            throw new Error(`Falha ao criar pedido falso: ${result.success ? "resultado vazio" : result.data}`);
        }

        const order = result.data;
        const attachmentCount = randomInteger(1, 3);
        const attachments: OrderAttachment[] = [];
        const orderDirectory = path.join(dataDirectory, "attachments", "orders", String(order.id));

        for (let position = 0; position < attachmentCount; position += 1) {
            const fileName = `anexo-pedido-${order.id}-${position + 1}.txt`;
            const content = [
                `Anexo de teste do pedido #${order.id}.`,
                `Descrição: ${order.description}.`,
                `Arquivo ${position + 1} de ${attachmentCount}.`,
            ].join("\n");
            const sizeBytes = await createTextAttachment(orderDirectory, fileName, content);
            attachments.push({
                id: randomUUID(),
                storage_name: fileName,
                original_name: fileName,
                display_name: fileName,
                mime_type: "text/plain",
                size_bytes: sizeBytes,
                position,
                created_at: new Date().toISOString(),
                availability: "available",
            });
        }

        const updatedOrder = repo.order.updateAttachments(order.id, attachments);
        if (!updatedOrder) throw new Error(`Falha ao vincular anexos ao pedido falso ${order.id}.`);
    }
}
