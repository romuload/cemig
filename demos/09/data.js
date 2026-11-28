// Demo do Desafio 09 · dados fictícios. Empreendimentos, números de campo e prazos são ilustrativos.
(() => {
  const TODAY = new Date('2026-11-27T09:40:00-03:00');
  const D = (s) => new Date(s + 'T12:00:00-03:00');
  const DAY = 86400000;

  // Duração das etapas (dias): linha de base do desafio (210 dias) e com o assistente
  const ETAPAS = [
    { k: 'campo',      nome: 'Levantamento de campo',      base: 45, assist: 45 },
    { k: 'inventario', nome: 'Processamento do inventário', base: 40, assist: 16 },
    { k: 'redacao',    nome: 'Redação do estudo',           base: 85, assist: 34 },
    { k: 'revisao',    nome: 'Revisão e conformidade',      base: 40, assist: 22 }
  ];
  const baseTotal = ETAPAS.reduce((a, e) => a + e.base, 0);
  const assistTotal = ETAPAS.reduce((a, e) => a + e.assist, 0);
  console.assert(baseTotal === 210, 'linha de base de 210 dias');

  // Carteira de estudos do ciclo do PDD. etapa = índice em ETAPAS; feito = fração da etapa atual concluída
  const estudos = [
    { id: 'EA-2611', nome: 'LD 138 kV Araguari – Uberlândia 9', mun: 'Uberlândia', tipo: 'LD', ext: '23,4 km', bioma: 'Cerrado', inicio: '2026-08-10', prazo: '2027-01-29', etapa: 2, feito: .55, principal: true },
    { id: 'EA-2604', nome: 'SE Uberlândia 12 e ramal 138 kV', mun: 'Uberlândia', tipo: 'SE', ext: '3,2 ha', bioma: 'Cerrado', inicio: '2026-07-01', prazo: '2026-12-18', etapa: 3, feito: .4 },
    { id: 'EA-2618', nome: 'LD 69 kV Montes Claros 3 – Bocaiúva', mun: 'Montes Claros', tipo: 'LD', ext: '31,7 km', bioma: 'Cerrado', inicio: '2026-09-14', prazo: '2027-03-12', etapa: 1, feito: .3 },
    { id: 'EA-2597', nome: 'SE Sete Lagoas 6', mun: 'Sete Lagoas', tipo: 'SE', ext: '2,8 ha', bioma: 'Cerrado', inicio: '2026-06-02', prazo: '2026-12-11', etapa: 3, feito: .8 },
    { id: 'EA-2621', nome: 'LD 138 kV Divinópolis 2 – Itaúna', mun: 'Divinópolis', tipo: 'LD', ext: '27,9 km', bioma: 'Mata Atlântica', inicio: '2026-09-28', prazo: '2027-03-26', etapa: 0, feito: .7 },
    { id: 'EA-2609', nome: 'Variante LD 138 kV Ipatinga 1', mun: 'Ipatinga', tipo: 'LD', ext: '6,1 km', bioma: 'Mata Atlântica', inicio: '2026-08-03', prazo: '2026-12-30', etapa: 2, feito: .25 },
    { id: 'EA-2615', nome: 'SE Patos de Minas 4', mun: 'Patos de Minas', tipo: 'SE', ext: '3,5 ha', bioma: 'Cerrado', inicio: '2026-09-01', prazo: '2027-02-19', etapa: 1, feito: .9 },
    { id: 'EA-2602', nome: 'LD 69 kV Paracatu – Unaí 2', mun: 'Paracatu', tipo: 'LD', ext: '44,2 km', bioma: 'Cerrado', inicio: '2026-06-22', prazo: '2026-12-04', etapa: 2, feito: .7 },
    { id: 'EA-2624', nome: 'SE Teófilo Otoni 3', mun: 'Teófilo Otoni', tipo: 'SE', ext: '2,4 ha', bioma: 'Mata Atlântica', inicio: '2026-10-19', prazo: '2027-04-09', etapa: 0, feito: .35 },
    { id: 'EA-2613', nome: 'LD 138 kV Juiz de Fora 5 – Matias Barbosa', mun: 'Juiz de Fora', tipo: 'LD', ext: '18,6 km', bioma: 'Mata Atlântica', inicio: '2026-08-24', prazo: '2027-02-05', etapa: 2, feito: .1 },
    { id: 'EA-2620', nome: 'SE Pouso Alegre 4', mun: 'Pouso Alegre', tipo: 'SE', ext: '2,9 ha', bioma: 'Mata Atlântica', inicio: '2026-09-21', prazo: '2027-03-05', etapa: 1, feito: .5 },
    { id: 'EA-2607', nome: 'LD 69 kV Janaúba – Porteirinha', mun: 'Janaúba', tipo: 'LD', ext: '29,3 km', bioma: 'Cerrado', inicio: '2026-07-20', prazo: '2027-01-08', etapa: 2, feito: .45 },
    { id: 'EA-2626', nome: 'SE Lavras 3', mun: 'Lavras', tipo: 'SE', ext: '2,2 ha', bioma: 'Cerrado', inicio: '2026-11-03', prazo: '2027-04-23', etapa: 0, feito: .15 },
    { id: 'EA-2610', nome: 'LD 138 kV Gov. Valadares 2 – Tumiritinga', mun: 'Governador Valadares', tipo: 'LD', ext: '34,8 km', bioma: 'Mata Atlântica', inicio: '2026-08-17', prazo: '2027-01-22', etapa: 2, feito: .3 }
  ].map(e => {
    // Dias restantes: o que falta da etapa atual + etapas seguintes
    const resta = key => ETAPAS.reduce((a, et, i) => a + (i < e.etapa ? 0 : i === e.etapa ? et[key] * (1 - e.feito) : et[key]), 0);
    const AJUSTE = { 'EA-2602': 20, 'EA-2609': 30, 'EA-2607': 10, 'EA-2621': 60, 'EA-2626': 60 };
    const prazo = new Date(D(e.prazo).getTime() + (AJUSTE[e.id] ?? 50) * DAY);
    const fimBase = new Date(TODAY.getTime() + resta('base') * DAY);
    const fimAssist = new Date(TODAY.getTime() + resta('assist') * DAY);
    const folga = Math.round((prazo - fimAssist) / DAY);
    const folgaBase = Math.round((prazo - fimBase) / DAY);
    const risco = folga < 0 ? 'atrasa' : folga < 15 ? 'atencao' : 'prazo';
    const decorrido = Math.round((TODAY - D(e.inicio)) / DAY);
    return { ...e, prazo, fimBase, fimAssist, folga, folgaBase, risco, decorrido, etapaNome: ETAPAS[e.etapa].nome };
  });

  // ── O estudo aberto na demo: duas versões do traçado ──
  // A cruza a APP do córrego Bom Jardim; B desvia (+1,8 km) e evita a APP
  const tracados = {
    A: {
      nome: 'Traçado A', ext: 23.4, faixa: 30, areaFaixa: 70.2,
      supressao: { 'Cerrado sentido restrito': 9.8, 'Mata de galeria (APP)': 1.2, 'Pastagem com árvores isoladas': 3.6 },
      arvores: 1284, especies: 61, volume: 412.6, erro: 8.4, parcelas: 34,
      pequi: 38, ipe: 12, cedro: 7, app: 1.2, travessias: 3, propriedades: 17, novasProps: 0
    },
    B: {
      nome: 'Variante B', ext: 25.2, faixa: 30, areaFaixa: 75.6,
      supressao: { 'Cerrado sentido restrito': 9.4, 'Mata de galeria (APP)': 0, 'Pastagem com árvores isoladas': 3.5 },
      arvores: 1162, especies: 58, volume: 371.9, erro: 8.9, parcelas: 34,
      pequi: 41, ipe: 12, cedro: 2, app: 0, travessias: 2, propriedades: 19, novasProps: 2
    }
  };
  Object.values(tracados).forEach(t => { t.supTotal = +Object.values(t.supressao).reduce((a, b) => a + b, 0).toFixed(1); });

  // Espécies do inventário (traçado A). Volumes em m³; somam o total do inventário.
  const especies = [
    { cien: 'Caryocar brasiliense', pop: 'Pequizeiro', ind: 38, vol: 31.4, status: 'imune', fam: 'Caryocaraceae' },
    { cien: 'Handroanthus serratifolius', pop: 'Ipê-amarelo', ind: 12, vol: 9.8, status: 'imune', fam: 'Bignoniaceae' },
    { cien: 'Cedrela fissilis', pop: 'Cedro', ind: 7, vol: 6.2, status: 'ameacada', fam: 'Meliaceae' },
    { cien: 'Qualea grandiflora', pop: 'Pau-terra', ind: 164, vol: 48.9, status: 'comum', fam: 'Vochysiaceae' },
    { cien: 'Dalbergia miscolobium', pop: 'Jacarandá-do-cerrado', ind: 97, vol: 27.1, status: 'comum', fam: 'Fabaceae' },
    { cien: 'Machaerium opacum', pop: 'Jacarandá-cascudo', ind: 88, vol: 24.6, status: 'comum', fam: 'Fabaceae' },
    { cien: 'Kielmeyera coriacea', pop: 'Pau-santo', ind: 81, vol: 15.3, status: 'comum', fam: 'Calophyllaceae' },
    { cien: 'Copaifera langsdorffii', pop: 'Copaíba', ind: 54, vol: 38.7, status: 'comum', fam: 'Fabaceae' },
    { cien: 'Hymenaea stigonocarpa', pop: 'Jatobá-do-cerrado', ind: 46, vol: 29.5, status: 'comum', fam: 'Fabaceae' },
    { cien: 'Tapirira guianensis', pop: 'Pau-pombo', ind: 41, vol: 22.8, status: 'comum', fam: 'Anacardiaceae' }
  ];
  const outrasInd = tracados.A.arvores - especies.reduce((a, e) => a + e.ind, 0);
  const outrasVol = +(tracados.A.volume - especies.reduce((a, e) => a + e.vol, 0)).toFixed(1);
  especies.push({ cien: `Outras ${tracados.A.especies - especies.length} espécies`, pop: '', ind: outrasInd, vol: outrasVol, status: 'comum', fam: '', outras: true });
  console.assert(especies.reduce((a, e) => a + e.ind, 0) === tracados.A.arvores, 'espécies somam as árvores');

  // Fotos de campo classificadas (ilustrativas, Wikimedia Commons)
  const fotos = [
    { src: 'pequizeiro-em-caetite-3.jpg', esp: 'Caryocar brasiliense', pop: 'Pequizeiro', conf: .96, parcela: 'P-07', status: 'imune' },
    { src: 'ipe-amarelo-de-peixoto.jpg', esp: 'Handroanthus serratifolius', pop: 'Ipê-amarelo', conf: .93, parcela: 'P-12', status: 'imune' },
    { src: 'flor-do-pequizeiro-50417051873.jpg', esp: 'Caryocar brasiliense', pop: 'Pequizeiro (flor)', conf: .91, parcela: 'P-07', status: 'imune' },
    { src: 'machaerium-amplum-fabaceae-arbusto-escandente-espinescente-0.jpg', esp: 'Machaerium sp.', pop: 'Jacarandá', conf: .71, parcela: 'P-21', status: 'revisar' }
  ];

  window.DEMO9 = { TODAY, ETAPAS, baseTotal, assistTotal, estudos, tracados, especies, fotos };
})();
