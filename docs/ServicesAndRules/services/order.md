# order

`createServices(db).order` coordena criação, edição, listagem, movimentação, status e exclusão dos pedidos. A validação fica nas regras de `src/electron/rules/order/`; SQL e ordenação ficam em `order.repository.ts`. Os handlers IPC enriquecem os anexos com a disponibilidade física e delegam cópia, abertura, localização e exportação ao gerenciador de anexos.

## Criação e atualização

`create` exige descrição não vazia, usa o status padrão configurado quando nenhum status é enviado e valida o status e o orçamento vinculado. Campos opcionais vazios são normalizados para `null`. `payment_condition` é texto livre, independente das sugestões de configuração. `request_date` usa `AAAA-MM-DD`; `deadline_days` é um número de dias corridos e pode ficar vazio. Cliente não integra o payload persistido.

Anexos novos são copiados para `attachments/orders/<id>` antes da atualização dos metadados. Se o registro não puder ser atualizado, os arquivos recém-copiados são removidos. Atualizar ou excluir um pedido mantém o banco e os arquivos coordenados.

## Pesquisa e visualizações

`getAll({ query, statusId })` permanece disponível para operações internas e pesquisa os campos indexados, além do nome do status. A pesquisa FTS5 combina tokens por prefixo. `getAll({ linkedQuotationIds })` também permite buscar pedidos vinculados a um conjunto de orçamentos; a lista deve ter até 100 IDs positivos e, quando vazia, não retorna pedidos.

As visualizações paginadas usam resumos sem metadados de anexos:

- `getListPage` retorna até 20 pedidos por página e separa os não finalizados dos finalizados. O status pode ser aplicado junto à pesquisa.
- `getStatusPage` retorna até 10 pedidos de uma coluna do Kanban. Cada status mantém sua própria página.
- `getCalendarRange` consulta apenas pedidos cuja previsão de entrega cai entre as datas recebidas; o renderer solicita as 42 datas visíveis na grade, incluindo os dias adjacentes do mês, e o serviço rejeita intervalos maiores.

Os três métodos recebem `query` e `searchFields`. Os campos aceitos são `number`, `description`, `brand`, `supplier`, `notes` e `external_reference`; o renderer pode selecionar todos ou qualquer combinação desses campos. A expressão FTS é montada apenas a partir de uma allowlist fixa e os termos continuam parametrizados. Uma seleção vazia não retorna resultados quando há uma busca ativa. Os limites de página são definidos pelo serviço, e os filtros de status e data são validados antes da consulta.

`getListPage` aceita opcionalmente `deliverySort` (`nearest` ou `farthest`) para ordenar os pedidos ativos pela previsão de entrega antes da paginação. Pedidos atrasados ficam sempre no topo, previsões ausentes no fim; a lista arquivada, o Kanban e o calendário mantêm suas ordenações existentes.

`move` aceita a posição de destino e, opcionalmente, um pedido-âncora com inserção antes/depois. O repositório normaliza as posições da coluna de origem e da coluna de destino dentro de uma transação.

`delete` remove o pedido em uma transação e compacta as posições restantes da coluna Kanban. O handler usa `deleteOrder` para mover temporariamente a pasta de anexos e os diretórios de rascunho antes de apagar o registro; em caso de falha no banco, os diretórios são restaurados. A limpeza física que falhar após a exclusão é reportada em `warnings`.

## Anexos

`createDraft` cria um rascunho de anexos para a criação ou edição do pedido. Ao editar, anexos existentes continuam sendo lidos da pasta definitiva do pedido, sem cópia para staging. Inclusões e cópias do orçamento ficam no diretório de staging; alterações em anexos existentes permanecem pendentes até salvar. Renomear um anexo marcado para remoção restaura sua permanência. `commitDraft` aplica os metadados e move/renomeia arquivos para a pasta definitiva com o nome apresentado; `discardDraft` remove o rascunho e seus arquivos temporários.

`copyQuotationAttachmentsToDraft` aceita apenas nomes físicos seguros, inclusive nomes legados que não sejam UUIDs, e copia os bytes para o staging próprio do pedido. IDs físicos legados dos pedidos são normalizados no início do aplicativo quando não há conflito. `openDraftAttachment`, `showDraftAttachmentInFolder` e `exportDraftToDirectory` operam sobre itens do rascunho, resolvendo anexos existentes diretamente na pasta do pedido e itens novos no staging. A abertura usa IPC unidirecional e reporta erros por evento, enquanto a exportação usa a pasta escolhida pelo usuário.

`openAttachment`, `showInFolder` e `exportAttachments` continuam disponíveis para anexos já salvos. As operações IPC usam identificadores do pedido, do rascunho e do anexo; o renderer não fornece caminhos arbitrários ao processo principal.
