# Services

Definições e explicações de como deve funcionar os services, regras, dados esperados dados enviados e afins.

## Como services deve funcionar

A principio, services dentro do electron deve ser apenas um orquestrador, chamando funções em ordem e organizando o resultado para ser enviado.

### Regras dentro do service e  onde devem ficar

Todas as regras dentro de `service`, devem ser tratadas em um arquivo separado, no caso `rules`, leia [Exemplo de rules](rules-example.md), para entender mais como organizar.
### Entrada padrão do `service`

Como cada service trata os dados de forma diferente, a entrada padrão será definida dentro do próprio `service` especifico, onde será normalmente algum `type`.

### Saída padrão do `service`

```ts
success(data)
failure(message)
```

- `success`: pega qualquer dado tratado por `rules` ou consultas finais no bando de dados.
- `failure`: trata qualquer erro esperado, ou erros lançados pelo `try catch` dentro de `service`

## Como o código do `service`
Exemplo de como escrever o [service](services-example.md)

## Definição de cada `service`

### quotation
services que envolve as cotações.

- [quotationAttachments](services/quotationAttachments.md) -> staging, consulta, abertura, visualização, renomeação, remoção, ordenação e exportação dos anexos de um orçamento
- [createQuotation](createQuotation.md) -> `service` para `criar` uma nova cotação
- [getAllQuotationSummary](getAllQuotationSummary.md) -> `service` para listar e pesquisar cotações por ID ou anotações, sem os dados dos itens
- [getQuotationSummaryPage](services/quotation/getQuotationSummaryPage.md) -> `service` para paginar resumos de cotações por ID, anotações e status
- [getQuotationFull](getQuotationFull.md) -> `service` para `pegar` uma cotação completa com base no `id`
- [duplicateQuotation](duplicateQuotation.md) -> `service` para duplicar uma cotação com novos registros de valores dos itens
- [deleteQuotation](services/quotation/deleteQuotation.md) -> `service` para excluir uma cotação e seus valores não utilizados
- [updateQuotation](updateQuotation.md) -> `service` para `editar/atualizar` uma cotação completa (a cotação base e os itens)
- [getQuotationDashboardMetrics](services/quotation/getQuotationDashboardMetrics.md) -> agregações do dashboard sem carregar cotações individuais

### item
services que envolve os itens

- [deleteItemReference](services/item/deleteItemReference.md) -> `service` para excluir referências de item sem uso e identificar os orçamentos que impedem a exclusão
- [searchDescription](ServicesAndRules/services/item/searchDescription.md) -> `service` para `buscar` um item pela descrição
- [findItemReferences](ServicesAndRules/services/item/findItemReferences.md) -> `service` para `buscar` todos os `item_references` com base no filtro de pesquisa
- [getItemReferencesPage](services/item/getItemReferencesPage.md) -> `service` para paginar referências de itens por busca e marca
- [getReferenceLinks](ServicesAndRules/services/item/getReferenceLinks) -> `service` para `pegar` todos os `reference_links` de um `item_references`
- [getAllItemValuesByReferenceId](ServicesAndRules/services/item/getAllItemValuesByReferenceId) -> `service` para `pegar` todos os `item_values` de um `item_references`
- [getItemValuesById](ServicesAndRules/services/item/getItemValuesById.md) -> `service` para pegar um registro `item_values` pelo identificador
- [getItemDetailsByReferenceId](ServicesAndRules/services/item/getItemDetailsByReferenceId.md) -> `service` para pegar os dados da referência, os links, a quantidade de registros de valores e o registro mais recente

### order
services para pedidos, status de Kanban, pesquisa e anexos.

- [order](services/order.md) -> validação/orquestração do pedido, pesquisa, posições Kanban e staging/anexos

### supplier
services para criar, consultar, editar e excluir fornecedores com campos extras.

- `getAll` lista fornecedores, campos, contagem e pedidos associados;
- `getById` retorna um fornecedor pelo identificador;
- `create` valida nome, observação e até 100 campos extras;
- `update` substitui os campos extras de forma transacional;
- `delete` exige a contagem confirmada de pedidos e informa os pedidos associados caso a exclusão seja bloqueada ou a contagem tenha mudado.

### brand
services para gerenciar as marcas associadas às referências dos itens.

- `getAll` lista as marcas e a quantidade de referências associadas;
- `create` adiciona uma marca após validar e normalizar seu nome;
- `rename` altera o nome sem perder as associações;
- `delete` exige a contagem confirmada de referências e as desvincula somente se a contagem não tiver mudado.