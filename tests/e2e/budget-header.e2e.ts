import { expect, test } from "@playwright/test";

test("moves the create-budget header and saves its position", async ({ page }) => {
    await page.goto("/");

    const header = page.getByTestId("create-budget-header");
    const form = page.getByTestId("create-budget-form");
    await expect(page.getByRole("heading", { name: "Criar orçamento:" })).toBeVisible();
    await expect.poll(async () => {
        const headerBounds = await header.boundingBox();
        const formBounds = await form.boundingBox();
        return headerBounds !== null && formBounds !== null && headerBounds.y < formBounds.y;
    }).toBe(true);
    await expect(page.getByRole("button", { name: "Criar pedido" })).toHaveCount(0);

    await page.getByRole("button", { name: "Abrir customização do orçamento" }).click();
    await page.getByRole("button", { name: "Cabeçalho", exact: true }).click();
    const headerSettings = page.getByRole("dialog", { name: "Cabeçalho do orçamento" });
    const showCreateOrderButton = page.getByRole("switch", { name: "Exibir botão Criar pedido" });
    await expect(headerSettings).toBeVisible();
    await expect(showCreateOrderButton).not.toBeChecked();
    const showHeaderTitle = headerSettings.getByRole("switch", { name: "Exibir título" });
    const showHeaderDescription = headerSettings.getByRole("switch", { name: "Exibir descrição" });
    await expect(showHeaderTitle).toBeChecked();
    await expect(showHeaderDescription).toBeChecked();
    await expect(page.getByText("Preencha as informações para criar um novo orçamento.")).toBeVisible();
    const customizationButton = page.getByTestId("budget-customization-button");
    const title = page.getByTestId("create-budget-title");
    const budgetId = page.getByTestId("create-budget-id");
    await expect(page.getByRole("radio", { name: "À direita" })).toBeChecked();
    await expect(page.getByRole("button", { name: "Abrir customização do orçamento" })).toHaveCount(1);
    await page.getByRole("radio", { name: "Antes do título" }).locator("..").locator("label").click();
    await expect.poll(async () => {
        const titleBounds = await title.boundingBox();
        const beforeTitleBounds = await customizationButton.boundingBox();
        return titleBounds !== null &&
            beforeTitleBounds !== null &&
            beforeTitleBounds.x < titleBounds.x;
    }).toBe(true);
    expect(await page.evaluate(async () => {
        const settings = await window.api.settings.get();
        return settings.interface.budgetCustomizationPosition;
    })).toBe("beforeTitle");
    await page.getByRole("radio", { name: "Depois do ID" }).locator("..").locator("label").click();
    await expect.poll(async () => {
        const idBounds = await budgetId.boundingBox();
        const afterIdBounds = await customizationButton.boundingBox();
        return idBounds !== null &&
            afterIdBounds !== null &&
            afterIdBounds.x > idBounds.x + idBounds.width;
    }).toBe(true);
    expect(await page.evaluate(async () => {
        const settings = await window.api.settings.get();
        return settings.interface.budgetCustomizationPosition;
    })).toBe("afterId");
    await page.getByRole("radio", { name: "À direita" }).locator("..").locator("label").click();

    await showHeaderTitle.uncheck();
    await expect(page.getByRole("heading", { name: "Criar orçamento:" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Copiar ID do orçamento/ })).toBeVisible();
    await showHeaderDescription.uncheck();
    await expect(page.getByText("Preencha as informações para criar um novo orçamento.")).toHaveCount(0);
    const savedHeaderVisibility = await page.evaluate(async () => {
        const settings = await window.api.settings.get();
        return {
            title: settings.interface.showBudgetHeaderTitle,
            description: settings.interface.showBudgetHeaderDescription,
        };
    });
    expect(savedHeaderVisibility).toEqual({ title: false, description: false });
    await showHeaderTitle.check();
    await showHeaderDescription.check();
    await showCreateOrderButton.check();
    await expect(page.getByRole("button", { name: "Criar pedido" })).toBeVisible();
    await showCreateOrderButton.uncheck();
    await expect(page.getByRole("button", { name: "Criar pedido" })).toHaveCount(0);

    await expect(page.locator("body")).not.toHaveAttribute(
        "data-create-budget-header-position",
        "bottom",
    );
    const bottomPosition = page.getByRole("radio", { name: "Parte inferior" });
    await bottomPosition.locator("..").locator("label").click();

    await expect.poll(async () => {
        const headerBounds = await header.boundingBox();
        const formBounds = await form.boundingBox();
        return headerBounds !== null && formBounds !== null && headerBounds.y > formBounds.y;
    }).toBe(true);
    await expect(page.locator("body")).toHaveAttribute(
        "data-create-budget-header-position",
        "bottom",
    );
    const notificationPosition = await page.evaluate(() => {
        const header = document.querySelector('[data-testid="create-budget-header"]');
        const notifications = document.querySelector('[data-testid="app-notifications"]');
        if (!header || !notifications) return null;

        return {
            bottom: Number.parseFloat(getComputedStyle(notifications).bottom),
            headerTop: header.getBoundingClientRect().top,
            viewportHeight: window.innerHeight,
        };
    });
    expect(notificationPosition).not.toBeNull();
    expect(notificationPosition!.bottom).toBeCloseTo(
        notificationPosition!.viewportHeight - notificationPosition!.headerTop + 16,
        0,
    );

    const savedSettings = await page.evaluate(() => window.api.settings.get());
    expect(savedSettings.interface.budgetHeaderPosition).toBe("bottom");
});

test("repositions budget attachments and expands the item button", async ({ page }, testInfo) => {
    await page.goto("/");

    const attachmentButton = page.getByRole("button", { name: /^Anexos,/ });
    const addItemButton = page.getByRole("button", { name: "Item", exact: true });
    await expect(attachmentButton).toBeVisible();
    await expect(addItemButton).toBeVisible();

    const defaultAttachmentBounds = await attachmentButton.boundingBox();
    const defaultItemBounds = await addItemButton.boundingBox();
    expect(defaultAttachmentBounds).not.toBeNull();
    expect(defaultItemBounds).not.toBeNull();
    expect(defaultAttachmentBounds!.y).toBeLessThan(defaultItemBounds!.y);
    expect(defaultItemBounds!.height).toBeCloseTo(36, 0);

    const choosePosition = async (label: string, value: string) => {
        await page.getByRole("button", { name: "Abrir customização do orçamento" }).click();
        await page.getByRole("button", { name: "Cabeçalho", exact: true }).click();
        const settingsDialog = page.getByRole("dialog", { name: "Cabeçalho do orçamento" });
        await settingsDialog.getByRole("radio", { name: label }).locator("..").locator("label").click();
        await expect.poll(async () => page.evaluate(async () => {
            const settings = await window.api.settings.get();
            return settings.interface.budgetAttachmentsPosition;
        })).toBe(value);
        await page.keyboard.press("Escape");
        await expect(settingsDialog).toHaveCount(0);
    };

    await choosePosition("Junto ao frete", "quotationFreight");
    await expect(attachmentButton).toHaveCount(1);
    const freightBounds = await page.locator('input[aria-label="Frete do orçamento"]').boundingBox();
    const freightAttachmentBounds = await attachmentButton.boundingBox();
    const expandedItemBounds = await addItemButton.boundingBox();
    expect(freightBounds).not.toBeNull();
    expect(freightAttachmentBounds).not.toBeNull();
    expect(expandedItemBounds).not.toBeNull();
    expect(freightAttachmentBounds!.height).toBeCloseTo(freightBounds!.height, 0);
    expect(freightAttachmentBounds!.x).toBeGreaterThanOrEqual(
        freightBounds!.x + freightBounds!.width - 1,
    );
    expect(Math.abs(
        freightAttachmentBounds!.y + freightAttachmentBounds!.height
        - freightBounds!.y - freightBounds!.height,
    )).toBeLessThanOrEqual(2);
    expect(expandedItemBounds!.height).toBeGreaterThanOrEqual(79);

    await choosePosition("Junto ao salvamento", "saveButtons");
    await expect(attachmentButton).toHaveCount(1);
    const saveContinueButton = page.getByRole("button", { name: "Salvar e continuar" });
    const saveAttachmentBounds = await attachmentButton.boundingBox();
    const saveContinueBounds = await saveContinueButton.boundingBox();
    const saveItemBounds = await addItemButton.boundingBox();
    expect(saveAttachmentBounds).not.toBeNull();
    expect(saveContinueBounds).not.toBeNull();
    expect(saveItemBounds).not.toBeNull();
    expect(saveAttachmentBounds!.height).toBeCloseTo(saveContinueBounds!.height, 0);
    expect(saveAttachmentBounds!.x + saveAttachmentBounds!.width).toBeLessThanOrEqual(
        saveContinueBounds!.x + 1,
    );
    expect(Math.abs(
        saveAttachmentBounds!.y + saveAttachmentBounds!.height / 2
        - saveContinueBounds!.y - saveContinueBounds!.height / 2,
    )).toBeLessThanOrEqual(2);
    expect(saveItemBounds!.height).toBeGreaterThanOrEqual(79);
    await page.screenshot({ path: testInfo.outputPath("attachments-save-buttons.png") });

    await choosePosition("Padrão", "itemActions");
    const restoredItemBounds = await addItemButton.boundingBox();
    expect(restoredItemBounds).not.toBeNull();
    expect(restoredItemBounds!.height).toBeCloseTo(36, 0);
});

test("keeps edit-budget X fixed and moves only the ID and save controls", async ({ page }) => {
    await page.goto("/");

    await page.getByRole("button", { name: "Orçamentos", exact: true }).click();
    await page.getByRole("button", { name: "Abrir orçamento 1001" }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("edit-budget-id")).toContainText("1001");

    const modalHeader = dialog.locator(".mantine-Modal-header");
    const modalClose = dialog.locator(".mantine-Modal-close");
    const editHeader = dialog.getByTestId("edit-budget-header");

    await expect(modalClose).toBeVisible();
    await expect(editHeader).toBeVisible();

    const initialHeaderBounds = await modalHeader.boundingBox();
    const initialEditHeaderBounds = await editHeader.boundingBox();
    expect(initialHeaderBounds).not.toBeNull();
    expect(initialEditHeaderBounds).not.toBeNull();
    expect(initialEditHeaderBounds!.y).toBeGreaterThanOrEqual(initialHeaderBounds!.y);
    expect(initialEditHeaderBounds!.y + initialEditHeaderBounds!.height)
        .toBeLessThanOrEqual(initialHeaderBounds!.y + initialHeaderBounds!.height);

    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Criar orçamento", exact: true }).click();
    await page.getByRole("button", { name: "Abrir customização do orçamento" }).click();
    await page.getByRole("button", { name: "Cabeçalho", exact: true }).click();
    const settingsDialog = page.getByRole("dialog", { name: "Cabeçalho do orçamento" });

    await settingsDialog.getByRole("radio", { name: "Parte inferior" }).locator("..").locator("label").click();
    await settingsDialog.getByRole("radio", { name: "Junto ao salvamento" }).locator("..").locator("label").click();

    const continueSwitch = settingsDialog.getByRole("switch", { name: "Salvar e continuar apenas com ícone" });
    await continueSwitch.check({ force: true });
    const primarySwitch = settingsDialog.getByRole("switch", { name: "Criar orçamento apenas com ícone" });
    await primarySwitch.check({ force: true });

    const createOrderSwitch = settingsDialog.getByRole("switch", { name: "Exibir botão Criar pedido" });
    await createOrderSwitch.uncheck({ force: true });

    await expect.poll(async () => page.evaluate(async () => {
        const settings = await window.api.settings.get();
        return {
            position: settings.interface.budgetHeaderPosition,
            attachments: settings.interface.budgetAttachmentsPosition,
            continueIcon: settings.interface.budgetHeaderSaveContinueIconOnly,
            primaryIcon: settings.interface.budgetHeaderSavePrimaryIconOnly,
            createOrder: settings.interface.showCreateOrderButton,
        };
    })).toEqual({
        position: "bottom",
        attachments: "saveButtons",
        continueIcon: true,
        primaryIcon: true,
        createOrder: false,
    });

    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Orçamentos", exact: true }).click();
    await page.getByRole("button", { name: "Abrir orçamento 1001" }).click();

    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("edit-budget-id")).toContainText("1001");
    await expect(dialog.getByRole("button", { name: "Criar pedido", exact: true })).toBeVisible();

    const headerBounds = await modalHeader.boundingBox();
    const closeBounds = await modalClose.boundingBox();
    const editHeaderBounds = await editHeader.boundingBox();

    expect(headerBounds).not.toBeNull();
    expect(closeBounds).not.toBeNull();
    expect(editHeaderBounds).not.toBeNull();
    expect(closeBounds!.y).toBeGreaterThanOrEqual(headerBounds!.y);
    expect(closeBounds!.y + closeBounds!.height).toBeLessThanOrEqual(headerBounds!.y + headerBounds!.height);
    expect(editHeaderBounds!.y).toBeGreaterThan(headerBounds!.y + headerBounds!.height);

    const attachmentButton = dialog.getByRole("button", { name: /^Anexos,/ });
    const saveContinueButton = dialog.getByRole("button", { name: "Salvar e continuar" });
    const attachmentBounds = await attachmentButton.boundingBox();
    const saveBounds = await saveContinueButton.boundingBox();
    expect(attachmentBounds).not.toBeNull();
    expect(saveBounds).not.toBeNull();
    expect(attachmentBounds!.height).toBeCloseTo(saveBounds!.height, 0);
    expect(attachmentBounds!.x + attachmentBounds!.width).toBeLessThanOrEqual(saveBounds!.x + 1);

    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: "Criar orçamento", exact: true }).click();
    await page.getByRole("button", { name: "Abrir customização do orçamento" }).click();
    await page.getByRole("button", { name: "Cabeçalho", exact: true }).click();

    await settingsDialog.getByRole("radio", { name: "Parte superior" }).locator("..").locator("label").click();
    await settingsDialog.getByRole("radio", { name: "Padrão" }).locator("..").locator("label").click();
    await continueSwitch.uncheck({ force: true });
    await primarySwitch.uncheck({ force: true });
    await createOrderSwitch.check({ force: true }).catch(() => undefined);
    await page.keyboard.press("Escape");
});
