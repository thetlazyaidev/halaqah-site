// Icons, team emblems and answer shapes. Everything is drawn here: no pictures of people
// or animals, in keeping with the rest of the artwork.
import { raw, html } from './ui.js';
import { t } from './i18n.js';
import { starPts, ngon } from './geometry.js';

const LINE = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<path d="M10.11 5.16L10.38 2.54L13.62 2.54L13.89 5.16L15.5 5.82L17.54 4.16L19.84 6.46L18.18 8.5L18.84 10.11L21.46 10.38L21.46 13.62L18.84 13.89L18.18 15.5L19.84 17.54L17.54 19.84L15.5 18.18L13.89 18.84L13.62 21.46L10.38 21.46L10.11 18.84L8.5 18.18L6.46 19.84L4.16 17.54L5.82 15.5L5.16 13.89L2.54 13.62L2.54 10.38L5.16 10.11L5.82 8.5L4.16 6.46L6.46 4.16L8.5 5.82z"/><circle cx="12" cy="12" r="3.1"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  play: '<path d="M6 4l14 8-14 8z"/>',
  clue: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3L21 21"/>',
  pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.500" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  chat: '<path d="M21 15a2 2 0 0 1-2 2H8l-5 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.500 7 6M16 4.500a3.500 3.500 0 0 1 0 7M22 20c0-3-1.500-5-4-5.700"/>',
  trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 3 1.500 5 4 5M16 6h4c0 3-1.500 5-4 5M12 14v4M8 20h8"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  tv: '<rect x="2" y="5" width="20" height="13" rx="2"/><path d="M8 21h8"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M11 18h2"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  listen: '<path d="M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  refresh: '<path d="M21 3v5h-5M3 21v-5h5M20 9A8.500 8.500 0 0 0 5.500 6L3 8.500M4 15a8.500 8.500 0 0 0 14.500 3L21 15.500"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 21a2 2 0 0 0 2 2h13"/>',
  grid: '<rect x="3" y="3" width="8" height="8" rx="1.500"/><rect x="13" y="3" width="8" height="8" rx="1.500"/><rect x="3" y="13" width="8" height="8" rx="1.500"/><rect x="13" y="13" width="8" height="8" rx="1.500"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
  sort: '<path d="M4 6h10M4 12h7M4 18h4M17 5v14M14 16l3 3 3-3"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11M3 14.500h18"/>',
  alert: '<path d="M12 3 2 20h20zM12 10v4M12 17.500v.01"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  palette: '<path d="M12 2.5a9.5 9.5 0 0 0 0 19c1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.4-.7-.4-1.1 0-.9.8-1.7 1.7-1.7h2c2.8 0 5-2.2 5-5 0-4.6-4.3-8.3-9.5-8.3z"/><path d="M7 12.5v.01M9 7.5v.01M14 6.5v.01M17.5 10v.01" stroke-width="2.6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="3.8" ry="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/>',
  buzz: '<path d="M6 15a6 6 0 0 1 12 0"/><rect x="3" y="15" width="18" height="5" rx="1.5"/><path d="M12 3v2.5M5.2 5.2l1.7 1.7M18.8 5.2l-1.700 1.700"/>',
};

// back and next point the way the page reads: a right-to-left page turns them round (base.css .ic.flip)
export const icon = name =>
  raw(`<svg class="ic${name === 'back' || name === 'next' ? ' flip' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${LINE[name] || ''}</svg>`);

export const star = () => raw(`<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="${starPts(12, 12, 8, 11, 6.600)}"/></svg>`);

const rays = Array.from({ length: 8 }, (_, i) => `<rect x="11.100" y="1.200" width="1.800" height="3.800" rx=".9" transform="rotate(${i * 45} 12 12)"/>`).join('');

// Team emblems.
export const EMBLEMS = {
  star: `<polygon points="${starPts(12, 12, 8, 10.500, 6.300)}"/>`,
  crescent: `<path d="M15 2.500A9.500 9.500 0 1 0 15 21.500A12.500 12.500 0 0 1 15 2.500z"/><polygon points="${starPts(18.200, 11, 5, 3.300, 1.400)}"/>`,
  lantern: '<path d="M10.500 1.500h3V4h-3z"/><path d="M7.500 7 12 4l4.500 3z"/><path d="M8 8h8c1.700 2.700 1.700 7.300 0 10H8c-1.700-2.700-1.700-7.300 0-10z"/><path d="M9 19h6l-1.200 3.500h-3.600z"/>',
  dome: '<path d="M11.300 1.200h1.400V4h-1.400z"/><path d="M12 3.400c4.600 1.700 7.600 5.100 7.600 9.600H4.400c0-4.500 3-7.900 7.600-9.600z"/><path d="M3 14h18v2H3zM5 17h14v5.500h-4.500v-2.700a2.500 2.500 0 0 0-5 0v2.700H5z"/>',
  palm: '<path d="M11 22.500c.1-5 .3-8.500.7-12h.9c.5 3.500 1 7 1.400 12z"/><path d="M12 10.500C9.300 6.800 5.500 6.300 2.500 8.300c3.300-.6 6.300.2 9.500 2.200z"/><path d="M12 10.500c2.700-3.700 6.500-4.200 9.500-2.200-3.300-.6-6.300.2-9.500 2.200z"/><path d="M12 10.500C10.500 6 7.500 3.300 4 2.800c3 1.600 5.500 4.200 8 7.700z"/><path d="M12 10.500c1.500-4.500 4.500-7.200 8-7.700-3 1.600-5.500 4.200-8 7.700z"/><path d="M12 10.500c-.8-3.500-.5-6.500 0-9 .5 2.500.8 5.500 0 9z"/>',
  book: '<path d="M11.200 6.200C8.600 4.600 5.400 4.300 2 5v13.500c3.400-.7 6.600-.4 9.200 1.200z"/><path d="M12.800 6.200c2.600-1.600 5.800-1.900 9.200-1.200v13.500c-3.400-.7-6.600-.4-9.200 1.200z"/>',
  pen: '<path d="M20.700 5.600 18.400 3.300a1 1 0 0 0-1.400 0L5.300 15 3.500 20.500 9 18.700 20.700 7a1 1 0 0 0 0-1.400z"/>',
  drop: '<path d="M12 2.300c4 4.900 6.800 8.400 6.800 12.100a6.800 6.800 0 0 1-13.600 0c0-3.700 2.800-7.200 6.800-12.100z"/>',
  mountain: '<path d="M1.500 20.500 9 6l3.700 6.300 2.900-4.300 6.900 12.500z"/>',
  tent: '<path d="M12 2.800 1.500 20.500h7.700L12 12.500l2.800 8h7.700z"/>',
  sun: `<circle cx="12" cy="12" r="5"/>${rays}`,
  leaf: '<path d="M4 20.500C3.600 10.500 10 4 20.500 3.500 20.600 14 14 20.500 4 20.500z"/>',
};
export const EMBLEM_KEYS = Object.keys(EMBLEMS);

// Team colours: the same family as the answer colours, each deep enough for a white emblem to show clearly.
export const TEAM_COLORS = ['#c0453c', '#2a66c4', '#23855a', '#b97a0c', '#7d4bc0', '#12808c', '#c24c80', '#5d6b82'];
export const teamColor = i => TEAM_COLORS[i | 0] || '#5d6b82';

// A burst of small stars flying out from a point, for a right answer. Only for the eye.
export const burst = (n = 10, dist = 3.4) => raw(`<span class="burst" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
  const a = Math.round((360 / n) * i + (i % 2 ? 14 : -8)), d = (dist * (i % 2 ? 1 : 0.68)).toFixed(2);
  return `<i style="--a:${a}deg;--d:${d}em;--w:${((i % 3) * 0.05).toFixed(2)}s;${i % 3 ? '' : '--bc:var(--accent-hi);'}font-size:${i % 2 ? 0.55 : 0.8}em"></i>`;
}).join('')}</span>`);

export const emblem = key =>
  raw(`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${EMBLEMS[key] || EMBLEMS.star}</svg>`);

// The round team badge used everywhere a team is shown.
export const chip = team =>
  raw(`<span class="chip" style="--c:${teamColor(team && team.c)}">${emblem(team && team.e)}</span>`);

// Answer shapes: each answer has a colour, a shape and a letter, so colour is never the only cue.
const SHAPES = [
  `<polygon points="${starPts(12, 12, 8, 11, 6.600)}"/>`,
  `<polygon points="${ngon(12, 12, 6, 10.500, 0)}"/>`,
  `<polygon points="${ngon(12, 12, 4, 11, 0)}"/>`,
  '<circle cx="12" cy="12" r="9.500"/>',
  `<polygon points="${ngon(12, 13, 3, 11, -90)}"/>`,
  '<rect x="3.500" y="3.500" width="17" height="17" rx="2.500"/>',
];
export const shape = i => raw(`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SHAPES[i % SHAPES.length]}</svg>`);
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

// The round x in the top corner of a sheet (base.css, .sheet-x), written as the sheet's first child: closeX(what closes it). It does what a tap
// beside the sheet or Escape does. Whoever used it stands again on the button that opened the sheet, not at the top of the page.
let opener = null;
if (typeof document !== 'undefined') document.addEventListener('click', e => { const b = e.target.closest && !e.target.closest('.modal') && e.target.closest('button, a'); if (b) opener = b; }, true);
const giveBack = () => { const b = opener; if (b && b.isConnected && document.activeElement === document.body && !document.querySelector('.modal')) b.focus({ preventScroll: true }); };
export const closeX = shut => html`<div class="sheet-x"><button type="button" aria-label="${t('Close')}" data-onclick="${() => { setTimeout(giveBack, 0); return shut(); }}">${icon('x')}</button></div>`;
