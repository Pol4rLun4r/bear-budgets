import type { Database } from "better-sqlite3";
import { createRepositories } from "../../repositories/index.js";
import { supplierRulesCode, validateDeleteSupplierPayload } from "../../rules/supplier/validateSupplier.js";
import { failure, success } from "../../utils/handleSuccess.js";

const deleteSupplierService = (db: Database) => {
    const repo = createRepositories(db);

    return (payload: unknown): Result<{ deleted: boolean; order_count: number }> => {
        const validation = validateDeleteSupplierPayload(payload);
        if (!validation.success) return validation;

        const { id, expectedOrderCount } = validation.data;
        const result = repo.supplier.deleteById(id, expectedOrderCount);

        if (result.changed) {
            const supplier = repo.supplier.getById(id);
            const orders = supplier?.orders ?? [];
            const orderLabel = orders.length === 1 ? "pedido" : "pedidos";
            const references = orders.slice(0, 10).map((order) => `#${order.id} ${order.description}`).join("; ");
            return failure(
                `Esse fornecedor agora está associado a ${orders.length} ${orderLabel}${references ? `: ${references}` : "."}`,
                "SUPPLIER_USAGE_CHANGED",
            );
        }

        if (!result.deleted) {
            if (result.order_count > 0) {
                const supplier = repo.supplier.getById(id);
                const orders = supplier?.orders ?? [];
                const references = orders.slice(0, 10).map((order) => `#${order.id} ${order.description}`).join("; ");
                return failure(
                    `Não é possível excluir este fornecedor. Ele está associado aos seguintes pedidos: ${references || "pedidos existentes"}.`,
                    "SUPPLIER_IN_USE",
                );
            }
            return failure(supplierRulesCode.SUPPLIER_NOT_FOUND, "SUPPLIER_NOT_FOUND");
        }

        return success({ deleted: true, order_count: 0 });
    };
};

export default deleteSupplierService;
