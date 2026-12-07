import type { createPaymentConditionsStore } from "../app/paymentConditions.js";
import { ipcMainHandle } from "../utils/electron.js";

const paymentConditionsHandlers = (
    paymentConditionsStore: ReturnType<typeof createPaymentConditionsStore>,
) => {
    ipcMainHandle("paymentConditions:get", () => paymentConditionsStore.get());
    ipcMainHandle("paymentConditions:add", (condition) => paymentConditionsStore.add(condition));
    ipcMainHandle("paymentConditions:remove", (condition) => paymentConditionsStore.remove(condition));
};

export default paymentConditionsHandlers;
