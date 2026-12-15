/// <reference types="vitest/globals" />

import createTestContext from "../../../utils/createTestContext.js";

describe("Falhas ao atualizar cotação", () => {
    let context: ReturnType<typeof createTestContext>;

    beforeEach(() => {
        context = createTestContext();
    });

    afterEach(() => {
        context.close();
    });

    it("retorna o código quando a cotação não existe", () => {
        const result = context.services.quotation.update({
            quotation: {
                id: 999,
                status: 0,
                amount: 0,
                total_value: 0,
            },
            items: [],
        });

        expect(result).toMatchObject({
            success: false,
            data: "Cotação com ID 999 não encontrada.",
            code: "QUOTATION_NOT_FOUND",
        });
    });
});
