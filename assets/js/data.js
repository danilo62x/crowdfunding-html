/* ===== Dados de demonstração da Vaquinha — porta o React src/data/mock.ts =====
   Regra de ouro: **nada de arrecadado, nº de apoiadores ou % da meta gravado na
   campanha**. Tudo isso é derivado dos apoios confirmados em query.js.

   As datas são relativas a hoje, para que prazo, "em alta" e "dias restantes"
   continuem fazendo sentido em qualquer momento da demonstração. O PRNG é o
   mesmo `mulberry32` do React, com as mesmas sementes — os dados batem 1:1.

   Imagens: helper por semente (IMG + imgHash + imgCategory + unsplash).
   Nunca use picsum.photos. */
(function (global) {
  // ---------------------------------------------------------------------------
  // Imagens — conjuntos Unsplash curados (IDs já verificados no monorepo).
  // Nunca use picsum.photos: a URL é determinística por semente.
  // ---------------------------------------------------------------------------

  const IMG = {
    work: [
      '1497366216548-37526070297c',
      '1497366811353-6870744d04b2',
      '1542744173-8e7e53415bb0',
      '1568992687947-868a62a9f521',
      '1521737711867-e3b97375f902',
      '1504384308090-c894fdcc538d',
      '1560264280-88b68371db39',
      '1486312338219-ce68d2c6f44d',
      '1521791136064-7986c2920216',
      '1560472354-b33ff0c44a43',
      '1516321318423-f06f85e504b3',
      '1600880292203-757bb62b4baf',
    ],
    city: ['1477959858617-67f85cf4f1df', '1496568816309-51d7c20e3b21', '1480714378408-67cf0d13bc1b'],
    people: [
      '1500648767791-00dcc994a43e',
      '1494790108377-be9c29b29330',
      '1507003211169-0a1dd7228f2d',
      '1438761681033-6461ffad8d80',
      '1633332755192-727a05c4013d',
      '1573496359142-b8d87734a5a2',
    ],
  }

  function imgHash(s) {
    let h = 0
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
    return h
  }

  function imgCategory(seed) {
    const s = seed.toLowerCase()
    if (/apoiador|avatar|backer|criador|creator|people|person|perfil|profile|team|user/.test(s)) return 'people'
    if (/bairro|cidade|city|comunidade|hero|local|praca|quadra|rua|sede|vila/.test(s)) return 'city'
    return 'work'
  }

  function unsplash(id, w, h) {
    return `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&q=70&auto=format`
  }

  /** URL determinística por semente — capas de campanha e imagens da história. */
  function cfImage(seed, w, h) {
    if (w === undefined) w = 960
    if (h === undefined) h = 640
    const ids = IMG[imgCategory(seed)]
    return unsplash(ids[imgHash('cf-' + seed) % ids.length], w, h)
  }

  const av = (seed) => unsplash(IMG.people[imgHash('cf-av-' + seed) % IMG.people.length], 160, 160)

  // ---------------------------------------------------------------------------
  // Datas — sempre relativas a hoje, para que prazo, "em alta" e "dias
  // restantes" continuem fazendo sentido em qualquer momento da demonstração.
  // ---------------------------------------------------------------------------

  function daysAgo(days, hour) {
    if (hour === undefined) hour = 10
    const d = new Date()
    d.setHours(hour, 0, 0, 0)
    d.setTime(d.getTime() - days * 86400000)
    return d.toISOString()
  }

  function daysAhead(days, hour) {
    if (hour === undefined) hour = 23
    return daysAgo(-days, hour)
  }

  /** Marco no passado contado em horas — usado no prazo que acabou de vencer. */
  function hoursAgo(hours) {
    return new Date(Date.now() - hours * 3600000).toISOString()
  }

  /** PRNG determinístico — os dados são sempre os mesmos entre recarregamentos. */
  function mulberry32(seed) {
    let a = seed >>> 0
    return () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = Math.imul(a ^ (a >>> 15), 1 | a)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
  }

  // ---------------------------------------------------------------------------
  // Categorias
  // ---------------------------------------------------------------------------

  const CATEGORIES = [
    { id: 1, slug: 'comunidade', name: 'Comunidade', icon: 'users', color: '#12b76a' },
    { id: 2, slug: 'cultura', name: 'Cultura', icon: 'sparkles', color: '#f79009' },
    { id: 3, slug: 'educacao', name: 'Educação', icon: 'book', color: '#0ba5ec' },
    { id: 4, slug: 'tecnologia', name: 'Tecnologia', icon: 'rocket', color: '#465fff' },
    { id: 5, slug: 'saude', name: 'Saúde', icon: 'heart', color: '#f04438' },
    { id: 6, slug: 'meio-ambiente', name: 'Meio ambiente', icon: 'leaf', color: '#039855' },
  ]

  // ---------------------------------------------------------------------------
  // Criadores — o criador 1 é a conta de demonstração (criador@vaquinha.com).
  // ---------------------------------------------------------------------------

  const DEMO_CREATOR_ID = 1

  const CREATORS = [
    {
      id: 1,
      name: 'Bruna Tavares',
      bio: 'Arquiteta e organizadora do Coletivo Semente. Tira projeto de bairro do papel desde 2016 — já foram seis vaquinhas, todas prestadas conta em público.',
      avatar: av('bruna-tavares'),
      city: 'São Paulo, SP',
      campaignCount: 6,
    },
    {
      id: 2,
      name: 'Rafael Nunes',
      bio: 'Engenheiro mecânico. Projeta bicicletas em oficina própria e publica todos os desenhos em licença aberta.',
      avatar: av('rafael-nunes'),
      city: 'Curitiba, PR',
      campaignCount: 2,
    },
    {
      id: 3,
      name: 'Lívia Domingues',
      bio: 'Produtora cultural. Cuida da memória dos cinemas de rua do Recife há dez anos.',
      avatar: av('livia-domingues'),
      city: 'Recife, PE',
      campaignCount: 3,
    },
  ]

  // ---------------------------------------------------------------------------
  // Apoiadores
  // ---------------------------------------------------------------------------

  const BACKER_NAMES = [
    'Ana Cardoso',
    'Bruno Vasques',
    'Camila Rezende',
    'Diego Portela',
    'Eduarda Lins',
    'Felipe Aragão',
    'Gabriela Matos',
    'Henrique Bastos',
    'Isabela Coutinho',
    'João Vitor Peixoto',
    'Karina Belmonte',
    'Lucas Andrade',
    'Mariana Quintela',
    'Nathan Vilela',
    'Olívia Sarmento',
    'Pedro Henrique Rocha',
    'Queila Moraes',
    'Rodrigo Salles',
    'Sabrina Teixeira',
    'Thiago Barreto',
    'Ursula Kimura',
    'Vinícius Prado',
    'Wanessa Duarte',
    'Xavier Monteiro',
    'Yara Nogueira',
    'Zeca Fontoura',
    'Alice Bandeira',
    'Bento Carvalho',
    'Clara Villaça',
    'Danilo Esteves',
    'Elisa Marchetti',
    'Fábio Tourinho',
    'Giovana Setúbal',
    'Hugo Mesquita',
    'Iara Bonfim',
    'Juliano Requião',
    'Lorena Pacheco',
    'Murilo Cavalcanti',
    'Nina Toledo',
    'Otávio Lacerda',
  ]

  function slugifyName(name) {
    return name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.|\.$/g, '')
  }

  const BACKERS = BACKER_NAMES.map((name, i) => ({
    id: i + 1,
    name,
    avatar: av(`apoiador-${i}`),
    email: `${slugifyName(name)}@exemplo.com.br`,
    since: daysAgo(40 + ((i * 17) % 700)),
    pledgeCount: 1 + ((i * 5) % 7),
  }))

  // ---------------------------------------------------------------------------
  // Sementes das campanhas
  // ---------------------------------------------------------------------------

  const SEEDS = [
    {
      slug: 'horta-comunitaria-do-vila-mar',
      title: 'Horta comunitária do Vila Mar',
      tagline: 'Um terreno abandonado vira a primeira horta do bairro, cuidada por quem mora nele.',
      coverSeed: 'horta-mutirao',
      categoryId: 1,
      creatorId: 1,
      model: 'tudo-ou-nada',
      status: 'no-ar',
      launchedDaysAgo: 26,
      deadlineInDays: 13,
      ratio: 0.64,
      pledges: 42,
      heat: 1.15,
      goalOverride: 7000,
      blocks: [
        {
          type: 'paragraph',
          text: 'O Vila Mar tem quatro mil moradores, duas linhas de ônibus e nenhum lugar para comprar verdura fresca sem pegar condução. O terreno da esquina da Rua Guaporé está fechado há onze anos e virou depósito de entulho. A prefeitura autorizou o uso por comodato de cinco anos; falta o dinheiro para limpar, cercar e plantar.',
        },
        { type: 'image', seed: 'horta-canteiros', caption: 'O terreno da Rua Guaporé em março, antes do primeiro mutirão de limpeza.' },
        { type: 'heading', text: 'O que já está de pé' },
        {
          type: 'paragraph',
          text: 'Nos últimos oito meses fizemos quatro mutirões de fim de semana, só com enxada emprestada. Retiramos catorze caçambas de entulho, mapeamos o solo com o pessoal da agronomia da universidade e desenhamos o traçado dos canteiros com quem mora em volta. Trinta e duas famílias já assinaram a lista de cuidadores.',
        },
        {
          type: 'list',
          items: [
            'Comodato de cinco anos assinado com a subprefeitura',
            'Laudo de solo feito pela UFABC, sem contaminação',
            'Projeto de canteiros e cisterna desenhado e orçado',
            '32 famílias na escala de rega e colheita',
          ],
        },
        { type: 'heading', text: 'Para onde vai o dinheiro' },
        {
          type: 'list',
          items: [
            'R$ 2.350 — cercamento, portão e placa de identificação',
            'R$ 1.700 — terra vegetal, adubo e as primeiras mudas',
            'R$ 1.400 — cisterna de 5.000 litros e sistema de rega por gotejamento',
            'R$ 950 — ferramentas, casinha de guarda e mesa de trabalho',
            'R$ 600 — taxas da plataforma, frete e envio das recompensas',
          ],
        },
        {
          type: 'quote',
          text: 'Aqui só cresce mato e mosquito. Se crescer alface, eu venho todo dia.',
        },
        {
          type: 'paragraph',
          text: 'A colheita não é vendida: metade vai para quem cuida, metade para o CRAS do bairro. A escala é pública e afixada no portão. Se a meta não for batida, nada é cobrado — é assim que funciona o tudo-ou-nada.',
        },
        { type: 'video', seed: 'horta-video', caption: 'Vídeo de dois minutos com os moradores explicando o projeto (legendado).' },
      ],
      rewards: [
        {
          title: 'Nome no portão',
          description: 'Seu nome pintado à mão na placa de quem construiu a horta, mais o relatório mensal por e-mail.',
          minAmount: 25,
          items: ['Nome na placa da horta', 'Relatório mensal por e-mail'],
          physical: false,
          deliveryIn: 120,
          stock: 'ilimitado',
        },
        {
          title: 'Kit de sementes crioulas',
          description: 'Seis envelopes de sementes crioulas guardadas por famílias do bairro, com folheto de plantio.',
          minAmount: 60,
          items: ['6 envelopes de sementes crioulas', 'Folheto de plantio ilustrado', 'Nome na placa da horta'],
          physical: true,
          deliveryIn: 100,
          stock: 40,
        },
        {
          title: 'Ecobag da horta',
          description: 'Sacola de algodão cru serigrafada com o desenho dos canteiros, feita pela costureira da Rua Guaporé.',
          minAmount: 120,
          items: ['Ecobag serigrafada', 'Kit de sementes crioulas', 'Nome na placa da horta'],
          physical: true,
          deliveryIn: 110,
          stock: 'esgotado',
        },
        {
          title: 'Canteiro apadrinhado',
          description: 'Um canteiro leva o seu nome por um ano e você recebe a foto de cada colheita dele.',
          minAmount: 300,
          items: ['Canteiro com o seu nome por 12 meses', 'Fotos de cada colheita', 'Ecobag serigrafada', 'Kit de sementes'],
          physical: true,
          deliveryIn: 130,
          stock: 12,
        },
        {
          title: 'Mutirão com café da manhã',
          description: 'Você e mais três pessoas participam do mutirão de plantio e ficam para o café da manhã coletivo.',
          minAmount: 700,
          items: ['4 vagas no mutirão de plantio', 'Café da manhã coletivo', 'Canteiro apadrinhado', 'Ecobag serigrafada'],
          physical: true,
          deliveryIn: 90,
          stock: 8,
        },
      ],
    },
    {
      slug: 'documentario-vozes-do-cerrado',
      title: 'Vozes do Cerrado — documentário',
      tagline: 'Cinco famílias geraizeiras, quatro estados e uma savana que sumiu do mapa da imprensa.',
      coverSeed: 'cerrado-documentario',
      categoryId: 2,
      creatorId: 1,
      model: 'flexivel',
      status: 'no-ar',
      launchedDaysAgo: 61,
      // Prazo vencido há poucas horas: a campanha aparece encerrada sem recarregar.
      deadlineInDays: -1,
      deadlineHoursAgo: 14,
      ratio: 0.58,
      pledges: 33,
      heat: 0.8,
      goalOverride: 15500,
      blocks: [
        {
          type: 'paragraph',
          text: 'O Cerrado perdeu quase um terço da sua cobertura original e continua sendo tratado como paisagem de fundo. Este documentário acompanha cinco famílias geraizeiras em Minas Gerais, Bahia, Tocantins e Goiás durante um ciclo inteiro de chuva e seca.',
        },
        { type: 'heading', text: 'Onde estamos' },
        {
          type: 'paragraph',
          text: 'Já filmamos 47 horas de material em três das cinco comunidades, com equipe de quatro pessoas e equipamento emprestado. O que falta é a última viagem, a finalização de som e a legendagem em inglês e espanhol para os festivais.',
        },
        { type: 'image', seed: 'cerrado-filmagem', caption: 'Diária de filmagem na comunidade de Vão de Almas, em setembro.' },
        { type: 'heading', text: 'Modelo flexível, e por quê' },
        {
          type: 'paragraph',
          text: 'Escolhemos o modelo flexível porque cada real já muda o corte: com metade do valor a gente entrega o filme sem legendagem e sem trilha original; com o valor inteiro, entrega completo e com cópia acessível em audiodescrição. Nada do que for arrecadado volta para quem apoiou — o filme sai de qualquer jeito.',
        },
        {
          type: 'list',
          items: [
            'R$ 6.100 — última viagem de captação (4 pessoas, 12 diárias)',
            'R$ 3.700 — montagem e finalização de imagem',
            'R$ 2.400 — trilha original composta por músicos das próprias comunidades',
            'R$ 2.100 — mixagem, legendagem e audiodescrição',
            'R$ 1.200 — taxas, contabilidade e envio das recompensas',
          ],
        },
        {
          type: 'quote',
          text: 'Documentário do Cerrado sempre termina em gráfico de desmatamento. Eu queria que terminasse em gente.',
        },
        {
          type: 'paragraph',
          text: 'A previsão é de corte final em oito meses, estreia em festival e depois liberação gratuita em plataforma aberta para escolas públicas.',
        },
      ],
      rewards: [
        {
          title: 'Link da pré-estreia',
          description: 'Acesso à sessão online da pré-estreia, uma semana antes de qualquer festival, com bate-papo ao vivo.',
          minAmount: 40,
          items: ['Link da pré-estreia online', 'Bate-papo ao vivo com a direção'],
          physical: false,
          deliveryIn: 260,
          stock: 'ilimitado',
        },
        {
          title: 'Nome nos créditos',
          description: 'Seu nome na cartela de apoio coletivo dos créditos finais, mais o link da pré-estreia.',
          minAmount: 90,
          items: ['Nome nos créditos finais', 'Link da pré-estreia online'],
          physical: false,
          deliveryIn: 260,
          stock: 'ilimitado',
        },
        {
          title: 'Caderno de campo',
          description: 'Reprodução impressa do caderno de campo da direção, com fotos e anotações das quatro viagens.',
          minAmount: 180,
          items: ['Caderno de campo impresso (96 páginas)', 'Nome nos créditos finais', 'Link da pré-estreia'],
          physical: true,
          deliveryIn: 300,
          stock: 60,
        },
        {
          title: 'Trilha em vinil',
          description: 'A trilha original prensada em vinil de 12 polegadas, com encarte e ficha das gravações de campo.',
          minAmount: 420,
          items: ['Vinil da trilha original', 'Caderno de campo impresso', 'Nome nos créditos finais'],
          physical: true,
          deliveryIn: 330,
          stock: 'esgotado',
        },
        {
          title: 'Sessão para a sua escola',
          description: 'Uma exibição com debate na escola, coletivo ou biblioteca que você indicar, em qualquer capital do país.',
          minAmount: 1500,
          items: ['Exibição com debate no local indicado', 'Vinil da trilha original', 'Caderno de campo impresso'],
          physical: true,
          deliveryIn: 360,
          stock: 6,
        },
      ],
    },
    {
      slug: 'oficina-de-robotica-nas-escolas',
      title: 'Oficina de robótica nas escolas públicas',
      tagline: 'Doze kits itinerantes para nove escolas da rede municipal, com formação para os professores.',
      coverSeed: 'robotica-oficina',
      categoryId: 3,
      creatorId: 1,
      model: 'tudo-ou-nada',
      status: 'no-ar',
      launchedDaysAgo: 31,
      deadlineInDays: 4,
      ratio: 0.88,
      pledges: 29,
      heat: 1.9,
      goalOverride: 4000,
      blocks: [
        {
          type: 'paragraph',
          text: 'A rede municipal tem nove escolas de ensino fundamental II e nenhum laboratório de tecnologia. Nossa proposta é simples: em vez de montar um laboratório em uma escola só, montar doze kits que circulam entre as nove, quinze dias em cada uma, com um professor formado em cada unidade.',
        },
        { type: 'heading', text: 'O kit' },
        {
          type: 'list',
          items: [
            'Placa microcontroladora com sensores de luz, som, distância e temperatura',
            'Kit de motores, rodas e estrutura reutilizável',
            'Caderno de 14 aulas testado em duas turmas piloto',
            'Maleta rígida para o transporte entre escolas',
          ],
        },
        { type: 'image', seed: 'robotica-alunos', caption: 'Turma piloto da EMEF Jardim Ipê montando o primeiro carrinho seguidor de linha.' },
        { type: 'heading', text: 'A formação' },
        {
          type: 'paragraph',
          text: 'Nenhum kit resolve nada sozinho. Por isso quase um quarto do orçamento vai para 40 horas de formação com os nove professores, pagas como hora-atividade, e para o acompanhamento durante o primeiro semestre de uso. O resto se divide em R$ 2.640 de kits (doze a R$ 220), R$ 300 de maletas e R$ 160 de taxas.',
        },
        {
          type: 'quote',
          text: 'Já recebi caixa de robótica lacrada duas vezes. As duas voltaram lacradas para a secretaria.',
        },
        {
          type: 'paragraph',
          text: 'Faltam poucos dias e pouco mais de dez por cento da meta. Como é tudo-ou-nada, se não chegarmos lá nenhum apoio é cobrado e os kits não são comprados.',
        },
      ],
      rewards: [
        {
          title: 'Carta da turma',
          description: 'Uma carta escrita à mão pelos alunos da turma que receber o kit, digitalizada e enviada por e-mail.',
          minAmount: 30,
          items: ['Carta digitalizada da turma', 'Relatório de uso ao fim do semestre'],
          physical: false,
          deliveryIn: 180,
          stock: 'ilimitado',
        },
        {
          title: 'Caderno de aulas',
          description: 'As 14 aulas do curso impressas em caderno espiral — dá para usar em qualquer escola.',
          minAmount: 80,
          items: ['Caderno de 14 aulas impresso', 'Carta digitalizada da turma'],
          physical: true,
          deliveryIn: 150,
          stock: 'esgotado',
        },
        {
          title: 'Camiseta da oficina',
          description: 'Camiseta com a estampa desenhada pelos alunos da turma piloto, malha 100% algodão.',
          minAmount: 150,
          items: ['Camiseta com estampa dos alunos', 'Caderno de 14 aulas impresso', 'Carta da turma'],
          physical: true,
          deliveryIn: 160,
          stock: 25,
        },
        {
          title: 'Apadrinhe um kit',
          description: 'Um dos doze kits leva uma etiqueta com o seu nome e você recebe o diário de bordo dele durante um ano.',
          minAmount: 600,
          items: ['Kit com etiqueta em seu nome', 'Diário de bordo do kit por 12 meses', 'Camiseta da oficina'],
          physical: true,
          deliveryIn: 170,
          stock: 12,
        },
        {
          title: 'Oficina na sua empresa',
          description: 'Levamos uma oficina de duas horas para a sua equipe, com os mesmos kits e os professores formados.',
          minAmount: 2500,
          items: ['Oficina de 2h no seu escritório', 'Apadrinhamento de um kit', '10 camisetas da oficina'],
          physical: false,
          deliveryIn: 200,
          stock: 4,
        },
      ],
    },
    {
      slug: 'bike-eletrica-modular-aro-26',
      title: 'Bike elétrica modular aro 26',
      tagline: 'Um quadro, três configurações e todos os desenhos em licença aberta. Montada em Curitiba.',
      coverSeed: 'bike-eletrica',
      categoryId: 4,
      creatorId: 2,
      model: 'tudo-ou-nada',
      status: 'no-ar',
      launchedDaysAgo: 21,
      deadlineInDays: 9,
      ratio: 1.18,
      pledges: 31,
      heat: 1.55,
      goalOverride: 48000,
      blocks: [
        {
          type: 'paragraph',
          text: 'A maioria das bicicletas elétricas do mercado é uma caixa preta: bateria selada, controlador travado por software e assistência técnica só na capital. Passei três anos desenhando o oposto disso — um quadro em que bateria, motor e controlador saem com chave allen, e cujos desenhos ficam publicados em licença aberta no dia da entrega.',
        },
        { type: 'image', seed: 'bike-oficina', caption: 'Terceiro protótipo, já com o suporte de bateria definitivo, na oficina em Curitiba.' },
        { type: 'heading', text: 'Três configurações, um quadro' },
        {
          type: 'list',
          items: [
            'Urbana — motor de 350 W, bateria de 10,4 Ah, autonomia de 55 km',
            'Carga — mesmo quadro com bagageiro reforçado para 40 kg',
            'Trilha leve — suspensão dianteira e relação mais curta',
          ],
        },
        { type: 'heading', text: 'Por que confiar no prazo' },
        {
          type: 'paragraph',
          text: 'O terceiro protótipo já rodou 2.400 km. O quadro é soldado por uma metalúrgica em São José dos Pinhais que fabrica para duas montadoras — o pedido mínimo dela é de 80 unidades, e é exatamente por isso que a meta é o que é. Motor, controlador e células de bateria já estão cotados e com lote reservado.',
        },
        {
          type: 'quote',
          text: 'Não quero uma bike que dure cinco anos. Quero uma que qualquer mecânico de bairro consiga consertar em vinte.',
        },
        {
          type: 'paragraph',
          text: 'A meta já foi batida e a campanha segue no ar até o fim do prazo: tudo o que passar disso vira estoque de peças de reposição, que é o que garante conserto barato daqui a dez anos.',
        },
        { type: 'video', seed: 'bike-video', caption: 'Volta de quatro minutos pelo centro de Curitiba com o terceiro protótipo.' },
      ],
      rewards: [
        {
          title: 'Pacote de desenhos',
          description: 'Todos os arquivos de fabricação do quadro em licença aberta, liberados no dia da primeira entrega.',
          minAmount: 50,
          items: ['Arquivos CAD do quadro', 'Lista de materiais e fornecedores'],
          physical: false,
          deliveryIn: 210,
          stock: 'ilimitado',
        },
        {
          title: 'Kit de ferramentas',
          description: 'O jogo de chaves que abre a bike inteira, em estojo de lona, com o manual de manutenção impresso.',
          minAmount: 260,
          items: ['Jogo de chaves em estojo', 'Manual de manutenção impresso', 'Pacote de desenhos'],
          physical: true,
          deliveryIn: 200,
          stock: 'esgotado',
        },
        {
          title: 'Bike urbana — lote 1',
          description: 'A configuração urbana completa, montada e testada, com frete incluso para todo o país.',
          minAmount: 6200,
          items: ['Bike urbana montada', 'Bateria de 10,4 Ah', 'Kit de ferramentas', 'Frete incluso'],
          physical: true,
          deliveryIn: 230,
          stock: 'esgotado',
        },
        {
          title: 'Bike carga — lote 1',
          description: 'A configuração de carga, com bagageiro reforçado para 40 kg e freio a disco hidráulico.',
          minAmount: 7400,
          items: ['Bike carga montada', 'Bagageiro reforçado', 'Kit de ferramentas', 'Frete incluso'],
          physical: true,
          deliveryIn: 250,
          stock: 18,
        },
        {
          title: 'Duas bikes + oficina',
          description: 'Duas bikes na configuração que você escolher e um dia de oficina de manutenção para até dez pessoas.',
          minAmount: 14500,
          items: ['2 bikes à escolha', 'Oficina de manutenção para 10 pessoas', '2 kits de ferramentas'],
          physical: true,
          deliveryIn: 260,
          stock: 5,
        },
      ],
    },
    {
      slug: 'mutirao-de-oculos-para-todos',
      title: 'Mutirão de óculos para todos',
      tagline: 'Consulta e óculos de grau de graça para quem está há dois anos na fila do SUS em três municípios.',
      coverSeed: 'mutirao-oculos',
      categoryId: 5,
      creatorId: 1,
      model: 'tudo-ou-nada',
      status: 'encerrada',
      launchedDaysAgo: 168,
      deadlineInDays: -108,
      ratio: 1.17,
      pledges: 26,
      heat: 1.2,
      goalOverride: 8000,
      blocks: [
        {
          type: 'paragraph',
          text: 'Três municípios do norte do estado dividem um único oftalmologista pelo SUS. A fila para consulta passava de dois anos, e a fila para receber a armação, de três. Montamos um mutirão itinerante com quatro optometristas voluntárias e um laboratório parceiro que produziu as lentes a preço de custo.',
        },
        { type: 'image', seed: 'mutirao-atendimento', caption: 'Primeiro fim de semana de atendimento, no ginásio da escola estadual de Riacho Fundo.' },
        { type: 'heading', text: 'O que foi feito' },
        {
          type: 'list',
          items: ['214 consultas realizadas em 6 fins de semana', '168 óculos entregues', '11 casos encaminhados para cirurgia', '3 municípios atendidos'],
        },
        { type: 'heading', text: 'Prestação de contas' },
        {
          type: 'paragraph',
          text: 'Toda nota fiscal está publicada na aba de prestação de contas desta campanha. O que entrou acima da meta virou 18 óculos a mais do que os 150 prometidos.',
        },
        {
          type: 'quote',
          text: 'Minha mãe leu o rótulo do remédio sozinha pela primeira vez em seis anos.',
        },
        {
          type: 'paragraph',
          text: 'Obrigada a quem apoiou. A próxima rodada, em outros sete municípios, começa a ser organizada no primeiro semestre.',
        },
      ],
      rewards: [
        {
          title: 'Relatório do mutirão',
          description: 'O relatório completo em PDF, com números por município e todas as notas fiscais anexadas.',
          minAmount: 35,
          items: ['Relatório em PDF com notas fiscais'],
          physical: false,
          deliveryIn: -70,
          stock: 'ilimitado',
        },
        {
          title: 'Um par de óculos doado',
          description: 'O seu apoio cobre exatamente um par de óculos, e você recebe a ficha (anonimizada) de quem recebeu.',
          minAmount: 110,
          items: ['Ficha anonimizada de quem recebeu', 'Relatório em PDF'],
          physical: false,
          deliveryIn: -70,
          stock: 'ilimitado',
        },
        {
          title: 'Estojo bordado',
          description: 'Estojo de óculos bordado pelo grupo de artesãs de Riacho Fundo, que também produziu os 170 estojos entregues.',
          minAmount: 190,
          items: ['Estojo bordado à mão', 'Um par de óculos doado', 'Relatório em PDF'],
          physical: true,
          deliveryIn: -60,
          stock: 'esgotado',
        },
        {
          title: 'Dia de mutirão',
          description: 'Seu apoio banca um dia inteiro de atendimento, com o seu nome (ou o de quem você indicar) na ficha do dia.',
          minAmount: 900,
          items: ['Um dia de mutirão em seu nome', 'Estojo bordado à mão', 'Relatório em PDF'],
          physical: true,
          deliveryIn: -60,
          stock: 14,
        },
        {
          title: 'Município inteiro',
          description: 'Financia a rodada completa em um dos três municípios, com placa de agradecimento na unidade de saúde.',
          minAmount: 4200,
          items: ['Rodada completa em um município', 'Placa na unidade de saúde', 'Estojo bordado'],
          physical: true,
          deliveryIn: -60,
          stock: 6,
        },
      ],
    },
    {
      slug: 'restauro-do-cine-avenida',
      title: 'Restauro do Cine Avenida',
      tagline: 'O último cinema de rua do bairro fechou em 2019. O projetor de 35 mm ainda está lá dentro.',
      coverSeed: 'cine-avenida-cidade',
      categoryId: 2,
      creatorId: 3,
      model: 'tudo-ou-nada',
      status: 'encerrada',
      launchedDaysAgo: 220,
      deadlineInDays: -160,
      ratio: 0.43,
      pledges: 19,
      heat: 0.7,
      goalOverride: 16000,
      blocks: [
        {
          type: 'paragraph',
          text: 'O Cine Avenida abriu em 1954 com 620 poltronas e fechou em 2019 com 180 em condição de uso. O prédio é tombado, o projetor Century de 35 mm continua no lugar e o telhado tem três pontos de infiltração que pioram a cada chuva.',
        },
        { type: 'image', seed: 'cine-avenida-sala', caption: 'A sala principal em julho, com a lona provisória sobre a plateia.' },
        {
          type: 'paragraph',
          text: 'A meta cobria a primeira etapa do restauro: conserto do telhado e revisão da rede elétrica da plateia. Não chegamos lá — encerramos em pouco mais de 40% do necessário e, no modelo tudo-ou-nada, nada foi cobrado de quem apoiou. Estamos remontando o orçamento em etapas ainda menores para uma segunda tentativa.',
        },
      ],
      rewards: [
        {
          title: 'Ingresso da reabertura',
          description: 'Um ingresso para a sessão de reabertura, com o mesmo layout do bilhete de 1954.',
          minAmount: 45,
          items: ['Ingresso da sessão de reabertura'],
          physical: true,
          deliveryIn: -120,
          stock: 'ilimitado',
        },
        {
          title: 'Cartaz litografado',
          description: 'Reprodução em litografia do cartaz da sessão inaugural de 1954, numerada e assinada.',
          minAmount: 120,
          items: ['Cartaz litografado numerado', 'Ingresso da reabertura'],
          physical: true,
          deliveryIn: -110,
          stock: 80,
        },
        {
          title: 'Poltrona com placa',
          description: 'Uma das poltronas restauradas leva uma plaqueta de latão com o nome que você escolher.',
          minAmount: 550,
          items: ['Plaqueta de latão na poltrona', 'Cartaz litografado', 'Ingresso da reabertura'],
          physical: false,
          deliveryIn: -100,
          stock: 'esgotado',
        },
        {
          title: 'Sessão privada',
          description: 'Uma sessão fechada na sala restaurada, com o filme de 35 mm que você escolher do acervo.',
          minAmount: 2200,
          items: ['Sessão privada em 35 mm', 'Poltrona com placa', 'Cartaz litografado'],
          physical: false,
          deliveryIn: -90,
          stock: 8,
        },
        {
          title: 'Patrocínio do projetor',
          description: 'Banca a revisão completa do projetor Century, com seu nome na placa da cabine de projeção.',
          minAmount: 9000,
          items: ['Revisão completa do projetor', 'Nome na placa da cabine', 'Sessão privada em 35 mm'],
          physical: false,
          deliveryIn: -90,
          stock: 3,
        },
      ],
    },
    {
      slug: 'trilha-ecologica-da-serra-azul',
      title: 'Trilha ecológica da Serra Azul',
      tagline: 'Dezoito quilômetros de trilha sinalizada, com quatro mirantes e guia de fauna feito por moradores.',
      coverSeed: 'serra-azul-trilha',
      categoryId: 6,
      creatorId: 1,
      model: 'tudo-ou-nada',
      status: 'rascunho',
      launchedDaysAgo: 0,
      deadlineInDays: 60,
      ratio: 0,
      pledges: 0,
      heat: 1,
      goalOverride: 12000,
      blocks: [
        {
          type: 'paragraph',
          text: 'Rascunho — falta escrever a parte do orçamento e trocar as fotos por imagens da última expedição.',
        },
        {
          type: 'list',
          items: ['Sinalização dos 18 km', 'Quatro mirantes com deck de madeira', 'Guia de fauna impresso'],
        },
      ],
      rewards: [
        {
          title: 'Guia de fauna digital',
          description: 'O guia ilustrado em PDF, com as 84 espécies registradas na serra.',
          minAmount: 30,
          items: ['Guia de fauna em PDF'],
          physical: false,
          deliveryIn: 200,
          stock: 'ilimitado',
        },
        {
          title: 'Guia de fauna impresso',
          description: 'O mesmo guia em papel, capa dura, 120 páginas.',
          minAmount: 90,
          items: ['Guia de fauna impresso', 'Guia em PDF'],
          physical: true,
          deliveryIn: 220,
          stock: 200,
        },
        {
          title: 'Nome no mirante',
          description: 'Seu nome gravado na placa de um dos quatro mirantes.',
          minAmount: 250,
          items: ['Nome na placa do mirante', 'Guia de fauna impresso'],
          physical: false,
          deliveryIn: 240,
          stock: 100,
        },
        {
          title: 'Travessia guiada',
          description: 'Dois dias de travessia guiada com os monitores da comunidade, alimentação inclusa.',
          minAmount: 800,
          items: ['Travessia de 2 dias com guia', 'Alimentação inclusa', 'Guia de fauna impresso'],
          physical: false,
          deliveryIn: 260,
          stock: 20,
        },
        {
          title: 'Mirante patrocinado',
          description: 'Um dos mirantes leva a placa da sua empresa ou coletivo por cinco anos.',
          minAmount: 5000,
          items: ['Placa no mirante por 5 anos', '4 travessias guiadas'],
          physical: false,
          deliveryIn: 280,
          stock: 4,
        },
      ],
    },
    {
      slug: 'app-de-libras-para-hospitais',
      title: 'App de Libras para hospitais',
      tagline: 'Tradução de Libras em tempo real na triagem de emergência, funcionando sem internet.',
      coverSeed: 'libras-hospital',
      categoryId: 5,
      creatorId: 1,
      model: 'flexivel',
      status: 'analise',
      launchedDaysAgo: 0,
      deadlineInDays: 45,
      ratio: 0,
      pledges: 0,
      heat: 1,
      goalOverride: 26000,
      blocks: [
        {
          type: 'paragraph',
          text: 'Uma pessoa surda que chega sozinha a um pronto-socorro depende de papel e caneta para explicar uma dor. O aplicativo roda no tablet da triagem, sem depender de internet, e traduz as 240 perguntas do protocolo de Manchester para Libras — com avatar sinalizando e leitura de resposta por seleção.',
        },
        { type: 'heading', text: 'O que já existe' },
        {
          type: 'list',
          items: [
            'Protótipo validado com 22 pessoas surdas em dois hospitais',
            'Glossário de 240 termos revisado por intérpretes certificados',
            'Parecer favorável do comitê de ética da universidade parceira',
          ],
        },
        {
          type: 'paragraph',
          text: 'Campanha em análise pela equipe da Vaquinha. Assim que for aprovada, o prazo de 45 dias começa a contar.',
        },
      ],
      rewards: [
        {
          title: 'Acesso antecipado',
          description: 'Você testa a versão beta e entra no grupo que decide as próximas 60 perguntas do glossário.',
          minAmount: 45,
          items: ['Versão beta do aplicativo', 'Grupo de decisão do glossário'],
          physical: false,
          deliveryIn: 150,
          stock: 'ilimitado',
        },
        {
          title: 'Nome no aplicativo',
          description: 'Seu nome na tela de apoiadores do aplicativo, que fica disponível em todos os tablets instalados.',
          minAmount: 100,
          items: ['Nome na tela de apoiadores', 'Acesso antecipado'],
          physical: false,
          deliveryIn: 160,
          stock: 'ilimitado',
        },
        {
          title: 'Curso de Libras básico',
          description: 'Doze horas de curso online de Libras com as intérpretes que revisaram o glossário.',
          minAmount: 320,
          items: ['Curso online de 12 horas', 'Nome na tela de apoiadores'],
          physical: false,
          deliveryIn: 170,
          stock: 120,
        },
        {
          title: 'Um tablet instalado',
          description: 'Financia um tablet completo instalado na triagem de um hospital público à sua escolha.',
          minAmount: 2800,
          items: ['Tablet instalado em hospital público', 'Relatório de uso semestral', 'Curso online de 12 horas'],
          physical: true,
          deliveryIn: 190,
          stock: 25,
        },
        {
          title: 'Hospital inteiro',
          description: 'Seis tablets, formação da equipe de triagem e um ano de manutenção em um hospital público.',
          minAmount: 16000,
          items: ['6 tablets instalados', 'Formação da equipe de triagem', '12 meses de manutenção'],
          physical: true,
          deliveryIn: 210,
          stock: 4,
        },
      ],
    },
  ]

  // ---------------------------------------------------------------------------
  // Montagem: recompensas -> apoios -> meta.
  // A meta é calculada a partir do que os apoios somam, e não o contrário: assim
  // o percentual da demonstração é sempre coerente com a lista de apoios.
  // ---------------------------------------------------------------------------

  const ADDRESSES = [
    'Rua das Palmeiras, 412 — Apto 71 — Vila Mariana, São Paulo/SP — 04116-000',
    'Av. Getúlio Vargas, 1980 — Sala 3 — Centro, Curitiba/PR — 80030-000',
    'Rua Coronel Bento, 55 — Boa Viagem, Recife/PE — 51020-140',
    'Travessa do Bonfim, 27 — Fundos — Santo Amaro, Salvador/BA — 40301-155',
    'Rua Padre Anchieta, 903 — Bloco B — Bigorrilho, Curitiba/PR — 80730-000',
    'Alameda dos Ipês, 66 — Casa 2 — Jardim Botânico, Brasília/DF — 71680-355',
    'Rua Mem de Sá, 314 — Lapa, Rio de Janeiro/RJ — 20230-152',
    'Estrada da Serra, km 8 — Sítio Bela Vista — Domingos Martins/ES — 29260-000',
  ]

  const NOTES = [
    'Vamos juntos!',
    'Ganhei o kit de presente da minha irmã — quero um igual.',
    'Trabalho na escola do outro lado da rua. Conta comigo no mutirão.',
    'Terceira campanha de vocês que eu apoio.',
    'Se precisar de ajuda com a planilha, me chama.',
    '',
    '',
    'Apoio em nome da minha avó, que morava no bairro.',
    '',
    'Torcendo muito daqui de longe.',
    '',
    'Podem contar com a van da cooperativa para o transporte.',
  ]

  /** Prazo final da semente, em ISO. */
  function seedDeadline(seed) {
    return seed.deadlineHoursAgo != null ? hoursAgo(seed.deadlineHoursAgo) : daysAhead(seed.deadlineInDays)
  }

  function buildRewards(seed, campaignId, startId) {
    const rewards = seed.rewards.map((r, i) => ({
      id: startId + i,
      campaignId,
      title: r.title,
      description: r.description,
      minAmount: r.minAmount,
      items: r.items,
      // `stock` e `claimed` são ajustados depois que os apoios são sorteados.
      stock: null,
      claimed: 0,
      deliveryAt: daysAhead(r.deliveryIn),
      physical: r.physical,
    }))
    return { rewards, nextId: startId + rewards.length }
  }

  function buildPledges(seed, campaignId, rewards, startId, startBacker) {
    const rng = mulberry32(imgHash(seed.slug))
    const launched = new Date(daysAgo(seed.launchedDaysAgo)).getTime()
    const deadline = new Date(seedDeadline(seed)).getTime()
    const end = Math.min(Date.now(), deadline)
    const span = Math.max(end - launched, 3600000)

    const pledges = []
    for (let i = 0; i < seed.pledges; i++) {
      // Faixas baixas concentram mais gente; as altas, menos.
      const roll = rng()
      let rewardIdx
      if (roll < 0.08) rewardIdx = -1 // apoio sem recompensa
      else if (roll < 0.4) rewardIdx = 0
      else if (roll < 0.68) rewardIdx = 1
      else if (roll < 0.86) rewardIdx = 2
      else if (roll < 0.97) rewardIdx = 3
      else rewardIdx = 4

      const reward = rewardIdx >= 0 ? rewards[rewardIdx] : null
      const base = reward ? reward.minAmount : [20, 35, 50, 75, 100][Math.floor(rng() * 5)]
      // Uma parte dos apoios vem acima do mínimo da faixa.
      const bump = rng() < 0.28 ? Math.round((base * (0.1 + rng() * 0.45)) / 5) * 5 : 0
      const amount = base + bump

      const u = Math.pow(rng(), 1 / seed.heat)
      const at = new Date(launched + span * u).toISOString()

      let status = 'confirmado'
      if (i % 13 === 5) status = 'pendente'
      else if (i % 19 === 7) status = 'recusado'
      else if (i % 23 === 11) status = 'estornado'

      const backerId = ((startBacker + i * 7) % BACKERS.length) + 1

      pledges.push({
        id: startId + i,
        campaignId,
        rewardId: reward ? reward.id : null,
        backerId,
        amount,
        at,
        status,
        anonymous: i % 5 === 3,
        address: reward?.physical ? ADDRESSES[(i + campaignId) % ADDRESSES.length] : null,
        note: NOTES[(i * 3 + campaignId) % NOTES.length],
      })
    }

    pledges.sort((a, b) => (a.at < b.at ? -1 : 1))
    pledges.forEach((p, i) => {
      p.id = startId + i
    })
    return pledges
  }

  function roundGoal(value) {
    if (value >= 100000) return Math.round(value / 5000) * 5000
    if (value >= 20000) return Math.round(value / 1000) * 1000
    return Math.round(value / 500) * 500
  }

  function assemble() {
    const campaigns = []
    const pledges = []
    let rewardId = 1
    let pledgeId = 1
    let backerCursor = 0

    SEEDS.forEach((seed, index) => {
      const campaignId = index + 1
      const built = buildRewards(seed, campaignId, rewardId)
      rewardId = built.nextId

      const rows = buildPledges(seed, campaignId, built.rewards, pledgeId, backerCursor)
      pledgeId += rows.length
      backerCursor += 13

      // `claimed` = apoios que já reservaram a faixa (confirmados + pendentes).
      built.rewards.forEach((reward, i) => {
        const claimed = rows.filter(
          (p) => p.rewardId === reward.id && (p.status === 'confirmado' || p.status === 'pendente')
        ).length
        const mode = seed.rewards[i].stock
        reward.claimed = claimed
        if (mode === 'ilimitado') reward.stock = null
        else if (mode === 'esgotado') reward.stock = claimed > 0 ? claimed : claimed + 5
        else reward.stock = claimed + mode
      })

      const raised = rows.filter((p) => p.status === 'confirmado').reduce((sum, p) => sum + p.amount, 0)
      const goal = seed.goalOverride ?? roundGoal(raised / (seed.ratio || 1))

      campaigns.push({
        id: campaignId,
        slug: seed.slug,
        title: seed.title,
        tagline: seed.tagline,
        coverSeed: seed.coverSeed,
        categoryId: seed.categoryId,
        creatorId: seed.creatorId,
        blocks: seed.blocks,
        goal,
        model: seed.model,
        status: seed.status,
        launchedAt: seed.status === 'rascunho' || seed.status === 'analise' ? daysAgo(3) : daysAgo(seed.launchedDaysAgo),
        deadlineAt: seedDeadline(seed),
        rewards: built.rewards,
      })
      pledges.push(...rows)
    })

    return { campaigns, pledges }
  }

  const assembled = assemble()

  const CAMPAIGNS = assembled.campaigns
  const PLEDGES = assembled.pledges

  // ---------------------------------------------------------------------------
  // Novidades
  // ---------------------------------------------------------------------------

  const UPDATES = [
    {
      id: 1,
      campaignId: 1,
      title: 'Chegamos a 32 famílias na escala de cuidado',
      body: 'A lista de cuidadores fechou o mês com 32 famílias, oito a mais do que a gente precisava para dar conta da rega no verão. A escala está no portão e também vai virar planilha aberta.',
      at: daysAgo(4, 9),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 2,
      campaignId: 1,
      title: 'A cisterna vai ser maior do que o previsto',
      body: 'O fornecedor ofereceu o modelo de 7.500 litros pelo preço do de 5.000 por ser fim de linha. Aceitamos: dá dois meses a mais de autonomia na estiagem, sem mexer no orçamento.',
      at: daysAgo(11, 15),
      publicPost: false,
      scheduledAt: null,
    },
    {
      id: 3,
      campaignId: 1,
      title: 'Fotos do mutirão de sábado',
      body: 'Texto ainda em revisão. Sai junto com o álbum das fotos do último mutirão, assim que a Dona Ivone autorizar o uso da imagem das crianças.',
      at: daysAhead(3, 9),
      publicPost: true,
      scheduledAt: daysAhead(3, 9),
    },
    {
      id: 4,
      campaignId: 2,
      title: 'Voltamos de Vão de Almas com 19 horas de material',
      body: 'A terceira comunidade rendeu mais do que qualquer outra: 19 horas de captação, incluindo uma noite inteira de festa da colheita. O material já está catalogado.',
      at: daysAgo(23, 17),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 5,
      campaignId: 2,
      title: 'Prazo encerrado — e o filme continua',
      body: 'A campanha fechou em pouco mais da metade da meta. Como o modelo é flexível, tudo o que foi arrecadado fica com o projeto: vamos rodar a última viagem com equipe de três em vez de quatro e a legendagem sai em inglês agora e em espanhol depois.',
      at: daysAgo(0, 8),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 6,
      campaignId: 3,
      title: 'A EMEF Jardim Ipê terminou o piloto',
      body: 'Quatorze aulas, 31 alunos, quatro carrinhos seguidores de linha e um sensor de umidade que virou projeto de feira de ciências. O caderno de aulas saiu ajustado em seis pontos depois disso.',
      at: daysAgo(6, 14),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 7,
      campaignId: 3,
      title: 'Faltam quatro dias',
      body: 'Estamos a pouco mais de dez por cento da meta e o prazo acaba na sexta. Se você já apoiou, compartilhar agora vale mais do que dobrar o valor.',
      at: daysAgo(1, 11),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 8,
      campaignId: 4,
      title: 'Meta batida em 19 dias',
      body: 'A metalúrgica confirmou o lote de 80 quadros. Tudo o que entrar daqui para frente vira estoque de peça de reposição — que é o que garante conserto barato daqui a dez anos.',
      at: daysAgo(2, 10),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 9,
      campaignId: 4,
      title: 'Relatório dos 2.400 km do protótipo 3',
      body: 'Publicamos a planilha com consumo, temperatura da bateria e as quatro peças que tivemos de trocar no caminho. Está tudo no mesmo repositório dos desenhos.',
      at: daysAgo(9, 16),
      publicPost: false,
      scheduledAt: null,
    },
    {
      id: 10,
      campaignId: 5,
      title: '168 óculos entregues — o mutirão acabou',
      body: 'Fechamos com 214 consultas e 168 óculos entregues, 18 a mais do que os 150 prometidos. Os 11 casos que precisam de cirurgia foram encaminhados com data marcada.',
      at: daysAgo(96, 12),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 11,
      campaignId: 5,
      title: 'Prestação de contas publicada',
      body: 'Todas as notas fiscais estão na aba de prestação de contas, por rubrica. Sobrou R$ 615, que ficam reservados para a segunda rodada nos outros municípios.',
      at: daysAgo(88, 10),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 12,
      campaignId: 6,
      title: 'Não chegamos lá — e ninguém foi cobrado',
      body: 'Encerramos em pouco mais de 40% da meta. No modelo tudo-ou-nada, nenhum apoio é cobrado quando a meta não é atingida. Obrigada a cada uma das 19 pessoas que apostaram na sala.',
      at: daysAgo(158, 18),
      publicPost: true,
      scheduledAt: null,
    },
    {
      id: 13,
      campaignId: 6,
      title: 'O plano B: restauro em três etapas',
      body: 'Voltamos com um orçamento em etapas. A primeira é só o telhado, e custa um terço do que pedimos da primeira vez. A nova campanha entra no ar depois do laudo da defesa civil.',
      at: daysAgo(120, 11),
      publicPost: true,
      scheduledAt: null,
    },
  ]

  // ---------------------------------------------------------------------------
  // Prestação de contas — só as campanhas que ficaram com o dinheiro.
  // ---------------------------------------------------------------------------

  const EXPENSE_SEEDS = [
    { campaignId: 5, label: 'Lentes e armações (lote de 168)', amount: 3565, category: 'material', daysAgo: 132, note: 'Laboratório Optivista — NF 4471, preço de custo.' },
    { campaignId: 5, label: 'Aluguel de equipamento de refração', amount: 1240, category: 'material', daysAgo: 140, note: '6 fins de semana, 2 conjuntos por vez.' },
    { campaignId: 5, label: 'Ajuda de custo das optometristas', amount: 1100, category: 'equipe', daysAgo: 116, note: '4 profissionais, 6 diárias cada.' },
    { campaignId: 5, label: 'Van e combustível (3 municípios)', amount: 890, category: 'logistica', daysAgo: 118, note: 'Cooperativa de transporte de Riacho Fundo.' },
    { campaignId: 5, label: 'Taxa da plataforma e do meio de pagamento', amount: 830, category: 'taxas', daysAgo: 150, note: '9% sobre o valor arrecadado.' },
    { campaignId: 5, label: 'Estojos bordados (170 unidades)', amount: 620, category: 'producao', daysAgo: 124, note: 'Grupo de artesãs de Riacho Fundo.' },
    { campaignId: 5, label: 'Impressão de fichas e cartazes', amount: 180, category: 'comunicacao', daysAgo: 145, note: '3 municípios, 4 tiragens.' },
    { campaignId: 5, label: 'Envio das recompensas', amount: 165, category: 'logistica', daysAgo: 100, note: 'Correios, 26 postagens.' },
    { campaignId: 2, label: 'Diárias da equipe de captação', amount: 3100, category: 'equipe', daysAgo: 34, note: '3 viagens realizadas, 4 pessoas.' },
    { campaignId: 2, label: 'Aluguel de câmera e lentes', amount: 1950, category: 'producao', daysAgo: 40, note: '31 diárias no total.' },
    { campaignId: 2, label: 'Transporte e hospedagem', amount: 1640, category: 'logistica', daysAgo: 38, note: '4 estados, 22 dias de estrada.' },
    { campaignId: 2, label: 'Taxa da plataforma e do meio de pagamento', amount: 820, category: 'taxas', daysAgo: 45, note: '9% sobre o valor arrecadado.' },
    { campaignId: 2, label: 'Decupagem e transcrição do material', amount: 740, category: 'producao', daysAgo: 20, note: '47 horas catalogadas.' },
    { campaignId: 2, label: 'Peças de divulgação', amount: 380, category: 'comunicacao', daysAgo: 52, note: 'Cartaz, teaser e kit de imprensa.' },
  ]

  const EXPENSES = EXPENSE_SEEDS.map((e, i) => ({
    id: i + 1,
    campaignId: e.campaignId,
    label: e.label,
    amount: e.amount,
    category: e.category,
    at: daysAgo(e.daysAgo, 14),
    note: e.note,
  }))

  /** Perfil da conta de demonstração, editável em /app/configuracoes. */
  const CREATOR_PROFILE = {
    name: 'Bruna Tavares',
    displayName: 'Coletivo Semente',
    email: 'criador@vaquinha.com',
    city: 'São Paulo, SP',
    bio: CREATORS[0].bio,
    bank: 'Banco 341 — Ag. 0299 — C/C 41837-2',
    pixKey: 'coletivo.semente',
    document: '31.884.902/0001-45',
  }

  global.Data = {
    IMG,
    cfImage,
    CATEGORIES,
    CREATORS,
    DEMO_CREATOR_ID,
    BACKERS,
    CAMPAIGNS,
    PLEDGES,
    UPDATES,
    EXPENSES,
    CREATOR_PROFILE,
  };
})(window);
