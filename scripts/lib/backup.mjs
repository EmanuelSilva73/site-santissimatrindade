// Cópia de segurança do banco e das fotos originais. Pode rodar com o painel ligado.
import { cpSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import path from 'node:path'
import { Database } from 'bun:sqlite'
import { PASTA_DIRECTUS } from './config.mjs'

const MANTER = 7
const NOME = /^painel-\d{4}-\d{2}-\d{2}$/

/** Faz uma cópia por dia e guarda as 7 mais recentes. Devolve a pasta, ou null se já havia a de hoje. */
export function fazerBackup({ backupDir }) {
  const hoje = new Date().toLocaleDateString('sv-SE')
  const destino = path.join(backupDir, `painel-${hoje}`)
  if (existsSync(destino)) return null

  // Monta em uma pasta provisória, para nunca sobrar uma cópia pela metade com nome de pronta
  const provisoria = `${destino}-em-andamento`
  rmSync(provisoria, { recursive: true, force: true })
  mkdirSync(provisoria, { recursive: true })
  const banco = new Database(path.join(PASTA_DIRECTUS, 'database', 'data.db'), { readonly: true })
  try {
    banco.run('VACUUM INTO ?', [path.join(provisoria, 'data.db')])
  } finally {
    banco.close()
  }
  cpSync(path.join(PASTA_DIRECTUS, 'uploads'), path.join(provisoria, 'uploads'), { recursive: true })
  renameSync(provisoria, destino)

  const copias = readdirSync(backupDir).filter((n) => NOME.test(n)).sort()
  for (const velha of copias.slice(0, -MANTER)) {
    rmSync(path.join(backupDir, velha), { recursive: true })
  }
  return destino
}
