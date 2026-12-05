# Bear Budgets

O **Bear Budgets** é um aplicativo desktop, open source e 100% offline para criar e consultar cotações. Ele foi pensado para manter um histórico organizado de produtos, preços e informações de referência, facilitando a reutilização desses dados em novos orçamentos.

Todos os dados permanecem armazenados localmente na máquina do usuário.

## Funcionalidades

### Cotações

- Criar cotações com um ou mais itens;
- Salvar observações, valor total e quantidade de itens;
- Manter novas cotações como rascunho;
- Visualizar um resumo de todas as cotações;
- Consultar uma cotação completa, incluindo itens, valores e links de referência.

### Itens

- Criar itens de referência durante a criação de uma cotação;
- Reutilizar itens cadastrados em novas cotações;
- Buscar itens pela descrição;
- Reordenar os itens enquanto a cotação é criada;
- Consultar os conjuntos de valores e links de referência de cada item.

### Dados registrados por item

Cada item separa informações permanentes das informações que variam entre cotações.

**Referência do item:**

- Descrição;
- Código interno;
- Código do fabricante;
- NCM;
- Observações;
- Links de referência, como datasheets, catálogos, páginas de fabricantes ou lojas.

**Valores do item:**

- Quantidade;
- Valor unitário;
- Markup;
- IPI;
- ST;
- Frete de compra;
- Embarque;
- Valor extra.

## Características

- Um usuário por instalação;
- Funcionamento 100% offline;
- Dados armazenados em SQLite;
- Tema claro e escuro;
- Sem dependência de internet.

## Stack

- React;
- Electron;
- SQLite;
- TypeScript;
- Vite.

## Ambiente de desenvolvimento no Windows

O projeto usa `better-sqlite3`, um módulo nativo recompilado para a versão do Electron durante a instalação. Escolha uma das opções abaixo para instalar as ferramentas necessárias.

### Instalação automatizada

Instale o [Windows Package Manager (winget)](https://learn.microsoft.com/windows/package-manager/winget/) e execute o PowerShell na raiz do repositório:

```powershell
.\scripts\setup-windows.ps1
```

O script instala, quando necessário, NVM for Windows, Python 3.11 e Visual Studio 2022 Build Tools com as ferramentas C++ para Windows. A instalação do Visual Studio Build Tools pode levar algum tempo e solicitar elevação de permissões.

### Instalação manual

1. Instale o [NVM for Windows](https://github.com/coreybutler/nvm-windows/releases) usando o instalador `nvm-setup.exe`.
2. Instale o [Python 3.11 para Windows](https://www.python.org/downloads/release/python-3119/). Marque **Add python.exe to PATH** no instalador e confirme que o launcher `py` está disponível.
3. Baixe e execute o [Visual Studio 2022 Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/). No Visual Studio Installer, selecione a carga de trabalho **Desktop development with C++** e instale-a. Isso inclui o compilador C++ e o Windows SDK necessários para compilar dependências nativas.
4. Feche e reabra o terminal (e o VS Code, se estiver usando seu terminal integrado) para atualizar o `PATH`.

### Instalar dependências do projeto

Depois de usar o script ou concluir a instalação manual, abra o PowerShell na pasta do projeto e selecione Node.js 22:

```powershell
nvm install 22
nvm use 22
node -v
py -3 --version
npm ci
```

Confirme que `node -v` mostra uma versão `v22.x` e que `py -3 --version` retorna a versão do Python. `npm ci` instala as versões do lockfile e executa o rebuild do módulo nativo para Electron. Para iniciar o aplicativo:

```powershell
npm run dev
```

Se estiver usando Git Bash no VS Code, feche e reabra o VS Code depois de instalar as ferramentas; valide `node -v` no terminal integrado antes de rodar `npm ci`. Se a compilação nativa falhar, confira se `py -3 --version` funciona e se o workload **Desktop development with C++** está instalado no Visual Studio Installer.

## Documentação

- [Visão do projeto](docs/Project.md)
- [Arquitetura](docs/Architecture.md)
- [Banco de dados e regras](docs/Database/@Database.md)
- [Services e regras de negócio](docs/ServicesAndRules/@Services.md)
- [Decisões de arquitetura](docs/Decisions/@Decisions.md)

## Funcionalidades planejadas

- Editar cotações, itens de referência e valores;
- Buscar cotações;
- Definir ou alterar o status de uma cotação;
- Reutilizar valores já registrados;
- Criar cotações sem valores;
- Consolidar vários orçamentos em uma única cotação.