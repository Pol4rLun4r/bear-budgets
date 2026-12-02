# getQuotationSummaryPage

Retorna uma página dos resumos das cotações e a contagem total correspondente aos filtros.

## Entrada

```ts
type QuotationSummaryPageFilter = {
    query?: string;
    status?: QuotationStatus;
    page: number;
};
```

`page` começa em `1`. Cada página contém no máximo 20 cotações. A pesquisa por ID exibido ou anotações e o filtro por status são aplicados antes da paginação.

## Saída

Em caso de sucesso, retorna `PaginatedResult<Quotation>`:

```ts
{
    items: Quotation[];
    page: number;
    pageSize: number;
    totalCount: number;
}
```

`totalCount` reflete todos os resultados compatíveis com os filtros. Cada item contém somente o resumo da cotação; os itens vinculados não são carregados.

## Garantias

- a consulta da página e a contagem são executadas na mesma transação de leitura;
- os filtros de pesquisa e status se aplicam igualmente à página e à contagem;
- a ordenação é estável por data de criação e identificador, do mais recente para o mais antigo;
- se o conjunto de resultados diminuir e a página solicitada deixar de existir, o serviço retorna a última página disponível;
- páginas e status inválidos são rejeitados pelo serviço.
