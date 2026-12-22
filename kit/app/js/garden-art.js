// The garden a student grows on their own page: a walled garden with a small house, drawn as one svg.
//
// Everything is drawn here from plain shapes: no people, no animals, no writing. The same garden
// always gives the same picture (places come from the order of planting, never from chance).
// Colours are classes (k-... fills, l-... lines) that css/garden.css fills in from the theme.
// Trees are drawn once and repeated with <use>, so three hundred of them stay light on an old phone.
import { raw } from './ui.js';
import { starPts } from './geometry.js';

// ---------- what a student can earn ----------

// `at` = trees already planted before this kind can be chosen.
export const TREES = [
  { id: 'palm', name: 'Date palm', at: 0 },
  { id: 'olive', name: 'Olive tree', at: 0 },
  { id: 'fig', name: 'Fig tree', at: 3 },
  { id: 'pomegranate', name: 'Pomegranate', at: 8 },
  { id: 'cypress', name: 'Cypress', at: 15 },
  { id: 'orange', name: 'Orange tree', at: 25 },
  { id: 'vine', name: 'Grape vine', at: 40 },
  { id: 'almond', name: 'Almond blossom', at: 60 },
  //: six rare trees, so that a new kind still opens in the second year
  { id: 'lemon', name: 'Lemon tree', at: 80 },
  { id: 'cherry', name: 'Cherry blossom', at: 105 },
  { id: 'jacaranda', name: 'Jacaranda', at: 135 },
  { id: 'maple', name: 'Red maple', at: 175 },
  { id: 'mimosa', name: 'Golden mimosa', at: 225 },
  { id: 'magnolia', name: 'Magnolia', at: 285 },
];
// Trees that can not be chosen: they come only out of a surprise seed (garden/gifts.js).
export const SEED_TREES = [{ id: 'flame', name: 'Flame tree' }, { id: 'ginkgo', name: 'Golden ginkgo' }, { id: 'redbud', name: 'Pink redbud' }, { id: 'plum', name: 'Purple plum' }, { id: 'trumpet', name: 'Golden trumpet tree' }];
export const treeOf = id => TREES.find(t => t.id === id) || SEED_TREES.find(t => t.id === id) || null;

// The palace is begun in twelve stages; house: n means the first n are built.
export const HOUSE = ['The paved court', 'The marble terrace', 'The great arch', 'The carved doors', 'The honeycomb vault', 'The side halls',
  'The frame of tiles', 'The round tower of windows', 'The great dome', 'The spire', 'The grand steps', 'The mirror pools'];       // the first chapter of the palace (garden/palace-parts.js); the second is SECOND in garden/model.js

// `at` = everything earned so far (see total).
export const MILESTONES = [
  { id: 'stream', name: 'The stream', at: 5 },
  { id: 'lights', name: 'The path lights', at: 10 },
  { id: 'tiles', name: 'The star courtyard', at: 20 },
  { id: 'arches', name: 'The arched wall', at: 35 },
  { id: 'rosearch', name: 'The rose arch', at: 50 },
  { id: 'terrace', name: 'The upper terrace', at: 75 },
  { id: 'fountain', name: 'The great fountain', at: 100 },
  { id: 'canopy', name: 'The sky of lanterns', at: 150 },
];

const KNOWN = {};
TREES.concat(SEED_TREES).forEach(t => { KNOWN[t.id] = true; });
const whole = (v, most) => Math.max(0, Math.min(most, Math.floor(+v || 0)));
const list = v => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : []);

// A garden as it was saved, tidied: nothing but known trees and sensible numbers gets drawn.
function clean(g) {
  g = g && typeof g === 'object' ? g : {};
  return {
    trees: list(g.trees).slice(0, 400).map(t => (KNOWN[t] === true ? t : 'palm')),
    house: whole(g.house, 12), lanterns: whole(g.lanterns, 9999), fountains: whole(g.fountains, 9999), flowers: whole(g.flowers, 9999),
    roses: whole(g.roses, 9999), parts: whole(g.parts, 9999),          // parts: built after the house's first twelve (garden/model.js road)
  };
}

// Everything earned so far. Halaqah roses count too.
export function total(g) {
  const c = clean(g);
  return c.trees.length + c.house + c.lanterns + c.fountains + c.flowers + c.roses + c.parts;
}

// ---------- small helpers ----------

const DEG = Math.PI / 180;
const n1 = v => String(Math.round(v * 10) / 10);
const n3 = v => String(Math.round(v * 1000) / 1000);
// A number from 0 to 1 that is always the same for the same i and k (used instead of chance).
const hash = (i, k) => { let h = (Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const P = (cls, d, more) => `<path class="${cls}" d="${d}"${more ? ' ' + more : ''}/>`;
// Round shapes as one path: [x, y, r] or [x, y, rx, ry].
const blobs = items => items.map(([x, y, rx, ry]) => { ry = ry == null ? rx : ry; return `M${n1(x - rx)},${n1(y)}a${rx},${ry} 0 1,0 ${n1(rx * 2)},0a${rx},${ry} 0 1,0 ${n1(-rx * 2)},0z`; }).join('');
// Turns (a degrees), scales (k), mirrors and moves a path. Only for paths written as absolute "x,y" pairs.
const place = (d, a, k, tx, ty, mirror) => {
  const m = mirror ? -1 : 1, c = Math.cos(a * m * DEG) * k, s = Math.sin(a * m * DEG) * k;
  return d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => n1(x * m * c - y * s + tx) + ',' + n1(x * m * s + y * c + ty));
};

// The ground, seen from a gentle height. u runs left to right (0 is the middle), z runs away from you
// (0 at the bottom of the picture, 1 at the foot of the upper level, 1.38 at the far wall).
const S = z => 1 / (1 + z);                                   // how big things are at that depth
const Y = z => -45 + 355 * S(z) - (z > 1 ? 7 : 0);            // the upper level stands a little higher
const X = (u, z) => 200 + u * S(z);
const Q = pts => 'M' + pts.map(([u, z]) => n1(X(u, z)) + ',' + n1(Y(z))).join(' L') + 'Z';
const band = (u1, u2, z1, z2) => Q([[u1, z1], [u2, z1], [u2, z2], [u1, z2]]);
const both = (u1, u2, z1, z2) => band(u1, u2, z1, z2) + band(-u2, -u1, z1, z2);
const oct = (ru, zc, rz) => Q([[-ru * .55, zc + rz], [ru * .55, zc + rz], [ru, zc + rz * .45], [ru, zc - rz * .45], [ru * .55, zc - rz], [-ru * .55, zc - rz], [-ru, zc - rz * .45], [-ru, zc + rz * .45]]);

// ---------- where things go ----------

// Trees stand in rows that run away from you. The garden fills from the middle walk outwards,
// a few near, a few far, and every other place first (the way an orchard is set out), so that it
// looks cared for at every size; the places in between fill last.
const SLOTS = (() => {
  const rows = [.07, .136, .202, .268, .334, .4, .63, .69, .75, .81, .87, .93, 1.07, 1.16, 1.26, 1.36].map(z => {
    const s = S(z), least = z > 1 ? 80 / s : z > .8 ? 72 / s : 0, cols = [];   // the house and its forecourt are kept clear
    for (let u = 50; u * s <= 212; u += 26) if (u >= least) cols.push(u);
    return { z, cols };
  });
  const order = [3, 7, 1, 12, 5, 9, 14, 0, 8, 4, 13, 10, 2, 11, 6, 15], out = [];
  for (const pass of [1, 0]) for (let ring = 0; ring < 18; ring++) for (const r of order) {
    const u = rows[r].cols[ring];
    if (u != null && (r + ring) % 2 === pass) out.push({ u: -u, z: rows[r].z }, { u, z: rows[r].z });
  }
  return out.slice(0, 300);
})();

const pairs = (out, u, z) => { out.push({ u: -u, z }, { u, z }); };

const FLOWERS = (() => {
  const groups = [[], [], [], [], [], []];
  for (const u of [52, 74, 96, 118]) pairs(groups[0], u, 1.045);                                   // by the house steps
  for (const u of [44, 70, 96, 122, 148, 174]) pairs(groups[0], u, 1.015);
  for (const [u, z] of [[58, .9], [74, .86], [92, .9], [74, .945], [110, .87]]) pairs(groups[1], u, z);   // the forecourt beds
  for (let z = .04; z < .42; z += .044) pairs(groups[2], 40.5, z);                                 // along the middle walk
  for (let z = .64; z < .8; z += .04) pairs(groups[2], 40.5, z);
  for (let u = 66; u < 440; u += 34) { pairs(groups[3], u, .6); pairs(groups[4], u, .43); }           // along the cross walk
  for (let u = 196; u < 440; u += 30) pairs(groups[5], u, 1.025);                                  // along the edge of the upper level
  const out = [];
  for (let k = 0; k < 30; k += 2) for (const g of groups) if (g[k]) out.push(g[k], g[k + 1]);
  return out;
})();

const LAMPS = (() => {
  const out = [];
  for (const z of [.235, .72, .103, .367, .66, .169, .78, .301]) pairs(out, 36.5, z);
  for (const u of [84, 150, 216, 282, 348]) pairs(out, u, .592);
  for (const u of [58, 124, 190, 256, 322, 388]) pairs(out, u, 1.012);
  return out;
})();

const FOUNTS = [[0, .235], [0, .72], [-92, .515], [92, .515], [0, .103], [0, .367], [-170, .515], [170, .515], [0, .66], [0, .169], [0, .301], [0, .78], [-250, .515], [250, .515]].map(([u, z]) => ({ u, z }));
const PATH_LIGHTS = [.037, .103, .169, .235, .301, .367, .66, .72, .78, .84];

// ---------- the trees ----------
// Each kind stands on the point 0,0 and grows upwards (minus y). `true` draws every detail;
// `false` is the plainer drawing used far away and in the small picture.

const shadow = (rx, cx) => `<ellipse class="k-shadow" cx="${cx == null ? 2 : cx}" cy=".8" rx="${rx}" ry="${n1(rx * .24)}"/>`;

const FROND = 'M0,0 C5,-8 15,-9 23,3 L19.5,-0.5 L18,2.6 L14.5,-2.2 L13,1.2 L9.5,-3.4 L8.2,0 L4.8,-3.4 L4,-0.6Z';
const FROND_PLAIN = 'M0,0 C5,-8 15,-9 23,3 C15,-3 7,-2.5 0,0Z';
const fronds = (f, angles, k) => angles.map(a => place(f, a, k, 1.5, -46) + place(f, a, k, 1.5, -46, true)).join('');
const palm = full => {
  const f = full ? FROND : FROND_PLAIN;
  return shadow(11)
    + P('k-wood', 'M-3.2,0 C-2.6,-14 -1.6,-30 0.2,-45 L2.8,-45 C3,-30 2.8,-14 3.4,0Z')
    + (full ? P('l-lo', 'M-2.5,-7 L2.9,-7 M-2.2,-14 L2.8,-14 M-1.8,-21 L2.8,-21 M-1.3,-28 L2.8,-28 M-0.8,-35 L2.8,-35 M-0.2,-41 L2.8,-41', 'stroke-width=".8"') : '')
    + P('k-warmd', fronds(f, [-70, 36], 1) + place(f, -100, .82, 1.5, -46))
    + (full ? P('k-fruit', blobs([[-0.8, -42.5, 1.4], [0.6, -40.6, 1.4], [3.4, -42.4, 1.4], [4.4, -40.4, 1.4], [2, -39.2, 1.4]])) : '')
    + P('k-warm', fronds(f, [-36, 2], 1.02))
    + (full ? P('k-wood', blobs([[1.5, -46.2, 2.3]])) : '');
};

const olive = full => shadow(15)
  + P('k-wood2', full ? 'M-4.5,0 C-3,-5 -4.5,-9 -2,-13 C-4,-17 -8,-19 -10,-23 L-7.5,-24 C-6,-20 -2.5,-19 -0.5,-16.5 C0,-20 2.5,-22 5.5,-25 L8,-23.5 C5,-20 3.5,-17 3,-13 C4,-8 3.5,-4 5,0Z' : 'M-3.5,0 L-1.5,-14 L-8,-22 L-6,-23 L0,-17 L6,-24 L8,-22.5 L2.5,-13 L4,0Z')
  + P('k-olive', blobs(full ? [[-10, -27, 11, 8], [6, -29, 12, 9], [-1, -34, 10, 7.5], [14, -24, 8, 6], [-16, -22, 7, 5.5]] : [[-9, -27, 12, 8.5], [7, -29, 12.5, 9], [-1, -33.5, 10, 7.5]]))
  + (full ? P('k-lo', blobs([[8, -24.5, 9, 4], [-9, -22.5, 8, 3.5]])) : '')
  + P('k-hi', blobs(full ? [[-11, -30, 6, 3.6], [4, -33, 7, 4], [-2, -37, 5, 2.6]] : [[-3, -33, 9, 4]]))
  + (full ? P('k-grape', blobs([[-13, -24, .9], [-5, -27, .9], [3, -25, .9], [10, -27, .9], [15, -22, .9], [-1, -31, .9]])) : '');

// a fig leaf: five rounded lobes
const FIG_LEAF = 'M0,6.5 C-1.5,4 -5,5.5 -7.5,3 C-9.5,1 -7,-1.5 -5,-1 C-8,-2.5 -8,-6.5 -5,-7 C-3,-7.3 -2.5,-5 -2,-3.5 C-2.8,-7 -1.5,-10 0,-10 C1.5,-10 2.8,-7 2,-3.5 C2.5,-5 3,-7.3 5,-7 C8,-6.5 8,-2.5 5,-1 C7,-1.5 9.5,1 7.5,3 C5,5.5 1.5,4 0,6.5Z';
const fig = full => shadow(16)
  + P('k-wood2', 'M-1.5,0 L-9,-15 L-7.2,-15.8 L-0.3,-3.5 L0.6,-17 L2.4,-17 L2,-3.5 L8.2,-13.5 L9.8,-12.6 L2,0Z')
  + P('k-leafd', blobs([[0, -21, 19, 10.5], [-13, -16, 9, 7], [13, -16, 9, 7], [0, -28, 11, 6]]))
  + (full
    ? P('k-warmd', place(FIG_LEAF, -40, .92, -14.5, -19) + place(FIG_LEAF, -12, 1, -5.5, -27) + place(FIG_LEAF, 14, 1, 7, -27.5) + place(FIG_LEAF, 40, .92, 15, -19))
      + P('k-warm', place(FIG_LEAF, 0, 1.08, 0, -17.5) + place(FIG_LEAF, -64, .82, -16.5, -11.5) + place(FIG_LEAF, 64, .82, 16.5, -11.5))
      + P('l-lo', 'M0,-11.5 L0,-25 M-3.4,-18.4 L0,-15 L3.4,-18.4', 'stroke-width=".5"')
      + P('k-grape', blobs([[-7.5, -13, 1.5, 1.9], [7, -12, 1.5, 1.9], [11.5, -23.5, 1.4, 1.8], [-10.5, -25, 1.4, 1.8]]))
    : P('k-warm', blobs([[-8, -24, 7, 5], [7, -25, 7, 5], [0, -16.5, 8, 5]])));

const POM = [[-8, -20, 2.2], [-1.5, -26, 2.2], [6, -23, 2.2], [10, -16, 2.2], [1, -16, 2.2], [-6, -12.5, 2]];
const pomegranate = full => shadow(11)
  + P('k-wood', 'M-1.2,0 L-6,-14 L-4.6,-14.6 L0,-3 L0.8,-15 L2.2,-15 L1.8,-3 L6.5,-13 L7.8,-12.2 L1.6,0Z')
  + P('k-leaf', blobs(full ? [[0, -21, 14, 10.5], [-8.5, -17, 8, 7], [8.5, -17, 8, 7], [0, -28.5, 8.5, 5.5]] : [[0, -21, 14, 10.5], [0, -28.5, 8.5, 5.5]]))
  + (full ? P('k-lo', blobs([[5, -15.5, 8, 4]])) + P('k-hi', blobs([[-4, -26, 7, 4.5], [-9, -19, 4, 3]])) : '')
  + P('k-red', blobs(POM) + (full ? POM.map(([x, y]) => `M${n1(x - .9)},${n1(y - 1.9)} L${n1(x - 1.2)},${n1(y - 3.5)} L${x},${n1(y - 2.7)} L${n1(x + 1.2)},${n1(y - 3.5)} L${n1(x + .9)},${n1(y - 1.9)}Z`).join('') : ''))
  + (full ? P('k-hi2', blobs(POM.map(([x, y]) => [x - .7, y - .7, .55]))) : '');

const cypress = full => shadow(7, 1.5)
  + P('k-wood', 'M-1.3,0 L-1.3,-6 L1.3,-6 L1.3,0Z')
  + P('k-leafd', 'M0,-64 C4.5,-54 7.5,-34 7,-16 C6.8,-8 4.5,-4.5 0,-4.5 C-4.5,-4.5 -6.8,-8 -7,-16 C-7.5,-34 -4.5,-54 0,-64Z')
  + P('k-hi', 'M-0.6,-60 C-4,-50 -6,-34 -5.6,-17 C-5.4,-11 -4,-7.5 -1.6,-7 C-3.4,-12 -3.6,-30 -0.6,-60Z')
  + (full ? P('l-lo', 'M-3,-18 L1,-24 M-4,-30 L1.5,-37 M-2.5,-42 L1.5,-47 M1,-13 L4,-18 M1.5,-27 L4.5,-32 M0.5,-50 L2.5,-53', 'stroke-width=".8" stroke-linecap="round"') : '');

const ORANGES = [[-7, -24, 2.1], [-1, -19.5, 2.1], [6, -22, 2.1], [9.5, -29, 2.1], [2, -29.5, 2.1], [-5.5, -34, 2.1], [4.5, -37, 2.1], [-10.5, -30, 1.9]];
const orange = full => shadow(12)
  + P('k-wood', 'M-1.9,0 L-1.3,-17 L1.3,-17 L1.9,0Z')
  + P('k-leaf2', blobs([[0, -27, 14.5]]))
  + P('k-hi', blobs([[-4.5, -31.5, 7.5, 5.5]]))
  + (full ? P('k-lo', 'M-12,-20 C-6,-13 6,-13 12.5,-21 C8,-11 -8,-11 -12,-20Z') : '')
  + P('k-fruit', blobs(full ? ORANGES : ORANGES.slice(0, 6)))
  + (full ? P('k-hi2', blobs(ORANGES.map(([x, y]) => [x - .6, y - .7, .55]))) + P('k-white', blobs([[-2, -25, .8], [7, -33, .8], [-8, -18.5, .8], [3, -24.5, .8]])) : '');

const bunch = (x, y) => [[x - 1.7, y, 1.05], [x, y, 1.05], [x + 1.7, y, 1.05], [x - .85, y + 1.6, 1.05], [x + .85, y + 1.6, 1.05], [x, y + 3.2, 1.05]];
const vine = full => shadow(19, 0)
  + (full ? P('l-wood', 'M-14.6,-29 L-4,0 M-7,-29 L3.6,0 M0.6,-29 L11.2,0 M8.2,-29 L14.6,-11.5 M14.6,-29 L4,0 M7,-29 L-3.6,0 M-0.6,-29 L-11.2,0 M-8.2,-29 L-14.6,-11.5', 'stroke-width=".6" opacity=".5"') : '')
  + P('k-woodl', 'M-17,0 L-17,-29.6 L-21,-29.6 L-21,-32 L21,-32 L21,-29.6 L17,-29.6 L17,0 L14.6,0 L14.6,-29.6 L-14.6,-29.6 L-14.6,0Z')
  + (full ? P('k-wood', [-16, -8, 0, 8, 16].map(x => `M${n1(x - .9)},-32 L${n1(x - .9)},-34.4 L${n1(x + .9)},-34.4 L${n1(x + .9)},-32Z`).join(''))
    + P('l-wood', 'M-15.5,0 C-12,-8 -19,-14 -15,-22 C-13,-27 -8,-30.5 -2,-31 C4,-31.5 10,-30 15.5,-31', 'stroke-width="1.3" stroke-linecap="round"') : '')
  + P('k-warm', blobs(full ? [[-17, -33, 6.5, 4.5], [-8, -35, 7, 4.6], [0.5, -34, 6.5, 4.4], [9, -35.5, 7, 4.6], [17.5, -33, 6.5, 4.5], [-20, -27, 3.8, 5], [20, -26.5, 3.8, 5.4], [-11, -29.5, 3.4, 2.6], [12, -29, 3.4, 2.6]]
    : [[-14, -33.5, 9, 5], [0, -35, 10, 5], [14, -33.5, 9, 5], [-20, -27, 3.8, 5], [20, -26.5, 3.8, 5.4]]))
  + (full ? P('k-hi', blobs([[-9, -36.5, 4, 2.2], [8, -37, 4, 2.2], [-17.5, -34.5, 3.2, 1.8], [17, -34.5, 3.2, 1.8]])) : '')
  + P('k-grape', blobs(full ? [...bunch(-7, -27), ...bunch(3, -27.5), ...bunch(11, -26)] : [[-7, -26, 1.9, 2.6], [3, -26.5, 1.9, 2.6], [11, -25, 1.9, 2.6]]))
  + (full ? P('k-hi2', blobs([[-7.5, -26.8, .45], [2.5, -27.3, .45], [10.5, -25.8, .45]])) : '');

const almond = full => shadow(14)
  + (full ? P('k-bloom', blobs([[-8, 1, .8], [-4, 2.4, .8], [5, 1.8, .8], [9, .6, .8], [1, 3, .8]])) : '')
  + P('k-wood2', 'M-2,0 C-1.5,-6 -2.5,-10 -1.5,-14 C-5,-18 -10,-22 -13,-28 L-11.6,-28.8 C-8.5,-23.5 -4.5,-20.5 -1,-17.5 C-0.8,-22 -1.2,-28 0.5,-34 L2,-33.6 C1,-28 1.6,-22 1.8,-17 C5,-20 9,-23 12,-29.5 L13.4,-28.6 C10.5,-22 6,-17.5 2.6,-13.5 C2.4,-9 2,-5 2.6,0Z')
  + P('k-bloom2', blobs(full ? [[-13, -29, 6], [-7, -24, 5], [0.5, -35, 6.5], [5, -27, 5], [12.5, -30, 6], [-4, -32, 4.5], [8, -36, 4.5], [-16, -22, 3.5], [16, -23, 3.5]] : [[-12, -28, 7], [0.5, -34, 7.5], [12, -29, 7], [-4, -25, 5], [6, -26, 5]]))
  + P('k-bloom', blobs(full ? [[-12, -31, 4], [-5, -27, 3], [1.5, -37.5, 4.2], [11, -32.5, 4], [6, -30, 3], [-1, -29.5, 2.6], [14, -26, 2.2], [-15, -25, 2.4]] : [[-12, -30.5, 4.2], [1.5, -37, 4.5], [11, -32, 4.2], [-3, -27, 3]]))
  + (full ? P('k-white', blobs([[-14, -33, 1], [-9, -27, .9], [-2, -38, 1], [4, -34, .9], [9, -37, .9], [13, -28, 1], [3, -26, .9], [-6, -31, .9]])) : '');

// [every detail, plain, half the width, the height]
const KINDS = {
  palm: [palm(true), palm(false), 27, 69], olive: [olive(true), olive(false), 24, 43], fig: [fig(true), fig(false), 24, 36],
  pomegranate: [pomegranate(true), pomegranate(false), 15, 35], cypress: [cypress(true), cypress(false), 8, 65],
  orange: [orange(true), orange(false), 15, 43], vine: [vine(true), vine(false), 24, 41], almond: [almond(true), almond(false), 20, 42],
};

// the rare trees: the almond's crown (or the orange's) in their own colours; css/garden.css reads the two names
const dyed = (art, a, b) => `<g style="--g-bloom:${a};--g-bloom2:${b}">${art}</g>`;
for (const [id, a, b] of [['cherry', '#ffc4da', '#f08ab0'], ['jacaranda', '#b9a2f2', '#7f62d2'], ['maple', '#f07a3c', '#b8302a'], ['mimosa', '#ffe66a', '#e9b220'], ['magnolia', '#fff4f7', '#eeb0c9'], ['flame', '#ff8a3c', '#d8391f'], ['ginkgo', '#ffe27a', '#dcae28'], ['redbud', '#ff9ad0', '#d84a98'], ['plum', '#b56a86', '#6e2f52'], ['trumpet', '#ffe256', '#eba914']]) KINDS[id] = [dyed(almond(true), a, b), dyed(almond(false), a, b), 20, 42];
KINDS.lemon = [true, false].map(v => `<g style="--g-fruit:#f8d83c">${orange(v)}</g>`).concat(15, 43);

// ---------- small things that are repeated ----------

const PARTS = {
  // a bed that is ready for the next tree
  mark: '<ellipse class="k-soil" cx="0" cy="0" rx="7" ry="2.5"/><ellipse class="k-hi" cx="-1" cy="-.6" rx="4" ry="1.1"/><ellipse class="l-gold" cx="0" cy="0" rx="10" ry="3.6" stroke-width=".7" stroke-dasharray="2.2 1.8"/>',
  // a clump of flowers; --fc is the colour of the blossoms
  fl: P('k-leaf', 'M-4.6,0 C-4.6,-3 -2.4,-4.2 -1.2,-1.2 C-1.2,-4.4 1.2,-5.4 1.6,-1.2 C2.2,-4.2 4.6,-3 4.6,0Z') + P('k-fl', blobs([[-2.8, -3.6, 1.6], [0.5, -5.2, 1.7], [3.1, -3.3, 1.5]])) + P('k-goldh', blobs([[-2.8, -3.6, .55], [0.5, -5.2, .6], [3.1, -3.3, .5]])),
  // a standing lantern
  lamp: '<ellipse class="k-shadow" cx="1.5" cy=".4" rx="4.5" ry="1.1"/>' + P('k-iron', 'M-2,0 L-1.4,-1.4 L-.7,-1.6 L-.6,-15 L.6,-15 L.7,-1.6 L1.4,-1.4 L2,0Z')
    + P('k-goldl', 'M-3.4,-19.6 L0,-23.4 L3.4,-19.6Z M-2.1,-14.8 L2.1,-14.8 L1.4,-13.5 L-1.4,-13.5Z' + blobs([[0, -24, .8]])) + P('k-glass', 'M-2.6,-19.6 L2.6,-19.6 L2.1,-14.8 L-2.1,-14.8Z')
    + P('l-goldl', 'M0,-19.6 L0,-14.8 M-2.6,-19.6 L-2.1,-14.8 M2.6,-19.6 L2.1,-14.8', 'stroke-width=".45"'),
  // a small fountain that stands in the water
  fount: '<ellipse class="k-stonel" cx="0" cy="0" rx="5.4" ry="1.7"/><ellipse class="l-white" cx="0" cy="0" rx="8" ry="2.4" stroke-width=".6" opacity=".8"/>' + P('k-stoned', 'M-2.2,0 L-1.3,-6.5 L1.3,-6.5 L2.2,0Z') + P('k-stonel', 'M-8,-9 C-7,-4.6 7,-4.6 8,-9Z') + P('k-lo', 'M-7.4,-7.2 C-5.6,-4.7 5.6,-4.7 7.4,-7.2 C5,-5.6 -5,-5.6 -7.4,-7.2Z')
    + '<ellipse class="k-waterd" cx="0" cy="-9" rx="8" ry="1.6"/>' + P('l-white g-jet', 'M0,-9 L0,-17.5 M0,-17.5 C-3.4,-18 -5.6,-13.5 -6,-9.4 M0,-17.5 C3.4,-18 5.6,-13.5 6,-9.4', 'stroke-width="1" stroke-linecap="round"')
    + P('k-white', blobs([[0, -18, 1], [-4, -14.4, .6], [4, -14.4, .6]])),
  // light: around a standing lantern, a small lamp, a hanging lantern
  gl: '<ellipse cx="0" cy="0" rx="19" ry="5" fill="url(#GLOW)" opacity=".6"/><circle cx="0" cy="-17.2" r="15" fill="url(#GLOW)"/>' + P('k-light', 'M-2.6,-19.6 L2.6,-19.6 L2.1,-14.8 L-2.1,-14.8Z'),
  gs: '<circle r="5" fill="url(#GLOW)"/><circle class="k-light" r="1"/>',
  // one lantern on a string
  cl: P('l-iron', 'M0,0 L0,1', 'stroke-width=".4"') + P('k-fl', 'M-1.3,1 L1.3,1 L1.9,2.6 L1.2,5 L-1.2,5 L-1.9,2.6Z') + P('k-goldl', 'M-1.5,.6 L1.5,.6 L1.5,1.3 L-1.5,1.3Z M-.8,5 L.8,5 L0,6.2Z'),
};

// ---------- the house ----------
// Drawn around its own middle: 0,0 is the middle of its front edge on the ground.

const ARCH_AT = [26, 0, -26];
const archLine = c => `M${c + 10.5},-32.5 C${n1(c + 12.4)},-39.5 ${c + 5},-45 ${c},-47 C${c - 5},-45 ${n1(c - 12.4)},-39.5 ${c - 10.5},-32.5`;
const DOOR = 'M-6.5,-9 L-6.5,-26 C-6.5,-31 -3,-33.5 0,-35 C3,-33.5 6.5,-31 6.5,-26 L6.5,-9Z';
const win = c => `M${n1(c - 4.2)},-17 L${n1(c - 4.2)},-27 C${n1(c - 4.2)},-30.5 ${c - 2},-32.2 ${c},-33.2 C${c + 2},-32.2 ${n1(c + 4.2)},-30.5 ${n1(c + 4.2)},-27 L${n1(c + 4.2)},-17Z`;
const winW = c => `M${c - 3},-24 L${c - 3},-34 C${c - 3},-37 ${n1(c - 1.4)},-38.4 ${c},-39.2 C${n1(c + 1.4)},-38.4 ${c + 3},-37 ${c + 3},-34 L${c + 3},-24Z`;
const WINDOWS = win(-26) + win(26) + winW(-50.5) + winW(50.5);
const DOME = 'M-15,-72 C-18.5,-83 -8,-91 0,-95 C8,-91 18.5,-83 15,-72Z';
const KNOB = 'M-.7,-96.6 L0,-100.2 L.7,-96.6Z' + blobs([[0, -96, 1.7]]);   // a plain round knob on top of the dome: a home, so nothing more than that
const HANGING = c => `M${n1(c - 2.5)},-41 L${n1(c + 2.5)},-41 L${n1(c + 1.8)},-35.4 L${n1(c - 1.8)},-35.4Z`;   // the glass of a lantern hung in an arch
const diamonds = (x1, x2, step, y, r) => { let d = ''; for (let x = x1; x <= x2 + .01; x += step) d += `M${n1(x - r)},${y} L${n1(x)},${n1(y - r)} L${n1(x + r)},${y} L${n1(x)},${n1(y + r)}Z`; return d; };

function houseArt(n, growing, lampRef) {
  // a stage that was just built is its own keyed group, so that the page draws it fresh and it assembles
  // (the first three stages are built together, by the first homework: they assemble together)
  const stage = (k, body, sub) => (n >= k && body ? (growing === k || (growing === 3 && k < 3) ? `<g data-key="gh${k}${sub || ''}" class="g-grow gg-house">${body}</g>` : body) : '');
  let s = '';
  if (n < 1) {
    s += P('l-gold', 'M-58,3 L58,3 L52,-6 L-52,-6Z', 'stroke-width=".6" stroke-dasharray="2.4 2"')
      + P('k-warm', [[-40, 0], [-22, 2], [-5, -2], [14, 1], [33, -1], [47, 2]].map(([x, y]) => `M${x - 2},${y} L${n1(x - 1.4)},${y - 3} L${n1(x - .6)},${n1(y - .8)} L${x},${y - 4} L${n1(x + .6)},${n1(y - .8)} L${n1(x + 1.6)},${n1(y - 2.8)} L${x + 2},${y}Z`).join(''))
      + P('k-stone', blobs([[-30, 1, 3.2, 1.5], [24, 2.4, 2.6, 1.2], [40, -1.6, 2, 1]]));
    return s;
  }
  s += stage(1, P('k-earth', 'M-66,3.6 L66,3.6 L59,-8 L-59,-8Z') + P('k-hi2', 'M-58,2.4 L58,2.4 L53,-5 L-53,-5Z'));
  if (n === 1) {
    s += stage(1, P('l-gold', 'M-60,-1.4 L60,-1.4 L54,-10 L-54,-10Z', 'stroke-width=".4"')
      + P('k-wood', [[-60, 3], [60, 3], [-54, -6], [54, -6]].map(([x, y]) => `M${n1(x - .7)},${y} L${n1(x - .7)},${y - 4.6} L${n1(x + .7)},${y - 4.6} L${n1(x + .7)},${y}Z`).join(''))
      + P('k-stone', 'M30,2 L37,2 L37,-.4 L30,-.4Z M38,2 L45,2 L45,-.4 L38,-.4Z M34,-.4 L41,-.4 L41,-2.8 L34,-2.8Z'), 'b');
  }
  // the walls stand behind the arches
  s += stage(4, P('k-plasterd', 'M-43,-9 L43,-9 L43,-52 L-43,-52Z')
    + P('k-plaster', 'M-58,-9 L-43,-9 L-43,-52 L-58,-52Z M43,-9 L58,-9 L58,-52 L43,-52Z')
    + P('k-lo', 'M52,-9 L58,-9 L58,-52 L52,-52Z')
    + P('k-void', (n < 5 ? DOOR : '') + (n < 6 ? WINDOWS : '') || 'M0,0Z'));
  s += stage(9, P('k-brandlo', 'M-43,-9 L43,-9 L43,-14.5 L-43,-14.5Z') + P('k-brand', 'M-58,-9 L-43,-9 L-43,-14.5 L-58,-14.5Z M43,-9 L58,-9 L58,-14.5 L43,-14.5Z')
    + P('k-goldh', diamonds(-55.5, -45.5, 5, -11.7, 1.3) + diamonds(45.5, 55.5, 5, -11.7, 1.3)) + P('l-gold', 'M-58,-14.5 L58,-14.5', 'stroke-width=".5"'), 'a');
  s += stage(5, P('k-void', DOOR) + P('k-door', 'M-5.4,-9 L-5.4,-26 C-5.4,-30 -2.6,-32.2 0,-33.5 C2.6,-32.2 5.4,-30 5.4,-26 L5.4,-9Z')
    + P('l-lo', 'M0,-9 L0,-33.5', 'stroke-width=".5"') + P('k-gold', blobs([[-2.7, -13, .5], [2.7, -13, .5], [-2.7, -18, .5], [2.7, -18, .5], [-2.7, -23, .5], [2.7, -23, .5], [-1, -20.5, .65], [1, -20.5, .65]]))
    + P('l-gold', DOOR, 'stroke-width=".9"') + P('k-stonel', 'M-8,-9 L8,-9 L8,-10.2 L-8,-10.2Z')
    + P('k-terra', 'M-11.6,-9 L-8.4,-9 L-8.8,-12.2 L-11.2,-12.2Z M8.4,-9 L11.6,-9 L11.2,-12.2 L8.8,-12.2Z') + P('k-leaf2', blobs([[-10, -14.4, 2.4], [10, -14.4, 2.4]])));
  s += stage(6, P('k-pane', WINDOWS)
    + P('l-gold', [-26, 26].map(c => `M${n1(c - 4.2)},-19 L${n1(c + 4.2)},-27 M${n1(c - 4.2)},-23.5 L${c + 3},-31 M${c - 2},-17 L${n1(c + 4.2)},-23 M${n1(c + 4.2)},-19 L${n1(c - 4.2)},-27 M${n1(c + 4.2)},-23.5 L${c - 3},-31 M${c + 2},-17 L${n1(c - 4.2)},-23`).join('')
      + [-50.5, 50.5].map(c => `M${c - 3},-26 L${c + 3},-32 M${c - 3},-31 L${c + 2},-36.6 M${c + 3},-26 L${c - 3},-32 M${c + 3},-31 L${c - 2},-36.6`).join(''), 'stroke-width=".35" opacity=".85"')
    + P('l-goldl', WINDOWS, 'stroke-width=".7"')
    + P('k-stonel', 'M-31.2,-17 L-20.8,-17 L-20.8,-15.8 L-31.2,-15.8Z M20.8,-17 L31.2,-17 L31.2,-15.8 L20.8,-15.8Z')
    + P('k-terra', 'M-54.5,-24 L-46.5,-24 L-47,-21.8 L-54,-21.8Z M46.5,-24 L54.5,-24 L54,-21.8 L47,-21.8Z')
    + P('k-leaf', blobs([[-52.5, -24.6, 1.5, 1], [-48.5, -24.6, 1.5, 1], [48.5, -24.6, 1.5, 1], [52.5, -24.6, 1.5, 1]]))
    + P('k-rose', blobs([[-52.8, -25.4, 1], [-50.5, -26, 1.1], [-48.2, -25.4, 1], [48.2, -25.4, 1], [50.5, -26, 1.1], [52.8, -25.4, 1]])));
  // the stone base and its steps
  s += stage(2, '<ellipse class="k-shadow" cx="5" cy="1.4" rx="68" ry="4.2"/>' + P('k-stone', 'M-60,0 L60,0 L60,-6 L-60,-6Z') + P('k-stonel', 'M-60,-6 L60,-6 L57,-9 L-57,-9Z') + P('k-lo', 'M-60,-1.2 L60,-1.2 L60,0 L-60,0Z')
    + P('k-stonel', 'M-12.5,-5 L12.5,-5 L12.5,-3 L-12.5,-3Z M-15,-3 L15,-3 L15,-1 L-15,-1Z M-17.5,-1 L17.5,-1 L17.5,1.4 L-17.5,1.4Z')
    + P('l-lo', 'M-12.5,-3 L12.5,-3 M-15,-1 L15,-1 M-17.5,1.4 L17.5,1.4', 'stroke-width=".6"'));
  // three arches on slender columns
  s += stage(3, P('k-plaster', 'M-43,-52 L43,-52 L43,-32.5' + ARCH_AT.map(c => ` L${c + 10.5},-32.5 C${n1(c + 12.4)},-39.5 ${c + 5},-45 ${c},-47 C${c - 5},-45 ${n1(c - 12.4)},-39.5 ${c - 10.5},-32.5`).join('') + ' L-43,-32.5Z')
    + P('k-white', [-39, -13, 13, 39].map(x => `M${n1(x - 1.2)},-9 L${n1(x + 1.2)},-9 L${n1(x + 1.2)},-30.5 L${n1(x - 1.2)},-30.5Z`).join(''))
    + P('k-lo', [-39, -13, 13, 39].map(x => `M${n1(x + .3)},-9 L${n1(x + 1.2)},-9 L${n1(x + 1.2)},-30.5 L${n1(x + .3)},-30.5Z`).join(''))
    + P('k-stonel', [-39, -13, 13, 39].map(x => `M${n1(x - 2.3)},-8.2 L${n1(x + 2.3)},-8.2 L${n1(x + 1.8)},-10 L${n1(x - 1.8)},-10Z M${n1(x - 2.8)},-32.5 L${n1(x + 2.8)},-32.5 L${n1(x + 1.5)},-30.2 L${n1(x - 1.5)},-30.2Z`).join('') + 'M-44,-52 L44,-52 L44,-53.3 L-44,-53.3Z')
    + P('l-goldl', ARCH_AT.map(archLine).join(''), 'stroke-width=".6"'));
  s += stage(9, P('k-brand', 'M-43,-52 L43,-52 L43,-48.6 L-43,-48.6Z') + P('k-goldh', diamonds(-40, 40, 5, -50.3, 1.3))
    + P('l-white', ARCH_AT.map(archLine).join(''), 'stroke-width="2.2"') + P('l-terra', ARCH_AT.map(archLine).join(''), 'stroke-width="2.2" stroke-dasharray="1.8 1.8"')
    + P('k-brand', blobs([-39, -13, 13, 39].map(x => [x, -43, 2.7]))) + P('k-goldh', [-39, -13, 13, 39].map(x => 'M' + starPts(x, -43, 8, 2.2, 1.25).split(' ').join(' L') + 'Z').join('')), 'b');
  s += stage(10, P('l-goldl', ARCH_AT.map(c => `M${c},-47 L${c},-43.6`).join(''), 'stroke-width=".5"')
    + P('k-goldl', ARCH_AT.map(c => `M${c - 3},-41 L${c},-44 L${c + 3},-41Z M${n1(c - 1.8)},-35.4 L${n1(c + 1.8)},-35.4 L${c},-33.6Z`).join(''))
    + P('k-glass', ARCH_AT.map(HANGING).join('')));
  s += stage(7, P('k-lo', 'M-58,-52 L58,-52 L58,-49.4 L-58,-49.4Z') + P('k-terra', 'M-63,-52 L63,-52 L50,-65 L-50,-65Z')
    + P('l-lo', 'M-58,-54.4 L58,-54.4', 'stroke-width="4.4" stroke-dasharray=".5 2.3"') + P('l-lo', 'M-54,-58.8 L54,-58.8', 'stroke-width="4" stroke-dasharray=".5 2.3" stroke-dashoffset="1.4"')
    + P('l-lo', 'M-50,-62.8 L50,-62.8', 'stroke-width="3.6" stroke-dasharray=".5 2.3"')
    + P('k-terrad', 'M-64,-52.9 L64,-52.9 L64,-51.2 L-64,-51.2Z M-50.6,-66 L50.6,-66 L50.6,-64.6 L-50.6,-64.6Z')
    + P('k-plaster', 'M-41,-62 L-36,-62 L-36,-71 L-41,-71Z') + P('k-lo', 'M-38,-62 L-36,-62 L-36,-71 L-38,-71Z') + P('k-terrad', 'M-42,-71 L-35,-71 L-35,-72.4 L-42,-72.4Z'));
  s += stage(8, P('k-plaster', 'M-15,-64.6 L15,-64.6 L15,-72 L-15,-72Z') + P('k-lo', 'M7,-64.6 L15,-64.6 L15,-72 L7,-72Z')
    + P('k-void', [-8, 0, 8].map(x => `M${x - 1},-65.8 L${x - 1},-68.6 C${x - 1},-70 ${x + 1},-70 ${x + 1},-68.6 L${x + 1},-65.8Z`).join(''))
    + P('k-plaster', DOME) + P('k-lo', 'M0,-95 C8,-91 18.5,-83 15,-72 L8,-72 C11.5,-82 6,-90 0,-95Z') + P('k-hi2', 'M-9,-76 C-10.5,-82 -6.5,-87.5 -3,-89.5 C-6.5,-86 -8.2,-81 -7.2,-76Z')
    + P('k-stonel', 'M-16,-71.4 L16,-71.4 L16,-72.8 L-16,-72.8Z')
    + P('k-gold', KNOB));
  s += stage(9, P('k-brand', DOME) + P('l-brandh', 'M0,-95 C-4,-89 -8,-81 -7.5,-72 M0,-95 C4,-89 8,-81 7.5,-72 M0,-95 L0,-72 M0,-95 C-7,-90 -13.5,-82 -12,-72 M0,-95 C7,-90 13.5,-82 12,-72', 'stroke-width=".45"')
    + P('k-lo', 'M0,-95 C8,-91 18.5,-83 15,-72 L8,-72 C11.5,-82 6,-90 0,-95Z') + P('k-hi2', 'M-9,-76 C-10.5,-82 -6.5,-87.5 -3,-89.5 C-6.5,-86 -8.2,-81 -7.2,-76Z')
    + P('k-gold', 'M-15.8,-71.4 L15.8,-71.4 L15.8,-72.9 L-15.8,-72.9Z') + P('k-brand', 'M-15,-64.6 L15,-64.6 L15,-66.2 L-15,-66.2Z')
    + P('k-gold', KNOB), 'c');
  if (n >= 10 && lampRef) s += stage(10, `<use href="#${lampRef}" transform="translate(-24 2.6) scale(.78)"/><use href="#${lampRef}" transform="translate(24 2.6) scale(.78)"/>`, 'b');
  return s;
}

// The upper part of the house as one flat shape. The evening shade over the ground stops at
// the garden wall (the sky has its own colours), so the roof and dome get theirs from this.
function houseTop(n) {
  let d = '';
  if (n >= 3) d += n >= 4 ? 'M-58,-40 L58,-40 L58,-53.3 L-58,-53.3Z' : 'M-44,-40 L44,-40 L44,-53.3 L-44,-53.3Z';
  if (n >= 7) d += 'M-64,-51.2 L64,-51.2 L64,-52.9 L63,-52.9 L50.6,-64.6 L50.6,-66 L-50.6,-66 L-50.6,-64.6 L-63,-52.9 L-64,-52.9Z M-42,-62 L-35,-62 L-35,-72.4 L-42,-72.4Z';
  if (n >= 8) d += 'M-16,-64.6 L16,-64.6 L16,-72.8 L-16,-72.8Z' + DOME;
  return d;
}

// The house lit from inside, for the evening.
function houseLights(n, glow) {
  let s = '';
  const halo = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${glow})"/>`;
  if (n >= 10) s += P('k-light', 'M-43,-9 L43,-9 L43,-47 L-43,-47Z', 'opacity=".14"');
  if (n >= 6) s += `<ellipse cx="0" cy="-24" rx="66" ry="34" fill="url(#${glow})" opacity=".3"/>` + halo(-26, -25, 12) + halo(26, -25, 12) + halo(-50.5, -31, 9) + halo(50.5, -31, 9) + P('k-light', WINDOWS, 'opacity=".95"')
    + P('l-goldl', [-26, 26].map(c => `M${n1(c - 4.2)},-19 L${n1(c + 4.2)},-27 M${n1(c + 4.2)},-19 L${n1(c - 4.2)},-27 M${c},-17 L${c},-33`).join('') + [-50.5, 50.5].map(c => `M${c - 3},-29 L${c + 3},-29 M${c},-24 L${c},-39`).join(''), 'stroke-width=".4"');
  if (n >= 5) s += `<ellipse cx="0" cy="-1" rx="17" ry="4.6" fill="url(#${glow})" opacity=".7"/>` + P('k-light', 'M-3.6,-28.4 C-3.6,-30.6 -1.8,-31.8 0,-32.6 C1.8,-31.8 3.6,-30.6 3.6,-28.4Z');
  if (n >= 8) s += P('k-light', [-8, 0, 8].map(x => `M${x - 1},-65.8 L${x - 1},-68.6 C${x - 1},-70 ${x + 1},-70 ${x + 1},-68.6 L${x + 1},-65.8Z`).join(''));
  if (n >= 10) s += ARCH_AT.map(c => halo(c, -38.2, 9.5)).join('') + P('k-light', ARCH_AT.map(HANGING).join(''))
    + halo(-24, -10.8, 9) + halo(24, -10.8, 9) + P('k-light', 'M-26,-12.7 L-22,-12.7 L-22.4,-8.9 L-25.6,-8.9Z M22,-12.7 L26,-12.7 L25.6,-8.9 L22.4,-8.9Z');
  return s;
}

// ---------- the scene ----------

const GROWS = { tree: 1, house: 1, lantern: 1, fountain: 1, flower: 1, milestone: 1 };
const memo = { sig: '', out: null };

function sky(p, phase) {
  let s = `<rect width="400" height="84" fill="url(#${p}sky)"/>`;
  if (phase === 'night') {
    const groups = ['', '', ''];
    for (let i = 0; i < 34; i++) {
      const x = 4 + hash(i, 11) * 392, y = 3 + hash(i, 12) * 54, r = .45 + hash(i, 13) * .55;
      if ((Math.abs(x - 200) < 26 && y > 8) || (Math.abs(x - 330) < 16 && y < 42)) continue;
      groups[i % 3] += i % 9 === 4 ? `M${n1(x)},${n1(y - 2.6)}Q${n1(x)},${n1(y)} ${n1(x + 2.6)},${n1(y)}Q${n1(x)},${n1(y)} ${n1(x)},${n1(y + 2.6)}Q${n1(x)},${n1(y)} ${n1(x - 2.6)},${n1(y)}Q${n1(x)},${n1(y)} ${n1(x)},${n1(y - 2.6)}Z` : blobs([[x, y, n1(r)]]);
    }
    s += groups.map((d, i) => P('k-star g-tw' + (i + 1), d)).join('');
    s += '<circle class="k-white" cx="330" cy="24" r="17" opacity=".08"/><circle class="k-white" cx="330" cy="24" r="10.5" opacity=".12"/><circle class="k-white" cx="330" cy="24" r="6.2" opacity=".95"/>' + P('k-lo', blobs([[328, 22.4, 1.5], [332, 25.6, 1.1], [329.4, 26.6, .7]]), 'opacity=".5"');
  } else {
    if (phase === 'dawn') s += `<circle cx="312" cy="70" r="50" fill="url(#${p}glow)"/><circle class="k-sun" cx="312" cy="67" r="7.5"/>`;
    if (phase === 'dusk') s += `<circle cx="92" cy="72" r="56" fill="url(#${p}glow)"/><circle class="k-sun" cx="92" cy="69" r="8.5"/>`;
    s += `<g class="g-cloud">${P('k-cloud', blobs([[70, 30, 22, 5], [60, 27, 10, 5.5], [76, 26.4, 12, 6.5], [88, 29, 10, 4.5]]))}</g>`
      + `<g class="g-cloud g-cloud2">${P('k-cloud', blobs([[300, 20, 18, 4], [292, 17.5, 8, 4.5], [306, 17, 10, 5]]) + blobs([[252, 41, 14, 3.2], [246, 39, 7, 3.6], [257, 38.6, 8, 4]]))}</g>`;
  }
  // far hills, with a few distant cypresses on them
  s += P('k-hill1', 'M0,62 C40,50 80,46 120,54 C160,62 190,50 230,47 C280,43 330,52 400,44 L400,84 L0,84Z')
    + P('k-hill2', 'M0,68 C50,58 100,64 150,66 C200,68 250,58 300,61 C340,63 370,58 400,62 L400,84 L0,84Z')
    + P('k-hill3', [[34, 63.4, 7], [40, 64.6, 5.2], [118, 65.4, 6.4], [286, 61, 7], [293, 61.6, 5.4], [352, 61, 6.4], [359, 61, 4.8]].map(([x, y, h]) => `M${x},${n1(y - h)} C${n1(x + 1.5)},${n1(y - h * .5)} ${n1(x + 1.4)},${y} ${x},${y} C${n1(x - 1.4)},${y} ${n1(x - 1.5)},${n1(y - h * .5)} ${x},${n1(y - h)}Z`).join(''));
  return s;
}

function wall(arched, growing) {
  let s = '<rect class="k-wall" x="0" y="72" width="400" height="28"/><rect class="k-lo" x="0" y="92" width="400" height="8"/><rect class="k-cope" x="0" y="70" width="400" height="3"/><rect class="k-hi2" x="0" y="73" width="400" height="1"/>';
  if (!arched) return s + P('l-lo', 'M38,74 L38,99 M112,74 L112,99 M288,74 L288,99 M362,74 L362,99', 'stroke-width=".7" opacity=".6"');
  let niches = '', merlons = '';
  for (let x = 10; x < 400; x += 19) niches += `M${x - 6},97 L${x - 6},84 C${x - 6},79.5 ${n1(x - 2.6)},77 ${x},75.4 C${n1(x + 2.6)},77 ${x + 6},79.5 ${x + 6},84 L${x + 6},97Z`;
  for (let x = 3; x < 400; x += 7) merlons += `M${n1(x - 2.4)},70 L${n1(x - 2.4)},68 L${n1(x - 1.2)},68 L${n1(x - 1.2)},66.4 L${n1(x + 1.2)},66.4 L${n1(x + 1.2)},68 L${n1(x + 2.4)},68 L${n1(x + 2.4)},70Z`;
  const body = P('k-wall', merlons) + P('k-wallsh', niches) + P('l-goldl', niches, 'stroke-width=".4" opacity=".7"') + '<rect class="k-brand" x="0" y="73" width="400" height="1.4" opacity=".8"/>';
  return s + (growing ? `<g data-key="gm-arches" class="g-grow gg-fade">${body}</g>` : body);
}

export function gardenScene(g, opts) {
  const c = clean(g), o = opts || {}, small = !!o.small;
  const h = o.hour == null || isNaN(+o.hour) ? new Date().getHours() : ((Math.floor(+o.hour) % 24) + 24) % 24;
  const phase = h >= 20 || h < 5 ? 'night' : h < 8 ? 'dawn' : h < 17 ? 'day' : 'dusk';
  const grow = GROWS[o.grow] === 1 ? o.grow : '';
  const sig = JSON.stringify([c, phase, small, grow]);
  if (memo.sig === sig) return memo.out;

  const p = 'g' + (small ? 's' : 'f') + phase[0] + phase[2] + '-';       // ids differ by kind of picture, so two pictures on one page never share
  const lit = phase === 'night' || phase === 'dusk';
  const sum = c.trees.length + c.house + c.lanterns + c.fountains + c.flowers;
  const reached = MILESTONES.filter(m => sum >= m.at), has = {};
  reached.forEach(m => { has[m.id] = true; });
  const fresh = grow === 'milestone' && reached.length ? reached[reached.length - 1].id : '';
  const newly = (id, cls, body) => (fresh === id ? `<g data-key="gm-${id}" class="g-grow ${cls}">${body}</g>` : body);
  const need = {}, items = [];
  let lights = '';
  const use = (part, x, y, k, more) => { need[part] = true; return `<use href="#${p}${part}" transform="translate(${n1(x)} ${n1(y)}) scale(${n3(k)})"${more || ''}/>`; };
  const put = (z, s) => { items.push({ z, i: items.length, s }); };

  // ----- the ground -----
  const paved = c.house >= 11, wet = !!has.stream, walk = paved ? 'k-pave' : 'k-earth';
  let stripes = '';
  for (let k = 0; k < 5; k++) stripes += both(34 + k * 112, 90 + k * 112, -.03, 1);
  let gr = '<rect class="k-lawn0" x="0" y="96" width="400" height="204"/><rect class="k-lawn1" x="0" y="96" width="400" height="204"/>'
    + '<rect class="k-hi" x="0" y="96" width="400" height="29.5"/>' + P('k-hi', stripes, 'opacity=".4"')
    + `<rect x="0" y="132" width="400" height="168" fill="url(#${p}haze)"/>`
    + '<rect class="k-bank" x="0" y="125.5" width="400" height="7.2"/><rect class="k-hi2" x="0" y="125.1" width="400" height=".9"/>'
    + P('k-leaf2', both(34, 37.5, -.03, .425) + both(34, 37.5, .605, .84) + both(37.5, 470, .416, .426) + both(37.5, 470, .604, .613))
    + P('k-earth', band(-470, 470, .455, .575));
  // tufts of grass and a few daisies, so that even an empty lawn has some life in it
  if (!small) {
    let tufts = '';
    const daisies = [];
    for (let i = 0; i < 22; i++) {
      const zone = i % 4, z = zone === 3 ? 1.09 + hash(i, 41) * .24 : zone === 2 ? .63 + hash(i, 41) * .2 : .03 + hash(i, 41) * .37;
      const u = (i % 2 ? -1 : 1) * (48 + hash(i, 42) * (188 * (1 + z) - 48)), k = S(z) * 1.25, x = X(u, z), y = Y(z);
      tufts += `M${n1(x - 2 * k)},${n1(y)} L${n1(x - 1.4 * k)},${n1(y - 3 * k)} L${n1(x - .6 * k)},${n1(y - .8 * k)} L${n1(x)},${n1(y - 4 * k)} L${n1(x + .6 * k)},${n1(y - .8 * k)} L${n1(x + 1.6 * k)},${n1(y - 2.8 * k)} L${n1(x + 2 * k)},${n1(y)}Z`;
      if (i % 3 === 0) daisies.push([+n1(x + 2.8 * k), +n1(y - 1.2 * k), +n1(.7 * k)], [+n1(x - 3 * k), +n1(y - .4 * k), +n1(.55 * k)]);
    }
    gr += P('k-leaf2', tufts, 'opacity=".6"') + P('k-white', blobs(daisies), 'opacity=".9"');
  }
  // the two walks beside the water, the round place before the steps, and the steps up to the house
  const paths = both(11, 34, -.03, .86) + 'M183,132.8 L217,132.8 L216,125.3 L184,125.3Z M184,125.6 L216,125.6 L220,121.4 L180,121.4Z';
  gr += P('k-earth', paths) + '<ellipse class="k-earth" cx="200" cy="141.8" rx="25" ry="8.8"/>';
  if (paved) {
    let joints = '';
    for (let z = 0; z < .86; z += .03) joints += `M${n1(X(-34, z))},${n1(Y(z))} L${n1(X(-11, z))},${n1(Y(z))} M${n1(X(11, z))},${n1(Y(z))} L${n1(X(34, z))},${n1(Y(z))}`;
    joints += `M${n1(X(-22.5, -.03))},${n1(Y(-.03))} L${n1(X(-22.5, .86))},${n1(Y(.86))} M${n1(X(22.5, -.03))},${n1(Y(-.03))} L${n1(X(22.5, .86))},${n1(Y(.86))}`;
    const body = P('k-pave', paths + band(-470, 470, .455, .575)) + '<ellipse class="k-pave" cx="200" cy="141.8" rx="25" ry="8.8"/>'
      + P('l-lo', joints, 'stroke-width=".4"') + P('k-stoned', both(32.4, 34, -.03, .86) + both(11, 12.4, -.03, .86));
    gr += grow === 'house' && c.house === 11 ? `<g data-key="gh11" class="g-grow gg-fade">${body}</g>` : body;
  }
  gr += P('l-lo', 'M183.4,130.4 L216.6,130.4 M183.8,128 L216.2,128', 'stroke-width=".5"');
  if (has.tiles) {
    let a = '', b = '';
    for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) {
      const u = -44 + i * 11, z = .44 + j * .025;
      if (Math.abs(u) < 10) continue;
      const d = Q([[u - 4.6, z], [u, z + .0095], [u + 4.6, z], [u, z - .0095]]);
      if ((i + j) % 2) a += d; else b += d;
    }
    gr += newly('tiles', 'gg-fade', P('k-pave', band(-52, 52, .422, .608)) + P('k-brand', a, 'opacity=".85"') + P('k-gold', b, 'opacity=".9"')
      + P('l-brand', band(-52, 52, .422, .608), 'stroke-width="1.1"') + P('l-brand', `M${n1(X(-12.4, -.03))},${n1(Y(-.03))} L${n1(X(-12.4, .86))},${n1(Y(.86))} M${n1(X(12.4, -.03))},${n1(Y(-.03))} L${n1(X(12.4, .86))},${n1(Y(.86))}`, 'stroke-width=".7" opacity=".8"'));
  }
  // the water channels: dry stone until the stream runs
  gr += P('k-stonel', band(-11, 11, -.03, .86) + band(-470, 470, .484, .546) + oct(31, .515, .056));
  const water = band(-8.5, 8.5, -.03, .86) + band(-470, 470, .4925, .5375) + oct(27, .515, .048);
  gr += P('k-dry', water);
  if (!wet) {
    // a dry bed: shade under one edge, and pebbles
    gr += P('k-lo', band(-8.5, -6.4, -.03, .86) + band(-470, 470, .53, .5375));
    if (!small) {
      const peb = [[], []];
      for (let k = 0; k < 15; k++) {
        const z = .02 + k * .057, u = (hash(k, 31) - .5) * 11, s = S(z);
        if (z < .46 || z > .57) peb[k % 2].push([+n1(X(u, z)), +n1(Y(z)), +n1((1.1 + hash(k, 32)) * s), +n1(.62 * s)]);
      }
      for (let k = 0; k < 10; k++) {
        const u = (k % 2 ? -1 : 1) * (38 + k * 40), z = .515 + (hash(k, 33) - .5) * .02, s = S(z);
        peb[(k >> 1) % 2].push([+n1(X(u, z)), +n1(Y(z)), +n1(1.5 * s), +n1(.62 * s)]);
      }
      gr += P('k-stonel', blobs(peb[0])) + P('k-stoned', blobs(peb[1]), 'opacity=".7"');
    }
  }
  if (wet) {
    let sa = '', sb = '';
    for (let k = 0; k < 17; k++) {
      const z = .012 + k * .051, u = (hash(k, 7) - .5) * 9, d = band(u - 2.6, u + 2.6, z, z + .0055);
      if (z > .455 && z < .575) continue;
      if (k % 2) sa += d; else sb += d;
    }
    for (let k = 0; k < 8; k++) { const u = (k % 2 ? -1 : 1) * (46 + k * 46), d = band(u - 7, u + 7, .512, .517); if (k % 4 < 2) sa += d; else sb += d; }
    sa += band(-12, -3, .524, .528); sb += band(4, 14, .502, .506);
    gr += newly('stream', 'gg-fade', P('k-water', water) + P('k-waterd', band(-4.2, 4.2, -.03, .86) + band(-470, 470, .505, .525) + oct(17, .515, .03), 'opacity=".55"')
      + (small ? '' : P('k-white g-sha', sa) + P('k-white g-shb', sb)));
    if (phase === 'night' && !small) lights += P('k-white g-sha', sa, 'opacity=".5"') + P('k-white g-shb', sb, 'opacity=".5"');   // the water catches the moon
  }
  if (has.lights && !small) {
    let posts = '', caps = '';
    for (const z of PATH_LIGHTS) for (const side of [-1, 1]) {
      const x = X(side * 12.6, z), y = Y(z), k = S(z);
      posts += `M${n1(x - .5 * k)},${n1(y)} L${n1(x - .5 * k)},${n1(y - 3.4 * k)} L${n1(x + .5 * k)},${n1(y - 3.4 * k)} L${n1(x + .5 * k)},${n1(y)}Z`;
      caps += blobs([[x, y - 3.8 * k, n1(1.1 * k)]]);
      if (lit) lights += use('gs', x, y - 3.8 * k, k);
    }
    gr += newly('lights', 'gg-fade', P('k-iron', posts) + P('k-goldh', caps));
  }

  // ----- things that stand up, far ones first -----
  const home = 'transform="translate(200 121) scale(1.15)"';
  if (c.house >= 10) need.lamp = true;
  put(1.06, `<g ${home}>${houseArt(c.house, grow === 'house' ? c.house : 0, p + 'lamp')}</g>`);
  if (lit) lights += `<g ${home}>${houseLights(c.house, p + 'glow')}</g>`;

  if (has.terrace) {
    put(1.0, newly('terrace', 'gg-fade', '<rect class="k-stone" x="0" y="125.4" width="400" height="7.4"/><rect class="k-stonel" x="0" y="125.2" width="400" height="1.3"/><rect class="k-lo" x="0" y="131.4" width="400" height="1.4"/>'
      + P('l-lo', 'M0,129.2 L183,129.2 M217,129.2 L400,129.2', 'stroke-width="4.6" stroke-dasharray=".4 9.6" opacity=".7"')
      + P('l-stonel', 'M1,123 L180,123 M220,123 L399,123', 'stroke-width="4.2" stroke-dasharray="1.2 2.5"')
      + P('k-stonel', 'M0,120 L181,120 L181,121.3 L0,121.3Z M219,120 L400,120 L400,121.3 L219,121.3Z M180,118.4 L183.4,118.4 L183.4,125.4 L180,125.4Z M216.6,118.4 L220,118.4 L220,125.4 L216.6,125.4Z')
      + P('k-stone', 'M184,125.4 L216,125.4 L217,132.9 L183,132.9Z') + P('k-stonel', 'M184,125.4 L216,125.4 L216.3,127 L183.7,127Z M183.6,127.9 L216.4,127.9 L216.7,129.5 L183.3,129.5Z M183.2,130.4 L216.8,130.4 L217,132 L183,132Z')
      + P('k-leaf2', blobs([[181.7, 116.4, 2.3], [218.3, 116.4, 2.3]])) + P('k-rose', blobs([[180.8, 115.6, .7], [182.6, 116.9, .7], [217.6, 115.6, .7], [219.3, 116.9, .7]]))));
  }
  if (c.house >= 12) {
    const body = P('k-stonel', oct(27, .9, .048)) + P('k-water', oct(23, .9, .04)) + P('k-waterd', oct(13, .9, .022), 'opacity=".5"')
      + '<ellipse class="l-white" cx="200" cy="141.8" rx="6.5" ry="2" stroke-width=".5" opacity=".75"/>'
      + P('l-white g-jet', 'M200,141.8 L200,132 M200,132 C197.6,131.6 196,135 195.6,139 M200,132 C202.4,131.6 204,135 204.4,139', 'stroke-width=".8" stroke-linecap="round"')
      + P('k-white', blobs([[200, 131.6, .8], [196.8, 134.6, .45], [203.2, 134.6, .45]]));
    put(.9, grow === 'house' && c.house === 12 ? `<g data-key="gh12" class="g-grow gg-fade">${body}</g>` : body);
  }
  if (has.fountain) {
    put(.515, `<g transform="translate(200 189.3) scale(.8)">${newly('fountain', 'gg-rise', '<ellipse class="l-white" cx="0" cy="0" rx="17" ry="4.6" stroke-width=".6" opacity=".6"/>'
      + P('k-stone', 'M-3.4,0 L-2.2,-10 L2.2,-10 L3.4,0Z M-1.8,-12.5 L-1.2,-21 L1.2,-21 L1.8,-12.5Z') + P('k-stonel', 'M-14,-12.5 C-12,-7 12,-7 14,-12.5Z M-7.5,-23 C-6.5,-19.6 6.5,-19.6 7.5,-23Z')
      + '<ellipse class="k-water" cx="0" cy="-12.5" rx="14" ry="2.4"/><ellipse class="k-water" cx="0" cy="-23" rx="7.5" ry="1.4"/>' + P('k-gold', blobs([[0, -25.2, 1.3]]))
      + P('l-white g-jet', 'M0,-25 L0,-34 M0,-34 C-3.5,-34.5 -6,-29 -6.6,-23.6 M0,-34 C3.5,-34.5 6,-29 6.6,-23.6', 'stroke-width=".9" stroke-linecap="round"')
      + P('l-white', 'M-7,-22.6 C-9,-20 -10.5,-16.5 -11,-13 M7,-22.6 C9,-20 10.5,-16.5 11,-13 M-4,-21.6 L-5.2,-13 M4,-21.6 L5.2,-13 M-13.5,-12 C-16,-9 -17.5,-4.5 -18,-0.5 M13.5,-12 C16,-9 17.5,-4.5 18,-0.5 M-9,-9.6 L-10.6,-0.2 M9,-9.6 L10.6,-0.2 M0,-8.4 L0,-0.2', 'stroke-width=".6" stroke-linecap="round" opacity=".85"')
      + P('k-white', blobs([[0, -34.6, 1], [-4.4, -31, .5], [4.4, -31, .5], [-12, -14.5, .5], [12, -14.5, .5]])))}</g>`);
  }
  if (has.rosearch) {
    const leaves = [], roses = [], deep = [];
    for (let i = 0; i < 25; i++) {
      const t = i / 24, leg = t < .2 ? -1 : t > .8 ? 1 : 0;        // from the foot of one side, over the top, to the other foot
      const x = leg ? leg * 33.5 : Math.cos(Math.PI * (1 - (t - .2) / .6)) * 33.5, y = leg ? -2 - (leg < 0 ? t : 1 - t) / .2 * 28 : -30 - Math.sin(Math.PI * (t - .2) / .6) * 21.6;
      leaves.push([x + (hash(i, 21) - .5) * 3, y + (hash(i, 22) - .5) * 2.4, 4 + hash(i, 23) * 1.6, 3.2 + hash(i, 24) * 1.2]);
      (i % 2 ? roses : deep).push([x + (hash(i, 25) - .5) * 5, y + (hash(i, 26) - .5) * 4, 1.5 + hash(i, 27) * .7]);
      if (i % 3 === 0) roses.push([x + (hash(i, 28) - .5) * 6, y - 1 + (hash(i, 29) - .5) * 4, 1.2]);
    }
    put(.085, `<g transform="translate(200 ${n1(Y(.085))}) scale(.92)">${newly('rosearch', 'gg-rise', '<ellipse class="k-shadow" cx="-32" cy=".6" rx="7" ry="1.6"/><ellipse class="k-shadow" cx="35" cy=".6" rx="7" ry="1.6"/>'
      + P('k-woodl', 'M-36,0 L-36,-30 C-36,-48 -18,-54 0,-54 C18,-54 36,-48 36,-30 L36,0 L31,0 L31,-30 C31,-44 16,-49 0,-49 C-16,-49 -31,-44 -31,-30 L-31,0Z')
      + P('k-leaf', blobs(leaves.map(v => v.map(n => +n1(n))))) + P('k-hi', blobs(leaves.filter((_, i) => i % 2).map(([x, y]) => [+n1(x - 1), +n1(y - 1), 2.2, 1.4])))
      + P('k-rosed', blobs(deep.map(v => v.map(n => +n1(n))))) + P('k-rose', blobs(roses.map(v => v.map(n => +n1(n))))) + P('k-bloom', blobs(roses.map(([x, y]) => [+n1(x - .3), +n1(y - .3), .5]))))}</g>`);
  }

  // trees
  const n = c.trees.length;
  let swaying = 0;
  c.trees.forEach((id, i) => {
    const sl = SLOTS[i];
    if (!sl) return;
    const s = S(sl.z), k = s * (1.12 + .16 * hash(i, 1)), flip = hash(i, 2) < .5 ? -1 : 1;
    const x = X(sl.u, sl.z) + (hash(i, 3) - .5) * 3 * s, y = Y(sl.z) + (hash(i, 4) - .5) * 1.6 * s;
    const part = id + (small || sl.z > .7 ? 'l' : 'h');
    need[part] = true;
    const at = `transform="translate(${n1(x)} ${n1(y)}) scale(${n3(k * flip)} ${n3(k)})"`, ref = `<use href="#${p}${part}"`;
    if (grow === 'tree' && i === n - 1) {
      let sparks = '';
      for (let j = 0; j < 7; j++) {
        const a = (-200 + j * 37) * DEG, r = 17 + (j % 3) * 6, top = KINDS[id][3] * .62;
        sparks += `<g transform="translate(${n1(Math.cos(a) * r)} ${n1(-top + Math.sin(a) * r * .9)})">${P('k-goldh gg-spark', 'M0,-5Q0,0 5,0Q0,0 0,5Q0,0 -5,0Q0,0 0,-5Z', `style="animation-delay:${n1(.9 + j * .07)}s"`)}</g>`;
      }
      put(sl.z, `<g data-key="gt${i}" ${at}><g class="g-grow gg-tree">${ref}/></g>${sparks}</g>`);
    } else if (!small && sl.z < .45 && swaying < 8 && hash(i, 5) < .3) {
      swaying++;
      put(sl.z, `<g ${at}><g class="g-sway" style="animation-delay:-${n1(hash(i, 6) * 6)}s">${ref}/></g></g>`);
    } else put(sl.z, `${ref} ${at}/>`);
  });
  if (!small) for (let i = n; i < Math.min(300, n + (n ? 4 : 6)); i++) { const sl = SLOTS[i]; put(sl.z + .001, use('mark', X(sl.u, sl.z), Y(sl.z), S(sl.z))); }

  if (!small) {
    // flowers: when every bed has some, each gets a second clump
    const beds = FLOWERS.length, shown = Math.min(c.flowers, beds * 2);
    for (let i = 0; i < shown; i++) {
      const f = FLOWERS[i % beds], second = i >= beds, u = f.u + (second ? (f.u < 0 ? -8 : 8) : 0), z = f.z + (second ? .012 : 0);
      const k = S(z) * (1.35 + .4 * hash(i, 8)), mark = ` class="fc${(i + (second ? 2 : 0)) % 4}"`;
      const x = X(u, z) + (hash(i, 9) - .5) * 2, y = Y(z);
      if (grow === 'flower' && i === shown - 1) { need.fl = true; put(z, `<g data-key="gf${i}" transform="translate(${n1(x)} ${n1(y)}) scale(${n3(k)})"><g class="g-grow gg-pop"><use href="#${p}fl"${mark}/></g></g>`); }
      else put(z, use('fl', x, y, k, mark));
    }
    const lamps = Math.min(c.lanterns, LAMPS.length);
    for (let i = 0; i < lamps; i++) {
      const l = LAMPS[i], k = S(l.z) * 1.08, x = X(l.u, l.z), y = Y(l.z);
      if (grow === 'lantern' && i === lamps - 1) { need.lamp = true; put(l.z, `<g data-key="gl${i}" transform="translate(${n1(x)} ${n1(y)}) scale(${n3(k)})"><g class="g-grow gg-rise"><use href="#${p}lamp"/></g></g>`); }
      else put(l.z, use('lamp', x, y, k));
      if (lit) lights += use('gl', x, y, k, i % 5 === 0 ? ' class="g-flick"' : '');
    }
    const founts = Math.min(c.fountains, FOUNTS.length);
    for (let i = 0; i < founts; i++) {
      const f = FOUNTS[i], k = S(f.z) * 1.15, x = X(f.u, f.z), y = Y(f.z);
      if (grow === 'fountain' && i === founts - 1) { need.fount = true; put(f.z - .002, `<g data-key="gw${i}" transform="translate(${n1(x)} ${n1(y)}) scale(${n3(k)})"><g class="g-grow gg-rise"><use href="#${p}fount"/></g></g>`); }
      else put(f.z - .002, use('fount', x, y, k));
    }
  }
  items.sort((a, b) => b.z - a.z || a.i - b.i);

  // ----- strings of lanterns over everything -----
  let over = '';
  if (has.canopy && !small) {
    let strings = '', lanterns = '';
    const hang = (x0, y0, x1, y1, x2, y2, k0, k1) => {
      strings += `M${x0},${y0} Q${x1},${y1} ${x2},${y2}`;
      for (let j = 1; j <= 7; j++) {
        const t = j / 8, x = (1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * x1 + t * t * x2, y = (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * y1 + t * t * y2, k = k0 + (k1 - k0) * t;
        lanterns += use('cl', x, y, k, ` class="fc${(j + (x0 < 200 ? 0 : 2)) % 4}"`);
        if (lit) lights += use('gs', x, y + 3 * k, k * 1.5);
      }
    };
    // they hang from the ends of the roof (from two poles, until the roof is on) out to the garden's edges
    hang(127.6, 61, 70, 84, -4, 50, .8, 1.3); hang(272.4, 61, 330, 84, 404, 50, .8, 1.3);
    hang(128.6, 62.4, 78, 134, -6, 106, .9, 2.1); hang(271.4, 62.4, 322, 134, 406, 106, .9, 2.1);
    const poles = c.house < 7 ? P('k-iron', 'M127,121 L127,60 L128.4,60 L128.4,121Z M271.6,121 L271.6,60 L273,60 L273,121Z') : '';
    over = newly('canopy', 'gg-fade', poles + P('l-iron', strings, 'stroke-width=".5"') + lanterns);
  }

  // ----- the parts that are drawn once and repeated -----
  let defs = `<linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop class="sk0" offset="0"/><stop class="sk1" offset=".62"/><stop class="sk2" offset="1"/></linearGradient>`
    + `<linearGradient id="${p}amb" gradientUnits="userSpaceOnUse" x1="0" y1="58" x2="0" y2="68"><stop class="am" offset="0" stop-opacity="0"/><stop class="am" offset="1"/></linearGradient>`
    + `<linearGradient id="${p}haze" x1="0" y1="0" x2="0" y2="1"><stop class="hz" offset="0" stop-opacity=".34"/><stop class="hz" offset=".6" stop-opacity="0"/></linearGradient>`
    + `<radialGradient id="${p}glow"><stop class="gw" offset="0" stop-opacity="1"/><stop class="gw" offset=".24" stop-opacity=".56"/><stop class="gw" offset=".6" stop-opacity=".15"/><stop class="gw" offset="1" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${p}vig" cx=".5" cy=".45" r=".78"><stop class="vg" offset=".6" stop-opacity="0"/><stop class="vg" offset="1" stop-opacity=".34"/></radialGradient>`;
  for (const k of Object.keys(need)) {
    const kind = KINDS[k.slice(0, -1)], body = kind ? kind[k.slice(-1) === 'h' ? 0 : 1] : PARTS[k].replace(/#GLOW/g, '#' + p + 'glow');
    defs += `<g id="${p}${k}">${body}</g>`;
  }

  const svg = `<svg class="garden g-art g-${phase}${small ? ' g-small' : ''}" viewBox="0 0 400 300" role="img" aria-label="Your garden"><defs>${defs}</defs>`
    + sky(p, phase) + wall(!!has.arches, fresh === 'arches') + gr + items.map(it => it.s).join('') + over
    + (phase === 'day' ? '' : `<g class="g-amb"><rect x="0" y="58" width="400" height="242" fill="url(#${p}amb)"/>${c.house >= 3 ? `<path class="k-am" ${home} d="${houseTop(c.house)}"/>` : ''}</g>`)
    + (lit ? `<g class="g-lights">${lights}</g>` : '')
    + `<rect width="400" height="300" fill="url(#${p}vig)"/></svg>`;
  memo.sig = sig;
  memo.out = raw(svg);
  return memo.out;
}

// ---------- small pictures for the page around the garden ----------

const ico = (box, body, locked) => raw(`<svg class="g-ico g-art${locked ? ' g-locked' : ''}" viewBox="${box}" aria-hidden="true">${body}</svg>`);

// A tree for "choose your tree". locked = a dim outline for a kind that is not open yet.
export function treeIcon(id, locked) {
  const k = KINDS[KNOWN[id] === true ? id : 'palm'], side = Math.max(k[2] * 2, k[3], 46) + 6;
  return ico(`${n1(-side / 2)} ${n1(4 - side)} ${n1(side)} ${n1(side)}`, k[0], locked);
}

// The house as it stands after stage n (1 to 12).
export function houseIcon(n, locked) {
  const k = whole(n, 12);
  // the last two stages lie in front of the house: the paved path, then the basin with its jet
  const front = (k >= 11 ? P('k-pave', 'M-17.5,1.4 L17.5,1.4 L25,9.6 L-25,9.6Z') + P('l-lo', 'M-19.8,4 L19.8,4 M-22.3,6.8 L22.3,6.8 M-6,1.4 L-8.4,9.6 M6,1.4 L8.4,9.6', 'stroke-width=".4"') : '')
    + (k >= 12 ? '<ellipse class="k-stonel" cx="0" cy="5.6" rx="12" ry="3.4"/><ellipse class="k-water" cx="0" cy="5.6" rx="10" ry="2.6"/>'
      + P('l-white', 'M0,5.6 L0,-.6 M0,-.6 C-2,-1 -3.4,1.6 -3.8,4.6 M0,-.6 C2,-1 3.4,1.6 3.8,4.6', 'stroke-width=".7" stroke-linecap="round"') : '');
  return ico('-70 -106 140 116', houseArt(k, 0, '') + front, locked);
}

const GLYPH = {
  stream: P('l-water', 'M7,17 C13,11 19,23 25,17 C31,11 37,23 42,17 M6,27 C12,21 18,33 24,27 C30,21 36,33 42,27 M9,37 C15,31 21,43 27,37 C32,32 36,38 41,35', 'stroke-width="3.4" stroke-linecap="round"'),
  lights: P('k-iron', 'M22.6,44 L22.6,24 L25.4,24 L25.4,44Z M18,44 L30,44 L28.6,41.4 L19.4,41.4Z') + P('k-goldh', blobs([[24, 16, 7.5]])) + P('l-gold', 'M24,3 L24,5.6 M11,16 L13.6,16 M34.4,16 L37,16 M14.8,6.8 L16.6,8.6 M33.2,6.8 L31.4,8.6', 'stroke-width="1.8" stroke-linecap="round"'),
  tiles: `<polygon class="k-brand" points="${starPts(24, 24, 8, 20, 14.6)}"/><polygon class="k-gold" points="${starPts(24, 24, 8, 12.5, 7)}"/>` + P('k-brand', blobs([[24, 24, 3.2]])),
  arches: P('k-wall', 'M4,44 L4,14 L8,14 L8,10 L12,10 L12,14 L18,14 L18,10 L22,10 L22,14 L26,14 L26,10 L30,10 L30,14 L36,14 L36,10 L40,10 L40,14 L44,14 L44,44Z') + P('k-wallsh', 'M9,44 L9,30 C9,23 13.5,20.5 15.5,19.4 C17.5,20.5 22,23 22,30 L22,44Z M26,44 L26,30 C26,23 30.5,20.5 32.5,19.4 C34.5,20.5 39,23 39,30 L39,44Z'),
  rosearch: P('k-woodl', 'M6,45 L6,24 C6,9 42,9 42,24 L42,45 L37,45 L37,24.5 C37,15 11,15 11,24.5 L11,45Z') + P('k-leaf', blobs([[8, 36, 4.4, 3.6], [8.6, 25, 4.6, 3.8], [13, 15.4, 4.8, 3.8], [24, 11.4, 5, 3.6], [35, 15.4, 4.8, 3.8], [39.6, 25, 4.6, 3.8], [40, 36, 4.4, 3.6]])) + P('k-rose', blobs([[7.6, 31, 2], [10.4, 19.6, 2], [18.4, 12.6, 2.1], [29.6, 12.6, 2.1], [37.6, 19.6, 2], [40.4, 31, 2]])),
  terrace: P('k-stone', 'M3,12 L27,12 L27,15 L3,15Z M3,27 L27,27 L27,30 L3,30Z') + P('l-stone', 'M6,21 L26,21', 'stroke-width="12" stroke-dasharray="2.6 3.4"') + P('k-stoned', 'M3,30 L27,30 L27,44 L3,44Z M27,34 L33,34 L33,44 L27,44Z M33,38 L39,38 L39,44 L33,44Z M39,41.4 L45,41.4 L45,44 L39,44Z'),
  fountain: P('k-stoned', 'M21.6,44 L22.6,30 L25.4,30 L26.4,44Z M22.6,27 L23.2,18 L24.8,18 L25.4,27Z') + P('k-stone', 'M8,26 C10,33 38,33 40,26Z M15,15 C16.4,20 31.6,20 33,15Z M6,43 L42,43 L40,46 L8,46Z') + P('l-water', 'M24,14 L24,4 M24,4 C20,3.6 17,8 16.4,13.6 M24,4 C28,3.6 31,8 31.6,13.6 M12,27 C9.4,31 8.4,37 8,42 M36,27 C38.6,31 39.6,37 40,42', 'stroke-width="1.6" stroke-linecap="round"'),
  canopy: P('l-iron', 'M3,8 Q24,24 45,8', 'stroke-width="1.2"') + [[9.5, 12.4, 'k-gold'], [19, 16.2, 'k-rose'], [29, 16.2, 'k-brandh'], [38.5, 12.4, 'k-gold']].map(([x, y, cls]) => P(cls, `M${x - 3.4},${y + 2} L${x + 3.4},${y + 2} L${x + 4.6},${y + 7} L${x + 3},${y + 15} L${x - 3},${y + 15} L${x - 4.6},${y + 7}Z`) + P('k-goldl', `M${x - 3.8},${y} L${x + 3.8},${y} L${x + 3.8},${y + 2.2} L${x - 3.8},${y + 2.2}Z M${x - 2},${y + 15} L${x + 2},${y + 15} L${x},${y + 18}Z`)).join(''),
};

// A sign for one of the MILESTONES.
export function milestoneIcon(id, locked) {
  return ico('0 0 48 48', GLYPH[id] || GLYPH.tiles, locked);
}

// The nearest things not yet earned, nearest first: at most three, one of each kind where there is one.
//   { kind: 'tree' | 'house' | 'milestone', name, left, icon }
// left = trees still to plant (tree), 1 (house: the next piece of homework), things still to earn (milestone).
export function nextUnlocks(g) {
  const c = clean(g), n = c.trees.length, sum = total(c);
  const trees = TREES.filter(t => t.at > n).map(t => ({ kind: 'tree', name: t.name, left: t.at - n, icon: treeIcon(t.id, true) }));
  const stones = MILESTONES.filter(m => m.at > sum).map(m => ({ kind: 'milestone', name: m.name, left: m.at - sum, icon: milestoneIcon(m.id, true) }));
  // the first homework builds the first three stages at once (see hub.js), so an empty plot shows the arches
  const stage = c.house === 0 ? 3 : c.house + 1;
  const house = c.house < 12 ? [{ kind: 'house', name: HOUSE[stage - 1], left: 1, icon: houseIcon(stage, true) }] : [];
  const rank = { house: 0, tree: 1, milestone: 2 };
  const picked = [...house, ...trees.slice(0, 1), ...stones.slice(0, 1)];
  for (const extra of [stones[1], trees[1], stones[2], trees[2]]) if (extra && picked.length < 3) picked.push(extra);
  return picked.sort((a, b) => a.left - b.left || rank[a.kind] - rank[b.kind]).slice(0, 3);
}
