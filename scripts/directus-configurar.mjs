// Cria a coleção "noticias" no Directus e importa as notícias que já estão no site.
// Pode rodar de novo sem risco: o que já existe é mantido.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { RAIZ, api, lerConfig } from './lib/config.mjs'

const CATEGORIAS = [
  'Avisos', 'Caridade', 'Catequese', 'Comunidades', 'Dízimo', 'Eventos',
  'Igreja', 'Pastorais', 'Sacramentos', 'Secretaria',
]
const opcoes = (lista) => lista.map((v) => ({ text: v, value: v }))
const nome = (translation) => [{ language: 'pt-BR', translation }]

const campo = (field, type, rotulo, meta = {}, schema = {}) => ({
  field,
  type,
  schema,
  meta: { translations: nome(rotulo), width: 'full', ...meta },
})

const COLECAO = {
  collection: 'noticias',
  schema: {},
  meta: {
    icon: 'newspaper',
    translations: [
      { language: 'pt-BR', translation: 'Notícias', singular: 'Notícia', plural: 'Notícias' },
    ],
    display_template: '{{titulo}}',
    archive_field: 'status',
    archive_value: 'arquivada',
    unarchive_value: 'rascunho',
    sort_field: null,
  },
  fields: [
    {
      field: 'id',
      type: 'integer',
      schema: { is_primary_key: true, has_auto_increment: true },
      meta: { hidden: true, readonly: true },
    },
    campo('titulo', 'string', 'Título', { interface: 'input', required: true }, { is_nullable: false }),
    campo('status', 'string', 'Situação', {
      interface: 'select-dropdown',
      width: 'half',
      note: 'Só "Publicada" aparece no site.',
      options: {
        choices: [
          { text: 'Rascunho', value: 'rascunho' },
          { text: 'Publicada', value: 'publicada' },
          { text: 'Arquivada', value: 'arquivada' },
        ],
      },
    }, { default_value: 'rascunho', is_nullable: false }),
    campo('data_publicacao', 'dateTime', 'Data e hora', {
      interface: 'datetime',
      width: 'half',
      note: 'Vazio = agora. Uma data futura agenda a notícia.',
    }),
    campo('categoria', 'string', 'Categoria', {
      interface: 'select-dropdown',
      width: 'half',
      required: true,
      options: { choices: opcoes(CATEGORIAS), allowOther: true },
    }, { default_value: 'Avisos' }),
    campo('autor', 'string', 'Autor', { interface: 'input', width: 'half' }, {
      default_value: 'Secretaria paroquial',
    }),
    campo('resumo', 'text', 'Resumo', {
      interface: 'input-multiline',
      note: 'Uma ou duas frases, exibidas no cartão da notícia.',
      options: { softLength: 160 },
    }),
    campo('foto', 'uuid', 'Foto de capa', { interface: 'file-image', special: ['file'] }),
    campo('foto_descricao', 'string', 'Descrição da foto', {
      interface: 'input',
      note: 'Lida em voz alta para pessoas cegas. Ex.: "Fiéis na procissão".',
    }),
    campo('texto', 'text', 'Texto', {
      interface: 'input-rich-text-html',
      required: true,
      options: {
        toolbar: [
          'bold', 'italic', 'h2', 'h3', 'bullist', 'numlist', 'blockquote',
          'customLink', 'customImage', 'removeformat', 'undo', 'redo', 'fullscreen',
        ],
      },
    }),
    campo('slug', 'string', 'Endereço da página', {
      interface: 'input',
      note: 'Preenchido sozinho na primeira publicação. Não mude depois de divulgar o link.',
      options: { slug: true },
    }, { is_unique: true }),
  ],
}

async function existeColecao(config) {
  try {
    await api(config, '/collections/noticias')
    return true
  } catch (erro) {
    if (erro.status === 403 || erro.status === 404) return false
    throw erro
  }
}

const config = lerConfig()
await api(config, '/users/me') // valida o token antes de mexer em algo

if (await existeColecao(config)) {
  console.log('A coleção "noticias" já existe; nada foi alterado.')
} else {
  await api(config, '/collections', { method: 'POST', body: COLECAO })
  await api(config, '/relations', {
    method: 'POST',
    body: {
      collection: 'noticias',
      field: 'foto',
      related_collection: 'directus_files',
      schema: { on_delete: 'SET NULL' },
    },
  })
  await api(config, '/settings', {
    method: 'PATCH',
    body: { project_name: 'Paróquia Santíssima Trindade', default_language: 'pt-BR' },
  })

  const pasta = path.join(RAIZ, 'src/data/conteudo')
  const lista = JSON.parse(readFileSync(path.join(pasta, 'noticias.json'), 'utf8'))
  const itens = lista.map((n) => {
    const [dia, mes, ano] = n.date.split('/')
    const { html } = JSON.parse(readFileSync(path.join(pasta, 'noticias', `${n.slug}.json`), 'utf8'))
    return {
      titulo: n.title,
      slug: n.slug,
      status: 'publicada',
      data_publicacao: `${ano}-${mes}-${dia}T${n.time.replace('h', ':')}:00`,
      categoria: n.category,
      autor: n.author,
      resumo: n.excerpt,
      texto: html,
    }
  })
  // As mais antigas primeiro, para os ids seguirem a ordem das datas
  if (itens.length) await api(config, '/items/noticias', { method: 'POST', body: itens.reverse() })
  console.log(`Painel pronto, com ${itens.length} notícias importadas do site.`)
}
