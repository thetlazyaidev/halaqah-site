// The class garden: one garden the whole class grows together. Every tick and every finished task by anyone adds one to
// commons/n (hub.js addTile), and the garden is worked out from that number alone: nobody's name or share is kept anywhere.
// It grows fast at first and then more slowly, so that a small class has years of it.
import { TREES, SEED_TREES, treeOf } from '../garden-art.js';
import { BUILDS } from './model.js';

const at = (n, k, p) => Math.floor(k * Math.pow(Math.max(0, n), p) + 1e-9);
const treesOf = n => Math.min(390, at(n, 1.05, 0.62)), partsOf = n => Math.min(67, at(n, 0.62, 0.5));
const pickFrom = (i, n) => { const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return Math.floor((x - Math.floor(x)) * n); };
export function classGarden(n) {
  n = Math.max(0, Math.floor(+n || 0));
  const T = treesOf(n), P = partsOf(n), root = k => at(n, k, 0.5), trees = [], born = {}, days = at(n, 1, 0.65);
  for (let i = 0; i < T; i++) { const open = TREES.filter(t => t.at <= i); trees.push(i % 21 === 20 ? SEED_TREES[(i / 21 | 0) % SEED_TREES.length].id : i % 4 === 3 ? open[open.length - 1].id : open[pickFrom(i, open.length)].id); }
  for (let i = Math.max(0, T - 3); i < T; i++) born[i] = Math.max(0, days - 1 - (T - 1 - i) * 3);       // the newest ones are still young
  return { trees, born, days, house: Math.min(12, P), parts: Math.max(0, P - 12), plan: BUILDS.slice(0, 8).map(b => b.id), lanterns: root(0.3), fountains: root(0.1), roses: root(0.26), flowers: root(0.4), bed: {}, water: {}, look: { view: 'hills' } };
}
// What comes next in it: { what, left, from, to } ('tree' or 'part', whichever is nearer)
export function nextInClass(n) {
  const go = f => { const now = f(n); let a = n, b = n; while (f(b) === now && b < n + 4000) b++; while (a > 0 && f(a - 1) === now) a--; return [a, b, f(b) > now]; };
  const t = go(treesOf), p = go(partsOf), best = p[2] && p[1] <= t[1] + 6 ? ['part', p] : t[2] ? ['tree', t] : p[2] ? ['part', p] : null;
  return best ? { what: best[0], left: best[1][1] - n, from: best[1][0], to: best[1][1] } : null;
}

// ---------- the bay (lake.js): the scene of the class garden ----------
// What opens there, and after how many good deeds of the whole class together. Quick at first, then slower: a class that ticks twenty
// a day has a year of it, one that ticks ten has two. Nothing here stands in a student's garden.
// The order is also the number of each thing in the painting (app/lab/class-brush.html): never change it without painting again.
export const LAKE = [
  ['bay', 'the bay', 0], ['flowers', 'the wildflowers', 5], ['path', 'the footpath', 15], ['rowboat', 'the rowing boat', 30], ['bridge', 'the stone footbridge', 50], ['walls', 'the dry stone walls', 80],
  ['falls', 'the waterfall', 120], ['jetty', 'the jetty', 175], ['house', 'the house on the island', 250], ['barn', 'the red barn', 340], ['fishing', 'the fishing boat', 450],
  ['village', 'the village by the water', 590], ['spring', 'the hot spring', 760], ['cliffhome', 'the home in the cliff', 970], ['steps', 'the cliff steps and a hidden beach', 1220], ['fields', 'the terraced fields', 1520],
  ['plane', 'the little plane', 1880], ['windows', 'lights in the windows', 2250], ['balloons', 'the hot-air balloons', 2650], ['smoke', 'smoke from the mountain', 3100], ['ship', 'the ship on the sea', 3650], ['shimmer', 'water that shimmers at night', 4350], ['lava', 'the glow of the volcano', 5200],
].map(([id, name, at]) => ({ id, name, at }));
export function lakeOf(n) { n = Math.max(0, Math.floor(+n || 0)); const i = LAKE.findIndex(s => s.at > n); return { open: i < 0 ? LAKE : LAKE.slice(0, i), next: i < 0 ? null : { ...LAKE[i], left: LAKE[i].at - n, from: LAKE[i - 1].at } }; }
