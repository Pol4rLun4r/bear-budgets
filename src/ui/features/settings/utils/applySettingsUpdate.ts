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
