// Liga o painel de notícias neste computador e publica sozinho o que mudar.
// Abrir: clique duplo em Painel.bat (Windows) ou "bun run painel".
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ARQUIVO_ENV, PASTA_DIRECTUS, RAIZ, lerConfig } from './lib/config.mjs'
import { configurar } from './lib/configurar.mjs'
import { fazerBackup } from './lib/backup.mjs'
import { publicar } from './lib/publicar.mjs'

const windows = process.platform === 'win32'
const avisar = (texto) => console.log(`[${new Date().toLocaleTimeString('pt-BR')}] ${texto}`)
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))

function criarEnv() {
  if (existsSync(ARQUIVO_ENV)) return
  console.log('\nPrimeira vez: crie o seu login do painel. Ele fica só neste computador.\n')
  let email = ''
  while (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    email = (prompt('Seu e-mail:') || '').trim()
  }
  let senha = ''
  while (senha.length < 10 || /['\r\n]/.test(senha)) {
    senha = prompt('Crie uma senha (10 caracteres ou mais, sem aspas simples):') || ''
  }
  const chave = () => randomBytes(32).toString('hex')
  const modelo = readFileSync(path.join(PASTA_DIRECTUS, '.env.example'), 'utf8')
  writeFileSync(
    ARQUIVO_ENV,
    modelo
      .replace(/^ADMIN_EMAIL=$/m, () => `ADMIN_EMAIL=${email}`)
      .replace(/^ADMIN_PASSWORD=$/m, () => `ADMIN_PASSWORD='${senha}'`)
      .replace(/^SECRET=$/m, `SECRET=${chave()}`)
      .replace(/^ADMIN_TOKEN=$/m, `ADMIN_TOKEN=${chave()}`),
    { mode: 0o600 },
  )
}

function instalar() {
  const marca = path.join(PASTA_DIRECTUS, 'node_modules', '.instalado')
  const versao = readFileSync(path.join(PASTA_DIRECTUS, 'package.json'), 'utf8')
  if (existsSync(marca) && readFileSync(marca, 'utf8') === versao) return
  avisar('Instalando o painel. Só acontece na primeira vez e pode levar alguns minutos...')
  const r = spawnSync(process.execPath, ['install'], { cwd: PASTA_DIRECTUS, stdio: 'inherit' })
  if (r.status !== 0) throw new Error('A instalação falhou. Confira a internet e tente de novo.')
  writeFileSync(marca, versao)
}

/** O Directus exige o Node 26. Ele vem junto na instalação, sem mexer no Node do computador. */
function caminhoNode() {
  const node = windows
    ? path.join(PASTA_DIRECTUS, 'node_modules', 'node-win-x64', 'bin', 'node.exe')
    : path.join(PASTA_DIRECTUS, 'node_modules', 'node-linux-x64', 'bin', 'node')
  if (!existsSync(node)) throw new Error('Este sistema não é compatível: use Windows ou Linux 64 bits.')
  if (!windows) chmodSync(node, 0o755)
  return node
}

/** Traz as melhorias do sistema antes de ligar e, se houver alguma, recomeça já com elas. */
function atualizar() {
  if (process.env.PAINEL_ATUALIZADO) return
  const git = (...args) => spawnSync('git', args, { cwd: RAIZ, encoding: 'utf8' })
  const antes = git('rev-parse', 'HEAD').stdout
  if (git('pull', '--rebase', '--autostash').status !== 0) {
    avisar('Sem atualização agora (confira a internet). Seguindo com a versão atual.')
    return
  }
  if (git('rev-parse', 'HEAD').stdout === antes) return
  avisar('Sistema atualizado.')
  spawnSync(process.execPath, ['install'], { cwd: RAIZ, stdio: 'ignore' })
  const r = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: 'inherit',
    env: { ...process.env, PAINEL_ATUALIZADO: '1' },
  })
  process.exit(r.status ?? 1)
}

async function noAr(config) {
  try {
    return (await fetch(`${config.url}/server/ping`)).ok
  } catch {
    return false
  }
}

async function ligar(config) {
  if (await noAr(config)) throw new Error('O painel já está ligado em outra janela.')
  for (const pasta of ['database', 'uploads', 'extensions']) {
    mkdirSync(path.join(PASTA_DIRECTUS, pasta), { recursive: true })
  }
  const { SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_TOKEN, PUBLIC_URL } = config.env
  const opcoes = {
    cwd: PASTA_DIRECTUS,
    env: {
      ...process.env,
      SECRET,
      ADMIN_EMAIL,
      ADMIN_PASSWORD,
      ADMIN_TOKEN,
      PUBLIC_URL: PUBLIC_URL || 'http://localhost:8055',
      // Só este computador abre o painel. Não troque por 0.0.0.0.
      HOST: '127.0.0.1',
      PORT: '8055',
      DB_CLIENT: 'sqlite3',
      DB_FILENAME: path.join(PASTA_DIRECTUS, 'database', 'data.db'),
      STORAGE_LOCATIONS: 'local',
      STORAGE_LOCAL_DRIVER: 'local',
      STORAGE_LOCAL_ROOT: path.join(PASTA_DIRECTUS, 'uploads'),
      EXTENSIONS_PATH: path.join(PASTA_DIRECTUS, 'extensions'),
      LOG_LEVEL: 'error',
    },
  }
  const node = caminhoNode()
  const cli = path.join(PASTA_DIRECTUS, 'node_modules', 'directus', 'cli.js')

  avisar('Preparando o banco de dados...')
  const preparo = spawnSync(node, [cli, 'bootstrap'], { ...opcoes, encoding: 'utf8' })
  if (preparo.status !== 0) {
    throw new Error(`O painel não iniciou:\n${preparo.stderr || preparo.stdout || preparo.error}`)
  }

  const processo = spawn(node, [cli, 'start'], { ...opcoes, stdio: ['ignore', 'ignore', 'inherit'] })
  const desligar = () => processo.kill()
  process.on('exit', desligar)
  for (const sinal of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sinal, () => process.exit(0))
  processo.on('exit', () => {
    avisar('O painel desligou.')
    process.exit(1)
  })
  for (let i = 0; i < 120; i++) {
    if (await noAr(config)) return
    await esperar(500)
  }
  throw new Error('O painel demorou demais para ligar.')
}

function abrirNavegador(url) {
  if (process.argv.includes('--sem-navegador')) return
  const [comando, args] = windows ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]]
  spawn(comando, args, { stdio: 'ignore', detached: true }).on('error', () => {}).unref()
}

try {
  process.chdir(RAIZ)
  atualizar()
  criarEnv()
  instalar()
  const config = lerConfig()
  await ligar(config)
  const criadas = await configurar(config)
  if (criadas.length) avisar(`Criado no painel: ${criadas.join(', ')}.`)

  console.log(`
  Painel ligado:  http://localhost:8055
  O que você salvar vai para o site a cada ${config.intervalo} minutos.
  Deixe esta janela aberta. Para desligar, feche-a: o site continua no ar.
`)
  abrirNavegador('http://localhost:8055/admin/content')

  let ultima = ''
  for (;;) {
    try {
      const copia = fazerBackup(config)
      if (copia) avisar(`Cópia de segurança: ${copia}`)
    } catch (erro) {
      avisar(`Atenção, a cópia de segurança falhou: ${erro.message}`)
    }
    let mensagem
    try {
      mensagem = await publicar(config)
    } catch (erro) {
      mensagem = `Atenção, não publicou: ${erro.message}`
    }
    if (mensagem !== ultima || mensagem.startsWith('Enviado')) avisar(mensagem)
    ultima = mensagem
    await esperar(config.intervalo * 60_000)
  }
} catch (erro) {
  console.error(`\n${erro.message}\n`)
  process.exit(1)
}
