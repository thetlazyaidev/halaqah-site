// Customize > My pages (#/lead/look): the theme of the teacher's OWN pages (wear.js), chosen on the page itself: a tap, and this very page
// wears it. For every teacher, with or without the "lessons" tick; the Flyer and Themes tabs beside it are only for those who have it
// (design-tabs.js). The choice is the one of "Choose a theme" (theme-pick.js), with the teacher's own themes too.
// words: lead
import { html, invalidate, ahead } from './ui.js';
import { t } from './i18n.js';
import { db, scope } from './db.js';
import { fit } from './pages.js';
import { registerAll } from './themes.js';
import { wearMine, wear, mine } from './wear.js';
import { themeChoice } from './theme-pick.js';
import { designTabs, besides } from './design-tabs.js';
import { wayBack } from './logo.js';

let sc;
export function enter() {
  wearMine();
  sc = scope();
  sc.watch('themes', 'themes', v => { registerAll(v); invalidate(); }, true);      // the teacher's own themes
  ahead(...besides('look'));
}
export function leave() { sc.clear(); }

export const view = () => html`<div class="lead tm look ${fit()}">
  <header class="fl-top tm-bar"><div class="lh-row">${wayBack('#/lead', t('Teacher dashboard'))}<span></span></div>${designTabs('look')}</header>
  <section class="card tp" aria-label="${t('Choose a theme')}">
    <div class="look-say"><h2>${t('Choose a theme')}</h2><p>${t('This is how your own teacher pages look. Only you see it: every lesson keeps its own theme.')}</p></div>
    ${themeChoice({ current: mine(), title: t('Teacher dashboard'), onPick: wear, plain: true, own: true })}
  </section>
</div>`;
