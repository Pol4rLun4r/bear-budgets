# quotation_attachments

Armazena os metadados dos arquivos definitivos associados a um orçamento. Os bytes do arquivo ficam no diretório local `attachments/quotations/<quotation_id>`; eles não são armazenados nem criptografados pelo SQLite.

## Campos

* `id`: identificador UUID estável do anexo.
* `quotation_id`: identificador do orçamento em `quotations.id`.
* `storage_name`: nome físico gerado pelo aplicativo, único e independente do nome apresentado ao usuário.
* `original_name`: nome do arquivo quando foi selecionado.
* `display_name`: nome apresentado na interface, editável pelo usuário dentro do aplicativo.
* `mime_type`: tipo MIME, quando conhecido.
* `size_bytes`: tamanho original do arquivo, em bytes.
* `created_at`: instante em que o anexo foi registrado.

## Relações e exclusão

Cada anexo pertence a exatamente um orçamento. A chave estrangeira usa `ON DELETE CASCADE`, removendo os metadados quando o orçamento é apagado. A exclusão dos bytes é coordenada separadamente pelo processo principal do Electron, pois o SQLite não controla o sistema de arquivos.

## Disponibilidade do arquivo

O estado `available`, `missing` ou `inaccessible` é calculado ao consultar a pasta física. Ele não é persistido: a linha permanece no banco quando o arquivo é removido, movido ou renomeado fora do aplicativo, permitindo mostrar o nome e sinalizar que o arquivo não foi localizado.

## Rascunhos

`attachment_drafts`, `staged_quotation_attachments` e `attachment_draft_changes` mantêm arquivos e alterações ainda não confirmados. Os novos bytes permanecem em `attachments/staging/<draft_id>` até o orçamento ser salvo. Mudanças em anexos existentes só são aplicadas ao confirmar o rascunho. A coluna `target_quotation_id` registra uma confirmação em andamento; se o processo for interrompido depois da movimentação física, a inicialização conclui a promoção do rascunho ao banco.

Os backups locais incluem o diretório de anexos junto com o snapshot do banco. Esses arquivos não são criptografados. A transferência entre computadores inclui os anexos definitivos registrados no orçamento, mantém os dados de metadados mesmo se o arquivo estiver ausente e valida a integridade dos bytes incluídos; os bytes continuam sem criptografia no arquivo de transferência.
