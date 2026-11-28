// Linha Viva · utilidades comuns das demos: formatos, toast, roteiro guiado, abertura e tela cheia, rotas por hash.
(() => {
  const $ = id => document.getElementById(id);
  const fmt = {
    brl: (v, d = 2) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: d, maximumFractionDigits: d }),
    int: v => Math.round(v).toLocaleString('pt-BR'),
    dec: (v, d = 1) => v.toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }),
    pct: (v, d = 0) => `${(v * 100).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d })}%`,
    hora: d => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    data: d => d.toLocaleDateString('pt-BR'),
    dia: d => d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', ''),
    min: m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} h${r ? ' ' + String(r).padStart(2, '0') : ''}` : `${r} min`; }
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Colunas que não cabem descem para a primeira célula como pares rótulo: valor
  const pop = items => `<dl class="pop">${items.map(([t, l, v]) => `<div class="${t}"><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

  let tt;
  const toast = html => { const t = $('toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 4400); };

  // Roteiro: marca passos feitos, destaca o próximo; cada passo é clicável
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
  const guide = map => {
    document.querySelectorAll('#tour button').forEach(b => { b.title = b.textContent; });
    $('tour').addEventListener('click', e => { const li = e.target.closest('li'); if (li && e.target.closest('button') && map[li.dataset.step]) map[li.dataset.step](); });
    step('_');
  };

  // Abertura e tela cheia
  const canFS = !!document.documentElement.requestFullscreen;
  const toggleFS = () => document.fullscreenElement ? document.exitFullscreen() : canFS && document.documentElement.requestFullscreen().catch(() => {});
  const start = () => {
    const close = () => { $('start').hidden = true; document.querySelector('.side a[aria-current]')?.focus(); };
    $('go-full').addEventListener('click', async () => { if (canFS) { try { await document.documentElement.requestFullscreen(); } catch (e) {} } close(); });
    $('go-win').addEventListener('click', close);
    $('fs').addEventListener('click', toggleFS);
    document.addEventListener('fullscreenchange', () => { $('fs-label').textContent = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia'; });
    document.addEventListener('keydown', e => { if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) toggleFS(); });
    if (!canFS) $('go-full').textContent = 'Iniciar demonstração';
    if (new URLSearchParams(location.search).has('direto')) $('start').hidden = true;
  };

  // Rotas por hash: a view ativa vai para o topo da folha (o primeiro h1 do DOM é o dela)
  const router = (views, onView) => {
    const route = () => {
      const v = views.includes(location.hash.slice(1)) ? location.hash.slice(1) : views[0];
      views.forEach(x => { $('v-' + x).hidden = x !== v; });
      $('sheet').prepend($('v-' + v));
      document.querySelectorAll('.side a[data-v]').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      $('sheet').scrollTop = 0;
      onView(v);
    };
    window.addEventListener('hashchange', route);
    return route;
  };
  const go = (v, fn) => { if (location.hash !== '#' + v) { location.hash = '#' + v; setTimeout(fn, 140); } else fn(); };

  // Gerador com semente: cada demo mostra sempre os mesmos números
  const seeded = seed => { let s = seed; return () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  window.Demo = { $, fmt, esc, pop, toast, step, spot, guide, start, router, go, seeded };
})();
