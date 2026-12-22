// Buzzer round: the leader reads a question aloud and opens the buzzers; the first team to
// press the big button on its phone answers out loud. Right: that team scores. Wrong: that
// team sits out the rest of the question and the buzzers open again for the others.
// Being first only earns the chance to answer: there are no speed points and no wagering.
//
// Who sees what:
//   lessons/UID/ID                   the questions and their answers: the teacher who made the lesson only
//   sessions/CODE/pub/bz             what the room sees now: { i, of, st, pts, q, open, who, out, ans, sum }
//                                    st is ready | open | buzzed | right | over | end. The answer (ans) is
//                                    put there only when the leader lets it show on the big screen.
//   sessions/CODE/buzz/OPENING/TEAM  one buzz: the moment it reached the database. A phone may write only
//                                    its own, once, and only while pub/bz/open names that opening
//                                    (database.rules.json). The leader's remote reads them; phones cannot.
//   sessions/CODE/priv/bz/BLOCK      the leader's record of the round: { i, st, open, who, out, ans, undo,
//                                    played: { q0: true }, got: { q0: { t: team, p: points } }, miss: { q0: { team: true } } }
//   The last two say the same thing twice (st, i, open, who, out), so they are only ever written together (keep)
//   and by one step at a time (inTurn): see "one step at a time" below.
//
// Everything about the round is in this file; the other files only call into it:
//   blocks.js       newBuzzer, buzzSummary, buzzProblems, buzzPublic
//   host.js         buzzerHost (every tap on the remote), buzzerEnter (coming to the block)
//   view-remote.js  buzzPath + buzzerSeen (who was first), buzzerPrimary, buzzerPanel
//   stage.js        buzzerStage          view-play.js  buzzerPhone
//   view-editor.js  buzzerFields, buzzerDemo, buzzerDemoTabs, BUZZER_NOTE
//   quick.js        buzzerRead, buzzerDetail      history.js / view-history.js  buzzerRows, buzzerTally
import { html, invalidate, arr, rid, plural } from './ui.js';
import { db } from './db.js';
import { icon, chip, burst } from './icons.js';
import { t, tn } from './i18n.js';
import { tl, tln } from './i18n-lead.js';
import { change } from './steps.js';

const S = code => `sessions/${code}`;
const clip = (s, n) => String((s == null ? '' : s)).slice(0, n);
const has = v => !!String((v == null ? '' : v)).trim();
const some = o => (o && Object.keys(o).length ? o : null);
const qk = i => 'q' + i; // question i in the leader's record: a word, so the record is never read back as a list
const pointsIn = (v, d = 0) => { const n = +v; return Number.isFinite(n) ? Math.max(0, Math.min(1000, Math.round(n))) : d; };
const fit = (text, steps) => { const n = String(text || '').length; for (const [max, cls] of steps) if (n <= max) return cls; return ''; };

// ---------- the block ----------

const rowsOf = b => arr(b && b.questions).filter(x => x && typeof x === 'object');
export const newBuzzQuestion = (points = 100) => ({ q: '', a: '', points });
export const newBuzzer = base => ({ ...base, title: '', questions: [newBuzzQuestion(), newBuzzQuestion(), newBuzzQuestion()], points: 100, showQ: true, showA: true });

// The questions that have words. With none, the block is an open buzzer: the leader asks aloud.
export const buzzQuestions = b => rowsOf(b).filter(x => has(x.q)).map(x => ({ q: String(x.q).trim(), a: String((x.a == null ? '' : x.a)).trim(), points: pointsIn(x.points) }));
const openPoints = b => pointsIn(b && b.points, 100);

export function buzzSummary(b) {
  const n = buzzQuestions(b).length;
  return has(b.title) ? String(b.title).trim() : n ? tln(n, '{n} question', '{n} questions') : tl('Open buzzer');
}

export function buzzProblems(b) {
  const p = [];
  rowsOf(b).forEach((x, i) => { if (!has(x.q) && has(x.a)) p.push(tl('Row {n} has an answer but no question.', { n: i + 1 })); });
  return p;
}

// What phones and the big screen get of the block: its name and how many questions. Never the answers,
// and no question before its turn.
export const buzzPublic = b => ({ title: clip(String((b.title == null ? '' : b.title)).trim(), 60), n: buzzQuestions(b).length });

// ---------- the leader's side: keeping the round ----------

// Each team's right answers and points in the round, from the leader's record.
function tally(R) {
  const t = {};
  for (const g of Object.values((R && R.got) || {})) if (g && g.t) { const x = t[g.t] || (t[g.t] = { n: 0, p: 0 }); x.n++; x.p += +g.p || 0; }
  return t;
}

// What the room may see of the leader's record.
function roomState(b, R) {
  const qs = buzzQuestions(b), st = R.st || 'ready', i = +R.i || 0, cur = qs[i] || null;
  const bz = { i, of: qs.length, st, pts: cur ? cur.points : openPoints(b) };
  if (st === 'end') { bz.sum = some(tally(R)); bz.asked = Object.keys(R.played || {}).length; return bz; }
  if (cur && b.showQ !== false) bz.q = clip(cur.q, 300);
  if (st === 'open' && R.open) bz.open = R.open;
  if (R.who && (st === 'buzzed' || st === 'right')) bz.who = R.who;
  if (some(R.out)) bz.out = R.out;
  if (R.ans && cur && cur.a && (st === 'right' || st === 'over')) bz.ans = clip(cur.a, 200); // only once the leader lets it show
  return bz;
}

// ---------- one step at a time ----------
// A tap on the remote and a buzz it hears can fall in the same moment. Each reads the round, then writes it, so the
// one must have finished before the other looks. The database answers these reads from the remote's own memory (it
// already listens to pub and priv), so waiting costs nothing in the usual case.
let turn = Promise.resolve();
const inTurn = step => { const done = turn.then(step); turn = done.catch(() => {}); return done; };

// With another remote open it is the same between the two (steps.js change): the first tap, or the buzz that came before it, counts.
// Both halves of the round go out in ONE write: they arrive together or not at all, also when the remote goes offline or its page is closed.
// here: this round is what the room is on. If the teacher has just moved to another part, only the record is written: pub/bz is that part's now.
const keep = (b, N, here) => ({ [`priv/bz/${b.id}`]: N, pub: here ? { bz: roomState(b, N) } : {} });

// The leader's record, as the remote shows it. Should the two halves ever disagree (a halaqah left stuck by an older
// version of this file), what everyone sees counts, so that every button does what it says; the next tap then writes both.
// Only for a round that is being shown: with nothing shown, the record alone says where the round is.
function asShown(R, bz) {
  const i = +bz.i || 0, st = bz.st || 'ready', who = bz.who || null, open = bz.open || null;
  if ((+R.i || 0) === i && (R.st || 'ready') === st && (R.open || null) === open && (!who || R.who === who)) return R;
  return { ...R, i, st, who, open, out: bz.out || null, ans: bz.ans ? true : null, undo: (+R.i || 0) === i && R.undo ? R.undo : null };
}

// One tap on the remote. `what` is open | nobody | right | wrong | undo | answer | next | end | again.
// totals: host.js's own sum of every team's points, so the scores are worked out in one place.
export const buzzerHost = (code, b, what, arg, totals) => inTurn(() => (b && b.type === 'buzzer' ? change(code, p => hostStep(code, b, what, arg, totals, p)) : undefined));
async function hostStep(code, b, what, arg, totals, p) {
  const rec = await db.get(`${S(code)}/priv/bz/${b.id}`);
  const here = !!(p && p.block && p.block.id === b.id), R = here && p.bz ? asShown(rec || {}, p.bz) : rec || {};
  const qs = buzzQuestions(b), i = +R.i || 0, st = R.st || 'ready', k = qk(i);
  const pts = qs[i] ? qs[i].points : openPoints(b);
  const N = { ...R, i, st };
  const clearQuestion = () => { N.open = N.who = N.out = N.ans = N.undo = null; };
  let scored = false;
  if (what === 'open') {
    if (st !== 'ready') return;
    Object.assign(N, { st: 'open', open: 'o' + rid(), who: null, undo: null, played: { ...(R.played || {}), [k]: true } });
  } else if (what === 'nobody') { // no team knows: the question is over
    if (st !== 'open') return;
    Object.assign(N, { st: 'over', open: null, who: null, undo: null });
  } else if (what === 'right') {
    if (st !== 'buzzed' || !R.who) return;
    Object.assign(N, { st: 'right', ans: b.showA !== false ? true : null, undo: { who: R.who, out: R.out || null }, got: { ...(R.got || {}), [k]: { t: R.who, p: pts } } });
    scored = true;
  } else if (what === 'wrong') { // that team sits out; the others get the question, if any are left
    if (st !== 'buzzed' || !R.who) return;
    const out = { ...(R.out || {}), [R.who]: true }, teams = (await db.get(`${S(code)}/teams`)) || {};
    const left = Object.keys(teams).some(id => !out[id]);
    Object.assign(N, {
      st: left ? 'open' : 'over', open: left ? 'o' + rid() : null, who: null, out, undo: { who: R.who, out: R.out || null, wrong: true },
      miss: { ...(R.miss || {}), [k]: { ...((R.miss || {})[k] || {}), [R.who]: true } },
    });
  } else if (what === 'undo') { // back to the moment that team had buzzed, to judge again
    const u = R.undo;
    if (!u || !u.who || (st !== 'right' && st !== 'open' && st !== 'over')) return;
    if (u.wrong) { const m = { ...((R.miss || {})[k] || {}) }; delete m[u.who]; N.miss = { ...(R.miss || {}), [k]: some(m) }; }
    else { N.got = { ...(R.got || {}), [k]: null }; scored = true; }
    Object.assign(N, { st: 'buzzed', who: u.who, out: u.out || null, open: null, ans: null, undo: null });
  } else if (what === 'answer') { // show the answer on the big screen, or take it off
    if (st !== 'right' && st !== 'over') return;
    N.ans = arg ? true : null;
  } else if (what === 'next') { // the next question; after the last one, how the round went
    if (st === 'open' || st === 'buzzed' || st === 'end') return;
    clearQuestion();
    if (qs.length && i + 1 >= qs.length) N.st = 'end'; else { N.i = i + 1; N.st = 'ready'; }
  } else if (what === 'end') {
    if (st === 'end') return;
    clearQuestion(); N.st = 'end';
  } else if (what === 'again') { // the whole round from the start, its points taken back
    for (const key of Object.keys(N)) delete N[key];
    Object.assign(N, { i: 0, st: 'ready' }); scored = true;
  } else return;
  const out = keep(b, N, here);
  if (scored) {
    const awards = {};
    for (const [id, x] of Object.entries(tally(N))) if (x.p) awards[id] = x.p;
    out[`priv/awards/${b.id}`] = some(awards);
    Object.assign(out.pub, { scores: await totals(code, { [b.id]: some(awards) }), last: what === 'right' ? { id: b.id, res: { [R.who]: { d: pts } } } : null });
  }
  return out;
}

// Coming to the block, or back to it: the round carries on where it was. A question that was
// mid-buzz is simply ready again, with the same teams sitting out. Gives what the room sees (bz) and the record, when it changed (rec).
export async function buzzerEnter(code, b) {
  const R = (await db.get(`${S(code)}/priv/bz/${b.id}`)) || {}, n = buzzQuestions(b).length;
  const N = { ...R, i: +R.i || 0, st: R.st || 'ready' };
  let changed = false;
  if (N.st === 'open' || N.st === 'buzzed') { Object.assign(N, { st: 'ready', open: null, who: null, undo: null }); changed = true; }
  if (n && N.i >= n && N.st !== 'end') { Object.assign(N, { i: n - 1, st: 'end' }); changed = true; } // the list was shortened meanwhile
  return { bz: roomState(b, N), rec: changed ? N : null };
}

// ---------- who was first ----------
// While buzzers are open, the leader's remote listens to the buzzes of that opening. The database
// passes them on in the order they reached it, so the first one the remote hears is the first one
// in. If several are there at once (the remote was off the internet for a moment), the time the
// database stamped on each decides. Online that stamp is the database's own clock, which a phone
// cannot set; in rehearsal, where everything is one computer, it is this computer's clock.

export const buzzPath = (code, pub) => (pub && pub.bz && pub.bz.st === 'open' && pub.bz.open ? `${S(code)}/buzz/${pub.bz.open}` : null);

const stampOf = v => (typeof v === 'number' ? v : Infinity);
export function firstBuzz(buzzes, out) {
  const ids = Object.keys(buzzes || {}).filter(id => buzzes[id] != null && !(out && out[id]));
  ids.sort((x, y) => { const a = stampOf(buzzes[x]), b = stampOf(buzzes[y]); return a < b ? -1 : a > b ? 1 : x < y ? -1 : 1; });
  return ids[0] || null;
}

let taken = ''; // the opening this remote has already found a first team for
export function buzzerSeen(code, pub, buzzes) {
  const bz = pub && pub.bz, id = bz && bz.open, who = id ? firstBuzz(buzzes, bz.out) : null;
  if (!who || taken === id || !pub.block) return;
  taken = id;
  const block = pub.block.id;
  return inTurn(() => change(code, async p => {
    // Looked at again now that it is this buzz's turn: a tap may have closed this opening (or left the round) just before, or another
    // remote may have heard the buzz first. Then nothing.
    if (!p.block || p.block.id !== block || !p.bz || p.bz.st !== 'open' || p.bz.open !== id) return null;
    const rec = `priv/bz/${block}/`; // closing the opening is what stops any later buzz
    return { pub: { 'bz/st': 'buzzed', 'bz/who': who, 'bz/open': null }, [rec + 'st']: 'buzzed', [rec + 'who']: who, [rec + 'open']: null, [rec + 'undo']: null };
  }, true))
    .catch(err => { console.error(err); taken = ''; });
}

// ---------- the big screen ----------

// A team's name as the room may see it: only once the leader approved it (the same rule as stage.js).
const shownName = (m, id) => clip((m.pub && m.pub.names && m.pub.names[id]) || (m.autoNames && m.teams && m.teams[id] && m.teams[id].name) || '', 24);
const disc = cls => html`<span class="bz-disc ${cls}"><i></i><i></i>${icon('buzz')}</span>`;

function stageResults(m, bz, title) {
  const teams = m.teams || {}, sum = bz.sum || {};
  const rows = Object.keys(sum).filter(id => teams[id] && sum[id]).map(id => ({ id, n: +sum[id].n || 0, p: +sum[id].p || 0, name: shownName(m, id) || t('Team') }))
    .sort((x, y) => y.p - x.p || y.n - x.n || x.name.localeCompare(y.name));
  const top = rows.slice(0, 8), more = rows.length - top.length;
  return html`<div class="bz s-end">
    <div class="act-top"><span class="pill" dir="auto">${clip(title, 60)}</span><span class="pill gold">${t('Round over')}</span></div>
    <h1 class="bz-q">${rows.length ? t('How the round went') : bz.asked ? t('No right answers this round') : t('Buzzer round')}</h1>
    <div class="bz-body" data-key="bz-end">
      ${rows.length ? html`<div class="bz-sum ${top.length > 4 ? 'two' : ''}">${top.map((r, k) => html`<div class="bz-row" style="--i:${k}" data-key="${r.id}">
          ${chip(teams[r.id])}<span class="nm" dir="auto">${r.name}</span><span class="n">${t('{n} right', { n: r.n })}</span><b class="p">+${r.p}</b></div>`)}</div>
        ${more > 0 ? html`<p class="bz-sub">${tn(more, 'and {n} more team', 'and {n} more teams')}</p>` : ''}`
        : html`<p class="getready">${bz.asked ? t('Well tried, everyone.') : t('This round was not played.')}</p>`}
    </div>
  </div>`;
}

export function buzzerStage(m, b, p) {
  const bz = p.bz || {}, st = bz.st || 'ready', teams = m.teams || {}, title = b.title || t('Buzzer round');
  if (st === 'end') return stageResults(m, bz, title);
  const who = bz.who || null, name = who ? shownName(m, who) || t('A team') : '';
  const out = Object.keys(bz.out || {}).filter(id => teams[id]);
  const outs = ''; // the big screen never names the teams that missed; the remote and their phones still say
  const answer = bz.ans ? html`<div class="bz-ans"><small>${t('The answer')}</small><span dir="auto">${clip(bz.ans, 200)}</span></div>` : '';
  const team = right => html`<div class="bz-team"><span class="bz-chip">${chip(teams[who])}${right ? html`<span class="bz-tick">${icon('check')}</span>${burst(14, 5.2)}` : ''}</span>
    <h2 class="bz-name ${fit(name, [[10, ''], [16, 'md'], [1e9, 'sm']])}" dir="auto">${name}</h2></div>`;
  let body;
  if (st === 'buzzed' && who) body = html`${team(false)}<p class="bz-sub">${t('buzzed in first')}</p>`;
  else if (st === 'right' && who) {
    const [pre, post] = tn(bz.pts, '+{n} point', '+{n} points', { n: '{n}' }).split('{n}').concat('');
    body = html`${team(true)}<p class="bz-sub">${t('Right!')}${bz.pts ? html` <b class="bz-plus" data-count="${bz.pts}" data-from="0" data-pre="${pre}" data-post="${post}" data-keep>${pre}${bz.pts}${post}</b>` : ''}</p>${answer}`;
  }
  else if (st === 'over') body = html`<h2 class="bz-h">${t('No one got this one')}</h2>${answer}`;
  else if (st === 'open') body = html`${disc('live')}<h2 class="bz-h">${out.length ? t('The buzzers are open again') : t('The buzzers are open')}</h2><p class="bz-sub">${t('Press the button on your phone')}</p>${outs}`;
  else body = bz.q ? html`<p class="getready">${t('The buzzers open once the question has been read')}</p>`
    : html`${disc('rest')}<h2 class="bz-h">${t('Listen to the question')}</h2><p class="bz-sub">${t('The buzzers open once it has been read')}</p>`;
  return html`<div class="bz s-${st} ${bz.q ? '' : 'noq'}">
    <div class="act-top">
      <span class="pill" dir="auto">${clip(title, 60)}</span>
      <span class="pill">${bz.of ? t('Question {n} of {all}', { n: (+bz.i || 0) + 1, all: bz.of }) : t('Question {n}', { n: (+bz.i || 0) + 1 })}</span>
      ${bz.pts ? html`<span class="pill gold">${tn(bz.pts, '{n} point', '{n} points')}</span>` : ''}
    </div>
    ${bz.q ? html`<h1 class="bz-q ${fit(bz.q, [[60, 'xl'], [120, 'lg'], [200, 'md'], [1e9, 'sm']])}" dir="auto">${bz.q}</h1>` : ''}
    <div class="bz-body" data-key="bz-${+bz.i || 0}-${st}-${who || ''}-${bz.open || ''}">${body}</div>
  </div>`;
}

// ---------- the team phone ----------

let P = { id: '' }; // this phone's own buzz in the opening that is on: { id, at, pressed, failed }

function track(c, id) {
  if (P.id === id) return;
  const mine = (P = { id, at: `${S(c.code)}/buzz/${id}/${c.me}`, pressed: false, failed: false });
  // After a reload of the page, a buzz that was already sent still shows as sent.
  db.get(mine.at).then(v => { if (v != null && P === mine && !mine.pressed) { mine.pressed = true; invalidate(); } }, () => {});
}

function press() {
  const mine = P;
  if (!mine.id || mine.pressed) return;
  mine.pressed = true; mine.failed = false; invalidate();
  const undo = () => { if (P === mine) { mine.pressed = false; mine.failed = true; } };
  // Online, the database writes its own clock into the buzz as it arrives ({ '.sv': 'timestamp' } asks it to).
  db.set(mine.at, db.mode !== 'local' ? { '.sv': 'timestamp' } : db.now())
    .catch(() => db.set(mine.at, true)) // without a stamp, the order the leader's remote hears them in decides
    .catch(() => db.get(mine.at).then(v => { if (v == null) undo(); }, undo)) // refused: the buzzers had closed, or this buzz was already in
    .then(invalidate);
}

// The button answers the moment a finger lands on it, not when it lifts, so a press that slides off still counts.
if (typeof document !== 'undefined') document.addEventListener('pointerdown', e => { const t = e.target; if (t && t.closest && t.closest('.bz-btn')) press(); });

// c: { code, me, pub, teams, autoNames, solo, big, starMark } (big and starMark are the phone's own two helpers)
export function buzzerPhone(c) {
  const p = c.pub || {}, bz = p.bz || {}, st = bz.st || 'ready', me = c.me, teams = c.teams || {}, n = (+bz.i || 0) + 1;
  const key = `bz-${p.block ? p.block.id : ''}-${n}`, { big, starMark } = c;
  const other = bz.who ? shownName({ pub: p, teams, autoNames: c.autoNames }, bz.who) || t('Another team') : t('Another team');
  const said = bz.ans ? t('The answer: {answer}', { answer: bz.ans }) : t('See the big screen.');
  const card = bz.q ? html`<div class="ph-card"><div class="eyebrow">${bz.of ? t('Question {n} of {all}', { n, all: bz.of }) : t('Question {n}', { n })}</div><h2 class="ph-q" dir="auto">${bz.q}</h2></div>` : '';
  if (st === 'end') {
    const mine = (bz.sum || {})[me];
    return big(`${key}-end`, starMark(), t('Round over'), mine && mine.n ? (c.solo ? t('You got {n} right: +{p} points.', { n: mine.n, p: mine.p }) : t('Your team got {n} right: +{p} points.', { n: mine.n, p: mine.p })) : t('Results on the big screen.'));
  }
  if (st === 'right') return bz.who === me
    ? big(`${key}-won`, html`<div class="mark ok pop">${icon('check')}${burst()}</div>`, t('Right!'), bz.pts ? tn(bz.pts, '+{n} point', '+{n} points') : '')
    : big(`${key}-lost`, html`<div class="bz-in">${chip(teams[bz.who])}</div>`, t('{name} got it', { name: other }), said);
  if (st === 'over') return big(`${key}-over`, starMark(), t('No one got this one'), said);
  if (st === 'buzzed') return bz.who === me
    ? big(`${key}-me`, html`<div class="bz-in me">${chip(teams[me])}</div>`, t('You are in first!'), t('Say your answer out loud to the teacher.'))
    : big(`${key}-them-${bz.who}`, html`<div class="bz-in">${chip(teams[bz.who])}</div>`, t('{name} got in first', { name: other }),
      `${P.pressed ? t('Just ahead of you.') + ' ' : ''}${t('Listen to their answer. If it is wrong, the buzzers open again.')}`);
  if (st === 'open') {
    if (bz.out && bz.out[me]) P = { id: '' }; // sitting out: a press in an earlier opening must not read as "just ahead of you"
    if (bz.out && bz.out[me]) return html`<section class="ph-stack bz-ph" data-key="${key}-out">${card}
      <div class="bz-locked">${icon('lock')}</div>
      <div class="ph-big"><h2>${t('Sit this one out')}</h2><p class="hint">${c.solo ? t('You have had your go at this question. You are back in for the next one.') : t('Your team has had its go at this question. You are back in for the next one.')}</p></div></section>`;
    track(c, bz.open);
    return html`<section class="ph-stack bz-ph" data-key="${key}-open-${bz.open}">${card}
      <button type="button" class="bz-btn ${P.pressed ? 'in' : ''}" ${P.pressed ? 'disabled' : ''} data-onclick="${press}"><span>${P.pressed ? t('Buzzed') : t('Buzz')}</span></button>
      <p class="hint bz-hint">${P.pressed ? t('Sent.') : P.failed ? t('That did not go through. Press again.') : t('Know it? Be the first to press.')}</p></section>`;
  }
  if (!card) return big(`${key}-ready`, starMark(), t('Get ready to buzz'), t('Listen to the question. The button appears when the teacher opens the buzzers.'));
  return html`<section class="ph-stack" data-key="${key}-ready">${card}<p class="ph-banner">${t('Get ready. The button appears when the teacher opens the buzzers.')}</p></section>`;
}

// ---------- the remote ----------

// The one big button. While the buzzers are open, or a team is waiting to be judged, it only says so:
// Right and Wrong have their own two buttons, so that a slip of the thumb never gives points away.
export function buzzerPrimary(b, p, send) {
  const bz = p.bz || {}, st = bz.st || 'ready', last = bz.of > 0 && (+bz.i || 0) + 1 >= bz.of, wait = async () => {};
  if (st === 'ready') return { label: tl('Open the buzzers'), icon: 'buzz', run: () => send('open') };
  if (st === 'open') return { label: tl('Waiting for a buzz'), icon: 'clock', run: wait };
  if (st === 'buzzed') return { label: tl('Right or wrong?'), icon: 'up', run: wait };
  if (st === 'right' || st === 'over') return { label: last ? tl('See how the round went') : tl('Next question'), icon: last ? 'trophy' : 'next', run: () => send('next') };
  return null; // the round is over: the usual Next or Finish
}

// A sentence with one {key} in it, the piece of markup put in its place (so that a name or a button can stay bold in every language).
const bold = (s, key, piece) => String(s).split('{' + key + '}').map((x, k) => (k ? html`${piece}${x}` : x));

let asking = ''; // the round whose "play it again" is waiting for a second tap

// c: { b, p, teams, state (priv/bz/BLOCK), nameOf, act, send(what, arg) }
export function buzzerPanel(c) {
  const { b, p, teams, nameOf, act, send } = c, bz = p.bz || {}, st = bz.st || 'ready', R = c.state || {};
  const qs = buzzQuestions(b), i = +bz.i || 0, cur = qs[i] || null, open = !qs.length, last = !open && i + 1 >= qs.length;
  const go = (what, arg) => () => act(() => send(what, arg));
  const who = bz.who || null, pts = +bz.pts || 0, out = Object.keys(bz.out || {}).filter(id => teams[id]);
  const sofar = Object.entries(tally(R)).filter(([id]) => teams[id]).sort((x, y) => y[1].p - x[1].p || y[1].n - x[1].n);
  if (st === 'end') {
    const again = asking === b.id
      ? html`<button class="btn sm danger" data-onclick="${() => { asking = ''; return act(() => send('again')); }}">${tl('Take the points back and play it again')}</button>
        <button class="btn sm" data-onclick="${() => { asking = ''; }}">${t('Cancel')}</button>`
      : html`<button class="btn sm" data-onclick="${() => { asking = b.id; }}">${icon('refresh')} ${tl('Play this round again')}</button>`;
    return html`<section class="card rm-card bz-rm" data-key="bz-${b.id}-end">
      <div class="rm-where"><span class="eyebrow">${tl('The round is over')}</span></div>
      ${sofar.length ? html`<div class="resps">${sofar.map(([id, x]) => html`<div class="resp" data-key="${id}">${chip(teams[id])}<div class="tx"><b dir="auto">${nameOf(id)}</b><span>${t('{n} right', { n: x.n })}</span></div><span class="tag gold">+${x.p}</span></div>`)}</div>`
        : html`<p class="muted">${tl('No team scored in this round.')}</p>`}
      <p class="muted">${tl('How the round went is on the big screen. Press the big button to carry on.')}</p>
      <div class="rm-mini">${again}</div>
    </section>`;
  }
  const undo = R.undo && R.undo.who ? html`<button class="btn sm" data-onclick="${go('undo')}">${icon('back')} ${tl('Undo: judge {name} again', { name: nameOf(R.undo.who) })}</button>` : '';
  const endBtn = html`<button class="btn sm" data-onclick="${go('end')}">${icon('trophy')} ${tl('End the round here')}</button>`;
  const ansBtn = cur && cur.a ? html`<button class="btn sm ${bz.ans ? 'on' : ''}" data-onclick="${go('answer', !bz.ans)}">${icon('tv')} ${bz.ans ? tl('Answer: on the big screen') : tl('Show the answer on the big screen')}</button>` : '';
  let body;
  if (st === 'buzzed') body = html`
    <div class="bz-first" data-key="first-${who}">${chip(teams[who])}<b dir="auto">${nameOf(who)}</b><span>${tl('buzzed first')}</span></div>
    <div class="bz-judge">
      <button class="btn bz-yes" data-onclick="${go('right')}">${icon('check')} ${tl('Right')}</button>
      <button class="btn bz-no" data-onclick="${go('wrong')}">${icon('x')} ${tl('Wrong')}</button>
    </div>
    <p class="muted">${pts ? tln(pts, 'Right gives {name} {n} point. Wrong: they sit out the rest of this question and the buzzers open again for the others.', 'Right gives {name} {n} points. Wrong: they sit out the rest of this question and the buzzers open again for the others.', { name: nameOf(who) })
      : tl('Right gives {name} the question. Wrong: they sit out the rest of this question and the buzzers open again for the others.', { name: nameOf(who) })}</p>`;
  else if (st === 'open') body = html`
    <p class="rm-status bz-live">${tl('The buzzers are open. Waiting for the first buzz.')}</p>
    ${out.length ? html`<p class="muted">${tl('Sitting out this question: {names}', { names: out.map(id => nameOf(id)).join(', ') })}</p>` : ''}
    <div class="rm-mini"><button class="btn sm" data-onclick="${go('nobody')}">${tl('No one knows: close the buzzers')}</button>${undo}</div>`;
  else if (st === 'right') body = html`
    <p class="rm-status">${bold(pts ? tln(pts, '{name} got it: +{n} point.', '{name} got it: +{n} points.', { name: '{name}' }) : tl('{name} got it.', { name: '{name}' }), 'name', html`<b dir="auto">${nameOf(who)}</b>`)}</p>
    <div class="rm-mini">${ansBtn}${undo}${last ? '' : endBtn}</div>`;
  else if (st === 'over') body = html`
    <p class="rm-status">${tl('No one got this one.')}${cur && cur.a && !bz.ans ? ' ' + tl('Tell them the answer, or show it.') : ''}</p>
    <div class="rm-mini">${ansBtn}${undo}${last ? '' : endBtn}</div>`;
  else body = html`
    <p class="rm-status">${bold(cur ? tl('Read the question aloud, then press {button}.', { button: '{button}' }) : tl('Ask your question aloud, then press {button}.', { button: '{button}' }), 'button', html`<b>${tl('Open the buzzers')}</b>`)}</p>
    ${out.length ? html`<p class="muted">${tl('Sitting out this question: {names}', { names: out.map(id => nameOf(id)).join(', ') })}</p>` : ''}
    <div class="rm-mini">${open ? '' : html`<button class="btn sm" data-onclick="${go('next')}">${icon('next')} ${tl('Skip this question')}</button>`}${endBtn}</div>`;
  return html`<section class="card rm-card bz-rm" data-key="bz-${b.id}-${i}">
    <div class="rm-where"><span class="eyebrow">${open ? tl('Open buzzer · question {n}', { n: i + 1 }) : t('Question {n} of {all}', { n: i + 1, all: qs.length })}</span>${pts ? html`<span class="tag gold">${tln(pts, '{n} pt', '{n} pts')}</span>` : ''}</div>
    ${cur ? html`<p class="bz-read" dir="auto">${cur.q}</p>${cur.a ? html`<p class="rm-key">${icon('check')} <span dir="auto">${cur.a}</span></p>` : ''}` : ''}
    ${body}
    ${sofar.length ? html`<p class="muted">${tl('Right answers so far: {list}', { list: sofar.map(([id, x]) => `${nameOf(id)} ${x.n}`).join(' · ') })}</p>` : ''}
  </section>`;
}

// ---------- the lesson builder ----------

// f: the builder's own form pieces { fld, text, num, touch }
export function buzzerFields(b, f) {
  if (!Array.isArray(b.questions)) b.questions = rowsOf(b);
  const qs = b.questions, n = buzzQuestions(b).length;
  const check = (key, label, hint) => html`<label class="check"><input type="checkbox" ${b[key] !== false ? 'checked' : ''} data-onchange="${e => { b[key] = e.target.checked; f.touch(); }}"><span><b>${label}</b><small>${hint}</small></span></label>`;
  return html`
    ${f.fld(tl('Name of the round'), f.text(b, 'title', tl('For example: Quick-fire'), 60), tl('Shown on the big screen. You can leave it empty.'))}
    <div class="fld"><span class="fld-l">${tl('Questions you will read aloud')}</span>
      ${qs.length ? html`<div class="top-row top-head"><span></span><span>${tl('Question, with its answer underneath')}</span><span>${tl('Points')}</span><span></span></div>` : ''}
      ${qs.map((x, i) => html`<div class="opt-row top-row">
        <span class="tag gold">${i + 1}</span>
        <input type="text" maxlength="200" dir="auto" placeholder="${t('Question {n}', { n: i + 1 })}" value="${(x.q == null ? '' : x.q)}" data-oninput="${e => { x.q = e.target.value; f.touch(); }}">
        <input type="number" min="0" max="1000" step="10" aria-label="${tl('Points')}" title="${tl('Points for a right answer')}" value="${(x.points == null ? 0 : x.points)}" data-oninput="${e => { x.points = pointsIn(e.target.value); f.touch(); }}">
        <button type="button" class="btn sm ghost" aria-label="${tl('Remove')}" data-onclick="${() => { qs.splice(i, 1); f.touch(); }}">${icon('x')}</button>
        <input type="text" class="alts" maxlength="120" dir="auto" placeholder="${tl('The answer: only you see it, on your remote')}" value="${(x.a == null ? '' : x.a)}" data-oninput="${e => { x.a = e.target.value; f.touch(); }}">
      </div>`)}
      ${qs.length < 30 ? html`<button type="button" class="btn sm" data-onclick="${() => { qs.push(newBuzzQuestion(qs.length ? pointsIn(qs[qs.length - 1].points, 100) : openPoints(b))); f.touch(); }}">${icon('plus')} ${tl('Add a question')}</button>` : ''}
      <span class="fld-h">${n ? tl('You read each question aloud, then open the buzzers. The first team to press answers out loud, and you tap Right or Wrong. A wrong answer passes the question to the other teams.')
        : tl('With no questions written, this is an open buzzer: you ask questions aloud as they come to you, and each right answer earns the points below.')}</span>
    </div>
    ${n ? '' : f.fld(tl('Points for a right answer'), f.num(b, 'points', 0, 1000, 10))}
    ${n ? html`${check('showQ', tl('Show each question on the big screen'), tl('Turn this off if you would rather only read it out.'))}
      ${check('showA', tl('Show the answer on the big screen after a right answer'), tl('Until then the answer is only on your remote, never on the phones or the big screen.'))}` : ''}`;
}

// The builder's preview: a made-up moment of the round (d1 is the preview's first team).
export function buzzerDemo(b, step) {
  const qs = buzzQuestions(b), cur = qs[0] || null, st = step === 'ready' ? 'ready' : step === 'reveal' ? 'right' : 'buzzed';
  const bz = { i: 0, of: qs.length, st, pts: cur ? cur.points : openPoints(b) };
  if (cur && b.showQ !== false) bz.q = clip(cur.q, 300);
  if (st !== 'ready') bz.who = 'd1';
  if (st === 'right' && cur && cur.a && b.showA !== false) bz.ans = clip(cur.a, 200);
  return bz;
}
export const buzzerDemoTabs = (step, set) => html`<div class="seg sm">${[['ready', tl('Question')], ['live', tl('First buzz')], ['reveal', tl('Right')]].map(([k, l]) =>
  html`<button type="button" class="${(step === 'ready' || step === 'reveal' ? step : 'live') === k ? 'on' : ''}" data-onclick="${() => set(k)}">${l}</button>`)}</div>`;
export const BUZZER_NOTE = 'You read the question aloud; each phone shows one big Buzz button, and the first team to press answers. The team here is made up for the preview.';
// BUZZER_NOTE in the teacher's language (view-editor.js may show buzzerNote() in its place).
export const buzzerNote = () => tl('You read the question aloud; each phone shows one big Buzz button, and the first team to press answers. The team here is made up for the preview.');

// ---------- "Paste a lesson" ----------
// BUZZER: Quick-fire
// - Which prayer is prayed at dawn? = Fajr
// - Which month do Muslims fast in? = Ramadan (50 points)

const unmark = s => String(s).replace(/^\s*(?:[-*•–]\s+)?(?:\(?\d{1,2}[.)]\s+)?/, '').trim();

function readLine(text, points) {
  let q = unmark(text), a = '';
  const pt = q.match(/\s*[([]\s*(\d{1,4})\s*(?:points?|pts)\s*[)\]]\s*$/i);
  if (pt) { points = pointsIn(pt[1], points); q = q.slice(0, pt.index).trim(); }
  const cut = q.match(/\s*(?:=>|->|→|⇒|=|\||\t)\s*/);
  if (cut && cut.index > 0) { a = q.slice(cut.index + cut[0].length); q = q.slice(0, cut.index); }
  else { const k = q.lastIndexOf('?'); if (k > 0 && k < q.length - 1) { a = q.slice(k + 1); q = q.slice(0, k + 1); } } // "Question? Answer"
  a = a.trim().replace(/^[-–—:\s]+/, '').replace(/^(?:answer|ans|a)\s*[:：]\s*/i, '').replace(/^[([]\s*(.*?)\s*[)\]]$/, '$1').trim();
  return { q: q.trim().slice(0, 200), a: a.slice(0, 120), points };
}

// Fills a new buzzer block from what was typed: head is the words after "BUZZER:", lines the lines under it.
export function buzzerRead(b, head, lines, sub, warn) {
  const dflt = pointsIn(parseInt(String(sub && sub.points != null ? sub.points : '').replace(/[^\d]/g, ''), 10), 100);
  const list = arr(lines).map(String);
  if (head && (/\?/.test(head) || /\s=\s/.test(head))) { list.unshift(head); head = ''; } // the first question on the BUZZER line itself
  let qs = list.map(t => readLine(t, dflt)).filter(x => x.q);
  // "ANSWER:" lines under the questions, in order, for the questions that have no answer yet
  const extra = String((sub && sub.answer) || '').split('\n').map(s => s.trim()).filter(Boolean);
  for (const x of qs) if (!x.a && extra.length) x.a = extra.shift().slice(0, 120);
  if (qs.length > 30) { if (warn) warn(tl('Only the first 30 questions fit, so the rest were left out.')); qs = qs.slice(0, 30); }
  b.title = String(head || '').slice(0, 60);
  b.questions = qs;
  b.points = dflt;
  return b;
}

// One line that shows how the block was read, so a wrongly split answer is easy to spot.
export function buzzerDetail(b) {
  const qs = buzzQuestions(b);
  if (!qs.length) return tl('Open buzzer: you ask the questions aloud');
  return clip(tln(qs.length, '{n} question. Answers: {list}', '{n} questions. Answers: {list}', { list: qs.map(x => x.a || tl('none given')).join('; ') }), 220);
}

// ---------- results ----------

// For the summary kept after a halaqah: one row per question that was played (an open buzzer is one row).
// R: the leader's record of the round. nameOf: a team's name as the leader approved it.
export function buzzerRows(b, R, nameOf) {
  if (!b || !R) return [];
  const qs = buzzQuestions(b), played = R.played || {}, got = R.got || {}, miss = R.miss || {}, rows = [];
  if (!qs.length) {
    const asked = Object.keys(played).length, t = tally(R);
    if (!asked) return [];
    return [{ id: b.id, t: 'buzzer', q: clip(`${has(b.title) ? String(b.title).trim() : 'Open buzzer'}: ${plural(asked, 'question')} asked aloud`, 200), n: asked, ok: 1,
      won: Object.entries(t).sort((x, y) => y[1].n - x[1].n).map(([id, x]) => ({ name: nameOf(id), n: x.n })) }];
  }
  qs.forEach((x, i) => {
    const k = qk(i), g = got[k], wrong = Object.keys(miss[k] || {});
    if (!played[k]) return;
    const row = { id: `${b.id}-${i}`, t: 'buzzer', q: clip(x.q, 200), n: wrong.length + (g ? 1 : 0), ok: g ? 1 : 0 };
    if (x.a) row.key = clip(x.a, 200);
    if (g) row.by = nameOf(g.t);
    if (wrong.length) row.tried = wrong.map(id => nameOf(id));
    rows.push(row);
  });
  return rows;
}

// The line under a buzzer question on the results page.
export function buzzerTally(b) {
  if (b.won) return arr(b.won).length ? tl('Right answers: {list}', { list: arr(b.won).map(w => `${w.name} ${w.n}`).join(' · ') }) : tl('No right answers.');
  const tried = arr(b.tried), names = tried.join(', ');
  if (tried.length) return b.by ? tl('{name} buzzed and got it right · answered wrong: {names}', { name: b.by, names }) : tl('No team got it right · answered wrong: {names}', { names });
  return b.by ? tl('{name} buzzed and got it right', { name: b.by }) : tl('No team got it right');
}
