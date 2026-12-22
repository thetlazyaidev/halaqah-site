// The five buildings a student chooses after the palace is finished (HANDOFF.md 10.2 PART 1B, section 23): the garden pavilion, the
// library, the gate house, the orangery and the water wheel. They are made like the palace itself: every wall, roof and rail is
// painted flat by itself (palace-parts.js: mason), lit by the hour (palace-kit.js) and put in its place in space (palace-view.js), so
// that one sees their sides, looks into them and down on their roofs as one walks by. Names, parts and places: model.js (BUILDS, PLACES).
// Measures as for the palace: x = 0 the middle, y = 0 the ground at the foot, up is minus; z = FRONT (34) is where it meets the lawn.
//   SOLIDS[id] = { id, BOX, STAGES, METAL, raise (what it is made of), build (back to front), live (what moves), spill (its light on the lawn) }
//   createPalace(help, SOLIDS[id]).paint(...)  for the garden;  drawBuild(ctx, id, { stage, ... })  for small pictures, in daylight
import './old.js';
import { clamp, hash } from './sky.js';
import { see, FRONT } from './palace-view.js';
import { arch, stonework, starTiles } from './palace-kit.js';
import { mason, ROSES, MARBLE, MARBLE2, GOLD, BLUE, TEAL, WARM } from './palace-parts.js';
import { createPalace } from './palace.js';
import { wheelLive } from './wheel.js';
import { onForget } from './fresh.js';

const two = fn => { fn(-1); fn(1); };
const css3 = v => `rgb(${v.map(n => Math.round(n))})`;

// ---------- what all of them are built with ----------
function yard(K, look) {
  const M = mason(K, look, false), { W, W2, RF, box, fill, round, ink, column, wall } = M, Y = Object.assign({}, M);
  // An upright wall going back from the front corner (x, z0) to z1, turned outwards to side d. Its own measure runs from the left end seen.
  Y.side = (name, d, x, z0, z1, y0, y1, how) => { const w = z0 - z1, X = d * x; K.on(name, [0, y0, w, y1], Object.assign({ a: d > 0 ? [X, z0] : [X, z1], b: d > 0 ? [X, z1] : [X, z0], turn: d * Math.PI / 2, shade: 0.92 }, how)); return w; };
  // The inner face of a passage, at x = d * x, seen when one looks past the edge before it
  Y.inner = (name, d, x, z0, z1, y0, y1, how) => { const w = z0 - z1, X = d * x; K.on(name, [0, y0, w, y1], Object.assign({ a: d > 0 ? [X, z1] : [X, z0], b: d > 0 ? [X, z0] : [X, z1], turn: -d * Math.PI / 2, shade: 0.7 }, how)); return w; };
  // Round clay tiles in rows, inside the outline xb0..xb1 at the eaves (yb) and xt0..xt1 at the top (yt)
  Y.tiles = (xb0, xb1, xt0, xt1, yb, yt, z, seed) => {
    const shape = c => { c.moveTo(xb0, yb); c.lineTo(xt0, yt); c.lineTo(xt1, yt); c.lineTo(xb1, yb); c.closePath(); }, n = Math.max(4, Math.round((xb1 - xb0) / 4.4)), d = (xb1 - xb0) / n;
    const tone = (v, up) => { const q = parseInt(v.slice(1), 16), f = k => Math.max(0, Math.min(255, Math.round(((q >> k) & 255) * up))); return `rgb(${f(16)},${f(8)},${f(0)})`; };
    fill(shape, RF[1], z, [0, 0.55]); K.within(shape);
    for (let i = 0; i < n; i++) { const a = xb0 + d * i, v = 0.9 + 0.22 * hash(seed + i * 3.1), m = a + d * 0.5; fill(c => c.rect(a + 0.35, yt - 1, d * 0.5 - 0.3, yb - yt + 2), tone(RF[0], v * 1.06), z + 1.2, [-0.5, 0.6]); fill(c => c.rect(m, yt - 1, d * 0.5 - 0.5, yb - yt + 2), tone(RF[0], v * 0.96), z + 1.2, [0.5, 0.6]); }
    ink(c => {
      for (let y = yb - 3, j = 0; y > yt; y -= 4.6, j++) {
        for (let i = 0; i < n; i++) { const a = xb0 + d * i, v = hash(seed + i * 7.3 + j * 2.9); c.fillStyle = v < 0.45 ? `rgba(60,20,8,${(0.2 * (0.45 - v) * 2).toFixed(3)})` : `rgba(255,226,186,${(0.24 * (v - 0.45)).toFixed(3)})`; c.fillRect(a + 0.3, y - 4.6, d - 0.6, 4.6); }
        c.strokeStyle = 'rgba(50,18,8,.42)'; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i < n; i++) { const a = xb0 + d * i; c.moveTo(a + 0.3, y - 0.9); c.quadraticCurveTo(a + d / 2, y + 1.4, a + d - 0.4, y - 0.9); } c.stroke();
        c.strokeStyle = 'rgba(255,232,200,.3)'; c.lineWidth = 0.35; c.beginPath(); for (let i = 0; i < n; i++) { const a = xb0 + d * i; c.moveTo(a + 0.5, y - 0.2); c.quadraticCurveTo(a + d / 2, y + 2, a + d - 0.6, y - 0.2); } c.stroke();
      }
    });
    K.open();
    if (xt0 - xb0 > 3) for (const [p, q] of [[[xb0, yb], [xt0, yt]], [[xb1, yb], [xt1, yt]]]) { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), nx = -dy / l * 1.7, ny = dx / l * 1.7; fill(c => { c.moveTo(p[0] - nx, p[1] - ny); c.lineTo(q[0] - nx, q[1] - ny); c.lineTo(q[0] + nx, q[1] + ny); c.lineTo(p[0] + nx, p[1] + ny); c.closePath(); }, RF[0], z + 3, [0, 0.8]); }
    box(xt0 - 1, yt - 0.6, xt1 + 1, yt + 1.6, RF[0], z + 3, [0, 0.8]);
  };
  // A tiled roof over [x0, x1] at the eaves, z0 (front) to z1 (back), rising from yb to yt and drawing in to [tx0, tx1], tz0..tz1.
  // Three slopes: name + 'f' towards us, name + -1 and name + 1 to the sides
  Y.roof = (name, x0, x1, z0, z1, yb, tx0, tx1, tz0, tz1, yt, seed) => {
    K.on(name + 'f', [x0 - 3, yt - 3, x1 + 3, yb + 4], { slope: { y0: yb, z0, y1: yt, z1: tz0 } }); Y.tiles(x0, x1, tx0, tx1, yb, yt, 20, seed); box(x0 - 1, yb - 0.6, x1 + 1, yb + 2.6, RF[1], 23);
    for (let i = 0, n = Math.round((x1 - x0) / 4.4); i < n; i++) { const m = x0 + (x1 - x0) * (i + 0.5) / n; round(c => c.ellipse(m, yb + 1, 1.9, 1.7, 0, 0, 7), RF[0], m - 1.9, m + 1.9, 23, 1.6); }
    two(d => {
      const w = z0 - z1, xb = d < 0 ? x0 : x1, xt = d < 0 ? tx0 : tx1, at = z => (d > 0 ? z0 - z : z - z1), l = d > 0 ? at(tz0) : at(tz1), r = d > 0 ? at(tz1) : at(tz0);
      K.on(name + d, [-3, yt - 3, w + 3, yb + 4], { slope: { x0: xb, y0: yb, x1: xt, y1: yt, a: d > 0 ? z0 + 3 : z1 - 3, b: d > 0 ? z1 - 3 : z0 + 3 }, turn: d * Math.PI / 2, shade: 0.95 }); Y.tiles(0, w, l, r, yb, yt, 20, seed + 7 + d); box(-1, yb - 0.6, w + 1, yb + 2.6, RF[1], 23);
    });
  };
  // A row of open arches. E: where the piers stand (one more than there are arches); ap: the height of each arch's point
  Y.arcade = (E, base, spring, ap, top, z, kind, o) => {
    const a = E[0], b = E[E.length - 1], p = o.pier, holes = c => { c.rect(a - p, top, b - a + 2 * p, base - top); for (let i = 0; i + 1 < E.length; i++) arch(c, (E[i] + E[i + 1]) / 2, (E[i + 1] - E[i]) / 2 - p, base + 2, spring, ap[i % ap.length], kind); };
    K.within(c => c.rect(a - p - 0.5, top - 1, b - a + 2 * p + 1, base - top + 1)); fill(holes, W, z, null, 'evenodd');
    ink(c => { c.save(); c.beginPath(); holes(c); c.clip('evenodd'); stonework(c, a - p, top, b + p, base, 5.4, o.seed, 0.85); c.restore(); });
    for (let i = 0; i + 1 < E.length; i++) {
      const m = (E[i] + E[i + 1]) / 2, w = (E[i + 1] - E[i]) / 2 - p, A = ap[i % ap.length];
      ink(c => {
        c.save(); c.beginPath(); arch(c, m, w + 4, base, spring, A - 4.4, kind); arch(c, m, w, base + 2, spring, A, kind); c.clip('evenodd'); const n = w > 20 ? 19 : 13;
        for (let j = 0; j < n; j++) { const t0 = Math.PI * j / n, t1 = Math.PI * (j + 1) / n; c.fillStyle = j % 2 ? MARBLE : o.red || '#c9765a'; c.beginPath(); c.moveTo(m, spring); c.lineTo(m - Math.cos(t0) * 70, spring - Math.sin(t0) * 70); c.lineTo(m - Math.cos(t1) * 70, spring - Math.sin(t1) * 70); c.fill(); }
        c.restore(); c.save(); c.beginPath(); holes(c); c.clip('evenodd'); c.strokeStyle = 'rgba(110,74,36,.55)'; c.lineWidth = 0.5; c.beginPath(); arch(c, m, w + 4, spring + 9, spring, A - 4.4, kind); c.stroke(); c.restore();
      });
    }
    K.open();
    for (const m of E) { if (o.col) { box(m - p - 1, spring - 1, m + p + 1, spring + 1.8, MARBLE, z + 1.8); column(m, base, spring + 1.6, o.col, z - 1); } else { box(m - p - 1, spring - 1, m + p + 1, spring + 2, MARBLE, z + 2); box(m - p - 1, base - 4, m + p + 1, base, MARBLE2, z + 2); } }
  };
  // Three broad steps before a floor of height h; z: where the floor ends. st0 is the lowest
  Y.steps = (w, h, z) => { for (let i = 0; i < 3; i++) { const ww = w - i * 1.6, y = -h * (i + 1) / 3; K.on('st' + i, [-ww - 1, y - 1.2, ww + 1, y + h / 3], { z: z + (2 - i) * 5 }); box(-ww, y, ww, y + h / 3, MARBLE2, 18); box(-ww - 0.6, y - 0.6, ww + 0.6, y + 1, MARBLE, 20, [0, 0.8]); } };
  // The plinth: its front and both sides, h high, with a moulding and perhaps a band of tiles
  Y.plinth = (x, z0, z1, h, tiled) => {
    const face = (a, b) => { wall(a, -h, b, 1.5, 18, 77, h / 2); box(a, -h - 0.4, b, -h + 2, MARBLE, 21, [0, 0.6]); box(a, -1.6, b, 1.5, MARBLE2, 20); if (tiled) M.inlay(a + 2, -h + 3.4, b - 2, -2.6, 18.6, 5); };
    K.on('plf', [-x, -h - 1, x, 1.5], { z: z0 }); face(-x, x); two(d => { const w = Y.side('pls' + d, d, x, z0, z1, -h - 1, 1.5); face(0, w); });
  };
  // A tub with a small tree, a clipped bush or roses, as a picture of its own standing at (x, z) on a floor of height y
  Y.tub = (name, x, y, z, kind, k, seed) => {
    K.on(name, [x - 12 * k, y - (kind === 'orange' ? 47 : 34) * k, x + 12 * k, y + 1], { z }); const P = (a, b) => [x + a * k, y + b * k];
    K.round(c => { c.moveTo(...P(-5.4, -10)); c.lineTo(...P(5.4, -10)); c.lineTo(...P(4, 0)); c.lineTo(...P(-4, 0)); c.closePath(); }, '#b8694a', x - 5.4 * k, x + 5.4 * k, 16, 5 * k); K.drum(x - 6.2 * k, y - 11.6 * k, x + 6.2 * k, y - 9.4 * k, '#c98060', 16, 6 * k);
    if (kind === 'orange') { K.drum(x - 1.1 * k, y - 25 * k, x + 1.1 * k, y - 11 * k, '#6b4a30', 18, 1); K.ball(x, y - 34 * k, 10.5 * k, 10.5 * k, '#2d6238', 14); M.leaves(x - 8.6 * k, y - 42 * k, x + 8.6 * k, y - 26 * k, 80, 21, seed); for (let i = 0; i < 9; i++) { const a = i * 2.4 + seed, r = (2 + (i % 4) * 2) * k; K.ball(x + Math.cos(a) * r, y - 34 * k + Math.sin(a) * r, 1.7 * k, 1.7 * k, '#f0932c', 26); } }
    else { K.ball(x, y - 17 * k, 8 * k, 7.4 * k, '#2d6238', 14); M.leaves(x - 7 * k, y - 24 * k, x + 7 * k, y - 11 * k, 46, 20, seed, kind === 'rose' ? ROSES[look.rose] || ROSES.mixed : null); }
  };
  return Y;
}
// The floor on top of a plinth, with its joints
function floor(t, x, z0, z1, y, col) {
  const { c, b, e, cx, poly, flat } = t; c.save(); poly(c, [[-x, z0], [x, z0], [x, z1], [-x, z1]], y, cx); c.fillStyle = css3(flat(col || [214, 202, 180], b, e, 0.4 + 0.55 * b.spot.up)); c.fill(); c.clip();
  c.strokeStyle = 'rgba(96,72,46,.28)'; c.lineWidth = 0.5; c.beginPath(); for (let m = Math.ceil(-x / 14) * 14; m < x; m += 14) { const p = see(m, y, z0, cx), q = see(m, y, z1, cx); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
  for (let z = z0 - 12; z > z1; z -= 12) { const p = see(-x, y, z, cx), q = see(x, y, z, cx); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke(); c.restore();
}
const shade = (t, pts, y, a) => { t.poly(t.c, pts, y, t.cx); t.c.fillStyle = `rgba(30,22,36,${a})`; t.c.fill(); };
const treads = (t, w, h, z) => { for (let i = 0; i < 3; i++) { if (i) { t.poly(t.c, [[-w, z + (3 - i) * 5], [w, z + (3 - i) * 5], [w, z + (2 - i) * 5], [-w, z + (2 - i) * 5]], -h * i / 3, t.cx); t.c.fillStyle = css3(t.flat([236, 228, 212], t.b, t.e, 0.4 + 0.5 * t.b.spot.up)); t.c.fill(); } t.put('st' + i); } };

// ---------- the garden pavilion ----------
const PV = { x: 84, z0: 14, z1: -96 };
const pavilion = {
  STAGES: 5, high: [14, 148, 228, 228, 228], METAL: [{ on: 'top', at: 3, kind: 'finial', x: 0, y: -212, w: 8, h: 27, z: -41 }], spill: [[0, 2, 120, 0.34]],
  *raise(K, st, look) {
    const Y = yard(K, look), { box, inlay, band, rail, ink, fill, corbels } = Y, { x, z0, z1 } = PV, E = [-x, -31, 31, x], S = [4, 59, 114];
    Y.plinth(96, 26, -108, 12, true); Y.steps(26, 12, 26); yield;
    if (st >= 2) {
      const top = -128, crown = (a, b) => { band(a, b, top - 12, 7, 24); inlay(a, top - 5.4, b, top + 1, 20.6, 6); corbels(a, b, top + 1, 4, 20); };
      K.on('arB', [-x - 6, -142, x + 6, -11], { z: z1, shade: 0.72 }); Y.arcade(E, -12, -82, [-100, -114, -100], -128, 18, 'shoe', { pier: 4, col: 4, seed: 3 }); crown(-x - 4, x + 4); yield;
      two(d => { const w = Y.side('arS' + d, d, x + 4, z0 + 4, z1 - 4, -142, -11); Y.arcade(S, -12, -82, [-103], -128, 18, 'shoe', { pier: 4, col: 4, seed: 9 + d }); crown(0, w); }); yield;
      K.on('arF', [-x - 6, -142, x + 6, -11], { z: z0 }); Y.arcade(E, -12, -82, [-100, -114, -100], -128, 20, 'shoe', { pier: 4, col: 4.4, seed: 5 }); crown(-x - 4, x + 4); yield;
    }
    if (st >= 3) { Y.roof('rlo', -100, 100, 30, -112, -139, -54, 54, -8, -74, -164, 11); yield; Y.roof('rhi', -54, 54, -8, -74, -164, -5, 5, -38, -44, -212, 23); K.on('top', [-7, -216, 7, -208], { z: -41 }); K.drum(-5, -215, 5, -210, GOLD, 16, 5); yield; }
    if (st >= 4) { K.on('raF', [-x - 2, -32, x + 2, -11], { z: z0 + 1 }); rail(-x + 5, -36, -12, 17, 20); rail(36, x - 5, -12, 17, 20); K.on('raB', [-x - 2, -32, x + 2, -11], { z: z1, shade: 0.7 }); rail(-x + 5, x - 5, -12, 17, 18); two(d => { Y.side('raS' + d, d, x, z0, z1, -32, -11); rail(5, 105, -12, 17, 20); }); yield; }
    if (st >= 5) {
      K.on('seat', [-66, -44, 66, -11], { z: -78, shade: 0.8 }); box(-64, -24, 64, -12, '#7a4c2c', 14); inlay(-62, -22, 62, -14, 14.6, 6, ['#d9b06a', '#6b3f22', '#c9983a', '#8a5a34']); K.round(c => c.roundRect(-64, -30, 128, 7, 3), '#8e2f2a', -64, 64, 18, 4);
      [[-50, '#1f6f72'], [-30, '#d9a441'], [-10, '#f1e6cd'], [10, '#8e2f2a'], [30, '#2c4f8a'], [50, '#d9a441']].forEach(([m, col]) => { fill(c => c.roundRect(m - 9, -42, 18, 14, 4), col, 18, [0, 0.3]); ink(c => { c.strokeStyle = 'rgba(255,240,206,.75)'; c.lineWidth = 0.7; c.strokeRect(m - 6.4, -39.6, 12.8, 9); c.beginPath(); c.moveTo(m, -39.6); c.lineTo(m + 4, -35); c.lineTo(m, -30.6); c.lineTo(m - 4, -35); c.closePath(); c.stroke(); }); });
      K.on('lmp', [-70, -124, 70, -60], { z: -38 }); for (const [m, l, r] of [[-57, 18, 3.4], [0, 22, 5], [57, 18, 3.4]]) Y.hanging(m, -122, l, r, 18, 1.3);
      Y.tub('pt-1', -84, 0, 34, 'rose', 1, 4); Y.tub('pt1', 84, 0, 34, 'rose', 1, 8);
    }
  },
  build(t) {
    const { put, has, sides, c, cx, b, e, poly, flat } = t, { x, z0, z1 } = PV; for (const d of sides) put('pls' + d); floor(t, 96, 26, -108, -12);
    if (has(2)) {
      shade(t, [[-x, z0], [x, z0], [x, z1], [-x, z1]], -12, has(3) ? 0.34 : 0.12);
      if (has(5)) { poly(c, [[-40, 4], [40, 4], [40, -66], [-40, -66]], -12, cx); c.fillStyle = css3(flat([142, 50, 44], b, e, 0.35)); c.fill(); poly(c, [[-34, -1], [34, -1], [34, -61], [-34, -61]], -12, cx); c.strokeStyle = css3(flat([226, 182, 96], b, e, 0.4)); c.lineWidth = 1.2; c.stroke(); }
      put('arB'); put('raB'); put('seat'); put('lmp'); for (const d of sides) { put('raS' + d); put('arS' + d); } put('raF'); put('arF');
    }
    if (has(3)) { for (const d of sides) put('rlo' + d); put('rlof'); for (const d of sides) put('rhi' + d); put('rhif'); put('top'); t.domes('top'); }
    put('plf'); treads(t, 26, 12, 26); put('pt-1'); put('pt1');
  },
};

// ---------- the library ----------
const LB = { x: 72, z0: 4, z1: -92, bay: 30, zb: 16 }, BOOKS = ['#8e2f2a', '#2c4f8a', '#2f6a3d', '#c29036', '#6b3f7a', '#1f6f72', '#a9552f', '#e2d3ae'];
const library = {
  STAGES: 6, high: [12, 176, 176, 176, 240, 240], METAL: [{ on: 'drm', at: 5, kind: 'dome', x: 0, y: -190, w: 38, h: 33, ribs: 18, z: -44 }, { on: 'drm', at: 5, kind: 'finial', x: 0, y: -222, w: 5.4, h: 18, z: -44 }], spill: [[0, 4, 100, 0.2]],
  *raise(K, st, look) {
    const Y = yard(K, look), { wall, box, band, corbels, inlay, merlons, opening, ink, fill, glow, W, DR } = Y, { x, z0, z1, bay, zb } = LB, blooms = ROSES[look.rose] || ROSES.mixed;
    Y.plinth(82, 26, -102, 10, false); Y.steps(24, 10, 26); yield;
    if (st >= 2) {
      const top = -138, trim = (a, b) => { band(a, b, -76, 4, 23); inlay(a, -71.6, b, -66, 20.6, 5.4); corbels(a, b, top, 4.4, 21); band(a, b, top - 7, 7, 26); };
      two(d => { const w = Y.side('sd' + d, d, x, z0, z1, top - 9, -9); wall(0, top, w, -10, 19, 31 + d, 6.4); box(0, -16, w, -10, MARBLE2, 22); for (const m of [20, 48, 76]) { opening(m, 7, -22, -46, -58, 21, 'shoe', 'screen', 0.9); opening(m, 6, -88, -108, -118, 21, 'shoe', 'screen', 0.9); } trim(0, w); for (const m of [1.8, w - 1.8]) box(m - 1.8, top, m + 1.8, -10, MARBLE, 21); }); yield;
      K.on('frt', [-x - 3, top - 9, x + 3, -9], { z: z0 }); K.ghost(-bay, -160, bay, 0, 34); wall(-x, top, x, -10, 19, 13, 6.4); box(-x, -16, x, -10, MARBLE2, 22); for (const m of [-x + 1.8, x - 1.8]) box(m - 1.8, top, m + 1.8, -10, MARBLE, 21);
      opening(-51, 8.5, -20, -46, -60, 21, 'shoe', 'screen', 0.95); opening(-51, 8, -86, -108, -119, 21, 'shoe', 'screen', 0.95); opening(51, 8, -86, -108, -119, 21, 'shoe', 'screen', 0.95); trim(-x, -bay); trim(bay, x);
      fill(c => arch(c, 51, 12, -10, -44, -60, 'shoe'), MARBLE, 22); fill(c => arch(c, 51, 9.4, -10, -44, -57, 'shoe'), DR[1], 15); K.within(c => arch(c, 51, 9, -10, -44, -56.6, 'shoe')); for (let i = -2; i < 2; i++) box(51 + i * 4.6 + 0.3, -60, 51 + i * 4.6 + 4.3, -10, DR[0], 16.5); ink(c => { c.fillStyle = '#d9a94e'; for (const u of [-6.6, -2.3, 2.3, 6.6]) for (let v = -14; v > -54; v -= 6) { c.beginPath(); c.arc(51 + u, v, 0.55, 0, 7); c.fill(); } }); K.open(); K.lamp(51, -66, 34, 30, WARM, 0.8, 12); yield;
      Y.leaves(-74, -132, -66, -12, 130, 24, 5, blooms); Y.leaves(-68, -80, -61, -12, 40, 24, 9, blooms);
      two(d => { Y.side('bs' + d, d, bay, zb, z0, -166, -9); wall(0, -158, 12, -10, 20, 3, 6.4); band(0, 12, -164, 6, 24); });
      K.on('bay', [-bay - 3, -176, bay + 3, -9], { z: zb }); wall(-bay, -158, bay, -10, 22, 41, 6.4); box(-bay, -16, bay, -10, MARBLE2, 25); for (const m of [-bay + 1.8, bay - 1.8]) box(m - 1.8, -158, m + 1.8, -10, MARBLE, 24); inlay(-bay + 5, -152, bay - 5, -143, 22.6, 8); corbels(-bay, bay, -158, 4.4, 23); band(-bay - 1, bay + 1, -165, 7, 28); merlons(-bay, bay, -165, 9, 7, 25);
      fill(c => arch(c, 0, 22.5, -18, -96, -137, 'point'), MARBLE, 25); if (st === 2) fill(c => arch(c, 0, 19, -18, -96, -132, 'point'), '#3a2f2c', 10); yield;
    }
    if (st >= 3) {
      const P = c => arch(c, 0, 19, -18, -96, -132, 'point'), C = ['#3f7fc0', '#e9b949', '#c14a44', '#3a9a74', '#7a4aa8']; K.on('bay'); fill(P, '#31414e', 12); glow(c => { const g = c.createLinearGradient(0, -132, 0, -18); g.addColorStop(0, 'rgba(255,190,104,.9)'); g.addColorStop(1, 'rgba(255,214,146,1)'); c.fillStyle = g; c.fillRect(-20, -134, 40, 118); }, P);
      const inside = (c, lit) => {                                        // what stands behind the glass: shelf above shelf of books
        if (st < 4) return;
        for (let j = 0; j < 6; j++) {
          const y = -19 - j * 12.4; c.fillStyle = lit ? 'rgba(90,44,16,1)' : '#5a3a22'; c.fillRect(-19, y - 1.6, 38, 1.8); let u = -18.4, i = 0;
          while (u < 18) { const q = j * 31 + i++, w = 1.3 + 1.5 * hash(q * 1.7), h = 7 + 3.4 * hash(q * 2.3); if (hash(q * 4.1) > 0.1) { c.fillStyle = BOOKS[(hash(q * 3.3) * 8) | 0]; c.globalAlpha = lit ? 0.72 : 0.95; c.fillRect(u, y - 1.6 - h, w - 0.2, h); c.fillStyle = 'rgba(255,220,150,.7)'; c.fillRect(u, y - 1.6 - h * 0.72, w - 0.2, 0.5); c.globalAlpha = 1; } u += w; }
        }
      };
      const fan = (c, al) => { c.save(); for (let i = 0; i < 12; i++) { const a0 = Math.PI * i / 12, a1 = Math.PI * (i + 1) / 12; for (const [r, o] of [[42, 0], [25, 2], [11, 1]]) { c.fillStyle = C[(i + o) % 5]; c.globalAlpha = al; c.beginPath(); c.moveTo(0, -96); c.arc(0, -96, r, Math.PI + a0, Math.PI + a1); c.fill(); } } c.restore(); };
      const bars = (c, col) => { c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath(); for (const u of [-9.5, 0, 9.5]) { c.moveTo(u, -18); c.lineTo(u, -96); } for (const v of [-44, -70, -96]) { c.moveTo(-19, v); c.lineTo(19, v); } for (let i = 1; i < 12; i++) { const a = Math.PI * i / 12; c.moveTo(0, -96); c.lineTo(-Math.cos(a) * 44, -96 - Math.sin(a) * 44); } c.stroke(); c.beginPath(); c.arc(0, -96, 25, Math.PI, 0); c.moveTo(11, -96); c.arc(0, -96, 11, 0, Math.PI, true); c.stroke(); };
      ink(c => { inside(c, false); fan(c, 0.92); const g = c.createLinearGradient(-19, -96, 19, -18); g.addColorStop(0, 'rgba(206,230,240,.42)'); g.addColorStop(0.35, 'rgba(206,230,240,.08)'); g.addColorStop(0.5, 'rgba(206,230,240,.3)'); g.addColorStop(0.62, 'rgba(206,230,240,.05)'); g.addColorStop(1, 'rgba(206,230,240,.16)'); c.fillStyle = g; c.fillRect(-19, -96, 38, 78); bars(c, '#e6d3a8'); }, P);
      glow(c => { inside(c, true); fan(c, 0.8); bars(c, 'rgba(70,34,12,1)'); }, P); K.lamp(0, -60, 40, 60, WARM, 0.9, 30); yield;
    }
    if (st >= 5) {
      Y.roof('rf', -80, 80, 14, -102, -144, -30, 30, -34, -54, -172, 31); yield;
      K.on('drm', [-24, -196, 24, -164], { round: { x: 0, r: 21, z: -44 } }); K.drum(-22, -170, 22, -166, MARBLE2, 5, 10); K.drum(-18, -186, 18, -170, W, 5, 12);
      for (let i = -2; i <= 2; i++) { const a = i / 2.5 * 1.2, m = Math.sin(a) * 18, w = 2.8 * Math.cos(a) + 0.2; Y.pane(c => arch(c, m, w, -172, -179, -184, 'point'), m, w, -184, -172, 5 + 12 * Math.cos(a), 'glass'); } K.drum(-19.4, -190, 19.4, -186.4, MARBLE, 5, 13); K.drum(-18.6, -188.6, 18.6, -187.4, TEAL, 6, 13);
    }
    if (st >= 6) {
      K.on('bn', [-74, -23, -30, 1], { z: 33 }); for (const m of [-70, -35]) { box(m - 1.6, -9, m + 1.6, 0, DR[1], 14); box(m - 1.2, -21, m + 1.2, -8, DR[1], 13); } box(-73, -10.5, -32, -8, DR[0], 20, [0, 0.7]); for (const v of [-20, -16]) box(-72, v, -33, v + 2.4, DR[0], 15); fill(c => c.rect(-56, -13, 9, 2.4), '#8e2f2a', 22, [0, 0.6]); fill(c => c.rect(-55, -15, 8, 2), '#2c4f8a', 22, [0, 0.6]);
      Y.tub('pt-1', -90, 0, 34, 'orange', 1, 3); Y.tub('pt1', 88, 0, 34, 'orange', 1, 9); Y.tub('pt2', 70, 0, 38, 'rose', 0.9, 5);
      K.on('lns', [-46, -100, 46, -62], { z: z0 + 4 }); for (const m of [-36, 36]) { box(m - 0.6, -92, m + 0.6, -84, '#8a5d1f', 14); Y.hanging(m, -90, 3, 2.6, 18, 1.1); }
    }
  },
  build(t) {
    const { put, has, sides } = t, { x, z0, z1, bay, zb } = LB, lid = (pts, y, back, h) => t.roof(t.c, t.b, t.e, t.cx, pts, y, back, h); for (const d of sides) put('pls' + d); floor(t, 82, 26, -102, -10);
    if (has(2)) {
      shade(t, [[-x - 4, z0 + 3], [x + 4, z0 + 3], [x + 4, z1], [-x - 4, z1]], -10, 0.22); for (const d of sides) put('sd' + d); if (!has(5)) lid([[-x, z0], [x, z0], [x, z1], [-x, z1]], -139, [-x, x, z1], 6); put('frt'); put('lns');
      if (has(5)) { for (const d of sides) put('rf' + d); put('rff'); put('drm'); t.domes('drm'); } lid([[-bay, zb], [bay, zb], [bay, z0 - 8], [-bay, z0 - 8]], -159, [-bay, bay, z0 - 8], 4); for (const d of sides) put('bs' + d); put('bay');
    }
    put('plf'); treads(t, 24, 10, 26); put('pt-1'); put('bn'); put('pt1'); put('pt2');
  },
};

// ---------- the gate house ----------
const GT = { p0: 40, p1: 90, z0: 18, z1: -58, m0: 6, m1: -50, w: 28 };
const gate = {
  STAGES: 5, high: [146, 146, 146, 182, 232], METAL: [{ on: 'ri', at: 5, kind: 'finial', x: 0, y: -199, w: 7, h: 25, z: -22 }], spill: [[0, 4, 90, 0.26]],
  *raise(K, st, look) {
    const Y = yard(K, look), { wall, box, band, corbels, inlay, merlons, opening, ink, fill, W, W2, DR } = Y, { p0, p1, z0, z1, m0, m1, w } = GT, ph = -126;
    two(d => {
      const a = Math.min(d * p0, d * p1), b = Math.max(d * p0, d * p1), m = (a + b) / 2, L = Y.side('ps' + d, d, p1, z0, z1, ph - 14, 1); wall(0, ph, L, 0, 19, 51 + d, 7); box(0, -8, L, 0, MARBLE2, 22); opening(L / 2, 8, -18, -48, -62, 21, 'shoe', 'screen', 0.9); opening(L / 2, 6, -92, -106, -114, 21, 'shoe', 'screen', 0.9); band(0, L, -80, 4, 23); corbels(0, L, ph, 4.4, 21); band(0, L, ph - 7, 7, 26); for (const q of [1.8, L - 1.8]) box(q - 1.8, ph, q + 1.8, 0, MARBLE, 21);
      Y.inner('pi' + d, d, p0, z0, m0, ph - 14, 1, { shade: 0.85 }); wall(0, ph, z0 - m0, 0, 19, 8, 7); band(0, z0 - m0, ph - 7, 7, 24);
      K.on('pf' + d, [a - 3, ph - 16, b + 3, 1], { z: z0 }); wall(a, ph, b, 0, 19, 61 + d, 7); box(a, -8, b, 0, MARBLE2, 22); for (const q of [a + 1.8, b - 1.8]) box(q - 1.8, ph, q + 1.8, 0, MARBLE, 21);
      fill(c => arch(c, m, 17, -12, -62, -84, 'shoe'), MARBLE, 22); fill(c => arch(c, m, 14, -12, -62, -80, 'shoe'), W2, 14); K.within(c => arch(c, m, 14, -12, -62, -80, 'shoe')); inlay(m - 15, -34, m + 15, -12, 15, 7.4); K.open(); opening(m, 7, -38, -58, -68, 17, 'point', 'screen', 0.9); opening(m, 6, -95, -107, -115, 21, 'shoe', 'screen', 0.9); band(a, b, -90.5, 4, 23); corbels(a, b, ph, 4.4, 21); band(a - 1, b + 1, ph - 7, 7, 26); if (st < 5) merlons(a, b, ph - 7, 8, 7, 23);
    }); yield;
    if (st >= 2) {
      const face = back => {
        const hole = c => { c.rect(-p0 - 2, ph, 2 * p0 + 4, -ph); arch(c, 0, w, 2, -66, -102, 'shoe'); }; fill(hole, W, 19, null, 'evenodd'); ink(c => { c.save(); c.beginPath(); hole(c); c.clip('evenodd'); stonework(c, -p0 - 2, ph, p0 + 2, 0, 7, back ? 5 : 15); c.restore(); });
        ink(c => {
          c.save(); c.beginPath(); arch(c, 0, w + 7, 0, -66, -110, 'shoe'); arch(c, 0, w, 2, -66, -102, 'shoe'); c.clip('evenodd');
          for (let j = 0; j < 25; j++) { const a0 = Math.PI * (j - 2) / 21, a1 = Math.PI * (j - 1) / 21; c.fillStyle = j % 2 ? MARBLE : '#c9765a'; c.beginPath(); c.moveTo(0, -66); c.lineTo(-Math.cos(a0) * 80, -66 - Math.sin(a0) * 80); c.lineTo(-Math.cos(a1) * 80, -66 - Math.sin(a1) * 80); c.fill(); }
          c.restore(); c.save(); c.beginPath(); hole(c); c.clip('evenodd'); c.strokeStyle = 'rgba(110,74,36,.6)'; c.lineWidth = 0.6; c.beginPath(); arch(c, 0, w + 7, 4, -66, -110, 'shoe'); c.stroke(); c.restore();
        });
        if (back) return;
        box(-p0, -121, p0, -117, MARBLE, 21); inlay(-p0, -127, p0, -121, 20.6, 6);
        two(d => ink(c => { c.fillStyle = BLUE; c.beginPath(); c.arc(d * 31, -106, 6, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(d * 31, -106, 5.2, 0, 7); c.clip(); starTiles(c, d * 31 - 5.2, -111.2, d * 31 + 5.2, -100.8, 10.4, ['#f4ead2', BLUE, '#c9983a', TEAL]); c.restore(); }));
      };
      K.on('mb', [-p0 - 2, ph, p0 + 2, 0], { z: m1, shade: 0.8 }); face(true); yield; two(d => { const L = Y.inner('jm' + d, d, w * 0.9, m0, m1, -84, 0); wall(0, -84, L, 0, 18, 22 + d, 7); inlay(4, -22, L - 4, -2, 18.6, 7.4); for (const q of [L * 0.3, L * 0.7]) fill(c => arch(c, q, 6.4, -28, -52, -62, 'shoe'), W2, 13); });
      K.on('mf', [-p0 - 2, ph - 18, p0 + 2, 0], { z: m0 }); face(false); if (st < 4) { band(-p0, p0, ph - 7, 7, 26); merlons(-p0, p0, ph - 7, 8, 7, 23); } yield;
    }
    if (st >= 3) two(d => {
      const l = 27; K.on('lf' + d, [0, -100, l, 0], { a: d > 0 ? [14, -32] : [-25, -4], b: d > 0 ? [25, -4] : [-14, -32], turn: -d * 1.1, shade: 0.8 });
      const P = c => { if (d > 0) { c.moveTo(l, 0); c.lineTo(l, -78); c.quadraticCurveTo(l * 0.8, -92, 0, -99); c.lineTo(0, 0); } else { c.moveTo(0, 0); c.lineTo(0, -78); c.quadraticCurveTo(l * 0.2, -92, l, -99); c.lineTo(l, 0); } c.closePath(); };
      fill(P, DR[1], 14); K.within(P); for (let i = 0; i < 4; i++) box(i * l / 4 + 0.4, -100, (i + 1) * l / 4 - 0.4, 0, DR[0], 15.5);
      for (const v of [-10, -40, -70]) { box(0, v - 2.4, l, v, '#5a4632', 18); ink(c => { c.fillStyle = '#e0b152'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc((i + 0.5) * l / 7, v - 1.2, 0.8, 0, 7); c.fill(); } }); }
      for (const v of [-25, -55]) ink(c => { c.strokeStyle = '#e0b152'; c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.2832, r = i % 2 ? 5.4 : 8; c.lineTo(l / 2 + Math.cos(a) * r, v + Math.sin(a) * r); } c.stroke(); }); K.open();
    });
    if (st >= 4) {
      const rt = -168, rx = 52, rz0 = 10, rz1 = -54, trim = (a, b) => { band(a, b, ph - 8, 8, 27); corbels(a, b, rt + 3, 4, 21); band(a, b, rt - 4, 7, 25); };
      two(d => { const L = Y.side('us' + d, d, rx, rz0, rz1, rt - 5, ph + 2); wall(0, rt, L, ph, 19, 71 + d, 6); for (const q of [L * 0.27, L * 0.73]) opening(q, 6, ph - 12, -152, -160, 21, 'shoe', 'screen', 1); trim(0, L); });
      K.on('uf', [-rx - 3, rt - 5, rx + 3, ph + 2], { z: rz0 }); wall(-rx, rt, rx, ph, 19, 81, 6); for (let i = -2; i <= 2; i++) opening(i * 19.6, 6.8, ph - 12, -152, -161, 21, 'shoe', i % 2 ? 'glass' : 'screen', 1); for (let i = -2; i < 2; i++) Y.column(i * 19.6 + 9.8, ph - 9, -156, 2.4, 22); trim(-rx - 1, rx + 1); yield;
    }
    if (st >= 5) {
      Y.roof('ri', -60, 60, 20, -64, -172, -24, 24, -20, -24, -198, 41); yield; two(d => { const a = d < 0 ? -p1 - 7 : p0 + 12, b = d < 0 ? -p0 - 12 : p1 + 7, m = d * 72; Y.roof('rp' + d + '_', a, b, z0 + 8, z1 - 8, ph - 7, m - 3, m + 3, -14, -26, ph - 32, 51 + d); });
      K.on('lns', [-76, -112, 76, -60], { z: z0 + 1 }); for (const m of [-65, 65]) Y.hanging(m, -90, 4, 2.8, 18, 1.2); K.on('lmg', [-12, -106, 12, -60], { z: -18 }); Y.hanging(0, -104, 12, 4.4, 18, 1.5);
      Y.tub('pt-1', -100, 0, 40, 'round', 1.15, 3); Y.tub('pt1', 100, 0, 40, 'round', 1.15, 7);
    }
  },
  build(t) {
    const { put, has, sides, c, cx, b, e, poly, flat } = t, { p0, p1, z0, z1, m0, m1, w } = GT, pier = d => [[d * p0, z0], [d * p1, z0], [d * p1, z1], [d * p0, z1]];
    if (has(2)) shade(t, [[-p1 - 5, z0 + 5], [p1 + 5, z0 + 5], [p1 + 5, z1], [-p1 - 5, z1]], 0, 0.2);
    if (has(2)) { poly(c, [[-w, FRONT], [w, FRONT], [w, m1 - 8], [-w, m1 - 8]], 0, cx); c.fillStyle = css3(flat([206, 190, 160], b, e, 0.5)); c.fill(); shade(t, [[-w, m0], [w, m0], [w, m1], [-w, m1]], 0, 0.36); put('mb'); for (const d of sides) put('jm' + d); for (const d of sides) put('lf' + d); put('lmg'); }
    for (const d of sides) put('ps' + d); if (!has(5)) for (const d of sides) t.roof(c, b, e, cx, pier(d), -127, [Math.min(d * p0, d * p1), Math.max(d * p0, d * p1), z1], 6);
    if (has(2)) { if (!has(4)) t.roof(c, b, e, cx, [[-p0, m0], [p0, m0], [p0, m1], [-p0, m1]], -127, [-p0, p0, m1], 6); put('mf'); }
    for (const d of sides) put('pi' + d);
    for (const d of sides) { put('pf' + d); if (has(5)) { const n = 'rp' + d + '_'; put(n + -d); put(n + d); put(n + 'f'); } }
    if (has(4)) { for (const d of sides) put('us' + d); if (!has(5)) t.roof(c, b, e, cx, [[-52, 10], [52, 10], [52, -54], [-52, -54]], -168, [-52, 52, -54], 4); put('uf'); if (has(5)) { for (const d of sides) put('ri' + d); put('rif'); t.domes('ri'); } }
    put('lns'); put('pt-1'); put('pt1');
  },
};

// ---------- the orangery ----------
const OR = { x: 102, z0: 8, z1: -88, porch: 24, zp: 24 }, IRON = '#f7f5ea', GLASSY = 'rgba(182,216,222,.3)';
const orangery = {
  STAGES: 6, high: [22, 130, 130, 154, 154, 154], METAL: [{ on: 'rdg', at: 4, kind: 'finial', x: 0, y: -136, w: 5, h: 17, z: -40 }], spill: [[0, 2, 120, 0.24]],
  *raise(K, st, look) {
    const Y = yard(K, look), { wall, box, band, inlay, ink, fill, glow, DR } = Y, { x, z0, z1, porch, zp } = OR, ev = -82, N = 10, dx = 2 * x / N, glassy = st >= 3;
    const low = (a, b, s) => { wall(a, -20, b, 0, 18, s, 6.6); inlay(a + 1, -15.6, b - 1, -5, 18.8, 8.6, ['#f4ead2', TEAL, '#c9983a', GOLD]); band(a, b, -22, 3.4, 22); box(a, -2.4, b, 0, MARBLE2, 20); };
    // a light of the frame: glass (when it is in), its bars, a round top
    const light = (a, b, y0, y1, al) => {
      const m = (a + b) / 2, w = (b - a) / 2 - 1.1, P = c => arch(c, m, w, y0, y1 + 13, y1 + 2, 'point');
      if (glassy) { fill(c => c.rect(a, y1, b - a, y0 - y1), al || GLASSY, 12); ink(c => { c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.moveTo(a + 2, y0 - 10); c.lineTo(b - 5, y1 + 8); c.lineTo(b - 2, y1 + 8); c.lineTo(a + 2, y0 - 4); c.fill(); }, P); if (st >= 6) glow(c => { const g = c.createLinearGradient(0, y1, 0, y0); g.addColorStop(0, 'rgba(255,190,110,.34)'); g.addColorStop(1, 'rgba(255,206,130,.2)'); c.fillStyle = g; c.fillRect(a, y1, b - a, y0 - y1); }, P); }
      fill(c => { c.rect(a, y1, b - a, y0 - y1); arch(c, m, w, y0 - 1, y1 + 13, y1 + 2, 'point'); }, IRON, 19, null, 'evenodd'); for (const v of [y0 - (y0 - y1) * 0.3, y0 - (y0 - y1) * 0.6]) box(a, v, b, v + 1, IRON, 18); box(m - 0.45, y1 + 4, m + 0.45, y0, IRON, 18);
    };
    K.on('lwF', [-x - 2, -24, x + 2, 1], { z: z0 }); low(-x, x, 3); two(d => { const w = Y.side('lwS' + d, d, x, z0, z1, -24, 1); low(0, w, 5 + d); }); K.on('lwB', [-x - 2, -24, x + 2, 1], { z: z1, shade: 0.7 }); low(-x, x, 9); yield;
    if (st >= 2) {
      const post = m => { box(m - 1.7, ev, m + 1.7, -20, IRON, 22); box(m - 2.6, ev, m + 2.6, ev + 2.4, IRON, 24); box(m - 2.6, -22.6, m + 2.6, -20, IRON, 24); }, rim = (a, b) => { box(a, ev - 4, b, ev, IRON, 25, [0, 0.3]); box(a, ev - 4.6, b, ev - 3.6, '#d9c89a', 27); };
      K.on('bak', [-x - 3, ev - 6, x + 3, -19], { z: z1, shade: 0.8 }); for (let i = 0; i < N; i++) light(-x + dx * i, -x + dx * (i + 1), -21, ev, 'rgba(170,206,204,.22)'); rim(-x - 2, x + 2); yield;
      two(d => {
        const w = z0 - z1, n = 5, f = w / n; Y.side('end' + d, d, x, z0, z1, -128, -19); for (let i = 0; i < n; i++) light(f * i, f * (i + 1), -21, ev); for (let i = 0; i <= n; i++) post(f * i);
        const Q = c => { c.moveTo(0, ev); c.bezierCurveTo(w * 0.03, -106, w * 0.2, -122, w * 0.5, -124); c.bezierCurveTo(w * 0.8, -122, w * 0.97, -106, w, ev); c.closePath(); }; if (glassy) fill(Q, GLASSY, 12);
        ink(c => { c.strokeStyle = IRON; c.lineWidth = 1.3; c.beginPath(); for (let i = 1; i < 8; i++) { c.moveTo(w / 2, ev); const a = Math.PI * i / 8; c.lineTo(w / 2 - Math.cos(a) * 60, ev - Math.sin(a) * 46); } c.stroke(); c.beginPath(); c.ellipse(w / 2, ev, 22, 20, 0, Math.PI, 0); c.stroke(); }, Q); rim(0, w);
        fill(c => { Q(c); c.moveTo(3, ev); c.bezierCurveTo(w * 0.03 + 3, -103.6, w * 0.2 + 1.4, -119, w * 0.5, -121); c.bezierCurveTo(w * 0.8 - 1.4, -119, w * 0.97 - 3, -103.6, w - 3, ev); c.closePath(); }, IRON, 22, null, 'evenodd');
      }); yield;
      K.on('frt', [-x - 3, ev - 6, x + 3, -19], { z: z0 }); for (let i = 0; i < N; i++) if (i !== 4 && i !== 5) light(-x + dx * i, -x + dx * (i + 1), -21, ev); for (let i = 0; i <= N; i++) post(-x + dx * i); rim(-x - 2, x + 2); yield;
      two(d => { const w = Y.side('pos' + d, d, porch, zp, z0, -100, 1); box(0, -20, w, 0, MARBLE2, 18); light(0, w, -20, -84); box(0, -88, w, -84, IRON, 23); });
      K.on('por', [-porch - 4, -122, porch + 4, 1], { z: zp }); const gable = c => { c.moveTo(-porch - 2, -84); c.bezierCurveTo(-porch, -100, -10, -106, 0, -118); c.bezierCurveTo(10, -106, porch, -100, porch + 2, -84); c.closePath(); };
      if (glassy) { fill(gable, GLASSY, 12); fill(c => c.rect(-porch, -84, 2 * porch, 84), GLASSY, 12); }
      ink(c => { c.strokeStyle = IRON; c.lineWidth = 1.2; c.beginPath(); for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8; c.moveTo(0, -84); c.lineTo(-Math.cos(a) * 34, -84 - Math.sin(a) * 34); } c.stroke(); c.beginPath(); c.arc(0, -84, 12, Math.PI, 0); c.stroke(); }, gable);
      fill(c => { gable(c); c.moveTo(-porch + 1.6, -84); c.bezierCurveTo(-porch + 2, -97, -9, -103, 0, -113.6); c.bezierCurveTo(9, -103, porch - 2, -97, porch - 1.6, -84); c.closePath(); }, IRON, 22, null, 'evenodd');
      for (const m of [-18, 18]) light(m - 5, m + 5, -20, -83); for (const m of [-porch + 1.4, -12.4, 12.4, porch - 1.4]) box(m - 1.6, -86, m + 1.6, 0, IRON, 22); box(-porch - 2, -87, porch + 2, -83, IRON, 25); box(-porch, -20, -13, 0, MARBLE2, 19); box(13, -20, porch, 0, MARBLE2, 19);
      two(d => { const a = d < 0 ? -11.4 : 0.4, b = d < 0 ? -0.4 : 11.4; box(a, -80, b, 0, DR[0], 17); box(a + 1.8, -76, b - 1.8, -30, glassy ? '#7fa9b2' : '#3c3a36', 14); if (st >= 6) glow(c => { c.fillStyle = 'rgba(255,198,116,.8)'; c.fillRect(a + 1.8, -76, b - a - 3.6, 46); }); box(a + 1.8, -54, b - 1.8, -52.8, DR[0], 17); box(a + 2, -26, b - 2, -4, DR[1], 15); box(d * 1.8 - 0.5, -38, d * 1.8 + 0.5, -33, GOLD, 20); }); yield;
    }
    if (st >= 4) {
      const pane = (name, y0, za, y1, zb, s) => {
        K.on(name, [-x - 3, y1 - 1, x + 3, y0 + 1], { slope: { y0, z0: za, y1, z1: zb } }); fill(c => c.rect(-x - 1, y1, 2 * x + 2, y0 - y1), 'rgba(196,226,230,.36)', 12, [0, 0.6]); ink(c => { c.fillStyle = 'rgba(255,255,255,.3)'; for (let i = 0; i < 5; i++) { const m = -x + 18 + i * 42 + s * 9; c.beginPath(); c.moveTo(m, y0); c.lineTo(m + 12, y1); c.lineTo(m + 20, y1); c.lineTo(m + 8, y0); c.fill(); } });
        for (let i = 0; i <= N; i++) { const m = -x + dx * i; box(m - 0.9, y1, m + 0.9, y0, IRON, 18, [0, 0.5]); if (i < N) box(m + dx / 2 - 0.35, y1, m + dx / 2 + 0.35, y0, IRON, 16, [0, 0.5]); } box(-x - 2, y1 - 0.4, x + 2, y1 + 1, IRON, 18, [0, 0.7]);
      };
      pane('ra', -86, 8, -108, -2, 0); pane('rb', -108, -2, -119, -18, 1); pane('rc', -119, -18, -124, -40, 2); yield;
      K.on('rdg', [-x - 3, -137, x + 3, -121], { z: -40 }); box(-x - 1, -125.6, x + 1, -122.4, IRON, 18); for (let i = 0, n = 42; i < n; i++) { const m = -x + 2 * x * (i + 0.5) / n, h = 5 + (i % 2) * 2.4; fill(c => { c.moveTo(m - 1.6, -125); c.quadraticCurveTo(m - 1.8, -125 - h * 0.6, m, -125 - h); c.quadraticCurveTo(m + 1.8, -125 - h * 0.6, m + 1.6, -125); c.closePath(); }, IRON, 16); } box(-3, -136, 3, -125, IRON, 18); yield;
    }
    if (st >= 5) { [-80, -48, 48, 80].forEach((m, i) => Y.tub('tr' + i, m, -2, -22 - (i % 2) * 22, 'orange', 1.5, 3 + i * 5)); Y.tub('tr4', 0, -2, -52, 'orange', 1.6, 31); Y.tub('pt-1', -38, 0, 36, 'orange', 0.95, 12); Y.tub('pt1', 38, 0, 36, 'orange', 0.95, 17); yield; }
    if (st >= 6) { K.on('lmp', [-80, -120, 80, -60], { z: -40 }); for (const [m, l, r] of [[-62, 22, 3.6], [0, 16, 4.2], [62, 22, 3.6]]) Y.hanging(m, -118, l, r, 18, 1.4); }
  },
  build(t) {
    const { put, has, sides } = t, { x, z0, z1 } = OR; shade(t, [[-x - 6, z0 + 8], [x + 6, z0 + 8], [x + 6, z1], [-x - 6, z1]], 0, 0.2); floor(t, x - 1, z0, z1, -1, [196, 172, 138]); put('lwB'); put('bak');
    for (const i of [4, 1, 3, 0, 2]) put('tr' + i); put('lmp'); for (const d of sides) { put('lwS' + d); put('end' + d); }
    if (has(4)) { put('rc'); put('rdg'); t.domes('rdg'); put('rb'); put('ra'); } put('lwF'); put('frt'); for (const d of sides) put('pos' + d); put('por'); put('pt-1'); put('pt1');
  },
};

// ---------- the water wheel ----------
const WL = { t0: 60, t1: 108, z0: 8, z1: -42, aq: -30 };
const wheel = {
  STAGES: 5, high: [16, 206, 206, 206, 206], METAL: [{ on: 'top', at: 2, kind: 'finial', x: 84, y: -186, w: 6, h: 21, z: -17 }], spill: [[84, 0, 60, 0.3]],
  *raise(K, st, look) {
    const Y = yard(K, look), { wall, box, band, corbels, inlay, opening, fill, W2 } = Y, { t0, t1, z0, z1, aq } = WL, right = Math.PI / 2, rim = (a, b) => { wall(a, -10, b, 1, 18, 33, 5.5); inlay(a + 2, -7.6, b - 2, -1.8, 18.6, 5.8); box(a - 1, -12, b + 1, -9, MARBLE, 22, [0, 0.6]); }, back = () => { box(0, -12, 52, 0, W2, 16); };
    K.on('rmF', [-108, -13, 54, 1], { z: 32 }); rim(-106, 52); K.on('rmB', [-108, -13, 54, 1], { z: -20, shade: 0.8 }); box(-106, -11, 52, 0, W2, 16); box(-107, -12, 53, -9.6, MARBLE, 20);
    K.on('rmL', [0, -13, 52, 1], { a: [-106, -20], b: [-106, 32], turn: -right }); rim(0, 52); K.on('rmR', [0, -13, 52, 1], { a: [52, 32], b: [52, -20], turn: right }); rim(0, 52); K.on('rmI', [0, -13, 52, 1], { a: [52, -20], b: [52, 32], turn: -right, shade: 0.7 }); back(); K.on('rmJ', [0, -13, 52, 1], { a: [-106, 32], b: [-106, -20], turn: right, shade: 0.7 }); back(); yield;
    if (st >= 2) {
      const top = -138, E = [-104, -50, 4, 58], bays = (z, seed) => { Y.arcade(E, 0, -88, [-118], top + 8, z, 'shoe', { pier: 6, seed }); band(-110, 64, top + 1, 7, z + 5); box(-110, top - 3, 64, top + 2, MARBLE, z + 3, [0, 0.4]); };      // the high arcade that carries the channel to the tower
      K.on('aqB', [-112, top - 5, 66, 0], { z: aq - 18, shade: 0.7 }); bays(16, 17); yield; K.on('aqF', [-112, top - 5, 66, 0], { z: aq }); bays(18, 7); K.on('aqE', [0, top - 5, 18, 0], { a: [-110, aq - 18], b: [-110, aq], turn: -right }); wall(0, top, 18, 0, 18, 4, 5.4); band(0, 18, top + 1, 7, 22);
      [-104, -50, 4].forEach((m, i) => { K.on('pr' + i, [0, -100, 18, 0], { a: [m + 6, aq], b: [m + 6, aq - 18], turn: right, shade: 0.75 }); wall(0, -100, 18, 0, 18, 6 + i, 5.4); }); [-50, 4, 58].forEach((m, i) => { K.on('pl' + i, [0, -100, 18, 0], { a: [m - 6, aq - 18], b: [m - 6, aq], turn: -right, shade: 0.75 }); wall(0, -100, 18, 0, 18, 9 + i, 5.4); }); yield;
      const tt = -152, face = (a, b, n) => { const m = (a + b) / 2; wall(a, tt, b, 0, 19, 20 + n, 7); box(a, -8, b, 0, MARBLE2, 22); for (const q of [a + 1.8, b - 1.8]) box(q - 1.8, tt, q + 1.8, 0, MARBLE, 21); inlay(a + 3.6, -108, b - 3.6, -99, 20, 8); band(a, b, -98, 4, 23); band(a, b, -113, 4, 23); for (const q of [m - 9, m + 9]) opening(q, 6, -117, -133, -143, 21, 'shoe', 'screen', 1); corbels(a, b, tt, 4.4, 21); band(a - 1, b + 1, tt - 6, 6.4, 25); };
      two(d => { const w = z0 - z1; K.on('ts' + d, [0, tt - 8, w, 1], d > 0 ? { a: [t1, z0], b: [t1, z1], turn: right, shade: 0.92 } : { a: [t0, z1], b: [t0, z0], turn: -right, shade: 0.92 }); face(0, w, 3 + d); });
      K.on('tf', [t0 - 3, tt - 8, t1 + 3, 1], { z: z0 }); face(t0, t1, 1); fill(c => arch(c, 84, 16, -12, -58, -84, 'shoe'), MARBLE, 22); fill(c => arch(c, 84, 12.6, -12, -58, -79, 'shoe'), W2, 13); K.within(c => arch(c, 84, 12.6, -12, -58, -79, 'shoe')); inlay(71, -80, 97, -12, 14, 8.6); K.open(); fill(c => c.arc(84, -54, 5.4, 0, 7), MARBLE, 20); fill(c => c.arc(84, -54, 2.4, 0, 7), '#4a3a30', 14); yield;
      K.on('bwl', [66, -17, 102, 1], { z: 30 }); K.round(c => { c.moveTo(67, -15); c.quadraticCurveTo(69, -3, 78, 0); c.lineTo(90, 0); c.quadraticCurveTo(99, -3, 101, -15); c.closePath(); }, MARBLE, 67, 101, 14, 8); K.drum(66, -16.4, 102, -13.6, MARBLE2, 14, 11);
      Y.roof('rt', t0 - 8, t1 + 8, z0 + 8, z1 - 8, tt - 6, 81, 87, -14, -20, tt - 32, 61); K.on('top', [79, tt - 36, 89, tt - 28], { z: -17 }); K.drum(80.6, tt - 35, 87.4, tt - 30, GOLD, 16, 4); K.on('lns', [58, -100, 110, -60], { z: z0 + 2 }); for (const m of [65.5, 102.5]) Y.hanging(m, -92, 3, 2.4, 18, 1); yield;
    }
    Y.tub('pt-1', -114, 0, 38, 'rose', 1, 3); if (st >= 2) Y.tub('pt1', 116, 0, 36, 'rose', 1.05, 9);
  },
  build(t) {
    const { put, has, c, cx, b, e, poly, flat } = t, { t0, t1, z1, aq } = WL, pool = [[-106, 32], [52, 32], [52, -20], [-106, -20]]; shade(t, [[-110, 38], [has(2) ? t1 + 4 : 56, 38], [has(2) ? t1 + 4 : 56, z1], [-110, z1]], 0, 0.2);
    if (has(2)) {
      put('aqB'); for (const i of [0, 1, 2]) { put('pr' + i); put('pl' + i); } put('aqE'); poly(c, [[-110, aq], [60, aq], [60, aq - 18], [-110, aq - 18]], -140, cx); c.fillStyle = css3(flat(has(5) ? [96, 168, 196] : [120, 104, 80], b, e, 0.5)); c.fill(); put('aqF');
      put('ts-1'); put('ts1'); put('tf'); put('rt-1'); put('rt1'); put('rtf'); put('top'); t.domes('top'); put('lns');
    }
    put('rmB'); poly(c, pool, -1, cx); c.fillStyle = css3(flat([128, 108, 78], b, e, 0.4)); c.fill(); put('rmI'); put('rmJ');
    if (has(5)) { poly(c, pool, -8, cx); const q = see(0, -8, -20, cx), w = see(0, -8, 32, cx), g = c.createLinearGradient(0, q[1], 0, w[1]); g.addColorStop(0, css3(flat([62, 126, 150], b, e, 0.3))); g.addColorStop(1, css3(flat([134, 200, 214], b, e, 0.5))); c.fillStyle = g; c.fill(); }
    put('rmL'); put('rmR'); put('rmF'); put('bwl'); put('pt-1'); put('pt1');
  },
  live: wheelLive,
};

export const SOLIDS = { pavilion, library, gate, orangery, wheel };
const WIDE = { pavilion: 112, library: 106, gate: 118, orangery: 112, wheel: 134 };
for (const id of Object.keys(SOLIDS)) {
  const S = SOLIDS[id], w = WIDE[id], tall = Math.max(...S.high); S.id = id; S.tall = tall; S.wide = w; S.BOX = { x0: -w, x1: w, y0: -tall - 12, y1: 22 };
  S.areaOf = st => { const h = S.high[Math.max(1, Math.min(S.STAGES, st)) - 1]; return [-w, -h - 8, w, 16]; };
}

// ---------- the plain way: small pictures (menus, the lake's islands) and the outline for its shadow ----------
const OUT = {                                                              // [x0, y0, x1, y1, the part it comes with]
  pavilion: [[-96, -12, 96, 2, 1], [-90, -142, 90, -128, 2], [-88, -130, -78, -10, 2], [78, -130, 88, -10, 2], [-36, -130, -28, -10, 2], [28, -130, 36, -10, 2], [-84, -30, 84, -10, 4]],
  library: [[-82, -10, 82, 2, 1], [-74, -146, 74, 0, 2], [-31, -172, 31, 0, 2], [-20, -206, 20, -150, 5]], gate: [[-92, -134, -38, 0, 1], [38, -134, 92, 0, 1], [-42, -134, 42, -104, 2], [-54, -174, 54, -126, 4]],
  orangery: [[-104, -22, 104, 0, 1], [-104, -110, 104, 0, 3], [-94, -124, 94, -100, 4]], wheel: [[-106, -12, 52, 2, 1], [58, -160, 110, 0, 2], [-110, -142, 60, -120, 2], [-110, -130, -98, 0, 2]],
};
const CAPS = { pavilion: [[-98, 98, -138, 0, -216, 3]], library: [[-80, 80, -144, 0, -180, 5]], gate: [[-60, 60, -172, 0, -200, 5], [-94, -50, -132, -72, -160, 5], [50, 94, -132, 72, -160, 5]], wheel: [[52, 116, -156, 84, -188, 2]] };
const plain = new Map(); onForget(() => plain.clear());
export function drawBuild(ctx, id, o) {
  o = o || {}; const S = SOLIDS[id]; if (!S) return { h: 0 }; const st = clamp(Math.floor((o.stage == null ? S.STAGES : +o.stage) + 1e-6), 0, S.STAGES); if (st < 1) return { h: 0 };
  if (o.shape) {
    ctx.fillStyle = '#806a4c'; ctx.beginPath(); for (const [x0, y0, x1, y1, at] of OUT[id]) if (st >= at) ctx.rect(x0, y0, x1 - x0, y1 - y0);
    for (const [a, b, yb, m, yt, at] of CAPS[id] || []) if (st >= at) { ctx.moveTo(a, yb); ctx.lineTo(m - 4, yt); ctx.lineTo(m + 4, yt); ctx.lineTo(b, yb); ctx.closePath(); } ctx.fill();
    if (id === 'wheel' && st >= 3) { ctx.strokeStyle = '#806a4c'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(-24, -80, 64, 0, 7); ctx.stroke(); } return { h: S.tall };
  }
  const m = ctx.getTransform ? ctx.getTransform() : { a: 1, b: 0 }, look = o.look || {}, res = clamp(Math.round(Math.hypot(m.a, m.b) * (m.a < 1 ? 1.5 : 1) * 10) / 10, 0.6, 2.4), key = id + res, B = S.BOX;
  let p = plain.get(key); if (!p) { if (plain.size > 3) plain.clear(); p = createPalace(null, S); plain.set(key, p); }
  const lk = { wall: look.wall || 'sand', roof: look.roof || 'terracotta', door: look.door || 'walnut', lamp: look.lamp || 'amber', rose: look.rose || 'mixed', dome: look.dome || 'gold' }, cv = document.createElement('canvas'); cv.width = Math.ceil((B.x1 - B.x0) * res); cv.height = Math.ceil((B.y1 - B.y0) * res);
  p.paint(cv.getContext('2d'), null, -B.x0 * res, -B.y0 * res, res, { stage: st, t: o.t || 0, look: lk, env: o.env, flow: o.flow, res, ms: 1e7, eye: o.eye || 0 }); ctx.drawImage(cv, B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0);
  return { h: S.tall };
}
