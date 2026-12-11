import type { createSettingsStore } from "../app/settings.js";
import { ipcMainHandle } from "../utils/electron.js";

const settingsHandlers = (
    settingsStore: ReturnType<typeof createSettingsStore>,
    setApplicationScale: (scalePercent: number, autoScale: boolean) => void,
) => {
    ipcMainHandle("settings:get", () => settingsStore.get());
    ipcMainHandle("settings:consumeStartupAfterimage", () =>
        settingsStore.consumeStartupAfterimage());
    ipcMainHandle("settings:update", async (settings) => {
        const updatedSettings = await settingsStore.update(settings);
        setApplicationScale(
            updatedSettings.interface.scalePercent,
            updatedSettings.interface.autoScale,
        );
        return updatedSettings;
    });
};

export default settingsHandlers;
