// What grows and lies about in the garden by itself: bushes, hedges, grasses, reeds, ferns, lavender, rocks, beehives. Every
// land has its own (LAND_WILD); back.js plants the far end of the garden with the same things, so that front and back are of one
// piece. Painted once, finely, by the helper beside the page (sprite.js). Foot at (0, 0), y upwards is negative, light from the upper left.
import { TAU, clamp, lerp, mix, css } from './sky.js';
import { rng } from './clouds.js';
import * as Fine from './fine.js';
import { bareIn } from './season.js';

// greens from deep shade to full light
export const GREEN = {
  box: [[24, 62, 36], [52, 112, 54], [94, 156, 74], [164, 206, 108]],
  laurel: [[22, 58, 38], [44, 100, 56], [80, 144, 78], [150, 194, 116]],
  olive: [[46, 62, 48], [90, 110, 84], [136, 154, 116], [194, 208, 166]],
  lime: [[42, 72, 28], [88, 130, 48], [142, 180, 74], [206, 224, 124]],
  sea: [[36, 70, 56], [72, 118, 92], [118, 162, 126], [182, 212, 176]],
  wood: [[18, 52, 34], [40, 90, 48], [74, 130, 62], [136, 178, 92]],
};

// One round head of leaves. o = { size: a leaf's length, dens, low: how much darker its foot is, lift: lighter or darker as a whole, long: narrow leaves }
export function clump(c, R, x, y, rx, ry, ramp, o) {
  o = o || {}; const size = o.size || 5, lift = o.lift || 0, n = Math.round(rx * ry * 3.1 / (size * size * 0.34) * (o.dens || 1));
  const g = c.createRadialGradient(x - rx * 0.3, y - ry * 0.4, rx * 0.1, x, y, Math.max(rx, ry) * 1.02); g.addColorStop(0, css(Fine.tone(ramp, 0.42 + lift))); g.addColorStop(0.6, css(Fine.tone(ramp, 0.2 + lift))); g.addColorStop(1, css(ramp[0]));
  c.fillStyle = g; c.beginPath(); c.ellipse(x, y, rx * 0.9, ry * 0.9, 0, 0, TAU); c.fill();
  const list = [];
  for (let i = 0; i < n; i++) { const a = R() * TAU, q = Math.sqrt(R()), ux = Math.cos(a) * q, uy = Math.sin(a) * q, t = 0.43 - 0.36 * (ux * 0.55 + uy * 0.83) + (R() - 0.5) * 0.42 + lift; list.push([t, x + ux * rx, y + uy * ry, a + (R() - 0.5) * 1.8, R(), R()]); }
  list.sort((p, q) => p[0] - q[0]);
  for (const [t, px, py, a, q1, q2] of list) { const len = size * (0.7 + 0.6 * q1); Fine.leaf(c, px, py, Math.cos(a), Math.sin(a), len, len * (o.long ? 0.16 : 0.34), Fine.own(Fine.tone(ramp, t), q2), (q1 - 0.5) * 0.5, 0); }
}
// A free-standing bush of several heads, w wide and h high. flower = [colour, how many, size, 'rose' or nothing]
export function bush(c, R, x, y, w, h, ramp, o) {
  o = o || {};
  // its tufts are spread over the whole width, so that no side of it stays bare
  const heads = []; for (let i = 0, n = Math.max(7, Math.round(w * h / 170)); i < n; i++) { const f = (i + R()) / n * 2 - 1, v = R(), top = Math.sqrt(Math.max(0, 1 - f * f * 0.85)); heads.push([x + f * w * 0.4, y - h * (0.16 + 0.68 * v * top), w * (0.16 + 0.08 * R())]); }
  heads.sort((p, q) => p[1] - q[1]);
  c.fillStyle = css(ramp[0]); c.beginPath(); c.ellipse(x, y - h * 0.36, w * 0.4, h * 0.38, 0, 0, TAU); c.fill();
  for (const [hx, hy, r] of heads) clump(c, R, hx, hy, r, Math.min(r, h * 0.34), ramp, Object.assign({ lift: 0.16 * (y - hy) / h - 0.1 }, o));
  if (o.flower) blossoms(c, R, o.flower, () => { const [hx, hy, r] = heads[(R() * heads.length) | 0], a = R() * TAU, q = Math.sqrt(R()) * 0.85; return [hx + Math.cos(a) * q * r, hy + Math.sin(a) * q * Math.min(r, h * 0.34)]; });
}
// In winter nothing here is in flower: rose hips, a few berries, dry brown heads on their stalks (asleep: while such a picture is painted).
let asleep = false; export const sleeping = on => { asleep = !!on; };
const DRY = [[122, 92, 62], [150, 118, 78], [104, 80, 60], [172, 146, 104]];
const husk = (c, R, x, y, s) => { const col = DRY[(R() * 4) | 0]; c.fillStyle = css(mix(col, [50, 34, 26], 0.45)); c.beginPath(); c.ellipse(x + s * 0.12, y + s * 0.14, s * 0.62, s * 0.56, 0, 0, TAU); c.fill(); c.fillStyle = css(col); c.beginPath(); c.ellipse(x - s * 0.08, y - s * 0.1, s * 0.5, s * 0.44, 0, 0, TAU); c.fill(); };
export function blossoms(c, R, [cols, n, size, kind], at) {
  const L = Array.isArray(cols[0]) ? cols : [cols];
  for (let i = 0; i < n; i++) {
    const [x, y] = at(), col = L[(R() * L.length) | 0], s = size * (0.75 + 0.5 * R()); if (x == null) continue;
    if (asleep) { if (kind === 'rose') { c.fillStyle = 'rgb(122,30,26)'; c.beginPath(); c.ellipse(x, y, 1.25, 1.5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgb(206,70,48)'; c.beginPath(); c.ellipse(x - 0.3, y - 0.35, 0.8, 0.95, 0, 0, TAU); c.fill(); } else if (R() < 0.4) husk(c, R, x, y, s * 0.6); continue; }
    if (kind === 'rose') { Fine.rose(c, x, y, s, [mix(col, [70, 8, 30], 0.6), mix(col, [90, 10, 40], 0.28), col, mix(col, [255, 240, 236], 0.35), mix(col, [255, 250, 244], 0.65)], 0.8, R() * 6); continue; }
    const a0 = R() * 6; for (let k = 0; k < 5; k++) Fine.petal(c, x, y, a0 + k * TAU / 5, s, s * 0.5, mix(col, [110, 60, 70], 0.25), mix(col, [255, 255, 255], 0.25), 0.8, false);
    c.fillStyle = 'rgb(246,210,96)'; c.beginPath(); c.arc(x, y, s * 0.22, 0, TAU); c.fill();
  }
}
// Grass that stands: n blades within w, up to h high; plume = the colour of its feathery heads
export function grass(c, R, x, y, w, h, n, dark, light, plume) {
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const f = (R() + R()) - 1, q = i / n, bx = x + f * w * 0.35, hh = h * (0.45 + 0.55 * R()) * (1 - 0.3 * Math.abs(f)), lean = f * w * 0.75 + (R() - 0.5) * w * 0.25, wd = 0.5 + 0.5 * R(), t = clamp(q * 0.7 + R() * 0.35);
    const g = c.createLinearGradient(0, y, 0, y - hh); g.addColorStop(0, css(mix(dark, [20, 40, 24], 0.35))); g.addColorStop(0.5, css(mix(dark, light, t * 0.75))); g.addColorStop(1, css(mix(dark, light, 0.25 + 0.75 * t)));
    c.fillStyle = g; c.beginPath(); c.moveTo(bx - wd, y); c.quadraticCurveTo(bx - wd * 0.6 + lean * 0.2, y - hh * 0.7, bx + lean, y - hh * (1 - 0.25 * Math.abs(f))); c.quadraticCurveTo(bx + wd + lean * 0.26, y - hh * 0.62, bx + wd, y); c.fill();
    if (plume && i % 4 === 0) { const px = bx + lean * 0.5, py = y - hh * 1.12; c.strokeStyle = css(mix(dark, light, 0.5)); c.lineWidth = 0.5; c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx + lean * 0.1, y - hh * 0.7, px, py); c.stroke(); for (let k = 0; k < 12; k++) { const u = k / 12, s = 2.2 * Math.sin(Math.PI * (0.15 + 0.8 * u)); c.strokeStyle = css(mix(plume, [255, 250, 230], R() * 0.6), 0.85); c.lineWidth = 0.6; c.beginPath(); c.moveTo(px + lean * 0.06 * u, py + h * 0.24 * u); c.lineTo(px + lean * 0.06 * u + (R() - 0.5) * 2.4 * s, py + h * 0.24 * u - s); c.stroke(); } }
  }
}
// Reeds with their brown heads, and the blades of a water plant
export function reeds(c, R, x, y, w, h, n) {
  grass(c, R, x, y, w, h, Math.round(n * 2.4), [52, 100, 58], [168, 198, 104]);
  for (let i = 0; i < n / 3; i++) { const bx = x + (R() - 0.5) * w * 0.7, hh = h * (0.8 + 0.4 * R()), tx = bx + (R() - 0.5) * 8; Fine.stem(c, bx, y, bx, y - hh * 0.6, tx, y - hh, 0.9, [104, 132, 66]); const g = c.createLinearGradient(tx - 1.6, 0, tx + 1.6, 0); g.addColorStop(0, 'rgb(158,108,66)'); g.addColorStop(1, 'rgb(86,52,34)'); c.fillStyle = g; c.beginPath(); c.ellipse(tx, y - hh - 1, 1.5, 6, 0, 0, TAU); c.fill(); }
}
export function iris(c, R, x, y, w, h, n, cols) {
  if (asleep) { grass(c, R, x, y, w * 1.2, h * 0.5, n * 4, [96, 92, 52], [190, 176, 120]); for (let i = 0; i < n; i++) { const bx = x + (R() - 0.5) * w * 0.8, hh = h * (0.6 + 0.4 * R()), tx = bx + (R() - 0.5) * 8; Fine.stem(c, bx, y, bx, y - hh * 0.6, tx, y - hh, 0.8, [128, 106, 70]); husk(c, R, tx, y - hh, 2.6); } return; }
  grass(c, R, x, y, w, h * 0.8, n * 5, [44, 100, 70], [140, 184, 110]);
  for (let i = 0; i < n; i++) {
    const bx = x + (R() - 0.5) * w * 0.8, hh = h * (0.75 + 0.35 * R()), tx = bx + (R() - 0.5) * 6, ty = y - hh, col = cols[(R() * cols.length) | 0], pale = mix(col, [255, 255, 255], 0.45);
    Fine.stem(c, bx, y, bx, y - hh * 0.6, tx, ty, 0.9, [84, 136, 80]);
    for (const a of [-2.3, -0.84, -1.57]) Fine.petal(c, tx, ty, a, 5, 2.3, col, pale, 1, false); for (const a of [2.5, 0.64, 1.57]) { Fine.petal(c, tx, ty, a, 4.8, 2.5, mix(col, [60, 30, 120], 0.3), col, 1, false); } c.fillStyle = 'rgb(246,206,86)'; c.beginPath(); c.ellipse(tx, ty + 1.2, 0.7, 1.6, 0, 0, TAU); c.fill();
  }
}
export function fern(c, R, x, y, w, h) {
  const n = 9; for (let i = 0; i < n; i++) {
    const f = (i / (n - 1) - 0.5) * 2 * (i % 2 ? 1 : 0.8), len = h * (0.85 + 0.3 * R()), a = f * 1.05, t0 = 0.3 + 0.4 * R() - 0.15 * f; let px = x, py = y, ang = -Math.PI / 2 + a * 0.5;
    const m = 15; for (let k = 0; k < m; k++) { const u = k / m; ang += a * 0.085; const nx = px + Math.cos(ang) * len / m, ny = py + Math.sin(ang) * len / m, L = w * 0.17 * Math.sin(Math.PI * (0.12 + 0.86 * (1 - u * 0.92))) * (u < 0.1 ? 0.4 : 1); c.strokeStyle = 'rgb(96,120,58)'; c.lineWidth = 0.7 * (1 - u) + 0.2; c.beginPath(); c.moveTo(px, py); c.lineTo(nx, ny); c.stroke(); for (const d of [-1, 1]) { const b = ang + d * 1.05; Fine.leaf(c, nx, ny, Math.cos(b), Math.sin(b), L, L * 0.2, Fine.own(Fine.tone(GREEN.lime, clamp(t0 + 0.16 * (d < 0 ? 1 : -0.6) + 0.1 * u)), R()), d * 0.12, 0); } px = nx; py = ny; }
  }
}
export function lavender(c, R, x, y, w, h, n) {
  for (let i = 0; i < n * 1.6; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2, L = h * (0.25 + 0.25 * R()); Fine.leaf(c, x + (R() - 0.5) * w * 0.5, y, Math.cos(a), Math.sin(a), L, L * 0.09, Fine.own(Fine.tone(GREEN.olive, 0.2 + 0.6 * R()), R()), (R() - 0.5) * 0.3, 0); }
  const list = []; for (let i = 0; i < n; i++) list.push([(R() + R() - 1), R()]); list.sort((p, q) => p[1] - q[1]);
  for (const [f, q] of list) { const hh = h * (0.62 + 0.38 * (1 - q) + 0.1 * R()) * (1 - 0.28 * f * f), bx = x + f * w * 0.28, tx = x + f * w * 0.52, ty = y - hh; c.strokeStyle = css(Fine.tone(GREEN.olive, 0.3 + 0.4 * R())); c.lineWidth = 0.5; c.beginPath(); c.moveTo(bx, y); c.quadraticCurveTo(bx, y - hh * 0.6, tx, ty); c.stroke(); const col = asleep ? mix([104, 90, 82], [164, 148, 130], clamp(0.25 + 0.5 * R() - 0.3 * f)) : mix([112, 94, 162], [186, 168, 220], clamp(0.25 + 0.5 * R() - 0.3 * f)); for (let k = 0; k < 6; k++) for (const d of [-1, 1]) { c.fillStyle = css(mix(col, asleep ? (d < 0 ? [222, 206, 178] : [74, 58, 50]) : d < 0 ? [226, 212, 250] : [70, 48, 130], 0.28)); c.beginPath(); c.ellipse(tx + d * 0.7, ty + k * 1.25, 0.95, 0.75, d * 0.5, 0, TAU); c.fill(); } }
}
// A boulder: its faces towards the light and away from it, cracks, lichen, moss where the rain stays
const ROCK = [[92, 86, 78], [140, 132, 118], [186, 178, 160], [226, 219, 200]];
export function rock(c, R, x, y, w, h, o) {
  o = o || {}; const ramp = o.ramp || ROCK, m = 11, P = []; for (let i = 0; i < m; i++) { const a = Math.PI + i / (m - 1) * Math.PI, q = 0.86 + 0.22 * R(); P.push([x + Math.cos(a) * w / 2 * q, y + Math.sin(a) * h * q]); }
  c.fillStyle = 'rgba(24,40,24,0.34)'; c.beginPath(); c.ellipse(x + w * 0.07, y + 0.6, w * 0.56, Math.max(1.4, h * 0.14), 0, 0, TAU); c.fill();
  const path = () => { c.beginPath(); c.moveTo(P[0][0], y + h * 0.06); for (const p of P) c.lineTo(p[0], p[1]); c.lineTo(P[m - 1][0], y + h * 0.06); c.quadraticCurveTo(x, y + h * 0.14, P[0][0], y + h * 0.06); c.closePath(); };
  c.save(); path(); const g = c.createLinearGradient(x - w * 0.4, y - h, x + w * 0.4, y); g.addColorStop(0, css(ramp[3])); g.addColorStop(0.4, css(ramp[2])); g.addColorStop(0.8, css(ramp[1])); g.addColorStop(1, css(ramp[0])); c.fillStyle = g; c.fill(); c.clip();
  const ix = x + (R() - 0.3) * w * 0.2, iy = y - h * (0.5 + 0.2 * R()); for (let i = 0; i + 1 < m; i++) { const nx = (P[i][0] + P[i + 1][0]) / 2 - x, ny = (P[i][1] + P[i + 1][1]) / 2 - (y - h * 0.4), lit = -(nx * 0.55 + ny * 0.83) / Math.hypot(nx, ny) + (R() - 0.5) * 0.5; c.fillStyle = lit > 0 ? `rgba(255,250,232,${0.3 * lit})` : `rgba(48,44,52,${-0.36 * lit})`; c.beginPath(); c.moveTo(ix, iy); c.lineTo(P[i][0], P[i][1]); c.lineTo(P[i + 1][0], P[i + 1][1]); c.closePath(); c.fill(); }
  for (let i = 0, n = Math.min(90, w * h / 5); i < n; i++) { const px = x + (R() - 0.5) * w, py = y - R() * h, s = 0.4 + R() * 1.3; c.fillStyle = R() < 0.5 ? 'rgba(255,252,238,0.26)' : 'rgba(62,56,52,0.22)'; c.beginPath(); c.ellipse(px, py, s, s * 0.6, R() * 3, 0, TAU); c.fill(); }
  for (let i = 0; i < 3; i++) { let px = x + (R() - 0.5) * w * 0.8, py = y - h * (0.5 + 0.5 * R()); c.strokeStyle = 'rgba(58,50,48,0.5)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (R() - 0.5) * w * 0.14; py += h * 0.16; c.lineTo(px, py); } c.stroke(); }
  if (o.moss !== 0) for (let i = 0, n = w * (o.moss || 1) * 1.6; i < n; i++) { const p = P[2 + ((R() * (m - 4)) | 0)], px = p[0] + (R() - 0.5) * w * 0.14, py = p[1] + R() * R() * h * 0.36; c.fillStyle = css(mix([62, 98, 44], [150, 176, 84], R()), 0.75); c.beginPath(); c.ellipse(px, py, 0.9 + R(), 0.6 + 0.5 * R(), 0, 0, TAU); c.fill(); }
  c.restore();
}
export function daisies(c, R, x, y, w, h, n, kinds) {
  grass(c, R, x, y, w, h * 0.55, n * 4, [48, 104, 52], [150, 190, 98]);
  for (let i = 0; i < n; i++) { const [kind, c1, c2, s] = kinds[(R() * kinds.length) | 0], bx = x + (R() - 0.5) * w, hh = h * (0.6 + 0.5 * R()), tx = bx + (R() - 0.5) * 6; Fine.stem(c, bx, y, bx, y - hh * 0.6, tx, y - hh, 0.7, asleep ? [132, 108, 72] : [86, 138, 70]); if (asleep) husk(c, R, tx, y - hh, 2.4 * (s || 0.7)); else Fine.bloom(c, kind, tx, y - hh, s || 0.7, c1, c2, R() * 6, R); }
}
// a woven straw beehive on its bench
export function hive(c, R, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.fillStyle = 'rgba(24,40,24,0.3)'; c.beginPath(); c.ellipse(3, 0.5, 21, 3, 0, 0, TAU); c.fill();
  for (const d of [-13, 11]) { c.fillStyle = 'rgb(112,78,48)'; c.fillRect(d, -13, 3, 13); } const b = c.createLinearGradient(0, -17, 0, -12); b.addColorStop(0, 'rgb(190,146,96)'); b.addColorStop(1, 'rgb(122,84,52)'); c.fillStyle = b; c.fillRect(-18, -17, 36, 4.4);
  for (let i = 0; i < 9; i++) { const u = i / 9, w = 15 * Math.sqrt(1 - u * u * 0.96), yy = -19.6 - i * 3.5, g = c.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, 'rgb(236,202,128)'); g.addColorStop(0.35, 'rgb(222,178,96)'); g.addColorStop(1, 'rgb(142,98,48)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, yy, w, 2.5, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(96,62,28,0.45)'; c.lineWidth = 0.5; c.beginPath(); for (let k = -w; k < w; k += 2) { c.moveTo(k, yy - 1.6); c.lineTo(k + 1.4, yy + 1.8); } c.stroke(); }
  c.fillStyle = 'rgb(52,32,20)'; c.beginPath(); c.ellipse(0, -20, 2.8, 2.2, 0, 0, TAU); c.fill(); c.restore();
}

// What lies and grows on the lawn of each land: [which, how many]. scene.js strews them where nothing else stands.
export const LAND_WILD = {
  court: [['white', 4], ['box', 3]],
  stream: [['reeds', 5], ['iris', 6], ['rocks', 7], ['fern', 5], ['grass', 4]], lights: [['lavender', 12], ['white', 4], ['rocks', 3]], tiles: [['rosemary', 5], ['white', 4]],
  arches: [['meadow', 13], ['grass', 6], ['ruin', 4]], rosearch: [['roses', 9], ['lavender', 4]], terrace: [['thyme', 8], ['lavender', 4], ['rocks', 5], ['grass', 3]],
  fountain: [['box', 7], ['white', 4]], canopy: [['fern', 10], ['rocks', 4], ['wood', 5], ['mushroom', 4]], orchard: [['meadow', 7], ['hive', 2], ['grass', 6]],
};
// the bushes that stand where two lands meet (scene.js takes from both)
export const BESIDE = { edge: ['wood'], court: ['laurel', 'rosemary', 'box'], stream: ['wood', 'fern', 'rocks'], lights: ['lavender', 'rosemary', 'laurel'], tiles: ['laurel', 'rosemary'], arches: ['olive', 'grass', 'rocks'], rosearch: ['roses', 'laurel'], terrace: ['olive', 'thyme', 'rocks'], fountain: ['laurel', 'box'], canopy: ['wood', 'fern', 'rocks'], orchard: ['lime', 'grass', 'meadow'] };
export function drawWild(c, o) { asleep = bareIn(o.sea); try { return wildly(c, o); } finally { asleep = false; } }
function wildly(c, o) {
  const k = o.kind, R = rng(4000 + o.seed * 97 + k.length * 13 + k.charCodeAt(0));
  if (k === 'reeds') { rock(c, R, -14, 0, 12, 6); reeds(c, R, 0, 0, 30, 44, 20); }
  else if (k === 'iris') iris(c, R, 0, 0, 24, 27, 5, [[112, 92, 200], [150, 120, 220], [236, 206, 96]]);
  else if (k === 'rocks') { rock(c, R, 8, -1, 15, 10); rock(c, R, -6, 0, 22, 14); rock(c, R, 13, 1.5, 8, 5); grass(c, R, -16, 1, 12, 11, 16, [44, 100, 50], [160, 196, 100]); }
  else if (k === 'ruin') { const ramp = [[126, 98, 66], [186, 156, 112], [222, 198, 154], [246, 232, 200]]; rock(c, R, 5, -1, 17, 13, { ramp }); rock(c, R, -9, 0, 14, 8, { ramp }); daisies(c, R, 16, 1, 10, 17, 2, [['poppy', [224, 62, 46], [44, 24, 30], 0.72]]); }
  else if (k === 'fern') { rock(c, R, 9, 0, 11, 6, { moss: 2 }); fern(c, R, -2, 0, 40, 25); }
  else if (k === 'grass') grass(c, R, 0, 0, 34, 32, 60, [74, 112, 58], [206, 208, 128], [222, 204, 162]);
  else if (k === 'lavender') { const P = []; for (let i = 0; i < 7; i++) P.push([(R() + R() - 1) * 46, R() * 10 - 6, 0.45 + 0.45 * R()]); P.sort((p, q) => p[1] - q[1]); grass(c, R, 0, 1, 70, 12, 46, [44, 100, 50], [160, 196, 100]); for (const [x, y, s] of P) lavender(c, R, x, y, 34 * s, 27 * s, Math.round(26 * s)); }
  else if (k === 'white') daisies(c, R, 0, 0, 24, 20, 8, [['daisy', [255, 254, 248], [244, 200, 70], 0.72], ['star', [248, 248, 255], [226, 206, 150], 0.7]]);
  else if (k === 'meadow') daisies(c, R, 0, 0, 34, 27, 10, [['poppy', [226, 64, 48], [44, 24, 30], 0.82], ['daisy', [255, 254, 246], [244, 198, 66], 0.66], ['poppy', [238, 92, 62], [44, 24, 30], 0.7], ['star', [98, 122, 222], [230, 230, 250], 0.66]]);
  else if (k === 'rosemary') { for (const [x, y, w, h] of [[-16, -2, 26, 17], [13, -1, 30, 14], [-2, 2, 22, 10]]) bush(c, R, x, y, w, h, GREEN.sea, { size: 4.4, long: 1, flower: [[[146, 138, 222], [176, 170, 236]], 14, 1.2] }); grass(c, R, 22, 2, 18, 12, 20, [44, 100, 50], [160, 196, 100]); }
  else if (k === 'roses') { const p = [[[226, 70, 98], [244, 130, 156]], [[248, 206, 190], [255, 240, 230]], [[206, 40, 66], [236, 88, 104]]][o.seed % 3]; grass(c, R, -4, 0, 60, 13, 40, [44, 100, 50], [160, 196, 100]); for (const [x, y, w, h, n] of [[-17, -1, 28, 20, 6], [12, -2, 32, 25, 8], [-2, 3, 24, 12, 5]]) bush(c, R, x, y, w, h, GREEN.laurel, { size: 4.4, flower: [p, n, 2.9, 'rose'] }); }
  else if (k === 'box') { grass(c, R, 0, 1, 52, 9, 34, [44, 100, 50], [150, 190, 98]); clump(c, R, 11, -9, 11, 9.5, GREEN.box, { size: 3 }); clump(c, R, -10, -11, 14, 12, GREEN.box, { size: 3.2 }); clump(c, R, 24, -5, 7, 6, GREEN.box, { size: 2.8 }); daisies(c, R, 0, 3, 34, 10, 3, [['daisy', [255, 254, 248], [244, 200, 70], 0.55]]); }
  else if (k === 'thyme') { rock(c, R, -10, 0, 18, 9); bush(c, R, 5, 1, 30, 10, GREEN.olive, { size: 3, flower: [[[206, 150, 212], [232, 190, 234]], 60, 1] }); }
  else if (k === 'wood') { bush(c, R, 0, 0, 38, 24, GREEN.wood, { size: 5.4, flower: [[[236, 240, 250], [196, 206, 246]], 16, 1.7] }); }
  else if (k === 'laurel' || k === 'olive' || k === 'lime') { const [ramp, long, flower] = { laurel: [GREEN.laurel, 0, [[[250, 244, 238], [248, 214, 224]], 16, 1.8]], olive: [GREEN.olive, 1, null], lime: [GREEN.lime, 0, [[[255, 246, 248], [250, 200, 216]], 20, 2]] }[k]; grass(c, R, 0, 1, 58, 11, 36, [44, 100, 50], [160, 196, 100]); for (const [x, y, w, h] of [[-12, -1, 40, 30], [13, 0, 34, 23]]) bush(c, R, x, y, w, h, ramp, { size: 4.8, long, flower }); }
  else if (k === 'mushroom') { grass(c, R, -7, 0, 14, 9, 18, [34, 80, 46], [112, 150, 78]); for (const [x, s] of [[0, 1], [6, 0.7], [-5, 0.6]]) { c.fillStyle = 'rgb(236,224,200)'; c.fillRect(x - 1.1 * s, -7 * s, 2.2 * s, 7 * s); const g = c.createRadialGradient(x - 2 * s, -10 * s, 0.4, x, -7 * s, 6 * s); g.addColorStop(0, 'rgb(236,188,130)'); g.addColorStop(1, 'rgb(148,88,50)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, -7 * s, 5 * s, 4.4 * s, 0, Math.PI, TAU); c.ellipse(x, -7 * s, 5 * s, 1.2 * s, 0, 0, Math.PI); c.fill(); } }
  else if (k === 'hive') { hive(c, R, 0, 0, 0.95); daisies(c, R, -20, 1, 12, 15, 3, [['daisy', [255, 254, 246], [244, 198, 66], 0.6]]); }
  return { h: 40 };
}
