/* Semáforo de gases y aire: lecturas rápidas, decides si cumplen el reglamento.
   Solo valores verificados en el texto del reglamento (artículos citados). El Anexo 15 no se usa. */
const GAS_ITEMS = [
  /* Oxígeno · Art. 246 b: mínimo 19.5 % */
  {big:'20.9 %', ctx:'Oxígeno en la galería principal', ok:true,  e:'El mínimo de oxígeno en el ambiente de trabajo subterráneo es 19.5 %. Aquí hay más que eso.', r:'Art. 246 b'},
  {big:'19.0 %', ctx:'Oxígeno en un frente ciego',      ok:false, e:'Está por debajo del mínimo de 19.5 %. No se debe trabajar hasta ventilar y volver a medir.', r:'Art. 246 b'},
  {big:'19.5 %', ctx:'Oxígeno en un crucero',           ok:true,  e:'Justo en el mínimo permitido (19.5 %), sin margen: conviene reforzar la ventilación.', r:'Art. 246 b'},
  {big:'18.5 %', ctx:'Oxígeno en una chimenea',         ok:false, e:'Menos de 19.5 % de oxígeno: no cumple. Las labores ciegas se miden antes de entrar.', r:'Art. 246 a, b'},
  /* Escape de equipos diésel · Art. 254 c, d, e */
  {big:'350 ppm', ctx:'CO en el escape de un scoop',     ok:true,  e:'El CO en el escape debe estar por debajo de 500 ppm.', r:'Art. 254 c'},
  {big:'620 ppm', ctx:'CO en el escape de un camión',    ok:false, e:'Pasa de 500 ppm de CO: se suspende la operación del equipo y no entra a la mina.', r:'Art. 254 c, e (2)'},
  {big:'450 ppm', ctx:'CO en el escape de un jumbo',     ok:true,  e:'Está por debajo de 500 ppm de CO. Se sigue midiendo cada semana.', r:'Art. 254 c'},
  {big:'80 ppm',  ctx:'NO₂ en el escape de un scoop',    ok:true,  e:'El NO₂ en el escape no debe superar 100 ppm.', r:'Art. 254 d'},
  {big:'130 ppm', ctx:'NO₂ en el escape de un camión',   ok:false, e:'Pasa de 100 ppm de NO₂: se suspende la operación del equipo.', r:'Art. 254 d, e (2)'},
  /* Polvo respirable · Art. 111 */
  {big:'2.4 mg/m³', ctx:'Polvo respirable, jornada de 8 h', ok:true,  e:'El límite de polvo respirable es 3 mg/m³ para una jornada de 8 horas.', r:'Art. 111'},
  {big:'4.2 mg/m³', ctx:'Polvo respirable, jornada de 8 h', ok:false, e:'Supera 3 mg/m³: se paraliza la actividad hasta controlar la causa.', r:'Art. 111'},
  /* Metano · Art. 259 */
  {big:'0.3 %', ctx:'Metano en una mina de carbón', ok:true,  e:'Hasta 0.5 % de metano la zona no es «gaseada».', r:'Art. 259'},
  {big:'0.8 %', ctx:'Metano en una mina de carbón', ok:false, e:'Pasa de 0.5 %: la zona se clasifica «gaseada» (aire por persona al doble, metano medido cada hora).', r:'Art. 259 a, b'},
  /* Velocidad del aire · Art. 248 */
  {big:'15 m/min',  ctx:'Velocidad del aire en una galería de explotación', ok:false, e:'La velocidad no puede ser menor de 20 m/min.', r:'Art. 248'},
  {big:'120 m/min', ctx:'Velocidad del aire en una galería de explotación', ok:true,  e:'Está entre 20 y 250 m/min, el rango permitido.', r:'Art. 248'},
  {big:'300 m/min', ctx:'Velocidad del aire en una galería de explotación', ok:false, e:'No puede pasar de 250 m/min.', r:'Art. 248'},
  {big:'22 m/min',  ctx:'Velocidad del aire en una labor donde se usa ANFO', ok:false, e:'Con ANFO u otros agentes de voladura la velocidad mínima sube a 25 m/min.', r:'Art. 248'},
  {big:'25 m/min',  ctx:'Velocidad del aire en una labor donde se usa ANFO', ok:true,  e:'Con ANFO el mínimo es 25 m/min. Está justo en el límite.', r:'Art. 248'},
  /* Aire por persona según altitud · Art. 247 */
  {big:'3 m³/min', ctx:'Aire por persona a 1 000 msnm',  ok:true,  e:'Hasta 1 500 msnm se necesitan 3 m³/min por persona.', r:'Art. 247'},
  {big:'4 m³/min', ctx:'Aire por persona a 3 800 msnm',  ok:false, e:'De 3 000 a 4 000 msnm se necesitan 5 m³/min por persona.', r:'Art. 247 (2)'},
  {big:'5 m³/min', ctx:'Aire por persona a 3 800 msnm',  ok:true,  e:'De 3 000 a 4 000 msnm el mínimo es 5 m³/min por persona.', r:'Art. 247 (2)'},
  {big:'5 m³/min', ctx:'Aire por persona a 4 200 msnm',  ok:false, e:'Sobre 4 000 msnm se necesitan 6 m³/min por persona.', r:'Art. 247 (3)'},
  {big:'4 m³/min', ctx:'Aire por persona a 2 000 msnm',  ok:true,  e:'De 1 500 a 3 000 msnm el mínimo es 4 m³/min por persona.', r:'Art. 247 (1)'},
  /* Temperatura corporal · Art. 106 */
  {big:'38.4 °C', ctx:'Temperatura de un trabajador antes de ingresar', ok:false, e:'Si pasa de 38 °C no se le permite ingresar ni seguir trabajando.', r:'Art. 106'},
  {big:'36.6 °C', ctx:'Temperatura de un trabajador antes de ingresar', ok:true,  e:'Está dentro del rango: ni más de 38 °C ni menos de 36 °C.', r:'Art. 106'},
  {big:'35.5 °C', ctx:'Temperatura de un trabajador antes de ingresar', ok:false, e:'Menos de 36 °C: no se le permite ingresar ni seguir trabajando.', r:'Art. 106'},
  /* Situaciones con regla de gases y ventilación */
  {big:'Scoop a gasolina', ctx:'Entra a una mina subterránea', ok:false, e:'Está terminantemente prohibido el ingreso de vehículos con motor a gasolina a minas subterráneas.', r:'Art. 253'},
  {big:'Autorescatador de 30 min', ctx:'Protección contra CO que entrega la mina', ok:true, e:'Los respiradores de auto rescate se fabrican para una protección mínima de 30 minutos.', r:'Art. 255'},
  {big:'Autorescatador de 20 min', ctx:'Protección contra CO que entrega la mina', ok:false, e:'La protección mínima exigida es de 30 minutos.', r:'Art. 255'},
  {big:'Manga a 12 m del frente', ctx:'Labor de desarrollo ventilada con manga', ok:true,  e:'La manga debe quedar a no más de 15 m del frente de disparo.', r:'Art. 246 f'},
  {big:'Manga a 25 m del frente', ctx:'Labor de desarrollo ventilada con manga', ok:false, e:'Está más lejos de lo permitido: máximo 15 m del frente de disparo.', r:'Art. 246 f'},
  {big:'70 m de avance sin ventilador auxiliar', ctx:'Labor con una sola vía de acceso', ok:false, e:'Con más de 60 m de avance y una sola vía de acceso el ventilador auxiliar es obligatorio.', r:'Art. 246 f'},
  {big:'Ingreso 30 min después del disparo', ctx:'Con gases y polvo aún sobre los límites', ok:false, e:'Está prohibido entrar a labores de reciente disparo hasta que gases y polvo estén por debajo de los límites.', r:'Art. 240'},
  {big:'Ventilador auxiliar con falla', ctx:'La labor sigue trabajando', ok:false, e:'Si el ventilador falla, la labor se paraliza y se clausura el acceso hasta verificar que el aire volvió a la normalidad.', r:'Art. 250'}
];

const GasGame = (() => {
  'use strict';
  const J = () => window.JR;
  const ROUND = 10, TIME = 10;
  let g, tick, keyH, alive = false;

  function pickRound() {
    const { shuffle } = J();
    const yes = shuffle(GAS_ITEMS.filter((i) => i.ok)).slice(0, 4);
    const no = shuffle(GAS_ITEMS.filter((i) => !i.ok)).slice(0, ROUND - yes.length);
    return shuffle(yes.concat(no));
  }

  function start() {
    const JR = J();
    g = { list: pickRound(), i: 0, ok: 0, streak: 0, best: 0, bad: [], timed: !!JR.S.gasTimer, left: TIME, done: false, cur: null };
    alive = true;
    if (keyH) document.removeEventListener('keydown', keyH);
    keyH = (e) => {
      if (!alive || !g || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!g.done && (e.key === 'ArrowLeft' || e.key === 'n')) { e.preventDefault(); answer(false); }
      else if (!g.done && (e.key === 'ArrowRight' || e.key === 'c')) { e.preventDefault(); answer(true); }
      else if (g.done && e.key === 'Enter') { const nx = document.getElementById('gnext'); if (nx && document.activeElement !== nx) { e.preventDefault(); nx.click(); } }
    };
    document.addEventListener('keydown', keyH);
    show();
  }
  function stop() { alive = false; clearInterval(tick); if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; } }

  function show() {
    if (g.i >= g.list.length) return finish();
    g.done = false; g.left = TIME;
    render();
    clearInterval(tick);
    if (g.timed) tick = setInterval(() => {
      if (!alive || g.done) return;
      g.left -= 0.1;
      const b = document.getElementById('gtime');
      if (b) b.style.width = Math.max(0, 100 * g.left / TIME) + '%';
      if (g.left <= 0) answer(null);
    }, 100);
  }

  function render() {
    const JR = J(), { h } = JR;
    const it = g.list[g.i], n = g.list.length;
    const light = (cls) => h('i', { class: 'lamp ' + cls, id: 'l-' + cls });
    JR.app.replaceChildren(h('div', { class: 'gas' },
      h('div', { class: 'top' },
        h('button', { class: 'back', 'aria-label': 'Salir del semáforo', onclick: () => { stop(); JR.go(JR.home); } }, '←'),
        h('div', { class: 'meter' },
          h('div', { class: 'label' }, h('span', { text: 'Semáforo de gases' }), h('span', { text: `${g.i + 1} de ${n}` })),
          h('div', { class: 'bar' }, h('i', { style: `width:${100 * g.i / n}%` })))),
      h('div', { class: 'gasrow' },
        h('div', { class: 'reading', 'aria-live': 'polite' },
          h('p', { class: 'ctx', text: it.ctx }),
          h('p', { class: 'big' + (it.big.length > 10 ? ' long' : ''), text: it.big }),
          h('p', { class: 'ask', text: '¿Cumple el reglamento?' })),
        h('div', { class: 'signal', 'aria-hidden': 'true' }, light('red'), light('amber on'), light('green'))),
      g.timed && h('div', { class: 'timebar', 'aria-hidden': 'true' }, h('i', { id: 'gtime', style: 'width:100%' })),
      h('div', { class: 'yn', id: 'yn' },
        h('button', { class: 'btn no', onclick: () => answer(false) }, 'No cumple'),
        h('button', { class: 'btn yes', onclick: () => answer(true) }, 'Cumple')),
      h('div', { id: 'gfb', 'aria-live': 'polite' }),
      h('label', { class: 'toggle' },
        h('input', { type: 'checkbox', checked: g.timed, onchange: (e) => { JR.S.gasTimer = e.target.checked; JR.save(); g.timed = e.target.checked; show(); } }),
        h('span', { text: 'Con tiempo (10 s por lectura)' }))));
  }

  function answer(says) {
    if (g.done) return;
    g.done = true; clearInterval(tick);
    const JR = J(), { h } = JR;
    const it = g.list[g.i];
    const ok = says === it.ok;
    JR.record({ id: 'g' + JR.hash(it.ctx + it.big) }, ok);
    if (ok) { g.ok++; g.streak++; g.best = Math.max(g.best, g.streak); } else { g.streak = 0; g.bad.push(it); }
    ['red', 'amber', 'green'].forEach((k) => { const el = document.getElementById('l-' + k); if (el) el.className = 'lamp ' + k + (((k === 'green' && it.ok) || (k === 'red' && !it.ok)) ? ' on' : ''); });
    document.querySelectorAll('#yn .btn').forEach((b) => { b.disabled = true; });
    const yes = document.querySelector('#yn .yes'), no = document.querySelector('#yn .no');
    (it.ok ? yes : no).classList.add('right');
    if (says !== null && !ok) (says ? yes : no).classList.add('miss');
    const last = g.i + 1 >= g.list.length;
    const next = h('button', { class: 'btn primary wide', id: 'gnext', onclick: () => { g.i++; JR.go(show); } }, last ? 'Ver resultado' : 'Siguiente lectura');
    document.getElementById('gfb').replaceChildren(h('div', { class: 'explain' },
      h('p', { class: 'verdict ' + (ok ? 'ok' : 'bad'), text: says === null ? 'Se acabó el tiempo' : ok ? 'Correcto' + (g.streak > 1 ? `, racha de ${g.streak}` : '') : 'No era esa' }),
      h('p', { text: (it.ok ? 'Cumple. ' : 'No cumple. ') + it.e }),
      h('p', { class: 'ref', text: 'Reglamento: ' + it.r })), next);
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function finish() {
    stop();
    const JR = J(), { h } = JR;
    const n = g.list.length, pct = Math.round(100 * g.ok / n);
    const msg = pct >= 90 ? 'Lees los límites como un supervisor' : pct >= 70 ? 'Buen ojo, afina los números' : 'Repasa los límites y vuelve a intentarlo';
    JR.app.replaceChildren(h('div', null,
      h('div', { class: 'top' }, h('button', { class: 'back', 'aria-label': 'Volver al inicio', onclick: () => JR.go(JR.home) }, '←'),
        h('div', { class: 'meter' }, h('div', { class: 'label' }, h('span', { text: 'Semáforo de gases' }), h('span', { text: 'Resultado' })))),
      h('div', { class: 'result' },
        h('div', { class: 'score', text: `${g.ok}/${n}` }),
        h('p', { class: 'pct', text: `${pct}% de lecturas bien, mejor racha ${g.best}` }),
        h('h2', { text: msg })),
      h('div', { class: 'tools' },
        h('button', { class: 'btn primary', onclick: () => JR.go(start) }, 'Otra ronda'),
        h('button', { class: 'btn ghost', onclick: () => JR.go(JR.home) }, 'Volver al inicio')),
      g.bad.length > 0 && h('div', null, h('h3', { class: 'sub', text: 'Para repasar' }),
        h('ul', { class: 'fails' }, g.bad.map((i) => h('li', null, h('b', { text: `${i.big}: ${i.ctx}` }), h('span', { text: (i.ok ? 'Cumple. ' : 'No cumple. ') + i.e }), h('em', { text: i.r })))))));
  }

  return { start, stop };
})();
