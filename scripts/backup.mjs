// Copia o banco e as fotos originais. Para o Directus por alguns segundos, para a cópia sair íntegra.
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import path from 'node:path'
import { PASTA_DIRECTUS, lerConfig } from './lib/config.mjs'

const MANTER = 7
const { backupDir } = lerConfig()

function compose(...args) {
  const r = spawnSync('docker', ['compose', ...args], { cwd: PASTA_DIRECTUS, stdio: 'inherit' })
  if (r.error || r.status !== 0) throw new Error(`docker compose ${args.join(' ')} falhou`)
}

const destino = path.join(backupDir, `directus-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}`)
compose('stop')
try {
  mkdirSync(destino, { recursive: true })
  for (const pasta of ['database', 'uploads']) {
    const origem = path.join(PASTA_DIRECTUS, pasta)
    if (existsSync(origem)) cpSync(origem, path.join(destino, pasta), { recursive: true })
  }
} finally {
  compose('start')
}

const copias = readdirSync(backupDir)
  .filter((n) => /^directus-\d{4}-\d{2}-\d{2}T[\d-]+$/.test(n))
  .sort()
for (const velha of copias.slice(0, -MANTER)) {
  rmSync(path.join(backupDir, velha), { recursive: true })
}
console.log(`Cópia salva em ${destino}`)
