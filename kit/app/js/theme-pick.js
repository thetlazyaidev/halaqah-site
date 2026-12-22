// "Choose a theme": every theme as a small title slide of this very lesson, one tap to wear it (lesson builder).
// The ready ones are drawn by theme-tiles.js, a few at a time.
// words: lead
import { html, QUIET } from './ui.js';
import { t } from './i18n.js';
import { tl } from './i18n-lead.js';
import { THEMES, myThemes, isPic } from './themes.js';
import { GROUPS } from './scenes.js';
import { themeShot } from './mytheme.js';
import { tileGrid, keyAt, showWorn } from './theme-tiles.js';
import { leaves, subTabs } from './pages.js';
import { icon, closeX } from './icons.js';

// A kind's title in the teacher's language (GROUPS in scenes.js keeps the English).
const groupName = (g, title) => (g === 'tiles' ? t('Tiles and arches') : g === 'sky' ? t('Skies and landscapes') : g === 'garden' ? t('Gardens') : g === 'book' ? t('Books and cloth') : g === 'days' ? t('Ramadan, Eid and Hajj') : title);
// The ready themes by kind, as [title, [[key, theme], ...]] (also for the list in Settings).
export const themeGroups = () => Object.entries(GROUPS).map(([g, title]) => [groupName(g, title), Object.entries(THEMES).filter(([, th]) => th.group === g)]);

// The sheet shows one kind at a time, in pages that are turned like those of Customize > Themes (pages.js); with the teacher's own themes, those
// are a kind of their own after the five. It opens on the kind and the page of the theme that is worn.
let kind = '', turn = false;      // turn: the next drawing is to stand on the page of the worn theme
const pick = k => { if (k === kind) return QUIET; kind = k; turn = true; };

// The choice itself: the kinds as small buttons, and the pages of the chosen kind. In the lesson builder (themeDock below), on the page Customize > My pages
// (view-look.js), and beside the flyer (view-flyer.js). plain: the ready themes only, with no way to make one (a student's lesson). own: with plain, the teacher's own themes are
// listed too (the flyer, the teacher's own pages).
export function themeChoice({ current, title, onPick, plain = false, own = false }) {
  const tile = (k, name) => html`<button type="button" class="tp-one ${current === k ? 'on' : ''}" data-key="${k}" aria-pressed="${String(current === k)}" data-onclick="${() => onPick(k)}">${themeShot(k, title)}<span class="tp-name" dir="auto">${current === k ? icon('check') : ''}${name}</span></button>`;
  const mine = plain && !own ? [] : myThemes().filter(([, t]) => !own || !(t.data && t.data.pic));
  const kinds = Object.keys(GROUPS).map(g => [g, groupName(g, GROUPS[g])]);
  if (mine.length || isPic(current)) kinds.push(['mine', t('My themes')]);
  if (!document.querySelector('.tp:not(.fl-tpl)')) {      // it is being opened
    kind = isPic(current) || mine.some(([k]) => k === current) ? 'mine' : (THEMES[current] || THEMES.andalus).group;
    turn = true;
  }
  if (turn) { turn = false; showWorn(); }
  if (!kinds.some(([k]) => k === kind)) kind = kinds[0][0];
  const list = kind === 'mine' ? html`<div class="tp-grid" data-key="g-mine">${isPic(current) ? tile(current, t('Your own picture')) : ''}${mine.map(([k, th]) => tile(k, th.name))}</div>`
    : tileGrid('pick-' + kind, Object.entries(THEMES).filter(([, th]) => th.group === kind), { title: title || tl('Untitled lesson'), current: current || '' });
  return html`${subTabs(kinds, kind, pick)}
    <div class="tp-body" data-onclick="${e => { const k = keyAt(e); return k ? onPick(k) : QUIET; }}">${leaves('pick-' + kind, list, 'one')}</div>`;
}

// The choice in the lesson builder: not a sheet over the page but a part of it, with the slide in sight beside it or above it (lead.css, .ed-dock; the
// flyer's looks, dash.css .fl-dock). view-editor.js opens and closes it.
export function themeDock({ current, title, onPick, onPicture, onMake, onClose, plain = false }) {
  return html`<section class="fl-dock ed-dock card tp ${plain ? 'plain' : ''}" data-key="dock-pick" role="dialog" aria-label="${t('Choose a theme')}" tabindex="-1">${closeX(onClose)}
    <div class="tp-head"><h2>${t('Choose a theme')}</h2></div>
    ${themeChoice({ current, title, onPick, plain })}
    ${plain ? '' : html`<div class="two tp-foot"><button type="button" class="btn" data-onclick="${onPicture}">${icon('image')} <span>${isPic(current) ? t('Change my picture') : t('Use my own picture')}</span></button><button type="button" class="btn" data-onclick="${onMake}">${icon('pen')} <span>${t('Make my own theme')}</span></button></div>`}
  </section>`;
}
