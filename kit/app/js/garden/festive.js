// Decorations for Ramadan and the two Eids, painted in code. The same contract as the other painters
// (GARDEN-HANDOFF.md, section 3.3): drawn in daylight colours in world units, what gives light is
// handed to o.emit(x, y, radius, [r, g, b], alpha), the same input gives the same picture (no
// Math.random), o.t seconds, o.wind 0..1, o.night 0..1, o.seed, o.reveal 0..1 (how far it has come
// into being). Geometric and floral only. The one piece with words is the banner, and it writes only
// 'Ramadan Mubarak' or 'Eid Mubarak'.
//
// drawFestive(ctx, id, o), id:
//   'lights'   a string of small lights from (0, 0) to (o.w, o.dy), sagging o.sag in the middle; o.colors 'warm' | 'many'
//   'bunting'  cloth pennants on the same kind of string; o.colors 'warm' | 'many'
//   'crescent' a gilt crescent and star hanging down from (0, 0), about 46 high
//   'fanous'   a Ramadan lantern about 70 high, its foot at (0, 0), or hanging down from (0, 0) when o.hang
//   'banner'   a cloth banner hanging from (0, 0) to (o.w, 0) (about 190 wide) with o.text; o.colors as above
//   'garland'  a swag of flowers and leaves from (0, 0) to (o.w, o.dy), sagging o.sag; o.colors as above
// Returns { h, w }: the height it hangs down (or stands up) and the width it uses.
import { worn } from './fine.js';
import { onForget } from './fresh.js';
import { TAU, clamp, smooth, back, num, mix, css, dot, lens, paintRose } from './plants.js';

const NO = () => {};
const P2 = () => new Path2D();
const seg = (r, a, b) => clamp((r - a) / (b - a));
const flick = (t, s) => 0.93 + 0.045 * Math.sin(t * 3.1 + s * 2.1) + 0.025 * Math.sin(t * 7.3 + s * 5.3);
function lg(ctx, x0, y0, x1, y1, ...stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); return g; }
function quad(p, x0, y0, x1, y1, x2, y2, x3, y3) { p.moveTo(x0, y0); p.lineTo(x1, y1); p.lineTo(x2, y2); p.lineTo(x3, y3); p.closePath(); }
// a star of n points round (x, y), radius r, its notches q deep, turned by rot, squeezed across by sx
function starN(p, x, y, n, r, q, rot, sx) {
  for (let i = 0; i < 2 * n; i++) { const a = rot + i * Math.PI / n, rr = i % 2 ? r * q : r, px = x + Math.cos(a) * rr * (sx || 1), py = y + Math.sin(a) * rr; if (i) p.lineTo(px, py); else p.moveTo(px, py); }
  p.closePath();
}
const nightOf = o => smooth((clamp(num(o.night, 0)) - 0.15) / 0.5);

// ---------- kept pictures (as in build.js): still things are painted once, at the sharpness the screen needs ----------
const KEPT = new Map();
let keptPx = 0, keptTick = 0;
onForget(() => { KEPT.clear(); keptPx = 0; });
function kept(ctx, key, x0, y0, x1, y1, paint) {
  if (typeof ctx.getTransform !== 'function' || typeof document === 'undefined') return false;
  const m = ctx.getTransform(), sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  if (!(sc > 0.02)) return false;
  const step = Math.ceil(Math.log2(sc) * 4 - 1e-4), res = Math.pow(2, step / 4), w = Math.ceil((x1 - x0) * res), h = Math.ceil((y1 - y0) * res);
  if (w * h > 3e6) return false;
  const k = key + '@' + step;
  let e = KEPT.get(k);
  if (!e) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'); if (!c) return false;
    c.setTransform(res, 0, 0, res, -x0 * res, -y0 * res); paint(c); worn(c, w, h, res);
    e = { cv, px: w * h, used: 0 }; KEPT.set(k, e); keptPx += e.px;
    if (keptPx > 6e6 || KEPT.size > 60) {
      const old = [...KEPT].sort((a, b) => a[1].used - b[1].used);
      for (const [ok, oe] of old) { if (keptPx < 3.5e6 && KEPT.size < 40) break; if (oe === e) continue; KEPT.delete(ok); keptPx -= oe.px; oe.cv.width = oe.cv.height = 0; }
    }
  }
  e.used = ++keptTick;
  ctx.drawImage(e.cv, x0, y0, w / res, h / res);
  return true;
}

// ---------- colours ----------
// 'warm' is for Ramadan: lamplight, gold, garnet, indigo, cream. 'many' is for Eid: jewel colours.
const LIGHTS = {
  warm: [[255, 186, 84], [255, 220, 146], [255, 160, 70], [255, 234, 196]],
  many: [[236, 64, 84], [52, 196, 128], [80, 140, 255], [255, 200, 60], [176, 118, 255], [255, 136, 60]],
};
const CLOTH = {
  warm: [[140, 32, 50], [212, 158, 52], [36, 54, 116], [236, 222, 192]],
  many: [[204, 44, 66], [30, 140, 102], [46, 98, 196], [240, 178, 38], [128, 76, 188], [232, 104, 56]],
};
const GILT = ['#fbe8a6', '#e8bd57', '#b98327'], BRASS_D = '#6f4a14';
const colorsOf = o => (o.colors === 'many' ? 'many' : 'warm');

// ---------- the hanging string ----------
// A bent line from (0, 0) to (w, dy) whose middle hangs sag below the straight line; the wind moves it a little.
function stringOf(o, defSag) {
  const w = Math.max(20, num(o.w, 220)), dy = num(o.dy, 0), t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0);
  const sag = Math.max(0, num(o.sag, defSag * w)) + Math.cos(t * 0.7 + sd) * wind * 2.2, cx = w / 2 + Math.sin(t * 0.9 + sd * 1.3) * wind * w * 0.03, cy = dy / 2 + 2 * sag;
  const S = { w, dy, cx, cy, sag, at: u => { const b = 2 * (1 - u) * u, c = u * u; return [b * cx + c * w, b * cy + c * dy]; } };
  let len = 0, p = [0, 0]; for (let i = 1; i <= 16; i++) { const q = S.at(i / 16); len += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
  S.len = len;
  return S;
}
function cord(ctx, S, col, wid, a) {
  ctx.strokeStyle = col; ctx.globalAlpha *= a; ctx.lineWidth = wid; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(S.cx, S.cy, S.w, S.dy); ctx.stroke();
  ctx.globalAlpha /= a;
  ctx.fillStyle = '#c99a3a'; ctx.beginPath(); dot(ctx, 0, 0, 1.1); dot(ctx, S.w, S.dy, 1.1); ctx.fill();   // the two small brass hooks it hangs from
}

// ---------- 'lights': a string of small glass lights ----------
function paintLights(ctx, o) {
  const S = stringOf(o, 0.12), t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0), rv = clamp(num(o.reveal, 1)), k = nightOf(o), emit = o.emit;
  const pal = LIGHTS[colorsOf(o)], n = Math.max(3, Math.round(S.len / 12.5));
  cord(ctx, S, '#3a3a2c', 0.75, Math.min(1, rv * 4));
  const body = pal.map(() => P2()), caps = P2(), shade = P2(), shine = P2(), cores = pal.map(() => P2());
  const live = [];
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, sc = rv < 1 ? back(seg(rv, u * 0.75, u * 0.75 + 0.25)) : 1; if (sc < 0.03) continue;
    const [x, y] = S.at(u), sw = Math.sin(t * 1.5 + i * 1.3 + sd) * wind * 0.22, c = i % pal.length;
    const bx = x + Math.sin(sw) * 4 * sc, by = y + 4.2 * sc, rx = 1.85 * sc, ry = 2.55 * sc;
    caps.rect(x - 0.95 * sc + Math.sin(sw) * 1.2, y + 0.1, 1.9 * sc, 1.7 * sc);
    body[c].moveTo(bx + rx, by); body[c].ellipse(bx, by, rx, ry, sw, 0, TAU);
    shade.moveTo(bx + rx * Math.cos(-0.2), by + ry * Math.sin(-0.2)); shade.ellipse(bx, by, rx, ry, 0, -0.2, Math.PI * 0.75); shade.closePath();
    cores[c].moveTo(bx + rx * 0.55, by + 0.2); cores[c].ellipse(bx, by + 0.2 * sc, rx * 0.55, ry * 0.6, sw, 0, TAU);
    shine.moveTo(bx - rx * 0.32 + 0.5 * sc, by - ry * 0.35); shine.ellipse(bx - rx * 0.32, by - ry * 0.35, 0.5 * sc, 0.8 * sc, sw, 0, TAU);
    live.push([bx, by, c, i, sc]);
  }
  ctx.fillStyle = '#b8862b'; ctx.fill(caps);
  pal.forEach((col, c) => { ctx.fillStyle = css(mix(col, [255, 250, 236], 0.12 + 0.3 * k)); ctx.fill(body[c]); });
  ctx.fillStyle = css([60, 30, 20], 0.16 * (1 - k)); ctx.fill(shade);
  pal.forEach((col, c) => { ctx.fillStyle = css(mix(col, [255, 252, 240], 0.55 + 0.35 * k), 0.55 + 0.45 * k); ctx.fill(cores[c]); });
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(shine);
  for (const [bx, by, c, i, sc] of live) {                              // soft by day, bright by night, each with its own slow twinkle
    const tw = 0.5 + 0.5 * Math.sin(t * 1.1 + i * 2.39 + sd * 1.7);
    emit(bx, by, (7 + 4 * k) * sc, pal[c], (0.12 + 0.5 * k) * (0.66 + 0.34 * tw));
  }
  return { h: S.sag + Math.max(0, S.dy) + 8, w: S.w };
}

// ---------- 'bunting': cloth pennants ----------
function paintBunting(ctx, o) {
  const S = stringOf(o, 0.1), t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0), rv = clamp(num(o.reveal, 1));
  const pal = CLOTH[colorsOf(o)], n = Math.max(3, Math.round(S.len / 15.5)), L = 15.5;
  const cloth = pal.map(() => P2()), hem = pal.map(() => P2()), fold = P2(), motifL = P2(), motifD = P2();
  for (let i = 0; i < n; i++) {
    const u0 = (i + 0.1) / n, u1 = (i + 0.9) / n, um = (u0 + u1) / 2, sc = rv < 1 ? back(seg(rv, um * 0.75, um * 0.75 + 0.25)) : 1; if (sc < 0.03) continue;
    const A = S.at(u0), B = S.at(u1), M = S.at(um), c = i % pal.length;
    const dx = (Math.sin(t * 2.1 + i * 0.9 + sd) * 3.2 + Math.sin(t * 3.7 + i * 1.7) * 1.1) * wind, tip = [M[0] + dx * sc, M[1] + (L - Math.abs(dx) * 0.22) * sc];
    const a = [M[0] + (A[0] - M[0]) * sc, M[1] + (A[1] - M[1]) * sc], b = [M[0] + (B[0] - M[0]) * sc, M[1] + (B[1] - M[1]) * sc];
    cloth[c].moveTo(a[0], a[1]); cloth[c].lineTo(b[0], b[1]); cloth[c].lineTo(tip[0], tip[1]); cloth[c].closePath();
    fold.moveTo(M[0], M[1] + 0.2); fold.lineTo(b[0], b[1]); fold.lineTo(tip[0], tip[1]); fold.closePath();          // the half turned from the light
    quad(hem[c], a[0], a[1], b[0], b[1], b[0] + (tip[0] - b[0]) * 0.13, b[1] + (tip[1] - b[1]) * 0.13, a[0] + (tip[0] - a[0]) * 0.13, a[1] + (tip[1] - a[1]) * 0.13);
    const mx = M[0] + (tip[0] - M[0]) * 0.42, my = M[1] + (tip[1] - M[1]) * 0.42, light = pal[c][0] + pal[c][1] + pal[c][2] > 520;
    if (i % 2) starN(light ? motifD : motifL, mx, my, 8, 2.5 * sc, 0.55, Math.PI / 8, 1);
    else { const p = light ? motifD : motifL; p.moveTo(mx, my - 2.6 * sc); p.lineTo(mx + 1.6 * sc, my); p.lineTo(mx, my + 2.6 * sc); p.lineTo(mx - 1.6 * sc, my); p.closePath(); }
  }
  ctx.lineJoin = 'round';
  pal.forEach((col, c) => { ctx.fillStyle = css(col); ctx.fill(cloth[c]); ctx.fillStyle = css(mix(col, [255, 246, 220], 0.38)); ctx.fill(hem[c]); });
  ctx.fillStyle = 'rgba(30,16,34,.16)'; ctx.fill(fold);
  ctx.fillStyle = '#f2cf72'; ctx.fill(motifL); ctx.fillStyle = '#8c2638'; ctx.fill(motifD);
  cord(ctx, S, '#7a6446', 0.8, Math.min(1, rv * 4));
  return { h: S.sag + Math.max(0, S.dy) + L, w: S.w };
}

// ---------- 'crescent': a gilt crescent hung by two chains from its horns, a star in its bowl ----------
// The crescent's outer edge is a circle round (0, 27) of radius 19, its inner one round (0, 21) of 16.5;
// they meet at the horns (+-15.9, 16.6).
const CR = { oy: 27, R: 19, iy: 21, r: 16.5, ho: Math.atan2(-10.4, 15.9), hi: Math.atan2(-4.4, 15.9) };
function crescentPath(p) {
  p.moveTo(15.9, 16.6); p.arc(0, CR.oy, CR.R, CR.ho, Math.PI - CR.ho, false); p.arc(0, CR.iy, CR.r, Math.PI - CR.hi, CR.hi, true); p.closePath();
}
function paintCrescent(ctx, o) {
  const t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0), rv = clamp(num(o.reveal, 1)), k = nightOf(o), emit = o.emit;
  const e = rv < 1 ? back(rv) : 1; if (e <= 0.01) return { h: 0, w: 0 };
  const ang = Math.sin(t * 0.6 + sd * 1.3) * (0.025 + 0.07 * wind), turn = 1 - (0.05 + 0.2 * wind) * (0.5 + 0.5 * Math.sin(t * 0.45 + sd));
  ctx.save(); ctx.rotate(ang); ctx.scale(e, e); ctx.globalAlpha *= Math.min(1, rv * 3);
  // two fine chains from the ring to the horns, and the thread of the star
  ctx.fillStyle = '#b8862b'; ctx.beginPath();
  for (const s of [-1, 1]) for (let i = 1; i < 9; i++) { const u = i / 9, x = s * 15.9 * turn * u, y = 1.6 + 15 * u; ctx.moveTo(x + 0.55, y); ctx.ellipse(x, y, 0.55, 0.75, -s * 0.8, 0, TAU); }
  ctx.fill();
  ctx.strokeStyle = '#a07428'; ctx.lineWidth = 0.4; ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, 19.4); ctx.stroke();
  ctx.strokeStyle = '#d9a940'; ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 1.4, 1.5, 0, TAU); ctx.stroke();               // the ring it hangs by
  // the crescent, turned a little about its upright line
  ctx.save(); ctx.scale(turn, 1);
  const p = P2(); crescentPath(p);
  ctx.fillStyle = lg(ctx, -19, 0, 19, 0, 0, GILT[0], 0.42, GILT[1], 1, GILT[2]); ctx.fill(p);
  ctx.fillStyle = lg(ctx, 0, 16, 0, 46, 0, 'rgba(120,70,10,0)', 1, 'rgba(120,70,10,.3)'); ctx.fill(p);
  ctx.strokeStyle = 'rgba(255,246,206,.85)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, CR.oy, CR.R - 0.5, Math.PI * 0.55, Math.PI - CR.ho - 0.05); ctx.stroke();   // light on its outer edge
  ctx.strokeStyle = 'rgba(110,66,12,.55)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(0, CR.iy, CR.r + 0.3, CR.hi + 0.1, Math.PI - CR.hi - 0.1); ctx.stroke();
  ctx.fillStyle = '#fff3c8'; ctx.beginPath();                                                       // a line of small beads along it
  for (let i = -4; i <= 4; i++) { if (!i) continue; const a = Math.PI / 2 + i * 0.27; dot(ctx, Math.cos(a) * 17.6, 24 + Math.sin(a) * 17.6 + 0.9, 0.62); }
  ctx.fill();
  ctx.fillStyle = '#1f8f8a'; ctx.beginPath(); ctx.arc(0, 41.6, 1.9, 0, TAU); ctx.fill();          // a turquoise set in the middle
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.arc(-0.6, 41, 0.6, 0, TAU); ctx.fill();
  ctx.strokeStyle = GILT[2]; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(0, 41.6, 2.2, 0, TAU); ctx.stroke();
  ctx.restore();
  // the star, turning on its own thread
  const st = 0.86 + 0.14 * Math.cos(t * 0.8 + sd * 2.1), sp = P2(); starN(sp, 0, 27, 5, 7.6, 0.46, -Math.PI / 2, st * turn);
  ctx.fillStyle = lg(ctx, -7 * st, 20, 7 * st, 34, 0, GILT[0], 0.5, GILT[1], 1, GILT[2]); ctx.fill(sp);
  ctx.strokeStyle = 'rgba(110,66,12,.5)'; ctx.lineWidth = 0.45; ctx.stroke(sp);
  ctx.fillStyle = 'rgba(255,250,224,.8)'; ctx.beginPath(); ctx.arc(-1.3 * st, 25.4, 1, 0, TAU); ctx.fill();
  ctx.restore();
  if (k > 0.01) { emit(0, 30, 40, [255, 210, 128], 0.3 * k * e); emit(0, 26, 13, [255, 238, 190], 0.34 * k * e); }
  else emit(0, 28, 26, [255, 226, 150], 0.06 * e);
  return { h: 46, w: 40 };
}

// ---------- 'fanous': the Ramadan lantern ----------
// Its foot at (0, 0), its ring 70 above. Brass, with a body of three panes of coloured glass seen from
// the front, a pierced roof with a crown of small coloured panes, and a candle inside.
const GLASS = [
  { day: [168, 30, 52], lit: [255, 108, 108] },        // ruby
  { day: [22, 128, 92], lit: [96, 236, 168] },         // emerald
  { day: [34, 78, 172], lit: [118, 170, 255] },        // sapphire
  { day: [214, 140, 26], lit: [255, 210, 110] },       // amber
];
let FG = null;
function fanousGeo() {
  if (FG) return FG;
  const G = FG = { foot: P2(), cone: P2(), coneHoles: P2(), rimLo: P2(), rimHi: P2(), bars: P2(), roof: P2(), roofHoles: [P2(), P2(), P2(), P2()], neck: P2(), dome: P2(), beads: P2(), panes: [], frames: P2() };
  quad(G.foot, -7, 0, -5, -3, 5, -3, 7, 0); G.foot.rect(-6, -4.4, 12, 1.4);
  quad(G.cone, -4.2, -4.4, -12.6, -14, 12.6, -14, 4.2, -4.4);
  for (let row = 0; row < 2; row++) { const y = -8 - row * 3, hw = 6 + (row ? 3.4 : 1.2); for (let x = -hw + 1.3; x <= hw - 1.2; x += 2.3) dot(G.coneHoles, x + (row ? 1.15 : 0), y, 0.55); }
  G.rimLo.rect(-13.6, -16.2, 27.2, 2.2); G.rimHi.rect(-14.6, -44.6, 29.2, 2.6);
  for (let x = -13; x <= 13.1; x += 2.6) dot(G.beads, x, -15.1, 0.45);
  for (let x = -13.6; x <= 13.7; x += 2.72) dot(G.beads, x, -43.3, 0.5);
  // the three panes: left (foreshortened), front, right; each glass is a pointed arch in a brass frame
  const panes = [[-12.4, -6.6], [-6.6, 6.6], [6.6, 12.4]];
  panes.forEach(([x0, x1], i) => {
    const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2 - 0.9, glass = P2(), y0 = -17.4, ys = -34, yt = -40.6;
    glass.moveTo(cx - hw, y0); glass.lineTo(cx - hw, ys); glass.quadraticCurveTo(cx - hw, yt + 2.4, cx, yt); glass.quadraticCurveTo(cx + hw, yt + 2.4, cx + hw, ys); glass.lineTo(cx + hw, y0); glass.closePath();
    G.frames.rect(x0, -42, x1 - x0, 26);
    const lat = P2();
    if (i === 1) { starN(lat, cx, -28, 8, 3.6, 0.6, 0, 1); lat.moveTo(cx, -22); lat.lineTo(cx, -17.4); lat.moveTo(cx, -34); lat.lineTo(cx, -39.6); lat.moveTo(cx - hw, -28); lat.lineTo(cx - 3.6, -28); lat.moveTo(cx + 3.6, -28); lat.lineTo(cx + hw, -28); }
    else { lat.moveTo(cx, -36.5); lat.lineTo(cx + hw * 0.8, -28); lat.lineTo(cx, -19.5); lat.lineTo(cx - hw * 0.8, -28); lat.closePath(); lat.moveTo(cx, -36.5); lat.lineTo(cx, -39.4); lat.moveTo(cx, -19.5); lat.lineTo(cx, -17.4); }
    G.panes.push({ glass, lat, cx, hw });
  });
  for (const x of [-12.4, -6.6, 6.6, 12.4]) G.bars.rect(x - 0.65, -42.2, 1.3, 26.4);
  quad(G.roof, -14.2, -44.6, -5.2, -55.4, 5.2, -55.4, 14.2, -44.6);
  for (let i = 0; i < 7; i++) {                                         // a crown of small pointed panes round the roof
    const x = -9.6 + i * 3.2, y = -46.2, w = 1.25, h = 4.6 - Math.abs(i - 3) * 0.35, p = G.roofHoles[i % 4];
    p.moveTo(x - w, y); p.lineTo(x, y - h); p.lineTo(x + w, y); p.closePath();
  }
  G.neck.rect(-3.8, -57.6, 7.6, 2.4);
  G.dome.moveTo(-5, -57.6); G.dome.bezierCurveTo(-5, -62, -2, -63.4, 0, -64.2); G.dome.bezierCurveTo(2, -63.4, 5, -62, 5, -57.6); G.dome.closePath();
  return G;
}
function brassAcross(ctx, w) { return lg(ctx, -w, 0, w, 0, 0, '#f6d980', 0.4, '#dcaa46', 1, '#9c6a1c'); }
function paintFanous(ctx, lit, v) {
  const G = fanousGeo(), cols = [GLASS[(v + 1) % 4], GLASS[v % 4], GLASS[(v + 2) % 4]], hole = css(mix([74, 46, 16], [255, 214, 140], lit));
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.fillStyle = brassAcross(ctx, 7); ctx.fill(G.foot);
  ctx.fillStyle = brassAcross(ctx, 12.6); ctx.fill(G.cone);
  ctx.fillStyle = 'rgba(90,56,12,.28)'; ctx.beginPath(); quad(ctx, -4.2, -4.4, -12.6, -14, 12.6, -14, 4.2, -4.4); ctx.fill();
  ctx.fillStyle = hole; ctx.fill(G.coneHoles);
  ctx.fillStyle = brassAcross(ctx, 13.6); ctx.fill(G.frames);
  G.panes.forEach((p, i) => {                                           // the coloured glass: deep by day, glowing when lit
    const c = cols[i], g = lg(ctx, 0, -41, 0, -17, 0, css(mix(mix(c.day, [255, 255, 255], 0.28), mix(c.lit, [255, 250, 230], 0.45), lit)), 1, css(mix(c.day, c.lit, lit)));
    ctx.fillStyle = g; ctx.fill(p.glass);
    if (i !== 1) { ctx.fillStyle = css(i ? [24, 10, 30] : [255, 255, 255], (i ? 0.26 : 0.08) * (1 - 0.6 * lit)); ctx.fill(p.glass); }
    ctx.strokeStyle = BRASS_D; ctx.lineWidth = 0.55; ctx.stroke(p.glass);
    ctx.strokeStyle = '#d8a540'; ctx.lineWidth = 0.7; ctx.stroke(p.lat);
  });
  ctx.fillStyle = `rgba(255,255,255,${0.32 * (1 - lit)})`; ctx.beginPath(); quad(ctx, -5.2, -20, -5.2, -26, -2.2, -36, -1, -35); ctx.fill();   // a glint on the front pane
  ctx.fillStyle = brassAcross(ctx, 13); ctx.fill(G.bars);
  ctx.fillStyle = 'rgba(80,46,10,.3)'; ctx.fillRect(6, -42.2, 7, 26.4);                                     // the right side turned from the light
  ctx.fillStyle = brassAcross(ctx, 13.6); ctx.fill(G.rimLo); ctx.fillStyle = brassAcross(ctx, 14.6); ctx.fill(G.rimHi);
  ctx.fillStyle = 'rgba(255,244,200,.8)'; ctx.fill(G.beads);
  ctx.fillStyle = brassAcross(ctx, 14.2); ctx.fill(G.roof);
  ctx.fillStyle = 'rgba(90,56,12,.22)'; ctx.beginPath(); quad(ctx, 2, -44.6, 2, -55.4, 5.2, -55.4, 14.2, -44.6); ctx.fill();
  G.roofHoles.forEach((p, i) => { const c = GLASS[(v + i) % 4]; ctx.fillStyle = css(mix(c.day, c.lit, lit)); ctx.fill(p); });
  ctx.fillStyle = brassAcross(ctx, 3.8); ctx.fill(G.neck);
  ctx.fillStyle = brassAcross(ctx, 5); ctx.fill(G.dome);
  ctx.fillStyle = 'rgba(255,246,210,.7)'; ctx.beginPath(); ctx.ellipse(-2, -60.4, 0.9, 1.8, 0.4, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c99a3a'; ctx.fillRect(-0.6, -66.4, 1.2, 2.4);
  ctx.fillStyle = lg(ctx, -1.8, 0, 1.8, 0, 0, '#f8de8c', 1, '#a87420'); ctx.beginPath(); ctx.arc(0, -66.4, 1.7, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#cf9e3c'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(0, -69.2, 1.3, 0, TAU); ctx.stroke();
}
function paintFanousAll(ctx, o) {
  const t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0), rv = clamp(num(o.reveal, 1)), k = nightOf(o), emit = o.emit, hang = !!o.hang;
  const lit = Math.max(k, clamp(num(o.lit, 0))), lq = Math.round(lit * 6), v = ((Math.floor(sd + 1e-6) % 4) + 4) % 4, e = rv < 1 ? back(rv) : 1;
  if (e <= 0.01) return { h: 0, w: 0 };
  ctx.save();
  if (hang) {                                                           // a short chain, the lantern below it, swinging a little
    ctx.rotate(Math.sin(t * 0.8 + sd) * (0.015 + 0.06 * wind));
    ctx.fillStyle = '#b8862b'; ctx.beginPath(); for (let i = 0; i < 4; i++) { const y = 0.9 + i * 1.6; ctx.moveTo(0.5, y); ctx.ellipse(0, y, 0.5, 0.75, 0, 0, TAU); } ctx.fill();
    ctx.translate(0, 77.6);
  } else {
    ctx.fillStyle = 'rgba(40,30,20,.2)'; ctx.beginPath(); ctx.ellipse(1.5, 0.4, 11 * Math.min(1, e), 2.2, 0, 0, TAU); ctx.fill();
  }
  if (e !== 1) { const pivot = hang ? -70 : 0; ctx.translate(0, pivot); ctx.scale(e, e); ctx.translate(0, -pivot); ctx.globalAlpha *= Math.min(1, rv * 3); }
  if (!(rv >= 1 && kept(ctx, 'fanous|' + v + '|' + lq, -16, -72, 17, 2, c => paintFanous(c, lq / 6, v)))) paintFanous(ctx, lit, v);
  if (lit > 0.02) {                                                     // the candle's flame through the front pane, and the light
    const fl = flick(t, sd), y = -24;
    ctx.save(); ctx.clip(fanousGeo().panes[1].glass);
    const g = ctx.createRadialGradient(0, y, 0, 0, y, 9); g.addColorStop(0, css([255, 244, 200], 0.75 * lit * fl)); g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g; ctx.fillRect(-7, -41, 14, 24);
    ctx.fillStyle = css([255, 250, 226], lit); ctx.beginPath(); ctx.ellipse(0, y - 0.2, 0.9, 2.1 * fl, 0, 0, TAU); ctx.fill();
    ctx.restore();
    const base = hang ? 77.6 : 0, c = [GLASS[(v + 1) % 4], GLASS[v % 4], GLASS[(v + 2) % 4]];
    emit(0, base - 28, 70, [255, 200, 128], 0.36 * lit * fl);
    emit(-10, base - 29, 24, c[0].lit, 0.3 * lit); emit(0, base - 29, 26, c[1].lit, 0.34 * lit); emit(10, base - 29, 24, c[2].lit, 0.3 * lit);
    emit(0, base - 47, 14, [255, 226, 160], 0.3 * lit);
  }
  ctx.restore();
  return { h: hang ? 77.6 : 70, w: 30 };
}

// ---------- 'banner': cloth with the greeting ----------
const WORDS = { 'RAMADAN MUBARAK': 'RAMADAN MUBARAK', 'EID MUBARAK': 'EID MUBARAK' };
const wordsOf = text => WORDS[String(text || '').trim().replace(/\s+/g, ' ').toUpperCase()] || '';
const BANNER = { warm: { cloth: ['#2c3578', '#222a62'], gold: '#e2b85a', gold2: '#b8862b', light: '#fbe3a0' }, many: { cloth: ['#1f7a5e', '#17604a'], gold: '#e8c062', gold2: '#b8862b', light: '#fde8a6' } };
function bannerShape(p, w, h) {                                         // the cloth: straight top, gently pointed foot
  p.moveTo(0, 0); p.lineTo(w, 0); p.lineTo(w, h * 0.8); p.quadraticCurveTo(w * 0.75, h * 0.86, w / 2, h); p.quadraticCurveTo(w * 0.25, h * 0.86, 0, h * 0.8); p.closePath();
}
function paintBanner(ctx, w, h, words, cl) {
  const C = BANNER[cl], body = P2(), inner = P2();
  bannerShape(body, w, h);
  ctx.save(); ctx.translate(2.4, 2.4); bannerShape(inner, w - 4.8, h - 4.8); ctx.restore();
  ctx.fillStyle = 'rgba(30,20,30,.18)'; ctx.save(); ctx.translate(1.4, 1.6); ctx.fill(body); ctx.restore();          // its shadow on what is behind
  ctx.fillStyle = lg(ctx, 0, 0, 0, h, 0, C.cloth[0], 1, C.cloth[1]); ctx.fill(body);
  ctx.fillStyle = lg(ctx, 0, 0, w, 0, 0, 'rgba(255,255,255,.07)', 0.3, 'rgba(255,255,255,0)', 0.7, 'rgba(0,0,0,0)', 1, 'rgba(0,0,0,.12)'); ctx.fill(body);  // the cloth's soft folds
  ctx.strokeStyle = C.gold; ctx.lineWidth = 0.8; ctx.save(); ctx.translate(2.4, 2.4); const ip = P2(); bannerShape(ip, w - 4.8, h - 4.8); ctx.stroke(ip); ctx.restore();
  ctx.strokeStyle = C.gold2; ctx.lineWidth = 0.5; ctx.save(); ctx.translate(3.8, 3.8); const ip2 = P2(); bannerShape(ip2, w - 7.6, h - 7.6); ctx.stroke(ip2); ctx.restore();
  ctx.fillStyle = C.gold; ctx.beginPath();                              // a band of small lozenges along the top
  for (let x = 8; x < w - 6; x += 5.2) { ctx.moveTo(x, 4.6); ctx.lineTo(x + 1.2, 6.2); ctx.lineTo(x, 7.8); ctx.lineTo(x - 1.2, 6.2); ctx.closePath(); }
  ctx.fill();
  ctx.fillStyle = C.gold; ctx.fillRect(-1.5, -1.6, w + 3, 2.4);                                    // the rod it hangs from
  ctx.fillStyle = C.light; ctx.fillRect(-1.5, -1.6, w + 3, 0.7);
  ctx.beginPath(); ctx.arc(-2.2, -0.4, 1.8, 0, TAU); ctx.arc(w + 2.2, -0.4, 1.8, 0, TAU); ctx.fillStyle = C.gold; ctx.fill();
  const ys = h * 0.5;
  for (const x of [11, w - 11]) {                                         // a star at each side of the words
    const s = P2(); starN(s, x, ys, 8, 4.4, 0.58, Math.PI / 8, 1); ctx.fillStyle = C.gold; ctx.fill(s);
    const s2 = P2(); starN(s2, x, ys, 8, 2, 0.58, 0, 1); ctx.fillStyle = C.cloth[0]; ctx.fill(s2);
  }
  // tassels hanging from the point
  ctx.strokeStyle = C.gold; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(w / 2, h - 0.5); ctx.lineTo(w / 2, h + 3); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(w / 2 - 1.6, h + 3); ctx.lineTo(w / 2 + 1.6, h + 3); ctx.lineTo(w / 2 + 2.2, h + 8.4); ctx.lineTo(w / 2 - 2.2, h + 8.4); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(w / 2, h + 2.6, 1.3, 0, TAU); ctx.fill();
  if (!words) return;
  // the words: plain, well spaced capitals, gold with a darker edge under them
  const room = w - 44, track = 0.2;
  let size = Math.min(h * 0.33, 15), wd = 0;
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  const font = s => `600 ${s}px Georgia, "Times New Roman", "Noto Serif", serif`;
  const widthAt = s => { ctx.font = font(s); let x = 0; for (const ch of words) x += ctx.measureText(ch).width + s * track; return x - s * track; };
  wd = widthAt(size); if (wd > room) { size *= room / wd; wd = widthAt(size); }
  ctx.font = font(size);
  const put = (dx, dy, fill) => { let x = (w - wd) / 2 + dx; ctx.fillStyle = fill; for (const ch of words) { ctx.fillText(ch, x, ys + dy + size * 0.04); x += ctx.measureText(ch).width + size * track; } };
  put(0.35, 0.45, 'rgba(10,10,30,.45)');
  put(0, 0, lg(ctx, 0, ys - size * 0.5, 0, ys + size * 0.5, 0, C.light, 0.55, C.gold, 1, C.gold2));
}
function paintBannerAll(ctx, o) {
  const w = Math.max(80, num(o.w, 190)), h = Math.round(w * 0.24), t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0), rv = clamp(num(o.reveal, 1)), k = nightOf(o), emit = o.emit;
  const words = wordsOf(o.text), cl = o.colors === 'many' || o.colors === 'warm' ? o.colors : /^EID/.test(words) ? 'many' : 'warm';
  if (rv <= 0.001) return { h: 0, w };
  ctx.save();
  const sk = (Math.sin(t * 1.1 + sd) * 0.6 + Math.sin(t * 2.3 + sd * 2) * 0.4) * 0.03 * wind;   // the cloth swings a little from its rod
  ctx.transform(1, 0, sk, 1, 0, 0);
  if (rv < 1) { const u = smooth(rv); ctx.beginPath(); ctx.rect(-6, -4, w + 12, (h + 12) * u + 4); ctx.clip(); }   // it unrolls downward
  const key = 'banner|' + Math.round(w) + '|' + cl + '|' + words;
  if (!kept(ctx, key, -5, -4, w + 5, h + 10, c => paintBanner(c, w, h, words, cl))) paintBanner(ctx, w, h, words, cl);
  ctx.restore();
  if (k > 0.01) emit(w / 2, h * 0.5, w * 0.46, [255, 222, 160], 0.1 * k * rv);
  return { h: h + 9, w };
}

// ---------- 'garland': a swag of flowers and leaves ----------
const BLOOMS = {
  many: [[[255, 255, 252], [244, 196, 60]], [[242, 150, 182], [246, 200, 70]], [[250, 214, 84], [214, 120, 30]], [[214, 62, 74], [250, 210, 90]]],
  warm: [[[255, 252, 240], [236, 184, 60]], [[250, 200, 150], [214, 120, 40]], [[246, 222, 160], [196, 128, 40]], [[255, 236, 214], [230, 150, 60]]],
};
const ROSE_PAL = {
  many: [['7d1020', 'a81829', 'cf2a3a', 'ec5a62', 'ffa9a6'], ['c0447a', 'e0689a', 'f48fb6', 'fbbbd3', 'ffe6ef']],
  warm: [['c5652a', 'e7873f', 'f7a762', 'fcc790', 'ffe8cc'], ['d6b271', 'ecd29a', 'f8e7bd', 'fdf4dc', 'fffef6']],
};
const hexs = a => a.map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
for (const k in ROSE_PAL) ROSE_PAL[k] = ROSE_PAL[k].map(hexs);
const GREENS = [[38, 92, 56], [56, 124, 66], [92, 160, 84], [150, 200, 110]];
function rnd(s) { let a = s >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function paintGarland(ctx, S, cl, sd, rv) {
  const leaves = GREENS.map(() => P2()), stem = P2();
  const n = Math.max(6, Math.round(S.len / 2.6)), grow = u => (rv >= 1 ? 1 : back(seg(rv, Math.min(u, 1 - u) * 1.2, Math.min(u, 1 - u) * 1.2 + 0.35)));   // it grows in from both ends
  stem.moveTo(0, 0); stem.quadraticCurveTo(S.cx, S.cy, S.w, S.dy);
  for (let i = 0; i <= n; i++) {                                         // leaves all along, leaning outward on both sides
    const u = i / n, g = grow(u), R = rnd(Math.round(sd * 977) + 4421 + i * 131); if (g < 0.03) continue;
    const [x, y] = S.at(u);
    const a0 = R() * TAU;
    for (let j = 0; j < 3; j++) {                                         // three leaves round the stem, every way; those facing down are in shade
      const a = a0 + j * 2.1 + (R() - 0.5) * 0.7, c = Math.cos(a), s = Math.sin(a) * 0.85 + 0.25, h = R();
      const tone = s > 0.45 ? (h < 0.6 ? 0 : 1) : s < -0.3 ? (h < 0.55 ? 2 : 3) : 1 + Math.floor(h * 2);
      lens(leaves[tone], x + c * 1.4, y + s * 1.6, c, s, (5.2 + R() * 2.6) * g, (2 + R() * 0.7) * g);
    }
  }
  ctx.strokeStyle = '#2f5a3a'; ctx.lineWidth = 5.2; ctx.lineCap = 'round'; ctx.stroke(stem);              // the dark body of the swag, under its leaves
  ctx.strokeStyle = '#4c6b34'; ctx.lineWidth = 1.2; ctx.stroke(stem);
  GREENS.forEach((c, i) => { ctx.fillStyle = css(c); ctx.fill(leaves[i]); });
  // tails of leaves hanging from both ends, and a bow over each
  for (const [x, y, s] of [[0, 0, -1], [S.w, S.dy, 1]]) {
    const g = rv >= 1 ? 1 : back(seg(rv, 0, 0.35)); if (g < 0.03) continue;
    const tail = GREENS.map(() => P2());
    for (let i = 0; i < 7; i++) { const yy = y + 2 + i * 2.6 * g, xx = x + s * 0.8 + Math.sin(i * 1.3) * 0.8; lens(tail[i % 4], xx, yy, -0.75, 0.66, 4.2 * g, 1.6 * g); lens(tail[(i + 2) % 4], xx, yy, 0.75, 0.66, 4.2 * g, 1.6 * g); }
    GREENS.forEach((c, i) => { ctx.fillStyle = css(c); ctx.fill(tail[i]); });
    const bow = cl === 'many' ? ['#d23c4e', '#9c2234'] : ['#e8bd57', '#b98327'];
    ctx.save(); ctx.translate(x, y); ctx.scale(g, g);
    ctx.fillStyle = bow[0]; ctx.beginPath();
    ctx.moveTo(0, 0); ctx.bezierCurveTo(-6, -5, -8, 1, -5.5, 2.6); ctx.closePath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(6, -5, 8, 1, 5.5, 2.6); ctx.closePath();
    ctx.moveTo(-0.6, 0.6); ctx.lineTo(-3.4, 9); ctx.lineTo(-1.8, 8.2); ctx.lineTo(-0.9, 9.6); ctx.lineTo(0.8, 0.8); ctx.closePath();
    ctx.moveTo(0.6, 0.6); ctx.lineTo(3.2, 8.4); ctx.lineTo(1.6, 7.8); ctx.lineTo(0.4, 9); ctx.lineTo(-0.6, 0.8); ctx.closePath();
    ctx.fill(); ctx.fillStyle = bow[1]; ctx.beginPath(); ctx.arc(0, 0.4, 1.5, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // the flowers: a rose now and then, small blossoms between
  const nf = Math.max(3, Math.round(S.len / 11)), bl = BLOOMS[cl], rp = ROSE_PAL[cl];
  for (let i = 0; i < nf; i++) {
    const u = (i + 0.5) / nf, g = grow(u), R = rnd(Math.round(sd * 977) + 9157 + i * 389); if (g < 0.05) continue;
    const [x, y] = S.at(u), ox = (R() - 0.5) * 3, oy = (R() - 0.5) * 3 + 0.8, kind = i % 3, rot = R() * TAU;
    if (kind === 1) paintRose(ctx, x + ox, y + oy, (4.4 + R() * 1.2) * g, rp[i % 2], 0.9, rot);
    else {
      const [pc, ec] = bl[(i + (kind ? 2 : 0)) % bl.length], r = (3.4 + R() * 0.9) * g, p = P2();
      for (let j = 0; j < 5; j++) { const a = rot + j * TAU / 5; dot(p, x + ox + Math.cos(a) * r * 0.55, y + oy + Math.sin(a) * r * 0.55, r * 0.5); }
      ctx.fillStyle = css(mix(pc, [120, 80, 60], 0.14)); ctx.save(); ctx.translate(0.35, 0.45); ctx.fill(p); ctx.restore();
      ctx.fillStyle = css(pc); ctx.fill(p);
      ctx.fillStyle = css(ec); ctx.beginPath(); ctx.arc(x + ox, y + oy, r * 0.26, 0, TAU); ctx.fill();
    }
    if (R() < 0.6) { ctx.fillStyle = css(bl[(i + 1) % bl.length][0]); ctx.beginPath(); const a = R() * TAU; dot(ctx, x + ox + Math.cos(a) * 5 * g, y + oy + Math.sin(a) * 3 * g, 1.1 * g); dot(ctx, x + ox + Math.cos(a + 2.2) * 4.5 * g, y + oy + Math.sin(a + 2.2) * 3 * g, 0.9 * g); ctx.fill(); }
  }
}
function paintGarlandAll(ctx, o) {
  const t = num(o.t, 0), wind = clamp(num(o.wind, 0)), sd = num(o.seed, 0), rv = clamp(num(o.reveal, 1)), cl = o.colors === 'warm' ? 'warm' : 'many';   // for Eid unless told
  if (rv <= 0.001) return { h: 0, w: 0 };
  const S = stringOf(Object.assign({}, o, { wind: 0, t: 0 }), 0.16), sv = ((Math.round(sd) % 3) + 3) % 3;   // the swag keeps its shape: the wind swings it whole
  ctx.save();
  const sk = Math.sin(t * 0.9 + sd) * 0.025 * wind;
  if (sk) ctx.transform(1, 0, sk, 1, -sk * (S.dy / 2), 0);
  const y0 = Math.min(0, S.dy) - 9, y1 = Math.max(0, S.dy) + S.sag + 30;
  const key = 'garland|' + Math.round(S.w) + '|' + Math.round(S.dy) + '|' + Math.round(S.sag) + '|' + cl + '|' + sv;
  if (!(rv >= 1 && kept(ctx, key, -12, y0, S.w + 12, y1, c => paintGarland(c, S, cl, sv, 1)))) paintGarland(ctx, S, cl, sv, rv);
  ctx.restore();
  return { h: S.sag + Math.max(0, S.dy) + 24, w: S.w };
}

// ---------- the one way in ----------
export function drawFestive(ctx, id, o) {
  o = Object.assign({}, o); if (typeof o.emit !== 'function') o.emit = NO;
  if (clamp(num(o.reveal, 1)) <= 0.001) return { h: 0, w: 0 };
  ctx.save();
  let out;
  try {
    if (id === 'lights') out = paintLights(ctx, o);
    else if (id === 'bunting') out = paintBunting(ctx, o);
    else if (id === 'crescent') out = paintCrescent(ctx, o);
    else if (id === 'fanous') out = paintFanousAll(ctx, o);
    else if (id === 'banner') out = paintBannerAll(ctx, o);
    else if (id === 'garland') out = paintGarlandAll(ctx, o);
  } finally { ctx.restore(); }
  return out || { h: 0, w: 0 };
}
