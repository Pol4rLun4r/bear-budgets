import type { Database } from "better-sqlite3";
import { createRepositories } from "../repositories/index.js";
import { createRules } from "../rules/index.js";
import { failure, success } from "../utils/handleSuccess.js";

const orderService = (db: Database) => {
    const repositories = createRepositories(db);
    const repository = repositories.order;
    const rules = createRules().order;
    const searchFields = new Set<OrderSearchField>([
        "number",
        "description",
        "brand",
        "supplier",
        "notes",
        "external_reference",
    ]);

    const validateSearchCriteria = (
        filter: { query?: string; searchFields?: OrderSearchField[] },
        requireSearchFields = true,
    ) => {
        if (
            typeof filter.query !== "undefined"
            && (typeof filter.query !== "string" || filter.query.length > 200)
        ) {
            return failure("O termo de pesquisa dos pedidos é inválido.", "INVALID_ORDER_QUERY");
        }
        if (
            (requireSearchFields && !Array.isArray(filter.searchFields))
            || (filter.searchFields !== undefined && (
                !Array.isArray(filter.searchFields)
                || filter.searchFields.length > searchFields.size
                || filter.searchFields.some((field) => !searchFields.has(field))
                || new Set(filter.searchFields).size !== filter.searchFields.length
            ))
        ) {
            return failure("Os campos de pesquisa dos pedidos são inválidos.", "INVALID_ORDER_SEARCH_FIELDS");
        }
        return null;
    };

    const getAll = (filter: OrderListFilter = {}) => {
        const criteriaValidation = validateSearchCriteria(filter, false);
        if (criteriaValidation) return criteriaValidation;
        if (
            filter.linkedQuotationIds !== undefined
            && (
                !Array.isArray(filter.linkedQuotationIds)
                || filter.linkedQuotationIds.length > 100
                || filter.linkedQuotationIds.some((id) => !Number.isSafeInteger(id) || id <= 0)
            )
        ) {
            return failure("O filtro de orçamentos vinculados aos pedidos é inválido.", "INVALID_ORDER_QUOTATION_FILTER");
        }
        if (
            filter.statusId !== undefined
            && filter.statusId !== null
            && (typeof filter.statusId !== "string" || !repository.getStatusById(filter.statusId))
        ) {
            return failure("O filtro de status do pedido é inválido.", "INVALID_ORDER_STATUS");
        }

        return success(repository.getAll(filter));
    };

    const getListPage = (filter: OrderListPageFilter) => {
        const criteriaValidation = validateSearchCriteria(filter);
        if (criteriaValidation) return criteriaValidation;
        if (!Number.isSafeInteger(filter.page) || filter.page < 1) {
            return failure("A página dos pedidos é inválida.", "INVALID_ORDER_PAGE");
        }
        if (typeof filter.finalized !== "boolean") {
            return failure("O filtro de conclusão do pedido é inválido.", "INVALID_ORDER_STATUS");
        }
        if (
            filter.deliverySort !== undefined
            && filter.deliverySort !== "nearest"
            && filter.deliverySort !== "farthest"
        ) {
            return failure("A ordenação da previsão de entrega é inválida.", "INVALID_ORDER_DELIVERY_SORT");
        }
        if (
            filter.statusId !== undefined
            && filter.statusId !== null
            && !repository.getStatusById(filter.statusId)
        ) {
            return failure("O filtro de status do pedido é inválido.", "INVALID_ORDER_STATUS");
        }

        return success(repository.getListPage(filter));
    };

    const getStatusPage = (filter: OrderStatusPageFilter) => {
        const criteriaValidation = validateSearchCriteria(filter);
        if (criteriaValidation) return criteriaValidation;
        if (!Number.isSafeInteger(filter.page) || filter.page < 1) {
            return failure("A página dos pedidos é inválida.", "INVALID_ORDER_PAGE");
        }
        if (!repository.getStatusById(filter.statusId)) {
            return failure("O filtro de status do pedido é inválido.", "INVALID_ORDER_STATUS");
        }

        return success(repository.getStatusPage(filter));
    };

    const getCalendarRange = (filter: OrderCalendarRangeFilter) => {
        const criteriaValidation = validateSearchCriteria(filter);
        if (criteriaValidation) return criteriaValidation;
        const isDate = (value: string) =>
            /^\d{4}-\d{2}-\d{2}$/.test(value)
            && !Number.isNaN(Date.parse(`${value}T00:00:00.000Z`))
            && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
        if (
            !isDate(filter.startDate)
            || !isDate(filter.endDate)
            || filter.startDate > filter.endDate
            || typeof filter.finalized !== "boolean"
            || (Date.parse(`${filter.endDate}T00:00:00.000Z`)
                - Date.parse(`${filter.startDate}T00:00:00.000Z`)) / 86_400_000 > 41
        ) {
            return failure("O intervalo do calendário dos pedidos é inválido.", "INVALID_ORDER_DATE_RANGE");
        }
        if (
            filter.statusId !== undefined
            && filter.statusId !== null
            && !repository.getStatusById(filter.statusId)
        ) {
            return failure("O filtro de status do pedido é inválido.", "INVALID_ORDER_STATUS");
        }

        return success(repository.getCalendarRange(filter));
    };

    const getStatuses = () => repository.getStatuses();

    const saveStatuses = (configuration: OrderStatusConfigurationInput) => {
        const validation = rules.validateStatuses(configuration);
        if (!validation.success) return validation;

        return success(repository.saveStatuses(validation.data));
    };

    const create = (payload: CreateOrderPayload) => {
        const defaultStatusId = repository.getStatuses().defaultStatusId;
        const validation = rules.validate(payload, defaultStatusId);
        if (!validation.success) return validation;

        if (!repository.getStatusById(validation.data.status_id)) {
            return failure("O status selecionado para o pedido não existe.", "INVALID_ORDER_STATUS");
        }
        if (
            validation.data.supplier_id !== null
            && !repositories.supplier.getById(validation.data.supplier_id)
        ) {
            return failure("O fornecedor selecionado não foi encontrado.", "SUPPLIER_NOT_FOUND");
        }
        if (
            validation.data.linked_quotation_id !== null
            && !repository.quotationExists(validation.data.linked_quotation_id)
        ) {
            return failure("O orçamento vinculado ao pedido não foi encontrado.", "QUOTATION_NOT_FOUND");
        }

        return success(repository.create(validation.data));
    };

    const update = (
        payload: UpdateOrderPayload,
        attachments?: OrderAttachment[],
    ) => {
        if (!Number.isSafeInteger(payload.id) || payload.id <= 0) {
            return failure("O identificador do pedido é inválido.", "INVALID_ORDER_ID");
        }
        if (!repository.getById(payload.id)) {
            return failure("O pedido não foi encontrado.", "ORDER_NOT_FOUND");
        }

        const validation = rules.validate(payload, "", true);
        if (!validation.success) return validation;
        if (!repository.getStatusById(validation.data.status_id)) {
            return failure("O status selecionado para o pedido não existe.", "INVALID_ORDER_STATUS");
        }
        if (
            validation.data.supplier_id !== null
            && !repositories.supplier.getById(validation.data.supplier_id)
        ) {
            return failure("O fornecedor selecionado não foi encontrado.", "SUPPLIER_NOT_FOUND");
        }
        if (
            validation.data.linked_quotation_id !== null
            && !repository.quotationExists(validation.data.linked_quotation_id)
        ) {
            return failure("O orçamento vinculado ao pedido não foi encontrado.", "QUOTATION_NOT_FOUND");
        }

        return success(repository.update({
            ...validation.data,
            id: payload.id,
            ...(attachments !== undefined && { attachments }),
        }));
    };

    const move = (payload: {
        id: number;
        statusId: string;
        position: number;
        targetOrderId?: number;
        insertAfter?: boolean;
    }) => {
        if (!Number.isSafeInteger(payload.id) || payload.id <= 0) {
            return failure("O identificador do pedido é inválido.", "INVALID_ORDER_ID");
        }
        if (!repository.getById(payload.id)) {
            return failure("O pedido não foi encontrado.", "ORDER_NOT_FOUND");
        }
        if (!repository.getStatusById(payload.statusId)) {
            return failure("O status selecionado para o pedido não existe.", "INVALID_ORDER_STATUS");
        }
        if (!Number.isSafeInteger(payload.position) || payload.position < 0) {
            return failure("A posição do pedido é inválida.", "INVALID_ORDER_POSITION");
        }
        if (payload.targetOrderId !== undefined) {
            const target = repository.getById(payload.targetOrderId);
            if (
                !Number.isSafeInteger(payload.targetOrderId)
                || payload.targetOrderId <= 0
                || !target
                || target.status_id !== payload.statusId
                || target.id === payload.id
            ) {
                return failure("O pedido de referência para a posição é inválido.", "INVALID_ORDER_POSITION");
            }
        }
        if (payload.insertAfter !== undefined && typeof payload.insertAfter !== "boolean") {
            return failure("A posição do pedido é inválida.", "INVALID_ORDER_POSITION");
        }

        const order = repository.move(
            payload.id,
            payload.statusId,
            payload.position,
            payload.targetOrderId,
            payload.insertAfter,
        );
        return order ? success(order) : failure("O pedido não foi encontrado.", "ORDER_NOT_FOUND");
    };

    const deleteOrder = (id: number) => {
        if (!Number.isSafeInteger(id) || id <= 0) {
            return failure("O identificador do pedido é inválido.", "INVALID_ORDER_ID");
        }
        return repository.deleteById(id)
            ? success(true)
            : failure("O pedido não foi encontrado.", "ORDER_NOT_FOUND");
    };

    const getById = (id: number) => repository.getById(id);

    const updateAttachments = (id: number, attachments: OrderAttachment[]) => {
        const order = repository.updateAttachments(id, attachments);
        if (!order) throw new Error("O pedido não foi encontrado ao salvar os anexos.");
        return order;
    };

    return {
        create,
        delete: deleteOrder,
        getAll,
        getCalendarRange,
        getListPage,
        getById,
        getStatuses,
        getStatusPage,
        move,
        saveStatuses,
        update,
        updateWithAttachments: (payload: UpdateOrderPayload, attachments: OrderAttachment[]) =>
            update(payload, attachments),
        updateAttachments,
    };
};

export default orderService;
