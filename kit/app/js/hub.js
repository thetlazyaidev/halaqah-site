// The student's homework hub: what a goal counts as, what earns what in the garden, and saving it.
// The page itself is view-portal.js. The layout of the data is in hub-brief (classroom/..., tally,
// garden/UID); database.rules.json decides who may write what, and every write here keeps to it.
//
// Nothing is ever given twice: each reward is written together with its mark in garden/UID/got
// (hw_GOAL, heard_GOAL, day_DATE, week_WEEK), and every count is written as a whole number worked
// out from the garden as it was read just before, so two tabs or two phones giving the same reward
// at the same moment write the same thing. Tabs in one browser also take turns (navigator.locks).
//
// words: class
// The titles and lines of the celebrations and films below are the student page's (i18n.js); what is SAVED (WHY, said()) stays English.
//
// The new garden (GARDEN-HANDOFF.md, 3.2): every thing gets its bed when it is made (bed/t0, l0, f0, r0),
// a tree remembers the day count it was planted on (born/i), and days/last count the different days
// on which something was done. Each reward also gives a list of FILMS (3.4) for the picture to play.
import { db } from './db.js';
import { TREES, treeOf, HOUSE, MILESTONES, total } from './garden-art.js';
import { validBed, things, layout, sections, landOf, suggestBed, settleBed, grewToday, restLevel, snapshot, cleanName, cleanFav, cleanWhen, cleanPlan, road, roadFilms, nextPart } from './garden/model.js';
import { LOOKS, cleanLook, isFirst } from './garden/looks.js';
import { openedBetween, seedNow, seedKind, seedDays, ornOf } from './garden/gifts.js';
import { t, tn } from './i18n.js';
import { nm, low, giftName } from './class-words.js';

export const C = (...p) => ['classroom', ...p].join('/');
export const MAX_OWN = 3;

const two = n => String(n).padStart(2, '0');
// The phone's own date, as the garden keeps it: 2026-12-13.
export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };

// ---------- the garden as it comes back from the database ----------

const num = v => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0);
const obj = v => (v && typeof v === 'object' ? v : {});
// Trees come back as a list (or, rarely, as numbered keys): the order of planting.
export const treeList = t => (Array.isArray(t) ? t.filter(Boolean) : Object.keys(obj(t)).map(Number).filter(n => n >= 0).sort((a, b) => a - b).map(k => t[k]).filter(Boolean));
const nextTree = t => (Array.isArray(t) ? t.length : Object.keys(obj(t)).reduce((m, k) => Math.max(m, +k + 1 || 0), 0));

const DAY = /^\d{4}-\d{2}-\d{2}$/;
// The latest day with a tick, for a garden saved before `last` existed.
function lastTick(ticks) {
  let best = '';
  for (const g of Object.values(obj(ticks))) for (const d of Object.keys(obj(g))) if (g[d] === true && DAY.test(d) && d > best) best = d;
  return best;
}
const beds = b => { const out = {}; for (const [k, v] of Object.entries(obj(b))) if (/^[tlfro]\d{1,3}$/.test(k) && validBed(+v)) out[k] = +v; return out; };
const waters = b => { const out = {}; for (const [k, v] of Object.entries(obj(b))) if (/^\d{1,3}$/.test(k) && num(v)) out[k] = num(v); return out; };
const borns = b => { const out = {}; for (const [k, v] of Object.entries(obj(b))) if (/^\d{1,3}$/.test(k) && Number.isFinite(+v) && +v >= 0) out[k] = Math.floor(+v); return out; };

export function cleanGarden(raw) {
  const r = obj(raw);
  return { trees: treeList(r.trees), house: num(r.parts) ? 12 : Math.min(12, num(r.house)), lanterns: num(r.lanterns), fountains: num(r.fountains), flowers: num(r.flowers),
    roses: num(r.roses), bed: beds(r.bed), born: borns(r.born), water: waters(r.water), days: num(r.days), last: DAY.test(r.last || '') ? r.last : lastTick(r.ticks), home: num(r.home),
    gifts: num(r.gifts), look: cleanLook(r.look), ticks: obj(r.ticks), got: obj(r.got), own: obj(r.own),
    // (HANDOFF.md 10.2 P1): the garden's name, the favourite, how it is shown at the halaqah, and the deed each tree was planted for
    name: cleanName(r.name), fav: cleanFav(r.fav), when: cleanWhen(r.when), deed: deeds(r.deed),
    // PART 1B: what homework has built since the house's first twelve parts, and the buildings chosen, in order (garden/model.js road)
    parts: num(r.parts), plan: cleanPlan(r.plan) };
}
// How many finished homeworks have their mark in this garden.
const homeworks = got => Object.keys(got).filter(k => k.startsWith('hw_') && got[k] === true).length;
// deed/{key} = { w: words, at: when }: what grew or brought a thing, private to the student, never in what is offered to
// show. key: i = tree i (the goal's words) also l{i} a lantern (the recitation's title),
// f{i} a fountain, r{i} a rose, p{j} the j-th flowers (w only says what kind of day it was: WHY), h{n} the n-th part
// homework has built, counted from the first (house + parts, then the pots; the homework's title).
export const WHY = { seed: 'A surprise seed', week: 'Every goal of the week', day: 'Every goal of the day', came: 'Coming to the halaqah' };
const said = (w, at) => ({ w: String(w || '').replace(/\s+/g, ' ').trim().slice(0, 80).trim() || 'Homework', at: at || db.now() });
const deeds = d => { const out = {}; for (const [k, v] of Object.entries(obj(d))) if (/^[lfrph]?\d{1,4}$/.test(k) &&v && typeof v.w === 'string' && v.w && Number.isFinite(+v.at)) out[k] = { w: v.w.slice(0, 80), at: +v.at }; return out; };

// ---------- halaqah roses: what the garden shows follows the teacher ----------
// A rose comes for a halaqah day in classroom/came/UID (the student joined the lesson on their own phone,
// DATE = the lesson's code; or, earlier, the teacher ticked them, DATE = true), or for a
// halaqah the teacher counted by hand (classroom/roses/UID = how many; the garden counts those it has
// planted in `gifts`, a saved name kept as it was). Stored counts never go down. What is SHOWN leaves
// out a rose whose day the teacher removed, and hand-counted ones above the teacher's number now; it
// comes back if the teacher restores it.
const cameOk = v => v === true || (typeof v === 'string' && /^[A-Z]{5}$/.test(v));
export function rosesHidden(G, came, given) {
  const c = obj(came);
  let n = 0;
  for (const k of Object.keys(obj(G.got))) if (k.startsWith('came_') && G.got[k] === true && !cameOk(c[k.slice(5)])) n++;
  n += Math.max(0, num(G.gifts) - num(given));
  return Math.min(num(G.roses), n);
}
// The garden as the picture (and the big-screen copy) is given it: the roses shown are the newest ones,
// and every thing keeps the bed it stands on now. hide = rosesHidden(...).
export function forPicture(G, hide) {
  if (!hide) return G;
  const out = Object.assign({}, G, { roses: G.roses - hide, bed: {} });
  for (const [k, b] of layout(G)) {
    if (k.charAt(0) !== 'r') out.bed[k] = b;
    else if (+k.slice(1) >= hide) out.bed['r' + (+k.slice(1) - hide)] = b;
  }
  // a favourite rose is numbered as the picture numbers it (a hidden one is no favourite while it is hidden)
  if (G.fav && G.fav.charAt(0) === 'r') out.fav = +G.fav.slice(1) >= hide ? 'r' + (+G.fav.slice(1) - hide) : '';
  return out;
}
// The same garden counted as the picture counts it (hidden roses left out), for the sums only: which lands are open,
// which milestones are reached. A land's film and its milestone card must ask this, never the saved count, or a film
// could name a land the picture keeps closed (A7). came, given: as rosesHidden takes them; when either is
// not known (a caller with no ctx), nothing is hidden, as before.
const shownOf = (x, came, given) => { if (came == null || given == null) return x; const h = rosesHidden(x, came, given); return h ? Object.assign({}, x, { roses: x.roses - h }) : x; };

// (HANDOFF.md 10.2 P1): the garden's name (at most 24 letters; empty removes it), the
// favourite (a saved key such as 't3'; '' removes it) and how it is shown at the halaqah ('rise', 'set',
// 'night'; '' = as it is at that moment). Each lives only in garden/UID; the offered copy carries it (snapshot).
export function setGardenName(uid, name) { const n = cleanName(name); return (n ? db.set(`garden/${uid}/name`, n) : db.remove(`garden/${uid}/name`)).then(() => n); }
export function setFav(uid, key) { const k = cleanFav(key); return (k ? db.set(`garden/${uid}/fav`, k) : db.remove(`garden/${uid}/fav`)).then(() => k); }
export function setWhen(uid, when) { const w = cleanWhen(when); return (w ? db.set(`garden/${uid}/when`, w) : db.remove(`garden/${uid}/when`)).then(() => w); }

// The student's colours for their garden (garden/looks.js): only the id is saved; the first choice is no key at all
// (except for `view`, which has no first choice: whatever is chosen is saved).
export function setLook(uid, key, id) {
  if (!LOOKS[key] || !LOOKS[key].pick.some(p => p.id === id)) return Promise.resolve(false);
  const p = `garden/${uid}/look/${key}`;
  return (isFirst(key, id) ? db.remove(p) : db.set(p, id)).then(() => true);
}

// How much the garden rests now (0 to 1): see restLevel in garden/model.js. cg = classroom/garden.
export function restOf(G, ctx) {
  const cg = obj(ctx.cgarden);
  return restLevel({ last: G.last, weekAt: ctx.week && ctx.week.at, resume: cg.resume, pause: cg.pause === true,
    goals: weekGoals(ctx.goals, ctx.week).length > 0, grown: things(G).length > 0 || G.house > 0 });
}

// Tree kinds open to a garden with n trees, and the next one still closed (or null).
export const openTrees = n => TREES.filter(t => t.at <= n);
export const nextTreeKind = n => TREES.find(t => t.at > n) || null;

// ---------- goals ----------

const KINDS = { do: 1, write: 1, game: 1, mem: 1 };
const byPos = (a, b) => (a.pos || 0) - (b.pos || 0) || (a.at || 0) - (b.at || 0);

// The teacher's goals for the current week, in order. Closed ones are left out: they cannot be done.
export function weekGoals(goals, week) {
  const wid = week && week.id;
  if (!wid) return [];
  return Object.entries(obj(goals)).filter(([, g]) => g && KINDS[g.k] && g.w === wid && g.open === true)
    .map(([gid, g]) => ({ ...g, gid, times: g.k === 'do' ? Math.max(1, Math.min(7, num(g.times) || 1)) : 1 })).sort(byPos);
}

// The student's own goals, as 'do' goals.
export const ownGoals = G => ['own1', 'own2', 'own3'].filter(k => G.own[k] && G.own[k].title)
  .map(k => ({ gid: k, k: 'do', own: true, title: String(G.own[k].title), times: Math.max(1, Math.min(7, num(G.own[k].times) || 1)), at: G.own[k].at || 0 }));

// The first day that counts for this week: the day the teacher's week began, or else the last seven days.
export const weekStart = (week, now = Date.now()) => dayKey(week && week.at ? week.at : now - 6 * 864e5);

// Ticks of one goal this week. A teacher's goal belongs to one week, so all its ticks count.
export function ticksOf(G, goal, from) {
  const days = Object.keys(obj(G.ticks[goal.gid])).filter(d => G.ticks[goal.gid][d] === true);
  return goal.own ? days.filter(d => d >= from) : days;
}

// Where one goal stands: { done (finished for the week), today (ticked today), n, of }.
export function stateOf(goal, G, work, heard, today, from) {
  const w = obj(work)[goal.gid] || null;
  if (goal.k === 'do') {
    const days = ticksOf(G, goal, from), n = days.length;
    return { n, of: goal.times, today: days.indexOf(today) >= 0, done: n >= goal.times || !!(w && w.done), w };
  }
  // A recitation the teacher has heard counts as done, even if "Ready to recite" was never tapped.
  const isHeard = goal.k === 'mem' && !!obj(heard)[goal.gid];
  const done = goal.k === 'write' ? !!(w && w.text) : goal.k === 'mem' ? !!(w && w.ready) || isHeard : !!(w && w.done);
  return { n: done ? 1 : 0, of: 1, done, today: false, w, heard: isHeard };
}

// The ring: every goal of the week, a 'do' goal counting up to its target.
export function weekProgress(list, G, work, heard, today, from) {
  let n = 0, of = 0;
  for (const g of list) { const s = stateOf(g, G, work, heard, today, from); of += s.of; n += Math.min(s.of, s.done ? s.of : s.n); }
  return { n, of, full: list.length > 0 && list.every(g => stateOf(g, G, work, heard, today, from).done) };
}

// A full day: every 'do' goal ticked today or already at its target, with at least one tick today.
export function dayFull(doList, G, work, today, from) {
  if (!doList.length) return false;
  const st = doList.map(g => stateOf(g, G, work, {}, today, from));
  return st.every(s => s.today || s.done) && st.some(s => s.today);
}

// ---------- saving ----------

// Tabs of one browser take turns; where the browser cannot, the whole-number writes still keep it right.
const turn = (uid, fn) => (typeof navigator !== 'undefined' && navigator.locks && navigator.locks.request ? navigator.locks.request('halaqah-hub-' + uid, fn) : fn());

// One more lantern on the lake of the class garden today: 'n' for a good deed (gold), 'c0' to 'c5' for one a student lights in a colour of
// their own. Only numbers are kept, never who.
export async function lantern(k) {
  const p = `commons/day/${dayKey()}/${k}`;
  try { if (db.mode !== 'local') await db.set(p, { '.sv': { increment: 1 } }); else await db.set(p, (+(await db.get(p)) || 0) + 1); return true; } catch (err) { console.warn('lantern', err); return false; }
}

// One more tile on the class mosaic. Online the database adds it ({ '.sv': { increment: 1 } }); this
// browser's own store has no such thing, so there it reads and writes.
export async function addTile(mosaic) {
  try {                                                               // the class garden (garden/commons.js) grows by one too
    if (db.mode !== 'local') await db.set('commons/n', { '.sv': { increment: 1 } });
    else await db.set('commons/n', (+(await db.get('commons/n')) || 0) + 1);
  } catch (err) { console.warn('class garden', err); }
  await lantern('n');
  const round = mosaic && mosaic.round;
  if (!round) return; // no mosaic yet: nothing to add to
  const p = `tally/${round}/n`;
  try {
    if (db.mode !== 'local') await db.set(p, { '.sv': { increment: 1 } });
    else await db.set(p, (+(await db.get(p)) || 0) + 1);
  } catch (err) { console.warn('mosaic', err); }
}

// ---------- what changed: celebrations (the old picture) and films (the new one) ----------

// The celebrations, used until the new picture has loaded: milestones reached and tree kinds opened.
// keep: true = also shown when the films play (it is not a thing in the garden).
// came, given: what hides roses (rosesHidden); the milestones count the garden as the picture shows it.
function crossings(before, after, uid, came, given) {
  const out = [], b = total(shownOf(before, came, given)), a = total(shownOf(after, came, given));
  // the road of days: a colour, a night sky or a view (an ornament has its own film)
  for (const x of uid ? openedBetween(uid, before.days, after.days) : []) if (x.kind !== 'thing') out.push({ level: 'milestone', title: t('New: {name}', { name: low(giftName(x, 'new')) }), line: t('You can choose it from now on: menu, View and colours.'), keep: true });
  for (const k of TREES) if (k.at > before.trees.length && k.at <= after.trees.length) out.push({ level: 'milestone', title: t('New: the {tree}', { tree: nm(k.name).toLowerCase() }), line: t('You can plant it from now on.'), keep: true });
  for (const m of MILESTONES) if (m.at > b && m.at <= a) out.push({ level: 'milestone', title: nm(m.name), line: t('It is now part of your garden.'), grow: 'milestone' });
  return out;
}

// A working copy of the garden that rewards are added to, in the shape garden/model.js reads.
const copy = G => ({ trees: G.trees.slice(), house: G.house, lanterns: G.lanterns, fountains: G.fountains, flowers: G.flowers, roses: G.roses,
  bed: Object.assign({}, G.bed), born: Object.assign({}, G.born), water: Object.assign({}, G.water), days: G.days, last: G.last, home: G.home,
  gifts: G.gifts, look: G.look, got: Object.assign({}, G.got), parts: G.parts, plan: G.plan.slice() });

// Everything already standing keeps the bed it stands on now: a thing with no saved bed (from before
// beds were saved) gets the bed layout() gives it written down, so nothing moves when new things come.
function pin(G, after) {
  const out = {};
  for (const [key, b] of layout(G)) if (!(key in G.bed)) { after.bed[key] = b; out['bed/' + key] = b; }
  return out;
}
// A new lantern, fountain or rose, on the bed suggested for it. -> { i, bed }
function place(after, patch, type, field) {
  const i = after[field], b = suggestBed(after, type);
  after[field] = i + 1;
  if (b >= 0) { const key = type.charAt(0) + i; after.bed[key] = b; patch['bed/' + key] = b; }
  return { i, bed: b };
}
// Something was done today. On a day that is not `last`, `days` goes up by one (in the same write). -> a new day?
function newDay(G, after, patch, today) {
  if (G.last === today) return false;
  after.days = G.days + 1; after.last = today; patch.days = after.days; patch.last = today;
  return true;
}

// On a new garden day the surprise seed may be ripe (garden/gifts.js): it opens into a tree of its own, in the same write.
function openSeed(uid, after, patch, o, i) {
  const s = seedNow(uid, after); if (!s || s.left > 0 || i > 399) return;
  const kind = seedKind(uid, after, s.n), n = after.trees.length, b = suggestBed(after, 'tree'), first = after.trees.indexOf(kind) < 0;
  patch['got/seed_' + s.n] = true; after.got['seed_' + s.n] = true; patch['trees/' + i] = kind; after.trees.push(kind);
  patch['born/' + n] = after.days; after.born[n] = after.days; patch['deed/' + n] = said(WHY.seed);
  if (b >= 0) { patch['bed/t' + n] = b; after.bed['t' + n] = b; }
  (o.trees || (o.trees = [])).push({ i: n, kind, bed: b, first, seed: true });
}
const treeName = id => (treeOf(id) || TREES[0]).name;
// rs: the rose bushes that came together. Each is for a halaqah the student came to, whether they
// joined on their own phone or the teacher counted them by hand (HANDOFF.md 7.2 C): nobody gives or sends them.
export function roseTitle(rs) {
  const n = Array.isArray(rs) ? rs.length : Math.max(0, Math.floor(+rs || 0));
  return tn(n, 'A rose bush for coming to the halaqah', '{n} rose bushes, one for each halaqah you came to');
}
const lower = s => low(nm(s));      // (a name inside a sentence, in the page's language)

// The films for the picture (GARDEN-HANDOFF.md 3.4), always in this order. No `line`: the picture
// then takes the teacher's du'a lines.
function films(G, after, o) {
  const out = [];
  if (o.wake) out.push({ type: 'wake', title: t('Your garden wakes up') });
  for (const x of o.trees || []) out.push({ type: 'tree', i: x.i, kind: x.kind, bed: x.bed, first: x.first || x.seed, title: x.seed ? (x.first ? t('Your surprise seed opens: a {tree}', { tree: lower(treeName(x.kind)) }) : t('Your surprise seed opens: another {tree}', { tree: lower(treeName(x.kind)) })) : x.first ? t('Your first {tree}', { tree: lower(treeName(x.kind)) }) : t('A new {tree}', { tree: lower(treeName(x.kind)) }) });
  out.push(...roadFilms(G, after));
  for (const x of o.lanterns || []) out.push({ type: 'lantern', i: x.i, bed: x.bed, title: t('A lantern is lit') });
  for (const x of o.fountains || []) out.push({ type: 'fountain', i: x.i, bed: x.bed, title: t('A fountain flows') });
  // roses: ONE film however many came at once (the newest rose), saying how many
  const rs = o.roses || [];
  if (rs.length) { const x = rs[rs.length - 1]; out.push({ type: 'rose', i: x.i, bed: x.bed, n: rs.length, title: roseTitle(rs) }); }
  if (o.flowers && after.flowers > G.flowers) out.push({ type: 'flowers', n: after.flowers - G.flowers, title: t('Flowers open across your garden') });
  if (o.fresh) { const n = grewToday(after); if (n > 0) out.push({ type: 'grew', n, title: n === 1 ? t('Your tree has grown') : tn(n, '{n} tree has grown', '{n} trees have grown') }); }
  // the road of days: an ornament for the lawn; and a surprise seed that has just come
  if (o.fresh && o.uid) {
    for (const x of openedBetween(o.uid, G.days, after.days)) if (x.kind === 'thing') out.push({ type: 'gift', id: x.id, title: t('New in your garden: {name}', { name: lower(x.name) }), line: t('You have opened it on garden day {n}. Tap it.', { n: x.at }) });
    const s = seedNow(o.uid, after); if (s && seedDays(o.uid, s.n).come === after.days) out.push({ type: 'gift', id: 'seed', title: t('A surprise seed has come'), line: t('What will it grow into? Come back on another day and see.') });
  }
  // a land opens when the picture opens it: hidden roses are not counted (o.came, o.given: shownOf)
  for (let s = sections(shownOf(G, o.came, o.given)), to = sections(shownOf(after, o.came, o.given)); s < to; s++) out.push({ type: 'land', s, name: landOf(s).name, title: t('New in your garden: {name}', { name: lower(landOf(s).name) }) });
  // the seal at its end is made by the page (view-portal.js passes `seal` to garden.play)
  if (o.week) out.push({ type: 'week', reward: o.reward ? t('For finishing the week: {reward}', { reward: o.reward }) : '', title: t('Week complete') });
  return out;
}

// A tick on a 'do' goal, saved when the student chooses a tree (and, with the new picture, its bed).
// -> { ok, already, events (celebrations), films, grow, state (the garden as saved) }
export function plant(uid, goal, treeId, ctx, bedWanted) {
  return turn(uid, async () => {
    const raw = await db.get('garden/' + uid), G = cleanGarden(raw), today = dayKey();
    if (G.ticks[goal.gid] && G.ticks[goal.gid][today]) return { ok: false, already: true, events: [], films: [] };
    const kind = openTrees(G.trees.length).some(t => t.id === treeId) ? treeId : openTrees(G.trees.length)[0].id;
    const after = copy(G), patch = Object.assign({ [`ticks/${goal.gid}/${today}`]: true }, pin(G, after)), o = { trees: [], uid, came: ctx.came, given: ctx.roses };
    o.fresh = newDay(G, after, patch, today);
    o.wake = o.fresh && restOf(G, ctx) > 0;
    const i = nextTree(raw && raw.trees);
    let grow = 'tree';
    if (i <= 399) {
      const n = after.trees.length, want = bedWanted == null || bedWanted === '' ? -1 : settleBed(G, +bedWanted, 'tree', '', sections(Object.assign({}, after, { trees: after.trees.concat(kind) })));
      const b = want >= 0 ? want : suggestBed(after, 'tree');
      patch['trees/' + i] = kind; after.trees.push(kind);
      patch['born/' + n] = after.days; after.born[n] = after.days;
      // the tree remembers its deed (private: garden/UID only; HANDOFF.md 10.2 P1.5)
      const words = String(goal.title || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (words) patch['deed/' + n] = { w: words, at: db.now() };
      if (b >= 0) { patch['bed/t' + n] = b; after.bed['t' + n] = b; }
      o.trees.push({ i: n, kind, bed: b, first: G.trees.indexOf(kind) < 0 });
    } else { patch.flowers = G.flowers + 1; if (goal.title && G.flowers < 1000) patch['deed/p' + G.flowers] = said(goal.title); after.flowers++; o.flowers = true; grow = 'flower'; }
    if (o.fresh) openSeed(uid, after, patch, o, i + 1);
    const list = films(G, after, o);
    await db.update('garden/' + uid, patch);
    // The target reached: the teacher sees that this goal is finished (and only that).
    if (!goal.own && goal.open === true) {
      const n = ticksOf(G, goal, '').length + 1, w = obj(ctx.work)[goal.gid];
      if (n >= goal.times && !(w && w.done)) await db.set(C('work', uid, goal.gid), { at: db.now(), done: true }).catch(err => console.warn(err));
    }
    await addTile(ctx.mosaic);
    return { ok: true, grow, events: crossings(G, after, uid, ctx.came, ctx.roses), films: list, state: after };
  });
}

// Every further deed of a day waters a tree instead: one tree a day, so that a garden lasts for two years and a
// day counts more than the number of ticks. Was something ticked today already?
export const tickedToday = (G, today) => G.trees.length > 0 && Object.values(G.ticks).some(d => d && d[today] === true);
// i: the tree the student tapped. Each watering makes it grow by one day. -> like plant()
export function waterTree(uid, goal, i, ctx) {
  return turn(uid, async () => {
    const G = cleanGarden(await db.get('garden/' + uid)), today = dayKey();
    if (G.ticks[goal.gid] && G.ticks[goal.gid][today]) return { ok: false, already: true, events: [], films: [] };
    const after = copy(G), patch = Object.assign({ [`ticks/${goal.gid}/${today}`]: true }, pin(G, after)), o = { uid, came: ctx.came, given: ctx.roses };
    i = i == null || !(i >= 0 && i < G.trees.length) ? G.trees.length - 1 : i;
    if (i >= 0) { after.water[i] = num(G.water[i]) + 1; patch['water/' + i] = after.water[i]; }
    o.fresh = newDay(G, after, patch, today); if (o.fresh) openSeed(uid, after, patch, o, G.trees.length);
    const list = films(G, after, o);
    await db.update('garden/' + uid, patch);
    if (!goal.own && goal.open === true) {
      const n = ticksOf(G, goal, '').length + 1, w = obj(ctx.work)[goal.gid];
      if (n >= goal.times && !(w && w.done)) await db.set(C('work', uid, goal.gid), { at: db.now(), done: true }).catch(err => console.warn(err));
    }
    await addTile(ctx.mosaic);
    return { ok: true, grow: 'tree', events: crossings(G, after, uid, ctx.came, ctx.roses), films: list, state: after };
  });
}

// Moving a thing (from "Arrange"): to a bed or a free spot of an open land (the nearest that can be used, if
// something else has come to stand exactly there meanwhile). -> true when saved
export function move(uid, key, bed) {
  return turn(uid, async () => {
    const G = cleanGarden(await db.get('garden/' + uid)), orn = ornOf(key), t = orn ? (orn.at <= G.days ? { type: orn.id } : null) : things(G).find(x => x.key === key), b = t ? settleBed(G, +bed, t.type, key) : -1;
    if (b < 0) return false;
    const patch = pin(G, copy(G));
    patch['bed/' + key] = b;
    await db.update('garden/' + uid, patch);
    return true;
  });
}

// Choosing the next building (only when one is due). Parts that were waiting are built at once, with their film.
// The rules never let a choice be changed, so a second phone that chose something else is refused (it then
// shows the first choice). ctx (the page's, optional): only its came and roses, so a land's film counts as the picture does.
// -> { ok, events, films, state }
export function chooseBuild(uid, id, ctx) {
  return turn(uid, async () => {
    const raw = await db.get('garden/' + uid), G = cleanGarden(raw), p = obj(raw && raw.plan), no = { ok: false, events: [], films: [], state: G };
    if (road(G).choose.indexOf(id) < 0) return no;
    let i = 0; while (p[i]) i++;
    if (i > 7) return no;
    const after = copy(G); after.plan.push(id);
    await db.update('garden/' + uid, { ['plan/' + i]: id });
    return { ok: true, events: [], films: films(G, after, ctx ? { came: ctx.came, given: ctx.roses } : {}), state: after };
  });
}

// Showing the garden at the halaqah: the student offers a copy with nothing about which days were
// ticked (snapshot); the teacher can put it on the big screen. Switched off = removed.
export const showGarden = (uid, name, G) => db.set(C('shown', uid), { name: String(name || '').trim().slice(0, 24) || 'A student', at: db.now(), g: snapshot(G) });
export const hideGarden = uid => db.remove(C('shown', uid));
// A garden opened to the classmates (the student's own choice, off at first): the same copy, read by everyone in the class.
export const openGate = (uid, name, G) => db.set(C('visit', uid), { name: String(name || '').trim().slice(0, 24) || 'A student', at: db.now(), g: snapshot(G) });
export const closeGate = uid => db.remove(C('visit', uid));

// Everything owed and not yet given: a house stage for each finished homework, a lantern for each
// recitation the teacher heard, flowers for a full day, a fountain for a full week, a rose for each
// halaqah the teacher marked the student at. -> { events (celebrations), films, grow, state }
export function settle(uid, ctx) {
  return turn(uid, async () => {
    const raw = await db.get('garden/' + uid), G = cleanGarden(raw), today = dayKey(), from = weekStart(ctx.week);
    const patch = {}, events = [], after = copy(G), pins = pin(G, after), o = { lanterns: [], fountains: [], roses: [], trees: [], uid, came: ctx.came, given: ctx.roses };
    let grow = null, did = false;
    const give = (key, fn) => { if (G.got[key] !== true && !patch['got/' + key]) { patch['got/' + key] = true; fn(); } };
    const goals = obj(ctx.goals), work = obj(ctx.work);
    // finished homework (any week): the next stage of the house; after the twelfth, the next of `parts`
    // (the second chapter, the chosen buildings, then small pots: garden/model.js road).
    // The very first homework builds the first three stages at once (the ground, the foundation and
    // the arches): the first two are low and hard to see, and a first finished task should show.
    for (const [gid, g] of Object.entries(goals)) {
      if (!g || g.k === 'do' || !KINDS[g.k]) continue;
      if (!stateOf({ ...g, gid }, G, work, ctx.heard, today, from).done) continue;
      give('hw_' + gid, () => {
        did = true;
        if (after.house < 12) {
          const first = after.house === 0;
          after.house += first ? 3 : 1;
          patch['deed/h' + after.house] = said(g.title);
          events.push({ level: 'milestone', title: nm(HOUSE[after.house - 1]), line: first ? t('Your palace has begun: “{title}” is done.', { title: String(g.title).slice(0, 60) }) : t('Your palace grows: “{title}” is done.', { title: String(g.title).slice(0, 60) }) }); grow = 'house';
        }
        else {
          const p = nextPart(after); after.parts++;
          patch['deed/h' + (12 + after.parts)] = said(g.title);
          events.push({ level: 'milestone', wait: p.kind === 'choose', title: p.kind === 'choose' ? t('A new part is waiting') : nm(p.name), line: p.kind === 'choose' ? t('Choose what to build next, and it will be built.') : t('“{title}” is done.', { title: String(g.title).slice(0, 60) }) }); grow = 'house';
        }
      });
    }
    // `parts` is never less than the marks say: homework that an older page finished (it knows only the twelve
    // parts) or that two phones finished at the same moment is made up here, once. It never goes down.
    if (after.house >= 12) after.parts = Math.max(after.parts, homeworks(G.got) + Object.keys(patch).filter(k => k.startsWith('got/hw_')).length - 10);
    if (after.parts !== G.parts) patch.parts = after.parts;
    if (G.parts && num(raw && raw.house) < 12) patch.house = 12;          // (a slow second phone wrote an older house over the finished one)
    // the teacher heard a recitation: a lantern
    for (const gid of Object.keys(obj(ctx.heard))) {
      give('heard_' + gid, () => { did = true; const g = goals[gid], x = place(after, patch, 'lantern', 'lanterns'); o.lanterns.push(x); if (g && g.title && x.i < 1000) patch['deed/l' + x.i] = said(g.title); events.push({ level: 'milestone', title: t('A lantern is lit'), line: g ? t('Your teacher heard you recite “{title}”.', { title: String(g.title).slice(0, 60) }) : t('Your teacher heard you recite.') }); grow = 'lantern'; });
    }
    // a full day
    const list = weekGoals(goals, ctx.week), doList = list.filter(g => g.k === 'do').concat(ownGoals(G));
    if (dayFull(doList, G, work, today, from)) give('day_' + today, () => { did = true; if (after.flowers < 1000) patch['deed/p' + after.flowers] = said(WHY.day); after.flowers++; o.flowers = true; events.push({ level: 'day', title: t('Every goal done today') }); grow = 'flower'; });
    // a full week
    const wid = ctx.week && ctx.week.id;
    let weekDone = false;
    if (wid && weekProgress(list, G, work, ctx.heard, today, from).full) give('week_' + wid, () => { did = true; const x = place(after, patch, 'fountain', 'fountains'); o.fountains.push(x); if (x.i < 1000) patch['deed/f' + x.i] = said(WHY.week); weekDone = true; grow = 'fountain'; });
    // the halaqah days this student came to (joined on their own phone, or marked by a teacher before),
    // not yet planted a rose bush; and halaqahs the teacher counted by hand, not yet planted (below, one write each)
    const dates = Object.keys(obj(ctx.came)).sort().filter(d => cameOk(ctx.came[d]) && DAY.test(d) && G.got['came_' + d] !== true);
    const given = Math.min(500, num(ctx.roses));
    // the class mosaic filled up (not a reward: just so its celebration plays once)
    const m = ctx.mosaic;
    if (m && m.round && ctx.tiles >= (m.size || 60)) give('mz_' + String(m.round).slice(0, 30), () => events.push({ level: 'milestone', title: t('Our class mosaic is complete'), line: t('Every tile laid, together.'), keep: true }));
    let list2 = [], wrote = false, pinned = false;
    if (Object.keys(patch).length) {
      o.fresh = did && newDay(G, after, patch, today); if (o.fresh) openSeed(uid, after, patch, o, nextTree(raw && raw.trees));
      o.wake = o.fresh && restOf(G, ctx) > 0;
      o.week = weekDone; o.reward = (ctx.week && ctx.week.reward) || '';
      if (o.lanterns.length || o.fountains.length || dates.length || given > G.gifts) { Object.assign(patch, pins); pinned = true; }
      for (const k of ['house', 'lanterns', 'fountains', 'flowers']) if (after[k] !== G[k]) patch[k] = after[k];
      await db.update('garden/' + uid, patch);
      wrote = true;
    }
    // A halaqah rose: the rules allow it only as ONE write that raises `roses` by exactly one, names
    // that halaqah's date in `rose`, and sets its mark got/came_DATE (and the rose's bed). So one write
    // for each rose; if one cannot be saved, the rest wait for the next time.
    for (const d of dates) {
      const rp = {}, roses0 = after.roses, bed0 = Object.assign({}, after.bed);
      if (!pinned) { Object.assign(rp, pins); pinned = true; }
      const x = place(after, rp, 'rose', 'roses');
      rp.roses = after.roses; rp.rose = d; rp['got/came_' + d] = true;
      if (x.i < 1000) { const [y, m, day] = d.split('-').map(Number); rp['deed/r' + x.i] = said(WHY.came, new Date(y, m - 1, day, 12).getTime()); }      // at = that halaqah's day
      try { await db.update('garden/' + uid, rp); }
      catch (err) { console.warn('rose', err); after.roses = roses0; after.bed = bed0; break; }
      wrote = true; o.roses.push(x); after.got['came_' + d] = true;
    }
    // Rose bushes for halaqahs counted by hand: the rules allow ONE write that raises `gifts` and `roses` by one
    // each, never past the teacher's number (and the rose's bed in the same write).
    while (after.gifts < given) {
      const rp = {}, roses0 = after.roses, bed0 = Object.assign({}, after.bed);
      if (!pinned) { Object.assign(rp, pins); pinned = true; }
      const x = place(after, rp, 'rose', 'roses');
      rp.roses = after.roses; rp.gifts = after.gifts + 1;
      try { await db.update('garden/' + uid, rp); }
      catch (err) { console.warn('rose', err); after.roses = roses0; after.bed = bed0; break; }
      after.gifts++; wrote = true; x.gift = true; o.roses.push(x);
    }
    if (o.roses.length) events.push({ level: 'milestone', title: roseTitle(o.roses), rose: true });
    if (wrote) {
      list2 = films(G, after, o);
      events.push(...crossings(G, after, uid, ctx.came, ctx.roses));
    }
    if (weekDone) {
      events.unshift({ level: 'week', title: t('Week complete'), line: ctx.week.reward ? t('For finishing the week: {reward}', { reward: ctx.week.reward }) : t('Every goal of the week, done. Show this to your teacher.') });
    }
    // The teacher sees the seal: written once, for the current week only.
    if (wid && !ctx.sealed && (weekDone || G.got['week_' + wid] === true)) await db.set(C('weeks', wid, uid), db.now()).catch(err => console.warn(err));
    // a 'do' goal at its target whose "finished" did not reach the teacher (for example cut off by a lost connection)
    for (const g of list) if (g.k === 'do' && !(work[g.gid] && work[g.gid].done) && ticksOf(G, g, from).length >= g.times) await db.set(C('work', uid, g.gid), { at: db.now(), done: true }).catch(err => console.warn(err));
    return { events, films: list2, grow, state: after };
  });
}

// ---------- the student's own goals (private: only in the garden) ----------

export function saveOwn(uid, G, title, times) {
  const slot = ['own1', 'own2', 'own3'].find(k => !G.own[k]);
  if (!slot) return Promise.resolve(false);
  // a slot used before starts with no ticks
  return db.update('garden/' + uid, { ['own/' + slot]: { title: String(title).replace(/\s+/g, ' ').trim().slice(0, 80), times: Math.max(1, Math.min(7, Math.round(+times) || 1)), at: db.now() }, ['ticks/' + slot]: null }).then(() => true);
}
export const removeOwn = (uid, slot) => db.update('garden/' + uid, { ['own/' + slot]: null, ['ticks/' + slot]: null });
