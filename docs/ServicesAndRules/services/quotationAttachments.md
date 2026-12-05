# quotationAttachments

Operações privilegiadas de anexos executadas no processo principal do Electron. O renderer usa apenas os métodos estreitos expostos pelo preload.

## Rascunho e cópia

`createDraft` cria um contexto para criação ou edição. `addFiles` copia cada arquivo selecionado para `attachments/staging/<draft_id>` usando streams, sem carregar arquivos grandes inteiros na memória. O progresso é enviado ao renderer durante a cópia.

Os registros temporários são persistidos no SQLite para que o renderer possa consultar o conteúdo do rascunho após trocar de tela. `commitDraft` registra primeiro o orçamento-alvo, move os arquivos para a pasta do orçamento e promove os metadados para `quotation_attachments`. Se o processo for interrompido durante essa sequência, a inicialização retoma as confirmações pendentes. Mudanças de nome e remoções em anexos existentes permanecem no rascunho até a confirmação.

Se a finalização de anexos falhar durante a criação do orçamento e o rollback dos arquivos for concluído, o orçamento recém-criado é revertido, mas os arquivos permanecem no rascunho temporário para que o usuário possa tentar salvar novamente. Se também houver falha ao restaurar arquivos já movidos, o orçamento e o alvo de recuperação são preservados para uma nova tentativa automática na próxima inicialização.

O formulário mantém o identificador do rascunho e os metadados no Redux, separados para criação e edição, assim a lista continua disponível ao navegar entre telas. A cópia usa o progresso IPC em tempo real; o salvamento fica bloqueado enquanto uma operação de anexo está em andamento. Na edição, anexos ausentes ou inacessíveis continuam visíveis, e alterações de nome ou remoção também contam como alterações pendentes do orçamento.

## Arquivos ausentes

`list` e `getDraft` verificam o caminho físico e retornam `available`, `missing` ou `inaccessible`. A consulta mantém os metadados mesmo se o arquivo desaparecer; a verificação de estado não modifica nem apaga registros.

## Backups

Snapshots locais incluem a pasta de anexos junto com o banco criptografado. Os arquivos não são criptografados. Backups antigos sem uma pasta de anexos continuam restauráveis sem substituir a pasta atual. Transferências entre computadores incluem anexos definitivos disponíveis, mantendo registros de arquivos ausentes; o arquivo de transferência protege o banco com a senha temporária, mas não criptografa os anexos.
