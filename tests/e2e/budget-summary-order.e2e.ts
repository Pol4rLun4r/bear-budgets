import { expect, test } from "@playwright/test";

test("reorders and saves budget summary carousel cards", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Abrir customização do orçamento" }).click();
    await page.getByRole("button", { name: "Ordem dos cards", exact: true }).click();

    const dialog = page.getByRole("dialog", { name: "Ordem dos cards do orçamento" });
    await expect(dialog).toBeVisible();
    const handles = dialog.getByRole("button", { name: /^Arrastar / });
    await expect(handles).toHaveCount(6);

    const source = dialog.getByRole("button", {
        name: "Arrastar Total de custo para reordenar",
    });
    const target = dialog.getByRole("button", {
        name: "Arrastar Total completo para reordenar",
    });
    const sourceBounds = await source.boundingBox();
    const targetBounds = await target.boundingBox();
    expect(sourceBounds).not.toBeNull();
    expect(targetBounds).not.toBeNull();

    await page.mouse.move(
        sourceBounds!.x + sourceBounds!.width / 2,
        sourceBounds!.y + sourceBounds!.height / 2,
    );
    await page.mouse.down();
    await page.mouse.move(
        targetBounds!.x + targetBounds!.width / 2,
        targetBounds!.y + targetBounds!.height / 2,
        { steps: 8 },
    );
    await page.mouse.up();

    await expect(handles.nth(0)).toHaveAttribute(
        "aria-label",
        "Arrastar Total de custo para reordenar",
    );
    await dialog.getByRole("button", { name: "Salvar ordem" }).click();
    await expect(dialog).toHaveCount(0);

    const savedSummary = await page
        .getByRole("region", { name: "Resumo do orçamento" })
        .innerText();
    expect(savedSummary.indexOf("Total de custo")).toBeLessThan(
        savedSummary.indexOf("Total completo"),
    );

    const savedOrder = await page.evaluate(async () => {
        const settings = await window.api.settings.get();
        return settings.interface.budgetSummaryOrder;
    });
    expect(savedOrder).toEqual([
        "totalCost",
        "totalComplete",
        "margin",
        "taxes",
        "discount",
        "marginAfterDiscount",
    ]);

    await page.getByRole("button", { name: "Abrir customização do orçamento" }).click();
    await page.getByRole("button", { name: "Ordem dos cards", exact: true }).click();
    const reopenedDialog = page.getByRole("dialog", { name: "Ordem dos cards do orçamento" });
    await reopenedDialog.getByRole("button", { name: "Restaurar padrão" }).click();
    await reopenedDialog.getByRole("button", { name: "Salvar ordem" }).click();

    const restoredOrder = await page.evaluate(async () => {
        const settings = await window.api.settings.get();
        return settings.interface.budgetSummaryOrder;
    });
    expect(restoredOrder).toEqual([
        "totalComplete",
        "totalCost",
        "margin",
        "taxes",
        "discount",
        "marginAfterDiscount",
    ]);
});
