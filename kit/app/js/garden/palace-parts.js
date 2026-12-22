// What the palace is made of, and after which part each piece stands (names: HOUSE in garden-art.js, parts
// 1 to 12, and SECOND in model.js, parts 13 to 40). A palace in the manner of the garden palaces of
// Andalus, the Ottomans and the Mughals; not a masjid: no minaret, no crescent, no writing anywhere.
// Measures: x = 0 is its middle, y = 0 the ground at its foot, up is minus; scene.js draws it HOUSE_SCALE large.
// Every wall is painted flat, by itself; `K.on` says which wall the next pieces belong to and where it stands in the ground plan
// (PLAN in palace-view.js). z is how far a piece stands out of its wall: from it come its shadows (palace-kit.js).
import { hash } from './sky.js';
import { PLAN, FRONT } from './palace-view.js';
import { arch, stonework, starTiles } from './palace-kit.js';

export const BOX = { x0: -274, x1: 274, y0: -396, y1: 36 };
export const P = { ground: 1, terrace: 2, arch: 3, doors: 4, vault: 5, halls: 6, frame: 7, drum: 8, dome: 9, spire: 10, steps: 11, pool: 12, upper: 13, screens: 14, glass: 15, towerL: 16, towerR: 17, galleries: 18, towerDomes: 19, wingL: 20,
  wingR: 21, roofs: 22, lamps: 23, bands: 24, domeL: 25, domeR: 26, balconies: 27, kiosks: 28, crown: 29, pavL: 30, pavR: 31, pavDomes: 32, floor: 33, pots: 34, jets: 35, roses: 36, rooftop: 37, stars: 38, gilding: 39, lights: 40 };
export const STAGES = 40;

const WALL = { sand: ['#efdcb9', '#d9bd8e'], white: ['#f6f1e7', '#ded3c0'], honey: ['#efcf95', '#d3a562'], rose: ['#ecc6b2', '#cc9a84'], sage: ['#d5dcc3', '#acb894'], sky: ['#d0dfe7', '#a0b7c5'] };
const ROOF = { terracotta: ['#b95f3b', '#8f4226'], emerald: ['#2c7a58', '#1b5640'], azure: ['#2f70a6', '#1d4d7a'], slate: ['#5c6876', '#3f4955'], gold: ['#bd8d31', '#8c631c'] };
const DOOR = { walnut: ['#7a4c2c', '#4c2c17'], teal: ['#1f6f72', '#10474a'], green: ['#2f6a3d', '#1a4527'], blue: ['#2c4f8a', '#1a315a'], red: ['#8e2f2a', '#5c1a17'] };
export const GLASS = { amber: [255, 186, 96], emerald: [120, 228, 168], ruby: [255, 122, 112], sapphire: [130, 178, 255], violet: [196, 156, 255], pearl: [255, 238, 206] };
export const ROSES = { mixed: ['#e9648f', '#fbf0ee', '#c62f3b', '#f4c66a'], red: ['#c62f3b', '#a81f2c'], pink: ['#f08fb0', '#f7bdd0'], white: ['#fbf6ee', '#f3e4e0'], yellow: ['#f2cf5a', '#f8e49a'] };
export const MARBLE = '#f8f4ea', MARBLE2 = '#e8e0d0', GOLD = '#d8a63c', BLUE = '#1f4b8c', TEAL = '#1d8787', CREAM = '#f6edd8', NIGHT = '#16304f', WARM = [255, 176, 92];

// the metal pieces: which part brings them, where their foot is, their size, whether they stand before the walls
export const METAL = [
  { on: 'drum', at: P.dome, kind: 'dome', x: 0, y: -240, w: 112, h: 96, ribs: 28, z: PLAN.drum }, { on: 'drum', at: P.spire, kind: 'finial', x: 0, y: -334, w: 13, h: 52, z: PLAN.drum },
];
for (const d of [-1, 1]) {
  const L = d < 0, dome = (on, at, x, y, w, h, ribs, z, fy, fw, fh) => METAL.push({ on: on + d, at, kind: 'dome', x: d * x, y, w, h, ribs, z }, { on: on + d, at, kind: 'finial', x: d * x, y: fy, w: fw, h: fh, z });
  dome('foot', L ? P.domeL : P.domeR, 124, -175, 48, 43, 20, PLAN.foot, -217, 6.4, 22);
  dome('kio', P.kiosks, 52, -226, 23, 20, 14, PLAN.roofRoom, -245, 3.8, 13);
  dome('tow', P.towerDomes, PLAN.towerX, -204, 51, 38, 20, PLAN.tower, -241, 6.4, 21);
  dome('pav', P.pavDomes, 250, -88, 34, 29, 16, (PLAN.pav + PLAN.pavBack) / 2, -116, 5, 17);
}
// where the two mirror pools lie (one on each side of the steps): the near and the far edge, left and right
export const POOL = { y0: 9, y1: 22, x0: 54, x1: (st, d) => (st >= (d < 0 ? P.wingL : P.wingR) ? 226 : st >= (d < 0 ? P.towerL : P.towerR) ? 198 : 152) };
export const reach = (st, side) => { const L = side < 0; return st >= (L ? P.pavL : P.pavR) ? 266 : st >= (L ? P.wingL : P.wingR) ? 244 : st >= (L ? P.towerL : P.towerR) ? 210 : st >= P.halls ? 168 : 112; };
// how high it stands after each part, and where each part's own piece is (for the films): [x0, y0, x1, y1]
export const tall = st => (st >= P.spire ? 388 : st >= P.dome ? 340 : st >= P.drum ? 256 : st >= P.arch ? 208 : st >= P.terrace ? 30 : 16);
const AREA = { 1: [-120, -4, 120, 34], 2: [-120, -20, 120, 4], 3: [-72, -210, 72, 2], 4: [-22, -72, 22, -10], 5: [-42, -164, 42, -90], 6: [-168, -112, 168, 0], 7: [-160, -184, 160, -10], 8: [-62, -258, 62, -186], 9: [-64, -340, 64, -226], 10: [-14, -392, 14, -326], 11: [-58, -20, 58, 34], 12: [-232, 4, 232, 34],
  13: [-160, -172, 160, -84], 14: [-156, -150, 156, -94], 15: [-156, -240, 156, -78], 16: [-211, -184, -147, 2], 17: [147, -184, 211, 2], 18: [-203, -156, 203, -88], 19: [-213, -264, 213, -164], 20: [-244, -96, -190, 2], 21: [190, -96, 244, 2], 22: [-244, -104, 244, -64], 23: [-240, -170, 240, -20], 24: [-240, -186, 240, -60],
  25: [-140, -244, -76, -150], 26: [76, -244, 140, -150], 27: [-130, -140, 130, -88], 28: [-72, -262, 72, -192], 29: [-160, -216, 160, -146], 30: [-270, -96, -224, 2], 31: [224, -96, 270, 2], 32: [-270, -138, 270, -84], 33: [-270, -2, 270, 36], 34: [-240, -66, 240, 8], 35: [-230, -24, 230, 30], 36: [-200, -140, 200, 0], 37: [-244, -190, 244, -60], 38: [-62, -196, 62, -20], 39: [-209, -262, 209, -10], 40: [-268, -60, 268, 10] };
// (with room round it: what stands farther back is seen a little higher)
export const areaOf = n => { const a = AREA[n]; return a ? [a[0] - 12, a[1] - 26, a[2] + 12, a[3] + 4] : [BOX.x0, BOX.y0, BOX.x1, BOX.y1]; };

export const rect = (x0, y0, x1, y1) => c => c.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0));
const two = fn => { fn(-1); fn(1); };

// The mason's small pieces, in one choice of colours: for the palace and for the other buildings (solids.js). gilt: their fine lines are of gold.
export function mason(K, look, gilt) {
  const [W, W2] = WALL[look.wall] || WALL.sand, lampC = GLASS[look.lamp] || GLASS.amber, lampCss = `rgb(${lampC})`, { fill, rect: box, round, drum, ink, glow } = K;

  // ----- small pieces -----
  const wall = (x0, y0, x1, y1, z, seed, course) => { box(x0, y0, x1, y1, W, z); ink(c => stonework(c, Math.min(x0, x1), y0, Math.max(x0, x1), y1, course || 7, seed), rect(x0, y0, x1, y1)); };
  // a moulding: a lit upper edge, a hollow under it
  const band = (x0, x1, y, h, z, col) => { box(x0, y, x1, y + h, col || MARBLE, z); box(x0, y, x1, y + Math.max(0.7, h * 0.24), col || MARBLE, z + 1.6, [0, 0.75]); box(x0, y + h * 0.76, x1, y + h, col || MARBLE2, z - 1.2, [0, -0.6]); };
  const line = (x0, x1, y, h, z) => box(x0, y, x1, y + h, gilt ? GOLD : MARBLE, z);
  const column = (x, y0, y1, w, z, gold) => {                              // y0 its foot, y1 the top of its capital
    const r = w / 2, cap = Math.min(7, (y0 - y1) * 0.16);
    drum(x - r, y1 + cap, x + r, y0 - 2.4, MARBLE, z, r * 1.6); ink(c => { c.strokeStyle = 'rgba(120,120,140,.16)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(x - r * 0.4, y1 + cap); c.bezierCurveTo(x + r * 0.7, y1 + cap + 14, x - r * 0.8, y0 - 16, x + r * 0.3, y0 - 3); c.stroke(); });
    box(x - r * 1.7, y0 - 2.2, x + r * 1.7, y0, MARBLE2, z + 2); drum(x - r * 1.35, y0 - 3.6, x + r * 1.35, y0 - 2, MARBLE, z, r * 2);
    fill(c => { c.moveTo(x - r * 0.95, y1 + cap); c.quadraticCurveTo(x - r * 1.2, y1 + cap * 0.5, x - r * 2.1, y1 + cap * 0.24); c.lineTo(x + r * 2.1, y1 + cap * 0.24); c.quadraticCurveTo(x + r * 1.2, y1 + cap * 0.5, x + r * 0.95, y1 + cap); c.closePath(); }, gold || gilt ? '#e3bd6a' : CREAM, z + 2);
    ink(c => { c.strokeStyle = 'rgba(96,62,26,.5)'; c.lineWidth = 0.35; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(x + i * r * 0.5, y1 + cap); c.lineTo(x + i * r * 1.3, y1 + cap * 0.3); } c.stroke(); });
    box(x - r * 2.2, y1, x + r * 2.2, y1 + cap * 0.28, MARBLE, z + 3);
  };
  const rail = (x0, x1, y, h, z) => {                                      // a pierced marble rail; y its foot
    const n = Math.max(1, Math.round(Math.abs(x1 - x0) / 13)), d = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const a = x0 + d * i + 1, b = x0 + d * (i + 1) - 1; box(a, y - h + 1.2, b, y - 1, '#b9ab93', z - 3); for (let s = 0; s < 5; s++) { const m = a + (b - a) * (s + 0.5) / 5; drum(m - 0.85, y - h + 1.2, m + 0.85, y - 1, MARBLE, z, 1.4); } }
    box(x0, y - 1.4, x1, y, MARBLE2, z + 1); box(x0, y - h, x1, y - h + 1.6, MARBLE, z + 2.4, [0, 0.5]);
    for (let i = 0; i <= n; i++) { const m = x0 + d * i; box(m - 1.2, y - h - 1, m + 1.2, y, MARBLE, z + 2); }
  };
  const merlons = (x0, x1, y, h, w, z, col) => {                           // a crown of small leaves of stone along the top of a wall
    const n = Math.max(1, Math.round((x1 - x0) / w)), d = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const m = x0 + d * (i + 0.5), r = d * 0.43; fill(c => { c.moveTo(m - r, y); c.lineTo(m - r, y - h * 0.34); c.quadraticCurveTo(m - r * 1.1, y - h * 0.62, m - r * 0.5, y - h * 0.68); c.quadraticCurveTo(m - r * 0.34, y - h * 0.9, m, y - h); c.quadraticCurveTo(m + r * 0.34, y - h * 0.9, m + r * 0.5, y - h * 0.68); c.quadraticCurveTo(m + r * 1.1, y - h * 0.62, m + r, y - h * 0.34); c.lineTo(m + r, y); c.closePath(); }, col || MARBLE, z); if (h > 7) ink(c => { c.fillStyle = gilt ? 'rgba(200,146,40,.9)' : 'rgba(120,84,44,.3)'; c.beginPath(); c.ellipse(m, y - h * 0.46, r * 0.26, h * 0.13, 0, 0, 7); c.fill(); }); }
  };
  const corbels = (x0, x1, y, h, z, col) => {                              // a row of small niches under a cornice, as of honeycomb work
    const n = Math.max(2, Math.round((x1 - x0) / 4.6)), d = (x1 - x0) / n; box(x0, y, x1, y + h, col || W, z);
    for (let i = 0; i < n; i++) { const m = x0 + d * (i + 0.5); round(c => arch(c, m, d * 0.4, y + h, y + h * 0.5, y + h * 0.08, 'point'), W2, m - d * 0.4, m + d * 0.4, z - 1.4, 2.6, true); }
  };
  // The course that runs round the whole building where the side halls have their cornice: small niches, a moulding, and in it a band of tiles.
  // face: how far the wall it lies on stands out; every wall has it at the same height, so that it turns each corner without a break
  const belt = (x0, x1, face, tiles) => { const a = Math.min(x0, x1), b = Math.max(x0, x1); corbels(a, b, -84, 3.6, face + 1); band(a, b, -93, 9, face + 3); if (tiles) inlay(a, -90.8, b, -86.4, face + 3.8, 4.4); else line(a, b, -89, 0.8, face + 4); };
  const newel = (x, y, h, z) => { box(x - 2.5, y - h, x + 2.5, y, MARBLE, z); box(x - 3.2, y - h - 1.6, x + 3.2, y - h, MARBLE, z + 1.6, [0, 0.5]); box(x - 1.3, y - h + 2.6, x + 1.3, y - 2, MARBLE2, z - 0.8); };      // the post a rail ends in
  const inlay = (xa, y0, xb, y1, z, s, cols) => { const x0 = Math.min(xa, xb), x1 = Math.max(xa, xb); box(x0, y0, x1, y1, BLUE, z); ink(c => starTiles(c, x0, y0, x1, y1, s, cols || ['#f4ead2', BLUE, '#c9983a', TEAL])); };
  const hanging = (x, y, long, r, z, k) => {                               // a lamp of coloured glass on its chain; y where the chain begins
    ink(c => { c.strokeStyle = 'rgba(70,46,22,.85)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + long); c.stroke(); });
    const b = y + long; fill(c => { c.moveTo(x - r * 0.4, b); c.lineTo(x + r * 0.4, b); c.bezierCurveTo(x + r * 1.5, b + r * 1.1, x + r * 0.9, b + r * 2.3, x, b + r * 2.7); c.bezierCurveTo(x - r * 0.9, b + r * 2.3, x - r * 1.5, b + r * 1.1, x - r * 0.4, b); c.closePath(); }, lampCss, z);
    ink(c => { c.strokeStyle = '#8a5d1f'; c.lineWidth = r * 0.16; c.beginPath(); c.moveTo(x - r * 0.96, b + r * 1.2); c.lineTo(x + r * 0.96, b + r * 1.2); c.moveTo(x - r * 0.4, b + r * 0.1); c.quadraticCurveTo(x - r * 0.7, b + r * 1.4, x - r * 0.2, b + r * 2.5); c.moveTo(x + r * 0.4, b + r * 0.1); c.quadraticCurveTo(x + r * 0.7, b + r * 1.4, x + r * 0.2, b + r * 2.5); c.stroke(); c.fillStyle = '#a8742a'; c.beginPath(); c.moveTo(x - r * 0.6, b + r * 0.25); c.lineTo(x, b - r * 0.7); c.lineTo(x + r * 0.6, b + r * 0.25); c.fill(); });
    glow(c => { c.fillStyle = `rgba(${lampC[0]},${lampC[1]},${lampC[2]},.95)`; c.beginPath(); c.ellipse(x, b + r * 1.35, r * 0.8, r * 1.1, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,250,226,.9)'; c.beginPath(); c.arc(x, b + r * 1.4, r * 0.4, 0, 7); c.fill(); });
    K.lamp(x, b + r, z + 5, 34 + r * 12, lampC, k, r * 7);
  };
  // A window: dark glass by day, warm light behind it at night. style: 'plain', 'screen' (carved lattice), 'glass' (colours)
  const pane = (path, x, w, y0, y1, z, style, k) => {
    const g = K.A.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#24405c'); g.addColorStop(0.55, '#4d7590'); g.addColorStop(1, '#8fb0bc'); fill(path, g, z);
    glow(c => { const e = c.createLinearGradient(0, y0, 0, y1); e.addColorStop(0, 'rgba(255,158,70,.75)'); e.addColorStop(0.6, 'rgba(255,196,112,.95)'); e.addColorStop(1, 'rgba(255,214,140,1)'); c.globalAlpha = k || 1; c.fillStyle = e; c.fillRect(x - w, y0, w * 2, y1 - y0); }, path);
    if (style === 'glass') {
      const C = [[46, 112, 190], [196, 52, 58], [236, 176, 58], [36, 142, 112], [122, 74, 168]], petals = (c, al, up) => { const R = Math.min(w, y1 - y0); for (let j = 0, y = y1; y > y0 - R; y -= w * 0.66, j++) for (let i = -2; i <= 2; i++) { const q = C[((i * 2 + j * 3) % 5 + 5) % 5]; c.fillStyle = `rgba(${q.map(v => Math.min(255, v * up)) },${al})`; c.beginPath(); c.arc(x + (i + (j % 2) * 0.5) * w * 0.66, y, w * 0.3, 0, 7); c.fill(); } };
      ink(c => petals(c, 0.9, 1), path); K.glow(c => { c.globalCompositeOperation = 'multiply'; c.fillStyle = 'rgba(255,214,170,1)'; c.fillRect(x - w, y0, w * 2, y1 - y0); c.globalCompositeOperation = 'source-over'; petals(c, 0.9, 1.3); }, path);
    }
    if (style !== 'plain') {                                               // the bars, in the same pattern for the eye and for the light
      const bars = (c, col) => { c.strokeStyle = col; c.lineWidth = style === 'glass' ? 0.5 : 0.75; const s = style === 'glass' ? w * 0.66 : Math.max(2.6, w * 0.4); c.beginPath(); for (let d = -60; d < 60; d += s) { c.moveTo(x + d, y1); c.lineTo(x + d + (y1 - y0), y0); c.moveTo(x + d, y1); c.lineTo(x + d - (y1 - y0), y0); } if (style === 'screen') for (let y = y1; y > y0; y -= s) { c.moveTo(x - w, y); c.lineTo(x + w, y); } c.stroke(); };
      ink(c => bars(c, style === 'glass' ? 'rgba(30,24,22,.85)' : '#e9d9b8'), path); glow(c => bars(c, style === 'glass' ? 'rgba(20,10,6,1)' : 'rgba(84,46,18,1)'), path);
    } else { ink(c => { c.strokeStyle = '#d9c6a0'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.moveTo(x - w, (y0 + y1 * 2) / 3); c.lineTo(x + w, (y0 + y1 * 2) / 3); c.stroke(); }, path); glow(c => { c.fillStyle = 'rgba(70,36,14,1)'; c.fillRect(x - 0.4, y0, 0.8, y1 - y0); c.fillRect(x - w, (y0 + y1 * 2) / 3, w * 2, 0.8); }, path); }
  };
  // An arched opening with its moulding and a window set back in it
  const opening = (x, w, base, spring, apex, z, kind, style, k) => {
    fill(c => arch(c, x, w + 2, base, spring - 1, apex - 3, kind), MARBLE, z + 1.6); fill(c => arch(c, x, w, base, spring, apex, kind), W2, z - 5);
    const p = c => arch(c, x, w - 0.9, base, spring + 0.4, apex + 1.6, kind); pane(p, x, w, apex, base, z - 7, style, k);
  };
  const leaves = (x0, y0, x1, y1, n, z, seed, blooms) => {                 // a little greenery: leaves laid one over another
    for (let i = 0; i < n; i++) { const x = x0 + hash(seed + i * 1.7) * (x1 - x0), y = y0 + hash(seed + i * 3.1) * (y1 - y0), r = 1.5 + 1.5 * hash(seed + i * 5.3), v = hash(seed + i * 2.3), a = v * 6.3; fill(c => c.ellipse(x, y, r, r * 0.6, a, 0, 7), ['#2d6238', '#3f7d45', '#5a9a52', '#234f31'][v * 4 | 0], z + 3 * hash(seed + i * 7.7), [Math.cos(a) * 0.5, 0.35]); }
    if (blooms) for (let i = 0; i < n * 0.42; i++) { const x = x0 + hash(seed + i * 2.9 + 4) * (x1 - x0), y = y0 + hash(seed + i * 4.7 + 2) * (y1 - y0), r = 1 + 0.7 * hash(i * 3.3), col = blooms[i % blooms.length]; fill(c => c.arc(x, y, r, 0, 7), col, z + 4, [0, 0.3]); ink(c => { c.fillStyle = 'rgba(120,20,50,.28)'; c.beginPath(); c.arc(x + r * 0.2, y + r * 0.2, r * 0.45, 0, 7); c.fill(); }); }
  };

  return { W, W2, RF: ROOF[look.roof] || ROOF.terracotta, DR: DOOR[look.door] || DOOR.walnut, lampC, fill, box, round, drum, ink, glow, wall, band, line, column, rail, merlons, corbels, belt, newel, inlay, hanging, pane, opening, leaves };
}

// Builds everything up to part `st` in the kit, yielding now and then so that a frame is never held up.
export function* raise(K, st, look) {
  const [W, W2] = WALL[look.wall] || WALL.sand, RF = ROOF[look.roof] || ROOF.terracotta, DR = DOOR[look.door] || DOOR.walnut, lampC = GLASS[look.lamp] || GLASS.amber, lampCss = `rgb(${lampC})`;
  const has = n => st >= n, glowing = has(P.lamps) ? 1.25 : 0.95, gilt = has(P.gilding);
  const { fill, rect: box, round, drum, ink, glow } = K;

  const { wall, band, line, column, rail, merlons, corbels, belt, newel, inlay, hanging, pane, opening, leaves } = mason(K, look, gilt);
  const tiled = has(P.frame);                                              // the belt gets its tiles with the frame of tiles round the great arch
  // A side wall, from the front corner (x, z0) back to z1: plain stone with windows; it comes into view as one walks by.
  // rows: [foot, spring, point] of its windows; top: where the wall ends (y, how high its cornice is); n windows in a row; crown: 0 a rail, 1 low merlons, 2 high ones; belts: the courses that go on round the corner
  const endWall = (name, d, x, z0, z1, rows, [top, high], n, crown, belts, rise) => {
    const w = z0 - z1, X = d * x, up = top - high; K.on(name, [0, up - 16, w, -12], { a: d > 0 ? [X, z0] : [X, z1], b: d > 0 ? [X, z1] : [X, z0], turn: d * Math.PI / 2, shade: 0.9, fine: 1 });
    wall(0, top, w, -14, 20, 61 + x, 8); box(0, -22, w, -14, MARBLE2, 23); box(0, -17, w, -14, MARBLE, 25);
    rows.forEach(([base, sp, ap]) => { for (let i = 0; i < n; i++) { const m = w * (i + 0.5) / n; opening(m, Math.min(7, w / n * 0.27), base, sp, ap, 22, 'point', has(P.screens) ? 'screen' : 'plain', 0.9); } });
    for (const m of [1.6, w - 1.6]) box(m - 1.6, top, m + 1.6, -14, MARBLE, 22);
    if (belts) belt(0, w, 20, tiled); if (belts > 1) { corbels(0, w, -152, 4.4, 22); band(0, w, -158, 6.4, 27); line(0, w, -155.4, 0.8, 29); }
    if (has(P.bands) && high !== 9) inlay(0, top + 5, w, top + 10, 21, 4.6); corbels(0, w, top, 4, 22); band(0, w, up, high, 27); if (high === 9 && tiled) inlay(0, up + 2.2, w, up + 6.6, 27.8, 4.4);
    if (crown > 0) merlons(1, w - 1, up, crown > 1 ? 11 : 6, 7, 25); else if (!crown) { const r = rise || 11; rail(3, w - 3, up, r, 24); newel(2, up, r + 1.4, 26); newel(w - 2, up, r + 1.4, 26); }
  };
  // The inner face of an open hall's outer end: one sees it through the arches from the other side (else the lawn would show there).
  const inEnd = (name, d, x, z0, z1, top) => { const w = z0 - z1, X = d * x; K.on(name, [0, top, w, -12], { a: d > 0 ? [X, z1] : [X, z0], b: d > 0 ? [X, z0] : [X, z1], turn: -d * Math.PI / 2, shade: 0.62 }); wall(0, top, w, -14, 10, 23, 8); };

  // ----- 8: the round tower of windows that carries the great dome -----
  if (has(P.drum)) {
    K.on('drum', [-62, -251, 62, -186], { round: { x: 0, r: 55, z: PLAN.drum } });
    drum(-56, -206, 56, -188, W, 4, 18); ink(c => stonework(c, -56, -206, 56, -188, 6, 5), rect(-56, -206, 56, -188)); drum(-58, -209, 58, -205.5, MARBLE, 4, 20);
    drum(-51, -236, 51, -209, W, 4, 18);
    for (let i = -4; i <= 4; i++) { const a = i / 4.5 * 1.36, x = Math.sin(a) * 51, w = 4.6 * Math.cos(a) + 0.4, z = 4 + 18 * Math.cos(a); if (w < 1) continue; fill(c => arch(c, x, w + 1.1, -211, -224, -233.5, 'point'), MARBLE, z + 1, [Math.sin(a) * 0.9, 0]); pane(c => arch(c, x, w, -211, -223, -231.5, 'point'), x, w, -232, -211, z - 2, has(P.glass) ? 'glass' : 'screen', 0.95); }
    for (let i = -4; i < 5; i++) { const a = (i - 0.5) / 4.5 * 1.36, x = Math.sin(a) * 51.5; if (Math.abs(a) < 1.5) drum(x - 1.3, -235, x + 1.3, -209, MARBLE, 4 + 18 * Math.cos(a), 2); }
    if (has(P.bands)) { drum(-52, -213, 52, -209.5, BLUE, 5, 18); ink(c => starTiles(c, -52, -213, 52, -209.5, 3.5, ['#f4ead2', BLUE, '#c9983a'])); }
    drum(-54, -240.5, 54, -235, has(P.dome) && gilt ? GOLD : MARBLE, 4, 21); drum(-52, -237.5, 52, -235.6, TEAL, 5, 21);
    if (!has(P.dome)) merlons(-50, 50, -240, 8, 8, 18);
    yield;
  }
  // ----- 25, 26: the feet of the side domes -----
  two(d => { if (!has(d < 0 ? P.domeL : P.domeR)) return; const x = d * 124; K.on('foot' + d, [x - 28, -180, x + 28, -148], { round: { x, r: 23, z: PLAN.foot, n: 6 } }); drum(x - 24, -160, x + 24, -150, W, 6, 14); drum(x - 21.5, -174, x + 21.5, -160, W, 6, 13); for (let i = -2; i <= 2; i++) { const a = i / 2.5 * 1.25, m = x + Math.sin(a) * 21.5, w = 2.6 * Math.cos(a) + 0.3; pane(c => arch(c, m, w, -162, -168, -172, 'point'), m, w, -172, -162, 6 + 12 * Math.cos(a), has(P.glass) ? 'glass' : 'screen'); } drum(x - 23.5, -176, x + 23.5, -173, gilt ? GOLD : MARBLE, 6, 16); drum(x - 24.5, -161, x + 24.5, -158.8, MARBLE, 6, 16); });
  yield;

  // ----- 20, 21: the wings, and 30, 31: the garden pavilions at their ends -----
  const beyond = (list, top, z1, z2, z3) => { for (const [p, q] of list) { wall(p, top, q, -22, z1, 13, 8); box(p, -22, q, -14, MARBLE2, z2); box(p, -17, q, -14, MARBLE, z3); } };      // the plain stone before the first column of an arcade and after its last
  const bays = (x0, x1, n, base, spring, apex, top, z, back, kind, seed, o) => {       // an open arcade: the wall behind, its doors, the arches, the columns
    const a = Math.min(x0, x1), b = Math.max(x0, x1), d = (b - a) / n, far0 = Math.min(a, ...o.ends), far1 = Math.max(b, ...o.ends); o.front(); o.inner();
    const g = K.A.createLinearGradient(0, top, 0, base); g.addColorStop(0, W2); g.addColorStop(1, W); box(far0, top, far1, base, g, back); ink(c => stonework(c, far0, top, far1, base, 8, seed + 3, 0.7), rect(far0, top, far1, base));
    for (let i = 0; i < n; i++) { const m = a + d * (i + 0.5); opening(m, Math.min(6.4, d * 0.27), base, base + (apex - base) * 0.58, base + (apex - base) * 0.8, back, 'point', o.style, 0.9); if (has(P.bands)) { inlay(a + d * i + 1.5, base - 13, m - Math.min(6.4, d * 0.27) - 3, base, back + 0.6, 4.4, [TEAL, '#f1e6cd', '#c9983a', GOLD]); inlay(m + Math.min(6.4, d * 0.27) + 3, base - 13, a + d * (i + 1) - 1.5, base, back + 0.6, 4.4, [TEAL, '#f1e6cd', '#c9983a', GOLD]); } }
    for (let i = 0; i < n; i++) K.lamp(a + d * (i + 0.5), spring, back + 14, 34, has(P.lamps) ? lampC : WARM, has(P.lamps) ? 1.2 : 0.95);
    o.front();
    const holes = c => { c.rect(a, top, b - a, base - top); for (let i = 0; i < n; i++) arch(c, a + d * (i + 0.5), d * 0.5 - o.pier, base + 2, spring, apex, kind); };
    K.within(c => c.rect(a - 0.5, top - 1, b - a + 1, base - top + 1)); fill(holes, W, z, null, 'evenodd');
    ink(c => { c.save(); c.beginPath(); holes(c); c.clip('evenodd'); stonework(c, a, top, b, -14 - 8 * Math.floor((-14 - spring - 2) / 8), 8, seed, 0.8); c.restore(); });
    for (let i = 0; i < n; i++) {                                         // the stones of each arch, light and rosy in turn, and its edge
      const m = a + d * (i + 0.5), w = d * 0.5 - o.pier; ink(c => { c.save(); c.beginPath(); arch(c, m, w + 3.4, base, spring, apex - 3.6, kind === 'lobe' ? 'point' : kind); arch(c, m, w, base + 2, spring, apex, kind); c.clip('evenodd'); for (let j = 0; j < 15; j++) { const t0 = Math.PI * j / 15, t1 = Math.PI * (j + 1) / 15; c.fillStyle = j % 2 ? MARBLE : '#d9a98c'; c.beginPath(); c.moveTo(m, spring); c.lineTo(m - Math.cos(t0) * 40, spring - Math.sin(t0) * 40); c.lineTo(m - Math.cos(t1) * 40, spring - Math.sin(t1) * 40); c.fill(); } c.restore(); c.strokeStyle = 'rgba(110,74,36,.55)'; c.lineWidth = 0.45; c.beginPath(); c.rect(m - w - 8, apex - 12, w * 2 + 16, spring - apex + 11.6); c.clip(); c.beginPath(); arch(c, m, w + 3.4, spring, spring, apex - 3.6, kind === 'lobe' ? 'point' : kind); c.stroke(); });      // (its edge, without a line across its foot)
    }
    K.open(); K.within(c => c.rect(far0, top, far1 - far0, base - top)); box(a, -17, b, -14, MARBLE, z + 3);                          // the step all the walls stand on
    for (let i = 0; i <= n; i++) { const m = a + d * i; if (o.skip && o.skip(i)) continue; box(m - o.pier - 1, spring - 1, m + o.pier + 1, spring + 1.6, MARBLE, z + 1.6); box(m - o.pier - 1.4, -22, m + o.pier + 1.4, -14, MARBLE2, z + 1); box(m - o.pier - 1.4, -22.6, m + o.pier + 1.4, -20.8, MARBLE, z + 2.4, [0, 0.6]); if (o.twin) { column(m - o.pier * 0.62, -22, spring + 1.4, o.col, z - 2); column(m + o.pier * 0.62, -22, spring + 1.4, o.col, z - 2); } else column(m, -22, spring + 1.4, o.col * 1.25, z - 2); } K.open();
    for (let i = 0; i < n; i++) { const m = a + d * (i + 0.5); if (has(P.lamps)) hanging(m, apex + 1, 5, 1.9, z - 8, glowing * 1.15); else K.lamp(m, spring, z - 10, 34, WARM, 0.85); }
  };
  for (const d of [-1, 1]) {
    if (!has(d < 0 ? P.wingL : P.wingR)) continue;
    const a = d * PLAN.wingA, b = d * PLAN.wingCol, f = [Math.min(a, b) - 6, -94, Math.max(a, b) + 6, -12], out = d * PLAN.wingB, win = () => K.on('win' + d, f, { z: PLAN.wing, pad: d > 0 ? [40, 0, 0, 0] : [0, 0, 40, 0] });
    win();
    bays(a, b, 2, -14, -44, -62, -68, 22, 7, 'lobe', 31 + d, { front: win, inner: () => K.on('wgl' + d, [f[0], -72, f[2], -12], { z: PLAN.wingIn, veil: ['win' + d, PLAN.wing - PLAN.wingIn] }), ends: [d * (PLAN.wingA - 6), out], pier: 2.6, col: 2.6, style: has(P.screens) ? 'screen' : 'plain' });
    const p = Math.min(a, out), q = Math.max(a, out); beyond([[b, out]], -68, 22, 23, 25); band(p, q, -74, 6.5, 25); if (has(P.bands)) inlay(p, -72.4, q, -69, 25.6, 3.4);
    if (has(P.roofs)) {                                                   // a low roof of glazed tiles with round ridges
      const x0 = p - 3, x1 = q + 3; fill(c => { c.moveTo(x0, -74); c.lineTo(x0 + 5, -90); c.lineTo(x1 - 5, -90); c.lineTo(x1, -74); c.closePath(); }, RF[0], 24, [0, 0.55]);
      for (let x = x0 + 1.4; x < x1 - 1; x += 2.8) { const t = (x - (x0 + x1) / 2) / ((x1 - x0) / 2), top = x + (x < x0 + 5 ? (x0 + 5 - x) : x > x1 - 5 ? (x1 - 5 - x) : -t * 3); round(c => { c.moveTo(x - 0.9, -74); c.lineTo(top - 0.8, -89.6); c.lineTo(top + 0.8, -89.6); c.lineTo(x + 0.9, -74); c.closePath(); }, RF[0], x - 1.2, x + 1.2, 25, 1.6); }
      ink(c => { c.fillStyle = RF[1]; for (let y = -86; y < -74; y += 4) c.fillRect(x0, y, x1 - x0, 0.5); }, c => { c.moveTo(x0, -74); c.lineTo(x0 + 5, -90); c.lineTo(x1 - 5, -90); c.lineTo(x1, -74); }); box(x0 + 3.5, -91.4, x1 - 3.5, -89, RF[1], 27, [0, 0.4]); box(x0 - 1, -75.6, x1 + 1, -73.4, MARBLE, 28);
    } else { rail(Math.min(a, d * 236), Math.max(a, d * 236), -74, 9, 23); newel(d * 238.2, -74, 10.4, 25); } K.ghost(d * 157, -170, d * 203.6, 0, 44); if (has(d < 0 ? P.pavL : P.pavR)) K.ghost(d * 238.4, -80, d * 265, 0, 34); inEnd('wne' + d, d, PLAN.wingB, PLAN.wing, PLAN.wingIn, -70);
    if (!has(d < 0 ? P.pavL : P.pavR)) endWall('wen' + d, d, PLAN.wingB, PLAN.wing, PLAN.wingBack, [[-14, -42, -54]], [-67.6, 6.4], 2, has(P.roofs) ? -1 : 0, 0, 9);
    yield;
  }
  for (const d of [-1, 1]) {
    if (!has(d < 0 ? P.pavL : P.pavR)) continue;
    const x = d * 250, r = 15, f = [x - 22, -96, x + 22, -12], pav = () => K.on('pav' + d, f, { z: PLAN.pav }); pav();
    K.on('pvb' + d, [x - 18, -72, x + 18, -12], { z: PLAN.pavBack, veil: ['pav' + d, PLAN.pav - PLAN.pavBack] }); box(x - r, -70, x + r, -14, W2, 16); opening(x, 7, -14, -42, -54, 16, 'point', has(P.screens) ? 'screen' : 'plain', 1); K.lamp(x, -42, 34, 44, WARM, 1.2);
    for (const e of [-1, 1]) { const w = PLAN.pav - PLAN.pavBack, X = x + e * r, z0 = PLAN.pav, z1 = PLAN.pavBack; K.on('pvs' + d + e, [0, -80, w, -12], { a: e > 0 ? [X, z0] : [X, z1], b: e > 0 ? [X, z1] : [X, z0], turn: e * Math.PI / 2, shade: 0.9 }); fill(c => { c.rect(0, -70, w, 56); arch(c, w / 2, w / 2 - 4.6, -10, -44, -62, 'lobe'); }, W, 20, null, 'evenodd'); band(0, w, -75, 5.4, 24); if (has(P.bands)) inlay(0, -69.5, w, -65.5, 20.8, 4); column(w - 1.6, -14, -66, 3, 20); column(1.6, -14, -66, 3, 20); }
    pav();
    K.within(rect(x - r, -72, x + r, -13)); fill(c => { c.rect(x - r, -70, r * 2, 56); arch(c, x, 10.4, -10, -44, -62, 'lobe'); }, W, 34, null, 'evenodd'); ink(c => { c.save(); c.beginPath(); c.rect(x - r, -70, r * 2, 56); arch(c, x, 10.4, -10, -44, -62, 'lobe'); c.clip('evenodd'); stonework(c, x - r, -70, x + r, -14, 5.6, 71, 0.8); c.restore(); }); K.open();
    if (has(P.bands)) { inlay(x - r + 1, -69.5, x + r - 1, -65.5, 34.8, 4); }
    for (const e of [-1, 1]) column(x + e * (r - 1.4), -14, -66, 3, 34); band(x - r - 3, x + r + 3, -75, 5.4, 38); corbels(x - r, x + r, -70, 3.2, 35);
    if (has(P.pavDomes)) { drum(x - 15, -81, x + 15, -75, W, 22, 12); for (let i = -3; i <= 3; i++) { const m = x + i * 4; ink(c => { c.fillStyle = TEAL; c.beginPath(); c.arc(m, -78, 1.1, 0, 7); c.fill(); }); } drum(x - 16.5, -88.4, x + 16.5, -80.5, gilt ? GOLD : MARBLE, 22, 13); } else { merlons(x - r - 1, x + r + 1, -75, 8, 6.4, 37); fill(c => { c.moveTo(x - 9, -76); c.lineTo(x, -90); c.lineTo(x + 9, -76); c.closePath(); }, RF[0], 26, [0, 0.4]); }
    if (has(P.lamps)) hanging(x, -60, 6, 2.2, 28, 1.3); else K.lamp(x, -40, 30, 40, WARM, 1);
    yield;
  }

  // ----- 6: the side halls; 13: their upper rooms -----
  if (has(P.halls)) {
    for (const d of [-1, 1]) {
      const a = d * PLAN.hallIn, b = d * PLAN.hallCol, lo = Math.min(a, b), hi = Math.max(a, b), f = [lo - 5, -178, hi + 5, -12], hal = () => K.on('hal' + d, f, { z: PLAN.halls, pad: d > 0 ? [56, 0, 44, 0] : [44, 0, 56, 0] }), end = d * (PLAN.side - 3), out = d * PLAN.hallOut;      // (the wall goes on a little way under the corner of the great hall: no gap)
      const beside = () => { const S = PLAN; for (let i = 0; i < 4; i++) K.ghost(d * (S.side - (S.side - S.corner) * i / 4), -205, d * (S.side - (S.side - S.corner) * (i + 1) / 4), 0, 31 + 4 - S.cut * (i + 0.4) / 4); K.ghost(d * 34, -205, d * S.corner, 0, 31 - S.cut); if (has(d < 0 ? P.towerL : P.towerR)) { K.ghost(d * 156.6, -172, d * 160.5, 0, 31 + 9); K.ghost(d * 160.5, -172, d * 204, 0, 31 + 21); } };      // what stands on either side: the slanting corner of the great hall, later a tower
      hal();
      bays(a, b, 3, -14, -50, -77, -84, 31, 11, 'shoe', 11 + d, { front: hal, inner: () => K.on('gal' + d, [lo - 4, -88, hi + 4, -12], { z: PLAN.gallery, veil: ['hal' + d, PLAN.halls - PLAN.gallery] }), ends: [end, out], pier: 3.1, col: 2.5, twin: 1, style: has(P.screens) ? 'screen' : 'plain' });
      beyond([[end, a], [b, out]], -84, 31, 32, 34); belt(end, out, 31, tiled);
      yield;
      if (has(P.upper)) {
        box(end, -95, out, -92, W, 26); wall(end, -152, out, -94, 26, 17 + d, 8);
        for (let i = 0; i < 3; i++) {
          const m = lo + (hi - lo) * (i + 0.5) / 3, style = has(P.glass) ? 'glass' : has(P.screens) ? 'screen' : 'plain';
          box(m - 10.7, -146.4, m + 10.7, -97, MARBLE2, 27); box(m - 9.6, -145.2, m + 9.6, -97, has(P.bands) ? TEAL : W, 26.4); if (has(P.bands)) ink(c => starTiles(c, m - 9.6, -145.2, m + 9.6, -97, 4.8, [BLUE, TEAL, '#e6d2a0', GOLD]), rect(m - 9.6, -145.2, m + 9.6, -97));
          opening(m, 7.1, -97, -124, -141, 27.6, 'point', style, 1);
          if (has(P.screens)) { const p = rect(m - 7, -112, m + 7, -97); fill(p, '#8d5f37', 29); ink(c => starTiles(c, m - 7, -112, m + 7, -97, 4.6, ['#3f2716', '#a9744a', '#caa06a']), p); glow(c => { for (let u = 0; u < 3; u++) for (let v = 0; v < 3; v++) { c.fillStyle = 'rgba(255,178,90,.75)'; c.beginPath(); c.arc(m - 4.67 + u * 4.67, -109.5 + v * 5, 1.1, 0, 7); c.fill(); } }, p); band(m - 8, m + 8, -113.4, 2, 31, '#7a4c2c'); }
        }
        for (let i = 0; i <= 3; i++) { const m = lo + (hi - lo) * i / 3; box(m - 1.7, -150, m + 1.7, -94, MARBLE, 28); }
        { const p = Math.min(end, out), q = Math.max(end, out); corbels(p, q, -152, 4.4, 28); band(p, q, -158, 6.4, 33); line(p, q, -155.4, 0.8, 35); }
        if (has(P.crown)) merlons(lo + 1, hi - 1, -158, 10.5, 6.6, 31); else merlons(lo + 1, hi - 1, -158, 5, 6.6, 31);
        yield;
        if (has(P.balconies)) {
          const m = (lo + hi) / 2; for (const e of [-1, 0, 1]) fill(c => { c.moveTo(m + e * 10 - 1.6, -93); c.lineTo(m + e * 10 + 1.6, -93); c.lineTo(m + e * 10 + 1.6, -86); c.quadraticCurveTo(m + e * 10, -82, m + e * 10 - 1.6, -80); c.closePath(); }, MARBLE2, 40);
          band(m - 15, m + 15, -96.5, 4, 48); rail(m - 14.4, m + 14.4, -96.5, 11, 48); column(m - 13, -97, -131, 1.7, 46); column(m + 13, -97, -131, 1.7, 46);
          fill(c => { c.moveTo(m - 18, -130); c.lineTo(m - 13, -139); c.lineTo(m + 13, -139); c.lineTo(m + 18, -130); c.closePath(); }, RF[0], 48, [0, 0.55]); for (let x = -15; x <= 15; x += 3) round(c => { c.moveTo(m + x - 0.8, -130); c.lineTo(m + x * 0.8 - 0.7, -138.8); c.lineTo(m + x * 0.8 + 0.7, -138.8); c.lineTo(m + x + 0.8, -130); c.closePath(); }, RF[0], m + x - 1, m + x + 1, 49, 1.4);
          box(m - 18.6, -131, m + 18.6, -129.4, MARBLE, 51); if (has(P.lamps)) hanging(m, -129, 4, 1.7, 46, 0.9);
        }
      } else { rail(Math.min(d * 90.6, d * 156), Math.max(d * 90.6, d * 156), -93, 11, 32); newel(d * 88.4, -93, 12.4, 34); newel(d * 158.2, -93, 12.4, 34); }      // (the rail ends in a post at the great hall's corner)
      beside();
      endWall('out' + d, d, PLAN.hallOut, PLAN.halls, PLAN.hallBack, has(P.upper) ? [[-14, -50, -70], [-97, -124, -141]] : [[-14, -50, -70]], has(P.upper) ? [-152, 6.4] : [-84, 9], 2, has(P.crown) ? 2 : has(P.upper) ? 1 : 0, has(P.upper) ? 1 : 0); inEnd('inn' + d, d, PLAN.hallOut, PLAN.halls, PLAN.gallery, -84);
      yield;
    }
  }

  // ----- 16, 17: the corner towers; 18: their galleries; 19: the open rooms on top of them -----
  for (const d of [-1, 1]) {
    if (!has(d < 0 ? P.towerL : P.towerR)) continue;
    const x = d * PLAN.towerX, r = 25, z = 24, b = 24, stl = has(P.screens) ? 'screen' : 'plain'; K.on('tow' + d, [x - 33, -214, x + 33, -12], { round: { x, r: 27, z: PLAN.tower } });
    drum(x - r, -170, x + r, -14, W, z, b); ink(c => { stonework(c, x - r, -170, x + r, -14, 7.4, 41 + d); }, rect(x - r, -170, x + r, -14));
    drum(x - r - 3, -22, x + r + 3, -14, MARBLE2, z, b + 3); drum(x - r - 1.6, -25, x + r + 1.6, -21.6, MARBLE, z, b + 2);
    for (const [y0, sp, ap] of [[-28, -54, -67], [-101, -130, -145]]) for (const a of [-0.95, 0, 0.95]) { const m = x + Math.sin(a) * r * 0.94, w = 7.4 * Math.cos(a) + 0.2, zz = z + b * Math.cos(a); fill(c => arch(c, m, w + 1.9, y0, sp - 1, ap - 3.4, 'point'), MARBLE, zz + 0.8, [Math.sin(a) * 0.8, 0]); pane(c => arch(c, m, w, y0, sp, ap, 'point'), m, w, ap, y0, zz - 3, y0 < -90 && has(P.glass) ? 'glass' : stl, a ? 0.8 : 1); }
    drum(x - r - 1.4, -78, x + r + 1.4, -72, MARBLE, z, b + 2); if (has(P.bands)) { drum(x - r - 0.5, -90, x + r + 0.5, -79, BLUE, z, b + 1); ink(c => starTiles(c, x - r - 0.5, -90, x + r + 0.5, -79, 5.4, ['#f4ead2', BLUE, '#c9983a', TEAL])); } drum(x - r - 1.4, -93, x + r + 1.4, -89.6, MARBLE, z, b + 2);
    if (has(P.galleries)) {                                               // a room of carved wood that leans out over the garden, with a tiled roof of its own
      const w = 14.5, q = z + b + 8; for (const e of [-1, 0, 1]) fill(c => { c.moveTo(x + e * 10 - 1.8, -97); c.lineTo(x + e * 10 + 1.8, -97); c.lineTo(x + e * 10 + 1.8, -89); c.quadraticCurveTo(x + e * 10, -85, x + e * 10 - 1.8, -83); c.closePath(); }, MARBLE2, q - 8);
      band(x - w - 1.6, x + w + 1.6, -101, 4.4, q + 2); const p = rect(x - w, -139, x + w, -101); fill(p, '#80522f', q); ink(c => { starTiles(c, x - w, -113.5, x + w, -101, 5.8, ['#3f2716', '#a9744a', '#caa06a']); c.fillStyle = 'rgba(255,214,160,.16)'; c.fillRect(x - w, -139, 1.2, 38); }, p);
      for (const m of [-9.6, 0, 9.6]) { const pp = c => arch(c, x + m, 3.9, -115, -127, -133.5, 'point'); pane(pp, x + m, 3.9, -134, -115, q - 1.4, 'screen', 1); ink(c => { c.strokeStyle = '#c99a62'; c.lineWidth = 0.8; c.beginPath(); arch(c, x + m, 4.5, -115, -127, -134.4, 'point'); c.stroke(); }); }
      box(x - w - 0.6, -115.4, x + w + 0.6, -113.4, '#9a673c', q + 1.4); box(x - w - 0.6, -139.6, x + w + 0.6, -136, '#9a673c', q + 1.6); for (const m of [-w, -4.8, 4.8, w]) box(x + m - 0.8, -137, x + m + 0.8, -101, '#9a673c', q + 1);
      fill(c => { c.moveTo(x - w - 4.6, -138.4); c.lineTo(x - w + 3, -149); c.lineTo(x + w - 3, -149); c.lineTo(x + w + 4.6, -138.4); c.closePath(); }, RF[0], q + 4, [0, 0.55]); for (let m = -w - 2; m <= w + 2; m += 3.1) round(c => { c.moveTo(x + m - 0.9, -138.4); c.lineTo(x + m * 0.72 - 0.7, -148.8); c.lineTo(x + m * 0.72 + 0.7, -148.8); c.lineTo(x + m + 0.9, -138.4); c.closePath(); }, RF[0], x + m - 1, x + m + 1, q + 5, 1.5);
      box(x - w - 5, -139.4, x + w + 5, -137.8, gilt ? GOLD : MARBLE, q + 7); K.lamp(x, -118, q + 14, 30, WARM, 0.5);
    }
    drum(x - r - 0.8, -164, x + r + 0.8, -156, TEAL, z, b + 1); ink(c => starTiles(c, x - r - 0.8, -164, x + r + 0.8, -156, 5.2, ['#f4ead2', TEAL, '#c9983a', BLUE])); drum(x - r - 2, -167, x + r + 2, -163.6, MARBLE, z, b + 2.4); drum(x - r - 5, -172, x + r + 5, -166.6, MARBLE, z, b + 6);
    if (has(P.towerDomes)) {                                              // an open room under the dome, with wide eaves
      const q = 22; box(x - q + 1, -195, x + q - 1, -172, '#33455c', 14); glow(c => { const g = c.createLinearGradient(0, -196, 0, -172); g.addColorStop(0, 'rgba(255,150,64,.75)'); g.addColorStop(1, 'rgba(255,186,104,.4)'); c.fillStyle = g; c.fillRect(x - q, -196, q * 2, 25); });
      for (const a of [-0.5, 0, 0.5]) column(x + a * 22, -172, -190, 1.7, 16); for (const a of [-1, -0.42, 0.42, 1]) column(x + a * (q - 1.8), -172, -190, 2.6, z + 16 * Math.sqrt(1 - a * a * 0.9));
      const gap = [[-1, -0.42], [-0.42, 0.42], [0.42, 1]]; K.within(rect(x - q, -197, x + q, -182)); fill(c => { c.rect(x - q, -197, q * 2, 15); for (const [s, e] of gap) arch(c, x + (s + e) / 2 * (q - 1.8), (e - s) / 2 * (q - 1.8) - 1.6, -172, -187.6, -194.8, 'lobe'); }, MARBLE, z + 15, null, 'evenodd'); K.open();
      drum(x - q - 8.5, -199.4, x + q + 8.5, -196, MARBLE, z, 29); drum(x - q - 6, -201, x + q + 6, -199, gilt ? GOLD : MARBLE2, z, 27); drum(x - q - 1, -205, x + q + 1, -200.6, W, z, 22); rail(x - q, x + q, -172, 6, z + 22);
      K.lamp(x, -189, z - 2, 50, WARM, 1.3, 22);
    } else merlons(x - r - 3, x + r + 3, -172, 9, 6.6, z + b * 0.7);
    yield;
  }
  // ----- 3 to 5, 7: the great hall with its deep arch -----
  if (has(P.arch)) {
    const fr = -172, T = Math.PI / 2, hall = () => K.on('hall', [-69, -216, 69, -12], { z: 0 });
    const roundel = (x, y, r, z) => { const k = r / 7; fill(c => c.arc(x, y, r, 0, 7), MARBLE, z); fill(c => c.arc(x, y, r * 0.8, 0, 7), BLUE, z - 1); ink(c => { for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.fillStyle = i % 2 ? GOLD : '#f4ead2'; c.beginPath(); c.ellipse(x + Math.cos(a) * 2.8 * k, y + Math.sin(a) * 2.8 * k, 2.3 * k, 1.05 * k, a, 0, 7); c.fill(); } c.fillStyle = TEAL; c.beginPath(); c.arc(x, y, 1.3 * k, 0, 7); c.fill(); }); };
    // the side walls, and the cut corners with two niches, one above the other
    two(d => endWall('side' + d, d, PLAN.side, PLAN.cut, PLAN.back, [[-14, -52, -72], has(P.upper) ? [-97, -124, -141] : [-97, -136, -154]], [-184, 8], 3, has(P.crown) ? 2 : 1, has(P.upper) ? 2 : 1));
    yield;
    // They carry the lines of the side halls round to the front: the same step and base, the belt with its tiles, the points of the arches, and later the cornice of the upper rooms.
    for (const d of [-1, 1]) {
      const ax = PLAN.corner, bx = PLAN.side, z1 = PLAN.cut, w = Math.hypot(bx - ax, z1), seen = d > 0 ? w - 2.8 : 2.8, near = d > 0 ? 1.2 : w - 1.2, m = w / 2, up = has(P.upper);
      K.on('cham' + d, [0, -216, w, -12], { a: d > 0 ? [ax, 0] : [-bx, z1], b: d > 0 ? [bx, z1] : [-ax, 0], turn: d * Math.atan2(-z1, bx - ax), shade: 0.95, fine: 1, pad: !has(P.halls) ? null : d > 0 ? [0, 0, 26, 0] : [26, 0, 0, 0] });
      wall(0, -190, w, -14, 24, 81 + d, 8); box(0, -22, w, -14, MARBLE2, 27); box(0, -17, w, -14, MARBLE, 29);
      for (const [base, sp, ap] of [[-22, -52, -72], up ? [-97, -124, -139.6] : [-97, -145, -167]]) {
        const h = 11.6, high = Math.min(33, (base - sp) * 0.87), sill = base - high - (high < 33 ? 3.4 : 8); box(m - h - 2, ap - 8, m + h + 2, base, gilt ? GOLD : MARBLE, 26.6); box(m - h - 0.8, ap - 6.8, m + h + 0.8, base, has(P.frame) ? BLUE : W, 26); if (has(P.frame)) ink(c => starTiles(c, m - h - 0.8, ap - 6.8, m + h + 0.8, base, 6.4, ['#f6ecd4', BLUE, '#d0a041', TEAL]));
        fill(c => arch(c, m, 10.6, base, sp, ap, 'point'), MARBLE, 27.4); round(c => arch(c, m, 9, base, sp + 0.6, ap + 2.4, 'point'), W2, m - 9, m + 9, 25, 15, true);
        opening(m, 4.6, base, base - high * 0.73, base - high, 12, 'point', has(P.glass) && base < -50 ? 'glass' : has(P.screens) ? 'screen' : 'plain', 1); band(m - 8, m + 8, sill, 2.4, 14);
        ink(c => { c.strokeStyle = gilt ? '#c48f2c' : 'rgba(126,88,44,.45)'; c.lineWidth = 0.6; c.beginPath(); for (let i = -2; i <= 2; i++) { c.moveTo(m, ap + 3); c.quadraticCurveTo(m + i * 3.4, sp - 10, m + i * 3.9, sp + 4); } c.stroke(); }, c => arch(c, m, 9, base, sp + 0.6, ap + 2.4, 'point'));
        K.lamp(m, sp, 26, 34, WARM, has(P.lamps) ? 1.2 : 0.8);
      }
      if (up) roundel(m, -171, 6.4, 27);
      drum(seen - 2.8, -184, seen + 2.8, -22, MARBLE, 24, 5.4); box(near - 1.2, -184, near + 1.2, -22, MARBLE, 26);
      belt(0, w, 24, tiled && has(P.halls)); if (up) { corbels(0, w, -152, 4.4, 26); band(0, w, -158, 6.4, 31); line(0, w, -155.4, 0.8, 33); }
      corbels(0, w, -184, 5, 26); band(0, w, -192, 7.4, 32); line(0, w, -188.6, 0.9, 34); merlons(0, w, -192, has(P.crown) ? 13 : 7, 8.5, 29);
      if (has(P.halls)) for (let i = 0; i < 6; i++) { const p = 4 * i, q = p + 4; K.ghost(d > 0 ? w + p : -q, up ? -166 : -104, d > 0 ? w + q : -p, 0, 24 + (p + 2) * 0.76 + 2); }      // the side hall that begins here
    }
    yield;
    hall(); K.on('rec', [-64, -162, 64, -12], { z: PLAN.recess, veil: ['hall', -PLAN.recess] });
    // the recess: the wall at the back, its sides, the vault
    box(-64, -162, 64, -14, W2, 10); ink(c => { const g = c.createLinearGradient(0, -100, 0, -14); g.addColorStop(0, W2); g.addColorStop(1, W); c.fillStyle = g; c.fillRect(-64, -100, 128, 86); stonework(c, -64, -100, 64, -14, 6, 3, 0.8); });
    if (has(P.bands)) { for (const d of [-1, 1]) inlay(d * 19.5, -38, d * 31, -14, 11, 5.8, [BLUE, '#f1e6cd', '#c9983a', TEAL]); } else for (const d of [-1, 1]) box(d * 19.5, -36, d * 31, -17, MARBLE2, 11);
    // the doorway
    fill(c => arch(c, 0, 17.6, -14, -50, -69, 'point'), MARBLE, 13); fill(c => arch(c, 0, 15.6, -14, -50, -66.5, 'point'), has(P.frame) ? BLUE : W2, 12.4); if (has(P.frame)) ink(c => starTiles(c, -16, -67, 16, -14, 4.4, ['#f4ead2', TEAL, '#c9983a', GOLD]), c => arch(c, 0, 15.6, -14, -50, -66.5, 'point'));
    const dp = c => arch(c, 0, 12.4, -14, -48, -61.6, 'point'), dg = K.A.createLinearGradient(0, -62, 0, -14); dg.addColorStop(0, '#241a18'); dg.addColorStop(1, '#5b3d27'); fill(dp, dg, 7);
    if (has(P.doors)) { paintDoors(K, DR, dp); pane(c => { c.moveTo(-12.4, -47.4); c.lineTo(12.4, -47.4); arch(c, 0, 12.4, -47.4, -48, -61.6, 'point'); }, 0, 12.4, -62, -47.4, 9, has(P.glass) ? 'glass' : 'screen', 1); box(-13, -48.4, 13, -46.6, GOLD, 11); }
    else { ink(c => { const g = c.createRadialGradient(0, -24, 1, 0, -24, 30); g.addColorStop(0, '#b98a52'); g.addColorStop(1, 'rgba(60,36,20,0)'); c.fillStyle = g; c.fillRect(-13, -62, 26, 48); }, dp); glow(c => { const g = c.createLinearGradient(0, -62, 0, -14); g.addColorStop(0, 'rgba(200,104,40,.5)'); g.addColorStop(1, 'rgba(255,196,110,.95)'); c.fillStyle = g; c.fillRect(-13, -62, 26, 48); }, dp); }
    band(-64, 64, -76, 4.6, 13); K.lamp(0, -70, 40, 70, WARM, has(P.lamps) ? 1.5 : 1.1);
    for (const m of [-17, 0, 17]) opening(m, 5.2, -78, -87, -94.5, 11.4, 'point', has(P.glass) ? 'glass' : has(P.screens) ? 'screen' : 'plain', 1);
    // the vault: rows of small hanging niches, each row deeper in than the one before (before part 5: a plain shell with ribs)
    const V = f => c => arch(c, 0, 37 * f, -97, -98, -98 - 58 * f, 'point');
    two(d => { K.on('jam' + d, [0, -102, -PLAN.recess, -12], { a: d > 0 ? [36.4, PLAN.recess] : [-36.4, 0], b: d > 0 ? [36.4, 0] : [-36.4, PLAN.recess], turn: -d * T, shade: 0.72 }); wall(0, -102, -PLAN.recess, -14, 10, 91, 7); if (has(P.bands)) inlay(3, -44, -PLAN.recess - 3, -14, 11, 6, [BLUE, '#f1e6cd', '#c9983a', TEAL]); K.lamp(18, -60, 40, 60, WARM, 1); });
    K.on('vlt', [-46, -168, 46, -94], { z: PLAN.vault, veil: ['hall', 8] });
    fill(V(1.2), '#b99a66', 34); box(-46, -98, 46, -95.4, MARBLE, 15);
    if (has(P.vault)) {
      const tones = [CREAM, '#e9d7b4', '#f3e8cf', '#dcc596', '#f6efde', '#e6cf9f', '#f0dfb8'];
      for (let k = 0; k < 7; k++) {
        const f = 1.02 - k * 0.135, z = 39 - k * 4.3; fill(V(f), k % 2 ? '#c8ad7a' : '#b99a66', z - 2);
        const fm = f - 0.066, n = 13 - k * 1.6 | 0; for (let i = 0; i < n; i++) {
          const a = Math.PI * (i + 0.5) / n, x = -Math.cos(a) * 37 * fm, y = -98 - 56 * Math.pow(Math.sin(a), 1.05) * fm * (1 - 0.1 * Math.abs(Math.cos(a))), w = Math.min(5.4, Math.PI * 37 * fm / n * 0.5), h = 10.5 - k * 0.55;
          round(c => arch(c, x, w, y + h * 0.5, y, y - h * 0.5, 'point'), tones[(i + k * 2) % 7], x - w, x + w, z + 1.2, 3.4, true);
          ink(c => { c.strokeStyle = gilt ? '#c48f2c' : 'rgba(120,82,38,.6)'; c.lineWidth = gilt ? 0.75 : 0.5; c.beginPath(); arch(c, x, w, y + h * 0.5, y, y - h * 0.5, 'point'); c.stroke(); if (k % 2 === 0 && w > 2.4) { c.fillStyle = i % 2 ? BLUE : TEAL; c.beginPath(); c.arc(x, y + 0.6, w * 0.32, 0, 7); c.fill(); } });
        }
      }
      fill(V(0.1), GOLD, 12);
    } else { round(V(1.02), CREAM, -38, 38, 34, 20, true); ink(c => { c.strokeStyle = 'rgba(126,88,44,.4)'; c.lineWidth = 0.6; c.beginPath(); for (let i = -5; i <= 5; i++) { c.moveTo(0, -152); c.quadraticCurveTo(i * 5.4, -128, i * 7, -98); } c.stroke(); }, V(1.02)); }
    hall(); two(d => column(d * 33.5, -14, -97, 3.4, 36));
    yield;
    // the front, with the arch cut out of it
    const front = c => { c.rect(-64, -190, 128, 176); arch(c, 0, 36, -13, -98, -156, 'point'); };
    fill(front, W, 44, null, 'evenodd'); ink(c => { c.beginPath(); front(c); c.clip('evenodd'); stonework(c, -64, -190, 64, -14, 8, 1); });
    const U = c => { c.rect(-54, fr, 108, -14 - fr); c.rect(-46.5, fr + 8, 93, -22 - fr); }, inU = c => { c.rect(-45, fr + 9.4, 90, -14 - fr - 9.4); arch(c, 0, 39.6, -14, -98, -160, 'point'); };
    if (has(P.frame)) { fill(U, BLUE, 45.4, null, 'evenodd'); ink(c => { c.beginPath(); U(c); c.clip('evenodd'); starTiles(c, -54, fr, 54, fr + 8, 7.2, ['#f6ecd4', BLUE, '#d0a041', TEAL]); for (const x of [-54, 46.5]) starTiles(c, x, fr + 8, x + 7.5, -14, 7.2, ['#f6ecd4', BLUE, '#d0a041', TEAL]); }); }
    for (const [e, zz] of [[54.8, 46.4], [46.2, 46.4]]) { const q = e - 1.5, top = e > 50 ? fr - 0.8 : fr + 7.4; fill(c => { c.rect(-e, top, e * 2, -14 - top); c.rect(-q, top + 1.5, q * 2, -14 - top); }, gilt ? '#dfb452' : MARBLE, zz, null, 'evenodd'); }
    if (has(P.stars)) { fill(inU, NIGHT, 44.8, null, 'evenodd'); ink(c => { c.beginPath(); inU(c); c.clip('evenodd'); starTiles(c, -45, fr + 9.4, 45, -14, 10, [TEAL, '#1a3f78', '#e2bd66', '#f4ead2']); }); }
    two(d => roundel(d * 30, -150, 7, 47));
    // the edge of the arch: a light moulding, a twisted cord
    fill(c => { arch(c, 0, 39.6, -14, -98, -160, 'point'); arch(c, 0, 36, -13, -98, -156, 'point'); }, MARBLE, 48, null, 'evenodd'); ink(c => { c.strokeStyle = gilt ? '#c8922e' : 'rgba(140,100,56,.65)'; c.lineWidth = 1.1; c.setLineDash([1.7, 1.2]); c.beginPath(); arch(c, 0, 37.8, -10, -98, -158, 'point'); c.stroke(); c.setLineDash([]); });
    two(d => { drum(d * 60 - 3.9, -182, d * 60 + 3.9, -22, MARBLE, 43, 6); ink(c => { c.strokeStyle = 'rgba(120,96,66,.4)'; c.lineWidth = 0.5; c.beginPath(); for (let y = -182; y < -24; y += 5) { c.moveTo(d * 60 - 3.9, y + 5); c.lineTo(d * 60 + 3.9, y); } c.stroke(); }); box(d * 55, -22, d * 65.4, -14, MARBLE2, 50); box(d * 55, -17, d * 65.4, -14, MARBLE, 52); belt(d * 55.4, d * 65, 48, tiled && has(P.halls)); box(d * 55.4, -184, d * 65, -179, gilt ? GOLD : CREAM, 51); });
    corbels(-62, 62, -184, 5, 46); band(-67, 67, -192, 7.4, 52); line(-66, 66, -188.6, 0.9, 54.4);
    if (has(P.crown)) { merlons(-64, 64, -192, 13, 8.5, 49); if (!has(P.kiosks)) two(d => { drum(d * 64 - 2.6, -211, d * 64 + 2.6, -192, MARBLE, 49, 3); K.ball(d * 64, -213, 3, 3.6, gilt ? GOLD : MARBLE, 50); }); } else merlons(-64, 64, -192, 7, 8.5, 49);
    const hk = has(P.lamps); K.lamp(0, -100, 52, 60, lampC, hk ? 1.6 : 1.1); K.on('hng', [-34, -142, 34, -70], { z: PLAN.vault }); hanging(0, -140, 34, hk ? 5 : 3.6, 30, hk ? 2.7 : 2); if (hk) two(d => hanging(d * 19, -122, 26, 2.5, 34, 1.1));
    K.on('vlt'); K.lamp(0, -102, 44, 70, lampC, hk ? 1.5 : 1.2); K.on('rec'); K.lamp(0, -92, 44, 90, lampC, hk ? 1.9 : 1.3); hall();
    yield;
  }
  // ----- 28: two open kiosks on the roof of the great hall -----
  if (has(P.kiosks)) two(d => {
    const x = d * 52, r = 9; K.on('kio' + d, [x - 16, -230, x + 16, -190], { z: PLAN.roofRoom }); box(x - r - 1.6, -200, x + r + 1.6, -192, W, 50); band(x - r - 2.4, x + r + 2.4, -202, 2.6, 52); box(x - r + 1, -217, x + r - 1, -202, '#2a3546', 38); glow(c => { c.fillStyle = 'rgba(255,172,86,.7)'; c.fillRect(x - r, -217, r * 2, 15); });
    for (const a of [-1, -0.34, 0.34, 1]) column(x + a * (r - 0.9), -202, -215, 1.5, 48 + 4 * (1 - Math.abs(a))); K.within(rect(x - r, -219, x + r, -210)); fill(c => { c.rect(x - r, -219, r * 2, 9); for (const a of [-0.67, 0, 0.67]) arch(c, x + a * (r - 0.9), 2.1, -208, -213, -216.6, 'point'); }, MARBLE, 51, null, 'evenodd'); K.open();
    drum(x - r - 4, -221, x + r + 4, -218.4, MARBLE, 46, 9); drum(x - r - 1, -226.4, x + r + 1, -220.6, gilt ? GOLD : W, 46, 7); K.lamp(x, -212, 46, 30, WARM, 0.9, 12);
  });

  // ----- 37: gardens on the roofs -----
  if (has(P.rooftop)) {
    two(d => {
      const lo = Math.min(d * 90, d * 156), hi = Math.max(d * 90, d * 156); K.on('gdn' + d, [lo - 6, -190, hi + 6, -156], { z: PLAN.roofGarden }); for (let i = 0; i < 6; i++) { const x = lo + (hi - lo) * (i + 0.5) / 6; if (Math.abs(x - d * 124) < 20 && has(d < 0 ? P.domeL : P.domeR)) continue; const h = 15 + 8 * hash(i * 3 + d); round(c => { c.moveTo(x - 3.6, -160); c.quadraticCurveTo(x - 4, -160 - h * 0.5, x, -162 - h); c.quadraticCurveTo(x + 4, -160 - h * 0.5, x + 3.6, -160); c.closePath(); }, '#3b7443', x - 4, x + 4, 22, 5); ink(c => { for (let j = 0; j < 26; j++) { c.fillStyle = j % 2 ? 'rgba(24,62,36,.5)' : 'rgba(134,176,92,.45)'; const t = hash(j * 2.1 + i), y = -160 - t * h; c.beginPath(); c.ellipse(x + (hash(j * 3.7 + i) - 0.5) * 7 * (1 - t), y, 1.1, 0.6, 1.1, 0, 7); c.fill(); } }); }
      K.on('hal' + d); for (let i = 0; i < 5; i++) { const x = lo + 6 + (hi - lo - 12) * i / 4, long = 8 + 13 * hash(i * 5 + d); leaves(x - 3.4, -157, x + 3.4, -156 + long, 15 + long * 0.9 | 0, 34, i * 9 + d, i % 2 ? ['#d98ac4', '#f0b8dc'] : ['#fbf6ee', '#f3dc8e']); }
    });
    yield;
  }

  // ----- 2: the marble terrace; 11: its steps; 1 and 33: the paved court before it -----
  if (has(P.terrace)) {
    const l = -reach(st, -1), r = reach(st, 1);
    two(d => { const w = FRONT - PLAN.back, X = d < 0 ? l : r; K.on('ten' + d, [0, -18, w, 2], { a: d > 0 ? [X, FRONT] : [X, PLAN.back], b: d > 0 ? [X, PLAN.back] : [X, FRONT], turn: d * Math.PI / 2, shade: 0.9 }); box(0, -14, w, 0, MARBLE2, 20); ink(c => stonework(c, 0, -14, w, 0, 7, 5, 0.7)); box(0, -15.6, w, -12.4, MARBLE, 24); box(0, -2, w, 0.6, MARBLE, 24); });
    K.on('terr', [l - 3, -50, r + 3, 2], { z: FRONT });
    box(l, -14, r, 0, MARBLE2, 56); ink(c => { for (let x = l; x < r; x += 22) { const g = c.createLinearGradient(x, 0, x + 22, 0); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(160,140,110,.1)'); c.fillStyle = g; c.fillRect(x, -14, 22, 14); } }, rect(l, -14, r, 0));
    const n = Math.round((r - l) / 22); for (let i = 0; i < n; i++) { const a = l + (r - l) * i / n + 2, b = l + (r - l) * (i + 1) / n - 2; box(a, -10.4, b, -2.6, has(P.floor) ? TEAL : '#d9cdb8', 54.6); if (has(P.floor)) ink(c => starTiles(c, a, -10.4, b, -2.6, 7.4, [BLUE, '#eadfc6', '#c9983a', GOLD])); }
    box(l - 1.6, -15.6, r + 1.6, -12.4, MARBLE, 60); box(l - 1.6, -16.4, r + 1.6, -15.2, '#fffdf6', 59, [0, 0.9]); box(l - 2, -2, r + 2, 0.6, MARBLE, 60);
    if (!has(P.halls)) two(d => { const e = d < 0 ? l : r; drum(e - d * 8 - 5, -33, e - d * 8 + 5, -15, MARBLE, 54, 5); box(e - d * 8 - 6, -35, e - d * 8 + 6, -32.6, MARBLE, 60); leaves(e - d * 8 - 6, -46, e - d * 8 + 6, -34, 34, 58, 3 + d, ['#fbf6ee', '#f2cf5a']); rail(d < 0 ? l + 14 : 72, d < 0 ? -72 : r - 14, -15, 9, 52); });
    yield;
  }
  const cl = -reach(st, -1) - 2, cr = reach(st, 1) + 2, deep = 28;
  K.on('court', [cl - 7, -2, cr + 7, 34], { slide: { lean: 1 } });
  const court = c => { c.moveTo(cl, 0); c.lineTo(cr, 0); c.lineTo(cr + 5, deep); c.lineTo(cl - 5, deep); c.closePath(); };
  const cg = K.A.createLinearGradient(0, 0, 0, deep); cg.addColorStop(0, '#e2d5bb'); cg.addColorStop(1, '#f1e8d4'); fill(court, cg, 58, [0, 0.72]);
  ink(c => {
    const rows = [0, 3.2, 7, 11.6, 16.4, 21.6, deep]; for (let j = 0; j < 6; j++) for (let x = cl - 8; x < cr + 8; x += 13) { const v = hash(x * 0.7 + j * 9.3), f0 = 1 + rows[j] * 0.0008, f1 = 1 + rows[j + 1] * 0.0008, o = j % 2 ? 6.5 : 0; c.fillStyle = v < 0.5 ? `rgba(150,112,66,${(0.2 * (0.5 - v)).toFixed(3)})` : `rgba(255,253,244,${(0.5 * (v - 0.5)).toFixed(3)})`; c.beginPath(); c.moveTo((x + o) * f0, rows[j]); c.lineTo((x + o + 13) * f0, rows[j]); c.lineTo((x + o + 13) * f1, rows[j + 1]); c.lineTo((x + o) * f1, rows[j + 1]); c.fill(); c.strokeStyle = 'rgba(120,90,54,.26)'; c.lineWidth = 0.35; c.stroke(); }
    if (has(P.floor)) {                                                  // stars of coloured marble laid into the floor
      for (let x = cl + 14; x < cr - 8; x += 24) { if (has(P.pool) && Math.abs(x) > 46) continue; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.fillStyle = i % 2 ? '#9d4f3a' : TEAL; c.beginPath(); c.moveTo(x, 16); c.lineTo(x + Math.cos(a - 0.4) * 9, 16 + Math.sin(a - 0.4) * 3.6); c.lineTo(x + Math.cos(a) * 12, 16 + Math.sin(a) * 4.8); c.lineTo(x + Math.cos(a + 0.4) * 9, 16 + Math.sin(a + 0.4) * 3.6); c.fill(); } }
      c.strokeStyle = TEAL; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cl, 4.5); c.lineTo(cr, 4.5); c.moveTo(cl - 4, 25.8); c.lineTo(cr + 4, 25.8); c.stroke(); c.strokeStyle = '#b87a3a'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(cl, 6.2); c.lineTo(cr, 6.2); c.moveTo(cl - 4, 24.6); c.lineTo(cr + 4, 24.6); c.stroke();
    }
  }, court);
  box(cl - 5, deep - 1.4, cr + 5, deep + 1.4, MARBLE2, 60); box(cl - 5, deep - 1.6, cr + 5, deep - 0.6, MARBLE, 61, [0, 0.8]);
  if (has(P.pool)) {                                                     // the rims of the mirror pools; the water itself is alive (palace.js)
    two(d => { const e = POOL.x1(st, d), a = d * POOL.x0, b = d * e; fill(c => { c.moveTo(a - d * 3, POOL.y0 - 2.4); c.lineTo(b + d * 3, POOL.y0 - 2.4); c.lineTo(b + d * 5, POOL.y1 + 3); c.lineTo(a - d * 4, POOL.y1 + 3); c.closePath(); }, MARBLE, 62, [0, 0.6]); fill(c => { c.moveTo(a, POOL.y0); c.lineTo(b, POOL.y0); c.lineTo(b + d * 1.6, POOL.y1); c.lineTo(a - d * 1, POOL.y1); c.closePath(); }, '#2a6f86', 55, [0, 0.5]); box(a, POOL.y0, b, POOL.y0 + 1.8, '#173f55', 54); box(a - d * 4, POOL.y1 + 2, b + d * 5, POOL.y1 + 4, MARBLE2, 63); });
  }
  if (has(P.terrace)) {
    const grand = has(P.steps), n = grand ? 6 : 3, w0 = grand ? 40 : 18, w1 = grand ? 50 : 22, y1 = grand ? 8 : 3, rise = (y1 + 15) / n;
    K.on('step', [-54, -16, 54, 9], { slide: { steps: n, rise, y1 } });
    for (let i = 0; i < n; i++) { const t = i / n, y = -15 + (y1 + 15) * t, yy = -15 + (y1 + 15) * (t + 1 / n), w = w0 + (w1 - w0) * t; box(-w, y, w, yy, i % 2 ? '#efe8da' : MARBLE, 60 + i * 3.4); box(-w - 0.6, y, w + 0.6, y + (yy - y) * 0.42, '#fffdf7', 61.4 + i * 3.4, [0, 0.9]); }
    if (grand) two(d => { K.on('chk' + d, [d * 45 - 8, -38, d * 45 + 8, 10], { slide: { by: 6 } }); box(d * 41, -19, d * 48, 8, MARBLE, 74); box(d * 40, -21.4, d * 49.4, -18.6, MARBLE, 78); drum(d * 44.6 - 3.4, -27, d * 44.6 + 3.4, -21, MARBLE2, 72, 4); if (!has(P.lights)) K.ball(d * 44.6, -30.6, 4, 4, MARBLE, 74); box(d * 41, 4, d * 48, 8, MARBLE2, 77); });
    yield;
  }
  // ----- 36: roses climbing up the columns of the side halls and the towers -----
  if (has(P.roses)) { const bl = ROSES[look.rose] || ROSES.mixed; for (const d of [-1, 1]) { K.on('hal' + d); for (const [x, top, n] of [[89.6, -92, 60], [154.4, -128, 84]]) { const X = d * x; for (let k = 0; k < 3; k++) leaves(X - 4.4 + k, -15 + (top + 15) * (k + 1) / 3, X + 4.6 - k, -15 + (top + 15) * k / 3, n / 3 | 0, 48, x + k * 7 + d, bl); leaves(X - 9, top - 4, X + 9, top + 5, n * 0.4 | 0, 48, x + 50 + d, bl); } yield; } }
  // ----- 34: cypresses and orange trees in marble pots along the terrace -----
  if (has(P.pots)) {
    K.on('pots', [-270, -56, 270, 6], { slide: { by: 3 } });
    const spots = [58, 94, 138, 192].concat(has(P.wingL) ? [230] : []);
    two(d => spots.forEach((m, i) => {
      const x = d * m, foot = 2.4, z = 76; drum(x - 4.6, foot - 9, x + 4.6, foot, MARBLE, z - 5, 5); drum(x - 5.8, foot - 11, x + 5.8, foot - 8.6, MARBLE, z - 5, 7); drum(x - 5, foot - 1.6, x + 5, foot + 0.6, MARBLE2, z - 5, 6); ink(c => { c.fillStyle = BLUE; c.fillRect(x - 4.6, foot - 6.4, 9.2, 1); c.fillStyle = GOLD; c.fillRect(x - 4.6, foot - 5, 9.2, 0.6); });
      if (i % 2 === 0) { const h = 42; round(c => { c.moveTo(x - 4.4, foot - 11); c.bezierCurveTo(x - 7.4, foot - 22, x - 4.6, foot - 38, x, foot - 12 - h); c.bezierCurveTo(x + 4.6, foot - 38, x + 7.4, foot - 22, x + 4.4, foot - 11); c.closePath(); }, '#2f6b3e', x - 6.6, x + 6.6, z - 5, 8); ink(c => { for (let j = 0; j < 90; j++) { const t = hash(j * 1.9 + m), a = (hash(j * 3.3 + m) - 0.5) * 12 * (1 - t * 0.86), y = foot - 12 - t * (h - 3); c.strokeStyle = ['rgba(18,52,32,.6)', 'rgba(86,140,70,.55)', 'rgba(150,186,96,.4)'][j % 3]; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x + a, y); c.lineTo(x + a * 0.86, y - 3.2); c.stroke(); } }); }
      else { drum(x - 0.9, foot - 24, x + 0.9, foot - 11, '#7a5638', z - 3, 1); K.ball(x, foot - 31, 9, 8.6, '#33713f', z - 8); for (let j = 0; j < 54; j++) { const a = hash(j * 2.3 + m) * 6.28, r = Math.sqrt(hash(j * 4.1 + m)) * 8.6; ink(c => { c.fillStyle = ['rgba(20,58,34,.5)', 'rgba(98,150,76,.55)', 'rgba(160,194,104,.42)'][j % 3]; c.beginPath(); c.ellipse(x + Math.cos(a) * r, foot - 31 + Math.sin(a) * r * 0.95, 1.5, 0.8, a, 0, 7); c.fill(); }); } for (let j = 0; j < 7; j++) { const a = j * 2.4 + m, r = 3 + 4.4 * hash(j + m); K.ball(x + Math.cos(a) * r, foot - 31 + Math.sin(a) * r, 1.25, 1.25, '#ee8d2a', z + 2); } }
    })); yield;
  }
  // ----- 40: lanterns along the terrace, and light thrown up the walls -----
  if (has(P.lights)) {
    K.on('pots', [-270, -56, 270, 6], { slide: { by: 3 } });
    const post = (x, foot, h, z) => { drum(x - 0.8, foot - h, x + 0.8, foot, '#54432c', z, 1); box(x - 2.6, foot - 1.6, x + 2.6, foot, '#6b5536', z + 1); const y = foot - h; fill(c => { c.moveTo(x - 2.4, y); c.lineTo(x - 3.3, y - 7); c.lineTo(x + 3.3, y - 7); c.lineTo(x + 2.4, y); c.closePath(); }, lampCss, z + 2); ink(c => { c.strokeStyle = '#4a3a22'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 7); c.moveTo(x - 2.8, y - 3.5); c.lineTo(x + 2.8, y - 3.5); c.stroke(); }); fill(c => { c.moveTo(x - 4, y - 7); c.quadraticCurveTo(x - 1, y - 9, x, y - 12); c.quadraticCurveTo(x + 1, y - 9, x + 4, y - 7); c.closePath(); }, '#b98a34', z + 3); glow(c => { c.fillStyle = `rgba(${lampC[0]},${lampC[1]},${lampC[2]},1)`; c.beginPath(); c.moveTo(x - 2.2, y - 0.3); c.lineTo(x - 3, y - 6.7); c.lineTo(x - 0.3, y - 6.7); c.lineTo(x - 0.3, y - 0.3); c.moveTo(x + 0.3, y - 0.3); c.lineTo(x + 0.3, y - 6.7); c.lineTo(x + 3, y - 6.7); c.lineTo(x + 2.2, y - 0.3); c.fill(); }); K.lamp(x, y - 3, z - 2, 48, lampC, 1.05, 15); };
    two(d => { K.on('chk' + d); post(d * 44.6, -27, 4, 76); K.on('pots'); for (const x of [78, 118, 162, 212]) post(d * x, 1.5, 24, 80); if (has(P.pavL)) post(d * 264, 1.5, 24, 80); });
    const up = (name, list) => { if (K.walls.has(name)) { K.on(name); for (const [x, y, z, r, k] of list) K.lamp(x, y, z, r, [255, 182, 104], k); } };
    up('hall', [[-56, -15, 92, 160, 1.7], [56, -15, 92, 160, 1.7]]); up('drum', [[-30, -190, 56, 64, 1.3], [30, -190, 56, 64, 1.3]]);
    two(d => { up('hal' + d, [94, 122, 150].map(x => [d * x, -15, 92, 96, 1.2]).concat([[d * 124, -156, 46, 56, 1]])); up('gal' + d, [[d * 122, -15, 50, 70, 0.8]]); up('cham' + d, [[17, -15, 70, 130, 1.5]]); up('side' + d, [[30, -15, 60, 110, 0.9], [78, -15, 60, 110, 0.9]]); up('tow' + d, [[d * PLAN.towerX, -15, 96, 150, 1.25]]); up('win' + d, [[d * 216, -15, 80, 80, 0.9]]); up('pav' + d, [[d * 250, -15, 80, 84, 1]]); });    yield;
  }
}
// The two leaves of the great door, closed. (palace.js paints them opening.)
export function paintDoors(K, DR, dp) {
  K.within(c => c.rect(-12.4, -47.4, 24.8, 33.4)); K.fill(dp, DR[0], 9.4);
  K.ink(c => { leaf(c, DR, -12.4, 0); leaf(c, DR, 0, 12.4); }); K.rect(-0.4, -47.4, 0.4, -14, DR[1], 8.4); K.open();
}
export function leaf(c, DR, x0, x1) {
  const w = x1 - x0; c.fillStyle = DR[0]; c.fillRect(x0, -47.4, w, 33.4); const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, 'rgba(0,0,0,.28)'); g.addColorStop(0.2, 'rgba(255,220,170,.12)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.fillStyle = g; c.fillRect(x0, -47.4, w, 33.4);
  for (const [a, b] of [[-45.6, -37], [-35.6, -26], [-24.6, -16]]) { c.fillStyle = DR[1]; c.fillRect(x0 + w * 0.14, a, w * 0.72, b - a); c.save(); c.beginPath(); c.rect(x0 + w * 0.18, a + 0.5, w * 0.64, b - a - 1); c.clip(); starTiles(c, x0 + w * 0.18, a + 0.5, x1 - w * 0.18, b - 0.5, 4, [DR[0], DR[1], '#c9983a']); c.restore(); }
  c.fillStyle = '#dcb050'; for (const y of [-46.4, -36.3, -25.3, -15]) for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(x0 + w * (0.14 + 0.24 * i), y, 0.42, 0, 7); c.fill(); }
  const k = x0 < -1 ? x1 - 1.5 : x0 + 1.5; c.strokeStyle = '#e8c468'; c.lineWidth = 0.6; c.beginPath(); c.arc(k, -30, 1.1, 0, 7); c.stroke();
}
