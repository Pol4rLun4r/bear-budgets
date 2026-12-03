import type { Database } from "better-sqlite3";

// utils
import { isDev } from "./env.js";
import { createRepositories } from "../repositories/index.js";
import { fakeItens } from "../test/fakeItens.js";
import { createServices } from "../services/index.js";
import { createFakeItemReferences } from "./createFakeData/createFakeItemReferences.js";
import { createRandomQuotationPayload } from "./createFakeData/createRandomQuotationPayload.js";
import { randomDateInPast } from "./createFakeData/random.js";

const FAKE_QUOTATION_COUNT = 500;
const FAKE_QUOTATION_DATE_RANGE_DAYS = 365;

export const createFakeData = (db: Database) => {
    if (!isDev()) return;

    const repo = createRepositories(db);
    const services = createServices(db);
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
    }
}
