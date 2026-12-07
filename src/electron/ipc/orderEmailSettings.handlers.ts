import type { createOrderEmailSettingsStore } from "../app/orderEmailSettings.js";
import { ipcMainHandle } from "../utils/electron.js";

const orderEmailSettingsHandlers = (
    orderEmailSettingsStore: ReturnType<typeof createOrderEmailSettingsStore>,
) => {
    ipcMainHandle("orderEmailSettings:get", () => orderEmailSettingsStore.get());
    ipcMainHandle("orderEmailSettings:update", (settings) => orderEmailSettingsStore.update(settings));
};

export default orderEmailSettingsHandlers;
