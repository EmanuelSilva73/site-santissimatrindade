// Lê do painel tudo o que não é notícia e devolve os dados que o site usa (site.json).
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PASTA_DIRECTUS, api } from './config.mjs'
import { DIAS } from './colecoes.mjs'

const SEMANA = Object.keys(DIAS)
const paragrafos = (t) => (t || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
const linhas = (t) => (t || '').split('\n').map((p) => p.trim()).filter(Boolean)
const linkSeguro = (l) => (/^(\/|https?:\/\/|tel:|mailto:)/i.test(l || '') ? l : '')
/** Aceita link colado sem o "https://" na frente. */
const linkDeRede = (l) => {
  const link = (l || '').trim()
  return linkSeguro(/^[\w-]+(\.[\w-]+)+(\/|$)/.test(link) ? `https://${link}` : link)
}
/** "Deus é amor. (1Jo 4,8)" → { texto, fonte } */
function versiculo(t) {
  if (!t?.trim()) return null
  const [, frase, fonte] = t.trim().match(/^(.*?)\s*\(([^()]*)\)$/s) || [null, t.trim(), '']
  return { texto: frase.replace(/^["“]|["”]$/g, ''), fonte }
}

/** Seções apagadas por engano no painel voltam com o texto inicial. */
function montarSecoes(doPainel) {
  const iniciais = JSON.parse(
    readFileSync(path.join(PASTA_DIRECTUS, 'inicial', 'conteudo.json'), 'utf8'),
  ).secoes
  return Object.fromEntries(
    iniciais.map((inicial) => {
      const s = doPainel.find((x) => x.chave === inicial.chave) || { ...inicial, visivel: true }
      return [
        inicial.chave,
        { titulo: s.titulo, texto: paragrafos(s.texto), versiculo: versiculo(s.versiculo), visivel: !!s.visivel },
      ]
    }),
  )
}

/** Itens novos ainda sem ordem vão para o fim. */
const emOrdem = (a, b) => (a.ordem ?? Infinity) - (b.ordem ?? Infinity) || a.id - b.id

export async function lerConteudo(config, baixarFoto) {
  const ler = (colecao) => api(config, `/items/${colecao}?limit=-1&fields=*`)
  const [paroquia, comunidades, horarios, celebracoes, banners, sacramentos, pastorais, parocos, marcos, secoes] =
    await Promise.all(
      ['paroquia', 'comunidades', 'horarios', 'celebracoes', 'banners', 'sacramentos', 'pastorais', 'parocos', 'linha_do_tempo', 'secoes'].map(ler),
    )
  for (const lista of [comunidades, banners, sacramentos, pastorais, parocos, marcos]) lista.sort(emOrdem)

  if (!paroquia?.telefone || !paroquia?.endereco) {
    throw new Error('Preencha o telefone e o endereço em "Dados da paróquia".')
  }
  if (!comunidades.some((c) => c.matriz)) {
    throw new Error('Marque qual é a Igreja Matriz em "Igrejas e comunidades".')
  }

  const foto = async (id, largura, alternativa) =>
    id ? baixarFoto(id, largura, alternativa) : null
  const comFoto = (lista, largura, montar) =>
    Promise.all(lista.map(async (i) => ({ ...montar(i), foto: await foto(i.foto, largura, i.nome || i.titulo) })))

  return {
    paroquia: {
      nome: paroquia.nome || 'Paróquia Santíssima Trindade',
      arquidiocese: paroquia.arquidiocese || '',
      forania: paroquia.forania || '',
      telefone: paroquia.telefone,
      whatsapp: (paroquia.whatsapp || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''),
      cnpj: paroquia.cnpj || '',
      endereco: paroquia.endereco,
      bairro: paroquia.bairro || '',
      mapa: linkSeguro(paroquia.mapa),
      instagram: (paroquia.instagram || '').trim().replace(/^.*instagram\.com\//i, '').replace(/^@|[/?].*$/g, ''),
      youtube: linkDeRede(paroquia.youtube),
      historia: paragrafos(paroquia.historia),
      chave_pix: paroquia.chave_pix?.trim() || '',
      pix_favorecido: paroquia.pix_favorecido || '',
      foto: await foto(paroquia.foto, 1000, 'Igreja Matriz da Paróquia Santíssima Trindade'),
      pix_qr: await foto(paroquia.pix_qr, 600, 'QR Code do PIX da paróquia'),
    },
    secoes: montarSecoes(secoes),
    comunidades: await comFoto(comunidades, 900, (c) => ({
      id: c.id,
      nome: c.nome,
      matriz: !!c.matriz,
      padroeiro: c.padroeiro || '',
      descricao: c.descricao || '',
      endereco: c.endereco || '',
      festa_padroeiro: c.festa_padroeiro || '',
    })),
    horarios: horarios
      .filter((h) => h.igreja && h.dias?.length && h.horas?.length)
      .sort((a, b) => a.id - b.id)
      .map((h) => ({
        tipo: h.tipo,
        nome: (h.tipo === 'outro' && h.nome) || '',
        igreja: h.igreja,
        dias: h.dias.map((d) => SEMANA.indexOf(d)).filter((d) => d >= 0).sort(),
        horas: h.horas,
        mensal: h.frequencia === 'ultima',
        observacao: h.observacao || '',
      })),
    celebracoes: celebracoes
      .sort((a, b) => a.data.localeCompare(b.data) || a.id - b.id)
      .map((c) => ({
        titulo: c.titulo,
        data: c.data.slice(0, 10),
        horas: c.horas || [],
        local: c.local || '',
        substitui: !!c.substitui,
      })),
    banners: await comFoto(banners, 1000, (b) => ({
      id: b.id,
      titulo: b.titulo,
      etiqueta: b.etiqueta || '',
      texto: b.texto || '',
      ate: b.ate ? b.ate.slice(0, 10) : '',
      botao: b.botao_texto && linkSeguro(b.botao_link) ? { texto: b.botao_texto, link: b.botao_link } : null,
      cartao: b.cartao,
      cartao_titulo: b.cartao_titulo || '',
      cartao_texto: linhas(b.cartao_texto),
    })),
    sacramentos: sacramentos.map((s) => ({
      titulo: s.titulo,
      resumo: s.resumo || '',
      documentos: linhas(s.documentos),
      passos: linhas(s.passos),
      observacao: s.observacao || '',
    })),
    pastorais: await comFoto(pastorais.filter((p) => p.visivel), 900, (p) => ({
      id: p.id,
      nome: p.nome,
      descricao: p.descricao || '',
      coordenacao: p.coordenacao || '',
      encontros: p.encontros || '',
      local: p.local || '',
      icone: p.icone || 'mdi-hands-pray',
      destaque: !!p.destaque,
    })),
    parocos: await comFoto(parocos, 800, (p) => ({
      id: p.id,
      nome: p.nome,
      apelido: p.apelido || '',
      atual: !!p.atual,
      ano_inicio: p.ano_inicio,
      ano_fim: p.atual ? null : p.ano_fim,
      biografia: paragrafos(p.biografia),
      frase: p.frase || '',
    })),
    linha_do_tempo: marcos.map((m) => ({
      ano: m.ano || '',
      titulo: m.titulo,
      descricao: m.descricao || '',
    })),
  }
}
