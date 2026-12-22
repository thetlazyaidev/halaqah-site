// Pages that fit the screen (HANDOFF.md 33). A page with the class `fit` is exactly as tall as the screen and never scrolls; what does not
// fit into it is laid on further leaves beside the first one, to turn with a swipe or with the bar below (css/pages.css: columns).
// Whoever wants larger letters chooses them in Settings or in the garden's menu: then the pages are as long as they need and scroll.
import { html, invalidate, esc } from './ui.js';
import { icon } from './icons.js';
import { t } from './i18n.js';
import { tln, tl } from './i18n-lead.js';

const KEY = 'hl.letters';
// The little team phones of Rehearsal stand for other people's phones: they start with the usual letters, whatever this computer chose, and
// what is pressed there stays there.
const PLAYED = (() => { try { return window.top !== window && /^#\/play\//.test(location.hash); } catch { return false; } })();
let large = (() => { try { return !PLAYED && localStorage.getItem(KEY) === 'large'; } catch { return false; } })();
export const largeLetters = () => large;
export function setLarge(on) { large = !!on; try { if (PLAYED) { /* only there */ } else if (large) localStorage.setItem(KEY, 'large'); else localStorage.removeItem(KEY); } catch { /* only for now */ } mark(); window.scrollTo(0, 0); invalidate(); }
const mark = () => document.documentElement.classList.toggle('large', large);
mark();
export const fit = () => (large ? '' : 'fit');

// The leaves of one page. key: its name, so that another list starts at its first leaf. cls 'one': a leaf is always one column wide.
export const leaves = (key, body, cls, inner) => (large ? body : html`<div class="pgs ${cls || ''}" data-key="pgs-${key}"><div class="pgs-in ${inner || ''}" tabindex="-1">${body}</div><nav class="pgs-bar" data-keep aria-label="${t('More of this page')}"></nav></div>`);

// One part of a page that scrolls by itself under a heading and tabs that stay (Settings, Students' work, People, Results).
export const scrolls = (key, body) => (large ? body : html`<div class="scr" data-key="scr-${key}" tabindex="-1"><div class="scr-in">${body}</div></div>`);

// The parts of a tab: a row of small buttons. list: [key, words, how many wait there].
// A word with the number of things that wait beside it, small and raised, so that the word keeps its one line.
// (Only the teacher's pages use these two, so their words are in the lead pack: tl(), i18n-lead.js.)
export const withCount = (word, n) => html`<span>${word}${n ? html`<i class="badge up" aria-label="${tln(n, '{n} waiting', '{n} waiting')}">${n}</i>` : ''}</span>`;
export const subTabs = (list, now, pick) => html`<nav class="sub-tabs" data-key="sub" aria-label="${tl('Parts')}">${list.map(([k, t, n]) => html`<button type="button" class="${k === now ? 'on' : ''}" aria-pressed="${k === now}" data-onclick="${() => pick(k)}">${withCount(t, n)}</button>`)}</nav>`;

// ---------- the bar under the leaves ----------
const ARROW = d => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const gapOf = box => parseFloat(getComputedStyle(box).columnGap) || 0;
const stepOf = box => { const s = getComputedStyle(box); return box.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) + gapOf(box); };
const countOf = box => Math.max(1, Math.ceil((box.scrollWidth - box.clientWidth - 4) / stepOf(box)) + 1);
// Right to left (an Arabic, Urdu, Persian or Pashto page): the leaves run from right to left and scrollLeft runs from 0 down to
// minus the width (Chrome, Safari and Firefox alike), so a leaf's number is counted from the start of the reading line either way.
const rtl = box => getComputedStyle(box).direction === 'rtl';
const posOf = box => Math.abs(box.scrollLeft);
const atOf = box => Math.round(posOf(box) / stepOf(box));
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function turnTo(box, n, soft = true) { n = Math.max(0, Math.min(countOf(box) - 1, n)); box.scrollTo({ left: (rtl(box) ? -n : n) * stepOf(box), behavior: soft && !still() ? 'smooth' : 'auto' }); }
// Turns the leaves to the one that el is on, without a glide: a page that opens where it was left. Once it is laid out (two frames), and
// not when a leaf has been turned meanwhile.
export function turnToLeafOf(el) { requestAnimationFrame(() => requestAnimationFrame(() => leafOf(el))); }
// The same at once, for leaves that are laid out before they are seen (theme-tiles.js).
export function leafOf(el) {
  const box = el.isConnected && el.closest('.pgs-in'); if (!box || !box.clientWidth || posOf(box) > 4) return;
  const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), grown = b.width / box.offsetWidth || 1;      // (a sheet that is just coming in is drawn a little smaller)
  turnTo(box, Math.floor(((rtl(box) ? b.right - r.right : r.left - b.left) / grown + 4) / stepOf(box)), false);
}
// The heading that the next leaf begins with, or shows first.
const plain = h => { const c = h.cloneNode(true); for (const b of c.querySelectorAll('.badge, .chip, .tag, button, small')) b.remove(); return c.textContent.trim(); };      // (without the number beside it)
function titleAt(box, n) {
  const rect = box.getBoundingClientRect(), step = stepOf(box);
  if (rtl(box)) {      // measured from the right edge, where the first leaf starts
    const right = rect.right - box.scrollLeft;
    for (const h of box.querySelectorAll('h2, h3')) { const r = h.getBoundingClientRect(); if (r.width && Math.floor((right - r.right + 4) / step) === n && !h.closest('.les, .tm-card')) return plain(h); }
    return '';
  }
  const left = rect.left - box.scrollLeft;
  for (const h of box.querySelectorAll('h2, h3')) { const r = h.getBoundingClientRect(); if (r.width && Math.floor((r.left - left + 4) / step) === n && !h.closest('.les, .tm-card')) return plain(h); }
  return '';
}
// A sheet is only as tall as its content; what is longer than the tallest sheet allowed gets that height, and leaves.
const over = box => countOf(box) > 1 || box.scrollHeight > box.clientHeight + 1;
function size(box) { if (!box.parentNode.classList.contains('insheet')) return; if (getComputedStyle(box).overflowY === 'auto') { if (box.classList.contains('full')) box.classList.remove('full'); return; } if (!box.classList.contains('full')) { if (over(box)) box.classList.add('full'); } else if (countOf(box) < 2) { box.classList.remove('full'); if (over(box)) box.classList.add('full'); } }
// whole: something besides a turn happened (a change in the page, a new size), so everything is looked at again; while a leaf only
// turns, the bar is looked at once it reaches a new leaf, not on every frame of the turn (PLAN.md A4)
function draw(box, whole) {
  const bar = box.nextElementSibling; if (!bar || !bar.classList.contains('pgs-bar') || !box.clientWidth) return;
  if (!whole && bar._n > 0 && Math.min(bar._n - 1, atOf(box)) === bar._at) return;
  size(box);
  const n = countOf(box), at = Math.min(n - 1, atOf(box)), next = n > 1 && at < n - 1 ? titleAt(box, at + 1) : '', is = n + '|' + at + '|' + next; bar._n = n; bar._at = at; if (bar._is === is && (n > 1) === !!bar.firstChild) return; bar._is = is;
  if (n < 2) { bar.textContent = ''; if (box.scrollLeft) box.scrollLeft = 0; return; }
  if (!bar.firstChild) {
    bar.innerHTML = `<button type="button" class="pgs-b" aria-label="${esc(t('Back one page'))}">${ARROW('m15 5-7 7 7 7')}</button><span class="pgs-dots" aria-live="polite"></span><button type="button" class="pgs-b pgs-n" aria-label="${esc(t('Next page'))}"><span></span>${ARROW('m9 5 7 7-7 7')}</button>`;
    const [b, , f] = bar.children; b.onclick = () => turnTo(box, atOf(box) - 1); f.onclick = () => turnTo(box, atOf(box) + 1);
  }
  const [b, dots, f] = bar.children; b.disabled = at === 0; f.disabled = at === n - 1; f.firstChild.textContent = next;
  dots.innerHTML = n < 8 ? Array.from({ length: n }, (_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('') : esc(t('{n} of {all}', { n: at + 1, all: n })); dots.setAttribute('aria-label', t('Page {n} of {all}', { n: at + 1, all: n }));
}
// A page that is as tall as the screen says so to the styles. Done as soon as the page is drawn (main.js), or it would be laid out twice: long first, then in leaves.
export function fixPage() { document.documentElement.classList.toggle('fixed', !!document.querySelector('#app > .lead.fit')); }
const seen = new WeakSet(); let queued = 0, whole = true;
function all() { queued = 0; const full = whole; whole = false; const root = document.documentElement, app = document.getElementById('app'); root.classList.toggle('bigger', large && /^#\/(lead|guide|class)/.test(location.hash)); fixPage();
  // "Saved." lies over the heading, so that nothing moves, and goes by itself
  for (const n of app.querySelectorAll('.lead.fit > .cl-notes > .cl-note')) if (!seen.has(n)) { seen.add(n); setTimeout(() => { const b = n.isConnected && n.querySelector('button'); if (b) b.click(); }, 3500); }
  for (const box of app.querySelectorAll('.pgs-in')) { if (!seen.has(box)) { seen.add(box); watch(box); } draw(box, full); }
  if (mo) mo.takeRecords(); }      // (what was changed just now, here, is not a reason to look again: that went round and round, every frame, while a sheet was open)
let mo = null;
const soon = () => { if (!queued) queued = requestAnimationFrame(all); };      // a leaf turned
const look = () => { whole = true; soon(); };      // anything else
const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(look) : null;
function watch(box) {
  if (ro) ro.observe(box); let t = 0;
  box.addEventListener('scroll', () => { soon(); clearTimeout(t); t = setTimeout(() => { if (!box.isConnected || box._down) return; const to = atOf(box) * stepOf(box); if (Math.abs(to - posOf(box)) > 3) turnTo(box, atOf(box)); }, 160); }, { passive: true });
  box.addEventListener('touchstart', () => { box._down = true; }, { passive: true }); for (const e of ['touchend', 'touchcancel']) box.addEventListener(e, () => { box._down = false; box.dispatchEvent(new Event('scroll')); }, { passive: true });
  // a mouse wheel turns the leaves, one at a time
  let last = 0; box.addEventListener('wheel', e => { if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || countOf(box) < 2 || (e.target.closest && e.target.closest('textarea, select'))) return; e.preventDefault(); const now = Date.now(); if (now - last < 420 || Math.abs(e.deltaY) < 4) return; last = now; turnTo(box, atOf(box) + Math.sign(e.deltaY)); }, { passive: false });
}
// (a theme's picture that comes into its room, theme-tiles.js: nothing on the page changes its place, and measuring all the leaves for each of them was most of the work)
const aPicture = m => m.type === 'childList' && m.target.classList.contains('tp-one');
export function watchPages() { const app = document.getElementById('app'); mo = new MutationObserver(ms => { if (!ms.every(aPicture)) look(); }); mo.observe(app, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'open'] }); window.addEventListener('resize', look); if (document.fonts && document.fonts.ready) document.fonts.ready.then(look); look(); }

// The same choice as a small "Aa", for the screens that have no settings: the start page, "Set up your team" and a team's phone in the lesson
// (css/play.css: .aa-pick; the words themselves grow by css/base.css, .large, and css/phone-fit.css). One tap makes the letters larger, one more
// makes them as they were; the page is only drawn again, so nothing that was typed or picked is lost.
export const lettersButton = () => html`<button type="button" class="aa-pick ${large ? 'on' : ''}" aria-pressed="${String(large)}" aria-label="${t('Larger letters')}" title="${t('Larger letters')}" data-onclick="${() => setLarge(!large)}"><span aria-hidden="true" lang="en" dir="ltr">A<b>a</b></span></button>`;

// The choice itself, for Settings and, in its own dress, for the garden's menu.
export const lettersRow = cls => { const say = html`<span><b>${t('Larger letters')}</b><small>${t('Everything is bigger and the pages scroll. Only on this phone or computer.')}</small></span>`, box = html`<input type="checkbox" role="switch" ${large ? 'checked' : ''} data-onchange="${() => setLarge(!large)}">`;
  return cls ? html`<label class="${cls}">${box}<i class="hb-sw" aria-hidden="true"></i>${say}</label>` : html`<label class="cg-switch stg-row">${say}${box}<i aria-hidden="true"></i></label>`; };
