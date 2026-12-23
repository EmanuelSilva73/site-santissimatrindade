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

### Instalar (uma vez)

Requer Docker aberto e Git já conectado ao GitHub. A pasta deve estar no ramo `main`.

```sh
bun install
bun run directus:env          # cria directus/.env
# abra directus/.env e preencha ADMIN_EMAIL e ADMIN_PASSWORD
bun run directus:subir        # espere cerca de 1 minuto
bun run directus:configurar   # cria o formulário e importa as notícias do site
```

Painel: http://localhost:8055

### Publicar

```sh
bun run publicar         # publica agora
bun run publicar:auto    # confere a cada 10 min e publica sozinho (janela aberta)
bun run noticias:copiar  # só copia, para conferir com "bun dev"
```

- Só aparece no site a notícia com situação **Publicada** e data que já passou.
- Para tirar do ar, mude para **Arquivada** e publique.
- Se o Cloudflare não estiver conectado ao GitHub, use `PUBLICAR_COM=wrangler` em `directus/.env`.
- O repositório é público: fotos publicadas continuam no histórico do Git mesmo depois de removidas do site.

### Usar pelo celular

Instale o [Tailscale](https://tailscale.com) no PC e no celular, com a mesma conta. No PC:

```sh
tailscale serve --bg 8055
```

Copie o endereço `https://...ts.net` para `PUBLIC_URL` em `directus/.env` e rode
`bun run directus:subir`. O PC precisa estar ligado, com `bun run publicar:auto` aberto.

### Backup

```sh
bun run directus:backup
```

Defina `BACKUP_DIR` em `directus/.env` com uma pasta do Google Drive ou OneDrive.
Ficam guardadas as 7 cópias mais recentes.

## Estrutura

```
src/
  components/   # Navbar, seções e rodapé
  data/         # Conteúdo e links do site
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
