import type { Release } from "../types/release";

const releaseContent = import.meta.glob("../content/*.md", {
    eager: true,
    query: "?raw",
    import: "default",
}) as Record<string, string>;

export const releases: Release[] = [
    {
        version: "4.22.0",
        date: "2026-11-29",
        dateLabel: "29 de novembro de 2026",
        title: "Crie seus próprios prompts para importar itens",
        summary:
            "Personalize o texto, o título e a cor dos prompts usados para preparar listas de itens antes da importação por texto.",
        content: releaseContent["../content/4.22.0.md"],
        isDraft: true,
    },
    {
        version: "4.21.0",
        date: "2026-11-29",
        dateLabel: "29 de novembro de 2026",
        title: "Importe itens por texto e organize por marca",
        summary:
            "Cole listas de itens no orçamento, confira referências e use prompts para organizar dados de clientes; cadastre e filtre itens por marca.",
        content: releaseContent["../content/4.21.0.md"],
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
