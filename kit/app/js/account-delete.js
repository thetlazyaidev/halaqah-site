// "Delete my account": every account but the owner's can delete itself,
// from the garden menu, the waiting and declined screens (view-portal.js), Settings (view-settings.js), and the
// "removed" screen (view-signin.js, where it is "Remove my sign-in too"). One sheet for all of them: a plain question,
// the password once more (Firebase deletes a sign-in only just after one), then db.auth.remove() runs the clean-up
// (classroom.js deleteAccount) as the account itself and deletes the sign-in. The owner never sees it: the site would
// be left without an owner.
// words: class
// (Settings, a teacher page, shows it too: main.js gives that page the class pack as well)
import { html, invalidate } from './ui.js';
import { db } from './db.js';
import { t } from './i18n.js';
import { closeX } from './icons.js';
import { authSay } from './class-words.js';

let A = null; // the open sheet: { pw, err, busy, again }

// Whether this visitor may delete their own account (until the owner's id is known, nobody is offered it).
export const canLeave = () => db.auth.signedIn() && !!db.auth.ownerId() && !db.auth.owner();
// again: the account was already deleted by the owner; only the sign-in is left to remove.
export const askLeave = again => { if (db.auth.warm && !db.auth.hasPassword()) db.auth.warm(); A = { pw: '', err: '', busy: false, again: !!again }; invalidate(); };
const shut = () => { if (A && !A.busy) A = null; };
export const dropLeave = shut;   // a page that is left closes the sheet (not while it is deleting)
export const endLeave = () => { A = null; };   // the sign-in went by itself (main.js dropGone): nothing is left to ask

async function go() {
  const mine = A;
  if (!mine || mine.busy) return;
  const pw = db.auth.hasPassword();
  if (pw && !mine.pw) { mine.err = t('Type your password.'); return; }
  mine.busy = true; mine.err = ''; invalidate();
  const err = await db.auth.remove(mine.pw, async uid => { const m = await import('./classroom.js'); await m.deleteAccount(uid); });
  mine.busy = false; mine.pw = '';
  if (err) { mine.err = err; invalidate(); return; }
  if (A === mine) A = null;
  location.hash = '#/';
  invalidate();
}

export function leaveSheet() {
  if (!A) return '';
  const pw = db.auth.hasPassword(), teacher = db.auth.leader();
  const say = A.again
    ? html`<p>${t('Your sign-in (the email and password you use here) is removed for good. This cannot be undone.')}</p>`
    : html`<p>${t('Everything of yours on this site goes for good: your garden, your homework and answers, your questions, your own lessons and pictures, and which halaqahs you came to.')}${teacher ? ' ' + t('You will no longer be a teacher here, and the lessons you made as a teacher are deleted too.') : ''}</p>
      <p>${t('This cannot be undone, and this account can never join the class again.')}</p>`;
  return html`<div class="modal mid" data-key="leave" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet acc-leave" role="dialog" aria-modal="true" aria-labelledby="acc-leave-h">${closeX(shut)}
    <h2 id="acc-leave-h">${A.again ? t('Remove my sign-in too?') : t('Delete my account?')}</h2>
    ${say}
    <form data-onsubmit="${go}">
      ${pw ? html`<label class="fld"><span class="fld-l">${t('Your password, once more')}</span>
        <input type="password" autocomplete="current-password" value="${A.pw}" ${A.busy ? 'disabled' : ''} data-autofocus data-oninput="${e => { A.pw = e.target.value; A.err = ''; }}"></label>`
        : html`<p class="muted">${t('Google asks you to sign in once more first.')}</p>`}
      ${A.err ? html`<p class="err" role="alert">${authSay(A.err)}</p>` : ''}
      <div class="sheet-btns">
        <button class="btn" type="button" ${A.busy ? 'disabled' : ''} data-onclick="${shut}">${A.again ? t('Cancel') : t('Keep my account')}</button>
        <button class="btn danger" type="submit" ${A.busy ? 'disabled' : ''}>${A.busy ? t('Deleting…') : A.again ? t('Remove my sign-in') : t('Delete my account')}</button>
      </div>
    </form>
  </div></div>`;
}
