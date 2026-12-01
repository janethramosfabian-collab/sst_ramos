/* Simulación «Frente de voladura»: túnel en perspectiva dibujado en canvas, sin librerías.
   Parte 1: SimRender (dibujo). Parte 2: SimUI (recorrido, preguntas, disparo y resultado). */
const SimRender = (() => {
  'use strict';
  const HW = 2.2, FLOOR = -1.5, SPRING = 1.0, CROWN = 2.3, ARCH_N = 8;
  const AMBER = '#ffb81f', GREEN = '#3fc27a', RED = '#f0584f', STEEL = '#b9c0c8';

  // sección transversal de la galería (herradura): piso izq → pared → arco → pared → piso der
  const RING = (() => {
    const p = [[-HW, FLOOR]];
    for (let i = 0; i <= ARCH_N; i++) {
      const a = Math.PI * (1 - i / ARCH_N);
      p.push([HW * Math.cos(a), SPRING + (CROWN - SPRING) * Math.sin(a)]);
    }
    p.push([HW, FLOOR]);
    return p;
  })();
  const NSEG = RING.length; // el último segmento (der → izq) es el piso

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const rgba = (r, g, b, a) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

  function poly(c, pts, fill, stroke, lw) {
    c.beginPath();
    for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  }
  function line(c, a, b, col, lw) {
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]);
    c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke();
  }
  function disc(c, x, y, r, fill, stroke, lw) {
    c.beginPath(); c.arc(x, y, Math.max(0.6, r), 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  }
  function ell(c, x, y, rx, ry, fill, stroke, lw) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.6, rx), Math.max(0.6, ry), 0, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  }

  // patrón de taladros del frente (30 taladros: corte + dos coronas)
  const HOLES = (() => {
    const h = [];
    [[0.45, 6], [0.95, 10], [1.45, 14]].forEach(([r, n], ri) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + ri * 0.3;
        h.push([Math.cos(a) * r * 1.15, 0.4 + Math.sin(a) * r]);
      }
    });
    return h;
  })();

  /* ---------- dibujo de la escena ---------- */
  function render(c, W, H, st, stations) {
    const f = W * 0.78;
    const sx = st.shake ? (Math.random() - 0.5) * st.shake * 10 : 0;
    const sy = st.shake ? (Math.random() - 0.5) * st.shake * 10 : 0;
    const bob = st.bob ? Math.sin(st.camZ * 2.4) * 2.2 : 0;
    const cx = W / 2 + sx, cy = H * 0.47 + sy + bob;
    const camZ = st.camZ;
    const pr = (x, y, z) => { const zr = Math.max(0.35, z - camZ); const k = f / zr; return [cx + x * k, cy - y * k, zr]; };
    const k = (z) => f / Math.max(0.35, z - camZ);
    const ringAt = (z) => RING.map(([x, y]) => pr(x, y, z));
    const wall = (side, z0, z1, y0, y1) => {
      const x = side * (HW - 0.04);
      const q = (u, v) => pr(x, y0 + (y1 - y0) * v, z0 + (z1 - z0) * u);
      return { pts: [q(0, 0), q(1, 0), q(1, 1), q(0, 1)], q };
    };
    const G = { c, pr, k, wall, f, cx, cy, camZ, t: st.t };

    // fondo
    c.fillStyle = '#0c0b09';
    c.fillRect(0, 0, W, H);

    // ---- túnel por tramos, del fondo hacia la cámara
    const step = 2;
    const zEnd = Math.min(SIM_FACE_Z, camZ + 62);
    const z0 = Math.floor(camZ / step) * step;
    const base = [[60, 52, 44], [86, 76, 64], [100, 89, 76]]; // piso, pared, techo
    let farRing = ringAt(zEnd);
    for (let z = Math.ceil(zEnd / step) * step - step; z >= z0 - step; z -= step) {
      const zf = Math.min(z + step, zEnd), zn = Math.max(z, camZ + 0.4);
      if (zf <= camZ + 0.4) continue;
      const nearRing = zn === z ? ringAt(z) : ringAt(zn);
      const fr = zf === zEnd ? farRing : ringAt(zf);
      const idx = Math.round(z / step);
      const supported = zf <= st.supportZ + 0.01;
      const zr = (zn + zf) / 2 - camZ;
      const lamp = clamp(1.05 - zr / 42, 0.04, 0.9);
      const band = idx & 1 ? 0.93 : 1;
      for (let s = 0; s < NSEG; s++) {
        const a = s, b = (s + 1) % NSEG;
        const type = s === NSEG - 1 ? 0 : (s === 0 || s === NSEG - 2 ? 1 : 2);
        let col = base[type];
        if (supported) col = [col[0] * 1.12 + 14, col[1] * 1.1 + 15, col[2] * 1.06 + 16];
        const n = (hash(idx * 31 + s) - 0.5) * 0.14;
        const m = lamp * band * (1 + n);
        let r = col[0] * m, g = col[1] * m, bl = col[2] * m;
        const d = st.dust * 0.6 * lamp;
        r += (140 - r) * d; g += (128 - g) * d; bl += (108 - bl) * d;
        poly(c, [nearRing[a], nearRing[b], fr[b], fr[a]], rgba(r, g, bl, 1));
      }
      // arcos de sostenimiento y malla en tramos sostenidos
      if (supported && zn === z) {
        const al = clamp(lamp * 0.9, 0.05, 0.8);
        c.strokeStyle = rgba(200, 192, 176, al * 0.55);
        c.lineWidth = Math.max(0.7, 0.05 * k(z));
        c.beginPath();
        nearRing.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.stroke();
        for (let s = 1; s < NSEG - 1; s += 1) {
          const p = nearRing[s];
          disc(c, p[0], p[1], Math.max(0.8, 0.05 * k(z)), rgba(235, 226, 206, al));
        }
        c.strokeStyle = rgba(170, 164, 150, al * 0.28);
        c.lineWidth = Math.max(0.5, 0.02 * k(z));
        c.beginPath();
        for (let s = 1; s < NSEG - 2; s++) {
          c.moveTo(nearRing[s][0], nearRing[s][1]);
          c.lineTo(fr[s + 1][0], fr[s + 1][1]);
        }
        c.stroke();
      } else if (!supported && zn === z && idx % 2 === 0) {
        c.strokeStyle = rgba(30, 26, 22, 0.35 * lamp);
        c.lineWidth = Math.max(0.6, 0.03 * k(z));
        c.beginPath();
        nearRing.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])));
        c.stroke();
      }
      // luminarias del techo
      if (idx % 5 === 0 && zn === z) {
        const p = pr(0, CROWN - 0.12, z);
        const rr = 0.16 * k(z);
        const gr = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], rr * 5);
        gr.addColorStop(0, 'rgba(255,230,160,0.55)'); gr.addColorStop(1, 'rgba(255,230,160,0)');
        c.fillStyle = gr; c.fillRect(p[0] - rr * 5, p[1] - rr * 5, rr * 10, rr * 10);
        ell(c, p[0], p[1], rr * 1.3, rr * 0.5, '#fff4c8');
      }
      farRing = nearRing;
    }

    // ---- frente (cara de la labor)
    if (SIM_FACE_Z - camZ > 0.5) {
      const fr = ringAt(SIM_FACE_Z);
      const zr = SIM_FACE_Z - camZ;
      const lamp = clamp(1.1 - zr / 42, 0.07, 1);
      const d = st.dust * 0.6;
      const fc = [64 + (140 - 64) * d, 56 + (128 - 56) * d, 48 + (108 - 48) * d].map((v) => v * lamp);
      poly(c, fr, rgba(fc[0], fc[1], fc[2], 1), rgba(20, 17, 14, 0.7), Math.max(1, 0.04 * k(SIM_FACE_Z)));
      const kk = k(SIM_FACE_Z);
      HOLES.forEach((h, i) => {
        const p = pr(h[0], h[1], SIM_FACE_Z);
        const loaded = st.loaded || (st.phase === 'post' && false);
        disc(c, p[0], p[1], 0.065 * kk, st.shot ? '#1a1612' : '#14110e', rgba(120, 108, 92, 0.8), Math.max(0.6, 0.012 * kk));
        if (loaded && !st.shot) disc(c, p[0], p[1], 0.04 * kk, '#ffd34d');
        if (st.fuses && !st.shot && i % 3 === 0) {
          const e = pr(h[0] + 0.15 * Math.sin(i), h[1] - 0.5, SIM_FACE_Z - 0.3);
          c.strokeStyle = 'rgba(245,240,226,0.9)'; c.lineWidth = Math.max(0.8, 0.012 * kk);
          c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + 8, (p[1] + e[1]) / 2, e[0], e[1]); c.stroke();
        }
      });
      if (st.shot) { // cráter tras el disparo
        const p = pr(0, 0.4, SIM_FACE_Z);
        const gr = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], 1.3 * kk);
        gr.addColorStop(0, 'rgba(8,6,4,0.9)'); gr.addColorStop(1, 'rgba(8,6,4,0)');
        c.fillStyle = gr; c.fillRect(p[0] - 1.4 * kk, p[1] - 1.4 * kk, 2.8 * kk, 2.8 * kk);
      }
    }

    // ---- manga de ventilación (cilindro naranja a lo largo del techo)
    drawDuct(c, G, st);

    // ---- elementos tocables, del fondo hacia la cámara
    const hot = [];
    const vis = stations.filter((s) => s.phase === st.phase).sort((a, b) => b.z - a.z);
    for (const s of vis) {
      const zr = s.z - camZ;
      if (zr < 0.55 || zr > 30) continue;
      const al = clamp((30 - zr) / 11, 0, 1);
      if (al <= 0) continue;
      c.save();
      c.globalAlpha = al;
      const d = st.done[s.id];
      const fn = SPR[s.kind];
      const r = fn ? fn(c, G, s, d, st) : null;
      if (r) {
        const rad = Math.max(13, Math.min(r.r, 150));
        if (!d) {
          const pulse = 1 + 0.12 * Math.sin(st.t * 4.2 + s.z);
          disc(c, r.x, r.y, rad * pulse, 'rgba(255,184,31,0.10)', AMBER, Math.max(2, rad * 0.06));
          if (zr < 11) label(c, s.label, r.x, r.y - rad - 8);
        } else {
          badge(c, r.x + rad * 0.78, r.y - rad * 0.78, Math.max(8, rad * 0.28), d === 'ok');
        }
        hot.push({ s, x: r.x, y: r.y, r: rad, zr });
      }
      c.restore();
    }

    // ---- luz de la lámpara, viñeta, polvo y destello
    const gl = c.createRadialGradient(cx, cy + H * 0.06, 0, cx, cy + H * 0.06, H * 0.85);
    gl.addColorStop(0, 'rgba(255,196,110,0.16)'); gl.addColorStop(1, 'rgba(255,196,110,0)');
    c.globalCompositeOperation = 'lighter'; c.fillStyle = gl; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over';
    const vg = c.createRadialGradient(cx, cy, H * 0.25, cx, cy, H * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = vg; c.fillRect(0, 0, W, H);
    if (st.dust > 0.02) { c.fillStyle = rgba(150, 138, 118, st.dust * 0.55); c.fillRect(0, 0, W, H); }
    if (st.flash > 0.02) { c.fillStyle = rgba(255, 244, 214, st.flash); c.fillRect(0, 0, W, H); }
    return hot;
  }

  function label(c, text, x, y) {
    c.font = '600 12px system-ui, sans-serif';
    const w = c.measureText(text).width + 14;
    c.fillStyle = 'rgba(12,11,9,0.78)';
    const r = 6, xx = x - w / 2, yy = y - 11;
    c.beginPath(); c.moveTo(xx + r, yy); c.arcTo(xx + w, yy, xx + w, yy + 22, r); c.arcTo(xx + w, yy + 22, xx, yy + 22, r);
    c.arcTo(xx, yy + 22, xx, yy, r); c.arcTo(xx, yy, xx + w, yy, r); c.fill();
    c.fillStyle = '#f0e9dd'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, x, y); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  }
  function badge(c, x, y, r, ok) {
    disc(c, x, y, r, ok ? GREEN : RED, '#0c0b09', Math.max(1, r * 0.18));
    c.strokeStyle = '#0c0b09'; c.lineWidth = Math.max(1.5, r * 0.26); c.lineCap = 'round';
    c.beginPath();
    if (ok) { c.moveTo(x - r * 0.45, y); c.lineTo(x - r * 0.1, y + r * 0.38); c.lineTo(x + r * 0.5, y - r * 0.4); }
    else { c.moveTo(x - r * 0.4, y - r * 0.4); c.lineTo(x + r * 0.4, y + r * 0.4); c.moveTo(x + r * 0.4, y - r * 0.4); c.lineTo(x - r * 0.4, y + r * 0.4); }
    c.stroke();
  }

  function drawDuct(c, G, st) {
    const { pr, k, camZ } = G;
    const x0 = -1.2, y0 = 1.4, rad = 0.3, zA = 32, zB = st.ductEnd;
    if (zB <= zA + 0.5) return;
    for (let z = zB; z > zA; z -= 1.5) {
      const zf = z, zn = Math.max(z - 1.5, zA, camZ + 0.4);
      if (zf <= camZ + 0.4) continue;
      const lamp = clamp(1.1 - (zf - camZ) / 42, 0.08, 1);
      const a = pr(x0 - rad, y0, zn), b = pr(x0 + rad, y0, zn), cc = pr(x0 + rad, y0, zf), d = pr(x0 - rad, y0, zf);
      poly(c, [a, b, cc, d], rgba(235 * lamp, 120 * lamp, 28 * lamp, 1));
      const top = pr(x0, y0 + rad, zn), topf = pr(x0, y0 + rad, zf);
      line(c, top, topf, rgba(255 * lamp, 168 * lamp, 70 * lamp, 0.9), Math.max(1, 0.09 * k(zf)));
    }
    const pe = pr(x0, y0, zB);
    ell(c, pe[0], pe[1], rad * k(zB), rad * k(zB), '#1a0f06', '#ff9a3c', Math.max(1, 0.03 * k(zB)));
    // chorro de aire desde la boca de la manga
    if (st.fanOn) {
      for (let i = 0; i < 16; i++) {
        const dz = ((st.t * 9 + i * 1.3) % 20);
        const z = zB + dz;
        if (z > SIM_FACE_Z - 1 || z - camZ < 0.5) continue;
        const sp = (hash(i * 7.3) - 0.5) * 0.9 * (1 + dz * 0.08);
        const sp2 = (hash(i * 3.1) - 0.5) * 0.6 * (1 + dz * 0.08);
        const p1 = pr(x0 + sp, y0 + sp2, z), p2 = pr(x0 + sp, y0 + sp2, z + 0.9);
        line(c, p1, p2, `rgba(220,240,255,${0.5 * (1 - dz / 20)})`, Math.max(0.8, 0.02 * k(z)));
      }
    }
  }

  /* ---------- sprites de cada estación: devuelven {x, y, r} para el toque ---------- */
  const person = (c, G, x, z, opts = {}) => {
    const { pr, k } = G; const kk = k(z);
    const b = pr(x, FLOOR, z), hgt = 1.7 * kk;
    const col = opts.col || '#e8782a';
    c.fillStyle = '#2a2623'; c.fillRect(b[0] - 0.18 * kk, b[1] - 0.8 * kk, 0.14 * kk, 0.8 * kk); c.fillRect(b[0] + 0.04 * kk, b[1] - 0.8 * kk, 0.14 * kk, 0.8 * kk);
    c.fillStyle = col; c.fillRect(b[0] - 0.24 * kk, b[1] - 1.4 * kk, 0.48 * kk, 0.62 * kk);
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(b[0] - 0.24 * kk, b[1] - 1.15 * kk, 0.48 * kk, 0.07 * kk);
    disc(c, b[0], b[1] - 1.52 * kk, 0.12 * kk, '#d9a47a');
    c.fillStyle = AMBER; c.beginPath(); c.arc(b[0], b[1] - 1.55 * kk, 0.14 * kk, Math.PI, 0); c.fill();
    if (opts.bar) line(c, [b[0] + 0.3 * kk, b[1] - 0.1 * kk], [b[0] + 0.45 * kk, b[1] - 1.9 * kk], STEEL, Math.max(1.5, 0.05 * kk));
    if (opts.flag) { line(c, [b[0] - 0.35 * kk, b[1] - 0.1 * kk], [b[0] - 0.35 * kk, b[1] - 1.5 * kk], '#bbb', Math.max(1, 0.03 * kk)); poly(c, [[b[0] - 0.35 * kk, b[1] - 1.5 * kk], [b[0] - 0.05 * kk, b[1] - 1.4 * kk], [b[0] - 0.35 * kk, b[1] - 1.25 * kk]], RED); }
    return { x: b[0], y: b[1] - hgt / 2, r: hgt * 0.55 };
  };
  const dim = (g) => g;

  const SPR = {
    detector(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.35, s.z + 0.35, -0.1, 0.6), q = W.q;
      poly(c, W.pts, '#2a2f33', '#0b0d0e', 1);
      poly(c, [q(.15, .45), q(.85, .45), q(.85, .88), q(.15, .88)], d ? '#2f9a63' : '#5a4818');
      for (let i = 0; i < 3; i++) line(c, q(.25, .55 + i * .1), q(.5 + i * .1, .55 + i * .1), d ? '#c9ffe2' : '#a38a35', 1.5);
      const l = q(.5, .2); disc(c, l[0], l[1], Math.max(1.5, G.k(s.z) * 0.03), (!d && Math.sin(G.t * 6) > 0) ? RED : (d ? GREEN : '#442'));
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.5 };
    },
    oxygen(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.4, s.z + 0.4, -0.1, 0.7), q = W.q;
      poly(c, W.pts, '#d8d1c2', '#2a2623', 1.5);
      const m = q(.5, .5);
      poly(c, [q(.1, .52), q(.9, .52), q(.9, .9), q(.1, .9)], null, 'rgba(40,36,32,0.5)', 1);
      poly(c, [q(.62, .52), q(.9, .52), q(.9, .9), q(.62, .9)], 'rgba(63,194,122,0.55)');
      line(c, q(.5, .3), d ? q(.8, .8) : q(.22, .78), d ? '#1f7a3d' : RED, Math.max(1.5, G.k(s.z) * 0.035));
      disc(c, q(.5, .3)[0], q(.5, .3)[1], Math.max(2, G.k(s.z) * 0.04), '#2a2623');
      return { x: m[0], y: m[1], r: G.k(s.z) * 0.55 };
    },
    sign(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.45, s.z + 0.45, 0.0, 1.0), q = W.q;
      poly(c, W.pts, AMBER, '#1c1a16', Math.max(1.5, G.k(s.z) * 0.04));
      poly(c, [q(.5, .86), q(.1, .16), q(.9, .16)], null, '#1c1a16', Math.max(1.5, G.k(s.z) * 0.05));
      line(c, q(.5, .38), q(.5, .6), '#1c1a16', Math.max(1.5, G.k(s.z) * 0.06));
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.6 };
    },
    rescuer(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.3, s.z + 0.3, 0.05, 0.5), q = W.q;
      poly(c, W.pts, '#e8590c', '#3a1604', 1.2);
      line(c, q(.5, 0), q(.5, 1), '#2a2623', Math.max(1.5, G.k(s.z) * 0.05));
      const t = q(.5, .75); disc(c, t[0], t[1], Math.max(2, G.k(s.z) * 0.05), d ? GREEN : '#f3e9d2');
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.4 };
    },
    rack(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.5, s.z + 0.5, -0.3, 1.0), q = W.q;
      poly(c, W.pts, '#2a2623', '#0b0a09', 1);
      for (let i = 0; i < 4; i++) {
        const u = 0.16 + i * 0.22;
        if (d) line(c, q(u, 0.04), q(u + 0.08, 0.96), STEEL, Math.max(2, G.k(s.z) * 0.045));
        else { const p = q(u, 0.9); disc(c, p[0], p[1], Math.max(1.5, G.k(s.z) * 0.03), '#6b6252'); }
      }
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.7 };
    },
    gauge(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.5, s.z + 0.5, -0.1, 0.8), q = W.q;
      poly(c, W.pts, '#e7e0d1', '#2a2623', 1.5);
      const hs = [0.3, 0.45, 0.62, 0.8];
      hs.forEach((h, i) => poly(c, [q(.12 + i * .2, .1), q(.26 + i * .2, .1), q(.26 + i * .2, .1 + h * .8), q(.12 + i * .2, .1 + h * .8)], (d && i === 2) ? GREEN : '#8a8070'));
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.6 };
    },
    anemo(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.4, s.z + 0.4, -0.1, 0.7), q = W.q;
      poly(c, W.pts, '#2a2f33', '#0b0d0e', 1.2);
      const m = q(.5, .5), rr = G.k(s.z) * 0.22;
      const a0 = d ? G.t * 7 : 0.4;
      for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; line(c, m, [m[0] + Math.cos(a) * rr, m[1] + Math.sin(a) * rr], '#e7e0d1', Math.max(1.5, rr * 0.18)); }
      disc(c, m[0], m[1], Math.max(1.5, rr * 0.15), AMBER);
      return { x: m[0], y: m[1], r: G.k(s.z) * 0.5 };
    },
    fan(c, G, s, d) {
      const kk = G.k(s.z), p = G.pr(-1.2, 1.4, s.z), rr = 0.62 * kk;
      ell(c, p[0], p[1], rr, rr, '#2a2f33', '#6b7078', Math.max(2, rr * 0.1));
      const a0 = d ? G.t * 14 : 0.3;
      for (let i = 0; i < 3; i++) { const a = a0 + i * 2.094; poly(c, [[p[0], p[1]], [p[0] + Math.cos(a - 0.35) * rr * 0.9, p[1] + Math.sin(a - 0.35) * rr * 0.9], [p[0] + Math.cos(a + 0.2) * rr * 0.9, p[1] + Math.sin(a + 0.2) * rr * 0.9]], d ? '#9fb4c4' : '#6b7a86'); }
      disc(c, p[0], p[1], rr * 0.14, AMBER);
      return { x: p[0], y: p[1], r: rr * 1.05 };
    },
    panel(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.4, s.z + 0.4, -0.2, 0.9), q = W.q;
      poly(c, W.pts, '#3a4046', '#0b0d0e', 1.5);
      const l = q(.5, .75); disc(c, l[0], l[1], Math.max(2.5, G.k(s.z) * 0.07), d ? GREEN : ((Math.sin(G.t * 5) > 0) ? RED : '#4a1d1a'));
      poly(c, [q(.2, .15), q(.8, .15), q(.8, .5), q(.2, .5)], '#1d2126');
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.6 };
    },
    refuge(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.6, s.z + 0.6, FLOOR, 0.3), q = W.q;
      poly(c, W.pts, d ? '#13231a' : '#0a0908', AMBER, Math.max(2, G.k(s.z) * 0.07));
      if (d) { const m = q(.5, .8); disc(c, m[0], m[1], Math.max(2, G.k(s.z) * 0.1), GREEN); }
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.95 };
    },
    board(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.5, s.z + 0.5, 0.0, 0.9), q = W.q;
      poly(c, W.pts, '#d6e4f2', '#1f3a5a', Math.max(1.5, G.k(s.z) * 0.04));
      for (let i = 1; i < 4; i++) { line(c, q(.1, i * .22), q(.9, i * .22), '#5a7aa0', 1); line(c, q(i * .22 + .1, .08), q(i * .22 + .1, .92), '#5a7aa0', 1); }
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.6 };
    },
    loose(c, G, s, d) {
      if (d) { const a = person(c, G, s.side * 0.9 - 0.5, s.z, { bar: true }); person(c, G, s.side * 0.9 + 0.5, s.z, {}); return { x: a.x + G.k(s.z) * 0.5, y: a.y, r: a.r * 1.3 }; }
      const W = G.wall(s.side, s.z - 0.5, s.z + 0.5, 0.2, 1.2), q = W.q;
      poly(c, [q(.05, .2), q(.5, 0), q(.95, .3), q(.85, .9), q(.4, 1), q(.1, .75)], '#6a5e4e', '#1a1612', 1.5);
      line(c, q(.2, .8), q(.55, .4), '#1a1612', 1.5); line(c, q(.55, .4), q(.8, .55), '#1a1612', 1.5);
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.7 };
    },
    support(c, G, s, d) {
      const z = s.z, ring = RING.map(([x, y]) => G.pr(x * 0.97, y * 0.97, z));
      c.save(); c.setLineDash(d ? [] : [10, 8]);
      c.strokeStyle = d ? GREEN : AMBER; c.lineWidth = Math.max(2.5, G.k(z) * 0.07);
      c.beginPath(); ring.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore();
      const m = G.pr(0, 0.3, z); return { x: m[0], y: m[1], r: G.k(z) * 1.2 };
    },
    duct(c, G, s, d) {
      const p = G.pr(-1.2, 1.4, d ? s.z + 9 : s.z);
      return { x: p[0], y: p[1], r: Math.max(18, 0.5 * G.k(d ? s.z + 9 : s.z)) };
    },
    guard(c, G, s, d) { const a = person(c, G, s.side * 1.3, s.z, { flag: true, col: '#3b82f6' }); if (d) { const b = person(c, G, -s.side * 1.3, s.z, { flag: true, col: '#3b82f6' }); } return a; },
    tacos(c, G, s, d) {
      const W = G.wall(s.side, s.z - 1.0, s.z + 1.0, -0.4, 0.9), q = W.q;
      poly(c, W.pts, 'rgba(60,52,44,0.9)', 'rgba(20,17,14,0.8)', 1);
      [[.2, .3], [.45, .6], [.7, .35], [.3, .8], [.8, .75]].forEach(([u, v], i) => { const p = q(u, v); ell(c, p[0], p[1], G.k(s.z) * 0.05, G.k(s.z) * 0.07, '#100d0a', '#8a7c68', 1); if (i === 1) disc(c, p[0], p[1], G.k(s.z) * 0.03, '#a79d8a'); });
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.8 };
    },
    cartridge(c, G, s, d) {
      const kk = G.k(s.z), p = G.pr(s.side * 0.9, FLOOR + 0.1, s.z);
      c.fillStyle = '#ffd34d'; c.fillRect(p[0] - 0.3 * kk, p[1] - 0.07 * kk, 0.6 * kk, 0.14 * kk);
      c.fillStyle = '#b9c0c8'; c.fillRect(p[0] + 0.3 * kk, p[1] - 0.035 * kk, 0.12 * kk, 0.07 * kk);
      line(c, [p[0] + 0.42 * kk, p[1]], [p[0] + 0.75 * kk, p[1] + 0.12 * kk], '#f3e9d2', Math.max(1, 0.02 * kk));
      return { x: p[0], y: p[1], r: 0.5 * kk };
    },
    rod(c, G, s, d) {
      const kk = G.k(s.z), a = G.pr(s.side * 0.9, FLOOR, s.z), b = G.pr(s.side * 0.7, 0.2, s.z);
      line(c, a, b, '#a8743a', Math.max(2, 0.07 * kk));
      return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, r: 0.75 * kk };
    },
    fuse(c, G, s, d) {
      const kk = G.k(s.z), p = G.pr(s.side * 0.9, 0.1, s.z);
      for (let i = 0; i < 3; i++) {
        const hx = p[0] + (i - 1) * 0.3 * kk;
        disc(c, hx, p[1], 0.06 * kk, '#14110e', '#8a7c68', 1);
        const len = d ? 1.5 : 0.35;
        c.strokeStyle = '#f5f0e2'; c.lineWidth = Math.max(1, 0.02 * kk); c.beginPath(); c.moveTo(hx, p[1]); c.quadraticCurveTo(hx + 0.1 * kk, p[1] + len * 0.5 * kk, hx - 0.05 * kk, p[1] + len * kk); c.stroke();
      }
      return { x: p[0], y: p[1] + 0.4 * kk, r: 0.7 * kk };
    },
    spool(c, G, s, d) {
      const kk = G.k(s.z), p = G.pr(s.side * 0.9, FLOOR + 0.2, s.z);
      ell(c, p[0], p[1], 0.22 * kk, 0.2 * kk, '#e8590c', '#3a1604', Math.max(1, 0.02 * kk));
      ell(c, p[0], p[1], 0.07 * kk, 0.07 * kk, '#1c1a16');
      return { x: p[0], y: p[1], r: 0.4 * kk };
    },
    conn(c, G, s, d) {
      const kk = G.k(s.z), p = G.pr(s.side * 0.8, 0.5, s.z);
      c.strokeStyle = d ? '#ff6b57' : '#c9c1b0'; c.lineWidth = Math.max(1.5, 0.03 * kk);
      c.beginPath(); c.moveTo(p[0] - 0.5 * kk, p[1]); c.bezierCurveTo(p[0] - 0.2 * kk, p[1] + 0.3 * kk, p[0] + 0.2 * kk, p[1] - 0.3 * kk, p[0] + 0.5 * kk, p[1]); c.stroke();
      for (let i = 0; i < 4; i++) c.fillRect(p[0] - 0.45 * kk + i * 0.3 * kk, p[1] - 0.05 * kk + (i % 2 ? 0.1 : -0.1) * kk, 0.09 * kk, 0.09 * kk);
      return { x: p[0], y: p[1], r: 0.7 * kk };
    },
    clock(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.45, s.z + 0.45, 0.0, 0.8), q = W.q;
      poly(c, W.pts, '#1c1a16', AMBER, Math.max(1.5, G.k(s.z) * 0.035));
      for (let i = 0; i < 3; i++) { const p = q(.2 + i * .3, .5); disc(c, p[0], p[1], Math.max(2, G.k(s.z) * 0.08), (d && i === 0) ? RED : '#4a4338'); }
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.6 };
    },
    monitor(c, G, s, d, st) {
      const W = G.wall(s.side, s.z - 0.35, s.z + 0.35, -0.1, 0.6), q = W.q;
      poly(c, W.pts, '#2a2f33', '#0b0d0e', 1.2);
      const bad = !d && st.dust > 0.15;
      const l = q(.5, .75); disc(c, l[0], l[1], Math.max(2.5, G.k(s.z) * 0.07), d ? GREEN : (bad && Math.sin(G.t * 6) > 0 ? RED : '#6a2a26'));
      poly(c, [q(.15, .15), q(.85, .15), q(.85, .5), q(.15, .5)], d ? '#2f9a63' : '#5a2a26');
      const m = q(.5, .5); return { x: m[0], y: m[1], r: G.k(s.z) * 0.5 };
    },
    wash(c, G, s, d) {
      const kk = G.k(s.z), a = G.pr(s.side * 0.8, FLOOR, s.z), b = G.pr(s.side * 0.5, -0.4, s.z + 1.5);
      line(c, a, [a[0] + 0.1 * kk, a[1] - 0.45 * kk], '#2a6fb5', Math.max(2, 0.07 * kk));
      if (d) for (let i = 0; i < 9; i++) { const u = ((G.t * 2 + i / 9) % 1); line(c, [a[0] + 0.1 * kk + u * 0.5 * kk * (i % 2 ? 1 : -0.3), a[1] - 0.45 * kk + u * u * 0.7 * kk], [a[0] + 0.1 * kk + u * 0.5 * kk * (i % 2 ? 1 : -0.3) + 3, a[1] - 0.45 * kk + u * u * 0.7 * kk + 6], 'rgba(150,200,255,0.8)', 1.5); }
      return { x: a[0], y: a[1] - 0.3 * kk, r: 0.6 * kk };
    },
    arch(c, G, s, d) {
      const z = s.z, ring = RING.slice(1, NSEG - 1).map(([x, y]) => G.pr(x * 0.96, y * 0.96, z));
      c.save(); c.setLineDash(d ? [] : [6, 9]); c.strokeStyle = d ? GREEN : AMBER; c.lineWidth = Math.max(3, G.k(z) * 0.1);
      c.beginPath(); ring.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.restore();
      const m = G.pr(0, 1.6, z); return { x: m[0], y: m[1], r: G.k(z) * 0.9 };
    },
    misfire(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.6, s.z + 0.6, -0.3, 0.7), q = W.q;
      poly(c, W.pts, 'rgba(60,52,44,0.9)', '#1a1612', 1);
      const h = q(.5, .55); ell(c, h[0], h[1], G.k(s.z) * 0.07, G.k(s.z) * 0.09, '#100d0a', '#ff6b57', Math.max(1.5, G.k(s.z) * 0.02));
      const e = q(.5, .2); poly(c, [[e[0] - G.k(s.z) * 0.18, e[1] + G.k(s.z) * 0.2], [e[0] + G.k(s.z) * 0.18, e[1] + G.k(s.z) * 0.2], [e[0], e[1] - G.k(s.z) * 0.12]], RED, '#fff', 1);
      return { x: h[0], y: h[1], r: G.k(s.z) * 0.7 };
    },
    misfire2(c, G, s, d) {
      const W = G.wall(s.side, s.z - 0.6, s.z + 0.6, -0.3, 0.7), q = W.q;
      poly(c, W.pts, 'rgba(60,52,44,0.9)', '#1a1612', 1);
      const h = q(.5, .55); ell(c, h[0], h[1], G.k(s.z) * 0.07, G.k(s.z) * 0.09, d ? '#ffd34d' : '#2a1410', '#ff6b57', Math.max(1.5, G.k(s.z) * 0.02));
      return { x: h[0], y: h[1], r: G.k(s.z) * 0.7 };
    }
  };

  return { render, SPR };
})();

/* ====================================================================== */
const SimUI = (() => {
  'use strict';
  const J = () => window.JR;
  const STEP = 2;
  let st, stations, canvas, c, W, H, raf, last, hot = [], moving = 0, panelState = 'move', session, host, els = {}, openId = null, resizeObs, keyHandler, dprV = 1, alive = false;

  function mkState() {
    return { camZ: 1.5, t: 0, dust: 0, flash: 0, shake: 0, bob: !matchMedia('(prefers-reduced-motion: reduce)').matches,
      supportZ: 44, ductEnd: 60, fanOn: false, loaded: false, fuses: false, shot: false, phase: 'pre', done: {}, retreat: null };
  }

  function targets() {
    const d = st.done;
    const sz = d.s13 ? SIM_FACE_Z - 0.5 : d.s11 ? 58 : 44;
    const de = d.s14 ? SIM_FACE_Z - 15 : 60;
    return { sz, de };
  }

  function start() {
    const JR = J();
    stations = SIM_STATIONS.map((s) => Object.assign({}, s, { card: JR.findCard(s.useQ) }));
    st = mkState();
    session = { first: 0, streak: 0, score: 0, bad: [] };
    panelState = 'move'; openId = null; moving = 0; alive = true;
    host = JR.app;
    build();
    last = performance.now();
    loop(last);
  }

  function stop() {
    alive = false; cancelAnimationFrame(raf);
    if (resizeObs) resizeObs.disconnect();
    if (keyHandler) { document.removeEventListener('keydown', keyHandler); document.removeEventListener('keyup', keyHandler); keyHandler = null; }
  }

  function build() {
    const { h } = J();
    canvas = h('canvas', { class: 'simcanvas', 'aria-label': 'Escena de la labor. Usa los botones para avanzar y toca los elementos que brillan.', role: 'img' });
    els.dist = h('div', { class: 'simdist' });
    els.toast = h('div', { class: 'simtoast', 'aria-live': 'polite' });
    els.count = h('span');
    els.panel = h('div', { class: 'simpanel' });
    els.list = h('details', { class: 'stlist' });
    const back = h('button', { class: 'back', 'aria-label': 'Salir de la simulación', onclick: () => { stop(); J().go(J().home); } }, '←');
    const stage = h('div', { class: 'stage' }, canvas, els.dist, els.toast);
    host.replaceChildren(h('div', { class: 'sim' },
      h('div', { class: 'top' }, back,
        h('div', { class: 'meter' },
          h('div', { class: 'label' }, h('span', { text: 'Frente de voladura' }), els.count),
          h('div', { class: 'bar' }, (els.bar = h('i', { style: 'width:0%' }))))),
      stage, els.panel, els.list));
    c = canvas.getContext('2d');
    fit();
    resizeObs = new ResizeObserver(fit); resizeObs.observe(stage);
    canvas.addEventListener('pointerup', onCanvasTap);
    keyHandler = onKey;
    document.addEventListener('keydown', keyHandler); document.addEventListener('keyup', keyHandler);
    renderPanel();
    renderList();
    updateCount();
  }

  function fit() {
    if (!canvas) return;
    const r = canvas.parentElement.getBoundingClientRect();
    W = Math.max(280, Math.round(r.width)); H = Math.max(240, Math.round(r.height));
    dprV = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(W * dprV); canvas.height = Math.round(H * dprV);
    c.setTransform(dprV, 0, 0, dprV, 0, 0);
  }

  function loop(now) {
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt);
    hot = SimRender.render(c, W, H, st, stations);
    raf = requestAnimationFrame(loop);
  }

  function update(dt) {
    st.t += dt;
    const tg = targets();
    st.supportZ += clamp1(tg.sz - st.supportZ, 14 * dt);
    st.ductEnd += clamp1(tg.de - st.ductEnd, 12 * dt);
    st.fanOn = !!st.done.s8;
    st.loaded = !!st.done.s17;
    st.fuses = !!st.done.s18;
    if (st.flash > 0) st.flash = Math.max(0, st.flash - dt * 1.6);
    if (st.shake > 0) st.shake = Math.max(0, st.shake - dt * 1.4);
    if (st.phase === 'post') {
      const target = st.done.p1 ? 0 : 0.8;
      st.dust += (target - st.dust) * Math.min(1, dt * (st.done.p1 ? 0.9 : 0.6));
    }
    if (st.retreat) {
      st.camZ += (st.retreat.to - st.camZ) * Math.min(1, dt * 2.2);
      if (Math.abs(st.camZ - st.retreat.to) < 0.15) { st.retreat = null; renderPanel(); }
    } else if (panelState === 'move' && moving) {
      st.camZ = Math.max(0.5, Math.min(SIM_FACE_Z - 2.2, st.camZ + moving * 7.5 * dt));
      refreshNear();
    }
    els.dist.textContent = `Avance ${Math.round(st.camZ)} m`;
  }
  const clamp1 = (d, m) => Math.max(-m, Math.min(m, d));

  let nearId = null;
  function nearStation() {
    let best = null, bd = 99;
    for (const s of stations) {
      if (s.phase === 'post' && st.phase !== 'post') continue;
      const d = Math.abs(s.z - st.camZ);
      const ahead = s.z - st.camZ;
      if (ahead < -1.5 || ahead > 3.4) continue;
      if (d < bd) { bd = d; best = s; }
    }
    return best;
  }
  function refreshNear() {
    const n = nearStation();
    const id = n ? n.id : null;
    if (id !== nearId) { nearId = id; renderPanel(); }
  }

  function onCanvasTap(e) {
    if (panelState !== 'move' || st.retreat) return;
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (W / r.width), y = (e.clientY - r.top) * (H / r.height);
    let pick = null, bd = 1e9;
    for (const h of hot) {
      const d = Math.hypot(h.x - x, h.y - y);
      if (d <= h.r + 12 && d < bd) { pick = h; bd = d; }
    }
    if (!pick) return;
    if (pick.zr > 7) { toast(`Acércate a «${pick.s.label}» para inspeccionarlo`); return; }
    openStation(pick.s);
  }

  let toastT;
  function toast(msg) {
    els.toast.textContent = msg; els.toast.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => els.toast.classList.remove('on'), 2200);
  }

  function onKey(e) {
    if (!alive) return;
    const down = e.type === 'keydown';
    if (e.key === 'ArrowUp' || e.key === 'w') { moving = down ? 1 : (moving === 1 ? 0 : moving); if (down) e.preventDefault(); }
    else if (e.key === 'ArrowDown' || e.key === 's') { moving = down ? -1 : (moving === -1 ? 0 : moving); if (down) e.preventDefault(); }
    else if (down && (e.key === 'Enter') && panelState === 'move' && nearId && document.activeElement === document.body) { openStation(stations.find((s) => s.id === nearId)); }
  }

  /* ---------- panel inferior ---------- */
  function counts() {
    const pre = stations.filter((s) => s.phase === 'pre'), post = stations.filter((s) => s.phase === 'post');
    const dn = (a) => a.filter((s) => st.done[s.id]).length;
    return { pre: pre.length, post: post.length, dpre: dn(pre), dpost: dn(post) };
  }
  function updateCount() {
    const k = counts();
    const tot = k.pre + k.post, dn = k.dpre + k.dpost;
    els.count.textContent = `${dn} de ${tot}`;
    els.bar.style.width = (100 * dn / tot) + '%';
  }

  function hold(btn, dir) {
    const on = (e) => { e.preventDefault(); moving = dir; btn.classList.add('held'); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* ignorar */ } };
    const off = () => { if (moving === dir) moving = 0; btn.classList.remove('held'); };
    btn.addEventListener('pointerdown', on);
    btn.addEventListener('pointerup', off); btn.addEventListener('pointercancel', off); btn.addEventListener('lostpointercapture', off);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function renderPanel() {
    if (!els.panel) return;
    const { h } = J();
    const k = counts();
    panelState = 'move';
    const kids = [];
    const near = nearStation();
    const nearS = near && !(st.done[near.id]) ? near : null;

    if (st.phase === 'pre' && k.dpre === k.pre) {
      kids.push(h('div', { class: 'simmsg' },
        h('b', { text: 'Frente listo para el disparo' }),
        h('span', { text: 'Respondiste todas las estaciones. Retira al personal y da la orden.' })),
        h('button', { class: 'btn primary wide', onclick: fire }, 'Dar la orden de disparo'));
    } else if (st.phase === 'post' && k.dpost === k.post) {
      kids.push(h('div', { class: 'simmsg' }, h('b', { text: 'Labor revisada' }), h('span', { text: 'Terminaste el ciclo: gases, desatado, tiro fallado y sostenimiento.' })),
        h('button', { class: 'btn primary wide', onclick: finish }, 'Ver resultado'));
    } else {
      if (nearS) kids.push(h('button', { class: 'btn inspect wide', onclick: () => openStation(nearS) }, `Inspeccionar: ${nearS.label}`));
      else kids.push(h('p', { class: 'simhint', text: st.phase === 'pre' ? 'Mantén presionado Avanzar. Cuando algo brille en la labor, tócalo para responder.' : 'El frente ya fue disparado. Avanza y revisa lo que brilla antes de volver a trabajar.' }));
    }
    const bAdv = h('button', { class: 'btn drive adv', 'aria-label': 'Avanzar por la labor' }, 'Avanzar');
    const bBack = h('button', { class: 'btn drive back2', 'aria-label': 'Retroceder' }, 'Retroceder');
    hold(bAdv, 1); hold(bBack, -1);
    kids.push(h('div', { class: 'drive-row' }, bBack, bAdv));
    els.panel.replaceChildren(...kids);
  }

  function openStation(s) {
    if (!s || st.retreat) return;
    moving = 0; panelState = 'ask'; openId = s.id;
    const JR = J(), { h } = JR;
    const card = s.card;
    st.camZ = Math.min(Math.max(0.5, s.z - 3.2), Math.max(st.camZ, s.z - 3.2)); // acercar la cámara a la estación
    const opts = JR.shuffle(card.options.map((t) => ({ t, ok: t === card.correct })));
    const first = !st.done[s.id];
    const optEls = opts.map((o, i) => h('button', { class: 'opt', onclick: () => pick(i) },
      h('span', { class: 'k', 'aria-hidden': 'true' }, 'ABCD'[i]), h('span', { class: 't', text: o.t }), h('span', { class: 'mark', 'aria-hidden': 'true' })));
    const fb = h('div', { 'aria-live': 'polite' });
    els.panel.replaceChildren(
      h('div', { class: 'asktitle' }, h('b', { text: s.label })),
      h('h2', { class: 'question sm', text: card.q }),
      h('div', { class: 'opts' }, optEls), fb);
    els.panel.scrollTop = 0;
    let answered = false;
    function pick(i) {
      if (answered) return; answered = true;
      const ok = opts[i].ok;
      JR.record(card, ok);
      if (first) {
        st.done[s.id] = ok ? 'ok' : 'bad';
        if (ok) { session.first++; session.streak++; session.score += 100 + Math.min(session.streak, 5) * 10; }
        else { session.streak = 0; session.bad.push(card); }
      }
      optEls.forEach((el, j) => { el.disabled = true; const m = el.querySelector('.mark'); if (opts[j].ok) { el.classList.add('correct'); m.textContent = '✓'; } else if (j === i) { el.classList.add('wrong'); m.textContent = '✗'; } else el.classList.add('dim'); });
      fb.replaceChildren(
        h('div', { class: 'explain' },
          h('p', { class: 'verdict ' + (ok ? 'ok' : 'bad'), text: ok ? `Correcto${session.streak > 1 ? ', racha de ' + session.streak : ''}` : 'No era esa. La correcta está en verde.' }),
          h('p', { text: card.why }), h('p', { class: 'ref', text: 'Reglamento: ' + card.ref })),
        h('button', { class: 'btn primary wide next', onclick: close }, 'Seguir avanzando'));
      updateCount(); renderList();
      fb.querySelector('.next').focus({ preventScroll: true });
      fb.querySelector('.next').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    function close() { openId = null; nearId = null; renderPanel(); refreshNear(); }
  }

  /* ---------- disparo ---------- */
  function fire() {
    const { h } = J();
    panelState = 'fire'; moving = 0;
    els.panel.replaceChildren(h('div', { class: 'simmsg' }, h('b', { text: '¡Fuego!' }), h('span', { text: 'El personal se retira a zona segura. Vigías en los accesos.' })));
    st.retreat = { to: 40 };
    setTimeout(() => {
      st.flash = 1; st.shake = 1; st.shot = true; st.dust = 1; st.phase = 'post';
      toast('Disparo realizado. Revisa la labor antes de entrar');
    }, 1400);
    setTimeout(() => { renderPanel(); updateCount(); renderList(); }, 2200);
  }

  function finish() {
    stop();
    const JR = J(), { h } = JR;
    const total = stations.length, ok = session.first;
    const pct = Math.round(100 * ok / total);
    const msg = pct >= 90 ? 'Ciclo completo, sin descuidos' : pct >= 70 ? 'Buen ciclo, repasa lo que falló' : 'Vuelve a recorrer la labor, se aprende repitiendo';
    JR.app.replaceChildren(h('div', null,
      h('div', { class: 'top' }, h('button', { class: 'back', 'aria-label': 'Volver al inicio', onclick: () => JR.go(JR.home) }, '←'),
        h('div', { class: 'meter' }, h('div', { class: 'label' }, h('span', { text: 'Frente de voladura' }), h('span', { text: 'Resultado' })))),
      h('div', { class: 'result' },
        h('div', { class: 'score', text: `${ok}/${total}` }),
        h('p', { class: 'pct', text: `${pct}% a la primera, ${session.score} puntos` }),
        h('h2', { text: msg })),
      h('div', { class: 'tools' },
        h('button', { class: 'btn primary', onclick: () => JR.go(start) }, 'Recorrer de nuevo'),
        session.bad.length > 0 && h('button', { class: 'btn', onclick: () => JR.go(() => JR.startList(session.bad.slice(), 'Repaso de la simulación')) }, `Repasar las ${session.bad.length} falladas`),
        h('button', { class: 'btn ghost', onclick: () => JR.go(JR.home) }, 'Volver al inicio')),
      session.bad.length > 0 && h('div', null, h('h3', { class: 'sub', text: 'Para repasar' }),
        h('ul', { class: 'fails' }, session.bad.map((q) => h('li', null, h('b', { text: q.q }), h('span', { text: q.correct }), h('em', { text: q.ref })))))));
  }

  /* ---------- lista de estaciones (alternativa accesible y atajo) ---------- */
  function renderList() {
    const { h } = J();
    const items = stations.filter((s) => s.phase === 'pre' || st.phase === 'post');
    els.list.replaceChildren(h('summary', { text: 'Ver estaciones como lista' }),
      h('ul', null, items.map((s) => h('li', null, h('button', {
        class: 'stbtn' + (st.done[s.id] === 'ok' ? ' ok' : st.done[s.id] === 'bad' ? ' bad' : ''),
        onclick: () => { if (st.retreat) return; panelState = 'move'; st.camZ = Math.max(0.5, s.z - 3.2); els.list.open = false; openStation(s); window.scrollTo(0, 0); }
      }, (st.done[s.id] === 'ok' ? '✓ ' : st.done[s.id] === 'bad' ? '✗ ' : '') + s.label)))));
  }

  /* ---------- vista previa viva para la pantalla de inicio ---------- */
  function preview(cv) {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cx = cv.getContext('2d');
    const pst = { camZ: 4, t: 0, dust: 0, flash: 0, shake: 0, bob: !reduce, supportZ: 70, ductEnd: SIM_FACE_Z - 15, fanOn: true,
      loaded: true, fuses: true, shot: false, phase: 'pre', done: {} };
    const demo = SIM_STATIONS.filter((s) => s.phase === 'pre').map((s) => Object.assign({}, s));
    let w = 0, hh = 0, lastT = performance.now();
    const size = () => {
      const r = cv.getBoundingClientRect(); const d = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(200, Math.round(r.width)); hh = Math.max(120, Math.round(r.height));
      cv.width = Math.round(w * d); cv.height = Math.round(hh * d); cx.setTransform(d, 0, 0, d, 0, 0);
    };
    size();
    const draw = () => { SimRender.render(cx, w, hh, pst, []); };
    if (reduce) { pst.camZ = 34; pst.bob = false; draw(); return; }
    (function frame(now) {
      if (!cv.isConnected) return;
      const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
      pst.t += dt; pst.camZ += 3.2 * dt; if (pst.camZ > 56) pst.camZ = 4;
      if (Math.abs(w - cv.getBoundingClientRect().width) > 2) size();
      draw(); requestAnimationFrame(frame);
    })(lastT);
  }

  return { start, stop, preview };
})();
