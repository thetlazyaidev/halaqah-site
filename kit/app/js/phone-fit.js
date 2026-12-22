// A team phone's screen fits the phone.
// A screen that fits as it always looked is left exactly as it was. One that is too tall is set tighter, one step at a time (LADDER; the
// steps are classes on .phone, css/phone-fit.css), until it fits: less empty room (f1), then the two rows of the page (the team's name;
// Ask a question and Buzz) become one (f2), then the box to type in and its button (side), then smaller words (f3), with short answers
// two by two (two), then the smallest sizes (f4: words 16 px, buttons 44 px high). A picture, and the round button, take the room that is
// left. A slide that is only read goes the other way first: larger words while they fit (g2, g1). What does not fit even so (over)
// scrolls inside its own place, with the box to type in and the button always on the screen, and the newest clue in view.
// With larger letters (pages.js; the "Aa" of the phone) the words never get smaller: only the empty room goes, and what does not fit scrolls as
// one page, question and answers together, while the button, the box to type in and the round button stay in reach (BIG; phone-fit.css, .large).
// While something is typed ('kb') the room is what is left above the phone's keyboard: the question and the box with its button stand there.
// Nothing runs by itself: it is worked out once after a drawing, before it is shown, and only reads one height when nothing changed.
//   view-play.js: startFit / stopFit (enter, leave), fitClass / fitStyle in the page's markup, and fitSoon() at every drawing.
import { largeLetters } from './pages.js';

const BASE = ['', 'f1', 'f1 f2', 'f1 f2 side', 'f1 f2 f3 side', 'f1 f2 f3 f4 side'], TOP = 'f1 f2 f3 f4 side over';
const LADDER = {
  read: ['g2', 'g1', ...BASE, TOP],
  short: ['', 'f1', 'f1 f2', 'f1 f2 f3 two', 'f1 f2 f3 f4 two', 'f1 f2 f3 f4 side', TOP + ' two', TOP],      // answers of a word or two
  many: [...BASE, 'f1 f2 f3 f4 side two', TOP + ' two', TOP],                                               // other answers, clues, several boxes to type in
  rest: [...BASE, TOP],
};
const BIG = { read: ['g2', 'g1', 'f1 g1', 'f1 f2 g1', 'f1 f2 g1 over'], short: ['', 'f1', 'f1 f2', 'f1 f2 two', 'f1 f2 over'], rest: ['', 'f1', 'f1 f2', 'f1 f2 over'] };
// How much of the room a picture (or the round button) keeps at least, step by step; below that the words give way first.
const PIC = '.ph-card.slide img, .sp-p, .mz-phone .mz-svg, .bz-btn';
const share = c => (c[0] === 'g' ? 1 : c.indexOf('f1') < 0 ? 0.42 : c.indexOf('f2') < 0 ? 0.36 : c.indexOf('f3') < 0 ? 0.3 : c.indexOf('f4') < 0 ? 0.24 : 0.2);

let on = false, key = null, cls = '', pic = 0, clue = '', due = false, kb = false, tall = 0, wide = 0, up = false, offTimer = 0;
export const fitClass = () => cls;
export const fitStyle = () => (pic ? `--pic:${pic}px` : '') + (kb ? `${pic ? ';' : ''}--room:${room()}px` : '');
export function fitSoon() { if (!due && on) { due = true; Promise.resolve().then(() => { due = false; fit(); }); } }      // (after this drawing, before it is seen)

// The height there is to use: the window, or what the keyboard leaves of it.
const vv = typeof window !== 'undefined' && window.visualViewport;
const over = () => parseFloat(document.documentElement.style.getPropertyValue('--kb')) || 0;      // the keyboard laid over the page (keyboard.js)
const above = () => Math.round(Math.min(vv ? vv.height * (vv.scale || 1) : innerHeight, innerHeight - over()));
const room = () => (kb ? (above() < tall - 120 ? above() : Math.round(tall * 0.52)) : innerHeight);      // (until the keyboard says how high it is: about half)

const writes = el => !!el && !!el.closest && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && el.type === 'text')) && !!el.closest('.phone') && !el.closest('.join');
// Short answers: a word or two each, that can stand two by two.
const isShort = list => list.length > 2 && list.every(x => { const s = x.trim(); return s.length <= 16 && s.split(/\s+/).every(w => w.length <= 11); });

function fit() {
  const ph = document.querySelector('.phone'), main = ph && ph.querySelector('.ph-main'), part = main && main.firstElementChild;
  if (!on || !part || !ph.querySelector('.ph-head')) { if (cls || pic) { cls = ''; pic = 0; key = null; if (ph) wear(ph); } return; }
  if (kb && !writes(document.activeElement)) typed(false, true);
  const big = largeLetters();
  // the same question keeps its look from step to step (it only ever gets tighter); every new part starts from the usual look
  const id = (part.dataset.part || part.dataset.key || '') + (kb ? '|kb' : '') + (big ? '|big' : ''), fresh = id !== key;
  const h = room(), least = () => Math.max(h, Math.round(parseFloat(getComputedStyle(ph).minHeight)) || 0), extra = () => ph.offsetHeight - least();      // (the page's own least height may be a hair more than the window)
  if (!fresh && (cls.indexOf('over') >= 0 || extra() <= 0)) return seeNew(ph);
  const answers = [...ph.querySelectorAll('.ph-opt, .ph-order .ph-it')].map(e => e.lastElementChild.textContent), clues = ph.querySelectorAll('.cb-list li').length, boxes = ph.querySelectorAll('.ph-more input').length;
  const steps = big ? BIG[ph.querySelector('.ph-card.slide') ? 'read' : isShort(answers) ? 'short' : 'rest'] : ph.querySelector('.ph-card.slide') ? LADDER.read : isShort(answers) ? LADDER.short : answers.length > 2 || clues > 3 || boxes > 2 ? LADDER.many : LADDER.rest;
  let i = fresh ? (kb ? steps.indexOf('f1 f2') : 0) : Math.max(0, steps.indexOf(cls.replace(/^kb ?/, '')));
  key = id;
  let one = 1e9, two = 1e9;      // how much too high the smallest sizes are, in one column and in two: what scrolls uses the shorter
  for (; i < steps.length; i++) {
    const last = i === steps.length - 1;
    if (steps[i] === 'f1 f2 side' && !ph.querySelector('.ph-one')) continue;      // (nothing to put side by side)
    cls = (kb ? 'kb ' : '') + steps[i]; pic = 0; wear(ph);
    if (steps[i] === TOP + ' two' && two >= one) continue;
    if (steps[i].indexOf('two') >= 0 && broken(ph)) continue;
    const p = ph.querySelector('.sp-zoom') || ph.querySelector(PIC), tooHigh = last ? main.scrollHeight - main.clientHeight : extra();
    if (tooHigh <= 0) break;
    if (steps[i] === 'f1 f2 f3 f4 side') one = tooHigh; else if (/f4.* two/.test(steps[i])) two = tooHigh;
    if (p) {
      const now = Math.round(p.getBoundingClientRect().height), small = Math.min(now, Math.max(p.matches('.bz-btn') ? 150 : 90, h * share(steps[i]))), want = Math.floor(now - tooHigh);
      if (want >= small || last) { pic = Math.max(want, Math.round(small)); wear(ph); if (last || extra() <= 0) break; }
    }
    if (last || (steps[i].indexOf('over') >= 0 && !broken(ph))) break;
  }
  if (fresh) main.scrollTop = 0;
  if (kb) { const r = document.activeElement.getBoundingClientRect(), b = big && ph.querySelector('.ph-more > .btn.big'), foot = b ? b.getBoundingClientRect().top - 6 : main.getBoundingClientRect().bottom; if (r.bottom > foot) main.scrollTop += r.bottom - foot + 6; }
  clue = ''; seeNew(ph);
}
function wear(ph) {
  const c = ('phone ' + cls).trim(), s = fitStyle();
  if (ph.className !== c) ph.className = c;
  if ((ph.getAttribute('style') || '') !== s) ph.setAttribute('style', s);
}
// Two by two only while every word stays whole.
const broken = ph => [...ph.querySelectorAll('.ph-opt > span:last-child, .ph-order .ph-it > span:last-child, .cb-list span')].some(e => e.scrollWidth > e.clientWidth + 1);
// The clue that has just come is brought into view, once.
function seeNew(ph) {
  const li = ph.querySelector('.cb-ph .cb-list li.new'), box = li && li.closest('.cb-ph'), id = li ? key + li.dataset.key + kb : '';
  if (!li || id === clue) return;
  clue = id;
  if (largeLetters()) {      // the whole question scrolls, and the box to type in lies over its foot: the clue goes just above it, or to the top when it is long
    const main = ph.querySelector('.ph-main'), form = ph.querySelector('.ph-ask > form'), r = li.getBoundingClientRect(), m = main.getBoundingClientRect(), foot = (form ? form.getBoundingClientRect().top : m.bottom) - 8;
    if (r.bottom > foot) main.scrollTop += Math.min(r.bottom - foot, r.top - m.top - 8);
    return;
  }
  const r = li.getBoundingClientRect(), b = box.getBoundingClientRect();
  if (box.scrollHeight > box.clientHeight + 1) box.scrollTop += r.top - b.top - 6;      // (or as far as there is: the points stand under it)
}
const again = () => { key = null; fit(); };

// ---------- the keyboard ----------
function typed(yes, quiet) {
  clearTimeout(offTimer); offTimer = 0;
  if (yes === kb) return;
  kb = yes; up = false; document.documentElement.classList.toggle('ph-typing', kb);
  if (!quiet) again();
}
function focusIn(e) {
  if (!writes(e.target)) return;
  clearTimeout(offTimer); offTimer = 0;
  if (kb) return;
  tall = innerHeight; wide = innerWidth;
  // A phone: the screen makes room at once, so that the page has no need to move. Anything with a keyboard of its own is left alone.
  if (matchMedia('(pointer: coarse)').matches) { typed(true); offTimer = setTimeout(() => { if (kb && above() > tall - 120) typed(false); }, 1500); }
}
// (a moment's wait: a tap on the button beside the box leaves the box first, and the button must still be where it was)
function focusOut() { if (kb) { clearTimeout(offTimer); offTimer = setTimeout(() => { if (!writes(document.activeElement)) typed(false); }, 300); } }
function moved() {
  const el = document.activeElement;
  if (innerWidth !== wide) { wide = innerWidth; tall = innerHeight; }      // (turned round)
  if (!kb) { if (writes(el) && tall && above() < tall - 120) { typed(true); up = true; } else if (vv && vv.scale > 1.01) return; else again(); return; }
  if (up && above() >= tall - 120) { typed(false); return; }      // (the keyboard was put away, the box is still chosen)
  if (above() < tall - 120) { up = true; clearTimeout(offTimer); offTimer = 0; again(); if (scrollY || (vv && vv.offsetTop > 1)) window.scrollTo(0, 0); }
}
const loaded = e => { if (e.target && e.target.tagName === 'IMG') again(); };

export function startFit() {
  if (on) return;
  on = true; key = null; cls = ''; pic = 0; kb = false; tall = innerHeight; wide = innerWidth;
  document.addEventListener('focusin', focusIn); document.addEventListener('focusout', focusOut); document.addEventListener('load', loaded, true);
  window.addEventListener('resize', moved); window.addEventListener('halaqah-keyboard', moved); if (vv) vv.addEventListener('resize', moved);
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', again);
}
export function stopFit() {
  on = false; clearTimeout(offTimer); offTimer = 0; kb = false; cls = ''; pic = 0; key = null; document.documentElement.classList.remove('ph-typing');
  document.removeEventListener('focusin', focusIn); document.removeEventListener('focusout', focusOut); document.removeEventListener('load', loaded, true);
  window.removeEventListener('resize', moved); window.removeEventListener('halaqah-keyboard', moved); if (vv) vv.removeEventListener('resize', moved);
  if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener('loadingdone', again);
}
