// The leader's home, the Teacher dashboard: your lessons, the buttons to edit, rehearse or start one,
// and the way to your own garden (#/class) and to the join page.
// words: lead
import { html, raw, invalidate, invalidateSoon, arr, rid, ahead } from './ui.js';
import { t, tn, lang, setOffers, tvLangs, tvLast, tvKeep } from './i18n.js';
import { tvName } from './lesson-help.js';
import { fit, leaves, turnToLeafOf, largeLetters } from './pages.js';
import { dayIn } from './dates.js';
import { stayHome } from './view-home.js';
import { db, scope, seen } from './db.js';
import { registerAll, themeOf, themeArt, CORE, isPic } from './themes.js';
import { wearMine } from './wear.js';
import { themeShot, mendThemes, copyPicture } from './mytheme.js';
import { icon, star, closeX } from './icons.js';
import { newBlock } from './blocks.js';
import { createSession, endSession, discardSession, setLive } from './host.js';
import { pasteSheet } from './quick.js';
import { catchUp, heldBefore } from './history.js';
import { homeLink } from './logo.js';
import { lessonSet, loadSet, wordsOf } from './settings.js';
import { backup, backupAt, copyWords, addSample, copyOf, teachers, sendCopy, keepCopy, tooLong, sentOf, sentAt, teacherName, forgetNames, sharedWith, shareWith, stopSharing, stepOut, tidyShared, deleteLesson } from './lesson-files.js';
import { designHref } from './design-tabs.js';
import { lastSeen, keepSeen } from './known.js';
import { LESSONS, lessonsOf, lessonAt, oldShape, oldIn, moveOld, withOf, withAt, sharedOf, sharedAt, liveOf, liveAt } from './lessons.js';
import { switchOn, can, canAny, nothing } from './roles.js';
import { offerUndo, undoBar, forgetUndo, failWords } from './undo.js';

let S, sc;
// How the list of lessons was left (month, search, "Show all", the fold of other teachers' lessons) and the lesson last opened: coming
// back finds it so, on that lesson's leaf. In memory only, and only for the same account.
let kept = null;
const keep = () => {
  const go = /^#\/lead\/(?:edit|rehearse|print|words)\/([\w-]+)(?:\/([\w-]+))?$/.exec(location.hash);      // (already the page that opens now)
  kept = { uid: S.uid, only: S.only, find: S.find, seek: S.seek, all: S.all, othersOpen: S.othersOpen, last: go ? (go[2] ? go[2] + '/' : '') + go[1] : S.last };
};
function backToLeaf(mine) {
  setTimeout(() => {
    if (mine.left || !mine.turn) return;
    const el = [...document.querySelectorAll('.dash-lessons [data-key]')].find(e => e.dataset.key === mine.turn || e.dataset.key === 'o-' + mine.turn.replace('/', '-'));
    if (el || mine.turn.indexOf('/') < 0) mine.turn = '';      // once (a lesson of another teacher may be read a moment later: the next drawing finds it)
    if (el) turnToLeafOf(el);
  }, 0);
}

export async function enter() {
  wearMine();
  S = { lessons: undefined, start: null, confirm: null, resume: null, msg: '', busy: false, paste: null, only: '', find: '', sent: null, names: new Map(), parts: new Map(), send: null, drop: '', keeping: '',
    with: {}, shared: {}, theirs: new Map(), together: null, uid: db.uid(), last: '', turn: '', near: new Set(), live: new Map(), runs: new Map() };
  if (kept && kept.uid === S.uid) Object.assign(S, kept, { turn: kept.last });
  sc = scope();
  forgetNames();
  switchOn();      // the owner's page puts the Roles ticks in force once, giving every teacher there is today everything (roles.js)
  if (can('lessons') && canAny('run', 'did')) heldBefore();     // (it reads the results and dates your own lessons)
  // Each teacher watches only their own lessons (lessons/UID). The owner watches all of lessons (no extra read): their own are
  // the child [uid], and lessons still in the place from earlier are brought into it once (bringOver).
  const own = db.auth.owner(), me = db.uid();
  // Coming back, the lessons stand there at once as they were a moment ago (db.js seen: nothing that was changed since); the newest follows.
  const was = seen(own ? LESSONS : lessonsOf());
  if (was && !(own && oldIn(was).length)) { S.lessons = own ? was[me] || {} : was; S.every = own ? was : null; }
  sc.watch('lessons', own ? LESSONS : lessonsOf(), v => {
    const all = v || {};
    answered(S, all);
    S.lessons = own ? all[me] || {} : all;
    S.every = own ? all : null;      // the organizer: the other teachers' folders too, only to look at ("Other teachers' lessons")
    if (own) bringOver(all);
    invalidateSoon(); if (can('lessons')) datedOnce(S.lessons);
  }, true);
  // Copies other teachers sent to this teacher ("Sent to you", lesson-files.js): one listener, closed in leave().
  sc.watch('sent', sentOf(), v => { S.sent = v && typeof v === 'object' ? v : {}; for (const x of Object.values(S.sent)) if (x) teacherOf(x.from); invalidateSoon(); });
  // Working on a lesson together (lesson-files.js): who may change your lessons (with/UID), and the lessons other teachers let you change
  // (shared/UID, then one listener per lesson, so that their changes show). All closed in leave().
  sc.watch('with', withOf(), v => { S.with = v && typeof v === 'object' ? v : {}; for (const id of Object.keys(S.with)) for (const u of sharedWith(S.with[id])) teacherOf(u); hearMine(S); invalidateSoon(); });
  sc.watch('shared', sharedOf(), v => { S.shared = v && typeof v === 'object' ? v : {}; follow(S); invalidateSoon(); });
  sc.watch('themes', 'themes', v => { S.themes = v || {}; registerAll(v); invalidateSoon(); keepSoon(S); if (can('lessons')) mendThemes(v); }, true); // the leader's own themes
  // A halaqah you started (on this device or another one you are signed in on) can be picked up again.
  const mine = S;
  loadSet().then(v => { mine.set = v; });  // how new lessons and halaqahs start out (settings.js)
  // The screen languages that are on (settings/langs, PLAN.md C4): read once. Only when one is on is lesson-say.js loaded, for the
  // "needs translating" tags and "Translate this lesson"; with none, the dashboard is as it always was.
  mine.sayLangs = []; mine.smod = null; mine.tvLangs = [];
  const langs = v => {
    mine.langs = v || null;
    if (!mine.left) { mine.tvLangs = tvLangs(v); if (mine.tvLangs.length) invalidateSoon(); }      // the big screen's language, offered when Start is pressed
    if (mine.left || !v || typeof v !== 'object' || !Object.keys(v).some(k => v[k] === true)) return;
    return import('./lesson-say.js').then(m => { if (mine.left) return; mine.sayLangs = m.screenLangs(v); mine.smod = mine.sayLangs.length ? m : null; invalidateSoon(); });
  };
  db.get('settings/langs').then(v => { setOffers(v); return langs(v); }).catch(err => console.warn(err));
  // (without "Run a halaqah" too: one that has begun may be finished, main.js mayFinish)
  db.get(`state/${db.uid()}/last`).then(last => last && db.get(`sessions/${last}/meta`).then(m => {
    if (m && !m.endedAt && db.now() - m.at < 12 * 3600 * 1000) { mine.resume = { code: last, title: m.title }; invalidateSoon(); }
  })).catch(() => {});
  // When the lessons were last backed up (lesson-files.js backup): for the quiet line under the lessons. Nobody waits for it.
  if (can('lessons') && db.mode !== 'local') db.get(backupAt()).then(v => { mine.backedUp = +v || 0; invalidateSoon(); }, () => {});
  // How much waits under Students' work (shown on its button): one listener for each part it counts that this teacher may read
  // (view-class.js workParts; none at all without "Who did what" or "Students' questions").
  import('./view-class.js').then(m => { if (!mine.left) m.watchParts(sc, m.workParts(), data => { if (!mine.left) { mine.work = m.countWork(data); invalidateSoon(); } }); }).catch(() => {});
  // How many accounts are waiting to be let into the class (shown on the People button): only for a teacher with "People".
  ahead(...NEXT());
  if (can('people')) import('./view-people.js').then(m => m.countWaiting()).then(n => { mine.waiting = n; invalidateSoon(); }).catch(() => {});
  // The site has just been opened: the lessons stand there as this device showed them last (known.js), and the newest follow in a moment.
  if (!S.lessons) {
    const o = await lastSeen(me);
    if (o && !mine.left && !mine.lessons && o.lessons && !(own && oldIn(o.lessons).length)) {
      mine.old = true; if (!mine.themes) { mine.themes = o.themes || {}; registerAll(o.themes); }
      mine.lessons = own ? o.lessons[me] || {} : o.lessons; mine.every = own ? o.lessons : null;
      if (!mine.langs && o.langs) await Promise.race([langs(o.langs), new Promise(r => setTimeout(r, 150))]);
    }
  }
}
// Shown from memory (S.old), a lesson may be older than what is saved: what starts, copies or sends one waits for the newest first.
const waiting = [];
const newest = () => (S.old ? new Promise(r => waiting.push(r)) : Promise.resolve());
function answered(mine, all) { mine.old = false; mine.all = all; keepSoon(mine); for (const r of waiting.splice(0)) r(); }
// What the dashboard shows is kept on this device for the next opening: a moment after the last change, and when the site is put away.
let keepAt = 0, keptAll = null;
const here = uid => { try { return db.uid() === uid; } catch { return false; } };      // (still the same person)
const keepIt = mine => { clearTimeout(keepAt); keepAt = 0; if (!mine.all || !here(mine.uid)) return; keptAll = mine.all; keepSeen(mine.uid, { lessons: mine.all, themes: mine.themes || null, langs: mine.langs || null }); };
const keepSoon = mine => { clearTimeout(keepAt); keepAt = setTimeout(() => keepIt(mine), 3000); };
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !S || !S.all || !here(S.uid)) return;
  const now = seen(db.auth.owner() ? LESSONS : lessonsOf());      // (with what was changed in the builder since: db.js)
  if (now) S.all = now;
  if (keepAt || S.all !== keptAll) keepIt(S);
});
// The files of the pages the buttons here lead to are fetched while the dashboard is looked at (ui.js ahead).
const LOOK = () => import('./view-look.js'), RESULTS = () => import('./view-history.js'), BUILDER = () => import('./view-editor.js'), SETS = () => import('./view-settings.js'), REMOTE = () => import('./view-remote.js');
const NEXT = () => [LOOK, ...(can('did') ? [RESULTS] : []), ...(can('lessons') ? [BUILDER] : []), SETS, ...(can('run') ? [REMOTE] : [])];
export function leave() { forget(); forgetUndo(); if (S) { S.left = true; keep(); } sc.clear(); }

// Lessons from earlier do not know the day they were made: the oldest day known of them is kept, once.
function datedOnce(all) {
  const up = {};
  for (const [k, l] of Object.entries(all)) if (l && l.id && !l.createdAt) up[`${k}/createdAt`] = Math.min(real(l.updatedAt) || db.now(), real(l.heldAt) || db.now());
  if (Object.keys(up).length) db.update(lessonsOf(), up).catch(err => console.warn(err));
}

// The owner's lessons from earlier (lessons/LID) move into the owner's own folder (lessons.js moveOld). Until that is done
// the list shows its spinner, never half a list. If some could not move (offline), the owner's own lessons show with one line, and the
// next opening of this page tries again (no timer, no retry here).
function bringOver(all) {
  if (S.moving || S.moveFailed || !oldIn(all).length) return;
  const mine = S; mine.moving = true;
  moveOld(all).then(failed => { mine.moving = false; mine.moveFailed = failed > 0; invalidate(); }, () => { mine.moving = false; mine.moveFailed = true; invalidate(); });
}

// ---------- sending a copy, and the copies sent to you (PLAN.md B2; the data is in lesson-files.js) ----------

const TOO_LONG = () => t('This lesson is too long to send this way. Use “Save as a file” instead.'), NOT_SENT = () => t('It could not be sent. Check the connection and try again.');
// A translated sentence with markup in the place of its {placeholders}, in whatever order the language puts them (a lesson's title in
// its own <span dir="auto">, a link, a code in bold).
const put = (s, vals) => html`${s.split(/(\{\w+\})/).map(x => { const m = /^\{(\w+)\}$/.exec(x); return m && Object.prototype.hasOwnProperty.call(vals, m[1]) ? vals[m[1]] : x; })}`;
const typedIn = (s, k, v) => put(s, { [k]: html`<span dir="auto">${v}</span>` });
const noTeacher = () => html`${t('There is no other teacher yet.')}${db.auth.owner() ? html` ${put(t('You can make one on the {link}.'), { link: html`<a href="#/lead/people">${t('People page')}</a>` })}` : ''}`;

// The sheet with the other teachers' names. They are read only now, never when the dashboard opens.
function openSend(l) {
  S.more = null; S.confirm = null;
  if (tooLong(l)) { say(TOO_LONG()); return; }
  const mine = S, o = mine.send = { id: l.id, list: null };
  teachers().then(list => { if (mine.send === o) { o.list = list; invalidate(); } },
    err => { console.warn(err); if (mine.send === o) { mine.send = null; say(NOT_SENT()); } });
}
// Pressing a name sends at once; the sheet closes, and the line at the top says how it went.
async function sendTo(o, tc) {
  S.send = null;
  await newest();
  const l = S.lessons && S.lessons[o.id];
  if (!l) return;
  const anon = tc.name === t('A teacher');
  sendCopy(l, tc.uid).then(r => say(r === 'long' ? TOO_LONG() : anon ? t('A copy was sent to a teacher. They will find it on their Teacher dashboard.') : t('A copy was sent to {name}. They will find it on their Teacher dashboard.', { name: tc.name })),
    err => { console.warn(err); say(NOT_SENT()); });
}
function sendSheet(o) {
  const shut = () => { S.send = null; }, l = S.lessons && S.lessons[o.id], name = l ? nameOf(l) : t('Untitled lesson');
  return html`<div class="modal mid" data-key="send" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet les-sheet" role="dialog" aria-label="${t('Send a copy')}">${closeX(shut)}
    <h2>${typedIn(t('Send a copy of “{title}”'), 'title', name)}</h2>
    ${o.list === null ? html`<div class="center"><div class="spinner"></div></div>`
      : o.list.length ? html`<div class="les-more les-to">${o.list.map(tc => html`<button class="btn" data-onclick="${() => sendTo(o, tc)}"><span dir="auto">${tc.name}</span></button>`)}</div>`
      : html`<p class="notice">${noTeacher()}</p>`}
  </div></div>`;
}

// A teacher's name, looked up once per teacher (lesson-files.js teacherName): undefined while it is read, '' for a teacher with no name,
// null for someone who has left (their account was deleted).
function teacherOf(u) {
  const mine = S;
  if (typeof u !== 'string' || !u) return null;
  if (!mine.names.has(u)) { mine.names.set(u, undefined); teacherName(u).then(n => { mine.names.set(u, n); if (!mine.left) invalidate(); }, err => console.warn(err)); }
  return mine.names.get(u);
}
const partsIn = (id, text) => {
  if (!S.parts.has(id)) { let n = 0; try { const v = JSON.parse(text); n = v && Array.isArray(v.blocks) ? arr(v.blocks).length : 0; } catch { n = 0; } S.parts.set(id, n); }
  return S.parts.get(id);
};

// Keep: it becomes one of your own lessons (cleaned as a lesson file is), and only then leaves "Sent to you".
async function keepSent(id, s) {
  if (S.keeping) return;
  const mine = S;
  mine.keeping = id; invalidate();
  let l = null, failed = false;
  try { l = await keepCopy(s.lesson); } catch (err) { console.warn(err); failed = true; }
  mine.keeping = '';
  if (failed) { say(t('It could not be kept. Check the connection and try again.')); return; }
  if (!l) { say(t('This copy could not be opened.')); return; }
  try { await db.remove(sentAt(id)); } catch (err) { console.warn(err); }
  say(t('“{title}” is now one of your lessons.', { title: l.title || t('Untitled lesson') }));
}
function dropSent(id) {
  S.drop = '';
  return db.remove(sentAt(id)).catch(err => { console.warn(err); say(t('It could not be removed. Check the connection and try again.')); });
}
function sentBox() {
  const items = Object.entries(S.sent || {}).filter(([, s]) => s && typeof s === 'object' && typeof s.lesson === 'string').sort((a, b) => (+b[1].at || 0) - (+a[1].at || 0));
  if (!items.length) return '';
  return html`<section class="dash-sent" aria-label="${t('Sent to you')}"><h2>${t('Sent to you')}</h2><div class="sent-list">${items.map(([id, s]) => sentCard(id, s))}</div></section>`;
}
const fromLine = n => (n ? t('From {name}', { name: n }) : t('From a teacher'));
const partsLine = n => tn(n, '{n} part', '{n} parts');
function sentCard(id, s) {
  const title = typeof s.title === 'string' && s.title.trim() ? s.title : t('Untitled lesson'), who = S.names.get(s.from), n = partsIn(id, s.lesson), busy = !!S.keeping;
  const meta = [who === undefined ? '' : who === null ? t('From a teacher who has left') : fromLine(who), n ? partsLine(n) : ''].filter(Boolean).join(' · ');
  return html`<article class="card sent-item" data-key="s-${id}">
    <h3 dir="auto">${title}</h3>
    ${meta ? html`<p class="meta">${meta}</p>` : ''}
    ${S.drop === id ? html`<div class="confirm">${t('Remove this copy? The teacher who sent it keeps their lesson.')}
        <span class="two"><button class="btn sm" data-onclick="${() => { S.drop = ''; }}">${t('Keep it here')}</button>
        <button class="btn sm danger" data-onclick="${() => dropSent(id)}">${t('Remove')}</button></span></div>`
      : html`<div class="acts">${can('lessons') ? html`<button class="btn primary" ${busy ? 'disabled' : ''} data-onclick="${() => keepSent(id, s)}">${t('Add to my lessons')}</button>` : ''}
        <button class="btn" ${busy ? 'disabled' : ''} data-onclick="${() => { S.drop = id; }}">${t('No thanks')}</button></div>`}
  </article>`;
}

// ---------- working on a lesson together (PLAN.md B2; the data is in lesson-files.js and lessons.js) ----------
// Lesson ids are not unique across teachers (the example lessons, a copy kept from another teacher), so a lesson is known by its key:
// its id for your own, MAKER/ID for one another teacher shares with you. A shared lesson object is remembered with its maker.
const makers = new WeakMap();
const byOf = l => (l && makers.get(l)) || '';                        // the maker's uid; '' for your own lesson
const keyOf = l => (byOf(l) ? byOf(l) + '/' + l.id : l.id);
const lessonOf = k => { if (!k) return null; if (k.indexOf('/') < 0) return (S.lessons && S.lessons[k]) || null; return S.theirs.get(k) || null; };
const tail = l => (byOf(l) ? '/' + byOf(l) : '');                    // the end of a page's address for a shared lesson (main.js)
const okKey = id => /^[\w-]{1,40}$/.test(id), okUid = u => /^[\w-]{1,128}$/.test(u);
const failed = err => { console.warn(err); say(failWords(err)); };
const NOT_CHANGED = () => t('It could not be changed. Check the connection and try again.');

// The lessons other teachers let you change: one listener each. An index entry whose grant is gone (with/FROM/ID/ME is not true: asked
// once, because the local copy checks no rules) or whose lesson is gone or cannot be read is removed quietly and never shown.
function follow(mine) {
  if (mine.left) return;
  const me = db.uid(), want = new Set();
  for (const [from, ids] of Object.entries(mine.shared)) {
    if (from === me || !okUid(from) || !ids || typeof ids !== 'object') continue;
    for (const id of Object.keys(ids)) if (ids[id] === true && okKey(id)) want.add(from + '/' + id);
  }
  for (const k of [...mine.theirs.keys()]) if (!want.has(k)) { sc.watch('sh:' + k, ''); hear(mine, k, ''); mine.theirs.delete(k); }
  for (const k of want) {
    if (mine.theirs.has(k)) continue;
    const [from, id] = k.split('/');
    mine.theirs.set(k, undefined); teacherOf(from);
    db.get(withAt(id, me, from)).then(g => {
      if (mine.left || !mine.theirs.has(k)) return;
      if (g !== true) { forgetShared(mine, k); return; }
      sc.watch('sh:' + k, lessonAt(id, from), v => {
        if (mine.left || !mine.theirs.has(k)) return;
        if (!v || typeof v !== 'object') { forgetShared(mine, k); return; }
        const l = v.id === id ? v : { ...v, id };
        makers.set(l, from); mine.theirs.set(k, l); invalidate();
      });
      if (can('run')) hear(mine, k, liveAt(id, '', from));
    }, err => console.warn(err));     // offline: it shows when the page is opened again
  }
}
function forgetShared(mine, k) {
  const [from, id] = k.split('/');
  sc.watch('sh:' + k, ''); hear(mine, k, ''); mine.theirs.set(k, null); invalidate();
  db.remove(sharedAt(from, id)).catch(err => console.warn(err));
}
// A lesson you work on together is being run by another teacher now: the notice at the top opens the same remote. Heard only by a teacher
// who may run a halaqah and has such a lesson: live/ME while one of yours is shared, live/MAKER/ID for each one shared with you. They
// only say where to look; whether the halaqah is really going on is read from the halaqah itself (its meta), as long as it is listed.
const DAY_PART = 12 * 3600 * 1000;
function hear(mine, k, path) {
  sc.watch('lv:' + k, path, v => { mine.live.set(k, v && typeof v === 'object' ? Object.keys(k ? v : Object.assign({}, ...Object.values(v))) : []); lookAt(mine); });
  if (!path && mine.live.delete(k)) lookAt(mine);
}
const hearMine = mine => hear(mine, '', can('run') && Object.values(mine.with).some(w => sharedWith(w).length) ? liveOf() : '');
function lookAt(mine) {
  if (mine.left) return;
  const now = new Set([].concat(...mine.live.values()).filter(c => /^[A-Z]{5}$/.test(c)));
  for (const c of [...mine.runs.keys()]) if (!now.has(c)) { sc.watch('lm:' + c, ''); mine.runs.delete(c); }
  for (const c of now) if (!mine.runs.has(c)) {
    mine.runs.set(c, null);
    sc.watch('lm:' + c, `sessions/${c}/meta`, m => { if (mine.runs.has(c)) { mine.runs.set(c, m); if (m && m.host !== mine.uid) teacherOf(m.host); invalidateSoon(); } });
  }
  invalidateSoon();
}
const partners = () => [...S.runs].filter(([, m]) => m && m.host && m.host !== S.uid && !m.endedAt && !m.rehearsal && db.now() - m.at < DAY_PART && S.names.get(m.host) !== undefined).map(([code, m]) => {
  const name = S.names.get(m.host), vals = { title: html`<span dir="auto">${m.title}</span>`, code: html`<b>${code}</b>`, name: html`<span dir="auto">${name || ''}</span>` };
  return html`<div class="notice" data-key="run-${code}">${put(name ? t('{name} is running “{title}” now, with code {code}. You can run it together, each from your own remote.') : t('Another teacher is running “{title}” now, with code {code}. You can run it together, each from your own remote.'), vals)}
    <div class="rm-mini"><a class="btn sm primary" href="#/lead/run/${code}">${t('Open the remote')}</a></div></div>`;
});

const theirList = () => [...S.theirs.values()].filter(l => l && typeof l === 'object');

// Who may change your lesson: the teachers in with/ME/ID, without anyone who has left.
const withWhom = l => (byOf(l) ? [] : sharedWith(S.with[l.id]).filter(u => S.names.get(u) !== null));
// The small line on a card: "From NAME" on a lesson shared with you, "With NAME" or "With 2 teachers" on one of yours that is shared.
function whoLine(l) {
  if (byOf(l)) { const n = S.names.get(byOf(l)); return n === undefined ? '' : fromLine(n); }
  const w = withWhom(l);
  if (w.length > 1) return tn(w.length, 'With {n} teacher', 'With {n} teachers');
  if (!w.length) return '';
  const n = S.names.get(w[0]);
  return n === undefined ? '' : n ? t('With {name}', { name: n }) : t('With a teacher');
}
// The sentence the delete question gains when the lesson is shared.
function loseLine(l) {
  const w = withWhom(l);
  if (w.length > 1) return ' ' + tn(w.length, '{n} teacher will lose it too.', '{n} teachers will lose it too.');
  if (!w.length) return '';
  const n = S.names.get(w[0]);
  return ' ' + (n ? t('{name} will lose it too.', { name: n }) : t('a teacher will lose it too.'));
}

// The sheet "Work on … together": every other teacher by name. A name gives access at once; "Stop" takes it back. When it opens, an
// account that is no longer a teacher loses its access quietly, and a missing index entry is written again (tidyShared).
function openTogether(l) {
  S.more = null; S.confirm = null;
  const mine = S, o = mine.together = { id: l.id, list: null, busy: '', err: '' };
  Promise.all([teachers(), tidyShared(l.id).catch(err => console.warn(err))]).then(([list]) => { if (mine.together === o) { o.list = list; invalidate(); } },
    err => { console.warn(err); if (mine.together === o) { mine.together = null; say(NOT_CHANGED()); } });
}
function together(o, tc, give) {
  if (o.busy) return;
  o.busy = tc.uid; o.err = '';
  const mine = S, done = () => { o.busy = ''; if (!mine.left) invalidate(); };
  (give ? shareWith(o.id, tc.uid) : stopSharing(o.id, tc.uid)).then(done, err => { console.warn(err); o.err = NOT_CHANGED(); done(); });
}
function togetherSheet(o) {
  const shut = () => { S.together = null; }, l = S.lessons && S.lessons[o.id], title = l ? nameOf(l) : t('Untitled lesson'), has = S.with[o.id] || {};
  return html`<div class="modal mid" data-key="together" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet les-sheet" role="dialog" aria-label="${t('Work together')}">${closeX(shut)}
    <h2>${typedIn(t('Work on “{title}” together'), 'title', title)}</h2>
    <p class="les-lead">${t('A teacher you choose can change this lesson, rehearse it and present it. It stays one lesson. Only you can delete it.')}</p>
    ${o.err ? html`<p class="notice">${o.err}</p>` : ''}
    ${o.list === null ? html`<div class="center"><div class="spinner"></div></div>`
      : o.list.length ? html`<div class="les-more les-to">${o.list.map(tc => (has[tc.uid] === true
        ? html`<div class="les-with"><span dir="auto">${t('{name} can change it', { name: tc.name })}</span><button class="btn sm" ${o.busy ? 'disabled' : ''} data-onclick="${() => together(o, tc, false)}">${t('Stop')}</button></div>`
        : html`<button class="btn" ${o.busy ? 'disabled' : ''} data-onclick="${() => together(o, tc, true)}"><span dir="auto">${tc.name}</span></button>`))}</div>`
      : html`<p class="notice">${noTeacher()}</p>`}
    <div class="sheet-btns"><button class="btn primary" data-onclick="${shut}">${t('Done')}</button></div>
  </div></div>`;
}

// Step out of a lesson another teacher shares with you: it stays theirs, and leaves your dashboard.
function leaveShared(l) {
  const by = byOf(l), id = l.id;
  S.more = null; S.confirm = null;
  return stepOut(by, id).catch(err => { console.warn(err); say(NOT_CHANGED()); });
}
// A copy of your own (in your lessons). A copy of a lesson shared with you gets its own copy of "Your own picture" (mytheme.js copyPicture),
// as a kept copy does: its maker changing or removing theirs later never takes it from yours.
async function copyLesson(l, name) {
  const c = copyOf(l, t('{name} (copy)', { name }).replace(/[\u2068\u2069]/g, ''));
  if (byOf(l) && isPic(c.theme)) c.theme = (await copyPicture(c.theme).catch(() => '')) || 'andalus';
  await db.set(lessonAt(c.id), c); say(t('A copy was made.'));
  return copyWords(l, byOf(l), c.id).catch(err => console.warn(err));      // (the copy itself is there) its words in other languages go along (lesson-files.js)
}
// Delete one of your own lessons (and, when it is shared, the others' access first: lesson-files.js deleteLesson). For a moment it can be put back (undo.js).
const dropLesson = l => { const mine = S; S.more = null; S.confirm = null; return deleteLesson(l.id).then(back => { if (!mine.left) offerUndo(nameOf(l), back); }).catch(failed); };

// (each line keeps its own 4 seconds: the same words said twice, as when two copies go to the same teacher, are not cut short)
const say = msg => { const mine = S, tok = mine.said = {}; mine.msg = msg; invalidate(); setTimeout(() => { if (mine.said === tok) { mine.msg = ''; invalidate(); } }, 4000); };

async function create(lesson, stay) {
  await db.set(lessonAt(lesson.id), { ...lesson, createdAt: db.now() });
  if (!stay) location.hash = '#/lead/edit/' + lesson.id;
}
const blank = () => { const v = lessonSet(S.set); return { id: 'l' + rid(), title: '', theme: v.theme, rising: v.rising, ...(v.rise !== 10 ? { rise: v.rise } : {}), ...(v.mosaic ? { mosaic: true } : {}), updatedAt: db.now(), blocks: [newBlock('title')] }; };

// A new lesson from text that was typed or pasted in. It always opens with a title.
function fromText(r) {
  const blocks = r.blocks.slice(), first = blocks[0];
  const title = r.title || (first && first.type === 'title' ? first.title : '');
  if (!first || first.type !== 'title') blocks.unshift({ ...newBlock('title'), title });
  const l = { ...blank(), title, ...r.settings, blocks }, smod = S.smod, stay = !!smod && smod.linesOf(l).length > 0;
  // With a screen language on, the last step of "Paste a lesson" offers the translation right away (PLAN.md C4); else the builder opens.
  return create(l, stay).then(() => { if (stay) { S.paste = null; openTrans(l, true); } });
}

// ---------- the organizer looks at the other teachers' lessons (PLAN.md B2) ----------
// From the same reading of all of `lessons` the organizer's dashboard has anyway: no read of its own. Each teacher's folder, without the
// organizer's own, the lessons from earlier still being brought over (oldShape), and the lessons a teacher already lets the organizer
// change (they are in the list above, "From NAME"). Looking opens the rehearsal (#/lead/rehearse/ID/MAKER), which is in this browser alone.
function othersOf() {
  const every = S.every, me = db.uid(), out = [];
  if (!every || typeof every !== 'object') return out;
  for (const u of Object.keys(every)) {
    const f = every[u];
    if (u === me || !okUid(u) || !f || typeof f !== 'object' || oldShape(f)) continue;
    const list = [];
    for (const id of Object.keys(f)) {
      const l = f[id], k = u + '/' + id;
      if (!l || typeof l !== 'object' || !l.id || !okKey(id) || (S.theirs.has(k) && S.theirs.get(k) !== null)) continue;
      list.push(l.id === id ? l : { ...l, id });
    }
    if (list.length) out.push({ uid: u, list });
  }
  return out;
}
const whoseIs = n => (n === undefined ? '' : n === null ? t('A teacher who has left') : n || t('A teacher'));     // '' while it is read
function othersPart(groups) {
  const n = groups.reduce((s, g) => s + g.list.length, 0), open = !!S.othersOpen;
  if (open) for (const g of groups) teacherOf(g.uid);       // read once per teacher (lesson-files.js teacherName), only when unfolded
  const named = groups.map(g => ({ ...g, name: whoseIs(S.names.get(g.uid)) })).sort((a, b) => a.name.localeCompare(b.name) || (a.uid < b.uid ? -1 : 1));
  return html`<section class="dash-others" data-key="others" aria-label="${t('Other teachers’ lessons')}">
    <h2><button class="pp-fold" aria-expanded="${String(open)}" data-onclick="${() => { S.othersOpen = !open; }}">${icon(open ? 'down' : 'next')} ${t('Other teachers’ lessons ({n})', { n })}</button></h2>
    ${open ? html`<p class="oth-lead">${t('“Look” opens a rehearsal. Nothing of theirs changes.')}</p>
      ${named.map(g => html`<div class="oth-group" data-key="o-${g.uid}"><h3 dir="auto">${g.name || '\u00a0'}</h3>
        ${inOrder(g.list).map(l => html`<div class="oth-row" data-key="o-${g.uid}-${l.id}"><span><b dir="auto">${nameOf(l)}</b><small>${partsLine(arr(l.blocks).length)}</small></span>
          <a class="btn sm" href="#/lead/rehearse/${l.id}/${g.uid}" aria-label="${t('Look at {title}', { title: nameOf(l) })}">${icon('eye')} ${t('Look')}</a></div>`)}</div>`)}` : ''}
  </section>`;
}

// ---------- starting a live halaqah ----------

async function startLive() {
  const o = S.start;
  if (!lessonOf(o.key)) return;
  const mine = S; S.busy = true; o.err = ''; invalidate();
  if (S.old) await newest();
  const lesson = mine.left ? null : lessonOf(o.key);
  if (!lesson) { mine.busy = false; mine.start = null; invalidate(); return; }
  const kept = catchUp();      // the halaqah before this one keeps its summary, even if Finish was never pressed (while the new one is being made)
  // by: the maker of a lesson another teacher shares with you (host.js keeps it in the halaqah's meta, where the remote reads the lesson)
  const tv = tvOf(o);      // the big screen's language: only when one is switched on (else no key at all, as before)
  if (S.tvLangs.length) tvKeep(tv);
  try {
    const code = await createSession(lesson, { solo: o.solo, autoNames: !o.approve, phoneSlides: o.phoneSlides, auto: lessonSet(S.set).auto, buzz: lessonSet(S.set).buzz, by: byOf(lesson), ...wordsOf(S.set), ...(tv !== 'en' ? { lang: tv } : {}) });
    await kept;      // (it reads which one was the last before that is written anew)
    db.set(`state/${db.uid()}/last`, code).catch(err => console.warn(err));
    db.get(`sessions/${code}/meta`).then(m => setLive(code, m, true), () => {});      // (the teachers who work on this lesson too may help on their own remotes)
    if (!mine.left && S.start === o) location.hash = '#/lead/run/' + code;      // (closed or left while it was slow: the dashboard offers it, "in progress")
  } catch (err) { console.warn(err); o.err = failWords(err); }
  mine.busy = false; invalidate();
}

// The big screen's language (sessions/CODE/meta/lang, PLAN.md C5 step 4): English, then the screen languages switched on in Settings. The
// row is there only while one is on; this device's last choice comes first (i18n.js tvLast), as long as it is still on.
const tvOf = o => { const list = S.tvLangs || []; return o.tv && (o.tv === 'en' || list.indexOf(o.tv) >= 0) ? o.tv : tvLast(list); };
function tvRow(o) {
  const list = S.tvLangs || [], now = tvOf(o);
  if (!list.length) return '';
  return html`<label class="fld tv-lang"><span class="fld-l">${t('Big screen language')}</span>
    <select data-onchange="${e => { o.tv = e.target.value; }}">${['en'].concat(list).map(c => html`<option value="${c}" ${c === now ? 'selected' : ''}>${tvName(c)}</option>`)}</select>
    <span class="fld-h">${t('Each phone still chooses its own language.')}</span></label>`;
}

function startSheet() {
  const o = S.start, l = lessonOf(o.key);
  const check = (key, label, hint) => html`<label class="check"><input type="checkbox" ${o[key] ? 'checked' : ''} data-onchange="${e => { o[key] = e.target.checked; }}"><span><b>${label}</b><small>${hint}</small></span></label>`;
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) S.start = null; }}">
    <div class="sheet">${closeX(() => { S.start = null; })}
      <h2>${typedIn(t('Start “{title}”'), 'title', l.title || t('Untitled lesson'))}</h2>
      ${db.mode === 'local' ? html`<p class="notice">${t('This site is not online yet, so phones cannot join. Use Rehearse to try the lesson on this computer.')}</p>` : ''}
      ${check('approve', t('I approve team names first'), t('A name shows on the big screen only after you tap it.'))}
      ${check('solo', t('Everyone uses their own phone'), t('Leave off for one phone per team, which keeps the talking about the lesson.'))}
      ${check('phoneSlides', t('Also show slides on the phones'), t('On every phone. Without it, each phone can still show them for itself.'))}
      ${tvRow(o)}
      ${o.err ? html`<p class="notice">${o.err}</p>` : ''}
      <div class="sheet-btns"><button class="btn" data-onclick="${() => { S.start = null; }}">${t('Cancel')}</button><button class="btn primary" ${S.busy ? 'disabled' : ''} data-onclick="${startLive}">${icon('play')} ${t('Start')}</button></div>
    </div>
  </div>`;
}

// The halaqah that is still running: open its remote, or end it from here. A test run can go without
// leaving any results behind.
async function endRunning(test) {
  const r = S.resume;
  if (!r || r.busy) return;
  r.busy = true; invalidate();
  try {
    if (test) await discardSession(r.code); else await endSession(r.code);
    S.resume = null;
    say(test ? t('The test run is gone. Nothing of it was kept.') : t('The halaqah has ended. If teams took part, the results are under Results.'));
  } catch (err) { if (err.late) { S.resume = null; say(t('The halaqah has ended. If teams took part, the results are under Results.')); return; } console.error(err); r.busy = r.ending = false; say(t('It could not be ended. Check the connection and try again.')); }
}
function running() {
  const r = S.resume;
  if (r.ending) return html`<div class="notice" data-key="running">${typedIn(t('End “{title}” now?'), 'title', r.title)}
    <div class="rm-mini"><button class="btn sm primary" ${r.busy ? 'disabled' : ''} data-onclick="${() => endRunning(false)}">${t('End it and keep the results')}</button>
      <button class="btn sm danger" ${r.busy ? 'disabled' : ''} data-onclick="${() => endRunning(true)}">${t('It was only a test: keep nothing')}</button>
      <button class="btn sm" ${r.busy ? 'disabled' : ''} data-onclick="${() => { r.ending = false; }}">${t('Let it run')}</button></div></div>`;
  return html`<div class="notice" data-key="running">${put(t('A halaqah is in progress: “{title}” with code {code}.'), { title: html`<span dir="auto">${r.title}</span>`, code: html`<b>${r.code}</b>` })}
    <div class="rm-mini"><a class="btn sm primary" href="#/lead/run/${r.code}">${t('Open the remote')}</a>
      <button class="btn sm" data-onclick="${() => { r.ending = true; }}">${icon('x')} ${t('End it')}</button></div></div>`;
}

// ---------- a quiet line when the last backup is more than a month old ----------
// When it was is known only since the line exists: whoever never made one since then is counted from that day, or from their first lesson.
// The x puts it away on this device for a week.
const DAY = 864e5, COUNTED = Date.UTC(2026, 11, 22), LATER = 'hl.backup.later';
const later = () => { try { const [u, at] = (localStorage.getItem(LATER) || '').split('|'); return u === S.uid && +at > db.now(); } catch { return false; } };
function backupDue() {
  if (S.backedUp === undefined || !S.lessons || !can('lessons')) return false;
  const made = Object.values(S.lessons).filter(l => l && l.id).map(l => madeOf(l) || db.now());
  return made.length > 0 && db.now() - (S.backedUp || Math.max(COUNTED, Math.min(...made))) > 31 * DAY && !later();
}
// Where the page is as tall as the screen and the screen is low (a small iPhone in Safari, a phone on its side; most phones, when a card has "From
// NAME" or "With NAME" on it), four lessons and the line do not both fit: there the line stands at the end of the lessons, on their last leaf.
const low = () => !largeLetters() && (innerHeight < 650 || (phone() && innerHeight < 900 && (theirList().length > 0 || Object.values(S.with).some(w => sharedWith(w).length > 0))));
function backupNow() {
  const mine = S;
  if (mine.backing) return null;
  mine.backing = true;
  return backup().then(m => { mine.backing = false; mine.backedUp = db.now(); if (!mine.left) say(m); },
    err => { console.warn(err); mine.backing = false; if (!mine.left) say(t('The copy could not be made. Check the connection and try again.')); });
}
const backupLine = () => html`<div class="dash-bk" data-key="bk"><p>${t('You have not backed up your lessons for more than a month.')}</p>
  <button type="button" class="btn sm" ${S.backing ? 'disabled' : ''} data-onclick="${backupNow}">${t('Back up now')}</button>
  <button type="button" class="bk-x" aria-label="${t('Close')}" data-onclick="${() => { try { localStorage.setItem(LATER, `${S.uid}|${db.now() + 7 * DAY}`); } catch { /* only for now */ } S.backedUp = undefined; }}">${icon('x')}</button></div>`;

// ---------- the page ----------

// (a way of writing days is made once and used again: making it anew for every card was a tenth of a second for eighty lessons)
const ways = new Map();
const dated = (at, o) => { if (lang() !== 'en') return dayIn(at, o); const k = lang() + JSON.stringify(o); if (!ways.has(k)) ways.set(k, new Intl.DateTimeFormat(lang(), o)); return ways.get(k).format(at); };
const dayOf = at => dated(at, { day: 'numeric', month: 'short', ...(new Date(at).getFullYear() === new Date(db.now()).getFullYear() ? {} : { year: 'numeric' }) });

// The lessons as cards. Those not presented yet come first, then the newest. A few are shown at once, so that on a phone the whole page
// fits the screen; "Show all" opens the rest, under their months. Two pickers: which lessons (all, not presented yet, or one month, and
// then everything else is hidden) and in which order (remembered on this device).
const BY = 'hl.lessons.by', ORDERS = () => [['held', t('Date presented')], ['made', t('Date created')], ['name', t('Name, A to Z')]];
let by = (() => { try { const k = localStorage.getItem(BY); return ORDERS().some(o => o[0] === k) ? k : 'held'; } catch { return 'held'; } })();
const setBy = k => { by = k; S.only = ''; try { localStorage.setItem(BY, k); } catch { /* only for now */ } };
const phone = () => innerWidth <= 640, fewNow = () => (phone() ? 4 : 6);
const real = t => (t > 1.6e12 ? t : 0);      // a day before this site existed is no day
const madeOf = l => real(l.createdAt) || real(l.updatedAt);
const whenOf = l => (by === 'made' ? madeOf(l) : l.heldAt || 0);
const monthOf = l => { const at = whenOf(l); if (!at) return { key: 'next', name: t('Not presented yet') }; const d = new Date(at); return { key: `${d.getFullYear()}-${d.getMonth()}`, name: dated(d, { month: 'long', year: 'numeric' }) }; };
const nameOf = l => String(l.title || t('Untitled lesson'));
function inOrder(all) {
  const at = l => whenOf(l) || Infinity;
  return all.slice().sort((a, b) => (by === 'name' ? nameOf(a).localeCompare(nameOf(b)) : (at(a) === at(b) ? 0 : at(b) - at(a)) || madeOf(b) - madeOf(a)));
}
function monthsOf(all) {
  const out = [];
  for (const l of all.slice().sort((a, b) => (whenOf(b) || Infinity) - (whenOf(a) || Infinity) || 0)) { const m = monthOf(l), g = out.find(x => x.key === m.key); if (g) g.n++; else out.push({ ...m, n: 1 }); }
  return out;
}

function lessons(all, others) {
  const find = (S.find || '').trim().toLowerCase(), months = monthsOf(all), only = months.some(m => m.key === S.only) ? S.only : '';
  const rest = others && !only && !find ? others : '', big = largeLetters();
  let list = inOrder(all); if (only) list = list.filter(l => monthOf(l).key === only); if (find) list = list.filter(l => nameOf(l).toLowerCase().includes(find));
  const few = fewNow(), cut = largeLetters() && !only && !find && list.length > few + 2, shown = cut && !S.all ? list.slice(0, few) : list, heads = !only && !find && S.all && cut && by !== 'name';
  const seek = all.length > 6, pick = (label, value, opts, on) => html`<label class="dash-pick"><span>${label}</span><select aria-label="${label}" data-onchange="${e => on(e.target.value)}">${opts.map(([k, lb]) => html`<option value="${k}" ${k === value ? 'selected' : ''}>${lb}</option>`)}</select></label>`;
  const bar = all.length > 2 ? html`<div class="dash-by ${S.seek ? 'seek' : ''}">
      ${pick(t('Show'), only, [['', t('All lessons ({n})', { n: all.length })], ...months.map(m => [m.key, `${m.name} (${m.n})`])], v => { S.only = v; S.find = ''; })}
      ${pick(t('Sort by'), by, ORDERS(), setBy)}
      ${seek ? html`<input type="search" class="dash-find" placeholder="${t('Search lessons by name')}" aria-label="${t('Search lessons by name')}" value="${S.find || ''}" data-oninput="${e => { S.find = e.target.value; }}">` : ''}</div>` : '';
  let head = '';
  const last = S.turn ? shown.findIndex(l => keyOf(l) === S.turn) : -1, first = 2 * few;
  const cards = shown.map((l, i) => { const m = monthOf(l), h = heads && m.key !== head ? html`<h3 class="les-h" data-key="h${m.key}">${m.name}</h3>` : ''; head = m.key; return html`${h}${card(l, i >= first && !S.near.has(keyOf(l)) && !(last >= 0 && Math.abs(i - last) < first))}`; });
  lookFar();
  // Every card is as tall as its neighbours: a line that only some of them have ("From NAME", "Needs translating") keeps its room free on
  // the others (css/dash.css). With none on any card nothing is kept free.
  const room = (shown.some(l => whoLine(l)) ? ' has-who' : '') + (shown.some(l => transNeeds(l).length) ? ' has-say' : '');
  return html`${bar}${shown.length ? leaves('les-' + only + by + (find ? 'f' : ''), html`<div class="lessons les-grid${room}">${cards}</div>${low() && backupDue() ? backupLine() : ''}${big ? '' : rest}`, 'one') : html`<p class="notice">${t('No lesson has that name.')}</p>`}
    ${cut ? html`<button class="btn sm ghost les-all" data-onclick="${() => { S.all = !S.all; }}">${S.all ? t('Show fewer') : tn(list.length, 'Show all {n} lesson', 'Show all {n} lessons')}</button>` : ''}
    ${big || !shown.length ? rest : ''}`;
}
const seekBtn = () => html`<button class="dash-seek" type="button" title="${S.seek ? t('Close the search') : t('Search lessons by name')}" aria-label="${S.seek ? t('Close the search') : t('Search lessons by name')}" data-onclick="${() => { S.seek = !S.seek; S.find = ''; if (S.seek) setTimeout(() => { const i = document.querySelector('.dash-find'); if (i) i.focus(); }, 30); }}">${S.seek ? icon('x') : LENS}</button>`;
const LENS = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>');

// One lesson: a strip of its own theme (as the big screen wears it, without words), its name, and what you use every week. The rest is on a
// sheet behind the three dots.
const dayBox = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
// The date presented is kept on the lesson where it lives (your own, or the maker's for a lesson shared with you).
const setHeld = (l, v) => { const t = v ? new Date(v + 'T12:00').getTime() : null; if (v && !Number.isFinite(t)) return; return db.update(lessonAt(l.id, byOf(l) || undefined), { heldAt: t }).catch(failed); };
const begin = l => { const v = lessonSet(S.set); S.more = null; S.start = { key: keyOf(l), solo: v.solo, approve: v.approve, phoneSlides: v.slides }; };
// Of a long list only the cards of the leaf that is looked at and of the ones beside it are drawn in full; the others have their name, their
// day, Start and the three dots, in the same room, and get the rest when their leaf comes near (S.near). Eighty strips of a theme kept a phone
// busy for seconds each time the dashboard opened. (With the larger letters a card is as tall as its words: there they are all kept.)
let far = null, farIn = null, stop = null;
const forget = () => { if (far) far.disconnect(); if (stop) stop.abort(); far = farIn = stop = null; };
function lookFar() {
  const mine = S;
  Promise.resolve().then(() => {      // (once this drawing stands)
    const all = mine.left ? [] : document.querySelectorAll('.dash-lessons .les.far'), box = all.length ? all[0].closest('.pgs-in') : null;
    if (!all.length || typeof IntersectionObserver !== 'function') { forget(); if (all.length) { for (const el of all) mine.near.add(el.dataset.key); invalidate(); } return; }
    if (!far || farIn !== box) {
      forget(); farIn = box;
      // (drawn once the leaf has come to rest, or after half a second at the most: a whole page drawn in the middle of a turn made the turn catch)
      let due = 0, since = 0;
      const soon = () => { clearTimeout(due); due = setTimeout(() => { since = 0; if (!mine.left) invalidate(); }, Math.max(0, Math.min(140, since + 500 - Date.now()))); };
      (box || window).addEventListener('scroll', () => { if (since) soon(); }, { passive: true, signal: (stop = new AbortController()).signal });
      far = new IntersectionObserver(list => { let n = 0; for (const x of list) if (x.isIntersecting) { far.unobserve(x.target); mine.near.add(x.target.dataset.key); n++; } if (n) { if (!since) since = Date.now(); soon(); } }, { root: box, rootMargin: box ? '0px 105%' : '80% 0px' });
    }
    for (const el of all) far.observe(el);
  });
}
const bareArt = id => { const th = themeOf(id); return `--b1:${th.bg1};--b2:${th.bg2};--ba:${th.accent};--bp:none`; };
function card(l, away) {
  const th = themeOf(l.theme), art = CORE.includes(l.theme), name = nameOf(l), end = l.id + tail(l), who = whoLine(l);
  const day = l.heldAt && by !== 'made' ? t('Presented {day}', { day: dayOf(l.heldAt) }) : madeOf(l) ? t('Created {day}', { day: dayOf(madeOf(l)) }) : t('Not presented yet');
  const mk = can('lessons'), open = mk ? '#/lead/edit/' + end : '#/lead/print/' + end;     // without "Lessons" (roles.js) a lesson opens to print
  const dots = html`<button class="btn sm ghost les-dots" title="${t('More')}" aria-label="${t('More for {title}', { title: name })}" aria-haspopup="dialog" data-onclick="${() => { S.more = S.last = keyOf(l); S.confirm = null; }}">${away ? '' : raw('<i></i><i></i><i></i>')}</button>`;
  const go = can('run') ? html`<button class="btn primary sm les-go" data-onclick="${() => begin(l)}">${away ? '' : icon('play')} <span class="les-w">${t('Start')}</span></button>` : '';
  if (away && !largeLetters()) return html`<article class="lesson card les far" data-key="${keyOf(l)}"><a class="banner" href="${open}" tabindex="-1" aria-hidden="true" style="${bareArt(l.theme)}"></a><a class="les-name" href="${open}"><h3 dir="auto">${name}</h3></a><p class="meta"><span class="les-line">${day}</span></p><div class="acts">${go}${dots}</div></article>`;
  const tr = mk ? transNeeds(l) : [];
  return html`<article class="lesson card les ${tr.length ? 'say' : ''}${away ? ' far' : ''}" data-key="${keyOf(l)}">
    ${away ? html`<a class="banner" href="${open}" tabindex="-1" aria-hidden="true" style="${bareArt(l.theme)}"></a>` : html`<a class="banner ${art ? '' : 'true'}" href="${open}" tabindex="-1" aria-hidden="true" style="${themeArt(l.theme)}">${art ? '' : themeShot(l.theme, ' ')}</a>`}
    <a class="les-name" href="${open}"><h3 dir="auto">${name}</h3></a>
    <p class="meta"><span class="les-line"><span>${day}</span><span class="les-wide">${partsLine(arr(l.blocks).length)}</span><span class="les-wide"><span dir="auto">${th.name}</span></span></span>${who ? html`<span class="les-who" dir="auto">${who}</span>` : ''}${tr.length ? html`<button type="button" class="les-say" title="${t('Translate this lesson for the screens')}" data-onclick="${() => openTrans(l)}"><span>${l.said && tr.some(c => l.said[c] && l.said[c] !== '-') ? t('Translate again') : t('Needs translating')}</span></button>` : ''}</p>
    <div class="acts">
      ${go}
      ${mk ? html`<a class="btn sm les-wide" href="#/lead/rehearse/${end}"><span class="les-w">${t('Rehearse')}</span></a>
      <a class="btn sm les-wide" href="#/lead/edit/${end}">${away ? '' : icon('pen')} <span class="les-w">${t('Edit')}</span></a>` : ''}
      ${dots}
    </div>
  </article>`;
}
function moreSheet(l) {
  const shut = () => { S.more = null; S.confirm = null; }, name = nameOf(l), key = keyOf(l), end = l.id + tail(l), theirs = !!byOf(l), mk = can('lessons');
  const maker = S.names.get(byOf(l));
  const ask = !theirs ? html`<div class="confirm">${t('Delete this lesson for good?')}${loseLine(l)}
        <span class="two"><button class="btn sm" data-onclick="${() => { S.confirm = null; }}">${t('Keep')}</button>
        <button class="btn sm danger" data-onclick="${() => dropLesson(l)}">${t('Delete')}</button></span></div>`
    : html`<div class="confirm">${maker ? t('Stop working on this lesson? It stays with {name}, and it leaves your dashboard.', { name: maker }) : t('Stop working on this lesson? It stays with a teacher, and it leaves your dashboard.')}
        <span class="two"><button class="btn sm" data-onclick="${() => { S.confirm = null; }}">${t('Keep it')}</button>
        <button class="btn sm danger" data-onclick="${() => leaveShared(l)}">${t('Step out')}</button></span></div>`;
  return html`<div class="modal mid" data-key="more" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet les-sheet" role="dialog" aria-label="${name}">${closeX(shut)}
    <h2 dir="auto">${name}</h2>
    <p class="meta">${partsLine(arr(l.blocks).length)} · ${t('Theme: {name}', { name: themeOf(l.theme).name })}</p>
    ${S.confirm === key ? ask
      : html`<div class="les-more">
        ${mk ? html`<a class="btn" href="#/lead/edit/${end}">${icon('pen')} ${t('Edit')}</a>
        <a class="btn" href="#/lead/rehearse/${end}">${icon('eye')} ${t('Rehearse')}</a>
        <button class="btn" data-onclick="${() => { shut(); return newest().then(() => copyLesson(lessonOf(key) || l, String(l.title || 'Untitled lesson'))).catch(failed); }}">${icon('copy')} ${t('Make a copy')}</button>` : ''}
        ${theirs || !mk ? '' : html`<button class="btn" data-onclick="${() => openSend(l)}">${icon('users')} ${t('Send a copy')}</button>
        <button class="btn" data-onclick="${() => openTogether(l)}">${icon('link')} ${t('Work together')}</button>`}
        <a class="btn" href="#/lead/print/${end}">${icon('book')} ${t('Print')}</a>
        <button class="btn" data-onclick="${() => Promise.all([import('./view-print.js'), newest()]).then(([m]) => m.saveLessonFile(lessonOf(key) || l)).catch(() => say(t('That lesson could not be saved as a file.')))}">${icon('download')} ${t('Save as a file')}</button>
        ${theirs ? html`<button class="btn" data-onclick="${() => { S.confirm = key; }}">${icon('x')} ${t('Step out')}</button>`
          : mk ? html`<button class="btn" data-onclick="${() => { S.confirm = key; }}">${icon('trash')} ${t('Delete')}</button>` : ''}
        ${mk && S.smod && sumFor(l) ? html`<button class="btn les-langs" data-onclick="${() => openTrans(l)}">${icon('chat')} ${t('Translate this lesson')}</button>` : ''}</div>
      ${mk ? html`<label class="les-day"><span>${t('Date presented')}</span><input type="date" value="${l.heldAt ? dayBox(l.heldAt) : ''}" max="${dayBox(db.now())}" data-onchange="${e => setHeld(l, e.target.value)}">${l.heldAt ? html`<button class="btn sm ghost" data-onclick="${() => setHeld(l, '')}">${t('Clear the date')}</button>` : ''}</label>` : ''}`}
  </div></div>`;
}

// "Translate this lesson" (PLAN.md C4; say-sheet.js and lesson-say.js, loaded only when a screen language is on): the lesson's own
// words for the phones in the screen languages. The tag on a card comes from the lesson alone (its said stamps against sumOf), no read.
const sums = new WeakMap();
const sumFor = l => { if (!S.smod) return ''; if (!sums.has(l)) sums.set(l, S.smod.sumOf(l)); return sums.get(l); };
const transNeeds = l => (S.smod && can('lessons') ? S.smod.needs(l, S.sayLangs, sumFor(l)) : []);
function openTrans(l, fresh) {
  const mine = S, key = keyOf(l);
  S.more = null; S.confirm = null;
  Promise.all([import('./say-sheet.js'), newest()]).then(([m]) => { if (mine.left) return; l = lessonOf(key) || l; mine.tmod = m; mine.trans = { key, l, o: m.openSay(l, byOf(l), mine.sayLangs, fresh) }; invalidate(); },
    err => { console.warn(err); say(t('That could not be opened. Check the connection and try again.')); });
}
const transPart = () => {
  const x = S.trans, l = lessonOf(x.key) || x.l;
  return S.tmod.saySheet(x.o, l, { onClose: () => { S.trans = null; }, done: msg => { S.trans = null; say(msg); },
    open: x.o.fresh ? () => { S.trans = null; location.hash = '#/lead/edit/' + l.id + tail(l); } : null });
};

// What a new lesson starts from: an empty page, or text from somewhere else.
const makeSheet = () => html`<div class="modal mid" data-key="make" data-onclick="${e => { if (e.target.classList.contains('modal')) S.make = false; }}"><div class="sheet les-sheet" role="dialog" aria-label="${t('New lesson')}">${closeX(() => { S.make = false; })}
    <h2>${t('New lesson')}</h2>
    <div class="les-make">
      <button class="add-tile" data-onclick="${() => { S.make = false; return create(blank()).catch(failed); }}"><span class="bl-ic">${icon('plus')}</span><span><b>${t('Start with an empty lesson')}</b><small>${t('Add slides, questions and games one by one')}</small></span></button>
      <button class="add-tile" data-onclick="${() => { S.make = false; S.paste = { text: '' }; }}"><span class="bl-ic">${icon('copy')}</span><span><b>${t('Paste a finished lesson')}</b><small>${t('From an AI chat or your own notes')}</small></span></button></div>
  </div></div>`;
const door = (href, ic, title, note, n) => html`<a class="dash-door card" href="${href}"><span class="dd-ic">${ic}</span><span><b>${title}</b><small>${note}</small></span>${n ? html`<i class="badge" aria-label="${tn(n, '{n} waiting', '{n} waiting')}">${n > 99 ? '99+' : n}</i>` : ''}</a>`;

export function view() {
  // your own lessons and those other teachers let you change, in one list
  const all = S.lessons ? Object.values(S.lessons).filter(l => l && l.id).concat(theirList()) : null, more = lessonOf(S.more);
  if (all && !S.moving && S.turn) backToLeaf(S);
  const groups = db.auth.owner() ? othersOf() : [], others = groups.length ? othersPart(groups) : '';     // the organizer only
  return html`<div class="lead dash ${fit()}">
    <header class="lead-head">${homeLink()}<h1>${t('Teacher dashboard')}</h1>
      <a class="btn sm dash-i" href="#/guide" title="${t('Help')}" aria-label="${t('Help')}">${icon('book')} <span>${t('Help')}</span></a>
      <a class="btn sm dash-i" href="#/class" title="${t('Your own garden, on the page students see')}" aria-label="${t('My garden')}">${star()} <span>${t('My garden')}</span></a></header>
    ${db.mode === 'local' ? html`<p class="notice"><b>${t('Not online yet.')}</b> ${t('Lessons are saved in this browser on this computer. You can build and rehearse lessons now; phones can join once the site is put online.')}</p>` : ''}
    ${S.resume ? running() : ''}${can('run') ? partners() : ''}
    ${nothing() ? html`<p class="notice" data-key="nothing">${t('Nothing is switched on for you yet. The organizer of this site chooses what each teacher can do.')}</p>` : ''}
    ${S.msg ? html`<p class="notice ok">${S.msg}</p>` : ''}
    <nav class="dash-doors" aria-label="${t('The class')}">
      ${canAny('week', 'asks', 'did') ? door('#/lead/class', icon('target'), t('Students’ work'), t('Goals, homework'), S.work) : ''}
      ${can('people') ? door('#/lead/people', icon('users'), t('People'), S.waiting ? tn(S.waiting, '{n} waiting to join', '{n} waiting to join') : t('Students, teachers'), S.waiting) : ''}
      ${can('did') ? door('#/lead/history', icon('trophy'), t('Results'), t('Past lessons')) : ''}
      ${door('#/lead/settings', GEAR, t('Settings'), t('Lessons, gardens'))}
    </nav>
    ${sentBox()}
    <section class="dash-lessons" aria-label="${t('Lessons')}">
      <div class="dash-h"><h2>${t('Lessons')}</h2>
        ${all && all.length > 6 ? seekBtn() : ''}
        ${can('lessons') ? html`<button class="btn primary" data-onclick="${() => { S.make = true; }}">${icon('plus')} ${t('New lesson')}</button>` : ''}</div>
      ${S.moveFailed && !S.moving ? html`<p class="notice">${t('Some of your lessons could not be brought over yet. Check the connection and open this page again.')}</p>` : ''}
      ${all === null || S.moving ? html`<div class="center"><div class="spinner"></div></div>` : all.length ? lessons(all, others)
        : html`${can('lessons') ? html`<div class="notice dash-empty"><p>${t('No lessons yet. Press “New lesson”, or look at two ready examples first.')}</p><button class="btn sm" data-onclick="${() => addSample().then(say).catch(failed)}">${icon('book')} ${t('Add the example lessons')}</button></div>`
        : html`<div class="notice dash-empty"><p>${t('No lessons yet.')}</p></div>`}${others ? leaves('oth', others, 'one') : ''}`}
    </section>
    ${!(low() && all && all.length) && backupDue() ? backupLine() : ''}
    <footer class="lead-foot"><a class="btn sm ghost" href="${designHref}">${icon('palette')} ${t('Customize')}</a>
      <button class="btn sm ghost" data-onclick="${() => { stayHome(); location.hash = '#/'; }}">${icon('play')} ${t('Join a lesson as a team')}</button></footer>
    ${undoBar()}
    ${S.make && can('lessons') ? makeSheet() : ''}
    ${more && !S.start ? moreSheet(more) : ''}
    ${S.send && can('lessons') ? sendSheet(S.send) : ''}
    ${S.together && can('lessons') ? togetherSheet(S.together) : ''}
    ${S.trans && S.tmod && can('lessons') ? transPart() : ''}
    ${S.start && can('run') && lessonOf(S.start.key) ? startSheet() : ''}
    ${S.paste ? pasteSheet(S.paste, { heading: t('Paste a finished lesson'), addLabel: n => tn(n, 'Create the lesson ({n} part)', 'Create the lesson ({n} parts)'), onAdd: fromText, onClose: () => { S.paste = null; } }) : ''}
  </div>`;
}
const GEAR = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.11 5.16L10.38 2.54L13.62 2.54L13.89 5.16L15.5 5.82L17.54 4.16L19.84 6.46L18.18 8.5L18.84 10.11L21.46 10.38L21.46 13.62L18.84 13.89L18.18 15.5L19.84 17.54L17.54 19.84L15.5 18.18L13.89 18.84L13.62 21.46L10.38 21.46L10.11 18.84L8.5 18.18L6.46 19.84L4.16 17.54L5.82 15.5L5.16 13.89L2.54 13.62L2.54 10.38L5.16 10.11L5.82 8.5L4.16 6.46L6.46 4.16L8.5 5.82z"/><circle cx="12" cy="12" r="3.1"/></svg>');
