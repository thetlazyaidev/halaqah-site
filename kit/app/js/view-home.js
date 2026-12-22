// The start page: type the code from the big screen to join, or sign in. Someone who is signed in never
// lands here by accident: they go straight to their own page, and come here only through "Join a lesson".
import { html, raw, invalidate, ahead } from './ui.js';
import { db } from './db.js';
import { applyTheme, rosette } from './themes.js';
import { icon, star } from './icons.js';
import { APP_NAME, APP_NAME_AR, APP_LINE } from './brand.js';
import { t } from './i18n.js';
import { sure } from './sure.js';
import { wayOut } from './logo.js';
import { langButton, langSheet, readOffers } from './lang-button.js';
import { lettersButton } from './pages.js';

let S, turn = 0; // turn: counts the questions about a code: one that was left, or typed over, is not listened to any more
// A signed-in student goes on to their garden, a teacher to the Teacher dashboard (HANDOFF.md 7.2 A and E, 27).
// "Join a lesson" calls stayHome() first, which lets the next visit stay. A lesson's code (#/play/CODE) is never turned aside.
let stay = false;
export const stayHome = () => { stay = true; };
const PHONE = () => import('./view-play.js');      // (a team's screen is fetched while the code is being typed)
const known = () => db.auth.signedIn() && db.auth.claimed();

export function leave() { turn++; }

export function enter() {
  S = { code: '', err: '', busy: false };
  const here = stay; stay = false;
  // which languages the teacher offers: the language button shows only when there is one, and a device that never chose opens in
  // its own language when it is offered (lang-button.js, i18n.js). Read before turning a signed-in person aside, so their device
  // keeps an up-to-date list too.
  readOffers();
  if (!here && known()) { location.replace(db.auth.leader() ? '#/lead' : '#/class'); return; }
  applyTheme('andalus');
  ahead(PHONE);
}

async function signOut() {
  S.busy = true; invalidate();
  await db.auth.signOut(); try { localStorage.removeItem('hl.garden.last'); localStorage.removeItem('hl.kind'); } catch { /* fine */ }
  S.busy = false;
}

const typed = () => S.code.trim().toUpperCase().replace(/[^A-Z]/g, '');

async function go(where) {
  const code = typed();
  if (code.length < 5) { S.err = t('Type the five-letter code from the big screen.'); return; }
  S.busy = true; S.err = ''; invalidate();
  // "No" is said only when the database has really answered so (sure.js; a code older than three days is closed: database.rules.json).
  const mine = ++turn, r = await sure(db, `sessions/${code}/meta`, () => mine === turn);
  if (mine !== turn) return;
  S.busy = false;
  if (r.is === 'lost') { S.err = t('Could not check that code. Check the internet connection and try again.'); return; }
  if (r.is !== 'there') { S.err = t('No halaqah is using that code right now.'); return; }
  location.hash = `#/${where}/${code}`;
}

export function view() {
  const a = db.auth, signedIn = a.signedIn(), teacher = signedIn && a.leader();
  const [home, back] = wayOut('#/lead', t('Teacher dashboard'));      // (a teacher who came from their garden goes back to it)
  return html`<div class="home">
    <div class="home-card card">
      <div class="home-mark">${raw(rosette())}</div>
      ${APP_NAME_AR ? html`<div class="home-ar" lang="ar" dir="rtl">${APP_NAME_AR}</div>` : ''}
      <h1>${APP_NAME}</h1>
      ${APP_LINE ? html`<p class="home-line" dir="auto">${APP_LINE}</p>` : ''}
      <div class="orn">${star()}</div>
      <p class="muted">${t('Enter the code on the big screen')}</p>
      <form data-onsubmit="${() => go('play')}">
        <input class="code-in" type="text" dir="ltr" name="code" aria-label="${t('Join code')}" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="5" placeholder="${t('CODE')}" value="${S.code}"
          data-oninput="${e => { S.code = e.target.value; S.err = ''; if (S.busy) { turn++; S.busy = false; } }}" data-autofocus>
        ${S.err ? html`<p class="err">${S.err}</p>` : ''}
        <button class="btn primary big" type="submit" ${S.busy ? 'disabled' : ''}>${t('Join')}</button>
      </form>
      <div class="home-me" data-key="${signedIn ? (teacher ? 'teacher' : 'student') : 'out'}">
        ${!signedIn ? html`<a class="btn big" href="#/signin">${t('Sign in')}</a><small>${t('Students and teachers')}</small>`
          : teacher ? html`<a class="btn big" href="${home}">${icon('back')} ${back}</a>`
          : html`<a class="btn big" href="#/class">${icon('back')} ${t('My garden')}</a>`}
      </div>
      ${lettersButton()}${langButton()}
    </div>
    <nav class="home-links">
      <button class="link" data-onclick="${() => go('tv')}">${t('Open as the big screen')}</button>
      ${signedIn && !known() ? html`<button class="link" ${S.busy ? 'disabled' : ''} data-onclick="${signOut}">${a.name() ? t('Sign out ({name})', { name: a.name() }) : t('Sign out')}</button>` : ''}
    </nav>
    ${langSheet()}
  </div>`;
}
