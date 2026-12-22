// The garden's shape and its sums: where the beds are, which land is open, how grown a tree is,
// when the garden rests. Nothing is drawn and nothing is saved here, so the student's page, the
// picture (scene.js) and the teacher's pages all use the same answers. GARDEN-HANDOFF.md explains it.
import { MILESTONES, HOUSE, total } from '../garden-art.js';
import { cleanLook } from './looks.js';
import { SIZE as ORN, ornOf } from './gifts.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const num = v => Math.max(0, Math.floor(+v || 0));

// ---------- the land ----------
// The garden is a long picture made of parts ("lands"), each SECTION_W wide, side by side from left
// to right. Things stand on beds, or anywhere on the lawn (FREE, below). A bed's number says where it is: land * 32 + row * 8 + column.
// Row 0 is nearest to the viewer. The picture is 600 high: ROW_Y is where a row's ground is, ROW_S
// how large things are drawn there (1 = full size).
export const SECTION_W = 900, MAX_SECTIONS = 24, ROWS = 4, PER = 32, VIEW_H = 600;
export const ROW_Y = [558, 489, 420, 351], ROW_S = [1, 0.83, 0.66, 0.49];
const COLS = [6, 5, 6, 2];                       // the back row keeps its middle for the land's own feature
export const BEDS_PER_LAND = 19;

// (HANDOFF.md 11.2 G1) a thing may also stand anywhere on the lawn: a number from
// FREE up is a free spot, FREE + land * 10000 + depth step (0 nearest .. 60 farthest) * 100 + step across
// (0..89, 10 units each). The numbers of the beds (0..767) mean what they always meant and are what
// things get when nobody chose. `z` is the row, with a fraction between the rows.
export const FREE = 10000, NEAR_Y = 560, STEP_Y = 3.6, STEPS = 61, ACROSS = 90;
// The lawn to the left of the palace has numbers of its own: WEST + depth step * 100 + (step across + 90), steps -30 to -1. It belongs to the first land.
export const WEST = 1000000, LEFT = -30;
export const scaleAt = y => 1 - (ROW_Y[0] - y) / 405.9;                 // how large things are at a depth: ROW_S, for any y
export function bedXY(bed) {
  if (bed >= FREE) {
    const s = Math.floor(bed / 10000) - 1, d = Math.floor((bed % 10000) / 100), y = NEAR_Y - d * STEP_Y;
    if (bed >= WEST) return { s: 0, z: (ROW_Y[0] - y) / 69, c: bed % 100, x: (bed % 100 - ACROSS) * 10, y, k: scaleAt(y), free: true };
    return { s, z: (ROW_Y[0] - y) / 69, c: bed % 100, x: s * SECTION_W + (bed % 100) * 10, y, k: scaleAt(y), free: true };
  }
  const s = Math.floor(bed / PER), z = (bed % PER) >> 3, c = bed % 8;
  const x = z === 3 ? (c === 0 ? 75 : 825) : z === 1 ? 150 + c * 150 : 75 + c * 150;
  return { s, z, c, x: s * SECTION_W + x, y: ROW_Y[z], k: ROW_S[z] };
}
export const validBed = bed => Number.isInteger(bed) && (bed >= WEST ? bed < WEST + STEPS * 100 && bed % 100 >= ACROSS + LEFT && bed % 100 < ACROSS : bed >= FREE ? bed < FREE + MAX_SECTIONS * 10000 && Math.floor((bed % 10000) / 100) < STEPS && bed % 100 < ACROSS
  : bed >= 0 && bed < MAX_SECTIONS * PER && ((bed % PER) >> 3) < ROWS && bed % 8 < COLS[(bed % PER) >> 3]);
export const bedLand = bed => (bed >= WEST ? 0 : bed >= FREE ? Math.floor(bed / 10000) - 1 : Math.floor(bed / PER));   // which land a bed or a free spot is in
export function bedsOf(s) { const out = []; for (let z = 0; z < ROWS; z++) for (let c = 0; c < COLS[z]; c++) out.push(s * PER + z * 8 + c); return out; }
// The middle of the back of each land: the house stands on the first one, a land's feature on the others.
// (y is where the foot of the palace's terrace meets the lawn. The building is deep, palace-view.js: its back wall stands at 332, on the lawn, before the arcade at 322)
export const siteXY = s => (s === 0 ? { s, x: 450, y: 366, k: 0.527 } : { s, x: s * SECTION_W + 450, y: 372, k: 0.56 });
// The house is drawn a little larger than its place in the distance asks: it is the heart of the first land.
export const HOUSE_SCALE = 1.34;

// The first land is there from the start; each milestone opens the next and builds its feature there.
export const LANDS = [{ id: 'court', name: 'The courtyard', at: 0 }].concat(MILESTONES.map(m => ({ id: m.id, name: m.name, at: m.at })));
export const landOf = s => LANDS[s] || { id: 'orchard', name: 'The far orchard', at: 150 + (s - LANDS.length + 1) * 30 };

// ---------- the things that stand on beds ----------
const TYPES = [['t', 'tree'], ['l', 'lantern'], ['f', 'fountain'], ['r', 'rose']];
export const keyOf = (type, i) => TYPES.find(t => t[1] === type)[0] + i;
const count = (g, type) => (type === 'tree' ? (Array.isArray(g && g.trees) ? g.trees.length : 0) : num(g && g[type + 's']));

// Every placed thing, always in the same order: { key, type, i, kind } (kind only for trees).
export function things(g) {
  const out = [];
  for (const [p, type] of TYPES) for (let i = 0, n = count(g, type); i < n; i++) out.push({ key: p + i, type, i, kind: type === 'tree' ? g.trees[i] : type });
  return out;
}

// How many lands are open: one for each milestone reached, and always enough beds for everything.
export function sections(g) {
  const sum = total(g);
  let n = LANDS.filter(l => l.at <= sum).length;
  if (sum > 150) n += Math.floor((sum - 150) / 30);
  for (const id of cleanPlan(g && g.plan)) n = Math.max(n, PLACES[id].s + 1);      // a building that was chosen opens the way to its land
  return clamp(Math.max(n, Math.ceil((things(g).length + 4) / (BEDS_PER_LAND - 2))), 1, MAX_SECTIONS);
}
// A land can be open before its feature is built (when beds were needed early).
export const built = (g, s) => s === 0 || total(g) >= landOf(s).at;
// The next land, for the sign in the mist: { id, name, need } or null when all are open.
export function nextLand(g) {
  const n = sections(g);
  if (n >= MAX_SECTIONS) return null;
  const l = landOf(n);
  return { id: l.id, name: l.name, need: Math.max(1, l.at - total(g)) };
}

// Where a kind of thing goes when nobody chose: each kind has its own beds in every land, in an
// order that keeps the view of the house and the features open. [row, column]
const POOL = {
  lantern: [[0, 0], [0, 5]],
  fountain: [[1, 2]],
  rose: [[2, 0], [2, 5]],
  tree: [[1, 1], [1, 3], [3, 0], [3, 1], [2, 1], [2, 4], [1, 0], [1, 4], [0, 1], [0, 4], [0, 2], [0, 3], [2, 2], [2, 3]],
};
// a bed whose place belongs to a building: nothing is planted there
export const underBuilding = b => { const p = bedXY(b); return onBuilding(p.x, p.y, 22); };
// taken: the beds and free spots in use, with what stands there (a Map from number to type). A bed too
// near to something on a free spot is passed over; if no bed is left, any spot on the lawn will do.
function firstFree(type, open, taken) {
  const on = [...taken].filter(([b]) => b >= FREE).map(([b, t]) => spotOf(b, t)), ok = b => !taken.has(b) && !underBuilding(b) && clearOf(spotOf(b, type), on);
  for (let s = 0; s < open; s++) for (const [z, c] of POOL[type]) { const b = s * PER + z * 8 + c; if (ok(b)) return b; }
  for (let s = 0; s < open; s++) for (const b of bedsOf(s)) if (ok(b)) return b;
  return nearestSpot(450, 489, type, [...taken].map(([b, t]) => spotOf(b, t)), open);
}

// ---------- standing anywhere on the lawn (HANDOFF.md 11.2 G1) ----------
// The stream of the second land, from the back wall to the front: points [x, y] in the land, with the way across it.
export const STREAM = (() => {
  const P = [[430, 314], [436, 340], [450, 366], [458, 384], [486, 399], [542, 409], [598, 423], [628, 444], [652, 462], [674, 486], [702, 510], [730, 532], [752, 556], [772, 580], [794, 612]], out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    for (let k = 0; k < 5; k++) { const t = k / 5, a = t * t, b = a * t; out.push([0.5 * (2 * p1[0] + (p2[0] - p0[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * a + (3 * p1[0] - p0[0] - 3 * p2[0] + p3[0]) * b), 0.5 * (2 * p1[1] + (p2[1] - p0[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * a + (3 * p1[1] - p0[1] - 3 * p2[1] + p3[1]) * b)]); }
  }
  out.push(P[P.length - 1]);
  return out.map((p, i) => { const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; return { x: p[0], y: p[1], nx: -dy / d, ny: dx / d }; });
})();
// The low lights of the land of path lights: [across from its middle, y]. scene.js draws them.
export const PATH_LIGHTS = [[-36, 404], [36, 404], [-40, 446], [40, 446], [-112, 489], [112, 489], [-44, 534], [44, 534], [-300, 573], [-150, 573], [150, 573], [300, 573]];
// How much room a thing keeps to its neighbours (GAP, added for the two) and to paths and water (FOOT), in units at full size.
export const GAP = { tree: 23, rose: 19, lantern: 15, fountain: 50 };
const FOOT = { tree: 31, rose: 25, lantern: 10, fountain: 58 };
for (const id of Object.keys(ORN)) { GAP[id] = ORN[id][0] * 0.55 + 3; FOOT[id] = ORN[id][0] * 0.8; }      // the ornaments of the road of days (gifts.js)
const KIND = { t: 'tree', l: 'lantern', f: 'fountain', r: 'rose' }, typeOf = key => KIND[key.charAt(0)] || (ornOf(key) || {}).id || 'tree';      // what a saved key stands for
const spotOf = (b, type) => { const p = bedXY(b); return { x: p.x, y: p.y, r: GAP[type] || 23 }; };
export const FEATURE = { tiles: [236, 400], fountain: [200, 398], court: [355, 417] };   // a land's own feature: half its width, and the y of its front edge; in the first land the palace (PALACE below)
const FEATURE_ELSE = [130, 392];
// Far enough from every other thing? The ground is seen from the side, so a step back counts for more than one across.
function clearOf(p, others) {
  for (const o of others) { const d = p.r + o.r, dx = p.x - o.x; if (dx > d || dx < -d) continue; const dy = (p.y - o.y) / (0.45 * scaleAt((p.y + o.y) / 2)); if (dx * dx + dy * dy < d * d) return false; }
  return true;
}
// May a thing's foot be at (x within land s, y)? Not on a path, the stream, the pool, the land's own feature or the
// palace, nor where one of the other buildings stands or may come (PLACES), nor over the garden's name.
export function onLawn(s, x, y, type, open) {
  const k = scaleAt(y), f = FOOT[type] || 31, id = landOf(s).id, dx = Math.abs(x - 450), down = f * 0.27 * k;
  if (y < NEAR_Y - (STEPS - 1) * STEP_Y - 0.1 || y > NEAR_Y + 0.1 || (s === 0 && x < Math.max(LEFT * 10, -30 - 150 / k)) || (s === open - 1 && x > 850)) return false;
  if (dx < 21 + f && y > (id === 'stream' ? 466 : 380) - down) return false;                                      // the path down the middle
  if (Math.pow(dx / (80 + f), 2) + Math.pow((y - 489) / (20 + down), 2) < 1) return false;                      // its round
  const [half, front] = FEATURE[id] || FEATURE_ELSE;
  if (dx < half + f * 0.6 && y < front + down * 0.6) return false;
  if (onBuilding(s * SECTION_W + x, y, f * 0.8)) return false;
  if (s === 0 && x > 450 && x < 596 + f * 0.5 && y > 440 && y < 466) return false;                              // the sign with the garden's name
  if (id === 'stream') for (const p of STREAM) if (Math.abs(p.x - x) < 24 + f * 0.8 && Math.abs(p.y - y) < 8 + down) return false;
  if (id === 'lights') for (const [lx, ly] of PATH_LIGHTS) if (Math.abs(450 + lx - x) < 12 + f * 0.7 && Math.abs(ly - y) < 4 + down * 0.7) return false;
  return true;
}
// The allowed spot nearest to a wish (x in the whole garden, y), as it looks on the screen; -1 only when the whole lawn
// is full. others = [{ x, y, r }] (spotsOf). A fountain may also stand in the round of a path, where the paths were made for it.
export function nearestSpot(x, y, type, others, open) {
  y = clamp(y, NEAR_Y - (STEPS - 1) * STEP_Y, NEAR_Y);
  const r = GAP[type] || 23, wide = open * ACROSS, X0 = clamp(Math.round(x / 10), LEFT, wide - 1), D0 = Math.round((NEAR_Y - y) / STEP_Y);
  let best = -1, bd = Infinity;
  if (type === 'fountain') for (let s = 0; s < open; s++) { const b = s * PER + 10, p = bedXY(b), d = Math.pow((p.x - x) * p.k, 2) + Math.pow(p.y - y, 2); if (d < 4900 && d < bd && clearOf({ x: p.x, y: p.y, r }, others)) { best = b; bd = d * 0.2; } }
  for (let j = 0; j < STEPS && Math.pow((j - 0.5) * STEP_Y, 2) < bd; j++) for (const d of j ? [D0 - j, D0 + j] : [D0]) {
    if (d < 0 || d >= STEPS) continue;
    const yy = NEAR_Y - d * STEP_Y, k = scaleAt(yy), ey = (yy - y) * (yy - y);
    for (let i = 0; i < wide - LEFT; i++) {
      if (ey + Math.pow(Math.max(0, i - 0.5) * 10 * k, 2) >= bd) break;
      for (const a of i ? [X0 - i, X0 + i] : [X0]) {
        if (a < LEFT || a >= wide) continue;
        const c = ey + Math.pow((a * 10 - x) * k, 2), s = Math.max(0, Math.floor(a / ACROSS)); if (c >= bd) continue;
        if (onLawn(s, (a - s * ACROSS) * 10, yy, type, open) && clearOf({ x: a * 10, y: yy, r }, others)) { best = a < 0 ? WEST + d * 100 + a + ACROSS : FREE + s * 10000 + d * 100 + (a - s * ACROSS); bd = c; }
      }
    }
  }
  return best;
}
// What stands in a garden, for nearestSpot and clearOf: where = layout(g); `but` = the key of a thing to leave out (the one being moved).
export const spotsOf = (g, where, but) => [...where].filter(([k]) => k !== but).map(([k, b]) => spotOf(b, typeOf(k)));
// Where a thing really goes when a place was asked for: the place itself if it can be used (in an open land, on the
// lawn, not exactly where something else is), else the nearest that can. The picture has kept the distances already.
export function settleBed(g, bed, type, key, open) {
  const where = layout(g); open = open || sections(g);
  if (!validBed(bed) || bedLand(bed) >= open) return -1;
  const p = bedXY(bed), same = [...where].some(([k, b]) => b === bed && k !== key);
  return !same && !underBuilding(bed) && (bed < FREE || onLawn(p.s, p.x - p.s * SECTION_W, p.y, type, open)) ? bed : nearestSpot(p.x, p.y, type, spotsOf(g, where, key), open);
}

// Where everything stands: a Map from key ('t0', 'l1', ...) to bed. A place the student chose
// (g.bed[key]) is kept; anything without one gets a place of its own that does not move later.
export function layout(g) {
  const open = sections(g), all = things(g), where = new Map(), taken = new Map(), chosen = (g && g.bed) || {};
  for (const t of all) { const b = +chosen[t.key]; if (validBed(b) && bedLand(b) < open && !taken.has(b) && !underBuilding(b)) { where.set(t.key, b); taken.set(b, t.type); } }
  // the ornaments the student moved (the others find a place of their own: ornaments.js)
  for (const k of Object.keys(chosen)) { const q = ornOf(k), b = +chosen[k]; if (q && q.at <= num(g.days) && validBed(b) && bedLand(b) < open && !taken.has(b) && !underBuilding(b)) { where.set(k, b); taken.set(b, q.id); } }
  for (const t of all) if (!where.has(t.key)) { const b = firstFree(t.type, open, taken); if (b >= 0) { where.set(t.key, b); taken.set(b, t.type); } }
  return where;
}
export function freeBeds(g) {
  const taken = new Set(layout(g).values()), out = [];
  for (let s = 0, open = sections(g); s < open; s++) for (const b of bedsOf(s)) if (!taken.has(b) && !underBuilding(b)) out.push(b);
  return out;
}
// The bed to offer for a new thing of this type ('tree', 'lantern', 'fountain', 'rose'); -1 if the garden is full.
export function suggestBed(g, type) { const where = layout(g); return firstFree(type, sections(g), new Map([...where].map(([k, b]) => [b, typeOf(k)]))); }

// ---------- the road of the house (HANDOFF.md 10.2 PART 1B) ----------
// Saved: g.house 0..12 (the first chapter, exactly as it always was), g.parts = how many more parts
// finished homework has brought since the house was first finished, g.plan = the buildings in the
// order the student chose them (plan/0, plan/1, ...). Everything else is worked out from these here.
// The parts fill the house's second chapter first, then each chosen building in turn. Parts that come
// while nothing is chosen WAIT (they are counted, never lost) and are built as soon as one is chosen.
// When everything is built, each further part is a small pot of flowers. Never rename or remove an id.
export const SECOND = ['The upper halls', 'The carved screens', 'The coloured glass', 'The left tower', 'The right tower', 'The wooden bay windows', 'The tower domes', 'The left wing', 'The right wing', 'The tiled roofs', 'The hanging lamps', 'The bands of tiles',
  'The left dome', 'The right dome', 'The balconies', 'The roof kiosks', 'The crown of the walls', 'The left pavilion', 'The right pavilion', 'The pavilion domes', 'The marble floor', 'The cypress pots', 'The fountains in the pools', 'The climbing roses', 'The roof gardens',
  'The great tile panel', 'The gold edges', 'The lights of the palace'];      // what each brings: palace-parts.js (P)
export const HOUSE_ALL = 12 + SECOND.length;                            // the palace with both its chapters: stages 1 to 40
export const PALACE = { half: 380, front: 417, back: 332, high: 388 };       // the ground it needs in land 0: so far to each side of x = 450, down to this y; high in its own units (times HOUSE_SCALE)
export const BUILDS = [
  { id: 'pavilion', name: 'The garden pavilion', say: 'An open place to sit, with arches, cushions and lamps.', parts: ['The stone platform', 'The pillars and arches', 'The roof', 'The carved rail', 'The lamps and cushions'] },
  { id: 'library', name: 'The library', say: 'A tall window of coloured glass, with shelves of books behind it.', parts: ['The foundation', 'The walls', 'The tall window', 'The shelves of books', 'The roof', 'The reading bench'] },
  { id: 'gate', name: 'The gate house', say: 'A great arch with wooden gates and a room above it.', parts: ['The two piers', 'The great arch', 'The wooden gates', 'The upper room', 'The roofs and lamps'] },
  { id: 'orangery', name: 'The orangery', say: 'A house of glass where orange trees grow.', parts: ['The low wall', 'The white frame', 'The glass walls', 'The glass roof', 'The orange trees', 'The lamps inside'] },
  { id: 'wheel', name: 'The water wheel', say: 'A great wooden wheel that lifts water and turns all day.', parts: ['The stone basin', 'The stone tower', 'The great wheel', 'The clay jars', 'The flowing water'] },
];
// Where each of them stands: in the land it belongs to, with room round it (the wheel by the stream, the gate house over the path of the
// arched wall ...). w: half the ground it takes, up: how far back that ground goes. Their size follows the depth as everything does.
export const PLACES = { wheel: [1, 236, 408], orangery: [2, 706, 392], gate: [4, 450, 372], library: [5, 182, 396], pavilion: [6, 706, 424] };
for (const id of Object.keys(PLACES)) { const [s, x, y] = PLACES[id], k = scaleAt(y); PLACES[id] = { id, s, x: s * SECTION_W + x, y, k, w: ({ wheel: 124, orangery: 112, gate: 100, library: 98, pavilion: 104 })[id] * 1.34, up: 36 * k / 0.6 }; }
export const BUILD_SCALE = HOUSE_SCALE;                                 // like the house, a little larger than its distance asks
// Is (x in the whole garden, y) on the ground of one of them, or so near that it would stand before its front? pad: how much room more
export const onBuilding = (x, y, pad) => Object.values(PLACES).some(p => Math.abs(x - p.x) < p.w + pad && y > p.y - p.up - pad * 0.2 && y < p.y + 10 + pad * 0.35);
export const ROAD_HOMEWORKS = 10 + SECOND.length + BUILDS.reduce((n, b) => n + b.parts.length, 0);   // homeworks from nothing to everything built (the first one builds three parts)
export function cleanPlan(plan) {                                       // the chosen buildings, in order, each once
  const v = plan && typeof plan === 'object' ? plan : {}, out = [];
  for (const i of Object.keys(v).map(Number).filter(n => n >= 0).sort((a, b) => a - b)) if (BUILDS.some(b => b.id === v[i]) && out.indexOf(v[i]) < 0) out.push(v[i]);
  return out;
}
export function road(g) {
  const house = Math.min(12, num(g && g.house)), parts = house < 12 ? 0 : num(g && g.parts), second = Math.min(SECOND.length, parts);
  let left = parts - second;
  const plan = cleanPlan(g && g.plan), builds = plan.map((id, i) => { const b = BUILDS.find(x => x.id === id), n = Math.min(b.parts.length, left); left -= n; return { i, id, name: b.name, parts: b.parts, n, of: b.parts.length, spot: PLACES[id] }; });
  const now = builds.find(b => b.n < b.of) || null, over = second >= SECOND.length && !now, rest = over ? BUILDS.filter(b => plan.indexOf(b.id) < 0) : [];
  return { house, second, stage: house + second, builds, now,             // now: the building being built
    choose: rest.map(b => b.id),                                        // not empty: the student is to choose the next one
    waiting: rest.length ? left : 0,                                    // parts that came before a choice was made
    pots: over && !rest.length ? left : 0,                              // everything built: the small things since
    built: house + parts - (over && !rest.length ? left : 0) - (rest.length ? left : 0), all: 12 + SECOND.length + BUILDS.reduce((n, b) => n + b.parts.length, 0), done: over && !rest.length };
}
export const housePart = n => HOUSE.concat(SECOND)[n - 1] || 'A new part';   // the name of the palace's n-th part, 1 to 40
// What the next finished homework brings: kind 'house' (stage), 'build' (id, stage, of), 'choose' (nothing chosen yet) or 'pot'
export function nextPart(g) {
  const r = road(g), b = r.now;
  if (r.stage < HOUSE_ALL) { const stage = r.stage === 0 ? 3 : r.stage + 1; return { kind: 'house', stage, name: housePart(stage) }; }
  return b ? { kind: 'build', id: b.id, of: b.name, stage: b.n + 1, name: b.parts[b.n] } : r.choose.length ? { kind: 'choose', name: 'A new building' } : { kind: 'pot', name: 'A pot of flowers' };
}
// The films of the road between two states of a garden (hub.js): the house, each building, the small pots.
export function roadFilms(a, b) {
  const A = road(a), B = road(b), out = [], lower = s => s.charAt(0).toLowerCase() + s.slice(1);
  if (B.stage > A.stage) out.push({ type: 'house', from: A.stage, stage: B.stage, title: A.stage === 0 ? 'Your palace has begun' : `Your palace grows: ${lower(housePart(B.stage))}` });
  for (const x of B.builds) {
    const was = A.builds.find(y => y.id === x.id), from = was ? was.n : 0;
    if (x.n > from) out.push({ type: 'build', i: x.i, id: x.id, from, stage: x.n, title: x.n >= x.of ? `${x.name} is finished` : `${x.name}: ${lower(x.parts[x.n - 1])}` });
  }
  if (B.pots > A.pots) out.push({ type: 'pot', i: A.pots, n: B.pots - A.pots, title: B.pots - A.pots === 1 ? 'A pot of flowers for your garden' : `${B.pots - A.pots} pots of flowers for your garden` });
  return out;
}

// ---------- growing ----------
// g.days counts the different days on which the student did something; g.born[i] is that count on
// the day tree i was planted. A tree planted before this was added has no number and is full grown.
// stage: 0 young, 1 full grown, 2 in blossom, 3 in fruit.
export function growth(g, i) {
  const born = g && g.born ? g.born[i] : null, age = born == null ? 99 : Math.max(0, num(g.days) - num(born)) + num(g.water && g.water[i]);      // each watering (a further deed of a day) is worth a day
  return { age, g: Math.min(1, 0.6 + 0.08 * age), bloom: clamp((age - 7) / 2), fruit: clamp((age - 13) / 2), stage: age >= 14 ? 3 : age >= 8 ? 2 : age >= 5 ? 1 : 0 };
}
// How many trees look different today than they did the day before (for "your garden grew").
export function grewToday(g) {
  let n = 0;
  for (let i = 0, len = count(g, 'tree'); i < len; i++) { const b = g.born ? g.born[i] : null; if (b == null) continue; const age = num(g.days) - num(b) + num(g.water && g.water[i]); if (age >= 1 && age <= 15) n++; }
  return n;
}

// ---------- resting ----------
// 0 = cared for, 1 = fully at rest. The garden starts to rest after seven whole days with nothing
// done, and only while there were goals to do: o = { last: 'YYYY-MM-DD' (the latest day something
// was done), weekAt (when the teacher set the week), resume (when a pause ended), pause (the
// teacher paused resting), goals (there are goals now), grown (there is something in the garden) }.
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function restLevel(o, today = new Date()) {
  if (!o || o.pause || !o.goals || !o.grown) return 0;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(o.last || ''), last = m ? new Date(+m[1], +m[2] - 1, +m[3], 12).getTime() : 0;
  const since = Math.max(last, +o.weekAt || 0, +o.resume || 0);
  if (!since) return 0;
  return clamp((today.getTime() - since) / 86400000 - 7, 0, 3) / 3;
}

// ---------- showing ----------
// A copy of the garden that is safe to show to others: what stands where, and nothing about which
// days were ticked (the rules in database.rules.json refuse ticks, got, own and deed in it). also the garden's name, the favourite (a key such as 't3')
// and how it is to be shown ('rise', 'set' or 'night'), when there are any; never the words of a deed (g.deed).
export const cleanName = v => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, 24).trim() : '');
export const cleanFav = v => (typeof v === 'string' && /^[tlfr](0|[1-9]\d{0,3})$/.test(v) ? v : '');
export const WHEN = ['rise', 'set', 'night'];
export const cleanWhen = v => (WHEN.indexOf(v) >= 0 ? v : '');
export function snapshot(g) {
  g = g || {};
  const out = { trees: (Array.isArray(g.trees) ? g.trees : []).slice(0, 400), bed: Object.assign({}, g.bed), born: Object.assign({}, g.born), days: num(g.days), home: num(g.home),
    house: num(g.house), lanterns: num(g.lanterns), fountains: num(g.fountains), flowers: num(g.flowers), roses: num(g.roses), look: cleanLook(g.look) };
  const name = cleanName(g.name), fav = cleanFav(g.fav), when = cleanWhen(g.when);
  if (num(g.parts)) out.parts = num(g.parts);                             // the house's second chapter and the other buildings (road)
  if (cleanPlan(g.plan).length) out.plan = cleanPlan(g.plan);
  if (g.water && Object.keys(g.water).length) out.water = Object.assign({}, g.water);
  if (name) out.name = name;
  if (fav) out.fav = fav;
  if (when) out.when = when;
  return out;
}
