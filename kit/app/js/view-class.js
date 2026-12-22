// The teacher's "Students' work" page (#/lead/class), in three groups that open and close (GROUPS, below):
// this week, from students, the class. The settings of the gardens are a tab of Settings (view-settings.js), drawn by the parts here.
// Teachers only. What a student may see is decided by database.rules.json; the layout of the data
// is in classroom.js and week.js.
// words: lead
import { html, raw, invalidate, arr, rid } from './ui.js';
import { fit, scrolls, subTabs, withCount } from './pages.js';
import { db, scope, seen } from './db.js';
import { wearMine } from './wear.js';
import { icon, star, EMBLEMS, closeX } from './icons.js';
import { wayBack } from './logo.js';
import { GAMES, gameById } from './games/index.js';
import { at, newId, LIMITS, readDraft, partRead, toLesson, dropGoals, GARDEN_LINE, GARDEN_LINES, GARDEN_LINE_MAX } from './classroom.js';
import { can, canAny } from './roles.js';
import { METHODS, ASR, TIMES as PRAY_TIMES, ADJ_MAX, cleanPray, placeOf, prayerTimes, clockText } from './prayer.js';
import { QUIZ, quizTeacher, questionsOf, saveQuiz } from './qotd.js';
import { lessonsOf, lessonAt } from './lessons.js';
import { isOn } from './settings.js';
import { hijriDate, hijriShift, seasonFor, SHIFT_MAX } from './hijri.js';
import { t, tn, lang } from './i18n.js';
import { dayIn } from './dates.js';
import { hijriText } from './class-words.js';
import { MAX, deedsOf, GOAL_KINDS, cut, clampTimes, sameTitle, newWeekId, doGoal, writeGoal, gameGoal, memGoal, gameData, goalProblem, parseWeek, pasteExample } from './week.js';

let S, sc;

// ---------- words in the page's language (i18n.js) ----------
// How long ago (ui.js timeAgo, in the page's language: the same words in English).
function ago(ts, now) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return t('just now');
  if (s < 3600) return tn(Math.round(s / 60), '{n} minute ago', '{n} minutes ago');
  if (s < 86400) return tn(Math.round(s / 3600), '{n} hour ago', '{n} hours ago');
  return dayIn(ts, { day: 'numeric', month: 'short', year: 'numeric' });
}
// How big a game is, in its own unit.
const units = (id, n) => (id === 'quiz' ? tn(n, '{n} question', '{n} questions') : id === 'match' ? tn(n, '{n} pair', '{n} pairs')
  : id === 'order' ? tn(n, '{n} item', '{n} items') : id === 'gaps' ? tn(n, '{n} gap', '{n} gaps') : id === 'baskets' ? tn(n, '{n} card', '{n} cards')
  : id === 'unscramble' ? tn(n, '{n} word', '{n} words') : tn(n, '{n} thing', '{n} things'));
// The kind of a goal (week.js GOAL_KINDS holds the same names in English; a game is called by its own name, games/*.js label).
const kindName = g => (g.k === 'game' ? (gameById(g.g) ? gameById(g.g).label : t('Game')) : g.k === 'write' ? t('Short answer') : g.k === 'mem' ? t('Memorise') : t('Good deed'));
const timesWord = n => tn(n, 'once', '{n} times');
// A sentence with some of its {parts} in bold (or another mark), wherever the language puts them.
const bold = (s, v) => s.split(/\{(\w+)\}/).map((x, i) => (i % 2 ? html`<b>${v[x]}</b>` : x));
// The prayers, the ways of working out their times, and the two ways for Asr (prayer.js holds them in English).
const prayName = k => (k === 'fajr' ? t('Fajr') : k === 'sunrise' ? t('Sunrise') : k === 'dhuhr' ? t('Dhuhr') : k === 'asr' ? t('Asr') : k === 'maghrib' ? t('Maghrib') : k === 'isha' ? t('Isha') : k);
const methodName = (k, m) => (k === 'isna' ? t('North America (ISNA)') : k === 'mwl' ? t('Muslim World League') : k === 'uqura' ? t('Umm al-Qura') : k === 'egypt' ? t('Egyptian') : k === 'karachi' ? t('Karachi') : m.name);
const asrName = (k, a) => (k === 'std' ? t('Standard') : k === 'hanafi' ? t('Hanafi') : a.name);

// ---------- which parts of classroom are read (PLAN.md B3) ----------
// Since the Roles step no teacher page reads all of classroom: each part has its own listener, and only parts this teacher may read
// (database.rules.json, roles.js) AND this page uses are asked for, so no read is ever refused. READS: the ticks that may read a
// part (a part every teacher may read is not listed). USES: what each tick's cards on this page need.
const READS = { away: ['people'], weeks: ['did', 'week'], work: ['did'], heard: ['did'], replies: ['did', 'asks'], asks: ['asks'], lessons: ['asks'], added: ['did', 'asks'], came: ['did'], roses: ['did'], shown: ['run', 'asks'] };
export const mayRead = k => (READS[k] ? canAny(...READS[k]) : !!db.auth.leader());
const USES = {
  did: ['students', 'week', 'goals', 'mosaic', 'work', 'weeks', 'heard', 'replies', 'added', 'came', 'roses'],
  week: ['students', 'week', 'goals', 'mosaic', 'set', 'notice', 'quiz'],
  asks: ['students', 'asks', 'replies', 'added', 'lessons', 'shown', 'visit'],
};
const pageParts = () => [...new Set(['students', ...['did', 'week', 'asks'].filter(k => can(k)).flatMap(k => USES[k]), ...(can('people') ? ['away'] : [])])].filter(mayRead);
// What the badge on the dashboard's Students' work door counts (countWork, below).
export const workParts = () => [...new Set([...(can('did') ? ['week', 'goals', 'students', 'work', 'heard', 'replies', 'added'] : []),
  ...(can('asks') ? ['students', 'asks', 'replies', 'added', 'lessons'] : [])])].filter(mayRead);
// One listener per part (in the scope sc, named 'c:PART'); done(data) runs once every part has answered, and after each change.
export function watchParts(scp, list, done) {
  const want = [...new Set(list)], data = {}, left = new Set(want);
  if (!want.length) { done(data); return; }
  // Coming back: what was there a moment ago, when all of it is known (db.js seen), until the newest is there.
  const was = want.map(k => seen(at(k)));
  if (was.every(v => v !== undefined)) done(Object.fromEntries(want.map((k, i) => [k, was[i]])));
  for (const k of want) scp.watch('c:' + k, at(k), v => { data[k] = v; left.delete(k); if (!left.size) done(data); }, true);
}

// only: the parts to read (Settings asks for its own); without it, what this page's cards need.
export function enter(only) {
  wearMine();
  S = { data: undefined, n: 0, mz: 60, people: null, panel: 'deed', own: { title: '', times: 5 }, hw: newHw('write'), lessons: undefined, pick: '',
        paste: '', edit: null, ask: null, read: null, reply: null, note: '', err: '', busy: false, fold: false, reward: null, notice: null, newWeek: false, preview: null, added: {} };
  sc = scope();
  const list = Array.isArray(only) ? only : pageParts(), mine = S;
  S.parts = new Set(list);
  watchParts(sc, list, data => {
    if (S !== mine) return;
    S.data = data;
    const m = data.mosaic;
    if (S.parts.has('mosaic')) sc.watch('tally', m && m.round ? `tally/${m.round}/n` : null, n => { S.n = +n || 0; invalidate(); });
    invalidate();
  });
  // Who is waiting to join, for the line at the top (the People page has the details): only for a teacher with "People".
  if (!only && can('people')) Promise.all(['people', 'leaders'].map(p => db.get(p).catch(() => null))).then(([people, leaders]) => { if (S === mine) { S.people = { people: people || {}, leaders: leaders || {} }; invalidate(); } });
  // A group with nothing for this teacher is not shown; if none that is open is shown, the first one opens.
  const on = groupsOn();
  if (on.length && !on.some(k => OPEN[k])) OPEN[on[0]] = true;
}
export function leave() { sc.clear(); }
// The parts of work, replies and "Heard it" this page read (for removing goals: classroom.js dropGoals).
const seenParts = () => Object.fromEntries(['work', 'replies', 'heard'].filter(k => S.parts && S.parts.has(k)).map(k => [k, part(k)]));

const newHw = kind => ({ kind, title: '', detail: '', text: '', g: '', data: null, mode: 'form', paste: '', problems: [], err: '', tryIt: null });

// ---------- reading the data ----------
export const part = k => (S.data && S.data[k]) || {};
// A student may change their own name on their page (it is kept with their account, under people):
// that newer name is the one shown here, so the teacher sees what the student sees.
const ownName = uid => { const p = S.people && S.people.people && S.people.people[uid]; return p && p.name ? String(p.name).slice(0, 24) : ''; };
export const students = () => Object.entries(part('students')).filter(([, s]) => s).map(([uid, s]) => ({ uid, name: ownName(uid) || String(s.name || t('Student')) }))
  .sort((a, b) => a.name.localeCompare(b.name));
const nameOf = uid => { const s = part('students')[uid]; return s ? ownName(uid) || String(s.name || t('Student')) : ''; };
const week = () => part('week');
const wid = () => week().id || '';
const goals = () => Object.entries(part('goals')).filter(([, g]) => g && GOAL_KINDS[g.k]).map(([gid, g]) => ({ ...g, gid }));
const byPos = (a, b) => (a.pos || 0) - (b.pos || 0) || (a.at || 0) - (b.at || 0);
const thisWeek = () => (wid() ? goals().filter(g => g.w === wid()).sort(byPos) : []);
const workOf = (uid, gid) => (part('work')[uid] || {})[gid] || null;
const replyOf = (uid, key) => (part('replies')[uid] || {})[key] || null;
const heardOf = (uid, gid) => (part('heard')[uid] || {})[gid] || 0;
// What the teacher has seen and need not answer is no longer counted as new: classroom/added/UID/seen_KEY = when (teachers only).
// Something sent or changed after that is new again.
const isSeen = (uid, key, when) => (+((part('added')[uid] || {})['seen_' + key]) || 0) >= (+when || 0) && !!(part('added')[uid] || {})['seen_' + key];
const markSeen = (uid, key, when) => { if (!isSeen(uid, key, when)) db.set(at('added', uid, 'seen_' + key), Math.max(db.now(), +when || 0)).catch(err => console.warn(err)); };
const seenBtn = (uid, key, when) => html`<button class="btn sm ghost" data-onclick="${() => markSeen(uid, key, when)}">${icon('check')} ${t('Mark as read')}</button>`;
const newAnswer = (uid, gid) => { const w = workOf(uid, gid); return !!(w && w.text) && !(replyOf(uid, gid) || {}).text && !isSeen(uid, gid, w.at); };
const finished = (w, uid) => !!(part('weeks')[w] || {})[uid];
const anyWork = gid => Object.values(part('work')).some(w => w && w[gid]);

// Past weeks, newest first: { w, start, goals }.
function pastWeeks() {
  const m = {};
  for (const g of goals()) if (g.w && g.w !== wid()) (m[g.w] = m[g.w] || { w: g.w, start: Infinity, goals: [] }).goals.push(g);
  for (const x of Object.values(m)) { x.goals.sort(byPos); x.start = Math.min(...x.goals.map(g => g.at || 0)); }
  return Object.values(m).sort((a, b) => b.start - a.start);
}
const dayLabel = ts => dayIn(ts, { weekday: 'short', day: 'numeric', month: 'short' });

// Every change goes through here, so that a failure is said in words instead of being lost.
export async function run(fn, note) {
  S.busy = true; S.err = ''; invalidate();
  const mine = S;
  try {
    await fn();
    // The note stays in view at the top wherever you are on the page, and goes by itself after a while.
    if (note) { mine.note = note; setTimeout(() => { if (mine === S && mine.note === note) { mine.note = ''; invalidate(); } }, 7000); }
    return true;
  } catch (err) {
    console.error(err);
    S.err = /permission/i.test(String((err && (err.code || err.message)) || ''))
      ? t('That could not be saved: the site refused it. Check that you are signed in as a teacher, then try again.')
      : t('That could not be saved. Check the internet connection and try again.');
    return false;
  } finally { S.busy = false; invalidate(); }
}

// ---------- the week ----------

// The class mosaic counts every tick in a "round"; the week remembers where the count stood when it
// began, so the page can say how many ticks the class has made this week.
async function startMosaic(size) {
  const old = part('mosaic'), w = week(), round = 'r' + rid();
  if (w.id) {
    const since = w.tr && w.tr === old.round ? S.n - (w.t0 || 0) : 0;
    await db.update(at('week'), { tp: (w.tp || 0) + Math.max(0, since), tr: round, t0: 0 });
  }
  await db.set(at('mosaic'), { round, size, at: db.now() });
  if (old.round) await db.remove('tally/' + old.round);
}

// The current week's id, making the first week (and the class mosaic) if there is none yet.
async function ensureWeek() {
  if (wid()) return wid();
  const id = newWeekId(db.now()), m = part('mosaic');
  const wk = { id, at: db.now(), t0: m.round ? S.n : 0, tp: 0 };
  if (m.round) wk.tr = m.round;
  await db.set(at('week'), wk);
  S.data.week = wk; // so that a second add in the same moment uses the same week
  if (!m.round) await startMosaic(60);
  return id;
}

async function addGoals(list, note) {
  if (!list.length) return false;
  return run(async () => {
    const w = await ensureWeek(), patch = {};
    let pos = Math.max(0, ...thisWeek().map(g => g.pos || 0)) + 1;
    for (const x of list) patch[newId('g')] = { ...x, w, at: db.now(), open: true, pos: pos++ };
    await db.update(at('goals'), patch);
  }, note);
}

// Start a new week: this week's goals close (they stay under "Earlier weeks"); copy: the same goals again.
async function startWeek(copyFrom) {
  const old = thisWeek(), copy = copyFrom ? copyFrom.map(({ k, title, times, detail, g, data, text }) => ({ k, title, times, detail, g, data, text })) : [];
  const ok = await run(async () => {
    const close = {};
    for (const g of old) if (g.open) close[`${g.gid}/open`] = false;
    if (Object.keys(close).length) await db.update(at('goals'), close);
    const m = part('mosaic'), w = { id: newWeekId(db.now()), at: db.now(), t0: m.round ? S.n : 0, tp: 0 };
    if (m.round) w.tr = m.round;
    if (week().reward) w.reward = week().reward;
    await db.set(at('week'), w);
    S.data.week = w;
  });
  S.newWeek = false; S.added = {};
  if (ok && copy.length) await addGoals(copy.map(x => Object.fromEntries(Object.entries(x).filter(([, v]) => v != null))), t('A new week has started with the same goals.'));
  else if (ok) S.note = t('A new week has started. Add its goals below.');
}

async function removeGoal(g) {
  await run(() => dropGoals([g.gid], seenParts(), students().map(s => s.uid)));
  S.ask = null;
}

const setTimes = (g, n) => run(() => db.set(at('goals', g.gid, 'times'), clampTimes(n)));

function goalRow(g) {
  const K = GOAL_KINDS[g.k], G = g.k === 'game' ? gameById(g.g) : null, data = G ? gameData(g) : null, asking = S.ask === 'g' + g.gid;
  return html`<div class="cl-goal ${g.open ? '' : 'shut'}" data-key="${g.gid}">
    <span class="cl-gk" title="${kindName(g)}">${icon(K.icon)}</span>
    <span class="cl-gt"><b dir="auto">${g.title}</b><small>${kindName(g)}${G && data ? `, ${units(G.id, G.size(data))}` : ''}${g.open ? '' : ' · ' + t('closed')}</small></span>
    ${g.k === 'do' ? html`<span class="cl-step" role="group" aria-label="${t('Times this week')}">
      <button class="btn sm ghost" aria-label="${t('Fewer times')}" ${(g.times || 1) <= 1 || S.busy ? 'disabled' : ''} data-onclick="${() => setTimes(g, (g.times || 1) - 1)}">−</button>
      <b>${g.times || 1}×</b>
      <button class="btn sm ghost" aria-label="${t('More times')}" ${(g.times || 1) >= 7 || S.busy ? 'disabled' : ''} data-onclick="${() => setTimes(g, (g.times || 1) + 1)}">+</button>
    </span>` : ''}
    <span class="cl-tools">
      <button class="btn sm ghost" title="${t('Edit')}" aria-label="${t('Edit {name}', { name: g.title })}" data-onclick="${() => openEdit(g)}">${icon('pen')}</button>
      <button class="btn sm ghost" title="${t('Remove')}" aria-label="${t('Remove {name}', { name: g.title })}" data-onclick="${() => { if (anyWork(g.gid) || !S.parts.has('work')) S.ask = 'g' + g.gid; else return removeGoal(g); }}">${icon('trash')}</button>
    </span>
    ${asking ? html`<div class="confirm">${S.parts.has('work') ? t('Remove “{title}”? Students have already done it; their answers to it go too.', { title: g.title }) : t('Remove “{title}”? If students have done it, their answers to it go too.', { title: g.title })}
      <span class="two"><button class="btn sm" data-onclick="${() => { S.ask = null; }}">${t('Keep')}</button><button class="btn sm danger" ${S.busy ? 'disabled' : ''} data-onclick="${() => removeGoal(g)}">${t('Remove')}</button></span></div>` : ''}
  </div>`;
}

// ---------- adding: good deeds ----------

function deedPanel(list) {
  const o = S.own, has = d => list.some(g => g.k === 'do' && sameTitle(g.title, d));
  const addOwn = async () => {
    const d = cut(o.title, MAX.title);
    if (!d) return;
    if (await addGoals([doGoal(d, o.times)])) { o.title = ''; }
  };
  const [yours, under] = t('This list is yours to change in {link}, under “Students”.').split('{link}');
  return html`<div class="cl-panel">
    <p class="fld-h">${t('Tap to add. The number is how many times this week; change it in the list above.')}${can('settings') ? html` ${yours}<a href="#/lead/settings">${t('Settings')}</a>${under || ''}` : ''}</p>
    <div class="cl-chips">${deedsOf(part('set')).map(([d, n]) => {
      const on = has(d);
      return html`<button class="cl-chip ${on ? 'on' : ''}" ${on || S.busy ? 'disabled' : ''} aria-pressed="${on}" data-onclick="${() => addGoals([doGoal(d, n)])}">
        ${on ? icon('check') : icon('plus')}<span dir="auto">${d}</span><small>${n}×</small></button>`;
    })}</div>
    <form class="cl-own" data-onsubmit="${addOwn}">
      <input type="text" dir="auto" maxlength="${MAX.title}" aria-label="${t('Your own good deed')}" placeholder="${t('Or type your own')}" value="${o.title}" data-force data-oninput="${e => { o.title = e.target.value; }}">
      <select aria-label="${t('Times this week')}" data-onchange="${e => { o.times = +e.target.value; }}">
        ${[1, 2, 3, 4, 5, 6, 7].map(n => html`<option value="${n}" ${o.times === n ? 'selected' : ''}>${timesWord(n)}</option>`)}</select>
      <button class="btn primary" type="submit" ${S.busy || !o.title.trim() ? 'disabled' : ''}>${icon('plus')} ${t('Add')}</button>
    </form>
  </div>`;
}

// ---------- adding: homework ----------

function hwGoal(f) {
  if (f.kind === 'write') return writeGoal(f.title, f.detail);
  if (f.kind === 'mem') return memGoal(f.title, f.text);
  const G = gameById(f.g);
  return G && f.data ? gameGoal(G.id, f.title || G.name, f.data) : { k: 'game', title: f.title || t('Game'), g: '', data: '' };
}

async function addHw() {
  const f = S.hw, x = hwGoal(f), why = goalProblem(x);
  if (why) { f.err = why; return; }
  if (await addGoals([x], t('Added: {title}', { title: x.title }))) S.hw = newHw(f.kind);
}

function pickGame(f, id) {
  const G = gameById(id);
  f.g = id; f.data = G.blank(); f.mode = 'form'; f.paste = ''; f.problems = []; f.err = ''; f.tryIt = null;
}

function gameFields(f) {
  if (!f.g) return html`<div class="cl-games">${GAMES.map(G => html`<button type="button" class="add-tile" data-onclick="${() => pickGame(f, G.id)}">
    <span class="bl-ic play">${icon('grid')}</span><span><b>${G.label}</b><small>${G.blurb}</small></span></button>`)}</div>`;
  const G = gameById(f.g), changed = () => { f.tryIt = null; f.err = ''; };
  return html`
    <div class="cl-gamehead"><b>${G.label}</b><button type="button" class="btn sm ghost" data-onclick="${() => { f.g = ''; f.data = null; f.tryIt = null; }}">${icon('back')} ${t('Another game')}</button></div>
    <label class="fld"><span class="fld-l">${t('Title, as students see it')}</span><input type="text" dir="auto" maxlength="${MAX.title}" placeholder="${G.name}" value="${f.title}" data-oninput="${e => { f.title = e.target.value; f.err = ''; }}"></label>
    <div class="seg sm"><button type="button" class="${f.mode === 'form' ? 'on' : ''}" data-onclick="${() => { f.mode = 'form'; }}">${t('Fill in')}</button><button type="button" class="${f.mode === 'paste' ? 'on' : ''}" data-onclick="${() => { f.mode = 'paste'; }}">${t('Paste')}</button></div>
    ${f.mode === 'form' ? G.form(f.data, changed) : html`<label class="fld"><span class="fld-l">${t('Paste or type it like this')}</span>
      <textarea rows="7" dir="auto" placeholder="${G.pasteHelp}" data-oninput="${e => { f.paste = e.target.value; const r = G.parse(f.paste); f.data = r.data; f.problems = r.problems || []; changed(); }}">${f.paste}</textarea>
      <span class="fld-h">${t('For example:')}</span><pre class="cl-eg">${G.pasteHelp}</pre></label>
      ${f.problems.length ? html`<ul class="cl-probs">${f.problems.map(p => html`<li>${p}</li>`)}</ul>` : ''}`}`;
}

// What the student will see: the row on their page, and for a game the game itself, to try.
function hwPreview(f) {
  const x = hwGoal(f), G = x.k === 'game' ? gameById(x.g) : null;
  if (!String(x.title || '').trim() && !(x.k === 'mem' && x.text)) return '';
  const word = x.k === 'write' ? t('Write') : x.k === 'game' ? t('Play') : t('Practise');
  return html`<div class="cl-prev">
    <span class="fld-l">${t('What students will see')}</span>
    <div class="cl-prev-row"><span class="cl-gk">${icon(GOAL_KINDS[x.k].icon)}</span><span class="cl-gt"><b dir="auto">${x.title}</b>${x.detail ? html`<small dir="auto">${x.detail}</small>` : ''}</span><span class="pill-s">${word}</span></div>
    ${x.k === 'mem' && x.text ? html`<p class="cl-passage" dir="auto">${x.text}</p>` : ''}
    ${G && f.data && !G.check(f.data) ? (f.tryIt ? html`<div class="cl-phone">${G.view(f.tryIt, () => {})}</div>
        <button type="button" class="btn sm" data-onclick="${() => { f.tryIt = null; }}">${t('Stop trying it')}</button>`
      : html`<button type="button" class="btn sm" data-onclick="${() => { f.tryIt = G.start(f.data); }}">${icon('play')} ${t('Try it as a student')}</button>`) : ''}
  </div>`;
}

function hwPanel() {
  const f = S.hw, kinds = [['write', t('Short answer')], ['game', t('A game')], ['mem', t('Memorise')]];
  return html`<form class="cl-panel" data-onsubmit="${addHw}">
    <div class="seg">${kinds.map(([k, l]) => html`<button type="button" class="${f.kind === k ? 'on' : ''}" data-onclick="${() => { if (f.kind !== k) S.hw = newHw(k); }}">${l}</button>`)}</div>
    ${f.kind === 'write' ? html`
      <label class="fld"><span class="fld-l">${t('The question')}</span><input type="text" dir="auto" maxlength="${MAX.title}" placeholder="${t('For example: What did you learn about patience?')}" value="${f.title}" data-oninput="${e => { f.title = e.target.value; f.err = ''; }}"></label>
      <label class="fld"><span class="fld-l">${t('A few more words, if you like')}</span><textarea rows="2" dir="auto" maxlength="${MAX.detail}" data-oninput="${e => { f.detail = e.target.value; }}">${f.detail}</textarea><span class="fld-h">${t('Each student writes a few sentences. Only teachers read them.')}</span></label>`
    : f.kind === 'mem' ? html`
      <label class="fld"><span class="fld-l">${t('Title')}</span><input type="text" dir="auto" maxlength="${MAX.title}" placeholder="${t('For example: This week’s ayah')}" value="${f.title}" data-oninput="${e => { f.title = e.target.value; f.err = ''; }}"></label>
      <label class="fld"><span class="fld-l">${t('The passage')}</span><textarea rows="5" dir="auto" maxlength="${MAX.text}" placeholder="${t('Paste it from your own source')}" data-oninput="${e => { f.text = e.target.value; f.err = ''; }}">${f.text}</textarea>
        <span class="fld-h">${t('Shown exactly as you paste it. Students practise by hiding words, then press “Ready to recite”. You tap “Heard it” when they have recited it to you.')}</span></label>`
    : gameFields(f)}
    ${hwPreview(f)}
    ${f.err ? html`<p class="err">${f.err}</p>` : ''}
    ${f.kind !== 'game' || f.g ? html`<div class="sheet-btns"><button type="submit" class="btn primary" ${S.busy ? 'disabled' : ''}>${icon('plus')} ${t('Add to this week')}</button></div>` : ''}
  </form>`;
}

// ---------- adding: from a lesson ----------

function lessonPanel() {
  if (S.lessons === undefined) {
    S.lessons = null;
    db.get(lessonsOf()).then(v => { S.lessons = v || {}; invalidate(); }, () => { S.lessons = {}; invalidate(); });      // your own lessons
  }
  if (!S.lessons) return html`<div class="cl-panel"><div class="center"><div class="spinner"></div></div></div>`;
  const list = Object.entries(S.lessons).filter(([, l]) => l).map(([id, l]) => ({ ...l, id: l.id || id })).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  if (!list.length) return html`<div class="cl-panel"><p class="quick-empty">${t('You have no lessons yet.')}</p></div>`;
  const l = list.find(x => x.id === S.pick);
  const offers = l ? GAMES.map(G => ({ G, data: G.fromLesson(l) })).filter(o => o.data && !o.G.check(o.data)) : [];
  return html`<div class="cl-panel">
    <label class="fld"><span class="fld-l">${t('Choose one of your lessons')}</span><select data-onchange="${e => { S.pick = e.target.value; }}">
      <option value="" ${l ? '' : 'selected'}>${t('Choose…')}</option>
      ${list.map(x => html`<option value="${x.id}" ${x.id === S.pick ? 'selected' : ''}>${x.title || t('Untitled lesson')}</option>`)}</select></label>
    ${!l ? '' : offers.length ? html`<p class="fld-h">${t('Tap a game to add it to this week, made from the lesson’s questions.')}</p>
      <div class="cl-offers">${offers.map(({ G, data }) => {
        const key = l.id + G.id, done = S.added[key];
        return html`<button class="add-tile ${done ? 'on' : ''}" ${done || S.busy ? 'disabled' : ''} data-onclick="${async () => { if (await addGoals([gameGoal(G.id, l.title || G.name, data)], t('Added: {game} from “{title}”', { game: G.label, title: l.title || t('your lesson') }))) S.added[key] = true; }}">
          <span class="bl-ic play">${icon(done ? 'check' : 'grid')}</span><span><b>${G.label}, ${units(G.id, G.size(data))}</b><small>${done ? t('Added') : G.blurb}</small></span></button>`;
      })}</div>`
      : html`<p class="quick-empty">${t('This lesson has no finished questions a game can be made from (multiple choice, true or false, match, put in order or fill in the blank).')}</p>`}
  </div>`;
}

// ---------- adding: paste the week ----------

function pastePanel() {
  const r = S.paste.trim() ? parseWeek(S.paste) : null, n = r ? r.goals.length + (r.reward != null ? 1 : 0) + (r.notice != null ? 1 : 0) : 0;
  const addAll = async () => {
    const ok = await run(async () => {
      if (r.reward != null || r.notice != null) await ensureWeek();
      if (r.reward != null) await db.update(at('week'), { reward: r.reward || null });
      if (r.notice) await db.set(at('notice'), { text: r.notice, at: db.now() });
    });
    const g = r.goals.length;
    if (ok && (!r.goals.length || await addGoals(r.goals))) {
      S.paste = '';
      S.note = r.reward && r.notice ? tn(g, 'Added {n} goal, the reward, the notice.', 'Added {n} goals, the reward, the notice.') : r.reward ? tn(g, 'Added {n} goal, the reward.', 'Added {n} goals, the reward.')
        : r.notice ? tn(g, 'Added {n} goal, the notice.', 'Added {n} goals, the notice.') : tn(g, 'Added {n} goal.', 'Added {n} goals.');
    }
  };
  return html`<div class="cl-panel">
    <label class="fld"><span class="fld-l">${t('Type or paste the whole week')}</span>
      <textarea rows="9" dir="auto" placeholder="${pasteExample()}" data-oninput="${e => { S.paste = e.target.value; }}">${S.paste}</textarea></label>
    <details class="cl-how"><summary>${t('How to write it')}</summary>
      <ul>
        <li>${keyword(t('{a} a good deed, 5 times this week. {b} alone means once.'), { a: 'DO 5:', b: 'DO:' })}</li>
        <li>${keyword(t('{a} a question students answer in a few sentences.'), { a: 'WRITE:' })}</li>
        <li>${keyword(t('{a}, {b}, {c}, {d}, {e} or {f} and a title, then the game on the lines below.'), { a: 'QUIZ:', b: 'MATCH:', c: 'ORDER:', d: 'GAPS:', e: 'BASKETS:', f: 'UNSCRAMBLE:' })}</li>
        <li>${keyword(t('{a} and a title, then the passage on the lines below, exactly as it should be shown.'), { a: 'MEMORISE:' })}</li>
        <li>${keyword(t('{a} the reward for finishing the week. {b} a notice to students.'), { a: 'REWARD:', b: 'NOTICE:' })}</li>
      </ul>
      <span class="fld-h">${t('For example:')}</span><pre class="cl-eg">${pasteExample()}</pre>
      <button type="button" class="btn sm" data-onclick="${() => { S.paste = pasteExample(); }}">${icon('copy')} ${t('Put the example in the box')}</button>
    </details>
    ${r ? html`<div class="cl-will"><span class="fld-l">${t('What will be added')}</span>
      ${r.goals.map((x, i) => html`<div class="cl-prev-row" data-key="p${i}"><span class="cl-gk">${icon(GOAL_KINDS[x.k].icon)}</span><span class="cl-gt"><b dir="auto">${x.title}</b>
        <small>${kindName(x)}${x.k === 'do' ? `, ${tn(x.times, 'once this week', '{n} times this week')}` : x.k === 'game' ? `, ${units(x.g, gameById(x.g).size(gameData(x)))}` : ''}</small></span></div>`)}
      ${r.reward != null ? html`<p class="det" dir="auto">${icon('trophy')} ${t('Reward: {text}', { text: r.reward || t('(none)') })}</p>` : ''}
      ${r.notice != null ? html`<p class="det" dir="auto">${icon('chat')} ${t('Notice: {text}', { text: r.notice })}</p>` : ''}
      ${r.problems.length ? html`<ul class="cl-probs">${r.problems.map(p => html`<li>${p}</li>`)}</ul>` : ''}
      <div class="sheet-btns"><button class="btn primary" ${!n || S.busy ? 'disabled' : ''} data-onclick="${addAll}">${icon('plus')} ${t('Add all of this')}</button></div>
    </div>` : ''}
  </div>`;
}

// ---------- the week card ----------

// The words that start a line of "Paste a list" (week.js reads them in English: they stay so, in bold).
const keyword = (s, v) => s.split(/\{(\w+)\}/).map((x, i) => (i % 2 ? html`<b lang="en">${v[x]}</b>` : x));

// part: 'goals' or 'lines' (the reward and the notice) alone, or both in one card
function weekCard(part1) {
  const list = thisWeek(), w = week(), past = pastWeeks(), last = past[0];
  const tabs = [['deed', t('Good deed'), 'check'], ['hw', t('Homework'), 'pen'], ['lesson', t('From a lesson'), 'book'], ['paste', t('Paste a list'), 'copy']];
  if (part1 === 'lines') return html`<section class="card hist-card"><h2>${icon('chat')} ${t('Reward and notice')}</h2>${linesOf(w)}</section>`;
  return html`<section class="card hist-card">
    <div class="hist-top"><h2>${icon('target')} ${t('Goals for the week')}</h2>${w.id ? html`<small class="muted">${t('since {date}', { date: dayLabel(w.at || db.now()) })}</small>` : ''}</div>
    ${list.length ? html`<div class="cl-goals">${list.map(goalRow)}</div>`
      : html`<p class="quick-empty">${t('No goals yet this week. Tap a good deed below, or paste the whole week.')}</p>`}
    ${!list.length && last ? html`<button class="btn" ${S.busy ? 'disabled' : ''} data-onclick="${() => addGoals(last.goals.map(({ k, title, times, detail, g, data, text }) => Object.fromEntries(Object.entries({ k, title, times, detail, g, data, text }).filter(([, v]) => v != null))), t('Last week’s goals were added.'))}">${icon('refresh')} ${tn(last.goals.length, 'Same as last week ({n} goal)', 'Same as last week ({n} goals)')}</button>` : ''}
    <div class="cl-tabs" role="tablist">${tabs.map(([k, l, ic]) => html`<button role="tab" aria-selected="${S.panel === k}" class="${S.panel === k ? 'on' : ''}" data-onclick="${() => { S.panel = k; }}">${icon(ic)}<span>${l}</span></button>`)}</div>
    ${S.panel === 'deed' ? deedPanel(list) : S.panel === 'hw' ? hwPanel() : S.panel === 'lesson' ? lessonPanel() : pastePanel()}
    ${part1 ? '' : linesOf(w)}
    <div class="hist-acts"><button class="btn" data-onclick="${() => { S.newWeek = !S.newWeek; }}">${icon('next')} ${t('Start a new week')}</button></div>
    ${S.newWeek ? html`<div class="confirm cl-confirm">${t('Start a new week? This week’s goals close and move to “Earlier weeks”, with everyone’s answers. Gardens and the mosaic carry on.')}
      <button class="btn sm primary" ${S.busy ? 'disabled' : ''} data-onclick="${() => startWeek(null)}">${t('Start an empty week')}</button>
      ${list.length ? html`<button class="btn sm" ${S.busy ? 'disabled' : ''} data-onclick="${() => startWeek(list)}">${t('Same goals again')}</button>` : ''}
      <button class="btn sm" data-onclick="${() => { S.newWeek = false; }}">${t('Cancel')}</button></div>` : ''}
  </section>`;
}
function linesOf(w) {
  return html`<div class="cl-lines">
      <div class="fld"><span class="fld-l">${t('Reward for finishing the week')}</span>
        <form class="cl-own" data-onsubmit="${saveReward}"><input type="text" dir="auto" maxlength="${MAX.reward}" aria-label="${t('Reward for finishing the week')}" placeholder="${t('For example: Sweets at the next halaqah')}" value="${S.reward != null ? S.reward : w.reward || ''}" data-oninput="${e => { S.reward = e.target.value; }}">
        ${S.reward != null && S.reward !== (w.reward || '') ? html`<button class="btn sm primary" type="submit" ${S.busy ? 'disabled' : ''}>${t('Save')}</button>` : ''}</form></div>
      <div class="fld"><span class="fld-l">${t('Notice to students')}</span>
        <textarea rows="2" dir="auto" maxlength="${MAX.notice}" aria-label="${t('Notice to students')}" placeholder="${t('For example: No halaqah next Friday.')}" data-oninput="${e => { S.notice = e.target.value; }}">${S.notice != null ? S.notice : (part('notice').text || '')}</textarea>
        <span class="cl-row">${S.notice != null && S.notice !== (part('notice').text || '') ? html`<button class="btn sm primary" ${S.busy ? 'disabled' : ''} data-onclick="${saveNotice}">${t('Save the notice')}</button>` : ''}
          ${part('notice').text ? html`<button class="btn sm ghost" data-onclick="${() => { S.notice = null; return run(() => db.remove(at('notice')), t('The notice was taken down.')); }}">${icon('x')} ${t('Take the notice down')}</button>` : ''}
          <small class="muted">${t('{n} of {all}', { n: (S.notice != null ? S.notice : part('notice').text || '').length, all: MAX.notice })}</small></span></div>
    </div>`;
}

async function saveReward() {
  const v = cut(S.reward || '', MAX.reward);
  if (await run(async () => { await ensureWeek(); await db.update(at('week'), { reward: v || null }); }, v ? t('The reward is saved.') : t('The reward was removed.'))) S.reward = null;
}
async function saveNotice() {
  const v = String(S.notice || '').trim().slice(0, MAX.notice);
  if (await run(() => (v ? db.set(at('notice'), { text: v, at: db.now() }) : db.remove(at('notice'))), v ? t('The notice is up.') : t('The notice was taken down.'))) S.notice = null;
}

// ---------- editing one goal ----------

function openEdit(g) {
  S.ask = null;
  S.edit = { gid: g.gid, k: g.k, g: g.g, title: g.title || '', detail: g.detail || '', text: g.text || '', times: g.times || 1, open: g.open !== false, data: g.k === 'game' ? gameData(g) : null, err: '' };
}

async function saveEdit() {
  const e = S.edit, x = e.k === 'do' ? doGoal(e.title, e.times) : e.k === 'write' ? writeGoal(e.title, e.detail) : e.k === 'mem' ? memGoal(e.title, e.text) : gameGoal(e.g, e.title, e.data);
  const why = goalProblem(x);
  if (why) { e.err = why; return; }
  const patch = { title: x.title, open: e.open };
  if (e.k === 'do') patch.times = x.times;
  if (e.k === 'write') patch.detail = x.detail || null;
  if (e.k === 'mem') patch.text = x.text;
  if (e.k === 'game') patch.data = x.data;
  if (await run(() => db.update(at('goals', e.gid), patch), t('Saved.'))) S.edit = null;
}

function editSheet() {
  const e = S.edit, G = e.k === 'game' ? gameById(e.g) : null, close = () => { S.edit = null; };
  return html`<div class="modal mid" data-onclick="${ev => { if (ev.target.classList.contains('modal')) close(); }}">
    <form class="sheet wide" data-onsubmit="${saveEdit}">${closeX(close)}
      <h2>${t('Edit: {what}', { what: G ? G.label : kindName(e) })}</h2>
      <label class="fld"><span class="fld-l">${e.k === 'write' ? t('The question') : t('Title')}</span><input type="text" dir="auto" maxlength="${MAX.title}" value="${e.title}" data-oninput="${ev => { e.title = ev.target.value; e.err = ''; }}"></label>
      ${e.k === 'do' ? html`<label class="fld"><span class="fld-l">${t('Times this week')}</span><select data-onchange="${ev => { e.times = +ev.target.value; }}">
        ${[1, 2, 3, 4, 5, 6, 7].map(n => html`<option value="${n}" ${e.times === n ? 'selected' : ''}>${timesWord(n)}</option>`)}</select></label>` : ''}
      ${e.k === 'write' ? html`<label class="fld"><span class="fld-l">${t('A few more words, if you like')}</span><textarea rows="2" dir="auto" maxlength="${MAX.detail}" data-oninput="${ev => { e.detail = ev.target.value; }}">${e.detail}</textarea></label>` : ''}
      ${e.k === 'mem' ? html`<label class="fld"><span class="fld-l">${t('The passage')}</span><textarea rows="5" dir="auto" maxlength="${MAX.text}" data-oninput="${ev => { e.text = ev.target.value; e.err = ''; }}">${e.text}</textarea></label>` : ''}
      ${G && e.data ? G.form(e.data, () => { e.err = ''; }) : ''}
      <label class="check"><input type="checkbox" ${e.open ? 'checked' : ''} data-onchange="${ev => { e.open = ev.target.checked; }}"><span><b>${t('Open')}</b><small>${t('Students can still do it. Untick to close it early.')}</small></span></label>
      ${e.err ? html`<p class="err">${e.err}</p>` : ''}
      <div class="sheet-btns"><button type="button" class="btn" data-onclick="${close}">${t('Cancel')}</button><button type="submit" class="btn primary" ${S.busy ? 'disabled' : ''}>${t('Save')}</button></div>
    </form>
  </div>`;
}

// ---------- who has done what ----------

async function sendReply() {
  const r = S.reply, text = String(r.text || '').trim().slice(0, LIMITS.reply);
  if (await run(() => (text ? db.set(at('replies', r.uid, r.key), { text, at: db.now() }) : db.remove(at('replies', r.uid, r.key))), text ? t('Reply sent. Only that student sees it.') : '')) S.reply = null;
}

// Your reply to one student's answer, question or lesson. Only that student sees it.
function replyBox(uid, key) {
  const rep = replyOf(uid, key), r = S.reply;
  if (r && r.uid === uid && r.key === key) return html`<form class="cl-reply" data-onsubmit="${sendReply}">
    <textarea rows="2" dir="auto" maxlength="${LIMITS.reply}" aria-label="${t('Your reply')}" placeholder="${t('A short reply. Only this student sees it.')}" data-autofocus data-oninput="${e => { r.text = e.target.value; }}">${r.text}</textarea>
    <span class="cl-row"><button type="submit" class="btn sm primary" ${S.busy ? 'disabled' : ''}>${t('Send')}</button><button type="button" class="btn sm" data-onclick="${() => { S.reply = null; }}">${t('Cancel')}</button></span>
  </form>`;
  if (rep && rep.text) return html`<p class="cl-replied"><span><b>${t('You replied:')}</b> ${rep.text}</span>
    <button class="btn sm ghost" data-onclick="${() => { S.reply = { uid, key, text: rep.text }; }}">${icon('pen')} ${t('Change')}</button></p>`;
  return html`<div><button class="btn sm" data-onclick="${() => { S.reply = { uid, key, text: '' }; }}">${icon('chat')} ${t('Reply')}</button></div>`;
}

function cell(s, g) {
  const w = workOf(s.uid, g.gid);
  if (g.k === 'do') return w && w.done ? html`<span class="cl-yes" title="${t('Finished')}">${icon('check')}</span>` : html`<span class="cl-no">·</span>`;
  if (g.k === 'write') return w && w.text ? html`<button class="btn sm ${newAnswer(s.uid, g.gid) ? 'primary' : ''}" data-onclick="${() => { S.read = { uid: s.uid, gid: g.gid }; S.reply = null; markSeen(s.uid, g.gid, w.at); }}">${t('Read')}</button>` : html`<span class="cl-no">·</span>`;
  if (g.k === 'game') return w && w.of ? html`<span class="cl-score">${t('{n} of {all}', { n: w.n | 0, all: w.of | 0 })}</span>` : html`<span class="cl-no">·</span>`;
  const heard = heardOf(s.uid, g.gid);
  return html`<span class="cl-mem">${w && w.ready ? html`<small class="pill-s">${t('Ready')}</small>` : ''}
    ${heard ? html`<span class="cl-yes" title="${t('Heard')}">${icon('check')} ${t('Heard')}</span>` : html`<button class="btn sm ${w && w.ready ? 'primary' : ''}" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(() => db.set(at('heard', s.uid, g.gid), db.now()), t('Heard: {name}.', { name: s.name }))}">${t('Heard it')}</button>`}</span>`;
}

// What one student has done of one goal, as a mark that is as small as can be; "by": the words for it (for a tap and for those who listen to the page).
function mark(s, g) {
  const w = workOf(s.uid, g.gid), no = { c: '', m: '', by: t('not yet') };
  if (g.k === 'do') return w && w.done ? { c: 'yes', m: icon('check'), by: t('finished') } : no;
  if (g.k === 'write') return w && w.text ? (newAnswer(s.uid, g.gid) ? { c: 'new', m: icon('chat'), by: t('answered, not read yet') } : { c: 'yes', m: icon('check'), by: t('answered') }) : no;
  if (g.k === 'game') return w && w.of ? { c: 'yes num', m: html`${w.n | 0}<small>/${w.of | 0}</small>`, by: t('{n} of {all}', { n: w.n | 0, all: w.of | 0 }) } : no;
  return heardOf(s.uid, g.gid) ? { c: 'yes', m: icon('check'), by: t('heard') } : w && w.ready ? { c: 'new', m: icon(GOAL_KINDS.mem.icon), by: t('ready to recite') } : no;
}
// One line for each student and one small place for each goal, so that it always fits across the screen. A tap on a student opens their goals by
// name, with what can be done about each (read the answer, "Heard it").
function whoCard() {
  const list = thisWeek(), all = students(), w = week(), m = part('mosaic'), through = all.filter(s => finished(w.id, s.uid)).length;
  const ticks = w.tr && m.round ? (w.tp || 0) + (w.tr === m.round ? Math.max(0, S.n - (w.t0 || 0)) : 0) : null;
  return html`<section class="card hist-card">
    <h2>${icon('users')} ${t('Who has done what')}</h2>
    ${!all.length ? html`<p class="quick-empty">${t('No students yet. Let them in on the People page once they have made an account.')}</p>`
      : !list.length ? html`<p class="quick-empty">${t('Add this week’s goals first.')}</p>`
      : html`<ol class="cl-gl ${list.length > 6 ? 'many' : ''}">${list.map((g, i) => html`<li><b>${i + 1}</b><span dir="auto">${g.title}</span></li>`)}</ol>
      <div class="cl-grid ${list.length > 6 ? 'many' : ''}" style="--n:${list.length}">
        <div class="cl-gh" aria-hidden="true"><span>${t('Student')}</span>${list.map((g, i) => html`<span title="${g.title}"><b>${i + 1}</b><em dir="auto">${g.title}</em></span>`)}<span title="${t('Week complete')}">${star()}<em>${t('Week complete')}</em></span></div>
        ${all.map(s => { const on = S.whoOpen === s.uid, marks = list.map(g => mark(s, g)), full = finished(w.id, s.uid); return html`<div class="cl-gs ${on ? 'on' : ''}" data-key="${s.uid}">
          <button type="button" class="cl-gr" aria-expanded="${on}" aria-label="${full ? t('{name}: {n} of {all} done, week complete', { name: s.name, n: marks.filter(q => q.c.startsWith('yes')).length, all: list.length }) : t('{name}: {n} of {all} done', { name: s.name, n: marks.filter(q => q.c.startsWith('yes')).length, all: list.length })}" data-onclick="${() => { S.whoOpen = on ? '' : s.uid; }}"><span class="cl-gn" dir="auto">${s.name}</span>${marks.map(q => html`<i class="${q.c}">${q.m}</i>`)}<i class="${full ? 'seal' : ''}">${full ? star() : ''}</i></button>
          ${on ? html`<ul class="cl-gd">${list.map((g, i) => html`<li><b>${i + 1}</b><span dir="auto">${g.title}<small>${marks[i].by}</small></span>${g.k === 'write' || g.k === 'mem' ? cell(s, g) : ''}</li>`)}</ul>` : ''}</div>`; })}
      </div>
      <p class="fld-h">${through ? html`${bold(t('{count} finished the whole week.'), { count: t('{n} of {all}', { n: through, all: all.length }) })} ` : ''}${t('Tap a student to see more.')}${ticks != null ? html` ${bold(t('Ticks and finished tasks by the whole class so far: {n}.'), { n: ticks })}` : ''} ${t('Which days a student ticked stays private to them.')}</p>`}
  </section>`;
}

function readSheet() {
  const { uid, gid } = S.read, g = part('goals')[gid], w = workOf(uid, gid), close = () => { S.read = null; S.reply = null; };
  if (!g || !w) return '';
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) close(); }}">
    <div class="sheet wide">${closeX(close)}
      <div class="eyebrow" dir="auto">${icon('chat')} ${nameOf(uid)} · ${ago(w.at || 0, db.now())}</div>
      <h2 dir="auto">${g.title}</h2>
      ${g.detail ? html`<p class="det cl-pre" dir="auto">${g.detail}</p>` : ''}
      <p class="cl-said" dir="auto">${w.text}</p>
      ${replyBox(uid, gid)}
    </div>
  </div>`;
}

// ---------- class mosaic ----------

function mosaicCard() {
  const m = part('mosaic'), size = m.size || 60, n = Math.min(S.n, size), pct = Math.round((n / size) * 100);
  const sizes = html`<div class="seg sm">${[30, 60, 100].map(z => html`<button class="${(S.ask === 'mosaic' ? S.mz : size) === z ? 'on' : ''}" data-onclick="${() => { if (S.ask === 'mosaic' || !m.round) S.mz = z; else return run(() => db.set(at('mosaic', 'size'), z)); }}">${z}</button>`)}</div>`;
  const [mb, ma] = t('{n} of {all} tiles', { all: size }).split('{n}');
  return html`<section class="card hist-card">
    <h2>${icon('grid')} ${t('Class mosaic')}</h2>
    ${m.round ? html`<p class="cl-mz">${mb}<b data-count="${n}" data-keep>${n}</b>${ma}${S.n >= size ? ' · ' + t('finished!') : ''}</p>
      <div class="cl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${size}" aria-valuenow="${n}"><i style="width:${pct}%"></i></div>
      <p class="fld-h">${t('Every tick and every finished task by anyone in the class adds a tile. Tiles needed:')}</p>${sizes}`
      : html`<p class="quick-empty">${t('The mosaic starts by itself with the first goal of the week.')}</p>`}
    <div class="hist-acts"><button class="btn sm" data-onclick="${() => { S.ask = S.ask === 'mosaic' ? null : 'mosaic'; S.mz = size; }}">${icon('refresh')} ${t('Start a new mosaic')}</button></div>
    ${S.ask === 'mosaic' ? html`<div class="confirm cl-confirm">${t('Start a new, empty mosaic? Tiles needed:')} ${sizes}
      <span class="two"><button class="btn sm" data-onclick="${() => { S.ask = null; }}">${t('Cancel')}</button><button class="btn sm primary" ${S.busy ? 'disabled' : ''} data-onclick="${async () => { if (await run(() => startMosaic(S.mz || 60), t('A new mosaic has started.'))) S.ask = null; }}">${t('Start it')}</button></span></div>` : ''}
  </section>`;
}

// ---------- questions from students ----------

function asksCard() {
  const list = [];
  for (const [uid, qs] of Object.entries(part('asks'))) if (nameOf(uid)) for (const [id, q] of Object.entries(qs || {})) if (q && q.text) list.push({ uid, id, ...q });
  list.sort((a, b) => (b.at || 0) - (a.at || 0));
  return html`<section class="card hist-card">
    <h2>${icon('chat')} ${t('Questions from students')}</h2>
    ${list.length ? html`<div class="hq-list">${list.map(q => html`<div class="hq" data-key="${q.uid}/${q.id}">
      <div class="hq-head"><span class="kind" dir="auto">${icon('chat')} ${nameOf(q.uid)}</span>${replyOf(q.uid, q.id) || isSeen(q.uid, q.id, q.at) ? '' : html`<span class="pill-s amber">${t('New')}</span>`}<small class="muted">${ago(q.at || 0, db.now())}</small></div>
      <p class="cl-said" dir="auto">${q.text}</p>
      ${replyBox(q.uid, q.id)}
      ${S.ask === 'q' + q.id ? html`<div class="confirm">${t('Remove this question and your reply?')}
        <span class="two"><button class="btn sm" data-onclick="${() => { S.ask = null; }}">${t('Keep')}</button><button class="btn sm danger" data-onclick="${() => run(async () => { await db.remove(at('asks', q.uid, q.id)); await db.remove(at('replies', q.uid, q.id)); S.ask = null; })}">${t('Remove')}</button></span></div>`
        : html`<div>${replyOf(q.uid, q.id) || isSeen(q.uid, q.id, q.at) ? '' : seenBtn(q.uid, q.id, q.at)}<button class="btn sm ghost" data-onclick="${() => { S.ask = 'q' + q.id; }}">${icon('trash')} ${t('Remove')}</button></div>`}
    </div>`)}</div>` : html`<p class="quick-empty">${t('No questions yet. Students can send one from their page with “Ask my teacher”.')}</p>`}
  </section>`;
}

// ---------- lessons from students ----------

const remind = () => t('Before you use a student’s lesson, check any Qur’an or hadith wording they typed against a source you trust. Where they gave only a reference, paste the words yourself.');

// Only lessons a student has sent are listed. Drafts stay with the student until then.
function sentLessons() {
  const out = [];
  for (const [uid, ls] of Object.entries(part('lessons'))) {
    if (!nameOf(uid)) continue;
    for (const [lid, l] of Object.entries(ls || {})) if (l && l.sent) out.push({ uid, lid, d: readDraft(l), name: nameOf(uid) });
  }
  return out.sort((a, b) => b.d.sent - a.d.sent);
}

async function addToMine(x) {
  let lesson;
  const ok = await run(async () => {
    lesson = await toLesson(x.d, x.name, db.now());
    await db.set(lessonAt(lesson.id), lesson);      // it becomes a lesson of the teacher who adds it
    await db.set(at('added', x.uid, x.lid), db.now());
  });
  if (ok) S.note = { id: lesson.id, title: lesson.title, name: x.name };
}

function lessonItem(x) {
  const added = +((part('added')[x.uid] || {})[x.lid]) || 0, key = `${x.uid}/${x.lid}`;
  return html`<div class="hq" data-key="${key}">
    <div class="hq-head"><span class="kind" dir="auto">${icon('book')} ${t('From {name}', { name: x.name })}</span>
      ${!added ? (isSeen(x.uid, x.lid, x.d.sent) ? '' : html`<span class="pill-s amber">${t('New')}</span>`) : html`<span class="pill-s">${x.d.sent > added ? t('Sent again since you added it') : t('Added to your lessons')}</span>`}</div>
    <p class="hq-q" dir="auto">${x.d.title || t('A lesson with no title')}</p>
    <p class="det">${tn(x.d.blocks.length, '{n} part · sent {when}', '{n} parts · sent {when}', { when: ago(x.d.sent, db.now()) })}</p>
    <div class="hist-acts">
      <button class="btn sm" data-onclick="${() => { S.preview = key; markSeen(x.uid, x.lid, x.d.sent); }}">${icon('eye')} ${t('Preview')}</button>
      ${can('lessons') ? html`<button class="btn sm ${added ? '' : 'primary'}" ${S.busy ? 'disabled' : ''} data-onclick="${() => addToMine(x)}">${icon('plus')} ${added ? t('Add to my lessons again') : t('Add to my lessons')}</button>` : ''}
      ${added || isSeen(x.uid, x.lid, x.d.sent) ? '' : seenBtn(x.uid, x.lid, x.d.sent)}
      <button class="btn sm ghost" data-onclick="${() => { S.ask = 'l' + key; }}">${icon('trash')} ${t('Remove')}</button>
    </div>
    ${S.ask === 'l' + key ? html`<div class="confirm">${t('Remove this lesson for good? It also disappears from {name}’s page.', { name: x.name })}
      <span class="two"><button class="btn sm" data-onclick="${() => { S.ask = null; }}">${t('Keep')}</button><button class="btn sm danger" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(async () => { await db.remove(at('lessons', x.uid, x.lid)); await db.remove(at('replies', x.uid, x.lid)); await db.remove(at('added', x.uid, x.lid)); S.ask = null; })}">${t('Remove')}</button></span></div>` : ''}
    ${replyBox(x.uid, x.lid)}
  </div>`;
}

function lessonsCard() {
  const list = sentLessons(), n = S.note && typeof S.note === 'object' ? S.note : null;
  return html`<section class="card hist-card">
    <h2>${icon('book')} ${t('Lessons from students')}</h2>
    <p class="muted">${t('A student can make a lesson with the same slides, pictures, questions and games you have. It appears here when they send it to you.')}</p>
    ${n ? html`<p class="cl-note">${icon('check')} <span>${t('“{title}” is now one of your lessons.', { title: n.title || t('Untitled lesson') })} ${remind()}</span>
      <a class="btn sm primary" href="#/lead/edit/${n.id}">${icon('pen')} ${t('Open it in the lesson builder')}</a></p>` : ''}
    ${list.length ? html`<div class="hq-list">${list.map(lessonItem)}</div><p class="cl-remind">${icon('alert')} <span>${remind()}</span></p>`
      : html`<p class="quick-empty">${t('No lesson has been sent yet.')}</p>`}
  </section>`;
}

function previewSheet() {
  const x = sentLessons().find(l => `${l.uid}/${l.lid}` === S.preview), close = () => { S.preview = null; };
  if (!x) return '';
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) close(); }}">
    <div class="sheet wide">${closeX(close)}
      <div class="eyebrow" dir="auto">${icon('book')} ${t('A lesson by {name}', { name: x.name })}</div>
      <h2 dir="auto">${x.d.title || t('A lesson with no title')}</h2>
      <div class="cl-parts">${x.d.blocks.length ? x.d.blocks.map(partRead) : html`<p class="quick-empty">${t('This lesson has no parts.')}</p>`}</div>
      <p class="cl-remind">${icon('alert')} <span>${remind()}</span></p>
      ${can('lessons') ? html`<div class="sheet-btns"><button class="btn primary" ${S.busy ? 'disabled' : ''} data-onclick="${() => { close(); return addToMine(x); }}">${icon('plus')} ${t('Add to my lessons')}</button></div>` : ''}
    </div>
  </div>`;
}

// ---------- earlier weeks ----------

async function removeWeek(x) {
  await run(async () => {
    await dropGoals(x.goals.map(g => g.gid), seenParts(), students().map(s => s.uid));
    await db.remove(at('weeks', x.w));
  }, t('That week was removed.'));
  S.ask = null;
}

function pastCard() {
  const past = pastWeeks();
  if (!past.length) return '';
  const all = students();
  return html`<section class="card hist-card">
    <div class="hist-top"><h2>${icon('clock')} ${t('Earlier weeks')}</h2><button class="btn sm" aria-expanded="${S.fold}" data-onclick="${() => { S.fold = !S.fold; }}">${icon(S.fold ? 'up' : 'down')} ${S.fold ? t('Hide') : tn(past.length, 'Show {n} week', 'Show {n} weeks')}</button></div>
    ${S.fold ? html`<div class="hq-list">${past.map(x => {
      const done = all.filter(s => finished(x.w, s.uid)).map(s => s.name);
      return html`<div class="hq" data-key="${x.w}">
        <div class="hq-head"><span class="kind">${icon('clock')} ${t('Week of {date}', { date: dayLabel(x.start) })}</span><span class="pill-s">${tn(x.goals.length, '{n} goal', '{n} goals')}</span></div>
        <p class="det">${done.length ? t('Finished the whole week: {names}', { names: done.join(', ') }) : t('Nobody finished the whole week.')}</p>
        <ul class="cl-past">${x.goals.map(g => html`<li><span dir="auto">${g.title}</span><small>${kindName(g)} · ${t('done by {n} of {all}', { n: all.filter(s => workOf(s.uid, g.gid)).length, all: all.length })}</small></li>`)}</ul>
        ${S.ask === 'w' + x.w ? html`<div class="confirm">${t('Remove this week’s goals and every answer to them, for good? Gardens keep everything they grew.')}
          <span class="two"><button class="btn sm" data-onclick="${() => { S.ask = null; }}">${t('Keep')}</button><button class="btn sm danger" ${S.busy ? 'disabled' : ''} data-onclick="${() => removeWeek(x)}">${t('Remove')}</button></span></div>`
          : can('week') ? html`<div><button class="btn sm ghost" data-onclick="${() => { S.ask = 'w' + x.w; }}">${icon('trash')} ${t('Remove')}</button></div>` : ''}
      </div>`;
    })}</div>` : ''}
  </section>`;
}

// ---------- the garden ----------
// Who came to the halaqah (a rose each), the class's place for the sky, the words shown when
// something grows, pausing the resting garden, and the gardens students offered to show.
// What is saved is in classroom.js; who may write it, in database.rules.json.

const LEAF = raw(`<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${EMBLEMS.leaf}</svg>`);
const gset = () => part('garden');
const gd = () => (S.gd = S.gd || { came: null, day: '', lat: null, lon: null, lines: null, ask: '', where: '' });
const savedLines = () => arr(gset().lines).map(s => String(s)).filter(s => s.trim());
const num1 = v => Math.round(v * 10) / 10;

// Halaqah attendance. A student who joins the lesson on their own phone while signed in is counted
// by themself (classroom/came/UID/DAY = the lesson's code; a teacher's tick from before is `true`):
// one rose bush in their garden per halaqah day. For anyone else the teacher counts halaqahs by hand:
// classroom/roses/UID = how many (0 to 500; the saved name stays "roses"). One fewer, or removing a
// day, hides that rose bush in the student's garden (hub.js). The wording never has anyone hand roses over.
const ROSE_MAX = 500;
const daysOf = uid => Object.keys(part('came')[uid] || {}).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d) && part('came')[uid][d]).sort().reverse();
const handOf = uid => { const d = gd(); return d.hand && d.hand[uid] != null ? d.hand[uid] : Math.max(0, Math.min(ROSE_MAX, Math.floor(+part('roses')[uid] || 0))); };
const dayName = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d); return m ? dayIn(new Date(+m[1], +m[2] - 1, +m[3]), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : d; };

// By hand: saved at once, one tap at a time.
async function handRoses(s, by) {
  const d = gd(), n = Math.max(0, Math.min(ROSE_MAX, handOf(s.uid) + by));
  if (n === handOf(s.uid)) return;
  d.hand = Object.assign({}, d.hand, { [s.uid]: n });
  const ok = await run(() => db.set(at('roses', s.uid), n), by > 0 ? t('One more halaqah counted for {name}. Its rose bush shows the next time {name} opens their page.', { name: s.name }) : t('One halaqah fewer counted for {name}.', { name: s.name }));
  if (d.hand) delete d.hand[s.uid];
  if (!ok) invalidate();
}
// Removing a day hides its rose; it can be put back while this page is open.
async function removeDay(s, day) {
  const d = gd(), was = (part('came')[s.uid] || {})[day];
  if (await run(() => db.remove(at('came', s.uid, day)), t('{day} was removed for {name}. Its rose bush no longer shows in their garden.', { day: dayName(day), name: s.name }))) {
    d.gone = (d.gone || []).concat({ uid: s.uid, day, v: was === true || typeof was === 'string' ? was : true });
    d.ask = '';
  }
}
async function putBack(x, s) {
  const d = gd();
  if (await run(() => db.set(at('came', x.uid, x.day), x.v), t('{day} is back for {name}.', { day: dayName(x.day), name: s.name }))) d.gone = (d.gone || []).filter(y => y !== x);
}

function attendCard() {
  const all = students(), d = gd();
  return html`<section class="card hist-card cg-card cg-attend">
    <h2>${icon('users')} ${t('Halaqah attendance')}</h2>
    <p class="fld-h">${t('Students who join the lesson on their own phone while signed in are counted by themselves, once per halaqah. For anyone else, count them by hand here. Each halaqah counted brings a rose bush to the student’s garden; it shows the next time they open their page.')}</p>
    ${!all.length ? html`<p class="quick-empty">${t('No students yet.')}</p>` : html`<div class="cg-roses">${all.map(s => {
      const days = daysOf(s.uid), n = handOf(s.uid), open = d.open === s.uid, gone = (d.gone || []).filter(x => x.uid === s.uid);
      return html`<div class="cg-rose" data-key="r${s.uid}">
        <div class="cg-rose-row">
          <b class="cg-rose-name" dir="auto">${s.name}</b>
          <button class="btn sm ghost cg-joined" aria-expanded="${open}" ${days.length || gone.length ? '' : 'disabled'} data-onclick="${() => { d.open = open ? '' : s.uid; d.ask = ''; }}">${t('Joined: {n}', { n: days.length })}</button>
          <span class="cg-hand" role="group" aria-label="${t('Halaqahs counted by hand for {name}', { name: s.name })}"><span>${t('Counted by hand:')}</span>
            <button class="btn sm cg-step" aria-label="${t('One halaqah fewer for {name}', { name: s.name })}" ${n <= 0 ? 'disabled' : ''} data-onclick="${() => handRoses(s, -1)}">−</button>
            <b class="cg-n" aria-live="polite">${n}</b>
            <button class="btn sm cg-step" aria-label="${t('One halaqah more for {name}', { name: s.name })}" ${n >= ROSE_MAX ? 'disabled' : ''} data-onclick="${() => handRoses(s, 1)}">+</button></span>
        </div>
        ${open ? html`<ul class="cg-days">${days.map(day => html`<li data-key="${day}"><span>${dayName(day)}</span>
            ${d.ask === s.uid + day ? html`<span class="confirm">${t('Remove this day? Its rose bush will no longer show.')}
              <span class="two"><button class="btn sm" data-onclick="${() => { d.ask = ''; }}">${t('Keep')}</button><button class="btn sm danger" ${S.busy ? 'disabled' : ''} data-onclick="${() => removeDay(s, day)}">${t('Remove')}</button></span></span>`
              : html`<button class="btn sm ghost" data-onclick="${() => { d.ask = s.uid + day; }}">${icon('x')} ${t('Remove')}</button>`}</li>`)}
          ${gone.map(x => html`<li class="gone" data-key="g${x.day}"><span>${t('{day} (removed)', { day: dayName(x.day) })}</span><button class="btn sm ghost" ${S.busy ? 'disabled' : ''} data-onclick="${() => putBack(x, s)}">${icon('refresh')} ${t('Put back')}</button></li>`)}</ul>` : ''}
      </div>`;
    })}</div>`}
  </section>`;
}

// The Ramadan and Eid look of every garden (season.js): automatic, by hand, or off.
function seasonBlock() {
  const v = gset().season, set = x => run(() => db.update(at('garden'), { season: x || null }), x === 'ramadan' ? t('Gardens show the Ramadan look now.') : x === 'eid' ? t('Gardens show the Eid look now.') : x === 'off' ? t('The Ramadan and Eid look is off.') : t('The Ramadan and Eid look follows the calendar.'));
  const cur = v === 'ramadan' || v === 'eid' || v === 'off' ? v : '', now = seasonFor(gset());
  const pick = (x, label) => html`<button class="btn sm ${cur === x ? 'on' : ''}" aria-pressed="${cur === x}" ${S.busy ? 'disabled' : ''} data-onclick="${() => (cur === x ? null : set(x))}">${label}</button>`;
  return html`<div class="cg-part">
    <h3>${t('Ramadan and Eid look')}</h3>
    <div class="team-btns cg-season">${pick('', t('Automatic'))}${pick('ramadan', t('Ramadan now'))}${pick('eid', t('Eid now'))}${pick('off', t('Off'))}</div>
    <p class="fld-h">${now === 'ramadan' ? t('Showing now: the Ramadan look.') : now === 'eid' ? t('Showing now: the Eid look.') : t('Showing now: the usual garden.')} ${t('Automatic follows the calendar, but the moon may be sighted a day earlier or later, so you can also switch it by hand.')}</p>
  </div>`;
}

function placeOK(lat, lon) { return isFinite(lat) && isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180; }

// A town by its name (Open-Meteo's list of places, asked only when the teacher presses Search; nothing but the name is sent).
const townOf = h => [h.name, h.admin1, h.country].filter((x, i, a) => x && a.indexOf(x) === i).join(', ').slice(0, 80);
async function findTown() {
  const d = gd(), q = (d.find || '').trim(); if (q.length < 2) return;
  d.where = t('Searching…'); d.hits = null; invalidate();
  try {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q.split(',')[0].trim())}&count=8&language=en&format=json`); if (!r.ok) throw new Error(r.status);
    d.hits = arr((await r.json()).results).filter(h => h && h.name && placeOK(h.latitude, h.longitude)); d.where = d.hits.length ? t('Tap the right one:') : t('No town with that name was found. Check the spelling, or try a bigger town nearby.');
  } catch (err) { console.warn(err); d.where = t('The search did not work. Check the connection and try again.'); }
  invalidate();
}
async function saveTown(h) {
  const d = gd();
  if (await run(() => db.update(at('garden'), { lat: num1(h.latitude), lon: num1(h.longitude), town: townOf(h) }), t('The place is saved.'))) { d.find = ''; d.hits = null; d.where = ''; d.lat = d.lon = null; }
}

async function savePlace() {
  const d = gd(), g = gset();
  const ts = d.lat != null ? d.lat : g.lat != null ? String(g.lat) : '', ns = d.lon != null ? d.lon : g.lon != null ? String(g.lon) : '';
  if (!ts.trim() && !ns.trim()) { if (await run(() => db.update(at('garden'), { lat: null, lon: null, town: null }), t('The place was cleared: the sky now uses 6:00 for sunrise and 18:30 for sunset.'))) { d.lat = d.lon = null; } return; }
  const lat = parseFloat(String(ts).replace(',', '.')), lon = parseFloat(String(ns).replace(',', '.'));
  if (!placeOK(lat, lon)) { d.where = t('Latitude is between -90 and 90, longitude between -180 and 180.'); return; }
  if (await run(() => db.update(at('garden'), { lat: num1(lat), lon: num1(lon), town: null }), t('The place is saved.'))) { d.lat = d.lon = null; d.where = ''; }
}

function usePlace() {
  const d = gd();
  if (!navigator.geolocation) { d.where = t('This device cannot tell where it is. Search for your town above.'); return; }
  d.where = t('Asking this device…');
  navigator.geolocation.getCurrentPosition(p => {
    d.lat = String(num1(p.coords.latitude)); d.lon = String(num1(p.coords.longitude)); d.where = '';
    savePlace();
  }, e => { d.where = e && e.code === 1 ? t('Location is not allowed for this site on this device. Search for your town above.') : t('This device could not find out where it is. Search for your town above.'); invalidate(); }, { timeout: 15000, maximumAge: 600000 });
}

function skyBlock() {
  const d = gd(), g = gset();
  const lat = d.lat != null ? d.lat : g.lat != null ? String(g.lat) : '', lon = d.lon != null ? d.lon : g.lon != null ? String(g.lon) : '';
  const changed = d.lat != null || d.lon != null;
  return html`<div class="cg-part">
    <h3>${t('Where your class is')}</h3>
    <p class="fld-h">${t('For the prayer times, and the weather, sunrise and sunset in the gardens.')}</p>
    ${g.lat != null ? html`<p class="cg-town">${icon('target')} <b dir="auto">${g.town || t('Latitude {lat}, longitude {lon}', { lat: g.lat, lon: g.lon })}</b></p>` : html`<p class="cg-town">${t('Not set yet. Search for your town.')}</p>`}
    <form class="cg-place" data-onsubmit="${findTown}">
      <label class="fld"><span class="fld-l">${g.lat != null ? t('Change it: town or city') : t('Town or city')}</span><input type="text" dir="auto" autocomplete="off" enterkeyhint="search" maxlength="60" data-force placeholder="${t('For example: London')}" value="${d.find || ''}" data-oninput="${e => { d.find = e.target.value; }}"></label>
      <button class="btn primary" type="submit" ${(d.find || '').trim().length < 2 ? 'disabled' : ''}>${t('Search')}</button>
    </form>
    ${d.where ? html`<p class="cg-where" role="status">${d.where}</p>` : ''}
    ${d.hits && d.hits.length ? html`<div class="cg-hits">${d.hits.map(h => html`<button class="btn sm" type="button" data-key="h${h.id}" ${S.busy ? 'disabled' : ''} data-onclick="${() => saveTown(h)}">${townOf(h)}</button>`)}</div>` : ''}
    <div class="cg-acts"><button class="btn sm" type="button" ${S.busy ? 'disabled' : ''} data-onclick="${usePlace}">${icon('target')} ${t('Use where I am now')}</button>
      <button class="btn sm ghost" type="button" aria-expanded="${!!d.nums}" data-onclick="${() => { d.nums = !d.nums; }}">${t('Type latitude and longitude')}</button></div>
    ${d.nums || changed ? html`<form class="cg-place" data-onsubmit="${savePlace}">
      <label class="fld"><span class="fld-l">${t('Latitude')}</span><input type="text" inputmode="decimal" autocomplete="off" placeholder="${t('for example 51.5')}" value="${lat}" data-force data-oninput="${e => { d.lat = e.target.value; d.where = ''; }}"></label>
      <label class="fld"><span class="fld-l">${t('Longitude')}</span><input type="text" inputmode="decimal" autocomplete="off" placeholder="${t('for example -0.1')}" value="${lon}" data-force data-oninput="${e => { d.lon = e.target.value; d.where = ''; }}"></label>
      ${changed ? html`<button class="btn primary" type="submit" ${S.busy ? 'disabled' : ''}>${t('Save')}</button>` : ''}
    </form>` : ''}
  </div>`;
}

function linesNow() {
  const d = gd();
  if (d.lines) return d.lines;
  const s = savedLines();
  return s.length ? s : [GARDEN_LINE];
}

async function saveLines(list) {
  const clean = list.map(s => String(s).replace(/\s+/g, ' ').trim().slice(0, GARDEN_LINE_MAX)).filter(Boolean).slice(0, GARDEN_LINES);
  const same = clean.length === 1 && clean[0] === GARDEN_LINE;
  if (await run(() => (clean.length && !same ? db.set(at('garden', 'lines'), clean) : db.remove(at('garden', 'lines'))), clean.length && !same ? t('The lines are saved.') : t('The gardens use the first line again.'))) gd().lines = null;
}

function linesBlock() {
  const d = gd(), list = linesNow(), saved = savedLines();
  const edit = (i, v) => { d.lines = linesNow().slice(); d.lines[i] = v; };
  const boxes = list.length < GARDEN_LINES ? list.concat(['']) : list;
  const changed = !!d.lines && JSON.stringify(d.lines.map(s => s.trim()).filter(Boolean)) !== JSON.stringify(saved.length ? saved : [GARDEN_LINE]);
  return html`<div class="cg-part">
    <h3>${t('Du’a shown when something grows')}</h3>
    <p class="fld-h">${t('One du’a in each box, up to {n}. Each student sees one a week, the first time their garden grows that week.', { n: GARDEN_LINES })}</p>
    <div class="cg-lines">${boxes.map((v, i) => html`<input type="text" dir="auto" maxlength="${GARDEN_LINE_MAX}" aria-label="${t('Line {n}', { n: i + 1 })}" placeholder="${i === list.length ? t('Add another one') : ''}" value="${v}" data-key="ln${i}" data-oninput="${e => edit(i, e.target.value)}">`)}</div>
    <div class="cg-acts">${changed ? html`<button class="btn primary" ${S.busy ? 'disabled' : ''} data-onclick="${() => saveLines(d.lines)}">${t('Save the lines')}</button><button class="btn sm ghost" data-onclick="${() => { d.lines = null; }}">${t('Cancel')}</button>` : ''}
      ${!changed && saved.length && !(saved.length === 1 && saved[0] === GARDEN_LINE) ? html`<button class="btn sm ghost" ${S.busy ? 'disabled' : ''} data-onclick="${() => saveLines([])}">${icon('refresh')} ${t('Use the first line again')}</button>` : ''}</div>
    <p class="cg-note">${t('These are du’a. The site never writes Qur’an or hadith.')}</p>
  </div>`;
}

function pauseBlock() {
  const on = !!gset().pause;
  const flip = () => run(() => db.update(at('garden'), on ? { pause: null, resume: db.now() } : { pause: true }),
    on ? t('The garden rests again after seven days with nothing done, counted from today.') : t('Paused: no garden will rest until you switch this off.'));
  return html`<div class="cg-part">
    <label class="cg-switch">
      <span><b>${t('Holiday pause')}</b><small>${t('For holidays and exams. No garden fades or drops its leaves while students are away.')}</small></span>
      <input type="checkbox" role="switch" ${on ? 'checked' : ''} ${S.busy ? 'disabled' : ''} data-onchange="${flip}"><i aria-hidden="true"></i>
    </label>
  </div>`;
}

// gname: the name the student gave the garden (HANDOFF.md 10.2 P1.1), seen here before it can reach the big screen
const shownList = () => Object.entries(part('shown')).filter(([uid, x]) => x && x.g && nameOf(uid)).map(([uid, x]) => ({ uid, name: nameOf(uid), at: x.at || 0, gname: typeof x.g.name === 'string' ? x.g.name.trim().slice(0, 24) : '' }))
  .sort((a, b) => b.at - a.at);
const openList = () => Object.entries(part('visit')).filter(([uid, x]) => x && x.g && nameOf(uid)).map(([uid, x]) => ({ uid, name: nameOf(uid), at: x.at || 0, gname: typeof x.g.name === 'string' ? x.g.name.trim().slice(0, 24) : '' })).sort((a, b) => b.at - a.at);
function shownCard() {
  const list = shownList(), open = openList();
  return html`<section class="card hist-card cg-card">
    <h2>${LEAF} ${t('Gardens to show')}</h2>
    ${list.length ? html`<div class="cg-shown">${list.map(x => html`<div class="cg-row" data-key="s${x.uid}"><span><b dir="auto">${x.name}</b>${x.gname ? html`<small dir="auto">${t('Garden name: “{name}”', { name: x.gname })}</small>` : ''}<small>${t('offered {when}', { when: ago(x.at, db.now()) })}</small></span>
      <button class="btn sm ghost" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(() => db.remove(at('shown', x.uid)), t('{name}’s garden was taken off the list.', { name: x.name }))}">${icon('x')} ${t('Remove')}</button></div>`)}</div>`
      : html`<p class="quick-empty">${t('No student has offered their garden yet. They can do it from their page.')}</p>`}
    <p class="fld-h">${t('During a halaqah you show one on the big screen from the remote (Tools, then “Show a garden”). Nothing appears there until you tap it.')}</p>
    ${open.length ? html`<h3 class="cg-h3">${t('Open to classmates')}</h3><p class="fld-h">${t('These students chose to let the others visit their garden. The others see the name and the garden, never what was ticked.')}</p>
    <div class="cg-shown">${open.map(x => html`<div class="cg-row" data-key="o${x.uid}"><span><b dir="auto">${x.name}</b>${x.gname ? html`<small dir="auto">${t('Garden name: “{name}”', { name: x.gname })}</small>` : ''}</span>
      <button class="btn sm ghost" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(() => db.remove(at('visit', x.uid)), t('{name}’s garden is closed to the others.', { name: x.name }))}">${icon('x')} ${t('Close')}</button></div>`)}</div>` : ''}
  </section>`;
}

// Prayer times on the students' garden (prayer.js works them out on each phone from the class's
// place and the phone's clock): classroom/garden/pray = { show, method, asr, adj: { fajr: -2, ... } }.
// Nothing is kept for a choice left at its first value, so a class that never opens this saves nothing.
const PRAY_DEF = { show: true, method: 'isna', asr: 'std' };
async function savePray(patch, note) {
  const p = Object.assign(cleanPray(gset().pray), patch), out = {};
  for (const k of ['show', 'method', 'asr']) if (p[k] !== PRAY_DEF[k]) out[k] = p[k];
  const adj = {};
  for (const k of PRAY_TIMES) if (p.adj[k]) adj[k] = p.adj[k];
  if (Object.keys(adj).length) out.adj = adj;
  await run(() => (Object.keys(out).length ? db.set(at('garden', 'pray'), out) : db.remove(at('garden', 'pray'))), note);
}
function prayCard() {
  const p = cleanPray(gset().pray), pl = placeOf(gset()), busy = S.busy ? 'disabled' : '';
  const pick = (key, val, label) => html`<button class="btn sm ${p[key] === val ? 'on' : ''}" aria-pressed="${p[key] === val}" ${busy} data-onclick="${() => (p[key] === val ? null : savePray({ [key]: val }, t('Prayer times now use {name}.', { name: label })))}">${label}</button>`;
  return html`<section class="card hist-card cg-card cg-pray">
    <h2>${icon('clock')} ${t('Prayer times')}</h2>
    <label class="cg-switch">
      <span><b>${t('Show prayer times to students')}</b><small>${t('On their garden, next to the clock: the prayer whose time it is, and a list of today’s times.')}</small></span>
      <input type="checkbox" role="switch" ${p.show ? 'checked' : ''} ${busy} data-onchange="${() => savePray({ show: !p.show }, p.show ? t('Students now see only the clock.') : t('Students see the prayer times again.'))}"><i aria-hidden="true"></i>
    </label>
    ${!pl ? html`<p class="fld-h">${t('Set “Where your class is” first, under “Town”. Until then students see only the clock.')}</p>` : ''}
    <div class="cg-part">
      <h3>${t('Calculation method')}</h3>
      <div class="team-btns cg-season">${Object.entries(METHODS).map(([k, m]) => pick('method', k, methodName(k, m)))}</div>
      <h3>${t('Asr')}</h3>
      <div class="team-btns cg-season">${Object.entries(ASR).map(([k, a]) => pick('asr', k, asrName(k, a)))}</div>
      <p class="fld-h">${t('Choose what your masjid uses.')} Standard: Asr begins when a thing’s shadow is as long as the thing; Hanafi: twice as long.</p>
    </div>
  </section>`;
}
function timesCard() {
  const p = cleanPray(gset().pray), pl = placeOf(gset()), tt = pl ? prayerTimes(new Date(), pl.lat, pl.lon, p) : null;
  const step = (k, by) => {
    const n = Math.max(-ADJ_MAX, Math.min(ADJ_MAX, p.adj[k] + by)), v = { prayer: prayName(k) };
    return savePray({ adj: Object.assign({}, p.adj, { [k]: n }) }, !n ? t('{prayer} is as calculated again.', v)
      : n > 0 ? tn(Math.abs(n), '{prayer} is moved {n} minute later.', '{prayer} is moved {n} minutes later.', v) : tn(Math.abs(n), '{prayer} is moved {n} minute earlier.', '{prayer} is moved {n} minutes earlier.', v));
  };
  return html`<section class="card hist-card cg-card cg-pray">
      <h2>${icon('clock')} ${t('Today’s times')}</h2><p class="fld-h">${t('Not the same as your masjid’s? Press + or − to move a prayer by a minute, every day.')}</p>
      <ul class="cg-ptimes">${PRAY_TIMES.map(k => html`<li data-key="pt-${k}"><span class="cg-pt-name">${prayName(k)}</span>
        <b class="cg-pt-time" dir="auto">${tt ? (tt[k] ? clockText(tt[k]) : t('not today')) : '–'}</b>
        <span class="cg-hand" role="group" aria-label="${t('Minutes for {prayer}', { prayer: prayName(k) })}">
          <button class="btn sm cg-step" aria-label="${t('{prayer} one minute earlier', { prayer: prayName(k) })}" ${p.adj[k] <= -ADJ_MAX || S.busy ? 'disabled' : ''} data-onclick="${() => step(k, -1)}">−</button>
          <b class="cg-n">${p.adj[k] > 0 ? '+' : ''}${p.adj[k]}</b>
          <button class="btn sm cg-step" aria-label="${t('{prayer} one minute later', { prayer: prayName(k) })}" ${p.adj[k] >= ADJ_MAX || S.busy ? 'disabled' : ''} data-onclick="${() => step(k, 1)}">+</button></span></li>`)}</ul>
      <p class="fld-h">${t('Calculated on each phone for your class’s town. Students are told their masjid’s timetable may differ by a few minutes and to follow their masjid.')}</p>
  </section>`;
}

// The Islamic date students see (hijri.js), in Settings, Gardens, "Islamic date" (HANDOFF.md 9.2 D):
// classroom/garden/hijri (-2 to 2 days). The notes on the four sacred months are built into hijri.js.
async function saveShift(n) {
  n = Math.max(-SHIFT_MAX, Math.min(SHIFT_MAX, n));
  await run(() => db.update(at('garden'), { hijri: n || null }), !n ? t('The Islamic date is as calculated again.')
    : n > 0 ? tn(Math.abs(n), 'The Islamic date is now {n} day later than calculated.', 'The Islamic date is now {n} days later than calculated.')
    : tn(Math.abs(n), 'The Islamic date is now {n} day earlier than calculated.', 'The Islamic date is now {n} days earlier than calculated.'));
}
function hijriPart() {
  const shift = hijriShift(gset()), h = hijriDate(new Date(), gset()), busy = S.busy ? 'disabled' : '';
  return html`<div class="cg-part cg-hijri">
      <h3>${t('Islamic date')}</h3>
      ${h ? html`<p class="cg-hijri-now"><b>${hijriText(h)}</b>${shift ? html` <small>${shift > 0 ? tn(Math.abs(shift), '(moved {n} day later)', '(moved {n} days later)') : tn(Math.abs(shift), '(moved {n} day earlier)', '(moved {n} days earlier)')}</small>` : ''}</p>`
        : html`<p class="fld-h">${t('This browser cannot work out the Islamic date. Students whose browser can will see it.')}</p>`}
      <div class="team-btns cg-season">
        <button class="btn sm" ${shift <= -SHIFT_MAX || S.busy ? 'disabled' : ''} data-onclick="${() => saveShift(shift - 1)}">${t('One day earlier')}</button>
        <button class="btn sm" ${shift >= SHIFT_MAX || S.busy ? 'disabled' : ''} data-onclick="${() => saveShift(shift + 1)}">${t('One day later')}</button>
        ${shift ? html`<button class="btn sm ghost" ${busy} data-onclick="${() => saveShift(0)}">${icon('refresh')} ${t('As calculated')}</button>` : ''}</div>
      <p class="fld-h">${t('If your masjid’s date differs, move it here; the Ramadan and Eid look, the lantern path and the Dhul-Hijjah flags move with it.')}</p>
    </div>`;
}

// What Settings (view-settings.js) uses of this page: the same data, the same way of saving and of saying how it went.
export const cards = { place: skyBlock, lines: linesBlock, season: seasonBlock, pause: pauseBlock, pray: prayCard, times: timesCard, date: hijriPart };
export const ready = () => !!S && S.data !== undefined;
export const busy = () => !!(S && S.busy);

// ---------- the page: three groups that open and close ----------

// Which groups are open. Kept here, not in S, so that neither new data nor a look at another page
// closes one. What is typed lives in S, so closing a group loses nothing either.
const OPEN = { week: true, from: false, class: false };
// kind: what it is ('q' a question, 'l' a lesson), so that each part of the page counts its own.
const some = (n, kind, text) => (n ? [{ n, kind, text }] : []);

// What waits for the teacher in a group: shown on its heading and at the top, open or closed.
function waitingIn(k) {
  if (k === 'week') {
    const list = thisWeek(), all = students();
    const read = list.filter(g => g.k === 'write').reduce((n, g) => n + all.filter(s => newAnswer(s.uid, g.gid)).length, 0);
    const hear = list.filter(g => g.k === 'mem').reduce((n, g) => n + all.filter(s => (workOf(s.uid, g.gid) || {}).ready && !heardOf(s.uid, g.gid)).length, 0);
    return [...some(read, 'a', tn(read, '{n} new answer', '{n} new answers')), ...some(hear, 'r', tn(hear, '{n} ready to recite', '{n} ready to recite'))];
  }
  if (k === 'from') {
    const q = Object.entries(part('asks')).reduce((n, [uid, qs]) => n + (nameOf(uid) ? Object.entries(qs || {}).filter(([id, x]) => x && x.text && !replyOf(uid, id) && !isSeen(uid, id, x.at)).length : 0), 0);
    const l = sentLessons().filter(x => !((part('added')[x.uid] || {})[x.lid]) && !isSeen(x.uid, x.lid, x.d.sent)).length;
    return [...some(q, 'q', tn(q, '{n} new question', '{n} new questions')), ...some(l, 'l', tn(l, '{n} new lesson', '{n} new lessons'))];      // (a garden offered for the halaqah asks nothing of the teacher: it is not counted)
  }
  return [];
}

// How many things wait on this page, for its button on the Teacher dashboard: data = classroom, as it is saved.
export function countWork(data) {
  const was = S; S = { data: data || {}, people: null };
  try { return ['week', 'from'].reduce((n, k) => n + waitingIn(k).reduce((a, w) => a + w.n, 0), 0); } finally { S = was; }
}

// Question of the day (qotd.js): what students are asked, and choosing another lesson for it.
function quizPart() {
  if (S.qLessons === undefined) { S.qLessons = null; db.get(lessonsOf()).then(v => { S.qLessons = v || {}; invalidate(); }).catch(() => {}); }
  return quizTeacher({ quiz: S.data.quiz, on: isOn(part('set'), 'qotd'), lessons: S.qLessons, pick: S.qPick || '', busy: S.busy, setPick: v => { S.qPick = v; },
    use: l => run(() => saveQuiz(l.title || 'Untitled lesson', questionsOf(l), db.now()), t('Students get its questions from today.')).then(() => { S.qPick = ''; }),
    stop: () => run(() => db.remove(QUIZ), t('There is no question of the day until the next halaqah.')) });
}

// The tick each card needs (roles.js): a card this teacher may not use is not drawn, and a group with no card is not shown.
const NEED = { who: 'did', goals: 'week', lines: 'week', quiz: 'week', asks: 'asks', lessons: 'asks', shown: 'asks', came: 'did', mosaic: 'week', past: 'did' };
const has = p => can(NEED[p]);
const GROUPS = {
  week: [() => t('This week'), () => t('Who has done what, the goals, homework, the reward and the notice'), () => {
    // The table comes first when the week has goals. Settled once a visit, so that nothing jumps while you add some.
    if (S.whoFirst === undefined) S.whoFirst = thisWeek().length > 0;
    const who = has('who') ? whoCard() : '', wk = has('goals') ? weekCard() : '';
    return html`${S.whoFirst ? html`${who}${wk}` : html`${wk}${who}`}${has('quiz') ? quizPart() : ''}`;
  }],
  from: [() => t('From students'), () => t('Their questions, their lessons, and gardens offered for the big screen'), () => html`${has('asks') ? asksCard() : ''}${has('lessons') ? lessonsCard() : ''}${has('shown') ? shownCard() : ''}`],
  class: [() => t('Attendance and past weeks'), () => t('Who came to the halaqah, the class mosaic, earlier weeks'), () => html`${has('came') ? attendCard() : ''}${has('mosaic') ? mosaicCard() : ''}${has('past') ? pastCard() : ''}`],
};

function group(k) {
  const [title, sub, body] = GROUPS[k], open = OPEN[k], wait = waitingIn(k);
  return html`<section class="cl-group" id="gr-${k}" data-key="gr-${k}">
    <h2 class="cl-gh"><button aria-expanded="${open}" aria-controls="gb-${k}" data-onclick="${() => { OPEN[k] = !OPEN[k]; }}">
      <span class="cl-ght"><b>${title()}</b><small>${sub()}</small>${wait.length ? html`<span class="cl-wait">${wait.map(w => html`<span class="pill-s amber">${w.text}</span>`)}</span>` : ''}</span>
      ${icon(open ? 'up' : 'down')}</button></h2>
    <div class="cl-gb" id="gb-${k}" ${open ? '' : 'hidden'}>${open ? body() : ''}</div>
  </section>`;
}

// The row at the top: opens a group and goes to it.
function goTo(k) {
  OPEN[k] = true; invalidate();
  setTimeout(() => {
    const el = document.getElementById('gr-' + k);
    if (!el) return;
    el.querySelector('button').focus({ preventScroll: true });
    el.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, 30);
}
const jumpRow = () => html`<nav class="cl-jump" aria-label="${t('Parts of this page')}">${groupsOn().map(k => {
  const n = waitingIn(k).reduce((a, w) => a + w.n, 0);
  return html`<button class="btn sm" data-onclick="${() => goTo(k)}">${withCount(GROUPS[k][0](), n)}</button>`;
})}</nav>`;

// The page that fits the screen (pages.js): one group at a time.
// The group and the part last chosen stay open for the next visit (from the lesson builder, Settings or People), as on Settings; in memory only.
let openTab = '', openSub = {};
const tabNow = () => { const on = groupsOn(); return on.indexOf(openTab) >= 0 ? openTab : on[0]; };
const short = k => (k === 'week' ? t('This week') : k === 'from' ? t('From students') : t('Attendance'));
// Each group in parts: [key, words, the cards]
const PARTS = {
  week: [['who', () => t('Who did what'), () => whoCard()], ['goals', () => t('Goals'), () => weekCard('goals')], ['lines', () => t('Reward and notice'), () => weekCard('lines')], ['quiz', () => t('Question of the day'), () => quizPart()]],
  from: [['asks', () => t('Questions'), () => asksCard()], ['lessons', () => t('Their lessons'), () => lessonsCard()], ['shown', () => t('Gardens to show'), () => shownCard()]],
  class: [['came', () => t('Who came'), () => attendCard()], ['mosaic', () => t('Mosaic'), () => mosaicCard()], ['past', () => t('Earlier weeks'), () => pastCard()]],
};
// The groups this teacher has a card in, in their order.
function groupsOn() { return Object.keys(GROUPS).filter(k => PARTS[k].some(x => has(x[0]))); }
function partNow() {
  const k = tabNow(), list = PARTS[k].filter(x => has(x[0]) && (x[0] !== 'past' || pastWeeks().length));      // (no tab for earlier weeks while there are none)
  if (S.whoFirst === undefined) S.whoFirst = thisWeek().length > 0;
  const sub = openSub[k] || (k === 'week' && !S.whoFirst ? 'goals' : ''), at = list.find(x => x[0] === sub) || list[0];
  const wait = waitingIn(k), of = { who: () => true, asks: w => w.kind === 'q', lessons: w => w.kind === 'l' };     // what waits, on the part where it is
  return html`${subTabs(list.map(([p, w]) => [p, w(), of[p] ? wait.filter(of[p]).reduce((a, x) => a + x.n, 0) : 0]), at[0], x => { openSub[k] = x; })}${scrolls('cl-' + k + at[0], at[2]())}`;
}
const groupTabs = () => html`<nav class="seg stg-tabs" aria-label="${t('Parts of this page')}">${groupsOn().map(k => {
  const n = waitingIn(k).reduce((a, w) => a + w.n, 0);
  return html`<button type="button" class="${tabNow() === k ? 'on' : ''}" aria-pressed="${tabNow() === k}" title="${GROUPS[k][1]()}" data-onclick="${() => { openTab = k; }}">${withCount(short(k), n)}</button>`;
})}</nav>`;

function peopleLine() {
  const n = students().length, p = S.people;
  let waiting = 0;
  if (p) {
    const st = part('students'), away = part('away'), me = db.uid();
    waiting = Object.keys(p.people).filter(uid => uid !== me && !st[uid] && !away[uid] && !p.leaders[uid]).length;
  }
  return html`<p class="cl-people">${icon('users')} <span>${waiting ? tn(n, '{n} student, {w} waiting to join', '{n} students, {w} waiting to join', { w: waiting }) : tn(n, '{n} student', '{n} students')}</span>${can('people') ? html` <a class="btn sm" href="#/lead/people">${t('People')}</a>` : ''}</p>`;
}

// How the last change went, at the top of the page.
export function notes() {
  const note = typeof S.note === 'string' ? S.note : '';
  return html`${S.err ? html`<p class="notice cl-err">${icon('alert')} <span>${S.err}</span><button class="btn sm ghost" aria-label="${t('Close')}" data-onclick="${() => { S.err = ''; }}">${icon('x')}</button></p>` : ''}
    ${note ? html`<p class="cl-note" data-key="${note}">${icon('check')} <span>${note}</span><button class="btn sm ghost" aria-label="${t('Close')}" data-onclick="${() => { S.note = ''; }}">${icon('x')}</button></p>` : ''}`;
}

export function view() {
  if (S.data === undefined) return html`<div class="lead hist ${fit()}"><div class="center"><div class="spinner"></div></div></div>`;
  return html`<div class="lead hist cl-page ${fit()}">
    <header class="lead-head">${wayBack('#/lead', t('Teacher dashboard'))}<h1>${t('Students’ work')}</h1></header>
    ${fit() ? html`<div class="cl-notes">${notes()}</div>${groupTabs()}${partNow()}` : html`${peopleLine()}
    ${notes()}
    ${jumpRow()}
    ${groupsOn().map(group)}`}
    ${S.edit ? editSheet() : ''}
    ${S.read ? readSheet() : ''}
    ${S.preview ? previewSheet() : ''}
  </div>`;
}
