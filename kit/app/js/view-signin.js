// Sign in, create an account, or ask for a new password (#/signin). The same page stands in
// front of the teachers' pages and the student's page until the right person is signed in.
// Joining a halaqah, the big screen and the guide never need it.
// words: class
// (what the sign-in answers, in English from db-firebase.js and db-local.js, is shown through authSay())
import { html, raw, invalidate } from './ui.js';
import { t } from './i18n.js';
import { authSay } from './class-words.js';
import { db } from './db.js';
import { applyTheme, rosette } from './themes.js';
import { homeLink } from './logo.js';
import { stayHome } from './view-home.js';

const fresh = () => ({ mode: 'in', name: '', email: '', pw: '', pw2: '', err: '', note: '', busy: false });
let S = fresh();
let why = '';        // '' the sign-in page itself, 'lead' in front of a teachers' page, 'class' in front of the student's page
let google = false;  // the owner has switched on "Continue with Google"

function open(forWhat) {
  why = forWhat; S = fresh();
  if (Leave) Leave.dropLeave();
  applyTheme('andalus');
  // (its button is there once Google's window is ready to open: a phone blocks a window that opens some time after the tap)
  db.get('settings/google').then(async v => { if (v === true && !google && db.auth.warm) await db.auth.warm(); google = v === true; invalidate(); }, () => {});
}
export const enter = () => open('');
// main.js calls this instead of opening a page that this visitor may not see yet.
export const gate = forWhat => open(forWhat);

// Where someone lands after signing in, when they did not ask for a particular page.
export const homeOf = () => (db.auth.leader() ? '#/lead' : '#/class');

// Runs one sign-in action. When it works, main.js hears of it from db.auth and shows the next page.
async function run(fn) {
  const mine = S;
  mine.busy = true; mine.err = ''; mine.note = ''; invalidate();
  const err = await fn();
  mine.busy = false;
  if (err) mine.err = err; else { mine.pw = ''; mine.pw2 = ''; } // after a slip, what was typed stays, to be put right
  invalidate();
  return !err;
}

async function submit() {
  const email = S.email.trim(), name = S.name.replace(/\s+/g, ' ').trim();
  if (S.mode === 'new' && !name) { S.err = t('Type your first name or a nickname.'); return; }
  if (!email) { S.err = t('Type your email address.'); return; }
  if (S.mode === 'reset') {
    const mine = S;
    if (await run(() => db.auth.reset(email))) { mine.note = t('If that email has an account here, a link to choose a new password is on its way.'); mine.mode = 'in'; }
    return;
  }
  if (S.mode === 'new') {
    if (S.pw.length < 8) { S.err = t('Choose a password of at least 8 characters.'); return; }
    if (S.pw !== S.pw2) { S.err = t('The two passwords are not the same.'); return; }
    await run(() => db.auth.create(email, S.pw, name));
    return;
  }
  if (!S.pw) { S.err = t('Type your password.'); return; }
  await run(() => db.auth.signIn(email, S.pw));
}

const to = mode => { S.mode = mode; S.err = ''; S.note = ''; };
const signOut = () => run(() => db.auth.signOut());

const field = (label, key, type, auto, max) => html`<label class="fld"><span class="fld-l">${label}</span>
  <input type="${type}" autocomplete="${auto}" ${max ? raw(`maxlength="${max}"`) : ''} value="${S[key]}" data-oninput="${e => { S[key] = e.target.value; S.err = ''; }}"></label>`;

// Google's own four-coloured "G", as other sites show it beside "Continue with Google" (on the start side of the words).
const G_MARK = raw('<svg class="acc-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>');

const shell = body => html`<div class="home acc-page"><div class="acc-corner">${homeLink()}</div><div class="home-card card signin">
  <div class="home-mark">${raw(rosette())}</div>${body}</div></div>`;

// An account deleted for good (PLAN.md A2) that is still signed in: the owner deleted it, or deleting the sign-in itself
// did not finish. It sees only this, wherever it goes. "Remove my sign-in too" runs the clean-up again (it finds nothing
// left, or finishes what was cut off) and deletes the sign-in (account-delete.js, fetched only when pressed).
// Before that, the site has tried to remove the sign-in by itself (main.js dropGone): when that worked, `farewell` says so once.
let Leave = null;
const removeSignIn = () => import('./account-delete.js').then(m => { Leave = m; m.askLeave(true); }, err => console.warn(err));
const removed = () => html`${shell(html`
    <h1>${t('This account was removed')}</h1>
    <p class="muted">${t('This account was removed from this site, so it cannot join the class again.')}</p>
    ${S.err ? html`<p class="err">${authSay(S.err)}</p>` : ''}
    <button class="btn big" ${S.busy ? 'disabled' : ''} data-onclick="${signOut}">${t('Sign out')}</button>
    <button class="btn big ghost" ${S.busy ? 'disabled' : ''} data-onclick="${removeSignIn}">${t('Remove my sign-in too')}</button>
    <div class="signin-links"><a class="link" href="#/" data-onclick="${stayHome}">${t('Back to the start')}</a></div>`)}${Leave ? Leave.leaveSheet() : ''}`;

// The sign-in of a deleted account is gone too, and this visitor is a guest again: said once, until they leave the page.
let bye = false;
export const farewell = on => { bye = on; if (on && Leave) Leave.endLeave(); };
const removedAll = () => shell(html`
    <h1>${t('This account was removed')}</h1>
    <p class="muted">${t('This account was removed from this site, and its sign-in (the email and password) with it.')}</p>
    <div class="signin-links"><a class="link" href="#/">${t('Back to the start')}</a></div>`);

// Someone is signed in, and this page is still showing.
function signedIn() {
  const a = db.auth, who = a.name() ? `${a.name()} (${a.email()})` : a.email();
  if (a.deleted && a.deleted()) return removed();
  // Signed in, yet the site still has no leader: the last step of setting up was cut short.
  if (!a.claimed()) return shell(html`
    <h1>${t('Almost there')}</h1>
    <p class="muted">${t('Your account was made, but the site could not finish making it the organizer of this site. Check the internet connection, then try again.')}</p>
    ${S.err ? html`<p class="err">${authSay(S.err)}</p>` : ''}
    <button class="btn primary big" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(() => a.retry())}">${t('Try again')}</button>
    <button class="btn big" ${S.busy ? 'disabled' : ''} data-onclick="${signOut}">${t('Sign out')}</button>
    <div class="signin-links"><a class="link" href="#/">${t('Back to the start')}</a></div>`);
  if (why !== 'lead') return html`<div class="center"><div class="spinner"></div></div>`; // on the way to the next page
  return shell(html`
    <h1>${t('This part is for teachers')}</h1>
    <p class="muted">${t('Lessons and the remote are for teachers.')} ${t('You are signed in as {who}.', { who })}</p>
    ${S.err ? html`<p class="err">${authSay(S.err)}</p>` : ''}
    <a class="btn primary big" href="#/class">${t('My garden')}</a>
    <div class="signin-links">
      <a class="link" href="#/" data-onclick="${stayHome}">${t('Back to the start')}</a>
      <button class="link" ${S.busy ? 'disabled' : ''} data-onclick="${signOut}">${t('Sign out')}</button>
      <button class="link" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(() => a.retry())}">${t('I am a teacher: check again')}</button>
    </div>`);
}

export function view() {
  const a = db.auth;
  if (a.signedIn()) return signedIn();
  if (bye) return removedAll();
  const first = !a.claimed(); // a site with no leader yet: the first account made becomes its leader
  const isNew = S.mode === 'new', reset = S.mode === 'reset';
  const withGoogle = google && !reset && !first;      // "Continue with Google" first, then "or", then the email fields (as other sites do)
  const pick = (mode, label) => html`<button type="button" class="${S.mode === mode ? 'on' : ''}" aria-pressed="${String(S.mode === mode)}" data-onclick="${() => to(mode)}">${label}</button>`;
  return shell(html`
    <h1>${isNew ? (first ? t('Create the organizer’s account') : t('Create an account')) : reset ? t('Choose a new password') : t('Sign in')}</h1>
    <p class="muted">${isNew ? (first ? t('The first account made on this site becomes its organizer, who can add teachers. Use an email you can open, in case you ever forget the password.') : t('Use an email you can open, in case you ever forget your password.'))
      : reset ? t('Type your email and we will send a link.')
      : why === 'lead' ? t('Lessons and the remote are for teachers.') : why === 'class' ? t('Sign in to open your garden.') : t('For students and teachers.')}</p>
    ${first || reset ? '' : html`<div class="seg acc-seg" role="group" aria-label="${t('Sign in or create an account')}">${pick('in', t('Sign in'))}${pick('new', t('Create an account'))}</div>`}
    ${withGoogle ? html`<button class="btn big acc-google" type="button" ${S.busy ? 'disabled' : ''} data-onclick="${() => run(() => a.google())}">${G_MARK}<span>${t('Continue with Google')}</span></button>
      <div class="acc-or"><span>${t('or')}</span></div>` : ''}
    <form data-key="${S.mode}" data-onsubmit="${submit}">
      ${isNew ? field(t('First name or nickname'), 'name', 'text', 'given-name', 24) : ''}
      ${field(t('Email'), 'email', 'email', 'username')}
      ${reset ? '' : field(isNew ? t('Password (8 or more)') : t('Password'), 'pw', 'password', isNew ? 'new-password' : 'current-password')}
      ${isNew ? field(t('Password again'), 'pw2', 'password', 'new-password') : ''}
      ${S.err ? html`<p class="err">${authSay(S.err)}</p>` : ''}
      ${S.note ? html`<p class="hint">${S.note}</p>` : ''}
      <button class="btn primary big" type="submit" ${S.busy ? 'disabled' : ''}>${isNew ? t('Create account') : reset ? t('Send the link') : t('Sign in')}</button>
    </form>
    ${!first && (isNew || withGoogle) ? html`<p class="acc-small">${t('Your teacher sees your name and email. Nobody else does.')}<br>${t('Younger than 13? Ask a parent before you sign up.')}</p>` : ''}
    <div class="signin-links">
      ${reset || (isNew && first) ? html`<button class="link" data-onclick="${() => to('in')}">${t('Back to sign-in')}</button>` : ''}
      ${S.mode === 'in' ? html`<button class="link" data-onclick="${() => to('reset')}">${t('Forgot your password?')}</button>` : ''}
      ${S.mode === 'in' && first ? html`<button class="link" data-onclick="${() => to('new')}">${t('First time here? Create the organizer’s account')}</button>` : ''}
      <a class="link" href="#/">${t('Back to the start')}</a>
    </div>`);
}
