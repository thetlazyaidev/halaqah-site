// The ornaments of the lawn that open on the road of days (gifts.js), and the pot with the surprise seed. Every one answers a tap.
// No people, no animals, no writing, no sound.
//
// scene.js asks `place` for them when it lays the garden out, puts them among its own ({ what: 'orn', id, x, y }), calls `step` each
// frame, `draw` for each one in view (the canvas stands at its foot, one unit = one unit of the garden there; it returns the lights it
// gives: [x, y, radius, colour, strength, flat]), `hit` and `tap` for a finger.
import { hash } from './sky.js';
import { ORNAMENTS, SIZE, CROWN, ornKey } from './gifts.js';
import { bedXY, FREE, NEAR_Y, STEP_Y } from './model.js';
import { onForget } from './fresh.js';
export { SIZE, CROWN };

const TAU = Math.PI * 2, LAND = 900;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const WARM = [255, 206, 128];

// The head of a sunflower: 30 petals, the brown middle, 14 seeds. Nothing in it moves but the middle, as slowly as the sun, so it is painted once
// and put down seven times a picture (painted anew each time it was more than half of all the shapes of a garden).
let lost = 0; onForget(() => { lost++; });
function flowerHead(c, sun) {
  const dot = (x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, r, 0, 0, TAU); c.fill(); };
  for (let r = 0; r < 2; r++) for (let p = 0; p < 15; p++) { const a = p * TAU / 15 + r * 0.21; c.fillStyle = r ? '#ffcf3a' : '#ee9f1c'; c.beginPath(); c.ellipse(Math.cos(a) * 9.6, Math.sin(a) * 9.6, 6, 2.3, a, 0, TAU); c.fill(); }
  dot(0, 0, 7.4, '#5a3416'); dot(sun * 1.2, -0.6, 5, '#7d4c20'); for (let p = 0; p < 14; p++) { const a = p * 2.4, r = 1.6 * Math.sqrt(p); dot(Math.cos(a) * r + sun, Math.sin(a) * r, 0.6, '#c08a3a'); }
}
const SHARP = 1.5, HEAD = 17;                                          // (it reaches 15.6 from its middle)

export function createOrnaments(o) {                                     // o: gust(x), dir(), calm(), spawn(type, o), night() 0..1, hour() 0..24, star() a shooting star
  const kept = new Map(); let list = [], t = 0;
  let head = null;                                                      // the kept head: { cv, res, sun, lost }
  function headFor(c, sun) {                                            // null: paint it as it is (while it fades in, or where a canvas does not tell its size)
    if (c.globalAlpha < 1 || typeof c.getTransform !== 'function') return null;
    const m = c.getTransform(), res = Math.pow(2, Math.ceil(Math.log2(Math.hypot(m.a, m.b) * SHARP) * 4 - 1e-4) / 4), at = Math.round(sun * 100) / 100, n = Math.ceil(HEAD * 2 * res);
    if (!(res > 0.05) || n > 1200) return null;
    if (head && head.res === res && head.sun === at && head.lost === lost) return head;
    const cv = head ? head.cv : document.createElement('canvas'); cv.width = cv.height = n; const k = cv.getContext('2d'); if (!k) return null;
    k.setTransform(res, 0, 0, res, HEAD * res, HEAD * res); flowerHead(k, at); return (head = { cv, res, sun: at, lost, w: n / res });
  }
  const ago = m => t - m.tap;                                           // seconds since it was touched
  const state = key => { let s = kept.get(key); if (!s) kept.set(key, s = { tap: -99, a: 0, va: 0, b: 0, vb: 0, n: 0, up: [] }); return s; };

  // days: how many garden days; open: how many lands; free(s, x, y, pad) = nothing else stands there; seed = { n, left, of } or null
  // beds: where the student put some of them (key -> number, model.js); those keep exactly that place, the others go round them.
  function place(days, open, free, seed, beds) {
    list = [];
    const thing = (id, s, x, y, bed) => ({ what: 'orn', type: id, id, key: ornKey(id), s, x, y, bed, size: 1, bw: SIZE[id][0] * 2.4, bh: SIZE[id][1], st: state(id) });
    const mine = id => { const b = beds && beds.get(ornKey(id)); if (b == null) return false; const p = bedXY(b); list.push(Object.assign(thing(id, p.s, p.x, p.y, b), { fixed: true })); return true; };
    const put = (id, s, wx, wy, more) => {                                // its own land first, then the lands next to it; a little closer to the rest if all is full
      if (s >= open) s = 0;
      const near = Array.from({ length: open }, (_, i) => i).sort((a, b) => Math.abs(a - s) - Math.abs(b - s) || a - b);
      for (const f of [0.82, 0.5]) for (const q of near) if (putAt(id, q, wx, wy, more, f)) return;
    };
    const putAt = (id, s, wx, wy, more, f) => {
      const pad = SIZE[id][0] * f;
      for (let n = 0; n < 420; n++) {                                    // the nearest free place round the wish
        const a = n * 2.4, d = 10 * Math.sqrt(n), x = wx + Math.cos(a) * d * 1.7, y = wy + Math.sin(a) * d * 0.55;
        if (x < 30 + pad || x > LAND - 30 - pad || y < 396 || y > 552 || !free(s, x, y, pad)) continue;
        if (list.some(q => q.s === s && Math.abs(q.x - s * LAND - x) < SIZE[q.id][0] * (f > 0.6 ? 1 : 0.7) + pad && Math.abs(q.y - y) < 22)) continue;
        list.push(Object.assign(thing(id, s, s * LAND + x, y, FREE + s * 10000 + Math.max(0, Math.round((NEAR_Y - y) / STEP_Y)) * 100 + Math.round(x / 10)), more)); return true;
      }
      return false;
    };
    const here = [CROWN].concat(ORNAMENTS).filter(q => q.at <= days), rest = here.filter(q => !mine(q.id));
    if (seed) put('seed', 0, 548, 548, { seed });
    for (const q of rest) put(q.id, q.land, q.x, q.y);
    return list;
  }

  function step(dt) {
    t += dt; dt = Math.min(dt, 0.05);
    for (const it of list) {
      const m = it.st, w = o.calm() ? 0 : o.gust(it.x), d = o.dir();
      if (it.id === 'vane' || it.id === 'armillary') { m.a += m.va * dt; m.va *= Math.exp(-dt * 0.9); if (it.id === 'vane') { const to = d * 0.5 + 0.25 * Math.sin(t * 0.7) * w; if (Math.abs(m.va) < 1.2) m.a += Math.sin(to - m.a) * Math.min(1, dt * 1.6); } else m.a += 0.16 * dt; }
      else if (it.id === 'hammock' || it.id === 'chimes' || it.id === 'great' || it.id === 'topiary') { const k = it.id === 'topiary' ? 90 : it.id === 'chimes' ? 14 : 7; m.va += (-k * m.a + 0.5 * d * Math.max(0, w - 0.55)) * dt; m.va *= Math.exp(-dt * (it.id === 'topiary' ? 2.6 : 0.5)); m.a += m.va * dt; }
      else if (it.id === 'bowl') { m.va = lerp(m.va, 0.12, Math.min(1, dt * 0.8)); m.a += m.va * dt; }
      else if (it.id === 'telescope') m.a = lerp(m.a, ago(m) < 5 ? 1 : 0, Math.min(1, dt * 2.2));
      else if (it.id === 'pond') m.a = lerp(m.a, (o.night() > 0.5 ? 0.35 : 1) * (ago(m) < 1.1 ? 0.1 : 1), Math.min(1, dt * 3));
      m.up = m.up.filter(q => t - q.t0 < 15);
    }
  }

  const hit = (it, x, y, slack) => { const [w, h] = SIZE[it.id]; return Math.abs(x) < Math.max(w, slack) && y < Math.max(6, slack * 0.4) && y > -Math.max(h, slack); };
  const rnd = (a, b) => a + Math.random() * (b - a), any = L => L[(Math.random() * L.length) | 0];
  const puffs = (it, type, n, more) => { for (let i = 0; i < n; i++) o.spawn(type, Object.assign({ x: it.x, y: it.y + 0.6 }, more(i, n))); };
  const glitter = (it, h, n, col) => puffs(it, 'spark', n, i => ({ h: h * rnd(0.7, 1.1), vx: Math.cos(i / n * TAU) * 50, vh: 40 + Math.sin(i / n * TAU) * 44, life: rnd(0.8, 1.5), col: col || [255, 224, 140] }));
  function tap(it, x) {
    const m = it.st, id = it.id, side = x > 0 ? -1 : 1; if (ago(m) < 0.5) return true;
    m.tap = t; m.n++;
    if (id === 'vane') { m.va = side * 16; glitter(it, 120, 8); }
    else if (id === 'armillary') { m.va = Math.min(14, m.va + 7); glitter(it, 74, 10); }
    else if (id === 'hammock') m.va += side * 2.4;
    else if (id === 'chimes') { m.va += side * 2.6; glitter(it, 70, 6, [220, 236, 255]); }
    else if (id === 'great') { m.va += side * 0.5; glitter(it, 90, 14); }
    else if (id === 'topiary') { m.va += side * 4.2; puffs(it, 'leaf', 12, () => ({ x: it.x + rnd(-18, 18), h: rnd(20, 96), vx: rnd(-60, 60), vh: rnd(20, 80), life: 5, size: 0.8, col: any([[52, 112, 54], [94, 156, 74], [124, 180, 90]]) })); }
    else if (id === 'bowl') { m.va = 2.6; glitter(it, 44, 8); }
    else if (id === 'sunflowers') puffs(it, 'petal', 14, () => ({ keep: 1, x: it.x + rnd(-34, 34), h: rnd(50, 96), vx: rnd(-34, 34), vh: rnd(4, 46), life: rnd(2, 3.6), col: any([[255, 205, 60], [250, 178, 34], [255, 226, 120]]) }));
    else if (id === 'arch') puffs(it, 'petal', 30, () => ({ x: it.x + rnd(-44, 44), h: rnd(84, 130), vx: rnd(-30, 30), vh: rnd(-6, 20), life: 6, col: any([[255, 214, 226], [246, 150, 184], [255, 250, 250]]) }));
    else if (id === 'pond') puffs(it, 'drop', 10, () => ({ x: it.x + rnd(-40, 40), h: 2, vx: rnd(-30, 30), vh: rnd(60, 130), life: 1 }));
    else if (id === 'tea') puffs(it, 'mist', 3, i => ({ x: it.x + 4, y: it.y + 0.4, h: 44 + i * 6, vx: rnd(-4, 8), vh: rnd(14, 24), life: rnd(1.6, 2.4), size: 0.24 }));
    else if (id === 'telescope') { glitter(it, 86, 6, [220, 236, 255]); if (o.night() > 0.5) o.star(); }
    else if (id === 'jets') puffs(it, 'drop', 26, () => ({ x: it.x + rnd(-40, 40), h: rnd(10, 60), vx: rnd(-60, 60), vh: rnd(80, 200), life: 1.6 }));
    else if (id === 'sky') { m.up.push({ t0: t, d: rnd(-1, 1), c: m.n }); if (m.up.length > 9) m.up.shift(); }
    else if (id === 'globe') glitter(it, 58, 18, [226, 240, 255]);
    else if (id === 'seed') { glitter(it, 34, 10, [190, 255, 170]); }
    else if (id === 'crown') glitter(it, 120, 26);
    else if (id === 'sundial') glitter(it, 50, 6);
    return true;
  }

  // ----- pictures -----
  function draw(c, it) {
    const m = it.st, night = o.night(), f = ago(m), L = [], lit = smooth((night - 0.15) / 0.4), wind = o.calm() ? 0 : o.gust(it.x) * o.dir();
    const line = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
    const ell = (x, y, rx, ry, col, a) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), a || 0, 0, TAU); c.fill(); };
    const poly = (pts, col) => { c.fillStyle = col; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); c.fill(); };
    const across = (x0, x1, cols) => { const g = c.createLinearGradient(x0, 0, x1, 0); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); return g; };
    const STONE = (w) => across(-w, w, ['#fbf1dc', '#e6d5b4', '#bfa985', '#8f7c5e']), WOOD = (x, w) => across(x - w, x + w, ['#c08a54', '#8f5f35', '#5d3c20']), BRASS = (w) => across(-w, w, ['#fff0b8', '#e6b64c', '#a8742a', '#6e4716']);
    const star = (x, y, r, col, rot) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 - Math.PI / 2 + (rot || 0), q = i % 2 ? r * 0.72 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); };
    const pedestal = (w, h) => { ell(0, 0, w * 1.15, w * 0.3, '#a3906f'); c.fillStyle = STONE(w); c.beginPath(); c.moveTo(-w * 1.1, -1); c.lineTo(-w * 1.1, -5); c.lineTo(-w * 0.62, -9); c.quadraticCurveTo(-w * 0.42, -h * 0.5, -w * 0.62, -h + 5); c.lineTo(-w * 0.95, -h); c.lineTo(w * 0.95, -h); c.lineTo(w * 0.62, -h + 5); c.quadraticCurveTo(w * 0.42, -h * 0.5, w * 0.62, -9); c.lineTo(w * 1.1, -5); c.lineTo(w * 1.1, -1); c.quadraticCurveTo(0, w * 0.34, -w * 1.1, -1); c.fill(); };
    const flame = (x, y, k, i) => { const fl = 1 + 0.12 * Math.sin(t * 9 + i * 2.1) + 0.07 * Math.sin(t * 17 + i), h = 5.4 * k * fl * (1 + 0.9 * Math.max(0, 1 - f / 1.3)); c.fillStyle = 'rgba(255,170,60,.95)'; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + 2.2 * k, y - h * 0.3, x, y); c.quadraticCurveTo(x - 2.2 * k, y - h * 0.3, x, y - h); c.fill(); ell(x, y - h * 0.3, 0.9 * k, h * 0.26, '#fff6cf'); };
    const tuft = (x, w, n, q) => { for (let i = 0; i < n; i++) { const a = x + (hash(q + i * 1.7) - 0.5) * w, h = 5 + 6 * hash(q + i * 3.9), e = a + (hash(q + i * 5.1) - 0.5) * 8; c.fillStyle = i % 2 ? '#3f8442' : '#6cab55'; c.beginPath(); c.moveTo(a - 1.3, 1); c.quadraticCurveTo(a - 1, -h * 0.6, e, -h); c.quadraticCurveTo(a + 1.6, -h * 0.5, a + 1.4, 1); c.closePath(); c.fill(); } };

    if (it.id === 'bowl') {
      pedestal(13, 28); ell(0, -30, 30, 8.4, '#9c8867');
      c.fillStyle = STONE(30); c.beginPath(); c.moveTo(-30, -33); c.quadraticCurveTo(-26, -18, 0, -18); c.quadraticCurveTo(26, -18, 30, -33); c.closePath(); c.fill();
      ell(0, -33, 30, 8.2, '#f3e6c9'); ell(0, -32.6, 26.5, 6.6, '#1f6d8c'); ell(-5, -33.4, 17, 3.6, 'rgba(150,220,235,.5)');
      if (f < 1.6) for (const q of [0, 0.4]) { const a = (f - q) / 1.2; if (a > 0 && a < 1) { c.strokeStyle = `rgba(255,255,255,${(0.7 * (1 - a)).toFixed(2)})`; c.lineWidth = 0.9; c.beginPath(); c.ellipse(0, -32.6, 25 * a, 6.2 * a, 0, 0, TAU); c.stroke(); } }
      const P = []; for (let i = 0; i < 6; i++) { const a = m.a + i * TAU / 6, r = i % 2 ? 0.78 : 0.5; P.push([Math.cos(a) * 25 * r, -32.6 + Math.sin(a) * 6 * r, i]); } P.sort((a, b) => a[1] - b[1]);
      for (const [x, y, i] of P) { ell(x, y, 3.4, 1.4, ['#d8583c', '#2f9a94', '#e8b23c'][i % 3]); ell(x, y - 0.8, 2.7, 1, '#fff3d4'); flame(x, y - 1, 1, i); }
      L.push([0, -40, 74, WARM, 0.5 * lit * (1 + 0.5 * Math.max(0, 1 - f))], [0, 0, 90, WARM, 0.26 * lit, 1]);
    } else if (it.id === 'vane') {
      tuft(0, 16, 7, 3); line([[0, 0], [0, -104]], '#3a3f4b', 4); line([[-0.9, -2], [-0.9, -102]], 'rgba(190,205,225,.55)', 1);
      ell(0, -62, 4.4, 4.4, '#e0ab42'); ell(-1.3, -63.4, 1.4, 1.4, '#fff3c4');
      for (const [x, y] of [[-17, 2.4], [17, -2.4], [-9, -4], [9, 4]]) { line([[0, -78], [x, -78 + y]], '#4a5060', 1.8); ell(x, -78 + y, 2.6, 2.6, '#e0ab42'); }
      ell(0, -105, 4, 4, '#e0ab42'); c.save(); c.translate(0, -112); const k = Math.cos(m.a); c.scale(Math.abs(k) < 0.12 ? 0.12 * (k < 0 ? -1 : 1) : k, 1);
      line([[-24, 0], [20, 0]], '#c8923a', 3); line([[-24, -0.8], [20, -0.8]], '#ffe9a6', 0.8); poly([[31, 0], [17, -7], [20, 0], [17, 7]], '#e6b64c'); poly([[-19, 0], [-32, -10], [-27, 0], [-32, 10]], '#1f8f8c'); poly([[-19, 0], [-32, -10], [-27, 0]], '#45b3ac'); star(-2, -9, 7, '#e6b64c'); star(-2, -9, 3.6, '#fff3c4'); c.restore();
    } else if (it.id === 'sunflowers') {
      const hr = o.hour(), sun = clamp((hr - 12) / 6.5, -1, 1) * (night > 0.5 ? 0 : 1), nod = f < 1.8 ? Math.sin(f * 9) * Math.exp(-f * 1.8) : 0, droop = smooth((night - 0.4) / 0.4), pic = headFor(c, sun);
      for (let i = 0; i < 7; i++) {
        const x = [-30, 24, -14, 34, 4, -38, 14][i], h = 62 + 30 * hash(i * 3.3 + 1), s = 0.85 + 0.35 * hash(i * 5.1), lean = wind * 4 + sun * 7 + nod * 12 * (i % 2 ? 1 : -1) + (hash(i * 2.2) - 0.5) * 6, tx = x + lean, ty = -h;
        c.strokeStyle = '#3c7a38'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, 1); c.quadraticCurveTo(x, -h * 0.6, tx, ty); c.stroke();
        for (const q of [0.35, 0.6]) { const ly = -h * q, d = (i + (q > 0.5 ? 1 : 0)) % 2 ? 1 : -1; c.fillStyle = d > 0 ? '#4f9242' : '#69ad52'; c.beginPath(); c.moveTo(x + lean * q * q, ly); c.quadraticCurveTo(x + d * 10, ly - 10, x + d * 19, ly - 1); c.quadraticCurveTo(x + d * 10, ly + 5, x + lean * q * q, ly); c.fill(); }
        c.save(); c.translate(tx, ty + droop * 3); c.rotate(droop * 0.5 * (i % 2 ? 1 : -1)); c.scale(s * (1 - 0.18 * Math.abs(sun)), s); c.translate(sun * 2, 0);
        if (pic) c.drawImage(pic.cv, -HEAD, -HEAD, pic.w, pic.w); else flowerHead(c, sun); c.restore();
      }
      tuft(0, 74, 16, 7);
    } else if (it.id === 'topiary') {
      c.fillStyle = across(-17, 17, ['#e2a06c', '#c46f41', '#8a4426']); c.beginPath(); c.moveTo(-15, -22); c.lineTo(15, -22); c.lineTo(11, 0); c.quadraticCurveTo(0, 4, -11, 0); c.closePath(); c.fill(); c.fillStyle = across(-17, 17, ['#f0b584', '#cf7c4c', '#94502e']); c.fillRect(-17, -26, 34, 5.4); ell(0, -26, 16.6, 3.4, '#4a3020');
      line([[0, -24], [m.a * 40, -96]], '#6d4a2c', 3.4);
      [[-40, 19], [-67, 14.5], [-89, 10]].forEach(([y, r], i) => {
        const x = m.a * (12 + i * 22), sq = 1 + 0.16 * Math.abs(m.va) * 0.2, g = c.createRadialGradient(x - r * 0.4, y - r * 0.5, r * 0.1, x, y, r * 1.05); g.addColorStop(0, '#a9d676'); g.addColorStop(0.5, '#4f9242'); g.addColorStop(1, '#1d4a2c'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, r * sq, r / sq, 0, 0, TAU); c.fill();
        for (let p = 0; p < 46; p++) { const a = p * 2.4, q = Math.sqrt((p + 0.5) / 46) * r * 0.97, lx = Math.cos(a) * q, ly = Math.sin(a) * q, up = -(lx * 0.5 + ly * 0.8) / r; c.fillStyle = up > 0.35 ? '#b4de80' : up > 0 ? '#6fb054' : up > -0.4 ? '#3c7f3c' : '#255a32'; c.beginPath(); c.ellipse(x + lx * sq, y + ly / sq, 2.5, 1.3, a, 0, TAU); c.fill(); }
      });
    } else if (it.id === 'sundial') {
      pedestal(16, 42); ell(0, -43, 25, 7.6, '#8f7c5e'); ell(0, -45, 25, 7.6, '#f3e6c9'); ell(0, -45, 21, 6.2, '#dcc79c');
      const spin = f < 1.8 ? smooth(f / 1.8) * TAU : 0, A = h => -Math.PI / 2 + (h - 12) / 12 * Math.PI * 0.86;                    // (noon points away from us)
      for (let h = 6; h <= 18; h++) { const a = A(h); line([[Math.cos(a) * 17, -45 + Math.sin(a) * 5], [Math.cos(a) * 20.4, -45 + Math.sin(a) * 6]], h % 3 ? '#9a8354' : '#6e4716', h % 3 ? 0.6 : 1.2); }
      const hr = o.hour(), a = A(clamp(hr, 5, 19)) + spin, day = 1 - lit; if (day > 0.05 || f < 2) { c.globalAlpha = Math.max(day, f < 2 ? 1 : 0) * 0.62; line([[0, -45], [Math.cos(a) * 17, -45 + Math.sin(a) * 5]], '#2c2a3a', 2.6); c.globalAlpha = 1; }
      poly([[-1.2, -45], [9, -44], [-1, -66]], '#c8923a'); poly([[-1.2, -45], [2, -45], [-1, -66]], '#ffe49a');
    } else if (it.id === 'hammock') {
      for (const s of [-1, 1]) { c.fillStyle = WOOD(s * 72, 4); c.beginPath(); c.moveTo(s * 69, 0); c.lineTo(s * 72 - 3, -74); c.lineTo(s * 72 + 3, -74); c.lineTo(s * 76, 0); c.closePath(); c.fill(); ell(s * 72, -76, 4.4, 4.4, '#e0ab42'); tuft(s * 72, 14, 5, s * 3 + 9); }
      const sw = m.a * 34, bx = sw, by = -22 + Math.abs(sw) * 0.12, y0 = -64, X = s => s * 54 + bx * 0.6;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) line([[s * 70, y0], [X(s), -40 + i * 3.4 - 6]], '#e7d3a2', 0.7);
      const edge = (d) => { c.beginPath(); c.moveTo(X(-1), -47 + d * 13); c.quadraticCurveTo(bx, by + d * 15 + 4, X(1), -47 + d * 13); };
      c.beginPath(); c.moveTo(X(-1), -47); c.quadraticCurveTo(bx, by + 2, X(1), -47); c.lineTo(X(1), -34); c.quadraticCurveTo(bx, by + 26, X(-1), -34); c.closePath(); c.save(); c.clip();
      for (let i = 0; i < 12; i++) { c.fillStyle = ['#1f8f8c', '#f6e6c4', '#d8583c', '#f6e6c4', '#e8b23c', '#f6e6c4'][i % 6]; c.fillRect(-60 + bx * 0.6 + i * 10, -60, 10.4, 80); } const g = c.createLinearGradient(0, -48, 0, 6); g.addColorStop(0, 'rgba(30,20,40,.38)'); g.addColorStop(0.4, 'rgba(30,20,40,0)'); g.addColorStop(1, 'rgba(30,20,40,.3)'); c.fillStyle = g; c.fillRect(-80, -60, 160, 80); c.restore();
      c.strokeStyle = '#fff6df'; c.lineWidth = 1.2; edge(1); c.stroke(); for (let i = 0; i < 15; i++) { const u = (i + 0.5) / 15, x = lerp(X(-1), X(1), u) + (bx - bx * 0.6) * 4 * u * (1 - u) * 0.5, y = -34 + 4 * u * (1 - u) * ((by + 26 + 34) / 2); line([[x, y], [x + wind, y + 5]], '#fff6df', 0.8); }
      ell(bx * 0.7 - 36, -42, 9, 4.6, '#f2b84a', 0.5);
    } else if (it.id === 'arch') {
      for (const s of [-1, 1]) { line([[s * 46, 0], [s * 46, -70]], '#f4efe2', 4); line([[s * 38, 0], [s * 38, -70]], '#d9cfb8', 3); for (let y = -10; y > -70; y -= 12) line([[s * 46, y], [s * 38, y]], '#e9e0cc', 1.6); }
      c.strokeStyle = '#f4efe2'; c.lineWidth = 4; c.beginPath(); c.arc(0, -70, 46, Math.PI, TAU); c.stroke(); c.strokeStyle = '#d9cfb8'; c.lineWidth = 3; c.beginPath(); c.arc(0, -70, 38, Math.PI, TAU); c.stroke();
      const sh = f < 1.6 ? Math.sin(f * 16) * Math.exp(-f * 2.6) * 3 : 0, at = u => { const w = 70 / (70 * 2 + 44 * Math.PI); return u < w ? [-42, -70 * u / w] : u > 1 - w ? [42, -70 * (1 - u) / w] : (a => [Math.cos(a) * 42, -70 + Math.sin(a) * 42])(Math.PI + (u - w) / (1 - 2 * w) * Math.PI); };
      for (let i = 0; i < 150; i++) { const u = hash(i * 1.31), [x, y] = at(u), a = hash(i * 2.7) * TAU, r = 11 * Math.sqrt(hash(i * 3.9)), px = x + Math.cos(a) * r + sh * (1 + y / -60) + wind * 1.4 * hash(i), py = y + Math.sin(a) * r; ell(px, py, 4, 2.1, ['#2c6b3a', '#3f8442', '#62a44f', '#8cc266'][(hash(i * 5.3) * 4) | 0], a); }
      for (let i = 0; i < 54; i++) { const [x, y] = at(hash(i * 7.31 + 2)), a = hash(i * 4.4) * TAU, r = 10 * Math.sqrt(hash(i * 6.1)), px = x + Math.cos(a) * r + sh * (1 + y / -60), py = y + Math.sin(a) * r, s = 2.2 + 1.6 * hash(i * 8.8), col = ['#f48ab0', '#ffd6e2', '#ffffff', '#e85c92'][i % 4]; for (let p = 0; p < 5; p++) ell(px + Math.cos(p * 1.257 + i) * s * 0.7, py + Math.sin(p * 1.257 + i) * s * 0.7, s * 0.62, s * 0.62, col); ell(px, py, s * 0.36, s * 0.36, '#ffd45a'); }
      tuft(-42, 18, 6, 2); tuft(42, 18, 6, 5);
    } else if (it.id === 'pond') {
      for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; ell(Math.cos(a) * 62, Math.sin(a) * 13.6 - 3, 9.4, 4.4, ['#d9cbaa', '#c4b48f', '#e8dcc0'][i % 3]); ell(Math.cos(a) * 62 - 1.4, Math.sin(a) * 13.6 - 4.4, 6.4, 2.2, 'rgba(255,250,232,.55)'); }
      const g = c.createLinearGradient(-60, 0, 60, 0); g.addColorStop(0, '#1c5f80'); g.addColorStop(0.5, '#2f8aa6'); g.addColorStop(1, '#1a5270'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -3, 56, 11, 0, 0, TAU); c.fill(); ell(-14, -6, 30, 3.4, 'rgba(190,236,246,.34)');
      const R = f < 2 ? [0, 0.35, 0.7] : [(t / 3.2) % 1 * 1.6 + 9]; if (f < 2) for (const q of R) { const a = (f - q) / 1.3; if (a > 0 && a < 1) { c.strokeStyle = `rgba(255,255,255,${(0.7 * (1 - a)).toFixed(2)})`; c.lineWidth = 1; c.beginPath(); c.ellipse(0, -3, 52 * a, 10 * a, 0, 0, TAU); c.stroke(); } }
      const bob = i => 0.5 * Math.sin(t * 1.3 + i * 2) + (f < 2 ? Math.sin(f * 8 - i) * Math.exp(-f * 2) * 1.6 : 0);
      [[-36, -4, 11], [-16, 1.5, 9], [8, -6.6, 10], [26, 0.6, 12], [42, -5, 8]].forEach(([x, y, r], i) => { c.fillStyle = i % 2 ? '#4f9a48' : '#3c8444'; c.beginPath(); c.moveTo(x, y + bob(i)); c.ellipse(x, y + bob(i), r, r * 0.3, 0, 0.4 + i, 0.4 + i + TAU * 0.92); c.closePath(); c.fill(); c.strokeStyle = 'rgba(190,230,150,.6)'; c.lineWidth = 0.6; c.stroke(); });
      [[-34, -6, 1.1, '#f7a8c8'], [12, -8, 1, '#fff6fa'], [28, -2, 1.25, '#f48ab0']].forEach(([x, y, s, col], i) => { const op = m.a, Y = y + bob(i); for (const row of [0, 1]) for (let p = 0; p < 7; p++) { const a = -Math.PI / 2 + (p - 3) * (0.2 + 0.28 * op) * (row ? 0.7 : 1), l = (row ? 7.5 : 9.5) * s; c.fillStyle = row ? '#fff3f8' : col; c.beginPath(); c.ellipse(x + Math.cos(a) * l * 0.5, Y + Math.sin(a) * l * 0.5, l * 0.52, 1.9 * s, a, 0, TAU); c.fill(); } if (op > 0.4) ell(x, Y - 2.6 * s, 2 * s, 1.5 * s, '#ffd04a'); });
    } else if (it.id === 'chimes') {
      for (const s of [-1, 1]) { c.fillStyle = WOOD(s * 34, 3.4); c.fillRect(s * 34 - 2.8, -92, 5.6, 92); tuft(s * 34, 14, 5, s + 4); } c.fillStyle = '#7d5230'; c.beginPath(); c.moveTo(-44, -92); c.quadraticCurveTo(0, -108, 44, -92); c.lineTo(42, -87); c.quadraticCurveTo(0, -101, -42, -87); c.closePath(); c.fill(); line([[-42, -92], [-20, -97.6], [0, -99.4], [20, -97.6], [42, -92]], 'rgba(255,224,170,.55)', 1);
      const N = 7; for (let i = 0; i < N; i++) { const x = -24 + i * 8, y0 = -94 - 3 * (1 - Math.pow(x / 34, 2)), a = m.a * (0.8 + 0.5 * hash(i * 3)) + 0.05 * Math.sin(t * 2.3 + i * 1.3) * (0.4 + Math.abs(wind)), len = 26 + 22 * (1 - Math.abs(i - 3) / 3.4), s0 = 12; c.save(); c.translate(x, y0); c.rotate(a); line([[0, 0], [0, s0]], '#e7d3a2', 0.7); const g = c.createLinearGradient(-2.4, 0, 2.4, 0); g.addColorStop(0, '#f6fbff'); g.addColorStop(0.45, '#a9bccb'); g.addColorStop(1, '#56697a'); c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(-2.4, s0, 4.8, len, 2) : c.rect(-2.4, s0, 4.8, len); c.fill(); c.restore(); }
      c.save(); c.translate(0, -97); c.rotate(m.a * 1.3); line([[0, 0], [0, 62]], '#e7d3a2', 0.7); star(0, 68, 7, '#e0ab42', t * 0.2); star(0, 68, 3.6, '#fff3c4', t * 0.2); c.restore();
    } else if (it.id === 'armillary') {
      pedestal(14, 38); line([[0, -38], [0, -44]], '#a8742a', 4); c.save(); c.translate(0, -68); const R = 24;
      const ring = (a, tilt, w, r, front) => { c.save(); c.rotate(tilt); const k = Math.cos(a); c.strokeStyle = front ? '#e6b64c' : '#8a5f22'; c.lineWidth = w; c.beginPath(); c.ellipse(0, 0, r, Math.max(0.6, Math.abs(k) * r), 0, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); if (front) { c.strokeStyle = 'rgba(255,246,200,.8)'; c.lineWidth = w * 0.3; c.beginPath(); c.ellipse(0, -w * 0.2, r, Math.max(0.6, Math.abs(k) * r), 0, 0.4, Math.PI * 0.6); c.stroke(); } c.restore(); };
      const S = [[m.a, 0.4, 2.6, R], [m.a * 0.7 + 1, -0.8, 2.2, R * 0.9], [m.a * 1.3 + 2, 1.5, 2, R * 0.8]]; for (const q of S) ring(...q, false); const g = c.createRadialGradient(-3, -3, 1, 0, 0, 9); g.addColorStop(0, '#dff6ff'); g.addColorStop(0.5, '#3f8fc4'); g.addColorStop(1, '#173f6e'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); for (const q of S) ring(...q, true);
      c.strokeStyle = BRASS(R); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R + 2, 0, TAU); c.stroke(); line([[-R * 0.9, R * 0.9], [R * 0.9, -R * 0.9]], '#c8923a', 1.6); star(R * 0.95, -R * 0.95, 4, '#ffe49a'); c.restore();
    } else if (it.id === 'lights') {
      for (const s of [-1, 1]) { c.fillStyle = WOOD(s * 96, 3.4); c.fillRect(s * 96 - 3, -92, 6, 92); ell(s * 96, -93, 4, 3, '#e0ab42'); tuft(s * 96, 14, 5, s + 12); }
      const N = 11, sag = 22, Y = u => -88 + sag * 4 * u * (1 - u) + Math.sin(t * 1.5 + u * 5) * 1.4 * (0.4 + Math.abs(wind)); c.strokeStyle = '#3a3f4b'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i <= 24; i++) { const u = i / 24; i ? c.lineTo(lerp(-96, 96, u), Y(u)) : c.moveTo(-96, Y(0)); } c.stroke();
      const C = [[255, 206, 110], [255, 130, 110], [120, 220, 170], [130, 180, 255], [220, 150, 255]];
      for (let i = 0; i < N; i++) { const u = (i + 0.5) / N, x = lerp(-96, 96, u), y = Y(u) + 6, col = C[(i + (f < 4 ? Math.floor(f * 6) : 0)) % 5], run = f < 2.4 ? Math.exp(-Math.pow((f * 1.4 - u - 0.1) * 5, 2)) : 0, on = clamp(0.35 + lit * 0.65 + run); line([[x, y - 5], [x, y - 1]], '#3a3f4b', 1.6); const g = c.createRadialGradient(x - 1.2, y + 1.4, 0.4, x, y + 3, 5); g.addColorStop(0, '#fffdf2'); g.addColorStop(0.5, `rgb(${col})`); g.addColorStop(1, `rgba(${col.map(v => v * 0.6 | 0)},1)`); c.fillStyle = g; c.beginPath(); c.ellipse(x, y + 3.4, 3.7, 4.9, 0, 0, TAU); c.fill(); L.push([x, y + 3, 12 + 14 * run, col, 0.5 * lit * on + 0.4 * run]); }
      L.push([0, 0, 130, WARM, 0.22 * lit, 1]);
    } else if (it.id === 'tea') {
      const hop = f < 0.7 ? Math.sin(f / 0.7 * Math.PI) * 7 : 0;
      ell(0, 1, 60, 12, 'rgba(20,40,30,.2)'); ell(0, 0, 58, 11.5, '#9c3a34'); ell(0, 0, 52, 10, '#c8573f'); ell(0, 0, 43, 8, '#f0d9a6'); ell(0, 0, 40, 7.3, '#1f7d7c'); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; ell(Math.cos(a) * 47.5, Math.sin(a) * 9, 1.6, 0.8, '#f0d9a6'); }
      const cush = (x, col, dk, h) => { c.save(); c.translate(x, -h); c.fillStyle = dk; c.beginPath(); c.ellipse(0, -3, 17, 6.4, 0, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.ellipse(0, -6.5, 16.6, 6.2, 0, 0, TAU); c.fill(); ell(-4, -8.6, 8, 2.4, 'rgba(255,255,255,.28)'); ell(0, -7, 1.5, 0.8, dk); c.restore(); };
      cush(-42, '#e8a13c', '#a8641c', hop); cush(43, '#3d8fb8', '#1f5a80', hop * 0.8);
      for (const x of [-15, 15]) line([[x, -12], [x * 1.1, 2]], '#6d4526', 2.8); c.fillStyle = '#6d4526'; c.beginPath(); c.ellipse(0, -13, 24, 6, 0, 0, TAU); c.fill(); ell(0, -15.4, 24, 5.8, '#a8733f'); ell(0, -15.6, 20.6, 4.7, '#d9a95a'); star(0, -15.6, 0, '#fff');
      c.save(); c.translate(-2, -17 - hop * 0.4); c.rotate(f < 1.4 ? 0.34 * Math.sin(Math.PI * f / 1.4) : 0); c.strokeStyle = '#b9862f'; c.lineWidth = 1.8; c.beginPath(); c.arc(-8.6, -8, 4.6, 1, 5.2); c.stroke(); c.beginPath(); c.moveTo(6, -6); c.quadraticCurveTo(13, -8, 14, -15); c.stroke(); c.fillStyle = BRASS(9); c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(-12, -8, -4, -15); c.lineTo(4, -15); c.quadraticCurveTo(12, -8, 6, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-5, -15); c.quadraticCurveTo(0, -22, 5, -15); c.closePath(); c.fill(); ell(0, -20, 1.5, 1.8, '#ffe49a'); ell(-3.4, -9, 1.5, 4, 'rgba(255,255,240,.7)'); c.restore();
      for (const x of [-14, 13, 18]) { poly([[x - 2.2, -21], [x + 2.2, -21], [x + 1.6, -15.4], [x - 1.6, -15.4]], 'rgba(236,246,250,.75)'); poly([[x - 2, -19.4], [x + 2, -19.4], [x + 1.5, -15.6], [x - 1.5, -15.6]], '#b5502c'); }
      for (let i = 0; i < 2; i++) { const a = (t * 0.45 + i * 0.5) % 1; c.globalAlpha = 0.34 * Math.sin(Math.PI * a); c.strokeStyle = '#ffffff'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(12 + i * 4, -22 - a * 6); c.quadraticCurveTo(16 - a * 6, -30 - a * 8, 13 + i * 3, -36 - a * 12); c.stroke(); } c.globalAlpha = 1;
    } else if (it.id === 'telescope') {
      for (const [x, y, w] of [[-21, 1, 3], [19, 2, 3], [3, -5, 2.4]]) line([[0, -52], [x, y]], '#7a4f29', w); for (const [x, y] of [[-21, 1], [19, 2]]) line([[-0.8, -52], [x - 0.8, y]], 'rgba(255,224,170,.45)', 0.9); line([[-11, -24], [10, -24]], '#b9862f', 1.4); ell(0, -54, 5, 5, '#b9862f'); ell(-1.4, -55.4, 1.6, 1.6, '#fff0b8');
      c.save(); c.translate(0, -60); c.rotate(-0.34 - 0.5 * m.a); const tube = (x0, x1, h, cols) => { const g = c.createLinearGradient(0, -h, 0, h); cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q)); c.fillStyle = g; c.fillRect(x0, -h, x1 - x0, h * 2); }, B = ['#fff0b8', '#e6b64c', '#8a5a1e'], D = ['#5f7f9a', '#264a66', '#122c42'];
      tube(-34, -22, 3, B); tube(-22, 6, 4.6, D); tube(-24, -20, 5.2, B); tube(4, 9, 6, B); tube(9, 34, 6.4, D); tube(32, 38, 7.4, B); ell(38, 0, 1.8, 7, '#bfe6f6'); if (f < 2) { const a = Math.sin(Math.PI * clamp(f / 2)); ell(39, -2, 1.6 + 2 * a, 2 + 5 * a, `rgba(255,255,255,${a.toFixed(2)})`); } c.restore(); tuft(-20, 12, 4, 3); tuft(19, 12, 4, 8);
    } else if (it.id === 'jets') {
      ell(0, 0, 56, 12, '#a3906f'); ell(0, -2, 55, 11.6, '#efe2c6'); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; ell(Math.cos(a) * 50, -2 + Math.sin(a) * 10.4, 2.6, 1.1, i % 2 ? '#1f7d7c' : '#d8823c'); } ell(0, -2, 44, 8.8, '#2f8aa6'); ell(-8, -4, 26, 4, 'rgba(200,240,248,.4)'); star(0, -2, 0, '#fff');
      const burst = f < 2.6 ? Math.sin(Math.PI * clamp(f / 2.6)) : 0, J = []; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; J.push([Math.cos(a) * 34, -2 + Math.sin(a) * 6.6, 20 + 12 * Math.sin(t * 1.6 + i * TAU / 8) + 34 * burst * (0.6 + 0.4 * Math.sin(i * 2 + f * 5)), -Math.cos(a) * 12]); } J.push([0, -2, 40 + 10 * Math.sin(t * 0.9) + 36 * burst, 0]); J.sort((a, b) => a[1] - b[1]);
      const still = o.calm(); for (const [x, y, h, dx] of J) { c.strokeStyle = 'rgba(226,246,255,.82)'; c.lineWidth = 1.9; c.beginPath(); c.moveTo(x, y); if (dx) c.bezierCurveTo(x + dx * 0.2, y - h * 1.25, x + dx * 0.8, y - h * 1.25, x + dx, y); else { c.lineTo(x, y - h); } c.stroke(); if (!dx) for (const s of [-1, 1]) { c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y - h); c.quadraticCurveTo(x + s * 7, y - h - 5, x + s * 10, y - h * 0.5); c.stroke(); } if (!still) for (let i = 0; i < 3; i++) { const u = (t * 1.3 + i * 0.33 + x) % 1, q = u < 0 ? u + 1 : u; ell(x + dx * q, y - h * 4 * q * (1 - q) * (dx ? 0.94 : 0.25) - (dx ? 0 : h * (1 - q)), 1.1, 1.1, 'rgba(255,255,255,.95)'); } ell(x + dx, y, 4 + Math.sin(t * 6 + x), 1.3, 'rgba(255,255,255,.55)'); }
      L.push([0, -20, 80, [150, 215, 255], 0.4 * lit], [0, 0, 110, [120, 200, 255], 0.26 * lit, 1]);
    } else if (it.id === 'great') {
      line([[0, 0], [0, -14]], '#3a3f4b', 8); c.fillStyle = '#3a3f4b'; c.beginPath(); c.ellipse(0, 0, 20, 5, 0, 0, TAU); c.fill(); c.save(); c.translate(0, -12); c.rotate(m.a * 0.2); const on = clamp(0.4 + 0.6 * lit + 0.6 * Math.max(0, 1 - f / 1.6)), W = 28, H = 78;
      const body = () => { c.beginPath(); c.moveTo(-15, 0); c.quadraticCurveTo(-W - 4, -H * 0.36, -W * 0.7, -H * 0.76); c.lineTo(-10, -H); c.lineTo(10, -H); c.lineTo(W * 0.7, -H * 0.76); c.quadraticCurveTo(W + 4, -H * 0.36, 15, 0); c.closePath(); }; const g = c.createRadialGradient(0, -H * 0.42, 3, 0, -H * 0.42, 44); g.addColorStop(0, `rgba(255,246,200,${on})`); g.addColorStop(0.5, `rgba(255,186,84,${0.5 + 0.5 * on})`); g.addColorStop(1, '#a8641c'); c.fillStyle = '#8a5a1e'; body(); c.fill(); c.fillStyle = g; body(); c.fill();
      c.save(); body(); c.clip(); const rot = t * 0.12 + (f < 3 ? smooth(f / 3) * 2.4 : 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rot + r * 0.4, z = Math.cos(a); if (z < 0) continue; const x = Math.sin(a) * (W + 2), y = -10 - r * 18; star(x, y, 6.6 * (0.45 + 0.55 * z), ['#1f8f8c', '#d8583c', '#2f62a8', '#8a3f74'][(i + r) % 4]); star(x, y, 3.4 * (0.45 + 0.55 * z), '#fff3c4'); } c.restore();
      c.strokeStyle = '#4a3010'; c.lineWidth = 2; body(); c.stroke(); for (const u of [0.06, 0.95]) line([[-12 - u * 2, -H * u], [12 + u * 2, -H * u]], '#e0ab42', 2.6); c.fillStyle = BRASS(14); c.beginPath(); c.moveTo(-13, -H); c.quadraticCurveTo(-9, -H - 18, 0, -H - 24); c.quadraticCurveTo(9, -H - 18, 13, -H); c.closePath(); c.fill(); ell(0, -H - 27, 3.4, 3.4, '#ffe49a'); c.restore();
      L.push([0, -48, 120, WARM, 0.7 * lit * on], [0, 0, 170, WARM, 0.3 * lit, 1]);
    } else if (it.id === 'sky') {
      c.fillStyle = '#6d4526'; c.fillRect(-24, -18, 48, 18); for (let i = 0; i < 3; i++) { c.fillStyle = ['#b98149', '#a56f3c', '#93612f'][i]; c.fillRect(-25, -18 + i * 6, 50, 5); } for (const x of [-22, 22]) { c.fillStyle = '#7d5230'; c.fillRect(x - 2.4, -20, 4.8, 21); }
      const paper = (x, y, s, i, a) => { c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s); const g = c.createRadialGradient(0, 4, 1, 0, -2, 15); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, ['#ffb45a', '#ff9a7a', '#ffd27a'][i % 3]); g.addColorStop(1, ['#d8702c', '#c84f4a', '#e0982c'][i % 3]); c.fillStyle = g; c.beginPath(); c.moveTo(-7, 10); c.quadraticCurveTo(-13, -4, -8, -13); c.quadraticCurveTo(0, -17, 8, -13); c.quadraticCurveTo(13, -4, 7, 10); c.closePath(); c.fill(); c.strokeStyle = 'rgba(120,50,20,.4)'; c.lineWidth = 0.6; for (const q of [-3.4, 3.4]) { c.beginPath(); c.moveTo(q * 1.6, -14); c.quadraticCurveTo(q * 2.4, -2, q, 10); c.stroke(); } c.restore(); };
      paper(-13, -26, 0.72, 0, 1); paper(13, -27, 0.72, 1, 1); if (f > 1.4 || m.n === 0) paper(0, -31, 0.86, m.n + 2, smooth((f - 1.4) / 0.8) || (m.n ? 0 : 1));
      c.fillStyle = '#c4905a'; c.fillRect(-26, -20, 52, 4.6);
      for (const q of m.up) { const a = t - q.t0, y = -31 - 18 * a - 2.6 * a * a, x = (q.d * 5 + wind * 5) * a + Math.sin(a * 0.9 + q.d * 5) * 9, al = 1 - smooth((a - 10.5) / 4), s = 0.86 + 0.16 * Math.sin(a) - a * 0.02; if (al <= 0) continue; paper(x, y, s, q.c + 1, al); L.push([x, y, 44, [255, 190, 110], al * (0.25 + 0.6 * lit)]); }
      L.push([0, -26, 60, WARM, 0.42 * lit]);
    } else if (it.id === 'globe') {
      pedestal(13, 34); ell(0, -35, 10, 3, '#b9862f'); const g = c.createRadialGradient(-6, -62, 1, 0, -54, 21); if (night > 0.5) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#8fa4d8'); g.addColorStop(0.7, '#24356e'); g.addColorStop(1, '#0e1638'); } else { g.addColorStop(0, '#ffffff'); g.addColorStop(0.28, '#c6e2f4'); g.addColorStop(0.62, '#6fa4cc'); g.addColorStop(1, '#3a5a78'); } c.fillStyle = g; c.beginPath(); c.arc(0, -54, 20, 0, TAU); c.fill();
      c.save(); c.beginPath(); c.arc(0, -54, 20, 0, TAU); c.clip(); c.fillStyle = night > 0.5 ? 'rgba(20,52,44,.8)' : 'rgba(86,140,70,.75)'; c.beginPath(); c.ellipse(0, -34, 24, 13, 0, 0, TAU); c.fill(); const sw = f < 2.4 ? f * 3 : t * 0.15; for (let i = 0; i < 5; i++) { const x = ((i * 11 + sw * 14) % 55) - 27; ell(x, -46 - 2 * hash(i), 2.6, 5, night > 0.5 ? 'rgba(14,40,40,.8)' : 'rgba(40,96,54,.8)'); } c.restore(); ell(-7, -63, 5, 3, 'rgba(255,255,255,.9)', -0.6); if (f < 1.4) { const a = Math.sin(Math.PI * f / 1.4); star(-7, -62, 12 * a, `rgba(255,255,255,${(0.9 * a).toFixed(2)})`, f); }
      L.push([0, -54, 46, [200, 224, 255], 0.3 * lit]);
    } else if (it.id === 'seed') {
      const ripe = it.seed ? 1 - it.seed.left / Math.max(1, it.seed.of) : 0, beat = 0.5 + 0.5 * Math.sin(t * 2.2), sq = f < 1 ? Math.sin(f * 14) * Math.exp(-f * 4) : 0;
      c.save(); c.scale(1 + 0.08 * sq, 1 - 0.1 * sq); c.fillStyle = across(-14, 14, ['#8fd0c8', '#2f9a94', '#14605e']); c.beginPath(); c.moveTo(-11, -17); c.lineTo(11, -17); c.lineTo(8, 0); c.quadraticCurveTo(0, 2.6, -8, 0); c.closePath(); c.fill(); c.fillStyle = across(-14, 14, ['#b4e6de', '#3fb0a8', '#1d7370']); c.fillRect(-13, -20, 26, 4.4); for (let i = -1; i <= 1; i++) star(i * 6, -9, 2.6, '#f2c85a'); ell(0, -20, 12.4, 2.8, '#4a3020');
      const h = 5 + 13 * ripe; if (ripe > 0.05) { line([[0, -20], [Math.sin(t * 1.7) * 1.4, -20 - h]], '#57a94f', 1.8); for (const s of [-1, 1]) { c.fillStyle = s < 0 ? '#8fd46a' : '#5fae4c'; c.beginPath(); c.ellipse(s * 5, -20 - h * 0.55, 5.4 * ripe + 1, 2.4, s * -0.5, 0, TAU); c.fill(); } }
      const y = -21 - h, r = 4.6 + 2 * ripe + 0.5 * beat; const g = c.createRadialGradient(-1.4, y - 1.6, 0.4, 0, y, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#f5cf62'); g.addColorStop(1, '#b97a24'); c.fillStyle = g; c.beginPath(); c.moveTo(0, y - r * 1.5); c.quadraticCurveTo(r * 1.15, y - r * 0.2, 0, y + r); c.quadraticCurveTo(-r * 1.15, y - r * 0.2, 0, y - r * 1.5); c.fill(); c.restore();
      L.push([0, y, 34 + 8 * beat, [255, 236, 150], 0.3 + 0.2 * beat + 0.3 * Math.max(0, 1 - f)]);
    } else if (it.id === 'crown') {
      for (const s of [-1, 1]) { c.fillStyle = across(s * 56 - 9, s * 56 + 9, ['#fbf1dc', '#e6d5b4', '#a08a66']); c.fillRect(s * 56 - 8, -92, 16, 92); c.fillStyle = '#f3e6c9'; c.fillRect(s * 56 - 10.5, -97, 21, 6); c.fillRect(s * 56 - 10.5, -5, 21, 6); star(s * 56, -60, 7, '#1f8f8c'); star(s * 56, -60, 4, '#f2c85a'); ell(s * 56, -106, 8, 9, '#d9a43c'); ell(s * 56 - 2.6, -109, 2.4, 3.4, '#fff0b8'); }
      c.strokeStyle = '#8a5a1e'; c.lineWidth = 9; c.beginPath(); c.moveTo(-50, -92); c.quadraticCurveTo(-34, -132, 0, -144); c.quadraticCurveTo(34, -132, 50, -92); c.stroke(); c.strokeStyle = '#f0c766'; c.lineWidth = 5.6; c.stroke(); c.strokeStyle = '#fff3c4'; c.lineWidth = 1.2; c.stroke(); star(0, -120, 13, '#e0ab42', t * 0.1); star(0, -120, 7, '#fff3c4', -t * 0.1);
      const op = f < 4 ? Math.sin(Math.PI * clamp(f / 4)) : 0.12; for (const s of [-1, 1]) { c.save(); c.translate(s * 47, 0); c.scale(s * -(1 - 0.72 * op), 1); for (let i = 0; i < 6; i++) { const x = 3 + i * 8, h = 66 + 16 * Math.sin((i + 0.5) / 6 * Math.PI * 0.5); line([[x, -3], [x, -h]], '#a8742a', 2.4); line([[x - 0.6, -3], [x - 0.6, -h]], '#ffe49a', 0.8); ell(x, -h - 2.4, 2, 3, '#f0c766'); } for (const y of [-8, -40, -62]) line([[2, y], [45, y]], '#c8923a', 2.4); star(24, -51, 8, '#f0c766'); star(24, -51, 4, '#1f8f8c'); c.restore(); }
      L.push([0, -120, 80, WARM, 0.6 * lit], [0, 0, 130, WARM, 0.24 * lit, 1]);
    }
    return L;
  }
  return { place, step, draw, hit, tap, list: () => list };
}
