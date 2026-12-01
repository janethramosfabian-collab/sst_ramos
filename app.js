(() => {
  'use strict';

  /* ---------- utilidades ---------- */
  const app = document.getElementById('app');
  const LETTERS = ['A', 'B', 'C', 'D', 'E'];

  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v === false || v == null) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function hash(str) {
    let x = 5381;
    for (let i = 0; i < str.length; i++) x = ((x << 5) + x + str.charCodeAt(i)) | 0;
    return (x >>> 0).toString(36);
  }

  /* ---------- progreso (localStorage con respaldo en memoria) ---------- */
  const KEY = 'jr-seg-minera-v1';
  let S = { stats: {}, best: 0, sessions: 0, mode: 'quiz' };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) S = Object.assign(S, JSON.parse(raw));
  } catch (e) { /* sin almacenamiento: sigue en memoria */ }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignorar */ }
  }

  /* ---------- banco ---------- */
  const TOPICS = [
    { id: 'gases', name: 'Gases y ventilación', sub: 'Oxígeno, caudal de aire, velocidades, mangas, ventiladores' },
    { id: 'voladura', name: 'Voladura y explosivos', sub: 'Cebo, atacado, mecha, tiro fallado, reingreso' },
    { id: 'diseno', name: 'Diseño y sostenimiento de mina', sub: 'Galerías, refugios, desatado, sostenimiento, señalización' },
    { id: 'transporte', name: 'Transporte y equipos', sub: 'Gradientes, galerías, locomotoras, bandas' },
    { id: 'salud', name: 'Salud ocupacional', sub: 'Polvo, ruido, temperatura, exámenes, lámparas' },
    { id: 'emergencia', name: 'Accidentes y emergencias', sub: 'Clasificación, plazos de aviso, estadísticas, simulacros' },
    { id: 'riesgo', name: 'Riesgo y controles', sub: 'Jerarquía de controles, IPERC, bloqueo, permisos' },
    { id: 'gestion', name: 'Gestión y conceptos', sub: 'Peligro, riesgo, PETS, comité, responsabilidades' }
  ];
  const TOPIC = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
  const CARDS = BANCO.map((x) => ({
    id: hash(x.q),
    topic: x.t,
    deck: x.m,
    q: x.q,
    correct: x.o[0],
    options: x.o,
    why: x.e,
    ref: x.r
  }));
  const byDeck = (d) => CARDS.filter((c) => c.deck === d);
  const failed = () => CARDS.filter((c) => S.stats[c.id] && S.stats[c.id].last === 'bad');
  const topicName = (c) => (TOPIC[c.topic] ? TOPIC[c.topic].name : 'General');
  const findCard = (sub) => {
    const m = CARDS.filter((c) => c.q.includes(sub));
    if (m.length !== 1) console.warn('findCard', sub, m.length);
    return m[0];
  };

  function record(card, ok) {
    const s = S.stats[card.id] || { ok: 0, bad: 0, last: null };
    if (ok) s.ok++; else s.bad++;
    s.last = ok ? 'ok' : 'bad';
    S.stats[card.id] = s;
    save();
  }

  /* ---------- estado de sesión ---------- */
  let session = null;
  let installEvent = null;
  let offlineReady = false;
  let confirmReset = false;

  function go(fn) {
    fn();
    window.scrollTo(0, 0);
  }

  /* ---------- pantalla: inicio ---------- */
  function strata(cards) {
    return h('div', { class: 'strata', 'aria-hidden': 'true' },
      cards.map((c) => {
        const st = S.stats[c.id];
        return h('i', { class: st ? (st.last === 'ok' ? 'ok' : 'bad') : '' });
      }));
  }

  function home() {
    session = null;
    try { SimUI.stop(); GasGame.stop(); } catch (e) { /* ignorar */ }
    document.title = 'Juegos de Seguridad Minera - JRamos';
    const answered = Object.keys(S.stats).length;
    const mastered = CARDS.filter((c) => S.stats[c.id] && S.stats[c.id].last === 'ok').length;
    const tot = Object.values(S.stats).reduce((a, s) => ({ ok: a.ok + s.ok, bad: a.bad + s.bad }), { ok: 0, bad: 0 });
    const acc = tot.ok + tot.bad ? Math.round((100 * tot.ok) / (tot.ok + tot.bad)) : 0;
    const nFail = failed().length;
    const modeWord = S.mode === 'quiz' ? 'Quiz' : 'Flashcards';

    const hero = h('canvas', { class: 'herocv', 'aria-hidden': 'true' });
    const view = h('div', { class: 'home' },
      h('header', { class: 'hero' }, hero,
        h('div', { class: 'herotxt' },
          h('h1', { text: 'Juegos de Seguridad Minera' }),
          h('p', { text: 'por JRamos. Repaso del D.S. 024-2016-EM para tu entrevista técnica, incluso sin internet.' }))),

      h('section', { class: 'games', 'aria-label': 'Juegos' },
        h('button', { class: 'game face', onclick: () => go(SimUI.start) },
          h('span', { class: 'gicon', 'aria-hidden': 'true' }, '⛏'),
          h('span', { class: 'gtxt' }, h('b', { text: 'Frente de voladura' }),
            h('span', { text: `Recorre la labor, toca lo que brilla y responde. ${SIM_STATIONS.length} estaciones, antes y después del disparo.` }))),
        h('button', { class: 'game gas', onclick: () => go(GasGame.start) },
          h('span', { class: 'gicon sig', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
          h('span', { class: 'gtxt' }, h('b', { text: 'Semáforo de gases' }),
            h('span', { text: `Lees un valor y decides si cumple. ${GAS_ITEMS.length} lecturas, rondas de 10.` })))),

      h('section', { 'aria-label': 'Preguntas por tema' },
        h('div', { class: 'sechead' },
          h('h2', { text: 'Preguntas por tema' }),
          h('div', { class: 'seg', role: 'group', 'aria-label': 'Modo de estudio' },
            h('button', { 'aria-pressed': String(S.mode === 'quiz'), onclick: () => { S.mode = 'quiz'; save(); home(); } }, 'Quiz'),
            h('button', { 'aria-pressed': String(S.mode === 'flash'), onclick: () => { S.mode = 'flash'; save(); home(); } }, 'Flashcards'))),
        h('div', { class: 'topics' }, TOPICS.map((t) => {
          const cs = CARDS.filter((c) => c.topic === t.id);
          const ok = cs.filter((c) => S.stats[c.id] && S.stats[c.id].last === 'ok').length;
          return h('button', { class: 'topic', onclick: () => go(() => start('t:' + t.id)) },
            h('span', { class: 'ttxt' }, h('b', { text: t.name }), h('span', { text: t.sub })),
            h('span', { class: 'tcount' }, h('b', { text: `${ok}/${cs.length}` })),
            strata(cs));
        }))),

      h('section', { 'aria-label': 'Repaso rápido' },
        h('div', { class: 'sechead' }, h('h2', { text: 'Repaso rápido' })),
        h('div', { class: 'quick' },
          h('button', { class: 'q', onclick: () => go(() => start('exam', 'quiz')) }, h('b', { text: 'Examen de 10' }), h('span', { text: 'Al azar, como en la entrevista' })),
          h('button', { class: 'q', onclick: () => go(() => start('c')) }, h('b', { text: 'Conceptos de cajón' }), h('span', { text: `${byDeck('c').length} que todo ingeniero sabe` })),
          h('button', { class: 'q', onclick: () => go(() => start('all')) }, h('b', { text: 'Todo mezclado' }), h('span', { text: `${modeWord}, las ${CARDS.length}` })),
          h('button', { class: 'q', disabled: !nFail, onclick: () => go(() => start('fails')) }, h('b', { text: 'Repasar falladas' }), h('span', { text: nFail ? `${nFail} por reforzar` : 'Aún no tienes falladas' })))),

      h('div', { class: 'stats' },
        h('div', { class: 'stat' }, h('b', { text: `${mastered}/${CARDS.length}` }), h('span', { text: 'dominadas' })),
        h('div', { class: 'stat' }, h('b', { text: `${acc}%` }), h('span', { text: 'aciertos' })),
        h('div', { class: 'stat' }, h('b', { text: String(S.best) }), h('span', { text: 'mejor racha' }))),

      h('div', { class: 'tools' },
        !isStandalone() && installEvent && h('button', { class: 'btn primary', onclick: doInstall }, 'Instalar en mi celular'),
        h('div', { class: 'chip' }, h('span', { class: 'dot' + (offlineReady ? ' on' : '') }),
          isStandalone() ? 'Estás usando la app instalada' : offlineReady ? 'Listo para usar sin internet' : 'Preparando modo sin internet…'),
        !isStandalone() && !installEvent && h('p', { class: 'hint', text: 'Para instalarla como app en Android: en Chrome toca el menú ⋮ y elige «Instalar app». Si solo ves «Agregar a la pantalla principal», se crea un simple acceso directo.' }),
        !isStandalone() && h('button', { class: 'btn ghost', onclick: () => go(diag) }, '¿No se instala? Diagnóstico'),
        answered > 0 && h('button', {
          class: 'btn ghost',
          onclick: () => {
            if (!confirmReset) { confirmReset = true; home(); return; }
            S.stats = {}; S.best = 0; S.sessions = 0; confirmReset = false; save(); home();
          }
        }, confirmReset ? 'Toca otra vez para borrar todo el progreso' : 'Borrar mi progreso')));

    app.replaceChildren(view);
    SimUI.preview(hero);
  }

  function isStandalone() {
    try {
      return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    } catch (e) { return false; }
  }

  /* ---------- diagnóstico de instalación ---------- */
  async function diag() {
    session = null;
    const list = h('ul', { class: 'diag' });
    const note = h('p', { class: 'hint', text: 'Comprobando…' });
    app.replaceChildren(h('div', null,
      h('div', { class: 'top' },
        h('button', { class: 'back', 'aria-label': 'Volver al inicio', onclick: () => go(home) }, '←'),
        h('div', { class: 'meter' }, h('div', { class: 'label' }, h('span', { text: 'Diagnóstico de instalación' })))),
      note, list, h('div', { id: 'diagfix' })));

    const problems = [];
    const add = (ok, label, detail) => {
      if (!ok) problems.push(label);
      list.append(h('li', { class: ok ? 'ok' : 'bad' },
        h('b', { text: (ok ? '✓ ' : '✗ ') + label }),
        detail && h('span', { text: detail })));
    };

    add(window.isSecureContext, 'Dirección segura (https)',
      window.isSecureContext ? null : 'Abre la página con https://, no desde un archivo ni con http://.');

    let manifest = null;
    let manifestUrl = null;
    try {
      const link = document.querySelector('link[rel="manifest"]');
      manifestUrl = new URL(link.getAttribute('href'), location.href).href;
      const res = await fetch(manifestUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(res.status);
      manifest = await res.json();
      add(true, 'Manifiesto de la app', manifest.name);
    } catch (e) {
      add(false, 'Manifiesto de la app', 'No se pudo cargar manifest.webmanifest. Revisa que ese archivo esté en la raíz del repositorio.');
    }

    if (manifest) {
      const icons = manifest.icons || [];
      const results = await Promise.all(icons.map(async (ic) => {
        try {
          const r = await fetch(new URL(ic.src, manifestUrl).href, { cache: 'no-store' });
          return r.ok ? null : ic.src;
        } catch (e) { return ic.src; }
      }));
      const missing = results.filter(Boolean);
      add(icons.length > 0 && !missing.length, 'Íconos de la app',
        missing.length ? 'No cargan: ' + missing.join(', ') + '. Sube la carpeta «icons» completa a GitHub.' : `${icons.length} de ${icons.length} cargan bien`);
    }

    let reg = null;
    try { reg = await navigator.serviceWorker.getRegistration(); } catch (e) { /* ignorar */ }
    add(!!(reg && reg.active), 'Modo sin internet (service worker)',
      reg && reg.active ? (navigator.serviceWorker.controller ? 'Activo' : 'Instalado; se activa al recargar la página') : 'Aún no está activo. Recarga la página con internet.');

    const standalone = isStandalone();
    if (standalone) {
      list.append(h('li', { class: 'ok' }, h('b', { text: '✓ Ya estás dentro de la app instalada' })));
    } else {
      list.append(h('li', { class: installEvent ? 'ok' : 'warn' },
        h('b', { text: (installEvent ? '✓ ' : '• ') + 'Chrome ofrece instalar ahora' }),
        h('span', { text: installEvent ? 'Usa el botón «Instalar en mi celular» de la pantalla de inicio.' : 'Chrome todavía no mostró el aviso. Es normal si ya había un acceso directo o si acabas de abrir la página.' })));
    }
    note.textContent = problems.length
      ? 'Hay algo que corregir (marcado con ✗). Cuando lo arregles, recarga la página.'
      : 'Todo está en orden. Si no ves «Instalar app», sigue los pasos de abajo.';

    if (!problems.length && !standalone) {
      document.getElementById('diagfix').append(
        h('h3', { class: 'sub', text: 'Para instalarla como app' }),
        h('ol', { class: 'steps' },
          h('li', null, 'Quita el acceso directo anterior: mantén presionado su ícono en la pantalla principal y elige «Quitar» (no «Desinstalar» si no aparece).'),
          h('li', null, 'En Chrome abre el menú ⋮ y toca «Instalar app» (a veces dice «Instalar Juegos de Seguridad Minera»). Evita «Agregar a la pantalla principal».'),
          h('li', null, 'Confirma en «Instalar». El ícono amarillo del casco aparecerá en tu menú de aplicaciones.'),
          h('li', null, 'Si Chrome no muestra «Instalar app», cierra Chrome por completo, vuelve a abrir la dirección y espera unos 10 segundos.')));
    }
  }

  async function doInstall() {
    if (!installEvent) return;
    installEvent.prompt();
    try { await installEvent.userChoice; } catch (e) { /* ignorar */ }
    installEvent = null;
    home();
  }

  /* ---------- armar sesión ---------- */
  function start(kind, forceMode, poolOverride, titleOverride) {
    let pool;
    let title;
    if (poolOverride) { pool = poolOverride; title = titleOverride || 'Repaso'; }
    else if (kind.startsWith('t:')) { const t = TOPIC[kind.slice(2)]; pool = CARDS.filter((c) => c.topic === t.id); title = t.name; }
    else if (kind === 'c') { pool = byDeck('c'); title = 'Conceptos de cajón'; }
    else if (kind === 'fails') { pool = failed(); title = 'Falladas'; }
    else if (kind === 'exam') { pool = shuffle(CARDS).slice(0, 10); title = 'Examen de 10'; }
    else { pool = CARDS; title = 'Todo mezclado'; }
    if (!pool.length) { home(); return; }
    session = {
      kind, title, pool,
      mode: forceMode || S.mode,
      list: shuffle(pool),
      i: 0, ok: 0, streak: 0, bad: [],
      cur: null
    };
    S.sessions++;
    save();
    show();
  }

  function startList(list, title) { start('list', 'quiz', list, title); }

  function show() {
    if (!session) return home();
    if (session.i >= session.list.length) return finish();
    const card = session.list[session.i];
    if (session.mode === 'quiz') {
      const opts = shuffle(card.options.map((t) => ({ t, ok: t === card.correct })));
      session.cur = { card, opts, answered: false, flipped: false };
      renderQuiz();
    } else {
      session.cur = { card, answered: false, flipped: false };
      renderFlash();
    }
  }

  function topBar() {
    const n = session.list.length;
    const pct = Math.round((100 * session.i) / n);
    return h('div', { class: 'top' },
      h('button', { class: 'back', 'aria-label': 'Volver al inicio', onclick: () => go(home) }, '←'),
      h('div', { class: 'meter' },
        h('div', { class: 'label' },
          h('span', { text: session.title }),
          h('span', { text: `${Math.min(session.i + 1, n)} / ${n}` })),
        h('div', { class: 'bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(n), 'aria-valuenow': String(session.i) },
          h('i', { style: `width:${pct}%` }))));
  }

  /* ---------- quiz ---------- */
  function renderQuiz() {
    const { card, opts } = session.cur;
    const optEls = opts.map((o, idx) =>
      h('button', { class: 'opt', 'data-i': String(idx), onclick: () => answer(idx) },
        h('span', { class: 'k', 'aria-hidden': 'true' }, LETTERS[idx]),
        h('span', { class: 't', text: o.t }),
        h('span', { class: 'mark', 'aria-hidden': 'true' })));
    const feedback = h('div', { id: 'fb', 'aria-live': 'polite' });
    app.replaceChildren(h('div', null,
      topBar(),
      h('span', { class: 'tag', text: topicName(card) }),
      h('h2', { class: 'question', text: card.q }),
      h('div', { class: 'opts', role: 'group', 'aria-label': 'Opciones' }, optEls),
      feedback));
  }

  function answer(idx) {
    const cur = session.cur;
    if (cur.answered) return;
    cur.answered = true;
    const picked = cur.opts[idx];
    const ok = picked.ok;
    record(cur.card, ok);
    if (ok) {
      session.ok++; session.streak++;
      if (session.streak > S.best) { S.best = session.streak; save(); }
    } else {
      session.streak = 0;
      session.bad.push(cur.card);
    }
    document.querySelectorAll('.opt').forEach((el, i) => {
      el.disabled = true;
      const o = cur.opts[i];
      const mark = el.querySelector('.mark');
      if (o.ok) { el.classList.add('correct'); mark.textContent = '✓'; }
      else if (i === idx) { el.classList.add('wrong'); mark.textContent = '✗'; }
      else el.classList.add('dim');
    });
    const last = session.i + 1 >= session.list.length;
    const next = h('button', { class: 'btn primary next', id: 'next', onclick: () => go(advance) }, last ? 'Ver resultado' : 'Siguiente');
    const fb = document.getElementById('fb');
    fb.replaceChildren(
      h('div', { class: 'explain' },
        h('p', { class: 'verdict ' + (ok ? 'ok' : 'bad'), text: ok ? 'Correcto' + (session.streak > 1 ? `, racha de ${session.streak}` : '') : 'No era esa. La correcta está en verde.' }),
        h('p', { text: cur.card.why }),
        h('p', { class: 'ref', text: 'Reglamento: ' + cur.card.ref })),
      next);
    next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    next.focus({ preventScroll: true });
  }

  function advance() {
    session.i++;
    show();
  }

  /* ---------- flashcards ---------- */
  function renderFlash() {
    const { card, flipped } = session.cur;
    const front = h('button', { class: 'card', id: 'card', 'aria-label': 'Ver respuesta', onclick: flip },
      h('div', { class: 'side' }, h('span', { class: 'tag', text: topicName(card) })),
      h('p', { class: 'big', text: card.q }),
      h('div', { class: 'tapnote', text: 'Toca para ver la respuesta' }));
    const back = h('div', { class: 'card answer', id: 'card', 'aria-live': 'polite' },
      h('div', { class: 'side' }, h('span', { class: 'tag', text: 'Respuesta' })),
      h('p', { class: 'ans', text: card.correct }),
      h('p', { class: 'why', text: card.why }),
      h('p', { class: 'ref', text: 'Reglamento: ' + card.ref }));
    const pair = flipped && h('div', { class: 'pair' },
      h('button', { class: 'btn again', onclick: () => grade(false) }, 'Repasar'),
      h('button', { class: 'btn know', onclick: () => grade(true) }, 'Lo sé'));
    app.replaceChildren(h('div', null, topBar(), flipped ? back : front,
      flipped && h('p', { class: 'hint', style: 'margin-top:10px', text: 'Pregunta: ' + card.q }), pair));
    if (flipped) {
      const btn = app.querySelector('.btn.know');
      if (btn) {
        btn.focus({ preventScroll: true });
        btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
    }
  }

  function flip() {
    session.cur.flipped = true;
    renderFlash();
  }

  function grade(ok) {
    const { card } = session.cur;
    record(card, ok);
    if (ok) {
      session.ok++; session.streak++;
      if (session.streak > S.best) { S.best = session.streak; save(); }
    } else {
      session.streak = 0;
      session.bad.push(card);
    }
    go(advance);
  }

  /* ---------- resultado ---------- */
  function finish() {
    const n = session.list.length;
    const pct = Math.round((100 * session.ok) / n);
    const msg = pct >= 90 ? 'Excelente, estás listo' : pct >= 70 ? 'Buen nivel, afina los detalles' : pct >= 50 ? 'Vas bien, repasa las falladas' : 'Sigue practicando, se logra con repetición';
    const words = session.mode === 'quiz' ? 'aciertos' : 'las sabías';
    const nFail = session.bad.length;
    const kind = session.kind;
    const view = h('div', null,
      h('div', { class: 'top' },
        h('button', { class: 'back', 'aria-label': 'Volver al inicio', onclick: () => go(home) }, '←'),
        h('div', { class: 'meter' }, h('div', { class: 'label' }, h('span', { text: session.title }), h('span', { text: 'Resultado' })))),
      h('div', { class: 'result' },
        h('div', { class: 'score', text: `${session.ok}/${n}` }),
        h('p', { class: 'pct', text: `${pct}% de ${words}` }),
        h('h2', { text: msg })),
      h('div', { class: 'tools' },
        nFail > 0 && h('button', { class: 'btn primary', onclick: () => go(() => retry(session.bad.slice())) }, `Repasar las ${nFail} falladas ahora`),
        h('button', { class: 'btn', onclick: () => go(() => start(kind, session.mode, kind === 'exam' ? null : session.pool, session.title)) }, 'Repetir este mazo'),
        h('button', { class: 'btn ghost', onclick: () => go(home) }, 'Volver al inicio')),
      nFail > 0 && h('div', null,
        h('h3', { class: 'sub', text: 'Para repasar' }),
        h('ul', { class: 'fails' }, session.bad.map((c) =>
          h('li', null, h('b', { text: c.q }), h('span', { text: c.correct }))))));
    app.replaceChildren(view);
  }

  function retry(list) {
    session = { kind: 'fails', title: 'Falladas', mode: session.mode, list: shuffle(list), i: 0, ok: 0, streak: 0, bad: [], cur: null };
    show();
  }

  /* ---------- teclado ---------- */
  document.addEventListener('keydown', (e) => {
    if (!session || !session.cur || e.metaKey || e.ctrlKey || e.altKey) return;
    if (session.mode === 'quiz') {
      const cur = session.cur;
      if (!cur.answered && /^[1-4]$/.test(e.key)) { e.preventDefault(); answer(Number(e.key) - 1); }
      else if (cur.answered && (e.key === 'Enter' || e.key === ' ')) {
        const nx = document.getElementById('next');
        if (nx && document.activeElement !== nx) { e.preventDefault(); nx.click(); }
      }
    } else if (!session.cur.flipped && (e.key === ' ' || e.key === 'Enter')) {
      e.preventDefault(); flip();
    }
  });

  /* ---------- instalación y modo sin internet ---------- */
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    installEvent = e;
    if (document.querySelector('.home')) home();
  });
  window.addEventListener('appinstalled', () => { installEvent = null; if (document.querySelector('.home')) home(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
        offlineReady = true;
        if (document.querySelector('.home')) home();
      }).catch(() => { /* sin SW (por ejemplo, abierto como archivo): la app igual funciona */ });
    });
  }

  window.JR = { h, shuffle, hash, record, S, save, CARDS, findCard, home, app, go, startList };
  home();
})();
