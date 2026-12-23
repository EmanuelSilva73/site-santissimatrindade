// Cria directus/.env com as chaves já sorteadas. Não sobrescreve um arquivo existente.
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ARQUIVO_ENV, PASTA_DIRECTUS } from './lib/config.mjs'

// No Linux, se o Docker criar estas pastas, elas ficam do root e o Directus não consegue gravar.
for (const pasta of ['database', 'uploads']) {
  mkdirSync(path.join(PASTA_DIRECTUS, pasta), { recursive: true })
}

if (existsSync(ARQUIVO_ENV)) {
  console.log('directus/.env já existe; nada foi alterado.')
} else {
  const modelo = readFileSync(path.join(PASTA_DIRECTUS, '.env.example'), 'utf8')
  const chave = () => randomBytes(32).toString('hex')
  writeFileSync(
    ARQUIVO_ENV,
    modelo
      .replace(/^SECRET=$/m, `SECRET=${chave()}`)
      .replace(/^ADMIN_TOKEN=$/m, `ADMIN_TOKEN=${chave()}`),
  )
  console.log('Criado directus/.env. Abra-o e preencha ADMIN_EMAIL e ADMIN_PASSWORD.')
}
