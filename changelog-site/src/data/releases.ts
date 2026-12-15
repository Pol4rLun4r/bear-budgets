import type { Release } from "../types/release";

const releaseContent = import.meta.glob("../content/*.md", {
    eager: true,
    query: "?raw",
    import: "default",
}) as Record<string, string>;

export const releases: Release[] = [
    {
        version: "6.2.0",
        date: "2026-12-14",
        dateLabel: "14 de dezembro de 2026",
        title: "Diagnóstico, criação e recuperação de orçamentos",
        summary:
            "Investigue problemas em produção, inicie outro orçamento após salvar e preserve os dados se o ID original não for encontrado.",
        content: releaseContent["../content/6.2.0.md"],
        isDraft: true,
    },
    {
        version: "6.1.1",
        date: "2026-12-13",
        dateLabel: "13 de dezembro de 2026",
        title: "Personalize o resumo e a criação de orçamentos",
        summary:
            "Reordene os cards de cálculo, escolha como os fretes entram na base da margem e identifique os campos copiados; personalize também o cabeçalho e as ações.",
        content: releaseContent["../content/6.1.1.md"],
    },
    {
        version: "6.1.0",
        date: "2026-12-13",
        dateLabel: "13 de dezembro de 2026",
        title: "Personalize o resumo e a criação de orçamentos",
        summary:
            "Reordene os cards de cálculo, escolha como os fretes entram na base da margem e identifique os campos copiados; personalize também o cabeçalho e as ações.",
        content: releaseContent["../content/6.1.0.md"],
    },
    {
        version: "6.0.0",
        date: "2026-12-10",
        dateLabel: "10 de dezembro de 2026",
        title: "Compartilhamento, orçamentos e pedidos",
        summary:
            "Compartilhe marcas e fornecedores, revise itens por texto, consulte pedidos vinculados aos orçamentos e aproveite ajustes em orçamentos, pedidos, e-mails e configurações.",
        content: releaseContent["../content/6.0.0.md"],
    },
    {
        version: "5.1.1",
        date: "2026-12-09",
        dateLabel: "9 de dezembro de 2026",
        title: "Melhorias nos pedidos e orçamentos",
        summary:
            "Pedidos com fornecedores, transportadoras, tipo de frete e observações; e-mails personalizados com campos extras e opções para controlar o conteúdo exibido.",
        content: releaseContent["../content/5.1.1.md"],
    },
    {
        version: "5.1.0",
        date: "2026-12-09",
        dateLabel: "9 de dezembro de 2026",
        title: "Melhorias nos pedidos e orçamentos",
        summary:
            "Pedidos com fornecedores, transportadoras, tipo de frete e observações; e-mails personalizados com campos extras e opções para controlar o conteúdo exibido.",
        content: releaseContent["../content/5.1.0.md"],
    },
    {
        version: "5.0.0",
        date: "2026-12-06",
        dateLabel: "6 de dezembro de 2026",
        title: "Pedidos, anexos e proteção para seus dados",
        summary:
            "Acompanhe pedidos em lista, Kanban ou calendário, prepare e-mails personalizados e organize anexos em pedidos e orçamentos; transfira seus dados com proteção automática do banco e dos backups locais.",
        content: releaseContent["../content/5.0.0.md"],
    },
    {
        version: "4.25.1",
        date: "2026-12-03",
        dateLabel: "3 de dezembro de 2026",
        title: "Paginação e correções no formulário de itens",
        summary:
            "Mantenha a página e os filtros ao alternar entre Itens e Orçamentos; no formulário de inclusão, aplique o markup do histórico e preserve a última margem escolhida.",
        content: releaseContent["../content/4.25.1.md"],
    },
    {
        version: "4.25.0",
        date: "2026-12-02",
        dateLabel: "2 de dezembro de 2026",
        title: "Itens e orçamentos com paginação",
        summary:
            "Consulte itens e orçamentos em páginas de 20 resultados e mantenha os filtros ao navegar pelas listas.",
        content: releaseContent["../content/4.25.0.md"],
    },
    {
        version: "4.24.0",
        date: "2026-12-02",
        dateLabel: "2 de dezembro de 2026",
        title: "Novidades e melhorias no Bear Budgets",
        summary:
            "Experimente o dashboard, acompanhe o total de custo, gerencie o frete e organize os códigos internos com mais opções.",
        content: releaseContent["../content/4.24.0.md"],
    },
    {
        version: "4.23.0",
        date: "2026-12-01",
        dateLabel: "1 de dezembro de 2026",
        title: "Mais controle e clareza nos orçamentos",
        summary:
            "Filtre orçamentos por status em toda a base e limpe filtros de uma vez; copie prompts, zere descontos e fretes selecionados e confira valores e cards aplicáveis.",
        content: releaseContent["../content/4.23.0.md"],
    },
    {
        version: "4.22.0",
        date: "2026-11-30",
        dateLabel: "30 de novembro de 2026",
        title: "Personalize prompts para importar itens",
        summary:
            "Crie prompts com instruções, título e cor próprios para preparar listas de itens antes de importá-las por texto.",
        content: releaseContent["../content/4.22.0.md"],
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
