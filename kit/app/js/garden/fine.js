// The fine hand: how a plant is painted when it is made into a picture that is kept (sprite.js), where there is time to
// paint every leaf by itself, with its own colour, its lit and its shaded half and its rib; bark with its fibres; petals
// that go from deep to pale. plants.js uses it when it is told `fine`; while a film lets a plant grow, it draws the same plant more simply.
const TAU = Math.PI * 2, LX = -0.5547, LY = -0.8321;                       // towards the light
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a) => (a == null || a >= 1 ? `rgb(${clamp(c[0], 0, 255) | 0},${clamp(c[1], 0, 255) | 0},${clamp(c[2], 0, 255) | 0})` : `rgba(${clamp(c[0], 0, 255) | 0},${clamp(c[1], 0, 255) | 0},${clamp(c[2], 0, 255) | 0},${a <= 0 ? 0 : a.toFixed(3)})`);
export const tone = (ramp, t) => { const q = clamp(t) * (ramp.length - 1), i = Math.min(ramp.length - 2, q | 0); return mix(ramp[i], ramp[i + 1], q - i); };
const more = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
// a leaf's own hue: a little yellower or a little bluer than its neighbour
export const own = (c, r) => { const k = (r - 0.5) * 2; return k > 0 ? [c[0] + 20 * k, c[1] + 9 * k, c[2] - 10 * k] : [c[0] + 12 * k, c[1] + 3 * k, c[2] - 12 * k]; };

// One pointed leaf from (x, y) along (c, s), curved by `bow`: the whole in its shade, the half that looks at the light brighter, and its rib.
export function leaf(X, x, y, c, s, len, wid, col, bow, rib) {
  const px = -s, py = c, b = (bow || 0) * len, tx = x + c * len + px * b, ty = y + s * len + py * b, mx = x + c * len * 0.46 - px * b * 0.35, my = y + s * len * 0.46 - py * b * 0.35;
  const up = px * LX + py * LY > 0 ? 1 : -1, face = Math.abs(px * LX + py * LY);      // up: the side of the light
  X.fillStyle = css(more(col, 1 - 0.2 * face - 0.05)); X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo(mx - px * wid, my - py * wid, tx, ty); X.quadraticCurveTo(mx + px * wid, my + py * wid, x, y); X.fill();
  X.fillStyle = css(more(col, 1.06 + 0.16 * face)); X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo(mx + up * px * wid, my + up * py * wid, tx, ty); X.quadraticCurveTo(mx, my, x, y); X.fill();
  if (rib) { X.strokeStyle = css([col[0] * 0.6 + 110, col[1] * 0.6 + 108, col[2] * 0.6 + 70], rib); X.lineWidth = Math.max(0.22, wid * 0.1); X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo(mx, my, lerp(x, tx, 0.9), lerp(y, ty, 0.9)); X.stroke(); }
}
// One lobed leaf (fig, vine): its outline from plants.js (the first half of the points is one side of the rib, the rest the other), its ribs (veins).
export function lobedLeaf(X, O, V, x, y, c, s, size, q, col) {
  const at = (ux, uy) => [x + ux * size * c - uy * size * q * s, y + ux * size * s + uy * size * q * c], n = O.length / 2, h = n >> 1, up = (-s) * LX + c * LY > 0 ? 1 : 0;
  const side = (a, b, f) => { X.beginPath(); const p = at(0.04, 0); X.moveTo(p[0], p[1]); for (let i = a; i < b; i++) { const r = at(O[i * 2], O[i * 2 + 1]); X.lineTo(r[0], r[1]); } X.closePath(); X.fillStyle = css(more(col, f)); X.fill(); };
  side(0, n, 0.84); side(up ? h : 0, up ? n : h, 1.12);
  const r0 = at(0.3, 0), r1 = at(0, 0);
  X.lineWidth = Math.max(0.3, size * 0.026); X.strokeStyle = css([col[0] * 0.6 + 108, col[1] * 0.6 + 106, col[2] * 0.6 + 66], 0.62); X.beginPath(); X.moveTo(r1[0], r1[1]); X.lineTo(r0[0], r0[1]);
  for (const v of V) { const p = at(v[0], v[1]); X.moveTo(r0[0], r0[1]); X.lineTo(p[0], p[1]); } X.stroke();
  X.lineWidth = Math.max(0.16, size * 0.012); X.beginPath();                // the small ribs between them
  for (const v of V) for (const k of [0.45, 0.72]) for (const d of [-1, 1]) { const mx = lerp(0.3, v[0], k), my = lerp(0, v[1], k), a = Math.atan2(v[1], v[0] - 0.3) + d * 0.8, p = at(mx, my), e = at(mx + Math.cos(a) * 0.13, my + Math.sin(a) * 0.13); X.moveTo(p[0], p[1]); X.lineTo(e[0], e[1]); } X.stroke();
}
// The shade a bunch of leaves throws on what lies behind it (only on what is painted already).
export function under(X, x, y, r, a) {
  const g = X.createRadialGradient(x, y, r * 0.2, x, y, r); g.addColorStop(0, `rgba(14,30,14,${a})`); g.addColorStop(0.6, `rgba(14,30,14,${a * 0.6})`); g.addColorStop(1, 'rgba(14,30,14,0)');
  X.globalCompositeOperation = 'source-atop'; X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); X.globalCompositeOperation = 'source-over';
}
// A round fruit: deep below, its own colour, the light on it, a little of the lawn's green from beneath, a small clear shine.
export function ball(X, x, y, r, base) {
  const g = X.createRadialGradient(x - r * 0.38, y - r * 0.45, r * 0.08, x, y, r * 1.02);
  g.addColorStop(0, css(mix(base, [255, 246, 214], 0.5))); g.addColorStop(0.28, css(mix(base, [255, 226, 160], 0.14))); g.addColorStop(0.62, css(base)); g.addColorStop(0.88, css(mix(base, [52, 20, 26], 0.46))); g.addColorStop(1, css(mix(mix(base, [52, 20, 26], 0.42), [120, 140, 80], 0.26)));
  X.fillStyle = g; X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill();
  X.fillStyle = 'rgba(255,255,244,0.72)'; X.beginPath(); X.ellipse(x - r * 0.38, y - r * 0.46, r * 0.17, r * 0.1, -0.7, 0, TAU); X.fill();
}
// Bark over a trunk that is painted already. at(u, f): its point at the height u (0..1) and across at f (-1..1); w: its width; cols: middle, dark, light.
export function bark(X, at, w, h, cols, kind, r) {
  const line = (u0, u1, f, wig, ph, col, a, lw) => { X.strokeStyle = css(col, a); X.lineWidth = lw; X.beginPath(); for (let i = 0; i <= 6; i++) { const u = lerp(u0, u1, i / 6), p = at(u, clamp(f + wig * Math.sin(u * (kind === 'gnarl' ? 6 : 13) + ph), -0.97, 0.97)); if (i) X.lineTo(p[0], p[1]); else X.moveTo(p[0], p[1]); } X.stroke(); };
  for (let i = 0; i < 10; i++) {                                           // round: the light comes from the left and above
    const f0 = -1 + i * 0.2, f1 = f0 + 0.24, m = f0 + 0.1, lit = m < -0.45 ? lerp(-0.22, 0.3, (m + 1) / 0.55) : lerp(0.3, -0.62, (m + 0.45) / 1.4);
    X.fillStyle = lit > 0 ? css(cols[2], lit) : css(more(cols[1], 0.75), -lit); X.beginPath(); for (let k = 0; k <= 10; k++) { const p = at(k / 10, f0); if (k) X.lineTo(p[0], p[1]); else X.moveTo(p[0], p[1]); } for (let k = 10; k >= 0; k--) { const p = at(k / 10, Math.min(1, f1)); X.lineTo(p[0], p[1]); } X.fill();
  }
  const n = Math.round(clamp(w * h / 14, 20, 190));
  for (let i = 0; i < n; i++) {
    const f = r() * 2 - 1, u = r() * 0.96, ph = r() * TAU, dark = r() < 0.58;
    if (kind === 'smooth') { if (i % 2) line(u, Math.min(1, u + 0.12 + 0.2 * r()), f, 0.04, ph, dark ? cols[1] : cols[2], 0.2, 0.3 + 0.4 * r()); else { const p = at(u, f), q = at(u, Math.min(1, f + 0.25 + 0.3 * r())); X.strokeStyle = css(dark ? cols[1] : cols[2], 0.3); X.lineWidth = 0.4; X.beginPath(); X.moveTo(p[0], p[1]); X.lineTo(q[0], q[1]); X.stroke(); } continue; }
    const len = kind === 'gnarl' ? 0.14 + 0.36 * r() : 0.06 + 0.2 * r(), wig = kind === 'gnarl' ? 0.2 : 0.06, lw = (kind === 'gnarl' ? 0.35 + 1.1 * r() : 0.3 + 0.8 * r()) * clamp(w / 12, 0.6, 1.5);
    line(u, Math.min(1, u + len), f, wig, ph, dark ? more(cols[1], 0.8) : cols[2], dark ? 0.5 : 0.38, lw);
    if (dark) line(u, Math.min(1, u + len), f + 0.05 + lw / w, wig, ph, cols[2], 0.28, lw * 0.6);          // the lit lip of the furrow
  }
  for (let i = 0; i < n / 5; i++) { const p = at(r(), r() * 1.8 - 0.9), k = 0.4 + r() * 1.1; X.fillStyle = r() < 0.5 ? 'rgba(176,186,140,0.3)' : 'rgba(40,30,22,0.28)'; X.beginPath(); X.ellipse(p[0], p[1], k, k * 0.7, r() * 3, 0, TAU); X.fill(); }      // lichen, small knots
}
// One petal: from the middle of the flower outwards, deep at its foot, paler to its edge. a: its direction, flat: how much it is seen from the side.
export function petal(X, x, y, a, len, wid, foot, edge, flat, notch) {
  const c = Math.cos(a), s = Math.sin(a), f = flat == null ? 1 : flat, P = (u, v) => [x + (u * c - v * s) * 1, y + (u * s + v * c) * f], tip = P(len, 0), g = X.createLinearGradient(x, y, tip[0] + 0.001, tip[1]);
  const lit = 1 + 0.1 * (c * LX + s * LY);
  g.addColorStop(0, css(more(foot, lit))); g.addColorStop(0.4, css(more(mix(foot, edge, 0.62), lit))); g.addColorStop(1, css(more(edge, lit)));
  const q = (u1, v1, u2, v2, u3, v3) => { const p1 = P(u1, v1), p2 = P(u2, v2), p3 = P(u3, v3); X.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]); };
  X.beginPath(); X.moveTo(x, y); q(len * 0.22, -wid * 0.5, len * 0.6, -wid * 1.25, len * 0.95, -wid * 0.34); if (notch) q(len * 1.02, -wid * 0.1, len * 0.9, 0, len * 0.9, 0); q(len * 1.06, notch ? 0 : -wid * 0.2, len * 1.06, wid * 0.2, len * 0.95, wid * 0.34); q(len * 0.6, wid * 1.25, len * 0.22, wid * 0.5, 0, 0); X.fillStyle = g; X.fill();
  X.strokeStyle = css(mix(foot, [60, 30, 50], 0.25), 0.28); X.lineWidth = Math.max(0.14, wid * 0.07); X.stroke();
  X.strokeStyle = css(foot, 0.35); X.lineWidth = Math.max(0.1, wid * 0.06); X.beginPath(); for (const v of [-0.3, 0, 0.3]) { const p0 = P(len * 0.15, v * wid * 0.4), p1 = P(len * 0.78, v * wid); X.moveTo(p0[0], p0[1]); X.lineTo(p1[0], p1[1]); } X.stroke();
}
// A stem with its light side, and the narrow leaves at its foot.
export function stem(X, x0, y0, cx, cy, x1, y1, w, col) {
  for (const [o, f, k] of [[0, 0.72, 1], [-0.22, 1.12, 0.5]]) { X.strokeStyle = css(more(col, f)); X.lineWidth = w * k; X.beginPath(); X.moveTo(x0 + o * w, y0); X.quadraticCurveTo(cx + o * w, cy, x1 + o * w, y1); X.stroke(); }
}
// The flowers of the lawn (plants.js, drawFlowers): the head of one in full flower at (x, y). R: chance.
export function bloom(X, kind, x, y, r, c1, c2, rot, R) {
  const pale = mix(c1, [255, 255, 255], 0.3), deep = mix(c1, c2, 0.4);
  if (kind === 'daisy') {
    const L = 4.9 * r; for (const row of [0, 1]) for (let k = 0; k < 13; k++) { const a = rot + (k + row * 0.5) * TAU / 13 + (R() - 0.5) * 0.12; petal(X, x, y, a, L * (row ? 0.9 : 1) * (0.92 + R() * 0.14), L * 0.2, mix(c1, [150, 160, 150], row ? 0.16 : 0.34), row ? c1 : mix(c1, [190, 196, 200], 0.2), 0.8, false); }
    const g = X.createRadialGradient(x - 0.4 * r, y - 0.5 * r, 0.1, x, y, L * 0.32); g.addColorStop(0, css(mix(c2, [255, 244, 170], 0.5))); g.addColorStop(0.6, css(c2)); g.addColorStop(1, css(mix(c2, [110, 60, 10], 0.5))); X.fillStyle = g; X.beginPath(); X.ellipse(x, y, L * 0.3, L * 0.25, 0, 0, TAU); X.fill();
    for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * L * 0.27; X.fillStyle = css(mix(c2, i % 2 ? [255, 240, 150] : [140, 80, 14], 0.4), 0.8); X.beginPath(); X.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.84, 0.2 * r, 0, TAU); X.fill(); }
  } else if (kind === 'tulip') {
    const h = 7.4 * r, w = 3.1 * r, P = (d, k, col, foot) => { const g = X.createLinearGradient(x, y + 1, x + d * w * 0.4, y - h); g.addColorStop(0, css(mix(foot, [120, 140, 60], 0.25))); g.addColorStop(0.35, css(foot)); g.addColorStop(1, css(col)); X.fillStyle = g; X.beginPath(); X.moveTo(x, y + 1.4 * r); X.bezierCurveTo(x + (d - k) * w * 0.9, y + 0.8 * r, x + (d - k) * w * 1.1, y - h * 0.6, x + d * w * 0.95, y - h * (d ? 0.94 : 1)); X.bezierCurveTo(x + (d + k) * w * 1.1, y - h * 0.6, x + (d + k) * w * 0.9, y + 0.8 * r, x, y + 1.4 * r); X.fill(); X.strokeStyle = css(mix(foot, [60, 10, 30], 0.3), 0.35); X.lineWidth = 0.18; X.stroke(); X.strokeStyle = css(mix(col, [255, 255, 255], 0.5), 0.35); X.lineWidth = 0.2; X.beginPath(); for (const v of [-0.4, 0, 0.4]) { X.moveTo(x + (d * 0.6 + v * k) * w * 0.7, y - h * 0.15); X.quadraticCurveTo(x + (d + v * k) * w * 0.95, y - h * 0.5, x + (d * 0.95 + v * k * 0.3) * w, y - h * 0.84); } X.stroke(); };
    P(0.35, 0.62, deep, mix(c2, [40, 10, 20], 0.25)); P(-0.35, 0.62, deep, mix(c2, [40, 10, 20], 0.25)); P(-0.62, 0.5, c1, c2); P(0.62, 0.5, mix(c1, c2, 0.4), mix(c2, [40, 10, 20], 0.15)); P(0, 0.62, mix(c1, pale, 0.5), c2);
  } else if (kind === 'poppy') {
    const L = 5.4 * r; for (const row of [0, 1]) for (let k = 0; k < 3; k++) { const a = rot + (k + row * 0.5) * TAU / 3, px = x + Math.cos(a) * L * 0.46, py = y + Math.sin(a) * L * 0.38, g = X.createRadialGradient(x, y, 0.2, px, py, L * 0.72); g.addColorStop(0, css(mix(c2, c1, 0.15))); g.addColorStop(0.3, css(mix(c1, [70, 8, 10], 0.4))); g.addColorStop(0.75, css(row ? c1 : mix(c1, [90, 14, 14], 0.2))); g.addColorStop(1, css(mix(c1, [255, 220, 190], 0.34)));
      X.fillStyle = g; X.beginPath(); for (let i = 0; i <= 26; i++) { const b = i / 26 * TAU, q = L * (0.6 + 0.035 * Math.sin(b * 7 + k * 2) + 0.025 * Math.sin(b * 13 + row)); const qx = px + Math.cos(b) * q, qy = py + Math.sin(b) * q * 0.82; if (i) X.lineTo(qx, qy); else X.moveTo(qx, qy); } X.fill(); X.strokeStyle = css(mix(c1, [60, 6, 10], 0.5), 0.35); X.lineWidth = 0.16; X.stroke();
      X.strokeStyle = css(mix(c1, [60, 6, 10], 0.5), 0.24); X.lineWidth = 0.14; X.beginPath(); for (let i = -4; i <= 4; i++) { const b = a + i * 0.2; X.moveTo(x + Math.cos(b) * L * 0.25, y + Math.sin(b) * L * 0.2); X.lineTo(x + Math.cos(b) * L * 0.9, y + Math.sin(b) * L * 0.74); } X.stroke(); }
    X.strokeStyle = css(c2); X.lineWidth = 0.2; X.beginPath(); for (let i = 0; i < 22; i++) { const a = i * 2.4, l = L * (0.22 + 0.14 * R()); X.moveTo(x, y); X.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.85); } X.stroke(); ball(X, x, y, L * 0.15, [134, 152, 92]);
  } else if (kind === 'star') {
    for (const [dx, dy] of [[-3.4, 2.6], [3.1, 2], [0, 0]]) { const L = 3.1 * r; for (let k = 0; k < 5; k++) petal(X, x + dx * r, y + dy * r, rot + dx + k * TAU / 5, L, L * 0.48, mix(c1, c2, 0.35), mix(c1, pale, 0.4), 0.86, true); X.fillStyle = css(c2); X.beginPath(); for (let i = 0; i < 7; i++) { const a = i * 2.4, d = 0.16 * i * r * 0.5; X.moveTo(x + dx * r + Math.cos(a) * d + 0.3 * r, y + dy * r + Math.sin(a) * d); X.arc(x + dx * r + Math.cos(a) * d, y + dy * r + Math.sin(a) * d, 0.3 * r, 0, TAU); } X.fill(); }
  }
}
// The unevenness of real stone, plaster, wood and metal, laid over a picture that is kept (only where something is painted):
// soft stains, a fine grain, and a little more light from the left and above. c: its painter, w, h: its size in its own pixels, res: pixels for one unit.
import { onForget } from './fresh.js';
let grain = null; onForget(() => { grain = null; });
export function worn(c, w, h, res, k) {
  if (!grain) {
    const N = 192, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), im = g.createImageData(N, N), d = im.data, rnd = new Float32Array(N * N); let s = 7; for (let i = 0; i < N * N; i++) { s = (s * 16807) % 2147483647; rnd[i] = s / 2147483647; }
    const at = (x, y, n) => { const q = N / n, fx = x / q, fy = y / q, ix = fx | 0, iy = fy | 0; let u = fx - ix, v = fy - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const r = (a, b) => rnd[((b % n) * 37 + (a % n)) % (N * N)]; return lerp(lerp(r(ix, iy), r(ix + 1, iy), u), lerp(r(ix, iy + 1), r(ix + 1, iy + 1), u), v); };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, v = (at(x, y, 6) - 0.5) * 0.5 + (at(x, y, 24) - 0.5) * 0.36 + (rnd[i] - 0.5) * 0.3; d[i * 4] = v > 0 ? 255 : 38; d[i * 4 + 1] = v > 0 ? 246 : 28; d[i * 4 + 2] = v > 0 ? 226 : 24; d[i * 4 + 3] = Math.min(255, Math.abs(v) * 110); }
    g.putImageData(im, 0, 0); grain = cv;
  }
  c.save(); c.globalCompositeOperation = 'source-atop'; const q = Math.max(0.5, res * 0.55);
  c.setTransform(q, 0, 0, q, 0, 0); c.globalAlpha = k == null ? 1 : k; c.fillStyle = c.createPattern(grain, 'repeat'); c.fillRect(0, 0, w / q, h / q); c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, w, h * 0.5); g.addColorStop(0, 'rgba(255,244,214,.1)'); g.addColorStop(0.4, 'rgba(255,244,214,0)'); g.addColorStop(0.6, 'rgba(40,34,52,0)'); g.addColorStop(1, 'rgba(40,34,52,.17)'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.restore();
}
// One rose, seen from the front and a little from above: rings of petals, each curling over the next, round a deep heart.
export function rose(X, x, y, r, pal, open, rot) {
  const o = clamp(open), P = pal;
  const ring = (n, dist, rad, a0, deep, body, rim, sq) => {
    const list = []; for (let i = 0; i < n; i++) { const a = a0 + i * TAU / n; list.push([a, Math.sin(a)]); } list.sort((p, q) => p[1] - q[1]);
    for (const [a] of list) {
      const px = x + Math.cos(a) * dist * r, py = y + Math.sin(a) * dist * r * 0.9, R = rad * r, lit = -(Math.cos(a) * 0.5547 + Math.sin(a) * 0.8321), g = X.createRadialGradient(x, y, r * 0.05, px, py, R * 1.12);
      g.addColorStop(0, css(deep)); g.addColorStop(0.45, css(mix(deep, body, 0.75))); g.addColorStop(0.82, css(more(body, 1 + 0.1 * lit))); g.addColorStop(1, css(more(rim, 1 + 0.08 * lit)));
      X.save(); X.translate(px, py); X.rotate(a); X.scale(sq, 1); X.beginPath(); X.ellipse(0, 0, R * 0.92, R * 1.06, 0, 0, TAU); X.restore(); X.fillStyle = g; X.fill();
      X.strokeStyle = css(mix(P[0], [40, 6, 20], 0.35), 0.42); X.lineWidth = Math.max(0.16, r * 0.028); X.stroke();
      X.strokeStyle = css(P[4], 0.5 + 0.35 * lit); X.lineWidth = Math.max(0.18, r * 0.045); X.beginPath(); X.ellipse(px, py, R * 0.86 * sq, R * 0.98, a, -0.95, 0.95); X.stroke();      // the turned-over edge
    }
  };
  ring(6, 0.08 + 0.5 * o, 0.5, rot, mix(P[0], [40, 6, 20], 0.2), P[1], P[3], 1); ring(5, 0.06 + 0.36 * o, 0.46, rot + 0.55, P[0], P[2], P[3], 0.95);
  ring(5, 0.04 + 0.23 * o, 0.38, rot + 0.2, P[0], P[2], mix(P[3], P[4], 0.4), 0.9); ring(4, 0.02 + 0.12 * o, 0.28, rot + 0.8, mix(P[0], [40, 6, 20], 0.15), P[1], P[3], 0.85); ring(3, 0.06, 0.15, rot + 0.1, mix(P[0], [40, 6, 20], 0.4), P[1], P[2], 0.8);
}