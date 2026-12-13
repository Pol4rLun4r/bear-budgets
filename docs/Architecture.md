# Architecture

Frontend:  
- React  
  
Backend:  
- Electron, responsável pela comunicação com a interface via IPC e pela persistência das preferências do aplicativo em JSON.
  
Banco:  
- SQLite
- O banco principal usa SQLCipher 4; os backups automáticos ficam em `app.getPath("userData")/bear-budgets-backups`, fora da pasta de documentos do aplicativo, e também usam SQLCipher 4. O aplicativo gera a chave automaticamente e não pede uma senha ao usuário.
- A chave fica separada do banco, em `app.getPath("userData")`, protegida pelo `safeStorage` do Electron quando o sistema oferece um cofre. No Linux sem cofre compatível, o arquivo da chave usa permissões restritas do usuário.
- Na primeira inicialização após a atualização, o banco e os backups locais antigos em SQLite sem criptografia são migrados automaticamente, preservando os dados.
- A tela **Configurações > Dados e backups** permite exportar banco e anexos para outro computador. Na importação, o banco é validado, recriptografado com a chave local do novo computador e restaurado após criar um backup dos dados atuais.
- O arquivo de transferência protege o banco com uma senha temporária e inclui os bytes dos anexos sem criptografia; mantenha o arquivo em local seguro. Preferências e arquivos auxiliares JSON não são incluídos. A senha temporária não substitui nem altera a chave local usada no aplicativo.

Preferências do aplicativo:
- Os arquivos de dados do aplicativo ficam em `bear-budgets-folder`, dentro da pasta de documentos do usuário. O aplicativo cria essa pasta na inicialização.
- Os backups existentes em `bear-budgets-folder/backups` são movidos para `app.getPath("userData")/bear-budgets-backups` na primeira inicialização após a atualização.
- O banco de dados, as configurações (`bear-budgets-settings.json`), as margens personalizadas, os apelidos de status, os prompts personalizados e o estado de leitura das novidades ficam dentro dessa pasta.
- A posição do cabeçalho da tela de criação do orçamento é salva em `interface.budgetHeaderPosition` no arquivo de configurações JSON; arquivos anteriores recebem o padrão `top` durante a migração.
- A posição do botão Customização no cabeçalho é salva em `interface.budgetCustomizationPosition`; o padrão é `right`, e também há as opções `beforeTitle` e `afterId`. A migração da versão 21 preserva as preferências existentes e adota `right`.
- A opção de exibir o botão “Criar pedido” na tela de criação de orçamento é salva em `interface.showCreateOrderButton`; o padrão é oculto e arquivos anteriores recebem `false` durante a migração.
- A exibição do título e da descrição do cabeçalho da tela de criação de orçamento é controlada por `interface.showBudgetHeaderTitle` e `interface.showBudgetHeaderDescription`; ambos ficam visíveis por padrão e arquivos anteriores recebem `true` durante a migração.
- As configurações gerais incluem o marcador persistente `sans` para controlar a frequência da vinheta de inicialização e o marcador interno de atualização pendente. O processo principal sorteia o efeito uma vez por inicialização; a interface só recebe a decisão já calculada por um IPC de uso único.
- Arquivos existentes fora dessa pasta não são movidos nem copiados automaticamente; a organização dos dados antigos é manual.
- O arquivo armazena as preferências de interface, incluindo o modo simples padrão, os campos opcionais visíveis nos formulários de item e a opção de limpar automaticamente a pontuação do código interno, desativada por padrão.
- A leitura e a gravação são feitas pelo `electron-store`, que persiste o JSON atomicamente; o Zod valida arquivos existentes e atualizações recebidas pelo IPC.
- A versão 5 também armazena as preferências gerais, incluindo a atualização automática, habilitada por padrão.
- As versões anteriores do formato são migradas pelo aplicativo, preservando as preferências existentes e sem depender da versão semântica do aplicativo.
- As preferências de campos obrigatórios permanecem fixas: descrição no formulário de referência; preço unitário, quantidade e markup no formulário de valores.
- Os apelidos dos status de orçamento ficam em `bear-budgets-status-aliases.json`, na mesma pasta, separados das configurações gerais e do banco SQLite. Um apelido vazio usa o nome padrão da cor.
- Os prompts personalizados da importação TXT ficam em `bear-budgets-prompt-scripts.json`, na mesma pasta, separados das configurações gerais e do banco SQLite. O processo principal valida e persiste os prompts em JSON, e a interface acessa as operações por IPC tipado.
- As configurações de e-mail dos pedidos ficam em `bear-budgets-order-email.json`, na mesma pasta. O processo principal valida e persiste o assunto, o sufixo, a abertura e a opção de citar anexos; a interface acessa o arquivo por IPC tipado.
