// Things that are drawn once and kept as a picture (trees, flowers, pots, the shapes for shadows).
// Painting one takes long enough to be seen as a jerk when you walk along the garden, so it is done by a
// helper beside the page (sprite-worker.js), which has this same file; scene.js asks, goes on drawing, and puts
// the picture in when it comes. Where a browser has no such helper, scene.js paints them itself, a few at a time.
import { TREE, seasonTree } from './views.js';
import { turn, frost } from './season.js';
import { clamp, hash } from './sky.js';
import { onForget } from './fresh.js';
import { keeping } from './kept.js';

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
export const TWO = { drawPlant: 1, drawFeature: 1, drawFestive: 1, drawBuild: 1, drawLake: 1 };   // the drawings that are first told which one to draw
const TW = 150, TH = 118, TS = 0.23;
let TC = null, slow = false;
export const inHelper = () => { slow = true; };                          // (the helper paints in plain memory: it reads every picture back for the light on it)

// Draws a thing once into a picture of its own. fn(c, emit) draws it with its foot at (0, 0). First small, only to see how large it is.
export function makeSprite(fn, res) {
  if (!TC) TC = sheet(TW, TH).getContext('2d', { willReadFrequently: true });
  TC.setTransform(1, 0, 0, 1, 0, 0); TC.clearRect(0, 0, TW, TH); TC.setTransform(TS, 0, 0, TS, 75, 106);
  const emits = [], out = fn(TC, (x, y, r, col, a) => emits.push([x, y, r, col, a])) || {};
  const d = TC.getImageData(0, 0, TW, TH).data; let x0 = TW, x1 = -1, y0 = TH, y1 = -1;
  for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) if (d[(y * TW + x) * 4 + 3] > 5) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { cv: null, x0: 0, y0: 0, x1: 0, y1: 0, res, pts: [], emits, h: 0, px: 0 };
  const b = { x0: (x0 - 75) / TS - 7, x1: (x1 + 1 - 75) / TS + 7, y0: (y0 - 106) / TS - 7, y1: Math.min(40, (y1 + 1 - 106) / TS + 7) };
  const cv = sheet((b.x1 - b.x0) * res, (b.y1 - b.y0) * res), c = cv.getContext('2d', slow ? { willReadFrequently: true } : undefined);
  c.setTransform(res, 0, 0, res, -b.x0 * res, -b.y0 * res);
  const again = fn(c, () => {}) || out;
  return Object.assign(b, { cv, res, pts: Array.isArray(again.pts) ? again.pts.slice(0, 12) : [], emits, h: again.h || -b.y0, px: cv.width * cv.height });
}

const KEEPS = { box: 1, laurel: 1, rosemary: 1, olive: 1, wood: 1, thyme: 1 };      // of the wild things, those that stay green in winter
// job: { tree, v } a tree of the far row (views.js), or { d, a, b } one of the drawings with what it is told; h: how high it is said to be.
// draw(name, c, a, b): calls that drawing.
// finely(on, fn): plants.js's way of painting leaf by leaf (null: in the simple way, where the page itself has to paint).
export function paintJob(job, res, draw, finely) {
  const shape = job.b && job.b.reveal != null && !job.h, fine = !!finely && !shape && job.d !== 'drawHouse' && !job.tree;
  const sp = fine ? finely(true, () => paintIt(job, res, draw)) : paintIt(job, res, draw);
  if (job.sea && sp.cv) { if (job.tree) seasonTree(sp.cv, job.tree, job.v, job.sea); else turn(sp.cv, job.sea, { how: job.d === 'drawPlant' || (job.d === 'drawWild' && KEEPS[job.a.kind]) ? 'ever' : 'lawn', u: 0.4, v: job.sea === 'fall' ? 0.72 : 0.5 }); }
  if (job.frost && sp.cv) frost(sp.cv, job.frost, job.d !== 'drawPlant' && job.d !== 'drawWild' && !job.tree, 0);        // the greens of the season (season.js)
  if (finely && sp.cv && !shape && job.d !== 'drawHouse') relief(sp, job.d === 'drawFlowers' || job.d === 'drawWild' ? 0.5 : job.d === 'drawPot' ? 0.4 : 1);
  return sp;
}
// The whole of a picture as one round body in the light: brighter and warmer where it looks at the sun, darker and cooler under
// its own weight, with the fine unevenness that a real surface has. k: how strong.
export function relief(sp, k) {
  const cv = sp.cv, c = cv.getContext('2d'), W = cv.width, H = cv.height, res = sp.res, im = c.getImageData(0, 0, W, H), d = im.data, q = Math.max(1, Math.round(res * 1.6)), w = Math.ceil(W / q) + 1, h = Math.ceil(H / q) + 1, F = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (Math.min(H - 1, y * q) * W + Math.min(W - 1, x * q)) * 4 + 3, j = (Math.min(H - 1, y * q + (q >> 1)) * W + Math.min(W - 1, x * q + (q >> 1))) * 4 + 3; F[y * w + x] = (d[i] + d[j]) / 510; }
  const T = new Float32Array(w * h), blur = (A, B, n, m, s1, s2, r) => { for (let j = 0; j < m; j++) { let s = 0; const at = i => A[j * s2 + (i < 0 ? 0 : i >= n ? n - 1 : i) * s1] * (i < 0 || i >= n ? 0 : 1); for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < n; i++) { B[j * s2 + i * s1] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } };
  const mass = new Float32Array(w * h); for (let x = 0; x < w; x++) { let s = 0; for (let y = 0; y < h; y++) { s = s * 0.965 + F[y * w + x]; mass[y * w + x] = s; } }       // how much lies above a point
  const R = Math.max(1, Math.round(7 * res / q)); for (let n = 0; n < 2; n++) { blur(F, T, w, h, 1, w, R); blur(T, F, h, w, w, 1, R); } blur(mass, T, w, h, 1, w, R >> 1 || 1); mass.set(T);
  const S = new Float32Array(w * h), step = 1.6 * R; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, gx = F[i + 1] - F[i - 1], gy = F[i + w] - F[i - w]; S[i] = clamp((gx * 0.5547 + gy * 0.8321) * step * 1.25, -1, 1) * 0.22 - 0.17 * Math.min(1, mass[i] * q / res / 46) + 0.05; }
  const n1 = 1 / (6.5 * res), n2 = 1 / (1.7 * res);
  for (let y = 0; y < H; y++) { const fy = y / q, y0 = Math.min(h - 2, fy | 0), ty = fy - y0; for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (d[i + 3] < 6) continue;
    const fx = x / q, x0 = Math.min(w - 2, fx | 0), tx = fx - x0, j = y0 * w + x0, s = ((S[j] * (1 - tx) + S[j + 1] * tx) * (1 - ty) + (S[j + w] * (1 - tx) + S[j + w + 1] * tx) * ty) * k;
    const g = (noise(x * n1, y * n1) - 0.5) * 0.15 + (noise(x * n2 + 9, y * n2) - 0.5) * 0.11 + (hash(x * 1.3 + y * 57.1) - 0.5) * 0.045, m = 1 + s + g * (0.4 + 0.6 * k), warm = s * 0.22 + g * 0.1;
    d[i] = d[i] * (m + warm); d[i + 1] = d[i + 1] * m; d[i + 2] = d[i + 2] * (m - warm);
  } }
  c.putImageData(im, 0, 0);
}
const NS = 64, NOISE = new Float32Array(NS * NS); for (let i = 0; i < NS * NS; i++) NOISE[i] = hash(i * 1.37 + 3);
function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let u = x - ix, v = y - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (iy & 63) * NS, b = ((iy + 1) & 63) * NS, p = ix & 63, q = (ix + 1) & 63; return (NOISE[a + p] * (1 - u) + NOISE[a + q] * u) * (1 - v) + (NOISE[b + p] * (1 - u) + NOISE[b + q] * u) * v; }
function paintIt(job, res, draw) {
  if (job.tree) return makeSprite(c => { TREE[job.tree](c, job.v * 3.3 + 1, job.sea); return { h: 0, pts: [] }; }, res);
  return makeSprite((c, emit) => {
    const o = TWO[job.d] ? job.b : job.a, own = Object.assign({}, o, { emit, sea: job.sea });
    const out = TWO[job.d] ? draw(job.d, c, job.a, own) : draw(job.d, c, own);
    return job.h ? { h: job.h, pts: [] } : out;
  }, res);
}

// The shape of a picture, small and soft (halved again and again): all that a shadow needs.
export function maskFor(cv) {
  let w = cv.width, h = cv.height; const tw = Math.max(2, Math.round(w / 4)), th = Math.max(2, Math.round(h / 12));
  while (w > tw || h > th) { const nw = Math.max(tw, Math.ceil(w / 2)), nh = Math.max(th, Math.ceil(h / 2)), nx = sheet(nw, nh); nx.getContext('2d', slow ? { willReadFrequently: true } : undefined).drawImage(cv, 0, 0, w, h, 0, 0, nw, nh); cv = nx; w = nw; h = nh; }
  return cv;
}

// ----- the helpers: one for the lawns (they take longest), one for the far ends of the lands (back.js), one or two for everything else -----
let helper = null, count = 0; const waits = new Map(), hire = [null, null, null, null, null], busy = [0, 0, 0, 0, 0], MORE = typeof navigator !== 'undefined' && navigator.hardwareConcurrency >= 6;
function gone() { helper = false; for (const w of hire) if (w) w.terminate(); for (const f of waits.values()) f(null); waits.clear(); }
// Asks for a picture. done(sprite), or done(null) when it has to be painted here after all. False: there is no helper.
export function ask(job, res, done) {
  if (helper === false) return false;
  const which = job.palace || job.sun || job.sky || job.five ? (MORE ? 4 : 2) : job.back ? 2 : job.land ? 1 : job.range ? (MORE ? 3 : 2) : MORE && busy[3] < busy[0] ? 3 : 0;
  if (!hire[which]) {
    if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' || typeof ImageBitmap !== 'function') { helper = false; return false; }
    try {
      helper = hire[which] = new Worker(new URL('./sprite-worker.js', import.meta.url), { type: 'module', name: keeping() ? 'keeps' : '' });
      helper.onmessage = e => { const m = e.data; if (m.none) { gone(); return; } const f = waits.get(m.id); waits.delete(m.id); if (f) f(m.sp || null); };
      helper.onerror = e => { if (e.preventDefault) e.preventDefault(); gone(); };
    } catch (e) { helper = false; return false; }
  }
  const id = ++count; busy[which]++; waits.set(id, sp => { busy[which]--; done(sp); });
  try { hire[which].postMessage({ id, job, res }); } catch (e) { waits.delete(id); busy[which]--; return false; }
  return true;
}
export const asked = () => waits.size;
// Starts the helpers before they are needed (they have to load the drawings first).
export function warm() { for (const job of [{ warm: 1 }, { warm: 1, land: 1 }, { warm: 1, back: 1 }, { warm: 1 }, { warm: 1, five: 1 }]) ask(job, 1, () => {}); if (!tidied && keeping()) { tidied = true; setTimeout(() => { if (hire[0]) hire[0].postMessage({ job: { tidy: 1 } }); }, 25000); } }
let tidied = false;
// After a phone has taken back its pictures (fresh.js) the helpers start afresh too: theirs are empty as well.
onForget(() => { TC = null; if (helper === false) return; for (const w of hire) if (w) w.terminate(); hire.fill(null); busy.fill(0); helper = null; waits.clear(); });