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
  const CARDS = BANCO.map((x) => ({
    id: hash(x.q),
    deck: x.m,
    q: x.q,
    correct: x.o[0],
    options: x.o,
    why: x.e,
    ref: x.r
  }));
  const byDeck = (d) => CARDS.filter((c) => c.deck === d);
  const failed = () => CARDS.filter((c) => S.stats[c.id] && S.stats[c.id].last === 'bad');
  const DECK_NAME = { c: 'Conceptos', n: 'Números clave' };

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
  function home() {
    session = null;
    document.title = 'Juegos de Seguridad Minera - JRamos';
    const answered = Object.keys(S.stats).length;
    const mastered = CARDS.filter((c) => S.stats[c.id] && S.stats[c.id].last === 'ok').length;
    const tot = Object.values(S.stats).reduce((a, s) => ({ ok: a.ok + s.ok, bad: a.bad + s.bad }), { ok: 0, bad: 0 });
    const acc = tot.ok + tot.bad ? Math.round((100 * tot.ok) / (tot.ok + tot.bad)) : 0;
    const nFail = failed().length;
    const modeWord = S.mode === 'quiz' ? 'Quiz' : 'Flashcards';

    const deckBtn = (num, title, sub, onclick, opts = {}) =>
      h('button', { class: 'deck' + (opts.alt ? ' alt' : ''), onclick, disabled: opts.disabled },
        h('div', { class: 'num', 'aria-hidden': 'true' }, num),
        h('div', { class: 'txt' }, h('b', { text: title }), h('span', { text: sub })));

    const view = h('div', null,
      h('div', { class: 'brand' },
        h('h1', { text: 'Juegos de Seguridad Minera' }),
        h('span', { class: 'by', text: 'JRamos' }),
        h('p', { text: 'Repaso para la entrevista técnica, basado en el Reglamento de SSO en Minería (D.S. 024-2016-EM). Funciona sin internet.' })),

      h('div', { class: 'seg', role: 'group', 'aria-label': 'Modo de estudio' },
        h('button', { 'aria-pressed': String(S.mode === 'quiz'), onclick: () => { S.mode = 'quiz'; save(); home(); } }, 'Quiz'),
        h('button', { 'aria-pressed': String(S.mode === 'flash'), onclick: () => { S.mode = 'flash'; save(); home(); } }, 'Flashcards')),

      h('div', { class: 'stats' },
        h('div', { class: 'stat' }, h('b', { text: `${mastered}/${CARDS.length}` }), h('span', { text: 'dominadas' })),
        h('div', { class: 'stat' }, h('b', { text: `${acc}%` }), h('span', { text: 'aciertos' })),
        h('div', { class: 'stat' }, h('b', { text: String(S.best) }), h('span', { text: 'mejor racha' }))),

      h('div', { class: 'decks' },
        deckBtn(String(byDeck('c').length), 'Conceptos de cajón', `${modeWord} · peligro, riesgo, IPERC, PETAR…`, () => go(() => start('c'))),
        deckBtn(String(byDeck('n').length), 'Números clave', `${modeWord} · oxígeno, aire, distancias, plazos…`, () => go(() => start('n'))),
        deckBtn(String(CARDS.length), 'Todo mezclado', `${modeWord} · las ${CARDS.length} en desorden`, () => go(() => start('all'))),
        deckBtn('10', 'Examen rápido', 'Quiz · 10 al azar, como en la entrevista', () => go(() => start('exam', 'quiz')), { alt: true }),
        deckBtn(String(nFail), 'Repasar falladas', nFail ? `${modeWord} · las que fallaste la última vez` : 'Aún no tienes falladas', () => go(() => start('fails')), { alt: true, disabled: !nFail })),

      h('div', { class: 'tools' },
        installEvent && h('button', { class: 'btn primary', onclick: doInstall }, 'Instalar en mi celular'),
        h('div', { class: 'chip' }, h('span', { class: 'dot' + (offlineReady ? ' on' : '') }),
          offlineReady ? 'Listo para usar sin internet' : 'Preparando modo sin internet…'),
        !installEvent && h('p', { class: 'hint', text: 'Para instalarla en Android: abre el menú ⋮ de Chrome y elige «Instalar app» o «Agregar a la pantalla principal».' }),
        answered > 0 && h('button', {
          class: 'btn ghost',
          onclick: () => {
            if (!confirmReset) { confirmReset = true; home(); return; }
            S.stats = {}; S.best = 0; S.sessions = 0; confirmReset = false; save(); home();
          }
        }, confirmReset ? 'Toca otra vez para borrar todo el progreso' : 'Borrar mi progreso')));

    app.replaceChildren(view);
  }

  async function doInstall() {
    if (!installEvent) return;
    installEvent.prompt();
    try { await installEvent.userChoice; } catch (e) { /* ignorar */ }
    installEvent = null;
    home();
  }

  /* ---------- armar sesión ---------- */
  function start(kind, forceMode) {
    let pool;
    let title;
    if (kind === 'c') { pool = byDeck('c'); title = 'Conceptos de cajón'; }
    else if (kind === 'n') { pool = byDeck('n'); title = 'Números clave'; }
    else if (kind === 'fails') { pool = failed(); title = 'Falladas'; }
    else if (kind === 'exam') { pool = shuffle(CARDS).slice(0, 10); title = 'Examen rápido'; }
    else { pool = CARDS; title = 'Todo mezclado'; }
    if (!pool.length) { home(); return; }
    session = {
      kind, title,
      mode: forceMode || S.mode,
      list: shuffle(pool),
      i: 0, ok: 0, streak: 0, bad: [],
      cur: null
    };
    S.sessions++;
    save();
    show();
  }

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
      h('span', { class: 'tag', text: DECK_NAME[card.deck] }),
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
        h('p', { class: 'verdict ' + (ok ? 'ok' : 'bad'), text: ok ? '✓ Correcto' + (session.streak > 1 ? ` · racha de ${session.streak}` : '') : '✗ No era esa. La correcta está en verde.' }),
        h('p', { text: cur.card.why }),
        h('p', { class: 'ref', text: 'Reglamento · ' + cur.card.ref })),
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
      h('div', { class: 'side' }, h('span', { class: 'tag', text: DECK_NAME[card.deck] })),
      h('p', { class: 'big', text: card.q }),
      h('div', { class: 'tapnote', text: 'Toca para ver la respuesta' }));
    const back = h('div', { class: 'card answer', id: 'card', 'aria-live': 'polite' },
      h('div', { class: 'side' }, h('span', { class: 'tag', text: 'Respuesta' })),
      h('p', { class: 'ans', text: card.correct }),
      h('p', { class: 'why', text: card.why }),
      h('p', { class: 'ref', text: 'Reglamento · ' + card.ref }));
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
        h('button', { class: 'btn', onclick: () => go(() => start(kind, session.mode)) }, 'Repetir este mazo'),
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
    if (!session) home();
  });
  window.addEventListener('appinstalled', () => { installEvent = null; if (!session) home(); });

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').then(() => navigator.serviceWorker.ready).then(() => {
        offlineReady = true;
        if (!session) home();
      }).catch(() => { /* sin SW (por ejemplo, abierto como archivo): la app igual funciona */ });
    });
  }

  home();
})();
