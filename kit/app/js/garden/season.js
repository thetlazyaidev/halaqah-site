// The four seasons of the garden (HANDOFF.md 32). The season is the real one by the calendar, or the one a student
// chose in "Garden colours" (looks.js, `season`). (Ramadan and Eid are another thing: `season` in scene.js, festive.js.)
//
// Most of the garden is painted in summer's greens. When a picture is finished its GREEN parts are turned into the season's
// colours, point by point (`turn`): stone, water, flowers and sky-blue tiles are not green and stay as they are. The trees
// do more than change colour (plants.js, views.js): in winter those that lose their leaves stand bare, in spring they blossom.
// The season is in the key of every kept picture, so each season is painted once.
import { home } from './terrain.js';

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };      // (its own: sky.js needs this file while it is itself being read)
export const SEASONS = ['spring', 'summer', 'fall', 'winter'];
const START = [['winter', 0], ['spring', 320], ['summer', 621], ['fall', 922], ['winter', 1221]], AGAINST = { spring: 'fall', summer: 'winter', fall: 'spring', winter: 'summer' };
// The season of a day by its usual first day (20 March, 21 June, 22 September, 21 December); south of the equator the other way round.
export function realSeason(date, south) {
  const n = (date.getMonth() + 1) * 100 + date.getDate(); let s = 'winter'; for (const [id, at] of START) if (n >= at) s = id;
  return south ? AGAINST[s] : s;
}
// Inside the painters there is a fifth one, 'snow': the country beyond the walls in winter while snow truly lies (scene.js: from the weather). Winter
// itself has none: bare trees, pale sleeping grass, dry stalks. LIES: how white each view is under snow; EVER: how many of a hundred trees there keep their green.
export const LIES = { hills: 1, coast: 0.97, desert: 0.92, peaks: 1 };
export const bareIn = sea => sea === 'winter' || sea === 'snow';
const EVER = { hills: 0.3, coast: 0.46, desert: 0.86, peaks: 0.62 };

const N = 64, GRID = new Float32Array(N * N); for (let i = 0; i < N * N; i++) GRID[i] = hash(i * 1.73 + 11);
const at = (x, y) => GRID[(y & 63) * N + (x & 63)];
function noise(x, y, node) {                                             // node: a place along the garden, so that two sheets of one country agree at their border
  const ix = Math.floor(x), iy = Math.floor(y); let u = x - ix, v = y - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = node ? node(ix) : ix, b = node ? node(ix + 1) : ix + 1;
  return (at(a, iy) * (1 - u) + at(b, iy) * u) * (1 - v) + (at(a, iy + 1) * (1 - u) + at(b, iy + 1) * u) * v;
}
const LEAVES = [[150, 40, 30], [196, 68, 30], [222, 112, 36], [230, 160, 48], [222, 186, 78]], LUM = LEAVES.map(c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]);
export const FALLEN = [[168, 54, 34], [206, 98, 38], [226, 150, 50], [214, 180, 84], [142, 92, 48]];

// One point. how: 'lawn' (grass), 'land' (the far end: grass and bushes), 'tree' (a tree that loses its leaves: u and v are its own), 'ever' (one that keeps them).
// u and v: two slow noises, 0..1. Summer is never asked for: it is how everything is painted.
const OUT = [0, 0, 0];
function change(r, g, b, sea, how, u, v, ever) {
  const top = Math.max(1, g), k = clamp((g - r) / top * 8 + 0.18) * clamp(((g - b) / top - 0.05) * 6); OUT[0] = r; OUT[1] = g; OUT[2] = b;
  if (k < 0.02) return false;
  const l = 0.3 * r + 0.59 * g + 0.11 * b; let R = r, G = g, B = b;
  if (sea === 'spring') {
    const s = how === 'lawn' ? 1 : 0.75; R = r * (1 + 0.03 * s) + 6 * s; G = g * (1 + 0.11 * s) + 8 * s; B = b * (1 - 0.18 * s);
    if (how === 'tree' && v > 0.7) { const q = 0.5 + l / 190; R = 246 * q; G = 186 * q; B = 206 * q; }                                  // one in blossom
  } else if (sea === 'fall') {
    const dull = how === 'lawn' ? 0.4 + 0.6 * u : how === 'ever' ? 0.2 : 0.8; R = r + (r * 1.3 + 12 - r) * dull; G = g + (g * 0.94 - g) * dull; B = b + (b * 0.66 - b) * dull;      // grass: olive and gold
    const leaf = how === 'tree' ? 1 : how === 'land' ? clamp((158 - l) / 46) * clamp((u - ever) * 9 + 0.5) : 0; if (leaf > 0.01) {
      const q = clamp(v * 1.5 - 0.25) * 3.999, i = q | 0, f = q - i, A = LEAVES[i], C = LEAVES[i + 1], m = LUM[i] + (LUM[i + 1] - LUM[i]) * f, s = clamp(l / m * 1.12, 0.22, 1.75);
      R += ((A[0] + (C[0] - A[0]) * f) * s - R) * leaf; G += ((A[1] + (C[1] - A[1]) * f) * s - G) * leaf; B += ((A[2] + (C[2] - A[2]) * f) * s - B) * leaf;
    }
  } else if (sea === 'winter') {                                         // the grass sleeps: straw and olive in patches, a little green left in the hollows; what keeps its leaves is darker and duller
    if (how === 'ever') { const q = l * 0.92; R = r + (q * 0.94 - r) * 0.34; G = g + (q * 1.04 - g) * 0.34; B = b + (q * 0.8 - b) * 0.34; }
    else if (how === 'tree') { R = l * 1.16 + 14; G = l * 0.98 + 6; B = l * 0.62 + 4; }
    else {
      const t = clamp(u * 1.8 - 0.3), q = 0.95 * l + 14; R = q * (0.98 + 0.2 * t) + 6 * t; G = q * (1.01 + 0.03 * t) + 2; B = q * (0.6 + 0.1 * t); R = r + (R - r) * 0.92; G = g + (G - g) * 0.92; B = b + (B - b) * 0.92;
      const bare = how === 'land' ? clamp((150 - l) / 50) : 0; if (bare > 0.01) { const e = clamp((u - ever) * 8 + 0.5), w = 0.92 * l; R += ((e * (l * 1.04 + 18) + (1 - e) * (w * 0.9)) - R) * bare; G += ((e * (l * 0.88 + 12) + (1 - e) * (w * 1.02)) - G) * bare; B += ((e * (l * 0.76 + 10) + (1 - e) * (w * 0.76)) - B) * bare; }      // bushes: bare twigs, or evergreen
    }
  } else {                                                               // under snow
    const bare = how === 'land' ? clamp((u - ever) * 8 + 0.5) * 0.85 : 0, s = how === 'lawn' ? 0.6 : how === 'ever' ? 0.26 : 0.4;
    R = r + (l * 0.98 + 6 - r) * s; G = g + (l * 0.96 - g) * s; B = b + (l * 0.84 - b) * s;
    R += (l * 0.98 + 16 - R) * bare; G += (l * 0.86 + 10 - G) * bare; B += (l * 0.78 + 12 - B) * bare;
  }
  OUT[0] = r + (R - r) * k; OUT[1] = g + (G - g) * k; OUT[2] = b + (B - b) * k; return true;
}
// One colour of grass (a lawn that is not there yet, the country beyond). u: 0..1, how far it has gone (fall).
export function tone(c, sea, u) { if (!sea) return c; change(c[0], c[1], c[2], sea, 'lawn', u == null ? 0.5 : u, 0.5, 0); return OUT.map(q => clamp(q, 0, 255)); }

// A finished picture, a band of rows at a time. o = { how, res: points to a unit, view (which trees keep their green), u, v: the same for all of it, size: how wide
// a patch of one colour is, in units, x: the unit at its left edge, along: x goes along the whole garden, row(y): [units to a point, the unit at the left edge] where the rows differ }
export function* turning(cv, sea, o) {
  if (!sea || !cv || !cv.width) return; const c = cv.getContext('2d'), W = cv.width, H = cv.height, res = o.res || 1, size = o.size || (o.how === 'lawn' ? 75 : 30), ever = EVER[o.view] == null ? 0.4 : EVER[o.view], lone = o.u != null;
  const node = o.along ? i => Math.round(home(i * size) / size) : null, node3 = node && (j => node(Math.floor(j / 3)) * 3 + (j % 3 + 3) % 3), node2 = node && (j => node(j * 2)), STEP = 4, n = Math.ceil(W / STEP) + 2, U = new Float32Array(n), V = new Float32Array(n), deep = o.row ? 0.28 : 1;
  for (let y0 = 0; y0 < H; y0 += 64) {
    const h = Math.min(64, H - y0), im = c.getImageData(0, y0, W, h), d = im.data;
    for (let y = 0; y < h; y++) {
      if (!lone && y % 4 === 0) { const [k, left] = o.row ? o.row((y + y0) / res) : [1 / res, o.x || 0], Y = (y + y0) / res / size / deep; for (let i = 0; i < n; i++) { const X = (i * STEP * k + left) / size; U[i] = 0.7 * noise(X, Y, node) + 0.3 * noise(X * 3, Y * 3 + 7, node3); V[i] = noise(X * 0.5, Y * 0.5 + 31, node2); } }
      for (let x = 0, q = y * W * 4; x < W; x++, q += 4) {
        if (d[q + 3] < 3 || d[q + 1] <= d[q + 2] || d[q + 1] < d[q] * 0.97) continue;
        let u, v; if (lone) { u = o.u; v = o.v; } else { const f = x / STEP, i = f | 0, t = f - i; u = U[i] + (U[i + 1] - U[i]) * t; v = V[i] + (V[i + 1] - V[i]) * t; }
        if (change(d[q], d[q + 1], d[q + 2], sea, o.how, u, v, ever)) { d[q] = OUT[0]; d[q + 1] = OUT[1]; d[q + 2] = OUT[2]; }
      }
    }
    c.putImageData(im, 0, y0); yield;
  }
}
export function turn(cv, sea, o) { const run = turning(cv, sea, o); while (!run.next().done); return cv; }

// Snow on a small picture of the country (views.js): along every upper edge, and, unless `edges`, on what is lighter than what lies above it. k: how much.
// lay: how much of the grass it covers.
export function frost(cv, k, edges, lay) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, im = c.getImageData(0, 0, W, H), d = im.data, up = Math.max(1, Math.round(H / 110)), L = new Float32Array(W * H), A = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const q = i * 4; A[i] = d[q + 3] / 255; L[i] = 0.3 * d[q] + 0.6 * d[q + 1] + 0.1 * d[q + 2]; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (A[i] < 0.05) continue; const j = i - up * W, open = y < up ? 1 : 1 - A[j], s = clamp(Math.max(open, edges ? 0 : (L[i] - (y < up ? 0 : L[j])) / 34 + 0.5 * (at(x, y) - 0.35)) * k * 1.25 + (lay && d[i * 4 + 1] > d[i * 4 + 2] * 1.06 && d[i * 4 + 1] > d[i * 4] * 0.97 ? lay * (0.5 + 0.9 * noise(x / up / 4, y / up / 2)) : 0)); if (s < 0.02) continue;
    const q = i * 4; d[q] += (240 - d[q]) * s; d[q + 1] += (245 - d[q + 1]) * s; d[q + 2] += (252 - d[q + 2]) * s;
  }
  c.putImageData(im, 0, 0); return cv;
}
