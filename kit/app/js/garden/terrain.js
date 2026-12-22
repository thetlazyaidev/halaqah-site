// The shape of the land: one country of hills and hollows under the whole garden, the same for every garden. Sums only.
//
// A place in the garden is (x, y): x along the whole garden, y its depth (318 far away .. 606 near). Nothing that is saved or
// decided elsewhere knows about hills (model.js keeps using flat depths). `lift(x, y)` says how many units higher than on flat
// ground that place is SEEN; its row in the picture is y - lift(x, y). The ground (ground.js), the far end (back.js) and everything
// that stands or flows (scene.js: PX, PY) ask here, so they always agree. `depthAt` is the way back, for a finger on the picture.
// Where something wide stands (the palace, pools, the rounds of the paths, the other buildings) the land is level (LEVEL).
// The land must never hide itself: going away from us the row in the picture always has to go up (lift grows by less than 1 a row).
const LAND = 900, TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => { t = clamp(t); return t * t * (3 - 2 * t); }, hash = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const FAR = 318, NEAR = 606, LIFT = 66;                           // LIFT: the most the far end may rise above row 318
// The lands from left to right (as MILESTONES in ../garden-art.js has them; orchards follow without end).
export const ORDER = ['court', 'stream', 'lights', 'tiles', 'arches', 'rosearch', 'terrace', 'fountain', 'canopy'];
const N = ORDER.length, TURN = 3 * LAND, START = N * LAND;               // the orchards repeat their shape every three lands
export const idOf = s => (s < 0 ? 'edge' : ORDER[s] || 'orchard');
// Two lands with the same number have the same shape (kept pictures are told apart by it).
export const shapeOf = s => (s < 12 ? s : 12 + (s - 12) % 3);          // (the first three orchards still have the old wood beside them)
export const home = x => (x < START + TURN ? x : START + (x - START) % TURN);

// How high the far end stands, from place to place: level by the palace, a valley for the stream, the lavender hill, ...
const FARS = [[-1800, 30], [-900, 34], [-420, 46], [-130, 24], [40, 7], [860, 7], [1010, 20], [1150, 31], [1330, -7], [1480, 22], [1640, 42], [1830, 25], [2080, 30], [2330, 38], [2580, 21], [2760, 11], [2930, 15], [3380, 15], [3560, 30], [3740, 38], [3960, 22], [4180, 20], [4420, 37], [4620, 18], [4900, 3],
  [5140, 12], [5400, 34], [5640, 27], [5850, 25], [6060, 27], [6270, 33], [6480, 13], [6750, 4], [7020, 12], [7220, 36], [7440, 50], [7680, 28], [7900, 37], [8300, 24], [9000, 24]];
const wave = x => 27 + 15 * Math.sin((x - START) / TURN * TAU + 0.6) + 10 * Math.sin((x - START) / TURN * TAU * 3 + 2.1);
function curve(P, x) {
  if (x <= P[0][0]) return P[0][1]; let i = 1; while (i < P.length - 1 && x > P[i][0]) i++; if (x >= P[P.length - 1][0]) return P[P.length - 1][1];
  const a = P[i - 1], b = P[i], z = P[i - 2] || a, e = P[i + 1] || b, w = b[0] - a[0], t = (x - a[0]) / w, m = (b[1] - z[1]) / (b[0] - z[0]) * w, n = (e[1] - a[1]) / (e[0] - a[0]) * w;
  return (2 * t * t * t - 3 * t * t + 1) * a[1] + (t * t * t - 2 * t * t + t) * m + (3 * t * t - 2 * t * t * t) * b[1] + (t * t * t - t * t) * n;
}
export function farUp(x) { x = home(x); const m = soft((x - START + 500) / 500); return m >= 1 ? wave(x) : m <= 0 ? curve(FARS, x) : curve(FARS, x) * (1 - m) + wave(x) * m; }

// How the near edge, with the path along it, goes up and down.
const nearUp = x => { const a = x / TURN * TAU; return 6 + 8 * Math.sin(a * 2 + 0.4) + 5 * Math.sin(a * 5 + 2) + 2.5 * Math.sin(a * 9 + 1); };
// Knolls and hollows in the lawn between: one or two in every stretch of CELL.
const CELL = 300, CELLS = TURN / CELL;
function knoll(i) {
  const x0 = i * CELL, n = x0 >= START ? START / CELL + (i - START / CELL) % CELLS : i, h = hash(n * 3.7 + 1), down = hash(n * 5.1 + 4) < 0.3;
  // (from the second round of orchards on, raw() asks for the knolls of that round, so that the first of them has an orchard beside it, not the old wood)
  return { x: x0 + CELL * (0.2 + 0.6 * h), y: 396 + 142 * hash(n * 2.3 + 2), h: (down ? -0.62 : 1) * (12 + 13 * hash(n * 7.9 + 3)) * (n >= 0 && n < 3 ? 0.55 : 1), wx: 120 + 90 * hash(n * 4.3 + 5), wy: 32 + 16 * hash(n * 6.1 + 6) };
}
const knolls = new Map(), knollOf = i => { let k = knolls.get(i); if (!k) knolls.set(i, k = knoll(i)); return k; };
function raw(x, y) {
  const xh = home(x), t = clamp((y - FAR) / (NEAR - FAR), 0, 1.2), a = Math.max(0, 1 - t), far = farUp(x) * a * Math.sqrt(a) * (1 + 0.25 * t), near = nearUp(xh) * t * t; let v = far + near;
  const xk = x < START + TURN ? x : xh + TURN, c = Math.floor(xk / CELL), dx0 = x - xk; for (let i = c - 2; i <= c + 2; i++) { const k = knollOf(i), dx = (x - dx0 - k.x) / k.wx, dy = (y - k.y) / k.wy, d = dx * dx + dy * dy; if (d < 9) v += k.h * Math.exp(-d) * soft((y - FAR) / 30) * soft((612 - y) / 46); }
  return v;
}
// Level places: [x in its land, y, half as wide, half as deep, how far it takes to run out sideways and in depth].
const ROUND = [450, 489, 92, 12, 90, 26], SITE = [450, 377, 140, 12, 120, 26];
const LEVEL = { court: [[450, 374, 392, 44, 60, 44], ROUND], stream: [[222, 347, 96, 8, 80, 26], [678, 347, 96, 8, 80, 26], [454, 384, 70, 6, 60, 22], ROUND], lights: [[222, 347, 96, 8, 80, 26], [678, 347, 96, 8, 80, 26], SITE, ROUND], tiles: [[214, 347, 96, 8, 80, 26], [450, 374, 238, 16, 110, 28], ROUND],
  fountain: [[450, 376, 204, 15, 120, 28], ROUND], edge: [] };
function full(x, y) {
  let v = raw(x, y); const s = Math.floor(x / LAND), L = LEVEL[idOf(s)] || [SITE, ROUND], lx = x - s * LAND;
  for (const [cx, cy, hw, hh, sx, sy] of L) { const m = soft(1 - (Math.abs(lx - cx) - hw) / sx) * soft(1 - (Math.abs(y - cy) - hh) / sy); if (m > 0) v += (raw(s * LAND + cx, cy) - v) * m; }
  return v;
}

// The sums above are done once for a net of places in each shape of land; in between it is smooth enough for a straight line.
const GX = 12.5, GY = 6, NX = LAND / GX + 1, Y0 = 312, NY = 55, nets = new Map();
function netOf(s) { const k = shapeOf(s); let n = nets.get(k); if (!n) { if (nets.size > 40) nets.clear(); n = new Float32Array(NX * NY); for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) n[j * NX + i] = full(Math.min(k * LAND + i * GX, (k + 1) * LAND - 0.001), Y0 + j * GY); nets.set(k, n); } return n; }
export function lift(x, y) {
  const s = Math.floor(x / LAND), n = netOf(s), fx = (x - s * LAND) / GX, fy = clamp((y - Y0) / GY, 0, NY - 1.001), i = Math.min(NX - 2, fx | 0), j = fy | 0, u = fx - i, v = fy - j, q = j * NX + i;
  const a = n[q] + (n[q + 1] - n[q]) * u, b = n[q + NX] + (n[q + NX + 1] - n[q + NX]) * u; return a + (b - a) * v;
}
// The depth whose ground is seen in row `row` of the picture, at x.
export function depthAt(x, row, near) {
  let lo = FAR - 6, hi = NEAR + 40; if (near != null) { lo = Math.max(lo, near - 30); hi = Math.min(hi, near + 30); if (lo - lift(x, lo) > row) lo = FAR - 6; if (hi - lift(x, hi) < row) hi = NEAR + 40; }
  for (let i = 0; i < 14 && hi - lo > 0.15; i++) { const m = (lo + hi) / 2; if (m - lift(x, m) < row) lo = m; else hi = m; } return (lo + hi) / 2;
}
// The middle of the path that runs along the front, and how worn its stones are: new by the palace, sunk into the grass farther out.
export const pathY = x => 588 + 2.6 * Math.sin(home(x) / TURN * TAU * 4 + 1) + 1.8 * Math.sin(home(x) / TURN * TAU * 11);
const WORN = { edge: 0.5, court: 0, stream: 0.2, lights: 0.16, tiles: 0.08, arches: 0.42, rosearch: 0.26, terrace: 0.2, fountain: 0.06, canopy: 0.48, orchard: 0.62 };
export const between = (x, of) => { const q = x / LAND - 0.5, s = Math.floor(q); return [of(idOf(s)), of(idOf(s + 1)), soft((q - s - 0.18) / 0.64)]; };      // the value of the two nearest lands and how far it is from the one to the other
export const wornAt = x => { const [a, b, t] = between(x, id => WORN[id]); return a + (b - a) * t; };
