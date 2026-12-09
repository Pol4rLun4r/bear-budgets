# orders

Armazena os pedidos e os metadados dos respectivos anexos. Os arquivos ficam em `attachments/orders/<order_id>` e não são armazenados no SQLite.

## Campos

* `id`: identificador sequencial exibido como número do pedido.
* `description`: descrição obrigatória do pedido.
* `status_id`: status persistido em `order_statuses`.
* `position`: posição do pedido na coluna Kanban, começando em zero.
* `external_reference`: referência externa opcional.
* `brand`: nome opcional de uma marca cadastrada; o pedido mantém esse valor como texto.
* `margin` e `margin_note`: margem e sua justificativa.
* `supplier` e `supplier_note`: texto legado do fornecedor e observação do fornecedor.
* `supplier_id`: vínculo opcional ao fornecedor cadastrado em `suppliers`. Ao excluir um fornecedor, o sistema bloqueia a operação enquanto houver pedidos associados.
* `carrier`: nome opcional da transportadora responsável pelo frete.
* `freight_type`: tipo opcional do frete. Os únicos valores persistidos são `FOB` e `CIF`.
* `freight_note`: observação opcional sobre o frete, com até 10.000 caracteres.
* `payment_condition`: condição de pagamento em texto livre; sugestões configuradas no aplicativo não são uma dependência do pedido.
* `attention`: informação de atenção.
* `notes`: observações do pedido.
* `request_date`: data opcional da solicitação no formato `AAAA-MM-DD`.
* `deadline_days`: prazo opcional contado em dias corridos a partir de `request_date`.
* `linked_quotation_id`: orçamento opcional. Se o orçamento for excluído, o vínculo é removido.
* `attachments_json`: metadados ordenados dos anexos; os bytes ficam no sistema de arquivos.
* `created_at` e `updated_at`: datas de criação e alteração.

O cliente não é persistido. Os demais dados do pedido, além da descrição obrigatória e do status definido pelo sistema, podem ficar vazios.

As sugestões de condição de pagamento ficam em um arquivo JSON de configurações. O valor selecionado ou digitado é copiado para `payment_condition`; remover uma sugestão não altera pedidos existentes.

## Status e Kanban

`order_statuses` mantém os nomes, cores, ordem e status padrão das colunas. O banco inicia com `Solicitado` como padrão. Cada pedido mantém sua posição dentro do respectivo status; movimentos atualizam as posições envolvidas para permanecerem contínuas.

## Pesquisa

`orders_search` é um índice FTS5 atualizado por gatilhos da tabela `orders`. Ele inclui número do pedido, referência externa, descrição, marca, fornecedor, observações, justificativa de margem, observação do fornecedor e atenção. A pesquisa por texto usa prefixos de tokens e combina os termos informados; nomes de status são consultados separadamente. A busca da tela de pedidos permite limitar os resultados a número, referência externa, descrição, marca, fornecedor e observações. Dados de cliente não fazem parte do índice.

`idx_orders_due_date` indexa a expressão de data de entrega calculada por `request_date + deadline_days`, permitindo consultar somente os pedidos previstos no intervalo visível do calendário.

## Anexos

Cada anexo tem um UUID estável, nome original, nome apresentado, tipo MIME, tamanho, posição e data de inclusão. Na pasta do pedido, o nome físico do arquivo corresponde ao nome apresentado, assim como nos orçamentos. IDs físicos legados são normalizados no início do aplicativo quando não há conflito de nomes. A disponibilidade (`available`, `missing` ou `inaccessible`) é calculada no momento da consulta.

Os anexos do orçamento vinculado podem ser copiados para o pedido. Os bytes são copiados para a pasta do pedido, sem compartilhar o arquivo físico com o orçamento. Nomes repetidos são ignorados e reportados como não copiados. A exclusão do pedido remove também os diretórios de anexos salvos e temporários; as posições restantes da coluna são compactadas na mesma transação que remove o pedido.

Os anexos são limitados a 100 por pedido. A remoção do pedido também remove sua pasta de anexos, coordenada pelo processo principal do Electron.

Durante a edição, `order_attachment_drafts` guarda o identificador do pedido e o JSON ordenado do rascunho. Anexos já salvos continuam na pasta do pedido e não são copiados para staging ao abrir a edição; somente arquivos novos e cópias do orçamento ficam temporariamente em `attachments/orders/staging/<draft_id>`. Renomeações e remoções de anexos existentes só afetam os arquivos ao salvar. Rascunhos são descartados ao cancelar ou concluir a edição, e a inicialização remove rascunhos abandonados.
