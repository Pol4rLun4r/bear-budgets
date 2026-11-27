// reexporta validadores de arquivos e de atualizações recebidas pelo processo principal

export { validateSettings } from "./validation/settings-file.js";

export { validateUpdate } from "./validation/settings-update.js";

export { isRecord } from "./validation/helpers.js";
