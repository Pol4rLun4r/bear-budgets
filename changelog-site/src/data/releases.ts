import type { Release } from "../types/release";

const releaseContent = import.meta.glob("../content/*.md", {
    eager: true,
    query: "?raw",
    import: "default",
}) as Record<string, string>;

export const releases: Release[] = [
    {
        version: "4.21.0",
        date: "2026-11-28",
        dateLabel: "28 de novembro de 2026",
        title: "Mais opções e ajustes para seus orçamentos",
        summary:
            "Rascunho de prévia: confira descontos e margem restante nos itens e no orçamento, além de informar fretes, escolher como diluí-los, usar novos status e ajustar a escala.",
        content: releaseContent["../content/4.21.0.md"],
        isDraft: true,
    },
    {
        version: "4.20.0",
        date: "2026-11-27",
        dateLabel: "27 de novembro de 2026",
        title: "Mais flexibilidade para montar seus orçamentos",
        summary:
            "Aplique descontos aos itens, dê nomes aos atalhos de margem que você usa com frequência e aproveite melhorias na experiência.",
        content: releaseContent["../content/4.20.0.md"],
    },
];
