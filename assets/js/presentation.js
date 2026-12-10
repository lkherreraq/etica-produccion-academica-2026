/* =========================================================================
   Motor de presentación — sin dependencias externas.
   Teclado · táctil · URL (#n o #id) · índice · notas · modo presentadora ·
   pantalla completa · modo lectura en móviles · impresión.
   ========================================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const deck = $('#deck');
  const slides = $$('.slide', deck);
  const N = slides.length;
  const params = new URLSearchParams(location.search);
  const isPresenter = params.has('presentadora');
  let cur = 0;

  /* ---------- numeración y pie automático ---------- */
  const mainCount = slides.filter(s => !s.dataset.annex).length;
  slides.forEach((s, i) => {
    s.setAttribute('role', 'group');
    s.setAttribute('aria-roledescription', 'diapositiva');
    s.setAttribute('aria-label', `${i + 1} de ${N}: ${s.dataset.title || ''}`);
    const num = s.querySelector('.foot .num');
    if (num) {
      const tag = s.dataset.persp ? `Perspectiva ${s.dataset.persp}` : (s.dataset.annex ? 'Anexo' : 'Cátedra Nacional de Ética en Investigación');
      num.textContent = `${tag} · ${String(i + 1).padStart(2, '0')}/${N}`;
    }
  });

  /* ---------- escalado del lienzo 1600×900 ---------- */
  function fit() {
    const reading = !isPresenter && window.innerWidth < 760 && window.innerHeight > window.innerWidth;
    document.body.classList.toggle('reading', reading);
    if (reading) {
      const rs = (window.innerWidth) / 1600;
      document.documentElement.style.setProperty('--rs', rs);
      return;
    }
    const vp = $('#viewport').getBoundingClientRect();
    const s = Math.min(vp.width / 1600, vp.height / 900);
    document.documentElement.style.setProperty('--scale', s.toFixed(4));
  }
  window.addEventListener('resize', fit);
  document.addEventListener('fullscreenchange', () => setTimeout(fit, 60));

  /* ---------- navegación ---------- */
  const live = $('#live');
  function idFromHash() {
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    if (!h) return 0;
    if (/^\d+$/.test(h)) return Math.min(N, Math.max(1, +h)) - 1;
    const i = slides.findIndex(s => s.id === h);
    return i >= 0 ? i : 0;
  }
  function go(n, opts = {}) {
    n = Math.max(0, Math.min(N - 1, n));
    const prev = cur; cur = n;
    slides.forEach((s, i) => {
      s.classList.toggle('active', i === n);
      s.classList.toggle('past', i < n);
      s.setAttribute('aria-hidden', i !== n);
      s.inert = i !== n && !document.body.classList.contains('reading');
    });
    $('#count').textContent = `${n + 1} / ${N}`;
    $('#progress').style.width = `${(100 * (n + 1)) / N}%`;
    $('#prev').disabled = n === 0;
    $('#next').disabled = n === N - 1;
    const s = slides[n];
    $('#ptitle').textContent = s.dataset.persp ? `Perspectiva ${s.dataset.persp} · ${s.dataset.title}` : (s.dataset.title || '');
    if (!opts.noHash) history.replaceState(null, '', `#${n + 1}`);
    if (live) live.textContent = `Diapositiva ${n + 1} de ${N}. ${s.dataset.title || ''}`;
    renderNotes();
    document.dispatchEvent(new CustomEvent('slidechange', { detail: { index: n, prev, slide: s } }));
    if (!opts.fromChannel) chan && chan.postMessage({ type: 'go', n });
  }
  const next = () => go(cur + 1);
  const prev = () => go(cur - 1);
  $('#prev').addEventListener('click', prev);
  $('#next').addEventListener('click', next);
  window.addEventListener('hashchange', () => { const i = idFromHash(); if (i !== cur) go(i, { noHash: true }); });

  const typing = el => el && (el.matches('input, textarea, select, [contenteditable="true"]'));
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    if ($('#toc-dialog').open) return;
    if (typing(e.target)) { if (e.key === 'Escape') e.target.blur(); return; }
    if (e.target.tagName === 'VIDEO') { if (e.key === ' ' || e.key === 'Enter') return; e.preventDefault(); e.target.blur(); }
    const k = e.key;
    if (['ArrowRight', 'PageDown'].includes(k) || (k === ' ' && !e.target.matches('button, a'))) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'PageUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') { e.preventDefault(); go(0); }
    else if (k === 'End') { e.preventDefault(); go(N - 1); }
    else if (k === 'f' || k === 'F') toggleFull();
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'i' || k === 'I' || k === 'o' || k === 'O') openToc();
    else if (k === 'p' || k === 'P') openPresenter();
  });

  /* táctil: deslizamiento horizontal */
  let tx = null, ty = null, tt = 0;
  deck.addEventListener('touchstart', e => {
    if (e.target.closest('input, textarea, select, button, a, .no-swipe')) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY; tt = Date.now();
  }, { passive: true });
  deck.addEventListener('touchend', e => {
    if (tx === null || document.body.classList.contains('reading')) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4 && Date.now() - tt < 800) (dx < 0 ? next : prev)();
    tx = null;
  });

  /* ---------- pantalla completa ---------- */
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen();
    else (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)?.call(document.documentElement);
  }
  $('#full').addEventListener('click', toggleFull);

  /* ---------- índice de perspectivas ---------- */
  const tocDlg = $('#toc-dialog');
  function buildToc() {
    const groups = [];
    slides.forEach((s, i) => {
      const key = s.dataset.persp ? `P${s.dataset.persp}` : (s.dataset.annex ? 'ANX' : (i < 2 ? 'INI' : 'FIN'));
      let g = groups.find(x => x.key === key);
      if (!g) {
        const names = { INI: ['Apertura', ''], FIN: ['Cierre', ''], ANX: ['Anexos', 'Recursos'] };
        const tr = slides.find(x => x.dataset.persp === s.dataset.persp && x.classList.contains('transition'));
        g = { key, label: names[key] ? names[key][0] : `Perspectiva ${s.dataset.persp}`, sub: names[key] ? names[key][1] : (tr ? tr.dataset.title : ''), items: [] };
        groups.push(g);
      }
      g.items.push(i);
    });
    $('#toc').innerHTML = groups.map(g => `<section><h3><small>${g.label}</small>${g.sub || g.label}</h3><ol>${g.items.map(i => `<li><button data-go="${i}"><span>${i + 1}</span>${slides[i].dataset.title || ''}</button></li>`).join('')}</ol></section>`).join('');
    $$('#toc button').forEach(b => b.addEventListener('click', () => { go(+b.dataset.go); tocDlg.close(); }));
  }
  function openToc() {
    $$('#toc button').forEach(b => b.classList.toggle('cur', +b.dataset.go === cur));
    tocDlg.showModal();
    $('#toc button.cur')?.focus();
  }
  $('#open-toc').addEventListener('click', openToc);
  $('#close-toc').addEventListener('click', () => tocDlg.close());

  /* progreso con marcas de perspectiva */
  slides.forEach((s, i) => {
    if (s.classList.contains('transition')) {
      const m = document.createElement('i'); m.style.left = `${(100 * i) / N}%`; m.title = s.dataset.title; $('#progress-marks').append(m);
    }
  });

  /* ---------- notas de la conferencista ---------- */
  const panel = $('#notes-panel');
  const labels = { objetivo: 'Objetivo', idea: 'Idea central', guion: 'Guion oral sugerido', tiempo: 'Tiempo estimado', transicion: 'Transición', pregunta: 'Pregunta orientadora', referencia: 'Referencia', precaucion: 'Precauciones interpretativas' };
  function renderNotes() {
    const s = slides[cur];
    const a = s.querySelector('aside.notes');
    const out = $('#notes-content');
    if (!out) return;
    let html = `<h3>${cur + 1}. ${s.dataset.title || ''}</h3>`;
    if (a) {
      html += '<dl>';
      $$('[data-n]', a).forEach(el => {
        const k = el.dataset.n;
        html += `<dt>${labels[k] || k}</dt><dd class="${k}">${el.innerHTML}</dd>`;
      });
      html += '</dl>';
    } else html += '<p>Sin notas.</p>';
    out.innerHTML = html;
    const nx = slides[cur + 1];
    const nEl = $('#presenter-next'); if (nEl) nEl.textContent = nx ? `Siguiente: ${cur + 2}. ${nx.dataset.title}` : 'Última diapositiva';
  }
  function toggleNotes() { panel.classList.toggle('open'); $('#show-notes').setAttribute('aria-pressed', panel.classList.contains('open')); }
  $('#show-notes').addEventListener('click', toggleNotes);
  $('#close-notes').addEventListener('click', () => panel.classList.remove('open'));

  /* ---------- modo presentadora (ventana sincronizada) ---------- */
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('etica-produccion-academica-2026') : null;
  if (chan) chan.onmessage = ev => { if (ev.data?.type === 'go' && ev.data.n !== cur) go(ev.data.n, { fromChannel: true }); };
  function openPresenter() {
    const u = new URL(location.href); u.searchParams.set('presentadora', '1');
    window.open(u.toString(), 'presentadora', 'width=1400,height=820');
  }
  $('#open-presenter').addEventListener('click', openPresenter);
  if (isPresenter) {
    document.body.classList.add('presenter');
    document.title = 'Modo presentadora · ' + document.title;
    const t0 = Date.now(); let paused = false, acc = 0, last = Date.now();
    const clock = $('#presenter-clock');
    setInterval(() => {
      const now = Date.now(); if (!paused) acc += now - last; last = now;
      const sec = Math.floor(acc / 1000);
      clock.textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    }, 500);
    $('#presenter-pause').addEventListener('click', e => { paused = !paused; e.target.textContent = paused ? 'Reanudar' : 'Pausar'; });
    $('#presenter-reset').addEventListener('click', () => { acc = 0; });
  }

  /* ---------- impresión ---------- */
  $('#print').addEventListener('click', () => window.print());

  /* ---------- arranque ---------- */
  buildToc();
  fit();
  go(idFromHash(), { noHash: !location.hash });
  window.Deck = { go, next, prev, get index() { return cur; }, slides };
})();
