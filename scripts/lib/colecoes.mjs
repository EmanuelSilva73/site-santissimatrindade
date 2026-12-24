// Desenho do painel: pastas, coleções e campos do Directus.
// Regra: cada informação existe em um lugar só; o que dá para calcular, o site calcula.
const nome = (translation, extra = {}) => [{ language: 'pt-BR', translation, ...extra }]
const lista = (obj) => Object.entries(obj).map(([value, text]) => ({ value, text }))

const campo = (field, type, rotulo, meta = {}, schema = {}) => ({
  field,
  type,
  schema,
  meta: { interface: 'input', width: 'full', ...meta, translations: nome(rotulo) },
})

// Atalhos para os tipos de campo usados no painel
const linha = (field, rotulo, meta, schema) =>
  campo(field, 'string', rotulo, { options: { trim: true }, ...meta }, schema)
const rede = (field, rotulo, placeholder) =>
  linha(field, rotulo, {
    note: 'Cole o link completo. Vazio, o ícone some do site.',
    options: { trim: true, placeholder, iconLeft: 'link' },
  })
const texto = (field, rotulo, meta) =>
  campo(field, 'text', rotulo, { interface: 'input-multiline', ...meta })
const foto = (field, rotulo, meta) =>
  campo(field, 'uuid', rotulo, { interface: 'file-image', special: ['file'], ...meta })
const chave = (field, rotulo, padrao, meta) =>
  campo(
    field,
    'boolean',
    rotulo,
    { interface: 'boolean', special: ['cast-boolean'], width: 'half', options: { label: 'Sim' }, ...meta },
    { default_value: padrao, is_nullable: false },
  )
const escolha = (field, rotulo, opcoes, padrao, meta = {}) =>
  campo(
    field,
    'string',
    rotulo,
    {
      interface: 'select-dropdown',
      display: 'labels',
      display_options: { choices: lista(opcoes) },
      width: 'half',
      required: true,
      ...meta,
      options: { choices: lista(opcoes), ...meta.options },
    },
    { default_value: padrao, is_nullable: false },
  )
const horas = (meta) =>
  campo('horas', 'json', 'Horários', {
    interface: 'tags',
    special: ['cast-json'],
    display: 'labels',
    display_options: { format: false },
    required: true,
    note: 'Digite e tecle Enter. Ex.: 7h, 19h, 18h30.',
    options: { presets: ['7h', '9h', '17h', '18h', '19h'], allowCustom: true, alphabetize: false },
    ...meta,
  })
const id = {
  field: 'id',
  type: 'integer',
  schema: { is_primary_key: true, has_auto_increment: true },
  meta: { hidden: true, readonly: true, interface: 'input' },
}
const ordem = {
  field: 'ordem',
  type: 'integer',
  schema: {},
  meta: { hidden: true, interface: 'input', translations: nome('Ordem') },
}
/** Mostra o campo só quando a condição vale; no resto do tempo ele não aparece no formulário. */
const somenteSe = (regra) => ({
  hidden: true,
  conditions: [{ name: 'mostrar', rule: { _and: [regra] }, hidden: false }],
})

/** Bloco do formulário: junta campos do mesmo assunto sob um título que abre e fecha. */
const bloco = (field, rotulo, headerIcon, campos) => [
  {
    field: `bloco_${field}`,
    type: 'alias',
    schema: null,
    meta: {
      interface: 'group-detail',
      special: ['alias', 'no-data', 'group'],
      width: 'full',
      options: { start: 'open', headerIcon },
      translations: nome(rotulo),
    },
  },
  ...campos.map((c) => ({ ...c, meta: { ...c.meta, group: `bloco_${field}` } })),
]

const colecao = (collection, rotulo, singular, icon, pasta, sort, meta, fields) => ({
  collection,
  schema: {},
  meta: {
    icon,
    group: pasta,
    sort,
    translations: nome(rotulo, { singular, plural: rotulo }),
    ...meta,
  },
  fields: [id, ...fields.flat()],
})
const ordenavel = { sort_field: 'ordem' }

export const PASTAS = [
  ['dia_a_dia', 'Dia a dia', 'today', 1],
  ['a_paroquia', 'A paróquia', 'church', 2],
].map(([collection, rotulo, icon, sort]) => ({
  collection,
  schema: null,
  meta: { icon, sort, collapse: 'open', translations: nome(rotulo) },
}))

export const DIAS = {
  domingo: 'Domingo',
  segunda: 'Segunda',
  terca: 'Terça',
  quarta: 'Quarta',
  quinta: 'Quinta',
  sexta: 'Sexta',
  sabado: 'Sábado',
}

const PAGINAS = {
  '/#horarios': 'Horários de missa',
  '/#contato': 'Como chegar',
  '/noticias': 'Notícias',
  '/historia': 'História',
  '/comunidades': 'Comunidades',
  '/pastorais': 'Pastorais',
  '/#sacramentos': 'Sacramentos',
  '/#dizimo': 'Dízimo',
  '/pedido-de-oracoes': 'Pedido de oração',
}

const ICONES = {
  'mdi-hands-pray': 'Mãos em oração',
  'mdi-account-group-outline': 'Grupo de pessoas',
  'mdi-home-heart': 'Família',
  'mdi-book-cross': 'Bíblia',
  'mdi-candle': 'Vela',
  'mdi-water-outline': 'Água',
  'mdi-cup-outline': 'Cálice',
  'mdi-flower-outline': 'Flor',
  'mdi-music-note': 'Música',
  'mdi-bullhorn-outline': 'Comunicação',
  'mdi-hand-heart-outline': 'Doação',
  'mdi-handshake-outline': 'Ajuda',
}

const CATEGORIAS = [
  'Avisos', 'Caridade', 'Catequese', 'Comunidades', 'Dízimo', 'Eventos',
  'Igreja', 'Pastorais', 'Sacramentos', 'Secretaria',
]

/** A ordem importa: "comunidades" vem antes de "horarios", que aponta para ela. */
export const COLECOES = [
  colecao('noticias', 'Notícias', 'Notícia', 'newspaper', 'dia_a_dia', 1, {
    display_template: '{{titulo}}',
    archive_field: 'status',
    archive_value: 'arquivada',
    unarchive_value: 'rascunho',
  }, [
    bloco('noticia', 'Notícia', 'article', [
      linha('titulo', 'Título', { required: true }, { is_nullable: false }),
      escolha('categoria', 'Categoria', Object.fromEntries(CATEGORIAS.map((c) => [c, c])), 'Avisos'),
      linha('autor', 'Autor', { width: 'half' }, { default_value: 'Secretaria paroquial' }),
      texto('resumo', 'Resumo', {
        note: 'Uma ou duas frases, exibidas no cartão da notícia.',
        options: { softLength: 160 },
      }),
    ]),
    bloco('publicacao', 'Publicação', 'event_available', [
      escolha('status', 'Situação', { rascunho: 'Rascunho', publicada: 'Publicada', arquivada: 'Arquivada' }, 'rascunho', {
        note: 'Só "Publicada" aparece no site.',
      }),
      campo('data_publicacao', 'dateTime', 'Data e hora', {
        interface: 'datetime',
        width: 'half',
        note: 'Vazio = agora. Uma data futura agenda a notícia.',
      }),
    ]),
    bloco('capa', 'Foto de capa', 'image', [
      foto('foto', 'Foto de capa'),
      linha('foto_descricao', 'Descrição da foto', {
        note: 'Lida em voz alta para pessoas cegas. Ex.: "Fiéis na procissão".',
      }),
    ]),
    bloco('texto', 'Texto completo', 'notes', [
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
    ]),
    // Preenchido pelo sistema na primeira publicação; escondido para não quebrar links divulgados
    linha('slug', 'Endereço da página', { hidden: true, readonly: true }, { is_unique: true }),
  ]),

  colecao('celebracoes', 'Celebrações especiais', 'Celebração especial', 'event', 'dia_a_dia', 2, {
    display_template: '{{data}} · {{titulo}}',
    note: 'Natal, festa do padroeiro, tríduo... Some do site sozinha depois da data.',
  }, [
    bloco('quando', 'Celebração e horários', 'event', [
      linha('titulo', 'Nome', { required: true }, { is_nullable: false }),
      campo('data', 'date', 'Data', { interface: 'datetime', width: 'half', required: true }, { is_nullable: false }),
      horas(),
    ]),
    bloco('missas', 'Local e missas do dia', 'church', [
      linha('local', 'Local', { width: 'half', note: 'Preencha só se não for na Igreja Matriz.' }),
      chave('substitui', 'Substitui as missas normais do dia', false, {
        width: 'full',
        note: 'Ligado, o site avisa sobre a mudança junto aos horários de missa.',
      }),
    ]),
  ]),

  colecao('banners', 'Banners', 'Banner', 'view_carousel', 'dia_a_dia', 3, {
    ...ordenavel,
    display_template: '{{titulo}}',
    note: 'Destaques no topo da página inicial. Arraste para mudar a ordem.',
  }, [
    bloco('textos', 'Textos do banner', 'title', [
      linha('titulo', 'Título', { required: true, options: { trim: true, softLength: 45 } }, { is_nullable: false }),
      linha('etiqueta', 'Etiqueta', { width: 'half', note: 'Palavra curta acima do título. Ex.: Natal do Senhor.' }),
      texto('texto', 'Frase', { options: { softLength: 110 } }),
    ]),
    bloco('imagem', 'Imagem', 'image', [
      foto('foto', 'Imagem', { note: 'De preferência em pé (vertical).' }),
    ]),
    bloco('cartao', 'Cartão sobre a imagem', 'sticky_note_2', [
      escolha('cartao', 'Cartão sobre a imagem', {
        nenhum: 'Sem cartão',
        missas: 'Horários de missa (automático)',
        celebracoes: 'Celebrações especiais (automático)',
        texto: 'Texto livre',
      }, 'nenhum'),
      linha('cartao_titulo', 'Título do cartão', { width: 'half', ...somenteSe({ cartao: { _neq: 'nenhum' } }) }),
      texto('cartao_texto', 'Texto do cartão', somenteSe({ cartao: { _eq: 'texto' } })),
    ]),
    bloco('botao', 'Botão', 'ads_click', [
      linha('botao_texto', 'Texto do botão', { width: 'half' }),
      campo('botao_link', 'string', 'O botão leva para', {
        interface: 'select-dropdown',
        width: 'half',
        note: 'Escolha a página ou cole um link.',
        options: { choices: lista(PAGINAS), allowOther: true, allowNone: true },
      }),
    ]),
    bloco('exibicao', 'Exibição', 'visibility', [
      campo('ate', 'date', 'Mostrar até', { interface: 'datetime', width: 'half', note: 'Vazio = sem data para sair.' }),
    ]),
    ordem,
  ]),

  colecao('comunidades', 'Igrejas e comunidades', 'Comunidade', 'home_work', 'a_paroquia', 2, {
    ...ordenavel,
    display_template: '{{nome}}',
  }, [
    bloco('identificacao', 'Identificação', 'badge', [
      linha('nome', 'Nome', { required: true, note: 'Sem a palavra "Comunidade". Ex.: Santa Helena.' }, { is_nullable: false, is_unique: true }),
      chave('matriz', 'É a Igreja Matriz', false),
    ]),
    bloco('padroeiro', 'Padroeiro(a)', 'celebration', [
      linha('padroeiro', 'Padroeiro(a)', { width: 'half' }),
      linha('festa_padroeiro', 'Festa do padroeiro', { width: 'half', note: 'Ex.: 18 de agosto.' }),
    ]),
    bloco('endereco', 'Endereço', 'location_on', [
      linha('endereco', 'Endereço', { note: 'Na Igreja Matriz, deixe vazio: vem de "Dados da paróquia".' }),
    ]),
    bloco('sobre', 'Foto e descrição', 'image', [
      foto('foto', 'Foto'),
      texto('descricao', 'Descrição', { options: { softLength: 300 } }),
    ]),
    ordem,
  ]),

  colecao('horarios', 'Horários fixos', 'Horário', 'schedule', 'dia_a_dia', 4, {
    display_template: '{{igreja.nome}} · {{tipo}} · {{dias}} · {{horas}}',
    note: 'Missas, confissões e orações da semana. Alimenta a página inicial, os banners e as comunidades.',
  }, [
    bloco('igreja', 'O que e onde', 'church', [
      escolha('tipo', 'Tipo', { missa: 'Missa', confissao: 'Confissão', outro: 'Outro momento' }, 'missa'),
      campo('igreja', 'integer', 'Igreja', {
        interface: 'select-dropdown-m2o',
        special: ['m2o'],
        display: 'related-values',
        display_options: { template: '{{nome}}' },
        options: { template: '{{nome}}' },
        width: 'half',
        required: true,
      }),
      linha('nome', 'Nome', { note: 'Ex.: Quarta de Adoração.', ...somenteSe({ tipo: { _eq: 'outro' } }) }),
    ]),
    bloco('quando', 'Dias e horários', 'schedule', [
      campo('dias', 'json', 'Dias', {
        interface: 'select-multiple-checkbox',
        special: ['cast-json'],
        display: 'labels',
        display_options: { choices: lista(DIAS) },
        required: true,
        options: { choices: lista(DIAS), itemsShown: 7 },
      }),
      horas(),
      escolha('frequencia', 'Quando acontece', { semana: 'Toda semana', ultima: 'Só na última semana do mês' }, 'semana'),
    ]),
    bloco('observacao', 'Observação', 'info', [
      linha('observacao', 'Observação', { note: 'Preencha só se houver algo importante a avisar.' }),
    ]),
  ]),

  {
    collection: 'paroquia',
    schema: {},
    meta: {
      icon: 'badge',
      group: 'a_paroquia',
      sort: 1,
      singleton: true,
      translations: nome('Dados da paróquia'),
    },
    fields: [
      id,
      ...bloco('identificacao', 'Identificação', 'badge', [
        linha('nome', 'Nome da paróquia', { required: true }),
        linha('arquidiocese', 'Arquidiocese', { width: 'half' }),
        linha('forania', 'Forania', { width: 'half' }),
        linha('cnpj', 'CNPJ', { width: 'half' }),
      ]),
      ...bloco('contato', 'Contato da secretaria', 'call', [
        linha('telefone', 'Telefone da secretaria', { width: 'half', required: true }),
        linha('whatsapp', 'WhatsApp', { width: 'half', note: 'Com DDD. Recebe os pedidos de oração; vazio, o formulário some do site.' }),
      ]),
      ...bloco('endereco', 'Endereço', 'location_on', [
        linha('endereco', 'Endereço', { width: 'half', required: true }),
        linha('bairro', 'Bairro e cidade', { width: 'half' }),
        linha('mapa', 'Link do Google Maps'),
      ]),
      ...bloco('redes', 'Redes sociais', 'share', [
        rede('instagram', 'Link do Instagram', 'https://www.instagram.com/nomedoperfil'),
        rede('youtube', 'Link do YouTube', 'https://www.youtube.com/@nomedocanal'),
      ]),
      ...bloco('dizimo', 'Dízimo e PIX', 'volunteer_activism', [
        linha('chave_pix', 'Chave PIX', {
          width: 'half',
          note: 'CNPJ, e-mail, telefone ou chave aleatória. Aparece no site com um botão de copiar.',
        }),
        linha('pix_favorecido', 'Favorecido', { width: 'half', note: 'O nome que aparece no banco ao pagar.' }),
        foto('pix_qr', 'QR Code do PIX'),
      ]),
      ...bloco('historia', 'Foto e história', 'menu_book', [
        foto('foto', 'Foto da Igreja Matriz', { note: 'Usada no bloco e na página de História.' }),
        texto('historia', 'História', { note: 'Separe os parágrafos com uma linha em branco. Os dois primeiros aparecem na página inicial.' }),
      ]),
    ],
  },

  colecao('sacramentos', 'Sacramentos', 'Sacramento', 'water_drop', 'a_paroquia', 3, {
    ...ordenavel,
    display_template: '{{titulo}}',
  }, [
    bloco('apresentacao', 'Apresentação', 'water_drop', [
      linha('titulo', 'Nome', { required: true }, { is_nullable: false }),
      texto('resumo', 'Resumo', { required: true, options: { softLength: 140 } }),
    ]),
    bloco('solicitar', 'Como solicitar', 'checklist', [
      texto('documentos', 'Documentos necessários', { note: 'Um por linha.' }),
      texto('passos', 'Como solicitar', { note: 'Um passo por linha, na ordem.' }),
      texto('observacao', 'Observação'),
    ]),
    ordem,
  ]),

  colecao('pastorais', 'Pastorais e movimentos', 'Pastoral', 'diversity_3', 'a_paroquia', 4, {
    ...ordenavel,
    display_template: '{{nome}}',
  }, [
    bloco('apresentacao', 'Apresentação', 'diversity_3', [
      linha('nome', 'Nome', { required: true }, { is_nullable: false }),
      texto('descricao', 'Descrição', { required: true, options: { softLength: 200 } }),
    ]),
    bloco('encontros', 'Coordenação e encontros', 'groups', [
      linha('coordenacao', 'Coordenação', { width: 'half' }),
      linha('encontros', 'Encontros', { width: 'half', note: 'Ex.: sábados, às 16h.' }),
      linha('local', 'Local', { width: 'half' }),
    ]),
    bloco('imagem', 'Foto ou ícone', 'image', [
      foto('foto', 'Foto'),
      campo('icone', 'string', 'Ícone', {
        interface: 'select-dropdown',
        width: 'half',
        note: 'Aparece quando não há foto.',
        options: { choices: lista(ICONES) },
      }, { default_value: 'mdi-hands-pray' }),
    ]),
    bloco('exibicao', 'Exibição no site', 'visibility', [
      chave('visivel', 'Mostrar no site', true),
      chave('destaque', 'Destacar no topo da página', false),
    ]),
    ordem,
  ]),

  colecao('parocos', 'Párocos', 'Pároco', 'person', 'a_paroquia', 5, {
    ...ordenavel,
    display_template: '{{nome}}',
  }, [
    bloco('identificacao', 'Identificação', 'person', [
      linha('nome', 'Nome', { required: true, note: 'Com o título. Ex.: Pe. José da Silva.' }, { is_nullable: false }),
      linha('apelido', 'Também conhecido como', { width: 'half' }),
      foto('foto', 'Foto'),
    ]),
    bloco('periodo', 'Período na paróquia', 'date_range', [
      chave('atual', 'É o pároco atual', false),
      campo('ano_inicio', 'integer', 'Ano em que chegou', { width: 'half' }),
      campo('ano_fim', 'integer', 'Ano em que saiu', { width: 'half', ...somenteSe({ atual: { _neq: true } }) }),
    ]),
    bloco('sobre', 'Biografia', 'menu_book', [
      texto('biografia', 'Biografia', { note: 'Separe os parágrafos com uma linha em branco.' }),
      texto('frase', 'Frase marcante'),
    ]),
    ordem,
  ]),

  colecao('linha_do_tempo', 'Linha do tempo', 'Marco', 'timeline', 'a_paroquia', 6, {
    ...ordenavel,
    display_template: '{{ano}} · {{titulo}}',
    note: 'Marcos da história, exibidos na página História.',
  }, [
    bloco('marco', 'Marco da história', 'timeline', [
      linha('ano', 'Ano', { width: 'half' }),
      linha('titulo', 'Título', { width: 'half', required: true }, { is_nullable: false }),
      texto('descricao', 'Descrição'),
    ]),
    ordem,
  ]),

  colecao('secoes', 'Seções do site', 'Seção', 'web', 'a_paroquia', 7, {
    ...ordenavel,
    display_template: '{{nome}}',
    note: 'Título e texto de cada parte do site. Aqui também se mostra ou esconde uma seção.',
  }, [
    bloco('secao', 'Seção', 'visibility', [
      linha('nome', 'Seção', { readonly: true, width: 'half' }, { is_nullable: false }),
      chave('visivel', 'Mostrar no site', true, { note: 'Desligado, some também do menu.' }),
    ]),
    bloco('textos', 'Textos', 'notes', [
      linha('titulo', 'Título', { required: true }, { is_nullable: false }),
      texto('texto', 'Texto', { note: 'Separe os parágrafos com uma linha em branco.' }),
      texto('versiculo', 'Versículo', {
        note: 'Com a referência no fim, entre parênteses. Ex.: Deus é amor. (1Jo 4,8)',
        ...somenteSe({ chave: { _in: ['dizimo', 'historia'] } }),
      }),
    ]),
    // Liga o registro à parte certa do site; não muda
    linha('chave', 'Chave', { hidden: true, readonly: true }, { is_nullable: false, is_unique: true }),
    ordem,
  ]),
]

/** Campos que apontam para outra coleção ou para a biblioteca de arquivos. */
export const RELACOES = [
  { collection: 'horarios', field: 'igreja', related_collection: 'comunidades', schema: { on_delete: 'CASCADE' } },
  ...COLECOES.flatMap((c) =>
    c.fields
      .filter((f) => f.meta.special?.includes('file'))
      .map((f) => ({
        collection: c.collection,
        field: f.field,
        related_collection: 'directus_files',
        schema: { on_delete: 'SET NULL' },
      })),
  ),
]

/** Colunas de cada lista no painel, na ordem em que ajudam a achar o item. */
export const COLUNAS = {
  noticias: [['titulo', 420], ['categoria', 140], ['status', 130], ['data_publicacao', 200]],
  celebracoes: [['data', 170], ['titulo', 320], ['horas', 180], ['substitui', 120]],
  banners: [['titulo', 380], ['etiqueta', 220], ['ate', 170]],
  horarios: [['tipo', 140], ['igreja', 260], ['dias', 320], ['horas', 180], ['nome', 200]],
  comunidades: [['nome', 340], ['padroeiro', 240], ['endereco', 300]],
  sacramentos: [['titulo', 240], ['resumo', 480]],
  pastorais: [['nome', 340], ['encontros', 260], ['destaque', 120], ['visivel', 120]],
  parocos: [['nome', 360], ['atual', 120], ['ano_inicio', 120], ['ano_fim', 120]],
  secoes: [['nome', 220], ['titulo', 340], ['visivel', 140]],
  linha_do_tempo: [['ano', 120], ['titulo', 380], ['descricao', 400]],
}
/** Ordem inicial das listas que não são arrastáveis. */
export const ORDEM_LISTA = { noticias: ['-data_publicacao'], celebracoes: ['data'], horarios: ['igreja', 'tipo'] }
