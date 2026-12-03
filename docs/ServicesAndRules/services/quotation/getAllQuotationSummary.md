# getAllQuotationSummary

Obtém os resumos das cotações cadastradas ou pesquisa por ID, anotações e status.

Este serviço retorna apenas os dados principais de cada cotação. Os itens pertencentes à cotação não são carregados. Quando recebe um texto de pesquisa, retorna todas as cotações cujo ID exibido ou anotação contêm o texto. Para indicadores do dashboard, use o serviço específico [getQuotationDashboardMetrics](./getQuotationDashboardMetrics.md), que agrega os dados diretamente no SQLite sem transferir uma lista completa de cotações.

## Objetivo

Permitir a listagem e pesquisa de cotações de forma rápida e eficiente.

Este serviço deve ser utilizado sempre que apenas informações resumidas da cotação forem necessárias, como listagens, pesquisas ou tabelas.

## Dependências

O serviço utiliza:

- `quotations`

## Entrada

O serviço recebe um texto de pesquisa ou um filtro com texto e status.

```ts
type QuotationSummaryFilter = {
    query?: string;
    status?: QuotationStatus;
}
```

Uma string continua aceita para pesquisar somente por ID ou anotações. Sem filtros, retorna as 50 cotações mais recentes. Quando uma pesquisa ou status é informado, retorna todas as correspondências, sem limitar a quantidade. Se os dois filtros forem informados, eles são aplicados em conjunto.

## Saída

Em caso de sucesso:

```ts
success(Quotation[])
```

Cada objeto retornado representa um resumo de uma cotação.

Os itens associados à cotação não fazem parte do retorno.

Em caso de erro:

```ts
failure(message)
```

## Fluxo

1. Validar a pesquisa e o status recebido.
2. Sem filtro, buscar as 50 cotações mais recentes; com filtros, buscar todas as correspondências de ID, anotação e status.
    
3. Retornar apenas os dados resumidos de cada cotação.

## Garantias

Quando o serviço retorna sucesso:

- sem filtro, as 50 cotações mais recentes são consultadas; com pesquisa ou status, todos os resultados correspondentes são retornados;
    
- nenhum item pertencente às cotações é carregado;
    
- todos os registros retornados representam apenas informações resumidas.
