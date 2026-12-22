// Everything the leader's remote can do to a live session. The leader's device is the
// one that marks answers and keeps score: teams only ever send their own answers.
//
// A session lives at sessions/CODE:
//   meta     who is hosting, which lesson, options
//   pub      what phones and the big screen show right now (written only by the leader)
//   teams    one entry per team phone (written by that phone)
//   answers  answers per block per team (written by that team, read by the leader)
//   marks    "this team has answered" flags, so the big screen can count without seeing answers
//   inbox    questions sent to the leader
//   want     a Question Board: the question the team whose turn it is picked on its phone (its own wish; the remote opens it)
//   priv     the leader's own records: points awarded, bonuses, what has been dealt with
import { db } from './db.js';
import { arr } from './ui.js';
import { isActivity, isGraded, grade, publicBlock, markAll, revealOf, worthOf, playing, topAnswers, topFound } from './blocks.js';
import { saveSummary, seasonBoard, markHeld } from './history.js';
import { mosaicInfo } from './mosaic.js';
import { turnOrder, nextTurn, turnsMark } from './top-turns.js';
import { buzzerHost, buzzerEnter } from './buzzer.js';
import { themeData } from './themes.js';
import { picKey, picLook } from './mytheme.js';
import { cluePub, cleanClues } from './clues.js';
import { liveAt } from './lessons.js';
import { change, late, say, beforePub } from './steps.js';

// A lesson in other languages (PLAN.md C4, lesson-words.js, lesson-say.js): the remote sets this hook while a screen language is on
// and the lesson has translations. It is given what pub is about to show and writes sessions/CODE/say first, so that the words are
// on the phones before the question is (no English flash). null, as for every lesson in English alone: nothing more happens.
export { beforePub };
// The lesson's answers in other languages, which count too (blocks.js alsoAccept), may still be on their way when a remote is opened in
// the middle of a question. Marking waits for them (a promise that always ends), so that a right answer is never first marked wrong.
let coming = null;
export const markAfter = p => { coming = p; };

const CODE_CHARS = 'BCDFGHJKMNPQRSTVWXZ'; // no vowels, so a code never spells a word
const makeCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const S = code => `sessions/${code}`;
// The teacher's own date (2026-12-14), kept with a new halaqah as meta.day: a signed-in student who
// joins it that day is marked as having come (classroom/came/UID/DAY = CODE, see view-play.js).
const pad2 = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };

export async function createSession(lesson, opts = {}, d = db) {
  let code;
  const pk = picKey(lesson.theme), picture = pk ? db.get('pictures/' + pk).catch(() => null) : null;      // (asked for together with the code, not after it)
  do { code = makeCode(); } while (await d.get(`${S(code)}/meta`));
  // "Your own picture" (mytheme.js): the veil travels in meta.look, the two copies of the picture in sessions/CODE/pic.
  // A theme the leader made may have such a picture too; its colours and its veil travel in meta.look.
  const made = themeData(lesson.theme), pic = await picture;
  if (made) { delete made.thumb; if (!(pic && pic.big && pic.small)) delete made.pic; }
  await d.set(S(code), {
    meta: {
      lessonId: lesson.id, title: lesson.title || 'Untitled lesson', theme: lesson.theme || 'andalus',
      at: d.now(), day: dayKey(d.now()), host: d.uid(), solo: !!opts.solo, autoNames: !!opts.autoNames,
      ...(opts.by && opts.by !== d.uid() ? { by: opts.by } : {}),      // a lesson another teacher lets the host change: its maker (PLAN.md B2)
      phoneSlides: !!opts.phoneSlides, rehearsal: !!opts.rehearsal,
      ...(opts.hi ? { hi: opts.hi } : {}), ...(opts.bye ? { bye: opts.bye, ...(opts.byes && Object.keys(opts.byes).length ? { byes: opts.byes } : {}) } : {}),      // the teacher's own words (Settings), the closing ones in other languages too
      ...(opts.lang ? { lang: opts.lang } : {}),      // the big screen's language (none: English); a phone keeps its own (view-tv.js)
      ...(made ? { look: made } : {}), // a theme the leader made travels with the halaqah
      ...(!made && pic && pic.big && pic.small ? { look: picLook(pic) } : {}),
    },
    pub: { idx: -1, total: arr(lesson.blocks).length, step: 'lobby', mosaic: mosaicInfo(lesson), ...(opts.buzz === false ? { sig: { ph: 'off' } } : {}) },
    ...(opts.auto === false ? { priv: { auto: false } } : {}),
    ...(pic && pic.big && pic.small ? { pic: { big: pic.big, small: pic.small } } : {}),
  });
  return code;
}

// The big screen's language, changed from the remote during the halaqah ('en' or nothing: English, the key goes).
export const setTvLang = (code, c) => db.set(`${S(code)}/meta/lang`, c && c !== 'en' ? c : null);

// now: awards that are being written in the same step ({ BLOCK: { TEAM: points } or null }), counted already.
async function totals(code, now) {
  const [kept, bonus, teams] = await Promise.all([
    db.get(`${S(code)}/priv/awards`), db.get(`${S(code)}/priv/bonus`), db.get(`${S(code)}/teams`),
  ]);
  const t = {}, awards = Object.assign({}, kept, now);
  for (const id of Object.keys(teams || {})) t[id] = 0;
  for (const perBlock of Object.values(awards || {})) for (const [id, p] of Object.entries(perBlock || {})) if (id in t) t[id] += +p || 0;
  for (const b of Object.values(bonus || {})) if (b && b.team in t) t[b.team] += +b.pts || 0;
  return t;
}

// The scores the room sees, counted afresh after a bonus or a team that left.
const rescore = code => change(code, async () => ({ pub: { scores: await totals(code) } }), true);

// The block teams are answering: on a Question Board that is the open tile, otherwise the block itself. p: pub as it is.
const cur = (lesson, idx, p) => { const b = arr(lesson.blocks)[idx]; return b && b.type === 'board' ? playing(b, p.tile) : b; };
// Is this what the room is on? (A step meant for a question does nothing once another one is there.)
const isOn = (p, b, step) => !!(b && p.block && p.block.id === b.id && (!step || p.step === step));
// A board tile is worth what is written on it; other questions follow the lesson's settings.
const onBoard = (lesson, idx, b) => arr(lesson.blocks)[idx] !== b;
const worthFor = (lesson, idx, b) => (onBoard(lesson, idx, b) ? +b.points || 0 : worthOf(lesson, idx));
// Where it is kept which team picked a question of the board.
const pickedBy = (code, board, tile) => `${S(code)}/priv/board/${board.id}/by/${tile}`;

// Marks the current block and works out what to show: the reveal, each team's result, the scores. Gives what a step writes (steps.js).
// w: what the same step writes for Top Answers and is not in the database yet: { shown, turns }.
async function markBlock(code, lesson, idx, b, w = {}) {
  if (coming) await coming;
  const base = `${S(code)}/priv`, isBoard = onBoard(lesson, idx, b);
  const [answers, over] = await Promise.all([db.get(`${S(code)}/answers/${b.id}`), db.get(`${base}/over/${b.id}`)]);
  const res = {};
  let reveal = null, given;      // given: the points of this block ({ TEAM: points } or null); undefined when they are not worked out here
  const some = o => (Object.keys(o).length ? o : null);
  if (b.type === 'top' && b.turns) {
    // Taking turns out loud: a team scores the answers you tapped for it.
    const [shown, st] = await Promise.all([w.shown || db.get(`${base}/shown/${b.id}`), w.turns || db.get(`${base}/turns/${b.id}`)]);
    const m = turnsMark(b, shown || {}, (st && st.got) || {});
    Object.assign(res, m.res);
    given = some(m.awards);
    reveal = { rows: m.rows };
  } else if (b.type === 'top') {
    // Top Answers: a team scores an answer once you have revealed it on the board.
    const shown = (await db.get(`${base}/shown/${b.id}`)) || {}, list = topAnswers(b), awards = {};
    const rows = list.map(a => ({ pts: +a.points || 0 }));
    for (const [team, a] of Object.entries(answers || {})) {
      let sum = 0, n = 0;
      for (const i of topFound(b, a && a.v, over && over[team])) if (shown[i] && rows[i]) { sum += rows[i].pts; n++; (rows[i].teams = rows[i].teams || []).push(team); }
      res[team] = { d: sum, n };
      if (sum) awards[team] = sum;
    }
    rows.forEach((r, i) => { if (shown[i]) r.text = list[i].text; });
    given = some(awards);
    reveal = { rows };
  } else if (isGraded(b)) {
    const worth = worthFor(lesson, idx, b), awards = {}, marks = markAll(b, answers, b.type === 'clues' ? await db.get(`${base}/clues/${b.id}/at`) : null);
    for (const [team, a] of Object.entries(answers || {})) {
      const m = marks[team] || { ok: false, part: 0 }, byHand = !!over && team in over;
      const ok = byHand ? !!over[team] : m.ok, part = byHand ? (ok ? m.share || 1 : 0) : m.part;
      // Matching and ordering give part of the points for part of the answer.
      const d = part >= 1 ? worth : part <= 0 ? 0 : Math.round((worth * part) / 5) * 5;
      res[team] = { ok, d };
      if (m.k) res[team].k = m.k; // Clue by clue: how many clues it took
      if (m.of) { res[team].n = m.n; res[team].of = m.of; }
      if (b.type === 'spot' && a) { res[team].v = String(a.v); if (m.hit) res[team].hit = true; } // where they tapped
      if (b.type === 'guess' && a && typeof a.v === 'number') res[team].v = a.v; // shown beside the right number
      if (d) awards[team] = d;
    }
    // Question Board: the team that picked plays for full points. If it is right, the others who are right get half; if it misses, they get them all.
    const by = isBoard ? await db.get(pickedBy(code, arr(lesson.blocks)[idx], b.id)) : null, hit = !!(by && res[by] && res[by].ok);
    if (by) for (const team of Object.keys(awards)) {
      if (hit && team !== by) awards[team] = res[team].d = Math.round(res[team].d / 2);
      res[team].pick = team === by ? 'own' : hit ? 'half' : 'all';
    }
    given = some(awards);
  } else {
    const awards = (await db.get(`${base}/awards/${b.id}`)) || {};
    for (const team of Object.keys(answers || {})) res[team] = { d: +awards[team] || 0 };
  }
  const counted = given === undefined ? null : { [b.id]: given };
  return { pub: { reveal: reveal || revealOf(b, answers), last: { id: b.id, res }, scores: await totals(code, counted) }, ...(counted ? { [`priv/awards/${b.id}`]: given } : {}) };
}
// Two parts of one step: what each writes, together.
const both = (a, b) => ({ ...a, ...b, pub: { ...a.pub, ...b.pub } });

// ---------- Question Board ----------

// Which tiles are used up, and whose turn it is to pick (teams take turns in the order they joined). n: how many picks there were.
async function boardState(code, b, n) {
  const [run, teams, was] = await Promise.all([db.get(`${S(code)}/priv/run`), db.get(`${S(code)}/teams`), n === undefined ? db.get(`${S(code)}/priv/board/${b.id}/n`) : n]);
  const done = {};
  for (const c of arr(b.cats)) for (const t of arr(c.tiles)) if (run && run[t.id] && run[t.id].step === 'reveal') done[t.id] = true;
  const order = Object.entries(teams || {}).sort((x, y) => (x[1].at || 0) - (y[1].at || 0) || (x[0] < y[0] ? -1 : 1)).map(x => x[0]);
  return { done: Object.keys(done).length ? done : null, turn: order.length ? order[(+was || 0) % order.length] : null };
}

// A question of the board is opened: by a tap on the remote, or because the team whose turn it is picked it on its phone (want/TEAM;
// then `by` is that team, and nothing opens once its turn has passed). Whatever is opened, passed or left takes the teams' wishes away
// with it, in the same write: a wish never opens something later.
export const openTile = (code, lesson, idx, tileId, by) => change(code, async p => {
  const board = arr(lesson.blocks)[idx], t = playing(board, tileId);
  if (!t || !isOn(p, board) && !isOn(p, t)) return null;
  if (by) {      // still that team's turn, and still its wish (it may have changed its mind while this remote was asleep)
    const w = await db.get(`${S(code)}/want/${by}`);
    if (p.tile || p.ended || p.turn !== by || (p.done && p.done[tileId]) || !w || w.t !== tileId) return null;
  }
  const at = `${S(code)}/priv/board/${board.id}`;
  const [run, was, counted, state] = await Promise.all([db.get(`${S(code)}/priv/run/${t.id}`), db.get(`${at}/by/${t.id}`), db.get(`${at}/counted/${t.id}`), boardState(code, board)]);
  const team = counted ? was : state.turn;                                  // (a question that is opened again later stays with the team that picked it)
  const open = { want: null, pub: {
    by: team || null, tile: t.id, block: publicBlock(t), step: (run && run.step) || 'ready', opensAt: (run && run.opensAt) || null, endsAt: (run && run.endsAt) || null,
    worth: +t.points || null, reveal: null, last: null, wall: null, board: false, eyesUp: false,
  } };
  if (team && team !== was) open[`priv/board/${board.id}/by/${t.id}`] = team;
  return run && run.step === 'reveal' ? both(open, await markBlock(code, lesson, idx, t)) : open;
});

// Back to the grid. A tile that was played to the end passes the pick to the next team (once).
export const closeTile = (code, lesson, idx) => change(code, async p => {
  const board = arr(lesson.blocks)[idx];
  if (!p.tile) throw late();
  if (p.step !== 'reveal') return place(code, lesson, idx, p);
  const state = (await db.get(`${S(code)}/priv/board/${board.id}`)) || {};
  if (state.counted && state.counted[p.tile]) return place(code, lesson, idx, p);
  const n = (+state.n || 0) + 1;
  return { ...(await place(code, lesson, idx, p, n)), [`priv/board/${board.id}/n`]: n, [`priv/board/${board.id}/counted/${p.tile}`]: true };
});

export const skipTurn = (code, lesson, idx) => change(code, async p => {
  const board = arr(lesson.blocks)[idx];
  if (!isOn(p, board)) throw late();
  const n = (+(await db.get(`${S(code)}/priv/board/${board.id}/n`)) || 0) + 1;
  return { want: null, pub: await boardState(code, board, n), [`priv/board/${board.id}/n`]: n };
});

// ---------- Top Answers ----------

// Reveal (or hide again) one answer on the board; i is its position, 'all' reveals every one.
export async function flipAnswer(code, lesson, idx, i, on = true) {
  const b = arr(lesson.blocks)[idx], at = `${S(code)}/priv/shown/${b.id}`;
  if (i === 'all') await db.set(at, Object.fromEntries(topAnswers(b).map((_, k) => [k, true])));
  else await db.set(`${at}/${i}`, on ? true : null);
  await remark(code, lesson, idx);
}

// Decide by hand whether a team found an answer on the board.
export async function overrideFound(code, lesson, idx, team, i, on) {
  const b = arr(lesson.blocks)[idx];
  await db.set(`${S(code)}/priv/over/${b.id}/${team}/${i}`, on);
  await remark(code, lesson, idx);
}

// ---------- Top Answers, taking turns out loud ----------

const turnsAt = (code, b) => `${S(code)}/priv/turns/${b.id}`;

// What the room sees: the board as it stands, whose turn it is, and each team's misses. st, shown: the records as this step leaves them.
async function turnsPub(code, lesson, idx, b, st, shown) {
  return both(await markBlock(code, lesson, idx, b, { turns: st, shown }), { pub: { turns: { live: true, now: st.now || null, miss: st.miss || null } } });
}

export const startTurns = (code, lesson, idx) => change(code, async p => {
  const b = arr(lesson.blocks)[idx], now = db.now();
  if (!isOn(p, b, 'ready')) throw late();
  const st = (await db.get(turnsAt(code, b))) || {}, first = st.now || nextTurn(turnOrder(await db.get(`${S(code)}/teams`)), st.miss || {}, null);
  return both(await turnsPub(code, lesson, idx, b, { ...st, now: first }), {
    pub: { step: 'live', opensAt: now, endsAt: null }, [`priv/turns/${b.id}/now`]: first || null, [`priv/run/${b.id}`]: { step: 'live', opensAt: now, endsAt: null } });
});

// One tap on the remote. next() edits a copy of the records; the one before is kept for Undo.
const turnStep = (code, lesson, idx, next) => change(code, async p => {
  const b = arr(lesson.blocks)[idx], st = (await db.get(turnsAt(code, b))) || {};
  if (!isOn(p, b, 'live')) throw late();
  const order = turnOrder(await db.get(`${S(code)}/teams`));
  const was = { got: st.got || null, miss: st.miss || null, now: st.now || null };
  const to = next({ got: { ...(st.got || {}) }, miss: { ...(st.miss || {}) }, now: st.now || null }, order);
  if (!to) return null;
  if (topAnswers(b).every((_, i) => to.got[i] != null)) to.now = null; // the board is cleared
  const some = o => (Object.keys(o).length ? o : null), rec = { got: some(to.got), miss: some(to.miss), now: to.now || null };
  return { ...(await turnsPub(code, lesson, idx, b, rec)), [`priv/turns/${b.id}`]: { ...rec, prev: was } };
});

export const turnHit = (code, lesson, idx, i) => turnStep(code, lesson, idx, (st, order) => {
  if (!st.now || st.got[i] != null) return null;
  st.got[i] = st.now; st.now = nextTurn(order, st.miss, st.now); return st;
});
export const turnMiss = (code, lesson, idx) => turnStep(code, lesson, idx, (st, order) => {
  if (!st.now) return null;
  st.miss[st.now] = (+st.miss[st.now] || 0) + 1; st.now = nextTurn(order, st.miss, st.now); return st;
});
export const turnPass = (code, lesson, idx) => turnStep(code, lesson, idx, (st, order) => {
  const next = nextTurn(order, st.miss, st.now); // also gives a turn again after a team joined late or the team whose turn it was left
  if (!next || next === st.now) return null;
  st.now = next; return st;
});

export const turnUndo = (code, lesson, idx) => change(code, async p => {
  const b = arr(lesson.blocks)[idx], prev = await db.get(`${turnsAt(code, b)}/prev`);
  if (!isOn(p, b, 'live')) throw late();
  if (!prev) return null;
  const rec = { got: prev.got || null, miss: prev.miss || null, now: prev.now || null };
  return { ...(await turnsPub(code, lesson, idx, b, rec)), [`priv/turns/${b.id}`]: rec };
});

// The round is over: what nobody said turns over too.
export const endTurns = (code, lesson, idx) => change(code, async p => {
  const b = arr(lesson.blocks)[idx], now = db.now();
  if (!isOn(p, b, 'live')) throw late();
  const [st, run] = await Promise.all([db.get(turnsAt(code, b)), db.get(`${S(code)}/priv/run/${b.id}`)]);
  const all = Object.fromEntries(topAnswers(b).map((_, k) => [k, true])), endsAt = Math.min((run && run.endsAt) || now, now);
  return both(await turnsPub(code, lesson, idx, b, { ...(st || {}), now: null }, all), {
    pub: { step: 'reveal', endsAt }, [`priv/turns/${b.id}/now`]: null, [`priv/turns/${b.id}/prev`]: null, [`priv/shown/${b.id}`]: all,
    [`priv/run/${b.id}/step`]: 'reveal', [`priv/run/${b.id}/endsAt`]: endsAt });
});

// ---------- Buzzer round (js/buzzer.js) ----------

// One tap on the remote during a Buzzer round: open | nobody | right | wrong | undo | answer | next | end | again.
export const buzzerTap = (code, b, what, arg) => buzzerHost(code, b, what, arg, totals);

// ---------- moving through the lesson ----------

export const goTo = (code, lesson, idx) => change(code, p => place(code, lesson, idx, p));

// What the halaqah shows at part idx of the lesson: what the step there writes. n: the picks on a Question Board as this step leaves them.
async function place(code, lesson, idx, p, n) {
  const blocks = arr(lesson.blocks);
  idx = Math.max(-1, Math.min(blocks.length - 1, idx));
  const clear = { reveal: null, last: null, wall: null, board: false, spot: null, opensAt: null, endsAt: null, worth: null, ended: false, eyesUp: false, tile: null, by: null, done: null, turn: null, season: null, turns: null, bz: null, clue: null };
  const out = blocks.some(x => x && x.type === 'board') ? { want: null } : {};      // (only a lesson with a board has wishes)
  if (idx < 0) return { ...out, pub: { ...clear, idx: -1, step: 'lobby', block: null, total: blocks.length } };
  const b = blocks[idx];
  let patch = { ...clear, idx, total: blocks.length, block: publicBlock(b), step: 'show' };
  if (b.type === 'board') Object.assign(patch, await boardState(code, b, n));
  if (b.type === 'buzzer') { const x = await buzzerEnter(code, b); patch.bz = x.bz; if (x.rec) out[`priv/bz/${b.id}`] = x.rec; }
  if (isActivity(b)) {
    const [run, wall] = await Promise.all([db.get(`${S(code)}/priv/run/${b.id}`), db.get(`${S(code)}/priv/wall/${b.id}`)]);
    patch.step = (run && run.step) || 'ready';
    patch.opensAt = (run && run.opensAt) || null;
    patch.endsAt = (run && run.endsAt) || null;
    patch.worth = worthOf(lesson, idx) || null;
    patch.wall = wall || null;
    if (b.type === 'clues' && patch.step === 'live') patch.clue = cluePub(b, await db.get(`${S(code)}/priv/clues/${b.id}`));
    const turns = b.type === 'top' && b.turns && patch.step !== 'ready';
    if (turns || patch.step === 'reveal') {
      const m = turns ? await turnsPub(code, lesson, idx, b, (await db.get(turnsAt(code, b))) || {}) : await markBlock(code, lesson, idx, b);
      patch = { ...patch, ...m.pub };
      for (const k of Object.keys(m)) if (k !== 'pub') out[k] = m[k];
    }
  }
  patch.mosaic = mosaicInfo(lesson); // "Play together": kept in step with the lesson
  if (patch.mosaic) { // the goal counts the teams there when the lesson got going, so a team joining late never takes tiles away
    const n0 = +(p.mosaic && p.mosaic.teams) || Object.keys((await db.get(`${S(code)}/teams`)) || {}).length;
    if (n0) patch.mosaic.teams = n0;
  }
  return { ...out, pub: patch };
}

// Start: teams get discussion time first, then answering opens. (Everything goes out at once: the phones and the big screen wait for nothing.)
export const startBlock = (code, b) => change(code, async p => {
  if (!isOn(p, b, 'ready')) throw late();
  const now = db.now(), opensAt = now + (+b.discuss || 0) * 1000, endsAt = +b.seconds ? opensAt + b.seconds * 1000 : null;
  const out = { pub: { step: 'live', opensAt, endsAt }, [`priv/run/${b.id}`]: { step: 'live', opensAt, endsAt } };
  if (b.type === 'clues') { out.pub.clue = cluePub(b, { k: 1 }); out[`priv/clues/${b.id}`] = { k: 1, at: [now] }; }
  return out;
});

// Clue by clue (js/clues.js): one more clue on the screen and the phones. From now on an answer is worth a little less.
export const nextClue = (code, b) => change(code, async p => {
  if (!isOn(p, b, 'live')) throw late();
  const st = (await db.get(`${S(code)}/priv/clues/${b.id}`)) || { k: 1, at: [0] }, k = (+st.k || 1) + 1;
  if (k > cleanClues(b).length) return null;
  const clue = cluePub(b, { k });      // (what each team has found so far stays: `res`)
  return { say: { clue }, pub: { 'clue/k': clue.k, 'clue/n': clue.n, 'clue/list': clue.list }, [`priv/clues/${b.id}`]: { k, at: [...arr(st.at), db.now()] } };
});

// Each team has one try with every clue. As soon as an answer comes in the remote says here how it went:
// pub.clue.res = { TEAM: { k: the clue it was given with, ok } }. A team that has it is done; the others wait for the next clue.
export async function clueCheck(code, b, p, answers, over) {
  if (coming) await coming;
  const was = (p.clue && p.clue.res) || {}, patch = {};
  for (const [team, a] of Object.entries(answers || {})) {
    const ok = (over && over[team] === true) || !!grade(b, a && a.v), k = +(a && a.k) || +p.clue.k || 1;
    if (!was[team] || was[team].ok !== ok || was[team].k !== k) patch[team] = { k, ok };
  }
  if (Object.keys(patch).length) await db.update(`${S(code)}/pub/clue/res`, patch);
}
// A spelling the list did not have, accepted by hand while the clues are still coming.
export const clueAccept = (code, b, team) => db.set(`${S(code)}/priv/over/${b.id}/${team}`, true);
export const openNow = (code, b) => change(code, async p => {
  if (!isOn(p, b, 'live')) throw late();
  const now = db.now(), endsAt = +b.seconds ? now + b.seconds * 1000 : null;
  return { pub: { opensAt: now, endsAt }, [`priv/run/${b.id}`]: { step: 'live', opensAt: now, endsAt } };
});

// A team that has not locked in: its phone sends what is there as soon as it sees that the time is up (view-play.js timeUp). A moment for that, no longer than needed.
async function lastAnswers(code, b) {
  const until = Date.now() + 1500;
  for (;;) {
    const [teams, answers] = await Promise.all([db.get(`${S(code)}/teams`), db.get(`${S(code)}/answers/${b.id}`)]);
    if (b.type !== 'clues' && Object.keys(teams || {}).every(id => answers && answers[id])) return;
    if (Date.now() > until) return;
    await new Promise(done => setTimeout(done, 150));
  }
}

export async function revealBlock(code, lesson, idx) {
  let b = null, run = {}, endsAt = 0;
  const now = db.now(), still = p => { b = cur(lesson, idx, p); if (!isOn(p, b, 'live')) throw late(); };
  await change(code, async p => {
    still(p);
    run = (await db.get(`${S(code)}/priv/run/${b.id}`)) || {};
    endsAt = Math.min(run.endsAt || now, now);
    return { pub: { endsAt } }; // the phones stop, and send what they have
  });
  if (!run.endsAt || now < run.endsAt + 1500) await lastAnswers(code, b);
  // (meanwhile another remote may have shown it, and gone on: then this one leaves everything as it is)
  await change(code, async p => {
    still(p);
    return both(await markBlock(code, lesson, idx, b), { pub: { step: 'reveal' }, [`priv/run/${b.id}/step`]: 'reveal', [`priv/run/${b.id}/endsAt`]: endsAt });
  });
}

// Mark again, for an answer that arrived at the last moment or one you accepted by hand.
export const remark = (code, lesson, idx) => change(code, async p => {
  const b = cur(lesson, idx, p);
  return isOn(p, b, 'reveal') ? markBlock(code, lesson, idx, b) : null;
}, true);

export async function rerunBlock(code, lesson, idx) {
  let b = null;
  await change(code, async p => {
    b = cur(lesson, idx, p);
    if (!isOn(p, b, 'reveal')) throw late();
    const out = { pub: { step: 'ready', reveal: null, last: null, wall: null, opensAt: null, endsAt: null, turns: null, clue: null, scores: await totals(code, { [b.id]: null }) } };
    if (await db.get(`${S(code)}/priv/hold`) === b.id) out['priv/hold'] = null;      // ("Wait" was for that time)
    for (const k of ['answers', 'marks', 'priv/awards', 'priv/over', 'priv/run', 'priv/wall', 'priv/shown', 'priv/turns', 'priv/clues']) out[`${k}/${b.id}`] = null;
    return out;
  });
  if (arr(lesson.blocks)[idx] !== b) await openTile(code, lesson, idx, b.id); else await goTo(code, lesson, idx);
}

export const setFlag = (code, key, val) => db.set(`${S(code)}/pub/${key}`, val || null);

export async function addBonus(code, team, pts) {
  await db.push(`${S(code)}/priv/bonus`, { team, pts, at: db.now() });
  await rescore(code);
}

// Accept or reject a typed answer by hand.
export async function overrideAnswer(code, lesson, idx, team, ok) {
  const b = cur(lesson, idx, (await db.get(`${S(code)}/pub`)) || {});
  if (!b) return;
  await db.set(`${S(code)}/priv/over/${b.id}/${team}`, ok);
  await remark(code, lesson, idx);
}

// Give a short answer its star points (or take them back).
export async function starAnswer(code, lesson, idx, team, on) {
  const b = arr(lesson.blocks)[idx];
  await db.set(`${S(code)}/priv/awards/${b.id}/${team}`, on ? +b.points || 50 : null);
  const pub = await db.get(`${S(code)}/pub`);
  if (pub && pub.step === 'reveal') await remark(code, lesson, idx);
  else await rescore(code);
}

// Put a team's short answer on the big screen (or take it off).
export async function wallAnswer(code, b, team, item) {
  await db.set(`${S(code)}/priv/wall/${b.id}/${team}`, item);
  await db.set(`${S(code)}/pub/wall/${team}`, item);
}

export const spotQuestion = (code, q) => db.set(`${S(code)}/pub/spot`, q ? { id: q.id, text: q.text } : null);
export const markQuestion = (code, id, state) => db.set(`${S(code)}/priv/inbox/${id}`, state);
export const approveName = (code, team, name) => db.set(`${S(code)}/pub/names/${team}`, name);

export async function removeTeam(code, team) {
  await db.remove(`${S(code)}/teams/${team}`);
  await db.remove(`${S(code)}/pub/names/${team}`);
  await rescore(code);
}

// A team that goes on under another sign-in (its phone signed in or out during the halaqah: view-play.js comeBack) or on another
// phone (the remote's button): everything that belongs to `from` becomes `to`'s, wherever its id stands in the halaqah: points,
// bonuses, answers, whose turn it is, its place in a buzzer round, its approved name. Written in one go. Where both have something
// at the same place (both answered), the larger number or the new phone's own record stays.
export async function moveTeam(code, from, to) {
  if (from === to) return;
  const moved = await change(code, async pub => {
    const [teams, answers, marks, priv, want] = await Promise.all(['teams', 'answers', 'marks', 'priv', 'want'].map(k => db.get(`${S(code)}/${k}`)));
    if (!teams || !teams[from] || !teams[to]) return null;
    const patch = {}, renamed = v => JSON.parse(JSON.stringify(v).split(JSON.stringify(from)).join(JSON.stringify(to)));
    const walk = (o, path) => {
      for (const k of Object.keys(o || {})) {
        const v = o[k], at = `${path}/${k}`;
        if (k === from) { patch[at] = null; const has = o[to]; if (has == null) patch[`${path}/${to}`] = renamed(v); else if (typeof v === 'number' && typeof has === 'number' && v > has) patch[`${path}/${to}`] = v; }
        else if (v === from) patch[at] = to;
        else if (v && typeof v === 'object') walk(v, at);
      }
    };
    walk({ answers, marks, priv, pub, want }, '');
    const out = {}; for (const k of Object.keys(patch)) out[k.slice(1)] = patch[k];
    out[`teams/${from}`] = null; out[`teams/${to}/was`] = null; out[`teams/${to}/key`] = null;
    out[`teams/${to}/at`] = Math.min(+teams[from].at || 0, +teams[to].at || 0) || +teams[to].at;
    return out;
  }, true);
  if (moved) await rescore(code);      // (not when it was gone already: another open remote had moved it)
}

// "This lesson is being run now" (lessons.js liveAt), for the teachers who work on it together. Nothing ever waits for it or depends on it:
// one that stayed behind is harmless, the dashboard looks at the halaqah itself before it shows anything.
export function setLive(code, m, on) {
  if (!m || m.rehearsal || !m.lessonId || !m.host) return;
  db.set(liveAt(m.lessonId, code, m.by || m.host), on ? m.at : null).catch(err => console.warn('live', err));
}

// Finish. Pressed on two remotes at once, one of them does it (the other's step is late: steps.js) and keeps the summary, once.
export async function endSession(code) {
  await change(code, async p => { if (p.ended) throw late(); return { pub: { ended: true, board: true, eyesUp: false, spot: null, season: null, scores: await totals(code) }, 'meta/endedAt': db.now() }; });
  // Keep a summary for afterwards. Finishing never depends on it.
  try { const m = await db.get(`${S(code)}/meta`); setLive(code, m, false); if (m && !m.rehearsal) await markHeld(m.lessonId, m.at, m.host, m.by); await saveSummary(code); } catch (err) { console.error(err); }
}

// Ends a halaqah that was only a test run: it goes away altogether and leaves no results.
// Screens and phones still on its page say that no halaqah uses the code.
export const discardSession = async code => { const m = await db.get(`${S(code)}/meta`); await db.remove(S(code)); setLive(code, m, false); };

// Back from the final standings: the halaqah is running again.
export async function reopen(code, lesson, idx) {
  await change(code, async p => ({ ...(await place(code, lesson, idx, p)), 'meta/endedAt': null }));
  setLive(code, await db.get(`${S(code)}/meta`), true);
}

// After the final standings: the season's table on the big screen (or off again).
export async function showSeason(code, on) {
  await db.set(`${S(code)}/pub/season`, on ? await seasonBoard() : null);
}
