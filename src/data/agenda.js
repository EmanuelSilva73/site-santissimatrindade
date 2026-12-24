// Datas e horários calculados na hora, sempre no fuso de Teresina.
import conteudo from './conteudo/site.json'

const NOMES = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1)
const juntar = (lista) => lista.join(', ').replace(/, ([^,]*)$/, ' e $1')

const meioDia = (data) => new Date(`${data}T12:00:00Z`)
const iso = (d) => d.toISOString().slice(0, 10)
const somarDias = (data, n) => {
  const d = meioDia(data)
  d.setUTCDate(d.getUTCDate() + n)
  return iso(d)
}
const diaDaSemana = (data) => meioDia(data).getUTCDay()

/** Hoje em Teresina, como AAAA-MM-DD. */
export const hoje = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Fortaleza' })
export const semanaHoje = diaDaSemana(hoje)

/** [2,3,4,5] → "Terça a sexta"; [2,3,5] → "Terça, quarta e sexta". */
export function nomeDosDias(dias) {
  const seguidos = dias.length > 2 && dias.every((d, i) => i === 0 || d === dias[i - 1] + 1)
  const texto = seguidos
    ? `${NOMES[dias[0]]} a ${NOMES[dias.at(-1)]}`
    : juntar(dias.map((d) => NOMES[d]))
  return maiuscula(texto)
}

/** ["9h","19h"] → "às 9h e às 19h"; textos como "após a missa" ficam como estão. */
export const nomeDasHoras = (horas) =>
  juntar(horas.map((h) => (/^\d/.test(h) ? `${h.startsWith('1h') ? 'à' : 'às'} ${h}` : h)))

const dataCurta = (data) => data.slice(5).split('-').reverse().join('/')
/** "Quinta, 24/12" */
export const dataComDia = (data) => `${maiuscula(NOMES[diaDaSemana(data)])}, ${dataCurta(data)}`
export const diaDoMes = (data) => String(Number(data.slice(8, 10)))
export const mesCurto = (data) =>
  meioDia(data).toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' }).replace('.', '')

const matriz = conteudo.comunidades.find((c) => c.matriz)

/** Próxima vez de um horário que só acontece na última semana do mês. */
function proximaMensal(horario) {
  for (let i = 0; i < 62; i++) {
    const data = somarDias(hoje, i)
    const ultima = somarDias(data, 7).slice(0, 7) !== data.slice(0, 7)
    if (ultima && horario.dias.includes(diaDaSemana(data))) return data
  }
  return null
}

const mensais = conteudo.horarios
  .filter((h) => h.mensal)
  .map((h) => ({ ...h, data: proximaMensal(h) }))
  .filter((h) => h.data)

export const especiais = conteudo.celebracoes.filter((c) => c.data >= hoje)

/** Celebrações especiais e momentos mensais, em ordem de data. */
export const proximas = [
  ...especiais.map((c) => ({ ...c, quando: nomeDasHoras(c.horas) })),
  ...mensais.map((m) => ({ titulo: m.nome, data: m.data, local: '', quando: nomeDasHoras(m.horas) })),
].sort((a, b) => a.data.localeCompare(b.data))

/** Avisos acima dos horários: mudanças nos próximos 7 dias. */
const semanaQueVem = somarDias(hoje, 6)
const mudancas = especiais.filter((c) => c.substitui && c.data <= semanaQueVem)
export const avisos = [
  mudancas.length && {
    titulo: 'Horários especiais',
    texto: `${mudancas
      .map((c) => `${c.titulo}: ${dataComDia(c.data).toLowerCase()}, ${nomeDasHoras(c.horas)}`)
      .join('. ')}.`,
    forte: true,
  },
  ...mensais
    .filter((m) => m.data <= semanaQueVem)
    .map((m) => ({
      titulo: m.data === hoje ? `Hoje, ${dataCurta(m.data)}` : dataComDia(m.data),
      texto: `${m.nome}, ${nomeDasHoras(m.horas)}. ${m.observacao}`.trim(),
    })),
].filter(Boolean)

/** Em dia de horário especial, a etiqueta "Hoje" não aparece nos horários comuns. */
const diaComum =
  !especiais.some((c) => c.substitui && c.data === hoje) && !mensais.some((m) => m.data === hoje)
export const ehHoje = (dias) => diaComum && dias.includes(semanaHoje)

const semanais = (igreja, tipo) =>
  conteudo.horarios.filter((h) => h.igreja === igreja && h.tipo === tipo && !h.mensal)

/** Missas de uma igreja: [{ dias, dia, horas }] */
export const missasDe = (igreja) =>
  semanais(igreja, 'missa')
    .map((h) => ({ dias: h.dias, dia: nomeDosDias(h.dias), horas: h.horas }))
    .sort((a, b) => a.dias[0] - b.dias[0])

/** Semana completa da Matriz, incluindo os dias sem missa. */
export const semanaDaMatriz = (() => {
  const missas = missasDe(matriz.id)
  const outros = semanais(matriz.id, 'outro').map((h) => ({
    dias: h.dias,
    dia: h.nome || nomeDosDias(h.dias),
    horas: h.horas,
    outro: true,
  }))
  const comMissa = new Set(missas.flatMap((m) => m.dias))
  const nasComunidades = new Set(
    conteudo.horarios
      .filter((h) => h.tipo === 'missa' && h.igreja !== matriz.id && !h.mensal)
      .flatMap((h) => h.dias),
  )
  const vazios = NOMES.map((_, d) => d)
    .filter((d) => !comMissa.has(d))
    .map((d) => ({
      dias: [d],
      dia: maiuscula(NOMES[d]),
      horas: [],
      vazio: nasComunidades.has(d) ? 'Missa nas comunidades' : 'Não há missa',
    }))
  return [...missas, ...outros, ...vazios].sort((a, b) => a.dias[0] - b.dias[0])
})()

export const momentosMensais = mensais.map((m) => ({
  nome: m.nome,
  texto: `Última ${nomeDosDias(m.dias).toLowerCase()} de cada mês, ${nomeDasHoras(m.horas)}. ${m.observacao}`
    .replace(/^Última (domingo|sábado)/, 'Último $1')
    .trim(),
}))

export const confissoes = conteudo.horarios
  .filter((h) => h.tipo === 'confissao')
  .map((h) => ({
    dia: nomeDosDias(h.dias),
    igreja: conteudo.comunidades.find((c) => c.id === h.igreja)?.nome,
    naMatriz: h.igreja === matriz.id,
    horas: h.horas,
    observacao: h.observacao,
  }))

const mesPorExtenso = (data) =>
  meioDia(data).toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' })

/** "24 e 25 de dezembro", quando tudo cai no mesmo mês. */
function periodo(datas) {
  const unicas = [...new Set(datas)]
  if (new Set(unicas.map((d) => d.slice(0, 7))).size > 1) return ''
  return `${juntar(unicas.map(diaDoMes))} de ${mesPorExtenso(unicas[0])}`
}

/** Conteúdo do cartão que fica sobre a imagem do banner; null quando não há o que mostrar. */
function cartaoDo(banner) {
  const base = { titulo: banner.cartao_titulo, topo: '', linhas: [], horarios: [] }
  if (banner.cartao === 'missas') {
    return {
      ...base,
      topo: 'Na Igreja Matriz',
      horarios: missasDe(matriz.id).map((m) => ({ nome: m.dia, horas: m.horas })),
    }
  }
  if (banner.cartao === 'celebracoes') {
    // Com "Mostrar até" preenchido, só entram as celebrações até esse dia
    const itens = especiais.filter((c) => !banner.ate || c.data <= banner.ate).slice(0, 3)
    if (!itens.length) return null
    return {
      ...base,
      topo: periodo(itens.map((c) => c.data)),
      horarios: itens.map((c) => ({ nome: c.titulo, dia: dataComDia(c.data), horas: c.horas })),
    }
  }
  if (banner.cartao === 'texto' && (banner.cartao_titulo || banner.cartao_texto.length)) {
    return { ...base, linhas: banner.cartao_texto }
  }
  return null
}

export const banners = conteudo.banners
  .filter((b) => !b.ate || b.ate >= hoje)
  .map((b) => ({ ...b, cartao: cartaoDo(b) }))
