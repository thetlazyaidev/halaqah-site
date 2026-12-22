// What the plaques on the garden are made of (css/portal.css, "on the garden"): one stone for the day and one for after dark, for each of
// the menu colours (themes.js). The first theme's are in portal.css itself; for the others this file makes the same custom properties.
// Each stone: [light of the face, its foot, the line round it, the fine line inside, the words, quieter words, marks].
const STONE = {
  ramadan: [['#3b4593', '#232b68', '#e3bb5c', '#8f7d58', '#fdf6e2', '#d6d8f4', '#f3cc6a'], ['#262c66', '#12163c', '#d9b254', '#76693f', '#f7edd0', '#c3c6ea', '#f3cc6a']],
  eid: [['#fffaf3', '#ffdcc4', '#cf4f7c', '#eaa9a6', '#4a1942', '#7f4a72', '#168f9e'], ['#6a2a5c', '#3d1437', '#eda77a', '#8e5a6e', '#fff0e4', '#eac6d4', '#f6b98e']],
  iznik: [['#fbfeff', '#cfe4f3', '#1f5fae', '#86b3da', '#0f2f66', '#3f618f', '#c8372d'], ['#1c4a8a', '#0c2650', '#8fd0dc', '#42699a', '#eef8ff', '#bdd5ec', '#ff9d86']],
  desert: [['#fcefd2', '#dfbf88', '#8f5226', '#bb8f58', '#40290f', '#6f4f2c', '#a2481f'], ['#6b4426', '#3a2412', '#e0aa62', '#8b6238', '#fdeed2', '#e2c8a0', '#f0b878']],
  manuscript: [['#fffbee', '#ecdcb2', '#27418c', '#b99a58', '#1f2a52', '#515c88', '#9a6f1c'], ['#25346e', '#121b40', '#d8b364', '#6d6a6c', '#f8efd6', '#cccfe4', '#e6c071']],
};
const svg = s => `url("data:image/svg+xml,${s.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')}")`;
const cut = (hi, lo, line, thin, w, h, out, inn) => svg(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><linearGradient id='g' x2='0' y2='1'><stop stop-color='${hi}'/><stop offset='1' stop-color='${lo}'/></linearGradient><path fill='url(#g)' stroke='${line}' stroke-width='1.3' stroke-linejoin='round' d='${out}'/><path fill='none' stroke='${thin}' stroke-width='.8' stroke-linejoin='round' d='${inn}'/></svg>`);
const CART = ['M22 1.5H42C46 1.5 47.5 3.5 48 6.5 48.6 10 51 12 54 13 58.5 14.5 61 18 62.5 22 61 26 58.5 29.5 54 31 51 32 48.6 34 48 37.5 47.5 40.5 46 42.5 42 42.5H22C18 42.5 16.5 40.5 16 37.5 15.4 34 13 32 10 31 5.5 29.5 3 26 1.5 22 3 18 5.5 14.5 10 13 13 12 15.4 10 16 6.5 16.5 3.5 18 1.5 22 1.5Z',
  'M22 4.6H42C44 4.6 44.8 6 45.2 8 46 12 49 14.6 53 16 56 17 58 19.4 59.2 22 58 24.6 56 27 53 28 49 29.4 46 32 45.2 36 44.8 38 44 39.4 42 39.4H22C20 39.4 19.2 38 18.8 36 18 32 15 29.4 11 28 8 27 6 24.6 4.8 22 6 19.4 8 17 11 16 15 14.6 18 12 18.8 8 19.2 6 20 4.6 22 4.6Z'];
const STAR = ['M26 1.6L33.1 8.8L43.3 8.7L43.2 18.9L50.4 26L43.2 33.1L43.3 43.3L33.1 43.2L26 50.4L18.9 43.2L8.7 43.3L8.8 33.1L1.6 26L8.8 18.9L8.7 8.7L18.9 8.8Z',
  'M26 5.4L32 11.4L40.6 11.4L40.6 20L46.6 26L40.6 32L40.6 40.6L32 40.6L26 46.6L20 40.6L11.4 40.6L11.4 32L5.4 26L11.4 20L11.4 11.4L20 11.4Z'];
const made = new Map();
// Puts the stone of these menu colours on the page's garden (.pg). The first theme needs nothing: portal.css has it.
export function layStone(el, theme, night) {
  if (!el) return;
  const s = STONE[theme], key = s ? theme + (night ? '|n' : '|d') : '';
  if ((el.dataset.stone || '') === key) return;
  for (const n of ['cart', 'star', 'hi', 'lo', 'line', 'thin', 'ink', 'ink2', 'ic']) el.style.removeProperty('--st-' + n);
  el.dataset.stone = key;
  if (!s) return;
  let v = made.get(key);
  if (!v) { const [hi, lo, line, thin, ink, ink2, ic] = s[night ? 1 : 0]; made.set(key, v = { hi, lo, line, thin, ink, ink2, ic, cart: cut(hi, lo, line, thin, 64, 44, ...CART), star: cut(hi, lo, line, thin, 52, 52, ...STAR) }); }
  for (const [n, x] of Object.entries(v)) el.style.setProperty('--st-' + n, x);
}

// The garden goes to the very edge of the screen: the strips a phone keeps for its clock and for its own buttons take the colours of the
// sky and of the lawn at that moment (theme-color; and the page's background, for phones that let it show through there).
let was = null, green = '';
export function edges(top, bottom) {
  const el = document.documentElement, meta = document.querySelector('meta[name="theme-color"]');
  if (top === undefined) { if (was) { was = null; el.classList.remove('in-garden'); if (meta) meta.setAttribute('content', getComputedStyle(el).getPropertyValue('--bg1').trim() || green); } return; }
  if (!green && meta) green = meta.getAttribute('content');
  if (was && was[0] === top && was[1] === bottom && meta && meta.getAttribute('content') === top) return;
  was = [top, bottom]; el.classList.add('in-garden'); el.style.setProperty('--edge-top', top); el.style.setProperty('--edge-foot', bottom); if (meta) meta.setAttribute('content', top);
}
