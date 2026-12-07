import { failure, success } from "../../utils/handleSuccess.js";

const validateOrderStatuses = (configuration: OrderStatusConfigurationInput) => {
    if (
        !configuration
        || !Array.isArray(configuration.statuses)
        || configuration.statuses.length === 0
        || configuration.statuses.length > 50
    ) {
        return failure("É necessário manter ao menos um status de pedido.", "INVALID_ORDER_STATUSES");
    }

    const ids = new Set<string>();
    const names = new Set<string>();
    const statuses: OrderStatusConfigurationInput["statuses"] = [];
    for (const status of configuration.statuses) {
        if (
            !status
            || typeof status.id !== "string"
            || !/^[a-zA-Z0-9_-]{1,64}$/.test(status.id)
            || typeof status.name !== "string"
            || !status.name.trim()
            || status.name.trim().length > 60
            || typeof status.color !== "string"
            || !/^#[0-9a-f]{6}$/i.test(status.color)
            || typeof status.finalized !== "boolean"
        ) {
            return failure("Um dos status de pedido contém dados inválidos.", "INVALID_ORDER_STATUS");
        }

        const normalizedName = status.name.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
        if (ids.has(status.id) || names.has(normalizedName)) {
            return failure("Os status de pedido devem ter identificadores e nomes únicos.", "DUPLICATE_ORDER_STATUS");
        }

        ids.add(status.id);
        names.add(normalizedName);
        statuses.push({
            id: status.id,
            name: status.name.trim(),
            color: status.color,
            finalized: status.finalized,
        });
    }

    if (!ids.has(configuration.defaultStatusId)) {
        return failure("O status padrão precisa existir na lista de status.", "INVALID_DEFAULT_ORDER_STATUS");
    }

    return success({
        statuses,
        defaultStatusId: configuration.defaultStatusId,
    });
};

export default validateOrderStatuses;
