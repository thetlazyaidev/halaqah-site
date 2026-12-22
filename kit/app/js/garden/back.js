// The far end of the garden: rolling ground and what stands on it. It is ONE country, painted in world measures (x along the whole
// garden): the hills (terrain.js), the trees, bushes, flowers, old walls and stones run on from land to land, and what grows changes
// slowly from one land's plants to the next one's (GROWING, mixed by `between`). A land's sheet is only a window on that country, cut
// off straight at its two sides, so two sheets meet without a mark: everything near a border must be drawn the same by both. So:
//   - what belongs to the country is drawn from numbers that hang on the place (`cells`), never on the land;
//   - what a land brings when it is opened (PLACE) stays well inside it (about 100 .. 800).
// From the first orchard on the country repeats itself every three lands (terrain.js, `home`).
// Painted once for each land, by the helper beside the page (sprite.js), with the far row of the flat lawn at y = 0, a land 900 wide, light from the upper left.
import { TAU, clamp, lerp, hash, mix, css } from './sky.js';
import { rng } from './clouds.js';
import { TREE } from './views.js';
import * as Fine from './fine.js';
import { GREEN, clump, bush, blossoms, grass, reeds, iris, fern, lavender, rock, daisies, hive, sleeping } from './wild.js';
import { lift, home, between } from './terrain.js';
import { turn } from './season.js';

export const BOX = { M: 2, TOP: 500, BOT: 66 };
const LAND = 900, KB = 1 - (558 - 322) / 405.9, sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };

// ---------- the shape of the ground (x: in the whole garden; the answer: how high above y = 0) ----------
const hill = (x, at, wide, h) => { const q = Math.abs(x - at) / wide; return q >= 1 ? 0 : h * (0.5 + 0.5 * Math.cos(Math.PI * q)); };
const level = (x, a, b, soft, h) => { const s = t => { t = clamp(t); return t * t * (3 - 2 * t); }; return h * s((x - a) / soft) * s((b - x) / soft); };
const wave = (x, n, ph) => Math.sin(x / 2700 * TAU * n + (ph || 0));                  // (repeats itself every three lands)
const E = x => lift(x, 322) / KB;                                         // the land itself
export const ridge = x => E(x) + 64 + 24 * wave(x, 2, 1) + 17 * wave(x, 5, 2) + 8 * wave(x, 11);       // the slope behind, in the colours of the chosen view
const KNOLLS = [[1100, 200, 40], [1590, 210, 58], [2320, 400, 78], [3690, 130, 18], [4400, 180, 26], [4740, 230, 24], [5200, 210, 34], [6750, 420, 22], [7450, 240, 42], [7860, 230, 28], [8370, 260, 34], [9290, 300, 44], [10350, 320, 36]];
const quiet = x => 1 - Math.max(level(x, 0, 900, 50, 1), level(x, 2880, 3420, 90, 1), level(x, 3700, 4360, 90, 1));        // where something is built the ground is even
const rise = x => { x = home(x); let h = 18 + quiet(x) * (6 * wave(x, 4, 1) + 4 * wave(x, 9, 2) + 2 * wave(x, 17)) + level(x, 5430, 6270, 230, 88); for (const k of KNOLLS) h += hill(x, k[0], k[1], k[2]); return E(x) + h; };      // the ground the plants and walls stand on
const swell = x => { x = home(x); return E(x) + 10 + (0.3 + 0.7 * quiet(x)) * (6 + 8 * wave(x, 3, 1) + 5 * wave(x, 7, 2) + 3 * wave(x, 13)) - hill(x, 1330, 120, 9); };      // low knolls in front of them
export const footOf = (s, x) => rise(s * LAND + x);
export const placeOf = (id, isBuilt) => (id === 'edge' || !isBuilt ? 'far' : PLACE[id] ? id : 'orchard');
// Goes along the country in steps of `size` (2700 must be a whole number of them): fn(x where the step begins, its own chance numbers)
function cells(x0, x1, size, seed, fn) { for (let i = Math.floor(x0 / size); i * size < x1; i++) fn(i * size, rng(Math.round(Math.floor((home(i * size + size / 2) + 9000) / size) * 13 + seed))); }

// ---------- the ground itself ----------
// What grows beyond the garden belongs to the view behind it (views.js): its colours, its small trees.
const BEYOND = {
  hills: { tones: [[96, 126, 66], [136, 160, 84], [190, 196, 118]], small: ['olive', 'cypress', 'shrub', 'round'], rocks: 2 },
  coast: { tones: [[112, 128, 74], [160, 164, 98], [212, 200, 142]], small: ['pine', 'shrub', 'olive', 'shrub'], rocks: 6 },
  desert: { tones: [[170, 128, 84], [212, 170, 116], [240, 208, 152]], small: ['tuft', 'shrub', 'tuft', 'palm'], rocks: 5 },
  peaks: { tones: [[70, 104, 64], [108, 140, 80], [164, 182, 112]], small: ['fir', 'fir', 'shrub', 'cedar'], rocks: 9 },
};
const FOOT = [140, 184, 112], LAWN = [[58, 110, 62], [98, 152, 80], [146, 188, 106], [204, 222, 146]];
function ground(c, x0, x1, F, ramp, foot, o) {
  const a = o.seed, bumpy = x => 0.5 + 0.22 * wave(x, 12, a) + 0.16 * wave(x, 26, a * 2) + 0.12 * wave(x, 6, a * 3), lit = x => clamp(0.52 + (F(x + 7) - F(x - 7)) / 14 + (bumpy(x) - 0.5) * 0.26);
  for (let x = Math.floor(x0 / 2.5) * 2.5; x < x1; x += 2.5) {
    const y = -F(x + 1.25), low = -E(x), g = c.createLinearGradient(0, y, 0, foot ? low + 34 : Math.max(y + 30, low + 8)), k = lit(x); g.addColorStop(0, css(Fine.tone(ramp, k + 0.1))); g.addColorStop(0.3, css(Fine.tone(ramp, k))); g.addColorStop(foot ? 0.72 : 1, css(foot ? mix(Fine.tone(ramp, k), foot, 0.6) : Fine.tone(ramp, k - 0.14))); if (foot) g.addColorStop(1, css(foot));
    c.fillStyle = g; c.beginPath(); c.moveTo(x, -F(x)); c.lineTo(x + 3.1, -F(x + 3.1)); c.lineTo(x + 3.1, BOX.BOT); c.lineTo(x, BOX.BOT); c.fill();
  }
  // its grass: short blades, each a little lighter or darker than the ground it stands on; the top edge is made by them alone
  const tall = o.tall || 6;
  cells(x0 - 12, x1 + 12, 30, 500 + a * 97, (at, R) => {
    for (let i = 0, n = 30 * (o.many || 5); i < n; i++) {
      const x = at + R() * 30, f = F(x), e = E(x), q = i % 4 === 0 ? 0 : Math.pow(R(), 1.3), y = -f + q * (f - e + (foot ? 42 : 8)), h = tall * (0.4 + 0.8 * R()) * (q ? 0.8 : 1), k = lit(x) + (R() - 0.5) * 0.5 - 0.06 * q, w = 0.5 + 0.6 * R(), lean = R() - 0.4;
      const col = Fine.tone(ramp, k); c.strokeStyle = css(foot ? mix(col, foot, 0.55 * q) : col, 0.9); c.lineWidth = w; c.beginPath(); c.moveTo(x, y + 1.5); c.quadraticCurveTo(x, y - h * 0.6, x + lean * h * 0.8, y - h); c.stroke();
    }
  });
}
const small = (c, kind, x, y, s, v) => { c.save(); c.translate(x, y); c.scale(s, s); TREE[kind](c, v * 3.3 + 1); c.restore(); };
function beyond(c, x0, x1, view) {
  const B = BEYOND[view] || BEYOND.hills; ground(c, x0, x1, ridge, B.tones, null, { seed: 1, many: 4.5, tall: view === 'desert' ? 4 : 7 });
  cells(x0 - 60, x1 + 60, 27, 900, (at, R) => { const x = at + R() * 27, d = R(), q = R(), kind = B.small[(R() * B.small.length) | 0], s = (kind === 'shrub' ? 0.62 : kind === 'tuft' ? 0.7 : 0.24) * (0.8 + 0.5 * q), y = -ridge(x) + d * d * 24; c.fillStyle = 'rgba(30,44,30,0.22)'; c.beginPath(); c.ellipse(x + 10 * s, y, 34 * s, 5 * s, 0, 0, TAU); c.fill(); small(c, kind, x, y, s, (q * 3) | 0); });
  cells(x0 - 40, x1 + 40, 90, 950, (at, R) => { const x = at + R() * 90, w = 12 + 22 * R(), dy = 4 + 16 * R(); if (R() * 10 < B.rocks) rock(c, R, x, -ridge(x) + dy, w, w * 0.6, { ramp: view === 'desert' ? SANDY : null, moss: view === 'peaks' ? 0.5 : 0 }); });
}
const SANDY = [[130, 92, 64], [186, 140, 98], [222, 180, 132], [246, 218, 176]];

// ---------- stone ----------
const STONE = [[132, 104, 74], [188, 158, 116], [226, 202, 158], [248, 236, 206]], TERRA = [[128, 66, 42], [186, 104, 70], [214, 138, 98], [238, 178, 138]];
// A wall of cut blocks between two lines: every block has its own tone, a lit upper edge and a shaded joint.
function blocks(c, R, x0, x1, top, bot, high, long, ramp) {
  ramp = ramp || STONE; c.fillStyle = css(mix(ramp[0], ramp[1], 0.45)); c.fillRect(x0, top, x1 - x0, bot - top);
  let row = 0; for (let y = bot; y > top; y -= high, row++) for (let x = x0 - (row % 2 ? long * 0.5 : 0) - R() * 4; x < x1;) {
    const w = long * (0.8 + 0.4 * R()), a = Math.max(x0, x + 0.35), b = Math.min(x1, x + w - 0.35), t = Math.max(top, y - high + 0.35), h = y - 0.35 - t; x += w; if (b - a < 0.6 || h < 0.6) continue;
    const k = 0.54 + (R() - 0.5) * 0.26, col = Fine.own(Fine.tone(ramp, k), 0.3 + 0.4 * R()); c.fillStyle = css(col); c.fillRect(a, t, b - a, h);
    c.fillStyle = 'rgba(255,250,228,0.34)'; c.fillRect(a, t, b - a, 0.7); c.fillRect(a, t, 0.6, h); c.fillStyle = 'rgba(84,58,34,0.26)'; c.fillRect(a, t + h - 0.8, b - a, 0.8); c.fillRect(b - 0.6, t, 0.6, h);
  }
}
// a long slab that stands out: light on top, its own shade under it
function slab(c, x0, x1, y, h, shade) {
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, css(STONE[3])); g.addColorStop(0.35, css(mix(STONE[3], STONE[2], 0.6))); g.addColorStop(1, css(mix(STONE[2], STONE[1], 0.75))); c.fillStyle = g; c.fillRect(x0, y, x1 - x0, h);
  c.fillStyle = 'rgba(96,70,42,0.3)'; for (let x = x0 + 21; x < x1 - 4; x += 30 + 8 * hash(x)) c.fillRect(x, y, 0.6, h);
  if (shade !== 0) { const s = shade || 6, q = c.createLinearGradient(0, y + h, 0, y + h + s); q.addColorStop(0, 'rgba(70,46,30,0.46)'); q.addColorStop(1, 'rgba(70,46,30,0)'); c.fillStyle = q; c.fillRect(x0 + 1, y + h, x1 - x0 - 2, s); }
}
const star = (c, x, y, r, inn) => { c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * (inn || 0.7) : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };
const TILE = { sea: [54, 160, 158], blue: [42, 88, 152], white: [244, 238, 222], gold: [226, 176, 74] };
function band(c, R, x0, x1, y, h) {
  c.fillStyle = css(TILE.white); c.fillRect(x0, y, x1 - x0, h); const n = Math.max(1, Math.round((x1 - x0) / h)), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, my = y + h / 2, k = (R() - 0.5) * 26; c.fillStyle = css([TILE.sea[0] + k, TILE.sea[1] + k, TILE.sea[2] + k]); c.fillRect(x - w / 2 + 0.4, y + 1.2, w - 0.8, h - 2.4); c.fillStyle = css(TILE.white); star(c, x, my, h * 0.43); c.fill(); c.fillStyle = css([TILE.blue[0] + k, TILE.blue[1] + k, TILE.blue[2] + k]); star(c, x, my, h * 0.34); c.fill(); c.fillStyle = css(TILE.gold); c.beginPath(); c.arc(x, my, h * 0.1, 0, TAU); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(x0, y + 1, x1 - x0, h * 0.24); c.fillStyle = 'rgba(70,46,30,0.3)'; c.fillRect(x0, y + h, x1 - x0, 1.4);
}
// A whole field of star tiles (inside a clip): stars, the crosses between them, white joints.
function zellige(c, R, x0, x1, y0, y1, s) {
  c.fillStyle = css(TILE.white); c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let j = 0, y = y0; y < y1 + s; y += s / 2, j++) for (let x = x0 + (j % 2 ? s / 2 : 0); x < x1 + s; x += s) { const k = (R() - 0.5) * 30, col = j % 2 ? (Math.round(x / s) % 2 ? TILE.gold : TILE.blue) : TILE.sea; c.fillStyle = css([col[0] + k, col[1] + k, col[2] + k]); star(c, x, y, s * 0.46, 0.72); c.fill(); c.fillStyle = css(j % 2 ? TILE.white : TILE.blue); star(c, x, y, s * 0.2, 0.6); c.fill(); }
}
// Roundness over something already painted (only there): light from the left.
const round = (c, x, w, y, h, k) => { const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, `rgba(255,248,220,${0.16 * k})`); g.addColorStop(0.24, `rgba(255,248,220,${0.34 * k})`); g.addColorStop(0.5, 'rgba(90,60,40,0)'); g.addColorStop(1, `rgba(72,46,42,${0.46 * k})`); c.fillStyle = g; c.fillRect(x - w / 2, y, w, h); };

// The garden's pillar. y: the ground there. The foot and the head have the same measure in every land.
function pillar(c, R, x, y, w, h, top) {
  c.fillStyle = 'rgba(30,40,24,0.3)'; c.beginPath(); c.ellipse(x + w * 0.2, y + 1, w * 0.9, 4, 0, 0, TAU); c.fill();
  blocks(c, R, x - w / 2, x + w / 2, y - h, y + 4, 11, w * 0.62); round(c, x, w, y - h, h + 4, 0.9);
  blocks(c, R, x - w / 2 - 3.5, x + w / 2 + 3.5, y - 12, y + 5, 17, w * 0.8); round(c, x, w + 7, y - 12, 17, 0.8); slab(c, x - w / 2 - 4, x + w / 2 + 4, y - 14, 3, 0);
  slab(c, x - w / 2 - 2, x + w / 2 + 2, y - h - 2, 3, 3); slab(c, x - w / 2 - 5, x + w / 2 + 5, y - h - 7, 5, 4); round(c, x, w + 10, y - h - 7, 8, 0.6);
  const t = y - h - 7;
  if (top === 'ball') { blocks(c, R, x - 4, x + 4, t - 4, t, 4, 9); Fine.ball(c, x, t - 12, 8.6, [222, 198, 154]); }
  else if (top === 'urn') urn(c, R, x, t, 1);
  else if (top === 'dome') dome(c, x, t, w * 0.5, w * 1.1);
  else if (top === 'lamp') lamp(c, x, t, 1);
  return t;
}
function urn(c, R, x, y, s, flower) {
  c.save(); c.translate(x, y); c.scale(s, s); const shape = () => { c.beginPath(); c.moveTo(-6, 0); c.lineTo(-5, -3); c.quadraticCurveTo(-2, -5, -3, -8); c.bezierCurveTo(-15, -12, -13, -20, -11, -25); c.lineTo(11, -25); c.bezierCurveTo(13, -20, 15, -12, 3, -8); c.quadraticCurveTo(2, -5, 5, -3); c.lineTo(6, 0); c.closePath(); };
  const g = c.createLinearGradient(-13, 0, 13, 0); g.addColorStop(0, css(STONE[2])); g.addColorStop(0.28, css(STONE[3])); g.addColorStop(0.6, css(STONE[2])); g.addColorStop(1, css(mix(STONE[1], STONE[0], 0.5))); c.fillStyle = g; shape(); c.fill();
  c.strokeStyle = 'rgba(96,68,40,0.35)'; c.lineWidth = 0.7; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * 0.8, -9); c.quadraticCurveTo(i * 4.4, -14, i * 3.4, -22); c.stroke(); } slab(c, -13, 13, -27, 3.4, 3);
  bush(c, R, 0, -25, 34, 22, GREEN.laurel, { size: 4, flower: flower || [[[232, 96, 128], [250, 190, 204]], 12, 1.7] }); c.restore();
}
function dome(c, x, y, hw, h) {
  const shape = () => { c.beginPath(); c.moveTo(x - hw, y); c.bezierCurveTo(x - hw * 1.24, y - h * 0.5, x - hw * 0.3, y - h * 0.74, x, y - h); c.bezierCurveTo(x + hw * 0.3, y - h * 0.74, x + hw * 1.24, y - h * 0.5, x + hw, y); c.closePath(); };
  const g = c.createLinearGradient(x - hw * 1.1, 0, x + hw * 1.1, 0); g.addColorStop(0, 'rgb(72,176,170)'); g.addColorStop(0.26, 'rgb(142,224,212)'); g.addColorStop(0.55, 'rgb(50,152,150)'); g.addColorStop(1, 'rgb(22,84,100)'); c.fillStyle = g; shape(); c.fill();
  c.save(); shape(); c.clip(); c.lineWidth = Math.max(0.4, hw * 0.026); for (let i = -4; i <= 4; i++) { const f = i / 4.6; c.strokeStyle = 'rgba(14,66,84,0.4)'; c.beginPath(); c.moveTo(x + f * hw, y); c.bezierCurveTo(x + f * hw * 1.24, y - h * 0.5, x + f * hw * 0.3, y - h * 0.74, x, y - h); c.stroke(); } for (let k = 1; k < 7; k++) { c.strokeStyle = k % 2 ? 'rgba(236,252,246,0.3)' : 'rgba(14,66,84,0.22)'; c.beginPath(); c.ellipse(x, y - h * k * 0.125, hw * 1.2, hw * 0.1, 0, 0, Math.PI); c.stroke(); } c.restore();
  c.fillStyle = css(TILE.gold); c.fillRect(x - 0.7, y - h - hw * 0.55, 1.4, hw * 0.6); Fine.ball(c, x, y - h - hw * 0.12, Math.max(1.2, hw * 0.12), [222, 170, 62]); Fine.ball(c, x, y - h - hw * 0.42, Math.max(0.9, hw * 0.08), [222, 170, 62]);
}
const LAMP_UP = 25;
function lamp(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); const m = c.createLinearGradient(-8, 0, 8, 0); m.addColorStop(0, 'rgb(196,146,72)'); m.addColorStop(0.35, 'rgb(246,212,132)'); m.addColorStop(1, 'rgb(112,74,40)');
  c.fillStyle = m; c.fillRect(-7, -4, 14, 4); c.fillRect(-2, -12, 4, 8); c.fillRect(-9, -15, 18, 3.4); const g = c.createRadialGradient(-1, -25, 1, 0, -25, 13); g.addColorStop(0, 'rgb(255,250,222)'); g.addColorStop(1, 'rgb(234,206,146)'); c.fillStyle = g; c.beginPath(); c.moveTo(-6.4, -15); c.lineTo(-8, -33); c.lineTo(8, -33); c.lineTo(6.4, -15); c.fill();
  c.strokeStyle = 'rgb(126,86,46)'; c.lineWidth = 1.1; c.beginPath(); for (const f of [-1, -0.34, 0.34, 1]) { c.moveTo(f * 6.4, -15); c.lineTo(f * 8, -33); } c.moveTo(-7.2, -24); c.lineTo(7.2, -24); c.stroke();
  c.fillStyle = m; c.beginPath(); c.moveTo(-10, -33); c.quadraticCurveTo(-4, -37, -2, -43); c.lineTo(2, -43); c.quadraticCurveTo(4, -37, 10, -33); c.closePath(); c.fill(); Fine.ball(c, 0, -45, 2.2, [222, 170, 62]); c.restore();
}
const glow = (o, x, y, s) => { o.lamps.push([x, y, 110 * s, [255, 196, 110], 0.55], [x, y, 13 * s, [255, 244, 210], 0.9]); };

const foliage = (c, R, x, y, w, h, ramp, o) => bush(c, R, x, y, w, h, ramp, Object.assign({ size: 4.6 }, o));

// ---------- arches ----------
// (a pointed arch: its inner line as points, from the left foot to the right one)
function archPoints(x, hw, spring, apex, n) {
  const d = spring - apex, B = (p, t) => { const u = 1 - t; return u * u * u * p[0] + 3 * u * u * t * p[1] + 3 * u * t * t * p[2] + t * t * t * p[3]; }, out = [];
  for (let i = 0; i <= n; i++) { const t = i / n, l = t <= 0.5, q = l ? t * 2 : 2 - t * 2, px = B([-hw, -hw, -hw * 0.42, 0], q), py = B([spring, spring - d * 0.62, apex + d * 0.08, apex], q); out.push([x + (l ? px : -px), py]); }
  return out;
}
const archPath = (c, x, hw, spring, apex, base) => { const P = archPoints(x, hw, spring, apex, 24); c.moveTo(x - hw, base); for (const p of P) c.lineTo(p[0], p[1]); c.lineTo(x + hw, base); c.closePath(); };
// the ring of wedge stones round an arch, light and red by turns
function voussoirs(c, R, x, hw, spring, apex, w, n) {
  const P = archPoints(x, hw, spring, apex, n * 2); const out = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)]; let nx = b[1] - a[1], ny = -(b[0] - a[0]); const l = Math.hypot(nx, ny) || 1; return [p[0] + nx / l * w, p[1] + ny / l * w]; });
  for (let i = 0; i < n; i++) { const a = i * 2, b = a + 2, ramp = i % 2 ? TERRA : STONE, k = 0.62 + (R() - 0.5) * 0.24 - 0.14 * (i / n); c.fillStyle = css(Fine.tone(ramp, k)); c.beginPath(); c.moveTo(P[a][0], P[a][1]); c.lineTo(P[a + 1][0], P[a + 1][1]); c.lineTo(P[b][0], P[b][1]); c.lineTo(out[b][0], out[b][1]); c.lineTo(out[a + 1][0], out[a + 1][1]); c.lineTo(out[a][0], out[a][1]); c.closePath(); c.fill(); c.strokeStyle = 'rgba(88,58,36,0.5)'; c.lineWidth = 0.6; c.stroke(); }
  c.strokeStyle = 'rgba(255,248,224,0.6)'; c.lineWidth = 1.3; c.beginPath(); out.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); c.strokeStyle = 'rgba(70,44,28,0.55)'; c.lineWidth = 1; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
}
// Something painted on a sheet of its own (so that arches can be cut out of it), worn like real stone, and then laid down.
function apart(c, o, fn) {
  const cv = sheet(c.canvas.width, c.canvas.height), k = cv.getContext('2d'); k.setTransform(c.getTransform()); fn(k); Fine.worn(k, cv.width, cv.height, o.res, 0.9);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(cv, 0, 0); c.restore(); cv.width = cv.height = 1;
}
// cuts an arch through, and leaves the thickness of the wall to be seen on its left side
function opening(k, R, x, hw, spring, apex, deep) {
  k.save(); k.beginPath(); archPath(k, x, hw, spring, apex, 12); k.clip(); k.globalCompositeOperation = 'source-over'; blocks(k, R, x - hw, x + hw, apex - 2, 12, 10, 14, [[104, 76, 54], [150, 118, 84], [188, 156, 114], [216, 188, 146]]);
  const g = k.createLinearGradient(0, apex, 0, 0); g.addColorStop(0, 'rgba(52,32,28,0.62)'); g.addColorStop(0.5, 'rgba(52,32,28,0.2)'); g.addColorStop(1, 'rgba(120,130,80,0.2)'); k.fillStyle = g; k.fillRect(x - hw, apex - 2, hw * 2, 20 - apex);
  k.globalCompositeOperation = 'destination-out'; k.fillStyle = '#000'; k.beginPath(); archPath(k, x + deep, hw, spring, apex + 2, 14); k.fill(); k.restore();
}
function merlons(c, R, x0, x1, top) {
  const n = Math.max(1, Math.round((x1 - x0) / 25)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + i * w + 1; for (const [a, b, u] of [[0, w - 2, 6], [w * 0.17, w * 0.83 - 2, 12], [w * 0.35, w * 0.65 - 2, 18]]) { blocks(c, R, x + a, x + b, top - u, top - u + 6.4, 6.4, w * 0.5); c.fillStyle = 'rgba(255,250,230,0.5)'; c.fillRect(x + a, top - u, b - a, 1); } }
}
// a climbing plant from the ground up a wall, with its stems, its bunches of leaves and flowers
function climber(c, R, x, y, w, h, ramp, flower) {
  const heads = []; for (let s = 0; s < 4; s++) { let px = x + (s - 1.5) * w * 0.12, py = y, dir = (s - 1.5) * 0.2 + (R() - 0.5) * 0.3; const hh = h * (0.55 + 0.45 * R()) / 9; c.strokeStyle = 'rgb(98,74,50)'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(px, py); for (let i = 0; i < 9; i++) { px += dir * w / 8 + (R() - 0.5) * w * 0.16; py -= hh; dir = dir * 0.8 + (R() - 0.5) * 0.5; c.lineTo(px, py); if (i > 0 || R() < 0.6) heads.push([px + (R() - 0.5) * 8, py, 6 + w * 0.13 * (0.6 + 0.8 * R())]); } c.stroke(); }
  heads.sort((p, q) => p[1] - q[1]); for (const [hx, hy, r] of heads) clump(c, R, hx, hy, r, r * 0.85, ramp, { size: 4.2, lift: (R() - 0.5) * 0.16 });
  if (flower) blossoms(c, R, flower, () => { const [hx, hy, r] = heads[(R() * heads.length) | 0], a = R() * TAU; return [hx + Math.cos(a) * r * 0.8 * R(), hy + Math.sin(a) * r * 0.8 * R()]; });
}
// A hedge leaf by leaf along the ground F. up(x): how high. Its top is lit, its foot dark.
function hedge(c, R, F, x0, x1, up, ramp, size) {
  const top = x => -F(x) - up(x); c.fillStyle = css(mix(ramp[0], ramp[1], 0.4)); c.beginPath(); c.moveTo(x0, 4 - F(x0)); for (let x = x0; x <= x1; x += 4) c.lineTo(Math.min(x, x1), top(x) + 2); c.lineTo(x1, 4 - F(x1)); for (let x = x1; x > x0; x -= 8) c.lineTo(x, 4 - F(x)); c.closePath(); c.fill();
  const s = size || 4.6, list = []; for (let i = 0, n = (x1 - x0) * up((x0 + x1) / 2) / (s * s * 0.27); i < n; i++) { const x = lerp(x0, x1, R()), u = up(x), q = R() < 0.14 ? R() * 0.06 : R(), y = top(x) + q * (u + 2) + (q < 0.05 ? -s * 0.3 * R() : 0), edge = clamp(1 - q * u / 15), t = 0.36 + 0.46 * edge - 0.24 * q + (R() - 0.5) * 0.4 + 0.07 * Math.sin(x / 23 + q * 4) + 0.06 * Math.sin(x / 9 - q * 9); list.push([t, x, y, R(), R()]); }
  list.sort((p, q) => p[0] - q[0]); for (const [t, x, y, a, b] of list) { const an = a * TAU, L = s * (0.7 + 0.6 * b); Fine.leaf(c, x, y, Math.cos(an), Math.sin(an), L, L * 0.34, Fine.own(Fine.tone(ramp, t), a), (b - 0.5) * 0.5, 0); }
  for (let x = x0; x < x1; x += 5) { const w = Math.min(5.4, x1 - x), y = -F(x), g = c.createLinearGradient(0, y - 24, 0, y + 4); g.addColorStop(0, 'rgba(8,30,20,0)'); g.addColorStop(1, 'rgba(8,30,20,0.5)'); c.fillStyle = g; c.fillRect(x, y - 24, w, 27); }
}
function pot(c, R, x, y, kind, s) {
  c.save(); c.translate(x, y); c.scale(s || 1, s || 1); c.fillStyle = 'rgba(30,40,24,0.34)'; c.beginPath(); c.ellipse(4, 1, 16, 3, 0, 0, TAU); c.fill();
  const g = c.createLinearGradient(-12, 0, 12, 0); g.addColorStop(0, css(TERRA[2])); g.addColorStop(0.28, css(TERRA[3])); g.addColorStop(0.6, css(TERRA[1])); g.addColorStop(1, css(TERRA[0])); c.fillStyle = g; c.beginPath(); c.moveTo(-11, -17); c.bezierCurveTo(-13, -8, -9, -3, -8, 2); c.lineTo(8, 2); c.bezierCurveTo(9, -3, 13, -8, 11, -17); c.closePath(); c.fill(); c.fillRect(-12.6, -20.5, 25.2, 4.4); c.fillStyle = 'rgba(80,34,20,0.36)'; c.fillRect(-11.4, -16.1, 22.8, 1.2); c.strokeStyle = 'rgba(255,226,196,0.4)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-10.6, -11); c.quadraticCurveTo(0, -9.4, 10.6, -11); c.stroke();
  if (kind === 'cone') { for (let i = 0; i < 7; i++) clump(c, R, 0, -26 - i * 8, 14.5 - i * 1.9, 9 - i * 0.7, GREEN.box, { size: 3.4, lift: -0.1 + i * 0.03 }); }
  else { Fine.bark(c, (u, f) => [f * 1.7, -19 - u * 17], 3.4, 17, [[112, 84, 58], [70, 50, 36], [166, 134, 98]], 'smooth', R); clump(c, R, 0, -48, 18, 16, GREEN.laurel, { size: 4.6 }); if (kind === 'orange') for (let i = 0; i < 9; i++) { const a = R() * TAU, q = Math.sqrt(R()) * 13; Fine.ball(c, Math.cos(a) * q, -47 + Math.sin(a) * q * 0.9, 2.7, [242, 142, 44]); } else blossoms(c, R, [[[255, 250, 244], [250, 222, 230]], 14, 1.7], () => { const a = R() * TAU, q = Math.sqrt(R()) * 15; return [Math.cos(a) * q, -48 + Math.sin(a) * q * 0.9]; }); }
  c.restore();
}
// grass and flowers along a line, so that nothing stands on the ground as if it were cut out
function skirt(c, R, F, x0, x1, o) { for (let x = x0; x < x1; x += 9 + 10 * R()) { const q = R(); grass(c, R, x, -F(x) + 4, 15, (o && o.h || 12) * (0.6 + 0.7 * R()), 9, LAWN[0], LAWN[3]); if (o && o.flowers && q < (o.share || 0.3)) daisies(c, R, x + 4, -F(x) + 5, 12, 13, 2, o.flowers); } }
const WILDFLOWERS = [['poppy', [226, 64, 48], [44, 24, 30], 0.6], ['daisy', [255, 254, 246], [244, 198, 66], 0.5], ['star', [104, 126, 224], [230, 230, 250], 0.5]], PALE = [['daisy', [255, 254, 246], [244, 198, 66], 0.5], ['star', [250, 236, 240], [236, 180, 120], 0.5]];
// A tall old tree: its trunk with bark, boughs, and a wide crown in bunches of leaves.
function oldTree(c, R, x, y, h, w, ramp, lean) {
  const P = u => [x + (lean || 0) * h * u * u + Math.sin(u * 5 + x) * 3, y - h * 0.74 * u], W = u => 11 * (1 - 0.62 * u) + 7 * Math.pow(1 - u, 8), at = (u, f) => { const p = P(u); return [p[0] + f * W(u), p[1]]; };
  const bough = (u, dx, dy, t) => { const p = P(u); c.strokeStyle = 'rgb(92,70,52)'; c.lineCap = 'round'; c.lineWidth = t; c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0] + dx * 0.4, p[1] + dy * 0.8, p[0] + dx, p[1] + dy); c.stroke(); c.strokeStyle = 'rgba(176,144,108,0.6)'; c.lineWidth = t * 0.3; c.beginPath(); c.moveTo(p[0] - t * 0.2, p[1]); c.quadraticCurveTo(p[0] + dx * 0.4 - t * 0.2, p[1] + dy * 0.8 - t * 0.2, p[0] + dx, p[1] + dy - t * 0.25); c.stroke(); return [p[0] + dx, p[1] + dy]; };
  const tips = []; for (const [u, dx, dy, t] of [[0.6, -0.4, -0.16, 6], [0.66, 0.42, -0.14, 6], [0.82, -0.22, -0.2, 5], [0.86, 0.24, -0.2, 5], [1, 0, -0.16, 5]]) tips.push(bough(u, dx * w, dy * h, t));
  const C = P(0.95), heads = []; for (let i = 0; i < 17; i++) { const a = R() * TAU, q = Math.sqrt(R()); heads.push([C[0] + Math.cos(a) * q * w * 0.46, C[1] - h * 0.07 + Math.sin(a) * q * h * 0.15]); } for (const t of tips) heads.push(t); heads.sort((p, q) => p[1] - q[1]);
  for (const [hx, hy] of heads.slice(0, 8)) clump(c, R, hx, hy, w * 0.15, w * 0.11, ramp, { size: 6, lift: -0.12 });
  c.fillStyle = 'rgb(112,86,62)'; c.beginPath(); for (let i = 0; i <= 14; i++) { const p = at(i / 14, -1); c.lineTo(p[0], p[1]); } for (let i = 14; i >= 0; i--) { const p = at(i / 14, 1); c.lineTo(p[0], p[1]); } c.fill(); Fine.bark(c, at, 18, h * 0.74, [[112, 86, 62], [64, 46, 34], [172, 140, 104]], 'gnarl', R);
  for (const [hx, hy] of heads.slice(8)) clump(c, R, hx, hy, w * 0.14, w * 0.1, ramp, { size: 6, lift: 0.04 });
}
function willow(c, R, x, y, h) {
  const at = (u, f) => [x + Math.sin(u * 3) * 9 - u * 6 + f * (9 - 5 * u + 6 * Math.pow(1 - u, 7)), y - h * 0.7 * u]; c.fillStyle = 'rgb(118,98,72)'; c.beginPath(); for (let i = 0; i <= 12; i++) { const p = at(i / 12, -1); c.lineTo(p[0], p[1]); } for (let i = 12; i >= 0; i--) { const p = at(i / 12, 1); c.lineTo(p[0], p[1]); } c.fill(); Fine.bark(c, at, 16, h * 0.7, [[118, 98, 72], [70, 56, 40], [178, 156, 118]], 'gnarl', R);
  const T = at(1, 0), list = []; for (let i = 0; i < 26; i++) { const a = -Math.PI * R(), q = Math.sqrt(R()); clump(c, R, T[0] + Math.cos(a) * q * h * 0.34, T[1] + 16 + Math.sin(a) * q * h * 0.25, 22, 17, GREEN.lime, { size: 5.4, long: 1, lift: -0.2 + 0.1 * R() }); }
  for (const [dx, dy] of [[-0.24, -0.1], [0.22, -0.13], [-0.1, -0.2], [0.09, -0.22]]) { c.strokeStyle = 'rgb(104,84,60)'; c.lineWidth = 4; c.beginPath(); c.moveTo(T[0], T[1] + 14); c.quadraticCurveTo(T[0] + dx * h * 0.3, T[1] + dy * h * 0.7, T[0] + dx * h, T[1] + dy * h); c.stroke(); }
  for (let i = 0; i < 230; i++) { const a = -Math.PI * (0.02 + 0.96 * R()), q = 0.35 + 0.65 * R(); list.push([T[0] + Math.cos(a) * q * h * 0.42, T[1] + 12 + Math.sin(a) * q * h * 0.3, R()]); } list.sort((p, q) => p[1] - q[1]);
  for (const [sx, sy, q] of list) { const len = h * (0.3 + 0.34 * R()), out = (sx - T[0]) * 0.18, end = Math.min(y - 8, sy + len), t = clamp(0.5 - 0.4 * (sx - T[0]) / (h * 0.42) + (q - 0.5) * 0.6), n = Math.round((end - sy) / 3.4); c.strokeStyle = css(Fine.tone(GREEN.lime, t * 0.5), 0.8); c.lineWidth = 0.7; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + out, (sy + end) / 2, sx + out * 1.2, end); c.stroke(); for (let k = 0; k < n; k++) { const u = k / n, d = k % 2 ? 1 : -1; Fine.leaf(c, sx + out * 1.2 * u * (2 - u), lerp(sy, end, u), d * 0.42, 0.9, 5.4, 1.05, Fine.own(Fine.tone(GREEN.lime, t - 0.1 + 0.2 * R()), R()), d * 0.1, 0); } }
}
function lantern(c, x, y, s, col) {
  c.strokeStyle = 'rgb(96,72,44)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 5 * s); c.stroke(); const g = c.createRadialGradient(x - 2 * s, y + 10 * s, 0.4, x, y + 12 * s, 9 * s); g.addColorStop(0, css(mix(col, [255, 252, 226], 0.7))); g.addColorStop(0.55, css(col)); g.addColorStop(1, css(mix(col, [60, 20, 20], 0.45))); c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 12 * s, 5.4 * s, 7 * s, 0, 0, TAU); c.fill(); c.strokeStyle = css(mix(col, [70, 30, 20], 0.5), 0.6); c.lineWidth = 0.5; for (const f of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(x, y + 12 * s, Math.abs(f) * 5.4 * s + 0.1, 7 * s, 0, 0, TAU); c.stroke(); } c.fillStyle = 'rgb(204,156,72)'; c.fillRect(x - 3 * s, y + 4.4 * s, 6 * s, 1.8 * s); c.fillRect(x - 2.4 * s, y + 18 * s, 4.8 * s, 1.5 * s);
}

const FIELD = [[96, 88, 72], [148, 138, 114], [192, 182, 154], [228, 220, 196]];
// ---------- what belongs to the country ----------
// one plant, about as wide as its first number, standing at (x, y)
const GROW = {
  laurel: (c, R, x, y, s) => foliage(c, R, x, y, 58 * s, 44 * s, GREEN.laurel, { flower: [[[250, 244, 238], [248, 214, 224]], 18, 1.9] }), sea: (c, R, x, y, s) => foliage(c, R, x, y, 50 * s, 33 * s, GREEN.sea, { long: 1, flower: [[[146, 138, 222], [186, 178, 240]], 22, 1.3] }),
  wood: (c, R, x, y, s) => foliage(c, R, x, y, 70 * s, 50 * s, GREEN.wood, { size: 5.4, flower: [[[240, 244, 252], [200, 208, 246]], 12, 1.9] }), olive: (c, R, x, y, s) => foliage(c, R, x, y, 56 * s, 34 * s, GREEN.olive, { size: 4, long: 1 }), lime: (c, R, x, y, s) => foliage(c, R, x, y, 62 * s, 52 * s, GREEN.lime, { flower: [[[255, 246, 248], [250, 200, 216]], 28, 2.2] }),
  rose: (c, R, x, y, s) => { const p = [[[232, 92, 134], [248, 170, 194]], [[255, 240, 236], [250, 214, 206]], [[206, 48, 92], [240, 120, 150]]][(R() * 3) | 0]; foliage(c, R, x, y, 54 * s, 38 * s, GREEN.laurel, { size: 5, flower: [p, 15, 3.6, 'rose'] }); },
  cone: (c, R, x, y, s) => { for (let i = 0; i < 9; i++) clump(c, R, x, y - (7 + i * 9.5) * s, (14.5 - i * 1.35) * s, (9.5 - i * 0.55) * s, GREEN.wood, { size: 3.4, lift: -0.06 + 0.02 * i }); },
  box: (c, R, x, y, s) => { clump(c, R, x - 12 * s, y - 10 * s, 15 * s, 12.5 * s, GREEN.box, { size: 3.3 }); clump(c, R, x + 11 * s, y - 7 * s, 11 * s, 9 * s, GREEN.box, { size: 3.1, lift: 0.03 }); },
  lavender: (c, R, x, y, s) => { for (const [dx, dy, k] of [[-18, -3, 0.9], [15, -4, 1], [-2, 2, 1.1], [30, 1, 0.8]]) lavender(c, R, x + dx * s, y + dy, 27 * k * s, 22 * k * s, Math.round(17 * k)); },
  thyme: (c, R, x, y, s) => { rock(c, R, x - 12 * s, y, 24 * s, 12 * s, {}); bush(c, R, x + 8 * s, y + 1, 34 * s, 12 * s, GREEN.olive, { size: 3, flower: [[[206, 150, 212], [232, 190, 234]], 50, 1] }); },
  tall: (c, R, x, y, s) => grass(c, R, x, y + 3, 38 * s, 36 * s, 40, [74, 112, 58], [206, 208, 128], R() < 0.6 ? [222, 204, 162] : null), reeds: (c, R, x, y, s) => reeds(c, R, x, y + 3, 32 * s, 44 * s, 17), iris: (c, R, x, y, s) => iris(c, R, x, y + 3, 30 * s, 28 * s, 5, [[112, 92, 200], [150, 120, 220], [236, 206, 96]]),
  fern: (c, R, x, y, s) => { rock(c, R, x + 13 * s, y, 24 * s, 13 * s, { moss: 2.2 }); fern(c, R, x, y + 1, 46 * s, 30 * s); }, rocks: (c, R, x, y, s) => { rock(c, R, x + 12 * s, y - 1, 26 * s, 16 * s, { moss: 1.4 }); rock(c, R, x - 10 * s, y + 1, 36 * s, 23 * s, { moss: 1.4 }); grass(c, R, x - 26 * s, y + 2, 14, 13, 14, LAWN[0], LAWN[3]); },
  meadow: (c, R, x, y, s) => daisies(c, R, x, y + 2, 40 * s, 24 * s, 9, WILDFLOWERS), white: (c, R, x, y, s) => daisies(c, R, x, y + 2, 34 * s, 17 * s, 7, PALE), grass: (c, R, x, y, s) => grass(c, R, x, y + 2, 28 * s, 16 * s, 26, LAWN[0], LAWN[3]),
  tree: (c, R, x, y, s) => oldTree(c, R, x, y + 4, 168 * s, 92 * s, R() < 0.5 ? GREEN.wood : GREEN.lime, (R() - 0.5) * 0.14), fruit: (c, R, x, y, s) => { oldTree(c, R, x, y + 4, 118 * s, 76 * s, GREEN.lime, (R() - 0.5) * 0.2); blossoms(c, R, [[[255, 246, 248], [250, 206, 220]], 26, 2], () => [x + (R() - 0.5) * 62 * s, y - (66 + 44 * R()) * s]); },
  oliveT: (c, R, x, y, s) => oldTree(c, R, x, y + 4, 112 * s, 80 * s, GREEN.olive, (R() - 0.5) * 0.3), cypress: (c, R, x, y, s) => { for (let i = 0; i < 17; i++) { const u = i / 16; clump(c, R, x + Math.sin(i * 1.7) * 1.4, y - (8 + u * 138) * s, 13 * Math.sqrt(1 - u * u * 0.94) * Math.min(1, 0.6 + u * 3) * s, 11 * s, GREEN.wood, { size: 3.6, lift: -0.1 + 0.05 * u }); } },
};
// What grows at the far end of each land: [the trees and bushes of the back row], [what is low and stands before them]. Near the next land its plants come in between.
const GROWING = {
  edge: [['wood', 'olive', 'tall', 'tree', 'laurel'], ['grass', 'rocks', 'tall', 'white']],
  court: [['cypress', 'laurel', 'sea', 'cone', 'laurel'], ['white', 'grass', 'box', 'lavender']],
  stream: [['wood', 'lime', 'tree', 'laurel', 'fern', 'wood'], ['fern', 'rocks', 'reeds', 'iris', 'grass']],
  lights: [['lavender', 'oliveT', 'sea', 'lavender', 'laurel'], ['lavender', 'grass', 'lavender', 'white', 'rocks']],
  tiles: [['sea', 'oliveT', 'cypress', 'laurel', 'lavender'], ['lavender', 'white', 'grass', 'box']],
  arches: [['olive', 'oliveT', 'tall', 'rose', 'cypress'], ['meadow', 'tall', 'rocks', 'meadow', 'grass']],
  rosearch: [['rose', 'laurel', 'rose', 'cypress', 'sea'], ['rose', 'lavender', 'white', 'grass']],
  terrace: [['olive', 'rose', 'cypress', 'lavender', 'oliveT'], ['thyme', 'lavender', 'rocks', 'grass', 'white']],
  fountain: [['cone', 'laurel', 'tree', 'rose', 'cone'], ['box', 'white', 'rose', 'grass']],
  canopy: [['tree', 'wood', 'fern', 'tree', 'wood'], ['fern', 'rocks', 'wood', 'grass', 'fern']],
  orchard: [['fruit', 'lime', 'tall', 'fruit', 'tree'], ['meadow', 'tall', 'grass', 'meadow', 'rocks']],
};
function growing(c, x0, x1, front, free) {
  const size = front ? 45 : 54, list = [];
  cells(x0 - 90, x1 + 90, size, front ? 1700 : 1300, (at, R) => {
    const x = at + size * (0.1 + 0.8 * R()), [a, b, t] = between(x, id => GROWING[id]), L = (R() < t ? b : a)[front ? 1 : 0], kind = L[(R() * L.length) | 0], s = 0.75 + 0.6 * R(), thick = wave(home(x), 8, 1) + wave(home(x), 13, 2);      // in groups, with gaps where the hills are seen
    if (R() > (front ? 0.62 : 0.74) + 0.24 * thick || (free && !free(x))) return; list.push([front ? -swell(x) + 2 + 9 * R() : -rise(x) + 1 + 7 * R(), x, kind, s, R]);
  });
  list.sort((p, q) => p[0] - q[0]); for (const [y, x, kind, s, R] of list) GROW[kind](c, R, x, y, front ? s * 0.8 : s);
}
// The palace wall: whole beside the courtyard, farther out lower and lower, its top broken, ivy on it, until only stones lie there.
function oldWall(c, a, b, whole, seed) {
  const R = rng(seed), x0 = Math.min(a, b), x1 = Math.max(a, b), n = Math.round((x1 - x0) / 21), w = (x1 - x0) / n, tops = [], foot = [];
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, u = Math.abs(x - a) / (x1 - x0), k = u < whole ? 1 : Math.pow(1 - (u - whole) / (1 - whole), 1.25); foot.push(-rise(x)); tops.push(k >= 1 ? 60 : Math.max(0, Math.round((60 * k + (hash(i * 3.1 + seed) - 0.5) * 20) / 10.4) * 10.4)); }
  c.save(); c.beginPath(); for (let i = 0; i < n; i++) if (tops[i] > 4) c.rect(x0 + i * w - 0.3, foot[i] - tops[i], w + 0.6, tops[i] + 14); c.clip(); blocks(c, R, x0, x1, Math.min(...foot.map((y, i) => y - tops[i])), Math.max(...foot) + 14, 10.4, 25); c.restore();
  for (let i = 0; i < n; i++) { const x = x0 + i * w, y = foot[i], h = tops[i]; if (h < 5) continue; if (h >= 60) { slab(c, x, x + w, y - h - 4, 5.4, 4); band(c, R, x, x + w, y - h + 8, 8.4); } else { c.fillStyle = 'rgba(255,250,230,0.4)'; c.fillRect(x, y - h, w, 1); } const g = c.createLinearGradient(0, y - 26, 0, y + 4); g.addColorStop(0, 'rgba(60,56,30,0)'); g.addColorStop(1, 'rgba(52,60,30,0.42)'); c.fillStyle = g; c.fillRect(x, y - Math.min(h, 26), w, Math.min(h, 26) + 10); }
  for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * w, h = tops[i]; if (h < 60 && R() < 0.55) rock(c, R, x + R() * 14, foot[i] + 5 + 5 * R(), 14 + 16 * R(), 8 + 7 * R(), { moss: 1.2, ramp: STONE }); if (h > 14 && R() < 0.42) for (let k = 0; k < 5; k++) clump(c, R, x + (R() - 0.5) * 26, foot[i] - h * (0.2 + 0.85 * R()), 8 + 5 * R(), 7 + 4 * R(), GREEN.laurel, { size: 4, lift: (R() - 0.5) * 0.1 }); }
}
// A low wall of field stones laid dry, which follows the ground and runs out at both ends.
function dryWall(c, a, b, high, seed) {
  const R = rng(seed), h = x => high * clamp((x - a) / 70) * clamp((b - x) / 70) * (0.82 + 0.3 * hash(Math.floor((x - a) / 37) * 1.9 + seed)), foot = x => -rise(x) + 5;
  for (let j = 0; j < Math.ceil(high * 1.1 / 7.2); j++) for (let x = a - 5 * R(); x < b;) { const w = 11 + 13 * R(), m = x + w / 2, t = 0.4 + (R() - 0.5) * 0.46, q = R(), tilt = (R() - 0.5) * 0.2; x += w; if (j * 7.2 > h(m)) continue; const y = foot(m) - j * 7.2 + 1.6 * Math.sin((m - a) / 31), g = c.createLinearGradient(0, y - 8, 0, y); g.addColorStop(0, css(Fine.own(Fine.tone(FIELD, t + 0.26), q))); g.addColorStop(1, css(Fine.tone(FIELD, t - 0.18))); c.fillStyle = 'rgb(82,74,58)'; c.fillRect(m - w / 2 + 1, y - 7.6, w - 2, 7.6); c.fillStyle = g; c.beginPath(); c.ellipse(m, y - 4, w / 2 - 0.3, 4.2, tilt, 0, TAU); c.fill(); }
  for (let x = a + 20; x < b - 20;) { const w = 17 + 12 * R(); rock(c, R, x + w / 2, foot(x + w / 2) - Math.ceil(h(x + w / 2) / 7.2) * 7.2 + 2, w * 1.04, 7, { moss: 1.6, ramp: FIELD }); if (R() < 0.3) { const y = foot(x) - h(x) * R(); clump(c, R, x, y, 6 + 7 * R(), 5 + 4 * R(), R() < 0.5 ? GREEN.olive : GREEN.lime, { size: 3 }); } x += w; }
  for (let x = a; x < b; x += 5) { const y = foot(x), k = clamp((x - a) / 60) * clamp((b - x) / 60), g = c.createLinearGradient(0, y - 18, 0, y); g.addColorStop(0, 'rgba(40,44,24,0)'); g.addColorStop(1, `rgba(34,46,24,${0.45 * k})`); c.fillStyle = g; c.fillRect(x, y - 18, 5.2, 18); }
}
// [from, to, how high]: they tie the lands together as old field walls do; the orchards have theirs in every turn of three lands.
const WALLS = [[2610, 3150, 26], [3390, 3790, 30], [4290, 4560, 24], [5330, 5560, 26], [6180, 6390, 24], [7880, 8330, 34]], ORCHARD_WALLS = [[8600, 9240, 40], [9480, 9900, 36], [10060, 10660, 40]];
function stones(c, x0, x1) {
  if (x0 < 1070 && x1 > 820) oldWall(c, 838, 1052, 0.3, 41); if (x0 < 80 && x1 > -200) oldWall(c, 62, -180, 0.3, 43);
  WALLS.forEach(([a, b, h], i) => { if (a < x1 + 30 && b > x0 - 30) dryWall(c, a, b, h, 61 + i); });
  for (let k = Math.max(0, Math.floor((x0 - 8100) / 2700) - 1); k * 2700 + 8100 < x1 + 30; k++) ORCHARD_WALLS.forEach(([a, b, h], i) => { if (a + k * 2700 < x1 + 30 && b + k * 2700 > x0 - 30) dryWall(c, a + k * 2700, b + k * 2700, h, 71 + i); });
}

// ---------- what a land brings when it is opened ----------
// Drawn in the land's own measures (x from 0 to 900). o.F: the ground there; o.e: how high the land itself is there.
const PLACE = {
  // The courtyard: an arcade of sandstone between two slim towers, the hills seen through its arches.
  court(c, R, o) {
    const F = o.F, G = -F(450);
    apart(c, o, k => {
      k.translate(0, G); const x0 = 76, x1 = 824, top = -184, A = [150, 300, 450, 600, 750]; blocks(k, R, x0, x1, top, 8, 12, 27);
      for (const x of A) { k.strokeStyle = 'rgba(120,88,54,0.28)'; k.lineWidth = 1.2; k.strokeRect(x - 63, -166 + 14, 126, 170); for (const d of [-1, 1]) { k.fillStyle = css(TILE.blue); star(k, x + d * 49, -139, 8); k.fill(); k.fillStyle = css(TILE.sea); star(k, x + d * 49, -139, 5.4); k.fill(); k.fillStyle = css(TILE.white); k.beginPath(); k.arc(x + d * 49, -139, 1.7, 0, TAU); k.fill(); } }
      const s = k.createLinearGradient(0, -46, 0, 4); s.addColorStop(0, 'rgba(70,58,34,0)'); s.addColorStop(1, 'rgba(62,62,34,0.4)'); k.fillStyle = s; k.fillRect(x0, -46, x1 - x0, 54);
      for (const x of A) { opening(k, R, x, 47, -88, -148, 9); voussoirs(k, R, x, 47, -88, -148, 11, 19); }
      for (const x of A) { k.save(); k.beginPath(); archPath(k, x, 47, -88, -148, 10); k.clip(); k.strokeStyle = 'rgb(232,212,172)'; k.lineWidth = 1.5; k.beginPath(); for (let q = -80; q < 60; q += 9) { k.moveTo(x + q, 0); k.lineTo(x + q + 28, -28); k.moveTo(x + q + 28, 0); k.lineTo(x + q, -28); } k.stroke(); slab(k, x - 47, x + 47, -32, 4, 3); slab(k, x - 47, x + 47, -4, 5, 0); k.restore(); }
      for (const x of [225, 375, 525, 675]) { slab(k, x - 30, x + 30, -95, 6, 4); slab(k, x - 30, x + 30, -14, 3, 0); blocks(k, R, x - 30, x + 30, -11, 8, 19, 22); }
      band(k, R, x0, x1, top + 13, 9); slab(k, x0 - 2, x1 + 2, top - 2, 7, 6); merlons(k, R, x0, x1, top - 2);
      for (const x of [76, 824]) tower(k, R, x, 42, 216);
    });
    for (const [x, kind] of [[225, 'cone'], [375, 'orange'], [525, 'orange'], [675, 'cone']]) pot(c, R, x, G + 4, kind);
    climber(c, R, 108, G, 46, 120, GREEN.laurel, [[[214, 74, 140], [240, 130, 180]], 46, 2]); climber(c, R, 796, G, 54, 150, GREEN.laurel, [[[214, 74, 140], [240, 130, 180]], 40, 2]); climber(c, R, 838, G + 2, 40, 110, GREEN.laurel, null);
    skirt(c, R, F, 60, 840, { h: 9, flowers: PALE, share: 0.16 });
  },
  // The stream: it springs from mossy rocks in a hollow between two green hills, under a willow.
  stream(c, R, o) {
    const F = o.F; willow(c, R, 676, -F(676) + 6, 250);
    c.save(); c.translate(0, -o.e(430)); const B = [[430, 0, 150, 66], [380, 4, 62, 44], [486, 5, 70, 52], [350, 8, 40, 24], [524, 9, 44, 26]]; c.fillStyle = 'rgba(20,40,30,0.4)'; c.beginPath(); c.ellipse(436, -12, 110, 12, 0, 0, TAU); c.fill();
    for (const [x, d, w, h] of B) rock(c, R, x, -14 + d, w, h, { moss: 1.6 });
    c.fillStyle = 'rgb(24,44,44)'; c.beginPath(); c.ellipse(430, -52, 15, 8, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(0, -56, 0, 8); g.addColorStop(0, 'rgb(128,178,198)'); g.addColorStop(0.5, 'rgb(206,232,238)'); g.addColorStop(1, 'rgb(150,196,214)'); c.fillStyle = g; c.beginPath(); c.moveTo(420, -54); c.bezierCurveTo(416, -36, 418, -18, 410, 16); c.lineTo(410, 30); c.lineTo(452, 30); c.lineTo(452, 16); c.bezierCurveTo(444, -18, 444, -36, 440, -54); c.closePath(); c.fill();
    c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const f = R(), x = lerp(420, 441, f), q = (f - 0.5) * 20 * R(), y = -54 + R() * 50; c.strokeStyle = R() < 0.6 ? 'rgba(255,255,255,0.75)' : 'rgba(70,124,150,0.5)'; c.lineWidth = 0.5 + 1 * R(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + q * 0.2, y + 6 + 12 * R()); c.stroke(); }
    for (const [x, d, w, h] of [[400, 8, 30, 17], [466, 8, 34, 19], [384, 13, 20, 10], [484, 13, 22, 11]]) rock(c, R, x, -10 + d, w, h, { moss: 1.4 });
    for (const [x, y, w] of [[362, -44, 40], [498, -52, 44], [336, -10, 36], [528, -8, 38], [452, -70, 34]]) fern(c, R, x, y, w, w * 0.62); reeds(c, R, 358, -2, 34, 44, 20); reeds(c, R, 512, 0, 30, 38, 16); iris(c, R, 544, 0, 34, 28, 6, [[112, 92, 200], [236, 206, 96]]); iris(c, R, 322, 0, 30, 26, 5, [[112, 92, 200], [150, 120, 220]]); c.restore();
  },
  // The path lights: a hill of lavender, and a path with lamps that winds up it.
  lights(c, R, o) {
    const F = o.F, low = -o.e(520), path = u => [520 + Math.sin(u * 7.2 + 0.4) * 118 * (1 - 0.62 * u), lerp(low + 4, -F(520) + 3, u)], wide = u => 15 - 10 * u, rows = [];
    for (let j = 0; j < 8; j++) for (let x = 250; x < 800; x += 15 + 5 * R()) { const u = 0.93 - j / 8.6, thin = clamp((Math.abs(x - 520) - 170) / 110); if (R() < thin) continue; const y = lerp(2 - o.e(x), -F(x), u), p = path(u); if (Math.abs(x - p[0]) < wide(u) + 15) continue; rows.push([x + (j % 2) * 8 + (R() - 0.5) * 22 * thin, y + 5, u]); }
    c.lineJoin = 'round'; for (const [k, col] of [[1.28, 'rgba(96,112,60,0.8)'], [1, 'rgb(214,196,154)'], [0.6, 'rgb(236,222,186)']]) { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 40; i++) { const p = path(i / 40); c.lineTo(p[0] - wide(i / 40) * k, p[1]); } for (let i = 40; i >= 0; i--) { const p = path(i / 40); c.lineTo(p[0] + wide(i / 40) * k, p[1]); } c.fill(); }
    for (let i = 0; i < 260; i++) { const u = R(), p = path(u), q = (R() * 2 - 1) * wide(u); c.fillStyle = R() < 0.5 ? 'rgba(150,124,84,0.5)' : 'rgba(255,248,224,0.6)'; c.beginPath(); c.ellipse(p[0] + q, p[1], 1.5, 0.7, 0, 0, TAU); c.fill(); }
    rows.sort((p, q) => p[1] - q[1]); const posts = []; for (let i = 0; i < 9; i++) { const u = 0.96 - i * 0.115, p = path(u), d = i % 2 ? 1 : -1; posts.push([p[0] + d * (wide(u) + 5), p[1], lerp(0.95, 0.5, u)]); }
    for (const x of [310, 730]) { pillar(c, R, x, -F(x), 18, 54, 'lamp'); glow(o, x, -F(x) - 61 - LAMP_UP, 0.9); }
    for (const [x, y, u] of rows) { const s = lerp(1, 0.62, u); lavender(c, R, x, y, 25 * s, 20 * s, Math.round(17 * s)); }
    bigLamp(c, R, 520, -F(520) + 4, o); for (const [x, y, s] of posts) { blocks(c, R, x - 2.6 * s, x + 2.6 * s, y - 20 * s, y + 2, 7 * s, 7); slab(c, x - 4 * s, x + 4 * s, y - 22 * s, 2.4 * s, 0); lamp(c, x, y - 22 * s, 0.5 * s); glow(o, x, y - 34 * s, 0.6 * s); }
  },
  // The star courtyard: an old tiled wall with one high arch and two low ones, orange trees before it; roses and ivy have grown over its ends.
  tiles(c, R, o) {
    const F = o.F, G = -F(450), P = [[372, 528, -164], [286, 372, -112], [528, 614, -112]];
    apart(c, o, k => {
      k.translate(0, G); for (const [a, b, top] of P) blocks(k, R, a, b, top, 8, 12, 26); for (const [x0, x1, h] of [[262, 286, -62], [614, 634, -50], [634, 652, -26]]) blocks(k, R, x0, x1, h, 8, 12, 24);
      for (const [x, hw, sp, ap] of [[329, 30, -56, -90], [450, 56, -84, -140], [571, 30, -56, -90]]) {
        k.save(); k.beginPath(); archPath(k, x, hw, sp, ap, 4); k.clip(); zellige(k, R, x - hw, x + hw, ap, 4, x === 450 ? 27 : 20); if (x === 450) { k.fillStyle = css(TILE.white); star(k, x, -78, 37, 0.72); k.fill(); k.fillStyle = css(TILE.blue); star(k, x, -78, 34, 0.72); k.fill(); k.fillStyle = css(TILE.gold); star(k, x, -78, 25, 0.72); k.fill(); k.fillStyle = css(TILE.sea); star(k, x, -78, 21, 0.72); k.fill(); k.fillStyle = css(TILE.white); star(k, x, -78, 9, 0.6); k.fill(); }
        const g = k.createLinearGradient(x - hw, 0, x - hw + 24, 0); g.addColorStop(0, 'rgba(30,26,50,0.55)'); g.addColorStop(1, 'rgba(30,26,50,0)'); k.fillStyle = g; k.fillRect(x - hw, ap, 24, 8 - ap); const t = k.createLinearGradient(0, ap, 0, ap + 40); t.addColorStop(0, 'rgba(30,26,50,0.5)'); t.addColorStop(1, 'rgba(30,26,50,0)'); k.fillStyle = t; k.fillRect(x - hw, ap, hw * 2, 40); k.restore(); voussoirs(k, R, x, hw, sp, ap, 9, x === 450 ? 21 : 15);
      }
      slab(k, 286, 614, -14, 3, 0); for (const [a, b, top] of P) slab(k, a - 2, b + 2, top - 3, 6, 6); merlons(k, R, 372, 528, -167);
    });
    climber(c, R, 284, G + 4, 60, 108, GREEN.laurel, [[[250, 248, 240], [250, 214, 224]], 44, 2.1]); climber(c, R, 616, G + 4, 54, 92, GREEN.laurel, [[[214, 74, 140], [240, 130, 180]], 40, 2]); for (const x of [391, 509]) pot(c, R, x, G + 5, 'orange', 1.05);
    for (const [x, s] of [[212, 1], [690, 0.9]]) { oldTree(c, R, x, -F(x) + 5, 112 * s, 84 * s, GREEN.laurel, 0.04); for (let i = 0; i < 20; i++) Fine.ball(c, x + (R() - 0.5) * 64 * s, -F(x) - (64 + 40 * R()) * s, 2.7, [242, 142, 44]); }
    skirt(c, R, F, 180, 720, { h: 9, flowers: PALE, share: 0.16 });
  },
  // The arched wall: what is left of an old water bridge: one great arch still whole, a smaller one on each side, the rest fallen; everything grown over.
  arches(c, R, o) {
    const F = o.F, G = -F(450), A = [[272, 56, -78, -124], [450, 92, -112, -192], [628, 56, -78, -124]];
    const high = x => { const j = (hash(Math.floor(x / 15) * 1.7) - 0.5) * 12; return x > 334 && x < 566 ? 224 : Math.max(0, 152 + j - (x >= 566 ? Math.max(0, x - 660) * 1.15 : Math.max(0, 236 - x) * 1.5)); };
    apart(c, o, k => {
      k.translate(0, G); k.save(); k.beginPath(); for (let x = 136; x < 812; x += 15) { const h = Math.round(high(x + 7) / 14) * 14; if (h > 8) k.rect(x, -h, 15.3, h + 10); } k.clip(); blocks(k, R, 136, 812, -240, 8, 14, 32); const s = k.createLinearGradient(0, -60, 0, 4); s.addColorStop(0, 'rgba(70,58,34,0)'); s.addColorStop(1, 'rgba(62,62,34,0.42)'); k.fillStyle = s; k.fillRect(136, -60, 680, 68); k.restore();
      for (const [x, hw, sp, ap] of A) { opening(k, R, x, hw, sp, ap, 14); voussoirs(k, R, x, hw, sp, ap, 13, hw > 70 ? 29 : 21); }
      slab(k, 334, 568, -212, 5, 6); for (const x of [346, 554]) slab(k, x - 11, x + 11, -112, 6, 4);
    });
    for (let x = 340; x < 570; x += 13) { const y = G - 224; if (R() < 0.7) grass(c, R, x, y + 2, 16, 14, 9, LAWN[0], LAWN[3]); if (R() < 0.3) clump(c, R, x, y - 2, 11, 8, GREEN.olive, { size: 3.4 }); }
    climber(c, R, 352, G + 4, 74, 206, GREEN.laurel, null); climber(c, R, 560, G + 4, 64, 170, GREEN.laurel, [[[250, 248, 240], [240, 226, 236]], 60, 2.1]); climber(c, R, 698, G + 4, 60, 110, GREEN.laurel, [[[232, 92, 134], [248, 170, 194], [255, 240, 240]], 26, 3.3, 'rose']); climber(c, R, 204, G + 4, 50, 96, GREEN.lime, null);
    for (const [x, w] of [[148, 34], [176, 22], [748, 40], [786, 26], [722, 20], [820, 18]]) rock(c, R, x, -F(x) + 8, w, w * 0.56, { moss: 1.4, ramp: STONE }); skirt(c, R, F, 120, 800, { h: 18, flowers: WILDFLOWERS, share: 0.75 });
  },
  // The rose arch: a wooden pergola that goes up and down with the ground, deep in climbing roses, open in the middle.
  rosearch(c, R, o) {
    const F = o.F, PINK = [[232, 92, 134], [248, 170, 194], [255, 240, 240], [206, 48, 92]];
    for (const [a, b, n] of [[150, 392, 3], [508, 770, 3]]) {
      const at = i => lerp(a, b, i / n), top = x => { const f = clamp((x - a) / (b - a)) * n, i = Math.min(n - 1, f | 0); return lerp(-F(at(i)), -F(at(i + 1)), f - i) - 90; };
      for (let i = 0; i <= n; i++) { const x = at(i), t = top(x); blocks(c, R, x - 6, x + 6, t + 8, -F(x) + 4, 12, 12); round(c, x, 12, t + 8, 86, 0.9); slab(c, x - 9, x + 9, t + 4, 5, 3); slab(c, x - 9, x + 9, -F(x) - 8, 3, 0); }
      for (const [dy, t] of [[0, 5], [-8, 4]]) for (let i = 0; i < n; i++) { const x0 = at(i) - (i ? 0 : 14), x1 = at(i + 1) + (i === n - 1 ? 14 : 0), y0 = top(at(i)) + dy, y1 = top(at(i + 1)) + dy; c.fillStyle = 'rgb(146,110,74)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x1, y1 + t); c.lineTo(x0, y0 + t); c.fill(); c.strokeStyle = 'rgba(222,186,140,0.7)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0 + 0.5); c.lineTo(x1, y1 + 0.5); c.stroke(); }
      for (let x = a - 8; x < b + 10; x += 13) { const t = top(x); c.fillStyle = 'rgb(150,112,74)'; c.fillRect(x, t - 12, 4, 13); c.fillStyle = 'rgba(255,232,196,0.4)'; c.fillRect(x, t - 12, 1, 13); }
      for (let i = 0; i <= n; i++) climber(c, R, at(i), -F(at(i)) + 4, 38, 96, GREEN.laurel, [PINK, 20, 3.3, 'rose']);
      for (let x = a - 12; x < b + 14; x += 13) clump(c, R, x, top(x) - 8 + 7 * Math.sin(x / 19) - 4 * R(), 15, 11, GREEN.laurel, { size: 4.8, lift: 0.06 }); blossoms(c, R, [PINK, 60, 3.8, 'rose'], () => { const x = lerp(a - 16, b + 16, R()); return [x, top(x) - 18 + 30 * R()]; });
      for (let i = 0; i < n; i++) { const x = (at(i) + at(i + 1)) / 2; if ((i + (a > 400 ? 1 : 0)) % 3 === 1) continue; foliage(c, R, x, -F(x) + 6, 54, 36, GREEN.laurel, { size: 5, flower: [[PINK[(i * 3 + (a > 400 ? 1 : 0)) % 4], PINK[(i + 1) % 4]], 15, 3.8, 'rose'] }); }
    }
    skirt(c, R, F, 100, 800, { h: 10, flowers: PALE, share: 0.3 });
  },
  // The upper terrace: a hill in steps, each held by a wall of field stones and planted, a pavilion on top.
  terrace(c, R, o) {
    const e = o.e(450), F = x => o.F(x) - e; c.save(); c.translate(0, -e);
    for (const [x, w, h, g] of [[300, 64, 52, 'sea'], [244, 50, 36, 'laurel'], [350, 44, 34, 'box'], [552, 44, 34, 'box'], [606, 64, 54, 'laurel'], [664, 50, 34, 'sea']]) foliage(c, R, x, -F(x) + 4, w, h, GREEN[g], { flower: [[[250, 244, 236], [244, 190, 206]], 18, 1.9] });
    apart(c, o, k => pavilion(k, R, 450, -112));
    const tier = (a, b, up, h, plant) => {                                  // (its ends run into the slope)
      const top = x => -up - 2.5 * Math.sin(x / 47 + up) - 3 * Math.sin(x / 90), n = [];
      c.save(); c.beginPath(); c.moveTo(a, 12); for (let x = a; x <= b; x += 5) c.lineTo(x, Math.max(top(x), -F(x) + 2)); c.lineTo(b, 12); c.closePath(); c.clip(); c.fillStyle = 'rgb(98,82,60)'; c.fillRect(a, -up - 8, b - a, h + 14);
      for (let y = -up + h + 4; y > -up - 8; y -= 7.2) for (let x = a - R() * 10; x < b;) { const w = 9 + 12 * R(), yy = y + top(x) + up, t = 0.46 + (R() - 0.5) * 0.44, g = c.createLinearGradient(0, yy - 6, 0, yy); g.addColorStop(0, css(Fine.own(Fine.tone(STONE, t + 0.2), R()))); g.addColorStop(1, css(Fine.tone(STONE, t - 0.2))); c.fillStyle = g; c.beginPath(); c.ellipse(x + w / 2, yy - 3.2, w / 2 - 0.4, 3.5, (R() - 0.5) * 0.16, 0, TAU); c.fill(); c.fillRect(x + 2, yy - 6, w - 4.4, 5.6); x += w; }
      const s = c.createLinearGradient(0, -up + h - 20, 0, -up + h + 6); s.addColorStop(0, 'rgba(40,44,24,0)'); s.addColorStop(1, 'rgba(34,46,24,0.5)'); c.fillStyle = s; c.fillRect(a, -up + h - 20, b - a, 30); c.restore();
      for (let x = a + 16; x < b - 10; x += 17 + 8 * R()) if (Math.abs(x - 450) > 62 && F(x) > up + 2) n.push(x); for (const x of n) plant(x, top(x) + 3, n.indexOf(x));
      for (let i = 0; i < (b - a) / 5; i++) { const x = lerp(a, b, R()); if (Math.abs(x - 450) < 60 || F(x) < up - 4) continue; const y = top(x) + 2 + R() * h * 0.7; clump(c, R, x, y, 5 + 5 * R(), 3 + 4 * R(), R() < 0.5 ? GREEN.olive : GREEN.lime, { size: 2.8 }); if (R() < 0.6) blossoms(c, R, [[[206, 150, 212], [250, 250, 240], [246, 208, 92]], 7, 1.1], () => [x + (R() - 0.5) * 12, y + (R() - 0.5) * 7]); }
    };
    tier(150, 750, 92, 32, (x, y, i) => (i % 3 === 2 ? foliage(c, R, x, y, 34, 24, GREEN.laurel, { flower: [[[224, 66, 96], [248, 170, 184]], 9, 2.8, 'rose'] }) : lavender(c, R, x, y, 26, 23, 26)));
    ledge(c, R, 120, 780, -62); tier(120, 780, 58, 34, (x, y, i) => (i % 4 === 1 ? clump(c, R, x, y - 9, 12, 11, GREEN.box, { size: 3.4 }) : i % 4 === 3 ? daisies(c, R, x, y, 24, 19, 5, PALE) : foliage(c, R, x, y, 32, 20, GREEN.olive, { long: 1, flower: [[[150, 140, 226], [186, 176, 240]], 26, 1.3] }))); ledge(c, R, 120, 780, -27);
    apart(c, o, k => {                                                      // the steps
      const n = 13, y0 = 4, y1 = -114; for (let i = n - 1; i >= 0; i--) { const u = i / n, w = lerp(52, 40, u), y = lerp(y0, y1, u), h = (y0 - y1) / n; k.fillStyle = css(Fine.tone(STONE, 0.42 + 0.06 * R())); k.fillRect(450 - w, y - h, w * 2, h + 1); slab(k, 450 - w, 450 + w, y - h, h * 0.42, 3); for (let q = 0; q < 3; q++) { k.fillStyle = 'rgba(90,64,40,0.3)'; k.fillRect(450 - w + w * 2 * R(), y - h, 0.7, h); } }
      for (const d of [-1, 1]) { k.beginPath(); k.moveTo(450 + d * 52, 10); k.lineTo(450 + d * 40, -126); k.lineTo(450 + d * 50, -126); k.lineTo(450 + d * 64, 10); k.closePath(); k.save(); k.clip(); blocks(k, R, d < 0 ? 384 : 488, d < 0 ? 412 : 516, -128, 12, 9, 12); k.fillStyle = d < 0 ? 'rgba(255,246,220,0.18)' : 'rgba(70,46,40,0.24)'; k.fillRect(380, -130, 140, 150); k.restore(); }
    });
    for (const d of [-1, 1]) { pillar(c, R, 450 + d * 45, -112, 13, 18, null); urn(c, R, 450 + d * 45, -137, 0.62); pillar(c, R, 450 + d * 60, -10, 18, 30, null); urn(c, R, 450 + d * 60, -47, 0.85); } skirt(c, R, x => 22, 130, 384, { h: 13, flowers: PALE, share: 0.3 }); skirt(c, R, x => 22, 516, 770, { h: 13, flowers: PALE, share: 0.3 }); c.restore();
  },
  // The great fountain: clipped hedges, high in the middle, with a niche, urns and balls of box; towards both sides they grow free.
  fountain(c, R, o) {
    const F = o.F, xs = [318, 582], up = x => (46 + 40 * level(x, 210, 690, 120, 1) + hill(x, 450, 130, 24) + 5 * Math.sin(x / 17) * (1 - level(x, 260, 640, 60, 1))) * clamp((x - 138) / 70) * clamp((762 - x) / 70);
    hedge(c, R, F, 146, 754, up, GREEN.box, 4.4); for (const [x, w, h] of [[150, 64, 40], [196, 50, 30], [744, 66, 42], [700, 48, 30]]) foliage(c, R, x, -F(x) + 4, w, h, GREEN.laurel, { flower: [[[255, 252, 246], [250, 226, 232]], 12, 2.8, 'rose'] });
    for (const [x, hw, h] of [[450, 36, 92]]) { const y = -F(x); c.save(); c.beginPath(); archPath(c, x, hw, y - h * 0.5, y - h, y + 5); c.clip(); const g = c.createLinearGradient(x - hw, 0, x + hw, 0); g.addColorStop(0, 'rgb(10,30,22)'); g.addColorStop(1, 'rgb(30,66,40)'); c.fillStyle = g; c.fillRect(x - hw, y - h, hw * 2, h + 8); for (let i = 0; i < hw * 14; i++) { const a = R() * TAU; Fine.leaf(c, x + (R() * 2 - 1) * hw, y - R() * h, Math.cos(a), Math.sin(a), 4.4, 1.5, Fine.tone(GREEN.box, 0.06 + 0.26 * R()), 0, 0); } c.restore(); blocks(c, R, x - 11, x + 11, y - 20, y + 5, 12, 13); round(c, x, 22, y - 20, 25, 0.9); slab(c, x - 13, x + 13, y - 23, 4, 3); urn(c, R, x, y - 23, 1.35, [[[255, 252, 246], [250, 226, 232]], 16, 2.4, 'rose']); }
    for (const x of xs) pillar(c, R, x, -F(x), 23, 88, 'urn'); for (const x of [250, 382, 518, 650]) GROW.cone(c, R, x, -F(x) + 5, 0.95);
    for (let x = 216; x < 690; x += 25.5) if (Math.abs(x - 450) > 24 && !xs.some(q => Math.abs(q - x) < 14)) clump(c, R, x, -F(x) - 4, 10 + 2.6 * R(), 9.6, GREEN.box, { size: 3.1, lift: 0.04 }); skirt(c, R, F, 130, 770, { h: 8, flowers: PALE, share: 0.22 });
  },
  // The sky of lanterns: a glade among old trees; the lanterns hang from bough to bough.
  canopy(c, R, o) {
    const F = o.F, T = OLD;
    for (const [x, w, h, g] of [[210, 86, 56, 'wood'], [284, 62, 40, 'laurel'], [430, 78, 46, 'wood'], [506, 60, 36, 'sea'], [690, 88, 54, 'wood']]) foliage(c, R, x, -F(x) + 3, w, h, GREEN[g], { size: 5.6, flower: [[[240, 244, 252], [198, 206, 246]], g === 'wood' ? 14 : 0, 2] });
    T.forEach(([x, h], i) => oldTree(c, R, x, -F(x) + 6, h, 146, i % 2 ? GREEN.lime : GREEN.wood, i % 2 ? 0.04 : -0.04));
    const COL = [[240, 138, 52], [248, 204, 92], [226, 84, 122], [70, 178, 170]]; for (let r = 0; r < 2; r++) for (let i = 0; i + 1 < T.length; i++) { const [xa] = T[i], [xb] = T[i + 1], y = -176 - r * 42, dip = 40 + 14 * R(), at = f => [lerp(xa, xb, f), lerp(y - F(xa), y - F(xb), f) + dip * 4 * f * (1 - f)]; c.strokeStyle = 'rgb(84,62,42)'; c.lineWidth = 1; c.beginPath(); for (let k = 0; k <= 20; k++) { const p = at(k / 20); if (k) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); } c.stroke(); for (let k = 1; k < 8; k++) { const p = at(k / 8); lantern(c, p[0], p[1], 0.9 + 0.3 * R(), COL[(k + i + r) % 4]); o.lamps.push([p[0], p[1] + 12, 44, [255, 190, 110], 0.5]); } }
    for (const x of [172, 320, 392, 470, 560, 632]) { if (x % 4) rock(c, R, x + 14, -F(x) + 7, 26, 14, { moss: 2.4 }); fern(c, R, x, -F(x) + 7, 46, 30); } skirt(c, R, F, 110, 790, { h: 13, flowers: PALE, share: 0.18 });
  },
  // The orchard: a wooden gate in the old field wall, fruit trees beside it, beehives in the grass.
  orchard(c, R, o) {
    const F = o.F, gate = gateOf(o.s), y = -F(gate);
    for (const d of [-1, 1]) { const x = gate + d * 150; oldTree(c, R, x, -F(x) + 5, 158, 104, GREEN.lime, d * 0.05); blossoms(c, R, [[[255, 246, 248], [250, 206, 220]], 46, 2.2], () => [x + (R() - 0.5) * 92, -F(x) - 92 - 58 * R()]); }
    for (const d of [-1, 1]) pillar(c, R, gate + d * 42, -F(gate + d * 42), 19, 62, 'ball');
    for (let i = 0; i < 8; i++) { const x = gate - 31 + i * 8, up = 46 + 12 * Math.sin((i + 0.5) / 8 * Math.PI), g = c.createLinearGradient(x, 0, x + 7, 0); g.addColorStop(0, 'rgb(182,138,92)'); g.addColorStop(1, 'rgb(116,80,52)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y + 3); c.lineTo(x, y - up); c.lineTo(x + 3.4, y - up - 4); c.lineTo(x + 6.8, y - up); c.lineTo(x + 6.8, y + 3); c.fill(); c.strokeStyle = 'rgba(70,44,26,0.4)'; c.lineWidth = 0.5; for (let q = 0; q < 3; q++) { c.beginPath(); c.moveTo(x + 1.5 + q * 1.9, y); c.lineTo(x + 1.5 + q * 1.9 + R() - 0.5, y - up); c.stroke(); } } for (const q of [12, 40]) { c.fillStyle = 'rgb(106,74,48)'; c.fillRect(gate - 32, y - q, 64, 4); c.fillStyle = 'rgba(255,226,186,0.4)'; c.fillRect(gate - 32, y - q, 64, 0.8); }
    for (const x of [0, 48, 92]) { const q = (gate > 450 ? 170 : 640) + x; hive(c, R, q, -F(q) + 9, 0.95); } skirt(c, R, F, 110, 790, { h: 18, flowers: WILDFLOWERS, share: 0.4 });
  },
};
const OLD = [[130, 276], [362, 300], [592, 304], [776, 268]], gateOf = s => [450, 560, 330][((s % 3) + 3) % 3];      // the old trees of the glade: [x, how high]; where the orchard's gate is
function ledge(c, R, a, b, y) { for (let x = a; x < b; x += 7) if (Math.abs(x - 450) > 60) grass(c, R, x, y + 2, 10, 7, 5, LAWN[0], LAWN[3]); }
function tower(k, R, x, w, h) {
  blocks(k, R, x - w / 2, x + w / 2, -h, 8, 12, w * 0.6); round(k, x, w, -h, h + 8, 1); blocks(k, R, x - w / 2 - 3.5, x + w / 2 + 3.5, -13, 8, 21, w * 0.6); round(k, x, w + 7, -13, 21, 0.8); slab(k, x - w / 2 - 4, x + w / 2 + 4, -15, 3, 0); slab(k, x - w / 2 - 2.5, x + w / 2 + 2.5, -h * 0.46, 4, 3); band(k, R, x - w / 2, x + w / 2, -h + 9, 7);
  k.fillStyle = 'rgb(74,52,40)'; k.beginPath(); archPath(k, x, w * 0.17, -h * 0.74, -h * 0.74 - w * 0.34, -h * 0.74 + w * 0.5); k.fill(); k.strokeStyle = css(STONE[3]); k.lineWidth = 1.4; k.stroke(); slab(k, x - w / 2 - 5, x + w / 2 + 5, -h - 4, 6, 5); round(k, x, w + 10, -h - 4, 6, 0.5); dome(k, x, -h - 4, w * 0.5, w * 1.16);
}
// a tall lantern of stone on the top of the hill
function bigLamp(c, R, x, y, o) { pillar(c, R, x, y, 20, 46, null); lamp(c, x, y - 53, 1.5); glow(o, x, y - 53 - LAMP_UP * 1.5, 1.5); for (const d of [-1, 1]) lavender(c, R, x + d * 24, y + 3, 24, 19, 18); }
function pavilion(k, R, x, y) {
  const cols = [-66, -26, 26, 66]; blocks(k, R, x - 80, x + 80, y - 8, y + 8, 8, 26); slab(k, x - 82, x + 82, y - 10, 4, 3);
  const inside = k.createLinearGradient(0, y - 100, 0, y - 10); inside.addColorStop(0, 'rgba(46,32,42,0.62)'); inside.addColorStop(0.45, 'rgba(50,40,48,0.3)'); inside.addColorStop(1, 'rgba(54,48,50,0.2)');
  for (const q of cols) { blocks(k, R, x + q - 4.4, x + q + 4.4, y - 72, y - 10, 15, 10); round(k, x + q, 8.8, y - 72, 62, 1); slab(k, x + q - 7, x + q + 7, y - 76, 5, 2); slab(k, x + q - 6.6, x + q + 6.6, y - 14, 4, 0); }
  blocks(k, R, x - 76, x + 76, y - 112, y - 74, 10, 24); for (let i = 0; i < 3; i++) { const m = x + (cols[i] + cols[i + 1]) / 2, hw = (cols[i + 1] - cols[i]) / 2 - 5; k.save(); k.globalCompositeOperation = 'destination-out'; k.fillStyle = '#000'; k.beginPath(); archPath(k, m, hw, y - 76, y - 76 - Math.min(24, hw), y - 70); k.fill(); k.restore();
    k.save(); k.beginPath(); archPath(k, m, hw, y - 76, y - 76 - Math.min(24, hw), y - 10); k.clip();             // looking in: the far side, in the shade of the dome
    for (const p of [-40, 0, 40]) { k.fillStyle = 'rgb(196,160,122)'; k.fillRect(x + p - 2.6, y - 103, 5.2, 95); k.fillStyle = 'rgb(152,118,94)'; k.fillRect(x + p + 0.8, y - 103, 1.8, 95); } k.fillStyle = 'rgb(188,150,114)'; k.fillRect(x - 70, y - 18, 140, 9); k.fillStyle = 'rgb(214,180,142)'; k.fillRect(x - 70, y - 19, 140, 2);
    k.fillStyle = inside; k.fillRect(x - 70, y - 102, 140, 94); k.restore();
    voussoirs(k, R, m, hw, y - 76, y - 76 - Math.min(24, hw), 4.6, i === 1 ? 17 : 13); }
  band(k, R, x - 76, x + 76, y - 112, 7); slab(k, x - 81, x + 81, y - 117, 5.5, 4); blocks(k, R, x - 50, x + 50, y - 127, y - 117, 10, 14); round(k, x, 100, y - 127, 10, 0.9); slab(k, x - 53, x + 53, y - 130, 4, 2); dome(k, x, y - 130, 47, 74);
}

// the small pavilion that stands in the middle of an orchard (scene.js)
export function drawKiosk(c, o) { const R = rng(77 + o.v); c.save(); c.scale(0.86, 0.86); pavilion(c, R, 0, 0); c.restore(); for (const d of [-1, 1]) bush(c, R, d * 72, 4, 34, 22, GREEN.laurel, { size: 4.6, flower: [[[232, 92, 134], [250, 200, 214]], 8, 2.8, 'rose'] }); return { h: 200 }; }

// ---------- the whole picture of one land's far end ----------
// o = { id, built, s: which land (terrain.js shapeOf: lands of one shape share it), view } -> { cv, res, lamps, type }
export function paintBack(o, res) { sleeping(o.sea === 'winter'); let sp; try { sp = paintEnd(o, res); } finally { sleeping(false); } turn(sp.cv, o.sea, { how: 'land', res, view: o.view, along: true, x: o.s * LAND - BOX.M }); return sp; }     // (o.sea: the season, season.js)
function paintEnd(o, res) {
  const { M, TOP, BOT } = BOX, cv = sheet((LAND + 2 * M) * res, (TOP + BOT) * res), c = cv.getContext('2d'), place = placeOf(o.id, o.built), at = o.s * LAND, x0 = at - M, x1 = at + LAND + M, q = { s: o.s, view: o.view, lamps: [], res, F: x => rise(at + x), e: x => E(at + x) };
  const world = () => c.setTransform(res, 0, 0, res, (M - at) * res, TOP * res), own = () => c.setTransform(res, 0, 0, res, M * res, TOP * res); world(); c.lineCap = 'round';
  beyond(c, x0, x1, o.view); ground(c, x0, x1, rise, LAWN, null, { seed: 2, many: 5, tall: 6 });
  growing(c, x0, x1, false); stones(c, x0, x1);
  if (PLACE[place]) { own(); c.save(); PLACE[place](c, rng(3001 + place.length * 13 + place.charCodeAt(0) + (place === 'orchard' ? o.s * 7 : 0)), q); c.restore(); world(); }
  c.save(); c.beginPath(); c.rect(x0, -TOP, x1 - x0, TOP + BOT); if (place === 'stream') c.rect(at + 410, -40 - q.e(430), 42, 120); c.clip('evenodd');       // (the water runs on through the knolls)
  ground(c, x0, x1, swell, LAWN, FOOT, { seed: 3, many: 12, tall: 5.5 }); c.restore();
  const way = { stream: [430, 62], lights: [520, 60], arches: [450, 84], terrace: [450, 66] }[place]; growing(c, x0, x1, true, way ? x => Math.abs(x - at - way[0]) > way[1] : null);      // (the way in stays free)
  return { cv, res, lamps: q.lamps, type: place, x0: -M, y0: -TOP, x1: LAND + M, y1: BOT };
}
// Where the season's strings hang: [x0, y0, x1, y1], from post to post (or bough, or tower).
export function hangs(id, isBuilt, s) {
  const p = placeOf(id, isBuilt), F = x => footOf(s, x), T = (x, h) => [x, -F(x) - h], S = L => { const o = []; for (let i = 0; i + 1 < L.length; i++) if (L[i] && L[i + 1]) o.push([L[i][0], L[i][1], L[i + 1][0], L[i + 1][1]]); return o; };
  if (p === 'court') return S([76, 225, 375, 525, 675, 824].map(x => T(x, 170))); if (p === 'arches') return S([T(222, 150), [334, -F(450) - 208], null, [566, -F(450) - 208], T(672, 146)]).concat([[338, -F(450) - 212, 562, -F(450) - 212]]);
  if (p === 'tiles') return S([T(212, 96), [290, -F(450) - 118], [450, -F(450) - 178], [610, -F(450) - 118], T(690, 88)]); if (p === 'terrace') { const e = E(s * LAND + 450); return [[450 - 76, -230 - e, 450 + 76, -230 - e], [400, -140 - e, 300, -116 - e], [500, -140 - e, 600, -116 - e]]; }
  if (p === 'rosearch') return S([150, 231, 311, 392].map(x => T(x, 106))).concat(S([508, 595, 683, 770].map(x => T(x, 106)))); if (p === 'fountain') return S([T(250, 88), T(318, 106), T(582, 106), T(650, 88)]); if (p === 'canopy') return S(OLD.map(([x]) => T(x, 150)));
  if (p === 'stream') return S([T(596, 140), T(676, 186), T(764, 138)]); if (p === 'lights') return S([T(310, 84), T(520, 104), T(730, 84)]); if (p === 'orchard') { const g = gateOf(s); return S([T(g - 150, 100), T(g - 42, 72), T(g + 42, 72), T(g + 150, 100)]); } return [];
}
// how high the far end of a land stands, roughly (for the shade it throws on the lawn, and for taps)
export const HIGH = { court: 216, arches: 190, terrace: 150, fountain: 96, tiles: 120, rosearch: 110, canopy: 190, orchard: 100, stream: 90, lights: 84, far: 78 };
