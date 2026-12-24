import noticias from './conteudo/noticias.json'
import conteudo from './conteudo/site.json'
import { missasDe, nomeDasHoras, semanaDaMatriz } from './agenda'

/**
 * Conteúdo do site.
 *
 * O que muda (textos, fotos, horários, contatos) vem do painel, em ./conteudo/*.json, gerados
 * por "bun run painel". Não edite esses arquivos à mão. Aqui ficam só rótulos e menus.
 */
const { paroquia, secoes } = conteudo

/** O pedido de oração segue pelo WhatsApp da paróquia; sem número, a seção não aparece. */
const visivel = (chave) => secoes[chave].visivel && (chave !== 'pedido' || !!paroquia.whatsapp)
export const mostrar = Object.fromEntries(Object.keys(secoes).map((c) => [c, visivel(c)]))
const textoDe = (chave) => secoes[chave].texto.join(' ')

/** Página ou bloco de cada link interno, para tirar do menu o que está escondido. */
const SECAO_DO_LINK = {
  '/historia': 'historia',
  '/paroco': 'parocos',
  '/pastorais': 'pastorais',
  '/comunidades': 'comunidades',
  '/noticias': 'noticias',
  '/pedido-de-oracoes': 'pedido',
  '/#horarios': 'horarios',
  '/#contato': 'contato',
  '/#dizimo': 'dizimo',
  '/#sacramentos': 'sacramentos',
  '/#celebracoes': 'celebracoes',
}
export const linkVisivel = (href) => mostrar[SECAO_DO_LINK[href]] ?? true

export const site = {
  name: paroquia.nome,
  archdiocese: paroquia.arquidiocese,
  forania: paroquia.forania,
  city: 'Teresina',
  copyright: `© ${new Date().getFullYear()} ${paroquia.nome}, Teresina – PI`,
}

/**
 * Menu principal. Itens com `children` viram submenu (dropdown no desktop,
 * grupo expansível no mobile). O logo já leva para o início.
 * Submenu "A Paróquia": /historia, /paroco, /pastorais e /comunidades.
 */
const menu = [
  {
    id: 'a-paroquia',
    label: 'A Paróquia',
    children: [
      { id: 'historia', label: 'História', href: '/historia' },
      { id: 'paroco', label: 'Párocos', href: '/paroco' },
      { id: 'pastorais', label: 'Pastorais', href: '/pastorais' },
      { id: 'comunidades', label: 'Comunidades', href: '/comunidades' },
    ],
  },
  { id: 'horarios', label: 'Horários', href: '/#horarios' },
  { id: 'noticias', label: 'Notícias', href: '/noticias' },
  {
    id: 'pedido-de-oracoes',
    label: 'Pedido de Oração',
    href: '/pedido-de-oracoes',
    keywords: 'pedido de oração intenção rezar', // termos extras para a busca (lupa)
  },
  { id: 'contato', label: 'Contato', href: '/#contato' },
  { id: 'dizimo', label: 'Dízimo', href: '/#dizimo', highlight: true },
]

export const navLinks = menu
  .map((l) => (l.children ? { ...l, children: l.children.filter((c) => linkVisivel(c.href)) } : l))
  .filter((l) => (l.children ? l.children.length : linkVisivel(l.href)))

export const news = {
  title: secoes.noticias.titulo,
  lead: textoDe('noticias'),
  view_all: { label: 'Ver todas as notícias', to: '/noticias' },
  per_page: 12,
  homepage_count: 4,
  // Gerado a partir do Directus por "bun run publicar". Não editar à mão.
  items: noticias,
}

/** Retorna notícia pelo slug (ou undefined). */
export function getNewsBySlug(slug) {
  return news.items.find((item) => item.slug === slug)
}

const textos = import.meta.glob('./conteudo/noticias/*.json', { import: 'html' })

/** Texto da notícia em HTML. Carregado só quando a notícia é aberta. */
export async function getNewsHtml(slug) {
  const carregar = textos[`./conteudo/noticias/${slug}.json`]
  return carregar ? carregar() : ''
}

/** Itens exibidos na grade da homepage. */
export function getHomepageNews() {
  return news.items.slice(0, news.homepage_count)
}

/** Notícias recentes para a barra lateral (exclui slug atual). */
export function getRecentNews(excludeSlug, limit = 5) {
  return news.items.filter((item) => item.slug !== excludeSlug).slice(0, limit)
}

export const contact = {
  title: secoes.contato.titulo,
  matriz_title: 'Igreja Matriz',
  address_lines: [paroquia.endereco, paroquia.bairro].filter(Boolean),
  maps_url:
    paroquia.mapa ||
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${paroquia.endereco} ${paroquia.bairro}`)}`,
  cnpj: paroquia.cnpj,
  phone: paroquia.telefone,
  phone_href: `tel:+55${paroquia.telefone.replace(/\D/g, '')}`,
  whatsapp_url: paroquia.whatsapp && `https://wa.me/55${paroquia.whatsapp}`,
  instagram: paroquia.instagram && `@${paroquia.instagram}`,
  instagram_url: paroquia.instagram && `https://www.instagram.com/${paroquia.instagram}`,
  youtube_url: paroquia.youtube,
}

export const dizimo = {
  title: secoes.dizimo.titulo,
  text: secoes.dizimo.texto,
  quote: secoes.dizimo.versiculo,
  chave_pix: paroquia.chave_pix,
  pix_qr: paroquia.pix_qr,
  pix_favorecido: paroquia.pix_favorecido,
}

/** Ícone de cada sacramento, pelo nome. */
const ICONES_SACRAMENTOS = {
  batismo: 'mdi-water',
  eucaristia: 'mdi-cup',
  crisma: 'mdi-fire',
  confissao: 'mdi-key-variant',
  matrimonio: 'mdi-ring',
  uncao: 'mdi-hand-heart',
}
const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export const sacraments = {
  title: secoes.sacramentos.titulo,
  lead: textoDe('sacramentos'),
  more_label: 'Mais Informações',
  docs_title: 'Documentação Necessária',
  steps_title: 'Como Solicitar na Secretaria',
  secretaria_title: 'Secretaria Paroquial',
  call_label: 'Ligar para a Secretaria',
  close_label: 'Fechar',
  items: conteudo.sacramentos.map((s, id) => ({
    ...s,
    id,
    icon:
      Object.entries(ICONES_SACRAMENTOS).find(([nome]) => semAcento(s.titulo).startsWith(nome))?.[1] ||
      'mdi-cross',
  })),
}

const comunidadesEmTexto = conteudo.comunidades
  .filter((c) => !c.matriz)
  .map((c) => c.nome)
  .reduce(
    (texto, nome, i, todas) =>
      i === 0
        ? `${todas.length > 1 ? 'as comunidades' : 'a comunidade'} ${nome}`
        : `${texto}${i === todas.length - 1 ? ' e' : ','} ${nome}`,
    '',
  )

/** Página /historia e bloco "Nossa História" da página inicial. */
export const historyPage = {
  title: secoes.historia.titulo,
  resumo: textoDe('historia'),
  breadcrumb_parent: 'A Paróquia',
  hero_icon: 'mdi-church-outline',
  photo: paroquia.foto,
  photo_label: 'Foto da Igreja Matriz',
  body: paroquia.historia,
  quote: secoes.historia.versiculo,
  timeline_title: 'Linha do Tempo',
  timeline_lead: 'Principais marcos da caminhada da paróquia.',
  timeline: conteudo.linha_do_tempo,
}

export const parocosPage = {
  title: secoes.parocos.titulo,
  resumo: textoDe('parocos'),
  breadcrumb_parent: 'A Paróquia',
  breadcrumb_label: 'Párocos',
  hero_icon: 'mdi-account-tie',
  periodo_label: 'Período na Paróquia',
  atual_label: 'Pároco Atual',
  anteriores_title: 'Párocos Anteriores',
}

export const parocos = conteudo.parocos
export const parocoAtual = parocos.find((p) => p.atual)

export const pastoraisPage = {
  title: secoes.pastorais.titulo,
  resumo: textoDe('pastorais'),
  breadcrumb_parent: 'A Paróquia',
  breadcrumb_label: 'Pastorais',
  hero_icon: 'mdi-hands-pray',
  demais_title: 'Demais Pastorais',
  demais_lead: 'Outros grupos, pastorais e movimentos da paróquia.',
  coordenador_label: 'Coordenação',
  encontros_label: 'Encontros',
  local_label: 'Local',
  cta_title: 'Quer Participar?',
  cta_text:
    'Procure a secretaria paroquial para saber os dias de encontro e como fazer parte de uma pastoral ou movimento.',
  cta_label: 'Falar com a Secretaria',
}

const slug = (t) => semAcento(t).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const pastorais = conteudo.pastorais.map((p) => ({ ...p, slug: slug(p.nome) }))

/** Página /pedido-de-oracoes e bloco da página inicial. */
export const pedidoOracaoPage = {
  title: secoes.pedido.titulo,
  resumo: textoDe('pedido'),
  breadcrumb_label: 'Pedido de Oração',
  hero_icon: 'mdi-hands-pray',
}

export const comunidadesPage = {
  title: secoes.comunidades.titulo,
  resumo:
    textoDe('comunidades') ||
    `A ${paroquia.nome} reúne a Igreja Matriz e ${comunidadesEmTexto}.`,
  breadcrumb_parent: 'A Paróquia',
  breadcrumb_label: 'Comunidades',
  hero_icon: 'mdi-home-group',
  padroeiro_label: 'Padroeiro(a)',
  endereco_label: 'Endereço',
  missas_label: 'Missas',
  festa_label: 'Festa do Padroeiro',
  maps_label: 'Como Chegar',
  horarios_label: 'Ver Horários',
  horarios_href: '/#horarios',
  cta_title: 'Fale com a Secretaria',
  cta_text:
    'Dúvidas sobre horários, celebrações ou a vida das comunidades? A secretaria paroquial ajuda você.',
  cta_label: 'Fale com a Secretaria',
}

export const comunidades = [...conteudo.comunidades]
  .sort((a, b) => Number(b.matriz) - Number(a.matriz))
  .map((c) => ({
    ...c,
    slug: c.matriz ? 'igreja-matriz' : slug(c.nome),
    titulo: c.matriz ? c.nome : `Comunidade ${c.nome}`,
    endereco: c.endereco || (c.matriz ? contact.address_lines.join(', ') : ''),
    maps_url: c.matriz
      ? contact.maps_url
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          `${c.endereco || `Comunidade ${c.nome}`} Teresina PI`,
        )}`,
    missas: (c.matriz ? semanaDaMatriz : missasDe(c.id)).map((m) => ({
      dia: m.dia,
      horario: m.vazio || m.horas.join(' e '),
      vazio: !!m.vazio,
    })),
    resumo_missas: missasDe(c.id)
      .map((m) => `${m.dia.toLowerCase()}, ${nomeDasHoras(m.horas)}`)
      .join('; '),
  }))

const colunasDoRodape = (colunas) =>
  colunas
    .map((c) => ({ ...c, links: c.links.filter((l) => linkVisivel(l.href)) }))
    .filter((c) => c.links.length)

export const footer = {
  credito_label: 'Desenvolvido por:',
  credito_nome: 'Delta.Io',
  columns: colunasDoRodape([
    {
      id: 'paroquia',
      title: 'A Paróquia',
      links: [
        { label: 'Nossa História', href: '/historia' },
        { label: 'Comunidades', href: '/comunidades' },
      ],
    },
    {
      id: 'celebracoes',
      title: 'Celebrações',
      links: [
        { label: 'Horários de Missa', href: '/#horarios' },
        { label: 'Próximas Celebrações', href: '/#celebracoes' },
      ],
    },
    {
      id: 'participe',
      title: 'Participe',
      links: [
        { label: 'Notícias e Avisos', href: '/noticias' },
        { label: 'Sacramentos', href: '/#sacramentos' },
        { label: 'Dízimo', href: '/#dizimo' },
        { label: 'Pedido de Oração', href: '/pedido-de-oracoes' },
      ],
    },
  ]),
}

/** Textos dos blocos que não têm página própria. */
export const horariosTexto = { title: secoes.horarios.titulo, lead: textoDe('horarios') }
export const celebracoesTexto = { title: secoes.celebracoes.titulo, lead: textoDe('celebracoes') }
