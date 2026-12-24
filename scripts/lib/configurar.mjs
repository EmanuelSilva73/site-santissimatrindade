// Cria no Directus o que faltar do desenho em colecoes.mjs e coloca o conteúdo inicial.
// Pode rodar sempre: o que já existe é mantido, e o conteúdo nunca é sobrescrito.
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { PASTA_DIRECTUS, RAIZ, api } from './config.mjs'
import { COLECOES, COLUNAS, ORDEM_LISTA, PASTAS, RELACOES } from './colecoes.mjs'

const PASTA_INICIAL = path.join(PASTA_DIRECTUS, 'inicial')

async function enviarFoto(config, arquivo, descricao) {
  const form = new FormData()
  form.append('title', descricao)
  form.append('description', descricao)
  const bytes = readFileSync(path.join(PASTA_INICIAL, arquivo))
  form.append('file', new Blob([bytes], { type: 'image/webp' }), arquivo)
  const r = await fetch(`${config.url}/files`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${config.token}` },
    body: form,
  })
  if (!r.ok) throw new Error(`Não enviou a imagem ${arquivo}: ${await r.text()}`)
  return (await r.json()).data.id
}

function noticiasDoSite() {
  const pasta = path.join(RAIZ, 'src/data/conteudo')
  const lista = JSON.parse(readFileSync(path.join(pasta, 'noticias.json'), 'utf8'))
  return lista
    .map((n) => {
      const [dia, mes, ano] = n.date.split('/')
      const texto = JSON.parse(readFileSync(path.join(pasta, 'noticias', `${n.slug}.json`), 'utf8'))
      return {
        titulo: n.title,
        slug: n.slug,
        status: 'publicada',
        data_publicacao: `${ano}-${mes}-${dia}T${n.time.replace('h', ':')}:00`,
        categoria: n.category,
        autor: n.author,
        resumo: n.excerpt,
        texto: texto.html,
      }
    })
    .reverse() // as mais antigas primeiro, para os ids seguirem a ordem das datas
}

async function colocarConteudo(config, colecao, inicial) {
  const { collection } = colecao
  if (collection === 'paroquia') {
    await api(config, '/items/paroquia', { method: 'PATCH', body: inicial.paroquia })
    return
  }
  let itens = collection === 'noticias' ? noticiasDoSite() : inicial[collection] || []
  if (colecao.meta.sort_field) itens = itens.map((item, i) => ({ ...item, ordem: i + 1 }))
  if (collection === 'horarios') {
    const igrejas = await api(config, '/items/comunidades?fields=id,nome&limit=-1')
    const ids = new Map(igrejas.map((c) => [c.nome, c.id]))
    itens = itens.map((h) => ({ ...h, igreja: ids.get(h.igreja) }))
  }
  if (collection === 'banners') {
    itens = await Promise.all(
      itens.map(async ({ foto_descricao, ...b }) =>
        b.foto && existsSync(path.join(PASTA_INICIAL, b.foto))
          ? { ...b, foto: await enviarFoto(config, b.foto, foto_descricao) }
          : b,
      ),
    )
  }
  if (itens.length) await api(config, `/items/${collection}`, { method: 'POST', body: itens })
}

/** Ajusta rótulos, dicas e opções de campos já criados, sem tocar no conteúdo. */
async function atualizarAparencia(config, colecao) {
  const { collection, meta, fields } = colecao
  await api(config, `/collections/${collection}`, { method: 'PATCH', body: { meta } })
  const existentes = new Map(
    (await api(config, `/fields/${collection}`)).map((f) => [f.field, f]),
  )
  for (const [i, f] of fields.entries()) {
    const novo = { ...f, meta: { ...f.meta, sort: i + 1 } }
    if (existentes.has(f.field)) {
      await api(config, `/fields/${collection}/${f.field}`, { method: 'PATCH', body: { meta: novo.meta } })
    } else {
      await api(config, `/fields/${collection}`, { method: 'POST', body: novo })
    }
  }
}

/** Devolve os nomes das coleções criadas agora. */
export async function configurar(config) {
  const existentes = new Set((await api(config, '/collections')).map((c) => c.collection))
  for (const pasta of PASTAS) {
    if (!existentes.has(pasta.collection)) await api(config, '/collections', { method: 'POST', body: pasta })
  }

  const criadas = []
  for (const colecao of COLECOES) {
    if (existentes.has(colecao.collection)) {
      await atualizarAparencia(config, colecao)
      continue
    }
    const fields = colecao.fields.map((f, i) => ({ ...f, meta: { ...f.meta, sort: i + 1 } }))
    await api(config, '/collections', { method: 'POST', body: { ...colecao, fields } })
    criadas.push(colecao)
  }

  const relacoes = new Set((await api(config, '/relations')).map((r) => `${r.collection}.${r.field}`))
  for (const relacao of RELACOES) {
    if (!relacoes.has(`${relacao.collection}.${relacao.field}`)) {
      await api(config, '/relations', { method: 'POST', body: relacao })
    }
  }

  // Colunas padrão das listas; a visão que cada pessoa arrumar para si continua valendo.
  const visoes = await api(config, '/presets?limit=-1&fields=collection&filter[user][_null]=true')
  const comVisao = new Set(visoes.map((v) => v.collection))
  for (const [collection, colunas] of Object.entries(COLUNAS)) {
    if (comVisao.has(collection)) continue
    const colecao = COLECOES.find((c) => c.collection === collection)
    await api(config, '/presets', {
      method: 'POST',
      body: {
        collection,
        layout: 'tabular',
        layout_query: {
          tabular: {
            fields: colunas.map(([campo]) => campo),
            sort: ORDEM_LISTA[collection] || [colecao.meta.sort_field],
            page: 1,
          },
        },
        layout_options: { tabular: { widths: Object.fromEntries(colunas) } },
      },
    })
  }

  // Só coleções recém-criadas recebem conteúdo: o que a paróquia apagar não volta.
  const inicial = JSON.parse(readFileSync(path.join(PASTA_INICIAL, 'conteudo.json'), 'utf8'))
  for (const colecao of criadas) await colocarConteudo(config, colecao, inicial)

  if (criadas.length) {
    await api(config, '/settings', {
      method: 'PATCH',
      body: { project_name: 'Paróquia Santíssima Trindade', default_language: 'pt-BR' },
    })
  }
  return criadas.map((c) => c.meta.translations[0].translation)
}
