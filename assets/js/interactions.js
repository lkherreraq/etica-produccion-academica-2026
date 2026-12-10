/* =========================================================================
   Interacciones, visualizaciones y motivo gráfico "huella del aprendizaje".
   Todo funciona localmente. Nada se transmite. Las respuestas que se
   guardan (laboratorio de futuros, autoevaluación, bitácora) quedan solo en
   el almacenamiento local del navegador y pueden borrarse.
   ========================================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('epa26:' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('epa26:' + k, JSON.stringify(v)); } catch { /* almacenamiento no disponible */ } },
    del(k) { try { localStorage.removeItem('epa26:' + k); } catch { } }
  };
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = name; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* -----------------------------------------------------------------------
     1. MOTIVO "HUELLA": trayectoria de decisiones con iteraciones y
        alternativas descartadas. Determinista por semilla.
     ----------------------------------------------------------------------- */
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function drawTrace(svg) {
    const w = +svg.dataset.w || 800, h = +svg.dataset.h || 400, seed = +svg.dataset.seed || 7;
    const n = +svg.dataset.nodes || 9, r = rng(seed);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    svg.setAttribute('aria-hidden', 'true');
    const pts = [];
    for (let i = 0; i < n; i++) {
      const x = 20 + (i / (n - 1)) * (w - 40) + (r() - .5) * (w / n) * .5;
      const y = h * .5 + (r() - .5) * h * .72 * Math.sin((i / n) * Math.PI * 1.3 + seed);
      pts.push([x, Math.max(18, Math.min(h - 18, y))]);
    }
    // camino principal con segmentos rectos y un bucle de iteración
    let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    const loopAt = 2 + Math.floor(r() * (n - 4));
    pts.forEach((p, i) => {
      if (i === 0) return;
      d += ` L${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      if (i === loopAt) {
        const R = 22 + r() * 10;
        d += ` a${R} ${R} 0 1 1 0.1 0`; // iteración: volver sobre la propia idea
      }
    });
    const main = el('path', { d, class: 'tp main' }, svg);
    // alternativas exploradas y descartadas
    for (let k = 0; k < 3; k++) {
      const i = 1 + Math.floor(r() * (n - 2)); const p = pts[i];
      const ang = (r() - .5) * 2.2, len = 60 + r() * 90;
      el('path', { d: `M${p[0]} ${p[1]} l${(Math.cos(ang) * len).toFixed(1)} ${(Math.sin(ang) * len - 40).toFixed(1)}`, class: 'tp alt' }, svg);
    }
    pts.forEach((p, i) => {
      const cls = i === n - 1 ? 'tn key' : (i % 3 === 1 ? 'tn ai' : 'tn');
      const c = el('circle', { cx: p[0], cy: p[1], r: i === n - 1 ? 9 : 6, class: cls }, svg);
      c.style.setProperty('--d', `${.4 + (i / n) * 2.2}s`);
    });
    try { const L = main.getTotalLength(); svg.style.setProperty('--len', Math.ceil(L)); } catch { svg.style.setProperty('--len', 3000); }
  }
  $$('svg.trace').forEach(drawTrace);

  /* -----------------------------------------------------------------------
     2. GRÁFICA: adopción frente a formación (Colombia 2024 · Reino Unido 2026)
     ----------------------------------------------------------------------- */
  function barsAdoption(svg) {
    const W = 640, H = 330; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const data = JSON.parse(svg.dataset.bars);
    const x0 = 250, x1 = W - 70;
    [0, 25, 50, 75, 100].forEach(v => {
      const x = x0 + (v / 100) * (x1 - x0);
      el('line', { x1: x, x2: x, y1: 10, y2: H - 30, class: 'grid' }, svg);
      el('text', { x, y: H - 8, 'text-anchor': 'middle', class: 'lbl-s' }, svg).textContent = v + ' %';
    });
    data.forEach((d, i) => {
      const y = 22 + i * ((H - 60) / data.length);
      const t = el('text', { x: x0 - 14, y: y + 22, 'text-anchor': 'end', class: 'lbl' }, svg);
      d.label.split('|').forEach((ln, j) => { const ts = el('tspan', { x: x0 - 14, dy: j ? 21 : -6 }, t); ts.textContent = ln; });
      el('rect', { x: x0, y: y + 4, width: 0, height: 34, rx: 3, fill: d.color, class: 'bar-anim', 'data-w': (d.v / 100) * (x1 - x0) }, svg);
      el('text', { x: x0 + (d.v / 100) * (x1 - x0) + 10, y: y + 29, class: 'val' }, svg).textContent = d.txt || d.v + ' %';
    });
  }
  $$('svg[data-bars]').forEach(barsAdoption);

  /* -----------------------------------------------------------------------
     3. GRÁFICA: tamaños de efecto (Chen y Cheung, 2025)
     ----------------------------------------------------------------------- */
  function effectChart(svg) {
    const W = 860, H = 360; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const data = JSON.parse(svg.dataset.effects);
    const x0 = 270, x1 = W - 40, min = -0.2, max = 1.0;
    const X = v => x0 + ((v - min) / (max - min)) * (x1 - x0);
    [[0.2, 'pequeño'], [0.5, 'moderado'], [0.8, 'grande']].forEach(([v, l]) => {
      el('line', { x1: X(v), x2: X(v), y1: 26, y2: H - 46, class: 'grid', 'stroke-dasharray': '4 5' }, svg);
      el('text', { x: X(v), y: 16, 'text-anchor': 'middle', class: 'lbl-s' }, svg).textContent = `${String(v).replace('.', ',')} ${l}`;
    });
    el('line', { x1: X(0), x2: X(0), y1: 26, y2: H - 46, class: 'axis', 'stroke-width': 2 }, svg);
    [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach(v => el('text', { x: X(v), y: H - 22, 'text-anchor': 'middle', class: 'lbl-s' }, svg).textContent = String(v.toFixed(1)).replace('.', ','));
    el('text', { x: (x0 + x1) / 2, y: H - 1, 'text-anchor': 'middle', class: 'lbl-s' }, svg).textContent = 'Hedges’ g (diferencia estandarizada de medias; no es un porcentaje)';
    data.forEach((d, i) => {
      const y = 70 + i * 92;
      el('text', { x: x0 - 20, y: y + 7, 'text-anchor': 'end', class: 'lbl', 'font-weight': 600 }, svg).textContent = d.label;
      if (d.sub) el('text', { x: x0 - 20, y: y + 30, 'text-anchor': 'end', class: 'lbl-s' }, svg).textContent = d.sub;
      el('line', { x1: X(0), x2: X(d.g), y1: y, y2: y, stroke: d.ns ? '#9a90b5' : '#70439C', 'stroke-width': 4 }, svg);
      el('circle', { cx: X(d.g), cy: y, r: 13, fill: d.ns ? '#F5F2EB' : '#70439C', stroke: d.ns ? '#70439C' : '#211B3D', 'stroke-width': 3 }, svg);
      el('text', { x: X(d.g) + 24, y: y + 8, class: 'val' }, svg).textContent = `g = ${String(d.g).replace('.', ',')}${d.ns ? '  (n. s.)' : ''}`;
    });
  }
  $$('svg[data-effects]').forEach(effectChart);

  /* Bastani et al. (2025): barras divergentes respecto al grupo control */
  function bastani(svg) {
    const W = 560, H = 300; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const X0 = 230, S = 1.55; // px por punto porcentual
    el('line', { x1: X0, x2: X0, y1: 30, y2: H - 20, class: 'axis', 'stroke-width': 2 }, svg);
    el('text', { x: X0, y: 18, 'text-anchor': 'middle', class: 'lbl-s' }, svg).textContent = 'grupo control = 0';
    const rows = [
      { y: 62, l: 'Práctica con IA', s: 'GPT Base', v: 48, c: '#70439C' },
      { y: 112, l: '', s: 'GPT Tutor', v: 127, c: '#2C625C' },
      { y: 190, l: 'Examen sin IA', s: 'GPT Base', v: -17, c: '#70439C' },
      { y: 240, l: '', s: 'GPT Tutor', v: 0, c: '#2C625C', txt: 'sin diferencia significativa' }
    ];
    rows.forEach(r => {
      if (r.l) el('text', { x: 10, y: r.y + 4, class: 'lbl', 'font-weight': 700 }, svg).textContent = r.l;
      el('text', { x: X0 - 12, y: r.y + 24, 'text-anchor': 'end', class: 'lbl-s' }, svg).textContent = r.s;
      const w = r.v * S * (r.v > 0 ? 1 : 3.2);
      if (r.v !== 0) el('rect', { x: r.v > 0 ? X0 : X0 + w, y: r.y + 6, width: Math.abs(w), height: 26, rx: 2, fill: r.c }, svg);
      else el('circle', { cx: X0, cy: r.y + 19, r: 7, fill: '#F5F2EB', stroke: r.c, 'stroke-width': 3 }, svg);
      const tx = r.v >= 0 ? X0 + Math.abs(w) + 10 : X0 + 10;
      el('text', { x: r.v === 0 ? X0 + 16 : tx, y: r.y + 26, class: r.v === 0 ? 'lbl-s' : 'val' }, svg).textContent = r.txt || ((r.v > 0 ? '+' : '−') + Math.abs(r.v) + ' %');
    });
  }
  $$('svg[data-bastani]').forEach(bastani);

  /* animar barras al entrar en la diapositiva */
  document.addEventListener('slidechange', e => {
    $$('.bar-anim', e.detail.slide).forEach(r => { r.setAttribute('width', 0); requestAnimationFrame(() => setTimeout(() => { r.style.transition = 'width .9s ease'; r.setAttribute('width', r.dataset.w); }, 80)); });
  });

  /* -----------------------------------------------------------------------
     4. ACTIVIDAD 1 · ¿Para qué utilizaste IA durante la última semana?
     ----------------------------------------------------------------------- */
  const poll = $('#poll');
  if (poll) {
    const counts = store.get('poll', {});
    const items = $$('.poll-item[data-k]', poll);
    const upd = () => {
      const max = Math.max(1, ...items.map(it => counts[it.dataset.k] || 0));
      items.forEach(it => {
        const v = counts[it.dataset.k] || 0;
        $('output', it).textContent = v;
        $('.bar i', it).style.width = (100 * v / max) + '%';
      });
      store.set('poll', counts);
    };
    items.forEach(it => {
      $('[data-inc]', it).addEventListener('click', () => { counts[it.dataset.k] = (counts[it.dataset.k] || 0) + 1; upd(); });
      $('[data-dec]', it).addEventListener('click', () => { counts[it.dataset.k] = Math.max(0, (counts[it.dataset.k] || 0) - 1); upd(); });
    });
    $('#poll-sort').addEventListener('click', e => {
      const on = poll.classList.toggle('sorted');
      e.currentTarget.setAttribute('aria-pressed', on);
      $('#poll-reading').hidden = !on;
    });
    $('#poll-reset').addEventListener('click', () => { for (const k in counts) delete counts[k]; upd(); });
    upd();
  }

  /* -----------------------------------------------------------------------
     5. ACTIVIDAD 2 · Dos estudiantes, un mismo producto (huella)
     ----------------------------------------------------------------------- */
  const TRAJ = {
    A: [
      { t: 'Reformula la consigna como pregunta propia', d: ['agencia', 'comprension'] },
      { t: 'Pide a la IA explicar conceptos', ai: 1, d: ['comprension', 'transparencia'] },
      { t: 'Selecciona y lee fuentes', d: ['verificacion', 'contribucion'] },
      { t: 'Detecta 2 referencias inexistentes', d: ['verificacion', 'responsabilidad'] },
      { t: 'Borrador e iteración con retroalimentación', ai: 1, loop: 1, d: ['contribucion', 'agencia'] },
      { t: 'Decide la estructura y descarta una sugerencia', d: ['agencia', 'contribucion'] },
      { t: 'Declara el uso de IA', d: ['transparencia', 'responsabilidad'] },
      { t: 'Explica y aplica a un caso nuevo', d: ['transferencia', 'comprension'] }
    ],
    B: [
      { t: 'Copia la consigna en la IA', ai: 1, d: [] },
      { t: 'Recibe el texto completo', ai: 1, d: [] },
      { t: 'Ajusta el estilo', d: ['contribucion'] },
      { t: 'Entrega sin verificar', d: [] }
    ],
    C: [
      { t: 'Ya domina el tema (trabajo previo documentado)', d: ['comprension', 'transferencia'] },
      { t: 'Delega la redacción de una sección', ai: 1, d: ['transparencia'] },
      { t: 'Verifica cada afirmación y corrige', d: ['verificacion', 'responsabilidad', 'contribucion'] },
      { t: 'Declara y justifica la delegación', d: ['transparencia', 'responsabilidad', 'agencia'] }
    ]
  };
  const READ = {
    comprension: { A: 'Puede explicar y aplicar a un caso nuevo: hay evidencia directa.', B: 'No hay evidencia. El producto no permite saber si comprende.', C: 'Evidencia previa documentada; conviene confirmarla con una defensa breve.' },
    contribucion: { A: 'Pregunta propia, selección de fuentes y decisiones de estructura.', B: 'Contribución limitada al estilo. ¿Qué es suyo además de la forma?', C: 'Decide qué delegar, verifica y corrige: la contribución está en el criterio.' },
    agencia: { A: 'Formula, decide y descarta sugerencias: conduce el proceso.', B: 'El sistema conduce el proceso; la estudiante lo acepta.', C: 'Delegación deliberada y justificada: alta agencia con trayecto corto.' },
    transparencia: { A: 'Declara el uso; además, su proceso es rastreable.', B: 'Sin declaración. Aunque declarara, eso no probaría aprendizaje.', C: 'Declara y justifica. La transparencia aquí acompaña el criterio, no lo sustituye.' },
    verificacion: { A: 'Contrasta fuentes y detecta referencias fabricadas.', B: 'No verifica: asume el riesgo de errores y fabricaciones.', C: 'Verificación sistemática de lo delegado.' },
    responsabilidad: { A: 'Responde por lo que entrega y por las fuentes que usa.', B: 'Responde formalmente, pero no puede sostener lo que entrega.', C: 'Asume la responsabilidad por la parte delegada.' },
    transferencia: { A: 'Aplica el concepto a una situación distinta.', B: 'Sin evidencia de transferencia.', C: 'Transferencia previa evidente; el proceso corto no la anula.' }
  };
  const lanes = $('#lanes');
  if (lanes) {
    const draw = (key) => {
      const svg = $(`svg[data-lane="${key}"]`, lanes); if (!svg) return;
      svg.innerHTML = '';
      const W = 1100, H = 124, Y = 52; svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const ev = TRAJ[key], n = ev.length, step = (W - 130) / Math.max(n - 1, 1) * (n < 6 ? n / 8 : 1);
      const xs = ev.map((_, i) => 34 + i * step);
      let d = `M${xs[0]} ${Y}`;
      xs.forEach((x, i) => { if (i) d += ` L${x} ${Y}`; if (ev[i].loop) d += ' a16 16 0 1 1 .1 0'; });
      el('path', { d, class: 'line' + (key === 'B' ? ' ai' : '') }, svg);
      const dense = n > 3;
      ev.forEach((e, i) => {
        const g = el('g', { class: 'ev' + (e.ai ? ' ai' : ''), 'data-d': e.d.join(' ') }, svg);
        el('circle', { cx: xs[i], cy: Y, r: 10 }, g);
        const words = e.t.split(' '); let line = '', lines = [];
        const max = dense ? 17 : 24;
        words.forEach(w => { if ((line + ' ' + w).trim().length > max) { lines.push(line.trim()); line = w; } else line += ' ' + w; });
        lines.push(line.trim());
        const up = dense && i % 2 === 1;
        const y0 = up ? Y - 20 - (lines.length - 1) * 16 : Y + 30;
        const anchor = i === 0 ? 'start' : (i === n - 1 && !dense ? 'end' : 'middle');
        const x = i === 0 ? xs[i] - 10 : xs[i];
        const tx = el('text', { x, y: y0, 'text-anchor': anchor }, g);
        lines.forEach((l, j) => { const t = el('tspan', { x, dy: j ? 16 : 0 }, tx); t.textContent = l; });
      });
      el('rect', { x: W - 44, y: Y - 16, width: 34, height: 32, rx: 4, fill: '#F8F36A', stroke: '#211B3D', 'stroke-width': 2 }, svg);
      el('text', { x: W - 27, y: Y + 6, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700 }, svg).textContent = '✓';
    };
    ['A', 'B', 'C'].forEach(draw);
    const readOut = $('#dim-read');
    $$('#dims button').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.dim; const on = b.getAttribute('aria-pressed') !== 'true';
      $$('#dims button').forEach(x => x.setAttribute('aria-pressed', 'false'));
      $$('.ev', lanes).forEach(g => g.classList.remove('hit', 'dim'));
      if (!on) { readOut.innerHTML = '<p class="muted">Selecciona una dimensión para comparar qué evidencia deja cada trayectoria.</p>'; return; }
      b.setAttribute('aria-pressed', 'true');
      $$('.ev', lanes).forEach(g => g.classList.add(g.dataset.d.split(' ').includes(k) ? 'hit' : 'dim'));
      const r = READ[k];
      readOut.innerHTML = `<div class="card rule-aqua"><h4>Estudiante A</h4><p>${r.A}</p></div><div class="card rule-violet"><h4>Estudiante B</h4><p>${r.B}</p></div><div class="card rule-yellow"><h4>Variante C</h4><p>${r.C}</p></div>`;
    }));
    $('#show-c').addEventListener('click', e => {
      const lane = $('#lane-c'); lane.hidden = !lane.hidden;
      e.currentTarget.setAttribute('aria-pressed', !lane.hidden);
    });
  }

  /* -----------------------------------------------------------------------
     6. ACTIVIDAD 4 · IA como sustituta frente a IA como tutora
     ----------------------------------------------------------------------- */
  const PL = [
    { ing: null, add: '', resp: '[Aquí tienes tu ensayo completo: introducción, tres argumentos, conclusión y cinco referencias listas para entregar.]', m: 8, r: ['IA', 'IA', 'Nadie'] },
    { ing: 'Actúa como tutora', add: 'Actúa como tutora, no como autora.', resp: 'Con gusto te acompaño. Antes de escribir nada: ¿qué te interesa de este tema y qué sabes ya?', m: 28, r: ['IA', 'IA', 'Nadie'] },
    { ing: 'Una pregunta a la vez', add: 'Hazme una pregunta a la vez.', resp: 'Empecemos por una sola: ¿cuál es tu tesis, en una frase?', m: 44, r: ['Estudiante', 'IA', 'Nadie'] },
    { ing: 'Este es mi borrador', add: 'Mi tesis: el consentimiento amplio no basta cuando los datos se reutilizan con IA.', resp: 'Es una tesis discutible, y eso es bueno. ¿Qué entiendes por «consentimiento amplio»? Defínelo con tus palabras antes de seguir.', m: 60, r: ['Estudiante', 'IA', 'Nadie'] },
    { ing: 'Cuestiona mis argumentos', add: 'Cuestiona mis argumentos.', resp: 'Un investigador diría que reutilizar datos acelera tratamientos y beneficia a pacientes. ¿Cómo le respondes?', m: 76, r: ['Estudiante', 'Estudiante', 'Nadie'] },
    { ing: 'Pídeme evidencia', add: 'Pídeme evidencia y no inventes fuentes.', resp: '¿Qué fuente primaria sostiene tu respuesta? Búscala tú en la normativa y en guías de ética; yo no verifico citas por ti.', m: 90, r: ['Estudiante', 'Estudiante', 'Estudiante'] }
  ];
  const plSlide = $('#prompts');
  if (plSlide && $('#pl-prompt')) {
    const ings = $('#pl-ings'), txt = $('#pl-text'), pred = $('#pl-predict'), playB = $('#pl-play');
    ings.innerHTML = PL.slice(1).map((p, i) => `<button class="btn sm" data-pl="${i + 1}">+ ${p.ing}</button>`).join('');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stage = 0, playing = true, timer = null, typing = null, token = 0;
    const clear = () => { clearTimeout(timer); clearInterval(typing); token++; };
    const roles = r => $$('[data-role]', plSlide).forEach((el, i) => { el.textContent = r[i]; el.className = 'pill ' + (r[i] === 'IA' ? 'a' : r[i] === 'Nadie' ? 's' : 'h'); });
    const render = (n, animate) => {
      const prompt = $('#pl-prompt');
      $$('.pl-add', prompt).forEach(e => e.remove());
      PL.slice(1, n + 1).forEach((p, i) => { const sp = document.createElement('span'); sp.className = 'pl-add' + (animate && i === n - 1 ? ' new' : ''); sp.textContent = ' ' + p.add; prompt.appendChild(sp); });
      $$('button', ings).forEach(b => { const k = +b.dataset.pl; b.classList.toggle('on', k <= n); b.classList.remove('next'); });
      $('#pl-fill').style.width = PL[n].m + '%'; $('#pl-knob').style.left = PL[n].m + '%';
      roles(PL[n].r);
      const full = PL[n].resp;
      $('#pl-resp').classList.toggle('typing', animate && !reduce);
      if (!animate || reduce) { txt.textContent = full; return Promise.resolve(); }
      txt.textContent = '';
      return new Promise(res => { let i = 0; const my = token; typing = setInterval(() => { if (my !== token) { clearInterval(typing); return; } i += 2; txt.textContent = full.slice(0, i); if (i >= full.length) { clearInterval(typing); $('#pl-resp').classList.remove('typing'); res(); } }, 28); });
    };
    const ask = n => { pred.innerHTML = `<span class="pill s">Predice</span> Si se añade «${PL[n].ing}», ¿qué cambiará en la respuesta?<span class="pl-dots"><i></i><i></i><i></i></span>`; pred.classList.add('show'); const b = $(`[data-pl="${n}"]`, ings); if (b) b.classList.add('next'); };
    const finale = () => { pred.innerHTML = '<b>La herramienta es la misma. Cambió lo que la estudiante decidió pedirle.</b>'; pred.classList.add('show', 'end'); };
    const loop = () => {
      if (!playing) return;
      if (stage >= PL.length - 1) { finale(); playing = false; setBtn(); return; }
      const n = stage + 1; ask(n);
      timer = setTimeout(() => { if (!playing) return; pred.classList.remove('show'); stage = n; render(n, true).then(() => { if (playing) timer = setTimeout(loop, 2200); }); }, reduce ? 2500 : 3800);
    };
    const setBtn = () => { playB.textContent = playing ? '⏸ Pausar' : (stage >= PL.length - 1 ? '▶ Repetir' : '▶ Continuar'); playB.setAttribute('aria-pressed', playing); };
    const start = () => { clear(); stage = 0; pred.className = 'pl-predict'; render(0, true).then(() => { if (playing) timer = setTimeout(loop, 1800); }); };
    playB.addEventListener('click', () => {
      if (playing) { playing = false; clear(); render(stage, false); }
      else { playing = true; if (stage >= PL.length - 1) start(); else { pred.classList.remove('end'); loop(); } }
      setBtn();
    });
    $('#pl-reset').addEventListener('click', () => { playing = true; setBtn(); start(); });
    ings.addEventListener('click', e => { const b = e.target.closest('[data-pl]'); if (!b) return; playing = false; clear(); stage = +b.dataset.pl; setBtn(); pred.className = 'pl-predict'; if (stage >= PL.length - 1) finale(); render(stage, true); });
    const enter = () => { playing = true; setBtn(); start(); };
    const leave = () => { playing = false; clear(); stage = PL.length - 1; pred.className = 'pl-predict'; render(stage, false); finale(); setBtn(); };
    document.addEventListener('slidechange', e => { if (e.detail && e.detail.slide === plSlide) enter(); else leave(); });
    leave();
    setTimeout(() => { if (plSlide.classList.contains('active') && !document.body.classList.contains('reading')) enter(); }, 400);
  }

  /* -----------------------------------------------------------------------
     7. ACTIVIDAD 3 · Matriz de agencia intelectual y responsabilidad ética
     ----------------------------------------------------------------------- */
  const QUAD = {
    q1: ['Sustitución no reflexiva', 'El sistema hace el trabajo intelectual y nadie responde por él. Pregunta clave: ¿qué capacidad se dejó de ejercitar y qué riesgo se trasladó a otros?'],
    q2: ['Delegación consciente', 'Se delega una parte importante, pero se declara, se verifica y se asume. Pregunta clave: ¿lo delegado era precisamente lo que la actividad pretendía que aprendieras?'],
    q3: ['Participación sin responsabilidad', 'Hay trabajo intelectual propio, pero se descuidan datos, derechos, fuentes o reglas. Pregunta clave: ¿a quién afecta lo que no se cuidó?'],
    q4: ['Colaboración responsable', 'Trabajo intelectual propio y responsabilidad asumida. Pregunta clave: ¿qué evidencia permite a otros reconocer ambas cosas?']
  };
  const CASES = [
    { a: 'Medicina y salud', t: 'Para preparar la discusión de un caso clínico, una estudiante pega en un asistente público la historia clínica de un paciente real, sin nombre pero con fecha de ingreso, edad, barrio y diagnóstico. Contrasta el diagnóstico diferencial sugerido con dos guías clínicas y lo discute con su grupo.', qs: ['¿Basta con quitar el nombre para proteger la confidencialidad?', '¿Su razonamiento clínico se fortaleció o se reemplazó?', '¿Qué cambia si el caso fuera ficticio?'], v: ['Si usa un caso sintético y lo declara, la responsabilidad aumenta.', 'Si copia el diferencial sin contrastarlo, la agencia disminuye.'], z: [.62, .32, .22] },
    { a: 'Ingeniería', t: 'Un estudiante entrega un módulo de software que funciona. La mayor parte del código fue generada por IA y lo declara en el informe, pero en la sustentación no logra explicar por qué eligió esa estructura de datos ni cómo probó los casos límite.', qs: ['¿La declaración resuelve el problema de aprendizaje?', '¿Qué competencia profesional pretendía evaluar la actividad?', '¿Qué evidencia de prueba debería existir?'], v: ['Si escribe las pruebas y justifica el diseño, la agencia aumenta.', 'Si no declarara el uso, también bajaría la responsabilidad.'], z: [.28, .68, .2] },
    { a: 'Artes', t: 'Una estudiante crea una serie visual combinando bocetos propios con imágenes generadas. Documenta sus decisiones de composición, pero pidió al sistema imitar el estilo reconocible de una ilustradora colombiana viva, sin mencionarlo.', qs: ['¿Dónde está la contribución creativa propia?', '¿Qué derechos e intereses de terceros entran en juego?', '¿Qué debería declararse en una obra académica?'], v: ['Si reconoce la referencia y evita la imitación, la responsabilidad aumenta.', 'Si solo selecciona entre salidas, la agencia disminuye.'], z: [.7, .34, .22] },
    { a: 'Ciencias humanas y sociales', t: 'Para su trabajo de grado, un estudiante transcribe y codifica entrevistas con una herramienta de IA en la nube. Revisa y ajusta los códigos con cuidado, pero el consentimiento informado no mencionaba ese tratamiento de los datos.', qs: ['¿El rigor del análisis compensa el problema de consentimiento?', '¿Quién puede acceder ahora a esas voces?', '¿Qué alternativa protegería a los participantes?'], v: ['Con consentimiento explícito o herramienta local, la responsabilidad aumenta.', 'Si acepta la codificación automática sin revisar, la agencia disminuye.'], z: [.72, .3, .2] },
    { a: 'Derecho', t: 'Una estudiante redacta un concepto jurídico con apoyo de IA. Verifica en la relatoría la mitad de las sentencias citadas; las demás las incluye porque “parecen correctas”. Declara el uso de IA en una nota al pie.', qs: ['¿Quién responde por una sentencia inexistente?', '¿Qué enseña el caso Mata v. Avianca (2023) o la Sentencia T-323 de 2024?', '¿Es suficiente declarar?'], v: ['Si verifica todas las citas, la responsabilidad aumenta.', 'Si construye el argumento propio antes de consultar, la agencia aumenta.'], z: [.55, .55, .2] },
    { a: 'Ciencias naturales', t: 'Un estudiante pide a la IA sugerir una prueba estadística para sus datos de laboratorio. Pide que le explique los supuestos, los comprueba con sus datos, descarta la primera sugerencia y documenta el proceso.', qs: ['¿Qué evidencia muestra comprensión?', '¿Qué hubiera pasado si aceptaba la primera sugerencia?', '¿Cómo se reconoce esta contribución en la evaluación?'], v: ['Si solo copia el resultado, la agencia baja.', 'Si imputa datos faltantes sin declararlo, la responsabilidad cae: sería fabricación.'], z: [.76, .76, .17] }
  ];
  const mx = $('#matrix');
  if (mx) {
    let ci = 0;
    const tabs = $('#case-tabs');
    tabs.innerHTML = CASES.map((c, i) => `<button class="btn sm" data-ci="${i}" aria-pressed="${i === 0}">${c.a}</button>`).join('');
    const dot = $('.dot', mx), zone = $('.zone', mx);
    const showCase = () => {
      const c = CASES[ci];
      $$('button', tabs).forEach((b, i) => b.setAttribute('aria-pressed', i === ci));
      $('#case-text').textContent = c.t;
      $('#case-qs').innerHTML = c.qs.map(q => `<li>${q}</li>`).join('');
      $('#case-var').innerHTML = c.v.map(q => `<li>${q}</li>`).join('');
      $('#case-read').innerHTML = '<span class="muted">Haz clic en la matriz para ubicar el caso según tu deliberación.</span>';
      dot.hidden = true; zone.hidden = true; $$('.quad', mx).forEach(q => q.classList.remove('sel'));
    };
    $$('button', tabs).forEach(b => b.addEventListener('click', () => { ci = +b.dataset.ci; showCase(); }));
    const place = (fx, fy) => {
      dot.hidden = false; dot.style.left = (fx * 100) + '%'; dot.style.top = ((1 - fy) * 100) + '%';
      const q = fx < .5 ? (fy < .5 ? 'q1' : 'q2') : (fy < .5 ? 'q3' : 'q4');
      $$('.quad', mx).forEach(x => x.classList.toggle('sel', x.classList.contains(q)));
      $('#case-read').innerHTML = `<b>${QUAD[q][0]}.</b> ${QUAD[q][1]}`;
    };
    mx.addEventListener('click', e => {
      const r = mx.getBoundingClientRect();
      place(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, 1 - (e.clientY - r.top) / r.height)));
    });
    mx.addEventListener('keydown', e => {
      const map = { ArrowLeft: [-.1, 0], ArrowRight: [.1, 0], ArrowUp: [0, .1], ArrowDown: [0, -.1] };
      if (!map[e.key]) return; e.preventDefault(); e.stopPropagation();
      const fx = dot.hidden ? .5 : parseFloat(dot.style.left) / 100, fy = dot.hidden ? .5 : 1 - parseFloat(dot.style.top) / 100;
      place(Math.min(1, Math.max(0, fx + map[e.key][0])), Math.min(1, Math.max(0, fy + map[e.key][1])));
    });
    $('#case-zone').addEventListener('click', () => {
      const [zx, zy, zr] = CASES[ci].z; zone.hidden = false;
      zone.style.left = ((zx - zr) * 100) + '%'; zone.style.top = ((1 - zy - zr) * 100) + '%';
      zone.style.width = zone.style.height = (zr * 200) + '%';
    });
    showCase();
  }

  /* -----------------------------------------------------------------------
     8. Marco de cuatro dimensiones
     ----------------------------------------------------------------------- */
  const DIM = {
    ep: ['Dimensión epistémica', 'Construir, contrastar y validar conocimiento.', '¿Cómo sé que lo que conozco es válido?', 'Vigilancia epistémica (Sperber et al., 2010) · REFLEXIONAMOS-IA: integridad, transparencia y prevención de la fabricación.'],
    pe: ['Dimensión pedagógica', 'Desarrollar capacidades y aprender significativamente.', '¿Qué estoy aprendiendo y qué capacidades estoy desarrollando?', 'CUIDAMOS-IA: agencia estudiantil y evaluación formativa · aprendizaje autorregulado (Zimmerman, 2002).'],
    et: ['Dimensión ética', 'Asumir responsabilidad por las decisiones y contribuciones intelectuales.', '¿De qué soy responsable?', 'Valores de integridad académica (ICAI, 2021) · CONFÍA: juicio ético aplicado.'],
    so: ['Dimensión sociotecnológica', 'Adaptarse y actuar frente a cambios, riesgos, incertidumbres y vulnerabilidades.', '¿Cómo actúo cuando la tecnología falla, cambia o es manipulada?', 'TEJEMOS-IA: justicia tecnológica y soberanía · transformación digital UNAL · ciberincidente de diciembre de 2026.']
  };
  const f4 = $('#frame4');
  if (f4) {
    const out = $('#frame4-read');
    $$('.petal', f4).forEach(p => p.addEventListener('click', () => {
      $$('.petal', f4).forEach(x => x.classList.toggle('on', x === p));
      const d = DIM[p.dataset.dim];
      out.innerHTML = `<h4>${d[0]}</h4><h3 class="mt-s">${d[2]}</h3><p class="mt-s">${d[1]}</p><p class="small muted">Conexión con nuestros desarrollos: ${d[3]}</p>`;
    }));
  }

  /* -----------------------------------------------------------------------
     9. Capacidades estables frente a tecnologías variables (órbita)
     ----------------------------------------------------------------------- */
  const orbit = $('#orbit');
  if (orbit) {
    const techs = ['IA y datos', 'Robótica', 'Fabricación digital', 'Realidades extendidas', 'Sensores', 'Sistemas inteligentes', 'Agentes de IA', 'IA encarnada'];
    const caps = ['Pensamiento sistémico', 'Experimentación', 'Diseño', 'Evaluación', 'Responsabilidad', 'Aprendizaje permanente'];
    const news = ['Agencia epistémica', 'Metacognición', 'Pensamiento crítico', 'Creatividad', 'Verificación', 'Juicio ético', 'Competencias relacionales', 'Resiliencia sociotecnológica'];
    const ring = $('.r-out', orbit);
    techs.forEach((t, i) => { const a = (i / techs.length) * Math.PI * 2 - Math.PI / 2; const s = document.createElement('span'); s.className = 'tech'; s.textContent = t; s.style.left = (50 + 50 * Math.cos(a)) + '%'; s.style.top = (50 + 50 * Math.sin(a)) + '%'; ring.append(s); });
    const mid = $('.r-mid', orbit);
    caps.forEach((t, i) => { const a = (i / caps.length) * Math.PI * 2 - Math.PI / 2; const s = document.createElement('span'); s.className = 'cap'; s.textContent = t; s.style.left = (50 + 36 * Math.cos(a)) + '%'; s.style.top = (50 + 36 * Math.sin(a)) + '%'; mid.append(s); });
    const list = $('#orbit-new');
    $('#orbit-expand').addEventListener('click', e => {
      const on = e.currentTarget.getAttribute('aria-pressed') !== 'true';
      e.currentTarget.setAttribute('aria-pressed', on);
      list.innerHTML = on ? news.map(n => `<span class="tag line">${n}</span>`).join(' ') : '';
      $('#orbit-new-note').hidden = !on;
    });
  }

  /* -----------------------------------------------------------------------
     10. Seis retos emergentes
     ----------------------------------------------------------------------- */
  const RETOS = [
    { n: 'Crisis de la confianza', q: '¿Cómo distinguir conocimiento fundamentado de información fabricada?', e: 'En Mata v. Avianca (EE. UU., 2023) un tribunal sancionó a abogados por presentar sentencias inexistentes generadas con ChatGPT. En 2024, la firma Arup confirmó un fraude de cerca de 25 millones de dólares mediante una videollamada con participantes falsificados (deepfakes).', o: 'Ejercicios de verificación de fuentes integrados en cada curso; “cazar” referencias fabricadas como práctica formativa.', c: 'Vigilancia epistémica · alfabetización informacional' },
    { n: 'Dependencia cognitiva', q: '¿Qué sucede con nuestras capacidades cuando dejamos de ejercitarlas?', e: 'Estudios experimentales y encuestas (Bastani et al., 2025; Fan et al., 2025; Lee et al., 2025) sugieren que el uso sin andamiaje puede reducir la práctica autónoma, la autorregulación o el esfuerzo crítico. La evidencia aún es heterogénea.', o: 'Diseñar momentos “sin IA” y momentos “con IA tutora”; evaluar la transferencia.', c: 'Metacognición · aprendizaje autorregulado' },
    { n: 'Vulnerabilidad digital', q: '¿Podemos continuar aprendiendo cuando los sistemas tecnológicos dejan de funcionar?', e: 'El 8 y 9 de diciembre de 2026 un ciberataque, calificado como “de gran magnitud”, afectó el acceso al correo institucional de la Universidad Nacional de Colombia (medios que citan a la Dirección Nacional de Estrategia Digital). No hay información pública que lo atribuya a IA.', o: 'Planes de continuidad académica; copias locales; prácticas que no dependan de una sola plataforma.', c: 'Resiliencia sociotecnológica · ciberhigiene' },
    { n: 'Delegación de decisiones', q: '¿Quién responde cuando un agente de IA actúa en nuestro nombre?', e: 'Los agentes que ejecutan tareas (buscar, escribir, enviar, comprar) desplazan la pregunta de “quién escribió” a “quién decidió”. La Corte Constitucional (T-323 de 2024) recordó que la IA no puede sustituir el razonamiento humano en funciones indelegables.', o: 'Protocolos de supervisión humana y registro de decisiones en proyectos estudiantiles.', c: 'Juicio ético aplicado · responsabilidad' },
    { n: 'Soberanía del conocimiento', q: '¿Quién controla los datos y el conocimiento que producimos?', e: 'Gran parte de la producción académica pasa por plataformas privadas externas. TEJEMOS-IA propone preferir soluciones abiertas, de dominio y gobierno universitario, en el marco de la justicia tecnológica.', o: 'Infraestructuras abiertas, repositorios propios y criterios para elegir herramientas.', c: 'Ciudadanía digital · gobernanza de datos' },
    { n: 'Desigualdad cognitiva', q: '¿Estamos democratizando el aprendizaje o creando nuevas brechas de acceso, apropiación y autonomía?', e: 'UNESCO IESALC y UNU (2026) encuestaron 200 instituciones en 19 países de América Latina y el Caribe sobre la implementación de IA. Nuestra experiencia en territorios muestra que el acceso no garantiza la apropiación.', o: 'Formación situada, laboratorios en territorio y acompañamiento docente.', c: 'Apropiación crítica · equidad' }
  ];
  const rt = $('#retos-tabs');
  if (rt) {
    rt.innerHTML = RETOS.map((r, i) => `<button role="tab" aria-selected="${i === 0}" data-ri="${i}"><b>RETO ${i + 1}</b><span>${r.n}</span></button>`).join('');
    const show = i => {
      const r = RETOS[i];
      $$('button', rt).forEach((b, j) => b.setAttribute('aria-selected', j === i));
      $('#reto-panel').innerHTML = `<div><h3 class="q" style="font-size:34px">${r.q}</h3><p class="small mt-m">${r.e}</p></div><div class="card rule-aqua"><h4>Oportunidad pedagógica</h4><p>${r.o}</p></div><div class="card rule-violet"><h4>Capacidad a fortalecer</h4><p style="font-family:var(--serif);font-size:26px;line-height:1.25">${r.c}</p></div>`;
    };
    $$('button', rt).forEach(b => b.addEventListener('click', () => show(+b.dataset.ri)));
    show(0);
  }

  /* -----------------------------------------------------------------------
     11. ACTIVIDAD 5 · Laboratorio de futuros universitarios 2030
     ----------------------------------------------------------------------- */
  const FUT = [
    { n: 'La universidad desconectada', s: 'Durante tres semanas de semestre, estudiantes y docentes pierden el acceso a las plataformas académicas, al correo y a los asistentes de IA. Hay entregas, prácticas de laboratorio y un trabajo de campo en curso.' },
    { n: 'El agente académico autónomo', s: 'Un agente de IA puede inscribir asignaturas, leer la bibliografía, redactar entregas, responder foros y presentar evaluaciones en línea en nombre del estudiante. Algunas personas ya lo usan.' },
    { n: 'La evidencia manipulada', s: 'Un grupo de investigación descubre que parte de las fuentes, imágenes y datos de su proyecto fueron manipulados digitalmente. El artículo ya fue enviado a una revista.' },
    { n: 'La universidad de las inteligencias compartidas', s: 'Estudiantes, profesores y sistemas artificiales encarnados, como asistentes humanoides, participan juntos en clases, laboratorios y procesos creativos y científicos.' }
  ];
  const FIELDS = ['Una capacidad humana que debamos desarrollar', 'Una transformación pedagógica', 'Un principio ético', 'Una medida de protección o resiliencia', 'Una solución innovadora'];
  const ft = $('#futures-tabs');
  if (ft) {
    let fi = 0;
    ft.innerHTML = FUT.map((f, i) => `<button role="tab" aria-selected="${i === 0}" data-fi="${i}"><span>Escenario ${i + 1}</span><b>${f.n}</b></button>`).join('');
    const ff = $('#futures-fields');
    ff.innerHTML = FIELDS.map((f, i) => `<label>${f}<textarea class="field" data-fk="${i}" rows="5"></textarea></label>`).join('');
    const load = () => {
      $$('button', ft).forEach((b, j) => b.setAttribute('aria-selected', j === fi));
      $('#futures-scenario').textContent = FUT[fi].s;
      const saved = store.get('fut' + fi, []);
      $$('textarea', ff).forEach((t, i) => t.value = saved[i] || '');
    };
    $$('button', ft).forEach(b => b.addEventListener('click', () => { fi = +b.dataset.fi; load(); }));
    ff.addEventListener('input', () => store.set('fut' + fi, $$('textarea', ff).map(t => t.value)));
    $('#futures-export').addEventListener('click', () => {
      let txt = 'LABORATORIO DE FUTUROS UNIVERSITARIOS 2030\nCátedra Nacional de Ética en Investigación · UNAL · 10 dic. 2026\n\n';
      FUT.forEach((f, i) => { const s = store.get('fut' + i, []); txt += `ESCENARIO ${i + 1}. ${f.n}\n${f.s}\n`; FIELDS.forEach((k, j) => txt += `- ${k}: ${s[j] || ''}\n`); txt += '\n'; });
      download('laboratorio-futuros-2030.txt', txt);
    });
    $('#futures-clear').addEventListener('click', () => { if (confirm('¿Borrar las respuestas guardadas en este navegador para los cuatro escenarios?')) { FUT.forEach((_, i) => store.del('fut' + i)); load(); } });
    // temporizador
    let left = 0, tid = null;
    const tEl = $('#futures-timer');
    const paint = () => tEl.textContent = `${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
    $$('[data-min]').forEach(b => b.addEventListener('click', () => {
      clearInterval(tid); left = +b.dataset.min * 60; paint();
      tid = setInterval(() => { left = Math.max(0, left - 1); paint(); if (!left) clearInterval(tid); }, 1000);
    }));
    $('#futures-stop').addEventListener('click', () => { clearInterval(tid); });
    load(); paint();
  }

  /* -----------------------------------------------------------------------
     12. ACTIVIDAD 6 · Autoevaluación antes de entregar
     ----------------------------------------------------------------------- */
  const CHECK = [
    ['¿Comprendo lo que entrego?', 'Intenta explicarlo en voz alta, sin mirar el texto, a alguien de otra disciplina.'],
    ['¿Puedo defender mis decisiones?', 'Anota dos decisiones que tomaste y por qué descartaste otras alternativas.'],
    ['¿He verificado las evidencias?', 'Comprueba en la fuente original cada cita, dato y referencia; no en el resumen de la IA.'],
    ['¿Puedo identificar mi contribución intelectual?', 'Señala qué preguntas, ideas, datos o decisiones son tuyos.'],
    ['¿He respetado la privacidad y los derechos de terceros?', 'Revisa si ingresaste datos personales, sensibles o protegidos en herramientas externas.'],
    ['¿He declarado el uso de IA cuando corresponde?', 'Declara para qué la usaste, en qué parte y cómo verificaste el resultado.'],
    ['¿He cumplido las condiciones académicas?', 'Relee las reglas de la actividad: lo permitido cambia según el propósito de aprendizaje.'],
    ['¿Qué capacidad desarrollé durante esta actividad?', 'Nómbrala. Si no puedes, quizá la actividad la hizo otro.']
  ];
  const cl = $('#check-list');
  if (cl) {
    const st = store.get('check', {});
    cl.innerHTML = CHECK.map((c, i) => `<div class="check-item"><span class="qt">${c[0]}</span><span class="seg" role="group" aria-label="${c[0]}">${['Sí', 'En parte', 'Aún no'].map(o => `<button data-ci="${i}" data-v="${o}" aria-pressed="${st[i] === o}">${o}</button>`).join('')}</span></div>`).join('');
    const fb = $('#check-feedback');
    $$('button', cl).forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.ci; st[i] = b.dataset.v; store.set('check', st);
      $$(`button[data-ci="${i}"]`, cl).forEach(x => x.setAttribute('aria-pressed', x === b));
      fb.innerHTML = b.dataset.v === 'Sí' ? `<b>${CHECK[i][0]}</b> Bien. ¿Qué evidencia mostrarías si te lo preguntaran?` : `<b>Sugerencia:</b> ${CHECK[i][1]}`;
    }));
    $('#check-clear').addEventListener('click', () => { store.del('check'); for (const k in st) delete st[k]; $$('button', cl).forEach(x => x.setAttribute('aria-pressed', 'false')); fb.textContent = ''; });
  }

  /* -----------------------------------------------------------------------
     13. Bitácora de la huella del aprendizaje (prototipo de instrumento)
     ----------------------------------------------------------------------- */
  const bit = $('#bitacora');
  if (bit) {
    const fields = $$('[data-bk]', bit);
    const saved = store.get('bitacora', {});
    fields.forEach(f => { f.value = saved[f.dataset.bk] || ''; f.addEventListener('input', () => { saved[f.dataset.bk] = f.value; store.set('bitacora', saved); }); });
    $('#bitacora-export').addEventListener('click', () => {
      let t = 'BITÁCORA DE LA HUELLA DEL APRENDIZAJE (prototipo, no validado)\n\n';
      fields.forEach(f => t += `${f.closest('label').firstChild.textContent.trim()}\n${f.value}\n\n`);
      download('huella-del-aprendizaje.txt', t);
    });
    $('#bitacora-clear').addEventListener('click', () => { if (confirm('¿Borrar la bitácora guardada en este navegador?')) { store.del('bitacora'); fields.forEach(f => f.value = ''); } });
  }

  /* -----------------------------------------------------------------------
     14. Videos bajo demanda (requieren conexión)
     ----------------------------------------------------------------------- */
  $$('.video-facade').forEach(b => b.addEventListener('click', () => {
    if (!navigator.onLine) { b.querySelector('.play span').textContent = 'Sin conexión: el video no está disponible'; return; }
    const f = document.createElement('iframe');
    f.src = b.dataset.src; f.title = b.dataset.title || 'Video';
    f.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.style.cssText = 'width:100%;height:100%;border:0';
    b.replaceWith(f);
  }));

  /* -----------------------------------------------------------------------
     15. Nacho en el aula · lentes de observación de la interacción humano-máquina
     ----------------------------------------------------------------------- */
  const LENS = {
    atencion: { q: ['¿Hacia dónde se dirigen las miradas: al robot, a quien conduce la sesión, entre pares?', '¿Qué cambia en la atención cuando la IA ocupa un lugar físico en la mesa?'], l: 'La presencia capta la atención; no garantiza comprensión.' },
    autoridad: { q: ['¿Lo escuchamos o lo interrogamos?', '¿Alguien lo contradice o pide una fuente?'], l: 'Sesgo de automatización: un cuerpo y una voz no hacen más verdadera una respuesta. La vigilancia epistémica también aplica aquí.' },
    agencia: { q: ['¿Quién formula las preguntas?', '¿Quién decide qué hacer con lo que el sistema responde?'], l: 'En la producción académica, la agencia está en conservar las decisiones, no en evitar la herramienta.' },
    cuidado: { q: ['¿Qué capta un dispositivo con cámara y micrófono en un aula?', '¿Se informó a las personas y se pidió su consentimiento?'], l: 'Privacidad, consentimiento y datos de terceros: la ética empieza antes de la primera pregunta.' }
  };
  const hl = $('#hmi-lenses');
  if (hl) {
    const show = k => {
      $$('button', hl).forEach(b => b.setAttribute('aria-selected', b.dataset.lens === k));
      const d = LENS[k];
      $('#hmi-read').innerHTML = `<ul>${d.q.map(x => `<li>${x}</li>`).join('')}</ul><p class="link">→ ${d.l}</p>`;
    };
    $$('button', hl).forEach(b => b.addEventListener('click', () => show(b.dataset.lens)));
    show('atencion');
    document.addEventListener('slidechange', () => { $$('video').forEach(v => { if (!v.paused) v.pause(); }); });
  }
  /* Cambio de fragmento en videos (data-vsrc) */
  $$('[data-vsrc]').forEach(b => b.addEventListener('click', () => {
    const v = b.closest('.slide').querySelector('video'); if (!v) return;
    $$('[data-vsrc]', b.parentElement).forEach(x => x.classList.toggle('solid', x === b));
    if (!v.src.endsWith(b.dataset.vsrc)) v.src = b.dataset.vsrc;
    v.currentTime = 0; v.play().catch(() => {});
  }));
  /* Refuerzo de volumen para videos grabados con audio bajo (data-gain) */
  document.querySelectorAll('video[data-gain]').forEach(v => {
    let ctx = null;
    v.addEventListener('play', () => {
      try {
        if (!ctx) {
          const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
          ctx = new AC(); const g = ctx.createGain(); g.gain.value = +v.dataset.gain || 1;
          ctx.createMediaElementSource(v).connect(g).connect(ctx.destination);
        }
        if (ctx.state === 'suspended') ctx.resume();
      } catch (e) { /* si falla, el video suena con su volumen original */ }
    });
  });
})();
