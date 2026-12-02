# getItemReferencesPage

Retorna uma página de referências de itens com a contagem total correspondente aos filtros.

## Entrada

```ts
type ItemReferencesPageFilter = {
    query?: string;
    brandId?: number | null;
    page: number;
};
```

`page` começa em `1`. A consulta retorna no máximo 20 itens por página. A busca por descrição ou códigos e o filtro por marca são aplicados antes da paginação.

## Saída

Em caso de sucesso, retorna `PaginatedResult<ItemReference>`:

```ts
{
    items: ItemReference[];
    page: number;
    pageSize: number;
    totalCount: number;
}
```

`totalCount` representa todos os resultados compatíveis com os filtros, não apenas os itens da página atual.

## Garantias

- a consulta de itens e a contagem usam os mesmos filtros;
- a ordenação é estável por relevância, data de criação e identificador;
- itens sem busca são ordenados pelos mais recentes primeiro;
- se o conjunto de resultados diminuir e a página solicitada deixar de existir, o serviço retorna a última página disponível;
- páginas inválidas são rejeitadas com `INVALID_PAGE`;
- os dados retornados são somente os campos resumidos da referência, sem carregar links ou valores.
