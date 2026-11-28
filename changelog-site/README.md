# Site de novidades

Este é um site React independente para apresentar as novidades do Bear Budgets. Ele usa as dependências React, Vite e Mantine que já existem no projeto, mas tem entrada e build próprios.

## Rodar localmente

Na raiz do repositório:

```sh
npm run dev:changelog-site
```

O Vite abre o site em `http://127.0.0.1:5174/bear-budgets/`.

## Adicionar uma versão

1. Adicione a versão e seus metadados em `src/data/releases.ts`.
2. Crie o Markdown correspondente em `src/content/`, usando a versão no nome (por exemplo, `4.21.0.md`).
3. Use imagens em Markdown com caminhos relativos, como `images/budget-preview.svg`, ou URLs públicas.
4. Coloque mídias locais em `public/`. Elas são incluídas no site publicado, não no instalador do aplicativo.
5. Para revisar uma prévia antes da publicação, marque a entrada com `isDraft: true`. O site identifica o conteúdo como rascunho; remova essa propriedade quando a versão for publicada.

O renderizador usa `react-markdown` sem habilitar HTML arbitrário. Links abrem em uma nova aba. Imagens relativas são resolvidas a partir do endereço-base publicado.

A página inicial destaca a release mais recente e mostra até três registros no total. Quando houver mais versões, o link **Ver todos os registros** abre o arquivo completo em `/changelogs/`.

O modal **Novidades** do aplicativo carrega o artigo publicado correspondente à versão instalada. Por isso, o campo `version` em `src/data/releases.ts` precisa corresponder exatamente à versão do aplicativo. Cada artigo fica disponível em `/changelogs/<versão>/`, por exemplo `https://pol4rlun4r.github.io/bear-budgets/changelogs/4.20.0/`; o parâmetro `embed=1` oculta o cabeçalho e o rodapé quando o site é aberto dentro do modal. O build gera uma página estática para o arquivo e outra para cada versão cadastrada.

As páginas ficam em `src/pages/`, componentes reutilizáveis em `src/components/`, tipos em `src/types/`, e utilitários em `src/utils/`.

## Build e publicação

```sh
npm run build:changelog-site
```

O build independente fica em `changelog-site/dist/`. A configuração em `vite.config.ts` usa `/bear-budgets/` como base do GitHub Pages. O workflow `.github/workflows/publish-changelogs.yml` publica essa pasta quando há alterações na branch `changelogs`.

Para habilitar a primeira publicação, abra **Settings > Pages** no GitHub e selecione **GitHub Actions** como fonte de publicação.

O `electron-builder` inclui somente `dist-electron` e `dist-react`. O diretório `changelog-site/dist/` não faz parte do pacote do app.
