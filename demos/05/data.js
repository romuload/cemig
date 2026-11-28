// Demo do Desafio 05 · dados fictícios. Um temporal de fim de tarde na Grande BH.
(() => {
  const rnd = window.Demo.seeded(527);
  const between = (a, b) => a + rnd() * (b - a);
  const pick = (arr, w) => { if (!w) return arr[Math.floor(rnd() * arr.length)]; const t = w.reduce((a, b) => a + b, 0); let r = rnd() * t; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; };
  const MIN = 60000;

  const INICIO_TEMPORAL = new Date('2026-11-27T16:20:00-03:00');
  const NOW0 = new Date('2026-11-27T18:40:00-03:00');

  // Tipos de defeito: duração mediana do reparo (min) e faixa de clientes por ocorrência
  const TIPOS = {
    arvore:  { nome: 'Árvore sobre a rede', med: 150, cli: [300, 2400], peso: 30 },
    cabo:    { nome: 'Cabo partido', med: 140, cli: [200, 1500], peso: 18 },
    fusivel: { nome: 'Chave fusível aberta', med: 70, cli: [60, 420], peso: 22 },
    trafo:   { nome: 'Transformador queimado', med: 240, cli: [40, 180], peso: 12 },
    raio:    { nome: 'Descarga atmosférica em equipamento', med: 110, cli: [100, 900], peso: 12 },
    poste:   { nome: 'Poste abalroado', med: 300, cli: [500, 2800], peso: 6 }
  };
  const ETAPAS = ['Aguardando equipe', 'Equipe a caminho', 'Equipe no local', 'Defeito identificado', 'Em reparo', 'Energia restabelecida'];
  const FAIXA = [.45, .35, .25, .15, .08, 0];        // incerteza da previsão em cada etapa
  const CLIMA = 1.25;                                // temporal ativo alonga o reparo

  // Regiões de despacho: equipes disponíveis em cada uma
  const REGIOES = {
    'BH': { equipes: 9, mun: ['Belo Horizonte'] },
    'Oeste': { equipes: 4, mun: ['Contagem', 'Betim', 'Ibirité'] },
    'Norte': { equipes: 4, mun: ['Ribeirão das Neves', 'Vespasiano', 'Santa Luzia', 'Lagoa Santa'] },
    'Leste e Sul': { equipes: 3, mun: ['Sabará', 'Nova Lima'] }
  };
  const regiaoDe = m => Object.keys(REGIOES).find(r => REGIOES[r].mun.includes(m));
  const BAIRROS = {
    'Belo Horizonte': ['Pampulha', 'Barreiro', 'Venda Nova', 'Buritis', 'Castelo', 'Sion', 'Gutierrez', 'Padre Eustáquio', 'Floresta', 'Horto', 'Cidade Nova', 'Santa Efigênia'],
    'Contagem': ['Eldorado', 'Ressaca', 'Nacional', 'Industrial'], 'Betim': ['Teresópolis', 'PTB', 'Citrolândia', 'Centro'],
    'Nova Lima': ['Vila da Serra', 'Jardim Canadá'], 'Sabará': ['General Carneiro', 'Centro'], 'Santa Luzia': ['São Benedito', 'Centro'],
    'Ribeirão das Neves': ['Justinópolis', 'Veneza'], 'Vespasiano': ['Centro', 'Morro Alto'], 'Ibirité': ['Durval de Barros', 'Centro'], 'Lagoa Santa': ['Lundcéia', 'Centro']
  };
  const PESO_MUN = { 'Belo Horizonte': 18, 'Contagem': 6, 'Betim': 4, 'Nova Lima': 2, 'Sabará': 2, 'Santa Luzia': 3, 'Ribeirão das Neves': 3, 'Vespasiano': 1, 'Ibirité': 2, 'Lagoa Santa': 1 };
  const MUNS = Object.keys(PESO_MUN);

  // Modelo: minutos restantes até o restabelecimento, por parcela, numa etapa e posição de fila
  function modelo(o, etapa, filaPos) {
    const t = TIPOS[o.tipo], reg = REGIOES[o.regiao];
    const fila = etapa === 0 ? Math.floor(filaPos / reg.equipes) * 50 : 0;
    const desloc = etapa <= 1 ? Math.round(o.dist / 25 * 60 * (etapa === 1 ? .5 : 1)) : 0;
    const reparoTotal = Math.round(t.med * CLIMA * o.fator);
    const fracReparo = [1, 1, 1, .9, .75, 0][etapa];
    const reparo = Math.round(reparoTotal * fracReparo);
    const total = fila + desloc + reparo;
    const fatores = [
      { nome: `Reparo típico: ${t.nome.toLowerCase()}`, min: Math.round(t.med * o.fator * fracReparo) },
      { nome: 'Temporal ativo na região', min: reparo - Math.round(t.med * o.fator * fracReparo) },
      { nome: `Deslocamento da equipe (${o.dist.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} km)`, min: desloc },
      { nome: etapa === 0 ? `Fila da região ${o.regiao} (${filaPos} antes)` : 'Fila de despacho', min: fila }
    ];
    return { total, faixa: FAIXA[etapa], fatores };
  }

  const ocorrencias = [];
  let seq = 0;
  function nova(mun, agora, etapaForcada, desdeMin) {
    const tipo = pick(Object.keys(TIPOS), Object.values(TIPOS).map(t => t.peso));
    const t = TIPOS[tipo];
    const etapa = etapaForcada ?? pick([0, 1, 2, 3, 4], [24, 22, 18, 14, 22]);
    const o = {
      id: `OC-${(70412 + seq++ * 13).toString()}`, mun, bairro: pick(BAIRROS[mun]), regiao: regiaoDe(mun), tipo, tipoNome: t.nome,
      clientes: Math.round(between(t.cli[0], t.cli[1]) / 10) * 10, dist: +between(2.5, 16).toFixed(1), fator: between(.8, 1.25),
      etapa, alimentador: `${{ 'Belo Horizonte': 'BHZ', 'Contagem': 'CTG', 'Betim': 'BTM', 'Nova Lima': 'NLM', 'Sabará': 'SAB', 'Santa Luzia': 'SLZ', 'Ribeirão das Neves': 'RNV', 'Vespasiano': 'VSP', 'Ibirité': 'IBR', 'Lagoa Santa': 'LGS' }[mun]}-${String(Math.floor(between(1, 30))).padStart(2, '0')}`,
      equipe: etapa > 0 ? `EQ-${Math.floor(between(101, 189))}` : null,
      pos: [rnd(), rnd()], historico: [], avisos: 0
    };
    // Abertas depois do início do temporal; quanto mais avançada a etapa, mais antiga a ocorrência
    const maxDesde = Math.max(5, (agora - INICIO_TEMPORAL) / MIN - 5);
    o.inicio = new Date(agora.getTime() - (desdeMin ?? Math.min(maxDesde, Math.round(between(12, 60) + etapa * 18))) * MIN);
    // A etapa atual foi registrada há poucos minutos; as anteriores, entre o início e agora
    o.etapaEm = new Date(agora.getTime() - (desdeMin != null ? 0 : Math.round(between(2, 14))) * MIN);
    ocorrencias.push(o);
    return o;
  }
  for (let i = 0; i < 42; i++) nova(pick(MUNS, MUNS.map(m => PESO_MUN[m])), NOW0);
  // Três ocorrências pequenas esperam equipe na região Oeste: são elas que a nova célula de tempestade vai empurrar
  ['Contagem', 'Betim', 'Ibirité'].forEach(m => { const o = nova(m, NOW0, 0); o.clientes = Math.round(between(80, 400) / 10) * 10; });

  // Fila: dentro de cada região, as que aguardam equipe são despachadas por número de clientes afetados
  function filaPos(o) {
    return ocorrencias.filter(x => x !== o && x.regiao === o.regiao && x.etapa === 0 && !x.fim && (x.clientes > o.clientes || (x.clientes === o.clientes && x.inicio < o.inicio))).length;
  }
  // Previsão atual e histórico de previsões (cada evento recalcula)
  function prever(o, agora) {
    const m = modelo(o, o.etapa, filaPos(o));
    const fim = new Date(agora.getTime() + m.total * MIN);
    const meia = Math.max(10, Math.round(m.total * m.faixa));
    return { fim, de: new Date(fim.getTime() - meia * MIN), ate: new Date(fim.getTime() + meia * MIN), fatores: m.fatores, total: m.total, em: agora };
  }
  ocorrencias.forEach(o => {
    // previsões das etapas anteriores, com a incerteza de cada uma
    for (let e = 0; e <= o.etapa; e++) {
      const quando = e === o.etapa ? o.etapaEm : new Date(o.inicio.getTime() + (o.etapaEm - o.inicio) * (e + .2) / (o.etapa + .2));
      const etapaReal = o.etapa; o.etapa = e;
      const p = prever(o, quando);
      o.etapa = etapaReal;
      const ruido = (o.etapa - e) * between(-14, 22);
      p.fim = new Date(p.fim.getTime() + ruido * MIN);
      o.historico.push({ ...p, etapa: e });
    }
    o.prev = o.historico[o.historico.length - 1];
    o.avisos = o.historico.length;
  });

  // Clientes sem energia ao longo da tarde (a cada 10 min) até agora
  const curva = { labels: [], values: [] };
  for (let t = new Date('2026-11-27T15:30:00-03:00'); t <= NOW0; t = new Date(t.getTime() + 10 * MIN)) {
    curva.labels.push(t);
    const x = (t - INICIO_TEMPORAL) / MIN;
    const base = 1400;
    const pico = x < 0 ? 0 : x < 100 ? 46000 * (x / 100) : 46000 - (x - 100) * 75;
    curva.values.push(Math.round(base + pico + (x > 0 ? between(-900, 900) : between(-150, 150))));
  }
  // O último ponto é o total real das ocorrências abertas
  curva.values[curva.values.length - 1] = ocorrencias.reduce((a, o) => a + o.clientes, 0);

  // Restabelecidas desde o início do temporal: erro da previsão informada (min)
  const restabelecidas = { n: 71, erroMedio: 24, dentroFaixa: .87, clientes: 52860 };

  // Precisão em seis meses de ocorrências (backtest): erro médio absoluto por mês, em minutos
  const precisao = {
    meses: ['jun', 'jul', 'ago', 'set', 'out', 'nov'],
    modelo: [28, 27, 25, 24, 22, 21],
    manual: 94,
    porTipo: [
      { tipo: 'Árvore sobre a rede', n: 4120, med: 152, manual: 101, modelo: 29, faixa: .86 },
      { tipo: 'Cabo partido', n: 2380, med: 138, manual: 88, modelo: 25, faixa: .88 },
      { tipo: 'Chave fusível aberta', n: 6910, med: 68, manual: 52, modelo: 14, faixa: .93 },
      { tipo: 'Transformador queimado', n: 1460, med: 236, manual: 131, modelo: 41, faixa: .81 },
      { tipo: 'Descarga atmosférica em equipamento', n: 1790, med: 112, manual: 84, modelo: 27, faixa: .87 },
      { tipo: 'Poste abalroado', n: 640, med: 297, manual: 166, modelo: 52, faixa: .78 }
    ]
  };
  const totN = precisao.porTipo.reduce((a, t) => a + t.n, 0);
  precisao.mediaModelo = Math.round(precisao.porTipo.reduce((a, t) => a + t.modelo * t.n, 0) / totN);
  precisao.mediaManual = Math.round(precisao.porTipo.reduce((a, t) => a + t.manual * t.n, 0) / totN);
  precisao.faixa = precisao.porTipo.reduce((a, t) => a + t.faixa * t.n, 0) / totN;
  precisao.n = totN;

  window.DEMO5 = { NOW0, INICIO_TEMPORAL, TIPOS, ETAPAS, REGIOES, MUNS, BAIRROS, ocorrencias, curva, restabelecidas, precisao, modelo, prever, filaPos, nova, MIN };
})();
