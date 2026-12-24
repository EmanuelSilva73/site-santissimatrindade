# Paróquia Santíssima Trindade

Site institucional da Paróquia Santíssima Trindade — Teresina.

Scaffold em **Vue 3 + Vuetify + Vite**, com **Bun** como gerenciador de pacotes. Seções placeholder: Home, Sobre, Missas, Eventos e Contato.

## Pré-requisitos

- [Bun](https://bun.sh/) 1.4+
- Node.js 22.18+ ou 24.12+

## Configuração do projeto

```sh
bun install
```

### Desenvolvimento (hot-reload)

```sh
bun dev
```

### Build de produção

```sh
bun run build
```

### Preview do build

```sh
bun run preview
```

### Lint (oxlint + ESLint)

```sh
bun lint
```

### Formatação (Prettier)

```sh
bun run format
```

## Notícias (Directus)

As notícias são escritas no Directus, que roda **só neste PC**. Ao publicar, textos e fotos
são copiados para dentro do projeto e enviados ao GitHub, e o Cloudflare atualiza o site.
O visitante nunca acessa o Directus: com o PC desligado, o site continua completo.

### Instalar no computador do painel (uma vez)

Windows 10 ou 11, 64 bits. Abra o **PowerShell** e cole:

```powershell
irm https://raw.githubusercontent.com/EmanuelSilva73/site-santissimatrindade/noticias-directus/instalar.ps1 | iex
```

O instalador coloca Git e Bun se faltarem, baixa o projeto em `projetos/site-santissimatrindade`,
cria o atalho **Painel da Paroquia** na área de trabalho e abre o painel. Na primeira vez, ele pede
e-mail e senha para criar o login. Não precisa de Docker.

No Linux: `git clone`, `bun install` e `bun run painel`.

### Usar no dia a dia

1. Abra o ícone **Painel da Paroquia** (ou `bun run painel`). Ele liga sem janela e abre no navegador em até 1 minuto. No Windows, também liga sozinho com o computador.
2. Entre em http://localhost:8055, crie a notícia, mude a situação para **Publicada** e salve.
3. O site é atualizado sozinho a cada 10 minutos. Para enviar na hora: `bun run publicar`.
4. Para desligar, use o ícone **Desligar painel**, que envia o que faltar antes de fechar. O site continua no ar. Mensagens em `directus/database/painel.log`.

**O que se edita no painel**

| Pasta | Coleção | Para quê |
| --- | --- | --- |
| Dia a dia | Notícias | Notícias e avisos |
| | Celebrações especiais | Natal, padroeiro, tríduos. Somem depois da data |
| | Banners | Destaques do topo. Arraste para ordenar |
| | Horários fixos | Missas, confissões e orações. Alimentam o site inteiro |
| A paróquia | Dados da paróquia | Telefone, endereço, redes, história, dízimo e PIX |
| | Igrejas e comunidades | Matriz e comunidades |
| | Sacramentos, Pastorais, Párocos, Linha do tempo | Páginas institucionais |
| | Seções do site | Título e texto de cada seção, e o botão de mostrar ou esconder |

Campo vazio não aparece no site: não escreva "a confirmar". O desenho das coleções está em
`scripts/lib/colecoes.mjs`; ao abrir o painel, o que faltar é criado, sem mexer no conteúdo.

- Só aparece no site a notícia **Publicada** e com data que já passou.
- Para tirar do ar, mude para **Arquivada**.
- Quem publica no ramo `main` atualiza o site oficial; no `noticias-directus`, só o link de prévia.
- O repositório é público: fotos publicadas continuam no histórico do Git mesmo depois de removidas.

### Usar pelo celular

Instale o [Tailscale](https://tailscale.com) no computador e no celular, com a mesma conta. No computador:

```sh
tailscale serve --bg 8055
```

Copie o endereço `https://...ts.net` para `PUBLIC_URL` em `directus/.env` e abra o painel de novo.
O computador precisa estar ligado, com o painel aberto.

### Backup

Com o painel aberto, uma cópia do banco e das fotos é feita por dia, e as 7 mais recentes são
guardadas. Defina `BACKUP_DIR` em `directus/.env` com uma pasta do Google Drive ou OneDrive: sem
isso, as cópias ficam no mesmo disco e se perdem junto com ele.

## Estrutura

```
src/
  components/   # Navbar, seções e rodapé
  data/         # Rótulos, menus e agenda; conteudo/ é gerado pelo painel
  plugins/      # Vuetify
  router/       # vue-router (âncoras da landing)
  styles/       # CSS global
```

## Stack

- Vue 3
- Vuetify 4
- Vue Router
- Vite 8
- @mdi/font
- ESLint + oxlint + Prettier
