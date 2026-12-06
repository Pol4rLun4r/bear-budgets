# quotation_attachments

Armazena os metadados dos arquivos definitivos associados a um orçamento. Os bytes do arquivo ficam no diretório local `attachments/quotations/<quotation_id>`; eles não são armazenados nem criptografados pelo SQLite.

## Campos

* `id`: identificador UUID estável do anexo.
* `quotation_id`: identificador do orçamento em `quotations.id`.
* `storage_name`: nome físico do arquivo dentro da pasta do orçamento; corresponde ao `display_name` depois da confirmação. A unicidade é por orçamento.
* `original_name`: nome do arquivo quando foi selecionado.
* `display_name`: nome apresentado na interface, editável pelo usuário dentro do aplicativo.
* `mime_type`: tipo MIME, quando conhecido.
* `size_bytes`: tamanho original do arquivo, em bytes.
* `position`: posição do anexo na ordem do orçamento, começando em zero.
* `created_at`: instante em que o anexo foi registrado.

## Relações e exclusão

Cada anexo pertence a exatamente um orçamento. A chave estrangeira usa `ON DELETE CASCADE`, removendo os metadados quando o orçamento é apagado. A exclusão dos bytes é coordenada separadamente pelo processo principal do Electron, pois o SQLite não controla o sistema de arquivos.

## Disponibilidade do arquivo

O estado `available`, `missing` ou `inaccessible` é calculado ao consultar a pasta física. Ele não é persistido: a linha permanece no banco quando o arquivo é removido, movido ou renomeado fora do aplicativo, permitindo mostrar o nome e sinalizar que o arquivo não foi localizado.

## Rascunhos

`attachment_drafts`, `staged_quotation_attachments` e `attachment_draft_changes` mantêm arquivos e alterações ainda não confirmados. Os novos bytes permanecem em `attachments/staging/<draft_id>` com um nome temporário até o orçamento ser salvo. Os arquivos definitivos ficam em `attachments/quotations/<quotation_id>/<display_name>`; espaços e acentos são preservados. Mudanças em anexos existentes só são aplicadas ao confirmar o rascunho. A coluna `target_quotation_id` registra uma confirmação em andamento; se o processo for interrompido depois da movimentação física, a inicialização conclui a promoção do rascunho ao banco.

O nome completo, incluindo a extensão, não pode se repetir no mesmo orçamento. A comparação ignora diferenças entre maiúsculas/minúsculas e normaliza Unicode. Renomeações atualizam o nome físico ao salvar, e a substituição reserva o destino sem sobrescrever arquivos antes da confirmação no banco.

O usuário pode exportar os anexos disponíveis do rascunho para uma pasta exclusiva dentro de um diretório escolhido; a pasta gerada é aberta no gerenciador de arquivos.

Os backups locais incluem o diretório de anexos junto com o snapshot do banco. Esses arquivos não são criptografados. A transferência entre computadores inclui os anexos definitivos registrados no orçamento, mantém os dados de metadados mesmo se o arquivo estiver ausente e valida a integridade dos bytes incluídos; os bytes continuam sem criptografia no arquivo de transferência.

## Ordenação

A posição é persistida em `quotation_attachments` e usada para ordenar os anexos do orçamento. Durante a edição, as novas posições ficam no rascunho e só são aplicadas junto com as demais alterações quando o orçamento é salvo. Arquivos adicionados ao rascunho recebem as próximas posições disponíveis.
