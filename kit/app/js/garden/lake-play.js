// What the class garden answers when it is tapped, and what happens by itself now and then (lake.js): snow slides from the mountain, the waterfall gushes,
// lights wake, a paper boat comes out from under the bridge. Every place has an answer of its own. Only for joy: nothing is saved or counted.
//   const play = createPlay({ glow, blob, hash, season: () => 'fall' }); play.tap(id, x, y, share); play.step(dt, tm, env); play.draw(X, stage, env)
// env = { X, PX, PY, U, shade, night, tm, calm, open }. Places are units of the painting; share: how much a place moves when one walks.
// stage 0: far away, behind the forest and the clouds; 1: over the land and the water.
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v), pick = a => a[Math.floor(Math.random() * a.length)], R = (a, b) => a + (b - a) * Math.random();
const PETALS = { spring: [[255, 198, 216], [255, 232, 240], [250, 170, 196]], summer: [[238, 70, 62], [255, 214, 92], [250, 250, 246], [176, 130, 226]], fall: [[226, 104, 40], [240, 164, 52], [196, 62, 40], [236, 196, 96]], winter: [[206, 186, 150], [236, 240, 246]], snow: [[255, 255, 255], [226, 238, 252]] };
const BOW = [[255, 96, 88], [255, 170, 80], [255, 236, 120], [120, 222, 130], [96, 170, 255], [170, 120, 240]];

export function createPlay(help) {
  const bits = [], shows = [], lit = new Map(); let tm = 0, next = 14, spray = 0;
  // one small thing that flies: kind glow (shines), puff (soft cloud), petal (turns as it falls), drop (a streak of water), ring (opens), stone
  const add = o => { if (bits.length < 420) bits.push(Object.assign({ at: tm, life: 2, vx: 0, vy: 0, g: 0, drag: 0, r: 4, a: 1, col: [255, 255, 255], f: 0.8, kind: 'glow', stage: 1, grow: 0, sway: 0, s: Math.random() * 9 }, o)); };
  const show = (life, each, fn) => shows.push({ at: tm, life, each, due: 0, fn });      // something that goes on for a while: fn(how far along 0..1) every `each` seconds
  const puff = (x, y, f, r, n, o) => { for (let i = 0; i < n; i++) add(Object.assign({ kind: 'puff', x: x + R(-r, r) * 0.5, y: y + R(-r, r) * 0.3, vx: R(-4, 4), vy: R(-9, -3), r: r * R(0.5, 0.9), grow: r * 0.5, life: R(1.8, 3), a: 0.5, f }, o)); };
  const petals = (x, y, f, n, cols, o) => { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(12, 52); add(Object.assign({ kind: 'petal', x: x + R(-9, 9), y: y + R(-5, 5), vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - R(18, 40), g: 34, drag: 1.3, sway: R(8, 20), life: R(2.4, 4.4), r: R(1.5, 3), col: pick(cols), f }, o)); } };
  const splash = (x, y, f, n, up, o) => { for (let i = 0; i < n; i++) add(Object.assign({ kind: 'drop', x: x + R(-6, 6), y, vx: R(-26, 26), vy: -R(0.35, 1) * up, g: 92, life: R(0.7, 1.4), r: R(0.7, 1.7), col: [246, 252, 255], a: 0.9, f }, o)); };
  const embers = (x, y, f, n, o) => { for (let i = 0; i < n; i++) add(Object.assign({ x: x + R(-12, 12), y: y + R(-6, 4), vx: R(-9, 14), vy: -R(14, 40), drag: 0.5, sway: 10, life: R(1.2, 2.8), r: R(1.6, 3.4), col: pick([[255, 150, 60], [255, 196, 96], [255, 104, 40]]), f }, o)); };
  const wake = (id, s) => lit.set(id, tm + s);

  const stones = (x, y, f, n, fall, o) => { for (let i = 0; i < n; i++) add(Object.assign({ kind: 'stone', x: x + R(-5, 5), y: y - 2, vx: R(-13, 13), vy: -R(2, 24), g: 130, life: R(1.1, 1.7), r: R(0.9, 2.1), col: pick([[150, 142, 134], [176, 166, 150], [120, 114, 110]]), floor: y + fall * R(0.7, 1), f }, o)); };
  const LEAF = e => (e.sea === 'summer' ? [[96, 168, 62], [140, 200, 84], [64, 132, 56]] : PETALS[e.sea]);

  // Everything answers in its own way. (What is touched is told by the painting itself: lake.js `pick`. A plant that is tapped also shakes, the rowing boat
  // rocks, the sea makes a wave: those are done in the picture, lake-land.js and lake-water.js.)
  const DO = {
    // snow breaks loose and runs down the mountain, with a cloud of powder over it; x, y: where it begins
    avalanche(x, y, f) {
      const way = Math.abs(x - 1190) < 24 ? (Math.random() < 0.5 ? -1 : 1) * 0.3 : Math.sign(x - 1190) * 0.62; let hx = x, hy = y; puff(x, y, f, 5, 4, { stage: 0, col: [250, 252, 255], a: 0.8 });
      show(4.2, 0.035, k => { const v = 14 + 46 * Math.min(1, k * 2.4), w = 3 + 15 * k; if (hy > 470 || k > 0.86) return; hx += way * v * 0.035 + R(-0.5, 0.5); hy += v * 0.035 * 0.78;
        add({ kind: 'puff', stage: 0, x: hx + R(-w, w) * 0.8 + 3, y: hy + 5 + 4 * k, vx: way * v * 0.4, vy: 5, r: 4 + 8 * k, grow: 6 + 9 * k, life: 1.2, a: 0.5, col: [108, 132, 184], f });      // (its shadow on the slope)
        for (let i = 0; i < 4; i++) add({ kind: 'puff', stage: 0, x: hx + R(-w, w), y: hy + R(-w, w) * 0.45 - 3 * k, vx: way * v * R(0.2, 0.7), vy: R(-9, 8), r: R(2, 4) + 5 * k, grow: 5 + 10 * k, life: R(0.9, 2), a: 0.95, col: pick([[255, 255, 255], [248, 251, 255], [226, 236, 252]]), f });
        add({ kind: 'stone', stage: 0, x: hx + R(-w, w) * 0.8, y: hy + R(-2, 3), vx: way * v * R(0.7, 1.2), vy: v * R(0.5, 0.9), life: R(0.5, 1), r: R(0.8, 2), col: [240, 246, 255], f }); });
    },
    // the mountain clears its throat: a ring of smoke, and a small fountain of fire that runs down its side
    lava(x, y, f, e) {
      DO.smoke(x, y, f, e); show(3.4, 0.05, k => { for (let i = 0; i < 3; i++) add({ x: 1192 + R(-7, 7), y: 128, vx: R(-30, 30), vy: -R(48, 112) * (1 - 0.6 * k), g: 74, life: R(1.3, 2.4), r: R(1.8, 4.4), col: pick([[255, 120, 40], [255, 186, 84], [255, 78, 30]]), f: 0.67, stage: 0 }); });
    },
    smoke() { add({ kind: 'ring', x: 1192, y: 116, vx: 5, vy: -15, r: 13, grow: 15, life: 6, a: 0.62, col: [248, 248, 252], f: 0.67, stage: 0, flat: 0.36 }); puff(1192, 120, 0.67, 20, 9, { stage: 0, vy: -16, life: 4, a: 0.6 }); },
    falls(x, y, f) { show(5, 0.05, k => { splash(1409 + R(-14, 14), 576, f, 3, 84 * (1 - k * 0.6)); add({ kind: 'puff', x: 1409 + R(-30, 30), y: 572, vx: R(-9, 9), vy: -R(8, 22), r: 10, grow: 12, life: 2.2, a: 0.34, f }); }); shows.push({ at: tm, life: 9, bow: [1392, 590, 92, f] }); },
    house(x, y, f) { wake('house', 12); show(7, 0.5, () => puff(914, 541, f, 5, 2, { vy: -11, vx: 5, life: 3.4, a: 0.5 })); },
    village(x, y, f, e) { wake('village', 12); for (let i = 0; i < 9; i++) add({ x: 1024 + i * 11 + R(-4, 4), y: 566, vx: R(-2, 2), vy: -R(9, 15), sway: 5, life: R(6, 9), r: R(4, 6.5), col: pick([[255, 186, 92], [255, 150, 90], [255, 214, 130]]), a: e.night > 0.3 ? 1 : 0.75, f, core: 1 }); },
    barn(x, y, f) { wake('barn', 12); petals(560, 612, f, 22, [[240, 208, 112], [222, 182, 84], [250, 228, 150]], { r: 1.6 }); puff(560, 612, f, 6, 4, { col: [236, 214, 150], a: 0.35 }); },
    cliffhome(x, y, f) { wake('cliffhome', 9); show(2.6, 0.08, () => embers(942, 546, f, 2)); },
    jetty(x, y, f) { wake('jetty', 12); },
    windows(x, y, f) { for (const k of ['house', 'barn', 'village', 'cliffhome', 'jetty']) wake(k, 10); },
    spring(x, y, f) { show(2.8, 0.04, k => { splash(466 + R(-3, 3), 560, f, 3, 104 * (1 - k * 0.5), { vx: R(-9, 9) }); if (Math.random() < 0.5) puff(466, 540 - R(0, 44), f, 9, 1, { a: 0.45 }); }); },
    flowers(x, y, f, e) { petals(x, y, f, 16, PETALS[e.sea === 'winter' || e.sea === 'snow' ? e.sea : 'summer'], { r: 1.8 }); },
    path(x, y, f) { puff(x, y, f, 5, 4, { col: [232, 214, 176], a: 0.45, life: 1.4 }); stones(x, y, f, 3, 3, { col: [214, 196, 160], r: 0.9 }); },
    walls(x, y, f) { stones(x, y, f, 5, 12); }, steps(x, y, f) { let i = 0; show(2.2, 0.28, () => { i++; stones(x + (i % 2 ? 7 : -7), y - 20 + i * 8, f, 2, 7, { vx: i % 2 ? -12 : 12 }); }); },
    bridge(x, y, f) { add({ kind: 'boat', x: 284, y: 706, vx: 11, vy: 2.4, life: 15, r: 9, col: pick([[250, 248, 240], [255, 226, 150], [190, 224, 246], [250, 196, 196]]), f: 0.9 }); },      // a paper boat comes out from under it
    terraces(x, y, f) { show(2.2, 0.04, k => petals(330 + 130 * k + R(-8, 8), 604 - 34 * k, f, 1, [[238, 206, 104], [250, 230, 150], [206, 186, 84]], { r: 1.2 })); },
    fields(x, y, f) { show(2, 0.05, k => petals(x - 50 + 100 * k, y + R(-12, 12), f, 1, [[238, 206, 104], [250, 230, 150], [206, 186, 84]], { r: 1.1 })); },
    rowboat(x, y, f) { splash(x - 12, y + 4, f, 5, 16); },
    fishing(x, y, f) { splash(x - 34, y + 4, f, 10, 22); puff(x + 12, y - 44, f, 5, 5, { vy: -12 }); },
    balloons(x, y, f) { show(1.6, 0.07, () => add({ x: x + R(-2, 2), y: y + 4, vx: 0, vy: -R(16, 30), life: 0.6, r: R(3, 6), col: pick([[255, 196, 96], [255, 150, 60]]), f, core: 1 })); },
    plane() { /* it flies a loop */ },
    ship(x, y, f) { show(3.4, 0.2, () => puff(x + pick([-5, 3]), y - 26, f, 6, 2, { vy: -14, vx: 4, life: 3, a: 0.7 })); },
    // plants: e.high = how tall the plant is there. A tree lets a few leaves go, a bush only rustles (and in the snow both shake it off)
    trees(x, y, f, e) { const n = e.high > 8 ? 18 : 8; if (e.sea === 'snow') { puff(x, y, f, 4, 4, { vy: 8, life: 1.3, a: 0.7 }); for (let i = 0; i < n; i++) add({ kind: 'stone', x: x + R(-8, 8), y: y + R(-6, 4), vy: R(4, 12), g: 60, life: 1, r: R(0.8, 1.8), col: [244, 248, 255], f }); return; }
      const own = e.leaf, c = own ? [own, own.map(v => Math.min(255, v * 1.25 + 14)), own.map(v => Math.min(255, v * 1.5 + 26))] : LEAF(e); for (let i = 0; i < (e.sea === 'winter' ? 3 : n); i++) add({ kind: 'petal', x: x + R(-12, 12), y: y + R(-10, 5), vx: R(-16, 16), vy: R(-16, 2), g: 15, drag: 0.9, sway: R(6, 15), life: R(2, 4), r: R(1.2, 2.2), col: pick(c), f }); },
    grass(x, y, f, e) { for (let i = 0; i < 7; i++) add({ kind: 'puff', x: x + R(-9, 9), y: y + R(-2, 2), vx: R(3, 12), vy: -R(5, 13), sway: 7, life: R(2.6, 4.2), r: 1.3, a: 0.95, col: [255, 255, 250], f }); },
    rock(x, y, f) { stones(x, y, f, 7, 26); puff(x, y, f, 4, 2, { col: [206, 198, 186], a: 0.35 }); },
    sand(x, y, f) { stones(x, y, f, 6, 2, { col: [240, 222, 178], r: 0.9, vy: -22 }); },
    front(x, y, f, e) { petals(x, y, f, 9, PETALS[e.sea === 'fall' ? 'summer' : e.sea], { r: 2.8, stage: 1, vy: -14 }); },
    // the air: a breath of wind goes over the bay, and a few leaves go with it
    breeze(x, y, f, e) { const to = e.UX(e.W / 2, 0.85); for (let i = 0; i < 11; i++) add({ kind: 'petal', x: to - 260 + R(-60, 160), y: R(430, 640), vx: R(90, 150), vy: R(-12, 12), g: 3, sway: 22, life: R(2.6, 4.4), r: R(1.3, 2.2), col: pick(LEAF(e)), f: 0.85 }); },
    star(x, y) { add({ kind: 'shoot', x, y, vx: R(0, 1) < 0.5 ? -260 : 260, vy: 120, life: 1.15, r: 2, f: 0, stage: 0 }); },
    moon(x, y) { for (let i = 0; i < 3; i++) add({ kind: 'ring', x, y, r: 16 + i * 5, grow: 24, life: 2.2 + 0.5 * i, a: 0.4, col: [206, 220, 255], f: 0, stage: 0, flat: 1 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; add({ x, y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, drag: 1, life: 1.8, r: 4, col: [214, 226, 255], f: 0, stage: 0 }); } },
    sun(x, y) { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; add({ x, y, vx: Math.cos(a) * 64, vy: Math.sin(a) * 64, drag: 1.2, life: 1.6, r: 6, col: [255, 226, 140], f: 0, stage: 0 }); } },
  };  return {
    has: id => !!DO[id], lit: id => clamp((lit.get(id) || 0) - tm, 0, 1.2) / 1.2, busy: () => bits.length > 0 || shows.length > 0,
    tap(id, x, y, f, env) { if (DO[id]) DO[id](x, y, f, env); },
    // rocks: places where the sea meets the land [x, y, share]; power: how high the sea goes
    step(dt, t, env, rocks, power) {
      tm = t; for (let i = shows.length; i--;) { const s = shows[i], k = (tm - s.at) / s.life; if (k >= 1) { shows.splice(i, 1); continue; } if (s.fn) { s.due -= dt; let n = 0; while (s.due <= 0 && n++ < 4) { s.due += s.each; s.fn(k); } } }
      for (let i = bits.length; i--;) { const b = bits[i]; if (tm - b.at > b.life) { bits.splice(i, 1); continue; } b.vy += b.g * dt; if (b.drag) { const q = Math.exp(-b.drag * dt); b.vx *= q; b.vy *= q; } b.x += (b.vx + (b.sway ? b.sway * Math.sin(tm * 2.1 + b.s) : 0)) * dt; b.y += b.vy * dt; if (b.floor && b.y > b.floor && b.vy > 0) { b.y = b.floor; b.vy *= -0.34; b.vx *= 0.6; } }
      if (env.calm) return;
      if (rocks && rocks.length && (spray -= dt) <= 0) { spray = R(0.35, 1.5) / (0.5 + power); for (let q = 0; q < 12; q++) { const [x, y, f] = pick(rocks), px = env.PX(x, f); if (px < 0 || px > env.W) continue; const k = clamp((y - 540) / 260, 0.22, 1); splash(x, y, f, Math.round(7 + 14 * k * power), (24 + 34 * Math.min(1.5, power)) * k, { r: 0.6 + 1.2 * k * Math.random(), g: 100 * k }); puff(x, y, f, 7 * k, 2, { life: 1.1, a: 0.42, vy: -14 * k }); break; } }
      if ((next -= dt) <= 0) {                                               // now and then something by itself
        next = R(16, 34); const w = env.PX(0, 0.67), at = Math.random(); void w; if (at < 0.34 && env.open.has('smoke')) add({ kind: 'ring', x: 1192, y: 116, vx: 5, vy: -14, r: 12, grow: 14, life: 6, a: 0.5, col: [248, 248, 252], f: 0.67, stage: 0, flat: 0.36 });
        else if (at < 0.6 && env.open.has('spring')) show(1.4, 0.05, k => splash(466 + R(-3, 3), 560, 0.781, 2, 56 * (1 - k * 0.5), { vx: R(-6, 6) }));
        else if (at < 0.74) { const x = 1190 + R(-1, 1) * 190; DO.avalanche(x, 200 + 0.5 * Math.abs(x - 1190), 0.67); }      // (a little snow comes down)
        else { const x = env.UX(env.W * R(0.1, 0.6), 0.9), y = R(380, 560); for (let i = 0; i < 14; i++) add({ kind: 'petal', x: x + R(-60, 60), y: y + R(-40, 40), vx: R(26, 54), vy: R(-6, 10), g: 5, sway: 18, life: R(4, 7), r: R(1.5, 2.8), col: pick(PETALS[env.sea]), f: 0.9 }); }
      }
    },
    draw(X, stage, env) {
      const { PX, PY, U, shade } = env;
      if (stage) for (const s of shows) if (s.bow) { const k = (tm - s.at) / s.life, a = clamp(k * 6) * clamp((1 - k) * 4) * (0.34 - 0.2 * env.night), [x, y, r, f] = s.bow; X.globalCompositeOperation = 'screen'; X.lineWidth = r * 0.05 * U; BOW.forEach((c, i) => { X.strokeStyle = `rgba(${c},${a})`; X.beginPath(); X.arc(PX(x, f), PY(y), (r - i * r * 0.047) * U, Math.PI * 1.02, Math.PI * 1.98); X.stroke(); }); X.globalCompositeOperation = 'source-over'; }
      for (const b of bits) {
        if (b.stage !== stage) continue; const k = (tm - b.at) / b.life, x = b.f ? PX(b.x, b.f) : b.x * U, y = b.f ? PY(b.y) : b.y * U; if (x < -90 * U || x > env.W + 90 * U) continue; const a = b.a * clamp(k * 10) * clamp((1 - k) * 2.2), r = (b.r + b.grow * k) * U * (b.kind === 'petal' || b.kind === 'drop' || b.kind === 'stone' ? env.big || 1 : 1);
        if (b.kind === 'glow') { const day = env.night < 0.45; X.globalCompositeOperation = day ? 'source-over' : 'lighter'; X.globalAlpha = a * (day ? 1 : 0.7); X.drawImage(help.blob(b.col), x - r * 2, y - r * 2, r * 4, r * 4);      // (by day light cannot be added to a bright sky: the colour itself is laid there)
          if (b.core) { X.globalAlpha = Math.min(1, a * 1.2); X.drawImage(help.blob([255, 246, 220]), x - r * 0.8, y - r, r * 1.6, r * 2); } X.globalCompositeOperation = 'source-over'; }
        else if (b.kind === 'puff') { X.globalAlpha = a * 0.8; X.drawImage(help.blob(shade(b.col)), x - r * 1.5, y - r * 1.2, r * 3, r * 2.4); }
        else if (b.kind === 'petal') { const q = tm * 3 + b.s; X.globalAlpha = a; X.fillStyle = `rgb(${shade(b.col).map(v => v | 0)})`; X.beginPath(); X.ellipse(x, y, r, r * (0.3 + 0.5 * Math.abs(Math.sin(q))), q * 0.6, 0, TAU); X.fill(); }
        else if (b.kind === 'drop') { X.globalAlpha = a; X.strokeStyle = `rgb(${shade(b.col).map(v => v | 0)})`; X.lineWidth = Math.max(0.8, r); X.lineCap = 'round'; X.beginPath(); X.moveTo(x, y); X.lineTo(x - b.vx * 0.03 * U, y - b.vy * 0.03 * U); X.stroke(); }
        else if (b.kind === 'boat') { const h = U, c = shade(b.col), rgb = (v, q) => `rgb(${v.map(n => Math.min(255, n * q) | 0)})`, rock = 0.07 * Math.sin(tm * 2 + b.s), up = 0.8 * Math.sin(tm * 1.5), go = (pts, s, q) => { X.fillStyle = rgb(c, q); X.beginPath(); for (const [i, j] of pts) X.lineTo(i, j * s); X.closePath(); X.fill(); }; for (const s of [-0.7, 1]) { X.save(); X.translate(x, y + (s > 0 ? up * h : 0)); X.rotate(rock * s); X.scale(h, h); X.globalAlpha = a * (s > 0 ? 1 : 0.28); go([[-4, -3], [0, -12], [4, -3]], s, 0.9); go([[0, -3], [0, -12], [4, -3]], s, 0.76); go([[-11, -5], [0, -2.4], [11, -5], [7, 1.6], [-7, 1.6]], s, 1); go([[0, -2.4], [11, -5], [7, 1.6], [0, 1.6]], s, 0.86); X.restore(); } }
        else if (b.kind === 'stone') { X.globalAlpha = a; X.fillStyle = `rgb(${shade(b.col).map(v => v | 0)})`; X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); }
        else if (b.kind === 'ring') { const c = shade(b.col).map(v => v | 0); for (const [w, q] of [[0.5, 0.3], [0.26, 0.5]]) { X.globalAlpha = a * q * (1 - 0.5 * k); X.strokeStyle = `rgb(${c})`; X.lineWidth = Math.max(1, (b.r * w) * (1 + k) * U); X.beginPath(); X.ellipse(x, y, r, r * (b.flat || 0.4), 0, 0, TAU); X.stroke(); } }
        else if (b.kind === 'shoot') { const L = 0.28, g = X.createLinearGradient(x, y, x - b.vx * L * U, y - b.vy * L * U); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(200,220,255,0)'); X.globalAlpha = 1; X.strokeStyle = g; X.lineWidth = 2 * U; X.lineCap = 'round'; X.beginPath(); X.moveTo(x, y); X.lineTo(x - b.vx * L * U, y - b.vy * L * U); X.stroke(); }
      } X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    },
  };
}