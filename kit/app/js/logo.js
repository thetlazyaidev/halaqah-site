// The way home: a small rosette and the site's name, top left on every page except a team
// phone, the big screen and printed paper. Tapping it goes to your own main page: the Teacher dashboard for a
// teacher, the garden for a student, the start page for someone who is not signed in.
import { html, raw } from './ui.js';
import { db } from './db.js';
import { APP_NAME } from './brand.js';
import { icon, closeX } from './icons.js';
import { t } from './i18n.js';
import { tl } from './i18n-lead.js';

// An eight-point star (two squares) with a ring: the rosette of the start page, drawn so
// that it still reads when it is small.
const MARK = raw('<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">'
  + '<rect x="5" y="5" width="14" height="14"/><rect x="5" y="5" width="14" height="14" transform="rotate(45 12 12)"/>'
  + '<circle cx="12" cy="12" r="2.6"/></svg>');

// On the remote of a live halaqah a slip of the thumb must not walk the leader away: it asks first.
let asking = false;
const onRemote = () => /^#\/lead\/run\//.test(location.hash);
window.addEventListener('hashchange', () => { asking = false; });

// Inside Rehearsal's little screens there is no way home: the page around them has it.
export const framed = (() => { try { return window.top !== window; } catch { return true; } })();

const main = () => (!db.auth.signedIn() || !db.auth.claimed() ? ['#/', 'start'] : db.auth.leader() ? ['#/lead', 'lead'] : ['#/class', 'class']);
// "Back to …" on the mark, as its tip (title) and as what a screen reader says (with the site's name first).
const backTo = k => (k === 'lead' ? tl('Back to the Teacher dashboard') : k === 'class' ? t('Back to my garden') : t('Back to the start page'));
const backLabel = k => (k === 'lead' ? tl('{name}: back to the Teacher dashboard', { name: APP_NAME }) : k === 'class' ? t('{name}: back to my garden', { name: APP_NAME }) : t('{name}: back to the start page', { name: APP_NAME }));

const leaveSheet = () => html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) asking = false; }}">
  <div class="sheet jl-leave" role="alertdialog" aria-label="${tl('Leave the remote?')}">${closeX(() => { asking = false; })}
    <h2>${tl('Leave the remote?')}</h2>
    <p>${tl('The halaqah keeps running.')}</p>
    <div class="sheet-btns"><button class="btn" data-onclick="${() => { asking = false; location.hash = main()[0]; }}">${tl('Leave')}</button>
      <button class="btn primary" data-autofocus data-onclick="${() => { asking = false; }}">${tl('Stay')}</button></div>
  </div>
</div>`;

// "Back" leads to where you came from: main.js tells each new address (moved), and from keeps for a page the page that opened it, only for
// the pairs below. In memory only: after a reload, or from anywhere else, the fixed way back that the page itself names counts.
const EDIT = /^\/lead\/edit\//, CLASS = /^\/lead\/class\/?$/, SET = /^\/lead\/settings\/?$/, RUN = /^\/lead\/run\//, GARDEN = /^\/class(?:\/lessons)?\/?$/;
const LESSON = /^\/lead\/(?:print|rehearse|words|themes\/for)(\/.+)$/;      // back to the builder, only of the very same lesson (and maker)
const WAYS = [[EDIT, [CLASS]], [CLASS, [SET]], [SET, [CLASS]], [/^\/lead\/people\/?$/, [SET, CLASS, GARDEN]],
  [/^\/guide\/?$/, [SET]], [/^\/lead\/history\/./, [RUN]], [/^\/$/, [GARDEN]]];      // [this page, the pages it may lead back to]
const from = {}; let at = '', open = () => false;
const fits = (was, to) => { const m = LESSON.exec(to); return m ? was === '/lead/edit' + m[1] : WAYS.some(([p, q]) => p.test(to) && q.some(r => r.test(was))); };
const nameOf = p => (EDIT.test(p) ? tl('Back to the lesson') : CLASS.test(p) ? tl('Students’ work') : SET.test(p) ? tl('Settings') : RUN.test(p) ? tl('Your remote') : t('My garden'));
export const guardWays = fn => { open = fn; };      // main.js: may this visitor open that page now?
export function moved(to) {
  const was = at; if (was === to) return; at = to;
  if (from[was] === to) delete from[was];      // going back: the page returned to keeps its own way back, so two pages never lead to each other for ever
  else if (fits(was, to)) from[to] = was; else delete from[to];
}
// [address, words] of the way back from the page that is open; to and label are its fixed one.
export const wayOut = (to, label) => { const p = from[at]; return p && open(p) ? ['#' + p, nameOf(p)] : [to, label]; };

// The way out of a page: one step back at the top left, and the mark alone in the middle (it leads to your own main page).
// to: an address, or what a tap does. Stands in .lead-head or .lh-row (pages.css): back, mark, and what belongs at the right.
export const wayBack = (to, label) => { if (typeof to !== 'function') [to, label] = wayOut(to, label); return html`${typeof to === 'function'
  ? html`<button type="button" class="lh-back" data-onclick="${to}">${icon('back')} <span>${label}</span></button>` : html`<a class="lh-back" href="${to}">${icon('back')} <span>${label}</span></a>`}
  <a class="lh-logo" href="${main()[0]}" title="${backTo(main()[1])}" aria-label="${backLabel(main()[1])}">${MARK}</a>`; };

// The remote's way out: an arrow, top left. While the halaqah runs it asks first. Not in Rehearsal, where the page around it has it.
export const remoteBack = over => (framed ? '' : html`<span class="rm-out">
  <a class="btn sm ghost" href="${main()[0]}" title="${backTo(main()[1])}" aria-label="${backTo(main()[1])}" data-onclick="${e => { if (!over) { e.preventDefault(); asking = true; } }}">${icon('back')}</a>
  ${asking && onRemote() ? leaveSheet() : ''}
</span>`);
export const homeLink = () => (framed ? '' : html`<span class="jl-home">
  <a href="${main()[0]}" title="${backTo(main()[1])}" aria-label="${backLabel(main()[1])}" data-onclick="${e => { if (onRemote()) { e.preventDefault(); asking = true; } }}">${MARK}<b>${APP_NAME}</b></a>
  ${asking && onRemote() ? leaveSheet() : ''}
</span>`);
