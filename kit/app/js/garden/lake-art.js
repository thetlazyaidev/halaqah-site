// What moves in the class garden and is therefore not in its painting (lake.js): the floating lanterns, the balloons, the fishing boat, the
// ship and the little plane. Same contract as every drawing (GARDEN-HANDOFF.md 3.3): foot at (0, 0), y upwards is negative, daylight colours,
// light from the upper left. No people, no animals.
import './old.js';
import { TAU, clamp, lerp, mix, css } from './sky.js';
import { rng } from './clouds.js';
import * as Fine from './fine.js';
import { GREEN, clump } from './wild.js';

const oval = (c, x, y, rx, ry, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); };
const poly = (c, P, col) => { c.fillStyle = col; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
const line = (c, P, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
const along = (c, x0, x1, stops) => { const g = c.createLinearGradient(x0, 0, x1, 0); stops.forEach(([t, col]) => g.addColorStop(t, col)); return g; };
const down = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, col]) => g.addColorStop(t, col)); return g; };

export const HUES = [['Gold', [255, 190, 84]], ['Rose', [255, 130, 160]], ['Sky', [120, 190, 255]], ['Mint', [120, 226, 176]], ['Violet', [190, 150, 255]], ['Pearl', [246, 240, 255]]];
// A paper lantern that floats on a ring of petals
function lantern(c, o) {
  const col = (HUES[o.hue] || HUES[0])[1], dark = mix(col, [110, 50, 40], 0.42), pale = mix(col, [255, 255, 250], 0.72);
  oval(c, 0, 1.6, 13, 3.4, 'rgba(14,30,48,.35)'); for (let i = 0; i < 9; i++) { const f = i / 8 * 2 - 1; Fine.petal(c, f * 3, 1, -Math.PI / 2 + f * 1.5, 12, 3.2, mix(dark, [255, 255, 255], 0.1), pale, 1, false); }
  const g = c.createRadialGradient(0, -9, 1, 0, -10, 14); g.addColorStop(0, css(mix(col, [255, 255, 240], 0.86))); g.addColorStop(0.5, css(mix(col, [255, 246, 220], 0.3))); g.addColorStop(1, css(mix(col, dark, 0.35)));
  c.fillStyle = g; c.beginPath(); c.moveTo(-6.4, -1); c.lineTo(-7.8, -19); c.lineTo(7.8, -19); c.lineTo(6.4, -1); c.closePath(); c.fill();
  c.strokeStyle = css(mix(dark, [80, 46, 30], 0.6)); c.lineWidth = 1; c.stroke(); c.lineWidth = 0.6; c.beginPath(); c.moveTo(0, -1); c.lineTo(0, -19); c.moveTo(-7.2, -10); c.lineTo(7.2, -10); c.stroke();
  c.save(); c.translate(0, -10); c.strokeStyle = css(dark, 0.8); c.lineWidth = 0.7; for (const r of [0, Math.PI / 4]) { c.save(); c.rotate(r); c.strokeRect(-2.9, -2.9, 5.8, 5.8); c.restore(); } c.restore();
  c.fillStyle = css(mix(dark, [80, 46, 30], 0.5)); c.fillRect(-8.6, -20.4, 17.2, 2); for (let i = 0; i < 5; i++) { const f = i / 4 * 2 - 1; Fine.petal(c, f * 4, 2, -Math.PI / 2 + f * 1.25, 7, 2.6, dark, pale, 1, false); }
}

// A hot-air balloon, its basket empty but for flowers: the basket's foot at (0, 0). o.hue 0, 1, 2: its colours
const CLOTH = [[[232, 96, 84], [252, 224, 170], [240, 160, 72]], [[66, 144, 168], [240, 246, 240], [96, 190, 186]], [[146, 106, 196], [252, 220, 232], [226, 132, 176]]];
function balloon(c, R, o) {
  const K = CLOTH[(o.hue | 0) % 3], cy = -104, r = 46, pt = (u, v) => { const a = u * 1.5, w = v < 0.46 ? Math.sin(Math.acos(clamp(1 - v / 0.46, -1, 1))) * r : lerp(r, 9, Math.pow((v - 0.46) / 0.54, 1.6)); return [Math.sin(a) * w, cy - r + v * 108]; };
  const edge = (a, b) => { c.beginPath(); for (let k = 0; k <= 30; k++) c.lineTo(...pt(a, k / 30)); for (let k = 30; k >= 0; k--) c.lineTo(...pt(b, k / 30)); c.closePath(); };
  const n = 11; for (let i = 0; i < n; i++) { edge(i / n * 2 - 1, (i + 1) / n * 2 - 1); c.fillStyle = css(K[i % 3 === 2 ? 2 : i % 2 ? 1 : 0]); c.fill(); c.strokeStyle = 'rgba(60,30,40,.25)'; c.lineWidth = 0.5; c.stroke(); }
  edge(-1, 1); const g = c.createRadialGradient(-17, cy - 18, 4, 4, cy, 66); g.addColorStop(0, 'rgba(255,255,246,.55)'); g.addColorStop(0.4, 'rgba(255,255,246,.05)'); g.addColorStop(1, 'rgba(40,16,50,.5)'); c.fillStyle = g; c.fill();
  for (const v of [0.3, 0.5]) { c.strokeStyle = css(K[1], 0.8); c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 20; i++) { const [x, y] = pt(i / 10 - 1, v); c.lineTo(x, y + 4 * Math.cos((i / 10 - 1) * 1.5)); } c.stroke(); }
  for (const x of [-8.5, -3, 3, 8.5]) line(c, [[x, -42], [x * 0.86, -12]], 0.6, 'rgba(70,46,36,.9)'); c.fillStyle = along(c, -9, 9, [[0, 'rgb(206,154,96)'], [1, 'rgb(112,72,44)']]); c.fillRect(-8.4, -13, 16.8, 13); for (let y = -11; y < -1; y += 2.2) line(c, [[-8, y], [8, y]], 0.5, 'rgba(72,42,26,.5)'); c.fillStyle = 'rgb(130,84,50)'; c.fillRect(-9.4, -14.4, 18.8, 2.4); clump(c, R, 0, -15.6, 8, 2.6, GREEN.laurel, { size: 2.2 }); for (let i = 0; i < 7; i++) { c.fillStyle = css(K[i % 3]); c.beginPath(); c.arc(-7 + i * 2.3, -16.6 - R(), 1.3, 0, TAU); c.fill(); }
}

// An old wooden fishing boat with a small cabin, nobody aboard: planks one over the other, a mast with its boom, nets and floats on deck
function fishing(c, R) {
  const L = 62, sheer = t => -19 - 13 * Math.pow(Math.abs(t), 2.6) * (t > 0 ? 1.25 : 0.7), keel = t => 7 - 8 * Math.pow(Math.abs(t), 4), side = (a, b) => { const P = []; for (let i = -20; i <= 20; i++) { const t = i / 20; P.push([t * L * (t > 0 ? 1 + 0.06 * (1 - a) : 0.96), lerp(sheer(t), keel(t), a)]); } for (let i = 20; i >= -20; i--) { const t = i / 20; P.push([t * L * (t > 0 ? 1 + 0.06 * (1 - b) : 0.96), lerp(sheer(t), keel(t), b)]); } return P; };
  // behind the rail: mast, boom, cabin, what lies on deck
  line(c, [[-20, -26], [-20, -104]], 3, 'rgb(150,102,64)'); line(c, [[-21, -26], [-21, -104]], 1, 'rgb(226,176,118)'); line(c, [[-20, -44], [-56, -72]], 2.2, 'rgb(150,102,64)');
  for (const P of [[[-20, -102], [-56, -72]], [[-20, -102], [-59, -24]], [[-20, -102], [62, -36]], [[-56, -72], [-50, -28]]]) line(c, P, 0.6, 'rgba(70,56,50,.75)');
  poly(c, [[2, -24], [2, -56], [34, -56], [34, -24]], down(c, -56, -24, [[0, 'rgb(255,250,236)'], [1, 'rgb(226,214,196)']])); poly(c, [[34, -56], [42, -53], [42, -26], [34, -24]], 'rgb(186,178,184)'); poly(c, [[-3, -55], [2, -62], [38, -62], [46, -55], [46, -52], [-3, -52]], down(c, -62, -52, [[0, 'rgb(224,110,74)'], [1, 'rgb(168,70,56)']]));
  for (const x of [6, 16, 26]) { c.fillStyle = 'rgb(70,104,128)'; c.beginPath(); c.roundRect(x, -50, 7.4, 10, 1.4); c.fill(); c.fillStyle = 'rgba(220,240,250,.75)'; c.beginPath(); c.moveTo(x + 0.8, -49); c.lineTo(x + 4.6, -49); c.lineTo(x + 1.2, -43); c.lineTo(x + 0.8, -43); c.fill(); } for (let x = 3.5; x < 34; x += 3.4) line(c, [[x, -38], [x, -24]], 0.5, 'rgba(120,96,86,.4)');
  for (const [x, r, col] of [[-42, 6, [236, 150, 62]], [-34, 5, [226, 92, 70]], [-47, 4.4, [250, 214, 110]]]) { const g = c.createRadialGradient(x - r * 0.4, -30 - r * 0.4, 0.4, x, -30, r * 1.2); g.addColorStop(0, css(mix(col, [255, 255, 250], 0.6))); g.addColorStop(0.5, css(col)); g.addColorStop(1, css(mix(col, [70, 30, 40], 0.5))); c.fillStyle = g; c.beginPath(); c.arc(x, -30, r, 0, TAU); c.fill(); }
  for (let i = 0; i < 70; i++) { const x = -32 + 26 * R(), y = -24 - 9 * R() * (1 - Math.abs(x + 19) / 15); c.strokeStyle = css(mix([44, 112, 110], [140, 206, 178], R()), 0.8); c.lineWidth = 0.6; c.beginPath(); c.arc(x, y, 1.6 + 1.4 * R(), 0, 5); c.stroke(); }
  // the hull
  const N = 6; for (let k = 0; k < N; k++) { const b = k / N, P = side(b, (k + 1) / N + 0.02), low = k >= N - 1, col = low ? [150, 62, 52] : k === 0 ? [250, 240, 216] : mix([52, 142, 158], [24, 84, 112], k / N); poly(c, P, along(c, -L, L, [[0, css(mix(col, [255, 255, 246], 0.18))], [0.55, css(col)], [1, css(mix(col, [20, 30, 64], 0.34))]])); c.strokeStyle = css(mix(col, [14, 30, 50], 0.6), 0.7); c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(P[81 - i][0], P[81 - i][1]); c.stroke(); c.strokeStyle = css(mix(col, [255, 255, 250], 0.6), 0.6); c.lineWidth = 0.7; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(P[i][0], P[i][1] + 0.9); c.stroke(); }
  for (let i = 0; i < 90; i++) { const t = R() * 1.8 - 0.9, a = 0.18 + 0.7 * R(), y = lerp(sheer(t), keel(t), a); line(c, [[t * L, y], [t * L + 3 + 7 * R(), y + 0.4]], 0.5, R() < 0.5 ? 'rgba(240,252,255,.22)' : 'rgba(8,30,50,.22)'); }
  c.strokeStyle = 'rgb(186,126,76)'; c.lineWidth = 2.6; c.beginPath(); for (let i = -20; i <= 20; i++) { const t = i / 20; c.lineTo(t * L * (t > 0 ? 1.06 : 0.96), sheer(t)); } c.stroke(); c.strokeStyle = 'rgb(244,200,142)'; c.lineWidth = 0.8; c.beginPath(); for (let i = -20; i <= 20; i++) { const t = i / 20; c.lineTo(t * L * (t > 0 ? 1.06 : 0.96), sheer(t) - 1); } c.stroke();
  for (const x of [-30, 8, 40]) { c.strokeStyle = 'rgb(60,52,56)'; c.lineWidth = 3; c.beginPath(); c.arc(x, -11, 3.8, 0, TAU); c.stroke(); line(c, [[x, -15], [x, -22]], 0.7, 'rgb(90,74,66)'); }
}
// A white ship far out, as one sees it from the land
function ship(c) {
  const L = 66; poly(c, [[-L, -17], [-L + 7, 0], [L - 13, 0], [L + 3, -21], [L - 26, -17]], down(c, -20, 0, [[0, 'rgb(44,78,124)'], [0.66, 'rgb(30,56,98)'], [0.7, 'rgb(178,66,58)'], [1, 'rgb(142,50,48)']])); poly(c, [[-L, -19], [-L, -16.6], [L - 25, -16.6], [L + 2, -20.6], [L - 1, -22.4], [L - 26, -19]], 'rgb(255,252,244)');
  for (const [x0, x1, y0, y1] of [[-50, 34, -19, -28], [-44, 26, -28, -36], [-30, 16, -36, -43]]) { c.fillStyle = along(c, x0, x1, [[0, 'rgb(255,255,250)'], [1, 'rgb(214,220,232)']]); c.fillRect(x0, y1, x1 - x0, y0 - y1); c.fillStyle = 'rgba(96,112,142,.35)'; c.fillRect(x0, y0 - 1, x1 - x0, 1); c.fillStyle = 'rgb(92,126,160)'; for (let x = x0 + 4; x < x1 - 3; x += 5) c.fillRect(x, y1 + 2.6, 2.8, 2.6); }
  for (const x of [-18, 2]) { poly(c, [[x, -43], [x - 2.4, -60], [x + 8.6, -60], [x + 10, -43]], along(c, x - 2, x + 10, [[0, 'rgb(252,190,96)'], [1, 'rgb(206,120,60)']])); c.fillStyle = 'rgb(50,52,70)'; c.fillRect(x - 2.6, -62, 11.4, 4); } line(c, [[30, -28], [30, -64]], 1.2, 'rgb(232,226,214)'); line(c, [[-47, -28], [-47, -54]], 1, 'rgb(232,226,214)');
}
// A small plane with two wings on floats, flying to the left
function plane(c) {
  const red = [[0, 'rgb(250,120,92)'], [0.5, 'rgb(222,74,62)'], [1, 'rgb(142,40,54)']];
  line(c, [[-12, -6], [-10, 10]], 1.4, 'rgb(120,100,96)'); line(c, [[10, -6], [8, 10]], 1.4, 'rgb(120,100,96)'); poly(c, [[-28, 11], [-22, 8], [22, 8.6], [28, 11], [18, 14.6], [-20, 14.6]], down(c, 8, 15, [[0, 'rgb(255,250,236)'], [1, 'rgb(180,176,186)']]));
  c.beginPath(); c.moveTo(-34, -9); c.quadraticCurveTo(-33, -19, -18, -20); c.lineTo(8, -18); c.lineTo(46, -13); c.lineTo(46, -8); c.quadraticCurveTo(4, 1, -24, -1); c.quadraticCurveTo(-33, -2, -34, -9); c.fillStyle = down(c, -20, 0, red); c.fill(); poly(c, [[34, -12], [47, -32], [53, -32], [49, -10]], down(c, -32, -10, [[0, 'rgb(255,248,230)'], [1, 'rgb(232,190,140)']])); poly(c, [[34, -11], [56, -13], [56, -9.6], [36, -8]], 'rgb(246,236,214)');
  c.fillStyle = 'rgb(126,176,206)'; c.beginPath(); c.moveTo(-14, -20); c.lineTo(-9, -27); c.lineTo(4, -27); c.lineTo(10, -18.4); c.closePath(); c.fill(); line(c, [[-34, -9], [42, -9]], 1.6, 'rgb(255,246,226)'); for (const y of [-33, -3]) { poly(c, [[-22, y], [-18, y - 2.6], [14, y - 2.2], [18, y + 1], [-18, y + 2]], down(c, y - 3, y + 2, [[0, 'rgb(255,252,240)'], [1, 'rgb(204,190,186)']])); } for (const x of [-15, 11]) line(c, [[x, -32], [x - 1, -3]], 1, 'rgb(150,120,100)');
  c.fillStyle = 'rgba(60,60,80,.28)'; c.beginPath(); c.ellipse(-36.5, -9.5, 1.8, 13, 0, 0, TAU); c.fill(); oval(c, -35.5, -9.5, 2.2, 2.6, 'rgb(255,214,120)');
}

export function drawLake(c, id, o) {
  o = o || {}; const R = rng(7000 + (o.seed || 0) * 131 + id.length * 17 + id.charCodeAt(1)); c.lineJoin = 'round'; c.lineCap = 'round';
  if (id === 'lantern') lantern(c, o); else if (id === 'balloon') balloon(c, R, o); else if (id === 'fishing') fishing(c, R); else if (id === 'ship') ship(c); else if (id === 'plane') plane(c);
  return { h: 0, pts: [] };
}
