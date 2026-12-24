// Copia o conteúdo do painel (textos e fotos) para dentro do projeto.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import sanitizeHtml from 'sanitize-html'
import { RAIZ, api } from './config.mjs'
import { lerConteudo } from './conteudo.mjs'

const PASTA_DADOS = path.join(RAIZ, 'src/data/conteudo')
const PASTA_TEXTOS = path.join(PASTA_DADOS, 'noticias')
const PASTA_FOTOS = path.join(RAIZ, 'public/fotos')
const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
const LARGURAS = { cartao: 640, artigo: 1200 }

/** "2026-12-23T19:30:00" no horário de Teresina. */
function agora() {
  return new Date()
    .toLocaleString('sv-SE', { timeZone: 'America/Fortaleza' })
    .replace(' ', 'T')
}

export function criarSlug(titulo) {
  return (
    titulo
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80)
      .replace(/-+$/, '') || 'noticia'
  )
}

function gravarSeMudou(arquivo, conteudo) {
  if (existsSync(arquivo) && readFileSync(arquivo, 'utf8') === conteudo) return
  writeFileSync(arquivo, conteudo)
}

export async function sincronizar(config, { permitirVazio = false } = {}) {
  mkdirSync(PASTA_TEXTOS, { recursive: true })
  mkdirSync(PASTA_FOTOS, { recursive: true })

  const momento = agora()
  const todas = await api(config, '/items/noticias?limit=-1&fields=*&sort=-data_publicacao,-id')

  // Primeira publicação: grava no Directus a data e o endereço, para não mudarem depois.
  const usados = new Set(todas.map((n) => n.slug).filter(Boolean))
  for (const n of todas) {
    if (n.status !== 'publicada') continue
    const mudancas = {}
    if (!n.data_publicacao) mudancas.data_publicacao = momento
    // Um endereço digitado à mão também é normalizado: ele vira nome de arquivo.
    if (!n.slug || n.slug !== criarSlug(n.slug)) {
      const base = criarSlug(n.slug || n.titulo)
      let slug = base
      for (let i = 2; usados.has(slug); i++) slug = `${base}-${i}`
      usados.add(slug)
      mudancas.slug = slug
    }
    if (Object.keys(mudancas).length) {
      await api(config, `/items/noticias/${n.id}`, { method: 'PATCH', body: mudancas })
      Object.assign(n, mudancas)
    }
  }

  const noticias = todas
    .filter((n) => n.status === 'publicada' && n.data_publicacao <= momento)
    .sort((a, b) => b.data_publicacao.localeCompare(a.data_publicacao) || b.id - a.id)

  if (!noticias.length && !permitirVazio) {
    throw new Error(
      'Nenhuma notícia publicada no Directus. Parei para não apagar as do site. ' +
        'Se for isso mesmo, rode: bun run publicar --permitir-vazio',
    )
  }

  const fotosEmUso = new Set(['.gitkeep'])

  async function baixarFoto(id, largura) {
    const { modified_on, uploaded_on } = await api(
      config,
      `/files/${id}?fields=modified_on,uploaded_on`,
    )
    // A versão no nome faz o navegador buscar a foto nova se ela for trocada no painel.
    const versao = Date.parse(modified_on || uploaded_on).toString(36)
    const arquivo = `${id}-${versao}-${largura}.webp`
    if (!existsSync(path.join(PASTA_FOTOS, arquivo))) {
      const resposta = await api(
        config,
        `/assets/${id}?width=${largura}&withoutEnlargement=true&format=webp&quality=78`,
        { bruto: true },
      )
      writeFileSync(path.join(PASTA_FOTOS, arquivo), Buffer.from(await resposta.arrayBuffer()))
    }
    fotosEmUso.add(arquivo)
    return `/fotos/${arquivo}`
  }

  /** Foto com descrição: a que estiver no arquivo, dentro do painel, ou o nome do item. */
  async function fotoComDescricao(id, largura, alternativa) {
    const { description } = await api(config, `/files/${id}?fields=description`)
    return { src: await baixarFoto(id, largura), alt: description || alternativa || '' }
  }
  const conteudo = await lerConteudo(config, fotoComDescricao)

  const lista = []
  const textosEmUso = new Set()

  for (const n of noticias) {
    try {
      let html = n.texto || ''
      const ids = new Set(
        [...html.matchAll(new RegExp(`<img[^>]+/assets/(${UUID})`, 'gi'))].map((m) => m[1]),
      )
      const locais = new Map()
      for (const id of ids) locais.set(id, await baixarFoto(id, LARGURAS.artigo))

      html = sanitizeHtml(html, {
        allowedTags: [
          'p', 'br', 'h2', 'h3', 'h4', 'strong', 'b', 'em', 'i', 'u', 's', 'ul', 'ol', 'li',
          'blockquote', 'a', 'img', 'figure', 'figcaption', 'hr', 'iframe',
          'table', 'thead', 'tbody', 'tr', 'th', 'td',
        ],
        allowedAttributes: {
          a: ['href', 'target', 'rel'],
          img: ['src', 'alt', 'loading'],
          iframe: ['src', 'title', 'loading', 'allowfullscreen'],
        },
        allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com'],
        transformTags: {
          a: (tag, a) => ({
            tagName: tag,
            attribs: /^https?:/i.test(a.href || '')
              ? { href: a.href, target: '_blank', rel: 'noopener noreferrer' }
              : { href: a.href || '' },
          }),
          img: (tag, a) => {
            const id = (a.src || '').match(new RegExp(`/assets/(${UUID})`, 'i'))?.[1]
            return {
              tagName: tag,
              attribs: { src: locais.get(id) || a.src || '', alt: a.alt || '', loading: 'lazy' },
            }
          },
        },
      })

      const [data, hora] = n.data_publicacao.split('T')
      const item = {
        id: n.id,
        slug: n.slug,
        category: n.categoria || 'Avisos',
        date: data.split('-').reverse().join('/'),
        time: hora.slice(0, 5).replace(':', 'h'),
        author: n.autor || 'Secretaria paroquial',
        title: n.titulo,
        excerpt: n.resumo || '',
        photo_label: n.foto_descricao || (n.foto ? n.titulo : 'Foto'),
      }
      if (n.foto) {
        item.photo_card = await baixarFoto(n.foto, LARGURAS.cartao)
        item.photo = await baixarFoto(n.foto, LARGURAS.artigo)
      }

      gravarSeMudou(
        path.join(PASTA_TEXTOS, `${n.slug}.json`),
        JSON.stringify({ html }, null, 2) + '\n',
      )
      textosEmUso.add(`${n.slug}.json`)
      lista.push(item)
    } catch (erro) {
      throw new Error(`Erro na notícia "${n.titulo}": ${erro.message}`, { cause: erro })
    }
  }

  gravarSeMudou(path.join(PASTA_DADOS, 'site.json'), JSON.stringify(conteudo, null, 2) + '\n')
  gravarSeMudou(path.join(PASTA_DADOS, 'noticias.json'), JSON.stringify(lista, null, 2) + '\n')

  // Só depois que tudo deu certo: remove o que saiu do ar.
  for (const f of readdirSync(PASTA_TEXTOS)) {
    if (!textosEmUso.has(f)) rmSync(path.join(PASTA_TEXTOS, f))
  }
  for (const f of readdirSync(PASTA_FOTOS)) {
    if (!fotosEmUso.has(f)) rmSync(path.join(PASTA_FOTOS, f))
  }
  return lista.length
}
