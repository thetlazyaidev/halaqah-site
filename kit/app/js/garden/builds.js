// The small pot of flowers that each homework brings when every building is finished (drawPot). The buildings themselves are in solids.js.
import { TAU, clamp, smooth, back, rng, num, mix, css, dot, oval, lens, ball, groundShadow, paintRose, ROSES, ROSE_LOOK, isFine } from './plants.js';
import * as Fine from './fine.js';
import { NO, P2, seg, flick, quad, lg, star8, inStar, WARM, CORE, W, RF, DR, HLook, inLook, lampOf, lookOk, lookKey, kept, AMAX, archOf, archLine, archDoor, inArch, voussoirs, coursing, paintStone, lattice, roofGeo, paintRoof, glassOf, hangLamp } from './build.js';
export { drawBuild } from './solids.js';

const LEAFY = ['#1f5a36', '#33793f', '#6aae55'];
function leaves(ctx, list, k) { for (let tone = 0; tone < 3; tone++) { ctx.fillStyle = LEAFY[tone]; ctx.beginPath(); for (const l of list) if (l[6] === tone) { const g = l.length > 7 && k < 1 ? smooth((k * 1.3 - l[7]) / 0.3) : k < 1 ? k : 1; if (g > 0.03) lens(ctx, l[0], l[1], l[2], l[3], l[4] * g, l[5] * g); } ctx.fill(); } }
const roseCols = () => { const L = HLook(), c = L && ROSE_LOOK[L.rose]; return c ? [c[0], c[1]] : [ROSES[1], ROSES[0]]; };
// a tub with a small round tree or flowers, its foot at (x, y)
// the same pot painted leaf by leaf, for a picture that is kept (fine.js)
function fineTub(ctx, R, kind, seed) {
  const G = [[18, 56, 40], [38, 98, 54], [70, 142, 66], [134, 190, 96]];
  if (kind === 'orange') {
    ctx.fillStyle = '#5d4028'; ctx.fillRect(-1.15, -24, 2.3, 13); ctx.strokeStyle = 'rgba(196,158,116,.6)'; ctx.lineWidth = 0.35; ctx.beginPath(); for (const o of [-0.7, -0.35]) { ctx.moveTo(o, -23); ctx.lineTo(o + 0.1, -12); } ctx.stroke();
    ctx.fillStyle = 'rgb(16,50,36)'; ctx.beginPath(); ctx.arc(0, -31, 9.8, 0, TAU); ctx.fill();
    const L = []; for (let i = 0; i < 250; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 10.8; L.push([Math.cos(a) * d, Math.sin(a) * d, a, R(), R(), i / 250]); }
    L.forEach(([px, py, a, h, h2, k], i) => { if (i === 170) for (let j = 0; j < 8; j++) { const b = j * 2.4 + seed, d = 2.5 + (j % 4) * 2; Fine.under(ctx, Math.cos(b) * d + 0.5, -31 + Math.sin(b) * d + 0.9, 2.6, 0.4); Fine.ball(ctx, Math.cos(b) * d, -31 + Math.sin(b) * d, 1.95, [244, 148, 44]); } const t = 0.14 + 0.34 * k - (px * 0.55 + py * 0.83) / 10.8 * 0.3 + (h - 0.5) * 0.3 + 0.12; Fine.leaf(ctx, px, -31 + py, Math.cos(a + (h - 0.5) * 1.6), Math.sin(a + (h - 0.5) * 1.6) + 0.15, 3.1 + h2 * 1.4, 1.05, Fine.own(Fine.tone(G, t), h2), (h2 - 0.5) * 0.4, 0.3); });
  } else if (kind === 'laven' || kind === 'daisy') {
    const lav = kind === 'laven', tips = [];
    for (let i = 0; i < (lav ? 84 : 70); i++) { const a = -Math.PI / 2 + (R() - 0.5) * (lav ? 1.25 : 2.1), d = (lav ? 11 : 6) + 9 * R(), x0 = (R() - 0.5) * 8, tx = x0 + Math.cos(a) * d, ty = -12 + Math.sin(a) * d, h = R(); Fine.leaf(ctx, x0, -11.6, Math.cos(a), Math.sin(a), d * (i % 2 ? 1 : 0.7), lav ? 0.4 : 0.6, Fine.own(Fine.tone(lav ? [[52, 84, 66], [104, 138, 102], [156, 182, 136]] : G, 0.2 + 0.7 * h), R()), (R() - 0.5) * 0.35, 0); if (i % 2) tips.push([x0 + Math.cos(a) * d, ty, a, i, tx]); }
    if (lav) for (const [x1, y1, a, i] of tips) for (let q = 7; q >= 0; q--) for (const sd of [-1, 1]) { const h = R(), bx = x1 - Math.cos(a) * q * 0.85, by = y1 - Math.sin(a) * q * 0.85; Fine.petal(ctx, bx, by, a + sd * 0.75, 1.15, 0.5, [104, 84, 176], mix([142, 122, 208], [206, 192, 244], h * (sd < 0 ? 1 : 0.5)), 1, false); }
    else for (const [x1, y1, , i] of tips.filter((t, j) => j % 2 === 0)) { Fine.under(ctx, x1 + 0.4, y1 + 0.9, 2.8, 0.26); Fine.bloom(ctx, 'daisy', x1, y1, 0.5, [255, 253, 246], [242, 194, 62], i, R); }
  } else {
    for (let i = 0; i < 90; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.9, h = R(); Fine.leaf(ctx, (R() - 0.5) * 9, -11.2 - R() * 6, Math.cos(a), Math.sin(a), 4 + R() * 4, 1.5, Fine.own(Fine.tone(G, 0.1 + 0.55 * h + 0.25 * i / 90), R()), (R() - 0.5) * 0.4, 0.34); }
    const c = roseCols(); for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.1 + 0.8 * i / 8); paintRose(ctx, Math.cos(a) * (6.2 + (i % 2) * 2.2), -14 + Math.sin(a) * (5 + (i % 3) * 2.6), 2.8, c[i % 3 ? 0 : 1], 0.92, i); }
  }
  // the pot: fired clay, round, a little uneven, with the lime that comes through it and the shade under its rim
  const clay = [[92, 40, 24], [160, 80, 48], [202, 118, 76], [232, 168, 124]], round = (x0, y0, x1, y1, w0, w1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); for (let i = 0; i <= 8; i++) { const f = i / 8 * 2 - 1, l = 0.72 - 0.5 * Math.pow(Math.abs(f + 0.38) / 1.38, 1.5); g.addColorStop(i / 8, css(Fine.tone(clay, l))); } g.addColorStop(1, css([128, 70, 48])); ctx.fillStyle = g; ctx.beginPath(); quad(ctx, x0, y0, x1, y0, w1, y1, w0, y1); ctx.fill(); };
  round(-6, -11, 6, 0.6, -4.5, 4.5); ctx.save(); ctx.beginPath(); quad(ctx, -6, -11, 6, -11, 4.5, 0.6, -4.5, 0.6); ctx.clip();
  const g = ctx.createLinearGradient(0, -11, 0, -7.6); g.addColorStop(0, 'rgba(60,20,10,.55)'); g.addColorStop(1, 'rgba(60,20,10,0)'); ctx.fillStyle = g; ctx.fillRect(-7, -11, 14, 4); const g2 = ctx.createLinearGradient(0, -3, 0, 0.6); g2.addColorStop(0, 'rgba(50,40,20,0)'); g2.addColorStop(1, 'rgba(50,44,20,.4)'); ctx.fillStyle = g2; ctx.fillRect(-7, -3, 14, 4);
  for (let i = 0; i < 60; i++) { const px = (R() - 0.5) * 11, py = -11 + R() * 11.4, r0 = 0.15 + R() * 0.7; ctx.fillStyle = i % 3 ? 'rgba(245,226,204,' + (0.06 + 0.12 * R()).toFixed(2) + ')' : 'rgba(80,30,16,.16)'; ctx.beginPath(); ctx.ellipse(px, py, r0 * 1.6, r0 * 0.6, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(90,36,20,.18)'; ctx.lineWidth = 0.22; ctx.beginPath(); for (let i = 0; i < 6; i++) { const y = -8.6 + i * 1.6; ctx.moveTo(-6, y); ctx.quadraticCurveTo(0, y + 0.7, 6, y); } ctx.stroke(); ctx.restore();
  round(-7, -13.4, 7, -10.5, -6.8, 6.8); ctx.strokeStyle = 'rgba(255,232,204,.7)'; ctx.lineWidth = 0.35; ctx.beginPath(); ctx.moveTo(-6.8, -13.2); ctx.lineTo(3.5, -13.2); ctx.stroke(); ctx.strokeStyle = 'rgba(70,24,12,.5)'; ctx.lineWidth = 0.3; ctx.beginPath(); ctx.moveTo(-6.8, -10.5); ctx.lineTo(6.8, -10.5); ctx.stroke();
}
function tub(ctx, x, y, s, kind, seed) {
  const R = rng(700 + (seed | 0) * 31); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(60,42,22,.2)'; ctx.beginPath(); ctx.ellipse(3, 0.4, 10, 1.9, 0, 0, TAU); ctx.fill();
  if (isFine()) { fineTub(ctx, R, kind, seed); ctx.restore(); return; }
  if (kind === 'orange') {
    ctx.fillStyle = '#6d4a2e'; ctx.fillRect(-1.1, -24, 2.2, 13); ctx.fillStyle = '#245c3a'; ctx.beginPath(); ctx.arc(0, -31, 11, 0, TAU); ctx.fill(); ctx.fillStyle = '#2f7444'; ctx.beginPath(); ctx.arc(-1.4, -32, 9.4, 0, TAU); ctx.fill();
    for (let tone = 0; tone < 5; tone++) { ctx.fillStyle = ['#153d2a', '#22603a', '#3a8246', '#5fa553', '#9cc870'][tone]; ctx.beginPath(); for (let i = 0; i < 64; i++) { const a = R() * TAU, d = Math.sqrt(R()) * 10, px = Math.cos(a) * d, py = -31 + Math.sin(a) * d, t = 2 - (px * 0.55 + (py + 31) * 0.83) / 10 * 2.2 + (R() - 0.5) * 1.8; if (Math.abs(t - tone) < 0.62) lens(ctx, px, py, Math.cos(a + 0.6), Math.sin(a + 0.6), 3.4, 1.1); } ctx.fill(); }
    for (let i = 0; i < 6; i++) ball(ctx, Math.cos(i * 1.07 + seed) * (3.4 + (i % 3) * 2.2), -31 + Math.sin(i * 1.07 + seed) * (3.2 + (i % 3) * 2), 1.8, '#f59a3c', '#c8661f', 'rgba(255,240,200,.8)');
  } else if (kind === 'laven' || kind === 'daisy') {                       // lavender, or a loose bunch of daisies
    const lav = kind === 'laven', tips = []; ctx.lineWidth = 0.6;
    for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (R() - 0.5) * (lav ? 1.2 : 1.9), d = (lav ? 12 : 7) + 8 * R(), x0 = (R() - 0.5) * 7, tx = x0 + Math.cos(a) * d, ty = -12 + Math.sin(a) * d; ctx.strokeStyle = ['#4b7a4e', '#6f9a62', '#8fb078'][i % 3]; ctx.beginPath(); ctx.moveTo(x0, -12); ctx.quadraticCurveTo(x0 + Math.cos(a) * d * 0.3, -12 + Math.sin(a) * d * 0.7, tx, ty); ctx.stroke(); if (i % (lav ? 4 : 3)) tips.push([tx, ty, a, i]); }
    for (const [x1, y1, a, i] of tips) {
      if (lav) for (let q = 0; q < 5; q++) { ctx.fillStyle = (i + q) % 2 ? '#8f7bd0' : '#b3a2e6'; ctx.beginPath(); ctx.ellipse(x1 - Math.cos(a) * q * 1.2 + (q % 2 ? 0.5 : -0.5), y1 - Math.sin(a) * q * 1.2, 0.95, 0.8, 0, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = '#fffdf4'; for (let q = 0; q < 6; q++) { const b = q / 6 * TAU; ctx.beginPath(); ctx.ellipse(x1 + Math.cos(b) * 1.3, y1 + Math.sin(b) * 1.1, 1.1, 0.65, b, 0, TAU); ctx.fill(); } ctx.fillStyle = '#f2c23e'; ctx.beginPath(); ctx.arc(x1, y1, 0.8, 0, TAU); ctx.fill(); }
    }
  } else {
    const l = []; for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.5; l.push([(R() - 0.5) * 8, -11.5 - R() * 3, Math.cos(a), Math.sin(a), 6 + R() * 5, 2, i % 3]); } leaves(ctx, l, 1);
    const c = roseCols(); for (let i = 0; i < 7; i++) { const a = -Math.PI * (0.12 + 0.76 * i / 6); paintRose(ctx, Math.cos(a) * (6.4 + (i % 2) * 2), -14 + Math.sin(a) * (6 + (i % 2) * 2.6), 2.9, c[i % 3 ? 0 : 1], 0.92, i); }
  }
  ctx.fillStyle = '#bb653d'; ctx.beginPath(); quad(ctx, -6, -11, 6, -11, 4.5, 0.6, -4.5, 0.6); ctx.fill(); ctx.fillStyle = 'rgba(96,40,20,.3)'; ctx.beginPath(); quad(ctx, 1.5, -11, 6, -11, 4.5, 0.6, 1.8, 0.6); ctx.fill();
  ctx.fillStyle = '#d58255'; ctx.fillRect(-7, -13.4, 14, 2.9); ctx.fillStyle = 'rgba(255,226,190,.55)'; ctx.fillRect(-7, -13.4, 5.6, 0.9);
  ctx.restore();
}

// ---------- the garden pavilion ----------
// ---------- a small pot of flowers, one for each homework after everything is built ----------
export function drawPot(ctx, o) {
  o = o || {}; const r = clamp(num(o.reveal, 1)); if (r <= 0) return { h: 0 };
  const k = r < 1 ? back(r) : 1, seed = num(o.seed, 0) | 0, look = lookOk(o);
  ctx.save(); ctx.scale(k, k); inLook(look, () => tub(ctx, 0, 0, [1.5, 1.45, 1.3, 1.2, 1.4, 1.15][seed % 6], ['rose', 'orange', 'laven', 'daisy', 'laven', 'rose'][seed % 6], seed % 6)); ctx.restore();
  return { h: 60 };
}
