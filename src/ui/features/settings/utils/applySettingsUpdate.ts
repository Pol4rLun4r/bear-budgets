const applySettingsUpdate = (
    settings: AppSettings,
    update: AppSettingsUpdate,
): AppSettings => {
    const nextSettings = {
        ...settings,
        ...(update.general && {
            general: { ...settings.general, ...update.general },
        }),
        ...(update.appearance && {
            appearance: { ...settings.appearance, ...update.appearance },
        }),
    };
    const interfaceUpdate = update.interface;
    if (!interfaceUpdate) return nextSettings;

    const nextInterface = { ...settings.interface };
    if (interfaceUpdate.autoScale !== undefined) {
        nextInterface.autoScale = interfaceUpdate.autoScale;
    }

    if (interfaceUpdate.scalePercent !== undefined) {
        nextInterface.scalePercent = interfaceUpdate.scalePercent;
    }

    if (interfaceUpdate.budgetHeaderPosition !== undefined) {
        nextInterface.budgetHeaderPosition = interfaceUpdate.budgetHeaderPosition;
    }

    if (interfaceUpdate.budgetCustomizationPosition !== undefined) {
        nextInterface.budgetCustomizationPosition = interfaceUpdate.budgetCustomizationPosition;
    }

    if (interfaceUpdate.budgetAttachmentsPosition !== undefined) {
        nextInterface.budgetAttachmentsPosition = interfaceUpdate.budgetAttachmentsPosition;
    }

    if (interfaceUpdate.budgetSummaryOrder !== undefined) {
        nextInterface.budgetSummaryOrder = [...interfaceUpdate.budgetSummaryOrder];
    }

    if (interfaceUpdate.showCreateOrderButton !== undefined) {
        nextInterface.showCreateOrderButton = interfaceUpdate.showCreateOrderButton;
    }

    if (interfaceUpdate.showBudgetHeaderTitle !== undefined) {
        nextInterface.showBudgetHeaderTitle = interfaceUpdate.showBudgetHeaderTitle;
    }

    if (interfaceUpdate.showBudgetHeaderDescription !== undefined) {
        nextInterface.showBudgetHeaderDescription = interfaceUpdate.showBudgetHeaderDescription;
    }

    if (interfaceUpdate.showCopiedFieldFeedback !== undefined) {
        nextInterface.showCopiedFieldFeedback = interfaceUpdate.showCopiedFieldFeedback;
    }

    if (interfaceUpdate.budgetHeaderCustomizationIconOnly !== undefined) {
        nextInterface.budgetHeaderCustomizationIconOnly =
            interfaceUpdate.budgetHeaderCustomizationIconOnly;
    }

    if (interfaceUpdate.budgetHeaderSaveContinueIconOnly !== undefined) {
        nextInterface.budgetHeaderSaveContinueIconOnly =
            interfaceUpdate.budgetHeaderSaveContinueIconOnly;
    }

    if (interfaceUpdate.budgetHeaderSavePrimaryIconOnly !== undefined) {
        nextInterface.budgetHeaderSavePrimaryIconOnly =
            interfaceUpdate.budgetHeaderSavePrimaryIconOnly;
    }

    if (interfaceUpdate.budgetTable) {
        nextInterface.budgetTable = {
            ...settings.interface.budgetTable,
            ...interfaceUpdate.budgetTable,
        };
    }

    if (interfaceUpdate.itemForm) {
        nextInterface.itemForm = {
            ...settings.interface.itemForm,
            ...(interfaceUpdate.itemForm.itemReference && {
                itemReference: {
                    ...settings.interface.itemForm.itemReference,
                    ...interfaceUpdate.itemForm.itemReference,
                },
            }),
            ...(interfaceUpdate.itemForm.itemValues && {
                itemValues: {
                    ...settings.interface.itemForm.itemValues,
                    ...interfaceUpdate.itemForm.itemValues,
                },
            }),
        };
    }

    return {
        ...nextSettings,
        interface: nextInterface,
    };
};

export default applySettingsUpdate;
