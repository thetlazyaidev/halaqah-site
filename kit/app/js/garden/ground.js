// The garden's ground (scene.js asks for it and lays it down): the lawn as living grass, the
// paths and courts of each land, the soil of the beds, and the taller grass at the very front.
//
// A land's ground is painted ONCE, in daylight colours, into a picture of its own, already in
// the garden's perspective: a row of that picture is a depth of the lawn, and a row far away is
// narrower than a near one. Because of that, laying a whole land on the screen is a single
// slanted draw, wherever the walker stands. The lawn itself (grass, mowing stripes, the stone
// path along the front) is the same under every land and is painted first, once; a land's own
// picture is that lawn with its paths, courts and flowers added. Painting is done a little at a
// time between frames (`work`), so nothing stutters; until a land's picture is ready scene.js
// shows a plain lawn, and the finished one then fades in. Nothing is worked out during a frame.
import { PLACES } from './model.js';
import * as Fine from './fine.js';
import { TAU, clamp, lerp, hash, mix, css } from './sky.js';
import { rng } from './clouds.js';
import { release } from './fresh.js';
import { tone, turn, turning, FALLEN } from './season.js';
import { LIFT, lift, depthAt, shapeOf, pathY, wornAt, between } from './terrain.js';

export const G_FAR = 318, G_NEAR = 606, G_PAD = 8;       // the depths a picture covers, and how far it reaches past its land on each side
const LAND = 900, DEEP = 405.9;
const kAt = y => clamp(1 - (558 - y) / DEEP, 0.15, 1.25);  // how large things are at a depth (as in scene.js and model.js)
// G_EDGE: the row on which the far end stands (back.js: the arcade, the walls, the knolls; BACK in scene.js). From there upwards the lawn no longer
// narrows: the hills that stand above that row are one piece with the far end behind them and move at exactly its speed (K_FAR). It must
// be the very same row: when the lawn stopped at G_FAR instead, its hills went a little slower than the arcade that stands behind
// them, and slid along its foot whenever one walked, the wider the picture the farther.
export const G_EDGE = 322, K_FAR = kAt(G_EDGE), G_TOP = G_FAR - LIFT, K_0 = kAt(G_FAR);      // (K_0: only the measure of the noise the grass is painted with)
export const kRow = row => kAt(Math.max(G_EDGE, row)), POOL = [116, 784];      // how far across a row of the picture is spread; the long pool of the courtyard, from x to x
const G_W = LAND + 2 * G_PAD, soft = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// The lawn's own colour by depth: pale and a little hazy far away, richer near.
const LAWN = [[0, [164, 197, 136]], [0.16, [144, 188, 118]], [0.42, [117, 172, 96]], [0.74, [92, 153, 82]], [1, [72, 129, 71]]];
const lawnAt = y => { const f = clamp((y - G_FAR) / (G_NEAR - G_FAR)); let i = 0; while (i < LAWN.length - 2 && f > LAWN[i + 1][0]) i++; return mix(LAWN[i][1], LAWN[i + 1][1], clamp((f - LAWN[i][0]) / (LAWN[i + 1][0] - LAWN[i][0]))); };
const SAND = [228, 214, 176], SAND_DARK = [176, 156, 112], SAND_LIGHT = [246, 238, 214], STONE = [233, 222, 190];
// the gravel of the middle path in the student's chosen colour (looks.js `path`; 'sand', the first, is SAND)
// how far the paved court before the palace reaches to each side at a depth (round at its near corners), and its near edge
export const FORE = 410, fore = house => y => (house === 2 ? 372 : 234) - 46 * Math.pow(clamp((y - 386) / (FORE - 386)), 2.4);
const PATH_TONE = { rose: [227, 195, 176], pale: [236, 232, 220], ochre: [220, 185, 120], grey: [195, 197, 194] };

// What grows wild in a lawn: the flower's colour, its eye, its size, and the colour of its mat of leaves if it makes one.
const WILD = {
  daisy: [[252, 252, 246], [242, 200, 66], 1], star: [[244, 246, 250], null, 0.7], butter: [[248, 210, 66], [214, 160, 40], 0.9], clover: [[240, 234, 236], null, 1.1, [62, 122, 66]], pink: [[226, 148, 182], null, 1.1, [66, 126, 70]],
  violet: [[142, 118, 206], null, 0.85, [56, 108, 66]], blue: [[112, 150, 226], [246, 232, 150], 0.8], poppy: [[220, 74, 54], [58, 30, 30], 1.35], corn: [[88, 112, 212], null, 1.05], thyme: [[198, 160, 210], null, 0.75, [112, 132, 92]], moss: [[206, 214, 150], null, 0.4, [112, 148, 62]], cream: [[250, 238, 200], null, 0.85],
};
// The lawn of each land: deep and sunny greens; mow = how clearly the mower's bands show; long = clumps of
// long grass; many = drifts of flowers; kinds = what they may be (the garden's own number chooses a row);
// moss + ground = patches of another ground and their colour; litter = petals or leaves carried by the wind.
const GROWS = {
  court: { deep: [34, 98, 58], sun: [206, 220, 122], mow: 1, long: 0, many: 7, kinds: [['daisy', 'star'], ['clover', 'daisy'], ['star', 'cream'], ['daisy', 'butter']] },
  stream: { deep: [18, 88, 58], sun: [170, 214, 110], mow: 0, long: 0.8, many: 14, moss: 0.6, ground: [92, 142, 62], kinds: [['butter', 'blue'], ['blue', 'star', 'cream'], ['butter', 'daisy', 'blue']] },
  lights: { deep: [26, 92, 60], sun: [196, 218, 122], mow: 0, long: 0.3, many: 15, kinds: [['clover', 'pink'], ['clover', 'violet'], ['pink', 'star', 'clover']] },
  tiles: { deep: [34, 98, 58], sun: [212, 220, 126], mow: 0.8, long: 0, many: 9, kinds: [['daisy'], ['blue', 'star'], ['clover', 'daisy']] },
  fountain: { deep: [30, 96, 60], sun: [206, 220, 124], mow: 0.9, long: 0, many: 9, kinds: [['star', 'violet'], ['daisy', 'pink'], ['cream', 'blue']] },
  arches: { deep: [40, 96, 52], sun: [218, 214, 118], mow: 0, long: 1, many: 18, kinds: [['poppy', 'daisy'], ['poppy', 'corn', 'cream'], ['corn', 'butter', 'daisy']] },
  rosearch: { deep: [30, 94, 58], sun: [204, 218, 126], mow: 0.6, long: 0, many: 8, kinds: [['star', 'pink'], ['cream', 'violet'], ['daisy']], litter: [[236, 168, 184], [248, 218, 222], [222, 120, 142]] },
  terrace: { deep: [58, 102, 60], sun: [222, 212, 130], mow: 0, long: 0.4, many: 15, moss: 0.8, ground: [186, 180, 108], kinds: [['thyme', 'star'], ['thyme', 'violet', 'cream'], ['violet', 'thyme', 'butter']] },
  canopy: { deep: [16, 78, 54], sun: [158, 196, 100], mow: 0, long: 0.4, many: 13, moss: 1, ground: [118, 152, 60], kinds: [['moss', 'star'], ['moss', 'violet', 'star'], ['moss', 'cream']], litter: [[196, 176, 92], [150, 168, 84]] },
  orchard: { deep: [36, 94, 50], sun: [216, 214, 112], mow: 0, long: 1, many: 16, kinds: [['butter', 'daisy'], ['butter', 'clover'], ['daisy', 'cream', 'violet']], litter: [[208, 158, 72], [186, 180, 88]] },
  plain: { deep: [34, 94, 56], sun: [206, 216, 120], mow: 0, long: 0.5, many: 12, kinds: [['daisy', 'butter', 'clover']] },
};

// Smooth noise that meets itself at the land's edges: nx cells across, ny down.
function lattice(nx, ny, rnd) { const a = new Float32Array(nx * (ny + 1)); for (let i = 0; i < a.length; i++) a[i] = rnd(); return { a, nx, ny }; }
function noiseAt(l, fx, fy) {
  const x0 = Math.floor(fx), y0 = clamp(Math.floor(fy), 0, l.ny - 1), tx = fx - x0, ty = clamp(fy - y0), sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
  const xa = ((x0 % l.nx) + l.nx) % l.nx, xb = (xa + 1) % l.nx, r0 = y0 * l.nx, r1 = r0 + l.nx, a = l.a[r0 + xa], b = l.a[r1 + xa];
  const top = a + (l.a[r0 + xb] - a) * sx;
  return top + (b + (l.a[r1 + xb] - b) * sx - top) * sy;
}

// The path down the middle of a land: what it is made of, the depth it begins at, its middle (walk) and half its width (half) at a
// depth. ground.js paints it; scene.js and weather-paint.js ask here too, so that wet stone, puddles and thin snow lie on it.
const WAY = { stream: ['steps', 489], lights: ['gravel', 322, 471], arches: ['track', 322, 450], terrace: ['flags', 322, 450], canopy: ['steps', 388], orchard: ['track', 388] };
export function middlePath(id, s) {
  const [kind, from, tx] = WAY[id] || ['gravel', 384], n = s < 0 ? s : shapeOf(s), bend = hash(n * 3.3 + 1) < 0.5 ? -1 : 1, ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  return { kind, from, half: y => 19.5 + 1.5 * Math.sin(y / 13 + n) + 0.7 * Math.sin(y / 5.3),
    walk: y => 450 + (y < 384 ? ((tx || 450) - 450) * ease((384 - y) / 60) : y < 489 ? bend * 11 * Math.sin(Math.PI * (y - 384) / 105) : y < 577 ? -bend * 9 * Math.sin(Math.PI * (y - 489) / 88) : 0) };
}
export const SOFT = 0.55;                                                // every land also has a small, soft picture, shown until the sharp one is there
export function createGround(o) {
  const stream = (o && o.stream) || [], maps = new Map(), bases = new Map(), queue = [], sprites = new Map();
  let grain = null, frame = 0, anyReady = false, away = 0;                // away: lands that the helper beside the page is painting (sprite.js, sk; o.ask)
  const free = m => { if (m.cv.close) m.cv.close(); else m.cv.width = m.cv.height = 1; };

  // A small square of fine specks, laid over the far lawn so that it is not flat.
  function grainTile() {
    if (grain) return grain;
    const N = 192, c = (grain = sheet(N, N)).getContext('2d'), r = rng(4711);
    for (let i = 0; i < 2600; i++) {
      const x = r() * N, y = r() * N, h = 1.5 + r() * 3.5, lightOne = r() < 0.5;
      c.fillStyle = lightOne ? css([226, 240, 164], 0.1 + 0.14 * r()) : css([22, 74, 44], 0.1 + 0.14 * r());
      c.fillRect(x, y, h, 1); if (x + h > N) c.fillRect(x - N, y, h, 1);
    }
    return grain;
  }

  // What every painter of the ground needs: places of the land in a picture's own measure, and a few ways of painting.
  // The land has hills (terrain.js): a place (x, y) is found with at(x, y) -> [across, down]; ps(y) is how large things are there.
  function tools(m, r) {
    const c = m.c, Q = m.Q, W = m.cv.width, H = m.cv.height, x0 = m.s * LAND;
    const row = (x, y) => y - lift(x0 + x, y), ps = y => Q * kAt(y), px = (x, y) => (x + G_PAD) * Q * kRow(row(x, y)), py = (x, y) => (row(x, y) - G_TOP) * Q;
    const at = (x, y) => { const q = row(x, y); return [(x + G_PAD) * Q * kRow(q), (q - G_TOP) * Q]; };
    const go = (x, y, first) => { const p = at(x, y); if (first) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); };
    const oval = (x, y, rx, flat) => { const s = ps(y), [X, Y] = at(x, y); c.moveTo(X + rx * s, Y); c.ellipse(X, Y, rx * s, rx * s * (flat || 0.3), 0, 0, TAU); };
    const inside = () => { c.beginPath(); c.moveTo(0, 0); c.lineTo(G_W * Q * K_FAR, 0); c.lineTo(G_W * Q * K_FAR, (G_EDGE - G_TOP) * Q); c.lineTo(G_W * Q * kAt(G_NEAR), H); c.lineTo(0, H); c.closePath(); c.clip(); };
    // a strip that follows the ground: mid(y) = its middle, wide(y) = half its width, from y0 down to y1
    const strip = (mid, wide, y0, y1) => { for (let y = y0, i = 0; ; y = Math.min(y1, y + 2), i++) { go(mid(y) + wide(y), y, !i); if (y >= y1) break; } for (let y = y1; ; y = Math.max(y0, y - 2)) { go(mid(y) - wide(y), y); if (y <= y0) break; } c.closePath(); };
    // Grass that creeps over an edge: n short dabs, each from a place at(f) -> [x, y, lean], which leave
    // the edge ragged. (They are kept short: a land's picture is laid down slanted, and anything tall
    // painted into it would lean with the slant. The grass that stands up is scene.js's tufts.)
    const overhang = (n, where, tall) => {
      for (const tone of [0, 1]) {
        c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i < n; i++) { const p = where(r()), s = ps(p[1]), h = (tall || 1) * (0.7 + 1.5 * r()) * s, lean = (r() - 0.5) * h * 1.6 + (p[2] || 0) * h * 0.5, [X, Y0] = at(p[0], p[1]), Y = Y0 + 0.6 * s; c.moveTo(X, Y); c.lineTo(X + lean, Y - h); }
        c.strokeStyle = tone ? css(mix(lawnAt(450), [22, 78, 46], 0.42), 0.8) : css(mix(lawnAt(450), [214, 232, 140], 0.3), 0.85); c.lineWidth = Math.max(1, 0.62 * Q); c.stroke();
      }
    };
    // Sand or gravel with a worn, soft edge: shape() traces it, box = [x0, y0, x1, y1] holds it.
    const gravel = (shape, box, tone) => {
      c.save(); c.shadowColor = 'rgba(96,104,58,0.5)'; c.shadowBlur = 5 * Q; c.fillStyle = css(mix(tone || SAND, SAND_DARK, 0.5)); c.beginPath(); shape(); c.fill(); c.restore();
      c.save(); c.beginPath(); shape(); c.clip();
      const g = c.createLinearGradient(0, py(450, box[1]), 0, py(450, box[3])); g.addColorStop(0, css(mix(tone || SAND, SAND_DARK, 0.2))); g.addColorStop(0.5, css(tone || SAND)); g.addColorStop(1, css(mix(tone || SAND, SAND_LIGHT, 0.25))); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const n = Math.min(2600, Math.round((box[2] - box[0]) * (box[3] - box[1]) * 0.42));
      for (const [col, a] of [[SAND_LIGHT, 0.5], [SAND_DARK, 0.34], [[150, 128, 92], 0.22]]) {
        c.fillStyle = css(col, a); c.beginPath();
        for (let i = 0; i < n; i++) { const x = lerp(box[0], box[2], r()), y = lerp(box[1], box[3], r()), w = (0.5 + 1.1 * r()) * ps(y), [X, Y] = at(x, y); c.rect(X, Y, w, Math.max(0.6, w * 0.45)); }
        c.fill();
      }
      c.restore();
    };
    return { c, Q, W, H, x0, ps, px, py, at, go, oval, strip, inside, overhang, gravel };
  }

  // ----- the fine grain of the grass, the same under every land: specks and short flecks on clear glass, laid over a land's colours -----
  function* paintLawn(m) {
    const r = rng(5021), { c, Q, W, H } = m, px = (x, row) => (x + G_PAD) * Q * kRow(row), py = row => (row - G_TOP) * Q;
    // fine specks on the far lawn, growing with nearness
    const pat = c.createPattern(grainTile(), 'repeat');
    for (let y = G_TOP; y < 520; y += 12) {
      const sc = Q * kRow(y + 6) / 2.45, a = clamp(0.25 + (y - G_FAR) / 150, 0.2, 1) * (1 - clamp((y - 440) / 80));
      if (a < 0.02) continue;
      c.save(); c.beginPath(); c.rect(0, py(y), W, py(y + 12) - py(y) + 0.5); c.clip(); c.scale(sc, sc); c.globalAlpha = a; c.fillStyle = pat; c.fillRect(0, 0, W / sc, H / sc); c.restore();
    }
    yield;
    // short flecks of lighter and darker grass, a few far away and many near us. They lie across the
    // picture, as the ground does when it is seen from low down, and so keep their shape wherever the
    // walker stands (the grass that stands up is drawn over this by scene.js, as tufts)
    for (let part = 0; part < 18; part++) {
      const tone = part % 3, count = tone === 2 ? 500 : 1600;
      c.strokeStyle = tone === 0 ? 'rgba(226,240,156,0.36)' : tone === 1 ? 'rgba(20,78,46,0.33)' : 'rgba(250,246,176,0.28)'; c.lineCap = 'round'; c.beginPath();
      for (let i = 0; i < count; i++) {
        const y = part >= 15 ? G_TOP + (330 - G_TOP) * r() : 324 + 282 * Math.pow(r(), 0.72), x = -G_PAD + r() * G_W, s = Q * kRow(y), len = (1 + 4.4 * r() * r()) * s, X = px(x, y), Y = py(y);
        c.moveTo(X, Y); c.lineTo(X + len, Y + (r() - 0.5) * 0.5 * s);
      }
      c.lineWidth = Math.max(0.7, 0.36 * Q); c.stroke();
      yield;
    }
  }
  function lawnOf(Q) {
    let b = bases.get(Q);
    if (!b) { const cv = sheet(G_W * Q * kAt(G_NEAR), (G_NEAR - G_TOP) * Q); b = { cv, c: cv.getContext('2d'), Q, ready: false, job: null }; b.job = paintLawn(b); bases.set(Q, b); }
    return b;
  }

  // ----- one land: its ground with hills and hollows, and what this land has on it -----
  // How the middle path of a land is made, and where it comes from at the back ([x, y]; nothing: from the round at y 384).
  // Painted in summer's greens, then turned into the season's (look.sea, season.js); in fall many leaves lie on it, the paths too.
  function* paint(m, look) {
    yield* paintLand(m, look); if (!look.sea) return;
    yield* turning(m.cv, look.sea, { how: 'lawn', res: m.Q, along: true, row: y => { const k = kRow(y + G_TOP); return [1 / (m.Q * k), m.s * LAND - G_PAD]; } });
    if (look.sea !== 'fall' && look.sea !== 'winter') return; const old = look.sea === 'winter', r = rng(3301 + m.s * 17 + (look.lawn | 0)), { c, at, ps } = tools(m, r), heaps = []; for (let i = 0; i < 11; i++) heaps.push([r() * LAND, 340 + 226 * Math.pow(r(), 0.8), 40 + 90 * r()]);
    for (let n = 0; n < (old ? 5 : 10); n++) {                            // (in winter some are left, brown and thin)
      const col = old ? mix(FALLEN[n % 5], [104, 82, 60], 0.72) : FALLEN[n % 5]; c.fillStyle = css(n > 4 ? mix(col, [70, 40, 24], 0.25) : col, old ? 0.7 : 0.92); c.beginPath();
      for (let i = 0; i < 210; i++) { const h = heaps[(r() * 11) | 0], near = r() < 0.62, a0 = r() * TAU, q = Math.sqrt(r()); let x = near ? h[0] + Math.cos(a0) * q * h[2] : r() * LAND, y = near ? h[1] + Math.sin(a0) * q * h[2] * 0.22 : 334 + 262 * Math.pow(r(), 0.8); if (x < 5 || x > LAND - 5 || y < 332 || y > 600) continue; const w = (1.15 + 1.15 * r()) * ps(y), [X, Y] = at(x, y), a = (r() - 0.5) * 1.4; c.moveTo(X + Math.cos(a) * w, Y + Math.sin(a) * w); c.ellipse(X, Y, w, w * 0.5, a, 0, TAU); }
      c.fill(); yield;
    }
  }
  function* paintLand(m, look) {
    const lawn = lawnOf(m.Q);
    while (!lawn.ready) { if (lawn.job.next().done) { lawn.ready = true; lawn.job = null; } yield; }
    const id = look.id, plain = id === 'plain', v = look.s & 1, lawn0 = look.lawn | 0, r = rng(977 + v * 131 + (plain ? 7 : id.length * 17 + id.charCodeAt(0)) + lawn0 * 7919);
    const grows = GROWS[id] || GROWS.orchard, pick = (lawn0 + 900 + (look.s | 0) * 5) % grows.kinds.length;
    const T = tools(m, r), { c, Q, W, H, x0, ps, at, go, oval, strip, overhang, gravel } = T, mid = 450, of = q => GROWS[q] || GROWS.plain;
    // The lie of the land, worked out small and laid on large: each place of the picture asks which ground is seen there, how far away it
    // is and how it slopes. Light comes from the upper left, as everywhere: slopes that face it are bright, the others cool and dark.
    // The colours of a land pass into those of the next one over a long stretch.
    {
      const S = Math.max(2, Math.round(2 * Q)), mw = Math.ceil(W / S), mh = Math.ceil(H / S), small = sheet(mw, mh), sc = small.getContext('2d'), im = sc.createImageData(mw, mh), d = im.data, rm = rng(4099), was = new Float32Array(mw).fill(NaN);
      const A = lattice(4, 7, rm), B = lattice(10, 17, rm), C = lattice(24, 42, rm), E = lattice(6, 10, rm), A2 = lattice(5, 8, r), B2 = lattice(13, 20, r), M = lattice(9, 14, r), span = Math.log(kAt(G_NEAR) / K_0), mow = grows.mow ? (pick + lawn0) % 3 : -1, turn = r(), tone = [];
      for (let i = 0; i <= 60; i++) { const x = i * 15, [a, b, t] = between(Math.min(x0 + x, x0 + LAND - 0.01), of), w = plain ? soft(Math.min(x, LAND - x) / 300) : 0; tone.push([mix(mix(a.deep, b.deep, t), GROWS.plain.deep, w), mix(mix(a.sun, b.sun, t), GROWS.plain.sun, w)]); }
      for (let j = 0; j < mh; j++) {
        const row = G_TOP + (j + 0.5) * S / Q, k = kRow(row);
        for (let i = 0; i < mw; i++) {
          const x = (i + 0.5) * S / (Q * k) - G_PAD; if (x > LAND + G_PAD + 6) break;
          const gx = x0 + clamp(x, -G_PAD, LAND + G_PAD); let y = was[i]; if (y !== y) { if (row + lift(gx, G_FAR) < G_FAR - 2) continue; y = depthAt(gx, row); } else { y += S / Q; for (let n = 0; n < 2; n++) { const l = lift(gx, y); y -= (y - l - row) / Math.max(0.3, 1 - (lift(gx, y + 3) - l) / 3); } } was[i] = y;
          const fx = x / LAND, f = clamp((y - G_FAR) / (G_NEAR - G_FAR)), deep = Math.log(kAt(Math.max(G_FAR, y)) / K_0) / span, side = clamp(Math.min(x, LAND - x) / 170), e = side * side * (3 - 2 * side) * (0.6 + 0.4 * clamp(deep * 5));
          const ti = clamp(x / 15, 0, 59.99), t0 = tone[ti | 0], t1 = tone[(ti | 0) + 1], tf = ti - (ti | 0), fine = noiseAt(C, fx * 24, deep * 42), high = noiseAt(A2, fx * 5, deep * 8);
          let n = (noiseAt(A, fx * 4, deep * 7) + 0.6 * noiseAt(B, fx * 10, deep * 17) + 0.34 * fine) / 1.94; n += (high + 0.7 * noiseAt(B2, fx * 13, deep * 20) - 0.85) * 0.55 * e;
          const t = clamp((n - 0.5) * 3.6, -1, 1); let col = lawnAt(Math.max(G_FAR, y)), a = Math.pow(Math.abs(t), 1.2) * (t > 0 ? 0.34 : 0.4) * (0.75 + 0.25 * f); const to = t > 0 ? 1 : 0; col = mix(col, mix(t0[to], t1[to], tf), a);
          const dry = clamp((noiseAt(E, fx * 6 + 0.5, deep * 10) - 0.62) * 5); if (dry > 0.05 && t > -0.2) col = mix(col, [214, 204, 126], 0.22 * dry);                     // a few sun-bleached places
          const mo = grows.moss ? clamp((noiseAt(M, fx * 9, deep * 14) * 0.8 + 0.2 * fine - 0.56) * 7) * grows.moss * e : 0; if (mo > 0.02) col = mix(col, grows.ground, 0.45 * mo);
          if (mow >= 0) { const across = Math.sin((x - LAND / 2 + (high - 0.5) * 80) / 62 * Math.PI + Math.PI / 2), along = Math.sin((deep * 7 + turn) * Math.PI), w = clamp((mow === 0 ? across : mow === 1 ? along : across * along) * 2.6, -1, 1); col = mix(col, w > 0 ? [246, 250, 200] : [18, 66, 40], 0.075 * grows.mow * Math.abs(w) * e); }
          const l0 = lift(gx, y), sx = (lift(gx + 9, y) - lift(gx - 9, y)) / 18, sy = (lift(gx, y + 5) - l0) / 5, hump = (2 * l0 - lift(gx, y - 16) - lift(gx, y + 16)) / 12, sh = clamp(3.3 * sx + 1.15 * sy + 0.55 * clamp(hump, -1, 1), -1, 1);
          col = mix(col, sh > 0 ? [232, 240, 150] : [22, 76, 56], Math.pow(Math.abs(sh), 1.1) * (sh > 0 ? 0.4 : 0.5));
          const q = (j * mw + i) * 4; d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2]; d[q + 3] = 255;
        }
        if (j % 14 === 13) yield;
      }
      // (beyond the edge the last colour goes on a little, so that the picture does not fray when it is made large; `melt` cuts it)
      for (let i = 0; i < mw; i++) for (let j = mh - 2, n = 0; j >= 0 && n < 4; j--) { const q = (j * mw + i) * 4, b = q + mw * 4; if (!d[q + 3] && d[b + 3]) { d[q] = d[b]; d[q + 1] = d[b + 1]; d[q + 2] = d[b + 2]; d[q + 3] = 255; n++; } }
      sc.putImageData(im, 0, 0); c.imageSmoothingEnabled = true; c.save(); T.inside(); c.drawImage(small, 0, 0, mw, mh, 0, 0, mw * S, mh * S); c.drawImage(lawn.cv, 0, 0); small.width = small.height = 1;
    }
    yield;
    const clearY = x => pathY(x0 + x) - 17;                                // the path along the front begins here
    // longer grass in loose clumps where nobody mows
    for (let cl = 0, n = Math.round(grows.long * (26 + 12 * r())); cl < n; cl++) {
      const cx = 10 + r() * (LAND - 20), cy = 336 + 226 * Math.pow(r(), 0.8), wide = 16 + 44 * r(), k0 = kAt(cy), tall = wide * 0.24 * k0;
      for (const [col, share] of [['rgba(28,86,50,0.5)', 1], ['rgba(92,148,74,0.75)', 1], ['rgba(190,212,122,0.6)', 0.45]]) {
        c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(0.7, 0.5 * k0 * Q); c.beginPath();
        for (let i = 0; i < wide * 2.6 * share; i++) { const a = r() * TAU, q = Math.pow(r(), 0.8), y = cy + Math.sin(a) * q * tall, x = cx + Math.cos(a) * q * wide, h = (1.2 + 2.6 * r()) * (1.2 - 0.6 * q) * ps(y); if (y > clearY(x) || y < G_FAR + 2) continue; const [X, Y] = at(x, y); c.moveTo(X, Y); c.quadraticCurveTo(X + (r() - 0.5) * h * 0.4, Y - h * 0.6, X + (r() - 0.35) * h, Y - h); }
        c.stroke();
      }
      if (cl % 8 === 7) yield;
    }
    // drifts of small wild flowers and mats of clover, moss or thyme: thick in the heart, a few strays outside. Near the next land also what grows there.
    for (let dft = 0, nd = Math.round((grows.many + 3) * (0.85 + 0.4 * r()) * ({ spring: 1.9, fall: 0.5, winter: 0 }[look.sea] || 1)); dft < nd; dft++) {
      const cx = r() * LAND, [ga, gb, gt] = between(x0 + cx, of), g = plain && Math.min(cx, LAND - cx) > 120 ? grows : r() < gt ? gb : ga, kinds = look.sea === 'spring' && dft % 2 ? ['butter', 'pink', 'violet', 'blue', 'poppy', 'daisy'] : g.kinds[(lawn0 + 900 + (look.s | 0) * 5) % g.kinds.length];
      const [tone, eye, size, mat] = WILD[kinds[(r() * kinds.length) | 0]], cy = 332 + 236 * Math.pow(r(), 0.85), wide = 30 + 74 * r(), kk = kAt(cy), tall = wide * (0.2 + 0.16 * r()) * kk, tilt = (r() - 0.5) * 0.3, cnt = Math.round(wide * (0.8 + 1.3 * r()));
      const spot = () => { const a = r() * TAU, q = Math.pow(r(), 0.62) * (r() < 0.1 ? 1.6 : 1), x = Math.cos(a) * q * wide; return [cx + x, cy + Math.sin(a) * q * tall + x * tilt * 0.3 * kk]; };
      const ok = (x, y) => y > G_FAR + 3 && y < clearY(x) && x > 0 && x < LAND && r() * 26 < Math.min(x, LAND - x) + 4;
      if (mat) for (const [col, al, sz] of [[mix(mat, [20, 60, 40], 0.4), 0.3, 1.7], [mat, 0.45, 1.2], [mix(mat, [226, 238, 170], 0.4), 0.4, 0.9]]) {     // its leaves: many small rounds, not one dark blot
        c.fillStyle = css(col, al); c.beginPath();
        for (let i = 0; i < cnt * 2.4; i++) { const [x, y] = spot(); if (!ok(x, y)) continue; const w = sz * (0.6 + 0.8 * r()) * ps(y), [X, Y] = at(x, y); c.moveTo(X + w, Y); c.ellipse(X, Y, w, w * 0.5, 0, 0, TAU); }
        c.fill();
      }
      const heads = []; for (let i = 0; i < cnt; i++) { const [x, y] = spot(); if (ok(x, y)) { const p = at(x, y); heads.push([p[0], p[1], Math.max(0.55, (0.5 + 0.55 * r()) * size * ps(y)), r()]); } }
      c.fillStyle = 'rgba(22,72,42,0.42)'; c.beginPath(); for (const [X, Y, w] of heads) { c.moveTo(X + w, Y + w * 0.9); c.ellipse(X, Y + w * 0.9, w, w * 0.55, 0, 0, TAU); } c.fill();     // the grass in their shade
      for (const part of [0, 1]) { c.fillStyle = css(part ? mix(tone, [255, 255, 255], 0.28) : mix(tone, [60, 70, 90], 0.1)); c.beginPath(); for (const [X, Y, w, q] of heads) if ((q > 0.5) === !!part) { c.moveTo(X + w, Y); c.ellipse(X, Y, w, w * 0.78, 0, 0, TAU); } c.fill(); }
      if (eye) { c.fillStyle = css(eye); c.beginPath(); for (const [X, Y, w] of heads) if (w > 1.3) { c.moveTo(X + w * 0.4, Y); c.arc(X, Y, w * 0.4, 0, TAU); } c.fill(); }
      if (dft % 5 === 4) yield;
    }
    // petals and leaves the wind has carried here
    if (grows.litter) for (const col of grows.litter) {
      c.fillStyle = css(col, 0.85); c.beginPath();
      for (let i = 0; i < 90; i++) { const x = 10 + r() * (LAND - 20), y = 334 + 232 * Math.pow(r(), 0.8), w = (0.7 + 0.8 * r()) * ps(y), [X, Y] = at(x, y), a = (r() - 0.5) * 1.2; c.moveTo(X + Math.cos(a) * w, Y + Math.sin(a) * w); c.ellipse(X, Y, w, w * 0.48, a, 0, TAU); }
      c.fill();
    }
    yield;
    for (const none of frontPath(T)) yield none;
    if (plain) { c.restore(); melt(T, () => 1); return; }
    // pebbles and cushions of moss along an edge: where(f) -> [x, y]
    const stones = (n, where) => {
      for (let i = 0; i < n; i++) {
        const p = where(r()), s = ps(p[1]), [X, Y] = at(p[0], p[1]);
        if (r() < 0.46) { const w = (1.1 + 2.4 * r()) * s; c.fillStyle = 'rgba(36,74,44,0.4)'; c.beginPath(); c.ellipse(X, Y + w * 0.16, w * 1.15, w * 0.5, 0, 0, TAU); c.fill(); c.fillStyle = css(mix([84, 124, 58], [128, 156, 74], r()), 0.9); c.beginPath(); for (let q = 0; q < 5; q++) { const xx = X + (r() - 0.5) * w * 1.5, yy = Y + (r() - 0.6) * w * 0.4; c.moveTo(xx + w * 0.5, yy); c.ellipse(xx, yy, w * 0.5, w * 0.28, 0, 0, TAU); } c.fill(); }
        else { const w = (0.8 + 1.5 * r() * r() + 0.4 * r()) * s, t = mix([206, 196, 170], [158, 152, 138], r()); c.fillStyle = 'rgba(50,60,36,0.4)'; c.beginPath(); c.ellipse(X + w * 0.12, Y + w * 0.3, w * 1.08, w * 0.6, 0, 0, TAU); c.fill(); c.fillStyle = css(t); c.beginPath(); c.ellipse(X, Y, w, w * 0.62, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,252,238,0.42)'; c.beginPath(); c.ellipse(X - w * 0.22, Y - w * 0.2, w * 0.5, w * 0.24, 0, 0, TAU); c.fill(); }
      }
    };
    const ring = (x, y, rx, flat, n, tall) => overhang(n, f => { const a = Math.PI * (0.04 + 0.92 * f), k = kAt(y); return [x + Math.cos(a) * rx * 1.005, y + Math.sin(a) * rx * flat * k * 1.02 + 0.4, Math.cos(a) * -0.5]; }, tall);
    const farEdge = (x, y, rx, flat) => { c.save(); c.strokeStyle = 'rgba(40,84,48,0.34)'; c.lineWidth = Math.max(1, 1.5 * ps(y)); c.beginPath(); const s = ps(y), p = at(x, y); c.ellipse(p[0], p[1], rx * s, rx * s * flat, 0, Math.PI * 1.04, Math.PI * 1.96); c.stroke(); c.restore(); };

    if (id === 'court' && look.house) for (const none of forecourt(T, look.house)) yield none;
    else if (id === 'court') {                                            // a long pool of still water before the arcade, between stone kerbs
      const box = (x1, y1, x2, y2) => { go(x1, y1, true); go(x2, y1); go(x2, y2); go(x1, y2); c.closePath(); }, [a, b] = POOL;
      c.fillStyle = css(STONE); c.beginPath(); box(a - 8, 325, b + 8, 339); c.fill(); c.fillStyle = 'rgba(70,116,150,0.9)'; c.beginPath(); box(a, 328, b, 336); c.fill();
      c.strokeStyle = 'rgba(126,104,66,0.3)'; c.lineWidth = Math.max(0.7, 0.4 * Q); c.beginPath(); for (let x = a; x <= b - 15; x += 30) { go(x, 325, true); go(x, 328); go(x + 15, 336, true); go(x + 15, 339); } c.stroke();
      c.fillStyle = 'rgba(255,255,244,0.35)'; c.beginPath(); box(a - 8, 325, b + 8, 325.8); box(a, 336, b, 336.7); c.fill();
      overhang(150, f => [lerp(a - 10, b + 10, f), 340.2 + r() * 0.8], 0.8); overhang(16, () => [(r() < 0.5 ? a - 9 : b + 9) + r() - 0.5, lerp(326, 339, r())], 0.8);
    }
    yield;
    if (look.site && PLACES[look.site]) for (const none of buildingPlace(T, PLACES[look.site], stones)) yield none;
    if (id === 'tiles') {                                                // a paved court round the pool
      const s = ps(374), [X, Y] = at(mid, 374);
      gravel(() => oval(mid, 374, 236, 0.2), [214, 356, 686, 392], [239, 228, 200]);
      c.strokeStyle = 'rgba(63,167,163,0.9)'; c.lineWidth = Math.max(1, 3 * s); c.beginPath(); oval(mid, 374, 222, 0.2); c.stroke();
      c.strokeStyle = 'rgba(246,234,208,0.8)'; c.lineWidth = Math.max(0.6, 0.8 * s); c.beginPath(); oval(mid, 374, 226, 0.2); oval(mid, 374, 218, 0.2); c.stroke();
      c.strokeStyle = 'rgba(47,95,154,0.42)'; c.lineWidth = Math.max(0.8, 1.2 * s); c.beginPath();
      for (let i = 0; i < 16; i++) { const an = i * Math.PI / 8; c.moveTo(X + Math.cos(an) * 120 * s, Y + Math.sin(an) * 24 * s); c.lineTo(X + Math.cos(an) * 218 * s, Y + Math.sin(an) * 43.6 * s); }
      c.stroke();
      c.strokeStyle = 'rgba(126,104,66,0.2)'; c.lineWidth = Math.max(0.6, 0.6 * s); c.beginPath(); oval(mid, 374, 170, 0.2); oval(mid, 374, 120, 0.2); c.stroke();
      farEdge(mid, 374, 238, 0.2); ring(mid, 374, 237, 0.2, 230, 0.8);
      yield;
    }
    if (id === 'fountain' || id === 'canopy') {                           // a round of sand where the land's own feature stands
      const R = id === 'fountain' ? 200 : 104;
      gravel(() => oval(mid, 376, R, 0.19), [mid - R, 360, mid + R, 392]);
      c.strokeStyle = css(SAND_DARK, 0.5); c.lineWidth = Math.max(0.8, 1.4 * ps(376)); c.beginPath(); oval(mid, 376, R - 13, 0.19); c.stroke();
      farEdge(mid, 376, R + 2, 0.19); ring(mid, 376, R + 1, 0.19, Math.round(R * 0.9), 0.8);
      yield;
    }
    // The path down the middle, with a round where a fountain likes to stand. It is never quite straight, and each land has made it
    // of its own stuff: gravel (in the student's colour: looks.js `path`), flat stones, stepping stones, or only a track that is walked.
    {
      const { kind, from, walk, half } = middlePath(id, m.s), pt = PATH_TONE[look.path] || null, to = clearY(mid) + 4;
      if (kind === 'gravel') {
        gravel(() => { strip(walk, half, from, to); oval(mid, 489, 78); }, [mid - 80, from, mid + 80, to], pt);
        c.strokeStyle = css(pt ? mix(pt, SAND_DARK, 0.55) : SAND_DARK, 0.42); c.lineWidth = Math.max(0.8, 0.9 * Q); c.beginPath(); oval(mid, 489, 66); c.stroke();
      } else if (kind === 'track') {                                       // short grass and bare earth where people walk
        for (const [grow, col] of [[1.25, 'rgba(196,206,124,0.26)'], [0.92, 'rgba(206,204,132,0.34)']]) { c.fillStyle = col; c.beginPath(); strip(walk, y => half(y) * grow, from, to); oval(mid, 489, 76 * grow); c.fill(); }
        for (let i = 0; i < 420; i++) { const y = lerp(from, to, Math.pow(r(), 0.8)), inR = Math.abs(y - 489) < 18 && r() < 0.5, x = inR ? mid + (r() - 0.5) * 120 : walk(y) + (r() < 0.5 ? -1 : 1) * (9 + 3 * Math.sin(y / 13)) + (r() - 0.5) * 9, w = (1 + 3.4 * r()) * ps(y), [X, Y] = at(x, y); c.fillStyle = css(mix([196, 170, 120], [160, 134, 88], r()), 0.3 + 0.3 * r()); c.beginPath(); c.ellipse(X, Y, w, w * 0.34, 0, 0, TAU); c.fill(); }
      } else {                                                             // flat stones laid in the grass
        const list = [], put = (x, y, w) => list.push([x, y, w]);
        if (kind === 'flags') for (let y = from; y < to; y += 8.4 * kAt(y)) { const k = half(y); for (let q = -1; q <= 1; q++) put(walk(y) + q * k * 0.68 + (r() - 0.5) * 4, y + (r() - 0.5) * 1.5, k * 0.33 * (0.9 + 0.3 * r())); }
        else for (let y = from, i = 0; y < to; y += 13.5 * kAt(y), i++) put(walk(y) + (i % 2 ? 6 : -6) + (r() - 0.5) * 5, y, 11.5 + 3 * r());
        for (let i = 0; i < 34; i++) { const a = i / 17 * TAU, q = i < 17 ? 66 : 42; put(mid + Math.cos(a) * q + r() * 3, 489 + Math.sin(a) * q * 0.3 * kAt(489), 9.5 + 2.5 * r()); }
        list.sort((p, q) => p[1] - q[1]); for (const [x, y, w] of list) flat(T, x, y, w, 4.6 * kAt(y) * w / 11, r, id === 'canopy' ? 0.6 : 0.2);
      }
      if (kind === 'gravel') farEdge(mid, 489, 79, 0.3);
      const edge = (y, d) => [walk(y) + d * (half(y) + 0.6 + r() * 0.8), y, -d * 0.8], loose = kind === 'gravel' ? 1 : 0.5;
      for (const d of [-1, 1]) { if (from < 460) overhang(Math.round((466 - from) * loose), f => edge(lerp(from, 466, f), d)); overhang(70 * loose, f => edge(lerp(512, to - 2, f), d)); }
      if (kind === 'gravel') ring(mid, 489, 78.5, 0.3, 120);
      const rough = (0.7 + 0.6 * r()) * loose, beside = (y, d) => [walk(y) + d * (half(y) + 1.5 + 2.6 * r()), y];
      for (const d of [-1, 1]) { if (from < 460) stones(30 * rough, f => beside(lerp(from + 4, 467, f), d)); stones(26 * rough, f => beside(lerp(512, to - 3, f), d)); }
      stones(34 * rough, f => { const a = Math.PI * 2 * f; return [mid + Math.cos(a) * (80 + 2.5 * r()), 489 + Math.sin(a) * (80 + 2.5 * r()) * 0.3 * kAt(489)]; });
    }
    yield;
    if (id === 'stream' && look.built) {                                 // the bed and banks of the stream (scene.js lays the water itself, which takes the sky's colour)
      const wide = 15, bank = w => { c.beginPath(); for (let i = 0; i < stream.length; i++) { const p = stream[i]; go(p.x + p.nx * w, p.y + p.ny * w * 0.3, !i); } for (let i = stream.length - 1; i >= 0; i--) { const p = stream[i]; go(p.x - p.nx * w, p.y - p.ny * w * 0.3); } c.closePath(); };
      c.save(); c.shadowColor = 'rgba(40,92,52,0.6)'; c.shadowBlur = 4 * Q; c.fillStyle = 'rgb(92,140,82)'; bank(wide + 6); c.fill(); c.restore();
      c.fillStyle = css(mix(SAND, SAND_DARK, 0.25)); bank(wide + 2.6); c.fill();
      c.fillStyle = 'rgb(76,128,156)'; bank(wide); c.fill();
      for (let i = 2; i < stream.length - 1; i++) {                       // stones at the water's edge
        const p = stream[i], d = i % 2 ? 1 : -1, off = wide + 2 + 4 * hash(i * 5), x = p.x + p.nx * off * d, y = p.y + p.ny * off * 0.3 * d, s = ps(y), w = (2 + 3.6 * hash(i) * hash(i + 4)) * s, h = w * 0.72; if (y < G_FAR + 3) continue;
        const [X, Y] = at(x, y); c.fillStyle = 'rgba(60,70,50,0.3)'; c.beginPath(); c.ellipse(X, Y + h * 0.5, w * 1.1, h * 0.7, 0, 0, TAU); c.fill();
        c.fillStyle = css(mix([186, 176, 152], [150, 144, 128], hash(i * 7))); c.beginPath(); c.ellipse(X, Y, w, h, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,252,236,0.4)'; c.beginPath(); c.ellipse(X - w * 0.2, Y - h * 0.3, w * 0.55, h * 0.4, 0, 0, TAU); c.fill();
      }
      overhang(300, f => { const p = stream[Math.min(stream.length - 1, (f * stream.length) | 0)], d = r() < 0.5 ? 1 : -1; return [p.x + p.nx * (wide + 6.5) * d, Math.max(p.y + p.ny * (wide + 6.5) * 0.3 * d, G_FAR + 2), 0]; }, 1.1);
    }
    c.restore(); melt(T, id === 'court' ? x => 0.15 + 0.85 * clamp((Math.abs(x - 450) - 340) / 60) : id === 'stream' ? x => clamp((Math.abs(x - 432) - 24) / 60) : id === 'lights' || id === 'arches' || id === 'terrace' ? x => clamp((Math.abs(x - (WAY[id][2] || 450)) - 20) / 40) : () => 1);
  }
  // One flat stone in the grass, rw half across and rh half deep; moss: how green it has become.
  function flat({ c, at, ps, Q }, x, y, rw, rh, r, moss) {
    const s = ps(y), [X, Y] = at(x, y), w = rw * s, h = rh * Q, n = 9, P = [], a0 = r() * 6; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, q = 0.86 + 0.2 * r(); P.push([X + Math.cos(a) * w * q, Y + Math.sin(a) * h * q]); }
    const path = dy => { c.beginPath(); for (let i = 0; i < n; i++) { const p = P[i], q = P[(i + 1) % n], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2 + dy; if (i) c.quadraticCurveTo(p[0], p[1] + dy, mx, my); else c.moveTo(mx, my); } c.quadraticCurveTo(P[0][0], P[0][1] + dy, (P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2 + dy); c.closePath(); };
    const t = mix(mix([226, 214, 184], [190, 182, 160], r()), [138, 152, 104], moss * r()); c.fillStyle = 'rgba(40,60,34,0.5)'; path(1.1 * s); c.fill(); const g = c.createLinearGradient(X - w, Y - h, X + w * 0.6, Y + h); g.addColorStop(0, css(mix(t, [255, 252, 236], 0.4))); g.addColorStop(1, css(mix(t, [130, 118, 92], 0.3))); c.fillStyle = g; path(0); c.fill();
    for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(120,108,80,0.35)' : 'rgba(255,250,230,0.4)'; const q = (0.4 + r()) * s; c.fillRect(X + (r() - 0.5) * w * 1.3, Y + (r() - 0.5) * h * 1.2, q, q * 0.45); }
  }
  // The stone path along the front. It follows the ground and winds a little; by the palace its slabs are whole and close, farther out
  // they are worn, some are gone and the grass has come up between them (terrain.js: pathY, wornAt). Painted the same by both neighbours at a border.
  function* frontPath(T) {
    const { c, Q, x0, ps, at, go, overhang } = T, R0 = m => (m >= 180 ? 180 + (m - 180) % 60 : m), tones = [[233, 221, 190], [222, 208, 172], [228, 215, 181], [212, 199, 164]], r = rng(6011);
    for (let x = -15; x < LAND + 15; x += 7.5) { const w = wornAt(x0 + x); c.fillStyle = css(mix([150, 136, 100], [126, 140, 84], w), 0.95 * clamp(1 - 2.1 * w)); c.beginPath(); go(x, pathY(x0 + x) - 16.4, true); go(x + 8, pathY(x0 + x + 8) - 16.4); go(x + 8, pathY(x0 + x + 8) + 16.4); go(x, pathY(x0 + x) + 16.4); c.closePath(); c.fill(); }
    const j0 = Math.floor((x0 - 60) / 45), j1 = Math.ceil((x0 + LAND + 60) / 45);
    for (let rw = 0; rw < 2; rw++) for (let j = j0; j <= j1; j++) {
      const g0 = R0(j), g1 = R0(j + 1), off = rw ? 22.5 : 0, joint = (n, g) => n * 45 + off + (hash(g * 3.7 + rw) - 0.5) * 13, w = wornAt(j * 45 + off + 22), u = rng(Math.abs(g0) * 7 + rw * 3 + 1);
      if (hash(g0 * 9.3 + rw * 4.1) < w * w * 1.2) continue;
      const a = joint(j, g0) - x0 + 1.2 + 2 * w, b = joint(j + 1, g1) - x0 - 1.2 - 2 * w, top = x => pathY(x0 + x) + (rw ? 0.9 : -15.4) + w * 1.2, bot = x => pathY(x0 + x) + (rw ? 15.4 : -0.9) - w * 1.2, cut = 1 + 6 * w, jag = () => (u() - 0.5) * (0.8 + 3 * w);
      const shape = [[a + cut, top], [lerp(a, b, 0.35), top], [lerp(a, b, 0.7), top], [b - cut, top], [b, null, 0.28], [b, null, 0.74], [b - cut, bot], [lerp(a, b, 0.6), bot], [lerp(a, b, 0.3), bot], [a + cut, bot], [a, null, 0.72], [a, null, 0.26]].map(([x, f, q]) => at(x + jag(), (f ? f(x) : lerp(top(x), bot(x), q)) + jag() * 0.3));
      const path = dy => { c.beginPath(); shape.forEach((p, i) => (i ? c.lineTo(p[0], p[1] + dy) : c.moveTo(p[0], p[1] + dy))); c.closePath(); }, m = (a + b) / 2, yt = at(m, top(m))[1], yb = at(m, bot(m))[1];
      const tone = mix(mix(tones[(u() * 4) | 0], [200, 190, 160], 0.3 * u()), [150, 158, 112], 0.34 * w * u()); c.fillStyle = 'rgba(44,60,36,0.5)'; path(1.2 * Q); c.fill();
      const g = c.createLinearGradient(0, yt, 0, yb); g.addColorStop(0, css(mix(tone, [255, 252, 236], 0.3))); g.addColorStop(0.16, css(tone)); g.addColorStop(1, css(mix(tone, [150, 132, 96], 0.22))); c.fillStyle = g; path(0); c.fill();
      c.save(); path(0); c.clip();
      for (const [col, al] of [[[255, 250, 232], 0.34], [[140, 122, 88], 0.26], [[110, 134, 74], 0.5 * w]]) { c.fillStyle = css(col, al); c.beginPath(); for (let i = 0; i < 46; i++) { const x = lerp(a, b, u()), y = lerp(top(x), bot(x), u()), z = (0.5 + 1.6 * u()) * ps(y), [X, Y] = at(x, y); c.rect(X, Y, z, Math.max(0.6, z * 0.4)); } c.fill(); }
      if (u() < 0.25 + 0.4 * w) { c.strokeStyle = 'rgba(120,104,72,0.45)'; c.lineWidth = Math.max(0.6, 0.35 * Q); c.beginPath(); const x1 = lerp(a, b, 0.2 + 0.6 * u()); go(x1, top(x1), true); go(x1 + (u() - 0.5) * 10, (top(x1) + bot(x1)) / 2); go(x1 + (u() - 0.5) * 16, bot(x1)); c.stroke(); }
      c.restore(); if (j % 7 === 6) yield;
    }
    const any = () => r() * LAND; overhang(260, () => { const x = any(); return [x, pathY(x0 + x) + (r() < 0.5 ? -0.5 : 0.5) + (r() - 0.5) * (1 + 9 * wornAt(x0 + x))]; }, 0.9);       // moss and small grass in the joints
    overhang(460, () => { const x = any(); return [x, pathY(x0 + x) - 16.6 + r() * (1.6 + 5 * wornAt(x0 + x))]; }, 1.25); overhang(460, () => { const x = any(); return [x, pathY(x0 + x) + 17.6 - r() * (1.6 + 5 * wornAt(x0 + x))]; }, 1.5);
    yield;
  }
  // The place one of the other buildings stands on: sand and flat stones under it, worn at the edge, the shade at its foot, grass over
  // its rim, and stepping stones from its steps to the round of the path. So it stands in the ground and not on it.
  function* buildingPlace(T, p, stones) {
    const { c, Q, ps, py, at, go, strip, overhang, gravel } = T, r = rng(6100 + Math.round(p.x)), m = p.x - p.s * LAND, y0 = Math.max(G_FAR + 3, p.y - p.up * 1.12), y1 = p.y + 11 * p.k / 0.6, w0 = p.w + 12;
    const wob = [1 + r() * 5, 1 + r() * 5], half = y => w0 * (1 + 0.025 * Math.sin(y / 5 + wob[0])) - 52 * Math.pow(clamp((y - (p.y - 5)) / (y1 - p.y + 5)), 2.2) - 26 * Math.pow(clamp((y0 + 9 - y) / 9), 2), shape = () => strip(() => m, half, y0, y1);
    c.save(); c.shadowColor = 'rgba(112,118,62,0.75)'; c.shadowBlur = 5 * Q; gravel(shape, [m - w0, y0, m + w0, y1], [222, 206, 170]); c.restore(); yield;
    c.save(); c.beginPath(); shape(); c.clip();
    for (let y = p.y - 6, j = 0; y < y1 + 2; y += 5.2 * p.k / 0.6, j++) for (let x = m - w0 - 10 + (j % 2 ? 11 : 0); x < m + w0 + 10; x += 22) if (r() > 0.14) flat(T, x + (r() - 0.5) * 3, y + (r() - 0.5), 10.2 + 1.4 * r(), 2.5 * p.k / 0.6, r, 0.25);
    const a = py(m, p.y - 4), b = py(m, y1), g = c.createLinearGradient(0, a, 0, b); g.addColorStop(0, 'rgba(46,44,48,0.55)'); g.addColorStop(0.4, 'rgba(54,52,48,0.22)'); g.addColorStop(1, 'rgba(60,56,50,0)'); c.fillStyle = g; c.beginPath(); go(m - p.w, y0, true); go(m + p.w, y0); go(m + p.w, y1); go(m - p.w, y1); c.closePath(); c.fill(); c.restore(); yield;
    if (Math.abs(m - 450) > 60) {
      const d = m < 450 ? -1 : 1, ex = 450 + d * 80, ey = 486, n = Math.round(Math.hypot((ex - m) * 0.75, (ey - y1) * 2.2) / 15);
      for (let i = 0; i <= n; i++) { const f = i / n, e = f * f * (3 - 2 * f), x = lerp(m, ex, 0.35 * f + 0.65 * e) + (i % 2 ? 4 : -4), y = lerp(y1 + 1, ey, 1 - Math.pow(1 - f, 1.25)); flat(T, x, y, 11 + 3 * r(), 4.4 * kAt(y), r, 0.3); }
    }
    const side = (y, d, o) => [m + d * (half(y) + o), y, -d];
    overhang(150, f => { const d = r() < 0.5 ? -1 : 1; return side(lerp(y0 + 2, y1 - 1, f), d, 1); }, 1.2);
    overhang(Math.round(w0 * 1.5), () => { const x = (r() - 0.5) * 2 * (half(y1) + 34), y = y1 + 0.8 - 3 * Math.pow(clamp((Math.abs(x) - half(y1) + 6) / 40), 2) * (y1 - p.y) / 8; return Math.abs(x) < 26 ? [m + 34, y1 + 1] : [m + x, y + r()]; }, 1.3);
    stones(46, f => { const d = r() < 0.5 ? -1 : 1, y = lerp(p.y - 8, y1 + 1, f); return [m + d * (half(y) + 1 + 7 * r()), y + r()]; });
  }  // The paved court the palace stands in (house: 1 = while it is small, 2 = with its towers and wings): flat stones that reach from
  // under its terrace to the path, worn at the edge, with the grass growing over them. It lies in the ground and moves with it.
  function* forecourt(T, house) {
    const { c, Q, ps, py, at, go, strip, overhang, gravel } = T, r = rng(4242), wide = fore(house), shape = () => strip(() => 450, wide, 330, FORE), H = wide(340);
    gravel(shape, [450 - H, 330, 450 + H, FORE], [232, 220, 190]);
    yield;
    c.save(); c.beginPath(); shape(); c.clip();
    const rows = [334, 342, 350, 358, 366, 374.4, 383, 392, 401.6, FORE + 4];
    for (let j = 0; j < rows.length - 1; j++) for (let x = 450 - H - 30 + (j % 2 ? 17 : 0); x < 450 + H + 30; x += 34) {      // each stone its own tone
      const v = r(); c.fillStyle = v < 0.5 ? `rgba(146,112,70,${(0.26 * (0.5 - v)).toFixed(3)})` : `rgba(255,252,240,${(0.6 * (v - 0.5)).toFixed(3)})`;
      c.beginPath(); go(x, rows[j], true); go(x + 34, rows[j]); go(x + 34, rows[j + 1]); go(x, rows[j + 1]); c.closePath(); c.fill();
    }
    for (const [col, dy] of [['rgba(112,90,56,0.42)', 0], ['rgba(255,252,238,0.4)', 0.5]]) {
      c.strokeStyle = col; c.lineWidth = Math.max(0.7, 0.5 * Q); c.beginPath();
      for (let j = 0; j < rows.length - 1; j++) { go(450 - H - 8, rows[j] + dy, true); go(450 + H + 8, rows[j] + dy); for (let x = 450 - H - 30 + (j % 2 ? 17 : 0); x < 450 + H + 30; x += 34) { go(x + dy, rows[j], true); go(x + dy, rows[j + 1]); } }
      c.stroke();
    }
    // the shade at the foot of the terrace
    const a = py(450, 378), b = py(450, 398), g = c.createLinearGradient(0, a, 0, b); g.addColorStop(0, 'rgba(52,52,60,0.5)'); g.addColorStop(0.45, 'rgba(58,56,56,0.2)'); g.addColorStop(1, 'rgba(60,56,50,0)'); c.fillStyle = g; c.beginPath(); go(450 - H + 10, 330, true); go(450 + H - 10, 330); go(450 + H - 10, 398); go(450 - H + 10, 398); c.closePath(); c.fill();
    c.restore(); yield;
    const edge = (f, out) => { const y = 338 + (FORE - 338) * f, s = r() < 0.5 ? -1 : 1; return [450 + s * (wide(y) + (out || 0)), y, -s]; };
    overhang(230, () => edge(Math.pow(r(), 0.7), 1), 1.1);
    overhang(Math.round(H * 1.5), () => { const x = (r() - 0.5) * 2 * (wide(FORE) + 8); return Math.abs(x) < 24 ? [450 + 40, FORE + 1] : [450 + x, FORE + 1.2 + r()]; }, 1.2);
    overhang(70, () => [450 + (r() - 0.5) * 2 * H, rows[2 + (r() * 5 | 0)] + 0.5], 0.6);                                  // a little grass in the joints
  }
  // The far end of the lawn is not an edge: it follows the hills and thins out unevenly into the ground behind it (back.js). deep(x): 0 = hardly.
  function melt({ c, Q, x0, px }, deep) {
    c.globalCompositeOperation = 'destination-out';
    for (let x = -G_PAD; x < LAND + G_PAD; x += 2) { const gx = x0 + clamp(x, 0, LAND - 0.01), e = 0.36 + 0.3 * Math.sin(gx / 71) * Math.sin(gx / 43 + 1) + 0.2 * Math.sin(gx / 19 + 2) + 0.3 * (hash(Math.round((gx % 2700) / 2) * 1.7) - 0.5), top = (G_FAR - lift(gx, G_FAR) - G_TOP) * Q, h = (2 + 11 * deep(x) * clamp(e)) * Q, a = px(x, G_FAR) - 1, g = c.createLinearGradient(0, top, 0, top + h); g.addColorStop(0, '#000'); g.addColorStop(0.4, 'rgba(0,0,0,.72)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(a, 0, 2 * K_FAR * Q + 1.4, top + h); }
    c.globalCompositeOperation = 'source-over';
  }

  // The ground of a land for this frame: { cv, Q, born } once it is painted, or null until then.
  // look = { id, built, s } as scene.js has it; Q = pixels for one unit of the picture at full size.
  function land(look, Q) {
    Q = Math.round(clamp(Q, 0.5, 2.5) * 20) / 20;
    const plain = look.id === 'edge' || look.id === 'far', pathTone = !plain && PATH_TONE[look.path] ? look.path : '';
    const key = (plain ? 'plain' : look.id + (look.built ? 1 : 0)) + (look.house ? 'h' + look.house : '') + (look.site ? 'b' + look.site : '') + '|' + numberOf(look.s) + '|' + Q + (pathTone ? '|' + pathTone : '') + (look.lawn && !plain ? '|' + look.lawn : '') + (look.sea ? '|' + look.sea : '');
    let m = maps.get(key);
    if (!m) {
      const W = Math.ceil(G_W * Q * kAt(G_NEAR)), H = Math.ceil((G_NEAR - G_TOP) * Q);
      m = { key, cv: null, c: null, Q, s: look.s, ready: false, born: 0, used: frame, job: null, px: W * H };
      const mine = m, here = m.here = () => { mine.cv = sheet(W, H); mine.c = mine.cv.getContext('2d'); mine.job = paint(mine, { id: plain ? 'plain' : look.id, built: look.built, house: look.house, site: look.site, s: look.s, path: pathTone, lawn: plain ? 0 : look.lawn, sea: look.sea }); queue.push(mine); };
      maps.set(key, m);
      if (o && o.ask && o.ask({ land: { id: look.id, built: look.built, house: look.house, site: look.site, s: look.s, path: look.path, lawn: look.lawn, sea: look.sea || undefined }, Q, stream }, 1, got => {
        away--; if (maps.get(key) !== mine || mine.job || mine.ready) { if (got) release(got.cv); return; }
        if (!got) { here(); return; }
        mine.cv = got.cv; mine.ready = anyReady = true; mine.born = now();
      })) away++; else here();
      let total = 0; for (const q of maps.values()) total += q.px;           // forget the lands not seen for longest
      if (total > 9e6 && maps.size > 3) for (const [k2, q] of [...maps].sort((a, b) => a[1].used - b[1].used)) { if (total <= 9e6 || maps.size <= 3) break; if (q.used >= frame - 40 || q.Q === SOFT) continue; maps.delete(k2); total -= q.px; const i = queue.indexOf(q); if (i >= 0) queue.splice(i, 1); if (q.cv) free(q); }
      for (const [k2, b] of bases) if (bases.size > 2 && k2 !== Q && ![...maps.values()].some(q => q.Q === k2)) { b.cv.width = b.cv.height = 1; bases.delete(k2); }
    }
    m.used = frame;
    return m.ready ? m : null;
  }
  const numberOf = s => (s < 0 ? s : shapeOf(s));
  // For the helper: a land's whole picture at once. It is given away, not kept.
  function take(look, Q) { if (!land(look, Q)) settle(); const m = land(look, Q); maps.delete(m.key); return m.cv; }
  // Snow on the ground, in the same perspective, small (it is all soft) and laid over a land's picture: patches
  // that grow together as `much` goes from 0 to 1, with a little light and shade of their own, thinner on the paths,
  // none on water. The noise is worked out once; a new amount only sets its threshold again. { cv, Q }
  let drift = null; const snows = new Map();
  function driftOf(Q, all) {
    if (!drift || drift.Q !== Q) { const W = Math.ceil(G_W * Q * kAt(G_NEAR)), H = Math.ceil((G_NEAR - G_TOP) * Q), r = rng(5150); drift = { Q, W, H, j: 0, n: new Float32Array(W * H).fill(-1), rel: new Float32Array(W * H), l: [lattice(5, 7, r), lattice(14, 18, r), lattice(40, 52, r), lattice(110, 120, r)] }; }
    if (drift.j >= drift.H) return drift;
    const { W, H, n, rel } = drift, [A, B, E, F] = drift.l, span = Math.log(kAt(G_NEAR) / K_0), j1 = all ? H : Math.min(H, drift.j + 14);       // a few rows in a frame
    for (let j = drift.j; j < j1; j++) { const y = G_TOP + (j + 0.5) / Q, k = kRow(y), deep = y < G_FAR ? (y - G_FAR) / 180 + 1 : Math.log(kAt(y) / K_0) / span + 1; for (let i = 0; i < W; i++) { const x = (i + 0.5) / (Q * k) - G_PAD; if (x < -5 || x > LAND + 5) continue; const f = x / LAND, e = noiseAt(E, f * 40, deep * 26), g = noiseAt(F, f * 110, deep * 60), b = noiseAt(B, f * 14, deep * 9); n[j * W + i] = (noiseAt(A, f * 5, deep * 3.5) + 0.75 * b + 0.45 * e + 0.2 * g) / 2.4; rel[j * W + i] = (noiseAt(B, f * 14, deep * 9 - 0.16) - b) * 1.5 + (noiseAt(E, f * 40, deep * 26 - 0.22) - e) * 0.9; } }
    drift.j = j1; return j1 >= H ? drift : null;
  }
  // The cool shade of the slopes turned away from the light, small: laid over the snow of a land.
  const cool = new Map();
  function hollows(S, s, D) {
    const key = S + '|' + numberOf(s); let cv = cool.get(key); if (cv) return cv; if (cool.size > 14) cool.clear();
    const w = Math.ceil(D.W / 4), h = Math.ceil(D.H / 4), im = new ImageData(w, h), d = im.data, was = new Float32Array(w).fill(NaN);
    for (let j = 0; j < h; j++) { const row = G_TOP + (j + 0.5) * 4 / S, k = kRow(row); for (let i = 0; i < w; i++) {
      const gx = s * LAND + clamp((i + 0.5) * 4 / (S * k) - G_PAD, 0, LAND - 0.01); let y = was[i]; if (y !== y) y = row + lift(gx, G_FAR) < G_FAR - 8 ? NaN : depthAt(gx, row); else y = depthAt(gx, row, y + 4 / S); was[i] = y; if (y !== y) continue;
      const l0 = lift(gx, y), sh = 3.3 * (lift(gx + 9, y) - lift(gx - 9, y)) / 18 + 1.15 * (lift(gx, y + 5) - l0) / 5, q = (j * w + i) * 4; d[q] = 138; d[q + 1] = 168; d[q + 2] = 212; d[q + 3] = 255 * clamp(-1.05 * sh, 0, 0.6);
    } }
    cv = sheet(w, h); cv.getContext('2d').putImageData(im, 0, 0); cool.set(key, cv); return cv;
  }
  function snow(look, Q, much, all) {                                    // (null until the noise is there; all: at once)
    const S = Math.round(clamp(Q, 0.5, 2.5) / 4 * 20) / 20, step = Math.round(clamp(much) * 16), id = look.id === 'edge' || look.id === 'far' ? 'plain' : look.id + (look.built ? 1 : 0), key = id + (look.house ? 'h' + look.house : '') + (look.site ? 'b' + look.site : '') + '|' + numberOf(look.s) + '|' + step + '|' + S;
    let m = snows.get(key); if (m) { snows.delete(key); snows.set(key, m); return m; }
    const D = driftOf(S, all); if (!D) return null;
    const old = snows.size >= 4 ? snows.keys().next().value : null; let cv = old ? snows.get(old).cv : null; if (old) snows.delete(old); if (!cv || cv.width !== D.W || cv.height !== D.H) cv = sheet(D.W, D.H);
    const c = cv.getContext('2d'), im = c.createImageData(D.W, D.H), d = im.data, lim = 0.78 - 0.62 * step / 16, top = 0.55 + 0.42 * step / 16;
    for (let i = 0; i < D.n.length; i++) { const n = D.n[i]; if (n < 0) continue; let a = (n - lim) / 0.13; if (a <= 0) continue; a = a > 1 ? 1 : a * a * (3 - 2 * a); const s = clamp(D.rel[i], -0.4, 0.4) * 62, q = i * 4; d[q] = clamp(240 + s, 0, 255); d[q + 1] = clamp(245 + s * 0.8, 0, 255); d[q + 2] = clamp(253 + s * 0.4, 0, 255); d[q + 3] = 255 * a * top; }
    c.globalCompositeOperation = 'source-over'; c.putImageData(im, 0, 0);
    const T = tools({ c, Q: S, cv, s: look.s }, r0), mid = 450, way = middlePath(look.id, look.s), less = (a, f) => { c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); f(); c.fill(); };
    // the slopes keep their shape under the snow: those away from the light are a little blue
    c.globalCompositeOperation = 'source-atop'; c.imageSmoothingEnabled = true; { const h = hollows(S, look.s, D); c.drawImage(h, 0, 0, h.width * 4, h.height * 4); }
    c.globalCompositeOperation = 'destination-out';
    if (id !== 'plain') less(way.kind === 'gravel' ? 0.45 : 0.28, () => { T.strip(way.walk, way.half, way.from, 571); T.oval(mid, 489, 74); });
    less(0.3, () => { for (let x = -8; x <= LAND + 8; x += 12) T.go(x, pathY(T.x0 + x) - 15, x < 0); for (let x = LAND + 8; x >= -8; x -= 12) T.go(x, pathY(T.x0 + x) + 15); c.closePath(); });
    for (let x = -G_PAD; x < LAND + G_PAD; x += 6) { const t = (G_FAR - lift(T.x0 + clamp(x, 0, LAND - 0.01), G_FAR) - G_TOP) * S, g = c.createLinearGradient(0, t, 0, t + 9 * S); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect((x + G_PAD) * S * K_FAR, 0, 6 * S * K_FAR + 0.6, t + 9 * S); }
    if (look.house) less(0.4, () => T.strip(() => 450, fore(look.house), 334, FORE)); if (look.site && PLACES[look.site]) { const p = PLACES[look.site]; less(0.4, () => T.strip(() => p.x - p.s * LAND, () => p.w - 12, p.y - p.up, p.y + 8)); }
    else if (id.startsWith('court')) less(1, () => { T.go(POOL[0], 327.4, true); T.go(POOL[1], 327.4); T.go(POOL[1], 336.8); T.go(POOL[0], 336.8); c.closePath(); });
    if (id.startsWith('tiles')) less(0.7, () => T.oval(mid, 374, 150, 0.2));
    if (id === 'stream1') less(1, () => { for (let i = 0; i < stream.length; i++) { const p = stream[i]; T.go(p.x + p.nx * 18, p.y + p.ny * 5.4, !i); } for (let i = stream.length - 1; i >= 0; i--) { const p = stream[i]; T.go(p.x - p.nx * 18, p.y - p.ny * 5.4); } c.closePath(); });
    c.globalCompositeOperation = 'source-over';
    m = { cv, Q: S, born: -1e9 }; snows.set(key, m); return m;
  }
  const r0 = () => 0.5;
  // A few thousandths of a second of painting; scene.js calls this once a frame.
  function work(ms) {
    frame++;
    const t0 = now();
    while (queue.length) {
      queue.sort((a, b) => b.used - a.used);                                // what is on the screen now comes first
      const m = queue[0];
      try { if (m.job.next().done) { m.ready = anyReady = true; m.born = now(); m.job = null; queue.shift(); } }
      catch (e) { m.ready = anyReady = true; m.born = now(); m.job = null; queue.shift(); if (typeof console !== 'undefined') console.warn('garden: a land could not be painted', e); }
      if (now() - t0 > ms) break;
    }
  }
  // Finishes all the painting that is waiting, at once (for pictures taken by a script).
  function settle() { for (const m of maps.values()) if (!m.ready && !m.job) m.here(); while (queue.length) { const m = queue.shift(); try { while (!m.job.next().done); } catch (e) { /* shown as far as it got */ } m.ready = anyReady = true; m.born = -1e9; m.job = null; } }

  // ----- small pictures: the soil of a bed, a free bed's mark, the grass at the front -----
  let sea = ''; const turned = (cv, res) => turn(cv, sea, { how: 'lawn', res, u: 0.4, v: 0.5 });       // the season these small things and the plain lawn are in (scene.js tells it)
  // A bed: { cv, x0, y0, w, h } in units, with the bed's middle at (0, 0); res = pixels for one unit;
  // v (0..2): another outline; strewn: what has fallen there ('petal', 'leaf' or '').
  // a tree or a rose grows out of the lawn itself, from a soft patch of earth
  // into which the grass creeps: no kerb any more. (Where beds may be has not changed: model.js, layout.)
  function bed(kind, res, v, strewn) {
    res = Math.ceil(clamp(res, 0.6, 4) * 4) / 4; v = v || 0;
    const key = kind + '|' + res + '|' + v + '|' + (strewn || '') + '|' + sea; let sp = sprites.get(key); if (sp) return sp;
    const R = kind === 'tree' ? 44 : 34, flat = 0.27, w = R * 2 + 22, h = R * 2 * flat + 20, cv = sheet(w * res, h * res), c = cv.getContext('2d'), r = rng(kind.length * 31 + 5);
    c.setTransform(res, 0, 0, res, w * res / 2, h * res / 2);
    if (kind === 'free') {                                                // a bed still empty: a round of shorter, darker grass, hardly seen
      const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, 'rgba(34,92,54,0.2)'); g.addColorStop(0.75, 'rgba(34,92,54,0.16)'); g.addColorStop(1, 'rgba(34,92,54,0)');
      c.save(); c.scale(1, flat); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(236,244,190,0.22)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, R * 0.8, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); c.restore();
    } else {
      for (let i = 0; i < v * 5; i++) r();
      const p = [r() * 6, r() * 6, r() * 6], rim = a => R * (0.8 + 0.07 * Math.sin(a * 2 + p[0]) + 0.06 * Math.sin(a * 3 + p[1]) + 0.035 * Math.sin(a * 7 + p[2]));
      const trace = q => { c.beginPath(); for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, d = rim(a) * q; c.lineTo(Math.cos(a) * d, Math.sin(a) * d * flat); } c.closePath(); };
      const around = (q, lo, hi) => { const a = r() * TAU, d = rim(a) * lerp(lo, hi, q); return [Math.cos(a) * d, Math.sin(a) * d * flat]; };
      c.save(); c.shadowColor = 'rgba(58,62,32,0.75)'; c.shadowBlur = 4.5 * res; c.fillStyle = 'rgba(92,80,48,0.62)'; trace(0.97); c.fill();      // thin grass and bare ground at the edge
      c.shadowColor = 'rgb(96,70,46)'; c.shadowBlur = 3 * res;
      const soil = c.createLinearGradient(0, -R * flat, 0, R * flat); soil.addColorStop(0, 'rgb(92,66,43)'); soil.addColorStop(0.5, 'rgb(114,82,54)'); soil.addColorStop(1, 'rgb(128,95,64)'); c.fillStyle = soil; trace(0.8); c.fill(); c.restore();
      for (const [col, al, n] of [['rgb(62,43,28)', 0.5, 110], ['rgb(168,130,92)', 0.45, 100], ['rgb(196,182,152)', 0.5, 14]]) { c.fillStyle = css(col.match(/\d+/g).map(Number), al); c.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = around(Math.sqrt(r()), 0, 0.9), sz = 0.4 + 1.1 * r(); c.moveTo(x + sz, y); c.ellipse(x, y, sz, sz * 0.5, 0, 0, TAU); } c.fill(); }
      if (strewn) for (const col of strewn === 'petal' ? [[246, 196, 208], [252, 228, 232], [230, 150, 172]] : sea === 'fall' ? FALLEN.slice(0, 4) : sea === 'winter' ? [[112, 86, 60], [138, 110, 76], [92, 72, 54]] : [[186, 162, 78], [138, 152, 72], [206, 186, 110]]) {       // what has fallen from the tree
        c.fillStyle = css(col, 0.95); c.beginPath(); for (let i = 0; i < 16; i++) { const [x, y] = around(Math.sqrt(r()), 0.15, 1.16), sz = 0.8 + 0.7 * r(), a = (r() - 0.5) * 1.4; c.moveTo(x + Math.cos(a) * sz, y + Math.sin(a) * sz); c.ellipse(x, y, sz, sz * 0.46, a, 0, TAU); } c.fill();
      }
      for (const [col, n, lo, hi] of [['rgba(44,102,58,0.6)', 90, 0.86, 1.04], ['rgba(88,150,80,0.9)', 170, 0.8, 1.1], ['rgba(150,194,108,0.8)', 70, 0.8, 1.06], ['rgba(82,142,74,0.85)', 22, 0.5, 0.82]]) {     // the grass creeps in from all sides, a few blades stand further in
        c.strokeStyle = col; c.lineWidth = 0.55; c.lineCap = 'round'; c.beginPath();
        for (let i = 0; i < n; i++) { const [x, y] = around(r(), lo, hi), hh = 1.8 + 3.2 * r(), lean = (r() - 0.5) * hh * 1.1; c.moveTo(x, y + 0.6); c.quadraticCurveTo(x + lean * 0.3, y - hh * 0.6, x + lean, y - hh); }
        c.stroke();
      }
    }
    turned(cv, res); sp = { cv, x0: -w / 2, y0: -h / 2, w, h, res };
    sprites.set(key, sp);
    return sp;
  }

  // The taller grass and wild flowers of the very front: a strip that can be laid end to end.
  // { cv, wide, tall, res } in units; the grass stands on the strip's lower edge.
  function fringe(res) {
    res = Math.ceil(clamp(res, 0.6, 3.2) * 4) / 4;
    const key = 'fringe|' + res + '|' + sea; let sp = sprites.get(key); if (sp) return sp;
    const wide = 640, tall = 36, cv = sheet(wide * res, tall * res), c = cv.getContext('2d'), r = rng(2024);
    c.setTransform(res, 0, 0, res, 0, tall * res);
    // every blade by itself: dark where it stands among the others, its lit half, its tip in the sun
    const twice = (x, m, fn) => { for (const dx of x < m ? [0, wide] : x > wide - m ? [0, -wide] : [0]) fn(x + dx); };
    const blade = (x, hh, lean, wd, root, tip) => twice(x, 14, X => {
      const g = c.createLinearGradient(0, 1, 0, -hh); g.addColorStop(0, css(root)); g.addColorStop(0.5, css(mix(root, tip, 0.6))); g.addColorStop(1, css(tip));
      const way = e => { c.moveTo(X - wd, 1); c.quadraticCurveTo(X - wd * 0.6 + lean * 0.35, -hh * 0.55, X + lean, -hh); c.quadraticCurveTo(X + wd * e + lean * 0.3, -hh * 0.5, X + wd * e, 1); c.closePath(); };
      c.fillStyle = g; c.beginPath(); way(0.8); c.fill(); c.fillStyle = lean > 0 ? 'rgba(236,248,190,0.2)' : 'rgba(236,248,190,0.12)'; c.beginPath(); way(-0.1); c.fill();
    });
    for (let i = 0; i < 420; i++) blade(r() * wide, 9 + 15 * r(), (r() - 0.5) * 10, 0.7 + 0.7 * r(), [18, 54, 34], mix([40, 98, 54], [70, 132, 68], r()));                 // the dark grass behind
    const heads = [];
    for (let i = 0; i < 46; i++) {                                         // stalks of wild flowers among it
      const x = r() * wide, hh = 15 + 15 * r(), lean = (r() - 0.5) * 6, dead = sea === 'winter', kind = dead ? (r() < 0.6 ? 4 : 5) : (r() * 5) | 0; if (dead && i % 2) continue;
      twice(x, 10, X => Fine.stem(c, X, 1, X + lean * 0.3, -hh * 0.6, X + lean, -hh, 0.7, dead ? [140, 116, 78] : [82, 138, 74])); heads.push([x + lean, -hh, kind, r()]);
    }
    for (let i = 0; i < 560; i++) { const dry = r() < 0.12 ? 0.65 : 0; blade(r() * wide, 5 + 13 * r() * r() + 5 * r(), (r() - 0.5) * 11, 0.5 + 0.7 * r(), mix([34, 88, 46], [92, 104, 52], dry), mix(mix([94, 156, 78], [152, 198, 106], r()), [214, 206, 138], dry)); }
    for (const [x, y, kind, q] of heads) twice(x, 8, X => {
      const R = rng(Math.floor(q * 1e5) + 1);
      if (kind === 0) Fine.bloom(c, 'daisy', X, y, 0.62, [255, 253, 246], [244, 196, 60], q * 6, R);
      else if (kind === 1) { for (let p = 0; p < 2; p++) for (let k = 0; k < 6; k++) Fine.petal(c, X, y, q * 6 + (k + p / 2) * TAU / 6, 2.5 - p * 0.7, 1.15, [226, 160, 34], [255, 222, 88], 0.82, true); Fine.ball(c, X, y, 0.6, [206, 136, 34]); }
      else if (kind === 2) { for (let p = 8; p >= 0; p--) for (const d of [-1, 1, 0]) Fine.petal(c, X, y + p * 1.15, d ? -Math.PI / 2 + d * 1.15 : -Math.PI / 2 + (R() - 0.5), 1.5 + p * 0.1, 0.75, [104, 84, 178], mix([146, 126, 216], [210, 196, 246], R()), 1, false); }
      else if (kind === 5) Fine.ball(c, X, y, 1.5, [128, 98, 66]);       // a dry seed head
      else if (kind === 3) Fine.bloom(c, 'poppy', X, y, 0.62, q < 0.5 ? [226, 70, 54] : [242, 150, 170], [44, 26, 34], q * 6, R);
      else { c.strokeStyle = 'rgb(214,198,132)'; c.lineWidth = 0.45; c.beginPath(); for (let p = 0; p < 7; p++) { c.moveTo(X, y + p * 1.1); c.lineTo(X + (p % 2 ? 1.5 : -1.5), y + p * 1.1 - 1.7); } c.stroke(); }   // a seeded grass
    });
    turned(cv, res); sp = { cv, wide, tall, res };
    sprites.set(key, sp);
    return sp;
  }

  // Tufts of grass that stand up out of the lawn: twelve side by side in one picture, four each of
  // light, dark and dry grass. { cv, n, wide, tall, res }: every tuft has a cell `wide` units across
  // and stands in the middle of it, `tall` units below the picture's upper edge.
  function tufts(res) {
    res = Math.ceil(clamp(res, 0.6, 3.2) * 4) / 4;
    const key = 'tufts|' + res + '|' + sea; let sp = sprites.get(key); if (sp) return sp;
    const n = 12, wide = 32, tall = 17, cv = sheet(n * wide * res, (tall + 1) * res), c = cv.getContext('2d'), r = rng(7177);
    const TONES = [[[46, 112, 62], [104, 166, 86], [176, 210, 120]], [[26, 84, 52], [58, 126, 68], [116, 168, 90]], [[122, 112, 56], [178, 162, 86], [216, 202, 126]]];   // root, body, tip
    for (let i = 0; i < n; i++) {
      const T = TONES[(i / 4) | 0], blades = 15 + ((r() * 11) | 0), big = 0.6 + 0.4 * r(), spread = 7 + 12 * r();
      c.setTransform(res, 0, 0, res, (i + 0.5) * wide * res, tall * res);
      for (let b = 0; b < blades; b++) {                                   // (thin blades whose feet are lost in the lawn)
        const f = clamp(b / (blades - 1) + (r() - 0.5) * 0.2) - 0.5, x = f * spread + (r() - 0.5) * 2, hh = (4 + 9.5 * Math.pow(r(), 1.5)) * big * (1 - 1.2 * f * f), lean = f * (5 + 7 * r()) + (r() - 0.5) * 4, wd = 0.26 + 0.24 * r();
        const g = c.createLinearGradient(0, 0.6, 0, -hh); g.addColorStop(0, css(mix(T[0], T[1], 0.4), 0)); g.addColorStop(0.3, css(mix(T[0], T[1], 0.45), 0.7)); g.addColorStop(0.55, css(mix(T[1], T[0], 0.2 * r()))); g.addColorStop(1, css(mix(T[1], T[2], 0.3 + 0.7 * r())));
        c.fillStyle = g; c.beginPath(); c.moveTo(x - wd, 0.6); c.quadraticCurveTo(x - wd * 0.6 + lean * 0.3, -hh * 0.55, x + lean, -hh); c.quadraticCurveTo(x + wd * 0.7 + lean * 0.34, -hh * 0.5, x + wd, 0.6); c.closePath(); c.fill();
      }
    }
    turned(cv, res); sp = { cv, n, wide, tall, res };
    sprites.set(key, sp);
    return sp;
  }

  return {
    shown() { for (const m of maps.values()) if (m.ready) m.born = -1e9; },
    land, take, snow, work, settle, bed, fringe, tufts, lawnAt: y => tone(lawnAt(y), sea), season(s) { sea = s || ''; }, busy: () => queue.length > 0 || away > 0, ready: () => anyReady,
    trim() { for (const [k, q] of [...maps]) if (q.ready && q.used < frame - 2 && q.Q !== SOFT) { maps.delete(k); free(q); } for (const b of bases.values()) b.cv.width = b.cv.height = 1; bases.clear(); },     // what is not in view
    clear() { for (const m of maps.values()) if (m.cv) free(m); for (const b of bases.values()) b.cv.width = b.cv.height = 1; maps.clear(); bases.clear(); queue.length = 0; sprites.clear(); snows.clear(); drift = null; anyReady = false; },
  };
}
