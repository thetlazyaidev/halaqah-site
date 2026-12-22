// People (#/lead/people): who has made an account, and what each one may do.
//   Everyone          Waiting to join: an account that a teacher has not let into the class yet
//                     Teachers and students: let in (they see the class's notices and homework on their own page), or a teacher
//                     (results and students, each with their own lessons), each person once
//                     Declined: hidden from "Waiting"; can still be let in later
//   Roles             the owner only: what each teacher may do, seven ticks each (roles.js, PLAN.md B3); a teacher's card is
//                     folded to the name until the name is pressed
//   Sign-in           the owner only: the Google switch
// What can be done with one person is on a sheet behind the three dots of their row: Rename, and for the
// owner Make a teacher, Remove as a teacher and Delete for good.
// Where it is kept: people/ID (name and email, written by the account itself), leaders/ID, grants/ID,
// classroom/students/ID, classroom/away/ID, settings/google. Loaded only when opened.
// words: lead
import { html, invalidate, invalidateSoon } from './ui.js';
import { fit, scrolls, withCount } from './pages.js';
import { db, scope, seen } from './db.js';
import { wearMine } from './wear.js';
import { icon, star, closeX } from './icons.js';
import { wayBack } from './logo.js';
import * as Roles from './roles.js';
import { t } from './i18n.js';

let tab = 'all';     // where the page fits the screen: all (Everyone), roles or signin
let S, sc;
const tidy = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
const map = v => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

export function enter() {
  wearMine();
  S = { people: undefined, leaders: {}, students: {}, away: {}, google: false, folded: true, roleOpen: {}, err: '', busy: false, more: null };
  const mine = S;
  sc = scope();
  // Coming back: the list as it was a moment ago, when all of it is known (db.js seen), until the newest is there.
  const was = ['people', 'leaders', 'classroom/students', 'classroom/away'].map(p => seen(p));
  if (was.every(v => v !== undefined)) [S.people, S.leaders, S.students, S.away] = was.map(map);
  sc.watch('people', 'people', v => { S.people = map(v); invalidateSoon(); }, true);
  sc.watch('leaders', 'leaders', v => { S.leaders = map(v); invalidateSoon(); }, true);
  sc.watch('students', 'classroom/students', v => { S.students = map(v); invalidateSoon(); }, true);
  sc.watch('away', 'classroom/away', v => { S.away = map(v); invalidateSoon(); }, true);
  sc.watch('google', 'settings/google', v => { S.google = v === true; invalidateSoon(); });
  // The owner's Roles tab (PLAN.md B3): every teacher's ticks, shown once the ticks are in force (roles.js switchOn: the first time it gives
  // every teacher there is everything, so the tab never shows a teacher with nothing who had everything a moment ago).
  if (db.auth.owner()) {
    S.rolesOn = undefined;
    Roles.switchOn().then(ok => { if (S !== mine) return; mine.rolesOn = ok; if (ok) sc.watch('grants', 'grants', v => { mine.grants = map(v); invalidate(); }); invalidate(); });
  }
}
export function leave() { sc.clear(); }

// How many accounts are waiting to be let in (for the button on "Your lessons").
export async function countWaiting() {
  const [people, leaders, students, away] = (await Promise.all(['people', 'leaders', 'classroom/students', 'classroom/away'].map(p => db.get(p).catch(() => null)))).map(map);
  return Object.keys(people).filter(id => !leaders[id] && !students[id] && !away[id]).length;
}

// ---------- what the buttons do ----------

async function act(fn) {
  const mine = S;
  mine.err = ''; mine.busy = true; invalidate();
  try { await fn(); }
  catch (err) { console.warn(err); mine.err = t('That did not work. Check the internet connection and try again.'); }
  mine.busy = false; invalidate();
}

const nameOf = id => tidy((S.people[id] && S.people[id].name) || (S.students[id] && S.students[id].name)) ||(id === db.uid() && db.auth.owner() ? t('Organizer') : t('No name'));

const recordName = id => tidy(S.people[id] && S.people[id].name) || 'Student';
async function admit(id, name) {
  await db.set('classroom/students/' + id, { name, at: db.now() });
  await db.remove('classroom/away/' + id);
}
const letIn = id => act(() => admit(id, recordName(id)));
const decline = id => act(() => db.set('classroom/away/' + id, true));

// ---------- the three dots: what can be done with one person ----------
// S.more: the person whose sheet is open { id, step: '' (the menu) or the action being asked about, name: what is typed, was }.

// Only the owner, on any account but their own.
const deletable = id => db.auth.owner() && !!id && id !== db.uid() && !!db.auth.ownerId() && id !== db.auth.ownerId();
// What this visitor may really do with this person, as database.rules.json has it: the owner renames everyone; a teacher with the People
// tick renames the students of the class and themself, never another teacher or the organizer; the rest is the owner's.
function actsOf(id) {
  const owner = db.auth.owner(), me = id === db.uid(), teacher = S.leaders[id] === true, inClass = !!S.students[id], list = [];
  if (me || (owner && (S.people[id] || inClass)) || (inClass && !teacher)) list.push('rename');
  if (owner && !me && !teacher) list.push('teach');
  if (owner && !me && teacher && id !== db.auth.ownerId()) list.push('unteach');
  if (deletable(id)) list.push('delete');
  return list;
}

// An action of the sheet: it closes the sheet once it has worked; a problem is said in the sheet, which stays open.
const actMore = fn => { const mine = S; return act(async () => { await fn(); if (!mine.err) mine.more = null; }); };
// A new teacher starts with the first ticks (roles.js); removing one takes their ticks too.
const makeTeacher = id => actMore(() => Roles.makeTeacher(id));
// Whoever is no longer a teacher is a student of the class again, never someone waiting to be let in.
const removeTeacher = id => actMore(async () => {
  const name = recordName(id);      // (before the first wait: the page may be opened again meanwhile)
  await Roles.removeTeacher(id);
  if (!(await db.get('classroom/students/' + id))) await admit(id, name);
});
const deleteForGood = id => (!deletable(id) ? undefined : actMore(async () => { const m = await import('./classroom.js'); await m.deleteAccount(id); }));
function saveName(m) {
  const id = m.id, name = tidy(m.name);
  if (!name) { S.err = t('Type a name.'); return; }
  return actMore(async () => {
    // Only someone who is in the class has a record there: writing one would add them to the class.
    if (S.students[id]) await db.update('classroom/students/' + id, { name });
    if (id === db.uid()) { const problem = await db.auth.setName(name); if (problem) S.err = problem; }   // your own name: the account keeps it
    else if (S.people[id]) await db.update('people/' + id, { name });
  });
}

const dots = id => (actsOf(id).length ? html`<button class="btn sm ghost pp-dots" type="button" title="${t('More')}" aria-label="${t('More for {name}', { name: nameOf(id) })}" aria-haspopup="dialog" data-onclick="${() => { S.more = { id, step: '', name: '' }; S.err = ''; }}"><i></i><i></i><i></i></button>` : '');

function moreSheet() {
  const m = S.more;
  if (!m) return '';
  const id = m.id;
  // While an action runs the sheet stays as it was: halfway through, the person may already be gone from one of the lists.
  if (!S.busy || !m.was) m.was = { name: nameOf(id), tag: tagOf(id), mail: S.people[id] && S.people[id].email, teacher: S.leaders[id] === true, acts: actsOf(id) };
  const { name, tag, mail, teacher, acts } = m.was, step = acts.includes(m.step) ? m.step : '', off = S.busy ? 'disabled' : '';
  if (!acts.length) { S.more = null; return ''; }
  const shut = () => { if (!S.busy) { S.more = null; S.err = ''; } };
  const go = to => () => { m.step = to; S.err = ''; if (to === 'rename') m.name = name === t('Organizer') || name === t('No name') ? '' : name; };
  const row = (to, ic, words, cls) => (acts.includes(to) ? html`<button class="btn ${cls || ''}" type="button" data-key="${to}" ${off} data-onclick="${go(to)}">${icon(ic)} <span>${words}</span></button>` : '');
  const wrong = S.err ? html`<p class="notice" role="alert">${S.err}</p>` : '';
  // A question, answered with two buttons.
  const ask = (question, yes, run, no, cls) => html`<div class="pp-ask ${cls}" data-key="ask-${step}">${question}</div>${wrong}
    <div class="sheet-btns" data-key="btns-${step}"><button class="btn" type="button" ${off} data-onclick="${go('')}">${no}</button><button class="btn ${cls || 'primary'}" type="button" ${off} data-onclick="${run}">${yes}</button></div>`;
  return html`<div class="modal mid" data-key="pp-more" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet les-sheet pp-sheet" role="dialog" aria-label="${name}">${closeX(shut)}
    <div class="pp-head"><h2><span dir="auto">${name}</span>${tag ? html`<i class="pp-tag">${tag}</i>` : ''}</h2>${mail ? html`<p class="pp-mail" dir="auto">${mail}</p>` : ''}</div>
    ${step === 'rename' ? html`<form class="pp-name" data-key="rename" data-onsubmit="${() => saveName(m)}">
        <label><span class="fld-l">${t('Name')}</span><input type="text" dir="auto" maxlength="24" value="${m.name}" data-autofocus data-oninput="${e => { m.name = e.target.value; S.err = ''; }}"></label>${wrong}
        <div class="sheet-btns"><button class="btn" type="button" ${off} data-onclick="${go('')}">${t('Cancel')}</button><button class="btn primary" type="submit" ${off}>${t('Save')}</button></div></form>`
    : step === 'teach' ? ask(html`<p>${t('Make {name} a teacher? A teacher can make their own lessons, and see the results and the students. You choose what they can do on the Roles tab. Anyone can type any name here, so only do this while they show you this account on their own phone.', { name })}</p>`, t('Make a teacher'), () => makeTeacher(id), t('Cancel'), '')
    : step === 'unteach' ? ask(html`<p>${t('Remove {name} as a teacher? They become a student again: their account stays, but they can no longer open lessons, results or students.', { name })}</p>`, t('Remove'), () => removeTeacher(id), t('Keep'), 'danger')
    : step === 'delete' ? ask(html`<p>${teacher ? t('Delete {name}’s account for good? Everything of this account is removed: their garden, their work and answers, their questions, their own lessons and pictures, and which halaqahs they came to. They are no longer a teacher, and the lessons they made as a teacher are deleted too. This cannot be undone, and this account can never join again.', { name })
          : t('Delete {name}’s account for good? Everything of this account is removed: their garden, their work and answers, their questions, their own lessons and pictures, and which halaqahs they came to. This cannot be undone, and this account can never join again.', { name })}</p>
        <p class="pp-small">${t('Their sign-in itself (their email and password) is removed by this site the next time they sign in. The same email can then make a new account, which waits for you to let it in.')}</p>`, S.busy ? t('Deleting…') : t('Delete for good'), () => deleteForGood(id), t('Keep'), 'danger')
    : html`<div class="les-more les-to pp-menu" data-key="menu">
        ${row('rename', 'pen', t('Rename'))}
        ${row('teach', 'plus', t('Make a teacher'))}
        ${row('unteach', 'x', t('Remove as a teacher'))}
        ${row('delete', 'trash', t('Delete for good'), 'danger')}
        ${acts.includes('delete') ? html`<p class="pp-small">${t('Removes this account and everything of it from this site.')}</p>` : ''}</div>${wrong}`}
  </div></div>`;
}

const addMyself = () => act(async () => {
  await db.set('classroom/students/' + db.uid(), { name: tidy(db.auth.name()) || 'Teacher', at: db.now() });
  await db.remove('classroom/away/' + db.uid());
});

const setGoogle = on => act(() => (on ? db.set('settings/google', true) : db.remove('settings/google')));

// ---------- the page ----------

const who = (id, tag) => html`<div class="pp-who"><b dir="auto">${nameOf(id)}${tag ? html`<i class="pp-tag">${tag}</i>` : ''}</b>${S.people[id] && S.people[id].email ? html`<small dir="auto">${S.people[id].email}</small>` : ''}</div>`;
// The tag beside a name: the organizer's own row says so, as does the organizer's row for anyone else. A student has none.
const tagOf = id => {
  const org = db.auth.ownerId();
  if (id === db.uid()) return db.auth.owner() ? t('you · Organizer') : t('you');
  if (org && id === org) return t('Organizer');
  return S.leaders[id] === true ? t('teacher') : '';
};

function waitingRow(id) {
  return html`<div class="pp-row" data-key="${id}">${who(id)}
    <div class="pp-acts">
      <button class="btn sm primary" ${S.busy ? 'disabled' : ''} data-onclick="${() => letIn(id)}">${icon('check')} ${t('Let in')}</button>
      <button class="btn sm" ${S.busy ? 'disabled' : ''} data-onclick="${() => decline(id)}">${t('Decline')}</button>
      ${dots(id)}
    </div>
  </div>`;
}

// ---------- Roles (the owner only): what each teacher may do, a card each, seven ticks saved at once ----------
// A card is folded to the teacher's name until the name is pressed, so that several teachers fit without scrolling.
// A teacher who is the only one starts open. S.roleOpen: what was pressed, by teacher; it wins over that start until the page is left.
const setTick = (id, k, on) => act(() => Roles.setTick(id, k, on));
const roleCard = (id, only) => {
  const g = (S.grants && S.grants[id]) || {}, open = S.roleOpen[id] === undefined ? only : S.roleOpen[id];
  return html`<section class="card pp-card pp-role ${open ? 'open' : ''}" data-key="role-${id}" aria-label="${nameOf(id)}">
    <h2><button type="button" class="pp-fold" aria-expanded="${String(open)}" data-onclick="${() => { S.roleOpen[id] = !open; }}">${icon(open ? 'down' : 'next')} <span dir="auto">${nameOf(id)}</span></button></h2>
    ${!open ? '' : Roles.roles().map(([k, label, line]) => html`<label class="check"><input type="checkbox" ${g[k] === true ? 'checked' : ''} ${S.busy ? 'disabled' : ''} data-onchange="${e => setTick(id, k, e.target.checked)}"><span><b>${label}</b><small>${line}</small></span></label>`)}
  </section>`;
};
function rolesPart(teachers) {
  const others = teachers.filter(id => id !== db.uid() && id !== db.auth.ownerId());
  if (S.rolesOn === false) return html`<p class="notice">${t('This could not be set up. Check the internet connection and open this page again.')}</p>`;
  if (S.rolesOn !== true || S.grants === undefined) return html`<div class="center"><div class="spinner"></div></div>`;
  return html`<p class="muted pp-say">${t('Choose what each teacher can do. A change shows on their phone at once.')} ${t('If you switch off “Run a halaqah” while a teacher is running one, they can still finish it.')} ${t('Only the organizer of this site can remove a halaqah from Results.')}</p>
    ${others.length ? others.map(id => roleCard(id, others.length === 1)) : html`<section class="card pp-card"><h2>${t('Roles')}</h2><p class="muted">${t('There is no other teacher yet.')}</p>
      <p class="muted pp-note">${t('To add a teacher, press the three dots next to their name and choose “Make a teacher”. Someone new creates an account first.')}</p></section>`}`;
}

// Someone in the class, or a teacher: the name, and the three dots.
const personRow = id => html`<div class="pp-row pp-one" data-key="${id}">${who(id, tagOf(id))}${dots(id)}</div>`;

const awayRow = id => html`<div class="pp-row" data-key="${id}">${who(id)}
  <div class="pp-acts"><button class="btn sm" ${S.busy ? 'disabled' : ''} data-onclick="${() => letIn(id)}">${icon('check')} ${t('Let in')}</button>${dots(id)}</div></div>`;

export function view() {
  const head = html`<header class="lead-head">${wayBack('#/lead', t('Teacher dashboard'))}<h1>${t('People')}</h1></header>`;
  if (S.people === undefined) return html`<div class="lead pp ${fit()}">${head}<div class="center"><div class="spinner"></div></div></div>`;
  const owner = db.auth.owner(), me = db.uid();
  const byName = (a, b) => nameOf(a).localeCompare(nameOf(b));
  const waiting = Object.keys(S.people).filter(id => !S.leaders[id] && !S.students[id] && !S.away[id]).sort((a, b) => (+S.people[b].at || 0) - (+S.people[a].at || 0));
  const teachers = Object.keys(S.leaders).filter(id => S.leaders[id] === true).sort(byName);
  // You first, then the organizer, the other teachers and the students, each by name; whoever is both is here once.
  const rank = id => (id === me ? 0 : id === db.auth.ownerId() ? 1 : S.leaders[id] === true ? 2 : 3);
  const everyone = [...new Set([...teachers, ...Object.keys(S.students)])].sort((a, b) => rank(a) - rank(b) || byName(a, b));
  const away = Object.keys(S.away).filter(id => S.people[id] && !S.students[id] && !S.leaders[id]).sort(byName);
  const at = fit() && owner ? tab : 'all', on = k => !fit() || !owner || at === k;
  const sheet = moreSheet(), err = S.err && !sheet ? html`<p class="notice">${S.err}</p>` : '';      // (with a sheet open, a problem is said in the sheet)
  return html`<div class="lead pp ${fit()}">
    ${head}
    ${fit() ? html`<div class="pp-err">${err}</div>` : ''}
    ${fit() && owner ? html`<nav class="seg stg-tabs" data-key="tabs" aria-label="${t('Parts of this page')}">${[['all', t('Everyone')], ['roles', t('Roles')], ['signin', t('Sign-in')]].map(([k, w]) => html`<button type="button" class="${at === k ? 'on' : ''}" aria-pressed="${at === k}" data-onclick="${() => { tab = k; }}">${withCount(w, k === 'all' ? waiting.length : 0)}</button>`)}</nav>` : ''}
    ${scrolls('people-' + at, html`${!on('all') ? '' : html`<p class="muted pp-say">${t('Anyone can make an account here. Only the people you let in see the class’s goals, homework and notices.')}</p>
    ${fit() ? '' : err}
    <section class="card pp-card">
      <h2>${t('Waiting to join')}${waiting.length ? html`<i class="badge">${waiting.length}</i>` : ''}</h2>
      ${waiting.length ? waiting.map(waitingRow) : html`<p class="muted">${t('Nobody is waiting. When someone creates an account, they appear here until you let them in.')}</p>`}
    </section>
    <section class="card pp-card">
      <h2>${t('Teachers and students')}</h2>
      ${everyone.map(personRow)}
      ${Object.keys(S.students).length ? '' : html`<p class="muted">${t('No students yet.')}</p>`}
      <p class="muted pp-note">${owner ? t('To add a teacher, press the three dots next to their name and choose “Make a teacher”. Someone new creates an account first.') : t('Only the organizer of this site adds or removes teachers.')}</p>
      ${S.students[me] ? '' : html`<div class="pp-foot"><button class="btn sm" ${S.busy ? 'disabled' : ''} data-onclick="${addMyself}">${icon('plus')} ${t('Add myself as a student')}</button><small>${t('You then get a garden of your own, and see the page as a student does.')}</small></div>`}
    </section>`}
    ${owner && on('roles') ? html`${fit() ? '' : html`<h2 class="pp-say">${t('Roles')}</h2>`}${rolesPart(teachers)}` : ''}
    ${on('all') && away.length ? html`<section class="card pp-card">
      <h2><button class="pp-fold" aria-expanded="${String(!S.folded)}" data-onclick="${() => { S.folded = !S.folded; }}">${icon(S.folded ? 'next' : 'down')} ${t('Declined ({n})', { n: away.length })}</button></h2>
      ${S.folded ? '' : away.map(awayRow)}
    </section>` : ''}
    ${owner && on('signin') ? html`<section class="card pp-card">
      <h2>${t('Sign-in options')}</h2>
      <label class="check"><input type="checkbox" ${S.google ? 'checked' : ''} ${S.busy ? 'disabled' : ''} data-onchange="${e => setGoogle(e.target.checked)}"><span><b>${t('Show “Continue with Google” on the sign-in page')}</b>
        <small>${t('First switch Google on in the Firebase console: Authentication, Sign-in method, Google.')}</small>
        <small>${t('This site’s address must also be on the list under Authentication, Settings, Authorized domains.')}</small></span></label>
    </section>` : ''}`)}
    ${sheet}
  </div>`;
}
