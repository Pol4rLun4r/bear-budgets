# getQuotationDashboardMetrics

Retorna os indicadores agregados do dashboard sem carregar os orçamentos individuais ou os itens associados. A série diária é calculada para o mês de calendário informado.

## Objetivo

Calcular o total de orçamentos e valores, os agrupamentos por status e mês e a série diária de um mês escolhido. O serviço lê apenas as colunas necessárias para os agregados e filtra as datas do mês selecionado pelo índice de criação.

## Entrada

O serviço recebe o mês no formato `AAAA-MM`, por exemplo `2026-12`.

## Saída

Em caso de sucesso:

```ts
{
    quotationCount: number;
    totalValue: number;
    statuses: { status: QuotationStatus; quotationCount: number; totalValue: number }[];
    months: { month: string; quotationCount: number; totalValue: number }[];
    daily: { date: string; quotationCount: number; totalValue: number }[];
}
```

`months` contém os meses em que houve criação. `daily` contém todos os dias do mês selecionado, incluindo dias sem orçamentos, considerando o fuso local do aplicativo.

Meses malformados são rejeitados com `INVALID_DASHBOARD_MONTH`.

## Desempenho

- os indicadores globais são agregados no SQLite; nenhuma cotação individual é transferida pelo IPC;
- não são lidos itens ou vínculos de cotação;
- o histórico diário usa um intervalo indexável e retorna somente os 28 a 31 dias do mês selecionado;
- o índice `idx_quotations_created_at_id`, criado pela migration de paginação, atende à consulta do intervalo diário.
