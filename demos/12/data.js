// Demo do Desafio 12 · dados fictícios gerados de forma determinística.
// Nenhum nome, valor, processo ou unidade consumidora é real. Totais são sempre somados das linhas.
(() => {
  // Gerador com semente: a demo mostra sempre os mesmos números
  let s = 1207;
  const rnd = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const pick = (arr, w) => { if (!w) return arr[Math.floor(rnd() * arr.length)]; const tot = w.reduce((a, b) => a + b, 0); let r = rnd() * tot; for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r <= 0) return arr[i]; } return arr[arr.length - 1]; };
  const between = (a, b) => a + rnd() * (b - a);
  const round10 = v => Math.round(v / 10) * 10;
  const sigmoid = x => 1 / (1 + Math.exp(-x));

  const TODAY = new Date('2026-11-27T09:40:00-03:00');

  const SEGURADORAS = ['Seguradora Alfa', 'Seguradora Beta', 'Seguradora Gama', 'Seguradora Delta', 'Seguradora Épsilon'];

  // Município, sigla do alimentador, taxa histórica de condenação na comarca, peso no volume
  const MUNICIPIOS = [
    { nome: 'Uberlândia', sigla: 'UDI', cond: .61, peso: 14 },
    { nome: 'Belo Horizonte', sigla: 'BHZ', cond: .52, peso: 18 },
    { nome: 'Contagem', sigla: 'CTG', cond: .55, peso: 9 },
    { nome: 'Montes Claros', sigla: 'MOC', cond: .58, peso: 8 },
    { nome: 'Juiz de Fora', sigla: 'JFA', cond: .48, peso: 8 },
    { nome: 'Uberaba', sigla: 'UBA', cond: .60, peso: 7 },
    { nome: 'Betim', sigla: 'BTM', cond: .54, peso: 6 },
    { nome: 'Governador Valadares', sigla: 'GVL', cond: .57, peso: 6 },
    { nome: 'Ipatinga', sigla: 'IPA', cond: .50, peso: 5 },
    { nome: 'Teófilo Otoni', sigla: 'TOT', cond: .63, peso: 5 },
    { nome: 'Divinópolis', sigla: 'DVL', cond: .49, peso: 4 },
    { nome: 'Sete Lagoas', sigla: 'SLG', cond: .46, peso: 4 }
  ];

  const EQUIP = [
    ['Geladeira', 1800, 4500], ['Televisor', 1500, 5200], ['Ar-condicionado', 2500, 7800], ['Máquina de lavar', 1800, 4200],
    ['Computador', 2200, 6500], ["Bomba d'água", 900, 3200], ['Portão eletrônico', 700, 2400], ['Roteador e modem', 250, 900], ['Micro-ondas', 500, 1600]
  ];

  // O que a rede registrou perto da hora do dano. `w` é o peso no logit da chance de procedência.
  const EVENTOS = {
    oscilacao:  { curto: 'Oscilação registrada', w: 1.9,  fonte: 'Medição DRP/DRC', peso: 14 },
    religa:     { curto: 'Religamento automático', w: 1.6, fonte: 'ADMS', peso: 22 },
    deslig:     { curto: 'Desligamento não programado', w: 1.3, fonte: 'Registro de ocorrências', peso: 17 },
    raio:       { curto: 'Descarga atmosférica', w: .6,  fonte: 'Rede de detecção de raios', peso: 15 },
    lacuna:     { curto: 'Sem registro no período', w: .4, fonte: 'Sem medição na UC', peso: 18 },
    normal:     { curto: 'Sem ocorrência', w: -2.0, fonte: 'Medidor inteligente da UC', peso: 14 }
  };
  const EV_KEYS = Object.keys(EVENTOS);

  const fmtHora = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });
  const addMin = (d, m) => new Date(d.getTime() + m * 60000);

  // ── Fila extrajudicial: 148 sinistros recebidos das seguradoras desde 2 de novembro ──
  const sinistros = [];
  const gerar = (i, recebidoFixo) => {
    const mun = pick(MUNICIPIOS, MUNICIPIOS.map(m => m.peso));
    const seg = pick(SEGURADORAS, [31, 23, 20, 15, 11]);
    const recebido = recebidoFixo || new Date(TODAY.getTime() - between(0, 25) * 86400000);
    const dano = new Date(recebido.getTime() - (recebidoFixo ? between(1, 5) : between(6, 70)) * 86400000);
    dano.setHours(Math.floor(between(8, 22)), Math.floor(between(0, 59)));
    const nEq = rnd() < .28 ? 2 : 1;
    const eqs = []; while (eqs.length < nEq) { const e = pick(EQUIP); if (!eqs.includes(e)) eqs.push(e); }
    const valor = round10(eqs.reduce((a, e) => a + between(e[1], e[2]), 0));
    const evKey = pick(EV_KEYS, EV_KEYS.map(k => EVENTOS[k].peso));
    const laudo = rnd() < .62, nf = rnd() < .74;
    const diasAviso = Math.round(between(1, 60));
    const alim = `${mun.sigla}-${String(Math.floor(between(1, 24))).padStart(2, '0')}`;

    const fatores = [
      { nome: EVENTOS[evKey].curto, w: EVENTOS[evKey].w },
      { nome: laudo ? 'Laudo técnico anexado' : 'Sem laudo técnico', w: laudo ? .45 : -.35 },
      { nome: nf ? 'Nota fiscal do equipamento' : 'Sem nota fiscal', w: nf ? .2 : -.25 },
      { nome: diasAviso > 30 ? `Aviso ${diasAviso} dias após o dano` : `Aviso em ${diasAviso} dias`, w: diasAviso > 30 ? -.5 : .1 },
      { nome: `Condenação em ${mun.nome}: ${Math.round(mun.cond * 100)}%`, w: +((mun.cond - .5) * 3).toFixed(2) }
    ];
    const logit = -.9 + fatores.reduce((a, f) => a + f.w, 0);
    const p = Math.min(.97, Math.max(.03, Math.round(sigmoid(logit) * 100) / 100));

    // Linha do tempo da rede em torno do dano
    const t0 = dano, linha = [];
    if (evKey === 'raio') {
      linha.push({ t: addMin(t0, -Math.round(between(2, 25))), txt: `Descarga atmosférica a ${between(.4, 1.9).toFixed(1).replace('.', ',')} km da UC`, fonte: EVENTOS.raio.fonte });
      if (rnd() < .5) linha.push({ t: addMin(t0, -Math.round(between(0, 2))), txt: `Religamento automático no religador R-${alim}`, fonte: 'ADMS' });
    } else if (evKey === 'religa') {
      linha.push({ t: addMin(t0, -Math.round(between(1, 18))), txt: `Religamento automático no religador R-${alim}`, fonte: 'ADMS' });
    } else if (evKey === 'deslig') {
      const d = Math.round(between(20, 140));
      linha.push({ t: addMin(t0, -d - 5), txt: `Desligamento não programado no alimentador ${alim}`, fonte: 'Registro de ocorrências' });
      linha.push({ t: addMin(t0, -5), txt: `Restabelecimento após ${d} min`, fonte: 'Registro de ocorrências' });
    } else if (evKey === 'oscilacao') {
      const v = Math.round(between(186, 199));
      linha.push({ t: addMin(t0, -Math.round(between(2, 40))), txt: `Tensão de ${v} V na UC, faixa crítica`, fonte: 'Medição DRP/DRC' });
    } else if (evKey === 'lacuna') {
      linha.push({ t: addMin(t0, -180), txt: `Nenhum evento no alimentador ${alim} entre ${fmtHora(addMin(t0, -180))} e ${fmtHora(addMin(t0, 180))}; UC sem medição no período`, fonte: 'Lacuna de registro', lacuna: true });
    } else {
      linha.push({ t: addMin(t0, -180), txt: `Tensão da UC entre ${Math.round(between(214, 218))} V e ${Math.round(between(222, 227))} V, faixa adequada`, fonte: 'Medidor inteligente da UC' });
    }
    linha.push({ t: t0, txt: `Dano informado pelo segurado: ${eqs.map(e => e[0].toLowerCase()).join(' e ')}`, fonte: seg, dano: true });

    return {
      id: `SIN-${48020 + i * 7 + Math.floor(rnd() * 6)}`,
      seguradora: seg, municipio: mun.nome, alimentador: alim, comarcaCond: mun.cond,
      uc: `UC ${3000000 + Math.floor(rnd() * 999999)}`,
      dano, recebido, equipamentos: eqs.map(e => e[0]), valor, laudo, nf, diasAviso,
      evento: evKey, eventoCurto: EVENTOS[evKey].curto, linha, fatores, p,
      status: 'aguardando', proposta: null, historico: []
    };
  };
  for (let i = 0; i < 148; i++) sinistros.push(gerar(i));
  sinistros.sort((a, b) => b.recebido - a.recebido);

  // Economia de cada caso: o que se espera pagar em juízo contra o acordo proposto
  const economics = (c, oferta) => {
    const juizo = c.p * c.valor * 1.22 + c.p * c.valor * .15 + 1850; // correção e juros, sucumbência, perícia e defesa
    const justa = round10(c.p * c.valor * 1.05);
    const o = oferta ?? justa;
    const aceite = sigmoid(((o / c.valor) - c.p) * 9);
    return { juizo: Math.round(juizo), justa, oferta: o, economia: Math.round(juizo - o), aceite };
  };
  const recomendar = c => c.p >= .55 ? 'acordo' : c.p <= .30 ? 'contestar' : 'revisar';
  sinistros.forEach(c => { c.rec = recomendar(c); });

  // Histórico do mês: alguns casos já tiveram proposta enviada ou aceita
  sinistros.filter(c => c.rec === 'acordo' && c.recebido < new Date('2026-11-18')).slice(0, 19).forEach((c, i) => {
    const e = economics(c);
    c.proposta = e.oferta;
    if (i < 11) { c.status = 'aceito'; c.historico.push({ t: new Date(c.recebido.getTime() + 3 * 86400000), txt: `Acordo de ${e.oferta.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })} aceito por ${c.seguradora}` }); }
    else { c.status = 'enviada'; c.historico.push({ t: new Date(c.recebido.getTime() + 2 * 86400000), txt: 'Proposta enviada à seguradora' }); }
  });

  // ── Estoque de ações judiciais, por seguradora ──
  // valor médio = valor atualizado da causa (indenização, correção, honorários pedidos)
  const estoque = [
    { seguradora: 'Seguradora Alfa',    acordo: 612, revisar: 391, contestar: 483, medio: 20400, pAcordo: .71 },
    { seguradora: 'Seguradora Beta',    acordo: 418, revisar: 322, contestar: 382, medio: 21900, pAcordo: .69 },
    { seguradora: 'Seguradora Gama',    acordo: 371, revisar: 262, contestar: 325, medio: 19300, pAcordo: .73 },
    { seguradora: 'Seguradora Delta',   acordo: 284, revisar: 201, contestar: 246, medio: 22600, pAcordo: .68 },
    { seguradora: 'Seguradora Épsilon', acordo: 198, revisar: 141, contestar: 176, medio: 18800, pAcordo: .70 }
  ].map(r => {
    const acoes = r.acordo + r.revisar + r.contestar;
    const valor = acoes * r.medio;
    // Em juízo, uma ação com acordo recomendado custa p × valor × 1,37 + R$ 1.850; o acordo sai por p × valor × 1,05
    const econPorAcao = r.pAcordo * r.medio * (1.37 - 1.05) + 1850;
    return { ...r, acoes, valor, economia: Math.round(r.acordo * econPorAcao) };
  });

  // Novas ações ajuizadas por mês (dez/2025 a nov/2026; novembro até o dia 27)
  const influxo = {
    labels: ['dez', 'jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov'],
    values: [388, 402, 371, 415, 446, 398, 362, 351, 379, 421, 458, 412]
  };

  // ── Causas na rede, últimos 12 meses ──
  // Ações novas + sinistros recebidos na fila, distribuídos por município pelos pesos de volume
  const total12 = influxo.values.reduce((a, b) => a + b, 0) + sinistros.length;
  const pesoTot = MUNICIPIOS.reduce((a, m) => a + m.peso, 0);
  let resto = total12;
  const municipios = MUNICIPIOS.map((m, i) => {
    const n = i === MUNICIPIOS.length - 1 ? resto : Math.round(total12 * m.peso / pesoTot);
    resto -= n;
    const lacuna = Math.round(between(.09, .38) * 100) / 100;
    const comOcorr = Math.round(between(.45, .9 - lacuna) * 100) / 100;
    return { nome: m.nome, sigla: m.sigla, sinistros: n, lacuna, comOcorr };
  }).sort((a, b) => b.sinistros - a.sinistros);

  const CAUSAS = [
    ['Religamentos repetidos', 'Revisar coordenação de religadores'],
    ['Descargas atmosféricas', 'Instalar para-raios e revisar aterramento'],
    ['Oscilação de tensão', 'Medição comprobatória e ajuste de tap'],
    ['Contato com vegetação', 'Antecipar poda no trecho'],
    ['Sem registro de ocorrência', 'Instalar medição no religador']
  ];
  const alimentadores = [];
  municipios.slice(0, 8).forEach(m => {
    const k = m.sinistros > 600 ? 2 : 1;
    for (let j = 0; j < k; j++) {
      const c = pick(CAUSAS);
      const n = Math.round(m.sinistros * between(.07, .16));
      alimentadores.push({ codigo: `${m.sigla}-${String(Math.floor(between(1, 24))).padStart(2, '0')}`, municipio: m.nome, sinistros: n, causa: c[0], acao: c[1], lacuna: c[0] === 'Sem registro de ocorrência' ? Math.round(between(.45, .7) * 100) / 100 : Math.round(between(.05, .3) * 100) / 100 });
    }
  });
  alimentadores.sort((a, b) => b.sinistros - a.sinistros);

  // ── Verificações: os números que precisam concordar ──
  const estAcoes = estoque.reduce((a, r) => a + r.acoes, 0);
  console.assert(estAcoes === 4812, 'estoque deve somar 4.812 ações', estAcoes);
  console.assert(estoque.every(r => r.acordo + r.revisar + r.contestar === r.acoes), 'classes somam as ações');
  console.assert(municipios.reduce((a, m) => a + m.sinistros, 0) === total12, 'municípios somam o total de 12 meses');
  console.assert(sinistros.length === 148, 'fila com 148 sinistros');

  // Um sinistro novo chegando pela API da seguradora (para a demonstração ao vivo)
  const t0 = Date.now(); let vivos = 0;
  const novoSinistro = () => {
    let c;
    for (let k = 0; k < 20; k++) { c = gerar(148 + vivos * 20 + k, new Date(TODAY.getTime() + (Date.now() - t0))); c.rec = recomendar(c); if (c.rec === 'acordo') break; }
    vivos++;
    c.id = `SIN-${49100 + vivos * 3}`; c.novo = true;
    sinistros.unshift(c);
    return c;
  };

  window.DEMO = { TODAY, novoSinistro, sinistros, estoque, influxo, municipios, alimentadores, total12, economics, recomendar, SEGURADORAS };
})();
