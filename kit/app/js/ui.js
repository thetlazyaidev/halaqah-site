// A very small view layer with no outside libraries.
//
// html`...` builds markup and escapes every value by default, so nothing a student types
// can ever turn into markup. mount() keeps the page in step with the latest markup by
// patching the page in place, which keeps focus, typing and animations intact.
//
// Events: write data-onclick="${fn}" (or oninput, onchange, onsubmit, onkeydown, ondrag...).
// The nearest element with a handler for that event gets it; the page re-renders afterwards.

import { t } from './i18n.js';
class Safe { constructor(s) { this.s = s; } toString() { return this.s; } }

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v).replace(/[&<>"']/g, c => ESC[c]);
export const raw = s => new Safe(String(s));

let handlers = new Map();
let nextId = 0;

function out(v) {
  if (v == null || v === false || v === true) return '';
  if (v instanceof Safe) return v.s;
  if (Array.isArray(v)) return v.map(out).join('');
  if (typeof v === 'function') { const id = 'h' + nextId++; handlers.set(id, v); return id; }
  return esc(v);
}

export function html(strings, ...vals) {
  let s = strings[0];
  for (let i = 0; i < vals.length; i++) {
    // aria-pressed="${on}" and the like must say "true" or "false", or a screen reader hears neither
    const v = typeof vals[i] === 'boolean' && /\saria-[a-z]+="$/.test(strings[i]) ? String(vals[i]) : out(vals[i]);
    s += v + strings[i + 1];
  }
  return new Safe(s);
}

// ---------- rendering ----------

let root = null, viewFn = null, queued = false;
const focused = new WeakSet();
const EVENTS = ['click', 'input', 'change', 'submit', 'keydown', 'dragstart', 'dragover', 'dragleave', 'drop', 'dragend'];

export function mount(el, fn) {
  root = el; viewFn = fn;
  for (const type of EVENTS) root.addEventListener(type, onEvent);
  invalidate();
}

// A tap on a tick box or a switch (or on its label) changes the box first and only tells us with a
// 'change' event a moment later. A redraw in between would put the box back to what the last drawing
// said, and the handler would then read the old value: the switch would seem dead. So after such a tap
// the redraws wait until the tap has been fully worked out.
let hold = false;
function boxOf(t) {
  if (!t || !t.closest) return null;
  const l = t.closest('label'), c = t.matches('input') ? t : l && l.control;
  return c && (c.type === 'checkbox' || c.type === 'radio') ? c : null;
}

// A handler that gives back QUIET has shown its change itself: the page is not drawn again (a colour being slid, view-themes.js).
export const QUIET = Symbol('quiet');
function onEvent(e) {
  if (stands) { if (e.type === 'submit') e.preventDefault(); return; }
  if (e.type === 'click' && !hold && boxOf(e.target)) { hold = true; setTimeout(() => { hold = false; invalidate(); }, 0); }
  const attr = 'data-on' + e.type;
  for (let el = e.target; el && el !== root; el = el.parentNode) {
    const id = el.getAttribute && el.getAttribute(attr);
    if (!id) continue;
    if (e.type === 'submit') e.preventDefault();
    const fn = handlers.get(id);
    if (fn) {
      try { const r = fn(e, el); if (r === QUIET) return; if (r && typeof r.then === 'function') r.then(invalidate, err => { console.error(err); invalidate(); }); }
      catch (err) { console.error(err); }
      invalidate();
    }
    return;
  }
}

export function invalidate() {
  asked = true;
  if (queued || hold) return;
  queued = true;
  Promise.resolve().then(render);
}

// A screen that cannot be drawn says so and offers a way on (it is also drawn again by itself at the next change). The slip itself
// is folded away: only whoever looks after the site needs it.
function crashed(err) {
  handlers.set('crash', () => location.reload());
  return `<div class="crash" role="alert"><p>${esc(t('Something went wrong on this screen.'))}</p><button type="button" data-onclick="crash">${esc(t('Try again'))}</button>
    <details><summary lang="en">Details</summary><pre dir="ltr" lang="en">${esc(err && err.stack || err)}</pre></details></div>`;
}
// The same for what comes from the database by itself: several answers in one moment (the dashboard asks for ten things) are drawn once, with the next frame.
let later = 0;
export function invalidateSoon() { if (!later) later = requestAnimationFrame(() => { later = 0; if (queued || hold) return; queued = true; Promise.resolve().then(render); }); }
// asked: somebody did something since the last drawing. Without it (only answers came), a page whose markup comes out the same as last time is left
// as it stands. After a tap or typing it is always gone through, because a field or a switch may stand differently from what the page says.
let asked = true, before = '';

// ---------- from one page to the next (main.js route) ----------
// standStill(true): the page that is being left stays on the screen as it is, neither drawn anew nor answering, while the next one gets ready:
// a page that is ready within a blink then takes its place at once, with no empty screen in between.
// newPage(): the next drawing takes the old page away as a whole before it puts the new one there. Matching the two piece by piece turned the
// old page's outer box into the new one's first, and the browser laid out all that was still in it once more: a second on a phone.
let stands = false, anew = false;
export function standStill(on) { stands = on; }
export function newPage() { anew = true; }

function render() {
  queued = false;
  if (stands) return;
  if (hold) return;   // a tap on a tick box is still being worked out; its timer redraws
  if (!root || !viewFn) return;
  // while the new page takes the old one's place, a field that goes away with the old one may still say that it was changed: that belongs to
  // the old page's handlers (their numbers begin again for the new page, so it would reach some other button's)
  const old = handlers; handlers = new Map(); nextId = 0;
  let markup;
  try { markup = out(viewFn()); }
  catch (err) { console.error(err); markup = crashed(err); }
  if (!asked && !anew && markup === before) return;
  asked = false; before = markup;
  const t = document.createElement('template');
  t.innerHTML = markup;
  const fresh = handlers; handlers = old;
  try {
    if (anew) { anew = false; for (const el of [...root.children]) if (!el.classList.contains('offline')) el.remove(); }
    syncChildren(root, t.content);
  } finally { handlers = fresh; }
  for (const el of root.querySelectorAll('[data-autofocus]')) {
    if (!focused.has(el)) { focused.add(el); el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch (e) { /* not a text field */ } }
  }
  countUp();
  sheetNow();
}

// ---------- a sheet over the page, with the keyboard ----------
// While a sheet is open (.modal) Tab goes round among what is on it, never to what lies behind; opened with a key it has the focus at once,
// and closed again one stands on the button that opened it. After a tap nothing is moved: a phone would only have more to do.
let over = null, from = null, keys = false;
const topSheet = () => { const all = root ? root.getElementsByClassName('modal') : []; return all.length ? all[all.length - 1] : null; };
function sheetNow() {
  const now = topSheet(), at = document.activeElement;
  if (now === over) return;
  if (now && !over) from = at && at !== document.body ? at : null;
  over = now;
  if (!keys) return;
  if (now) { const s = now.querySelector('.sheet') || now; if (!now.contains(at)) { s.tabIndex = -1; s.focus({ preventScroll: true }); } }
  else if (from && from.isConnected && (!at || at === document.body)) from.focus({ preventScroll: true });
}
if (typeof document !== 'undefined' && document.addEventListener) {
  document.addEventListener('pointerdown', () => { keys = false; }, { capture: true, passive: true });
  document.addEventListener('keydown', e => {
    keys = true;
    const now = e.key === 'Tab' && !e.defaultPrevented ? topSheet() : null; if (!now) return;
    const all = [...now.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex="0"]')].filter(x => !x.disabled && x.tabIndex >= 0 && x.getClientRects().length), i = all.indexOf(document.activeElement);
    if (!all.length) { e.preventDefault(); return; }
    if (e.shiftKey ? i <= 0 : i < 0 ? !now.contains(document.activeElement) : i === all.length - 1) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); }
  }, true);
}

// ---------- numbers that count up ----------
// <b data-count="120" data-keep>120</b> rolls from the number it showed before to the new one.
// data-from says where the very first roll starts; data-pre and data-post are words around the number.
// With the page hidden, or for someone who has asked their device for less movement, it just shows the number.

const still = () => document.hidden || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);

function countUp() {
  for (const el of root.querySelectorAll('[data-count]')) {
    const to = +el.getAttribute('data-count') || 0;
    if (el._to === to) continue;
    const first = el._to == null;
    const from = first ? (el.hasAttribute('data-from') ? +el.getAttribute('data-from') || 0 : to) : el._now;
    const show = n => { el._now = n; el.textContent = (el.getAttribute('data-pre') || '') + n + (el.getAttribute('data-post') || ''); };
    el._to = to;
    cancelAnimationFrame(el._raf);
    if (from === to || still()) { show(to); el.classList.remove('counting'); continue; }
    const t0 = performance.now(), ms = Math.min(1400, 450 + Math.abs(to - from) * 5);
    show(from);
    el.classList.add('counting');
    const step = now => {
      const k = Math.min(1, (now - t0) / ms);
      show(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) el._raf = requestAnimationFrame(step); else el.classList.remove('counting');
    };
    el._raf = requestAnimationFrame(step);
  }
}

// ---------- DOM patching ----------

const keyOf = n => (n.nodeType === 1 ? n.getAttribute('data-key') : null);
const same = (x, y) => x.nodeType === y.nodeType && x.nodeName === y.nodeName && keyOf(x) === keyOf(y);

function syncChildren(a, b) {
  let x = a.firstChild, y = b.firstChild;
  while (y) {
    const next = y.nextSibling;
    if (x && same(x, y)) { syncNode(x, y); x = x.nextSibling; }
    else {
      const k = keyOf(y);
      let found = null;
      if (k != null) for (let s = x; s; s = s.nextSibling) if (keyOf(s) === k && s.nodeName === y.nodeName) { found = s; break; }
      if (found) { a.insertBefore(found, x); syncNode(found, y); }
      else a.insertBefore(y, x);
    }
    y = next;
  }
  while (x) { const n = x.nextSibling; a.removeChild(x); x = n; }
}

// An explanation that opens under its heading with a tap on a small question mark (the remote's cards).
export const tip = body => html`<details class="tip"><summary aria-label="${t('What is this?')}">?</summary><p class="muted">${body}</p></details>`;

// A <details> belongs to the person once it is on the page: whether it is open is never changed by a redraw.
function syncNode(x, y) {
  if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; return; }
  // What the page keeps (data-keep) also keeps what was put on it afterwards: the garden marks its box (gd-host: the caption's size,
  // no pattern moving behind it). A redraw only adds the classes and attributes the template gives.
  const xa = x.attributes, ya = y.attributes, kept = x.nodeType === 1 && x.hasAttribute('data-keep');
  if (!kept) for (let i = xa.length - 1; i >= 0; i--) { const n = xa[i].name; if (!y.hasAttribute(n) && !(n === 'open' && x.nodeName === 'DETAILS') && !(n === 'tabindex' && x === (over && over.querySelector('.sheet')))) x.removeAttribute(n); }
  for (let i = 0; i < ya.length; i++) { const { name, value } = ya[i]; if (name === 'open' && x.nodeName === 'DETAILS') continue; if (kept && name === 'class') { for (const c of y.classList) x.classList.add(c); continue; } if (x.getAttribute(name) !== value) x.setAttribute(name, value); }

  const tag = x.nodeName;
  const typing = document.activeElement === x && !y.hasAttribute('data-force');
  if (tag === 'INPUT') {
    if (x.type === 'checkbox' || x.type === 'radio') { const c = y.hasAttribute('checked'); if (x.checked !== c) x.checked = c; }
    else if (x.type !== 'file') { const v = y.getAttribute('value') || ''; if (x.value !== v && !typing) x.value = v; }
    return;
  }
  if (tag === 'TEXTAREA') { const v = y.value; if (x.value !== v && !typing) x.value = v; return; }
  if (x.hasAttribute('data-keep')) return;
  syncChildren(x, y);
  if (tag === 'SELECT') { const sel = y.querySelector('option[selected]'); if (sel && x.value !== sel.value) x.value = sel.value; }
}

// ---------- countdowns ----------
// The lesson's screens (big screen, team phones, remote) draw a running question again only when what they show changes:
// when the number of seconds shown goes down, or at a moment that matters. (They used to draw the whole page four times a second.)
// nextSecond: the milliseconds until Math.ceil((mark - now) / 1000) changes; Infinity once the mark is past, or with none.
export const nextSecond = (mark, now) => { const d = (+mark || 0) - now; return d > 0 ? d % 1000 || 1000 : Infinity; };
// In between, the time bar (phones) or the ring (big screen) is moved on by itself four times a second, just as those redraws moved it:
// glide(selector, left, put, every) sets --f on what the selector finds to left() (how much of the time is left, 0..1), or does put(el, left()),
// until left() gives null or the selector finds nothing. glide(selector) stops it; glide() stops them all.
// Four times a second, with a CSS transition of a transform in between (the phone bar: the graphics chip moves it), or every(el)
// milliseconds with no transition: a ring moves on by half a screen pixel at a time (stepFor), which looks the same as a glide
// and needs a third of the pictures or fewer.
const gliders = new Map();
export function glide(sel, left, put, every) {
  if (sel == null) { for (const s of [...gliders.keys()]) glide(s); return; }
  clearTimeout(gliders.get(sel)); gliders.delete(sel);
  if (!left) return;
  const set = put || ((el, k) => el.style.setProperty('--f', k.toFixed(4)));
  const beat = () => {
    const k = left(), els = k == null ? [] : document.querySelectorAll(sel);
    if (!els.length) { glide(sel); return; }
    if (!document.hidden && !document.documentElement.hasAttribute('data-reh-off')) for (const el of els) set(el, k);
    gliders.set(sel, setTimeout(beat, every ? every(els[0]) : 250));
  };
  gliders.set(sel, setTimeout(beat, every ? 16 : 250));
}
// How often a ring of this element's width that runs once round in total ms moves on by half a device pixel (16 to 250 ms).
export const stepFor = (el, total, round) => { const w = el.getBoundingClientRect().width * (window.devicePixelRatio || 1) * (round || Math.PI); return Math.max(16, Math.min(250, w > 0 ? total * 0.5 / w : 250)); };

// ---------- pages that open at once ----------
// ahead(load, load, …): the files of the pages that are likely to be opened next are fetched while this page rests, one after another, each once
// in a visit. main.js ends it when the page is left: ahead(). Not on a phone that is told to save data, and not while the app is hidden.
const had = new WeakSet();
let line = [], aheadAt = 0;
export function ahead(...loads) { line = loads.filter(f => !had.has(f)); restThen(900); }
function restThen(ms) { clearTimeout(aheadAt); aheadAt = line.length && !(navigator.connection && navigator.connection.saveData) ? setTimeout(fetchNext, ms) : 0; }
function fetchNext() {
  if (document.hidden) { document.addEventListener('visibilitychange', () => restThen(900), { once: true }); return; }
  const f = line[0], go = () => { if (line[0] !== f) return; line.shift(); had.add(f); Promise.resolve().then(f).catch(() => had.delete(f)).then(() => restThen(80)); };
  if (typeof requestIdleCallback === 'function') requestIdleCallback(go, { timeout: 1500 }); else go();
}
// What stands while the page at the address `to` is being fetched, in place of the empty screen with the turning ring (design-tabs.js, main.js).
export const meanwhile = { to: '', view: null };

// ---------- small helpers ----------

export const rid = () => Math.random().toString(36).slice(2, 10);
export const arr = x => (Array.isArray(x) ? x.filter(v => v != null) : x && typeof x === 'object' ? Object.values(x) : []);
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + 's'}`;

export function timeAgo(ts, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 60) return 'just now';
  if (s < 3600) return plural(Math.round(s / 60), 'minute') + ' ago';
  if (s < 86400) return plural(Math.round(s / 3600), 'hour') + ' ago';
  return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
