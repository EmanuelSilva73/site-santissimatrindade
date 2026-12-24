import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { parseEnv } from 'node:util'

export const RAIZ = fileURLToPath(new URL('../..', import.meta.url))
export const PASTA_DIRECTUS = path.join(RAIZ, 'directus')
export const ARQUIVO_ENV = path.join(PASTA_DIRECTUS, '.env')

export function lerConfig() {
  if (!existsSync(ARQUIVO_ENV)) {
    throw new Error('Falta o arquivo directus/.env. Rode: bun run painel')
  }
  const env = parseEnv(readFileSync(ARQUIVO_ENV, 'utf8'))
  if (!env.ADMIN_TOKEN) throw new Error('ADMIN_TOKEN está vazio em directus/.env')
  return {
    env,
    url: 'http://127.0.0.1:8055',
    token: env.ADMIN_TOKEN,
    publicarCom: env.PUBLICAR_COM || 'git',
    intervalo: Math.max(1, Number(env.INTERVALO_MINUTOS) || 10),
    backupDir: env.BACKUP_DIR || path.join(PASTA_DIRECTUS, 'backups'),
  }
}

/** Chamada à API do Directus. Devolve `data` (JSON) ou a resposta bruta. */
export async function api(config, caminho, { method = 'GET', body, bruto = false } = {}) {
  const opcoes = { method, headers: { Authorization: `Bearer ${config.token}` } }
  if (body) {
    opcoes.headers['Content-Type'] = 'application/json'
    opcoes.body = JSON.stringify(body)
  }
  let resposta
  try {
    resposta = await fetch(config.url + caminho, opcoes)
  } catch {
    throw new Error('O painel não está ligado. Rode: bun run painel')
  }
  if (!resposta.ok) {
    const erro = new Error(`Directus ${resposta.status} em ${caminho}: ${await resposta.text()}`)
    erro.status = resposta.status
    throw erro
  }
  if (bruto) return resposta
  if (resposta.status === 204) return null
  return (await resposta.json()).data
}
