(() => {
  const { sinistros, estoque, influxo, municipios, alimentadores, total12, economics, TODAY } = window.DEMO;
  const $ = id => document.getElementById(id);
  const brl = (v, d = 2) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: d, maximumFractionDigits: d });
  const mi = v => `R$ ${(v / 1e6).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} mi`;
  const int = v => v.toLocaleString('pt-BR');
  const pct = (v, d = 0) => `${(v * 100).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })}%`;
  const dia = d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
  const hora = d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Colunas que não cabem descem para a primeira célula como pares rótulo: valor (padrão das tabelas responsivas)
  const pop = items => `<dl class="pop">${items.map(([t, l, v]) => `<div class="${t}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const REC = { acordo: 'Acordo', revisar: 'Revisar', contestar: 'Contestar' };
  const STATUS = { aguardando: null, enviada: 'Proposta enviada', aceito: 'Acordo aceito', recusado: 'Contraproposta' };

  /* ───────── Roteiro ───────── */
  const tour = new Set();
  const step = k => {
    tour.add(k);
    const lis = [...document.querySelectorAll('#tour li')];
    lis.forEach(li => li.classList.toggle('done', tour.has(li.dataset.step)));
    const next = lis.find(li => !tour.has(li.dataset.step));
    lis.forEach(li => li.classList.toggle('next', li === next));
  };
  const spot = el => {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    el.classList.remove('spot'); void el.offsetWidth; el.classList.add('spot');
    setTimeout(() => el.classList.remove('spot'), 2600);
  };

  document.querySelectorAll('#tour button').forEach(b => { b.title = b.textContent; });

  /* ───────── Toast ───────── */
  let tt;
  const toast = html => { const t = $('toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4200); };

  /* ───────── Abertura e tela cheia ───────── */
  const estAcoes = estoque.reduce((a, r) => a + r.acoes, 0);
  const estValor = estoque.reduce((a, r) => a + r.valor, 0);
  const estAcordo = estoque.reduce((a, r) => a + r.acordo, 0);
  const estEcon = estoque.reduce((a, r) => a + r.economia, 0);
  $('start-facts').innerHTML = `
    <div><b>${int(estAcoes)}</b><small>ações em estoque</small></div>
    <div><b>${mi(estValor)}</b><small>em causas</small></div>
    <div><b>${int(sinistros.length)}</b><small>sinistros na fila extrajudicial</small></div>
    <p class="credit">Foto: “Torres de transmissão com habitações em morros ao fundo no B. Betânia, Ipatinga MG”, HVL, CC BY 4.0, via Wikimedia Commons. Todos os dados da demo são fictícios.</p>`;
  const canFS = !!document.documentElement.requestFullscreen;
  const closeStart = () => { $('start').hidden = true; document.querySelector('.side a[aria-current]')?.focus(); };
  $('go-full').addEventListener('click', async () => { if (canFS) { try { await document.documentElement.requestFullscreen(); } catch (e) {} } closeStart(); });
  $('go-win').addEventListener('click', closeStart);
  const toggleFS = () => document.fullscreenElement ? document.exitFullscreen() : canFS && document.documentElement.requestFullscreen().catch(() => {});
  $('fs').addEventListener('click', toggleFS);
  document.addEventListener('fullscreenchange', () => { $('fs-label').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; });
  document.addEventListener('keydown', e => {
    if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) toggleFS();
  });
  if (!canFS) $('go-full').textContent = 'Iniciar demonstração';
  if (new URLSearchParams(location.search).has('direto')) $('start').hidden = true;

  /* ───────── Rotas ───────── */
  const views = ['painel', 'fila', 'rede'];
  function route() {
    const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'painel';
    views.forEach(x => { $('v-' + x).hidden = x !== v; });
    $('sheet').prepend($('v-' + v));
    document.querySelectorAll('.side a[data-v]').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('sheet').scrollTop = 0;
    if (v === 'painel') step('estoque');
    if (v === 'rede') step('rede');
    if (v === 'fila') renderQueue();
  }
  window.addEventListener('hashchange', route);

  /* ───────── Visão geral ───────── */
  function renderPainel() {
    $('painel-sub').textContent = `${int(estAcoes)} ações em estoque somando ${mi(estValor)}. Em ${int(estAcordo)} delas o acordo sai mais barato que a defesa.`;
    $('kpis').innerHTML = `
      <div><dt>Ações em estoque</dt><dd>${int(estAcoes)}</dd></div>
      <div><dt>Valor atualizado das causas</dt><dd>${mi(estValor)}</dd></div>
      <div><dt>Acordo recomendado</dt><dd>${int(estAcordo)}<small>${pct(estAcordo / estAcoes, 1)} do estoque</small></dd></div>
      <div class="lead"><dt>Economia estimada com esses acordos</dt><dd>${mi(estEcon)}</dd></div>`;

    const media = Math.round(influxo.values.reduce((a, b) => a + b, 0) / influxo.values.length);
    Charts.bars($('ch-influxo'), { labels: influxo.labels, values: influxo.values, highlight: 11, height: 220, reference: { value: media, label: `média ${media}/mês` }, format: v => `${int(v)} ações` });

    const rev = estoque.reduce((a, r) => a + r.revisar, 0), con = estoque.reduce((a, r) => a + r.contestar, 0);
    const parts = [['Acordo', estAcordo, 'var(--brand)'], ['Revisar caso a caso', rev, '#8FA39A'], ['Contestar em juízo', con, '#D5DDD8']];
    $('rec-sub').textContent = `${int(estAcoes)} ações classificadas pela chance de procedência`;
    $('rec-stack').innerHTML = parts.map(([, n, c]) => `<span style="flex:${n};background:${c}"></span>`).join('');
    $('rec-stack').setAttribute('aria-label', parts.map(([l, n]) => `${l}: ${int(n)}`).join(', '));
    const pMed = estoque.reduce((a, r) => a + r.pAcordo * r.acordo, 0) / estAcordo;
    $('rec-note').textContent = `Nas ações com acordo recomendado, a chance média de a seguradora ganhar é ${pct(pMed)}. Acordo pela metade do pedido não é a regra: a proposta segue a chance de cada caso.`;
    $('rec-legend').innerHTML = parts.map(([l, n, c]) => `<tr><td><span class="dot" style="background:${c}"></span>${l}</td><td class="num">${int(n)}</td><td class="num pct">${pct(n / estAcoes, 1)}</td></tr>`).join('');

    const rows = [...estoque].sort((a, b) => b.valor - a.valor);
    $('t-estoque').innerHTML = `
      <thead><tr><th>Seguradora</th><th class="num s">Ações</th><th class="num m">Valor das causas</th><th class="num m">Acordo recomendado</th><th class="num s">Economia estimada</th></tr></thead>
      <tbody>${rows.map(r => `<tr><td><b class="idn">${r.seguradora}</b>${pop([['s', 'Ações', int(r.acoes)], ['m', 'Valor das causas', mi(r.valor)], ['m', 'Acordo recomendado', `${int(r.acordo)} (${pct(r.acordo / r.acoes)})`], ['s', 'Economia estimada', `<b>${mi(r.economia)}</b>`]])}</td><td class="num s">${int(r.acoes)}</td><td class="num m">${mi(r.valor)}</td><td class="num m">${int(r.acordo)} <span class="muted">(${pct(r.acordo / r.acoes)})</span></td><td class="num s">${mi(r.economia)}</td></tr>`).join('')}</tbody>
      <tfoot><tr><td>Total${pop([['s', 'Ações', int(estAcoes)], ['m', 'Valor das causas', mi(estValor)], ['m', 'Acordo recomendado', int(estAcordo)], ['s', 'Economia estimada', `<b style="color:var(--brand)">${mi(estEcon)}</b>`]])}</td><td class="num s">${int(estAcoes)}</td><td class="num m">${mi(estValor)}</td><td class="num m">${int(estAcordo)}</td><td class="num s" style="color:var(--brand)">${mi(estEcon)}</td></tr></tfoot>`;
    renderResumo();
  }
  function renderResumo() {
    const ag = sinistros.filter(c => c.status === 'aguardando');
    const env = sinistros.filter(c => c.status === 'enviada').length;
    const ac = sinistros.filter(c => c.status === 'aceito');
    const acVal = ac.reduce((a, c) => a + economics(c, c.proposta).economia, 0);
    $('fila-resumo').innerHTML = `
      <li><span>Aguardando decisão<span class="two">${ag.filter(c => c.rec === 'acordo').length} com acordo recomendado</span></span><b>${ag.length}</b></li>
      <li><span>Proposta enviada<span class="two">aguardando a seguradora</span></span><b>${env}</b></li>
      <li><span>Acordos fechados<span class="two">${brl(acVal, 0)} a menos que o custo esperado em juízo</span></span><b>${ac.length}</b></li>`;
    $('nav-fila').textContent = ag.length;
  }

  const pillOf = c => STATUS[c.status] ? `<span class="pill ${c.status}">${STATUS[c.status]}</span>` : `<span class="pill ${c.rec}">${REC[c.rec]}</span>`;

  /* ───────── Fila ───────── */
  let qfilter = 'todos', sortBy = 'p', selId = null, query = '', chegando = null;
  const marcados = new Set();
  function filtered() {
    const q = query.trim().toLowerCase();
    let rows = sinistros.filter(c => (qfilter === 'todos' || c.rec === qfilter) && (!q || [c.id, c.uc, c.seguradora, c.municipio, c.alimentador].some(x => x.toLowerCase().includes(q))));
    const by = { p: (a, b) => b.p - a.p, valor: (a, b) => b.valor - a.valor, recente: (a, b) => b.recebido - a.recebido }[sortBy];
    return rows.sort(by);
  }
  function renderQueue() {
    const counts = { todos: sinistros.length, acordo: 0, revisar: 0, contestar: 0 };
    sinistros.forEach(c => counts[c.rec]++);
    $('fila-sub').textContent = `${int(sinistros.length)} sinistros recebidos desde 2 de novembro, ${brl(sinistros.reduce((a, c) => a + c.valor, 0), 0)} pedidos no total; ${counts.acordo} com acordo recomendado.`;
    $('qtabs').innerHTML = [['todos', 'Todos'], ['acordo', 'Acordo'], ['revisar', 'Revisar'], ['contestar', 'Contestar']]
      .map(([k, l]) => `<button role="tab" aria-selected="${k === qfilter}" data-k="${k}">${l}<span>${counts[k]}</span></button>`).join('');
    const rows = filtered();
    if (!selId || !rows.some(c => c.id === selId)) selId = rows.find(c => c.status === 'aguardando')?.id || rows[0]?.id || null;
    $('qtable').innerHTML = rows.length ? `
      <table class="data"><thead><tr><th class="ck"><input type="checkbox" id="ck-all" aria-label="Selecionar todos os sinistros aguardando decisão nesta lista"></th><th>Sinistro</th><th class="m">Rede no dia do dano</th><th class="num m">Valor pedido</th><th class="num s">Chance</th><th class="s">Recomendação</th></tr></thead>
      <tbody>${rows.map(c => `<tr tabindex="0" data-id="${c.id}" aria-selected="${c.id === selId}"${c.novo && c.id === chegando ? ' class="new"' : ''}>
        <td class="ck">${c.status === 'aguardando' ? `<input type="checkbox" data-ck="${c.id}" aria-label="Selecionar ${c.id}"${marcados.has(c.id) ? ' checked' : ''}>` : ''}</td>
        <td class="first"><b class="idn">${c.id}</b><span class="two">${c.seguradora} · ${dia(c.recebido)}</span>${pop([
          ['m', 'Rede no dia', `${c.eventoCurto} · ${c.municipio}`],
          ['m', 'Valor pedido', brl(c.valor)],
          ['s', 'Chance de procedência', `<b>${pct(c.p)}</b>`],
          ['s', 'Recomendação', pillOf(c)]])}</td>
        <td class="m">${c.eventoCurto}<span class="two">${c.municipio} · ${c.alimentador}</span></td>
        <td class="num m">${brl(c.valor)}</td>
        <td class="num s"><span class="chance" style="--p:${c.p * 100}%">${pct(c.p)}<i></i></span></td>
        <td class="s">${pillOf(c)}</td>
      </tr>`).join('')}</tbody></table>
      <p class="qcount">${rows.length} de ${sinistros.length} sinistros</p>`
      : `<p class="qcount">Nenhum sinistro encontrado para “${esc(query)}”.</p>`;
    const ag = rows.filter(c => c.status === 'aguardando');
    const all = $('ck-all');
    if (all) { all.checked = ag.length > 0 && ag.every(c => marcados.has(c.id)); all.indeterminate = !all.checked && ag.some(c => marcados.has(c.id)); }
    renderBatch();
    if (chegando !== selId) renderCase();
  }
  $('qtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; qfilter = b.dataset.k; renderQueue(); });
  $('sort').addEventListener('change', e => { sortBy = e.target.value; renderQueue(); });
  $('q').addEventListener('input', e => { query = e.target.value; if (location.hash !== '#fila') location.hash = '#fila'; else renderQueue(); });
  $('qtable').addEventListener('click', e => {
    if (e.target.id === 'ck-all') {
      filtered().filter(c => c.status === 'aguardando').forEach(c => e.target.checked ? marcados.add(c.id) : marcados.delete(c.id));
      return renderQueue();
    }
    if (e.target.dataset.ck) { e.target.checked ? marcados.add(e.target.dataset.ck) : marcados.delete(e.target.dataset.ck); return renderQueue(); }
    const tr = e.target.closest('tr[data-id]'); if (tr) select(tr.dataset.id);
  });
  $('qtable').addEventListener('keydown', e => {
    const tr = e.target.closest('tr[data-id]'); if (!tr) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(tr.dataset.id); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = e.key === 'ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling; if (n) { n.focus(); select(n.dataset.id, true); } }
  });
  function select(id, keepFocus) {
    selId = id;
    document.querySelectorAll('#qtable tr[data-id]').forEach(tr => tr.setAttribute('aria-selected', tr.dataset.id === id));
    renderCase();
    const c = sinistros.find(x => x.id === id);
    if (c && c.rec === 'acordo') step('caso');
    if (!keepFocus) document.querySelector(`#qtable tr[data-id="${id}"]`)?.focus({ preventScroll: true });
  }

  /* ───────── Acordos em lote ───────── */
  function renderBatch() {
    [...marcados].forEach(id => { const c = sinistros.find(x => x.id === id); if (!c || c.status !== 'aguardando') marcados.delete(id); });
    const sel = sinistros.filter(c => marcados.has(c.id));
    const b = $('batch');
    if (!sel.length) { b.hidden = true; return; }
    const ec = sel.map(c => economics(c, offers[c.id]));
    const prop = ec.reduce((a, e) => a + e.oferta, 0), juizo = ec.reduce((a, e) => a + e.juizo, 0);
    const naoAcordo = sel.filter(c => c.rec !== 'acordo').length;
    b.hidden = false;
    b.innerHTML = `<span class="n">${sel.length}</span><span>sinistros selecionados${naoAcordo ? `<span class="two">${naoAcordo} sem acordo recomendado</span>` : ''}</span>
      <dl><div><dt>Propostas somam</dt><dd>${brl(prop, 0)}</dd></div><div><dt>Custo esperado em juízo</dt><dd>${brl(juizo, 0)}</dd></div><div><dt>Economia</dt><dd class="save">${brl(juizo - prop, 0)}</dd></div></dl>
      <span class="acts"><button class="linkbtn" data-batch="limpar" type="button">Limpar seleção</button><button class="btn small" data-batch="enviar" type="button">Enviar ${sel.length} propostas</button></span>`;
  }
  $('batch').addEventListener('click', e => {
    const a = e.target.closest('[data-batch]')?.dataset.batch; if (!a) return;
    if (a === 'limpar') { marcados.clear(); return renderQueue(); }
    const sel = sinistros.filter(c => marcados.has(c.id));
    sel.forEach(c => { c.proposta = economics(c, offers[c.id]).oferta; c.status = 'enviada'; });
    marcados.clear(); step('lote');
    toast(`<b>${sel.length} propostas</b> enviadas às seguradoras pelo canal eletrônico.`);
    refresh();
    setTimeout(() => {
      let ok = 0, contra = 0, econ = 0;
      sel.forEach(c => { const e = economics(c, c.proposta); if (e.aceite >= sorte(c)) { c.status = 'aceito'; ok++; econ += e.economia; } else { c.status = 'recusado'; contra++; c.contra = contraDe(c); } });
      toast(`Respostas simuladas: <b>${ok} acordos aceitos</b> (${brl(econ, 0)} abaixo do custo em juízo) e ${contra} contrapropostas.`);
      refresh();
    }, 2800);
  });
  $('sel-acordos').addEventListener('click', () => {
    filtered().filter(c => c.status === 'aguardando' && c.rec === 'acordo').forEach(c => marcados.add(c.id));
    renderQueue(); spot($('batch'));
  });
  // Cada seguradora decide com a sua margem: um sorteio fixo por caso, comparado com a chance de aceite
  const sorte = c => ((parseInt(c.id.slice(4), 10) * 9301 + 49297) % 233280) / 233280;
  const contraDe = c => Math.min(c.valor, Math.round((c.proposta + (c.valor * c.p * 1.15 - c.proposta) * .6 + c.valor * .08) / 10) * 10);

  /* ───────── Sinistro chegando pela API ───────── */
  $('btn-vivo').addEventListener('click', () => {
    if (chegando) return;
    const c = window.DEMO.novoSinistro();
    chegando = c.id; selId = c.id; qfilter = 'todos'; sortBy = 'recente'; $('sort').value = 'recente'; query = ''; $('q').value = '';
    renderQueue(); renderResumo();
    $('qtable').scrollTop = 0;
    const etapas = [
      `Recebido de ${c.seguradora} via API às ${hora(c.recebido)}`,
      `Cruzando com ADMS, ocorrências e medição do alimentador ${c.alimentador}`,
      `Encontrado: ${c.eventoCurto.toLowerCase()}`,
      `Chance de procedência calculada: ${pct(c.p)}`
    ];
    $('case').innerHTML = `<div class="intake"><h2>${c.id}</h2><p>${c.seguradora} · ${c.municipio} · ${brl(c.valor)}</p><ol>${etapas.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>`;
    const lis = [...$('case').querySelectorAll('.intake li')];
    lis.forEach((li, i) => {
      setTimeout(() => { li.classList.add('on'); }, i * 650);
      setTimeout(() => { li.classList.remove('on'); li.classList.add('ok'); }, i * 650 + 600);
    });
    setTimeout(() => {
      chegando = null; renderCase(); step('vivo');
      toast(`Novo sinistro <b>${c.id}</b> de ${c.seguradora}: ${pct(c.p)} de chance, acordo recomendado.`);
    }, lis.length * 650 + 400);
  });

  /* ───────── Caso ───────── */
  const offers = {};
  function renderCase() {
    const c = sinistros.find(x => x.id === selId);
    if (!c) { $('case').innerHTML = `<section><p class="muted">Selecione um sinistro na lista.</p></section>`; return; }
    const e = economics(c, offers[c.id] ?? c.proposta ?? undefined);
    const maxAbs = Math.max(...c.fatores.map(f => Math.abs(f.w)), 2);
    const recTxt = { acordo: 'O acordo custa menos que a defesa esperada.', revisar: 'Chance intermediária: vale a análise de um advogado.', contestar: 'A rede tem prova a favor da CEMIG: contestar.' }[c.rec];

    let action = '';
    if (c.status === 'aceito') action = `<div class="done">Acordo de ${brl(c.proposta)} aceito por ${c.seguradora}. ${brl(economics(c, c.proposta).economia)} abaixo do custo esperado em juízo.</div>`;
    else if (c.status === 'enviada') action = `<div class="wait">Proposta de ${brl(c.proposta)} enviada. Aguardando resposta de ${c.seguradora}.</div>`;
    else if (c.status === 'recusado') action = `<div class="counter">${c.seguradora} recusou ${brl(c.proposta)} e pediu ${brl(c.contra)}.<br><button class="btn small" data-act="aceitar-contra">Aceitar ${brl(c.contra, 0)}</button></div>`;
    else action = `<div class="actions">
        <button class="btn small${c.rec === 'contestar' ? ' ghost' : ''}" data-act="enviar">Enviar proposta à seguradora</button>
        ${c.rec !== 'acordo' ? `<button class="btn small${c.rec === 'contestar' ? '' : ' ghost'}" data-act="contestar">Registrar contestação</button>` : ''}
      </div>`;

    const editable = c.status === 'aguardando';
    $('case').innerHTML = `
      <section class="head">
        <div><h2>${c.id}</h2><p>${c.seguradora} · recebido em ${c.recebido.toLocaleDateString('pt-BR')}</p></div>
        <span class="pill ${c.rec}">${REC[c.rec]}</span>
      </section>
      <section>
        <div class="big"><b>${pct(c.p)}</b><span>de chance de procedência em juízo</span></div>
        <p class="muted" style="font-size:14px">${recTxt}</p>
      </section>
      <section>
        <h3>Rede no dia do dano</h3>
        <ol class="tl">${c.linha.map(l => `<li class="${l.dano ? 'dano' : ''}${l.lacuna ? 'lacuna' : ''}"><time>${hora(l.t)}</time><span>${esc(l.txt)}<small>${esc(l.fonte)} · ${l.t.toLocaleDateString('pt-BR')}</small></span></li>`).join('')}</ol>
      </section>
      <section>
        <h3>O que pesou na chance</h3>
        <ul class="factors">${c.fatores.map(f => {
          const w = Math.abs(f.w) / maxAbs * 50;
          const pos = f.w >= 0;
          return `<li><span>${esc(f.nome)}</span><span class="axis" aria-hidden="true"><span style="${pos ? `left:50%;width:${w}%;background:var(--brand)` : `right:50%;width:${w}%;background:var(--neutral-600)`}"></span></span><span class="v">${pos ? '+' : '−'}${Math.abs(f.w).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span></li>`;
        }).join('')}</ul>
      </section>
      <section>
        <h3>Dados enviados pela seguradora</h3>
        <dl class="kv">
          <dt>Unidade consumidora</dt><dd>${c.uc}</dd>
          <dt>Município e alimentador</dt><dd>${c.municipio} · ${c.alimentador}</dd>
          <dt>Data do dano</dt><dd>${c.dano.toLocaleDateString('pt-BR')} às ${hora(c.dano)}</dd>
          <dt>Equipamentos</dt><dd>${c.equipamentos.join(', ')}</dd>
          <dt>Valor pago ao segurado</dt><dd>${brl(c.valor)}</dd>
          <dt>Laudo técnico</dt><dd>${c.laudo ? 'Anexado' : 'Não enviado'}</dd>
          <dt>Nota fiscal</dt><dd>${c.nf ? 'Anexada' : 'Não enviada'}</dd>
        </dl>
      </section>
      <section class="calc">
        <h3>Proposta de acordo</h3>
        <label for="offer"><span>Valor oferecido</span><b id="o-val">${brl(e.oferta)}</b></label>
        <input id="offer" type="range" min="0" max="${c.valor}" step="10" value="${e.oferta}" ${editable ? '' : 'disabled'} aria-describedby="o-ends">
        <div class="ends" id="o-ends"><span>${brl(0, 0)}</span><span>valor justo ${brl(e.justa, 0)}</span><span>${brl(c.valor, 0)}</span></div>
        <dl>
          <dt>Custo esperado em juízo</dt><dd>${brl(e.juizo)}</dd>
          <dt>Economia com o acordo</dt><dd id="o-eco" class="${e.economia >= 0 ? 'save' : 'loss'}">${e.economia >= 0 ? '' : '−'}${brl(Math.abs(e.economia))}</dd>
          <dt>Chance de aceite pela seguradora</dt><dd id="o-ac">${pct(e.aceite)}</dd>
        </dl>
        ${action}
      </section>`;
    const r = $('offer');
    r && r.addEventListener('input', () => {
      offers[c.id] = +r.value;
      const x = economics(c, +r.value);
      $('o-val').textContent = brl(x.oferta);
      $('o-eco').textContent = (x.economia >= 0 ? '' : '−') + brl(Math.abs(x.economia));
      $('o-eco').className = x.economia >= 0 ? 'save' : 'loss';
      $('o-ac').textContent = pct(x.aceite);
    });
  }
  $('case').addEventListener('click', ev => {
    const b = ev.target.closest('[data-act]'); if (!b) return;
    const c = sinistros.find(x => x.id === selId);
    if (b.dataset.act === 'enviar') {
      const e = economics(c, offers[c.id]);
      c.proposta = e.oferta; c.status = 'enviada';
      step('proposta');
      toast(`Proposta de <b>${brl(e.oferta)}</b> enviada a ${c.seguradora} pelo canal eletrônico.`);
      refresh();
      setTimeout(() => {
        if (e.aceite >= sorte(c)) {
          c.status = 'aceito';
          toast(`${c.seguradora} aceitou <b>${brl(c.proposta)}</b> no ${c.id}. Resposta simulada.`);
        } else {
          c.status = 'recusado'; c.contra = contraDe(c);
          toast(`${c.seguradora} pediu <b>${brl(c.contra)}</b> no ${c.id}. Resposta simulada.`);
        }
        refresh();
      }, 2600);
    }
    if (b.dataset.act === 'aceitar-contra') { c.proposta = c.contra; c.status = 'aceito'; toast(`Acordo fechado em <b>${brl(c.proposta)}</b> com ${c.seguradora}.`); refresh(); }
    if (b.dataset.act === 'contestar') { toast(`Contestação registrada para o ${c.id}. O caso segue para a defesa.`); }
  });
  function refresh() { renderResumo(); if (!$('v-fila').hidden) renderQueue(); }

  /* ───────── Causas na rede ───────── */
  function renderRede() {
    const semReg = municipios.reduce((a, m) => a + Math.round(m.sinistros * m.lacuna), 0);
    $('rede-sub').textContent = `${int(total12)} ações e avisos de sinistro nos últimos 12 meses; ${pct(semReg / total12)} sem nenhum evento registrado na rede.`;
    const max = municipios[0].sinistros;
    $('mun').innerHTML = municipios.map(m => {
      const sem = Math.round(m.sinistros * m.lacuna), com = m.sinistros - sem;
      return `<li data-m="${m.nome}"><span>${m.nome}</span><span class="track" aria-hidden="true"><span style="width:${com / max * 100}%"></span><span class="lac" style="left:${com / max * 100}%;width:${sem / max * 100}%"></span></span><span class="n">${int(m.sinistros)}</span><span class="gp${m.lacuna >= .3 ? ' bad' : ''}">${pct(m.lacuna)}</span></li>`;
    }).join('');
    renderMapa(max);
    $('t-alim').innerHTML = `<thead><tr><th>Alimentador</th><th class="m">Município</th><th class="num s">Sinistros em 12 meses</th><th class="m">Causa mais frequente</th><th class="num s">Sem registro</th><th class="m">Ação sugerida à Distribuição</th></tr></thead>
      <tbody>${alimentadores.map(a => `<tr><td><b class="idn">${a.codigo}</b>${pop([['m', 'Município', a.municipio], ['s', 'Sinistros em 12 meses', int(a.sinistros)], ['m', 'Causa mais frequente', a.causa], ['s', 'Sem registro', pct(a.lacuna)], ['m', 'Ação sugerida', a.acao]])}</td><td class="m">${a.municipio}</td><td class="num s">${int(a.sinistros)}</td><td class="m">${a.causa}</td><td class="num s">${pct(a.lacuna)}</td><td class="m">${a.acao}</td></tr>`).join('')}</tbody>`;
  }
  function renderMapa(max) {
    const M = window.MAPA_MG;
    const R = n => Math.sqrt(n / max) * 46;
    const TOP = new Set(municipios.slice(0, 7).map(m => m.nome));
    // círculos maiores primeiro, para os menores ficarem por cima
    const ord = [...municipios].sort((a, b) => b.sinistros - a.sinistros);
    $('mapa').innerHTML = `<svg viewBox="-20 -20 ${M.w + 40} ${M.h + 40}" role="img" aria-label="Mapa de Minas Gerais com o volume de sinistros por município">
      <path class="uf" d="${M.d}"/>
      ${ord.map(m => { const [x, y] = M.cidades[m.nome]; return `<circle cx="${x}" cy="${y}" r="${R(m.sinistros).toFixed(1)}" class="${m.lacuna >= .3 ? 'gap' : ''}" data-m="${m.nome}" tabindex="0" aria-label="${m.nome}: ${int(m.sinistros)} sinistros, ${pct(m.lacuna)} sem registro"></circle>`; }).join('')}
      ${ord.filter(m => TOP.has(m.nome) && !['Contagem', 'Betim'].includes(m.nome)).map(m => { const [x, y] = M.cidades[m.nome]; const r = R(m.sinistros); const left = x > M.w * .72; return `<text x="${left ? x - r - 8 : x + r + 8}" y="${y - 2}" text-anchor="${left ? 'end' : 'start'}">${m.nome}</text><text class="n" x="${left ? x - r - 8 : x + r + 8}" y="${y + 22}" text-anchor="${left ? 'end' : 'start'}">${int(m.sinistros)}</text>`; }).join('')}
    </svg>`;
    const cap = m => { const d = municipios.find(x => x.nome === m); $('map-cap').innerHTML = d ? `<b>${d.nome}</b>: ${int(d.sinistros)} sinistros em 12 meses, ${pct(d.lacuna)} sem registro de ocorrência na rede` : ''; };
    const hi = m => {
      document.querySelectorAll('#mapa circle').forEach(c => c.classList.toggle('hi', c.dataset.m === m));
      document.querySelectorAll('#mun li').forEach(li => li.classList.toggle('hi', li.dataset.m === m));
      cap(m);
    };
    ['mapa', 'mun'].forEach(id => {
      $(id).addEventListener('mouseover', e => { const t = e.target.closest('[data-m]'); if (t) hi(t.dataset.m); });
      $(id).addEventListener('focusin', e => { const t = e.target.closest('[data-m]'); if (t) hi(t.dataset.m); });
    });
    hi(ord[0].nome);
  }

  /* ───────── Roteiro guiado ───────── */
  const go = (v, fn) => { if (location.hash !== '#' + v) { location.hash = '#' + v; setTimeout(fn, 120); } else fn(); };
  const primeiroAcordo = () => sinistros.find(c => c.status === 'aguardando' && c.rec === 'acordo');
  const GUIA = {
    estoque: () => go('painel', () => spot(document.querySelector('.kpis .lead'))),
    vivo: () => go('fila', () => spot($('btn-vivo'))),
    caso: () => go('fila', () => { const c = primeiroAcordo(); if (c) { qfilter = 'todos'; selId = c.id; renderQueue(); select(c.id); document.querySelector(`#qtable tr[data-id="${c.id}"]`)?.scrollIntoView({ block: 'nearest' }); } spot($('case')); }),
    proposta: () => go('fila', () => { const cur = sinistros.find(c => c.id === selId); if (!cur || cur.status !== 'aguardando') { const c = primeiroAcordo(); if (c) select(c.id); } const calc = document.querySelector('#case .calc'); if (calc) { $('case').scrollTo({ top: calc.offsetTop - 12, behavior: 'smooth' }); spot(calc); } }),
    lote: () => go('fila', () => { qfilter = 'acordo'; renderQueue(); spot($('sel-acordos')); }),
    rede: () => go('rede', () => spot(document.querySelector('.mapwrap')))
  };
  $('tour').addEventListener('click', e => { const li = e.target.closest('li'); if (li && e.target.closest('button')) GUIA[li.dataset.step](); });

  $('gen').addEventListener('click', () => {
    const now = new Date();
    $('stamp').textContent = `Relatório de novembro gerado às ${hora(now)} e enviado à Distribuição (simulado)`;
    toast('Relatório mensal de causas na rede gerado com <b>' + alimentadores.length + ' alimentadores</b> priorizados.');
  });

  renderPainel(); renderRede(); route(); step('_');
})();
