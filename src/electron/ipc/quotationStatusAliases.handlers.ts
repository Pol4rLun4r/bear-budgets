import type { createQuotationStatusAliasesStore } from "../app/quotationStatusAliases.js";
import { ipcMainHandle } from "../utils/electron.js";

const quotationStatusAliasesHandlers = (
    aliasesStore: ReturnType<typeof createQuotationStatusAliasesStore>,
) => {
    ipcMainHandle("quotationStatusAliases:get", () => aliasesStore.get());
    ipcMainHandle("quotationStatusAliases:set", (alias) => aliasesStore.set(alias));
};

export default quotationStatusAliasesHandlers;
