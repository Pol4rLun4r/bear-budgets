# quotationAttachments

Operações privilegiadas de anexos executadas no processo principal do Electron. O renderer usa apenas os métodos estreitos expostos pelo preload.

## Rascunho e cópia

`createDraft` cria um contexto para criação ou edição. `addFiles` copia cada arquivo selecionado para `attachments/staging/<draft_id>` com um nome UUID temporário, usando streams sem carregar arquivos grandes inteiros na memória. Após salvar, os arquivos ficam em `attachments/quotations/<quotation_id>/<display_name>` e preservam espaços e acentos. O progresso é enviado ao renderer durante a cópia.

Os registros temporários são persistidos no SQLite para que o renderer possa consultar o conteúdo do rascunho após trocar de tela. `commitDraft` registra primeiro o orçamento-alvo, move os arquivos para a pasta do orçamento e promove os metadados para `quotation_attachments`. Se o processo for interrompido durante essa sequência, a inicialização retoma as confirmações pendentes. Mudanças de nome e remoções em anexos existentes permanecem no rascunho até a confirmação.

`reorder` valida que a lista recebida contém cada anexo do rascunho exatamente uma vez e persiste a nova posição no rascunho. Ao confirmar, as posições dos anexos restantes são gravadas em sequência no orçamento; uma reordenação não altera o banco definitivo antes do salvamento.

`rename` mantém a extensão original, rejeita nomes já usados no mesmo orçamento (sem diferenciar maiúsculas/minúsculas e normalizando Unicode) e altera o nome físico no mesmo commit das alterações do banco. A movimentação usa uma pasta de transação para permitir rollback sem sobrescrever anexos em caso de falha. `exportDraftToDirectory` copia os anexos disponíveis e não removidos para uma subpasta exclusiva chamada `Orçamento <número>` e cria uma nova subpasta numerada quando necessário; os arquivos originais não são movidos.

Ao adicionar arquivos, nomes repetidos (sem diferenciar maiúsculas/minúsculas) exigem confirmação explícita para substituir. A substituição só remove os anexos correspondentes depois que os novos arquivos forem copiados com sucesso. Se a seleção contiver vários arquivos com o mesmo nome, apenas o último é mantido quando a substituição é confirmada.

Se a finalização de anexos falhar durante a criação do orçamento e o rollback dos arquivos for concluído, o orçamento recém-criado é revertido, mas os arquivos permanecem no rascunho temporário para que o usuário possa tentar salvar novamente. Se também houver falha ao restaurar arquivos já movidos, o orçamento e o alvo de recuperação são preservados para uma nova tentativa automática na próxima inicialização.

O formulário mantém o identificador do rascunho e os metadados no Redux, separados para criação e edição, assim a lista continua disponível ao navegar entre telas. A cópia usa o progresso IPC em tempo real; o salvamento fica bloqueado enquanto uma operação de anexo está em andamento. Na edição, anexos ausentes ou inacessíveis continuam visíveis, e alterações de nome ou remoção também contam como alterações pendentes do orçamento.

## Arquivos ausentes

`list` e `getDraft` verificam o caminho físico e retornam `available`, `missing` ou `inaccessible`. A consulta mantém os metadados mesmo se o arquivo desaparecer; a verificação de estado não modifica nem apaga registros.

## Abertura e visualização

`attachment:open` recebe os identificadores do rascunho e do anexo por um evento IPC sem resposta, evitando manter o renderer aguardando a abertura do aplicativo externo. O processo principal valida a solicitação, resolve o arquivo e notifica a interface por `attachment:openError` somente se a abertura falhar. `attachment:showInFolder` usa os mesmos identificadores e validação antes de selecionar o arquivo no gerenciador de arquivos. A interface também permite abrir anexos disponíveis com duplo clique no cartão.

## Backups

Snapshots locais incluem a pasta de anexos junto com o banco criptografado. Os arquivos não são criptografados. Backups antigos sem uma pasta de anexos continuam restauráveis sem substituir a pasta atual. Transferências entre computadores incluem anexos definitivos disponíveis, mantendo registros de arquivos ausentes; o arquivo de transferência protege o banco com a senha temporária, mas não criptografa os anexos.
