// The great days of the year on the lawn (asked for by the teacher).
//   Ramadan: a path of thirty lanterns along the front, one for each day; a lantern is lit when its day has come, whoever was here or not,
//     so the path shows which day of Ramadan it is. In the last ten nights two strings of golden stars hang over the lawn as well, one
//     more star for each night.
//   The first ten days of Dhul-Hijjah: ten pennants with a golden sun, one more raised each day (these are the best days of the year, not nights: they are for daylight).
// feast = { kind: 'ramadan' | 'hajj', day } comes from the page (feastNow in hijri.js, the teacher's Islamic date). No writing, no figures.
import { drawFestive } from './festive.js';
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
export const LAST_TEN = 21;
export const cleanFeast = f => (f && (f.kind === 'ramadan' || f.kind === 'hajj') && +f.day >= 1 ? { kind: f.kind, day: Math.min(f.kind === 'hajj' ? 10 : 30, Math.floor(+f.day)) } : null);
// what stands on the lawn: { what: 'feast', id, n, key, x, y }
export function placeFeast(f) {
  if (!f) return [];
  const out = [], add = (id, n, x, y) => out.push({ what: 'feast', id, n, key: 'fe' + id + n, x, y, z: 600 });
  if (f.kind === 'ramadan') {
    for (let i = 0; i < 30; i++) add('lamp', i + 1, i < 15 ? 122 + i * 20 : 498 + (i - 15) * 20, 554 + 1.5 * Math.sin(i * 0.9));
    if (f.day >= LAST_TEN) { add('stars', 1, 262, 552.6); add('stars', 2, 638, 552.6); }
  } else for (let i = 0; i < 10; i++) add('flag', i + 1, i < 5 ? 128 + i * 66 : 508 + (i - 5) * 66, 554);
  return out;
}
export const FEAST_SIZE = { lamp: [10, 40], flag: [20, 92], stars: [150, 204] };

function starPath(c, r, q, n, rot) { c.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, k = i % 2 ? r * q : r; c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * k, Math.sin(a) * k); } c.closePath(); }
// e: { t, wind 0..1, dir, night 0..1, tap: 0..1 (how bright a touch makes it), feast }. One unit = one unit of the garden, the foot at (0, 0). -> lights [x, y, r, colour, a]
export function drawFeast(c, it, e) {
  const f = e.feast, out = [], today = it.n === f.day;
  if (it.id === 'lamp') {
    const on = it.n <= f.day, ten = it.n >= LAST_TEN, k = today ? 0.66 : 0.52, lit = on ? Math.max(0.5 + 0.5 * e.night, e.tap) : e.tap * 0.6;
    if (today) { const p = 0.5 + 0.5 * Math.sin(e.t * 2); c.save(); c.globalAlpha *= 0.5 + 0.35 * p; c.strokeStyle = '#ffe6a0'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(0, 0.5, 13 + p * 2.5, 4 + p, 0, 0, TAU); c.stroke(); c.restore(); }
    c.save(); c.scale(k, k); drawFestive(c, 'fanous', { t: e.t, wind: 0, night: 0, lit, seed: ten ? 3 : it.n % 3, emit: () => {} });
    if (!on) { c.globalAlpha *= 0.42; c.fillStyle = '#26303c'; c.beginPath(); c.moveTo(-13, -15); c.lineTo(-14, -45); c.lineTo(-5, -56); c.lineTo(5, -56); c.lineTo(14, -45); c.lineTo(13, -15); c.closePath(); c.fill(); }
    c.restore();
    if (ten && on) { c.save(); c.translate(0, -70 * k - 5); c.rotate(e.t * 0.25); c.fillStyle = '#ffd76a'; starPath(c, 4.2, 0.5, 8, 0); c.fill(); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, 0, 1.4, 0, TAU); c.fill(); c.restore(); }
    if (lit > 0.02) out.push([0, -28 * k, today ? 52 : 30, ten ? [255, 222, 150] : [[255, 176, 120], [255, 214, 140], [255, 196, 150]][it.n % 3], (0.16 + 0.3 * e.night) * lit * (today ? 1.5 : 1)], [0, -28 * k, 11, [255, 226, 160], (0.1 + 0.4 * e.night) * lit]);
  } else if (it.id === 'stars') {
    const w = 264, h = 194, from = it.n === 1 ? 0 : 5, sway = Math.sin(e.t * 0.8 + it.n) * 2 * e.wind;
    for (const x of [-w / 2, w / 2]) {                                     // two slim posts, a string between them, five stars on it
      const g = c.createLinearGradient(x - 2.4, 0, x + 2.4, 0); g.addColorStop(0, '#fbe3a0'); g.addColorStop(0.5, '#d8a540'); g.addColorStop(1, '#8c5c18'); c.fillStyle = g; c.fillRect(x - 1.9, -h, 3.8, h); c.beginPath(); c.ellipse(x, -1, 6, 2.2, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(x, -h - 3, 4, 0, TAU); c.fill();
    }
    const at = u => [-w / 2 + w * u + sway * Math.sin(Math.PI * u), -h + 26 * 4 * u * (1 - u)];
    c.strokeStyle = '#caa04a'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i <= 24; i++) { const p = at(i / 24); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } c.stroke();
    for (let i = 0; i < 20; i++) { const p = at((i + 0.5) / 20), tw = 0.5 + 0.5 * Math.sin(e.t * 1.7 + i * 2.1); c.fillStyle = '#fff0c0'; c.beginPath(); c.arc(p[0], p[1] + 2, 1.2, 0, TAU); c.fill(); if (e.night > 0.05 && i % 2) out.push([p[0], p[1] + 2, 8, [255, 226, 160], 0.3 * e.night * (0.5 + 0.5 * tw)]); }
    for (let i = 0; i < 5; i++) {
      const p = at((i + 0.5) / 5), night = from + i + LAST_TEN, on = f.day >= night, now = f.day === night, L = 15 + (i % 2) * 14, a = Math.sin(e.t * 0.9 + i * 1.4) * (0.05 + 0.1 * e.wind), r = now ? 16 : 12.5;
      c.save(); c.translate(p[0], p[1]); c.rotate(a); c.strokeStyle = '#b98a34'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke(); c.translate(0, L + r);
      c.save(); c.scale(0.82 + 0.18 * Math.cos(e.t * 0.6 + i), 1); c.lineWidth = 1.1;
      const g = c.createRadialGradient(0, 0, 1, 0, 0, r); if (on) { g.addColorStop(0, '#fffbe6'); g.addColorStop(0.45, '#ffdf86'); g.addColorStop(1, '#d99a2c'); } else { g.addColorStop(0, '#8f8a80'); g.addColorStop(1, '#5f5a56'); }
      c.fillStyle = g; c.strokeStyle = on ? '#8c5a14' : '#45403c'; starPath(c, r, 0.62, 8, Math.PI / 8); c.fill(); c.stroke(); c.strokeStyle = on ? 'rgba(150,90,20,.55)' : 'rgba(40,36,32,.5)'; c.lineWidth = 0.8; starPath(c, r * 0.55, 0.62, 8, 0); c.stroke(); c.restore();
      c.strokeStyle = on ? '#e8bd57' : '#6a645c'; c.beginPath(); c.moveTo(0, r); c.lineTo(0, r + 7); c.stroke(); c.restore();
      const gx = p[0] - Math.sin(a) * (L + r), gy = p[1] + Math.cos(a) * (L + r), l = on ? Math.max(0.2 + 0.8 * e.night, e.tap) : 0.4 * e.tap; if (l > 0.02) out.push([gx, gy, now ? 74 : 48, [255, 214, 130], 0.42 * l], [gx, gy, 15, [255, 246, 214], 0.5 * l]);
    }
  } else {
    const on = it.n <= f.day, H = 84, COL = [['#0f8a6a', '#0a6a52'], ['#f7f1df', '#ddd0ae'], ['#1f6fb4', '#15528a'], ['#e7952b', '#b96d14'], ['#b8324a', '#8c2036']][(it.n - 1) % 5], pale = (it.n - 1) % 5 === 1;
    c.fillStyle = 'rgba(40,30,20,.2)'; c.beginPath(); c.ellipse(2, 0.6, 7, 1.9, 0, 0, TAU); c.fill();
    const g = c.createLinearGradient(-1.6, 0, 1.6, 0); g.addColorStop(0, '#f2d28a'); g.addColorStop(0.5, '#b9803a'); g.addColorStop(1, '#6f4718'); c.fillStyle = g; c.fillRect(-1.5, -H, 3, H); c.fillStyle = '#f0c45a'; c.beginPath(); c.arc(0, -H - 2.6, 3.3, 0, TAU); c.fill(); c.fillStyle = '#8a5a2a'; c.beginPath(); c.ellipse(0, -0.5, 4.6, 1.9, 0, 0, TAU); c.fill();
    if (on) {                                                              // the pennant: long, cut like a swallow's tail, a golden sun on it
      const D = e.dir >= 0 ? 1 : -1, W = 38, T = 30, wav = u => Math.sin(u * 4.6 - e.t * (2.6 + 2 * e.wind) + it.n) * (1.2 + 4.2 * e.wind + 5 * e.tap) * u, fall = u => u * u * 9 * (1 - e.wind), up = smooth(1);
      c.save(); c.translate(D * 1.5, -H + 3); c.scale(D, up); c.beginPath(); c.moveTo(0, 0); for (let i = 1; i <= 10; i++) { const u = i / 10; c.lineTo(W * u, wav(u) + fall(u) + 2 * u); } c.lineTo(W * 0.76, wav(0.76) + fall(0.76) + T / 2); for (let i = 10; i >= 0; i--) { const u = i / 10; c.lineTo(W * u, wav(u) + fall(u) + T - 2 * u); } c.closePath();
      const q = c.createLinearGradient(0, 0, W, 0); for (let i = 0; i <= 6; i++) q.addColorStop(i / 6, i % 2 ? COL[1] : COL[0]); c.fillStyle = q; c.fill(); c.strokeStyle = pale ? '#c99a3a' : '#f2cf72'; c.lineWidth = 1.2; c.stroke();
      const sx = W * 0.36, sy = wav(0.36) + fall(0.36) + T / 2; c.translate(sx, sy); c.fillStyle = pale ? '#d9932a' : '#ffd564'; starPath(c, 8, 0.62, 12, e.t * 0.15); c.fill(); c.fillStyle = pale ? '#fff0c0' : '#fff6da'; c.beginPath(); c.arc(0, 0, 3.3, 0, TAU); c.fill(); c.restore();
      if (today && e.night < 0.5) out.push([D * 16, -H + 18, 46, [255, 224, 140], 0.14 * (1 - e.night)]);
    }
    if (today) { const p = 0.5 + 0.5 * Math.sin(e.t * 2); c.save(); c.globalAlpha *= 0.5 + 0.35 * p; c.strokeStyle = '#ffe6a0'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(0, 0.5, 13 + p * 2.5, 4 + p, 0, 0, TAU); c.stroke(); c.restore(); }
  }
  return out;
}
export const hitFeast = (it, x, y, slack) => { const [w, h] = FEAST_SIZE[it.id]; return it.id === 'stars' ? [0, 1, 2, 3, 4].some(i => { const u = (i + 0.5) / 5; return Math.hypot(x + 132 - 264 * u, y + 194 - 104 * u * (1 - u) - 28 - (i % 2) * 14) < Math.max(20, slack); }) : it.id === 'flag' ? x > -Math.max(22, slack) && x < Math.max(40, slack) && y < 8 && y > -h - 4 : Math.abs(x) < Math.max(w, Math.min(slack, 11)) && y < 8 && y > -Math.max(h, slack); };
