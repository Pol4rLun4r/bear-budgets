import type { createPromptScriptsStore } from "../app/promptScripts.js";
import { ipcMainHandle } from "../utils/electron.js";

const promptScriptsHandlers = (
    promptScriptsStore: ReturnType<typeof createPromptScriptsStore>,
) => {
    ipcMainHandle("promptScripts:get", () => promptScriptsStore.get());
    ipcMainHandle("promptScripts:add", (script) => promptScriptsStore.add(script));
    ipcMainHandle("promptScripts:update", (script) => promptScriptsStore.update(script));
    ipcMainHandle("promptScripts:remove", (id) => promptScriptsStore.remove(id));
};

export default promptScriptsHandlers;
