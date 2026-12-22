// What is kept after a halaqah: a short summary of each one (who scored what, which questions
// teams got wrong, what they asked), and from those the season's standings.
// Only the leader can read or write any of it. It holds team names, never anything personal.
//
//   history/season          the season that is running: { id, name, at }
//   history/seasons/ID      seasons that have ended:     { id, name, at, endedAt }
//   history/sessions/ID     one summary per halaqah
import { db, note, seen, whose } from './db.js';
import { mosaicCount } from './mosaic.js';
import { arr, rid } from './ui.js';
import { isActivity, isGraded, markAll, revealOf, summary, answerKey, cleanOptions, topAnswers, topFound, normText, alsoAccept } from './blocks.js';
import { cloudGroups } from './cloud.js';
import { buzzerRows } from './buzzer.js';
import { lessonAt, wordsAt } from './lessons.js';
import { quizAfter } from './qotd.js';

const clip = (s, n) => String((s == null ? '' : s)).slice(0, n);

// Sorts by date, and is the same every time the same halaqah is saved.
// The right answer as the record keeps it: always in English (answerKey() gives the teacher's language, for the screen).
const savedKey = b => (b.type === 'truefalse' ? (b.correct ? 'True' : 'False') : b.type === 'spot' ? 'The marked place' : answerKey(b));

export const recordId = (meta, code) => `${(+meta.at || 0).toString(36)}${code}`;

export async function season() {
  let s = await db.get('history/season');
  if (!s || !s.id) { s = { id: 's' + rid(), name: 'Season 1', at: db.now() }; await db.set('history/season', s); }
  return s;
}

// Reads a halaqah and boils it down. Null when there is nothing worth keeping.
export async function summarize(code) {
  const ses = await db.get(`sessions/${code}`);
  if (!ses || !ses.meta || ses.meta.rehearsal) return null;
  const meta = ses.meta, pub = ses.pub || {}, teams = ses.teams || {}, answers = ses.answers || {}, priv = ses.priv || {};
  const run = priv.run || {}, over = priv.over || {}, awards = priv.awards || {};
  const ids = Object.keys(teams), scores = {};
  // Points are added up from the leader's own records, the same way the leaderboard does it.
  for (const id of ids) scores[id] = 0;
  for (const per of Object.values(awards)) for (const [id, p] of Object.entries(per || {})) if (id in scores) scores[id] += +p || 0;
  for (const x of Object.values(priv.bonus || {})) if (x && x.team in scores) scores[x.team] += +x.pts || 0;
  const played = Object.values(run).some(r => r && r.step === 'reveal') || Object.values(priv.bz || {}).some(r => r && r.played);
  if (!ids.length || (!played && !ids.some(id => scores[id]))) return null; // a halaqah that never got going
  // The same rule as the big screen: a name counts only once you approved it (or names were approved by themselves).
  // The season's table can be shown to the room, so a name you never approved must not get into it.
  const nameOf = id => clip((pub.names && pub.names[id]) || (meta.autoNames && teams[id] && teams[id].name) || 'New team', 24);
  const rec = {
    id: recordId(meta, code), code, at: +meta.at || 0, endedAt: meta.endedAt || null, savedAt: db.now(),
    title: clip(meta.title || 'Untitled lesson', 80), lessonId: meta.lessonId || '', host: meta.host || '', ...(meta.by ? { by: meta.by } : {}),
    teams: ids.map(id => ({ name: nameOf(id), e: teams[id].e || '', c: +teams[id].c || 0, score: +scores[id] || 0 }))
      .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)),
    blocks: [],
    asked: Object.values(ses.inbox || {}).sort((a, b) => (a.at || 0) - (b.at || 0)).map(q => clip(q && q.text, 400)).filter(Boolean),
  };
  if (pub.mosaic) rec.mosaic = mosaicCount(pub.mosaic, scores, ids.length); // played together: how much of the mosaic the room laid
  // Every activity in lesson order; a Question Board's questions count one by one.
  // The lesson is the host's own (lessons/HOST/LID): another teacher may not read it, and then the rows of an earlier save are kept.
  const lesson = await hostLesson(meta.lessonId, meta.host, meta.by), each = [];
  for (const b of arr(lesson && lesson.blocks)) {
    if (b.type === 'board') for (const c of arr(b.cats)) for (const t of arr(c.tiles)) each.push({ b: t, cat: c.name || '' });
    else if (isActivity(b) || b.type === 'buzzer') each.push({ b });
  }
  // Answers typed in other languages count here as they did on the night: in the languages the remote sent words for (`say`; none in a
  // halaqah in English alone, and then nothing more is read). Marking below waits for nothing, so what was set before is put back after it.
  const said = lesson && ses.say ? Object.keys(ses.say) : [];
  const words = said.length ? await db.get(wordsAt(meta.lessonId, meta.by || meta.host || undefined)).catch(() => null) : null;
  const before = words ? alsoAccept(Object.fromEntries(said.filter(c => words[c]).map(c => [c, words[c]]))) : null;
  for (const { b, cat } of each) {
    if (b.type === 'buzzer') { rec.blocks.push(...buzzerRows(b, priv.bz && priv.bz[b.id], nameOf)); continue; } // one row per question played
    if (!run[b.id] || run[b.id].step !== 'reveal') continue; // only what was played to the end
    const ans = answers[b.id] || {}, who = Object.keys(ans).filter(id => id in teams), ov = over[b.id] || {};
    const row = { id: b.id, t: b.type, q: clip(summary(b), 200), n: who.length };
    if (cat) row.cat = clip(cat, 28);
    if (isGraded(b)) {
      const marks = markAll(b, ans);
      let ok = 0, part = 0;
      for (const id of who) {
        const m = marks[id] || { ok: false, part: 0 }, byHand = id in ov, good = byHand ? !!ov[id] : m.ok;
        if (good) ok++;
        part += byHand ? (good ? 1 : 0) : m.part;
      }
      row.ok = ok;
      row.key = clip(savedKey(b), 200);
      if (b.type === 'match' || b.type === 'order') row.avg = who.length ? Math.round((part / who.length) * 100) : 0;
      if (b.type === 'choice' || b.type === 'truefalse') {
        const r = revealOf(b, ans);
        row.opts = b.type === 'choice' ? cleanOptions(b).map(o => clip(o.text, 90)) : ['True', 'False'];
        row.counts = r.counts; row.right = r.correct;
      }
      if (b.type === 'blank' || b.type === 'clues') { // what teams typed that was not accepted
        const wrong = who.filter(id => !(id in ov ? ov[id] : marks[id] && marks[id].ok)).map(id => clip(ans[id].v, 60)).filter(Boolean);
        if (wrong.length) row.wrong = [...new Set(wrong)].slice(0, 12);
      }
      if (b.type === 'guess') row.says = who.map(id => ({ name: nameOf(id), text: String(ans[id].v), star: !!(marks[id] && marks[id].ok) }));
    } else if (b.type === 'poll') {
      row.opts = cleanOptions(b).map(o => clip(o.text, 90)); row.counts = revealOf(b, ans).counts;
    } else if (b.type === 'short') {
      row.says = who.map(id => ({ name: nameOf(id), text: clip(ans[id].v, 280), star: !!(awards[b.id] && awards[b.id][id]) }));
    } else if (b.type === 'cloud') { // the words that came in, most teams first
      row.says = cloudGroups(Object.fromEntries(who.map(id => [id, ans[id]]))).slice(0, 24).map(g => ({ name: g.teams.length === 1 ? '1 team' : `${g.teams.length} teams`, text: clip(g.t, 24), star: false }));
    } else if (b.type === 'top' && b.turns) { // taken in turns out loud: who found each answer is in the leader's records
      const got = (priv.turns && priv.turns[b.id] && priv.turns[b.id].got) || {};
      row.n = Object.keys(teams).length;
      row.rows = topAnswers(b).map((a, i) => ({ text: clip(a.text, 60), n: got[i] != null ? 1 : 0 }));
    } else if (b.type === 'top') {
      const found = who.map(id => topFound(b, ans[id].v, ov[id]));
      row.rows = topAnswers(b).map((a, i) => ({ text: clip(a.text, 60), n: found.filter(f => f.has(i)).length }));
    }
    rec.blocks.push(row);
  }
  if (words) alsoAccept(before);
  return rec;
}

// The lesson of a halaqah, where it lives: its maker's (by, a lesson another teacher let the host change: PLAN.md B2), else the host's
// own; null when it is gone or not yours to read.
const hostLesson = (id, host, by) => (id ? db.get(lessonAt(id, by || host || undefined)).catch(() => null) : Promise.resolve(null));

// A lesson remembers when it was last used (heldAt), so that the dashboard can put it under its month. It is written where the lesson
// lives: a lesson shared with the host (by) at its maker's, otherwise at the host's (host: that halaqah's meta.host; none on results saved
// earlier). A second teacher of the same halaqah may press Finish: the lesson is the same one. A refused read or write is let go.
export async function markHeld(id, at, host, by) {
  if (!id || !at) return;
  const where = lessonAt(id, by || host || undefined);
  try { const l = await db.get(where); if (l && !(l.heldAt >= at)) await db.update(where, { heldAt: at }); } catch (err) { console.warn(err); }
}
// Once on each device: the lessons that were used before this was kept, from the results.
export async function heldBefore() {
  try {
    if (localStorage.getItem('hl.held')) return;
    const last = {};
    // only halaqahs of your own lessons: a lesson shared with the host (by) may have the same id as one of yours
    for (const r of Object.values((await db.get('history/sessions')) || {})) if (r && r.lessonId && r.at && !(r.by ? r.by !== db.uid() : r.host && r.host !== db.uid())) last[r.lessonId] = Math.max(last[r.lessonId] || 0, r.at);
    for (const [id, at] of Object.entries(last)) await markHeld(id, at);
    localStorage.setItem('hl.held', '1');
  } catch (err) { console.warn(err); }
}

// Saves (or brings up to date) the summary of a halaqah. What you changed by hand afterwards is kept:
// the season it belongs to, whether it counts, and any team you renamed.
export async function saveSummary(code) {
  const rec = await summarize(code);
  if (!rec) return null;
  if (await db.get(`history/gone/${rec.id}`)) return null; // a summary you removed yourself stays removed
  const old = await db.get(`history/sessions/${rec.id}`);
  rec.season = (old && old.season) || (await season()).id;
  rec.counts = old ? old.counts !== false : true;
  if (old) {
    for (const t of rec.teams) { const was = arr(old.teams).find(o => o.was === t.name); if (was) { t.was = t.name; t.name = was.name; } }
    if (!rec.blocks.length && arr(old.blocks).length) rec.blocks = arr(old.blocks); // the lesson has since been deleted
  }
  await db.set(`history/sessions/${rec.id}`, rec);
  await markHeld(rec.lessonId, rec.at, rec.host, rec.by);
  // the same questions again, one a day, for the students (qotd.js); the summary never depends on it
  try { await quizAfter(await hostLesson(rec.lessonId, rec.host, rec.by), rec); } catch (err) { console.warn(err); }
  return rec;
}

// The halaqah you ran last gets its summary even if Finish was never pressed.
// Called before the next one starts and whenever you open the past halaqahs. True when there was one to save;
// saving() is called just before (the page of results says then that one is still on its way).
export async function catchUp(saving) {
  try {
    const last = await db.get(`state/${db.uid()}/last`);
    const meta = last && (await db.get(`sessions/${last}/meta`));
    if (!meta || meta.rehearsal) return false;
    const old = await db.get(`history/sessions/${recordId(meta, last)}`);
    if (old && old.endedAt && old.endedAt === meta.endedAt) return false; // already saved as it ended
    if (saving) saving();
    return !!(await saveSummary(last));
  } catch (err) { console.error(err); return false; }
}

// Everything, newest halaqah first.
export async function loadHistory() {
  const of = whose(), h = (await db.get('history')) || {}, now = h.season && h.season.id ? h.season : await season();      // (one question to the server, not two)
  note('history', { ...h, season: now }, of);
  return sorted(h, now);
}
// The same as it was read last in this visit, or null: to look at until the newest is there. (A change made from here since then: null.)
export const lastHistory = () => { const h = seen('history'); return h && h.season && h.season.id ? sorted(h, h.season) : null; };
function sorted(h, now) {
  const sessions = Object.values(h.sessions || {}).filter(r => r && r.id).sort((a, b) => (b.at || 0) - (a.at || 0));
  const seasons = [now, ...Object.values(h.seasons || {}).filter(s => s && s.id && s.id !== now.id).sort((a, b) => (b.at || 0) - (a.at || 0))];
  return { season: now, seasons, sessions };
}

// A season's table. Teams are told apart by name: "The Noor" one week and "noor" the next are one team.
export const counted = (sessions, seasonId) => sessions.filter(x => x.season === seasonId && x.counts !== false);

export function standings(sessions, seasonId) {
  const rows = new Map();
  for (const r of counted(sessions, seasonId).sort((a, b) => (a.at || 0) - (b.at || 0))) {
    const seen = new Set();
    for (const t of arr(r.teams)) {
      const key = normText(t.name) || String(t.name || '').toLowerCase().trim();
      if (!key) continue;
      const row = rows.get(key) || { key, name: t.name, e: t.e, c: t.c, pts: 0, weeks: 0 };
      row.name = t.name; row.e = t.e; row.c = t.c; // the latest spelling and look
      row.pts += +t.score || 0;
      if (!seen.has(key)) { row.weeks++; seen.add(key); }
      rows.set(key, row);
    }
  }
  return [...rows.values()].sort((a, b) => b.pts - a.pts || a.name.localeCompare(b.name));
}

// The season's table as the big screen shows it.
export async function seasonBoard() {
  const h = await loadHistory();
  return {
    name: clip(h.season.name, 40), n: counted(h.sessions, h.season.id).length,
    rows: standings(h.sessions, h.season.id).slice(0, 12).map(r => ({ name: clip(r.name, 24), e: r.e || '', c: +r.c || 0, pts: r.pts, weeks: r.weeks })),
  };
}

// Ends the season that is running and starts a new one. Earlier halaqahs stay with their own season.
export async function startSeason(name) {
  const cur = await season(), now = db.now();
  await db.set(`history/seasons/${cur.id}`, { ...cur, endedAt: now });
  const next = { id: 's' + rid(), name: clip(String(name || '').trim(), 40) || 'New season', at: now };
  await db.set('history/season', next);
  return next;
}

export const renameSeason = async name => { const cur = await season(); await db.set('history/season/name', clip(String(name || '').trim(), 40) || cur.name); };
export const setCounts = (id, on) => db.set(`history/sessions/${id}/counts`, !!on);
export const removeRecord = async id => { await db.set(`history/gone/${id}`, true); await db.remove(`history/sessions/${id}`); };

// A team that joined under another name one week can be given its usual name, so its points add up.
export async function renameTeam(id, i, name) {
  const at = `history/sessions/${id}/teams/${i}`, t = await db.get(at);
  name = clip(String(name || '').trim(), 24);
  if (!t || !name || name === t.name) return;
  await db.update(at, { name, was: t.was || t.name });
}

// How well each marked question of a lesson went the last time it was asked: { blockId: share right, 0 to 1 }.
export function hardest(sessions, lessonId) {
  const out = {};
  for (const r of sessions.filter(x => x && x.lessonId === lessonId).sort((a, b) => (a.at || 0) - (b.at || 0))) {
    for (const b of arr(r.blocks)) { const s = share(b, arr(r.teams).length); if (s !== null) out[b.id] = s; } // a later halaqah has the last word
  }
  return out;
}

// How much of a question the room got right, 0 to 1. A team that sent no answer counts as a miss.
// Null where there is no right answer to miss.
export function share(b, teams) {
  const n = +(b && b.n) || 0, of = Math.max(n, +teams || 0);
  if (!of) return null;
  if (b.t === 'match' || b.t === 'order') return ((+b.avg || 0) / 100) * (n / of);
  if (b.t === 'choice' || b.t === 'truefalse' || b.t === 'blank' || b.t === 'clues') return (+b.ok || 0) / of;
  return null;
}

// The marked questions fewer than 6 in 10 teams got right, hardest first.
export const REVISIT = 0.6;
export function toRevisit(rec) {
  const of = arr(rec.teams).length;
  return arr(rec.blocks).map(b => ({ b, s: share(b, of) })).filter(x => x.s !== null && x.s < REVISIT).sort((x, y) => x.s - y.s).map(x => x.b);
}
