// The ready themes as small title slides, a hundred at once: "Choose a theme" (theme-pick.js) and Customize > Themes (view-themes.js).
//
// Drawing them all in one go made the page stand still. So the buttons with their names, and the room for every picture in the theme's own
// colours, are there at once; with the next frame come the pictures that can be seen, all together (one at a time each of them had the page
// styled, laid out and painted again: a second of stutter for nine pictures), a few less where the last ones took long; then, a few at a
// time, those of the page beside it. Nothing moves when a picture comes:
// its room is kept. Only what can be seen and the page beside it (or a screen below) is drawn; the rest waits until the pages are turned: a hundred
// pictures that nobody looks at kept a phone busy for seconds after every tap on "Themes".
// The lists are data-keep: a redraw of the page leaves them alone, and choosing a theme changes only the two buttons concerned.
// The work is one short timer after another, only until those pictures are there: it ends with the last of them, when the list is left,
// and while the app is hidden (coming back goes on with it). While some wait, a turn of the pages is listened to, and nothing else.
import { html, raw } from './ui.js';
import { THEMES, shotStyle, allDrawings, isWaiting, isBare, onDrawings } from './themes.js';
import { themeShot } from './mytheme.js';
import { icon } from './icons.js';
import { leafOf } from './pages.js';

const specs = new Map();      // id of a list -> what the last drawing of the page said about it
let asked = false, worn = false;

// One list. list: [[key, theme], ...]. title: the words on every slide (none: the theme's name). current: the theme that is worn; undefined: nothing
// is chosen here. A tap is not handled here: the page puts data-onclick on something around the list and asks keyAt(event) which theme it was.
export function tileGrid(id, list, { title = '', current } = {}) {
  specs.set(id, { list, title, current });
  soon();
  return html`<div class="tp-grid" data-key="g-${id}" data-keep data-tiles="${id}"></div>`;
}
const soon = () => { if (!asked) { asked = true; Promise.resolve().then(() => tend()); } };      // (when the page has been drawn, before it is seen)
// The next drawing of "Choose a theme" stands on the page that holds the worn theme.
export const showWorn = () => { worn = true; soon(); };
export function keyAt(e) { const b = e.target.closest && e.target.closest('[data-tiles] .tp-one'); return b ? b.getAttribute('data-key') : ''; }

const wrap = document.createElement('template');
const nodeOf = markup => { wrap.innerHTML = String(markup); return wrap.content.firstElementChild; };

// The button before its picture is there: the theme's two background colours in the same room, and nothing of the page's own pattern.
const shell = (k, th, s) => html`<button type="button" class="tp-one" data-key="${k}" ${s.current === undefined ? '' : raw('aria-pressed="false"')}><span class="shot tm-prev" aria-hidden="true" style="--bg1:${th.bg1};--bg2:${th.bg2};--pattern:none;--scene:none"><span class="preview"></span></span><span class="tp-name" ${s.current === undefined ? '' : raw('dir="auto"')}>${th.name}</span></button>`;

function tend(all) {
  asked = false;
  let fresh = false, given = 0, more = false;
  for (const box of document.querySelectorAll('[data-tiles]')) {
    const s = specs.get(box.getAttribute('data-tiles'));
    if (!s) continue;
    if (!box.firstChild) { box._title = s.title; box._list = s.list.map(([k, th]) => String(shell(k, th, s))); fresh = true; }
    // Five lists on one page (Customize > Themes): the first dozen buttons come with the page, the rest of the hundred with the next frame.
    if (box._list) { const some = worn || all || !box._list.length ? box._list.length : Math.max(0, 12 - given); given += Math.min(some, box._list.length); wrap.innerHTML = box._list.splice(0, some).join(''); box.appendChild(wrap.content); fresh = true; if (box._list.length) more = true; else box._list = null; }
    if (!box._list && box._on !== s.current) { mark(box, box._on, false); mark(box, s.current, true); box._on = s.current; }
  }
  if (worn) { worn = false; const on = document.querySelector('.tp .tp-one.on'); if (on) leafOf(on); }
  if (fresh) { allDrawings(); begin(); }
  if (more) requestAnimationFrame(() => setTimeout(() => tend(true), 0));
}
// Another theme was chosen: its button says so at once, before the page is drawn again (view-editor.js wear).
export function showPick(key) {
  for (const box of document.querySelectorAll('[data-tiles]')) {
    const s = specs.get(box.getAttribute('data-tiles')); if (!s || box._list || box._on === key) continue;
    mark(box, box._on, false); mark(box, key, true); box._on = s.current = key;
  }
}
function mark(box, key, on) {
  const b = key && [...box.children].find(x => x.getAttribute('data-key') === key);
  if (!b) return;
  b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
  const name = b.querySelector('.tp-name'), tick = name.querySelector('.ic');
  if (tick) tick.remove();
  if (on) name.insertBefore(nodeOf(icon('check')), name.firstChild);
}

// ---------- the pictures ----------
let queue = [], timer = 0, frame = 0, seen = 12, beside = 4, began = 0, ofSeen = false;      // seen, beside: how many at once, of those that can be seen and of the others

// The slide of one theme. With the same words on every slide only the first is worked out; the others are copies of it in other colours.
let model = null, modelOf = null;
// The same picture out of half as many parts, because every part of every small slide is worked out again whenever a theme is put on: the
// lines of the rosette are one line, and the empty progress bar is left out.
function slim(n) {
  for (const svg of n.querySelectorAll('.rosette svg')) {
    let d = '';
    for (const x of svg.children) {
      if (x.tagName === 'polygon') d += 'M' + x.getAttribute('points').trim().split(/\s+/).join('L') + 'Z';
      else if (x.tagName === 'circle') { const [cx, cy, r] = ['cx', 'cy', 'r'].map(k => +x.getAttribute(k)); d += `M${cx + r},${cy}A${r},${r} 0 1 1 ${cx - r},${cy}A${r},${r} 0 1 1 ${cx + r},${cy}Z`; } else { d = ''; break; }
    }
    if (d) svg.innerHTML = `<path d="${d}"/>`;
  }
  const bar = n.querySelector('.st-prog'); if (bar) bar.remove();
  return n;
}
function shotOf(key, title) {
  if (!title) return slim(nodeOf(themeShot(key, THEMES[key].name)));
  if (modelOf !== title) { model = slim(nodeOf(themeShot(key, title))); modelOf = title; }
  const n = model.cloneNode(true); n.setAttribute('style', shotStyle(key)); return n;
}
// (a theme whose drawings are still on their way keeps its two colours for that moment; if they cannot be fetched, it is shown without them)
function draw(q) { q.done = true; if (isWaiting(q.key)) return; q.el._bare = isBare(q.key); const old = q.el.querySelector('.shot'); if (old) old.replaceWith(shotOf(q.key, q.title)); }

const scroller = el => el.closest('.tp-body, .pgs-in') || document.scrollingElement || document.documentElement;
// How far a button is from what can be seen (0: it can be seen), without asking the page to lay itself out again: its place was read once.
// at: where each list stands now, read once for all of them.
const standing = () => { const at = new Map(); for (const q of queue) if (!at.has(q.box)) at.set(q.box, [q.box.scrollLeft, q.box.scrollTop]); return at; };
const away = (q, at) => { const [l, t] = at.get(q.box), x = q.x - l, y = q.y - t, v = q.view; return Math.max(0, x - v.right + 4, v.left + 4 - x - q.w) + Math.max(0, y - v.bottom, v.top - y - q.h); };
const close = (d, q) => d < Math.max(q.view.right - q.view.left, 320);      // (the next page, or the next screen)
// What can be seen of a list: its own window in the page, or the whole screen.
const viewOf = box => { const all = { left: 0, top: 0, right: innerWidth, bottom: innerHeight }; if (box === document.scrollingElement || box === document.documentElement) return all;
  const r = box.getBoundingClientRect(); return { left: Math.max(0, r.left), top: Math.max(0, r.top), right: Math.min(innerWidth, r.right), bottom: Math.min(innerHeight, r.bottom) }; };

// How wide the slides of a list are is measured once for the whole list and told to all of them (--tw, css/mytheme.css): when each slide
// measured itself (a container), laying out nine of them took twice as long. Watched, so that a turned phone or a wider window is right too.
const widths = window.ResizeObserver ? new ResizeObserver(list => { for (const e of list) sized(e.target); }) : null;
function sized(box) {
  const shot = box.querySelector('.shot'), w = shot ? parseFloat(getComputedStyle(shot).width) : 0;
  if (w > 0 && box._w !== w) { box._w = w; box.style.setProperty('--tw', w + 'px'); box.classList.add('sized'); }
}

function begin() {
  stop();
  queue = []; const views = new Map();
  for (const el of document.querySelectorAll('[data-tiles] > .tp-one')) {
    const old = el.querySelector('.preview'); if (!old || (old.firstChild && !(el._bare && !isBare(el.getAttribute('data-key'))))) continue;      // its picture is there
    const r = el.getBoundingClientRect(), box = scroller(el); if (!views.has(box)) views.set(box, viewOf(box));
    queue.push({ el, key: el.getAttribute('data-key'), title: el.parentNode._title, box, view: views.get(box), x: r.left, y: r.top, w: r.width, h: r.height, done: false });
  }
  if (widths) for (const box of document.querySelectorAll('[data-tiles]')) { sized(box); widths.observe(box); }
  const at = standing();
  for (const q of queue) { const [l, t] = at.get(q.box); q.x += l; q.y += t; }
  began = 0;
  next();
}
let again = 0;
onDrawings(() => { if (document.querySelector('[data-tiles]')) anew(); });
const stop = () => { clearTimeout(timer); cancelAnimationFrame(frame); timer = frame = 0; };
let heard = false;
const anew = () => { if (!again) again = requestAnimationFrame(() => { again = 0; begin(); }); };
function hear(on) { if (on !== heard) { heard = on; const f = on ? 'addEventListener' : 'removeEventListener'; document[f]('scroll', next, { capture: true, passive: true }); window[f]('resize', anew); } }
// The next few, once what was drawn last is on the screen.
function next() {
  if (timer || frame) return;
  queue = queue.filter(q => !q.done && q.el.isConnected);
  hear(!!queue.length);
  if (!queue.length) { model = modelOf = null; return; }
  if (document.hidden) return;
  frame = requestAnimationFrame(() => { frame = 0; timer = setTimeout(some, 0); });
}
function some() {
  timer = 0;
  if (document.hidden) return;
  const now = performance.now(), took = began ? now - began : 0;
  if (took && ofSeen) seen = took > 260 ? Math.max(4, seen >> 1) : took < 130 ? Math.min(24, seen + 4) : seen;
  else if (took) beside = took > 90 ? Math.max(1, beside - 1) : took < 45 ? Math.min(8, beside + 1) : beside;
  const at = standing(), all = queue.map(q => [away(q, at), q]).filter(([d, q]) => close(d, q)).sort((a, b) => a[0] - b[0]);
  if (!all.length) { began = 0; return; }      // (what is left waits for a turn of the pages)
  ofSeen = !all[0][0];
  const near = ofSeen ? all.filter(([d]) => !d).slice(0, seen) : all.slice(0, beside);
  began = now;
  for (const [, q] of near) draw(q);
  next();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else { began = 0; next(); } });
