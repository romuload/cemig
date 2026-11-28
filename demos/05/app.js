(() => {
  const { $, fmt, esc, pop, toast, step, spot, guide, start, router, go } = window.Demo;
  const D = window.DEMO5;
  const { ETAPAS, REGIOES, ocorrencias, curva, restabelecidas, precisao, prever, modelo, filaPos, MIN } = D;
  const H = fmt.hora;
  let now = new Date(D.NOW0);
  const abertas = () => ocorrencias.filter(o => !o.fim);
  const between = (a, b) => a + Math.random() * (b - a);

  /* ───────── Abertura ───────── */
  const cliSem = () => abertas().reduce((a, o) => a + o.clientes, 0);
  $('start-facts').innerHTML = `
    <div><b>${abertas().length}</b><small>ocorrências abertas no temporal</small></div>
    <div><b>${fmt.int(cliSem())}</b><small>clientes sem energia agora</small></div>
    <div><b>${precisao.mediaModelo} min</b><small>de erro médio; à mão, ${precisao.mediaManual} min</small></div>
    <p class="credit">Foto: “Relâmpago entre nuvens”, Marciovinicius, CC BY-SA 4.0, via Wikimedia Commons. Todos os dados da demo são fictícios.</p>`;
  start();

  /* ───────── Temporal agora ───────── */
  const tempestade = new Set();
  function renderAgora() {
    const ab = abertas(), cli = cliSem();
    const ult = ab.reduce((m, o) => (!m || o.prev.fim > m.prev.fim ? o : m), null);
    $('clock').textContent = H(now); $('clock2').textContent = H(now);
    $('agora-sub').textContent = `${ab.length} ocorrências abertas e ${fmt.int(cli)} clientes sem energia. A última previsão é ${H(ult.prev.fim)}, em ${ult.bairro}, ${ult.mun}.`;
    const avisados = ab.filter(o => o.avisos > 0).reduce((a, o) => a + o.clientes, 0);
    $('kpis').innerHTML = `
      <div><dt>Ocorrências abertas</dt><dd>${ab.length}</dd></div>
      <div><dt>Clientes sem energia</dt><dd>${fmt.int(cli)}</dd></div>
      <div><dt>Restabelecidas desde 16:20</dt><dd>${restabelecidas.n}<small>erro médio de ${restabelecidas.erroMedio} min</small></dd></div>
      <div class="lead"><dt>Clientes avisados com a previsão</dt><dd>${fmt.pct(avisados / cli)}<small>${fmt.int(avisados)} clientes</small></dd></div>`;
    $('nav-oc').textContent = ab.length;
    renderCurva(); renderMapa(); renderMun();
  }
  function renderCurva() {
    const labels = curva.labels.map(H), values = [...curva.values];
    const hoje = labels.length - 1;
    // Depois de agora: clientes ainda sem energia segundo as previsões abertas
    for (let t = new Date(curva.labels[hoje].getTime() + 10 * MIN); t <= new Date('2026-11-28T00:00:00-03:00'); t = new Date(t.getTime() + 10 * MIN)) {
      labels.push(H(t)); values.push(abertas().filter(o => o.prev.fim > t).reduce((a, o) => a + o.clientes, 0));
    }
    const xAt = labels.map((l, i) => l.endsWith(':00') || l.endsWith(':30') && false ? i : -1).filter(i => i >= 0);
    $('ch-curva').innerHTML = '';
    Charts.line($('ch-curva'), { labels, series: [{ name: 'Clientes sem energia', values }], today: hoje, todayLabel: `Agora ${H(now)}`, height: 230, format: v => `${fmt.int(v)} clientes`, tickFormat: v => fmt.int(v), xAt });
  }
  function renderMapa() {
    const M = window.MAPA_RMBH, ab = abertas();
    const max = Math.max(...ab.map(o => o.clientes));
    const R = n => 8 + Math.sqrt(n / max) * 34;
    $('mapa').innerHTML = `<svg viewBox="-10 -10 ${M.w + 20} ${M.h + 20}" role="img" aria-label="Mapa da Grande BH com as ocorrências abertas">
      ${M.mun.map(m => `<path class="mun${tempestade.has(m.nome) ? ' storm' : ''}" data-mun="${m.nome}" d="${m.d}"/>`).join('')}
      <g id="dots"></g>
      ${M.mun.map(m => `<text class="lbl" x="${m.c[0]}" y="${m.c[1]}" text-anchor="middle">${m.nome === 'Ribeirão das Neves' ? 'R. das Neves' : m.nome}</text>`).join('')}</svg>`;
    const svg = $('mapa').querySelector('svg');
    // Cada ocorrência cai num ponto dentro do seu município
    const dots = [...ab].sort((a, b) => b.clientes - a.clientes).map(o => {
      if (!o.xy) {
        const path = svg.querySelector(`path[data-mun="${o.mun}"]`), mm = M.mun.find(m => m.nome === o.mun), bb = path.getBBox();
        let x = mm.c[0], y = mm.c[1];
        for (let k = 0; k < 40; k++) {
          const cx = mm.c[0] + (o.pos[0] - .5) * bb.width * (1 - k / 45), cy = mm.c[1] + (o.pos[1] - .5) * bb.height * (1 - k / 45);
          const p = svg.createSVGPoint(); p.x = cx; p.y = cy;
          if (path.isPointInFill(p)) { x = cx; y = cy; break; }
        }
        o.xy = [x, y];
      }
      return `<circle class="${o.etapa === 0 ? 'c0' : 'c1'}${o.nova ? ' nova' : ''}" cx="${o.xy[0].toFixed(1)}" cy="${o.xy[1].toFixed(1)}" r="${R(o.clientes).toFixed(1)}" data-id="${o.id}" tabindex="0" aria-label="${o.id}, ${o.bairro}: ${fmt.int(o.clientes)} clientes, previsão ${H(o.prev.fim)}"></circle>`;
    }).join('');
    svg.querySelector('#dots').innerHTML = dots;
    const top = [...ab].sort((a, b) => b.clientes - a.clientes)[0];
    cap(top.id);
  }
  const cap = id => {
    const o = ocorrencias.find(x => x.id === id);
    document.querySelectorAll('#mapa circle').forEach(c => c.classList.toggle('hi', c.dataset.id === id));
    $('map-cap').innerHTML = `<b>${o.id}</b> · ${o.bairro}, ${o.mun}: ${fmt.int(o.clientes)} clientes, ${ETAPAS[o.etapa].toLowerCase()}, previsão ${H(o.prev.fim)}. <button class="linkbtn" data-goto="${o.id}" type="button">Abrir</button>`;
  };
  $('mapa').addEventListener('mouseover', e => { const c = e.target.closest('circle'); if (c) cap(c.dataset.id); });
  $('mapa').addEventListener('focusin', e => { const c = e.target.closest('circle'); if (c) cap(c.dataset.id); });
  $('mapa').addEventListener('click', e => { const c = e.target.closest('circle'); if (c) abrir(c.dataset.id); });
  $('map-cap').addEventListener('click', e => { if (e.target.dataset.goto) abrir(e.target.dataset.goto); });
  function renderMun() {
    const grupos = {};
    abertas().forEach(o => { const g = grupos[o.mun] ||= { mun: o.mun, n: 0, cli: 0, ult: null }; g.n++; g.cli += o.clientes; if (!g.ult || o.prev.fim > g.ult) g.ult = o.prev.fim; });
    const rows = Object.values(grupos).sort((a, b) => b.cli - a.cli);
    $('t-mun').innerHTML = `<thead><tr><th>Município</th><th class="num s">Ocorrências</th><th class="num s">Clientes sem energia</th><th class="num m">Última previsão</th></tr></thead>
      <tbody>${rows.map(g => `<tr><td><span class="idn">${g.mun}</span>${tempestade.has(g.mun) ? '<span class="two">Nova célula de tempestade</span>' : ''}${pop([['s', 'Ocorrências', g.n], ['s', 'Clientes sem energia', fmt.int(g.cli)], ['m', 'Última previsão', H(g.ult)]])}</td><td class="num s">${g.n}</td><td class="num s">${fmt.int(g.cli)}</td><td class="num m">${H(g.ult)}</td></tr>`).join('')}</tbody>`;
  }

  /* ───────── Nova célula de tempestade ───────── */
  $('cell').addEventListener('click', () => {
    const muns = ['Contagem', 'Betim', 'Ibirité'];
    muns.forEach(m => tempestade.add(m));
    const antes = new Map(abertas().filter(o => o.regiao === 'Oeste' && o.etapa === 0).map(o => [o.id, o.prev.fim]));
    const novas = [];
    for (let i = 0; i < 9; i++) {
      const o = D.nova(muns[i % 3], now, 0, Math.round(between(1, 8)));
      o.nova = true; o.tipo = i % 3 === 0 ? 'poste' : 'arvore'; o.tipoNome = D.TIPOS[o.tipo].nome; o.clientes = Math.round(between(1300, 2600) / 10) * 10; novas.push(o);
    }
    novas.forEach(o => { o.prev = prever(o, now); o.historico = [{ ...o.prev, etapa: 0 }]; o.avisos = 1; });
    // As novas, com mais clientes, passam à frente na fila Oeste: as previsões de quem espera são refeitas
    let refeitas = 0, avisados = novas.reduce((a, o) => a + o.clientes, 0);
    antes.forEach((fimAntes, id) => {
      const o = ocorrencias.find(x => x.id === id);
      const p = prever(o, now);
      if (Math.abs(p.fim - fimAntes) / MIN >= 15) { refeitas++; avisados += o.clientes; o.avisos++; o.historico.push({ ...p, etapa: 0 }); o.prev = p; }
    });
    curva.labels.push(new Date(now.getTime() + 1)); curva.values.push(cliSem());
    $('cell').disabled = true; $('cell').textContent = 'Célula registrada às ' + H(now);
    step('celula');
    renderAgora(); if (!$('v-ocorrencias').hidden) renderQueue();
    toast(`<b>9 ocorrências novas</b> em Contagem, Betim e Ibirité, todas com previsão já enviada.${refeitas ? ` ${refeitas} ${refeitas > 1 ? 'previsões da fila Oeste foram refeitas' : 'previsão da fila Oeste foi refeita'} porque as novas passaram à frente.` : ''} ${fmt.int(avisados)} clientes avisados.`);
  });

  /* ───────── Ocorrências ───────── */
  let filtro = 'todas', ordem = 'cli', sel = null, query = '';
  const etPill = o => `<span class="pill e${o.etapa}">${ETAPAS[o.etapa]}</span>`;
  const faixaTxt = p => `entre ${H(p.de)} e ${H(p.ate)}`;
  function lista() {
    const q = query.trim().toLowerCase();
    const rows = ocorrencias.filter(o => (filtro === 'todas' ? true : filtro === 'aguardando' ? o.etapa === 0 && !o.fim : filtro === 'atendimento' ? o.etapa > 0 && !o.fim : !!o.fim)
      && (!q || [o.id, o.bairro, o.mun, o.alimentador].some(x => x.toLowerCase().includes(q))));
    const by = { cli: (a, b) => b.clientes - a.clientes, fim: (a, b) => b.prev.fim - a.prev.fim, ini: (a, b) => b.inicio - a.inicio }[ordem];
    return rows.sort((a, b) => (!!a.fim - !!b.fim) || by(a, b));
  }
  function renderQueue() {
    const ab = abertas();
    const c = { todas: ocorrencias.length, aguardando: ab.filter(o => o.etapa === 0).length, atendimento: ab.filter(o => o.etapa > 0).length, restabelecidas: ocorrencias.filter(o => o.fim).length };
    $('oc-sub').textContent = `${ab.length} abertas, ${c.aguardando} aguardando equipe. A previsão é refeita a cada registro da equipe e o cliente é avisado quando ela muda 15 minutos ou mais.`;
    $('clock2').textContent = H(now);
    $('qtabs').innerHTML = [['todas', 'Todas'], ['aguardando', 'Aguardando equipe'], ['atendimento', 'Em atendimento'], ['restabelecidas', 'Restabelecidas']].filter(([k]) => k !== 'restabelecidas' || c.restabelecidas)
      .map(([k, l]) => `<button role="tab" aria-selected="${k === filtro}" data-k="${k}">${l}<span>${c[k]}</span></button>`).join('');
    const rows = lista();
    if (!sel || !rows.some(o => o.id === sel)) sel = rows[0]?.id || null;
    $('qtable').innerHTML = rows.length ? `<table class="data"><thead><tr><th>Ocorrência</th><th class="m">Defeito</th><th class="num s">Clientes</th><th class="m">Etapa</th><th class="num s">Previsão</th></tr></thead>
      <tbody>${rows.map(o => `<tr tabindex="0" data-id="${o.id}" aria-selected="${o.id === sel}"${o.nova ? ' class="new"' : ''}>
        <td class="first"><span class="idn">${o.id}</span><span class="two">${o.bairro}, ${o.mun}</span>${pop([['m', 'Defeito', o.tipoNome], ['s', 'Clientes', fmt.int(o.clientes)], ['m', 'Etapa', etPill(o)], ['s', 'Previsão', o.fim ? `voltou às ${H(o.fim)}` : `<b>${H(o.prev.fim)}</b> (${faixaTxt(o.prev)})`]])}</td>
        <td class="m">${o.tipoNome}</td><td class="num s">${fmt.int(o.clientes)}</td><td class="m">${etPill(o)}</td>
        <td class="num s"><span class="prev">${o.fim ? `<b>${H(o.fim)}</b><small>restabelecida</small>` : `<b>${H(o.prev.fim)}</b><small>${faixaTxt(o.prev)}</small>`}</span></td></tr>`).join('')}</tbody></table>
      <p class="qcount">${rows.length} ocorrências</p>` : `<p class="qcount">Nenhuma ocorrência para “${esc(query)}”.</p>`;
    renderCase();
  }
  $('qtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { filtro = b.dataset.k; renderQueue(); } });
  $('sort').addEventListener('change', e => { ordem = e.target.value; renderQueue(); });
  $('q').addEventListener('input', e => { query = e.target.value; if (location.hash !== '#ocorrencias') location.hash = '#ocorrencias'; else renderQueue(); });
  $('qtable').addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) select(tr.dataset.id); });
  $('qtable').addEventListener('keydown', e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(tr.dataset.id); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = e.key === 'ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling; if (n) { n.focus(); select(n.dataset.id, true); } }
  });
  function select(id, keep) {
    sel = id;
    document.querySelectorAll('#qtable tr[data-id]').forEach(tr => tr.setAttribute('aria-selected', tr.dataset.id === id));
    renderCase(); step('caso');
    if (!keep) document.querySelector(`#qtable tr[data-id="${id}"]`)?.focus({ preventScroll: true });
  }
  const abrir = id => go('ocorrencias', () => { filtro = 'todas'; sel = id; renderQueue(); select(id); document.querySelector(`#qtable tr[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' }); spot($('case')); });

  function renderCase() {
    const o = ocorrencias.find(x => x.id === sel);
    if (!o) { $('case').innerHTML = '<section><p class="muted">Selecione uma ocorrência.</p></section>'; return; }
    const p = o.prev;
    // Faixa: posição da previsão entre agora e o fim da faixa mais larga
    const t0 = now.getTime(), t1 = Math.max(p.ate.getTime(), t0 + 60 * MIN), w = t1 - t0;
    const at = d => Math.max(0, Math.min(100, (d.getTime() - t0) / w * 100));
    const prox = ETAPAS[o.etapa + 1];
    const passos = ETAPAS.map((e, i) => {
      const h = o.historico.find(x => x.etapa === i);
      const quando = i === 5 && o.fim ? o.fim : h ? h.em : null;
      return `<li class="${i < o.etapa || (o.fim && i === 5) ? 'ok' : i === o.etapa ? 'cur' : ''}"><span>${e}${i === 0 ? '' : ''}</span><time>${quando ? H(quando) : ''}</time></li>`;
    }).join('');
    const maxMin = Math.max(...p.fatores.map(f => f.min), 1);
    $('case').innerHTML = `
      <section class="head"><div><h2>${o.id}</h2><p>${o.bairro}, ${o.mun} · ${o.alimentador} · ${fmt.int(o.clientes)} clientes</p></div>${etPill(o)}</section>
      <section>
        ${o.fim ? `<div class="ter"><b>${H(o.fim)}</b><span>energia restabelecida</span></div>
          <div class="done-box" style="margin-top:12px">A previsão informada era ${H(o.informada)}: erro de ${Math.abs(o.erro)} min ${o.erro > 0 ? 'para mais' : o.erro < 0 ? 'para menos' : ''}. Os ${fmt.int(o.clientes)} clientes receberam o aviso de volta da energia.</div>`
        : `<div class="ter"><b>${H(p.fim)}</b><span>previsão de volta da energia</span></div>
          <div class="band" aria-hidden="true"><span style="left:${at(p.de)}%;width:${at(p.ate) - at(p.de)}%"></span><i style="left:${at(p.fim)}%"></i></div>
          <div class="band-ends"><span>agora ${H(now)}</span><span>${faixaTxt(p)}</span></div>`}
      </section>
      ${o.fim ? '' : `<section><button class="btn small" id="advance" type="button">Registrar: ${prox.toLowerCase()}</button><p class="two" style="margin-top:8px">Simula o registro da equipe no sistema de campo; a previsão é refeita na hora.</p></section>`}
      <section><h3>Etapas do atendimento</h3><ol class="steps">${passos}</ol></section>
      ${o.fim ? '' : `<section><h3>O que pesa na previsão</h3><ul class="fx">${p.fatores.map(f => `<li><span>${esc(f.nome)}</span><i class="${f.min ? '' : 'z'}" style="width:${f.min / maxMin * 100}%"></i><span class="v">${f.min ? '+' + fmt.min(f.min) : '—'}</span></li>`).join('')}</ul></section>`}
      <section><h3>Histórico de previsões</h3><ul class="hist">${o.historico.map((h, i) => {
        const d = i ? Math.round((h.fim - o.historico[i - 1].fim) / MIN) : null;
        return `<li><time>${H(h.em)}</time><span>${H(h.fim)} <span class="muted">(${faixaTxt(h)})</span></span><span class="d ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d == null ? 'primeira' : (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + ' min'}</span></li>`;
      }).join('')}</ul></section>
      <section><h3>Aviso aos clientes</h3><div class="msg">${o.fim
        ? `Aviso de energia: o fornecimento na sua região (${o.bairro}) foi restabelecido às ${H(o.fim)}. Se a sua unidade continua sem energia, responda esta mensagem.`
        : `Aviso de energia: estamos trabalhando na rede que atende ${o.bairro}. Previsão de volta da energia: até ${H(p.ate)}, provavelmente por volta de ${H(p.fim)}. Avisaremos se a previsão mudar.`}
        <small>SMS, WhatsApp e aplicativo · ${o.avisos} ${o.avisos > 1 ? 'avisos enviados' : 'aviso enviado'} a ${fmt.int(o.clientes)} clientes</small></div></section>`;
  }

  // A equipe registra o próximo passo: a previsão é refeita e o cliente avisado se mudar 15 min ou mais
  $('case').addEventListener('click', e => {
    if (e.target.id !== 'advance') return;
    const o = ocorrencias.find(x => x.id === sel);
    const m = modelo(o, o.etapa, filaPos(o));
    const [reparo, clima, desloc, fila] = m.fatores.map(f => f.min);
    const dur = [Math.max(6, fila), Math.max(8, desloc), 12, Math.round((reparo + clima) * .15), Math.round((reparo + clima) * between(.9, 1.1))][o.etapa];
    const informada = o.prev.fim;
    now = new Date(now.getTime() + dur * MIN);
    o.etapa++; step('avancar');
    if (o.etapa === 5) {
      o.fim = now; o.informada = informada; o.erro = Math.round((now - informada) / MIN);
      o.historico.push({ ...o.prev, em: now, etapa: 5 }); o.avisos++;
      restabelecidas.n++; restabelecidas.clientes += o.clientes;
      toast(`Energia de volta em ${o.bairro} às <b>${H(now)}</b>. Previsão informada: ${H(informada)} (erro de ${Math.abs(o.erro)} min).`);
    } else {
      if (o.etapa === 1) o.equipe = `EQ-${Math.floor(between(101, 189))}`;
      const p = prever(o, now);
      p.fim = new Date(p.fim.getTime() + Math.round(between(-10, 16)) * MIN);
      const delta = Math.round((p.fim - informada) / MIN);
      o.prev = p; o.historico.push({ ...p, etapa: o.etapa });
      if (Math.abs(delta) >= 15) { o.avisos++; toast(`Previsão mudou ${delta > 0 ? '+' : '−'}${Math.abs(delta)} min: <b>novo aviso</b> a ${fmt.int(o.clientes)} clientes.`); }
      else toast(`Previsão confirmada (${delta >= 0 ? '+' : '−'}${Math.abs(delta)} min): <b>sem novo aviso</b>, a faixa informada continua valendo.`);
      // Saiu da fila: as que esperam na mesma região andam e são recalculadas
      if (o.etapa === 1) abertas().filter(x => x.regiao === o.regiao && x.etapa === 0).forEach(x => { const q = prever(x, now); if ((x.prev.fim - q.fim) / MIN >= 15) { x.prev = q; x.historico.push({ ...q, etapa: 0 }); x.avisos++; } });
    }
    curva.labels.push(new Date(now)); curva.values.push(cliSem());
    renderQueue(); renderAgora();
  });

  /* ───────── Precisão ───────── */
  function renderPrecisao() {
    const P = precisao;
    $('pr-sub').textContent = `${fmt.int(P.n)} ocorrências de junho a novembro: a previsão do modelo errou em média ${P.mediaModelo} min; a estimativa manual, ${P.mediaManual} min.`;
    $('pr-kpis').innerHTML = `
      <div><dt>Ocorrências no teste</dt><dd>${fmt.int(P.n)}</dd></div>
      <div><dt>Erro médio da estimativa manual</dt><dd>${P.mediaManual} min</dd></div>
      <div><dt>Volta da energia dentro da faixa informada</dt><dd>${fmt.pct(P.faixa)}</dd></div>
      <div class="lead"><dt>Erro médio da previsão</dt><dd>${P.mediaModelo} min<small>${fmt.pct(1 - P.mediaModelo / P.mediaManual)} menor</small></dd></div>`;
    $('ch-erro').innerHTML = '';
    Charts.bars($('ch-erro'), { labels: P.meses, values: P.modelo, highlight: 5, height: 220, reference: { value: P.mediaManual, label: `manual ${P.mediaManual} min` }, format: v => `${v} min` });
    const mx = P.mediaManual;
    $('cmp').innerHTML = `<li><span>Estimativa manual</span><i style="width:${P.mediaManual / mx * 100}%"></i><b>${P.mediaManual}</b></li><li class="m"><span>Modelo</span><i style="width:${P.mediaModelo / mx * 100}%"></i><b>${P.mediaModelo}</b></li>`;
    $('cmp-note').textContent = `O modelo usa o tipo de defeito, a distância e a fila da equipe, o clima e o histórico de reparos parecidos. A cada registro da equipe a faixa fica mais estreita: de ±45% enquanto a ocorrência espera equipe para ±8% durante o reparo.`;
    $('t-tipo').innerHTML = `<thead><tr><th>Tipo de defeito</th><th class="num s">Ocorrências</th><th class="num m">Duração mediana</th><th class="num m">Erro manual</th><th class="num s">Erro do modelo</th><th class="num s">Dentro da faixa</th></tr></thead>
      <tbody>${P.porTipo.map(t => `<tr><td><span class="idn">${t.tipo}</span>${pop([['s', 'Ocorrências', fmt.int(t.n)], ['m', 'Duração mediana', fmt.min(t.med)], ['m', 'Erro manual', `${t.manual} min`], ['s', 'Erro do modelo', `<b>${t.modelo} min</b>`], ['s', 'Dentro da faixa', fmt.pct(t.faixa)]])}</td>
        <td class="num s">${fmt.int(t.n)}</td><td class="num m">${fmt.min(t.med)}</td><td class="num m">${t.manual} min</td><td class="num s"><b>${t.modelo} min</b></td><td class="num s">${fmt.pct(t.faixa)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Todas${pop([['s', 'Ocorrências', fmt.int(P.n)], ['m', 'Erro manual', `${P.mediaManual} min`], ['s', 'Erro do modelo', `${P.mediaModelo} min`], ['s', 'Dentro da faixa', fmt.pct(P.faixa)]])}</td><td class="num s">${fmt.int(P.n)}</td><td class="num m"></td><td class="num m">${P.mediaManual} min</td><td class="num s">${P.mediaModelo} min</td><td class="num s">${fmt.pct(P.faixa)}</td></tr></tfoot>`;
  }

  /* ───────── Rotas e roteiro ───────── */
  const maior = () => abertas().sort((a, b) => b.clientes - a.clientes)[0];
  const route = router(['agora', 'ocorrencias', 'precisao'], v => {
    if (v === 'agora') { step('agora'); renderAgora(); }
    if (v === 'ocorrencias') renderQueue();
    if (v === 'precisao') { step('precisao'); renderPrecisao(); }
  });
  guide({
    agora: () => go('agora', () => spot(document.querySelector('.g-map'))),
    caso: () => abrir(maior().id),
    avancar: () => go('ocorrencias', () => { const o = ocorrencias.find(x => x.id === sel); if (!o || o.fim) { const m = maior(); select(m.id); } spot($('advance')); }),
    celula: () => go('agora', () => spot($('cell'))),
    precisao: () => go('precisao', () => spot($('cmp').closest('.panel')))
  });
  renderAgora(); renderPrecisao(); route();
})();
