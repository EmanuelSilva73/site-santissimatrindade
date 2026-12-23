// bun run publicar          publica agora
// bun run publicar:auto     fica aberto e publica quando algo mudar no Directus
import { spawnSync } from 'node:child_process'
import { RAIZ, lerConfig } from './lib/config.mjs'
import { sincronizar } from './lib/sincronizar.mjs'

const CONTEUDO = ['src/data/conteudo', 'public/fotos']
const automatico = process.argv.includes('--auto')
const permitirVazio = process.argv.includes('--permitir-vazio')
const semEnviar = process.argv.includes('--sem-enviar')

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
  if (ramo !== 'main') throw new Error(`A pasta está no ramo "${ramo}". Volte para o "main".`)
  git('pull', '--rebase', '--autostash', 'origin', 'main')
  const pendentes = git('log', '--name-only', '--format=', 'origin/main..HEAD')
    .split('\n')
    .filter((f) => f && !CONTEUDO.some((c) => f.startsWith(`${c}/`)))
  if (pendentes.length) {
    throw new Error('Há commits de código ainda não enviados. Rode "git push" antes de publicar.')
  }
}

let wranglerPendente = false

async function publicar(config) {
  if (!semEnviar) conferirRepositorio()
  const total = await sincronizar(config, { permitirVazio })
  if (semEnviar) {
    console.log(`${total} notícias copiadas. Confira com: bun dev`)
    return
  }

  if (git('status', '--porcelain', '--', ...CONTEUDO)) {
    rodar('bun', ['run', 'build']) // se o site quebrar, nada é enviado
    git('add', '-A', '--', ...CONTEUDO)
    git('commit', '-m', 'Atualiza notícias', '--', ...CONTEUDO)
  }
  const enviar = git('rev-list', '--count', 'origin/main..HEAD') !== '0'
  if (enviar) {
    git('push', 'origin', 'main')
    wranglerPendente = config.publicarCom === 'wrangler'
  }
  if (wranglerPendente) {
    rodar('bunx', ['wrangler', 'deploy'], { mostrar: true })
    wranglerPendente = false
  }
  const hora = new Date().toLocaleTimeString('pt-BR')
  console.log(enviar ? `[${hora}] Enviado: ${total} notícias no site.` : `[${hora}] Nada mudou.`)
}

const config = lerConfig()
if (automatico) {
  console.log(`Publicação automática ligada, a cada ${config.intervalo} min. Deixe esta janela aberta.`)
  for (;;) {
    try {
      await publicar(config)
    } catch (erro) {
      console.error(`[${new Date().toLocaleTimeString('pt-BR')}] ${erro.message}`)
    }
    await new Promise((r) => setTimeout(r, config.intervalo * 60_000))
  }
} else {
  try {
    await publicar(config)
  } catch (erro) {
    console.error(erro.message)
    process.exitCode = 1
  }
}
