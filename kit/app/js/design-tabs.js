// "Customize" (the dashboard's footer button): the look of the teacher's own pages (view-look.js), the weekly flyer and the teacher's own
// themes, as three tabs of one place. The button always opens the first tab, so it leads to the same page every time. A teacher without
// the "lessons" tick may not open the other two: for them there are no tabs, only the name of the place.
// words: lead
import { html, meanwhile, QUIET } from './ui.js';
import { t } from './i18n.js';
import { db } from './db.js';
import { fit } from './pages.js';
import { wayBack } from './logo.js';

const TABS = () => [['look', t('My pages')], ['flyer', t('Flyer')], ['themes', t('Themes')]];
export const designHref = '#/lead/look';
// A tap marks its tab at once: should the other page's files still be on their way, its bar stands there with that tab marked (main.js).
const wait = k => { meanwhile.to = '/lead/' + k; meanwhile.view = () => html`<div class="lead tm ${fit()}"><header class="fl-top tm-bar"><div class="lh-row">${wayBack('#/lead', t('Teacher dashboard'))}<span></span></div>${designTabs(k)}</header>
  <div class="center"><div class="spinner"></div></div></div>`; return QUIET; };
// The files of the two others are fetched while one of them is looked at (ahead() in ui.js), and what the flyer was last time.
const LOADS = { look: () => import('./view-look.js'), flyer: () => import('./view-flyer.js').then(m => m.warm()), themes: () => import('./view-themes.js') };
export const besides = on => (db.auth.can && !db.auth.can('lessons') ? [] : ['flyer', 'themes', 'look'].filter(k => k !== on).map(k => LOADS[k]));
export const designTabs = on => (db.auth.can && !db.auth.can('lessons') ? html`<h1 class="tm-bar-h">${t('Customize')}</h1>`
  : html`<nav class="seg dz-tabs" aria-label="${t('Customize')}">${TABS().map(([k, name]) => html`<a href="#/lead/${k}" class="${k === on ? 'on' : ''}" aria-current="${k === on ? 'page' : 'false'}" data-onclick="${() => (k === on ? QUIET : wait(k))}">${name}</a>`)}</nav>`);
