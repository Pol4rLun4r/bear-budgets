import { expect, test, type Page } from "@playwright/test";

const mockQuotationSaving = async (page: Page) => {
    await page.evaluate(() => {
        let nextQuotationId = 2000;
        const saveCounts = { creates: 0, updates: 0 };
        const saveCountsKey = "budget-save-button-e2e-counts";
        const persistCounts = () => {
            sessionStorage.setItem(saveCountsKey, JSON.stringify(saveCounts));
        };

        window.api.quotation.create = async () => {
            saveCounts.creates += 1;
            persistCounts();
            return {
                success: true,
                data: { quotationId: ++nextQuotationId, links: [] },
                warnings: [],
            };
        };
        window.api.quotation.update = async () => {
            saveCounts.updates += 1;
            persistCounts();
            return { success: true, data: undefined, warnings: [] };
        };
        persistCounts();
    });
};

const addBudgetItem = async (page: Page, description: string) => {
    await page.getByRole("button", { name: "Item", exact: true }).click();
    await page.getByLabel("Descrição do item").fill(description);
    await page.getByRole("button", { name: "Definir valores do item" }).click();
    await page.getByLabel("Preço unitário").fill("25");
    await page.getByRole("button", { name: "Adicionar item", exact: true }).click();
    await expect(page.getByText(description, { exact: true })).toBeVisible();
};

test("starts a clean budget after saving and preserves save-and-new for changes", async ({ page }) => {
    await page.goto("/");
    await mockQuotationSaving(page);

    const saveAndContinue = page.getByRole("button", { name: "Salvar e continuar" });
    const createBudget = page.getByTestId("create-budget-header")
        .getByRole("button", { name: "Criar orçamento", exact: true });

    await addBudgetItem(page, "Primeiro item do orçamento");
    await expect(saveAndContinue).toBeEnabled();
    await expect(createBudget).toBeEnabled();
    await saveAndContinue.click();

    const newBudget = page.getByRole("button", { name: "Novo orçamento", exact: true });
    await expect(newBudget).toBeEnabled();
    await expect(saveAndContinue).toBeDisabled();
    await expect(page.getByLabel("Anotações")).toHaveValue("");
    await newBudget.click();

    await expect(createBudget).toBeDisabled();
    await expect(saveAndContinue).toBeDisabled();
    await expect(page.getByLabel("Anotações")).toHaveValue("");
    await expect(page.getByText("Primeiro item do orçamento", { exact: true })).toHaveCount(0);

    await addBudgetItem(page, "Segundo item do orçamento");
    await saveAndContinue.click();
    await expect(newBudget).toBeEnabled();
    await expect(saveAndContinue).toBeDisabled();

    const notes = page.getByLabel("Anotações");
    await notes.click();
    await notes.fill("Alteração após salvar");
    const saveAndNew = page.getByRole("button", { name: "Salvar e Novo", exact: true });
    await expect(saveAndContinue).toBeEnabled();
    await expect(saveAndNew).toBeEnabled();
    await saveAndNew.click();

    await expect(createBudget).toBeDisabled();
    await expect(saveAndContinue).toBeDisabled();
    await expect(notes).toHaveValue("");
    await expect(page.getByText("Segundo item do orçamento", { exact: true })).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => {
        const counts = JSON.parse(
            sessionStorage.getItem("budget-save-button-e2e-counts") ?? "{}",
        ) as { creates?: number; updates?: number };
        return counts;
    })).toEqual({ creates: 2, updates: 1 });
});
