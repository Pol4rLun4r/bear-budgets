import type { ItemShippingField, ItemTagTarget } from "../../../../store/itemTable.slice"

export const isItemTagTarget = (value: string | null): value is ItemTagTarget =>
    value === "all"
    || value === "neutral"
    || value === "green"
    || value === "yellow"
    || value === "red"

export const itemTagTargetColors: Record<ItemTagTarget, string> = {
    all: "violet",
    neutral: "gray",
    green: "green",
    yellow: "yellow",
    red: "red",
}

export const isItemShippingField = (value: string | null): value is ItemShippingField =>
    value === "purchase_shipping" || value === "customer_shipping"

export const itemShippingFieldLabels: Record<ItemShippingField, string> = {
    purchase_shipping: "frete de compra",
    customer_shipping: "frete de envio cobrado do cliente",
}

export const brl = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
})
