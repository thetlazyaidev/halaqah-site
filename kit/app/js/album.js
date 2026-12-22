// Garden album: once a week the garden keeps a small picture of itself, and the student can watch them
// one after the other like a short film. Kept at album/UID/MONDAY = { at, img (a small JPEG), d: garden
// days, t: trees, n: true when it was dark }. Only that student may read it (database.rules.json), and
// nothing is loaded until the album is opened.
// words: class
import { html } from './ui.js';
import { db } from './db.js';
import { icon } from './icons.js';
import { t, tn } from './i18n.js';
import { dayIn } from './dates.js';

const two = n => String(n).padStart(2, '0'), SIDE = 620, MOST = 78000;
// The Monday of this week, by the phone's own calendar: 2026-12-14.
export function mondayOf(t = Date.now()) {
  const d = new Date(t); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}
const KEY = uid => 'hl.album.' + uid;
const mark = uid => { try { return localStorage.getItem(KEY(uid)) || ''; } catch { return ''; } };
// Is a picture wanted now? One a week; one taken in the dark is replaced by a daylight one when there is a chance.
export const wanted = (uid, dark) => { const m = mark(uid), w = mondayOf(); return m !== w && !(m === w + ' n' && dark); };

function small(canvas, finish) {
  const k = Math.min(1, SIDE / Math.max(canvas.width, canvas.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(canvas.width * k)); c.height = Math.max(1, Math.round(canvas.height * k));
  const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, c.width, c.height);
  if (finish) finish(x, c.width, c.height);      // (the garden's darker corners lie over its canvas, not in it)
  for (const q of [0.78, 0.66, 0.54, 0.42, 0.3]) { const s = c.toDataURL('image/jpeg', q); if (s.length <= MOST) return s; }
  return '';
}
export async function keep(uid, canvas, g, dark, finish) {
  const day = mondayOf(), img = small(canvas, finish);
  if (!img) return;
  // another phone may have kept a daylight picture already
  if (dark && (await db.get(`album/${uid}/${day}/at`))) { try { localStorage.setItem(KEY(uid), day + ' n'); } catch { /* fine */ } return; }
  await db.set(`album/${uid}/${day}`, { at: db.now(), img, d: Math.min(9999, g.days || 0), t: Math.min(999, g.trees.length), ...(dark ? { n: true } : {}) });
  try { localStorage.setItem(KEY(uid), day + (dark ? ' n' : '')); } catch { /* it is taken again next time */ }
}
export async function load(uid) {
  const all = (await db.get('album/' + uid)) || {};
  return Object.keys(all).sort().map(k => ({ day: k, ...all[k] })).filter(x => typeof x.img === 'string' && x.img.startsWith('data:image/jpeg;base64,'));
}

// What the sheet shows. a = { list, i, play } or null while loading; go(i), toggle() from view-portal.js.
export function filmView(a, go, toggle) {
  if (!a) return html`<div class="center"><div class="spinner"></div></div>`;
  if (a.fail) return html`<p class="err">${t('The album could not be opened. Check the internet connection and try again.')}</p>`;
  const n = a.list.length, x = a.list[a.i];
  if (!n) return html`<p class="hb-empty">${t('Your garden keeps a small picture of itself once a week. The first one comes after you have grown something.')}</p>`;
  const when = dayIn(x.day + 'T12:00', { day: 'numeric', month: 'long', year: 'numeric' });
  return html`<div class="al-film">${a.list.map((y, i) => (Math.abs(i - a.i) > 1 ? '' : html`<img class="${i === a.i ? 'on' : ''}" data-key="al-${y.day}" src="${y.img}" alt="${i === a.i ? t('My garden in the week of {date}', { date: when }) : ''}">`))}</div>
    <p class="al-cap" aria-live="polite"><b>${t('Week of {date}', { date: when })}</b><small>${tn(x.t, '{n} tree', '{n} trees')} · ${tn(x.d, '{n} garden day', '{n} garden days')}</small></p>
    ${n > 1 ? html`<div class="al-bar"><button type="button" class="btn primary" data-onclick="${toggle}">${icon(a.play ? 'pause' : 'play')} ${a.play ? t('Pause') : a.i === n - 1 ? t('Watch again') : t('Watch it grow')}</button>
      <input type="range" min="0" max="${n - 1}" value="${a.i}" aria-label="${t('Which week')}" data-oninput="${e => go(+e.target.value)}"></div>`
    : html`<p class="hb-small">${t('This is the first picture. Next week there will be another one, and you can watch your garden grow.')}</p>`}
    <p class="hb-small">${t('Only you can see this album.')}</p>`;
}
