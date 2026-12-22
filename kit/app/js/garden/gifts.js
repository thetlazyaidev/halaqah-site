// The road of days (HANDOFF.md section 20): what opens for a student on which garden day.
// A garden day is a day on which the student did something: g.days counts them. It never goes down and nothing is lost by a missed
// day, so the road rewards coming back, not a streak: one busy evening moves it by one step, a week of small daily deeds by seven.
// Nothing here is saved or drawn. What is open is always worked out from g.days, so a garden and its copy for the big screen agree.
// At first something opens every second or third day, later every week or so; the last one stands at day 452 (about two years with
// four or five days a week). Beside it run the other roads: trees (garden-art.js), lands and the palace (model.js), surprise seeds (below).
import { LOOKS, isFirst, seedOf, viewFor } from './looks.js';

// Things that come to stand on the lawn (ornaments.js draws them). land: where (a land that is surely open by that day); x, y: the wish.
export const ORNAMENTS = [
  { id: 'bowl', at: 3, name: 'A bowl of floating candles', land: 0, x: 345, y: 520 },
  { id: 'vane', at: 8, name: 'A wind vane', land: 1, x: 300, y: 470 },
  { id: 'sunflowers', at: 14, name: 'Sunflowers that follow the sun', land: 0, x: 590, y: 535 },
  { id: 'topiary', at: 24, name: 'A tree cut into rounds', land: 2, x: 560, y: 465 },
  { id: 'sundial', at: 40, name: 'A sundial that tells the time', land: 3, x: 345, y: 505 },
  { id: 'hammock', at: 60, name: 'A hammock', land: 2, x: 300, y: 520 },
  { id: 'arch', at: 84, name: 'An arch of climbing flowers', land: 4, x: 600, y: 470 },
  { id: 'pond', at: 111, name: 'A lily pond', land: 5, x: 600, y: 530 },
  { id: 'chimes', at: 139, name: 'Wind chimes', land: 4, x: 315, y: 500 },
  { id: 'armillary', at: 167, name: 'A globe of turning rings', land: 3, x: 600, y: 520 },
  { id: 'lights', at: 188, name: 'A string of coloured lights', land: 6, x: 320, y: 500 },
  { id: 'tea', at: 219, name: 'A tea table with cushions', land: 6, x: 610, y: 530 },
  { id: 'telescope', at: 259, name: 'A telescope for the stars', land: 7, x: 330, y: 520 },
  { id: 'jets', at: 293, name: 'Dancing water', land: 5, x: 320, y: 520 },
  { id: 'great', at: 320, name: 'The great star lantern', land: 8, x: 320, y: 500 },
  { id: 'sky', at: 350, name: 'Paper lanterns for the sky', land: 8, x: 620, y: 535 },
  { id: 'globe', at: 396, name: 'A silver mirror globe', land: 7, x: 610, y: 525 },
];

// half the width and the height of each (for taps, shadows and the room it keeps)
export const SIZE = { bowl: [30, 46], vane: [26, 132], sunflowers: [42, 96], topiary: [24, 104], sundial: [26, 56], hammock: [78, 78], arch: [52, 128], pond: [66, 22], chimes: [40, 106], armillary: [30, 92], lights: [104, 96], tea: [62, 46],
  telescope: [34, 92], jets: [56, 80], great: [34, 124], sky: [28, 44], globe: [24, 70], seed: [18, 44], crown: [70, 150] };
export const CROWN = { id: 'crown', at: 452, land: 0, x: 330, y: 545 };
// The key an ornament is saved under when the student moved it (bed/o0 ..): o + its place in ORNAMENTS, so new ones are only ever added at the end.
export const ornKey = id => 'o' + (id === 'crown' ? 99 : id === 'seed' ? 'seed' : ORNAMENTS.findIndex(q => q.id === id));
export const ornOf = key => (key === 'o99' ? CROWN : /^o\d{1,2}$/.test(key) ? ORNAMENTS[+key.slice(1)] || null : null);

// Colours, night skies and views: [day, part, id]. A part's first choice is always open, and whatever a garden already wears stays.
// ['view', n]: the n-th of the views this student's garden did not start with.
const COLOURS = [[2, 'path', 'rose'], [4, 'night', 'violet'], [6, 'wall', 'white'], [10, 'lamp', 'emerald'], [12, 'bloom', 'white'], [17, 'roof', 'emerald'], [20, 'night', 'ember'],
  [28, 'view', 0], [32, 'door', 'teal'], [36, 'rose', 'red'], [45, 'pool', 'blue'], [50, 'wall', 'honey'], [55, 'night', 'pearl'], [66, 'lamp', 'ruby'], [72, 'path', 'pale'], [78, 'bloom', 'pink'],
  [90, 'view', 1], [97, 'dome', 'copper'], [104, 'roof', 'azure'], [118, 'wall', 'rose'], [125, 'night', 'rose'], [132, 'door', 'green'], [146, 'rose', 'pink'], [153, 'pool', 'teal'], [160, 'lamp', 'sapphire'],
  [174, 'bloom', 'red'], [181, 'path', 'ochre'], [195, 'wall', 'sage'], [203, 'dome', 'silver'], [211, 'night', 'silver'], [227, 'roof', 'slate'], [235, 'view', 2], [243, 'rose', 'white'], [251, 'door', 'blue'],
  [267, 'pool', 'terracotta'], [275, 'lamp', 'violet'], [284, 'bloom', 'yellow'], [302, 'wall', 'sky'], [311, 'path', 'grey'], [330, 'roof', 'gold'], [340, 'rose', 'yellow'], [360, 'dome', 'green'],
  [372, 'door', 'red'], [384, 'lamp', 'pearl'], [410, 'pool', 'green'], [424, 'bloom', 'purple']];
const LAST = { id: 'crown', at: 452, name: 'The golden garden gate' };

const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const num = v => Math.max(0, Math.floor(+v || 0));

// The whole road for one student, nearest first: { at, kind: 'thing' | 'colour' | 'view' | 'night', name, id, part, hex }
const roads = new Map();
export function roadOfDays(uid) {
  if (roads.has(uid)) return roads.get(uid);
  const start = viewFor(uid), views = LOOKS.view.pick.filter(p => p.id !== start), list = ORNAMENTS.concat(LAST).map(o => ({ at: o.at, kind: 'thing', id: o.id, name: o.name }));
  for (const [at, part, id] of COLOURS) {
    const p = part === 'view' ? views[id] : LOOKS[part].pick.find(q => q.id === id); if (!p) continue;
    list.push({ at, kind: part === 'view' || part === 'night' ? part : 'colour', part, id: p.id, hex: p.sw || p.hex, name: part === 'view' ? `A new view: ${p.name.toLowerCase()}` : part === 'night' ? `A night sky: ${p.name.toLowerCase()}` : `${LOOKS[part].name}: ${p.name.toLowerCase()}` });
  }
  list.sort((a, b) => a.at - b.at);
  roads.set(uid, list);
  return list;
}
export const openedOf = (uid, days) => roadOfDays(uid).filter(x => x.at <= num(days));
export const nextOf = (uid, days, n) => roadOfDays(uid).filter(x => x.at > num(days)).slice(0, n || 1);
export const openedBetween = (uid, a, b) => roadOfDays(uid).filter(x => x.at > num(a) && x.at <= num(b));
// The day a colour opens: 0 = open from the start.
export function dayOf(uid, part, id) {
  if (isFirst(part, id) || (part === 'view' && id === viewFor(uid))) return 0;
  const x = roadOfDays(uid).find(q => q.part === part && q.id === id);
  return x ? x.at : 0;
}
// May this garden wear it? (what it wears already, it may keep)
export const mayWear = (uid, g, part, id) => dayOf(uid, part, id) <= num(g && g.days) || !!(g && g.look && g.look[part] === id);
export const ornamentsOf = days => ORNAMENTS.filter(o => o.at <= num(days));
export const LAST_DAY = LAST.at;

// ---------- surprise seeds ----------
// Every so often a seed no one planted lies in a pot beside the path. It opens a few garden days later into a tree that is not (yet)
// on the student's list. When each comes and what it becomes follows from the student's id, so no two gardens have the same, and nobody
// can know. Only its mark got/seed_N is saved, with the tree itself, on the day it opens (hub.js).
const POOL = ['flame', 'ginkgo', 'redbud', 'plum', 'trumpet', 'cherry', 'jacaranda', 'maple', 'mimosa', 'magnolia', 'lemon'];
export function seedDays(uid, k) {                                       // the k-th seed: { come, open }
  const s = seedOf(uid) * 0.731; let open = 1;
  for (let i = 0; ; i++) { const come = open + 4 + Math.floor(hash(s + i * 3.7) * (i ? 6 : 2)); open = come + 2 + Math.floor(hash(s + i * 5.9 + 1) * (i ? 4 : 2)); if (i === k) return { come, open }; }
}
// What waits or may open now: { n, left, of } (left 0 = it opens today), or null. got = the marks of this garden.
let seedsOn = true;                                                       // the teacher's switch (settings.js)
export const setSeeds = on => { seedsOn = !!on; };
export function seedNow(uid, g) {
  if (!seedsOn) return null;
  const days = num(g && g.days), got = (g && g.got) || {};
  for (let k = 0; k < 200; k++) {
    if (got['seed_' + k] === true) continue;
    const d = seedDays(uid, k); if (days < d.come) return null;
    return { n: k, left: Math.max(0, d.open - days), of: d.open - d.come };
  }
  return null;
}
// The tree inside it: one the garden does not have yet, as long as there is one.
export function seedKind(uid, g, k) {
  const have = new Set((g && g.trees) || []), s = seedOf(uid) * 1.317 + k * 7.1, rest = POOL.filter(t => !have.has(t)), list = rest.length ? rest : POOL;
  const own = list.filter(t => POOL.indexOf(t) < 5), from = own.length ? own : list;     // first the five that come no other way
  return from[Math.floor(hash(s) * from.length) % from.length];
}
