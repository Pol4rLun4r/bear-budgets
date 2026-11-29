import type { Database } from "better-sqlite3";

// utils
import { isDev } from "./env.js";
import { createRepositories } from "../repositories/index.js";
import { fakeItens } from "../test/fakeItens.js";
import { createServices } from "../services/index.js";
import { createFakeItemReferences } from "./createFakeData/createFakeItemReferences.js";
import { createRandomQuotationPayload } from "./createFakeData/createRandomQuotationPayload.js";

export const createFakeData = (db: Database) => {
    if (!isDev()) return;

    const repo = createRepositories(db);
    const services = createServices(db);
    const fakeReferenceLinks: Pick<ReferenceLink, "content">[] = [
        { content: "https://mantine.dev/llms/getting-started.md" },
        { content: "https://mantine.dev/llms/error-page.md" },
    ];
    const itemReferences = createFakeItemReferences(repo, fakeItens, fakeReferenceLinks);

    // Cria falsos orçamentos
    for (let index = 0; index < 50; index++) {
        const result = services.quotation.create(createRandomQuotationPayload(itemReferences, index));

        if (!result.success) {
            throw new Error(`Falha ao criar orçamento falso: ${result.data}`);
        }
    }
}
