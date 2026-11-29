import type { Database } from "better-sqlite3";

// handlers
import quotationHandlers from "./quotation.handlers.js";
import itemHandlers from "./item.handlers.js";
import windowHandlers from "./window.handlers.js";
import updaterHandlers from "./updater.handlers.js";
import changeLogHandlers from "./changeLog.handlers.js";
import settingsHandlers from "./settings.handlers.js";
import marginsHandlers from "./margins.handlers.js";
import brandHandlers from "./brand.handlers.js";
import type { createSettingsStore } from "../app/settings.js";
import type { createMarginsStore } from "../app/margins.js";
import type { setApplicationScaleSettings } from "../windows/mainWindow.js";

const ipcHandlers = (
    db: Database,
    settingsStore: ReturnType<typeof createSettingsStore>,
    marginsStore: ReturnType<typeof createMarginsStore>,
    applyApplicationScale: typeof setApplicationScaleSettings,
) => {
    windowHandlers();
    updaterHandlers();
    changeLogHandlers();
    settingsHandlers(settingsStore, applyApplicationScale);
    marginsHandlers(marginsStore);
    quotationHandlers(db);
    itemHandlers(db);
    brandHandlers(db);
};

export default ipcHandlers;