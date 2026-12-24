import { spawnSync } from 'node:child_process'
import { RAIZ } from './config.mjs'
import { sincronizar } from './sincronizar.mjs'

const CONTEUDO = ['src/data/conteudo', 'public/fotos']
/** Ramos de onde se publica, e o que cada um atualiza. */
const RAMOS = { main: 'site oficial', 'noticias-directus': 'link de prévia' }

function rodar(comando, args, { mostrar = false } = {}) {
  const r = spawnSync(comando, args, {
    cwd: RAIZ,
    encoding: 'utf8',
    stdio: mostrar ? 'inherit' : 'pipe',
    // No Windows, bun e bunx podem ser arquivos .cmd, que só abrem pelo shell
    shell: process.platform === 'win32' && comando.startsWith('bun'),
  })
  if (r.error) throw r.error
  if (r.status !== 0) {
    throw new Error(`Falhou: ${comando} ${args.join(' ')}\n${r.stderr || r.stdout || ''}`)
  }
  return (r.stdout || '').trim()
}
const git = (...args) => rodar('git', args)

/** Impede que código ainda não terminado vá ao ar junto com uma notícia. */
function conferirRepositorio() {
  const ramo = git('branch', '--show-current')
  if (!RAMOS[ramo]) {
    throw new Error(`A pasta está no ramo "${ramo}". Volte com: git switch main`)
  }
  git('pull', '--rebase', '--autostash', 'origin', ramo)
  const pendentes = git('log', '--name-only', '--format=', `origin/${ramo}..HEAD`)
    .split('\n')
    .filter((f) => f && !CONTEUDO.some((c) => f.startsWith(`${c}/`)))
  if (pendentes.length) {
    throw new Error('Há commits de código ainda não enviados. Rode "git push" antes de publicar.')
  }
  return ramo
}

let wranglerPendente = false

/** Copia o conteúdo do painel, monta o site e envia. Devolve uma frase com o resultado. */
export async function publicar(config, { permitirVazio = false, semEnviar = false } = {}) {
  const ramo = semEnviar ? null : conferirRepositorio()
  const total = await sincronizar(config, { permitirVazio })
  if (semEnviar) return `Conteúdo copiado, com ${total} notícias. Confira com: bun dev`

  if (git('status', '--porcelain', '--', ...CONTEUDO)) {
    rodar('bun', ['run', 'build']) // se o site quebrar, nada é enviado
    git('add', '-A', '--', ...CONTEUDO)
    git('commit', '-m', 'Atualiza conteúdo do painel', '--', ...CONTEUDO)
  }
  const enviar = git('rev-list', '--count', `origin/${ramo}..HEAD`) !== '0'
  if (enviar) {
    git('push', 'origin', ramo)
    wranglerPendente = config.publicarCom === 'wrangler'
  }
  if (wranglerPendente) {
    rodar('bunx', ['wrangler', 'deploy'], { mostrar: true })
    wranglerPendente = false
  }
  return enviar ? `Enviado (${total} notícias e o restante do conteúdo). O ${RAMOS[ramo]} atualiza em 1 ou 2 minutos.` : 'Nada mudou.'
}
