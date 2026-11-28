(() => {
  const { $, fmt, esc, pop, toast, step, spot, guide, start, router, go } = window.Demo;
  const { ETAPAS, baseTotal, assistTotal, estudos, tracados, especies, fotos } = window.DEMO9;
  const dec = (v, d = 1) => fmt.dec(v, d);

  /* ───────── Estado do estudo aberto ───────── */
  let cur = 'A', anuencia = false, assinado = false, rodando = false;
  const T = () => tracados[cur];
  const nomeT = () => cur === 'A' ? 'traçado A' : 'variante B';
  const lc1 = s => s.charAt(0).toLowerCase() + s.slice(1);

  /* ───────── Abertura ───────── */
  const noPrazo = estudos.filter(e => e.folga >= 0).length, noPrazoBase = estudos.filter(e => e.folgaBase >= 0).length;
  $('start-facts').innerHTML = `
    <div><b>${baseTotal} → ${assistTotal} dias</b><small>para elaborar um estudo</small></div>
    <div><b>${noPrazo} de ${estudos.length}</b><small>estudos no prazo interno</small></div>
    <div><b>${fmt.int(tracados.A.arvores)}</b><small>árvores no estudo aberto</small></div>
    <p class="credit">Foto: “Ipê Amarelo de Peixoto”, James Deann, CC BY-SA 4.0, via Wikimedia Commons. Todos os dados da demo são fictícios.</p>`;
  start();

  /* ───────── Carteira ───────── */
  let query = '';
  const pillRisco = e => `<span class="pill ${e.risco}">${{ prazo: 'No prazo', atencao: 'Atenção', atrasa: 'Atrasa' }[e.risco]}</span>`;
  const folgaTxt = f => `<span class="folga ${f < 0 ? 'neg' : f < 15 ? 'low' : ''}">${f > 0 ? '+' : f < 0 ? '−' : ''}${Math.abs(f)} dias</span>`;
  function renderCarteira() {
    const media = Math.round(estudos.reduce((a, e) => a + e.folga, 0) / estudos.length);
    $('carteira-sub').textContent = `${estudos.length} estudos do ciclo do PDD. Com o assistente, ${noPrazo} terminam no prazo interno; sem ele, ${noPrazoBase}.`;
    $('kpis').innerHTML = `
      <div><dt>Estudos em elaboração</dt><dd>${estudos.length}</dd></div>
      <div><dt>Tempo de elaboração por estudo</dt><dd>${assistTotal} dias<small>antes ${baseTotal}</small></dd></div>
      <div><dt>Folga média até o prazo interno</dt><dd>${media} dias</dd></div>
      <div class="lead"><dt>No prazo com o assistente</dt><dd>${fmt.pct(noPrazo / estudos.length)}<small>sem ele, ${fmt.pct(noPrazoBase / estudos.length)}</small></dd></div>`;
    const max = Math.max(...ETAPAS.map(e => e.base));
    $('stages').innerHTML = ETAPAS.map(e => `<li>
      <span class="lbl">${e.nome}<small>${e.base === e.assist ? 'o campo não muda' : `${fmt.pct(1 - e.assist / e.base)} menos`}</small></span>
      <span class="b"><i style="width:${e.base / max * 100}%"></i><span>${e.base} dias</span></span>
      <span class="b a"><i style="width:${e.assist / max * 100}%"></i><span>${e.assist} dias</span></span></li>`).join('');
    $('stages-total').innerHTML = `<span>Estudo completo: ${baseTotal} dias antes, ${assistTotal} com o assistente</span><b>${fmt.pct(1 - assistTotal / baseTotal)} menos</b>`;
    const risk = estudos.filter(e => e.risco !== 'prazo').sort((a, b) => a.folga - b.folga);
    $('risks').innerHTML = risk.map(e => `<li><b>${e.nome}</b><span class="why">${e.etapaNome} · conclusão prevista em ${fmt.dia(e.fimAssist)}, prazo ${fmt.dia(e.prazo)}</span> ${folgaTxt(e.folga)} ${pillRisco(e)}</li>`).join('');
    $('nav-risco').textContent = risk.length;
    renderTabela();
  }
  function renderTabela() {
    const q = query.trim().toLowerCase();
    const rows = estudos.filter(e => !q || [e.nome, e.mun, e.id, e.bioma].some(x => x.toLowerCase().includes(q))).sort((a, b) => a.folga - b.folga);
    $('prazos-sub').textContent = q ? `${rows.length} de ${estudos.length} estudos para “${q}”` : 'Ordenados pela folga: primeiro os que precisam de ação';
    $('t-estudos').innerHTML = rows.length ? `<thead><tr><th>Estudo</th><th class="m">Etapa atual</th><th class="num m">Conclusão prevista</th><th class="num s">Prazo interno</th><th class="num s">Folga</th><th class="s">Situação</th></tr></thead>
      <tbody>${rows.map(e => `<tr${e.principal ? ' class="principal"' : ''}>
        <td><b class="idn">${e.nome}</b>${e.principal ? '<button class="openlink" data-open type="button">Abrir estudo</button>' : ''}<span class="two">${e.id} · ${e.mun} · ${e.bioma} · ${e.ext}</span>${pop([
          ['m', 'Etapa', e.etapaNome], ['m', 'Conclusão prevista', fmt.data(e.fimAssist)], ['s', 'Prazo interno', fmt.data(e.prazo)], ['s', 'Folga', folgaTxt(e.folga)], ['s', 'Situação', pillRisco(e)]])}</td>
        <td class="m">${e.etapaNome}</td><td class="num m">${fmt.data(e.fimAssist)}</td><td class="num s">${fmt.data(e.prazo)}</td><td class="num s">${folgaTxt(e.folga)}</td><td class="s">${pillRisco(e)}</td></tr>`).join('')}</tbody>`
      : `<tbody><tr><td>Nenhum estudo encontrado para “${esc(query)}”.</td></tr></tbody>`;
  }
  $('t-estudos').addEventListener('click', e => { if (e.target.closest('[data-open]')) location.hash = '#estudo'; });
  $('q').addEventListener('input', e => { query = e.target.value; if (location.hash !== '#carteira' && location.hash !== '') location.hash = '#carteira'; renderTabela(); });

  /* ───────── Estudo: texto gerado a partir dos dados ───────── */
  // m() marca um dado de campo no texto; se o valor mudou entre A e B, ganha o destaque de alteração
  const val = (k, t) => ({ ext: dec(t.ext), area: dec(t.areaFaixa), props: t.propriedades, trav: t.travessias, sup: dec(t.supTotal), parc: t.parcelas, arv: fmt.int(t.arvores), esp: t.especies, vol: dec(t.volume), erro: dec(t.erro), app: dec(t.app), pequi: t.pequi, ipe: t.ipe, cedro: t.cedro, comp: dec((t.pequi + t.ipe + t.cedro) * 0.04) }[k]);
  const m = (k, src, suf = '') => { const v = val(k, T()); const changed = cur === 'B' && val(k, tracados.A) !== val(k, tracados.B); return `<mark class="${changed ? 'chg' : ''}" title="Fonte: ${src}">${v}${suf}</mark>`; };
  const SECOES = [
    { id: 's-car', t: 'Caracterização do empreendimento', keys: ['ext', 'area', 'props', 'trav'], txt: () => `<p>Linha de distribuição de 138 kV entre as subestações Araguari e Uberlândia 9, com ${m('ext', 'projeto de engenharia', ' km')} de extensão e faixa de servidão de 30 m, o que soma ${m('area', 'projeto de engenharia', ' ha')}. O traçado atravessa ${m('props', 'cadastro fundiário')} propriedades rurais em Araguari e Uberlândia e ${m('trav', 'base hidrográfica do IGAM')} cursos d'água.</p>`, src: () => `Projeto de engenharia, ${nomeT()} · cadastro fundiário` },
    { id: 's-fis', t: 'Diagnóstico do meio físico', keys: ['trav'], txt: () => `<p>A faixa está nos chapadões do Triângulo Mineiro, em relevo suave ondulado sobre latossolos vermelhos, na bacia do rio Araguari. ${cur === 'A' ? 'O córrego Bom Jardim e dois afluentes são cruzados pela faixa.' : '<mark class="chg" title="Fonte: variante B do traçado">Apenas dois afluentes do córrego Bom Jardim são cruzados pela faixa</mark>.'} Não há cavidades naturais nem áreas de recarga cadastradas no trecho.</p>`, src: () => 'Base geológica e pedológica estadual · base hidrográfica do IGAM' },
    { id: 's-flo', t: 'Diagnóstico do meio biótico: flora', keys: ['sup'], txt: () => `<p>A vegetação nativa na faixa é de Cerrado sentido restrito, com mata de galeria ao longo dos cursos d'água. A supressão necessária é de ${m('sup', 'levantamento de campo', ' ha')}: ${Object.entries(T().supressao).filter(([, v]) => v > 0).map(([k, v]) => `${dec(v)} ha de ${lc1(k)}`).join(', ')}.</p>`, src: () => 'Levantamento de campo, 13 a 31 de outubro' },
    { id: 's-inv', t: 'Inventário florestal', keys: ['arv', 'esp', 'vol', 'erro'], txt: () => `<p>O inventário amostrou ${m('parc', 'planilha de campo')} parcelas de 20 × 50 m e mediu ${m('arv', 'planilha de campo')} indivíduos de ${m('esp', 'planilha de campo')} espécies, com volume total de ${m('vol', 'processamento do inventário', ' m³')}.</p><p>O erro amostral foi de ${m('erro', 'processamento do inventário', '%')} a 90% de probabilidade, abaixo do limite de 10% exigido para o estudo.</p>`, src: () => 'Planilha de campo importada em 24/11 · processamento automático' },
    { id: 's-app', t: 'Áreas de Preservação Permanente', keys: ['app'], txt: () => cur === 'A'
      ? `<p>O traçado intercepta ${m('app', 'sobreposição com a base de APP')} ha de Área de Preservação Permanente na mata de galeria do córrego Bom Jardim. A intervenção exige justificativa de inexistência de alternativa técnica e locacional.</p>`
      : `<p><mark class="chg" title="Fonte: variante B do traçado">A variante B desvia da mata de galeria do córrego Bom Jardim e não intervém em Área de Preservação Permanente.</mark> As travessias restantes são feitas por alteamento dos cabos, sem supressão nas margens.</p>`, src: () => 'Sobreposição do traçado com a base de APP e hidrografia' },
    { id: 's-pro', t: 'Espécies protegidas e ameaçadas', keys: ['pequi', 'ipe', 'cedro'], txt: () => `<p>Foram identificados ${m('pequi', 'inventário florestal')} pequizeiros e ${m('ipe', 'inventário florestal')} ipês-amarelos, espécies imunes de corte em Minas Gerais, cuja supressão em obra de utilidade pública depende de autorização e de plantio compensatório. Há também ${m('cedro', 'inventário florestal')} cedros (Cedrela fissilis), espécie vulnerável na lista nacional de espécies ameaçadas.</p>`, src: () => 'Inventário florestal · lista estadual de imunes de corte · lista nacional de ameaçadas' },
    { id: 's-mit', t: 'Medidas mitigadoras', keys: [], txt: () => `<p>Supressão restrita à faixa de serviço e às praças de torre; afugentamento de fauna antes do corte; destinação do material lenhoso aos proprietários; recomposição das áreas de apoio com espécies nativas do Cerrado e monitoramento por dois anos.</p>`, src: () => 'Modelo padrão da CEMIG, ajustado ao bioma' },
    { id: 's-com', t: 'Compensação ambiental', keys: ['pequi', 'ipe', 'cedro', 'comp', 'app'], txt: () => `<p>A compensação prevê o plantio de mudas nativas pelos ${m('pequi', 'inventário florestal')} pequizeiros, ${m('ipe', 'inventário florestal')} ipês-amarelos e ${m('cedro', 'inventário florestal')} cedros suprimidos, em ${m('comp', 'cálculo de compensação', ' ha')} a definir com o órgão ambiental${T().app > 0 ? `, além da recomposição de ${m('app', 'sobreposição com a base de APP', ' ha')} de APP` : ''}.</p>`, src: () => 'Cálculo a partir do inventário' }
  ];
  const changedSec = s => cur === 'B' && s.keys.some(k => val(k, tracados.A) !== val(k, tracados.B));

  function checklist() {
    const t = T();
    return [
      { t: 'Mapa georreferenciado da área de intervenção', ok: true, sub: `${dec(t.areaFaixa)} ha na faixa de servidão` },
      { t: 'Inventário com erro amostral de até 10%', ok: t.erro <= 10, sub: `${dec(t.erro)}% a 90% de probabilidade` },
      { t: 'Espécies com status de ameaça', ok: true, sub: `${t.especies} espécies conferidas` },
      { t: 'Imunes de corte identificados', ok: true, sub: `${t.pequi} pequizeiros e ${t.ipe} ipês-amarelos` },
      cur === 'A'
        ? { t: 'Justificativa de alternativa locacional para APP', ok: false, sub: `Falta para ${dec(t.app)} ha de mata de galeria`, sec: 's-app' }
        : { t: 'Intervenção em APP', na: true, sub: 'Não se aplica: a variante evita a APP' },
      { t: 'Medidas mitigadoras e recomposição', ok: true, sub: 'Seção completa' },
      cur === 'B' && !anuencia
        ? { t: 'Autorização de acesso dos proprietários', ok: false, sub: `${t.novasProps} propriedades novas no trecho da variante`, act: 'anuencia', sec: 's-car' }
        : { t: 'Autorização de acesso dos proprietários', ok: true, sub: `${t.propriedades} propriedades com acesso autorizado` }
    ];
  }

  function renderEstudo() {
    const t = T();
    $('estudo-sub').textContent = `Projeto de Intervenção Ambiental · Cerrado · ${dec(t.ext)} km · ${nomeT()} · etapa de redação`;
    // Aviso de traçado
    if (rodando) return;
    $('notice').className = 'notice' + (cur === 'B' ? ' ok' : '');
    $('notice').innerHTML = cur === 'A'
      ? `<p><b>A engenharia publicou a variante B do traçado em 26/11.</b> São 1,8 km a mais para desviar da APP do córrego Bom Jardim, com o estudo já em redação.</p><button class="btn small" id="apply" type="button">Aplicar a variante B ao estudo</button>`
      : `<p><b>Estudo atualizado para a variante B em 41 segundos.</b> ${SECOES.filter(changedSec).length} seções reescritas e o inventário recalculado. Feita à mão, essa revisão leva cerca de três semanas.</p><button class="linkbtn" id="revert" type="button">Voltar ao traçado A</button>`;
    // Sumário
    const items = checklist();
    const pendSec = new Set(items.filter(i => !i.ok && !i.na && i.sec).map(i => i.sec));
    $('outline').innerHTML = SECOES.map(s => `<li class="${pendSec.has(s.id) ? 'pend' : changedSec(s) ? 'chg' : ''}"><a href="#${s.id}" data-sec="${s.id}"><span>${s.t}<small>${pendSec.has(s.id) ? 'Pendência no termo' : changedSec(s) ? 'Atualizada com a variante' : 'Gerada dos dados'}</small></span></a></li>`).join('');
    // Documento
    $('doc').innerHTML = SECOES.map(s => `<section id="${s.id}"><h3>${s.t}</h3>${s.txt()}<span class="src">Fonte: ${s.src()}</span></section>`).join('');
    // Números
    const A = tracados.A;
    const num = (l, v, a, unit = '', goodDown = true) => {
      const d = cur === 'B' ? +(v - a).toFixed(1) : 0;
      const cls = d === 0 ? 'neu' : (d < 0) === goodDown ? 'good' : 'bad';
      return `<dt>${l}</dt><dd>${typeof v === 'number' && !Number.isInteger(v) ? dec(v) : fmt.int(v)}${unit}${cur === 'B' && d !== 0 ? `<span class="delta ${cls}">${d > 0 ? '+' : '−'}${Number.isInteger(d) ? Math.abs(d) : dec(Math.abs(d))}</span>` : ''}</dd>`;
    };
    $('nums').innerHTML = num('Extensão', t.ext, A.ext, ' km', true) + num('Área de supressão', t.supTotal, A.supTotal, ' ha') + num('Árvores a suprimir', t.arvores, A.arvores) + num('Pequizeiros', t.pequi, A.pequi) + num('Ipês-amarelos', t.ipe, A.ipe) + num('Cedros', t.cedro, A.cedro) + num('APP afetada', t.app, A.app, ' ha');
    // Termo de referência
    const conta = items.filter(i => !i.na), ok = conta.filter(i => i.ok).length;
    $('tr-pct').textContent = fmt.pct(ok / conta.length);
    $('tr-bar').style.width = `${ok / conta.length * 100}%`;
    $('checklist').innerHTML = items.map(i => `<li class="${i.na ? 'na' : i.ok ? '' : 'pend'}"><span>${i.t}<small>${i.sub}</small>${i.act ? '<button class="linkbtn" data-act="anuencia" type="button">Registrar autorização recebida</button>' : ''}</span></li>`).join('')
      + `<li class="${assinado ? '' : 'pend'}"><span>Assinatura do responsável técnico<small>${assinado ? 'Assinado hoje; pronto para protocolo' : 'Feita por uma pessoa, depois das demais conferências'}</small></span></li>`;
    $('sign').disabled = assinado || ok < conta.length;
    $('sign').textContent = assinado ? 'Pronto para protocolo' : 'Assinar e gerar para protocolo';
  }

  // A variante do traçado chega no meio da redação
  $('notice').addEventListener('click', e => {
    if (e.target.id === 'apply') aplicar('B');
    if (e.target.id === 'revert') { cur = 'A'; anuencia = false; assinado = false; renderEstudo(); renderInventario(); toast('Estudo de volta ao traçado A.'); }
  });
  function aplicar(v) {
    if (rodando) return;
    rodando = true;
    const etapas = ['Recalculando a área de supressão na nova faixa', 'Reprocessando as 34 parcelas do inventário', 'Reescrevendo as seções afetadas', 'Reconferindo o termo de referência'];
    $('notice').className = 'notice';
    $('notice').innerHTML = `<div style="flex:1"><p><b>Aplicando a variante B ao estudo</b></p><ul class="run">${etapas.map(t => `<li>${t}</li>`).join('')}</ul></div>`;
    const lis = [...$('notice').querySelectorAll('.run li')];
    lis.forEach((li, i) => { setTimeout(() => li.classList.add('on'), i * 650); setTimeout(() => { li.classList.remove('on'); li.classList.add('ok'); }, i * 650 + 580); });
    setTimeout(() => {
      rodando = false; cur = v; assinado = false;
      renderEstudo(); renderInventario(); step('tracado');
      $('estudo-fresh').textContent = `Atualizado às ${fmt.hora(new Date())}`;
      toast(`<b>${SECOES.filter(changedSec).length} seções</b> reescritas para a variante B. Uma pendência nova no termo de referência.`);
    }, lis.length * 650 + 200);
  }
  $('outline').addEventListener('click', e => { const a = e.target.closest('[data-sec]'); if (!a) return; e.preventDefault(); const s = $(a.dataset.sec); $('doc').scrollTo({ top: s.offsetTop - $('doc').offsetTop - 8, behavior: 'smooth' }); spot(s); });
  $('checklist').addEventListener('click', e => { if (e.target.dataset.act === 'anuencia') { anuencia = true; renderEstudo(); toast('Autorização de acesso das 2 propriedades registrada.'); } });
  $('sign').addEventListener('click', () => { assinado = true; renderEstudo(); step('tr'); toast('Estudo assinado e gerado para protocolo. <b>Termo de referência 100% conferido.</b>'); });

  /* ───────── Inventário ───────── */
  const especiesDe = () => {
    if (cur === 'A') return especies;
    const t = T(), prot = { 'Caryocar brasiliense': t.pequi, 'Handroanthus serratifolius': t.ipe, 'Cedrela fissilis': t.cedro };
    const protA = especies.filter(e => prot[e.cien] !== undefined);
    const comunsA = especies.filter(e => prot[e.cien] === undefined);
    const protB = protA.map(e => ({ ...e, ind: prot[e.cien], vol: +(e.vol / e.ind * prot[e.cien]).toFixed(1) }));
    const indRest = t.arvores - protB.reduce((a, e) => a + e.ind, 0), volRest = t.volume - protB.reduce((a, e) => a + e.vol, 0);
    const fI = indRest / comunsA.reduce((a, e) => a + e.ind, 0), fV = volRest / comunsA.reduce((a, e) => a + e.vol, 0);
    const comB = comunsA.map(e => ({ ...e, ind: Math.round(e.ind * fI), vol: +(e.vol * fV).toFixed(1) }));
    const last = comB[comB.length - 1];
    last.ind += indRest - comB.reduce((a, e) => a + e.ind, 0);
    last.vol = +(last.vol + volRest - comB.reduce((a, e) => a + e.vol, 0)).toFixed(1);
    last.cien = `Outras ${t.especies - especies.length + 1} espécies`;
    return [...protB, ...comB];
  };
  const STATUS = { imune: 'Imune de corte em MG', ameacada: 'Ameaçada (vulnerável)', comum: 'Sem restrição' };
  const EXIGE = { imune: 'Autorização e plantio compensatório', ameacada: 'Justificativa técnica e compensação', comum: '—' };
  let classificadas = false, confirmada = false;
  function renderInventario() {
    const t = T(), esp = especiesDe();
    console.assert(esp.reduce((a, e) => a + e.ind, 0) === t.arvores, 'espécies somam as árvores', cur);
    $('inv-sub').textContent = `${fmt.int(t.arvores)} árvores medidas em ${t.parcelas} parcelas no ${nomeT()}; erro amostral de ${dec(t.erro)}%, dentro do limite de 10%.`;
    const prot = t.pequi + t.ipe + t.cedro;
    $('inv-kpis').innerHTML = `
      <div><dt>Árvores medidas</dt><dd>${fmt.int(t.arvores)}</dd></div>
      <div><dt>Espécies</dt><dd>${t.especies}</dd></div>
      <div><dt>Volume total</dt><dd>${dec(t.volume)}<small>m³</small></dd></div>
      <div class="lead"><dt>Indivíduos protegidos por lei</dt><dd>${prot}<small>${t.pequi} pequi · ${t.ipe} ipê · ${t.cedro} cedro</small></dd></div>`;
    const tot = esp.reduce((a, e) => ({ ind: a.ind + e.ind, vol: a.vol + e.vol }), { ind: 0, vol: 0 });
    $('t-especies').innerHTML = `<thead><tr><th>Espécie</th><th class="num s">Indivíduos</th><th class="num m">Volume (m³)</th><th class="s">Situação legal</th><th class="m">Exigência</th></tr></thead>
      <tbody>${esp.map(e => `<tr><td>${e.outras ? `<span class="idn">${e.cien}</span>` : `<i class="sci idn">${e.cien}</i><span class="two">${e.pop}</span>`}${pop([['s', 'Indivíduos', fmt.int(e.ind)], ['m', 'Volume', `${dec(e.vol)} m³`], ['s', 'Situação legal', `<span class="pill ${e.status}">${STATUS[e.status]}</span>`], ['m', 'Exigência', EXIGE[e.status]]])}</td>
        <td class="num s">${fmt.int(e.ind)}</td><td class="num m">${dec(e.vol)}</td><td class="s"><span class="pill ${e.status}">${STATUS[e.status]}</span></td><td class="m">${EXIGE[e.status]}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total${pop([['s', 'Indivíduos', fmt.int(tot.ind)], ['m', 'Volume', `${dec(tot.vol)} m³`]])}</td><td class="num s">${fmt.int(tot.ind)}</td><td class="num m">${dec(tot.vol)}</td><td class="s"></td><td class="m"></td></tr></tfoot>`;
    // Fitofisionomias
    const cores = ['var(--brand)', 'var(--green-400)', '#C5CFCA'];
    const ents = Object.entries(t.supressao);
    $('fito-sub').textContent = `${dec(t.supTotal)} ha de supressão no ${nomeT()}`;
    $('fito').innerHTML = ents.filter(([, v]) => v > 0).map(([k, v], i) => `<span style="flex:${v};background:${cores[ents.findIndex(x => x[0] === k)]}"></span>`).join('');
    $('fito').setAttribute('aria-label', ents.map(([k, v]) => `${k}: ${dec(v)} ha`).join(', '));
    $('fito-legend').innerHTML = ents.map(([k, v], i) => `<tr><td><span class="dot" style="background:${cores[i]}"></span>${k}</td><td class="num">${dec(v)} ha</td><td class="num pct">${fmt.pct(v / t.supTotal)}</td></tr>`).join('');
    renderFotos();
  }
  function renderFotos() {
    $('fotos-sub').textContent = classificadas ? `${fotos.length} fotos classificadas; ${confirmada ? 'todas conferidas' : '1 pede conferência humana'}` : `${fotos.length} fotos da parcela aguardando classificação`;
    $('classify').hidden = classificadas;
    $('photos').innerHTML = fotos.map((f, i) => {
      const rev = f.status === 'revisar' && !confirmada;
      const esp = f.status === 'revisar' && confirmada ? 'Machaerium opacum' : f.esp;
      const pp = f.status === 'revisar' && confirmada ? 'Jacarandá-cascudo' : f.pop;
      return `<div class="photo${classificadas ? '' : ' wait'}" data-i="${i}"><figure><img src="../../assets/${f.src}" alt="Foto de campo: ${classificadas ? pp : 'aguardando classificação'}" loading="lazy"><span class="scan"></span></figure>
        ${classificadas ? `<p><i>${esp}</i> · ${pp}</p><div class="meta"><span>Parcela ${f.parcela} · confiança ${fmt.pct(f.conf)}</span>${rev ? '<button class="linkbtn" data-act="confirmar" type="button">Confirmar espécie</button>' : `<span class="pill ${f.status === 'revisar' ? 'comum' : f.status}">${f.status === 'imune' ? 'Imune de corte' : 'Conferida'}</span>`}</div>` : `<p class="muted">Parcela ${f.parcela}</p>`}</div>`;
    }).join('');
  }
  $('classify').addEventListener('click', () => {
    const ps = [...$('photos').querySelectorAll('.photo')];
    $('classify').disabled = true;
    ps.forEach((p, i) => setTimeout(() => p.classList.add('scanning'), i * 450));
    setTimeout(() => { classificadas = true; renderFotos(); step('fotos'); toast('<b>4 fotos</b> classificadas: 3 imunes de corte reconhecidas, 1 enviada para conferência.'); }, ps.length * 450 + 700);
  });
  $('photos').addEventListener('click', e => { if (e.target.dataset.act === 'confirmar') { confirmada = true; renderFotos(); toast('Espécie confirmada pelo técnico: Machaerium opacum.'); } });

  /* ───────── Rotas e roteiro ───────── */
  const route = router(['carteira', 'estudo', 'inventario'], v => {
    if (v === 'carteira') step('carteira');
    if (v === 'inventario') step('protegidas');
  });
  guide({
    carteira: () => go('carteira', () => spot($('risks').closest('.panel'))),
    tracado: () => go('estudo', () => spot($('notice'))),
    tr: () => go('estudo', () => spot($('tr-panel'))),
    fotos: () => go('inventario', () => spot($('fotos-panel'))),
    protegidas: () => go('inventario', () => spot($('t-especies').closest('.panel')))
  });
  renderCarteira(); renderEstudo(); renderInventario(); route();
})();
