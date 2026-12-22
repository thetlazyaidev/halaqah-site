// Things to play with in the garden, and one small thing hidden in it each day.
//
// A ball to kick (tap it, or flick it with the finger; it rolls down the hills), a kite that loops, paper boats on the stream,
// pinwheels, a swing, dandelion clocks to blow. None of it is earned, counted or saved, and nothing says how well one plays.
// The small thing of the day is picked up with a tap; the page (view-portal.js) remembers which were found, on that phone only.
// No people, no animals, no sound.
//
// scene.js asks `place` for the things when it lays the garden out, puts them among its own ({ what: 'toy', kind, x, y }), and
// calls `step` each frame, `draw` for each one in view (the canvas stands at its foot, one unit = one unit of the garden there),
// `hit` and `tap` for a finger, `flick` when a ball is swept away. The ground's shape, the wind and the sparks come from scene.js.
import { hash } from './sky.js';
import { STREAM } from './model.js';

const TAU = Math.PI * 2, LAND = 900;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };

// What may lie in the grass, with the words the page shows for it.
export const FINDS = [['tile', 'a blue star tile'], ['shell', 'a sea shell'], ['key', 'a brass key'], ['compass', 'a small compass'], ['marble', 'a glass marble'], ['top', 'a spinning top'],
  ['acorn', 'an acorn'], ['gem', 'a green gem'], ['hourglass', 'an hourglass'], ['spyglass', 'a spyglass'], ['lamp', 'a little lantern'], ['cup', 'a tea glass']].map(([id, name]) => ({ id, name }));

// Which land has what: [kind, x in the land, y]. Orchards take turns.
const WISH = {
  court: [['ball', 640, 530], ['kite', 806, 430], ['clock', 190, 548]], stream: [['boat', 0, 0], ['clock', 250, 545]], lights: [['wheel', 660, 540], ['wheel', 700, 528], ['wheel', 735, 544]],
  tiles: [['ball', 250, 530]], arches: [['clock', 620, 530], ['clock', 730, 552], ['clock', 230, 540]], rosearch: [['wheel', 240, 540], ['wheel', 284, 530]],
  terrace: [['kite', 700, 470]], fountain: [['ball', 660, 530]], canopy: [['swing', 690, 500]],
};
const ORCHARD = [[['swing', 260, 500], ['clock', 640, 545]], [['kite', 720, 450], ['ball', 240, 535]], [['wheel', 640, 538], ['wheel', 684, 546], ['clock', 230, 545]]];
const PAIRS = [['#1f8f8c', '#f2b84a'], ['#c8502f', '#f6e6c4'], ['#2f62a8', '#f4efe2'], ['#8a3f74', '#f0b65a'], ['#3b8a4e', '#f7e3a0']];
const ROOM = { ball: 14, kite: 12, clock: 12, wheel: 10, swing: 34, find: 10 };
const R = 12, BOATS = 4;

export function createPlay(o) {                                          // o: lift, gust, dir, calm, spawn, wide() (how far the open garden reaches), found(id)
  const kept = new Map();                                                // what a toy is doing, by its key: it goes on when the garden is laid out again
  let list = [], rings = [], t = 0, sortY = 0;
  const state = (key, make) => { let s = kept.get(key); if (!s) kept.set(key, s = make()); return s; };

  // lands = [{ s, id }] that are open and built; free(s, x, y, pad) = nothing else stands there; find = { id, day } or null
  function place(lands, free, find) {
    list = [];
    const put = (key, kind, s, wx, wy, more) => {
      const pad = ROOM[kind];
      for (let n = 0; n < 160; n++) {                                    // the nearest free place round the wish
        const a = n * 2.4, d = 11 * Math.sqrt(n) * (n ? 1 : 0), x = wx + Math.cos(a) * d * 1.7, y = wy + Math.sin(a) * d * 0.55;
        if (x < 40 || x > LAND - 40 || y < 350 || y > 558 || !free(s, x, y, pad)) continue;
        const it = Object.assign({ what: 'toy', key, kind, s, x: s * LAND + x, y }, more); list.push(it); return it;
      }
      return null;
    };
    for (const { s, id } of lands) (WISH[id] || ORCHARD[s % 3]).forEach(([kind, x, y], i) => {
      const key = s + kind + i;
      if (kind === 'boat') { for (let b = 0; b < BOATS; b++) { const m = state(key + b, () => ({ i: 20, on: b ? 0 : 1, go: 0, f: b ? 0 : 1 })); list.push({ what: 'toy', key: key + b, kind, s, n: b, st: m, x: 0, y: 0 }); sail(list[list.length - 1]); } return; }
      const it = put(key, kind, s, x, y, { n: s + i }); if (!it) return;
      it.st = state(key, () => ({ x: it.x, y: it.y, h: 0, vx: 0, vy: 0, vh: 0, rot: hash(s + i) * 6, spin: 0, a: 0, va: 0, loop: -9, blown: -99 }));
      if (kind === 'ball') { it.x = it.st.x; it.y = it.st.y; }
    });
    if (find && lands.length) {
      const l = lands[Math.floor(hash(find.day * 3.17 + 5) * lands.length) % lands.length];
      for (let n = 0; n < 12; n++) { const it = put('find' + find.day, 'find', l.s, 90 + 720 * hash(find.day * 1.9 + n * 7.3), 420 + 130 * hash(find.day * 2.7 + n * 3.1), { id: find.id, st: state('find' + find.day, () => ({ took: 0 })) }); if (it) break; }
    }
    return list;
  }
  function sail(it) { const m = it.st, i = Math.min(STREAM.length - 1.01, m.i), a = STREAM[Math.floor(i)], b = STREAM[Math.floor(i) + 1], f = i - Math.floor(i); it.x = it.s * LAND + lerp(a.x, b.x, f); it.y = lerp(a.y, b.y, f) + 0.5; }

  // One step of time. Returns true when something has moved nearer or farther, so that the order of drawing changes.
  function step(dt) {
    t += dt; dt = Math.min(dt, 0.05); let moved = 0;
    rings = rings.filter(r => t - r.t0 < 1.5);
    for (const it of list) {
      const m = it.st, wind = o.gust(it.x);
      if (it.kind === 'ball') {
        if (m.h > 0 || m.vh > 0) { m.vh -= 620 * dt; m.h += m.vh * dt; if (m.h <= 0) { m.h = 0; m.vh = m.vh < -70 ? -m.vh * 0.5 : 0; m.vx *= 0.9; m.vy *= 0.9; } }
        else if (m.vx || m.vy) {                                         // on the grass: the hills pull it down, the grass slows it
          m.vx += -(o.lift(m.x + 6, m.y) - o.lift(m.x - 6, m.y)) / 12 * 190 * dt; m.vy += -(o.lift(m.x, m.y + 5) - o.lift(m.x, m.y - 5)) / 10 * 26 * dt;
          const slow = Math.exp(-dt * 0.95); m.vx *= slow; m.vy *= slow; if (Math.hypot(m.vx, m.vy * 2) < 7) m.vx = m.vy = 0;
        }
        if (m.vx || m.vy || m.vh || m.h) {
          m.x += m.vx * dt; m.y += m.vy * dt; m.rot += m.vx * dt / R;
          if (m.x < 24) { m.x = 24; m.vx = Math.abs(m.vx) * 0.6; } if (m.x > o.wide() - 24) { m.x = o.wide() - 24; m.vx = -Math.abs(m.vx) * 0.6; }
          const back = m.x < LAND && Math.abs(m.x - 450) < 400 ? 416 : 350; if (m.y < back) { m.y = back; m.vy = Math.abs(m.vy) * 0.6; } if (m.y > 560) { m.y = 560; m.vy = -Math.abs(m.vy) * 0.6; }
          moved = Math.max(moved, Math.abs(m.y - it.y)); it.x = m.x; it.y = m.y;
        }
      } else if (it.kind === 'boat') {
        if (m.go) { m.i += dt * 2.5 * (0.8 + 0.4 * wind); if (m.i >= 60) m.f -= dt; if (m.f <= 0 || m.i > STREAM.length - 2) { m.on = m.go = 0; m.f = 0; m.i = 20; if (!list.some(q => q.kind === 'boat' && q.s === it.s && q.st.on && !q.st.go)) m.on = 1; } }
        else if (m.on) m.f = Math.min(1, m.f + dt * 0.8);
        const y = it.y; sail(it); moved = Math.max(moved, Math.abs(it.y - y));
      } else if (it.kind === 'wheel') { m.rot += dt * (o.calm() ? 0 : 0.5 + 4.5 * wind + m.spin) * o.dir(); m.spin *= Math.exp(-dt * 0.75); }
      else if (it.kind === 'swing') { m.va += (-5.2 * Math.sin(m.a) + (o.calm() ? 0 : 0.05 * o.dir() * Math.max(0, wind - 0.6))) * dt; m.va *= Math.exp(-dt * 0.16); m.a += m.va * dt; }
    }
    sortY += moved; if (sortY > 1.2) { sortY = 0; return true; } return false;
  }

  // ----- a finger -----
  // Is (x, y), measured in the garden's units from the toy's foot, on it? slack = how far beside it still counts.
  function hit(it, x, y, slack) {
    const m = it.st, in_ = (cx, cy, r) => Math.hypot(x - cx, y - cy) < Math.max(r, slack);
    if (it.kind === 'ball') return in_(0, -R - m.h, R + 5);
    if (it.kind === 'boat') return m.on && !m.go && m.f > 0.5 && in_(0, -8, 20);
    if (it.kind === 'kite') { const k = kiteAt(it); return in_(k.x, k.y, 34) || in_(0, -6, 10); }
    if (it.kind === 'wheel') return in_(0, -44, 20) || (Math.abs(x) < slack * 0.7 && y < 4 && y > -44);
    if (it.kind === 'swing') return Math.abs(x) < 52 && y < 8 && y > -128;
    if (it.kind === 'clock') return t - m.blown > 2 && in_(0, -18, 20);
    return !m.took && in_(0, -8, 14);
  }
  const push = (it, vx, vy, vh) => { const m = it.st; m.vx = vx; m.vy = vy; m.vh = Math.max(m.vh, vh); m.h = Math.max(m.h, 0.1); };
  function tap(it, x, y) {
    const m = it.st;
    if (it.kind === 'ball') push(it, (x > 0 ? -1 : 1) * (130 + 150 * Math.random()), (Math.random() - 0.62) * 46, 210 + 90 * Math.random());      // away from the finger
    else if (it.kind === 'boat') { m.go = 1; ring(it.x, it.y); const next = list.find(q => q.kind === 'boat' && q.s === it.s && !q.st.on); if (next) Object.assign(next.st, { on: 1, go: 0, i: 20, f: -1.6 }); }
    else if (it.kind === 'kite') { if (t - m.loop > 1.7) m.loop = t; }
    else if (it.kind === 'wheel') m.spin = Math.min(34, m.spin + 20);
    else if (it.kind === 'swing') m.va += (Math.abs(m.va) > 0.15 ? Math.sign(m.va) : x > 0 ? -1 : 1) * 1.05;
    else if (it.kind === 'clock') { m.blown = t; for (let i = 0; i < 22; i++) o.spawn('fluff', { x: it.x + (Math.random() - 0.5) * 22, y: it.y + 0.5, h: 18 + 12 * Math.random(), vx: o.dir() * (18 + 50 * Math.random()), vh: 14 + 26 * Math.random(), life: 4 + 4 * Math.random() }); }
    else if (!m.took) { m.took = t; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; o.spawn('spark', { x: it.x, y: it.y + 1, h: 14, vx: Math.cos(a) * 46, vh: 50 + Math.sin(a) * 40, life: 0.9 + 0.5 * Math.random(), col: [255, 220, 130] }); } if (o.found) o.found(it.id); }
    return true;
  }
  // a ball swept away with the finger: (vx, vy) = how fast the finger went, in the garden's units a second
  const flick = (it, vx, vy) => push(it, clamp(vx * 0.55, -620, 620), clamp(vy * 0.14, -70, 50), clamp(90 - vy * 0.35, 70, 420));
  const ring = (x, y) => { rings.push({ x, y, t0: t }); if (rings.length > 12) rings.shift(); };

  // ----- pictures -----
  const kiteAt = it => {
    const w = o.gust(it.x), d = o.dir(), p = it.n * 2.1, m = it.st, L = (t - m.loop) / 1.6; let x = d * (84 + 50 * w) + 18 * Math.sin(t * 0.7 + p), y = -(368 + 34 * w + 12 * Math.sin(t * 0.93 + p)), a = d * 0.32 + 0.14 * Math.sin(t * 1.1 + p);
    if (L >= 0 && L < 1) { const q = smooth(L) * TAU; x += d * 40 * Math.sin(q); y -= 40 * (1 - Math.cos(q)); a += d * q; }                          // a loop
    return { x, y, a };
  };
  const line = (c, pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
  function draw(c, it) {
    const m = it.st, [A, B] = PAIRS[(it.n || 0) % PAIRS.length];
    if (it.kind === 'ball') {
      c.translate(0, -R - m.h); c.save(); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip(); c.rotate(m.rot);
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? B : A; c.beginPath(); c.moveTo(3, -2); c.arc(0, 0, R + 2, i * TAU / 6, (i + 1) * TAU / 6); c.closePath(); c.fill(); }
      c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(3, -2, 2.6, 0, TAU); c.fill(); c.restore();
      const g = c.createRadialGradient(-4, -5, 1, 0, 0, R); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.35, 'rgba(255,255,255,.08)'); g.addColorStop(0.75, 'rgba(20,20,50,.08)'); g.addColorStop(1, 'rgba(16,18,44,.42)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
    } else if (it.kind === 'boat') {
      if (!m.on || m.f <= 0) return; c.globalAlpha = clamp(m.f); c.rotate(0.05 * Math.sin(t * 2.1 + it.n)); c.translate(0, 0.8 * Math.sin(t * 1.7 + it.n * 2) - 1);
      const col = ['#fdf8ea', '#f3b9a0', '#a9d3df', '#f2d98c'][it.n % 4];
      c.fillStyle = 'rgba(12,40,60,.25)'; c.beginPath(); c.ellipse(0, 1.5, 15, 2.6, 0, 0, TAU); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(0, -19); c.lineTo(8.5, -5); c.lineTo(-8.5, -5); c.closePath(); c.fill(); c.fillStyle = 'rgba(60,50,60,.18)'; c.beginPath(); c.moveTo(0, -19); c.lineTo(8.5, -5); c.lineTo(0, -5); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(-16, -8.5); c.lineTo(16, -8.5); c.lineTo(9.5, 1); c.lineTo(-9.5, 1); c.closePath(); c.fill(); c.fillStyle = 'rgba(60,50,60,.16)'; c.beginPath(); c.moveTo(0, -5); c.lineTo(16, -8.5); c.lineTo(9.5, 1); c.lineTo(0, 1); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(70,60,60,.35)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-16, -8.5); c.lineTo(0, -5); c.lineTo(16, -8.5); c.stroke();
    } else if (it.kind === 'wheel') {
      line(c, [[0, 0], [0, -44]], '#7d5734', 2.4); line(c, [[-0.6, 0], [-0.6, -44]], 'rgba(255,230,190,.45)', 0.7); c.translate(0, -44); c.rotate(m.rot);
      for (let i = 0; i < 8; i++) { c.save(); c.rotate(i * TAU / 8); c.fillStyle = i % 2 ? A : B; c.beginPath(); c.moveTo(0, 0); c.lineTo(1, -18); c.quadraticCurveTo(11, -16, 9, -7); c.closePath(); c.fill(); c.fillStyle = 'rgba(20,20,40,.16)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, -7); c.quadraticCurveTo(7, -11, 1, -18); c.closePath(); c.fill(); c.restore(); }
      c.fillStyle = '#e8c15a'; c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,240,.8)'; c.beginPath(); c.arc(-0.8, -0.8, 0.9, 0, TAU); c.fill();
    } else if (it.kind === 'swing') {
      const far = [15, -7], leg = (dx, dy, col) => { line(c, [[-36 + dx, dy], [dx, -122 + dy], [36 + dx, dy]], col, 5); line(c, [[-19 + dx, -56 + dy], [19 + dx, -56 + dy]], col, 3.2); line(c, [[-37 + dx, dy], [dx - 1, -122 + dy]], 'rgba(255,226,180,.35)', 1); };
      const S = (dx, dy) => [dx + Math.sin(m.a) * 92, -120 + dy + Math.cos(m.a) * 92];
      leg(far[0], far[1], '#6d4a2c'); const p = S(0, 0), q = S(far[0], far[1]); line(c, [far.map((v, i) => v + (i ? -120 : 0)), q], '#cdb07a', 1.2);
      c.fillStyle = '#a8733f'; c.beginPath(); c.moveTo(p[0] - 9, p[1]); c.lineTo(p[0] + 9, p[1]); c.lineTo(q[0] + 9, q[1]); c.lineTo(q[0] - 9, q[1]); c.closePath(); c.fill(); c.fillStyle = '#7a4f29'; c.fillRect(p[0] - 9, p[1], 18, 2.6); c.fillStyle = A; c.globalAlpha *= 0.85; c.beginPath(); c.moveTo(p[0] - 6, p[1] - 1.4); c.lineTo(p[0] + 6, p[1] - 1.4); c.lineTo(q[0] + 6, q[1] - 1.2); c.lineTo(q[0] - 6, q[1] - 1.2); c.closePath(); c.fill(); c.globalAlpha /= 0.85;
      line(c, [[0, -120], p], '#e2c890', 1.4); line(c, [[-2, -121], [far[0] + 2, -121 + far[1]]], '#8a5f38', 6); leg(0, 0, '#8f633b');
      for (let i = 0; i < 26; i++) { const f = hash(i * 3.1), x = -36 + 36 * f + (hash(i * 5.7) - 0.5) * 7, y = -122 * f + (hash(i * 2.3) - 0.5) * 5; c.fillStyle = ['#3f7d45', '#5a9a52', '#356b3d'][i % 3]; c.beginPath(); c.ellipse(x, y, 3.4, 2, hash(i) * 3, 0, TAU); c.fill(); if (i % 4 === 0) { c.fillStyle = '#f6eef6'; c.beginPath(); c.arc(x + 1, y - 1, 1.7, 0, TAU); c.fill(); c.fillStyle = '#f0c34e'; c.beginPath(); c.arc(x + 1, y - 1, 0.6, 0, TAU); c.fill(); } }
    } else if (it.kind === 'kite') {
      const k = kiteAt(it), d = o.dir(); line(c, [[0, 0], [0, -11]], '#7d5734', 2.6);
      c.strokeStyle = 'rgba(255,255,250,.75)'; c.lineWidth = 0.55; c.beginPath(); c.moveTo(0, -10); c.quadraticCurveTo(k.x * 0.62, k.y * 0.3, k.x, k.y); c.stroke();
      c.translate(k.x, k.y); c.rotate(k.a);
      const tail = []; for (let i = 0; i <= 12; i++) tail.push([d * i * 1.6 * 0.4 + 5 * Math.sin(t * 4 - i * 0.75) * i / 12, 30 + i * 5.2]); line(c, tail, B, 1.1);
      for (let i = 2; i <= 12; i += 2) { const [x, y] = tail[i]; c.fillStyle = i % 4 ? A : B; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 4.6, y - 2.4); c.lineTo(x - 4.6, y + 2.4); c.closePath(); c.moveTo(x, y); c.lineTo(x + 4.6, y - 2.4); c.lineTo(x + 4.6, y + 2.4); c.closePath(); c.fill(); }
      const Q = [[0, -26], [21, -5], [0, 31], [-21, -5]]; for (let i = 0; i < 4; i++) { const a = Q[i], b = Q[(i + 1) % 4]; c.fillStyle = i % 2 ? B : A; c.beginPath(); c.moveTo(0, -5); c.lineTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(0, -26); c.lineTo(-21, -5); c.lineTo(0, 31); c.closePath(); c.fill();
      star(c, 0, -3, 8.4, '#fff6df'); star(c, 0, -3, 4.6, A); line(c, [[0, -26], [0, 31]], 'rgba(70,40,20,.4)', 0.6); line(c, [[-21, -5], [21, -5]], 'rgba(70,40,20,.4)', 0.6);
    } else if (it.kind === 'clock') {
      const back = clamp((t - m.blown - 14) / 10), w = o.calm() ? 0 : o.dir() * 2.6 * o.gust(it.x);
      for (let i = 0; i < 4; i++) { const x = [-13, -3, 7, 15][i], h = 19 + 11 * hash(i * 3.3 + it.n), tx = x + w + (hash(i + it.n) - 0.5) * 5, r = 6.6; c.strokeStyle = '#2f6b3a'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x, -h * 0.6, tx, -h); c.stroke(); c.fillStyle = '#b99a62'; c.beginPath(); c.arc(tx, -h, 1.4, 0, TAU); c.fill();
        if (back > 0.02) { c.globalAlpha = back; c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(tx, -h, r * back, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.92)'; c.lineWidth = 0.45; c.beginPath(); for (let k = 0; k < 18; k++) { const a = k * TAU / 18 + i, q = r * back; c.moveTo(tx, -h); c.lineTo(tx + Math.cos(a) * q, -h + Math.sin(a) * q); } c.stroke(); c.fillStyle = '#fff'; c.beginPath(); for (let k = 0; k < 18; k++) { const a = k * TAU / 18 + i, q = r * back; c.moveTo(tx + Math.cos(a) * q + 0.6, -h + Math.sin(a) * q); c.arc(tx + Math.cos(a) * q, -h + Math.sin(a) * q, 0.6, 0, TAU); } c.fill(); c.globalAlpha = 1; } }
      for (let i = 0; i < 12; i++) { const x = -18 + i * 3.4, e = x + (hash(i * 1.7) - 0.5) * 18, h = 6 + 6 * hash(i * 3.9); c.fillStyle = i % 2 ? '#3f8442' : '#63a850'; c.beginPath(); c.moveTo(x - 1.6, 0.8); c.quadraticCurveTo(x - 1.5, -h * 0.7, e, -h); c.quadraticCurveTo(x + 2.4, -h * 0.5, x + 1.8, 0.8); c.closePath(); c.fill(); }
    } else if (it.kind === 'find') {
      const gone = m.took ? (t - m.took) / 1.3 : 0; if (gone >= 1) return;
      if (gone) { c.globalAlpha = 1 - smooth((gone - 0.55) / 0.45); c.translate(0, -46 * smooth(gone * 1.3)); const k = 1 + 0.9 * smooth(gone * 2); c.scale(k, k); } else c.rotate(0.18);
      drawFind(c, it.id);
      if (!gone) {
        c.rotate(-0.18); c.strokeStyle = '#4f8c46'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 9; i++) { const x = -13 + i * 3.2; c.moveTo(x, 1.5); c.quadraticCurveTo(x, -3, x + (hash(i * 2.2) - 0.5) * 6, -4 - 4 * hash(i * 4.1)); } c.stroke();
        const f = (t % 3.6) / 0.9; if (f < 1) { const a = Math.sin(Math.PI * f), r = 11 * a; c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,244,200,${a.toFixed(2)})`; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i * TAU / 8, l = i % 2 ? r * 0.16 : r; c.lineTo(3 + Math.cos(q) * l, -13 + Math.sin(q) * l); } c.closePath(); c.fill(); c.globalCompositeOperation = 'source-over'; }
      }
    }
  }
  // rings on the water, laid on the land before anything stands on it: at(x, y) -> [px, py, s]
  function water(c, at) {
    for (const r of rings) { const a = (t - r.t0) / 1.5, [x, y, s] = at(r.x, r.y); for (const q of [0, 0.25]) { const f = a - q; if (f <= 0) continue; c.strokeStyle = `rgba(255,255,255,${(0.6 * (1 - a)).toFixed(3)})`; c.lineWidth = Math.max(1, 1.1 * s); c.beginPath(); c.ellipse(x, y, 20 * f * s, 6 * f * s, 0, 0, TAU); c.stroke(); } }
  }
  return { place, step, draw, hit, tap, flick, water, ring, kiteAt, list: () => list };
}

function star(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * TAU / 16 - Math.PI / 2, q = i % 2 ? r * 0.72 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }

// One small thing, its foot at (0, 0), about 20 wide and high. (Also for the page: findPicture.)
export function drawFind(c, id) {
  const f = (col, path) => { c.fillStyle = col; c.beginPath(); path(); c.fill(); }, l = (col, w, path) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); path(); c.stroke(); }, ball = (x, y, r) => c.arc(x, y, r, 0, TAU);
  if (id === 'tile') { f('#d9cfb8', () => c.rect(-9, -17, 19, 18)); f('#1f5f9a', () => c.rect(-10, -18, 19, 18)); star(c, -0.5, -9, 8, '#f5ecd4'); star(c, -0.5, -9, 5, '#2a9a98'); star(c, -0.5, -9, 2.2, '#e8b94a'); }
  else if (id === 'shell') { f('#f3c9ac', () => { c.moveTo(0, 0); c.quadraticCurveTo(-14, -6, -10, -14); c.quadraticCurveTo(0, -23, 10, -14); c.quadraticCurveTo(14, -6, 0, 0); }); l('#c98a6a', 0.9, () => { for (let i = -3; i <= 3; i++) { c.moveTo(0, -1); c.quadraticCurveTo(i * 2.6, -9, i * 3.1, -17 + Math.abs(i) * 1.2); } }); f('#e2a583', () => c.ellipse(0, -0.5, 4, 1.8, 0, 0, TAU)); }
  else if (id === 'key') { l('#8a6420', 4, () => { c.moveTo(-1, -8); c.lineTo(11, -8); }); l('#d9a93e', 2.6, () => { c.moveTo(-1, -8); c.lineTo(11, -8); c.moveTo(7, -8); c.lineTo(7, -3.5); c.moveTo(10.6, -8); c.lineTo(10.6, -3); }); l('#d9a93e', 2.6, () => ball(-5.5, -8, 4.6)); l('#fbe6a6', 0.8, () => c.arc(-5.5, -8, 4.9, 3.4, 5)); }
  else if (id === 'compass') { f('#8a6420', () => ball(0, -9, 10)); f('#dfb24c', () => ball(0, -9.4, 9.4)); f('#fbf6e8', () => ball(0, -9.4, 7.2)); f('#c43c32', () => { c.moveTo(3.6, -14.4); c.lineTo(1.4, -8); c.lineTo(-1.4, -10.6); }); f('#37516e', () => { c.moveTo(-3.6, -4.4); c.lineTo(-1.4, -10.6); c.lineTo(1.4, -8); }); }
  else if (id === 'marble') { f('#4aa3c8', () => ball(0, -8, 8)); l('#f4d35e', 2.6, () => { c.moveTo(-5, -12); c.bezierCurveTo(2, -13, -3, -4, 5, -5); }); l('#f7f2e6', 1.2, () => { c.moveTo(-6, -8); c.bezierCurveTo(0, -10, -2, -2, 4, -2.5); }); l('rgba(12,40,80,.4)', 1.6, () => c.arc(0, -8, 7.2, 0.2, 2.2)); f('rgba(255,255,255,.85)', () => c.ellipse(-3, -11.6, 2, 1.2, -0.6, 0, TAU)); }
  else if (id === 'top') { l('#7a4f29', 2, () => { c.moveTo(0, -20); c.lineTo(0, 0); }); f('#c8502f', () => { c.moveTo(-9, -13); c.quadraticCurveTo(0, -17, 9, -13); c.quadraticCurveTo(7, -5, 0, -1.5); c.quadraticCurveTo(-7, -5, -9, -13); }); l('#f3d07a', 1.6, () => { c.moveTo(-8.4, -10.6); c.quadraticCurveTo(0, -7.6, 8.4, -10.6); }); l('#1f8f8c', 1.6, () => { c.moveTo(-6.6, -7.4); c.quadraticCurveTo(0, -5, 6.6, -7.4); }); }
  else if (id === 'acorn') { f('#c08a45', () => { c.moveTo(-7, -11); c.quadraticCurveTo(-6, -2, 0, 0); c.quadraticCurveTo(6, -2, 7, -11); }); f('#7c5630', () => { c.moveTo(-8.4, -10.4); c.quadraticCurveTo(-7, -18, 0, -18); c.quadraticCurveTo(7, -18, 8.4, -10.4); c.quadraticCurveTo(0, -13, -8.4, -10.4); }); l('#7c5630', 1.8, () => { c.moveTo(0, -17); c.lineTo(1.6, -21); }); f('rgba(255,240,200,.5)', () => c.ellipse(-3, -7, 1.3, 3, 0.2, 0, TAU)); }
  else if (id === 'gem') { f('#2f9a62', () => { c.moveTo(-9, -12); c.lineTo(-5, -17); c.lineTo(5, -17); c.lineTo(9, -12); c.lineTo(0, 0); }); f('#7fdca8', () => { c.moveTo(-9, -12); c.lineTo(-5, -17); c.lineTo(-2.6, -12); }); f('#bff3d4', () => { c.moveTo(-5, -17); c.lineTo(5, -17); c.lineTo(2.6, -12); c.lineTo(-2.6, -12); }); f('#1f7549', () => { c.moveTo(2.6, -12); c.lineTo(9, -12); c.lineTo(0, 0); }); f('#54c489', () => { c.moveTo(-2.6, -12); c.lineTo(2.6, -12); c.lineTo(0, 0); }); }
  else if (id === 'hourglass') { f('rgba(214,236,242,.9)', () => { c.moveTo(-6, -18); c.quadraticCurveTo(-6, -11, -1, -9.6); c.quadraticCurveTo(-6, -8, -6, -2); c.lineTo(6, -2); c.quadraticCurveTo(6, -8, 1, -9.6); c.quadraticCurveTo(6, -11, 6, -18); }); f('#e0b25a', () => { c.moveTo(-5.4, -2); c.quadraticCurveTo(0, -8, 5.4, -2); c.closePath(); c.moveTo(-4.4, -13.6); c.lineTo(4.4, -13.6); c.lineTo(0, -10); }); f('#8a5a30', () => { c.rect(-8, -20, 16, 2.6); c.rect(-8, -2.4, 16, 2.6); }); l('#8a5a30', 1, () => { c.moveTo(-7, -18); c.lineTo(-7, -2); c.moveTo(7, -18); c.lineTo(7, -2); }); }
  else if (id === 'spyglass') { c.save(); c.translate(0, -7); c.rotate(-0.45); f('#7a4f29', () => c.rect(-11, -3.2, 11, 6.4)); f('#d9a93e', () => { c.rect(-12.4, -4, 2.6, 8); c.rect(-1.4, -3.8, 2.4, 7.6); c.rect(1, -2.6, 8, 5.2); c.rect(9, -3.4, 2.4, 6.8); }); f('rgba(255,244,210,.6)', () => c.rect(-9.6, -2.4, 20, 1.2)); c.restore(); }
  else if (id === 'lamp') { f('#3b3f4a', () => { c.moveTo(-6, -15); c.lineTo(0, -20); c.lineTo(6, -15); c.closePath(); c.rect(-6.6, -2.2, 13.2, 2.4); }); f('#ffcf73', () => c.rect(-5, -15, 10, 12.8)); f('rgba(255,250,220,.9)', () => c.ellipse(0, -8, 2, 3.6, 0, 0, TAU)); l('#3b3f4a', 1.1, () => { for (const x of [-5, 0, 5]) { c.moveTo(x, -15); c.lineTo(x, -2); } c.moveTo(2.4, -22); c.arc(0, -22, 2.4, 0, TAU); }); }
  else { f('rgba(206,232,238,.75)', () => { c.moveTo(-5.4, -18); c.quadraticCurveTo(-1.8, -9, -5, -2); c.lineTo(5, -2); c.quadraticCurveTo(1.8, -9, 5.4, -18); }); f('#b5482c', () => { c.moveTo(-4.4, -15); c.quadraticCurveTo(-1.6, -9, -4.4, -2.6); c.lineTo(4.4, -2.6); c.quadraticCurveTo(1.6, -9, 4.4, -15); }); l('#e2b64e', 0.9, () => { c.moveTo(-5.4, -18); c.lineTo(5.4, -18); }); f('#f6f1e6', () => c.ellipse(0, -0.8, 9, 2, 0, 0, TAU)); l('#2f62a8', 0.6, () => c.ellipse(0, -0.8, 7.4, 1.4, 0, 0, TAU)); }
}
const pictures = new Map();
export function findPicture(id) {                                        // a small picture of one thing, as an address for <img>
  if (!pictures.has(id)) { const cv = document.createElement('canvas'); cv.width = cv.height = 96; const c = cv.getContext('2d'); c.setTransform(3.6, 0, 0, 3.6, 46, 84); drawFind(c, id); pictures.set(id, cv.toDataURL('image/png')); }
  return pictures.get(id);
}
