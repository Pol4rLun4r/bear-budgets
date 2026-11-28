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

O renderizador usa `react-markdown` sem habilitar HTML arbitrário. Links abrem em uma nova aba. Imagens relativas são resolvidas a partir do endereço-base publicado.

As páginas ficam em `src/pages/`, componentes reutilizáveis em `src/components/`, tipos em `src/types/`, e utilitários em `src/utils/`.

## Build e publicação

```sh
npm run build:changelog-site
```

O build independente fica em `changelog-site/dist/`. A configuração em `vite.config.ts` usa `/bear-budgets/` como base do GitHub Pages. O workflow `.github/workflows/publish-changelogs.yml` publica essa pasta quando há alterações na branch `changelogs`.

Para habilitar a primeira publicação, abra **Settings > Pages** no GitHub e selecione **GitHub Actions** como fonte de publicação.

O `electron-builder` inclui somente `dist-electron` e `dist-react`. O diretório `changelog-site/dist/` não faz parte do pacote do app.
