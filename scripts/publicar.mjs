// bun run publicar           publica agora, com o painel ligado
// bun run noticias:copiar    só copia as notícias, para conferir com "bun dev"
import { lerConfig } from './lib/config.mjs'
import { publicar } from './lib/publicar.mjs'

try {
  console.log(
    await publicar(lerConfig(), {
      permitirVazio: process.argv.includes('--permitir-vazio'),
      semEnviar: process.argv.includes('--sem-enviar'),
    }),
  )
} catch (erro) {
  console.error(erro.message)
  process.exitCode = 1
}
