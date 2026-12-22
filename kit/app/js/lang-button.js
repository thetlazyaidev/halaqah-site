// The language button and the list of languages. See i18n.js for how translation works, and for how a device that never chose
// follows the phone's own language by itself.
//
//   readOffers()      once in a page's enter(): reads settings/langs (which languages the teacher switched on; everyone may read
//                     it) and closes this file's sheet. The start page, a team phone, the student's page and Settings call it.
//   langButton()      the small button (a globe and the short code of the language shown, EN, AR …) where a page puts it: '' (nothing
//                     at all) while no language is offered, so the English page is exactly as it was. A tap opens langSheet().
//   langSheet()       the list in a sheet over the page while it is open, else ''. Render it OUTSIDE any card that clips or moves
//                     (overflow: hidden, a transform or its animation would trap the fixed sheet inside the card).
//   openLang()        opens that sheet (Settings has its own button for it).
//   langList(picked)  the rows themselves: English first, then the languages offered, each in its own letters, its short code, and
//                     its English name small below; the one shown is marked. A tap switches the language and is kept on this
//                     device; then picked(code) runs (to close the sheet). The student's menu lays it in its own sheet.
// Nothing here runs by itself: one read on entering, then only taps.
import { html } from './ui.js';
import { db } from './db.js';
import { icon, closeX } from './icons.js';
import { t, lang, setLang, offers, setOffers, nameOf, enNameOf, dirOf } from './i18n.js';

let open = false;
export function readOffers() { open = false; db.get('settings/langs').then(v => setOffers(v), () => { /* the kept list stays */ }); }
export const openLang = () => { open = true; };
const shut = () => { open = false; };

export function langList(picked) {
  const now = lang();
  return html`<div class="lang-list">${['en'].concat(offers()).map(c => html`<button type="button" class="lang-row ${c === now ? 'on' : ''}" aria-pressed="${c === now}" data-onclick="${() => { setLang(c); if (picked) picked(c); }}">
    <span class="lang-t"><span class="lang-l1"><b lang="${c}" dir="${dirOf(c)}">${nameOf(c)}</b><i lang="en" dir="ltr">${c.toUpperCase()}</i></span>${c !== 'en' ? html`<small lang="en">${enNameOf(c)}</small>` : ''}</span>
    ${c === now ? icon('check') : ''}</button>`)}</div>`;
}

export function langSheet() {
  if (!open || !offers().length) return '';
  return html`<div class="modal" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}">
    <div class="sheet lang-sheet" role="dialog" aria-label="${t('Language')}">${closeX(shut)}<h2>${t('Language')}</h2>
      ${langList(shut)}
    </div></div>`;
}

export function langButton() {
  if (!offers().length) return '';
  const c = lang();
  return html`<button type="button" class="lang-pick" aria-haspopup="dialog" aria-label="${t('Language')}: ${nameOf(c)}" data-onclick="${openLang}"><span>${icon('globe')}<b lang="en" dir="ltr">${c.toUpperCase()}</b></span></button>`;
}
