// The leader's remote. One big button moves the halaqah along; everything teams send
// arrives here first, and nothing a student types reaches the big screen until you tap it.
// words: lead
import { html, invalidate, arr, tip, nextSecond } from './ui.js';
import { t, tn, tvLangs, tvKeep } from './i18n.js';
import { tvName } from './lesson-help.js';
import { db, scope } from './db.js';
import { door } from './sure.js';
import { applyTheme } from './themes.js';
import { icon, chip, teamColor } from './icons.js';
import { typeLabel, isActivity, isGraded, summary, answerKey, placed, optionTexts, publicBlock, grade, playing, topAnswers, topFound, normText, alsoAccept } from './blocks.js';
import * as host from './host.js';
import { standing } from './steps.js';
import { recordId } from './history.js';
import { lessonAt, withAt, wordsAt } from './lessons.js';
import { can, canAny } from './roles.js';
import { joinHost } from './view-tv.js';
import { keepAwake, awakeFor } from './awake.js';
import { toolsTab, toolBar } from './tools.js';
import { cloudPanel } from './cloud.js';
import { memPanel } from './memorise.js';
import { cluePanel, pointsAt } from './clues.js';
import { spotPanel } from './spot.js';
import { turnsPrimary, turnsPanel } from './top-turns.js';
import { buzzPath, buzzerSeen, buzzerPrimary, buzzerPanel } from './buzzer.js';
import { remoteBack, framed } from './logo.js';
import { withCount } from './pages.js';
import { signalCard } from './signal.js';
import { feastNow, seasonFor } from './hijri.js';
import { withView, seedOf } from './garden/looks.js';
import { snapshot } from './garden/model.js';
import { classGarden } from './garden/commons.js';
import { dayKey } from './hub.js';
import { BONUS, lessonSet, loadSet } from './settings.js';
const sigCard = () => signalCard(S.pub, (k, v) => act(() => db.set(`${base()}/pub/sig/${k}`, v))); // Signals: a buzz and a soft pulse on phones, no sound

// Buzzer round: what the remote's taps do.
const buzzSend = b => (what, arg) => host.buzzerTap(S.code, b, what, arg);

// Top Answers taken in turns out loud: what the remote's taps do.
const turnsRun = idx => ({
  start: () => host.startTurns(S.code, S.lesson, idx), end: () => host.endTurns(S.code, S.lesson, idx),
  hit: i => host.turnHit(S.code, S.lesson, idx, i), miss: () => host.turnMiss(S.code, S.lesson, idx),
  pass: () => host.turnPass(S.code, S.lesson, idx), undo: () => host.turnUndo(S.code, S.lesson, idx),
});

let S, sc, tick, remarkTimer, pickTimer, gate = null; // gate: a "no halaqah" from the watch is made certain before it is said (sure.js door)
const base = () => `sessions/${S.code}`;

export function enter(code) {
  code = code.toUpperCase();
  S = { code, meta: undefined, lesson: null, lessonId: null, pub: null, teams: {}, answers: {}, inbox: {}, priv: {}, block: null, tab: 'now', want: null, picked: '', busy: false, ending: false, removing: null, rerun: null, auto: null, held: null, bonus: BONUS.usual, mayAdd: false, added: {} };
  const mine = S; loadSet().then(v => { mine.bonus = BONUS[lessonSet(v).bonus] || BONUS.usual; invalidate(); });
  sc = scope();
  if (gate) gate.leave();
  gate = door({ db, path: `${base()}/meta`, open: watchAll, none: () => metaSeen(null), draw: invalidate, shut: () => sc.clear() });
  gate.start();
  window.addEventListener('keydown', onKey); window.addEventListener('hl-connection', onLine); document.addEventListener('visibilitychange', onShow);
}
function metaSeen(v) {
  if (!gate.said(v)) return;
  S.meta = v;
  if (v && together(v)) return;
  awakeFor(v, db.now());
  if (v) {
    applyTheme(v.theme, v.look);
    // the lesson is the host's own (lessons/HOST/LID, lessons.js)
    const other = v.lessonId !== S.lessonId; S.lessonId = v.lessonId;
    sc.watch('lesson', lessonAt(v.lessonId, v.by || v.host || undefined), l => { if (l || !S.lesson) S.lesson = l; S.gone = !S.lesson; invalidate(); soon(); teamPicks(); });      // (nothing new while it is the same lesson)
    if (other) { mayAdd(v); startSay(v); }
  }
  invalidate();
}
// Another teacher's halaqah (PROJECT_GUIDE, "two teachers"): this remote is for the teachers who work on that lesson together, for as long
// as they do (with/MAKER/LID/ME; the maker's own: with/ME/LID/HOST) and may run a halaqah. The rules say the same. When that stops, this
// remote closes with a sentence and the halaqah goes on for the teacher who started it. True: closed.
function together(m) {
  const me = db.uid(), maker = m.by || m.host;
  if (m.host === me) return false;
  if (S.shut) return true;
  sc.watch('may', maker === me ? withAt(m.lessonId, m.host) : withAt(m.lessonId, me, maker), v => {
    if (v === true && !S.may) db.set(`state/${me}/help`, S.code).catch(err => console.warn(err));      // (which halaqah: the rules then let its Finish date the lesson)
    S.may = v === true; if (!S.may) shutOut(); else invalidate();
  });
  return !!S.shut;
}
function shutOut() { if (S.shut) return; S.shut = true; leave(); invalidate(); }
// Everything the remote listens to. Opened again as a whole when the database had refused it.
function watchAll() {
  const code = S.code;
  sc.watch('meta', `${base()}/meta`, metaSeen);
  if (S.shut) return;
  sc.watch('teams', `${base()}/teams`, v => { S.teams = v || {}; sameTeam(); invalidate(); soon(); });
  sc.watch('inbox', `${base()}/inbox`, v => { S.inbox = v || {}; invalidate(); });
  sc.watch('priv', `${base()}/priv`, v => { S.priv = v || {}; invalidate(); soon(); });
  sc.watch('pub', `${base()}/pub`, v => {
    const was = S.pub && doing();
    if (S.pub && !S.busy && standing(S.pub) !== standing(v)) S.far = Date.now();      // (a step this remote did not take: see onward)
    S.pub = v;
    if (was && was !== doing()) S.at = Date.now();      // (a step taken on another remote, or by itself: the big button rests here too)
    const id = (v && v.block && v.block.id) || null;
    if (id !== S.block) { S.block = id; S.answers = {}; S.rerun = null; S.auto = null; S.held = null; }
    if (v && v.step === 'ready') S.held = null;      // (cleared to be run again, perhaps on another remote)
    sc.watch('answers', id ? `${base()}/answers/${id}` : null, a => {      // (nothing new while it is the same question)
      S.answers = a || {};
      // an answer that slipped in just as you revealed still gets marked
      if (S.pub && S.pub.step === 'reveal') { clearTimeout(remarkTimer); remarkTimer = setTimeout(() => host.remark(S.code, S.lesson, S.pub.idx), 400); }
      invalidate(); soon();
    });
    sc.watch('buzz', buzzPath(code, v), x => buzzerSeen(S.code, S.pub, x)); // Buzzer round: who pressed first
    // Question Board: the question the team whose turn it is picked on its phone. Listened to only while the board waits for a pick.
    sc.watch('want', waits(v) ? `${base()}/want` : null, w => { S.want = w; teamPicks(); });
    if (!waits(v)) S.want = null; else teamPicks();
    if (S.say) S.say(v);      // the lesson in other languages: words pub needs now that were not sent yet (a reveal, a clue, a found answer)
    invalidate(); soon();
  });
  // Gardens students offered to show (teachers only), and the class's place for the garden's sky.
  sc.watch('shown', 'classroom/shown', v => { S.shown = v || {}; invalidate(); });
  sc.watch('commons', 'commons/n', v => { S.commons = +v || 0; invalidate(); });
  sc.watch('lakeday', 'commons/day/' + dayKey(), v => { S.lakeDay = v || {}; invalidate(); });
  sc.watch('gplace', 'classroom/garden', v => { S.gplace = v || {}; invalidate(); });
}

export function leave() { gate.leave(); host.beforePub(null); host.markAfter(null); alsoAccept(null); sc.clear(); clearTimeout(tick); tick = 0; clearTimeout(remarkTimer); clearTimeout(pickTimer); window.removeEventListener('keydown', onKey); window.removeEventListener('hl-connection', onLine); document.removeEventListener('visibilitychange', onShow); keepAwake(false); }

// The lesson in other languages (PLAN.md C4, lesson-say.js, loaded only here and only when needed). The screen languages that are on
// (settings/langs) and this lesson's words in them (words/MAKER/LID) are read once when the remote opens. With none, nothing more
// happens, as before. With some, the remote writes sessions/CODE/say: the words of what pub shows, just before it shows it (host.js
// beforePub) and whenever pub needs a line that was not sent (the pub watcher above). Never a timer.
// The same words say what counts as a typed answer in those languages (blocks.js alsoAccept).
function startSay(m) {
  const mine = S;
  S.say = null; host.beforePub(null); alsoAccept(null);
  const read = db.get('settings/langs').then(v => {
    if (mine === S) { S.tvLangs = tvLangs(v); if (S.tvLangs.length) invalidate(); }      // the big screen's language (tvCard)
    if (mine !== S || !v || typeof v !== 'object' || !Object.keys(v).some(k => v[k] === true)) return null;
    return Promise.all([import('./lesson-say.js'), db.get(wordsAt(m.lessonId, m.by || m.host || undefined))]).then(([x, W]) => {
      if (mine !== S || S.lessonId !== m.lessonId || !W || typeof W !== 'object') return;
      const keep = {};
      for (const c of x.screenLangs(v)) if (W[c] && typeof W[c] === 'object') keep[c] = W[c];
      if (m.lang && W[m.lang] && typeof W[m.lang] === 'object') keep[m.lang] = W[m.lang];      // the big screen's language, even if no phone chose it
      if (!Object.keys(keep).length) return;
      alsoAccept(keep); invalidate();
      const write = x.sayer(S.code, keep, m.title);
      S.say = p => { write(p).catch(err => console.warn('say', err)); };
      host.beforePub((code, patch) => (mine === S && code === S.code ? write(Object.assign({}, S.pub || {}, patch)) : null));
      S.say(S.pub);
    });
  }).catch(err => console.warn('say', err)).then(() => { if (mine === S) host.markAfter(null); });
  host.markAfter(read);
}

// "Also accept this from now on" (PLAN.md C3 point 5): a typed answer you counted as right by hand becomes one more answer that counts,
// in the lesson itself (answers-add.js, loaded only when pressed). Only for a teacher with "Lessons" (roles.js) who may change this
// lesson: their own, or one its maker lets them change (with/MAKER/LID/ME, asked once). In a Rehearsal the remote's database is the
// in-browser copy (?local=1, view-rehearse.js), so the real lesson is never changed from there.
function mayAdd(m) {
  const mine = S, owner = m.by || m.host, me = db.uid();
  S.mayAdd = false;
  if (m.rehearsal || !can('lessons') || !owner || !m.lessonId) return;      // never in a rehearsal: there it would only change the throwaway copy
  if (owner === me) { S.mayAdd = true; return; }
  db.get(withAt(m.lessonId, me, owner)).then(g => { if (mine === S && S.lessonId === m.lessonId) { S.mayAdd = g === true; invalidate(); } }, () => {});
}
const addKey = (b, v) => b.id + '|' + normText(v).replace(/ /g, '');
function acceptLater(b, v) {
  const k = addKey(b, v), m = S.meta, mine = S;
  if (S.added[k] || !m) return;
  S.added[k] = 'busy';
  return import('./answers-add.js').then(x => x.acceptOne(lessonAt(m.lessonId, m.by || m.host), b.id, String(v)))
    .then(r => { mine.added[k] = r === 'added' || r === 'had' ? 'done' : r; }, err => { console.warn(err); mine.added[k] = 'failed'; });
}
function added(st) {
  switch (st) {
    case 'done': return t('Added');
    case 'busy': return t('Adding…');
    case 'full': return t('This question has all the answers it can take');
    case 'long': return t('The lesson is too long to add more');
    case 'gone': return t('The question is not in the lesson any more');
    case 'failed': return t('Not added. Check the connection');
  }
  return '';
}
function acceptButton(b, v) {
  const k = addKey(b, v), st = S.added[k];
  if (st) return html`<span class="rm-added" data-key="also" role="status">${st === 'done' ? html`${icon('check')} ` : ''}${added(st)}</span>`;
  return html`<button class="btn sm rm-also" data-key="also" data-onclick="${() => acceptLater(b, v)}">${t('Also accept this from now on')}</button>`;
}

// While a question runs, the remote looks again (autoShow) whenever something it reads changes, and draws again when the seconds shown change.
function soon() {
  clearTimeout(tick); tick = 0;
  const p = S.pub; if (!p || p.step !== 'live') { S.auto = null; return; }      // (revealed meanwhile: nothing goes on by itself any more)
  autoShow();
  const now = db.now(), ms = Math.min(nextSecond(p.opensAt, now), nextSecond(p.endsAt, now), S.auto ? nextSecond(S.auto.at, Date.now()) : Infinity);
  if (ms < Infinity) tick = setTimeout(() => { tick = 0; if (!document.hidden) invalidate(); soon(); }, ms + 20);
}
function onShow() { if (!document.hidden && S) { invalidate(); soon(); } }

function onKey(e) {
  if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName) || !S.lesson) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); if (!e.repeat) big(primary()); }
  if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); if (!e.repeat) onward(goBack); }
}

// Back: out of an open Question Board tile first, otherwise to the block before.
const goBack = () => (S.pub.tile ? host.closeTile(S.code, S.lesson, S.pub.idx) : S.pub.ended ? host.reopen(S.code, S.lesson, S.pub.idx) : host.goTo(S.code, S.lesson, S.pub.idx - 1));

async function act(fn) {
  if (S.busy) return;
  S.busy = true; invalidate();
  try { await fn(); } catch (err) { if (!(err && err.late)) console.error(err); }      // (late: another remote took this step first, steps.js)
  finally { S.busy = false; S.at = Date.now(); invalidate(); soon(); if (sc) { sameTeam(); teamPicks(); } }
}
// The team whose turn it is chose a question on its own phone (view-play.js, sessions/CODE/want/TEAM): it opens as if it had been tapped
// here. Only while it is that team's turn on this board and nothing is open; one wish once. With two remotes open one of them does it.
const waits = p => !!(p && p.block && p.block.type === 'board' && !p.tile && !p.ended);
function teamPicks(now) {
  const p = S.pub, by = waits(p) && p.turn, w = by && S.want && S.want[by];
  if (!w || S.busy || !S.lesson || w.b !== p.block.id || (p.done && p.done[w.t])) return;
  const key = `${by} ${w.t} ${w.at}`, idx = p.idx;
  if (S.picked === key || !playing(blocks()[idx], w.t)) return;
  // A moment later: a remote that wakes up hears one after the other what happened while it slept, and only the last of it counts.
  clearTimeout(pickTimer);
  if (now !== true) { pickTimer = setTimeout(() => teamPicks(true), 200); return; }
  S.picked = key; act(() => host.openTile(S.code, S.lesson, idx, w.t, by).catch(err => { if (!err.late) pickFailed(key); throw err; }));
}
// It could not be opened, though nobody was before it: tried once more, now or as soon as the line is back (the phone says that it waits).
const online = () => !db.connected || db.connected();
function pickFailed(key) {
  if (S.again === key) return;
  S.again = key; if (online()) S.picked = ''; else S.missed = true;
}
function onLine() { if (S && S.missed && online()) { S.missed = false; S.picked = ''; teamPicks(); } }
// A team that came back under another sign-in (view-play.js comeBack; the rules let it say so only with that team's own secret) gets
// all it had, by itself. Never in the middle of a tap on this remote.
function sameTeam() {
  if (S.busy) return;
  const to = Object.keys(S.teams).find(id => { const w = S.teams[id] && S.teams[id].was; return w && w !== id && S.teams[w]; });
  if (to && S.moved !== to) { S.moved = to; const code = S.code, from = S.teams[to].was; act(() => host.moveTeam(code, from, to)); }
}
// Another phone, the same team (the first one ran out of battery): two teams with one name. The teacher says so with a button.
const plainName = id => normText((S.teams[id] && S.teams[id].name) || '').replace(/ /g, '');
const twinOf = id => { const n = plainName(id); return n ? Object.keys(S.teams).find(x => x !== id && plainName(x) === n && (+S.teams[x].at || 0) < (+S.teams[id].at || 0)) : null; };
// A thumb that taps twice, or two taps that come together: what a button says has just changed under it, so the second tap would do
// something nobody meant (start a question and give its answer away). For half a second after a step the big button and the keys rest;
// so does a "for sure" button that has only just appeared where the first one stood.
const REST = 500;
// The other buttons that take a step (a question of the board, the next team, a turn, the buzzers, Back) rest only after a step that
// came from somewhere else, another remote or a team's buzz: what was on this screen a moment ago is not what the press would do now.
const onward = fn => (Date.now() - (S.far || 0) > REST ? act(fn) : undefined);
const doing = () => { const p = S.pub || {}, x = primary(); return `${p.idx} ${p.step} ${x ? x.label : ''}`; };      // what the big button would do now
const big = p => { if (p && !S.busy && Date.now() - (S.at || 0) > REST) act(p.run); };
const armed = f => () => { f(); S.asked = Date.now(); };
const sureNow = f => () => (Date.now() - (S.asked || 0) > REST ? f() : undefined);

const blocks = () => arr(S.lesson && S.lesson.blocks);
const nameOf = id => (S.pub && S.pub.names && S.pub.names[id]) || (S.teams[id] && S.teams[id].name) || 'Team';
const toolCtx = () => ({ code: S.code, pub: S.pub || {}, priv: S.priv, teams: S.teams, nameOf, act, goTools: () => { S.tab = 'tools'; } }); // for tools.js
const pendingNames = () => (S.meta.autoNames ? [] : Object.keys(S.teams).filter(id => !(S.pub && S.pub.names && S.pub.names[id])));

// While answers are open: has every team sent one?
const everyone = (b, p) => { const ids = Object.keys(S.teams); return p.step === 'live' && isActivity(b) && !b.turns && b.type !== 'buzzer' && ids.length > 0 && (b.type === 'clues' && p.clue ? ids.every(id => hasIt(p, id)) || (p.clue.k >= p.clue.n && ids.every(id => S.answers[id] && (hasIt(p, id) || (+S.answers[id].k || 1) >= p.clue.k))) : ids.every(id => S.answers[id])); };
const hasIt = (p, id) => !!(p.clue && p.clue.res && p.clue.res[id] && p.clue.res[id].ok);
// Clue by clue: each answer is looked at as soon as it comes, so that the team knows whether to try again with the next clue.
let checking = false, missed = false;
function checkClues(b, p) {
  if (checking || S.busy) missed = true;
  if (!b || b.type !== 'clues' || p.step !== 'live' || !p.clue || checking || S.busy) return;
  checking = true;
  missed = false; host.clueCheck(S.code, b, p, S.answers, S.priv.over && S.priv.over[b.id]).catch(err => console.warn(err)).finally(() => { checking = false; if (missed) soon(); });      // (an answer that came while it looked is looked at next)
}

// Once every team has answered there is nothing left to wait for: after a short beat the answers close
// and the answer shows by itself, as if the big button were pressed. "Wait" on the remote stops it for
// this question; the switch under Tools turns it off (sessions/CODE/priv/auto = false; missing = on).
const BEAT = 3000;
const autoOff = () => S.priv.auto === false;
function autoShow() {
  const p = S.pub, outer = blocks()[(p.idx == null ? -1 : p.idx)], b = outer && (playing(outer, p.tile) || outer);
  if (b && !p.ended) checkClues(b, p);
  if (!b || p.ended || autoOff() || S.held === b.id || S.priv.hold === b.id || !everyone(b, p) || db.now() < (p.opensAt || 0)) { S.auto = null; return; }
  if (!S.auto || S.auto.id !== b.id) { S.auto = { id: b.id, at: Date.now() + BEAT }; return; }
  if (Date.now() < S.auto.at || S.busy) return;
  const idx = p.idx;
  S.auto = null; S.held = b.id; // once only, whatever the connection does
  act(() => host.revealBlock(S.code, S.lesson, idx));
}
// The big screen's language (sessions/CODE/meta/lang; view-tv.js): English, then the screen languages switched on in Settings. Shown
// only while one is on (or the halaqah already has one, so that it can be set back). The phones and this remote keep their own.
function tvCard() {
  const on = (S.meta && S.meta.lang) || 'en', list = (S.tvLangs || []).slice();
  if (on !== 'en' && list.indexOf(on) < 0) list.push(on);
  if (!list.length) return '';
  const pick = c => act(() => { tvKeep(c); return host.setTvLang(S.code, c); });
  return html`<section class="card rm-card tv-lang"><label class="fld"><span class="eyebrow">${t('Big screen language')}</span>
    <select data-onchange="${e => pick(e.target.value)}">${['en'].concat(list).map(c => html`<option value="${c}" ${c === on ? 'selected' : ''}>${tvName(c)}</option>`)}</select></label>
    ${tip(t('Each phone still chooses its own language.'))}</section>`;
}
const autoCard = () => html`<section class="card rm-card"><div class="eyebrow">${t('When every team has answered')}</div>
  <div class="rm-mini">${[[true, t('Show the answer automatically')], [false, t('Wait for me')]].map(([on, label]) => html`<button class="btn sm ${on !== autoOff() ? 'on' : ''}" aria-pressed="${String(on !== autoOff())}" data-onclick="${() => act(() => db.set(`${base()}/priv/auto`, on ? null : false))}">${label}</button>`)}</div>
</section>`;

// The one big button: what it says and does depends on where you are.
function primary() {
  const p = S.pub || {}, idx = (p.idx == null ? -1 : p.idx), list = blocks(), b = playing(list[idx], p.tile) || list[idx];
  if (p.ended) return null;
  if (idx < 0) return list.length ? { label: t('Start the lesson'), icon: 'play', run: () => host.goTo(S.code, S.lesson, 0) } : null;
  if (b && b.type === 'top' && b.turns) { const x = turnsPrimary(b, p, turnsRun(idx)); if (x) return x; }
  if (b && b.type === 'buzzer') { const x = buzzerPrimary(b, p, buzzSend(b)); if (x) return x; }
  if (isActivity(b)) {
    if (p.step === 'ready') return { label: t('Start this question'), icon: 'play', run: () => host.startBlock(S.code, b) };
    if (p.step === 'live' && b.type === 'clues' && p.clue && p.clue.k < p.clue.n && !everyone(b, p)) return { label: t('Next clue ({n} of {all})', { n: p.clue.k + 1, all: p.clue.n }), icon: 'next', run: () => host.nextClue(S.code, b) };
    if (p.step === 'live') return { label: isGraded(b) ? t('Reveal the answer') : b.type === 'poll' ? t('Show the results') : b.type === 'top' ? t('Close the guessing') : t('Close answers'), icon: 'eye', run: () => host.revealBlock(S.code, S.lesson, idx) };
    if (b.type === 'top') {
      // Top Answers: the big button turns the answers over one at a time, smallest first.
      const rows = arr(p.reveal && p.reveal.rows), hidden = topAnswers(b).map((_, i) => i).filter(i => !(rows[i] && rows[i].text != null));
      if (hidden.length) return { label: t('Reveal answer {n}', { n: hidden[hidden.length - 1] + 1 }), icon: 'eye', run: () => host.flipAnswer(S.code, S.lesson, idx, hidden[hidden.length - 1]) };
    }
    if (p.tile) return { label: t('Back to the board'), icon: 'board', run: () => host.closeTile(S.code, S.lesson, idx) };
  }
  if (idx >= list.length - 1) return { label: t('Finish'), icon: 'trophy', run: () => host.endSession(S.code) };
  return { label: t('Next'), icon: 'next', run: () => host.goTo(S.code, S.lesson, idx + 1) };
}

// ---------- the "Lesson" tab ----------

// A sentence with one bold part: the sentence keeps {x} where the bold part goes (so each language puts it where it belongs).
const bold = (s, x) => { const at = s.indexOf('{x}'); return at < 0 ? s : html`${s.slice(0, at)}<b>${x}</b>${s.slice(at + 3)}`; };

function status(p, now, b) {
  if (p.step === 'ready') return b && b.type === 'clues' ? t('Press Start for the first clue, then Next clue whenever you like.') : t('Read the question out, then start it.');
  if (p.step === 'reveal') return t('Answers are closed.');
  if (now < (p.opensAt || 0)) return t('Teams are talking it over: answers open in {n}s.', { n: Math.ceil((p.opensAt - now) / 1000) });
  if (!p.endsAt) return t('Answers are open, with no time limit.');
  const left = Math.ceil((p.endsAt - now) / 1000);
  return left > 0 ? t('Answers are open: {n}s left.', { n: left }) : t('Time is up. Reveal when you are ready.');
}

// Top Answers: the board with a Reveal button per answer, and each team's guesses.
// Tap a team's badge under an answer to give or take that answer by hand.
function topPanel(b, p) {
  const rev = p.step === 'reveal', rows = arr(p.reveal && p.reveal.rows), list = topAnswers(b);
  const ids = Object.keys(S.teams).sort((x, y) => nameOf(x).localeCompare(nameOf(y)));
  const over = (S.priv.over && S.priv.over[b.id]) || {};
  const found = Object.fromEntries(ids.map(id => [id, S.answers[id] ? topFound(b, S.answers[id].v, over[id]) : new Set()]));
  return html`
    <section class="card rm-card"><div class="rm-where"><span class="eyebrow">${t('The board')}</span>
        ${rev ? html`<button class="btn sm" data-onclick="${() => act(() => host.flipAnswer(S.code, S.lesson, p.idx, 'all'))}">${t('Reveal all')}</button>` : ''}</div>
      ${list.map((a, i) => { const open = rows[i] && rows[i].text != null; return html`<div class="ta-key" data-key="${i}">
        <div class="team-top"><span class="tag ${open ? 'gold' : ''}">${i + 1}</span><b dir="auto">${a.text}</b><span class="sc">${+a.points || 0}</span>
          ${rev ? html`<button class="btn sm ${open ? 'on' : ''}" data-onclick="${() => act(() => host.flipAnswer(S.code, S.lesson, p.idx, i, !open))}">${open ? t('Shown') : t('Reveal')}</button>` : ''}</div>
        <div class="team-btns">${ids.filter(id => S.answers[id]).map(id => html`<button class="btn sm ta-who ${found[id].has(i) ? 'on' : ''}" title="${found[id].has(i) ? t('Take this answer away from {name}', { name: nameOf(id) }) : t('Give this answer to {name}', { name: nameOf(id) })}"
          data-onclick="${() => act(() => host.overrideFound(S.code, S.lesson, p.idx, id, i, !found[id].has(i)))}">${chip(S.teams[id])} ${nameOf(id)}</button>`)}</div>
      </div>`; })}
      ${tip(t('Gold badges are the teams that found each answer. Tap a badge to give or take it by hand.'))}
    </section>
    <section class="card rm-card"><div class="eyebrow">${t('Guesses')}</div>
      ${ids.length ? html`<div class="resps">${ids.map(id => html`<div class="resp ${S.answers[id] ? '' : 'none'}" data-key="${id}">${chip(S.teams[id])}
        <div class="tx"><b dir="auto">${nameOf(id)}</b><span dir="auto">${S.answers[id] ? String(S.answers[id].v).split('\n').join(' · ') : t('No guesses yet')}</span></div>
        ${S.answers[id] ? html`<span class="tag gold">${found[id].size}</span>` : ''}</div>`)}</div>` : html`<p class="muted">${t('No teams have joined.')}</p>`}
    </section>`;
}

// Question Board: tap a tile to open its question.
function boardPanel(b, p, idx) {
  const done = p.done || {}, turn = p.turn && S.teams[p.turn] ? p.turn : null;
  return html`<section class="card rm-card">
    <div class="eyebrow"><span>${t('{n} of {all}', { n: idx + 1, all: blocks().length })} · ${b.title && b.title !== 'Question Board' ? html`<span lang="en" dir="auto">${b.title}</span>` : typeLabel('board')}</span></div>
    <div class="rm-where"><b class="rm-turn">${turn ? t('{name} picks next', { name: nameOf(turn) }) : t('Pick a question')}</b>
      ${turn ? html`<button class="btn sm" data-onclick="${() => onward(() => host.skipTurn(S.code, S.lesson, idx))}">${t('Pass to the next team')}</button>` : ''}</div>
    ${tip(t('The team picks a question on its phone, or says which one and you tap it. Every team answers. The team that picked gets full points, the others who are right get half, or all of them if the picking team misses.'))}
    <div class="rm-grid ${arr(b.cats).length > 3 ? 'many' : ''} ${arr(b.cats).some(c => arr(c.tiles).length > 3) ? 'tall' : ''}" style="--cols:${Math.max(1, arr(b.cats).length)};--most:${Math.max(1, ...arr(b.cats).map(c => arr(c.tiles).length))}">${arr(b.cats).map((c, ci) => html`<div class="rm-col">
      <b dir="auto">${c.name || t('Category {n}', { n: ci + 1 })}</b>
      ${arr(c.tiles).map(t => html`<button class="btn ${done[t.id] ? 'used' : 'primary'}" title="${summary(t)}" data-onclick="${() => onward(() => host.openTile(S.code, S.lesson, idx, t.id))}">${done[t.id] ? icon('check') : ''}${+t.points || 0}</button>`)}
    </div>`)}</div>
  </section>`;
}

const rightOf = x => t('{n} of {all} right', { n: x[0], all: x[1] });
function responses(b, p) {
  const ids = Object.keys(S.teams).sort((x, y) => nameOf(x).localeCompare(nameOf(y)));
  if (!ids.length) return html`<p class="muted">${t('No teams have joined.')}</p>`;
  const opts = optionTexts(publicBlock(b)), rev = p.step === 'reveal';
  const res = (p.last && p.last.id === b.id && p.last.res) || {};
  const awards = (S.priv.awards && S.priv.awards[b.id]) || {}, wall = p.wall || {}, over = (S.priv.over && S.priv.over[b.id]) || {};
  return html`<div class="resps">${ids.map(id => {
    const a = S.answers[id], has = !!a;
    let shown = '';
    if (has) shown = b.type === 'truefalse' ? (a.v ? t('True') : t('False')) : b.type === 'choice' || b.type === 'poll' ? (opts[a.v] == null ? '' : opts[a.v])
      : b.type === 'match' || b.type === 'order' ? rightOf(placed(b, a.v)) : b.type === 'spot' ? (grade(b, a.v) ? t('In the circle') : rev && res[id] && res[id].ok ? t('The closest') : rev && res[id] && res[id].d > 0 ? t('Very near') : t('Outside the circle')) : b.type === 'guess' ? `${a.v}${b.unit ? ' ' + b.unit : ''}` : String(a.v);
    let ok = has && isGraded(b) ? (rev && res[id] ? res[id].ok : b.type === 'clues' && hasIt(p, id) ? true : grade(b, a.v)) : null;
    if (ok === false && b.type === 'spot' && rev && res[id] && res[id].d > 0) ok = null;
    if (ok === false && (b.type === 'match' || b.type === 'order') && placed(b, a.v)[0] > 0) ok = null; // partly right: the words say how many
    return html`<div class="resp ${has ? '' : 'none'}" data-key="${id}">
      ${chip(S.teams[id])}
      <div class="tx"><b dir="auto">${nameOf(id)}</b><span dir="auto">${has ? shown : t('No answer yet')}${has && b.type === 'clues' && a.k ? ' ' + t('(clue {n})', { n: a.k }) : ''}</span></div>
      ${ok === true ? html`<span class="tag ok">${icon('check')}</span>` : ok === false ? html`<span class="tag no">${icon('x')}</span>` : ''}
      ${has && b.type === 'clues' && !rev && ok === false && !hasIt(p, id) ? html`<button class="btn sm" title="${t('A spelling you did not expect')}" data-onclick="${() => act(() => host.clueAccept(S.code, b, id))}">${t('Accept')}</button>` : ''}
      ${has && (b.type === 'blank' || b.type === 'clues') && rev ? html`<button class="btn sm" data-onclick="${() => act(() => host.overrideAnswer(S.code, S.lesson, p.idx, id, !ok))}">${ok ? t('Reject') : t('Accept')}</button>` : ''}
      ${has && (b.type === 'blank' || b.type === 'clues') && rev && S.mayAdd && over[id] === true && String(a.v).trim() && (S.added[addKey(b, a.v)] || !grade(b, a.v)) ? acceptButton(b, a.v) : ''}
      ${has && b.type === 'short' ? html`
        <button class="btn sm ${wall[id] ? 'on' : ''}" data-onclick="${() => act(() => host.wallAnswer(S.code, b, id, wall[id] ? null : { text: String(a.v), name: nameOf(id), col: teamColor(S.teams[id].c) }))}">${icon('tv')} ${wall[id] ? t('On screen') : t('Show')}</button>
        <button class="btn sm ${awards[id] ? 'on' : ''}" title="${t('Give star points')}" data-onclick="${() => act(() => host.starAnswer(S.code, S.lesson, p.idx, id, !awards[id]))}">★ ${awards[id] ? `+${awards[id]}` : +b.points || 50}</button>` : ''}
    </div>`;
  })}</div>`;
}

function lobbyCard() {
  const n = Object.keys(S.teams).length, pend = pendingNames();
  return html`<section class="card rm-card">
    <div class="eyebrow">${t('Before you start')}</div>
    <p>${bold(t('Teams join at {x} with the code'), joinHost())}</p>
    <div class="rm-code">${S.code}</div>
    <p class="muted">${n ? tn(n, '{n} team joined.', '{n} teams joined.') : t('No teams yet.')}</p>
    ${tip(t('Open the big screen on the laptop connected to the TV: it shows the code and a QR code.'))}
    ${pend.length ? html`<p class="warn">${icon('alert')} ${tn(pend.length, '{n} team name waiting for your approval.', '{n} team names waiting for your approval.')} <button class="btn sm primary" data-onclick="${() => { S.tab = 'teams'; }}">${t('Review names')}</button></p>` : ''}
  </section>`;
}

function nowTab() {
  const p = S.pub || {}, list = blocks(), idx = (p.idx == null ? -1 : p.idx), outer = list[idx], b = playing(outer, p.tile) || outer, next = list[idx + 1];
  if (p.ended) return html`<section class="card rm-card"><div class="eyebrow">${t('Finished')}</div><h2>${t('The halaqah has ended')}</h2>
    <p class="muted">${p.mosaic ? t('The finished mosaic is on the big screen. Press Back to return to the lesson, or close this page.') : t('The final standings are on the big screen. Press Back to return to the lesson, or close this page.')}</p>
    ${S.meta.rehearsal ? '' : html`<div class="rm-mini">
      ${canAny('run', 'did') ? html`<button class="btn ${p.season ? 'on' : ''}" data-onclick="${() => act(() => host.showSeason(S.code, !p.season))}">${icon('trophy')} ${p.season ? t('Points this season: on screen') : t('Show the points this season')}</button>` : ''}
      ${can('did') ? html`<a class="btn" href="#/lead/history/${recordId(S.meta, S.code)}">${icon('target')} ${t('See what to revisit')}</a>` : ''}
    </div>
    <a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a>`}</section>`;
  if (idx < 0 || !b) return lobbyCard();
  const act_ = isActivity(b), key = act_ ? answerKey(b) : '';
  const answered = Object.keys(S.answers).length, nTeams = Object.keys(S.teams).length;
  return html`
    ${b.type === 'board' ? boardPanel(b, p, idx) : html`<section class="card rm-card" data-key="now-${b.id}">
      <div class="rm-where"><span class="eyebrow"><span>${t('{n} of {all}', { n: idx + 1, all: list.length })} · ${b.cat ? html`<span lang="en" dir="auto">${b.cat}</span> · ` : ''}${typeLabel(b.type)}</span></span>${act_ && p.worth ? html`<span class="tag gold">${t('{n} pts', { n: b.type === 'clues' && p.step === 'live' && p.clue ? pointsAt(p.worth, p.clue.n, p.clue.k) : p.worth })}</span>` : ''}</div>
      <h2 dir="auto">${(b.type === 'clues' ? b.question : summary(b)) || typeLabel(b.type)}</h2>
      ${key ? html`<p class="rm-key" dir="auto">${icon('check')} ${key}</p>` : ''}
      ${b.listen ? html`<p class="muted">${icon('listen')} ${t('Phones show: “{words}”', { words: b.listen })}</p>` : ''}
      ${act_ ? html`<p class="rm-status">${b.turns ? (p.step === 'reveal' ? t('The round is over.') : t('Teams say their guesses out loud, one team at a time.')) : status(p, db.now(), b)} ${everyone(b, p) ? html`<b class="rm-all" data-key="all">${icon('check')} ${b.type === 'clues' && Object.keys(S.teams).every(id => hasIt(p, id)) ? t('Every team has it') : t('Every team has answered')}</b>` : p.step !== 'ready' && !b.turns ? html`<b>${t('{n} of {all} answered.', { n: answered, all: nTeams })}</b>` : ''}</p>
        <div class="rm-mini">
          ${S.auto && S.auto.id === b.id ? html`<button class="btn sm" data-key="wait" data-onclick="${() => { S.held = b.id; S.auto = null; db.set(`${base()}/priv/hold`, b.id).catch(err => console.warn('wait', err)); }}">${icon('clock')} ${t('Going on in {n}s. Tap to wait', { n: Math.max(1, Math.ceil((S.auto.at - Date.now()) / 1000)) })}</button>` : ''}
          ${p.step === 'live' && db.now() < (p.opensAt || 0) ? html`<button class="btn sm" data-onclick="${() => act(() => host.openNow(S.code, b))}">${t('Open answers now')}</button>` : ''}
          ${b.type === 'clues' && p.step === 'live' && p.clue && p.clue.k < p.clue.n && !everyone(b, p) ? html`<button class="btn sm" data-onclick="${() => act(() => host.revealBlock(S.code, S.lesson, idx))}">${icon('eye')} ${t('Reveal the answer now')}</button>` : ''}
          ${p.step !== 'reveal' ? '' : S.rerun === b.id
            ? html`<button class="btn sm danger" data-onclick="${sureNow(() => act(async () => { S.rerun = null; await host.rerunBlock(S.code, S.lesson, idx); S.held = null; }))}">${t('Clear the answers and run it again')}</button>
              <button class="btn sm" data-onclick="${() => { S.rerun = null; }}">${t('Cancel')}</button>`
            : html`<button class="btn sm" data-onclick="${armed(() => { S.rerun = b.id; })}">${icon('refresh')} ${t('Run this again')}</button>`}
        </div>` : ''}
    </section>`}
    ${b.type === 'buzzer' ? buzzerPanel({ b, p, teams: S.teams, state: S.priv.bz && S.priv.bz[b.id], nameOf, act: onward, send: buzzSend(b) }) : ''}
    ${b.type === 'cloud' && p.step !== 'ready' ? cloudPanel({ code: S.code, lesson: S.lesson, b, p, answers: S.answers, teams: S.teams, awards: S.priv.awards && S.priv.awards[b.id], act, nameOf, host }) : b.type === 'memorise' ? memPanel({ code: S.code, b, p, act }) : b.type === 'clues' ? cluePanel(b, p) : b.type === 'spot' && p.step !== 'ready' ? spotPanel(b, S.answers, id => chip(S.teams[id]), p.step === 'reveal') : ''}
    ${b.notes ? html`<section class="card rm-card"><div class="eyebrow">${t('Your notes')}</div><p class="rm-notes" dir="auto">${b.notes}</p></section>` : ''}
    ${b.type === 'top' && b.turns ? turnsPanel(b, p, { teams: S.teams, nameOf, act: onward, state: S.priv.turns && S.priv.turns[b.id], run: turnsRun(idx) }) : b.type === 'top' ? topPanel(b, p) : act_ && p.step !== 'ready' && b.type !== 'cloud' ? html`<section class="card rm-card"><div class="eyebrow">${t('Answers')}</div>${responses(b, p)}</section>` : ''}
    ${next ? html`<p class="rm-next">${bold(t('Next: {x}'), typeLabel(next.type))} ${summary(next) ? html`· <span dir="auto">${summary(next)}</span>` : ''}</p>` : html`<p class="rm-next">${t('This is the last part of the lesson.')}</p>`}
    <details class="rm-jump" data-key="jump-${b.id}"><summary>${t('Jump to another part')}</summary>
      ${list.map((x, i) => html`<button class="${i === idx ? 'on' : ''}" data-onclick="${() => act(() => host.goTo(S.code, S.lesson, i))}"><span>${i + 1}</span>${typeLabel(x.type)}<small dir="auto">${summary(x)}</small></button>`)}
    </details>
    ${S.ending ? html`<div class="confirm">${t('End the halaqah now? The final standings go on the big screen, and the results are kept.')}
      <span class="two"><button class="btn sm" data-onclick="${() => { S.ending = false; }}">${t('Keep going')}</button>
      <button class="btn sm danger" data-onclick="${sureNow(() => act(async () => { S.ending = false; await host.endSession(S.code); }))}">${t('End it')}</button></span></div>`
      : html`<button class="btn sm ghost rm-end" data-onclick="${armed(() => { S.ending = true; })}">${t('End the halaqah now')}</button>`}`;
}

// ---------- the "Questions" tab ----------

const openQuestions = () => Object.entries(S.inbox).filter(([id]) => !(S.priv.inbox && S.priv.inbox[id]));

function questionsTab() {
  const all = Object.entries(S.inbox).sort((a, b) => b[1].at - a[1].at);
  const done = id => S.priv.inbox && S.priv.inbox[id];
  const spot = S.pub && S.pub.spot;
  if (!all.length) return html`<section class="card rm-card"><div class="eyebrow">${t('Question box')}</div><p class="muted">${t('Nothing yet. Teams can send you a question at any time from the button at the bottom of their phone. Only you see them.')}</p></section>`;
  const row = ([id, q]) => html`<div class="q ${done(id) ? 'done' : ''}" data-key="${id}">
    <p dir="auto">${q.text}</p>
    <div class="q-btns">
      <button class="btn sm ${spot && spot.id === id ? 'on' : ''}" data-onclick="${() => act(() => host.spotQuestion(S.code, spot && spot.id === id ? null : { id, text: q.text }))}">${icon('tv')} ${spot && spot.id === id ? t('On screen') : t('Show on screen')}</button>
      <button class="btn sm" data-onclick="${() => act(async () => { if (spot && spot.id === id) await host.spotQuestion(S.code, null); await host.markQuestion(S.code, id, done(id) ? null : 'done'); })}">${done(id) ? t('Bring back') : t('Done')}</button>
    </div>
  </div>`;
  return html`<section class="card rm-card"><div class="eyebrow">${t('Question box')}</div>${all.filter(([id]) => !done(id)).map(row)}
    ${all.some(([id]) => done(id)) ? html`<details class="rm-jump"><summary>${t('Done')}</summary>${all.filter(([id]) => done(id)).map(row)}</details>` : ''}</section>`;
}

// ---------- the "Teams" tab ----------

function teamsTab() {
  const scores = (S.pub && S.pub.scores) || {}, pend = new Set(pendingNames());
  const ids = Object.keys(S.teams).sort((a, b) => (+scores[b] || 0) - (+scores[a] || 0) || nameOf(a).localeCompare(nameOf(b)));
  if (!ids.length) return html`<section class="card rm-card"><div class="eyebrow">${t('Teams')}</div><p class="muted">${t('No teams have joined yet.')}</p></section>`;
  return html`<section class="card rm-card"><div class="rm-where"><span class="eyebrow">${t('Teams')}</span>
      ${pend.size ? html`<button class="btn sm primary" data-onclick="${() => act(async () => { for (const id of pend) await host.approveName(S.code, id, S.teams[id].name); })}">${t('Approve all names')}</button>` : ''}</div>
    ${ids.map(id => html`<div class="team" data-key="${id}">
      <div class="team-top">${chip(S.teams[id])}<b dir="auto">${nameOf(id)}</b>
        ${pend.has(id) ? html`<button class="btn sm primary" data-onclick="${() => act(() => host.approveName(S.code, id, S.teams[id].name))}">${t('Approve name')}</button>` : html`<span class="sc">${+scores[id] || 0}</span>`}</div>
      <div class="team-btns">
        ${[...S.bonus, -S.bonus[0]].map(n => html`<button class="btn sm" data-onclick="${() => act(() => host.addBonus(S.code, id, n))}">${n > 0 ? '+' : '−'}${Math.abs(n)}</button>`)}
        ${S.removing === id
          ? html`<button class="btn sm danger" data-onclick="${sureNow(() => act(async () => { S.removing = null; await host.removeTeam(S.code, id); }))}">${t('Remove for sure')}</button>`
          : html`<button class="btn sm ghost rm-teamout" title="${t('Remove this team')}" aria-label="${t('Remove this team')}" data-onclick="${armed(() => { S.removing = id; })}">${icon('trash')}</button>`}
      </div>
      ${!twinOf(id) ? '' : S.twin === id
        ? html`<div class="two rm-twin"><button class="btn sm primary" data-onclick="${sureNow(() => { S.twin = null; const from = twinOf(id); return from ? act(() => host.moveTeam(S.code, from, id)) : undefined; })}">${t('Make them one team')}</button><button class="btn sm" data-onclick="${() => { S.twin = null; }}">${t('Cancel')}</button></div>`
        : html`<button class="btn sm rm-twin" data-onclick="${armed(() => { S.twin = id; })}">${t('Same team on a new phone? Bring its points here')}</button>`}
    </div>`)}
    ${tip(t('Bonus points are yours to give: for good listening, a strong spoken answer, or helping set up.'))}
  </section>`;
}

// ---------- Tools: show a student's garden on the big screen ----------
// Only gardens a student offered (classroom/shown), and only once you tap one. It goes into the
// public part of the halaqah as pub.garden = { name, at, g, sky } and stays until you tap Hide.

function gardenTool() {
  // the view beyond the walls (when the student chose none) and the lawn come from the student's id, as on their own page;
  // the public part gets only the view's name and a small number, never the id
  const list = Object.entries(S.shown || {}).filter(([, x]) => x && x.g && x.name).map(([uid, x]) => Object.assign({}, x, { g: Object.assign({}, x.g, { look: withView(x.g.look, uid) }), lawn: seedOf(uid) })).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const on = S.pub && S.pub.garden, place = S.gplace || {};
  const isOn = x => on && on.name === x.name && on.at === x.at;
  // season: the Ramadan or Eid look the class's gardens wear now (season.js); missing = the usual garden
  const show = x => act(() => db.set(`${base()}/pub/garden`, { name: String(x.name).slice(0, 24), at: +x.at || 0, g: x.g, lawn: x.lawn,
    sky: typeof place.lat === 'number' && typeof place.lon === 'number' ?{ lat: +place.lat, lon: +place.lon } : null, season: seasonFor(place) || null, feast: feastNow(place) }));
  const ours = () => act(() => db.set(`${base()}/pub/garden`, { name: 'Our class', common: true, n: S.commons || 0, day: S.lakeDay || {}, at: db.now(), g: snapshot(classGarden(S.commons)), lawn: 77,
    sky: typeof place.lat === 'number' && typeof place.lon === 'number' ? { lat: +place.lat, lon: +place.lon } : null, season: seasonFor(place) || null, feast: feastNow(place) }));
  return html`<section class="card rm-card">
    <div class="rm-where"><span class="eyebrow">${t('Show a garden')}</span>
      ${on ? html`<button class="btn sm primary" data-onclick="${() => act(() => db.set(`${base()}/pub/garden`, null))}">${icon('x')} ${t('Hide')}</button>` : ''}</div>
    <div class="team-btns"><button class="btn ${on && on.common ? 'on' : ''}" data-onclick="${() => (on && on.common ? null : ours())}">${icon('tv')} ${t('Our class garden')}</button></div>
    ${tip(t('Our class garden is grown by every good deed the whole class ticks, with nobody’s name on it. Tap a student’s name to show their garden large on the big screen, with the name under it (and the garden’s own name, in quotes, when it has one). It stays until you tap Hide.'))}
    ${list.length ? html`<div class="team-btns">${list.map(x => html`<button class="btn ${isOn(x) ? 'on' : ''}" data-onclick="${() => (isOn(x) ? null : show(x))}">${icon('tv')} ${x.name}${typeof x.g.name === 'string' && x.g.name.trim() ? html`: <i dir="auto">“${x.g.name.trim().slice(0, 24)}”</i>` : ''}${isOn(x) ? ' ' + t('(on screen)') : ''}</button>`)}</div>`
      : html`<p class="muted">${t('No student has offered their garden yet. They can offer it from their own page.')}</p>`}
  </section>`;
}

// ---------- the page ----------

const only = (head, words) => html`<div class="lead" data-key="only"><p class="notice">${head ? html`<b>${head}</b><br>` : ''}${words}</p><a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a></div>`;
export function view() {
  if (gate.state === 'lost') return html`<div class="lead" data-key="lost"><p class="notice"><b>${t('Could not connect')}</b><br>${t('Check the internet connection, then try again.')}</p><div style="display:flex;flex-wrap:wrap;align-items:center;gap:10px"><button class="btn primary" data-onclick="${() => gate.again()}">${t('Try again')}</button><a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a></div></div>`;
  if (S.meta === undefined) return html`<div class="center"><div class="spinner"></div></div>`;
  if (!S.meta) return html`<div class="lead"><p class="notice">${t('No halaqah is using the code {code}.', { code: S.code })}</p><a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a></div>`;
  if (S.meta.host !== db.uid() && !can('run')) { shutOut(); return only(t('This part is not switched on for you'), t('The organizer of this site chooses what each teacher can do.')); }
  if (S.shut) return only('', t('This remote is only for the teachers who work on this lesson together. The halaqah itself goes on.'));
  if (S.meta.host !== db.uid() && !S.may) return html`<div class="center"><div class="spinner"></div></div>`;
  if (S.gone && !S.lesson) return only('', t('The lesson of this halaqah cannot be opened any more: it was deleted, or it is no longer shared with you. You can end the halaqah on your Teacher dashboard.'));
  if (!S.lesson) return html`<div class="center"><div class="spinner"></div></div>`;
  const p = S.pub || {}, prim = primary(), nQ = openQuestions().length, nT = Object.keys(S.teams).length, pend = pendingNames().length;
  const tab = (k, label, badge) => html`<button class="${S.tab === k ? 'on' : ''}" data-onclick="${() => { S.tab = k; }}">${withCount(label, badge)}</button>`;
  return html`<div class="remote">
    <header class="rm-head">
      ${remoteBack(p.ended)}
      <div class="rm-ttl"><b dir="auto">${S.meta.title}</b><small>${t('Code {code}', { code: S.code })} · ${tn(nT, '{n} team', '{n} teams')}${S.meta.rehearsal ? ' · ' + t('rehearsal') : ''}</small></div>
      ${framed ? '' : html`<a class="btn sm" href="#/tv/${S.code}" target="_blank" rel="noopener">${icon('tv')} ${t('Big screen')}</a>`}
    </header>
    <nav class="rm-tabs">${tab('now', t('Lesson'))}${tab('questions', t('Question box'), nQ)}${tab('teams', t('Teams'), pend)}${tab('tools', t('Tools'))}</nav>
    <main class="rm-main" data-key="tab-${S.tab}">${S.tab === 'tools' ? html`${toolsTab(toolCtx())}${gardenTool()}${autoCard()}${sigCard()}${tvCard()}` : S.tab === 'now' ? nowTab() : S.tab === 'questions' ? questionsTab() : teamsTab()}</main>
    <footer class="rm-foot">
      ${toolBar(toolCtx())}
      <div class="rm-toggles">
        <button class="btn ${p.eyesUp ? 'on' : ''}" data-onclick="${() => act(() => host.setFlag(S.code, 'eyesUp', !p.eyesUp))}">${icon('eye')} ${p.eyesUp ? t('Phones back on') : t('Blank the phones')}</button>
        <button class="btn ${p.board ? 'on' : ''}" ${p.ended ? 'disabled' : ''} data-onclick="${() => act(() => host.setFlag(S.code, 'board', !p.board))}">${icon('trophy')} ${p.board ? (p.mosaic ? t('Hide mosaic') : t('Hide leaderboard')) : p.mosaic ? t('Show mosaic') : t('Show leaderboard')}</button>
      </div>
      <div class="rm-nav">
        <button class="btn rm-back" aria-label="${t('Back')}" ${((p.idx == null ? -1 : p.idx)) < 0 && !p.ended ? 'disabled' : ''} data-onclick="${() => onward(goBack)}">${icon('back')}</button>
        ${prim ? html`<button class="btn primary rm-primary" ${S.busy ? 'disabled' : ''} data-onclick="${() => big(prim)}">${prim.label} ${icon(prim.icon)}</button>`
          : html`<a class="btn rm-primary" href="#/lead">${t('Done')}</a>`}
      </div>
    </footer>
  </div>`;
}
