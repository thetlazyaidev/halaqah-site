// The garden's built things, painted in code: the house, the lantern, the fountains, the features.
// GARDEN-HANDOFF.md, section 3.3, says what every function here must do.
//
// How a built thing is made. Its stones, tiles and lattices never change, so their outlines are
// worked out once (the first time the thing is asked for) and kept; a drawing only fills them, in
// order from the back to the front. Only what moves (water, flames, the part being built) is worked
// out anew each time. Light comes from the upper left, as for the plants. Colours are daylight
// colours: the scene lays the hour over them, and what gives light is handed to `o.emit`.
// Nothing here uses ctx.filter or shadowBlur (slow or missing on phones).
import { worn } from './fine.js';
import { TAU, clamp, lerp, smooth, back, rng, num, rgb, mix, css, dot, oval, lens, groundShadow, ball, ROSES, ROSE_LOOK, paintRose, paintBud, drawPlant, drawFlowers } from './plants.js';
import { LOOKS } from './looks.js';
import { onForget } from './fresh.js';

export { drawPlant, drawFlowers };
export { drawHouse } from './palace.js';                                 // the palace has files of its own: palace.js says which
// for builds.js (the other buildings): the same stones, arches, roofs and colours
export { NO, P2, seg, flick, quad, lg, star8, inStar, JOINT, WARM, CORE, W, RF, DM, DR, HLook, inLook, lampOf, lookOk, lookKey, kept, AMAX, archOf, archRad, archLine, archDoor, inArch, voussoirs, coursing, paintStone, lattice, roofGeo, paintRoof, glassOf, hangLamp };

// ---------- small helpers ----------
const NO = () => {};
const P2 = () => new Path2D();
const seg = (r, a, b) => clamp((r - a) / (b - a));                       // how far r is on its way from a to b
const flick = (t, s) => 0.93 + 0.045 * Math.sin(t * 3.1 + s * 2.1) + 0.025 * Math.sin(t * 7.3 + s * 5.3);   // a flame's unsteady light
function quad(p, x0, y0, x1, y1, x2, y2, x3, y3) { p.moveTo(x0, y0); p.lineTo(x1, y1); p.lineTo(x2, y2); p.lineTo(x3, y3); p.closePath(); }
function lg(ctx, x0, y0, x1, y1, ...stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < stops.length; i += 2) g.addColorStop(stops[i], stops[i + 1]); return g; }
// an eight-pointed star; q is how deep its notches go, sy squeezes it (for a star lying on the ground)
function star8(p, x, y, r, q, sy, rot) {
  for (let i = 0; i < 16; i++) { const a = (rot || 0) + i * Math.PI / 8, rr = i % 2 ? r * q : r, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * (sy || 1); if (i) p.lineTo(px, py); else p.moveTo(px, py); }
  p.closePath();
}
// is the point (dx, dy), measured from the star's middle, inside such a star (one point of it straight to the right)?
function inStar(dx, dy, r, q) {
  let a = Math.abs(Math.atan2(dy, dx)) % (Math.PI / 4); if (a > Math.PI / 8) a = Math.PI / 4 - a;
  const x1 = r * q * Math.cos(Math.PI / 8), y1 = r * q * Math.sin(Math.PI / 8), edge = (r * y1) / (Math.cos(a) * y1 - Math.sin(a) * (x1 - r));
  return Math.hypot(dx, dy) <= edge;
}
const JOINT = 'rgba(126,92,48,.2)', TINT_L = 'rgba(255,251,234,.22)', TINT_D = 'rgba(126,92,48,.1)';
const WARM = [255, 190, 104], CORE = [255, 240, 205];

// ---------- the colours a student chose (looks.js) ----------
// A garden may come with o.look = { wall, roof, door, lamp, bloom, rose } (every part filled in by
// lookOf). The first choice of each part is the look the garden always had, and gives exactly the
// same picture. For the others the house keeps every one of its own colours, but moved: the hue
// turned and the strength scaled from the first choice's swatch to the chosen one, the lightness
// moved most in the middle tones and hardly at all near white or black, so trims stay pale, joints
// stay dark and every combination keeps the shading it was designed with.
// `HL` is the look of the house while it is being painted (null otherwise: every colour as it is).
let HL = null;
const HLook = () => HL, inLook = (look, fn) => { const was = HL; HL = look; try { return fn(); } finally { HL = was; } };
function hslOf(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d < 1e-6) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
function rgbOfHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, hh = (((h % 360) + 360) % 360) / 60, x = c * (1 - Math.abs(hh % 2 - 1)), m = l - c / 2;
  const [r, g, b] = hh < 1 ? [c, x, 0] : hh < 2 ? [x, c, 0] : hh < 3 ? [0, c, x] : hh < 4 ? [0, x, c] : hh < 5 ? [x, 0, c] : [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}
const hexHsl = h => hslOf(parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16));
// how to move a colour from the swatch `from` to the swatch `to` (both '#rrggbb'); kl scales how far the lightness goes
function shiftOf(from, to, kl, ks) {
  const f = hexHsl(from), t = hexHsl(to);
  return { dh: t[0] - f[0], ks: (f[1] > 0.01 ? t[1] / f[1] : 1) * (ks || 1), fl: f[2], dl: (t[2] - f[2]) * (kl == null ? 1 : kl) };
}
function shiftColour(sp, c) {
  let r, g, b, a = 1;
  if (c[0] === '#') { r = parseInt(c.slice(1, 3), 16); g = parseInt(c.slice(3, 5), 16); b = parseInt(c.slice(5, 7), 16); }
  else { const m = c.match(/[\d.]+/g); r = +m[0]; g = +m[1]; b = +m[2]; if (m.length > 3) a = +m[3]; }
  const [h, s, l] = hslOf(r, g, b), L = clamp(l + sp.dl * (l > sp.fl ? (1 - l) / (1 - sp.fl) : l / sp.fl));
  return css(rgbOfHsl(h + sp.dh, clamp(s * sp.ks), L), a);
}
// the moves for each choice; the dome starts from its own glazed teal, and the first roof keeps it
const pick0 = key => LOOKS[key].pick[0];
const SHIFTS = { wall: {}, roof: {}, dome: {}, door: {} };
for (const p of LOOKS.wall.pick.slice(1)) SHIFTS.wall[p.id] = shiftOf(pick0('wall').hex, p.hex, 0.9);
for (const p of LOOKS.roof.pick.slice(1)) { SHIFTS.roof[p.id] = shiftOf(pick0('roof').hex, p.hex, 1); SHIFTS.dome[p.id] = shiftOf('#3fa7a3', p.hex, 0.7, 1.05); }
for (const p of LOOKS.door.pick.slice(1)) SHIFTS.door[p.id] = shiftOf(pick0('door').hex, p.hex, 1);
const TONED = new Map();
// a colour of the house for one part ('wall', 'roof', 'dome' with the roof's choice, 'door'), in the look being painted
function tone(part, c) {
  if (!HL) return c;
  const id = HL[part === 'dome' ? 'roof' : part], sp = SHIFTS[part][id];
  if (!sp) return c;
  const k = part + id + c; let v = TONED.get(k);
  if (v === undefined) { v = shiftColour(sp, c); TONED.set(k, v); }
  return v;
}
const W = c => tone('wall', c), RF = c => tone('roof', c), DM = c => tone('dome', c), DR = c => tone('door', c);
// The glass of the lanterns. null is the first choice (amber): the colours as they always were.
// day: the side panes and the front pane unlit, lit: the same when lit, acc: the lozenge in the side
// panes, glow: the light it gives, flame: the outer flame seen through it.
const LAMPS = {
  amber: null,
  emerald: { day: [[104, 182, 142], [166, 220, 190]], lit: [[92, 230, 154], [196, 255, 220]], acc: [24, 128, 84], glow: [104, 236, 158], flame: [140, 244, 168] },
  ruby: { day: [[194, 78, 88], [226, 142, 146]], lit: [[255, 92, 92], [255, 182, 174]], acc: [146, 24, 42], glow: [255, 104, 94], flame: [255, 130, 104] },
  sapphire: { day: [[78, 124, 200], [152, 186, 232]], lit: [[96, 156, 255], [194, 220, 255]], acc: [30, 72, 168], glow: [112, 164, 255], flame: [156, 194, 255] },
  violet: { day: [[142, 106, 200], [192, 170, 232]], lit: [[178, 134, 255], [224, 204, 255]], acc: [92, 54, 166], glow: [178, 136, 255], flame: [204, 168, 255] },
  pearl: { day: [[222, 218, 206], [242, 240, 232]], lit: [[255, 246, 222], [255, 252, 242]], acc: [204, 158, 66], glow: [255, 238, 204], flame: [255, 232, 196] },
};
const lampOf = look => (look && LAMPS[look.lamp]) || null;
const lookOk = o => (o && o.look && typeof o.look === 'object' ? o.look : null);
// the part of a kept picture's name that says which colours it was painted in
// (nothing when every part is the first choice, so the old pictures are shared)
function lookKey(L, ...parts) {
  if (!L) return '';
  let k = ''; for (const p of parts) if (L[p] && LOOKS[p] && L[p] !== LOOKS[p].pick[0].id) k += '.' + p + '=' + L[p];
  return k && '|' + k;
}

// ---------- kept pictures ----------
// A built thing that is finished does not change from one moment to the next. So its still parts
// are painted once into a small picture of their own, as sharp as the screen needs just then, and
// afterwards only that picture is put down: many times cheaper, which matters on a phone. What
// moves (water, flames) is painted over it each time. A thing that is still being built (reveal
// under 1) is always painted afresh. `key` must name everything the still parts depend on.
const KEPT = new Map();
let keptPx = 0, keptTick = 0;
onForget(() => { KEPT.clear(); keptPx = 0; });
function kept(ctx, key, x0, y0, x1, y1, paint) {
  if (typeof ctx.getTransform !== 'function' || typeof document === 'undefined') return false;
  const m = ctx.getTransform(), sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
  if (!(sc > 0.02)) return false;
  const step = Math.ceil(Math.log2(sc) * 4 - 1e-4), res = Math.pow(2, step / 4), w = Math.ceil((x1 - x0) * res), h = Math.ceil((y1 - y0) * res);
  if (w * h > 4.2e6) return false;                                       // too big to keep: the caller paints it afresh
  const k = key + '@' + step;
  let e = KEPT.get(k);
  if (!e) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const c = cv.getContext('2d'); if (!c) return false;
    c.setTransform(res, 0, 0, res, -x0 * res, -y0 * res); paint(c); worn(c, w, h, res);
    e = { cv, px: w * h, used: 0 }; KEPT.set(k, e); keptPx += e.px;
    if (keptPx > 9e6 || KEPT.size > 120) {                               // forget the pictures that were used longest ago
      const old = [...KEPT].sort((a, b) => a[1].used - b[1].used);
      for (const [ok, oe] of old) { if (keptPx < 5e6 && KEPT.size < 80) break; if (oe === e) continue; KEPT.delete(ok); keptPx -= oe.px; oe.cv.width = oe.cv.height = 0; }
    }
  }
  e.used = ++keptTick;
  ctx.drawImage(e.cv, x0, y0, w / res, h / res);
  return true;
}

// ---------- pointed horseshoe arches ----------
const TH = Math.asin(1 / 3), AMAX = Math.PI / 2 + TH, POINT = 0.12;
// An arch whose opening is 2w wide at the springing line ys. Its curve swells a little past its
// feet and comes to a soft point; angles are measured from straight up, -AMAX at the left foot.
const archOf = (cx, ys, w) => { const R = w / Math.cos(TH); return { cx, ys, w, R, cy: ys - R / 3, top: ys - R / 3 - R * (1 + POINT) }; };
const archRad = (g, a, off) => { const k = 1 - Math.abs(a) / AMAX; return g.R * (1 + POINT * k * k) + off; };
function archLine(p, g, a0, a1, off, n, move) {
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, r = archRad(g, a, off), x = g.cx + Math.sin(a) * r, y = g.cy - Math.cos(a) * r; if (!i && move) p.moveTo(x, y); else p.lineTo(x, y); }
}
// the arch with straight sides down to a floor or sill: a doorway or a window
function archDoor(p, g, off, floor) { p.moveTo(g.cx - g.w - off, floor); p.lineTo(g.cx - g.w - off, g.ys); archLine(p, g, -AMAX, AMAX, off, 22, false); p.lineTo(g.cx + g.w + off, g.ys); p.lineTo(g.cx + g.w + off, floor); p.closePath(); }
function inArch(g, floor, x, y, off) {
  const dx = x - g.cx; if (y > floor) return false;
  if (y >= g.ys) return Math.abs(dx) <= g.w + off;
  return Math.hypot(dx, y - g.cy) <= archRad(g, Math.atan2(dx, g.cy - y), off);
}
// the ring of wedge stones round an arch: the whole ring, and every second stone for the other colour
function voussoirs(ring, odd, g, th, n) {
  archLine(ring, g, -AMAX, AMAX, th, 30, true); archLine(ring, g, AMAX, -AMAX, 0, 30, false); ring.closePath();
  for (let i = 1; i < n; i += 2) { const a0 = -AMAX + 2 * AMAX * i / n, a1 = -AMAX + 2 * AMAX * (i + 1) / n; archLine(odd, g, a0, a1, th, 3, true); archLine(odd, g, a1, a0, 0, 3, false); odd.closePath(); }
}

// ---------- stone and lattice, worked out once ----------
// The joints of dressed stone between x0 and x1, from y0 (top) down to y1, in rows about h high
// with stones about len long. `hole(x, y)` is true where there is no wall. Gives the joints to
// stroke and some stones to tint lighter or darker.
function coursing(R, x0, x1, y0, y1, h, len, hole) {
  const joints = P2(), lite = P2(), dark = P2(), rows = Math.max(1, Math.round((y1 - y0) / h)), hh = (y1 - y0) / rows, gone = hole || (() => false);
  const run = (xa, ya, xb, yb) => {                                      // the parts of a straight joint that lie on the wall
    const n = Math.max(1, Math.ceil(Math.hypot(xb - xa, yb - ya) / 1.5)); let on = false, lx = xa, ly = ya;
    for (let i = 0; i <= n; i++) { const x = xa + (xb - xa) * i / n, y = ya + (yb - ya) * i / n, ok = !gone(x, y); if (ok && !on) { joints.moveTo(x, y); on = true; } else if (!ok && on) { joints.lineTo(lx, ly); on = false; } lx = x; ly = y; }
    if (on) joints.lineTo(lx, ly);
  };
  for (let r = 0; r < rows; r++) {
    const yb = y1 - r * hh, yt = yb - hh;
    if (r < rows - 1) run(x0, yt, x1, yt);
    let x = x0 - (r % 2 ? len * 0.5 : 0) - R() * len * 0.2;
    while (x < x1) {
      const w = len * (0.8 + R() * 0.45), xa = Math.max(x0, x), xb = Math.min(x1, x + w), v = R();
      if (x > x0 + 1) run(x, yt, x, yb);
      if (xb - xa > 3 && v < 0.4 && !gone(xa + 0.5, yt + 0.5) && !gone(xb - 0.5, yt + 0.5) && !gone(xa + 0.5, yb - 0.5) && !gone(xb - 0.5, yb - 0.5) && !gone((xa + xb) / 2, (yt + yb) / 2)) (v < 0.2 ? lite : dark).rect(xa + 0.3, yt + 0.3, xb - xa - 0.6, hh - 0.6);
      x += w;
    }
  }
  return { joints, lite, dark };
}
function paintStone(ctx, s, w) { ctx.strokeStyle = W(JOINT); ctx.lineWidth = w || 0.6; ctx.stroke(s.joints); ctx.fillStyle = W(TINT_L); ctx.fill(s.lite); ctx.fillStyle = W(TINT_D); ctx.fill(s.dark); }
// A lattice of slanting bars through (ox, oy), `step` apart, kept only where `inside` says so.
function lattice(p, x0, y0, x1, y1, step, inside, ox, oy) {
  const span = Math.max(x1 - x0, y1 - y0) + step, K = Math.ceil(span / step) + 1;
  for (const dir of [1, -1]) for (let k = -K; k <= K; k++) {
    let on = false, lx = 0, ly = 0;
    for (let s = -span; s <= span; s += 0.3) {
      const x = ox + k * step + s, y = oy + dir * s, ok = x >= x0 && x <= x1 && y >= y0 && y <= y1 && inside(x, y);
      if (ok && !on) { p.moveTo(x, y); on = true; } else if (!ok && on) { p.lineTo(lx, ly); on = false; }
      lx = x; ly = y;
    }
    if (on) p.lineTo(lx, ly);
  }
}
// A tiled roof seen from the front: its eave at yE from -xE to xE, its top edge at yT from -xT to xT, n tiles along the eave.
function roofGeo(yE, yT, xE, xT, n) {
  const g = { base: P2(), pan: P2(), hi: P2(), tick: P2(), cap: P2(), hole: P2(), hip: P2(), yE, yT, xE, xT }, step = 2 * xE / n;
  const topAt = x => { const a = Math.abs(x); return a <= xT ? yT : yT + (yE - yT) * (a - xT) / (xE - xT); };
  quad(g.base, -xE, yE, -xT, yT, xT, yT, xE, yE);
  for (let i = 0; i <= n; i++) {
    const x = -xE + i * step, ty = topAt(x);
    if (i > 0 && i < n && yE - ty > 1.5) g.pan.rect(x - 0.85, ty + 0.4, 1.7, yE - ty - 0.4);                    // the hollows between the tiles
    if (i === n) break;
    const xc = x + step / 2, tc = topAt(xc), xh = x + step * 0.3, th = topAt(xh), r = step * 0.37;
    if (yE - th > 2) g.hi.rect(xh - 0.5, th + 0.8, 1, yE - th - 0.8);                                         // light along each tile
    for (let y = yE - 5 - (i % 2 ? 2.7 : 0); y > tc + 2; y -= 5.4) { g.tick.moveTo(x + 1.1, y - 0.9); g.tick.quadraticCurveTo(xc, y + 1.3, x + step - 1.1, y - 0.9); }   // where one tile laps the next
    g.cap.moveTo(xc + r, yE - 0.3); g.cap.arc(xc, yE - 0.3, r, 0, Math.PI); g.cap.closePath();                // the round tile ends along the eave
    g.hole.moveTo(xc + r * 0.5, yE + 0.2); g.hole.arc(xc, yE + 0.2, r * 0.5, 0, Math.PI); g.hole.closePath();
  }
  quad(g.hip, -xE - 0.9, yE, -xT - 0.7, yT - 0.9, -xT + 2.7, yT - 0.9, -xE + 3.3, yE);
  quad(g.hip, xE - 3.3, yE, xT - 2.7, yT - 0.9, xT + 0.7, yT - 0.9, xE + 0.9, yE);
  g.hip.rect(-xT - 0.7, yT - 1.7, 2 * xT + 1.4, 2);
  return g;
}
function paintRoof(ctx, g) {
  ctx.fillStyle = lg(ctx, 0, g.yT, 0, g.yE, 0, RF('#d98a5e'), 1, RF('#c46d44')); ctx.fill(g.base);
  ctx.fillStyle = RF('#a4553a'); ctx.fill(g.pan);
  ctx.fillStyle = RF('#eaa67b'); ctx.fill(g.hi);
  ctx.strokeStyle = RF('rgba(132,62,38,.5)'); ctx.lineWidth = 0.6; ctx.stroke(g.tick);
  ctx.fillStyle = RF('#e09468'); ctx.fill(g.hip);
  ctx.fillStyle = RF('#d07c51'); ctx.fill(g.cap); ctx.fillStyle = RF('#74382a'); ctx.fill(g.hole);
  ctx.fillStyle = RF('rgba(255,232,200,.55)'); ctx.fillRect(-g.xE, g.yE - 1.1, g.xE * 2, 0.8);
}

// the glass of a window between two heights: the day's blue, or warm with the lamps behind it
function glassOf(ctx, y0, y1, night) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, css(mix([58, 98, 118], [255, 206, 120], night))); g.addColorStop(1, css(mix([124, 164, 176], [255, 236, 176], night)));
  return g;
}
// a small hanging lantern, its ring at (0, 0)
function hangLamp(ctx, lit, lamp) {
  ctx.fillStyle = '#b8862b'; ctx.beginPath(); ctx.moveTo(-3.7, 4.3); ctx.quadraticCurveTo(-3.2, 1.5, 0, 0.3); ctx.quadraticCurveTo(3.2, 1.5, 3.7, 4.3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,236,170,.55)'; ctx.beginPath(); ctx.moveTo(-3, 4); ctx.quadraticCurveTo(-2.6, 1.9, -0.4, 0.8); ctx.quadraticCurveTo(-1.6, 2.2, -1.7, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = css(lamp ? mix(lamp.day[1], lamp.lit[1], lit) : mix([226, 216, 180], [255, 238, 176], lit)); ctx.beginPath(); ctx.moveTo(-3.2, 4.3); ctx.lineTo(3.2, 4.3); ctx.lineTo(2.3, 10.7); ctx.lineTo(-2.3, 10.7); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a5a1e'; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(-3.2, 4.3); ctx.lineTo(-2.3, 10.7); ctx.moveTo(3.2, 4.3); ctx.lineTo(2.3, 10.7); ctx.moveTo(-1.1, 4.3); ctx.lineTo(-0.8, 10.7); ctx.moveTo(1.1, 4.3); ctx.lineTo(0.8, 10.7); ctx.stroke();
  ctx.fillStyle = '#dcae45'; ctx.fillRect(-4, 3.8, 8, 1); ctx.fillRect(-2.8, 10.3, 5.6, 0.95);
  ctx.beginPath(); ctx.moveTo(-1.7, 11.2); ctx.lineTo(1.7, 11.2); ctx.lineTo(0, 13.7); ctx.closePath(); dot(ctx, 0, 14.3, 0.75); ctx.fill();
}

// ---------- the lantern on its post ----------
// A stone foot, a slim bronze post, and a six-sided lantern of brass and glass with a pierced cap.
// Its side panes hold a lozenge of coloured glass (four colours, by seed). The flame is painted
// apart, because it flickers.
const LAN_ACC = [[214, 66, 86], [52, 176, 168], [70, 122, 212], [238, 150, 40]];
// the head of the lantern is drawn a little larger than its own numbers, standing on the top of the post
const lanHead = (ctx, e) => { ctx.translate(0, -54); ctx.scale(1.12 * e, 1.12 * e); ctx.translate(0, 58); };
function paintLantern(ctx, r, lit, v, A, lamp) {
  const e0 = r < 1 ? back(seg(r, 0, 0.3)) : 1, e1 = r < 1 ? back(seg(r, 0.1, 0.5)) : 1, e2 = r < 1 ? back(seg(r, 0.45, 0.95)) : 1, k0 = Math.min(1, e0);
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  groundShadow(ctx, 2.5, 0.8, 15 * k0, 3.5 * k0, 0.3);
  ctx.save(); ctx.scale(e0, e0);                                         // the stone foot, two steps
  ctx.fillStyle = lg(ctx, -9, 0, 9, 0, 0, '#f1e2bc', 0.5, '#e2cc9c', 1, '#c4a876');
  ctx.fillRect(-9, -4.6, 18, 4.6); ctx.fillRect(-6.4, -10.2, 12.8, 4.3);
  ctx.fillStyle = '#fcf5e0'; ctx.beginPath(); quad(ctx, -9, -4.6, -7.8, -6, 7.8, -6, 9, -4.6); quad(ctx, -6.4, -10.2, -5.5, -11.3, 5.5, -11.3, 6.4, -10.2); ctx.fill();
  ctx.fillStyle = 'rgba(86,60,30,.25)'; ctx.fillRect(-6.4, -6.1, 12.8, 0.8); ctx.fillRect(-9, -0.9, 18, 0.9);
  ctx.restore();
  if (e1 > 0.01) {                                                       // the post, with its collar, knop and ring of brass
    ctx.save(); ctx.transform(1, 0, 0, e1, 0, -11 * (1 - e1));
    ctx.fillStyle = '#5c4c3a'; ctx.beginPath(); quad(ctx, -2.3, -11, -1.5, -54, 1.5, -54, 2.3, -11); ctx.fill();
    ctx.fillStyle = '#392f26'; ctx.beginPath(); quad(ctx, 0.5, -11, 0.4, -54, 1.5, -54, 2.3, -11); ctx.fill();
    ctx.fillStyle = '#a8916a'; ctx.beginPath(); quad(ctx, -1.7, -11, -1.05, -54, -0.5, -54, -0.9, -11); ctx.fill();
    ctx.fillStyle = '#c9952f'; ctx.fillRect(-3.6, -13.8, 7.2, 2.8); ctx.fillRect(-2.6, -53.6, 5.2, 1.6); ctx.beginPath(); ctx.ellipse(0, -34, 3.4, 2.4, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,190,.65)'; ctx.fillRect(-3.6, -13.8, 2.2, 1); ctx.beginPath(); ctx.ellipse(-1.2, -34.8, 1.2, 0.8, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(96,62,10,.4)'; ctx.fillRect(1.2, -13.8, 2.4, 2.8); ctx.fillRect(0.8, -53.6, 1.8, 1.6); ctx.beginPath(); ctx.ellipse(1.5, -33.5, 1.6, 1.5, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  if (e2 > 0.01) {                                                       // the lantern itself
    ctx.save(); lanHead(ctx, e2);
    ctx.fillStyle = '#5c4c3a'; ctx.beginPath(); ctx.moveTo(-1.5, -57.6); ctx.quadraticCurveTo(-2, -62, -6.2, -63.6); ctx.lineTo(6.2, -63.6); ctx.quadraticCurveTo(2, -62, 1.5, -57.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#392f26'; ctx.beginPath(); ctx.moveTo(0.4, -57.6); ctx.lineTo(1.6, -63.6); ctx.lineTo(6.2, -63.6); ctx.quadraticCurveTo(2, -62, 1.5, -57.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(lamp ? mix(lamp.day[0], lamp.lit[0], lit) : mix([196, 218, 210], [255, 222, 140], lit)); ctx.beginPath(); quad(ctx, -5.4, -64, -7.4, -80.8, 7.4, -80.8, 5.4, -64); ctx.fill();          // glass: the two slanting panes
    ctx.fillStyle = css(lamp ? mix(lamp.day[1], lamp.lit[1], lit) : mix([226, 240, 232], [255, 244, 198], lit)); ctx.beginPath(); quad(ctx, -2.7, -64, -3.7, -80.8, 3.7, -80.8, 2.7, -64); ctx.fill();          // and the one that faces us
    ctx.fillStyle = css([170, 150, 110], 0.22 * (1 - lit)); ctx.beginPath(); quad(ctx, 2.7, -64, 3.7, -80.8, 7.4, -80.8, 5.4, -64); ctx.fill();
    const acc = lamp ? lamp.acc : LAN_ACC[v];
    ctx.fillStyle = css(mix(mix(acc, [120, 120, 120], 0.2), mix(acc, [255, 240, 200], 0.25), lit)); ctx.beginPath();
    for (const x of [-4.75, 4.75]) { ctx.moveTo(x, -77.2); ctx.lineTo(x + 1.25, -72.4); ctx.lineTo(x, -67.6); ctx.lineTo(x - 1.25, -72.4); ctx.closePath(); }
    ctx.fill();
    ctx.fillStyle = css([255, 255, 255], 0.5 * (1 - lit)); ctx.beginPath(); quad(ctx, -1.9, -66, -2.7, -79, -1.5, -79, -0.9, -66); ctx.fill();
    ctx.fillStyle = '#f4ead0'; ctx.fillRect(-0.9, -67.4, 1.8, 3.2);                                                    // the candle
    ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 0.75; ctx.beginPath();
    for (const [a, b] of [[-5.4, -7.4], [-2.7, -3.7], [2.7, 3.7], [5.4, 7.4]]) { ctx.moveTo(a, -64); ctx.lineTo(b, -80.8); }
    ctx.stroke();
    ctx.lineWidth = 0.4; ctx.beginPath(); for (const x of [-4.75, 4.75]) { ctx.moveTo(x * 1.12, -80.8); ctx.lineTo(x, -77.2); ctx.moveTo(x, -67.6); ctx.lineTo(x * 0.87, -64); } ctx.stroke();
    ctx.fillStyle = '#b8862b'; ctx.beginPath();                                                                      // a fret of small points under the top rail
    for (let i = 0; i < 6; i++) { const x = -7.2 + i * 2.4; ctx.moveTo(x, -80.5); ctx.lineTo(x + 2.4, -80.5); ctx.lineTo(x + 1.2, -78.3); ctx.closePath(); }
    ctx.fill();
    ctx.fillStyle = '#d2a13a'; ctx.fillRect(-6.3, -65.2, 12.6, 1.7); ctx.fillRect(-8, -81.8, 16, 1.6); ctx.fillRect(-9.2, -83.3, 18.4, 1.5);
    ctx.fillStyle = 'rgba(255,240,190,.65)'; ctx.fillRect(-9.2, -83.3, 6, 0.6); ctx.fillRect(-6.3, -65.2, 4, 0.6);
    ctx.fillStyle = 'rgba(96,62,10,.4)'; ctx.fillRect(3.4, -65.2, 2.9, 1.7); ctx.fillRect(4.2, -81.8, 3.8, 1.6); ctx.fillRect(5, -83.3, 4.2, 1.5);
    ctx.fillStyle = '#5c4c3a'; ctx.beginPath(); ctx.moveTo(-7.7, -83.3); ctx.bezierCurveTo(-7.2, -87.4, -2.2, -86.6, -1.2, -90.2); ctx.lineTo(1.2, -90.2); ctx.bezierCurveTo(2.2, -86.6, 7.2, -87.4, 7.7, -83.3); ctx.closePath(); ctx.fill();     // the cap
    ctx.fillStyle = '#392f26'; ctx.beginPath(); ctx.moveTo(1.6, -83.3); ctx.bezierCurveTo(1.4, -86, 0.9, -88, 0.5, -90.2); ctx.lineTo(1.2, -90.2); ctx.bezierCurveTo(2.2, -86.6, 7.2, -87.4, 7.7, -83.3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(190,166,122,.6)'; ctx.beginPath(); ctx.moveTo(-6.6, -83.6); ctx.bezierCurveTo(-6.2, -86.6, -2.6, -86.2, -1.3, -89.2); ctx.bezierCurveTo(-2.4, -86.2, -5, -85.6, -5.2, -83.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = css(mix([36, 28, 22], [255, 228, 150], lit)); ctx.beginPath(); for (const [x, y] of [[-4.6, -84.7], [-2.4, -85.4], [0, -85.7], [2.4, -85.4], [4.6, -84.7], [-1.1, -87.3], [1.1, -87.3]]) dot(ctx, x, y, 0.55); ctx.fill();   // its small holes
    ball(ctx, 0, -91.7, 1.85, '#f0c65a', '#b17f22', 'rgba(255,250,220,.85)');
    ctx.fillStyle = '#d2a13a'; ctx.beginPath(); lens(ctx, 0, -93, 0, -1, 2.6, 0.6); ctx.fill();
    ctx.restore();
  }
}
export function drawLantern(ctx, o) {
  o = o || {};
  const r = clamp(num(o.reveal, 1)), lit = clamp(num(o.lit, 0)), t = num(o.t, 0), sd = num(o.seed, 0), emit = typeof o.emit === 'function' ? o.emit : NO;
  if (r <= 0.001) return { h: 0 };
  // o.look.lamp: the colour of the glass and of its light; o.flare 0..1: a tap makes the flame swell and the light widen
  const look = lookOk(o), lamp = lampOf(look), flare = clamp(num(o.flare, 0));
  const v = ((Math.floor(sd + 1e-6) % 4) + 4) % 4, lq = Math.round(lit * 6), A = ctx.globalAlpha;
  ctx.save();
  if (!(r >= 1 && kept(ctx, 'lantern|' + v + '|' + lq + lookKey(look, 'lamp'), -18, -97, 20, 6, c => paintLantern(c, 1, lq / 6, v, 1, lamp)))) paintLantern(ctx, r, lit, v, A, lamp);
  const rk = r < 1 ? seg(r, 0.85, 1) : 1, on = lit * rk, burn = Math.max(on, flare * rk);
  if (burn > 0.02) {                                                     // the flame, and its light
    const fl = flick(t, sd), lean = Math.sin(t * 2.3 + sd * 3.1) * 0.5 + Math.sin(t * 5.2 + sd) * 0.12,      /* a flame in still air: it sways slowly, it does not jitter */ h = 6.6 * (0.55 + 0.45 * fl) * (0.4 + 0.6 * burn) * (1 + 0.75 * flare), wd = 1 + 0.45 * flare;
    ctx.save(); lanHead(ctx, 1);
    if (flare > 0.01) {                                                  // a halo in the glass round the swollen flame
      const hg = ctx.createRadialGradient(0, -70, 0, 0, -70, 7.5);
      hg.addColorStop(0, css(lamp ? lamp.lit[1] : [255, 244, 198], 0.85 * flare)); hg.addColorStop(1, css(lamp ? lamp.lit[0] : [255, 222, 140], 0));
      ctx.fillStyle = hg; ctx.beginPath(); quad(ctx, -5.4, -64, -7.4, -80.8, 7.4, -80.8, 5.4, -64); ctx.fill();
    }
    ctx.fillStyle = css(lamp ? lamp.flame : [255, 170, 60], 0.9 * burn); ctx.beginPath(); ctx.moveTo(-1.45 * wd, -68.3); ctx.quadraticCurveTo(-1.9 * wd, -70.6, lean, -68.3 - h); ctx.quadraticCurveTo(1.9 * wd, -70.6, 1.45 * wd, -68.3); ctx.quadraticCurveTo(0, -66.9, -1.45 * wd, -68.3); ctx.fill();
    ctx.fillStyle = css([255, 250, 214], burn); ctx.beginPath(); ctx.moveTo(-0.8 * wd, -68.2); ctx.quadraticCurveTo(-1 * wd, -69.6, lean * 0.5, -68.2 - h * 0.62); ctx.quadraticCurveTo(1 * wd, -69.6, 0.8 * wd, -68.2); ctx.quadraticCurveTo(0, -67.5, -0.8 * wd, -68.2); ctx.fill();
    ctx.restore();
    emit(0, -70.5, 100 * (0.94 + 0.06 * fl) * (1 + 0.8 * flare), lamp ? lamp.glow : [255, 196, 110], Math.min(0.9, (0.58 * on + 0.24 * flare) * fl)); emit(0, -70.5, 10 * (1 + flare), [255, 244, 210], 0.5 * burn);
  }
  ctx.restore();
  return { h: 95 * r };
}

// ---------- the small fountain ----------
// An eight-sided basin with a band of tiles, a stem, a shallow bowl and a bud on top. The stone is
// still; the water is painted apart: a jet that opens like an umbrella, threads falling from the
// bowl, rings where they land, and glints.
const oct = (rx, ry, cy) => Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 + k * Math.PI / 4; return [Math.cos(a) * rx, cy + Math.sin(a) * ry]; });
function polyTo(p, pts) { pts.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); }
const FOU_BAND = ['#2f62a3', '#2a8f8c', '#bf5f3c'];
// o.look.pool (looks.js): one colour for the band of every fountain; 'mixed' (or none) keeps the three
const POOL_LOOK = { blue: '#2f62a3', teal: '#2a8f8c', terracotta: '#bf5f3c', green: '#3b7d52' };
let FG = null;
function fountainGeo() {
  if (FG) return FG;
  const G = FG = { face: [P2(), P2(), P2()], band: P2(), dia: P2(), rim: P2(), water: P2(), inner: P2(), streak: P2(), under: P2(), foot: P2(), edge: P2() };
  const top = oct(56, 12, -15.5), H = 11, inn = oct(49.5, 10.3, -15.3);
  for (let k = 0; k < 3; k++) {                                           // the three sides that face us: right, front, left
    const a = top[k], b = top[k + 1];
    quad(G.face[k], a[0], a[1], b[0], b[1], b[0], b[1] + H, a[0], a[1] + H);
    quad(G.under, a[0], a[1], b[0], b[1], b[0], b[1] + 1.5, a[0], a[1] + 1.5); quad(G.foot, a[0], a[1] + H - 2, b[0], b[1] + H - 2, b[0], b[1] + H, a[0], a[1] + H);
    if (k) { G.edge.moveTo(a[0], a[1] + 1.5); G.edge.lineTo(a[0], a[1] + H); }
    const L = (f, dy) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + dy], q0 = L(0.07, 3.4), q1 = L(0.93, 3.4), q2 = L(0.93, 7.6), q3 = L(0.07, 7.6);
    quad(G.band, q0[0], q0[1], q1[0], q1[1], q2[0], q2[1], q3[0], q3[1]);
    const n = k === 1 ? 7 : 4, w = Math.abs(b[0] - a[0]) / n * 0.3;
    for (let i = 0; i < n; i++) { const c = L(0.07 + 0.86 * (i + 0.5) / n, 5.5); G.dia.moveTo(c[0], c[1] - 1.6); G.dia.lineTo(c[0] + w, c[1]); G.dia.lineTo(c[0], c[1] + 1.6); G.dia.lineTo(c[0] - w, c[1]); G.dia.closePath(); }
  }
  polyTo(G.rim, top); polyTo(G.water, inn);
  G.inner.moveTo(inn[3][0], inn[3][1]); for (const k of [4, 5, 6, 7, 0]) G.inner.lineTo(inn[k][0], inn[k][1]);            // the far inside of the wall, above the water
  for (const k of [0, 7, 6, 5, 4, 3]) G.inner.lineTo(inn[k][0] * 0.985, inn[k][1] + (k === 0 || k === 3 ? 0 : 2.6)); G.inner.closePath();
  for (const [x, y, w] of [[-30, -17.5, 9], [18, -20, 7], [-8, -9.5, 12], [26, -11.5, 8], [-36, -12.5, 6]]) oval(G.streak, x, y, w, 0.55, 0);
  return G;
}
function paintFountain(ctx, r, v, A, band) {
  const G = fountainGeo(), e0 = r < 1 ? back(seg(r, 0, 0.4)) : 1, e1 = r < 1 ? back(seg(r, 0.3, 0.78)) : 1, wl = r < 1 ? seg(r, 0.55, 0.9) : 1, k0 = Math.min(1, e0);
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  groundShadow(ctx, 5, 0.5, 66 * k0, 12 * k0, 0.3);
  ctx.save(); ctx.globalAlpha = A * Math.min(1, e0 * 3); ctx.translate(0, 2); ctx.scale(0.5 + 0.5 * e0, e0); ctx.translate(0, -2);
  ctx.fillStyle = '#c8ad7c'; ctx.fill(G.face[0]); ctx.fillStyle = '#e6d3a8'; ctx.fill(G.face[1]); ctx.fillStyle = '#f6ead0'; ctx.fill(G.face[2]);
  ctx.fillStyle = band || FOU_BAND[v]; ctx.fill(G.band); ctx.fillStyle = '#f6f1e2'; ctx.fill(G.dia);
  ctx.fillStyle = 'rgba(255,251,236,.4)'; ctx.fill(G.foot);
  ctx.fillStyle = 'rgba(30,24,50,.2)'; ctx.fill(G.face[0]);
  ctx.fillStyle = 'rgba(86,60,30,.28)'; ctx.fill(G.under); ctx.strokeStyle = 'rgba(126,92,48,.3)'; ctx.lineWidth = 0.5; ctx.stroke(G.edge);
  ctx.fillStyle = '#fcf6e3'; ctx.fill(G.rim);
  ctx.fillStyle = lg(ctx, -56, 0, 56, 0, 0, 'rgba(150,118,70,0)', 0.45, 'rgba(150,118,70,0)', 1, 'rgba(150,118,70,.34)'); ctx.fill(G.rim);
  ctx.fillStyle = '#b39c70'; ctx.fill(G.water);
  ctx.globalAlpha = A * Math.min(1, e0 * 3) * wl;
  ctx.fillStyle = lg(ctx, 0, -26, 0, -5, 0, '#4a98bd', 1, '#95d3e5'); ctx.fill(G.water);
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill(G.streak);
  ctx.globalAlpha = A * Math.min(1, e0 * 3);
  ctx.fillStyle = '#b39c70'; ctx.fill(G.inner);
  ctx.strokeStyle = 'rgba(110,84,48,.4)'; ctx.lineWidth = 0.5; ctx.stroke(G.water);
  ctx.restore();
  if (e1 > 0.01) {                                                       // the stem, the bowl and the bud, lit from the left
    ctx.save(); ctx.transform(1, 0, 0, e1, 0, -13 * (1 - e1));
    ctx.fillStyle = 'rgba(30,60,90,.22)'; ctx.beginPath(); ctx.ellipse(2.5, -12.9, 12, 2.6, 0, 0, TAU); ctx.fill();
    const stem = p => { p.moveTo(-7, -13); p.bezierCurveTo(-8.6, -17, -7.5, -21.5, -3.6, -25); p.bezierCurveTo(-2.6, -27.2, -2.8, -29.4, -4.8, -32); p.lineTo(4.8, -32); p.bezierCurveTo(2.8, -29.4, 2.6, -27.2, 3.6, -25); p.bezierCurveTo(7.5, -21.5, 8.6, -17, 7, -13); p.closePath(); };
    ctx.fillStyle = '#efe0b9'; ctx.beginPath(); stem(ctx); ctx.fill();
    ctx.fillStyle = 'rgba(120,92,52,.34)'; ctx.beginPath(); ctx.moveTo(1.5, -13); ctx.bezierCurveTo(2.4, -18, 2.2, -22, 0.8, -25); ctx.bezierCurveTo(0.4, -27.5, 0.6, -29.6, 1.2, -32); ctx.lineTo(4.8, -32); ctx.bezierCurveTo(2.8, -29.4, 2.6, -27.2, 3.6, -25); ctx.bezierCurveTo(7.5, -21.5, 8.6, -17, 7, -13); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,253,242,.7)'; ctx.beginPath(); ctx.ellipse(-4.5, -18.6, 1.2, 3.8, 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f6ead0'; ctx.fillRect(-5.2, -26.4, 10.4, 1.5); ctx.fillStyle = 'rgba(120,92,52,.3)'; ctx.fillRect(1, -26.4, 4.2, 1.5);
    // the bowl: its underside, its rim, its water
    ctx.fillStyle = lg(ctx, -25, 0, 25, 0, 0, '#f6ead0', 0.5, '#dcc898', 1, '#b79c6c'); ctx.beginPath(); ctx.moveTo(-25, -41); ctx.bezierCurveTo(-23, -35.5, -13, -32.4, -4.8, -31.8); ctx.lineTo(4.8, -31.8); ctx.bezierCurveTo(13, -32.4, 23, -35.5, 25, -41); ctx.ellipse(0, -41, 25, 5.2, 0, 0, Math.PI, false); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(90,64,34,.22)'; ctx.beginPath(); ctx.moveTo(-21, -36.6); ctx.bezierCurveTo(-13, -32.6, 13, -32.6, 21, -36.6); ctx.bezierCurveTo(13, -31.2, -13, -31.2, -21, -36.6); ctx.fill();
    ctx.fillStyle = '#fcf6e3'; ctx.beginPath(); ctx.ellipse(0, -41, 25, 5.2, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#b39c70'; ctx.beginPath(); ctx.ellipse(0, -40.9, 22, 4.2, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = A * wl; ctx.fillStyle = lg(ctx, 0, -45, 0, -37, 0, '#4a98bd', 1, '#95d3e5'); ctx.beginPath(); ctx.ellipse(0, -40.2, 21.4, 3.6, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = A;
    // the bud
    ctx.fillStyle = '#efe0b9'; ctx.beginPath(); ctx.moveTo(-2.6, -40.2); ctx.bezierCurveTo(-4.6, -43, -3.4, -46.5, -1.3, -48.2); ctx.lineTo(-2.3, -50); ctx.lineTo(2.3, -50); ctx.lineTo(1.3, -48.2); ctx.bezierCurveTo(3.4, -46.5, 4.6, -43, 2.6, -40.2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(120,92,52,.34)'; ctx.beginPath(); ctx.moveTo(0.8, -40.2); ctx.bezierCurveTo(1.6, -43, 1.2, -46.5, 0.5, -48.2); ctx.lineTo(0.6, -50); ctx.lineTo(2.3, -50); ctx.lineTo(1.3, -48.2); ctx.bezierCurveTo(3.4, -46.5, 4.6, -43, 2.6, -40.2); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
// a point on the bent line from (x0, y0) past (cx, cy) to (x1, y1)
const bend = (x0, y0, cx, cy, x1, y1, u) => { const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u; return [a * x0 + b * cx + c * x1, a * y0 + b * cy + c * y1]; };
const FALL = [0.3, 0.95, 1.5708, 2.19, 2.84];
// g 0..1 is a burst (a tap): the jet leaps higher, opens wider, with more drops, and the rings are stronger
function fountainWater(ctx, f, t, ph, A, g, wd) {
  g = g || 0; wd = wd || 0;
  ctx.lineCap = 'round'; ctx.save(); if (wd) ctx.transform(1, 0, -wd, 1, -wd * 49.6, 0);                               // the wind leans the jet over (wd: to the right), from its spout up
  const top = -50 - 15.5 * f * (0.95 + 0.05 * Math.sin(t * 7.3 + ph)) * (1 + 1.6 * g), W = [232, 247, 253];
  ctx.strokeStyle = css(W, 0.8 * f); ctx.lineWidth = 1.5 * (1 + 0.5 * g); ctx.beginPath(); ctx.moveTo(0, -49.6); ctx.lineTo(0, top + 1.5); ctx.stroke();
  ctx.strokeStyle = css(W, 0.45 * f); ctx.lineWidth = 0.75; ctx.beginPath();                                          // the jet opens like an umbrella and falls into the bowl
  const arcs = [];
  for (let i = 0; i < 6; i++) { const d = (i < 3 ? -1 : 1) * (5.5 + (i % 3) * 5.2) * (0.5 + 0.5 * f) * (1 + 0.55 * g), a = [0, top + 1.5, d * 0.8, top - 2.5 - 4 * g, d, -40.6 + ((i % 3) - 1) * 1.1]; arcs.push(a); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[2], a[3], a[4], a[5]); }
  ctx.stroke();
  ctx.fillStyle = css([248, 253, 255], 0.9 * f); ctx.beginPath();
  const nk = 3 + Math.round(3 * g);
  arcs.forEach((a, i) => { for (let k = 0; k < nk; k++) { const u = (t * 1.25 + k / nk + i * 0.173 + ph) % 1, p = bend(a[0], a[1], a[2], a[3], a[4], a[5], u); dot(ctx, p[0], p[1], 0.5 + 0.22 * ((i + k) % 2)); } });
  dot(ctx, 0, top + 1.2, 1.25);
  if (g > 0.01) spray(ctx, 0, top, 26 * g, 5, -41, t, ph, Math.round(16 * g));
  ctx.fill(); ctx.restore();
  // threads of water from the rim of the bowl down to the basin, drops running along them, and the rings where they land
  const falls = FALL.map(a => { const c = Math.cos(a), s = Math.sin(a); return [25.2 * c, -41 + 5.2 * s, 30.5 * c + 4 * wd, -41.6 + 5.2 * s, 29.5 * c + 9 * wd, -13 + 6 * s]; });
  ctx.save(); ctx.clip(fountainGeo().water);                                                                          // on the water of the basin: rings where the threads land, slow wide rings, glints
  ctx.lineWidth = 0.6;
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = css([255, 255, 255], Math.min(1, (pass ? 0.28 : 0.7) * f * (1 + 0.4 * g))); ctx.beginPath();
    falls.forEach((a, i) => { const u = (t * 1.3 + i * 0.37 + ph) % 1; if ((u >= 0.5) === !!pass) { const rx = (1.2 + u * 7.5) * (1 + 0.5 * g); ctx.moveTo(a[4] + rx, a[5]); ctx.ellipse(a[4], a[5], rx, rx * 0.22, 0, 0, TAU); } });
    ctx.stroke();
  }
  for (let i = 0; i < 2 + (g > 0.01 ? 1 : 0); i++) { const n = g > 0.01 ? 3 : 2, u = (t * 0.35 * (1 + 0.8 * g) + i / n + ph) % 1, rx = 31 + u * 16 * (1 + 0.4 * g); ctx.strokeStyle = css([255, 255, 255], 0.32 * (1 - u) * f * (1 + 1.2 * g)); ctx.lineWidth = 0.6 * (1 + 0.6 * g); ctx.beginPath(); ctx.ellipse(0, -13, rx, rx * 0.21, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = css([255, 255, 255], 0.85); ctx.beginPath();
  for (let i = 0; i < 6; i++) { const k = Math.sin(t * 2.6 + i * 2.1 + ph) * (0.35 + 0.65 * f); if (k > 0.2) { const a = 0.5 + i * 1.03, x = Math.cos(a) * 38, y = -13.6 + Math.sin(a) * 7; ctx.moveTo(x + 2.4 * k, y); ctx.ellipse(x, y, 2.4 * k, 0.5 * k, 0, 0, TAU); } }
  ctx.fill(); ctx.restore();
  ctx.strokeStyle = css(W, 0.5 * f); ctx.lineWidth = 1.25 * (0.4 + 0.6 * f) * (1 + 0.6 * g); ctx.beginPath(); for (const a of falls) { ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(a[2], a[3], a[4], a[5]); } ctx.stroke();
  ctx.fillStyle = css([250, 254, 255], 0.9 * f); ctx.beginPath();
  falls.forEach((a, i) => { for (let k = 0; k < 4; k++) { const u = (t * 1.5 + k / 4 + i * 0.29 + ph) % 1, p = bend(a[0], a[1], a[2], a[3], a[4], a[5], u); ctx.moveTo(p[0] + 0.6, p[1]); ctx.ellipse(p[0], p[1], 0.6, 0.6 + u * 0.9, 0, 0, TAU); } });
  if (g > 0.01) spray(ctx, 0, -42, 44 * g, 6, -14, t * 1.2, ph + 0.5, Math.round(12 * g));   // and drops thrown over the rim of the bowl into the basin
  ctx.fill();
}
// n drops thrown up from (x0, y0) to either side, up to w away, landing at the height y1
function spray(ctx, x0, y0, w, up, y1, t, ph, n) {
  for (let i = 0; i < n; i++) {
    const h = frac(i * 0.6180339 + 0.31), s = i % 2 ? 1 : -1, u = frac(t * (0.8 + 0.3 * h) + h + ph), x = x0 + s * w * (0.35 + 0.65 * h) * u, y = y0 + (y1 - y0) * u * u - up * 4 * u * (1 - u), r = 0.55 + 0.35 * (1 - u) * h;
    ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 1.3, 0, 0, TAU);
  }
}
export function drawFountain(ctx, o) {
  o = o || {};
  const r = clamp(num(o.reveal, 1)), flow = clamp(num(o.flow, 1)), t = num(o.t, 0), sd = num(o.seed, 0);
  if (r <= 0.001) return { h: 0 };
  const v = ((Math.floor(sd + 1e-6) % 3) + 3) % 3, A = ctx.globalAlpha, lk = lookOk(o), pc = lk && POOL_LOOK[lk.pool] ? lk.pool : '', band = pc ? POOL_LOOK[pc] : null;
  ctx.save();
  if (!(r >= 1 && kept(ctx, 'fountain|' + v + (pc ? '|' + pc : ''), -66, -54, 76, 14, c => paintFountain(c, 1, v, 1, band)))) paintFountain(ctx, r, v, A, band);
  const rk = r < 1 ? seg(r, 0.85, 1) : 1, gush = clamp(num(o.gush, 0)) * rk, f = Math.max(flow * rk, gush);   // o.gush 0..1: a tap, a burst of water
  if (f > 0.02) fountainWater(ctx, f, t, sd * 1.7, A, gush, clamp(num(o.blow, 0), -1, 1));   // o.blow -1..1: the wind, and which way
  ctx.restore();
  return { h: 52 * r + 18 * f * (1 + 1.6 * gush) };
}

// ---------- the features of the lands ----------
// the low light beside a path: a stone foot, a short post, a small lantern under a pointed cap
function paintPathlight(ctx, r, lit, lamp) {
  const e = r < 1 ? back(r) : 1, k = Math.min(1, e);
  groundShadow(ctx, 1.5, 0.5, 8.5 * k, 2.2 * k, 0.3);
  ctx.save(); ctx.scale(0.4 + 0.6 * e, e);
  ctx.fillStyle = lg(ctx, -4.6, 0, 4.6, 0, 0, '#f1e2bc', 0.5, '#e2cc9c', 1, '#c4a876'); ctx.fillRect(-4.6, -3.2, 9.2, 3.2);
  ctx.fillStyle = '#fcf5e0'; ctx.beginPath(); quad(ctx, -4.6, -3.2, -3.8, -4.2, 3.8, -4.2, 4.6, -3.2); ctx.fill();
  ctx.fillStyle = '#5c4c3a'; ctx.fillRect(-1.5, -14.6, 3, 10.6); ctx.fillStyle = '#392f26'; ctx.fillRect(0.3, -14.6, 1.2, 10.6); ctx.fillStyle = '#a8916a'; ctx.fillRect(-1.1, -14.6, 0.6, 10.6);
  ctx.fillStyle = '#c9952f'; ctx.fillRect(-2.3, -5.6, 4.6, 1.5); ctx.fillRect(-4.3, -15.6, 8.6, 1.4);
  ctx.fillStyle = css(lamp ? mix(lamp.day[0], lamp.lit[0], lit) : mix([198, 220, 212], [255, 226, 146], lit)); ctx.beginPath(); quad(ctx, -3.4, -15.6, -4.3, -22.6, 4.3, -22.6, 3.4, -15.6); ctx.fill();       // glass
  ctx.fillStyle = css(lamp ? mix(lamp.day[1], lamp.lit[1], lit) : mix([228, 240, 232], [255, 247, 206], lit)); ctx.beginPath(); quad(ctx, -1.6, -15.6, -2.1, -22.6, 2.1, -22.6, 1.6, -15.6); ctx.fill();
  if (lit > 0.03) { ctx.fillStyle = css([255, 252, 232], lit); ctx.beginPath(); ctx.ellipse(0, -18.4, 0.9, 2, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 0.55; ctx.beginPath(); for (const [a, b] of [[-3.4, -4.3], [-1.6, -2.1], [1.6, 2.1], [3.4, 4.3]]) { ctx.moveTo(a, -15.6); ctx.lineTo(b, -22.6); } ctx.stroke();
  ctx.fillStyle = '#d2a13a'; ctx.fillRect(-5.4, -23.7, 10.8, 1.3);
  ctx.fillStyle = '#5c4c3a'; ctx.beginPath(); ctx.moveTo(-4.9, -23.7); ctx.quadraticCurveTo(-1.6, -24.6, -0.7, -28.2); ctx.lineTo(0.7, -28.2); ctx.quadraticCurveTo(1.6, -24.6, 4.9, -23.7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#392f26'; ctx.beginPath(); ctx.moveTo(1, -23.7); ctx.lineTo(0.3, -28.2); ctx.lineTo(0.7, -28.2); ctx.quadraticCurveTo(1.6, -24.6, 4.9, -23.7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = css(mix([36, 28, 22], [255, 228, 150], lit)); ctx.beginPath(); dot(ctx, -2, -24.6, 0.42); dot(ctx, 0, -25.2, 0.42); dot(ctx, 2, -24.6, 0.42); ctx.fill();
  ball(ctx, 0, -29.2, 1.25, '#f0c65a', '#b17f22', 'rgba(255,250,220,.85)');
  ctx.fillStyle = 'rgba(255,240,190,.6)'; ctx.fillRect(-5.4, -23.7, 3.4, 0.5); ctx.fillStyle = 'rgba(96,62,10,.4)'; ctx.fillRect(2.6, -23.7, 2.8, 1.3); ctx.fillRect(2.2, -15.6, 2.1, 1.4);
  ctx.restore();
}
function featPathlight(ctx, o, r, A) {
  const lit = clamp(num(o.lit, 0)), lq = Math.round(lit * 6), look = lookOk(o), lamp = lampOf(look), flare = clamp(num(o.flare, 0));
  if (!(r >= 1 && kept(ctx, 'pathlight|' + lq + lookKey(look, 'lamp'), -10, -32, 12, 4, c => paintPathlight(c, 1, lq / 6, lamp)))) paintPathlight(ctx, r, lit, lamp);
  const rk = r < 1 ? seg(r, 0.8, 1) : 1, on = lit * rk;
  if (flare * rk > 0.01) {                                               // a tap: the flame swells inside the glass
    const f = flare * rk, fl = flick(num(o.t, 0), num(o.seed, 0) + 3), e = r < 1 ? back(r) : 1;
    ctx.save(); ctx.scale(0.4 + 0.6 * e, e);
    const hg = ctx.createRadialGradient(0, -19, 0, 0, -19, 5);
    hg.addColorStop(0, css(lamp ? lamp.lit[1] : [255, 247, 206], 0.9 * f)); hg.addColorStop(1, css(lamp ? lamp.lit[0] : [255, 226, 146], 0));
    ctx.fillStyle = hg; ctx.beginPath(); quad(ctx, -3.4, -15.6, -4.3, -22.6, 4.3, -22.6, 3.4, -15.6); ctx.fill();
    ctx.fillStyle = css(lamp ? lamp.flame : [255, 180, 80], 0.9 * f); ctx.beginPath(); ctx.ellipse(0, -18.6 - f * 0.6, 1.3 + 0.5 * f, (2.4 + 1.4 * f) * fl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = css([255, 252, 232], f); ctx.beginPath(); ctx.ellipse(0, -18.4 - f * 0.4, 0.8, (1.5 + 0.8 * f) * fl, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  const burn = Math.max(on, flare * rk);
  if (burn > 0.02) { const fl = flick(num(o.t, 0), num(o.seed, 0)); o.emit(0, -19, 55 * (1 + 0.8 * flare), lamp ? lamp.glow : [255, 200, 120], (0.5 * on + 0.22 * flare) * (0.9 + 0.1 * fl)); o.emit(0, -19, 5.5 * (1 + flare), CORE, 0.5 * burn); }
  return { h: 30 * r };
}

// The small stone bridge over the stream, seen from its side: a humped road between two low walls,
// one round arch with the water passing under, a small lamp on each end post.
let BG = null;
const deckY = x => -22 * (1 - (x / 74) * (x / 74));
function bridgeGeo() {
  if (BG) return BG;
  const G = BG = { side: P2(), far: P2(), wall: P2(), cope: P2(), copeF: P2(), ring: P2(), odd: P2(), hole: P2(), posts: P2(), postS: P2(), postT: P2(), moss: P2(), tuftD: P2(), tuftL: P2() }, R = rng(5309);
  const AX = 2, AW = 25, AH = 15, N = 36;
  const hole = (p, grow) => { p.moveTo(AX - AW - grow, 1.5); for (let i = 0; i <= 24; i++) { const a = Math.PI * (1 - i / 24); p.lineTo(AX + Math.cos(a) * (AW + grow), -Math.sin(a) * (AH + grow)); } p.lineTo(AX + AW + grow, 1.5); p.closePath(); };
  const inHole = (x, y, grow) => { const dx = (x - AX) / (AW + grow), dy = y / (AH + grow); return y > -0.01 ? Math.abs(x - AX) < AW + grow : dx * dx + dy * dy < 1; };
  // the near side: from the road down to the ground, with the arch cut out
  G.side.moveTo(-74, 1.5); for (let i = 0; i <= N; i++) { const x = -74 + 148 * i / N; G.side.lineTo(x, deckY(x) - 0.5); } G.side.lineTo(74, 1.5); G.side.closePath(); hole(G.side, 0);
  hole(G.hole, 0);
  // the stones round the arch
  for (let i = 0; i < 13; i++) { const a0 = Math.PI * (1 - i / 13), a1 = Math.PI * (1 - (i + 1) / 13), p = i % 2 ? G.odd : G.ring;
    p.moveTo(AX + Math.cos(a0) * AW, -Math.sin(a0) * AH); p.lineTo(AX + Math.cos(a0) * (AW + 5.5), -Math.sin(a0) * (AH + 5.5)); p.lineTo(AX + Math.cos(a1) * (AW + 5.5), -Math.sin(a1) * (AH + 5.5)); p.lineTo(AX + Math.cos(a1) * AW, -Math.sin(a1) * AH); p.closePath(); }
  G.stone = coursing(R, -74, 74, -24, 1.5, 5.6, 15, (x, y) => y < deckY(x) + 0.6 || inHole(x, y, 5.5));
  // the low walls along the road (the far one shows above the near one), and their coping
  const strip = (p, up0, up1, dy, k) => { for (let i = 0; i <= N; i++) { const x = (-70 + 140 * i / N) * k, y = deckY(x / k) * k - up1 + dy; if (i) p.lineTo(x, y); else p.moveTo(x, y); } for (let i = N; i >= 0; i--) { const x = (-70 + 140 * i / N) * k; p.lineTo(x, deckY(x / k) * k - up0 + dy); } p.closePath(); };
  strip(G.far, 0, 9.5, -5, 0.955); strip(G.copeF, 8, 9.9, -5, 0.955); strip(G.wall, 0, 8.4, 0, 1); strip(G.cope, 7.4, 9.6, 0, 1);
  G.wj = P2(); G.string = P2(); G.stringS = P2(); G.key = P2(); G.keyS = P2();
  strip(G.string, -1.5, 0.5, 0, 1); strip(G.stringS, -3.1, -1.5, 0, 1);                                               // the ledge the low wall stands on, and its shadow
  for (let i = 1; i < 14; i++) { const x = -70 + 10 * i + (i % 2 ? 1.5 : -1), y = deckY(x); G.wj.moveTo(x, y - 0.8); G.wj.lineTo(x, y - 7.2); }
  quad(G.key, AX - 2.7, -AH + 1, AX - 3.5, -AH - 5.6, AX + 3.5, -AH - 5.6, AX + 2.7, -AH + 1); quad(G.keyS, AX + 1, -AH + 1, AX + 1.4, -AH - 5.6, AX + 3.5, -AH - 5.6, AX + 2.7, -AH + 1);
  for (const s of [-1, 1]) {                                             // the end posts
    const x = s * 70, y = deckY(x);
    G.posts.rect(x - 4, y - 14, 8, 15.5 - y); G.postS.rect(x + 0.8, y - 14, 3.2, 15.5 - y); G.postT.rect(x - 5, y - 15.6, 10, 2);
    G.posts.rect(x * 0.955 - 3, y * 0.955 - 18.6, 6, 12);
  }
  for (let i = 0; i < 7; i++) { const x = (i < 4 ? -70 : 36) + R() * 32, y = -0.6 - R() * 3; if (!inHole(x, y, 7)) oval(G.moss, x, y, 2.5 + R() * 3.5, 0.9 + R() * 1, 0); }
  for (let i = 0; i < 16; i++) {
    const x = (i % 2 ? 1 : -1) * (30 + R() * 46), b = -Math.PI / 2 + (R() - 0.5) * 1.2;
    for (let k = 0; k < 3; k++) { const c = b + (R() - 0.5) * 0.7; lens(k ? G.tuftL : G.tuftD, x + (R() - 0.5) * 5, 2.2, Math.cos(c), Math.sin(c), 3.5 + R() * 4.5, 1.2); }
  }
  return G;
}
function paintBridge(ctx, r, dry, lit, A) {
  const G = bridgeGeo(), e = r < 1 ? back(seg(r, 0, 0.7)) : 1, e2 = r < 1 ? back(seg(r, 0.45, 1)) : 1;
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  ctx.save(); ctx.beginPath(); ctx.rect(-90, -80, 180, 82.4); ctx.clip();
  ctx.translate(0, (1 - e) * 34);
  if (e2 > 0.01) { ctx.save(); ctx.transform(1, 0, 0, e2, 0, deckY(0) * (1 - e2)); ctx.fillStyle = '#d6c294'; ctx.fill(G.far); ctx.fillStyle = '#efe2c0'; ctx.fill(G.copeF); ctx.restore(); }
  ctx.fillStyle = '#efe3c4'; ctx.beginPath(); for (let i = 0; i <= 20; i++) { const x = -70 + 7 * i; ctx.lineTo(x, deckY(x) - 0.4); } for (let i = 20; i >= 0; i--) { const x = (-70 + 7 * i) * 0.955; ctx.lineTo(x, deckY(x / 0.955) * 0.955 - 5); } ctx.closePath(); ctx.fill();   // the road
  ctx.fillStyle = lg(ctx, 0, -24, 0, 2, 0, '#efe0b9', 1, '#d6bf8f'); ctx.fill(G.side, 'evenodd');
  paintStone(ctx, G.stone, 0.55);
  ctx.fillStyle = '#f6ecd0'; ctx.fill(G.ring); ctx.fillStyle = '#d9c08c'; ctx.fill(G.odd);
  ctx.fillStyle = '#fbf3dc'; ctx.fill(G.key); ctx.fillStyle = 'rgba(120,92,52,.28)'; ctx.fill(G.keyS);
  ctx.fillStyle = css(mix([110, 150, 84], [176, 140, 70], dry), 0.34); ctx.fill(G.moss);
  // under the arch: the dark of its vault above, and the shade on the water
  ctx.fillStyle = lg(ctx, 0, -15, 0, 1.5, 0, 'rgba(30,26,40,.86)', 0.42, 'rgba(34,38,56,.5)', 1, 'rgba(28,56,80,.4)'); ctx.fill(G.hole);
  ctx.strokeStyle = 'rgba(74,48,22,.5)'; ctx.lineWidth = 0.8; ctx.stroke(G.hole);
  ctx.fillStyle = 'rgba(86,60,30,.2)'; ctx.fillRect(-74, -0.4, 49, 1.9); ctx.fillRect(29, -0.4, 45, 1.9);
  ctx.fillStyle = 'rgba(86,60,30,.2)'; ctx.fill(G.stringS); ctx.fillStyle = '#fbf3dc'; ctx.fill(G.string);
  if (e2 > 0.01) {
    ctx.save(); ctx.transform(1, 0, 0, e2, 0, deckY(0) * (1 - e2));
    ctx.fillStyle = lg(ctx, -74, 0, 74, 0, 0, '#f3e5c1', 0.6, '#e9d7ad', 1, '#d8c294'); ctx.fill(G.wall);
    ctx.strokeStyle = JOINT; ctx.lineWidth = 0.5; ctx.stroke(G.wj);
    ctx.fillStyle = '#fbf3dc'; ctx.fill(G.cope);
    ctx.fillStyle = '#eddcb4'; ctx.fill(G.posts); ctx.fillStyle = 'rgba(120,92,52,.3)'; ctx.fill(G.postS); ctx.fillStyle = '#fbf3dc'; ctx.fill(G.postT);
    for (const s of [-1, 1]) {                                           // a small lamp on each near post
      const x = s * 70, y = deckY(x) - 15.6;
      ctx.fillStyle = css(mix([206, 224, 214], [255, 232, 160], lit)); ctx.beginPath(); quad(ctx, x - 2.2, y, x - 2.9, y - 5.6, x + 2.9, y - 5.6, x + 2.2, y); ctx.fill();
      ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(x - 2.2, y); ctx.lineTo(x - 2.9, y - 5.6); ctx.moveTo(x + 2.2, y); ctx.lineTo(x + 2.9, y - 5.6); ctx.moveTo(x, y); ctx.lineTo(x, y - 5.6); ctx.stroke();
      ctx.fillStyle = '#5c4c3a'; ctx.beginPath(); ctx.moveTo(x - 3.8, y - 5.6); ctx.lineTo(x, y - 9.4); ctx.lineTo(x + 3.8, y - 5.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d2a13a'; ctx.fillRect(x - 3.9, y - 6.2, 7.8, 0.9); ctx.beginPath(); dot(ctx, x, y - 10, 0.9); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
  ctx.globalAlpha = A * seg(r, 0.5, 0.9);
  ctx.fillStyle = css(mix([79, 147, 73], [168, 130, 60], dry)); ctx.fill(G.tuftD); ctx.fillStyle = css(mix([127, 187, 92], [214, 176, 90], dry)); ctx.fill(G.tuftL);
  ctx.globalAlpha = A;
}
function featBridge(ctx, o, r, A) {
  const dry = clamp(num(o.dry, 0)), lit = clamp(num(o.lit, 0)), dq = Math.round(dry * 3), lq = Math.round(lit * 4);
  if (!(r >= 1 && kept(ctx, 'bridge|' + dq + '|' + lq, -84, -48, 84, 6, c => paintBridge(c, 1, dq / 3, lq / 4, 1)))) paintBridge(ctx, r, dry, lit, A);
  const on = lit * (r < 1 ? seg(r, 0.85, 1) : 1), t = num(o.t, 0);
  if (on > 0.02) for (const s of [-1, 1]) { const fl = flick(t, s + 2); o.emit(s * 70, deckY(70) - 18.6, 34, WARM, 0.4 * on * fl); o.emit(s * 70, deckY(70) - 18.6, 4.5, CORE, 0.5 * on); }
  if (r > 0.9 && num(o.flow, 1) > 0.05) {                                 // glints where the water runs under the arch
    const f = clamp(num(o.flow, 1)) * seg(r, 0.9, 1); ctx.fillStyle = css([255, 255, 255], 0.55 * f); ctx.beginPath();
    for (let i = 0; i < 4; i++) { const u = (t * 0.5 + i * 0.27) % 1, x = -12 + i * 8.5 + Math.sin(t * 1.1 + i) * 2, y = -3.6 + u * 4.2, w = 3.2 * Math.sin(u * Math.PI); ctx.moveTo(x + w, y); ctx.ellipse(x, y, w + 0.01, 0.45, 0, 0, TAU); }
    ctx.fill();
  }
  return { h: 42 * r };
}

// ---------- the pool in the shape of an eight-pointed star ----------
// A raised kerb of pale stone, tiled on its sides and on its top in two blues, still water with a
// star laid in its floor, a small star island and a low jet in the middle. It lies on the paved court.
const SQ = 0.27, PCY = -17, KERB = 8.5, frac = x => x - Math.floor(x);
const starPts = (cy, R, dx = 0) => Array.from({ length: 16 }, (_, k) => { const a = Math.PI / 2 + k * Math.PI / 8, r = k % 2 ? R * 0.765 : R; return [dx + Math.cos(a) * r, cy + Math.sin(a) * r * SQ]; });
let TG = null;
function tilesGeo() {
  if (TG) return TG;
  const G = TG = { out: P2(), inn: P2(), water: P2(), ringA: P2(), ringB: P2(), faces: [], band: P2(), dia: P2(), shadow: P2(), boss: P2(), bossC: P2(), floorA: P2(), floorB: P2(), far: P2(), streak: P2(), leaf: P2(), isleT: P2(), isleF: P2(), isleS: P2() };
  const O = starPts(PCY, 98), I = starPts(PCY, 79), W = starPts(PCY + 4.5, 79), A = starPts(PCY, 94.5), B = starPts(PCY, 82.5), T = starPts(PCY, 88.5), S = starPts(PCY + 1.5, 14), at = (p, q, u) => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
  polyTo(G.out, O); polyTo(G.inn, I); polyTo(G.water, W); polyTo(G.shadow, starPts(PCY + KERB + 2, 104, 5));
  polyTo(G.floorA, starPts(PCY + 4.5, 52)); polyTo(G.floorB, starPts(PCY + 4.5, 30)); polyTo(G.isleT, S); polyTo(G.isleS, starPts(PCY + 1.5, 8.5));
  for (let k = 0; k < 16; k++) {
    const a = O[k], b = O[(k + 1) % 16], ex = b[0] - a[0];
    if (ex < -0.5) {                                                    // a side of the kerb that faces us
      const f = P2(), ey = (b[1] - a[1]) / SQ; quad(f, a[0], a[1], b[0], b[1], b[0], b[1] + KERB, a[0], a[1] + KERB);
      G.faces.push({ f, y: a[1] + b[1], lit: 0.5 - 0.5 * ey / Math.hypot(ex, ey) });
      const p0 = at(a, b, 0.08), p1 = at(a, b, 0.92), n = 4, w = -ex / n * 0.3;
      quad(G.band, p0[0], p0[1] + 2.3, p1[0], p1[1] + 2.3, p1[0], p1[1] + 6.3, p0[0], p0[1] + 6.3);
      for (let i = 0; i < n; i++) { const c = at(a, b, 0.08 + 0.84 * (i + 0.5) / n), y = c[1] + 4.3; G.dia.moveTo(c[0], y - 1.5); G.dia.lineTo(c[0] + w, y); G.dia.lineTo(c[0], y + 1.5); G.dia.lineTo(c[0] - w, y); G.dia.closePath(); }
    }
    const s0 = S[k], s1 = S[(k + 1) % 16]; if (s1[0] - s0[0] < -0.1) quad(G.isleF, s0[0], s0[1], s1[0], s1[1], s1[0], s1[1] + 3.4, s0[0], s0[1] + 3.4);
    const a0 = A[k], a1 = A[(k + 1) % 16], b0 = B[k], b1 = B[(k + 1) % 16];   // the tiles on top of the kerb: four to a side, two blues in turn
    for (let i = 0; i < 4; i++) { const u0 = i / 4 + 0.03, u1 = (i + 1) / 4 - 0.03, q0 = at(a0, a1, u0), q1 = at(a0, a1, u1), q2 = at(b0, b1, u1), q3 = at(b0, b1, u0); quad(i % 2 ? G.ringA : G.ringB, q0[0], q0[1], q1[0], q1[1], q2[0], q2[1], q3[0], q3[1]); }
    if (k % 2 === 0) { oval(G.boss, T[k][0], T[k][1], 3.2, 1.5, 0); oval(G.bossC, T[k][0], T[k][1] - 0.25, 1.4, 0.65, 0); }
  }
  G.faces.sort((a, b) => a.y - b.y);
  G.far.moveTo(W[4][0], W[4][1]); for (let k = 5; k <= 12; k++) G.far.lineTo(W[k][0], W[k][1]);
  for (const [x, y, w] of [[-44, -22, 9], [30, -6, 12], [-14, 1, 9], [50, -17, 7], [-58, -11, 6], [8, -26, 8]]) oval(G.streak, x, y, w, 0.5, 0);
  const R = rng(733); for (let i = 0; i < 9; i++) { const a = R() * TAU, d = 22 + R() * 30, c = R() * TAU; lens(G.leaf, Math.cos(a) * d, PCY + 4.5 + Math.sin(a) * d * SQ, Math.cos(c), Math.sin(c) * 0.5, 4 + R() * 2.5, 1.3); }
  return G;
}
function paintTiles(ctx, r, dry, A) {
  const G = tilesGeo(), e0 = r < 1 ? back(seg(r, 0, 0.6)) : 1, wl = r < 1 ? seg(r, 0.5, 0.85) : 1, e1 = r < 1 ? back(seg(r, 0.6, 1)) : 1, a0 = A * Math.min(1, e0 * 2.5);
  ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
  ctx.save(); ctx.translate(0, PCY + KERB); ctx.scale(e0, e0); ctx.translate(0, -PCY - KERB); ctx.globalAlpha = a0;
  ctx.fillStyle = 'rgba(52,36,48,.17)'; ctx.fill(G.shadow);
  for (const f of G.faces) { ctx.fillStyle = css(mix([203, 177, 127], [248, 238, 214], f.lit)); ctx.fill(f.f); }
  ctx.fillStyle = '#2f5f9a'; ctx.fill(G.band); ctx.fillStyle = '#f6f1e2'; ctx.fill(G.dia);
  for (const f of G.faces) if (f.lit < 0.45) { ctx.fillStyle = css([34, 26, 56], 0.32 * (0.5 - f.lit)); ctx.fill(f.f); }
  ctx.fillStyle = '#fcf6e3'; ctx.fill(G.out);
  ctx.fillStyle = '#2f5f9a'; ctx.fill(G.ringA); ctx.fillStyle = '#3fa7a3'; ctx.fill(G.ringB);
  ctx.fillStyle = '#c8744a'; ctx.fill(G.boss); ctx.fillStyle = '#f6f1e2'; ctx.fill(G.bossC);
  ctx.save(); ctx.clip(G.inn);                                           // inside the kerb: its far wall, then the water
  ctx.fillStyle = '#b59e72'; ctx.fillRect(-82, PCY - 26, 164, 52);
  ctx.strokeStyle = '#2f5f9a'; ctx.lineWidth = 3.2; ctx.stroke(G.inn);
  ctx.globalAlpha = a0 * wl;
  ctx.fillStyle = lg(ctx, 0, PCY - 18, 0, PCY + 26, 0, css(mix([58, 140, 180], [140, 164, 140], dry * 0.4)), 1, css(mix([150, 216, 228], [176, 196, 160], dry * 0.4))); ctx.fill(G.water);
  ctx.fillStyle = 'rgba(255,255,255,.17)'; ctx.fill(G.floorA); ctx.fillStyle = 'rgba(24,84,128,.2)'; ctx.fill(G.floorB);
  ctx.strokeStyle = 'rgba(20,60,96,.2)'; ctx.lineWidth = 6; ctx.stroke(G.far);
  ctx.fillStyle = 'rgba(255,255,255,.32)'; ctx.fill(G.streak);
  if (dry > 0.02) { ctx.fillStyle = css([206, 150, 60], dry); ctx.fill(G.leaf); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(110,84,48,.4)'; ctx.lineWidth = 0.5; ctx.stroke(G.inn);
  ctx.restore();
  if (e1 > 0.01) {                                                       // the small island in the middle
    ctx.save(); ctx.translate(0, PCY + 4.5); ctx.scale(e1, e1); ctx.translate(0, -PCY - 4.5);
    ctx.fillStyle = 'rgba(24,60,92,.2)'; ctx.beginPath(); ctx.ellipse(1.5, PCY + 5.2, 17, 5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d9c596'; ctx.fill(G.isleF); ctx.fillStyle = '#fcf6e3'; ctx.fill(G.isleT); ctx.fillStyle = '#3fa7a3'; ctx.fill(G.isleS);
    ball(ctx, 0, PCY + 0.7, 1.9, '#f0c65a', '#b17f22', 'rgba(255,250,220,.85)');
    ctx.restore();
  }
}
function tilesWater(ctx, f, t, ph, g) {
  g = g || 0;
  const G = tilesGeo(), y0 = PCY + 4.5;
  ctx.save(); ctx.clip(G.inn); ctx.clip(G.water); ctx.lineWidth = 0.7 * (1 + 0.6 * g);
  for (let i = 0; i < 3; i++) { const u = frac(t * 0.3 * (1 + 1.2 * g) + i / 3 + ph), rx = 15 + u * 52; ctx.strokeStyle = css([255, 255, 255], Math.min(1, 0.42 * (1 - u) * (0.3 + 0.7 * f) * (1 + 1.1 * g))); ctx.beginPath(); ctx.ellipse(0, y0, rx, rx * SQ, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath();
  for (let i = 0; i < 7; i++) { const k = Math.sin(t * 2.2 + i * 2.4 + ph); if (k > 0.25) { const a = 0.4 + i * 0.9, d = 30 + (i * 17) % 30, x = Math.cos(a) * d, y = y0 + Math.sin(a) * d * SQ; ctx.moveTo(x + 2.6 * k, y); ctx.ellipse(x, y, 2.6 * k, 0.5 * k, 0, 0, TAU); } }
  ctx.fill(); ctx.restore();
  if (f > 0.02) {                                                        // the low jet in the middle: a small dome of water
    const top = PCY - 1.2 - 13 * f * (0.94 + 0.06 * Math.sin(t * 6.1 + ph)) * (1 + 2.2 * g), W = [236, 249, 254], arcs = [];
    ctx.lineCap = 'round'; ctx.strokeStyle = css(W, 0.8 * f); ctx.lineWidth = 1.3 * (1 + 0.5 * g); ctx.beginPath(); ctx.moveTo(0, PCY - 1); ctx.lineTo(0, top + 1); ctx.stroke();
    ctx.strokeStyle = css(W, 0.5 * f); ctx.lineWidth = 0.7; ctx.beginPath();
    const nj = 6 + 2 * Math.round(3 * g);
    for (let i = 0; i < nj; i++) { const a = i * TAU / nj + 0.4, d = (13 + 5 * f) * (1 + 0.9 * g), q = [0, top + 1, Math.cos(a) * d * 0.75, top - 2 - 5 * g, Math.cos(a) * d, y0 + Math.sin(a) * d * SQ]; arcs.push(q); ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3], q[4], q[5]); }
    ctx.stroke();
    ctx.fillStyle = css([250, 254, 255], 0.9 * f); ctx.beginPath();
    const nk = 2 + Math.round(2 * g);
    arcs.forEach((q, i) => { for (let k = 0; k < nk; k++) { const p = bend(q[0], q[1], q[2], q[3], q[4], q[5], frac(t * 1.3 + k / nk + i * 0.21 + ph)); dot(ctx, p[0], p[1], 0.55); } });
    dot(ctx, 0, top + 0.8, 1.1);
    if (g > 0.01) spray(ctx, 0, top, 40 * g, 6, y0, t, ph, Math.round(16 * g));
    ctx.fill();
  }
}
function featTiles(ctx, o, r, A) {
  const dry = clamp(num(o.dry, 0)), dq = Math.round(dry * 3), lit = clamp(num(o.lit, 0));
  if (!(r >= 1 && kept(ctx, 'tiles|' + dq, -104, -48, 112, 24, c => paintTiles(c, 1, dq / 3, 1)))) paintTiles(ctx, r, dry, A);
  if (r > 0.85) { const k = r < 1 ? seg(r, 0.85, 1) : 1, rk = r < 1 ? seg(r, 0.92, 1) : 1, g = clamp(num(o.gush, 0)) * rk; ctx.globalAlpha = A * k; tilesWater(ctx, Math.max(clamp(num(o.flow, 1)) * rk, g), num(o.t, 0), num(o.seed, 0) * 0.37, g); ctx.globalAlpha = A; }
  const on = lit * (r < 1 ? seg(r, 0.8, 1) : 1);
  if (on > 0.02) { o.emit(0, PCY + 3, 96, [110, 220, 235], 0.24 * on); o.emit(0, PCY + 1, 24, [228, 255, 250], 0.2 * on); }
  return { h: 14 * r };
}

// ---------- the arch of climbing roses ----------
// A trellis of white-painted wood, one frame behind another, with roses climbing it from both feet
// and meeting over the top. The colours of the roses go by the seed.
const RA_LEN = 168 + Math.PI * 57, RA_PAIR = [[1, 2], [0, 2], [3, 1]];
const LEAF = ['1f5a36', '2f7a42', '4f9a4e', '86c268'].map(rgb), LEAF_DRY = ['8a5a2b', 'c0842f', 'dcae4a', 'eed27c'].map(rgb);
// the four palettes the arch's roses are painted from; with a chosen colour (look.rose), its two shades
const roseSet = rc => (rc && ROSE_LOOK[rc] ? [0, 1, 1, 0].map(i => ROSE_LOOK[rc][i]) : ROSES);
const rosePal = (dry, rc) => (dry > 0.02 ? roseSet(rc).map(p => p.map(c => mix(c, [190, 162, 118], dry * 0.5))) : roseSet(rc));
// a place on the trellis, u from 0 (left foot) over the top to 1 (right foot): the point, and the way outward
function raAlong(u) { const s = u * RA_LEN; if (s < 84) return [-57, -s, -1, 0]; if (s > RA_LEN - 84) return [57, s - RA_LEN, 1, 0]; const th = Math.PI + (s - 84) / 57, c = Math.cos(th), n = Math.sin(th); return [57 * c, -84 + 57 * n, c, n]; }
let RT = null;
function trellisGeo() {
  if (RT) return RT;
  const T = RT = { post: P2(), postS: P2(), hoop: P2(), hoopS: P2(), rung: P2(), lat: P2() };
  for (const s of [-1, 1]) for (const x of [50, 64]) { T.post.rect(s * x - 1.4, -84, 2.8, 84); T.postS.rect(s * x + 0.4, -84, 1, 84); }
  for (const R of [50, 64]) { T.hoop.moveTo(-R, -84); T.hoop.arc(0, -84, R, Math.PI, TAU); T.hoopS.moveTo(-R + 0.9, -84); T.hoopS.arc(0, -84, R - 0.9, Math.PI, TAU); }
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = -8 - i * 15.2; T.rung.moveTo(s * 50, y); T.rung.lineTo(s * 64, y); if (i < 5) { T.lat.moveTo(s * 50, y); T.lat.lineTo(s * 64, y - 15.2); T.lat.moveTo(s * 64, y); T.lat.lineTo(s * 50, y - 15.2); } }
  for (let i = 1; i <= 12; i++) {
    const a = Math.PI + i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a), b = a - Math.PI / 12, c2 = Math.cos(b), s2 = Math.sin(b);
    if (i < 12) { T.rung.moveTo(50 * c, -84 + 50 * s); T.rung.lineTo(64 * c, -84 + 64 * s); }
    T.lat.moveTo(50 * c, -84 + 50 * s); T.lat.lineTo(64 * c2, -84 + 64 * s2); T.lat.moveTo(64 * c, -84 + 64 * s); T.lat.lineTo(50 * c2, -84 + 50 * s2);
  }
  return T;
}
function paintTrellis(ctx, T, light, mid, shade) {
  ctx.lineCap = 'butt';
  ctx.strokeStyle = mid; ctx.lineWidth = 1; ctx.stroke(T.lat);
  ctx.strokeStyle = light; ctx.lineWidth = 1.7; ctx.stroke(T.rung);
  ctx.fillStyle = light; ctx.fill(T.post); ctx.fillStyle = shade; ctx.fill(T.postS);
  ctx.strokeStyle = light; ctx.lineWidth = 2.8; ctx.stroke(T.hoop); ctx.strokeStyle = shade; ctx.lineWidth = 1; ctx.stroke(T.hoopS);
}
const RG = [];
function roseGeo(v) {
  if (RG[v]) return RG[v];
  const R = rng(8123 + v * 71), [pa, pb] = RA_PAIR[v], G = RG[v] = { leaves: [], roses: [], buds: [], vine: P2(), petals: [], hang: [], pa, pb };
  for (let j = 0; j < 4; j++) {                                        // two stems wind up each side and meet over the top
    const side = j % 2, ph = R() * TAU;
    for (let i = 0; i <= 44; i++) { const u0 = i / 44 * 0.53, q = raAlong(side ? 1 - u0 : u0), off = Math.sin(u0 * 44 + ph) * 6.4 * Math.min(1, 0.25 + u0 * 7); if (i) G.vine.lineTo(q[0] + q[2] * off, q[1] + q[3] * off); else G.vine.moveTo(q[0] + q[2] * off, 0.5); }
  }
  for (let k = 0; k < 46; k++) {                                       // the leaves grow in bunches along it
    const u = (k + 0.15 + R() * 0.7) / 46, du = 1 - Math.abs(2 * u - 1), q = raAlong(u), bare = du < 0.12 && R() < 0.4;
    const off = (R() - 0.5) * 17, cx = q[0] + q[2] * off + (R() - 0.5) * 4, cy = Math.min(-4, q[1] + q[3] * off + (R() - 0.5) * 4), n = 5 + Math.floor(R() * 4), a0 = R() * TAU, big = 0.85 + 0.3 * R(), roll = R(), ra = R(), rb = R(), rc = R(), rd = R();
    if (bare) continue;                                                // the feet stay half bare, so the trellis shows
    for (let i = 0; i < n; i++) {
      const a = a0 + i * TAU / n + (R() - 0.5) * 0.7, c = Math.cos(a), s = Math.sin(a), d = -(c * 0.555 + s * 0.832), tone = d > 0.3 ? (R() < 0.7 ? 2 : 3) : d < -0.3 ? 0 : 1;
      G.leaves.push([cx + c * 1.5, cy + s * 1.5, c, s, (5.5 + R() * 3.6) * big, (2.2 + R()) * big, tone, du]);
    }
    if (roll < 0.56) G.roses.push({ x: cx + (ra - 0.5) * 5, y: cy + (rb - 0.5) * 5, r: 4.3 + rc * 2.5 + (du > 0.6 ? 0.8 : 0), pal: rd < 0.58 ? pa : pb, open: 0.72 + ra * 0.28, rot: rb * TAU, du, live: false });
    else if (roll < 0.84) { const a = -Math.PI / 2 + (ra - 0.5) * 2.4; G.buds.push([cx + Math.cos(a) * 5.5, cy + Math.sin(a) * 5.5, 1.5 + rb * 0.7, rc < 0.5 ? pa : pb, Math.cos(a), Math.sin(a), du]); }
  }
  G.roses.sort((a, b) => a.r - b.r);
  let nl = 0; for (let i = G.roses.length - 1; i >= 0 && nl < 6; i--) if (G.roses[i].du > 0.45) { G.roses[i].live = true; nl++; }   // six big ones near the top nod in the wind
  for (const th of [4.05, 4.5, 4.95, 5.4]) G.hang.push({ x: 49 * Math.cos(th) + (R() - 0.5) * 4, y: -84 + 49 * Math.sin(th), len: 13 + R() * 10, ph: R() * TAU, pal: R() < 0.5 ? pa : pb });
  for (let i = 0; i < 11; i++) { const s = R() < 0.5 ? -1 : 1; G.petals.push([s * (36 + R() * 42), -2 + R() * 8, 1.5 + R() * 0.8, R() * 0.8 - 0.4, R() < 0.5 ? pa : pb]); }
  return G;
}
function paintRoseArch(ctx, v, r, dry, A, rc) {
  const G = roseGeo(v), T = trellisGeo(), rise = r < 1 ? seg(r, 0, 0.42) : 1, grow = r < 1 ? seg(r, 0.25, 0.85) : 1, k0 = Math.min(1, rise * 3);
  groundShadow(ctx, 8, 1.5, 86 * k0, 9, 0.2); groundShadow(ctx, -55, 0.6, 16, 3.6, 0.26 * k0); groundShadow(ctx, 59, 0.6, 16, 3.6, 0.26 * k0);
  ctx.save();
  if (rise < 1) { ctx.beginPath(); ctx.rect(-90, -rise * 162, 180, rise * 162 + 12); ctx.clip(); }
  ctx.save(); ctx.translate(0, -6.5); ctx.scale(0.925, 0.925); paintTrellis(ctx, T, '#cdbd96', '#b9a880', '#a08d66'); ctx.restore();          // the frame behind
  paintTrellis(ctx, T, '#f8f0dc', '#e2d3ae', '#c4af82');
  for (const s of [-1, 1]) {                                             // the stone feet
    ctx.fillStyle = lg(ctx, s * 57 - 11, 0, s * 57 + 11, 0, 0, '#f1e2bc', 0.55, '#e2cc9c', 1, '#c4a876'); ctx.fillRect(s * 57 - 11, -4.4, 22, 4.9);
    ctx.fillStyle = '#fcf5e0'; ctx.beginPath(); quad(ctx, s * 57 - 11, -4.4, s * 57 - 9.6, -5.8, s * 57 + 9.6, -5.8, s * 57 + 11, -4.4); ctx.fill();
  }
  ctx.restore();
  const cols = LEAF.map((c, i) => css(mix(c, LEAF_DRY[i], dry))), pal = rosePal(dry, rc), open = 1 - 0.6 * dry;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.globalAlpha = A * grow; ctx.strokeStyle = css(mix([74, 122, 60], [134, 100, 54], dry)); ctx.lineWidth = 1.2; ctx.stroke(G.vine); ctx.globalAlpha = A;
  for (let tone = 0; tone < 4; tone++) {
    ctx.fillStyle = cols[tone]; ctx.beginPath();
    for (const l of G.leaves) if (l[6] === tone) { const k = r < 1 ? smooth((grow * 1.25 - l[7]) / 0.25) : 1; if (k > 0.03) lens(ctx, l[0], l[1], l[2], l[3], l[4] * k, l[5] * k); }
    ctx.fill();
  }
  for (const q of G.roses) if (!q.live) { const k = r < 1 ? back(seg(r, 0.45 + 0.33 * q.du, 0.62 + 0.33 * q.du)) : 1; if (k > 0.03) paintRose(ctx, q.x, q.y, q.r * k, pal[q.pal], q.open * open, q.rot); }
  for (const b of G.buds) { const k = r < 1 ? back(seg(r, 0.4 + 0.33 * b[6], 0.57 + 0.33 * b[6])) : 1; if (k > 0.03) paintBud(ctx, b[0], b[1], b[2] * k, pal[b[3]], b[4], b[5]); }
  if (r > 0.9) {                                                         // a few petals have fallen
    ctx.globalAlpha = A * seg(r, 0.9, 1) * (1 - 0.3 * dry);
    for (const p of G.petals) { ctx.fillStyle = css(pal[p[4]][3]); ctx.beginPath(); oval(ctx, p[0], p[1], p[2], p[2] * 0.5, p[3]); ctx.fill(); }
    ctx.globalAlpha = A;
  }
}
function featRoseArch(ctx, o, r, A) {
  const sd = num(o.seed, 0), v = ((Math.floor(sd + 1e-6) % 3) + 3) % 3, dry = clamp(num(o.dry, 0)), dq = Math.round(dry * 3), wind = clamp(num(o.wind, 0)), t = num(o.t, 0), G = roseGeo(v);
  const look = lookOk(o), rc = look && ROSE_LOOK[look.rose] ? look.rose : null;                  // o.look.rose: the colour of the roses
  if (!(r >= 1 && kept(ctx, 'rosearch|' + v + '|' + dq + lookKey(look, 'rose'), -92, -172, 96, 12, c => paintRoseArch(c, v, 1, dq / 3, 1, rc)))) paintRoseArch(ctx, v, r, dry, A, rc);
  // what moves: the sprays that hang under the top, six roses that nod, and petals coming down
  const pal = rosePal(dry, rc), sway = 0.45 + 1.9 * wind, kh = r < 1 ? seg(r, 0.8, 1) : 1;
  if (kh > 0.02) {
    ctx.lineCap = 'round'; ctx.strokeStyle = css(mix([62, 104, 52], [126, 92, 48], dry)); ctx.lineWidth = 0.9; ctx.beginPath();
    const tips = G.hang.map(h => { const sx = Math.sin(t * 1.2 + h.ph) * (1 + 3.4 * wind), len = h.len * kh, q = [h.x, h.y, h.x + sx * 0.25, h.y + len * 0.55, h.x + sx, h.y + len]; ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3], q[4], q[5]); return q; });
    ctx.stroke();
    ctx.fillStyle = css(mix(LEAF[2], LEAF_DRY[2], dry)); ctx.beginPath();
    for (const q of tips) for (const u of [0.3, 0.55, 0.8]) { const p = bend(q[0], q[1], q[2], q[3], q[4], q[5], u); lens(ctx, p[0], p[1], -0.78, 0.63, 4.4 * kh, 1.6); lens(ctx, p[0], p[1], 0.78, 0.63, 4.4 * kh, 1.6); }
    ctx.fill();
    G.hang.forEach((h, i) => paintBud(ctx, tips[i][4], tips[i][5], 1.8 * kh, pal[h.pal], 0, 1));
  }
  let i = 0;
  for (const q of G.roses) if (q.live) {
    const k = r < 1 ? back(seg(r, 0.45 + 0.33 * q.du, 0.62 + 0.33 * q.du)) : 1; i++;
    if (k > 0.03) { const dx = Math.sin(t * 1.4 + i * 1.9) * sway, dy = Math.cos(t * 1.15 + i * 2.3) * sway * 0.5; paintRose(ctx, q.x + dx, q.y + dy, q.r * k, pal[q.pal], q.open * (1 - 0.6 * dry), q.rot + dx * 0.04); }
  }
  if (r >= 1 && dry < 0.5) {
    ctx.fillStyle = css(pal[G.pa][3], 0.9 * (1 - dry * 2)); ctx.beginPath();
    for (let j = 0; j < 4; j++) { const u = frac(t * (0.09 + 0.05 * wind) + j * 0.27 + sd * 0.13), x = (j * 37) % 100 - 50 + Math.sin(t * 0.9 + j * 2.1) * 6 + wind * 18 * u; oval(ctx, x, -136 + u * 138, 1.8, 0.95, t * 1.7 + j * 1.3); }
    ctx.fill();
  }
  return { h: 152 * r };
}

// ---------- the great fountain ----------
// A round basin with a band of star tiles on a low step, and three fluted bowls on turned stems,
// one above another, with a bud on top. The stone is still; the water is painted apart.
const stoneAcross = (ctx, w) => lg(ctx, -w, 0, w, 0, 0, '#f8eed6', 0.38, '#eddcb4', 0.74, '#d3bb8a', 1, '#b0946a');
// the outline of a turned stem: pr = [[height, half width], ...] from the bottom up
function stemPath(p, pr) {
  const n = pr.length - 1; p.moveTo(-pr[0][1], pr[0][0]);
  for (let i = 1; i <= n; i++) { const a = pr[i - 1], b = pr[i], m = (a[0] + b[0]) / 2; p.bezierCurveTo(-a[1], m, -b[1], m, -b[1], b[0]); }
  p.lineTo(pr[n][1], pr[n][0]);
  for (let i = n; i > 0; i--) { const a = pr[i], b = pr[i - 1], m = (a[0] + b[0]) / 2; p.bezierCurveTo(a[1], m, b[1], m, b[1], b[0]); }
  p.closePath(); return p;
}
// the front of a round wall, between two heights under its top edge
const arcBand = (p, cy, rx, ry, y0, y1) => { p.moveTo(rx, cy + y0); p.ellipse(0, cy + y0, rx, ry, 0, 0, Math.PI, false); p.lineTo(-rx, cy + y1); p.ellipse(0, cy + y1, rx, ry, 0, Math.PI, 0, true); p.closePath(); };
const GF_BOWL = [[-78, 56, 11, 23, 10], [-118, 36, 7.4, 16, 6.4], [-146, 21, 4.5, 10.5, 4.2]];      // each bowl: the height of its rim, its half width, the half depth of its oval, how far it hangs, the half width of its neck
const GF_STEM = [[[-23, 17], [-29, 16], [-33, 9.5], [-40, 12], [-47.5, 8], [-52, 7.5], [-56, 10]], [[-76.4, 10], [-82, 9], [-86, 5.4], [-93, 7.2], [-99, 5], [-103, 6.4]], [[-116.4, 6.5], [-121, 6], [-124, 3.5], [-129, 4.8], [-133, 3.4], [-136.5, 4.2]], [[-144.6, 3.6], [-148.5, 3.2], [-150.5, 1.8], [-154.5, 3], [-158.5, 1.6], [-161, 1.2]]];
const GF_RING = [[[-29, 17.6, 2.6], [-52, 8.6, 2]], [[-82, 10, 2], [-99, 5.9, 1.6]], [[-121, 6.8, 1.5]], [[-148.5, 3.9, 1.2]]], GF_N = [9, 7, 5];
let GB = null;
function basinGeo() {
  if (GB) return GB;
  const G = GB = { plinth: P2(), wall: P2(), band: P2(), lip: P2(), base: P2(), stars: P2(), dia: P2(), lines: P2(), streak: P2() }, N = 19;
  arcBand(G.plinth, -4, 106, 21.5, 0, 4.5); arcBand(G.wall, -27, 96, 19.5, 0, 22.5); arcBand(G.band, -27, 96, 19.5, 6, 15.5); arcBand(G.lip, -27, 99, 20.1, -1.2, 2.6); arcBand(G.base, -27, 98, 19.9, 19, 22.5);
  for (let i = 0; i < N; i++) {                                         // a star on every tile of the band, a small gold lozenge between; they narrow as the wall turns away
    const a = Math.PI * (i + 0.5) / N, x = 96 * Math.cos(a), y = -27 + 19.5 * Math.sin(a) + 10.75, sx = Math.max(0.16, Math.sin(a));
    for (let k = 0; k < 16; k++) { const g = k * Math.PI / 8, rr = k % 2 ? 1.75 : 3.5, px = x + Math.cos(g) * rr * sx, py = y + Math.sin(g) * rr; if (k) G.stars.lineTo(px, py); else G.stars.moveTo(px, py); }
    G.stars.closePath();
    if (i) { const b = Math.PI * i / N, bx = 96 * Math.cos(b), by = -27 + 19.5 * Math.sin(b) + 10.75, w = 1.7 * Math.max(0.16, Math.sin(b)); G.dia.moveTo(bx, by - 2.1); G.dia.lineTo(bx + w, by); G.dia.lineTo(bx, by + 2.1); G.dia.lineTo(bx - w, by); G.dia.closePath(); }
  }
  for (const dy of [7, 14.5]) { G.lines.moveTo(96, -27 + dy); G.lines.ellipse(0, -27 + dy, 96, 19.5, 0, 0, Math.PI, false); }
  for (const [x, y, w] of [[-52, -30, 11], [40, -14, 13], [-22, -13, 10], [64, -27, 8], [-72, -22, 7], [12, -38, 9]]) oval(G.streak, x, y, w, 0.5, 0);
  return G;
}
function paintStem(ctx, pr, rings, shaded) {
  const w = pr.reduce((m, q) => Math.max(m, q[1]), 0), p = stemPath(P2(), pr), yT = pr[pr.length - 1][0];
  ctx.fillStyle = stoneAcross(ctx, w * 0.9);
  ctx.beginPath(); ctx.ellipse(0, pr[0][0] - 0.2, pr[0][1], pr[0][1] * 0.2, 0, 0, TAU); ctx.fill(); ctx.fill(p);
  if (shaded) { ctx.save(); ctx.clip(p); ctx.fillStyle = lg(ctx, 0, yT, 0, yT + 14, 0, 'rgba(70,46,30,.42)', 1, 'rgba(70,46,30,0)'); ctx.fillRect(-w, yT, 2 * w, 14); ctx.restore(); }   // the shade of the bowl above
  for (const [y, hw, h] of rings) {
    ctx.fillStyle = stoneAcross(ctx, hw * 0.95); ctx.fillRect(-hw, y - h / 2, 2 * hw, h);
    ctx.fillStyle = 'rgba(255,253,242,.55)'; ctx.fillRect(-hw, y - h / 2, hw * 0.8, h * 0.42);
    ctx.fillStyle = 'rgba(86,60,30,.28)'; ctx.fillRect(-hw * 0.94, y + h / 2, hw * 1.88, 0.8);
  }
}
function paintBowl(ctx, b, wl, A) {
  const y = b[0], rx = b[1], ry = b[2], d = b[3], nk = b[4], body = P2(), lip = P2(), n = Math.round(rx / 4.6);
  body.moveTo(-rx, y); body.lineTo(-rx, y + 2.2); body.bezierCurveTo(-rx * 0.93, y + d * 0.56, -rx * 0.42, y + d * 0.9, -nk, y + d); body.lineTo(nk, y + d); body.bezierCurveTo(rx * 0.42, y + d * 0.9, rx * 0.93, y + d * 0.56, rx, y + 2.2); body.lineTo(rx, y); body.closePath();
  ctx.fillStyle = stoneAcross(ctx, rx); ctx.fill(body);
  ctx.fillStyle = lg(ctx, 0, y + ry, 0, y + d, 0, 'rgba(96,66,36,0)', 1, 'rgba(96,66,36,.36)'); ctx.fill(body);
  ctx.lineWidth = 0.6;                                                   // its flutes: a dark line and a light one beside it
  for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = pass ? 'rgba(255,252,240,.32)' : 'rgba(126,92,48,.28)'; ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = Math.PI * (i + 0.5) / n, c = Math.cos(a), o = pass ? -0.7 : 0; ctx.moveTo(rx * c + o, y + ry * Math.sin(a) + 2.4); ctx.quadraticCurveTo(rx * 0.74 * c + o, y + d * 0.84, nk * c + o * 0.3, y + d); }
    ctx.stroke();
  }
  arcBand(lip, y, rx, ry, 0, 2.2); ctx.fillStyle = lg(ctx, -rx, 0, rx, 0, 0, '#fffaea', 0.5, '#f4e7c4', 1, '#cdb584'); ctx.fill(lip);
  ctx.strokeStyle = 'rgba(86,60,30,.3)'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.ellipse(0, y + 2.7, rx - 0.4, ry, 0, 0.06, Math.PI - 0.06); ctx.stroke();
  ctx.fillStyle = '#fcf6e3'; ctx.beginPath(); ctx.ellipse(0, y, rx, ry, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#b39c70'; ctx.beginPath(); ctx.ellipse(0, y + 0.3, rx - 3, ry - 1.2, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = A * wl; ctx.fillStyle = lg(ctx, 0, y - ry, 0, y + ry, 0, '#4592ba', 1, '#98d6e7'); ctx.beginPath(); ctx.ellipse(0, y + 1.2, rx - 3.6, ry - 2.1, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = A;
}
function paintGreat(ctx, r, A) {
  const G = basinGeo(), e0 = r < 1 ? back(seg(r, 0, 0.3)) : 1, wl = r < 1 ? seg(r, 0.62, 0.9) : 1, k0 = Math.min(1, e0), a0 = A * Math.min(1, e0 * 3), base = [-23, -76.4, -116.4, -144.6];
  ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
  groundShadow(ctx, 9, 2, 122 * k0, 21 * k0, 0.3);
  ctx.save(); ctx.globalAlpha = a0; ctx.translate(0, 1); ctx.scale(0.5 + 0.5 * e0, e0); ctx.translate(0, -1);
  ctx.fillStyle = stoneAcross(ctx, 106); ctx.fill(G.plinth); ctx.fillStyle = 'rgba(86,60,30,.14)'; ctx.fill(G.plinth);        // the step it stands on
  ctx.fillStyle = '#f3e8cc'; ctx.beginPath(); ctx.ellipse(0, -4, 106, 21.5, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(86,60,30,.2)'; ctx.beginPath(); ctx.ellipse(4, -3.4, 100, 20.4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = stoneAcross(ctx, 96); ctx.fill(G.wall); ctx.fillStyle = '#f6ecd2'; ctx.fill(G.base);                           // the wall of the basin and its band of tiles
  ctx.fillStyle = '#2f5f9a'; ctx.fill(G.band); ctx.fillStyle = '#f6f1e2'; ctx.fill(G.stars); ctx.fillStyle = '#f3c860'; ctx.fill(G.dia);
  ctx.strokeStyle = '#f6f1e2'; ctx.lineWidth = 0.7; ctx.stroke(G.lines);
  ctx.fillStyle = lg(ctx, -96, 0, 96, 0, 0, 'rgba(40,28,60,0)', 0.5, 'rgba(40,28,60,0)', 1, 'rgba(40,28,60,.34)'); ctx.fill(G.wall);
  ctx.fillStyle = lg(ctx, -99, 0, 99, 0, 0, '#fffaea', 0.5, '#f4e7c4', 1, '#cdb584'); ctx.fill(G.lip);
  ctx.strokeStyle = 'rgba(86,60,30,.3)'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(0, -23.9, 97.4, 19.6, 0, 0.05, Math.PI - 0.05); ctx.stroke();
  ctx.fillStyle = '#fcf6e3'; ctx.beginPath(); ctx.ellipse(0, -28.2, 99, 20.1, 0, 0, TAU); ctx.fill();                              // its rim, the far inside of the wall, the water
  ctx.fillStyle = '#b39c70'; ctx.beginPath(); ctx.ellipse(0, -27.8, 90, 17.8, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -27.8, 90, 17.8, 0, 0, TAU); ctx.clip();
  ctx.strokeStyle = '#2f5f9a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(0, -27.8, 90, 17.8, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = a0 * wl;
  ctx.fillStyle = lg(ctx, 0, -44, 0, -10, 0, '#3f8fb8', 1, '#93d3e6'); ctx.beginPath(); ctx.ellipse(0, -25.6, 89.4, 17.2, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(24,60,92,.2)'; ctx.beginPath(); ctx.ellipse(4, -24.6, 54, 9.6, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill(G.streak);
  ctx.restore(); ctx.restore();
  for (let i = 0; i < 4; i++) {                                           // the stems and bowls, one above another, and the bud on top
    const e = r < 1 ? back(i < 3 ? seg(r, 0.2 + 0.17 * i, 0.44 + 0.17 * i) : seg(r, 0.74, 0.92)) : 1; if (e <= 0.01) continue;
    ctx.save(); ctx.translate(0, base[i]); ctx.scale(0.55 + 0.45 * Math.min(1, e), e); ctx.translate(0, -base[i]);
    if (i === 1 || i === 2) { const lo = GF_BOWL[i - 1], up = GF_BOWL[i]; ctx.fillStyle = 'rgba(24,60,92,.2)'; ctx.beginPath(); ctx.ellipse(2, lo[0] + 1.4, up[1] * 0.9, up[1] * 0.153, 0, 0, TAU); ctx.fill(); }
    paintStem(ctx, GF_STEM[i], GF_RING[i], i < 3);
    if (i < 3) paintBowl(ctx, GF_BOWL[i], wl, A); else ball(ctx, 0, -162, 1.5, '#f0c65a', '#b17f22', 'rgba(255,250,220,.85)');
    ctx.restore();
  }
}
function greatWater(ctx, f, t, g) {
  g = g || 0;
  const W = [232, 247, 253], th = [];
  for (let b = 2; b >= 0; b--) {                                         // the threads that fall from each bowl, the top one first
    const y = GF_BOWL[b][0], rx = GF_BOWL[b][1], ry = GF_BOWL[b][2], n = GF_N[b], rl = b ? rx + 6.5 : rx + 10, yl = b ? GF_BOWL[b - 1][0] + 1.2 : -25.6, sl = b ? 0.17 : 0.195;
    for (let i = 0; i < n; i++) { const a = Math.PI * (i + 0.5) / n, c = Math.cos(a), s = Math.sin(a); th.push([rx * c, y + ry * s + 0.8, rl * 1.03 * c, y + ry * s - 0.6, rl * c, yl + rl * sl * s, b]); }
  }
  ctx.lineCap = 'round';
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, -25.6, 89.4, 17.2, 0, 0, TAU); ctx.clip(); ctx.lineWidth = 0.65;                   // on the water of the basin
  if (f > 0.02) for (let pass = 0; pass < 2; pass++) {
    ctx.strokeStyle = css([255, 255, 255], Math.min(1, (pass ? 0.26 : 0.66) * f * (1 + 0.4 * g))); ctx.beginPath();
    th.forEach((q, j) => { if (!q[6]) { const u = frac(t * 1.3 + j * 0.37); if ((u >= 0.5) === !!pass) { const rx = (1.4 + u * 9) * (1 + 0.5 * g); ctx.moveTo(q[4] + rx, q[5]); ctx.ellipse(q[4], q[5], rx, rx * 0.21, 0, 0, TAU); } } });
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) { const u = frac(t * 0.28 * (1 + 1.2 * g) + i / 3), rx = 62 + u * 28; ctx.strokeStyle = css([255, 255, 255], Math.min(1, 0.3 * (1 - u) * (0.25 + 0.75 * f) * (1 + 1.3 * g))); ctx.beginPath(); ctx.ellipse(0, -25.6, rx, rx * 0.195, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath();
  for (let i = 0; i < 8; i++) { const k = Math.sin(t * 2.4 + i * 2.1) * (0.4 + 0.6 * f); if (k > 0.2) { const a = 0.35 + i * 0.83, x = Math.cos(a) * 74, y = -25.6 + Math.sin(a) * 13; ctx.moveTo(x + 3 * k, y); ctx.ellipse(x, y, 3 * k, 0.55 * k, 0, 0, TAU); } }
  ctx.fill(); ctx.restore();
  if (f <= 0.02) return;
  const top = -162 - 25 * f * (0.95 + 0.05 * Math.sin(t * 7.1)) * (1 + 1.5 * g), arcs = [];
  ctx.strokeStyle = css(W, 0.85 * f); ctx.lineWidth = 1.6 * (1 + 0.5 * g); ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(0, top + 1.5); ctx.stroke();                  // the jet at the top opens like an umbrella
  for (let i = 0; i < 8; i++) { const d = (i < 4 ? -1 : 1) * (4 + (i % 4) * 4.2) * (0.5 + 0.5 * f) * (1 + 0.6 * g); arcs.push([0, top + 1.5, d * 0.8, top - 3 - 6 * g, d, -144.6 + ((i % 4) - 1.5) * 0.9]); }
  for (const s of [-1, 1]) { arcs.push([s * 84.2, -18.6, s * 56, lerp(-18.6, -82, f) - 46 * g, s * 22, -23.5]); arcs.push([s * 39.2, -10, s * 26, lerp(-10, -66, f) - 34 * g, s * 9, -19.5]); }   // four jets from the rim of the basin toward the middle
  ctx.strokeStyle = css(W, 0.5 * f); ctx.lineWidth = 0.8 * (1 + 0.5 * g); ctx.beginPath(); for (const q of arcs) { ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3], q[4], q[5]); } ctx.stroke();
  ctx.lineWidth = 1.25 * (0.4 + 0.6 * f) * (1 + 0.6 * g); ctx.beginPath(); for (const q of th) { ctx.moveTo(q[0], q[1]); ctx.quadraticCurveTo(q[2], q[3], q[4], q[5]); } ctx.stroke();
  ctx.lineWidth = 0.6;
  for (let pass = 0; pass < 2; pass++) {                                  // small rings where the threads land in the bowls
    ctx.strokeStyle = css([255, 255, 255], (pass ? 0.26 : 0.62) * f); ctx.beginPath();
    th.forEach((q, j) => { if (q[6]) { const u = frac(t * 1.5 + j * 0.37); if ((u >= 0.5) === !!pass) { const rx = 0.8 + u * 3.6; ctx.moveTo(q[4] + rx, q[5]); ctx.ellipse(q[4], q[5], rx, rx * 0.24, 0, 0, TAU); } } });
    ctx.stroke();
  }
  ctx.fillStyle = css([250, 254, 255], 0.92 * f); ctx.beginPath();                                                       // the drops that run along all of it
  th.forEach((q, j) => { for (let k = 0; k < 3; k++) { const u = frac(t * 1.35 + k / 3 + j * 0.29), p = bend(q[0], q[1], q[2], q[3], q[4], q[5], u * (0.5 + 0.5 * u)); ctx.moveTo(p[0] + 0.62, p[1]); ctx.ellipse(p[0], p[1], 0.62, 0.62 + u * 1.1, 0, 0, TAU); } });
  const nk = 3 + Math.round(2 * g);
  arcs.forEach((q, j) => { for (let k = 0; k < nk; k++) { const p = bend(q[0], q[1], q[2], q[3], q[4], q[5], frac(t * (j < 8 ? 1.2 : 0.8) + k / nk + j * 0.173)); dot(ctx, p[0], p[1], j < 8 ? 0.55 : 0.7); } });
  dot(ctx, 0, top + 1.2, 1.4);
  if (g > 0.01) { spray(ctx, 0, top, 34 * g, 7, -146, t, 0, Math.round(16 * g)); spray(ctx, 0, -78, 70 * g, 8, -27, t * 0.9, 0.4, Math.round(18 * g)); }
  ctx.fill();
}
function featGreat(ctx, o, r, A) {
  const lit = clamp(num(o.lit, 0));
  if (!(r >= 1 && kept(ctx, 'great', -116, -166, 134, 26, c => paintGreat(c, 1, 1)))) paintGreat(ctx, r, A);
  const rk = r < 1 ? seg(r, 0.92, 1) : 1, g = clamp(num(o.gush, 0)) * rk, f = Math.max(clamp(num(o.flow, 1)) * rk, g);
  if (r > 0.9) { ctx.globalAlpha = A * (r < 1 ? seg(r, 0.9, 1) : 1); greatWater(ctx, f, num(o.t, 0), g); ctx.globalAlpha = A; }
  const on = lit * (r < 1 ? seg(r, 0.8, 1) : 1);
  if (on > 0.02) { o.emit(0, -26, 128, [120, 214, 232], 0.2 * on); o.emit(0, -77, 74, [255, 216, 150], 0.2 * on); o.emit(0, -117, 50, [255, 216, 150], 0.18 * on); o.emit(0, -146, 32, [255, 226, 170], 0.18 * on); }
  return { h: 164 * r + 24 * f };
}
export function drawFeature(ctx, id, o) {
  o = Object.assign({}, o); if (typeof o.emit !== 'function') o.emit = NO;
  const r = clamp(num(o.reveal, 1)), A = ctx.globalAlpha;
  if (r <= 0.001) return { h: 0 };
  ctx.save();
  let out;
  if (id === 'pathlight') out = featPathlight(ctx, o, r, A);
  else if (id === 'bridge') out = featBridge(ctx, o, r, A);
  else if (id === 'tiles') out = featTiles(ctx, o, r, A);
  else if (id === 'rosearch') out = featRoseArch(ctx, o, r, A);
  else if (id === 'fountain') out = featGreat(ctx, o, r, A);
  ctx.restore();
  return out || { h: 0 };
}
