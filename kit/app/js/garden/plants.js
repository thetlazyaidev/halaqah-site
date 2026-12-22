// The garden's plants, painted in code: eight kinds of tree, the halaqah rose, and the small
// flowers of the lawn. GARDEN-HANDOFF.md, section 3.3, says what every function here must do.
//
// How a plant is made. The first time a kind is asked for with a seed, its whole grown shape is
// worked out once: every limb, twig, leaf, flower and fruit gets a place and a number that never
// change. Drawing it at some growth g only asks each part "how far along are you by now?", so a
// plant grows smoothly, never reshuffles, and the same input always gives the same picture.
// Light comes from the upper left. Colours are daylight colours: the scene lays the hour over them.
// Nothing here uses ctx.filter or shadowBlur (slow or missing on phones).

// ---------- numbers ----------
import * as Fine from './fine.js';
// Set while a plant is painted to be kept as a picture (o.fine): every leaf, petal and fibre by itself (fine.js).
let FINE = false;
export const finely = (on, fn) => { const was = FINE; FINE = !!on; try { return fn(); } finally { FINE = was; } };
export const isFine = () => FINE;
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
// rises a tenth past 1 and settles back: for things that pop open
export const back = t => { t = clamp(t) - 1; return 1 + 2.70158 * t * t * t + 1.70158 * t * t; };
// a stream of numbers from 0 to 1 that is always the same for the same seed
export function rng(seed) {
  let a = seed | 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const num = (v, d) => (typeof v === 'number' && v === v ? v : d);
export const seedOf = o => Math.round(num(o && o.seed, 0) * 977) | 0;

// ---------- colours ----------
export const rgb = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
export const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const css = (c, a) => (a === undefined || a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a <= 0 ? 0 : Math.round(a * 1000) / 1000})`);

// ---------- shapes ----------
// Shapes that are filled together in one go must all turn the same way (clockwise on the
// screen), or the places where they overlap would come out as holes. Every helper here does.
const AWAY = [0.5547, 0.8321];                       // the direction away from the light
export function dot(p, x, y, r) { p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); }
export function oval(p, x, y, rx, ry, rot) { p.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); p.ellipse(x, y, rx, ry, rot, 0, TAU); }
// a pointed leaf from (x, y) along the direction (c, s)
export function lens(p, x, y, c, s, len, wid) {
  const tx = x + c * len, ty = y + s * len, mx = x + c * len * 0.46, my = y + s * len * 0.46, ox = -s * wid, oy = c * wid;
  p.moveTo(x, y); p.quadraticCurveTo(mx - ox, my - oy, tx, ty); p.quadraticCurveTo(mx + ox, my + oy, x, y);
}
// the outline of a lobed leaf (fig, vine), one unit long from its stalk at (0, 0) to its tip at (1, 0)
function lobedOutline(n, lobes, depth, power, teeth) {
  const pts = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI + (i + 0.5) / n * TAU;
    let r = (1 - depth) + depth * Math.pow(Math.abs(Math.cos(a * lobes / 2)), power);
    r *= 0.8 + 0.2 * Math.cos(a);
    if (teeth) r *= 1 + teeth * Math.cos(a * lobes * 3);
    pts[i * 2] = 0.42 + Math.cos(a) * r * 0.58; pts[i * 2 + 1] = Math.sin(a) * r * 0.58;
  }
  return pts;
}
const FIG_LEAF = lobedOutline(40, 5, 0.62, 0.7, 0);
export const VINE_LEAF = lobedOutline(40, 5, 0.42, 0.85, 0.05);
const VEINS = [0, 1.2566, -1.2566, 2.5133, -2.5133].map(a => [0.42 + Math.cos(a) * (0.8 + 0.2 * Math.cos(a)) * 0.46, Math.sin(a) * (0.8 + 0.2 * Math.cos(a)) * 0.46]);
// adds one lobed leaf to the path p, and its veins to the path v; q squeezes it sideways (a leaf seen at a slant)
export function lobed(p, v, outline, x, y, c, s, size, q) {
  for (let i = 0; i < outline.length; i += 2) {
    const ux = outline[i] * size, uy = outline[i + 1] * size * q, px = x + ux * c - uy * s, py = y + ux * s + uy * c;
    if (i) p.lineTo(px, py); else p.moveTo(px, py);
  }
  p.closePath();
  if (!v) return;
  const bx = x + 0.3 * size * c, by = y + 0.3 * size * s;
  v.moveTo(x, y);
  for (const [ux, uy] of VEINS) { v.lineTo(bx, by); v.lineTo(x + ux * size * c - uy * size * q * s, y + ux * size * s + uy * size * q * c); v.moveTo(bx, by); }
}

// A limb that tapers: its middle line and its half width are put in these lists, then bands of
// it (the whole width, or only its shadow side) are added to a path.
const SN = 48, SX = new Float64Array(SN), SY = new Float64Array(SN), SW = new Float64Array(SN), NX = new Float64Array(SN), NY = new Float64Array(SN);
function setNormals(n) {
  for (let i = 0; i <= n; i++) {
    const a = i ? i - 1 : 0, b = i < n ? i + 1 : n, tx = SX[b] - SX[a], ty = SY[b] - SY[a], l = Math.hypot(tx, ty) || 1;
    NX[i] = -ty / l; NY[i] = tx / l;
  }
}
export function limbPts(x0, y0, cx, cy, x1, y1, w0, w1, n) {
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t;
    SX[i] = a * x0 + b * cx + c * x1; SY[i] = a * y0 + b * cy + c * y1; SW[i] = (w0 + (w1 - w0) * t) * 0.5;
  }
  setNormals(n);
}
// f0 < f1, each from -1 (one edge) to 1 (the other edge)
export function band(p, i0, i1, f0, f1) {
  p.moveTo(SX[i0] + NX[i0] * SW[i0] * f0, SY[i0] + NY[i0] * SW[i0] * f0);
  for (let i = i0 + 1; i <= i1; i++) p.lineTo(SX[i] + NX[i] * SW[i] * f0, SY[i] + NY[i] * SW[i] * f0);
  for (let i = i1; i >= i0; i--) p.lineTo(SX[i] + NX[i] * SW[i] * f1, SY[i] + NY[i] * SW[i] * f1);
  p.closePath();
}
// the band on the side turned away from the light
export function shadeBand(p, n, from) { const k = n >> 1; if (NX[k] * AWAY[0] + NY[k] * AWAY[1] >= 0) band(p, 0, n, from, 1); else band(p, 0, n, -1, -from); }
// a whole tapering limb, filled, with a shaded side
export function limb(ctx, x0, y0, cx, cy, x1, y1, w0, w1, base, dark, n = 8) {
  limbPts(x0, y0, cx, cy, x1, y1, w0, w1, n);
  ctx.beginPath(); band(ctx, 0, n, -1, 1); dot(ctx, x0, y0, w0 * 0.5); ctx.fillStyle = base; ctx.fill();
  if (dark) { ctx.beginPath(); shadeBand(ctx, n, 0.1); ctx.fillStyle = dark; ctx.fill(); }
}

// the soft shadow where a thing meets the ground
export function groundShadow(ctx, x, y, rx, ry, a) {
  if (rx < 0.5 || a <= 0.004) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(22,42,36,${a})`); g.addColorStop(0.55, `rgba(22,42,36,${a * 0.6})`); g.addColorStop(1, 'rgba(22,42,36,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
}
// a round fruit with a dark side and a small shine
export function ball(ctx, x, y, r, base, dark, shine) {
  if (FINE) { const c = typeof base === 'string' ? (base[0] === '#' ? rgb(base.slice(1)) : base.match(/[\d.]+/g).map(Number)) : base; Fine.ball(ctx, x, y, r, c); return; }
  ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = base; ctx.beginPath(); ctx.arc(x - r * 0.13, y - r * 0.13, r * 0.82, 0, TAU); ctx.fill();
  if (shine) { ctx.fillStyle = shine; ctx.beginPath(); ctx.ellipse(x - r * 0.36, y - r * 0.4, r * 0.24, r * 0.15, -0.7, 0, TAU); ctx.fill(); }
}
// a few blades of grass where a stem meets the ground
function tuft(ctx, x, w, R, k) {
  if (k <= 0.02) return;
  if (FINE) { for (let i = 0; i < 15; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 1.5, b = R(); Fine.leaf(ctx, x + (R() - 0.5) * w * 2.8, 1.4, Math.cos(a), Math.sin(a), (3.4 + R() * 6) * k, 0.75, mix([64, 122, 58], [142, 186, 92], b), (R() - 0.5) * 0.5, 0); } return; }
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const bx = x + (R() - 0.5) * w * 2, a = -Math.PI / 2 + (R() - 0.5) * 1.1, len = (4 + R() * 5) * k;
      lens(ctx, bx, 1.2, Math.cos(a), Math.sin(a), len, 1.3);
    }
    ctx.fillStyle = pass ? '#7fbb5c' : '#4f9349'; ctx.fill();
  }
}

// ---------- the seed-leaf sprout every plant begins as ----------
const SHOOT = rgb('6cb552'), SHOOT_D = rgb('4a9447'), SHOOT_L = rgb('a3d977');
// two seed leaves at (x, y): closed like hands at first, opening by g about 0.12, gone by about 0.34
function seedLeaves(ctx, x, y, g, blade) {
  const size = smooth(g / 0.1) * (1 - smooth((g - 0.2) / 0.14));
  if (size <= 0.01) return;
  const open = back((g - 0.04) / 0.085);
  for (const d of [1, -1]) {
    const a = -Math.PI / 2 + d * lerp(0.14, blade ? 0.42 : 1.08, open), c = Math.cos(a), s = Math.sin(a);
    ctx.fillStyle = d < 0 ? '#98d86b' : '#5fae4c';
    ctx.beginPath();
    if (blade) lens(ctx, x, y, c, s, 14 * size, 2.6 * size);
    else ctx.ellipse(x + c * 3.9 * size, y + s * 3.9 * size, 4.1 * size, 2.3 * size, a, 0, TAU);
    ctx.fill();
    if (!blade && size > 0.5) { ctx.strokeStyle = 'rgba(40,110,50,0.45)'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x + c * 0.8, y + s * 0.8); ctx.lineTo(x + c * 6.4 * size, y + s * 6.4 * size); ctx.stroke(); }
  }
}

// ---------- blossom and fruit of each kind ----------
// A blossom adds its petals to p1, what lies on them to p2 and its middle to p3 (each filled once for a whole cluster).
const FLOWER = {
  orange: {
    c1: rgb('fffdf3'), c1b: rgb('eef3e2'), c2: rgb('f5f0d4'), c3: rgb('f2c53d'),
    add(p1, p2, p3, x, y, s, f) {
      const R = 3.7 * s;
      for (let i = 0; i < 5; i++) { const a = f.rot + i * 1.2566; oval(p1, x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, R * 0.58, R * 0.3, a); }
      dot(p3, x, y, R * 0.27);
    },
  },
  almond: {
    c1: rgb('fff0f4'), c1b: rgb('ffd3e0'), c2: rgb('f59ab8'), c3: rgb('b5386a'),
    add(p1, p2, p3, x, y, s, f) {
      const R = 4.5 * s;
      for (let i = 0; i < 5; i++) { const a = f.rot + i * 1.2566; dot(p1, x + Math.cos(a) * R * 0.52, y + Math.sin(a) * R * 0.52, R * 0.5); }
      dot(p2, x, y, R * 0.4); dot(p3, x, y, R * 0.15);
    },
  },
  pomegranate: {
    c1: rgb('f2522c'), c1b: rgb('e03a22'), c2: rgb('b9271c'), c3: rgb('ffd56b'),
    add(p1, p2, p3, x, y, s, f) {
      const R = 4.3 * s;
      for (let i = 0; i < 6; i++) { const a = f.rot + i * 1.0472; dot(p1, x + Math.cos(a) * R * 0.55, y + Math.sin(a) * R * 0.55, R * 0.46); }
      dot(p2, x, y, R * 0.42); dot(p3, x, y, R * 0.17);
    },
  },
  olive: {
    c1: rgb('faf6dc'), c1b: rgb('efe9c4'), c2: rgb('e9d98a'), c3: rgb('e9d98a'),
    add(p1, p2, p3, x, y, s, f) {
      const c = Math.cos(f.rot), sn = Math.sin(f.rot);
      for (let i = 0; i < 6; i++) { const u = i * 1.5 - 3.6, v = (i % 2 ? 1 : -1) * 1.15; dot(p1, x + (u * c - v * sn) * s, y + (u * sn + v * c) * s, 1.05 * s); }
      dot(p3, x, y, 0.5 * s);
    },
  },
  fig: {                                               // a fig has no blossom to see: a flush of new leaves, and tiny green figs
    c1: rgb('cfe986'), c1b: rgb('bfe07a'), c2: rgb('86b84e'), c3: rgb('86b84e'),
    add(p1, p2, p3, x, y, s, f) {
      for (let i = 0; i < 3; i++) { const a = f.rot + i * 2.1; lens(p1, x, y, Math.cos(a), Math.sin(a), 6.5 * s, 2.4 * s); }
      dot(p2, x, y + 1.5 * s, 1.7 * s);
    },
  },
};
const drop = (ctx, x, y, r) => { ctx.moveTo(x, y - 1.75 * r); ctx.bezierCurveTo(x + 0.34 * r, y - 1.0 * r, x + 1.05 * r, y - 0.55 * r, x + r, y + 0.15 * r); ctx.bezierCurveTo(x + 0.95 * r, y + 1.05 * r, x - 0.95 * r, y + 1.05 * r, x - r, y + 0.15 * r); ctx.bezierCurveTo(x - 1.05 * r, y - 0.55 * r, x - 0.34 * r, y - 1.0 * r, x, y - 1.75 * r); };
const C_UNRIPE = rgb('7fae46'), C_ORANGE = rgb('f7981d'), C_POM = rgb('cf2f2e'), C_FIG = rgb('71407a'), C_OLIVE = rgb('3a2a4a'), C_STEM = rgb('6a5a34');
const FRUIT = {
  orange(ctx, x, y, s, f, ripe) {
    const r = (5.1 + f.h * 1.5) * s, base = mix(C_UNRIPE, C_ORANGE, ripe);
    ball(ctx, x, y, r, css(base), css(mix(base, [128, 52, 8], 0.4)), 'rgba(255,240,180,0.8)');
    ctx.fillStyle = '#3d7a36'; ctx.beginPath(); ctx.arc(x - r * 0.08, y - r * 0.84, r * 0.2, 0, TAU); ctx.fill();
  },
  pomegranate(ctx, x, y, s, f, ripe) {
    const r = (6 + f.h * 1.7) * s, base = mix(rgb('b9b04e'), C_POM, ripe), dark = css(mix(base, [92, 14, 30], 0.5));
    ctx.strokeStyle = css(C_STEM); ctx.lineWidth = 0.9 * s; ctx.beginPath(); ctx.moveTo(x, y - r * 0.9); ctx.lineTo(x + (f.h - 0.5) * 3, y - r - 3.5 * s); ctx.stroke();
    ctx.fillStyle = dark; ctx.beginPath();                    // the little crown, underneath
    ctx.moveTo(x - 0.34 * r, y + 0.8 * r); ctx.lineTo(x + 0.34 * r, y + 0.8 * r); ctx.lineTo(x + 0.5 * r, y + 1.42 * r); ctx.lineTo(x + 0.17 * r, y + 1.12 * r); ctx.lineTo(x, y + 1.5 * r); ctx.lineTo(x - 0.17 * r, y + 1.12 * r); ctx.lineTo(x - 0.5 * r, y + 1.42 * r); ctx.closePath(); ctx.fill();
    ball(ctx, x, y, r, css(base), dark, 'rgba(255,214,190,0.7)');
  },
  fig(ctx, x, y, s, f, ripe) {
    const r = (4.4 + f.h * 1.3) * s, base = mix(C_UNRIPE, C_FIG, ripe);
    ctx.strokeStyle = css(C_STEM); ctx.lineWidth = 1 * s; ctx.beginPath(); ctx.moveTo(x, y - 1.6 * r); ctx.lineTo(x, y - 2.2 * r); ctx.stroke();
    ctx.fillStyle = css(mix(base, [36, 18, 48], 0.45)); ctx.beginPath(); drop(ctx, x, y, r); ctx.fill();
    ctx.fillStyle = css(base); ctx.beginPath(); drop(ctx, x - r * 0.12, y - r * 0.08, r * 0.8); ctx.fill();
    ctx.fillStyle = 'rgba(232,210,240,0.5)'; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.1, r * 0.16, r * 0.42, 0.25, 0, TAU); ctx.fill();
  },
  olive(ctx, x, y, s, f, ripe) {
    const n = 2 + (f.h > 0.55 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const ox = x + (i - (n - 1) / 2) * 4.1 * s, oy = y + (i % 2) * 2.6 * s + 1.5 * s, rp = clamp(ripe * 1.7 - ((f.h * 7 + i * 0.37) % 1) * 0.8), base = mix(rgb('86a23e'), C_OLIVE, rp);
      ctx.strokeStyle = 'rgba(90,100,60,0.8)'; ctx.lineWidth = 0.6 * s; ctx.beginPath(); ctx.moveTo(x, y - 2.5 * s); ctx.lineTo(ox, oy - 2.4 * s); ctx.stroke();
      ctx.fillStyle = css(mix(base, [16, 12, 26], 0.4)); ctx.beginPath(); ctx.ellipse(ox, oy, 2.1 * s, 3 * s, (i - 0.8) * 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = css(base); ctx.beginPath(); ctx.ellipse(ox - 0.3 * s, oy - 0.35 * s, 1.65 * s, 2.5 * s, (i - 0.8) * 0.2, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(235,240,220,0.6)'; ctx.beginPath(); ctx.arc(ox - 0.7 * s, oy - 1.1 * s, 0.55 * s, 0, TAU); ctx.fill();
    }
  },
  almond(ctx, x, y, s, f) {
    const a = (f.h - 0.5) * 0.8;
    ctx.fillStyle = '#7c9462'; ctx.beginPath(); ctx.ellipse(x, y, 2.5 * s, 3.7 * s, a, 0, TAU); ctx.fill();
    ctx.fillStyle = '#a9bd85'; ctx.beginPath(); ctx.ellipse(x - 0.45 * s, y - 0.4 * s, 1.8 * s, 3 * s, a, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(232,240,205,0.6)'; ctx.beginPath(); ctx.ellipse(x - 0.9 * s, y - 1 * s, 0.6 * s, 1.3 * s, a, 0, TAU); ctx.fill();
  },
};

// ---------- the five broad trees ----------
// lobes: the rounded masses the crown is made of, each [x, y, half width, half height, clusters, behind?] at full size
const SPECIES = {
  olive: {
    salt: 1, fork: 54, width: 22, lean: 8, wob: 6, taper: 0.36, flare: 0.5, bark: 'gnarl', barkCol: ['8d7c63', '5e5342', 'bdae90'],
    lobes: [[-60, -112, 36, 26, 6], [-22, -148, 36, 25, 6], [30, -140, 34, 24, 6], [64, -106, 34, 26, 6], [2, -108, 30, 20, 4, 1]],
    lowLimbs: 2, sweep: 0.2, limbW: 0.5, clR: 0.6, backFrac: 0.22, pace: 0.065, fill: 0.32,
    leaf: { type: 'lens', len: 9.5, wid: 2.5, n: [14, 12, 9, 4], blob: 0.36, spread: 1.3, drop: 0.5, flow: 0.7, hang: 0.25 },
    pal: ['5d7861', '809a78', 'a9bf99', 'dbe6cd'], deep: '455e54', sun: 'e9f0cf', aut: ['7f6c46', 'a99459', 'cbb97c', 'e5d8a6'],
    flowers: [1, 3], fruits: [1, 2], bloomFade: 0.85, leafInBloom: 0, limbFlowers: 0, shadow: 84,
  },
  fig: {
    salt: 2, fork: 30, width: 16, lean: 6, wob: 3, taper: 0.3, flare: 0.3, bark: 'smooth', barkCol: ['9c917e', '6c6456', 'c6bca8'],
    lobes: [[-56, -76, 32, 26, 5], [-30, -112, 32, 26, 5], [14, -124, 32, 26, 5], [52, -90, 34, 28, 5], [0, -84, 34, 26, 5], [-6, -102, 30, 22, 4, 1]],
    lowLimbs: 2, sweep: 0.22, limbW: 0.55, clR: 0.6, backFrac: 0.2, pace: 0.055, fill: 0.32,
    leaf: { type: 'lobed', len: 17.5, wid: 1, n: [3, 3, 2, 0], blob: 0.6, spread: 0.8, drop: 0.5, flow: 0.6, hang: 0.7 },
    pal: ['2f7038', '4f9a40', '7dbb4d', 'b4dd6e'], deep: '245a34', sun: 'd4ea7a', aut: ['9a6a2a', 'd19a32', 'e8c24e', 'f4dd86'],
    flowers: [0, 1], fruits: [0, 1], bloomFade: 0.7, leafInBloom: 0, limbFlowers: 0, shadow: 86,
  },
  pomegranate: {
    salt: 3, fork: 20, width: 11, lean: 4, wob: 2, taper: 0.25, flare: 0.3, bark: 'furrow', barkCol: ['8c6147', '5f402d', 'bb8c68'],
    lobes: [[-44, -84, 28, 30, 5], [-16, -122, 28, 26, 5], [22, -124, 28, 26, 5], [46, -82, 28, 30, 5], [0, -76, 30, 28, 5]],
    lowLimbs: 3, sweep: 0.16, limbW: 0.62, clR: 0.58, backFrac: 0.2, pace: 0.06, fill: 0.32,
    leaf: { type: 'lens', len: 8.5, wid: 3.1, n: [12, 9, 7, 4], blob: 0.56, spread: 1.1, drop: 0.5, flow: 0.8, hang: 0.15 },
    pal: ['2c6b3a', '479443', '74b84f', 'b9d96b'], deep: '1f5236', sun: 'd7e77a', aut: ['a8642a', 'd99a2e', 'efc24a', 'f7e08a'],
    flowers: [1, 2], fruits: [0, 1], bloomFade: 0.75, leafInBloom: 0, limbFlowers: 0, shadow: 62,
  },
  orange: {
    salt: 4, fork: 58, width: 13.5, lean: 4, wob: 2.2, taper: 0.3, flare: 0.35, bark: 'furrow', barkCol: ['7d5e41', '55412d', 'a98e69'],
    lobes: [[0, -150, 34, 26, 6], [-36, -128, 30, 28, 5], [36, -126, 30, 28, 5], [-40, -96, 28, 24, 5], [42, -94, 28, 24, 5], [0, -104, 34, 28, 6]],
    lowLimbs: 2, sweep: 0.18, limbW: 0.5, clR: 0.62, backFrac: 0.18, pace: 0.055, fill: 0.32,
    leaf: { type: 'lens', len: 10.5, wid: 5.4, n: [12, 8, 6, 3], blob: 0.62, spread: 1.0, drop: 0.5, flow: 0.8, hang: 0.3 },
    pal: ['1f5c38', '2f8244', '57a94f', 'a2d56d'], deep: '143f33', sun: 'cfe57b', aut: ['8a5a2b', 'c98a2f', 'e0b04a', 'f0d37a'],
    flowers: [2, 3], fruits: [0, 2], bloomFade: 0.7, leafInBloom: 0, limbFlowers: 0, shadow: 66,
  },
  almond: {
    salt: 5, fork: 56, width: 11.5, lean: 6, wob: 3, taper: 0.3, flare: 0.3, bark: 'furrow', barkCol: ['4f392d', '2f211a', '7d5f4b'],
    lobes: [[-54, -118, 28, 24, 5], [-26, -158, 28, 24, 6], [18, -164, 28, 24, 6], [54, -124, 28, 24, 5], [0, -126, 30, 24, 5]],
    lowLimbs: 2, sweep: 0.14, limbW: 0.5, clR: 0.58, backFrac: 0.2, pace: 0.065, fill: 0.32, flowerSpread: 0.95,
    leaf: { type: 'lens', len: 9.5, wid: 2.9, n: [8, 7, 5, 2], blob: 0.3, spread: 1.2, drop: 0.5, flow: 0.9, hang: 0.1 },
    pal: ['4f8245', '73a857', '9fca6f', 'd1e79b'], deep: '3c6a44', sun: 'e3f0a4', aut: ['a5682c', 'd08a35', 'e6b352', 'f3d68b'],
    flowers: [10, 13], fruits: [1, 2], bloomFade: 0.2, leafInBloom: 0.5, limbFlowers: 6, shadow: 72,
  },
};
// Rare trees. Each is one of the five above with a shape, leaves and blossom of its own: [made from, what differs, its
// blossom's colours (null: none), like whose blossom it is made]. Six open late on the road of trees; five come only out of surprise seeds (garden-art.js).
const RARE = {
  lemon: ['orange', { salt: 11, fork: 50, pal: ['3f7d36', '62a044', '92c455', 'cde47c'], deep: '2b5c34', sun: 'eef29a' }, ['fffdf3', 'f6ecf4', 'eedcec', 'f2c53d'], 'orange'],
  cherry: ['almond', { salt: 12, fork: 50, width: 13, flowers: [15, 18], limbFlowers: 8, fruits: [0, 2], shadow: 84, lobes: [[-66, -116, 32, 24, 6], [-32, -154, 32, 26, 6], [18, -160, 32, 26, 6], [64, -120, 32, 24, 6], [0, -124, 34, 26, 6]], barkCol: ['5d4038', '38251f', '8f6c5e'] }, ['ffe3ee', 'ffb6d0', 'f07fa8', 'c0366e'], 'almond'],
  jacaranda: ['almond', { salt: 13, fork: 64, width: 14, sweep: 0.24, flowers: [14, 17], limbFlowers: 5, fruits: [0, 0], shadow: 92, lobes: [[-74, -124, 34, 22, 6], [-34, -160, 34, 24, 6], [26, -164, 34, 24, 6], [74, -128, 34, 22, 6], [0, -134, 34, 22, 6]], barkCol: ['8a7a68', '5c4f44', 'b7a692'] }, ['b9a2f2', '8f74de', '6a4fc0', 'f4ecff'], 'almond'],
  maple: ['fig', { salt: 14, fork: 46, width: 14, flowers: [0, 0], fruits: [0, 0], leaf: { type: 'lobed', len: 15, wid: 1, n: [4, 4, 3, 1], blob: 0.56, spread: 0.9, drop: 0.5, flow: 0.6, hang: 0.5 }, pal: ['8e1f22', 'bd3026', 'dd5230', 'f48b48'], deep: '5c1720', sun: 'ffbe6a', aut: ['7a1c1e', 'a82a22', 'cf4a2a', 'ee8442'], barkCol: ['6e5a4c', '46382f', '9b8472'], lobes: [[-58, -100, 34, 26, 6], [-30, -138, 34, 26, 6], [20, -144, 34, 26, 6], [58, -106, 34, 26, 6], [0, -108, 34, 26, 5]] }, null, 'fig'],
  mimosa: ['olive', { salt: 15, fork: 52, width: 14, lean: 6, bark: 'furrow', flowers: [16, 20], fruits: [0, 0], bloomFade: 0.1, pal: ['5c7f5a', '82a56c', 'aeca8c', 'dfeab2'], deep: '3f6248', sun: 'f6f0a0', barkCol: ['7b6650', '544536', 'a68d70'] }, ['ffe66a', 'fbcf2e', 'e8a916', 'fff6c0'], 'orange'],
  magnolia: ['almond', { salt: 16, fork: 40, width: 13, flowers: [4, 5], limbFlowers: 7, fruits: [0, 0], leafInBloom: 0.35, blossom: 1.7, leaf: { type: 'lens', len: 14, wid: 6.6, n: [9, 7, 5, 2], blob: 0.5, spread: 1, drop: 0.5, flow: 0.8, hang: 0.1 }, pal: ['2d6640', '4a8a4c', '76b15c', 'b3d67c'], deep: '214e3a', sun: 'dcec9a', barkCol: ['8e8478', '625a50', 'bab0a2'] }, ['fff6f8', 'f9d2e0', 'd877a4', 'f0d27a'], 'almond'],
  flame: ['almond', { salt: 17, fork: 54, width: 15, sweep: 0.26, flowers: [12, 15], limbFlowers: 3, fruits: [0, 0], leafInBloom: 0.2, shadow: 96, lobes: [[-80, -110, 34, 20, 6], [-38, -138, 36, 22, 6], [26, -142, 36, 22, 6], [80, -114, 34, 20, 6], [0, -118, 36, 22, 6]], barkCol: ['8b7a66', '5d5042', 'b8a78e'] }, ['ff8a3c', 'f0472a', 'c42a1e', 'ffe08a'], 'almond'],
  ginkgo: ['orange', { salt: 18, fork: 56, flowers: [0, 0], fruits: [0, 0], leaf: { type: 'lens', len: 9, wid: 6.4, n: [13, 10, 8, 4], blob: 0.6, spread: 1.2, drop: 0.5, flow: 0.7, hang: 0.5 }, pal: ['b98a18', 'dcae28', 'f4cf48', 'ffe98a'], deep: '8a6a1c', sun: 'fff6b4', aut: ['b98a18', 'dcae28', 'f4cf48', 'ffe98a'], barkCol: ['86735c', '5a4c3c', 'b09a7e'] }, null, 'fig'],
  redbud: ['almond', { salt: 19, fork: 34, width: 12, lowLimbs: 3, flowers: [12, 15], limbFlowers: 14, fruits: [0, 0], leafInBloom: 0.85, barkCol: ['5a4640', '372a27', '86706a'] }, ['ff9ad0', 'ea5aa8', 'b93284', 'ffe0f0'], 'almond'],
  plum: ['pomegranate', { salt: 20, fork: 44, width: 12.5, flowers: [7, 9], fruits: [0, 0], bloomFade: 0.1, pal: ['4c1f3c', '6e2f52', '944a6c', 'c57c94'], deep: '341530', sun: 'e6a4b0', aut: ['4c1f3c', '7a2f46', 'a84a50', 'd68068'], barkCol: ['54413c', '352825', '7f6861'] }, ['fff0f5', 'ffc4d8', 'e88aae', 'b5386a'], 'almond'],
  trumpet: ['almond', { salt: 21, fork: 62, width: 13, flowers: [13, 16], limbFlowers: 8, fruits: [0, 0], leafInBloom: 0.9, barkCol: ['7d6a56', '53453a', 'a9947c'] }, ['ffe256', 'f7bf1e', 'd88e10', 'fff4b0'], 'almond'],
};
for (const k in RARE) {
  const [from, more, cols, as] = RARE[k], F = FLOWER[as]; SPECIES[k] = Object.assign({}, SPECIES[from], more);
  FLOWER[k] = cols ? { c1: rgb(cols[0]), c1b: rgb(cols[1]), c2: rgb(cols[2]), c3: rgb(cols[3]), add: F.add } : FLOWER.fig; FRUIT[k] = k === 'lemon' ? fruitLemon : k === 'cherry' ? fruitCherry : FRUIT.almond;
}
function fruitLemon(ctx, x, y, s, f, ripe) {
  const r = (4.6 + f.h * 1.2) * s, base = mix(C_UNRIPE, rgb('fbd93a'), ripe), a = 0.5 + (f.h - 0.5) * 1.1;
  ctx.fillStyle = css(mix(base, [120, 84, 8], 0.42)); ctx.beginPath(); ctx.ellipse(x, y, r * 1.28, r * 0.96, a, 0, TAU); ctx.fill();
  ctx.fillStyle = css(base); ctx.beginPath(); ctx.ellipse(x - r * 0.12, y - r * 0.12, r * 1.08, r * 0.8, a, 0, TAU); ctx.fill(); dot(ctx, x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, r * 0.24); ctx.fill();
  ctx.fillStyle = 'rgba(255,252,220,0.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.4, y - r * 0.4, r * 0.34, r * 0.18, -0.6, 0, TAU); ctx.fill();
}
function fruitCherry(ctx, x, y, s, f, ripe) {
  for (const q of [-1, 1]) { const bx = x + q * 2.6 * s, by = y + (4 + f.h * 1.6 * q) * s, c = mix(C_UNRIPE, [196, 24, 44], ripe); ctx.strokeStyle = 'rgba(86,110,56,0.9)'; ctx.lineWidth = 0.6 * s; ctx.beginPath(); ctx.moveTo(x, y - 4 * s); ctx.quadraticCurveTo(x + q * 2 * s, y - s, bx, by - 2 * s); ctx.stroke(); ball(ctx, bx, by, 2.7 * s, css(c), css(mix(c, [60, 4, 20], 0.5)), 'rgba(255,220,220,0.8)'); }
}
for (const k in SPECIES) { const s = SPECIES[k]; s.P = s.pal.map(rgb); s.D = rgb(s.deep); s.S = rgb(s.sun); s.A = s.aut.map(rgb); s.B = s.barkCol.map(rgb); }

const SHIFT = [[0, 0], [-0.12, -0.16], [-0.25, -0.33], [-0.36, -0.46]], RHO = [[0.38, 1], [0.3, 0.86], [0.05, 0.6], [0, 0.34]], SIZE = [1.08, 1, 0.92, 0.72];
// the leaves of one cluster, in four coats from the dark ones behind to the few bright ones on top:
// each leaf is [x, y (in cluster radii), cos, sin, length, width, when it opens 0..1, when it falls 0..1].
// (ux, uy) points out of the crown: leaves lean that way and hang a little, so the crown has a flow.
function makeLeaves(R, lf, ux, uy) {
  const coats = [];
  for (let p = 0; p < 4; p++) {
    const n = lf.n[p], d = new Float32Array(n * 8), a0 = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + R() * 0.8) / n * TAU, rho = lerp(RHO[p][0], RHO[p][1], Math.sqrt(R()));
      const ox = SHIFT[p][0] + Math.cos(a) * rho, oy = SHIFT[p][1] + Math.sin(a) * rho * 0.92;
      const dir = Math.atan2(Math.sin(a) + uy * lf.flow + lf.hang, Math.cos(a) + ux * lf.flow) + (R() - 0.5) * lf.spread;
      d.set([ox, oy, Math.cos(dir), Math.sin(dir), lf.len * (0.8 + R() * 0.4) * SIZE[p], lf.type === 'lobed' ? 0.7 + R() * 0.3 : lf.wid * (0.8 + R() * 0.4) * SIZE[p], R(), R()], i * 8);
    }
    coats.push(d);
  }
  return coats;
}

function buildBroadleaf(kind, sd) {
  const sp = SPECIES[kind], R = rng(sd * 7919 + sp.salt * 104729 + 17);
  const flip = R() < 0.5 ? -1 : 1;
  const m = { kind, sp, ph: R() * TAU, Hf: sp.fork * (0.9 + R() * 0.2), W: sp.width * (0.9 + R() * 0.2), limbs: [], clusters: [] };
  const lean = flip * sp.lean * (0.35 + R() * 0.9), wob = sp.wob * (0.6 + R() * 0.8) * (R() < 0.5 ? -1 : 1), ph = m.ph;
  m.xf = u => lean * u + wob * Math.sin(TAU * u) + wob * 0.9 * Math.sin(Math.PI * 5 * u + ph) * u * (1 - u);
  const lobes = sp.lobes.map(L => ({ x: flip * L[0] + (R() - 0.5) * 12, y: L[1] + (R() - 0.5) * 10, rx: L[2] * (0.9 + R() * 0.2), ry: L[3] * (0.9 + R() * 0.2), n: L[4], back: !!L[5] }));
  const ids = lobes.map((l, j) => j), midX = lobes.reduce((s, l) => s + l.x, 0) / lobes.length, midY = lobes.reduce((s, l) => s + l.y, 0) / lobes.length;
  const order = ids.slice().sort((a, b) => lobes[a].y - lobes[b].y);                       // the highest grows first
  const low = ids.slice().sort((a, b) => lobes[b].y - lobes[a].y).slice(0, sp.lowLimbs);   // the lowest leave the trunk lower down
  order.forEach((j, rank) => {
    const L = lobes[j], u0 = low.includes(j) ? 0.68 + R() * 0.16 : 0.95 + R() * 0.05, x0 = m.xf(u0), y0 = -m.Hf * u0;
    let dx = L.x - x0, dy = L.y - y0; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const x2 = L.x + dx * L.rx * 0.3, y2 = L.y + dy * L.ry * 0.3, len = Math.hypot(x2 - x0, y2 - y0);
    let nx = dy, ny = -dx; if (ny < 0) { nx = -nx; ny = -ny; }                               // the middle sags, so the limb sweeps up at its end
    const bend = sp.sweep * len * (0.5 + R() * 0.9) * (sp.bark === 'gnarl' && R() < 0.35 ? -0.7 : 1);
    const lb = { x0, y0, x1: (x0 + x2) / 2 + nx * bend, y1: (y0 + y2) / 2 + ny * bend, x2, y2, u0, w: m.W * sp.limbW * (0.8 + R() * 0.4) * (0.75 + 0.25 * L.rx / 34), b: 0.12 + rank * sp.pace + R() * 0.015, k: 0, e: 0, px: 0, py: 0, fl: [] };
    for (let i = 0; i < sp.limbFlowers; i++) lb.fl.push({ u: 0.45 + 0.55 * R(), off: (R() - 0.5) * 9, h: R(), rot: R() * TAU, sz: 0.75 + R() * 0.4 });
    const phi = R() * TAU, list = [];
    for (let k = 0; k < L.n; k++) {
      const rad = Math.sqrt((k + 0.6) / L.n) * 0.84, a = phi + k * 2.39996;
      const cx = L.x + Math.cos(a) * rad * L.rx + (R() - 0.5) * L.rx * 0.16, cy = L.y + Math.sin(a) * rad * L.ry + (R() - 0.5) * L.ry * 0.16;
      const u = clamp(((cx - x0) * (x2 - x0) + (cy - y0) * (y2 - y0)) / (len * len) - 0.2, 0.32, 0.96), a1 = (1 - u) * (1 - u), b1 = 2 * (1 - u) * u, c1 = u * u;
      list.push({ x: cx, y: cy, qx: a1 * x0 + b1 * lb.x1 + c1 * x2, qy: a1 * y0 + b1 * lb.y1 + c1 * y2, r: (L.rx + L.ry) / 2 * sp.clR * (0.86 + R() * 0.3), back: L.back || R() < sp.backFrac, d: Math.hypot(cx - x0, cy - y0), h: R(), h2: R(), tb: (R() - 0.5) * 0.36, limb: lb });
    }
    list.sort((a, b) => a.d - b.d);
    list.forEach((c, rk) => {
      c.b = Math.min(0.76, lb.b + 0.03 + sp.fill * (L.n > 1 ? rk / (L.n - 1) : 0) + R() * 0.02);
      const od = Math.hypot(c.x - midX, c.y - midY) || 1, bl = sp.leaf.blob, a0 = R() * TAU;
      c.leaves = makeLeaves(R, sp.leaf, (c.x - midX) / od, (c.y - midY) / od);
      // the dark heart of the cluster: a few rounds that run into each other, never one plain disc
      c.blobs = [[0, 0, bl * 0.7]]; for (let i = 0; i < 4; i++) { const a = a0 + i * 1.5708 + (R() - 0.5) * 0.6, d = bl * (0.42 + R() * 0.16); c.blobs.push([Math.cos(a) * d, Math.sin(a) * d, bl * (0.46 + R() * 0.16)]); }
      c.spurs = [0, 1, 2].map(() => { const a = R() * TAU; return [Math.cos(a) * (0.45 + R() * 0.35), Math.sin(a) * (0.45 + R() * 0.35)]; });
      c.flowers = []; c.fruits = [];
      for (let i = 0, n = sp.flowers[0] + Math.floor(R() * (sp.flowers[1] - sp.flowers[0] + 1)); i < n; i++) { const a = R() * TAU, rho = 0.2 + R() * (sp.flowerSpread || 0.72); c.flowers.push({ ox: Math.cos(a) * rho - 0.1, oy: Math.sin(a) * rho * 0.9 - 0.12, h: R(), rot: R() * TAU, sz: 0.82 + R() * 0.32 }); }
      for (let i = 0, n = sp.fruits[0] + Math.floor(R() * (sp.fruits[1] - sp.fruits[0] + 1)); i < n; i++) { const a = Math.PI / 2 + (R() - 0.5) * 2.6, rho = 0.25 + R() * 0.6; c.fruits.push({ ox: Math.cos(a) * rho, oy: Math.sin(a) * rho * 0.9 + 0.08, h: R(), top: R() < 0.5 }); }
      c.cx = c.cy = c.rr = c.e = c.ax = c.ay = 0;
      m.clusters.push(c);
    });
    m.limbs.push(lb);
  });
  // how much light each cluster gets: -1 on the far lower right of the crown, 1 at its upper left
  let mx = 0, my = 0, far = 1; for (const c of m.clusters) { mx += c.x; my += c.y; } mx /= m.clusters.length; my /= m.clusters.length;
  for (const c of m.clusters) far = Math.max(far, Math.hypot(c.x - mx, c.y - my));
  for (const c of m.clusters) c.tone = clamp(-((c.x - mx) * AWAY[0] + (c.y - my) * AWAY[1]) / far * 1.15, -1, 1);
  const byHeight = (a, b) => (a.y + a.h * 16) - (b.y + b.h * 16);                           // upper ones first, so each lit top lies over the shade of the one above
  m.behind = m.clusters.filter(c => c.back).sort(byHeight); m.front = m.clusters.filter(c => !c.back).sort(byHeight);
  m.marks = []; for (let i = 0; i < 9; i++) m.marks.push({ u: 0.04 + R() * 0.7, len: 0.1 + R() * 0.2, f: (R() - 0.5) * 1.5, wig: (R() - 0.5) * 0.3 });
  m.knots = [{ u: 0.3 + R() * 0.3, f: (R() - 0.5) * 0.7, r: 0.12 + R() * 0.06 }];
  m.tuft = sd * 31 + sp.salt;
  return m;
}

function toneCss(sp, c, p, dryK, AU) {
  let col = sp.P[p];
  if (c.back) col = mix(col, sp.D, 0.42);
  col = c.tone < 0 ? mix(col, sp.D, -c.tone * 0.5) : mix(col, sp.S, c.tone * 0.26);
  if (dryK > 0) col = mix(col, mix((AU || sp.A)[p], (AU || sp.A)[(p + 1) & 3], c.h2 * 0.7), dryK);
  return css(col);
}

// The colours each tree turns in fall, from the shade to the sun (season.js). Those that are not here keep their leaves all year; in winter these stand bare.
export const FALLS = { fig: ['93660f', 'cc9418', 'edbc2c', 'ffe05c'], pomegranate: ['8a5e12', 'cf9420', 'edbb3a', 'fbe07a'], almond: ['7c3414', 'b9561e', 'de8430', 'f6b660'], cherry: ['7a1f16', 'b93a1e', 'de6428', 'f59c50'],
  redbud: ['7c5c14', 'bd931e', 'e2bc38', 'f8e07c'], magnolia: ['6a3a18', 'a5642a', 'cf9442', 'eec478'], maple: ['7a1418', 'b8231e', 'dd4426', 'f68a42'], ginkgo: ['a87a12', 'dcae28', 'f6d048', 'ffec90'], plum: ['56141f', '8a2228', 'b93e30', 'e07a4c'],
  flame: ['8a3a10', 'c8641a', 'e8922c', 'fac25c'], trumpet: ['86560e', 'c98a1a', 'e9b432', 'fbdc70'], jacaranda: ['7c6416', 'b8981f', 'dcc03c', 'f4e484'], vine: ['5c1420', '94242a', 'c8482a', 'ec9a3e'] };
for (const k in FALLS) FALLS[k] = FALLS[k].map(rgb);
// A cluster in winter: no leaves, but the fine twigs they hung on.
function bareCluster(ctx, m, c, st, x, y, r, present) {
  if (present < 0.05) return; const sp = m.sp, R = rng(Math.floor(c.h * 1e6) + 7), out = Math.atan2(c.cy - c.ay, c.cx - c.ax), dark = mix(sp.B[1], [60, 46, 44], 0.35), n = 9;
  for (let i = 0; i < n; i++) {
    const a = out + ((i + 0.5) / n - 0.5) * 4.4 + (R() - 0.5) * 0.5, up = a + Math.sin(-Math.PI / 2 - a) * 0.35, L = r * (0.75 + 0.75 * R()) * present * (1 - 0.18 * Math.abs(i - 4) / 4), x1 = x + Math.cos(a) * L * 0.5, y1 = y + Math.sin(a) * L * 0.5, x2 = x1 + Math.cos(up) * L * 0.55, y2 = y1 + Math.sin(up) * L * 0.55;
    ctx.strokeStyle = css(c.back ? mix(dark, [120, 112, 116], 0.28) : mix(sp.B[0], dark, R() * 0.8)); ctx.lineWidth = 1.05; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
    ctx.lineWidth = 0.5; ctx.beginPath(); for (let k = 0; k < 5; k++) { const u = 0.3 + 0.16 * k, v = 1 - u, px = v * v * x + 2 * v * u * x1 + u * u * x2, py = v * v * y + 2 * v * u * y1 + u * u * y2, b = up + (k % 2 ? 1 : -1) * (0.5 + 0.35 * R()), l = L * (0.2 + 0.2 * R()); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.cos(b) * l * 0.5, py + Math.sin(b) * l * 0.5, px + Math.cos(b) * l, py + Math.sin(b) * l - l * 0.12); } ctx.stroke();
  }
  if (st.fruit > 0.01) for (const f of c.fruits) if (!f.top) paintFruit(ctx, m, c, f, st, x, y, r, present);
  if (st.bloom > 0.01) for (const f of c.flowers) { const s = back((st.bloom - f.h * 0.55) / 0.42) * present * f.sz; if (s > 0.03) fineBlossom(ctx, m.kind, x + f.ox * r, y + f.oy * r, s, f, c.back ? 0.22 : 0, sp.D); }
}

// the same cluster, leaf by leaf: from the dark ones deep inside to those in the sun, no two quite alike
const MANY = [2.5, 3.4, 4, 3.4];
function fineCluster(ctx, m, c, st, x, y, r, age, lk, dryK, present) {
  const sp = m.sp, lf = sp.leaf, R = rng(Math.floor(c.h * 1e6) + 7), lob = lf.type === 'lobed', ramp = [mix(sp.D, [18, 40, 18], 0.5), mix(sp.D, sp.P[0], 0.35), sp.P[0], sp.P[1], sp.P[2], sp.P[3], sp.S], AU = st.turned || sp.A, dryRamp = [mix(AU[0], [40, 26, 16], 0.45), AU[0], AU[1], AU[2], AU[3]];
  const small = lob ? 0.76 : 0.72, od = 1 / Math.max(1, Math.hypot(c.cx, c.cy + 110)), ux = c.cx * od, uy = (c.cy + 110) * od;
  if (present > 0.3) Fine.under(ctx, x + r * 0.2, y + r * 0.38, r * 1.35, (c.back ? 0.2 : 0.34) * present * (1 - 0.6 * st.dry));
  for (let p = 0; p < 4; p++) {
    if (p === 0 && lf.blob) { const br = r * (1 - 0.62 * st.dry) * present * 0.86; if (br > 0.8) { ctx.beginPath(); for (const b of c.blobs) dot(ctx, x + b[0] * br, y + b[1] * br, b[2] * br); ctx.fillStyle = css(mix(mix(ramp[0], ramp[1], 0.35), dryRamp[0], dryK)); ctx.fill(); } }
    const fuller = p < 2 ? 1 : c.tone >= 0 ? 1 + 0.22 * c.tone : 1 + 0.55 * c.tone, n = Math.round(lf.n[p] * (lob ? 2 : MANY[p])), a0 = R() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + R() * 0.8) / n * TAU * (1 + (i % 3)), rho = lerp(RHO[p][0], RHO[p][1] * 1.04, Math.sqrt(R())), ox = SHIFT[p][0] + Math.cos(a) * rho, oy = SHIFT[p][1] + Math.sin(a) * rho * 0.92, opens = R(), falls = R(), hue = R(), jit = R();
      const dir = Math.atan2(Math.sin(a) + uy * lf.flow + lf.hang, Math.cos(a) + ux * lf.flow) + (R() - 0.5) * lf.spread, len = lf.len * (0.72 + R() * 0.5) * SIZE[p] * small, wid = lob ? 0.62 + R() * 0.38 : lf.wid * (0.75 + R() * 0.45) * SIZE[p] * small, bow = (R() - 0.5) * 0.34;
      let s = back((age - opens * 0.1) / 0.09) * fuller; if (s <= 0.02) continue;
      if (st.dry > 0) { s *= clamp((falls + 0.06 - st.dry * lf.drop) / 0.06); if (s <= 0.02) continue; }
      // how much light it gets: its coat, where it sits in the cluster, where the cluster sits in the crown, and chance
      let t = [0.12, 0.33, 0.54, 0.72][p] + 0.13 * -(ox * AWAY[0] + oy * AWAY[1]) + 0.15 * c.tone + (jit - 0.5) * 0.24; if (c.back) t = t * 0.62;
      let col = Fine.own(Fine.tone(ramp, t), hue); if (hue > 0.93 && p > 0) col = mix(col, sp.S, 0.4);          // here and there the sun shines through one
      if (dryK > 0) col = mix(col, Fine.tone(dryRamp, t * 0.9 + (c.h2 + hue - 1) * 0.3), clamp(dryK * (0.75 + 0.5 * hue)));
      const lx = x + ox * r, ly = y + oy * r, dc = Math.cos(dir), ds = Math.sin(dir), L = len * lk * s;
      if (lob) Fine.lobedLeaf(ctx, FIG_LEAF, VEINS, lx - dc * L * 0.4, ly - ds * L * 0.4, dc, ds, L, wid, col); else Fine.leaf(ctx, lx, ly, dc, ds, L, wid * lk * s, col, bow, p ? 0.3 : 0);
    }
    if (p < 2 && present > 0.3) Fine.under(ctx, x + r * (0.24 - p * 0.06), y + r * 0.42, r * 0.85, 0.16 * present * (1 - st.dry));
    if (p === 1 && st.fruit > 0.01) for (const f of c.fruits) if (!f.top) paintFruit(ctx, m, c, f, st, x, y, r, present);
  }
  if (st.bloom > 0.01 && c.flowers.length) for (const f of c.flowers) { const s = back((st.bloom - f.h * 0.55) / 0.42) * present * f.sz; if (s > 0.03) fineBlossom(ctx, m.kind, x + f.ox * r, y + f.oy * r, s, f, c.back ? 0.22 : 0, sp.D); }
}
const BLOSSOM = { orange: [5, 4.3, 1.35], almond: [5, 5, 2.5], pomegranate: [6, 4.7, 2.1] };
function fineBlossom(ctx, kind, x, y, s, f, dim, D) {
  const F = FLOWER[kind], B = BLOSSOM[RARE[kind] && kind !== 'mimosa' ? RARE[kind][3] : kind], cup = kind === 'orange' || kind === 'lemon'; if (SPECIES[kind] && SPECIES[kind].blossom) s *= SPECIES[kind].blossom;
  if (!B) { const p1 = new Path2D(), p2 = new Path2D(), p3 = new Path2D(); F.add(p1, p2, p3, x, y, s, f); ctx.fillStyle = css(mix(mix(F.c1, F.c1b, f.h), D, dim)); ctx.fill(p1); ctx.fillStyle = css(mix(F.c2, D, dim)); ctx.fill(p2); ctx.fillStyle = css(F.c3); ctx.fill(p3); return; }
  Fine.under(ctx, x + 0.8 * s, y + 1.4 * s, B[1] * s * 1.25, 0.26);
  const edge = mix(F.c1, D, dim), foot = mix(mix(F.c1b, F.c2, cup ? 0.3 : 0.55), D, dim), sq = 0.72 + 0.28 * f.h;
  for (let i = 0; i < B[0]; i++) Fine.petal(ctx, x, y, f.rot + i * TAU / B[0] + (f.h - 0.5) * 0.2, B[1] * s, B[2] * s * 0.8, foot, edge, sq, !cup);
  ctx.strokeStyle = css(mix(F.c3, [255, 240, 200], 0.3), 0.9); ctx.lineWidth = 0.22 * s; ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = f.rot + i * 0.7, l = B[1] * s * (0.24 + 0.12 * (i % 3)); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * sq); } ctx.stroke();
  ctx.fillStyle = css(F.c3); ctx.beginPath(); for (let i = 0; i < 9; i++) { const a = f.rot + i * 0.7, l = B[1] * s * (0.24 + 0.12 * (i % 3)); dot(ctx, x + Math.cos(a) * l, y + Math.sin(a) * l * sq, 0.36 * s); } ctx.fill();
}
function paintCluster(ctx, m, c, st) {
  const sp = m.sp, lf = sp.leaf, r = c.rr, y = c.cy, x = c.cx + (st.wind ? Math.sin(st.t * 1.6 + c.h * 20) * 1.5 * st.wind : 0);
  const age = st.g - c.b - 0.015, lk = (0.72 + 0.28 * st.Sg) * st.leafK, dryK = clamp(Math.max(st.dry, st.gold) * (0.72 + c.h * 0.56)), lobedLeaf = lf.type === 'lobed';
  const present = smooth(age / 0.1); if (st.bare) { bareCluster(ctx, m, c, st, x, y, r, present); return; }
  if (FINE) { fineCluster(ctx, m, c, st, x, y, r, age, lk, dryK, present); return; }
  for (let p = 0; p < 4; p++) {
    const d = c.leaves[p], path = new Path2D(), veins = lobedLeaf ? new Path2D() : null; let any = false;
    if (p === 0 && lf.blob) { const br = r * (1 - 0.62 * st.dry) * present; if (br > 0.8) { for (const b of c.blobs) dot(path, x + b[0] * br, y + b[1] * br, b[2] * br); any = true; } }
    // the bright coats are fuller on the side of the crown that faces the light, thinner on the far side
    const lit = p < 2 ? 1 : c.tone >= 0 ? 1 + 0.22 * c.tone : 1 + 0.55 * c.tone;
    for (let q = 0; q < d.length; q += 8) {
      let s = back((age - d[q + 6] * 0.1) / 0.09) * lit; if (s <= 0.02) continue;
      if (st.dry > 0) { s *= clamp((d[q + 7] + 0.06 - st.dry * lf.drop) / 0.06); if (s <= 0.02) continue; }
      let lx = x + d[q] * r; const ly = y + d[q + 1] * r;
      if (st.wind) lx += Math.sin(st.t * 3.1 + d[q + 7] * 40) * 0.9 * st.wind;
      if (lobedLeaf) lobed(path, veins, FIG_LEAF, lx - d[q + 2] * d[q + 4] * lk * s * 0.4, ly - d[q + 3] * d[q + 4] * lk * s * 0.4, d[q + 2], d[q + 3], d[q + 4] * lk * s, d[q + 5]);
      else lens(path, lx, ly, d[q + 2], d[q + 3], d[q + 4] * lk * s, d[q + 5] * lk * s);
      any = true;
    }
    if (any) {
      ctx.fillStyle = toneCss(sp, c, p, dryK, st.turned); ctx.fill(path);
      if (lobedLeaf) { ctx.lineWidth = 0.55; ctx.strokeStyle = 'rgba(20,60,30,0.3)'; ctx.stroke(path); ctx.strokeStyle = 'rgba(235,250,190,0.42)'; ctx.stroke(veins); }
    }
    if (p === 1 && st.fruit > 0.01) for (const f of c.fruits) if (!f.top) paintFruit(ctx, m, c, f, st, x, y, r, present);
  }
  if (st.bloom > 0.01 && c.flowers.length) {
    const F = FLOWER[m.kind], p1 = new Path2D(), p2 = new Path2D(), p3 = new Path2D(); let any = false;
    for (const f of c.flowers) { const s = back((st.bloom - f.h * 0.55) / 0.42) * present * f.sz; if (s > 0.03) { F.add(p1, p2, p3, x + f.ox * r, y + f.oy * r, s, f); any = true; } }
    if (any) { const dim = c.back ? 0.22 : 0; ctx.fillStyle = css(mix(mix(F.c1, F.c1b, c.h2), sp.D, dim)); ctx.fill(p1); ctx.fillStyle = css(mix(F.c2, sp.D, dim)); ctx.fill(p2); ctx.fillStyle = css(F.c3); ctx.fill(p3); }
  }
}
function paintFruit(ctx, m, c, f, st, x, y, r, present) {
  const s = back((st.fruit - f.h * 0.5) / 0.5) * present; if (s <= 0.04) return;
  FRUIT[m.kind](ctx, x + f.ox * r, y + f.oy * r, s, f, smooth((st.fruit - 0.3 - f.h * 0.2) / 0.5));
}

function paintTrunk(ctx, m, st) {
  const sp = m.sp, N = 14, W = m.W * st.tw, g = st.g;
  for (let i = 0; i <= N; i++) {
    const u = i / N, y = -st.hT * u;
    SX[i] = m.xf(u) * st.sx + st.bend(y); SY[i] = y;
    SW[i] = W * 0.5 * (1 - sp.taper * u + sp.flare * Math.pow(1 - u, 6) + (sp.bark === 'gnarl' ? 0.1 * Math.sin(u * 8 + m.ph) * u * (1 - u) * 4 : 0));
  }
  setNormals(N);
  NX[0] = 1; NY[0] = 0; SY[0] = 1.2;                                                     // it stands flat on the ground
  const k = smooth((g - 0.13) / 0.2), base = mix(SHOOT, sp.B[0], k), dark = mix(SHOOT_D, sp.B[1], k), light = mix(SHOOT_L, sp.B[2], k);
  ctx.beginPath(); band(ctx, 0, N, -1, 1); dot(ctx, SX[N], SY[N], SW[N]);
  if (W > 5) { const rw = W * 0.5 * (1 + sp.flare); lens(ctx, SX[0] - rw * 0.55, -W * 0.3, -0.94, 0.34, W * 0.75, W * 0.26); lens(ctx, SX[0] + rw * 0.55, -W * 0.3, 0.94, 0.34, W * 0.75, W * 0.26); }   // two roots
  ctx.fillStyle = css(base); ctx.fill();
  if (W < 1.8) return;
  ctx.beginPath(); band(ctx, 0, N, 0.05, 1); ctx.fillStyle = css(dark, 0.34); ctx.fill();
  ctx.beginPath(); band(ctx, 0, N, 0.48, 1); ctx.fillStyle = css(dark, 0.42); ctx.fill();
  ctx.beginPath(); band(ctx, 0, N, -0.86, -0.42); ctx.fillStyle = css(light, 0.5); ctx.fill();
  ctx.beginPath(); band(ctx, 9, N, -1, 1); ctx.fillStyle = css(dark, 0.22 * smooth((g - 0.3) / 0.3)); ctx.fill();      // the shade of the crown on the top of the trunk
  const a = smooth((W - 4) / 5);
  if (a <= 0.02 && !FINE) return;
  const at = (u, f) => { const q = clamp(u) * N, i = Math.min(N - 1, Math.floor(q)), t = q - i; return [lerp(SX[i] + NX[i] * SW[i] * f, SX[i + 1] + NX[i + 1] * SW[i + 1] * f, t), lerp(SY[i], SY[i + 1], t)]; };
  if (FINE) { ctx.lineCap = 'round'; Fine.bark(ctx, at, W, st.hT, [base, dark, light], sp.bark, rng(m.tuft + 5)); Fine.under(ctx, SX[N], SY[N] - W * 0.2, W * 1.7, 0.5); Fine.under(ctx, SX[0] + W * 0.3, 2, W * 1.1, 0.3); if (a <= 0.02) return; }
  if (sp.bark === 'gnarl') {
    // an old trunk: strands of wood that twist round each other, and a hollow
    for (let j = 0; j < 2; j++) {
      ctx.beginPath();
      for (let i = 0; i <= 20; i++) { const u = i / 20 * 0.96, [px, py] = at(u, (j ? -0.25 : 0.3) + 0.42 * Math.sin(u * 5.2 + m.ph + j * 2.2)); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
      ctx.strokeStyle = css(j ? light : dark, (j ? 0.5 : 0.55) * a); ctx.lineWidth = W * (j ? 0.16 : 0.12); ctx.stroke();
    }
    const kn = m.knots[0], [kx, ky] = at(kn.u, kn.f), kr = W * kn.r;
    ctx.fillStyle = css(sp.B[1], 0.9 * a); ctx.beginPath(); ctx.ellipse(kx, ky, kr * 0.7, kr * 1.25, 0.2, 0, TAU); ctx.fill();
    ctx.strokeStyle = css(sp.B[2], 0.6 * a); ctx.lineWidth = 0.9; ctx.beginPath(); ctx.ellipse(kx, ky, kr * 0.95, kr * 1.55, 0.2, 2.6, 5.4); ctx.stroke();
  }
  ctx.strokeStyle = css(sp.B[1], (sp.bark === 'smooth' ? 0.3 : 0.55) * a); ctx.lineWidth = Math.max(0.6, W * 0.05); ctx.beginPath();
  for (const q of m.marks) {
    if (sp.bark === 'smooth') { const [ax, ay] = at(q.u, q.f * 0.5 - 0.3), [bx, by] = at(q.u + 0.01, q.f * 0.5 + 0.3); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); continue; }
    for (let i = 0; i <= 4; i++) { const [px, py] = at(q.u + q.len * i / 4, q.f * 0.62 + Math.sin(i * 1.7 + q.f * 9) * q.wig); if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); }
  }
  ctx.stroke();
}

function drawBroadleaf(ctx, m, o) {
  const sp = m.sp, g = o.g, Sg = Math.pow(smooth(g), 0.8);
  const hT = lerp(12 * smooth(g / 0.12), m.Hf, Math.pow(clamp((g - 0.1) / 0.9), 0.85)), sx = hT / m.Hf;
  const sw = o.wind > 0 ? o.wind * (Math.sin(o.t * 1.15 + m.ph) * 0.7 + Math.sin(o.t * 2.6 + m.ph * 2.1) * 0.3) : 0;
  const bend = y => (sw && y < 0 ? sw * Math.pow(-y / 100, 1.3) * 5 : 0);
  const bloom = o.bloom * (1 - smooth(o.dry / 0.5)) * (1 - sp.bloomFade * o.fruit);
  const st = { g, Sg, hT, sx, tw: 0.07 + 0.93 * Math.pow(g, 1.3), bend, dry: o.dry, gold: o.gold, wind: o.wind, t: o.t, bloom, fruit: o.fruit * (1 - 0.3 * o.dry), leafK: 1 - sp.leafInBloom * bloom, bare: o.sea === 'winter' && !!FALLS[m.kind], turned: o.sea === 'fall' && FALLS[m.kind] || null };
  let top = hT + 2, wide = 8;
  // where every limb and cluster is by now
  for (const L of m.limbs) { L.e = smooth((g - L.b) / 0.3); L.k = Sg * L.e; L.px = m.xf(L.u0) * sx; L.py = -hT * L.u0; }
  for (const c of m.clusters) {
    const L = c.limb; c.e = L.k > 0 ? smooth((g - c.b) / 0.13) : 0;
    if (c.e <= 0) continue;
    c.ax = L.px + (c.qx - L.x0) * L.k; c.ay = L.py + (c.qy - L.y0) * L.k;
    c.cx = c.ax + (c.x - c.qx) * L.k * c.e; c.cy = c.ay + (c.y - c.qy) * L.k * c.e;
    c.ax += bend(c.ay); c.cx += bend(c.cy);
    c.rr = c.r * (0.5 + 0.5 * Sg) * smooth(c.e * 1.3);
    top = Math.max(top, -c.cy + c.rr + 5); wide = Math.max(wide, Math.abs(c.cx) + c.rr + 5);
  }
  const sh = lerp(7, sp.shadow, Sg) * (1 - 0.12 * o.dry);
  groundShadow(ctx, sh * 0.1, 1.5, sh, Math.max(2.5, sh * 0.19), 0.3);
  for (const c of m.behind) if (c.e > 0) paintCluster(ctx, m, c, st);
  // limbs and twigs
  const pa = new Path2D(), pb = new Path2D(), pc = new Path2D(), lw = 0.25 + 0.75 * g;
  for (const L of m.limbs) {
    if (L.k <= 0.004) continue;
    const k = L.k, y1 = L.py + (L.y1 - L.y0) * k, y2 = L.py + (L.y2 - L.y0) * k, w0 = Math.max(0.9, L.w * lw * Math.sqrt(L.e));
    L.cx1 = L.px + (L.x1 - L.x0) * k + bend(y1); L.cy1 = y1; L.cx2 = L.px + (L.x2 - L.x0) * k + bend(y2); L.cy2 = y2; L.cx0 = L.px + bend(L.py);
    limbPts(L.cx0, L.py, L.cx1, y1, L.cx2, y2, w0, Math.max(0.7, 1.7 * lw), 9);
    band(pa, 0, 9, -1, 1); dot(pa, L.cx0, L.py, w0 * 0.5); shadeBand(pb, 9, 0.05);
  }
  for (const c of m.clusters) {
    if (c.e <= 0) continue;
    const dx = c.cx - c.ax, dy = c.cy - c.ay;
    limbPts(c.ax, c.ay, (c.ax + c.cx) / 2 - dy * c.tb, (c.ay + c.cy) / 2 + dx * c.tb, c.cx, c.cy, Math.max(0.8, 3 * lw), 0.7, 5);
    band(pa, 0, 5, -1, 1);
    for (const s of c.spurs) { pc.moveTo(c.cx, c.cy); pc.lineTo(c.cx + s[0] * c.rr, c.cy + s[1] * c.rr); }
  }
  const kb = smooth((g - 0.13) / 0.2), limbCol = mix(mix(SHOOT, sp.B[0], kb), sp.B[1], 0.22 * kb);
  ctx.fillStyle = css(limbCol); ctx.fill(pa); ctx.fillStyle = css(sp.B[1], 0.5 * kb); ctx.fill(pb);
  ctx.strokeStyle = css(limbCol); ctx.lineWidth = 0.9; ctx.lineCap = 'round'; ctx.stroke(pc);
  if (FINE) for (const L of m.limbs) {                                  // the limbs: lit above, with a few fibres
    if (L.k <= 0.1) continue; const w0 = Math.max(0.9, L.w * lw * Math.sqrt(L.e)), R = rng(Math.floor(L.b * 1e5));
    for (let i = 0; i < 9; i++) { const f = R() * 2 - 1, dark = f > -0.1; ctx.strokeStyle = css(dark ? sp.B[1] : sp.B[2], 0.42 * kb); ctx.lineWidth = 0.3 + 0.4 * R(); const u0 = R() * 0.5, u1 = u0 + 0.2 + R() * 0.3; ctx.beginPath(); for (let k = 0; k <= 5; k++) { const u = lerp(u0, u1, k / 5), px = q2(L.cx0, L.cx1, L.cx2, u), py = q2(L.py, L.cy1, L.cy2, u), o2 = f * w0 * 0.42 * (1 - 0.8 * u); if (k) ctx.lineTo(px + o2, py + o2 * 0.3); else ctx.moveTo(px + o2, py + o2 * 0.3); } ctx.stroke(); }
  }
  seedLeaves(ctx, m.xf(Math.min(1, 11.5 / hT)) * sx, -Math.min(hT * 0.95, 11.5), g, false);
  paintTrunk(ctx, m, st);
  // blossom that sits on the bare limbs (almond)
  if (st.bloom > 0.01 && sp.limbFlowers) {
    const F = FLOWER[m.kind], p1 = new Path2D(), p2 = new Path2D(), p3 = new Path2D();
    for (const L of m.limbs) {
      if (L.e < 0.5) continue;
      for (const f of L.fl) {
        const s = back((st.bloom - f.h * 0.55) / 0.42) * f.sz * smooth((L.e - 0.5) * 2); if (s <= 0.03) continue;
        const u = f.u, a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c2 = u * u;
        if (FINE) fineBlossom(ctx, m.kind, a * L.cx0 + b * L.cx1 + c2 * L.cx2 + f.off * 0.6, a * L.py + b * L.cy1 + c2 * L.cy2 + f.off, s, f, 0, sp.D); else
        F.add(p1, p2, p3, a * L.cx0 + b * L.cx1 + c2 * L.cx2 + f.off * 0.6, a * L.py + b * L.cy1 + c2 * L.cy2 + f.off, s, f);
      }
    }
    ctx.fillStyle = css(mix(F.c1, F.c1b, 0.5)); ctx.fill(p1); ctx.fillStyle = css(F.c2); ctx.fill(p2); ctx.fillStyle = css(F.c3); ctx.fill(p3);
  }
  for (const c of m.front) if (c.e > 0) paintCluster(ctx, m, c, st);
  if (st.fruit > 0.01) for (const c of m.front) if (c.e > 0) { const present = smooth((g - c.b - 0.015) / 0.1); for (const f of c.fruits) if (f.top) paintFruit(ctx, m, c, f, st, c.cx, c.cy, c.rr, present); }
  tuft(ctx, 0, 2 + m.W * st.tw * 0.5, rng(m.tuft), smooth(g / 0.2));
  const pts = [], live = m.front.filter(c => c.e > 0.5), stepBy = Math.max(1, live.length / 12);
  for (let i = 0; i < live.length && pts.length < 12; i += stepBy) { const c = live[Math.floor(i)]; pts.push([c.cx, c.cy]); }
  if (!pts.length) pts.push([m.xf(1) * sx, -hT]);
  return { h: top, w: wide * 2, pts };
}

// ---------- the date palm ----------
const PALM_P = ['2a6a45', '3b8a4c', '63ab59', '9ccd76'].map(rgb), PALM_DRY = ['8a6f3a', 'b39248', 'd3b96c', 'e8d79c'].map(rgb), PALM_DEEP = rgb('1c4f3a');
const PALM_B = ['9b7c56', '6a5137', 'c6aa7e'].map(rgb), PALM_BOOT = rgb('b5884f'), PALM_RIB = rgb('b9c468');
const DATE = ['a85a1c', 'd08427', 'eaa93a'].map(rgb), DATE_GREEN = rgb('b4bb4c');
function buildPalm(kind, sd) {
  const R = rng(sd * 7919 + 60013), flip = R() < 0.5 ? -1 : 1;
  const m = { kind, ph: R() * TAU, H: 158 + R() * 14, lean: flip * (5 + R() * 15), bow: flip * (4 + R() * 9) * (R() < 0.75 ? 1 : -1), W: 13 + R() * 2, fronds: [], bunches: [], boots: [], tuft: sd * 31 + 6 };
  const N = 17, half = (N - 1) / 2;
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, pair = Math.floor((i + 1) / 2), rank = pair / half;      // rank 0 = the upright one in the middle, 1 = the lowest pair
    const a = (i ? side * (0.1 + rank * 1.92) : 0.05 * flip) + (R() - 0.5) * 0.14;
    m.fronds.push({ rank, a, len: (88 - rank * 15) * (0.92 + R() * 0.16), droop: 0.22 + rank * 0.5 + R() * 0.12, b: 0.13 + (1 - rank) * 0.44 + R() * 0.02, back: pair % 2 === 1, h: R(), n: 15,
      lit: clamp(0.5 - Math.sin(a) * 0.45 + Math.cos(a) * 0.25) });
  }
  m.order = m.fronds.slice().sort((p, q) => q.rank - p.rank);                             // the lowest are drawn first, the upright ones over them
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1, strands = [];
    for (let k = 0; k < 10; k++) strands.push({ da: (k / 9 - 0.5) * 1.15 + (R() - 0.5) * 0.1, len: 15 + R() * 8, tone: [0, 1, 2, 3].map(() => Math.floor(R() * 3)) });
    m.bunches.push({ a: side * (0.95 + R() * 0.55), len: (i < 2 ? 24 : 17) + R() * 7, h: i / 4 + R() * 0.2, strands });
  }
  for (let i = 0; i < 9; i++) m.boots.push({ a: (i / 8 - 0.5) * 2.3 + (R() - 0.5) * 0.2, len: 8.5 + R() * 4, up: R() * 9 });
  return m;
}
// the same frond with all its leaflets: long, narrow, folded along the middle, the far row first
function fineFrond(ctx, x0, y0, cx, cy, ex, ey, len, f, dry, hang, fall) {
  const dk = clamp(dry * (0.35 + f.rank * 0.9)), n = Math.max(12, Math.round(len * 0.56)), R = rng(Math.floor(f.h * 1e6) + 3), lmax = len * 0.3, ramp = [[20, 50, 34], mix(PALM_DEEP, [36, 78, 44], 0.5), mix(PALM_P[0], [62, 112, 56], 0.5), mix(PALM_P[1], [82, 142, 68], 0.4), PALM_P[2], PALM_P[3]], dr = [mix(PALM_DRY[0], [60, 44, 24], 0.5), PALM_DRY[0], PALM_DRY[1], PALM_DRY[2], PALM_DRY[3]];
  const rowOf = lower => {
    for (let j = 0; j < n; j++) {
      const h1 = R(), h2 = R(), h3 = R(); if (h1 < fall) continue;
      const tt = 0.12 + 0.88 * (j + 0.5 + (h2 - 0.5) * 0.5) / n, q = 1 - tt, px = q * q * x0 + 2 * q * tt * cx + tt * tt * ex, py = q * q * y0 + 2 * q * tt * cy + tt * tt * ey;
      let tx = 2 * q * (cx - x0) + 2 * tt * (ex - cx), ty = 2 * q * (cy - y0) + 2 * tt * (ey - cy); const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
      const ll = lmax * Math.pow(Math.sin(Math.PI * Math.pow(tt, 0.8)), 0.6) * (0.8 + h3 * 0.34) * (lower ? 0.95 : 1), beta = lerp(1.15, 0.42, tt) + (h1 - 0.5) * 0.22, cb = Math.cos(beta), sb = Math.sin(beta), up = (tx >= 0 ? -1 : 1) * (lower ? -1 : 1);
      let lx = tx * cb - ty * sb * up, ly = tx * sb * up + ty * cb + hang * (lower ? 1.3 : 0.6) + (h3 - 0.5) * 0.2; const l2 = Math.hypot(lx, ly) || 1; lx /= l2; ly /= l2;
      const t = (lower ? 0.3 : 0.56) + 0.34 * (f.lit - 0.5) + (f.back ? -0.24 : 0) + (h2 - 0.5) * 0.22 + 0.16 * (tt - 0.4);
      let col = Fine.own(Fine.tone(ramp, t), h3); if (dk > 0) col = mix(col, Fine.tone(dr, t + 0.12), clamp(dk * (0.7 + 0.6 * h1)));
      Fine.leaf(ctx, px, py, lx, ly, ll, 0.62 + len * 0.0085, col, (tx >= 0 ? 1 : -1) * (0.08 + 0.12 * h2), f.back ? 0 : 0.26);
    }
  };
  if (!f.back) Fine.under(ctx, (x0 + ex) / 2 + 3, (y0 + ey) / 2 + 7, len * 0.5, 0.16);
  rowOf(true); rowOf(false);
  limbPts(x0, y0, cx, cy, ex, ey, 1.5 + len * 0.022, 0.4, 12);
  const rib = mix(mix(PALM_RIB, PALM_DEEP, f.back ? 0.34 : 0.06), PALM_DRY[2], dk);
  ctx.beginPath(); band(ctx, 0, 12, -1, 1); ctx.fillStyle = css(mix(rib, [70, 84, 40], 0.4)); ctx.fill(); ctx.beginPath(); band(ctx, 0, 12, ex >= x0 ? -1 : 0, ex >= x0 ? 0 : 1); ctx.fillStyle = css(mix(rib, [236, 238, 180], 0.22)); ctx.fill();
  return [q2(x0, cx, ex, 0.62), q2(y0, cy, ey, 0.62)];
}
function paintFrond(ctx, x0, y0, a, len, droop, f, dry, wind, t) {
  const dx = Math.sin(a), dy = -Math.cos(a), sgn = a < 0 ? -1 : 1;
  const cx = x0 + dx * len * 0.55, cy = y0 + dy * len * 0.55 - len * 0.17;                  // it arches up, then its end hangs
  const ex = x0 + dx * len * 0.9 + sgn * droop * len * 0.26, ey = y0 + dy * len * 0.9 + droop * len * 0.66;
  const pu = new Path2D(), pl = new Path2D(), n = f.n, lmax = len * 0.27, wl = 1 + len * 0.017, hang = 0.22 + 0.5 * droop, fall = dry * 0.4;
  for (let j = 0; j < n; j++) {
    const tt = 0.13 + 0.87 * (j + 0.5) / n, q = 1 - tt, hj = (f.h * 31 + j * 0.618) % 1;
    const px = q * q * x0 + 2 * q * tt * cx + tt * tt * ex, py = q * q * y0 + 2 * q * tt * cy + tt * tt * ey;
    let tx = 2 * q * (cx - x0) + 2 * tt * (ex - cx), ty = 2 * q * (cy - y0) + 2 * tt * (ey - cy); const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    const ll = lmax * Math.pow(Math.sin(Math.PI * Math.pow(tt, 0.8)), 0.6) * (0.85 + hj * 0.3), beta = lerp(1.15, 0.5, tt), cb = Math.cos(beta), sb = Math.sin(beta);
    const up = tx >= 0 ? -1 : 1, flut = wind ? Math.sin(t * 2.6 + hj * 30) * 0.12 * wind : 0;
    if (hj >= fall) {                                             // the leaflet that faces the sky
      let lx = tx * cb - ty * sb * up, ly = tx * sb * up + ty * cb + hang * 0.6 + flut; const l2 = Math.hypot(lx, ly) || 1;
      lens(pu, px, py, lx / l2, ly / l2, ll, wl);
    }
    if (((hj * 7) % 1) >= fall) {                                 // and the one below it, which hangs more
      let lx = tx * cb + ty * sb * up, ly = -tx * sb * up + ty * cb + hang * 1.3 + flut; const l2 = Math.hypot(lx, ly) || 1;
      lens(pl, px, py, lx / l2, ly / l2, ll * 0.94, wl);
    }
  }
  if (FINE) return fineFrond(ctx, x0, y0, cx, cy, ex, ey, len, f, dry, hang, fall);
  const dk = clamp(dry * (0.35 + f.rank * 0.9)), deep = f.back ? 0.36 : 0;
  let lo = mix(PALM_P[0], PALM_P[1], f.lit * 0.7), hi = mix(PALM_P[1], PALM_P[2], f.lit); if (f.lit > 0.6) hi = mix(hi, PALM_P[3], (f.lit - 0.6) * 1.1);
  lo = mix(mix(lo, PALM_DEEP, deep), PALM_DRY[0], dk); hi = mix(mix(hi, PALM_DEEP, deep), PALM_DRY[f.lit > 0.5 ? 2 : 1], dk);
  ctx.fillStyle = css(lo); ctx.fill(pl); ctx.fillStyle = css(hi); ctx.fill(pu);
  limbPts(x0, y0, cx, cy, ex, ey, 1.2 + len * 0.018, 0.5, 8);
  ctx.beginPath(); band(ctx, 0, 8, -1, 1); ctx.fillStyle = css(mix(mix(PALM_RIB, PALM_DEEP, deep * 0.8), PALM_DRY[3], dk)); ctx.fill();
  return [q2(x0, cx, ex, 0.62), q2(y0, cy, ey, 0.62)];
}
const q2 = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
function paintBunch(ctx, x0, y0, bu, k, fruit, bloom) {
  const fp = back((fruit - bu.h * 0.4) / 0.6) * k, bp = back((bloom - bu.h * 0.4) / 0.6) * k * (1 - smooth(fp * 2));
  if (fp <= 0.03 && bp <= 0.03) return;
  const s = Math.max(fp, bp), sx = Math.sin(bu.a), L = bu.len * s;
  const ex = x0 + sx * L, ey = y0 + L * 0.55, cx = x0 + sx * L * 0.8, cy = y0 - L * 0.32;
  ctx.strokeStyle = fp > bp ? '#e09a36' : '#d6cf90'; ctx.lineWidth = 1.9 * s; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, ex, ey); ctx.stroke();
  const thin = new Path2D(), d = [new Path2D(), new Path2D(), new Path2D()], shine = new Path2D();
  for (const sd of bu.strands) {
    const a = Math.PI / 2 + sd.da + sx * 0.15, l = sd.len * s * (fp > bp ? 1 : 0.62), tx = ex + Math.cos(a) * l, ty = ey + Math.sin(a) * l * 1.05;
    thin.moveTo(ex, ey); thin.quadraticCurveTo(ex + Math.cos(a) * l * 0.6, ey + Math.sin(a) * l * 0.35, tx, ty);
    for (let i = 0; i < 4; i++) {
      const u = 0.34 + i * 0.22, px = lerp(ex, tx, u) + Math.cos(a) * l * 0.12 * (1 - u), py = lerp(ey, ty, u) - (1 - u) * l * 0.1;
      if (fp > bp) { oval(d[sd.tone[i]], px, py, 3.3 * s, 2.1 * s, 1.35 + sd.da * 0.5); dot(shine, px - 0.7 * s, py - 1 * s, 0.6 * s); }
      else { dot(d[0], px, py, 1.05 * s); dot(d[0], px + 1.2 * s, py - 1.1 * s, 0.8 * s); }
    }
  }
  ctx.strokeStyle = fp > bp ? '#e4b04c' : '#dcd69c'; ctx.lineWidth = 0.7; ctx.stroke(thin);
  if (fp > bp && FINE) {                                             // date by date, the near ones over the far ones
    const ripe = smooth((fruit - 0.3 - bu.h * 0.15) / 0.5), R = rng(Math.floor(bu.h * 1e6)), all = [];
    for (const sd of bu.strands) { const a = Math.PI / 2 + sd.da + sx * 0.15, l = sd.len * s, tx = ex + Math.cos(a) * l, ty = ey + Math.sin(a) * l * 1.05; for (let i = 0; i < 7; i++) { const u = 0.26 + i * 0.125; all.push([lerp(ex, tx, u) + Math.cos(a) * l * 0.12 * (1 - u) + (R() - 0.5) * 2.4, lerp(ey, ty, u) - (1 - u) * l * 0.1 + (R() - 0.5) * 1.4, sd.da * 0.6 + (R() - 0.5) * 0.7, R()]); } }
    for (const [px, py, tilt, h] of all) {
      const col = mix(DATE_GREEN, mix(mix(DATE[0], DATE[1], h * 1.2), DATE[2], Math.max(0, h * 2 - 1.2)), ripe); ctx.save(); ctx.translate(px, py); ctx.rotate(tilt); ctx.scale(0.66, 1); Fine.ball(ctx, 0, 0, 2.7 * s, col); ctx.restore();
    }
    Fine.under(ctx, ex + sx * 3 + 5 * s, ey + 13 * s, 13 * s, 0.2);
  } else if (fp > bp) {
    const ripe = smooth((fruit - 0.3 - bu.h * 0.15) / 0.5);
    for (let i = 0; i < 3; i++) { ctx.fillStyle = css(mix(DATE_GREEN, DATE[i], ripe)); ctx.fill(d[i]); }
    ctx.fillStyle = 'rgba(255,236,190,0.6)'; ctx.fill(shine);
  } else { ctx.fillStyle = '#f7f0cc'; ctx.fill(d[0]); }
}
function drawPalm(ctx, m, o) {
  const g = o.g, Sg = Math.pow(smooth(g), 0.8), dry = o.dry, wind = o.wind, t = o.t;
  const h = m.H * Math.pow(smooth((g - 0.18) / 0.82), 1.15), k = h / m.H, W = m.W * smooth((g - 0.12) / 0.3) * (0.62 + 0.38 * g);
  const sw = wind > 0 ? wind * (Math.sin(t * 1.05 + m.ph) * 0.7 + Math.sin(t * 2.3 + m.ph * 2.1) * 0.3) : 0;
  const bend = y => (sw && y < 0 ? sw * Math.pow(-y / 100, 1.4) * 3.2 : 0);
  const bloom = o.bloom * (1 - smooth(dry / 0.5)), fruit = o.fruit * (1 - 0.3 * dry);
  const N = 18, bowX = (m.bow + m.lean * 0.3) * k, topX = m.lean * k;
  const cx = topX + bend(-h), cy = -h - 1.5 * smooth(g / 0.3);
  const sh = lerp(7, 58, Sg);
  groundShadow(ctx, sh * 0.12 + topX * 0.3, 1.5, sh, Math.max(2.5, sh * 0.2), 0.28);
  const pts = []; let top = 4, wide = 8;
  const frond = f => {
    const e = smooth((g - f.b) / 0.25); if (e <= 0.01) return;
    const open = smooth((g - f.b) / 0.36), len = f.len * e * (0.42 + 0.58 * Sg);
    const a = f.a * open + (wind ? Math.sin(t * 1.3 + f.h * 9) * 0.05 * wind * (0.4 + f.rank) + sw * 0.03 : 0);
    const mid = paintFrond(ctx, cx, cy, a, len, f.droop * open + dry * 0.22 * f.rank, f, dry, wind, t);
    if (e > 0.6 && pts.length < 12) pts.push(mid);
    top = Math.max(top, -cy + len * Math.max(0.15, Math.cos(a)) + 4); wide = Math.max(wide, Math.abs(cx) + len * Math.abs(Math.sin(a)) + 6);
  };
  for (const f of m.order) if (f.back) frond(f);
  seedLeaves(ctx, 0, 0, g, true);
  if (h > 0.6 && W > 0.5) {
    for (let i = 0; i <= N; i++) {
      const u = i / N, y = -h * u;
      SX[i] = 2 * (1 - u) * u * bowX + u * u * topX + bend(y); SY[i] = y;
      SW[i] = W * 0.5 * (0.84 + 0.42 * Math.pow(1 - u, 5) + 0.2 * smooth((u - 0.78) / 0.22));
    }
    setNormals(N); NX[0] = 1; NY[0] = 0; SY[0] = 1.2;
    const edge = (s, f) => { const q = clamp(s / h) * N, i = Math.min(N - 1, Math.floor(q)), tt = q - i; return [lerp(SX[i] + NX[i] * SW[i] * f, SX[i + 1] + NX[i + 1] * SW[i + 1] * f, tt), lerp(SY[i], SY[i + 1], tt)]; };
    // the trunk, knobbly where old fronds were cut away; rings are a fixed distance apart, so new ones come at the top as it grows
    ctx.beginPath(); band(ctx, 0, N, -1, 1);
    const rings = []; for (let s = 3.5; s < h - 2.5; s += 5.6) rings.push(s);
    for (const s of rings) { const [lx, ly] = edge(s, -0.96), [rx, ry] = edge(s, 0.96); lens(ctx, lx, ly + 1, -0.5, -0.87, 4.4, 1.9); lens(ctx, rx, ry + 1, 0.5, -0.87, 4.4, 1.9); }
    ctx.fillStyle = css(PALM_B[0]); ctx.fill();
    ctx.beginPath(); band(ctx, 0, N, 0.0, 1); ctx.fillStyle = css(PALM_B[1], 0.3); ctx.fill();
    ctx.beginPath(); band(ctx, 0, N, 0.45, 1); ctx.fillStyle = css(PALM_B[1], 0.42); ctx.fill();
    ctx.beginPath(); band(ctx, 0, N, -0.82, -0.38); ctx.fillStyle = css(PALM_B[2], 0.5); ctx.fill();
    ctx.beginPath(); band(ctx, 13, N, -1, 1); ctx.fillStyle = css(PALM_B[1], 0.3 * smooth(k * 3)); ctx.fill();
    const dark = new Path2D(), light = new Path2D();
    for (const s of rings) {
      const [lx, ly] = edge(s, -1), [rx, ry] = edge(s, 1), mx = (lx + rx) / 2, sag = 1.6 + W * 0.06;
      dark.moveTo(lx, ly); dark.quadraticCurveTo(mx, (ly + ry) / 2 + sag * 2, rx, ry);
      light.moveTo(lx + 0.8, ly - 1.5); light.quadraticCurveTo(mx, (ly + ry) / 2 + sag * 2 - 1.5, rx - W * 0.45, (ly + ry) / 2 + sag * 0.5 - 1.5);
    }
    if (FINE) {                                                        // the scales where the old fronds were cut: rows of them, set between each other
      const R = rng(m.tuft + 3), across = Math.max(3, Math.round(W / 3.1));
      rings.forEach((s, j) => {
        for (let i = -1; i <= across; i++) {
          const f0 = ((i + (j % 2 ? 0.5 : 0)) / across) * 2 - 1, f1 = f0 + 2 / across, fm = (f0 + f1) / 2; if (fm < -1.05 || fm > 1.05) continue;
          const A = edge(s + 1.4, clamp(f0, -1, 1)), B = edge(s + 1.4, clamp(f1, -1, 1)), T = edge(s + 6.6 + R(), clamp(fm, -1, 1)), M = edge(s - 1.6, clamp(fm, -1, 1)), lit = clamp(0.62 - 0.62 * (fm + 0.35) - 0.3 * Math.max(0, -fm - 0.6)) * (0.85 + 0.3 * R());
          const col = mix(mix(PALM_B[1], [52, 38, 26], 0.25), mix(PALM_B[0], PALM_B[2], 0.5), lit), g2 = ctx.createLinearGradient(T[0], T[1], M[0], M[1]); g2.addColorStop(0, css(mix(col, [40, 28, 18], 0.5))); g2.addColorStop(0.45, css(col)); g2.addColorStop(0.9, css(mix(col, [236, 214, 172], 0.26))); g2.addColorStop(1, css(mix(col, [40, 28, 18], 0.4)));
          ctx.fillStyle = g2; ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.quadraticCurveTo(lerp(A[0], T[0], 0.4), lerp(A[1], T[1], 0.7), T[0], T[1]); ctx.quadraticCurveTo(lerp(B[0], T[0], 0.4), lerp(B[1], T[1], 0.7), B[0], B[1]); ctx.quadraticCurveTo(M[0], M[1] + 0.8, A[0], A[1]); ctx.fill();
          ctx.strokeStyle = css(PALM_B[1], 0.5); ctx.lineWidth = 0.3; ctx.beginPath(); for (let k = 0; k < 3; k++) { const u = (k + 0.5) / 3; ctx.moveTo(lerp(A[0], B[0], u), lerp(A[1], B[1], u)); ctx.lineTo(lerp(lerp(A[0], B[0], u), T[0], 0.5), lerp(A[1], T[1], 0.55)); } ctx.stroke();      // fibres
        }
      });
      const [gx, gy] = edge(h - 4, 0); Fine.under(ctx, gx, gy + 4, W * 1.9, 0.4 * smooth(k * 3));            // the shade of the crown
    }
    ctx.lineWidth = 0.9; ctx.strokeStyle = css(PALM_B[1], FINE ? 0 : 0.6); ctx.stroke(dark); ctx.strokeStyle = css(PALM_B[2], FINE ? 0 : 0.45); ctx.stroke(light);
    // the stubs of cut fronds under the crown
    const bk = smooth((k - 0.12) / 0.3);
    if (bk > 0.02) for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      m.boots.forEach((b, i) => { if ((i % 2) !== pass) return; const [bx, by] = edge(h - 2 - b.up * bk, clamp(b.a * 0.75, -0.95, 0.95)); lens(ctx, bx, by, Math.sin(b.a), -Math.cos(b.a), b.len * bk, 4.2 * bk); });
      ctx.fillStyle = css(pass ? mix(PALM_BOOT, PALM_B[1], 0.35) : PALM_BOOT); ctx.fill();
    }
    top = Math.max(top, h + 4);
  }
  const ready = smooth((g - 0.55) / 0.3);
  if (ready > 0.02 && (fruit > 0.01 || bloom > 0.01)) for (const bu of m.bunches) paintBunch(ctx, cx + Math.sin(bu.a) * 3, cy + 3, bu, ready, fruit, bloom);
  for (const f of m.order) if (!f.back) frond(f);
  tuft(ctx, 0, 3 + W * 0.5, rng(m.tuft), smooth(g / 0.2));
  if (!pts.length) pts.push([cx, cy - 6]);
  return { h: top, w: wide * 2, pts };
}

// ---------- the cypress ----------
const CYP_P = ['173f33', '235a40', '3a7b50', '67a468'].map(rgb), CYP_DEEP = rgb('0f2e2a'), CYP_DRY = ['4d4526', '6e6230', '8f8040', 'b3a35c'].map(rgb), CYP_B = ['6e5238', '4a3626', '9a7a58'].map(rgb);
const cypProfile = u => Math.pow(Math.max(0, Math.sin(Math.PI * (0.07 + 0.93 * Math.pow(clamp(u), 0.6)))), 0.8);
// a flame of foliage: from its foot (x, y) along (c, s), curling a little
function flame(p, x, y, c, s, len, wid, curl) {
  const px = -s, py = c, tx = x + c * len + px * curl * len * 0.3, ty = y + s * len + py * curl * len * 0.3;
  p.moveTo(x - px * wid * 0.5, y - py * wid * 0.5);
  p.quadraticCurveTo(x - px * wid + c * len * 0.5, y - py * wid + s * len * 0.5, tx, ty);
  p.quadraticCurveTo(x + px * wid * 0.9 + c * len * 0.45, y + py * wid * 0.9 + s * len * 0.45, x + px * wid * 0.5, y + py * wid * 0.5);
  p.closePath();
}
function buildCypress(kind, sd) {
  const R = rng(sd * 7919 + 70001), m = { kind, ph: R() * TAU, H: 222 + R() * 22, W: 22 + R() * 5, lean: (R() - 0.5) * 9, curl: (R() - 0.5) * 12, rows: [], wob: [R() * TAU, R() * TAU], tuft: sd * 31 + 7 };
  const ROWS = 34;
  for (let r = 0; r < ROWS; r++) {
    const u = 1 - (r + 0.2) / ROWS * 0.99, w = cypProfile(u), n = Math.max(1, Math.round(1.4 + w * 6.4)), row = { u, tufts: [] };
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? (R() - 0.5) * 0.3 : (i / (n - 1) * 2 - 1) * 0.9 + (R() - 0.5) * 0.25, h = R();
      const light = -f * 0.8 + (h - 0.5) * 0.7 + (r % 2 ? 0.08 : -0.08);
      row.tufts.push({ f, h, du: (R() - 0.5) * 0.02, len: 0.074 * (0.8 + R() * 0.5), wid: 0.34 + R() * 0.12, curl: (R() - 0.5) * 0.5 + f * 0.25, tone: light > 0.6 ? 3 : light > 0.12 ? 2 : light > -0.35 ? 1 : 0 });
    }
    m.rows.push(row);
  }
  return m;
}
function drawCypress(ctx, m, o) {
  const g = o.g, dry = o.dry;
  const hC = lerp(12 * smooth(g / 0.12), m.H, Math.pow(clamp((g - 0.1) / 0.9), 1.05)), k = hC / m.H, wC = m.W * Math.pow(k, 0.75), foot = hC * 0.045;
  const sw = o.wind > 0 ? o.wind * (Math.sin(o.t * 1.1 + m.ph) * 0.7 + Math.sin(o.t * 2.4 + m.ph * 2.1) * 0.3) : 0;
  const yAt = u => -(foot + (hC - foot) * u);
  const axis = u => (m.lean * Math.sin(Math.PI * u * 0.9) * 0.6 + m.curl * u * u * u * 0.5) * k + (sw ? sw * Math.pow(-yAt(u) / 100, 1.5) * 2.6 : 0);
  const grown = u => smooth((g - 0.115 - u * 0.2) / 0.07);                               // the green climbs the young stem
  const wAt = u => wC * cypProfile(u) * (1 + 0.07 * Math.sin(u * 23 + m.wob[0]) + 0.05 * Math.sin(u * 51 + m.wob[1]));
  groundShadow(ctx, 2 + wC * 0.25, 1.5, lerp(6, 34, k), lerp(2.5, 6.5, k), 0.3);
  // the stem
  const kb = smooth((g - 0.13) / 0.2), sw0 = 1.5 + 7 * Math.pow(g, 1.2);
  limb(ctx, 0, 1.2, axis(0.2) * 0.5, yAt(0.3), axis(1), -hC, sw0, 0.7, css(mix(SHOOT, CYP_B[0], kb)), css(mix(SHOOT_D, CYP_B[1], kb), 0.5), 10);
  seedLeaves(ctx, 0, -Math.min(hC * 0.95, 11.5), g, false);
  if (g > 0.115) {
    const M = 26, deep = mix(CYP_DEEP, [58, 50, 30], dry * 0.6);
    ctx.beginPath();
    for (let i = 0; i <= M; i++) { const u = i / M, x = axis(u) - wAt(u) * 0.88 * grown(u), y = yAt(u); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    for (let i = M; i >= 0; i--) { const u = i / M; ctx.lineTo(axis(u) + wAt(u) * 0.88 * grown(u), yAt(u)); }
    ctx.closePath(); ctx.fillStyle = css(deep); ctx.fill();
    for (const row of m.rows) {
      const paths = [null, null, null, null];
      for (const tf of row.tufts) {
        const u = row.u + tf.du; let pop = back((g - 0.12 - u * 0.2 - tf.h * 0.03) / 0.09); if (pop <= 0.02) continue;
        if (dry > 0 && tf.h < dry * 0.3) pop *= 1 - 0.65 * clamp((dry * 0.3 - tf.h) / 0.05);
        const a = -Math.PI / 2 + tf.f * 0.42 + tf.curl * 0.2 + (sw ? sw * 0.04 : 0), len = hC * tf.len * pop, p = paths[tf.tone] || (paths[tf.tone] = new Path2D());
        if (FINE) {                                                      // a spray of small scaly twigs instead of one flame
          const R = rng(Math.floor(tf.h * 1e6) + 11), x0 = axis(u) + tf.f * wAt(u) * 0.8, y0 = yAt(u) + len * 0.15; if (tf.f > -0.2) Fine.under(ctx, x0 + 1.5, y0 + 1.5, len * 0.62, 0.12);
          for (let k = 0; k < 26; k++) {
            const r1 = R(), r2 = R(), sx = (r1 - 0.5) * len * tf.wid * 1.9, side = clamp(tf.f + (r1 - 0.5) * 0.5, -1, 1), aa = a + (r1 - 0.5) * 0.7 + side * 0.06, L = len * (0.24 + 0.34 * R()), t = clamp(0.48 - 0.42 * side - 0.22 * Math.max(0, -side - 0.7) + (r2 - 0.5) * 0.4 + 0.16 * (k / 26 - 0.5)), dk = clamp(dry * (0.55 + u * 0.3 + t * 0.24));
            let col = Fine.own(Fine.tone([[22, 50, 28], [36, 74, 42], [52, 98, 54], [84, 136, 70], [136, 182, 102]], t), r2); if (dk > 0) col = mix(col, Fine.tone(CYP_DRY, t), dk);
            Fine.leaf(ctx, x0 + sx, y0 - r2 * len * 0.85, Math.cos(aa), Math.sin(aa), L, L * 0.17, col, (R() - 0.5) * 0.5, 0);
          }
          continue;
        }
        flame(p, axis(u) + tf.f * wAt(u) * 0.84, yAt(u) + len * 0.15, Math.cos(a), Math.sin(a), len, len * tf.wid, tf.curl);
      }
      for (let i = 0; i < 4; i++) if (paths[i]) { ctx.fillStyle = css(mix(CYP_P[i], CYP_DRY[i], clamp(dry * (0.55 + row.u * 0.3 + i * 0.08)))); ctx.fill(paths[i]); }
    }
  }
  tuft(ctx, 0, 3 + sw0 * 0.4, rng(m.tuft), smooth(g / 0.2));
  const pts = []; if (g > 0.2) for (let i = 0; i < 10; i++) { const u = 0.15 + i * 0.085; pts.push([axis(u) + (i % 2 ? 0.6 : -0.6) * wAt(u), yAt(u)]); } else pts.push([0, -hC]);
  return { h: hC + 3, w: Math.max(16, wC * 2.3), pts };
}

// ---------- the grape vine on its wooden frame ----------
const WOOD = ['b48d60', '7d5c3c', 'd8b684'].map(rgb), WOOD_BACK = ['8f6e4a', '644a31', 'ab8862'].map(rgb), VINE_B = ['7a5a3e', '4f3927', 'a3825c'].map(rgb);
const VINE_P = ['3f7f33', '5c9e3c', '86bd4c', 'bcde74'].map(rgb), VINE_DRY = ['8f2f22', 'c4522a', 'e09a35', 'f0cd68'].map(rgb);
const GRAPE = ['3a1c58', '5e3187', '8d60ba'].map(rgb), GRAPE_GREEN = rgb('a9c65c');
const PX = 46, PH = 104, VINE_T = 66;                  // the posts stand PX to each side and are PH high; the trunk forks at VINE_T
function buildVine(kind, sd) {
  const R = rng(sd * 7919 + 80021), flip = R() < 0.5 ? -1 : 1;
  const m = { kind, ph: R() * TAU, flip, paths: [], leaves: [], bunches: [], tendrils: [], tuft: sd * 31 + 8 };
  const mk = (n, fn, parent, at) => { const x = new Float32Array(n), y = new Float32Array(n); for (let i = 0; i < n; i++) { const p = fn(i / (n - 1)); x[i] = p[0]; y[i] = p[1]; } const path = { x, y, n, parent, at, prog: 0 }; m.paths.push(path); return path; };
  const at = (path, s) => { const q = clamp(s) * (path.n - 1), i = Math.min(path.n - 2, Math.floor(q)), t = q - i; return [lerp(path.x[i], path.x[i + 1], t), lerp(path.y[i], path.y[i + 1], t), path.x[i + 1] - path.x[i], path.y[i + 1] - path.y[i]]; };
  m.at = at;
  // the trunk winds up its cane to the fork
  const tw = 3.4 + R() * 1.2, trunk = mk(16, u => [flip * tw * Math.sin(u * 8.6) * smooth(u * 2.5) * (1 - 0.5 * u), -VINE_T * u], null, 0);
  const fx = trunk.x[15], fy = trunk.y[15];
  m.trunk = trunk; m.arms = [];
  for (const d of [-1, 1]) {
    // each arm leaves the fork, reaches the beam near its middle, runs out along it and hangs over the end
    const j = () => (R() - 0.5) * 3, sx = d * 15 + j(), sy = -107.5 + j() * 0.3, ex = d * 57 + j(), ey = -109.5, c1x = fx + d * 2 + j(), hx = d * 67 + j(), hy = -92 + j() * 2;
    const arm = mk(30, s => {
      if (s <= 0.3) { const t = s / 0.3; return [q2(fx, c1x, sx, t), q2(fy, -99, sy, t)]; }
      if (s <= 0.86) { const t = (s - 0.3) / 0.56; return [lerp(sx, ex, t), lerp(sy, ey, t) - Math.sin(t * Math.PI * 2) * 1.1]; }
      const t = (s - 0.86) / 0.14; return [q2(ex, d * 66, hx, t), q2(ey, -108, hy, t)];
    }, null, 0);
    arm.d = d; m.arms.push(arm);
    // side shoots: some hang, some lie over the top
    [0.34, 0.46, 0.58, 0.7, 0.8, 0.95].forEach((s, i) => {
      const A = at(arm, s), hangs = i % 2 === 0 || s > 0.9, L = hangs ? 15 + R() * 15 : 12 + R() * 6, dd = (R() < 0.5 ? -1 : 1) * (s > 0.9 ? d : 1), up = 5 + R() * 3;
      const sh = hangs ? mk(8, t => [q2(A[0], A[0] + dd * 5, A[0] + dd * (2 + L * 0.3), t), q2(A[1], A[1] + L * 0.45, A[1] + L, t)], arm, s)
        : mk(8, t => [q2(A[0], A[0] + d * 6, A[0] + d * L, t), q2(A[1], A[1] - 10, A[1] - up, t)], arm, s);
      sh.hangs = hangs;
    });
  }
  // leaves along every path, turn and turn about
  const leaf = (path, s, side, k) => {
    const A = at(path, s), tl = Math.hypot(A[2], A[3]) || 1, nx = -A[3] / tl, ny = A[2] / tl, off = (2 + R() * 4.5) * side;
    const x = A[0] + nx * off, y = A[1] + ny * off - (path.hangs ? 0 : 1.5);
    const dir = Math.atan2(ny * side * 0.6 + 0.75 + (y < -104 ? -1.1 : 0), nx * side * 0.6 + (R() - 0.5) * 0.8);
    m.leaves.push({ path, s, x, y, c: Math.cos(dir), sn: Math.sin(dir), size: (11.5 + R() * 4.5) * k, q: 0.72 + R() * 0.28, h: R(), coat: 0 });
  };
  [0.45, 0.66, 0.84, 0.97].forEach((s, i) => leaf(trunk, s, i % 2 ? 1 : -1, 0.8));
  for (const p of m.paths) {
    if (p === trunk) continue;
    const n = p.parent ? 3 + (p.hangs ? 1 : 0) : 19;
    for (let i = 0; i < n; i++) leaf(p, (p.parent ? 0.3 : 0.1) + (p.parent ? 0.7 : 0.88) * (i + R() * 0.5) / n, i % 2 ? 1 : -1, p.parent ? 0.88 : 1);
  }
  // behind, in the middle, in front: the leaves high up and to the left catch the light
  for (const l of m.leaves) { const v = l.h + (l.y < -100 ? 0.25 : 0) - l.x * 0.004; l.coat = l.h < 0.26 ? 0 : v > 0.78 ? 2 : 1; }
  m.leaves.sort((a, b) => a.coat - b.coat || a.y - b.y);
  // the bunches hang under the arms
  for (const arm of m.arms) [0.36, 0.5, 0.64].forEach(s => {
    const A = at(arm, s + (R() - 0.5) * 0.06), berries = [], rows = [4, 4, 3, 3, 2, 1];
    rows.forEach((n, r) => { for (let i = 0; i < n; i++) berries.push([(i - (n - 1) / 2) * 4.5 + (R() - 0.5) * 1.2, 4 + r * 3.9 + (R() - 0.5), R()]); });
    m.bunches.push({ arm, s, x: A[0] + (R() - 0.5) * 3, y: A[1] + 2.5, h: R(), hue: R(), berries });
  });
  for (const arm of m.arms) [0.2, 0.43, 0.6, 0.9].forEach(s => { const A = at(arm, s); m.tendrils.push({ arm, s, x: A[0], y: A[1], d: R() < 0.5 ? -1 : 1, r: 3.2 + R() * 2.4, a: R() * TAU, down: R() < 0.6 }); });
  return m;
}
// the part of a path that has grown so far, as a tapering stem
function stemSoFar(pa, pb, path, prog, w0, w1) {
  if (prog <= 0.01) return;
  const q = clamp(prog) * (path.n - 1), last = Math.min(path.n - 2, Math.floor(q)), t = q - last, n = last + 1;
  for (let i = 0; i <= last; i++) { SX[i] = path.x[i]; SY[i] = path.y[i]; }
  SX[n] = lerp(path.x[last], path.x[last + 1], t); SY[n] = lerp(path.y[last], path.y[last + 1], t);
  for (let i = 0; i <= n; i++) SW[i] = lerp(w0, w1, i / n) * 0.5;
  setNormals(n); band(pa, 0, n, -1, 1); dot(pa, SX[0], SY[0], w0 * 0.5); if (pb) shadeBand(pb, n, 0.1);
}
function paintFrame(ctx, hP, raf, behind) {
  const C = behind ? WOOD_BACK : WOOD, ox = behind ? 9 : 0, oy = behind ? -6 : 0;
  if (behind) {
    for (const d of [-1, 1]) { ctx.fillStyle = css(C[0]); ctx.fillRect(d * PX + ox - 2.4, oy - hP, 4.8, hP + 1); ctx.fillStyle = css(C[1], 0.5); ctx.fillRect(d * PX + ox + 0.6, oy - hP, 1.8, hP + 1); }
    ctx.fillStyle = css(C[0]); ctx.fillRect(-PX - 9 + ox, oy - hP - 6, PX * 2 + 18, 5.5); ctx.fillStyle = css(C[1], 0.45); ctx.fillRect(-PX - 9 + ox, oy - hP - 2.4, PX * 2 + 18, 2);
    return;
  }
  // the rafters lie from the beam in front to the beam behind
  for (let i = 0; i < 7; i++) {
    const s = back((raf - i * 0.1) / 0.3); if (s <= 0.02) continue;
    const x = -48 + i * 16, y = -hP - 7;
    ctx.fillStyle = css(WOOD[2]); ctx.beginPath(); ctx.moveTo(x - 2.4, y); ctx.lineTo(x + 2.4, y); ctx.lineTo(x + 2.4 + 9 * s, y - 6 * s); ctx.lineTo(x - 2.4 + 9 * s, y - 6 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(WOOD[1], 0.55); ctx.beginPath(); ctx.moveTo(x + 2.4, y); ctx.lineTo(x + 2.4 + 9 * s, y - 6 * s); ctx.lineTo(x + 2.4 + 9 * s, y - 6 * s + 1.6); ctx.lineTo(x + 2.4, y + 1.6); ctx.closePath(); ctx.fill();
  }
  for (const d of [-1, 1]) {
    const x = d * PX;
    ctx.strokeStyle = css(WOOD[1]); ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(x, -hP + Math.min(24, hP * 0.3)); ctx.lineTo(x - d * Math.min(20, hP * 0.25), -hP + 1); ctx.stroke();    // the brace
    ctx.fillStyle = css(WOOD[0]); ctx.fillRect(x - 3.2, -hP, 6.4, hP + 1.2);
    ctx.fillStyle = css(WOOD[1], 0.5); ctx.fillRect(x + 0.9, -hP, 2.3, hP + 1.2);
    ctx.fillStyle = css(WOOD[2], 0.6); ctx.fillRect(x - 3.2, -hP, 1.3, hP + 1.2);
    ctx.strokeStyle = css(WOOD[1], 0.45); ctx.lineWidth = 0.6; ctx.beginPath(); for (let i = 0; i < 4; i++) { const yy = -hP * (0.12 + i * 0.23); ctx.moveTo(x - 1.2 + (i % 2), yy); ctx.lineTo(x - 0.8 + (i % 2), yy - hP * 0.12); } ctx.stroke();
    ctx.fillStyle = css(WOOD[1]); ctx.fillRect(x - 4.4, -1.6, 8.8, 3);
  }
  const y = -hP - 7, x0 = -PX - 11, w = PX * 2 + 22;
  ctx.fillStyle = css(WOOD[0]); ctx.fillRect(x0, y, w, 7.4);
  ctx.fillStyle = css(WOOD[1], 0.5); ctx.fillRect(x0, y + 4.6, w, 2.8);
  ctx.fillStyle = css(WOOD[2], 0.75); ctx.fillRect(x0, y, w, 1.3);
  ctx.fillStyle = css(WOOD[2]); ctx.fillRect(x0, y + 1.2, 2.6, 5); ctx.fillStyle = css(WOOD[1], 0.8); ctx.fillRect(x0 + w - 2.6, y + 1.2, 2.6, 5);
  ctx.strokeStyle = css(WOOD[1], 0.4); ctx.lineWidth = 0.6; ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.moveTo(x0 + 8 + i * 22, y + 2.8 + (i % 2)); ctx.lineTo(x0 + 22 + i * 22, y + 3 + (i % 2)); } ctx.stroke();
}
function drawVine(ctx, m, o) {
  const g = o.g, dry = o.dry, wind = o.wind, t = o.t;
  const bloom = o.bloom * (1 - smooth(dry / 0.5)) * (1 - 0.85 * o.fruit), fruit = o.fruit * (1 - 0.25 * dry);
  const hP = PH * back((g - 0.15) / 0.22), raf = clamp((g - 0.36) / 0.2), cane = smooth((g - 0.09) / 0.12);
  const pT = lerp(0.18 * smooth(g / 0.12), 1, smooth((g - 0.12) / 0.28)), pA = Math.pow(smooth((g - 0.38) / 0.42), 0.9);
  m.trunk.prog = pT; for (const p of m.paths) if (p !== m.trunk) p.prog = p.parent ? smooth((p.parent.prog - p.at - 0.03) / 0.22) : pA;
  groundShadow(ctx, 6, 1.5, lerp(8, 66, smooth((g - 0.15) / 0.3)), lerp(2.5, 9, smooth((g - 0.15) / 0.3)), 0.24);
  if (hP > 1) paintFrame(ctx, hP, raf, true);
  const leafAt = (l, coat) => {
    if (l.coat !== coat || o.sea === 'winter') return 0;
    let s = back((l.path.prog - l.s - 0.02) / 0.09); if (s <= 0.02) return 0;
    if (dry > 0) s *= clamp((l.h + 0.06 - dry * 0.48) / 0.06);
    return s;
  };
  const coatOf = coat => {
    const path = new Path2D(), veins = new Path2D(), groups = [[], [], []]; let any = false;
    for (const l of m.leaves) { const s = leafAt(l, coat); if (s > 0.02) groups[Math.floor(l.h * 2.99)].push([l, s]); }
    if (FINE) for (const l of m.leaves) {
      const s = leafAt(l, coat); if (s <= 0.02) continue;
      const h2 = (l.h * 91.7) % 1, t = [0.16, 0.5, 0.8][coat] + (h2 - 0.5) * 0.28 - l.x * 0.0016 + (l.y < -100 ? 0.08 : -0.05), dk = clamp(Math.max(dry, o.gold) * (0.75 + 0.5 * h2));
      let col = Fine.own(Fine.tone([[26, 62, 40], VINE_P[0], VINE_P[1], VINE_P[2], VINE_P[3]], t), (l.h * 37.3) % 1); if (dk > 0) col = mix(col, Fine.tone(o.sea === 'fall' ? FALLS.vine : VINE_DRY, t * 0.7 + h2 * 0.3), dk);
      if (coat) Fine.under(ctx, l.x + 1.6, l.y + 2.6, l.size * 0.62, 0.22);
      Fine.lobedLeaf(ctx, VINE_LEAF, VEINS, l.x - l.c * l.size * s * 0.35, l.y - l.sn * l.size * s * 0.35, l.c, l.sn, l.size * s, l.q, col);
    }
    groups.forEach((list, k) => {
      if (!list.length) return;
      const p = new Path2D(), v = new Path2D();
      for (const [l, s] of list) { const fl = wind ? Math.sin(t * 2.2 + l.h * 30) * 0.9 * wind : 0; lobed(p, v, VINE_LEAF, l.x + fl - l.c * l.size * s * 0.35, l.y - l.sn * l.size * s * 0.35, l.c, l.sn, l.size * s, l.q); }
      if (FINE) return;
      const base = coat === 0 ? mix(VINE_P[0], [30, 78, 50], 0.35 + k * 0.1) : coat === 1 ? mix(VINE_P[0], VINE_P[1], 0.45 + k * 0.3) : mix(VINE_P[2], VINE_P[3], k * 0.3);
      const aut = mix(VINE_DRY[(k + coat) % 4], VINE_DRY[(k + coat + 1) % 4], 0.4);
      ctx.fillStyle = css(mix(base, coat === 0 ? mix(aut, [70, 30, 24], 0.35) : aut, clamp(Math.max(dry, o.gold) * (0.8 + k * 0.2)))); ctx.fill(p);
      ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(24,62,28,0.3)'; ctx.stroke(p); ctx.strokeStyle = coat === 0 ? 'rgba(200,230,150,0.22)' : 'rgba(240,252,200,0.42)'; ctx.stroke(v);
    });
  };
  coatOf(0);
  // the cane the young vine is tied to
  if (cane > 0.02) { ctx.strokeStyle = '#c9b47c'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(1.6, 1); ctx.lineTo(1.6, -74 * cane); ctx.stroke(); }
  if (hP > 1) paintFrame(ctx, hP, raf, false);
  seedLeaves(ctx, 0, -Math.min(VINE_T * pT * 0.95, 11.5), g, false);
  // the wood of the vine
  const kb = smooth((g - 0.14) / 0.2), pa = new Path2D(), pb = new Path2D();
  stemSoFar(pa, pb, m.trunk, pT, 1.7 + 5.6 * g, 1.2 + 2.6 * g);
  for (const p of m.paths) if (p !== m.trunk) stemSoFar(pa, p.parent ? null : pb, p, p.prog, p.parent ? 0.9 + 0.9 * g : 1.1 + 3.4 * g, 0.7);
  ctx.fillStyle = css(mix(SHOOT, VINE_B[0], kb)); ctx.fill(pa); ctx.fillStyle = css(mix(SHOOT_D, VINE_B[1], kb), 0.5); ctx.fill(pb);
  if (g > 0.3) {                                                    // the twist of the old wood
    ctx.strokeStyle = css(VINE_B[1], 0.5 * smooth((g - 0.3) / 0.3)); ctx.lineWidth = 0.7; ctx.beginPath();
    for (let i = 1; i < 13; i += 2) { const A = m.at(m.trunk, i / 14 * pT), w = 1.2 + 2.4 * g; ctx.moveTo(A[0] - w * 0.6, A[1] + 2.5); ctx.lineTo(A[0] + w * 0.5, A[1] - 2.5); }
    ctx.stroke();
  }
  if (cane > 0.5 && g > 0.2) { ctx.strokeStyle = '#e9dcb0'; ctx.lineWidth = 0.9; ctx.beginPath(); for (const u of [0.35, 0.75]) { if (pT < u) continue; const A = m.at(m.trunk, u); ctx.moveTo(A[0] - 3, A[1]); ctx.lineTo(1.6 + 2, A[1] - 1); } ctx.stroke(); }
  // tendrils
  ctx.strokeStyle = css(mix(rgb('9ccf5e'), VINE_DRY[2], dry)); ctx.lineWidth = 0.7; ctx.beginPath();
  for (const td of m.tendrils) {
    const s = smooth((td.arm.prog - td.s - 0.05) / 0.15); if (s <= 0.02) continue;
    const cx = td.x + td.d * td.r * 0.6, cy = td.y + (td.down ? 1 : -1) * td.r * 1.2;
    ctx.moveTo(td.x, td.y);
    for (let i = 0; i <= 18 * s; i++) { const a = td.a + i * 0.42 * td.d, r = td.r * (1 - i / 22); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.9); }
  }
  ctx.stroke();
  coatOf(1);
  // grapes, or the small pale blossom that comes before them
  for (const bu of m.bunches) {
    const there = smooth((bu.arm.prog - bu.s - 0.08) / 0.15), fp = back((fruit - bu.h * 0.4) / 0.6) * there, bp = back((bloom - bu.h * 0.4) / 0.6) * there * (1 - smooth(fp * 2));
    if (fp <= 0.04 && bp <= 0.04) continue;
    const x = bu.x + (wind ? Math.sin(t * 1.7 + bu.h * 20) * 1.2 * wind : 0), s = Math.max(fp, bp) * (fp > bp ? 1 : 0.55);
    ctx.strokeStyle = '#7d8a3e'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(bu.x, bu.y - 2.5); ctx.lineTo(x, bu.y + 4 * s); ctx.stroke();
    const p0 = new Path2D(), p1 = new Path2D(), p2 = new Path2D();
    for (const b of bu.berries) { const bx = x + b[0] * s, by = bu.y + b[1] * s, r = (2.5 + b[2] * 0.5) * s; dot(p0, bx, by, r); dot(p1, bx - r * 0.16, by - r * 0.16, r * 0.78); dot(p2, bx - r * 0.38, by - r * 0.42, r * 0.26); }
    if (fp > bp && FINE) {
      const ripe = smooth((fruit - 0.3 - bu.h * 0.2) / 0.5), tint = bu.hue < 0.3 ? [70, 30, 100] : bu.hue > 0.75 ? [110, 36, 96] : GRAPE[1];
      for (const b of bu.berries) Fine.ball(ctx, x + b[0] * s, bu.y + b[1] * s, (2.6 + b[2] * 0.6) * s, mix(GRAPE_GREEN, mix(mix(GRAPE[1], tint, 0.5), [150, 130, 190], b[2] * 0.25), ripe));
      Fine.under(ctx, x + 5 * s, bu.y + 13 * s, 13 * s, 0.24);
    } else if (fp > bp) {
      const ripe = smooth((fruit - 0.3 - bu.h * 0.2) / 0.5), tint = bu.hue < 0.3 ? [70, 30, 100] : bu.hue > 0.75 ? [110, 36, 96] : GRAPE[1];
      ctx.fillStyle = css(mix(mix(GRAPE_GREEN, [90, 120, 50], 0.5), GRAPE[0], ripe)); ctx.fill(p0);
      ctx.fillStyle = css(mix(GRAPE_GREEN, mix(GRAPE[1], tint, 0.5), ripe)); ctx.fill(p1);
      ctx.fillStyle = css(mix([230, 240, 190], [206, 180, 236], ripe), 0.85); ctx.fill(p2);
    } else { ctx.fillStyle = '#c9d98c'; ctx.fill(p0); ctx.fillStyle = '#eef3c4'; ctx.fill(p1); }
  }
  coatOf(2);
  tuft(ctx, 0, 4, rng(m.tuft), smooth(g / 0.2));
  const pts = []; for (const l of m.leaves) if (pts.length < 12 && l.coat === 2 && leafAt(l, 2) > 0.5) pts.push([l.x, l.y]);
  if (!pts.length) pts.push([m.trunk.x[15] * pT, -VINE_T * pT]);
  return { h: Math.max(14, hP + 16, VINE_T * pT + 4), w: g > 0.16 ? 2 * (PX + 24) : 24, pts };
}

// ---------- the halaqah rose ----------
// each colour runs from the deep shade between the petals to the light on their edges
export const ROSES = [['7d1020', 'a81829', 'cf2a3a', 'ec5a62', 'ffa9a6'], ['c0447a', 'e0689a', 'f48fb6', 'fbbbd3', 'ffe6ef'], ['d6b271', 'ecd29a', 'f8e7bd', 'fdf4dc', 'fffef6'], ['c5652a', 'e7873f', 'f7a762', 'fcc790', 'ffe8cc']].map(c => c.map(rgb));
// The colour a student chose for their roses (look.rose in looks.js): two close shades of it, the
// second for every other bush. The first choice, 'mixed', is the look roses always had: by seed.
export const ROSE_LOOK = {
  red: [['7d1020', 'a81829', 'cf2a3a', 'ec5a62', 'ffa9a6'], ['8a1424', 'b51e30', 'd83544', 'f0666c', 'ffb3ae']],
  pink: [['b8336c', 'dc5c90', 'f286ae', 'fab4cd', 'ffe4ee'], ['c4497c', 'e570a0', 'f59cbe', 'fcc6da', 'fff0f5']],
  white: [['9c9480', 'c9c1ab', 'e9e4d6', 'f8f5ed', 'ffffff'], ['a39a88', 'cec8b8', 'ece9e2', 'faf8f3', 'ffffff']],
  yellow: [['b0800f', 'd6a21e', 'efc23c', 'f8da6e', 'fff2b8'], ['b98a1c', 'dcae32', 'f3cc54', 'fae189', 'fff6cc']],
}; for (const k in ROSE_LOOK) ROSE_LOOK[k] = ROSE_LOOK[k].map(p => p.map(rgb));
// the palette of a rose: pal is what it has by seed, i picks the shade (0 or 1)
export const rosePalOf = (look, pal, i) => (look && ROSE_LOOK[look.rose] ? ROSE_LOOK[look.rose][i & 1] : pal);
const ROSE_P = ['1f5a36', '2f7a42', '4f9a4e', '86c268'].map(rgb), ROSE_DRY = ['8a5a2b', 'c0842f', 'dcae4a', 'eed27c'].map(rgb), ROSE_STEM = rgb('4a7a3c'), ROSE_DEEP = rgb('174a33');
// One rose seen from the front, r across its half; open 0 (a tight bud) to 1; pal is one of ROSES.
export function paintRose(ctx, x, y, r, pal, open, rot) {
  if (FINE) { Fine.under(ctx, x + r * 0.2, y + r * 0.4, r * 1.5, 0.3); Fine.rose(ctx, x, y, r * 1.04, pal.map(c => (typeof c === 'string' ? rgb(c) : c)), open, rot); return; }
  const o = clamp(open), ring = (n, dist, rad, a0, dark, col) => {
    const p = new Path2D(), p2 = new Path2D();
    for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n, px = x + Math.cos(a) * dist * r, py = y + Math.sin(a) * dist * r * 0.92; dot(p, px, py, rad * r); dot(p2, px - r * 0.05, py - r * 0.065, rad * r * 0.9); }
    ctx.fillStyle = css(dark); ctx.fill(p); ctx.fillStyle = css(col); ctx.fill(p2);
  };
  ring(5, 0.1 + 0.44 * o, 0.56, rot, pal[0], pal[1]);
  ring(5, 0.06 + 0.3 * o, 0.47, rot + 0.63, pal[0], pal[2]);
  ring(4, 0.03 + 0.17 * o, 0.37, rot + 0.3, pal[1], pal[3]);
  ctx.fillStyle = css(pal[1]); ctx.beginPath(); ctx.arc(x, y, r * 0.25, 0, TAU); ctx.fill();
  ctx.fillStyle = css(pal[2]); ctx.beginPath(); ctx.arc(x - r * 0.03, y - r * 0.04, r * 0.2, 0, TAU); ctx.fill();
  ctx.strokeStyle = css(pal[0], 0.85); ctx.lineWidth = Math.max(0.5, r * 0.075); ctx.beginPath();           // the whorl at its heart
  for (let i = 0; i <= 14; i++) { const a = rot + i * 0.52, rr = r * 0.02 * i; if (i) ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.92); else ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.strokeStyle = css(pal[4], 0.8); ctx.lineWidth = Math.max(0.5, r * 0.08); ctx.beginPath();              // light on the edges of the petals that face it
  for (let i = 0; i < 5; i++) {
    const a = rot + i * TAU / 5, px = x + Math.cos(a) * (0.1 + 0.44 * o) * r - r * 0.05, py = y + Math.sin(a) * (0.1 + 0.44 * o) * r * 0.92 - r * 0.065;
    if (Math.cos(a) * AWAY[0] + Math.sin(a) * AWAY[1] > 0.1) continue;
    ctx.moveTo(px + Math.cos(a - 0.9) * r * 0.46, py + Math.sin(a - 0.9) * r * 0.46); ctx.arc(px, py, r * 0.46, a - 0.9, a + 0.5);
  }
  ctx.stroke();
}
// a bud: green sepals holding a point of colour
export function paintBud(ctx, x, y, r, pal, c, s) {
  ctx.fillStyle = css(pal[1]); ctx.beginPath(); lens(ctx, x, y, c, s, r * 2.3, r * 0.95); ctx.fill();
  ctx.fillStyle = css(pal[3]); ctx.beginPath(); lens(ctx, x + c * r * 0.5 - s * r * 0.15, y + s * r * 0.5 + c * r * 0.15, c, s, r * 1.5, r * 0.4); ctx.fill();
  ctx.fillStyle = css(ROSE_P[1]); ctx.beginPath(); const c1 = c * 0.94 - s * 0.34, s1 = s * 0.94 + c * 0.34, c2 = c * 0.94 + s * 0.34, s2 = s * 0.94 - c * 0.34;
  lens(ctx, x - c * r * 0.3, y - s * r * 0.3, c1, s1, r * 1.5, r * 0.5); lens(ctx, x - c * r * 0.3, y - s * r * 0.3, c2, s2, r * 1.5, r * 0.5); dot(ctx, x - c * r * 0.2, y - s * r * 0.2, r * 0.5); ctx.fill();
}
function buildRose(kind, sd) {
  const R = rng(sd * 7919 + 90011);
  // the colour goes by the whole part of the seed: 0 red, 1 pink, 2 cream, 3 apricot, 4 red again ...
  const m = { kind, ph: R() * TAU, pal: ROSES[((Math.floor(sd / 977 + 1e-6) % 4) + 4) % 4], shade: Math.floor(sd / 977 + 1e-6) & 1, paths: [], leaflets: [[], [], [], []], sites: [], mass: [], tuft: sd * 31 + 9 };
  const mk = (x0, y0, x1, y1, x2, y2, parent, at, b) => { const p = { x0, y0, x1, y1, x2, y2, parent, at, b, prog: 0 }; m.paths.push(p); return p; };
  const at = (p, u) => { const q = 1 - u; return [q * q * p.x0 + 2 * q * u * p.x1 + u * u * p.x2, q * q * p.y0 + 2 * q * u * p.y1 + u * u * p.y2, 2 * q * (p.x1 - p.x0) + 2 * u * (p.x2 - p.x1), 2 * q * (p.y1 - p.y0) + 2 * u * (p.y2 - p.y1)]; };
  m.at = at;
  // five leaflets on a small stalk
  const spray = (p, u, side) => {
    const A = at(p, u), tl = Math.hypot(A[2], A[3]) || 1, tx = A[2] / tl, ty = A[3] / tl, turn = side * (0.85 + R() * 0.5), c = tx * Math.cos(turn) - ty * Math.sin(turn), s = tx * Math.sin(turn) + ty * Math.cos(turn) + 0.12;
    const len = 6.5 + R() * 3, h = R(), light = -(A[0] * AWAY[0] + (A[1] + 34) * AWAY[1]) / 46 + (h - 0.5) * 0.9, coat = light > 0.62 ? 3 : light > 0.12 ? 2 : light > -0.4 ? 1 : 0;
    const add = (px, py, lc, ls, k) => m.leaflets[coat].push({ p, u, x: px, y: py, c: lc, s: ls, len: (5 + R() * 1.6) * k, wid: (2.7 + R() * 0.8) * k, h: R() });
    add(A[0] + c * len, A[1] + s * len, c, s, 1.12);
    for (const f of [0.45, 0.85]) for (const d of [-1, 1]) { const a = d * 0.95, lc = c * Math.cos(a) - s * Math.sin(a), ls = c * Math.sin(a) + s * Math.cos(a); add(A[0] + c * len * f, A[1] + s * len * f, lc, ls, f > 0.6 ? 0.92 : 1); }
    m.leaflets[coat].stalks = m.leaflets[coat].stalks || []; m.leaflets[coat].stalks.push({ p, u, x0: A[0], y0: A[1], x1: A[0] + c * len, y1: A[1] + s * len });
  };
  const N = 7;
  for (let i = 0; i < N; i++) {
    const f = i / (N - 1) * 2 - 1, a = f * 0.84 + (R() - 0.5) * 0.14, len = (62 - Math.abs(f) * 15) * (0.9 + R() * 0.2), dx = Math.sin(a), dy = -Math.cos(a), x0 = f * 5;
    const cane = mk(x0, 0, x0 + dx * len * 0.55, dy * len * 0.62 - 4, x0 + dx * len * 0.96 + Math.sign(f || 1) * Math.abs(f) * len * 0.13, dy * len * 0.94 + Math.abs(f) * len * 0.13, null, 0, i === 3 ? 0 : 0.12 + Math.abs(f) * 0.13 + R() * 0.02);
    cane.w = 2.5 - Math.abs(f) * 0.5; cane.dur = i === 3 ? 0.5 : 0.45; if (i === 3) m.mid = cane;
    for (let j = 0; j < 5; j++) spray(cane, 0.22 + j * 0.17 + R() * 0.05, j % 2 ? 1 : -1);
    m.sites.push({ p: cane, u: 1, r: 7.2 + R() * 1.6 - Math.abs(f) * 1.1, h: R(), rot: R() * TAU, th: 0.08 + Math.abs(f) * 0.25 + R() * 0.15 });
    const ns = 2 + (R() < 0.5 ? 1 : 0);
    for (let j = 0; j < ns; j++) {
      const u = 0.38 + j * 0.24 + R() * 0.08, A = at(cane, u), side = (j + i) % 2 ? 1 : -1, tl = Math.hypot(A[2], A[3]) || 1, turn = side * (0.7 + R() * 0.5);
      const c = (A[2] * Math.cos(turn) - A[3] * Math.sin(turn)) / tl, s = (A[2] * Math.sin(turn) + A[3] * Math.cos(turn)) / tl, L = 11 + R() * 9;
      const sh = mk(A[0], A[1], A[0] + c * L * 0.5, A[1] + s * L * 0.5 - 2.5, A[0] + c * L, A[1] + s * L - 1, cane, u, 0); sh.w = 1.3;
      spray(sh, 0.45 + R() * 0.2, side); spray(sh, 0.8, -side);
      if (sh.y2 < -9) m.sites.push({ p: sh, u: 1, r: 5 + R() * 1.5, h: R(), rot: R() * TAU, th: 0.3 + R() * 0.68 });
    }
  }
  m.sites.sort((a, b) => a.p.y2 - b.p.y2 || 0);                                           // the lower ones are nearer: painted last
  for (const [x, y, r] of [[0, -26, 16], [-16, -22, 12], [16, -24, 12], [-8, -38, 11], [9, -40, 11], [0, -13, 11], [-26, -27, 8], [26, -28, 8]]) m.mass.push([x + (R() - 0.5) * 6, y + (R() - 0.5) * 5, r * (0.9 + R() * 0.2)]);
  return m;
}
function drawRose(ctx, m, o) {
  const g = o.g, dry = o.dry, wind = o.wind, t = o.t, sc = 0.8 + 0.2 * smooth((g - 0.45) / 0.55), pal = rosePalOf(o.look, m.pal, m.shade);
  const B = Math.max(o.bloom, 0.66 * smooth((g - 0.5) / 0.4)) * (1 - smooth(dry / 0.5)), hips = smooth((dry - 0.3) / 0.5) * smooth((g - 0.6) / 0.3);
  for (const p of m.paths) p.prog = p.parent ? smooth((p.parent.prog - p.at - 0.04) / 0.3) : Math.pow(smooth((g - p.b) / p.dur), 0.9);
  const full = smooth((g - 0.2) / 0.5);
  groundShadow(ctx, 3, 1.2, lerp(6, 50, full) * sc, lerp(2.2, 8, full) * sc, 0.3);
  ctx.scale(sc, sc);
  const sway = (x, y) => (wind ? Math.sin(t * 1.5 + m.ph + y * 0.05) * wind * (-y / 60) * 2.2 : 0);
  // the dark of the bush behind everything
  const mk = smooth((g - 0.32) / 0.4) * (1 - 0.7 * dry);
  if (mk > 0.03) { ctx.beginPath(); for (const b of m.mass) dot(ctx, b[0] * (0.5 + 0.5 * mk) + sway(b[0], b[1]), b[1] * (0.4 + 0.6 * mk), b[2] * mk); ctx.fillStyle = css(mix(ROSE_DEEP, ROSE_DRY[0], dry * 0.7)); ctx.fill(); }
  const coat = k => {
    const list = m.leaflets[k], path = new Path2D(), stalk = new Path2D(); let any = false;
    for (const st of list.stalks || []) { if (st.p.prog - st.u * 0.92 > 0.06) { const dxs = sway(st.x0, st.y0); stalk.moveTo(st.x0 + dxs, st.y0); stalk.lineTo(st.x1 + dxs, st.y1); } }
    for (const l of list) {
      let s = back((l.p.prog - l.u * 0.92 - 0.03) / 0.1); if (s <= 0.02) continue;
      if (dry > 0) s *= clamp((l.h + 0.06 - dry * 0.5) / 0.06);
      if (s <= 0.02) continue;
      const fl = sway(l.x, l.y) + (wind ? Math.sin(t * 3 + l.h * 40) * 0.5 * wind : 0);
      if (FINE) {
        const h2 = (l.h * 57.3) % 1, tn = [0.16, 0.4, 0.64, 0.86][k] + (h2 - 0.5) * 0.26, dk = clamp(dry * 1.15); let col = Fine.own(Fine.tone([ROSE_DEEP, ROSE_P[0], ROSE_P[1], ROSE_P[2], ROSE_P[3]], tn), l.h); if (h2 > 0.94) col = mix(col, [150, 70, 50], 0.35); if (dk > 0) col = mix(col, Fine.tone(ROSE_DRY, tn), dk);
        Fine.leaf(ctx, l.x, l.y, l.c, l.s, l.len * s, l.wid * s, col, (h2 - 0.5) * 0.3, k ? 0.36 : 0); continue;
      }
      lens(path, l.x + fl, l.y, l.c, l.s, l.len * s, l.wid * s); any = true;
    }
    ctx.strokeStyle = css(mix(ROSE_STEM, ROSE_DRY[0], dry * 0.8)); ctx.lineWidth = 0.6; ctx.stroke(stalk);
    if (any) { ctx.fillStyle = css(mix(ROSE_P[k], ROSE_DRY[k], clamp(dry * 1.15))); ctx.fill(path); }
  };
  coat(0);
  { const A = at2(m.mid, Math.min(m.mid.prog * 0.95, 0.2)); seedLeaves(ctx, A[0], A[1], g, false); }
  // canes and shoots
  const pa = new Path2D(), kb = smooth((g - 0.14) / 0.2);
  for (const p of m.paths) {
    if (p.prog <= 0.01) continue;
    const u = p.prog, A = at2(p, u), w0 = (p.w || 1.4) * (0.45 + 0.55 * g), s0 = sway(p.x0, p.y0);
    // the grown part of a curve is itself a curve: from the start, through a nearer middle, to where the tip is now
    limbPts(p.x0 + s0, p.y0, lerp(p.x0, p.x1, u) + sway(p.x1, p.y1) * u, lerp(p.y0, p.y1, u), A[0] + sway(A[0], A[1]), A[1], w0, 0.6, 7);
    band(pa, 0, 7, -1, 1);
  }
  ctx.fillStyle = css(mix(mix(SHOOT, ROSE_STEM, kb), ROSE_DRY[0], dry * 0.6)); ctx.fill(pa);
  coat(1); if (FINE) for (const b of m.mass) Fine.under(ctx, b[0] + 2, b[1] + 8, b[2] * 1.2 * mk, 0.16); coat(2);
  // hips when it rests, buds and roses when it does not
  const pts = [];
  for (const st of m.sites) {
    const there = smooth((st.p.prog - 0.8) / 0.2); if (there <= 0.02) continue;
    const A = at2(st.p, 1), x = A[0] + sway(A[0], A[1]), y = A[1], tl = Math.hypot(A[2], A[3]) || 1, c = A[2] / tl, s = A[3] / tl;
    if (pts.length < 12) pts.push([x * sc, y * sc]);
    const op = smooth((B - st.th * 0.72) / 0.26) * there;
    if (hips > 0.02) { const r = st.r * 0.36 * hips * there; ball(ctx, x, y, r, '#d9541e', '#9c3312', 'rgba(255,220,180,0.7)'); ctx.fillStyle = '#5a3a1e'; ctx.beginPath(); ctx.arc(x + c * r, y + s * r, r * 0.28, 0, TAU); ctx.fill(); }
    if (op > 0.12) paintRose(ctx, x, y, st.r * (0.42 + 0.58 * back(op)) * (1 + 0.12 * o.bloom), pal, op, st.rot + (wind ? Math.sin(t * 1.2 + st.h * 9) * 0.06 * wind : 0));
    else if (B > 0.02 || (g > 0.55 && dry < 0.5)) { const bs = st.r * 0.3 * there * smooth((g - 0.5) / 0.25) * (1 - smooth(dry / 0.5)) * (0.7 + op * 3); if (bs > 0.3) paintBud(ctx, x - c * bs, y - s * bs, bs, pal, c, s); }
  }
  coat(3);
  ctx.scale(1 / sc, 1 / sc);
  tuft(ctx, 0, 5, rng(m.tuft), smooth(g / 0.2));
  if (!pts.length) pts.push([0, -12 * smooth(g / 0.12)]);
  return { h: Math.max(13 * smooth(g / 0.12), 74 * sc * Math.pow(smooth((g - 0.1) / 0.5), 0.9)), w: Math.max(14, 112 * sc * full), pts };
}
const at2 = (p, u) => { const q = 1 - u, mx = lerp(p.x0, p.x1, u), my = lerp(p.y0, p.y1, u), nx = lerp(p.x1, p.x2, u), ny = lerp(p.y1, p.y2, u); return [q * mx + u * nx, q * my + u * ny, nx - mx, ny - my]; };

// ---------- every kind, kept once it has been worked out ----------
const MAKERS = { olive: [buildBroadleaf, drawBroadleaf], fig: [buildBroadleaf, drawBroadleaf], pomegranate: [buildBroadleaf, drawBroadleaf], orange: [buildBroadleaf, drawBroadleaf], almond: [buildBroadleaf, drawBroadleaf],
  ...Object.fromEntries(Object.keys(RARE).map(k => [k, [buildBroadleaf, drawBroadleaf]])), palm: [buildPalm, drawPalm], cypress: [buildCypress, drawCypress], vine: [buildVine, drawVine], rose: [buildRose, drawRose] };
const KEPT = new Map();
function modelOf(kind, sd) {
  const key = kind + ':' + sd; let m = KEPT.get(key);
  if (!m) { if (KEPT.size > 160) KEPT.clear(); m = MAKERS[kind][0](kind, sd); KEPT.set(key, m); }
  return m;
}

// Draws one plant with its foot at (0, 0). See the top of this file and the handoff for o.
// Returns { h, w, pts }: the height and width it used, and up to 12 [x, y] points in its crown.
// o.gold 0..1: autumn, the leaves of the trees that turn go gold; none falls and no fruit or blossom is lost.
// o.sea: the season (season.js): in 'winter' the trees of FALLS have no leaves; '' is summer.
export const TURNS = FALLS;
export function drawPlant(ctx, kind, o) {
  o = o || {};
  const p = { g: clamp(num(o.g, 1)), bloom: clamp(num(o.bloom, 0)), fruit: clamp(num(o.fruit, 0)), dry: clamp(num(o.dry, 0)), gold: TURNS[kind] ? clamp(num(o.gold, 0)) : 0, sea: o.sea || '', wind: clamp(num(o.wind, 0)), t: num(o.t, 0), emit: typeof o.emit === 'function' ? o.emit : null, look: o.look && typeof o.look === 'object' ? o.look : null };
  if (!MAKERS[kind]) kind = 'olive';
  if (FALLS[kind] && (p.sea === 'fall' || p.sea === 'winter')) p.bloom *= p.sea === 'fall' ? 0.3 : 0.2;      // a few flowers only: the full blossom is for spring and summer
  if (p.g <= 0.001) return { h: 0, w: 0, pts: [] };
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  let out;
  try { out = MAKERS[kind][1](ctx, modelOf(kind, seedOf(o)), p); } finally { ctx.restore(); }
  return out;
}

// ---------- what may fall from a plant when it is shaken (for the picture; draws nothing) ----------
// One ripe fruit: its colour and radius in world units at full size. null when the kind has none to drop.
const FRUIT_OF = { lemon: [rgb('fbd93a'), 5.2], cherry: [[196, 24, 44], 2.8], palm: [DATE[1], 2.9], olive: [C_OLIVE, 2.4], fig: [C_FIG, 5], pomegranate: [C_POM, 6.8], orange: [C_ORANGE, 5.8], vine: [GRAPE[1], 2.7] };
export function fruitOf(kind) { const f = FRUIT_OF[kind]; return f ? { color: f[0].slice(), r: f[1] } : null; }
// A leaf in its middle tone.
export function leafOf(kind) {
  const c = SPECIES[kind] ? SPECIES[kind].P[1] : kind === 'palm' ? PALM_P[1] : kind === 'cypress' ? CYP_P[1] : kind === 'vine' ? VINE_P[1] : ROSE_P[1];
  return { color: c.slice() };
}
// A petal of its blossom (null for the fig and the cypress, which show none); for the rose, the colour chosen in look.
export function petalOf(kind, look) {
  if (kind === 'rose') return { color: rosePalOf(look, ROSES[0], 0)[3].slice() };
  if (FLOWER[kind] && FLOWER[kind] !== FLOWER.fig) return { color: FLOWER[kind].c1b.slice() };
  if (kind === 'palm') return { color: [247, 240, 204] };
  if (kind === 'vine') return { color: [238, 243, 196] };
  return null;
}

// ---------- the small flowers of the lawn ----------
const SLOT_X = [0, -15, 14, -27, 26, -8, 8], SLOT_Y = [0, -2.6, -1.8, 1.2, 0.4, 2.8, 2.2];
const PETALS = {
  daisy: [['ffffff', 'f6c531'], ['ffd9e8', 'f6b21f'], ['fff3c2', 'e89a1c']], tulip: [['e2463c', 'b02a2c'], ['f283a8', 'cf4f80'], ['f8c733', 'dd9a14'], ['9a66cc', '7244a8']],
  poppy: [['ee4d2c', '2a1a22'], ['ff8660', '3a2030'], ['f4f0e6', '3a3040']], spike: [['a98fe6', '7d62c8'], ['7fa6f2', '4f78d0'], ['f09ac0', 'cf5f95']], star: [['ffd640', 'e89a1c'], ['8fb8ff', 'f6e27a'], ['ffffff', 'f2c53d']],
};
const KINDS_OF_FLOWER = ['daisy', 'tulip', 'poppy', 'spike', 'star', 'tulip', 'daisy'];
// The flower beds in one colour (look.bloom in looks.js; 'mixed', the first choice, is PETALS above):
// three close shades of the petals, a deeper one, and the middle that suits them.
const BLOOM_LOOK = {
  white: { p: ['ffffff', 'fbf7ec', 'f2f0fb'], d: 'd6d0c0', eye: 'f2c232', dark: '4a3e48' },
  pink: { p: ['f29bb8', 'f7b8cd', 'ea86a8'], d: 'cc5e88', eye: 'f6c531', dark: '5a2638' },
  red: { p: ['d8413b', 'e65a4c', 'c63430'], d: '972026', eye: 'f2c53d', dark: '2a1a22' },
  yellow: { p: ['f3c93f', 'f8da62', 'eeb92c'], d: 'cf9512', eye: 'd8781a', dark: '4a3218' },
  purple: { p: ['8f6fd1', 'a68ae0', '7c5cc4'], d: '5c40a2', eye: 'f6e27a', dark: '2c1e40' },
};
function famCols(f, kind, rv) {
  const p = f.p[Math.floor(rv * 3) % 3];
  return kind === 'daisy' || kind === 'star' ? [p, f.eye] : kind === 'poppy' ? [p, f.dark] : [p, f.d];
}
// Draws a small patch of 1 to 7 flowers with its middle at (0, 0). Flower number i is always the same
// flower in the same place, so a patch only gains flowers as n goes up. open 0 = closed buds.
export function drawFlowers(ctx, o) {
  o = o || {};
  const n = clamp(Math.round(num(o.n, 3)), 1, 7), open = clamp(num(o.open, 1)), wind = clamp(num(o.wind, 0)), t = num(o.t, 0), sd = seedOf(o), fam = o.look && BLOOM_LOOK[o.look.bloom];
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const list = [], fine = FINE;
  for (let i = 0; i < n; i++) {
    const R = rng(sd * 7919 + i * 613 + 100003), kind = KINDS_OF_FLOWER[(i + Math.floor(R() * 7)) % 7], rv = R(), cols = (fam && famCols(fam, kind, rv)) || PETALS[kind][Math.floor(rv * PETALS[kind].length)];
    list.push({ i, kind, c1: rgb(cols[0]), c2: rgb(cols[1]), x: SLOT_X[i] + (R() - 0.5) * 5, y: SLOT_Y[i] + (R() - 0.5), h: (kind === 'spike' ? 19 : kind === 'star' ? 11 : 14) + R() * 7, lean: (R() - 0.5) * 7, r: 0.85 + R() * 0.3, rot: R() * TAU, ph: R() * TAU, late: R() * 0.3, R });
  }
  list.sort((a, b) => a.y - b.y);
  const span = n > 3 ? 32 : n > 1 ? 22 : 9;
  groundShadow(ctx, 0, 1.5, span, 4, 0.2);
  for (const f of list) {
    const p = clamp((open - f.late) / 0.7), pb = back(p), sw = wind ? Math.sin(t * 1.8 + f.ph) * 2.4 * wind + Math.sin(t * 3.7 + f.ph * 2) * 0.7 * wind : 0;
    const nod = (1 - p) * (f.kind === 'poppy' || f.kind === 'tulip' ? 2.2 : 1.2) * Math.sign(f.lean || 1);
    const x0 = f.x, y0 = f.y + 1, x1 = f.x + f.lean + sw + nod, y1 = f.y - f.h * (0.86 + 0.14 * p), cx = f.x + f.lean * 0.15 + sw * 0.3, cy = f.y - f.h * 0.6;
    // leaves at the foot
    ctx.beginPath(); if (!(fine && p > 0.6))
    for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + (k - 1) * (0.62 + f.R() * 0.3) + (f.R() - 0.5) * 0.3, len = f.h * (0.38 + f.R() * 0.26); lens(ctx, x0 + (k - 1) * 1.2, y0, Math.cos(a), Math.sin(a), len, f.kind === 'tulip' ? 2.6 : 1.7); }
    ctx.fillStyle = f.i % 2 ? '#4f9a48' : '#3f8844'; ctx.fill();
    ctx.strokeStyle = '#3f8a40'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(cx, cy, x1, y1); ctx.stroke();
    const r = f.r, c1 = css(mix([120, 170, 90], f.c1, smooth(p * 1.6 + 0.15))), c2 = css(f.c2);
    if (fine && p > 0.6) {                                               // in full flower, painted for a picture that is kept
      const Q = rng(Math.floor(f.ph * 1e5) + 3), G = mix([62, 124, 60], [96, 148, 70], f.late * 3);
      for (let k = 0; k < (f.kind === 'tulip' ? 4 : 8); k++) { const a = -Math.PI / 2 + (Q() - 0.5) * 1.9, len = f.h * (0.34 + Q() * 0.42); Fine.leaf(ctx, x0 + (Q() - 0.5) * 2.6, y0, Math.cos(a), Math.sin(a), len, f.kind === 'tulip' ? 2.3 : 1 + Q() * 0.7, Fine.own(mix(G, [130, 176, 92], Q() * 0.4), Q()), (Q() - 0.5) * 0.6, 0.3); }
      Fine.stem(ctx, x0, y0, cx, cy, x1, y1, 1.15, G);
      if (f.kind === 'spike') {
        for (let k = 0; k < 46; k++) { const u = 0.42 + (k / 46) * 0.62, q = 1 - u, px = q * q * x0 + 2 * q * u * cx + u * u * x1, py = q * q * y0 + 2 * q * u * cy + u * u * y1, wd = (2.5 - 1.9 * (k / 46)) * r, a = Q() * TAU, o2 = Math.cos(a) * wd, col = mix(mix(f.c2, [40, 30, 90], 0.25), mix(f.c1, [255, 255, 255], 0.2), clamp(0.5 - o2 / wd * 0.35 + (Q() - 0.5) * 0.5)); Fine.petal(ctx, px + o2 * 0.5, py, o2 > 0 ? -0.5 + Q() * 0.5 : Math.PI + 0.5 - Q() * 0.5, 1.9 * r * (1 - 0.4 * k / 46), 0.8 * r, mix(col, f.c2, 0.4), col, 1, false); }
      } else Fine.bloom(ctx, f.kind, x1, y1, r * (0.6 + 0.4 * pb), f.c1, f.c2, f.rot, Q);
      continue;
    }
    if (f.kind === 'daisy') {
      const R0 = 4.4 * r, pl = R0 * (0.35 + 0.65 * pb);
      ctx.beginPath(); for (let k = 0; k < 9; k++) { const a = f.rot + k * TAU / 9, c = Math.cos(a), s = Math.sin(a) * (0.55 + 0.35 * p) - (1 - p) * 0.75, l = Math.hypot(c, s) || 1; lens(ctx, x1, y1, c / l, s / l, pl, R0 * 0.3); }
      ctx.fillStyle = c1; ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.ellipse(x1, y1, R0 * 0.3 * (0.5 + 0.5 * p), R0 * 0.25 * (0.5 + 0.5 * p), 0, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,250,200,0.7)'; ctx.beginPath(); ctx.arc(x1 - R0 * 0.08, y1 - R0 * 0.08, R0 * 0.1 * p, 0, TAU); ctx.fill();
      if (p < 0.4) { ctx.fillStyle = '#4f9a48'; ctx.beginPath(); ctx.ellipse(x1, y1 + 0.6, 1.5 * r, 1.2 * r, 0, 0, TAU); ctx.fill(); }
    } else if (f.kind === 'tulip') {
      const hh = 6.4 * r, w = 2.3 * r * (0.62 + 0.38 * pb), a = -Math.PI / 2;
      ctx.fillStyle = c2; ctx.beginPath(); lens(ctx, x1 - w * 0.75, y1 + 1, Math.cos(a - 0.2 * p), Math.sin(a - 0.2 * p), hh, w); lens(ctx, x1 + w * 0.75, y1 + 1, Math.cos(a + 0.2 * p), Math.sin(a + 0.2 * p), hh, w); ctx.fill();
      ctx.fillStyle = c1; ctx.beginPath(); lens(ctx, x1, y1 + 1.4, 0, -1, hh * 1.04, w * 1.15); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.beginPath(); lens(ctx, x1 - w * 0.25, y1 + 0.4, 0, -1, hh * 0.8, w * 0.35); ctx.fill();
    } else if (f.kind === 'poppy') {
      const R0 = 4.6 * r * (0.3 + 0.7 * pb);
      if (p < 0.25) { ctx.fillStyle = '#5c9a4c'; ctx.beginPath(); ctx.ellipse(x1, y1, 1.7 * r, 2.5 * r, 0.3, 0, TAU); ctx.fill(); ctx.fillStyle = c1; ctx.beginPath(); ctx.ellipse(x1 + 0.3, y1 - 1.4 * r, 0.9 * r * (0.4 + p * 2), 1.1 * r, 0.3, 0, TAU); ctx.fill(); }
      else {
        ctx.fillStyle = css(mix(f.c1, [90, 20, 20], 0.3)); ctx.beginPath(); for (let k = 0; k < 4; k++) { const a = f.rot + k * TAU / 4; dot(ctx, x1 + Math.cos(a) * R0 * 0.5, y1 + Math.sin(a) * R0 * 0.42, R0 * 0.62); } ctx.fill();
        ctx.fillStyle = c1; ctx.beginPath(); for (let k = 0; k < 4; k++) { const a = f.rot + k * TAU / 4; dot(ctx, x1 + Math.cos(a) * R0 * 0.5 - R0 * 0.07, y1 + Math.sin(a) * R0 * 0.42 - R0 * 0.09, R0 * 0.55); } ctx.fill();
        ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(x1, y1, R0 * 0.27, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f2c53d'; ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; dot(ctx, x1 + Math.cos(a) * R0 * 0.36, y1 + Math.sin(a) * R0 * 0.32, R0 * 0.07); } ctx.fill();
      }
    } else if (f.kind === 'spike') {
      for (let pass = 0; pass < 2; pass++) {
        ctx.beginPath();
        for (let k = 0; k < 8; k++) { if ((k % 2) !== pass) continue; const u = 0.5 + k * 0.066, q = 1 - u, px = q * q * x0 + 2 * q * u * cx + u * u * x1, py = q * q * y0 + 2 * q * u * cy + u * u * y1; dot(ctx, px + (k % 2 ? 1 : -1) * 1.15 * r, py, (1.75 - k * 0.11) * r * (0.55 + 0.45 * pb)); }
        ctx.fillStyle = pass ? c1 : css(mix([110, 160, 90], f.c2, smooth(p * 1.6 + 0.15))); ctx.fill();
      }
      ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(x1, y1 - 0.5, 1 * r, 0, TAU); ctx.fill();
    } else {
      for (let j = 0; j < 3; j++) {
        const fx = x1 + [0, -3.4, 3.1][j] * r, fy = y1 + [0, 2.6, 2][j] * r, R0 = 2.5 * r * (0.4 + 0.6 * pb);
        if (j) { ctx.strokeStyle = '#3f8a40'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(x1, y1 + 4 * r); ctx.lineTo(fx, fy); ctx.stroke(); }
        ctx.fillStyle = c1; ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = f.rot + j + k * TAU / 5; dot(ctx, fx + Math.cos(a) * R0 * 0.55, fy + Math.sin(a) * R0 * 0.5, R0 * 0.5); } ctx.fill();
        ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(fx, fy, R0 * 0.3, 0, TAU); ctx.fill();
      }
    }
  }
  tuft(ctx, -span * 0.5, 5, rng(sd + 5), 0.8); tuft(ctx, span * 0.45, 5, rng(sd + 9), 0.8);
  ctx.restore();
  return { h: 28, w: span * 2 };
}
