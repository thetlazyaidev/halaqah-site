// Celebrations: a short moment of delight when a student ticks a task, finishes a day,
// finishes a week or reaches a milestone in the garden. Only for the eye (and a short buzz on
// phones that have one): no sound. Petals and eight-pointed stars only: no people, no animals.
//
//   celebrate('tick', { from: element or { x, y } })            about 0.9 s, where the tick was
//   celebrate('day', { title })                                  about 1.8 s, a shower of petals
//   celebrate('week', { title, line })                           about 3.5 s, the big one; a tap closes it
//   celebrate('milestone', { title, line })                      about 2.5 s; a tap closes it
//
// Each call gives back a Promise that settles when the celebration is over (it never fails).
// Ticks burst at once; the other three wait for one another, so several can be asked for
// together and they play in turn (at most four in a row: more are let go). Everything sits on
// document.body, outside #app, so a re-render of the page cannot cut it short. Someone who has
// asked their device for less movement gets the words only, fading in and out, and no buzz.
import { raw } from './ui.js';
import { starPts, ngon } from './geometry.js';

const MS = { tick: 900, day: 1800, week: 3500, milestone: 2500 };
const BUZZ = { tick: 14, day: [12, 60, 18], week: [18, 70, 18, 70, 36], milestone: [14, 60, 26] };
const DEG = Math.PI / 180;
// The same "chance" every time, so a celebration always looks the same.
const rnd = (i, k) => { let h = (Math.imul(i + 1, 374761393) + Math.imul(k + 1, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
// petals in rose, blush, pale gold and leaf green; stars in gold (the colours are made in css/celebrate.css)
const TINTS = { petal: ['--cele-rose', '--cele-blush', '--cele-pale', '--cele-rose', '--cele-leaf'], star: ['--accent-hi', '--accent', '--cele-pale'] };

const el = (tag, cls, css) => { const e = document.createElement(tag); e.className = cls; if (css) e.style.cssText = css; return e; };
const words = (tag, cls, text) => { const e = el(tag, cls); e.textContent = String(text).slice(0, 120); return e; };
const piece = (shape, i, css) => el('i', `cele-p cele-${shape}`, `${css};--c:var(${TINTS[shape][i % TINTS[shape].length]})`);

// The seal: a gilded rosette around an eight-pointed star, with a tick. No writing on it.
const SEAL = (() => {
  const dots = Array.from({ length: 16 }, (_, i) => { const a = i * 22.5 * DEG; return `<circle class="cs-h" cx="${(60 + 40.5 * Math.cos(a)).toFixed(1)}" cy="${(60 + 40.5 * Math.sin(a)).toFixed(1)}" r="1.5"/>`; }).join('');
  return `<svg class="cele-svg" viewBox="0 0 120 120" aria-hidden="true"><polygon class="cs-a" points="${starPts(60, 60, 20, 59, 53.5)}"/><circle class="cs-b" cx="60" cy="60" r="49.5"/>`
    + `<circle class="cs-l" cx="60" cy="60" r="45.6"/>${dots}<polygon class="cs-l" points="${ngon(60, 60, 4, 34, 0)}"/><polygon class="cs-l" points="${ngon(60, 60, 4, 34, 45)}"/>`
    + `<polygon class="cs-a" points="${starPts(60, 60, 8, 25, 17.4, 22.5)}"/><path class="cs-t" d="M49.5,60.5 L57,68 L71,52.5"/></svg>`;
})();

// The seal on its own, for a page that wants to show it (for example "Week complete").
export const sealMark = () => raw(`<span class="cele-mark">${SEAL}</span>`);

// Where a burst starts: the middle of an element, a point on the screen, or the middle of the screen.
function point(from) {
  if (from && typeof from.getBoundingClientRect === 'function') { const r = from.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  if (from && isFinite(from.x) && isFinite(from.y)) return { x: +from.x, y: +from.y };
  return { x: innerWidth / 2, y: innerHeight / 2 };
}

const SHOW = {
  // a ring, a flash, and petals and little stars flying out from where the tick was
  tick(root, o) {
    const at = point(o.from), hub = el('span', 'cele-at', `left:${at.x.toFixed(1)}px;top:${at.y.toFixed(1)}px`);
    hub.appendChild(el('i', 'cele-ring'));
    hub.appendChild(el('i', 'cele-ring cele-ring2'));
    hub.appendChild(el('i', 'cele-flash'));
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * 360 + (rnd(i, 1) - .5) * 16, far = 40 + rnd(i, 2) * 64;
      hub.appendChild(piece(i % 3 === 1 ? 'star' : 'petal', i, `--dx:${(Math.cos(a * DEG) * far).toFixed(1)}px;--dy:${(Math.sin(a * DEG) * far - 12).toFixed(1)}px;--r:${Math.round((rnd(i, 3) - .5) * 460)}deg;--d:${(rnd(i, 4) * .09).toFixed(2)}s;--z:${(8 + rnd(i, 5) * 9).toFixed(1)}px`));
    }
    root.appendChild(hub);
  },
  // petals drift down across the screen, with a few words on a small plate
  day(root, o) {
    root.appendChild(el('i', 'cele-dawn'));
    for (let i = 0; i < 34; i++) {
      root.appendChild(piece(i % 5 === 2 ? 'star' : 'petal', i, `left:${(((i * 7) % 34 + rnd(i, 1)) / 34 * 100).toFixed(1)}%;top:${(-10 + rnd(i, 2) * 36).toFixed(1)}%;--dx:${((rnd(i, 3) - .5) * 90).toFixed(0)}px;--dy:${(34 + rnd(i, 4) * 30).toFixed(0)}vh;--r:${Math.round((rnd(i, 5) - .5) * 540)}deg;--d:${(rnd(i, 6) * .5).toFixed(2)}s;--t:${(1.05 + rnd(i, 7) * .25).toFixed(2)}s;--z:${(9 + rnd(i, 8) * 10).toFixed(1)}px`));
    }
    if (o.title) {
      const say = el('div', 'cele-say'), plate = el('div', 'cele-plate');
      plate.appendChild(el('i', 'cele-gem'));
      plate.appendChild(words('b', 'cele-title', o.title));
      say.appendChild(plate);
      root.appendChild(say);
    }
  },
  // light spreads from the middle, stars and petals rise, and a seal stamps in over the words
  week(root, o) {
    const back = el('div', 'cele-back');
    back.appendChild(el('i', 'cele-rays'));
    back.appendChild(el('i', 'cele-light'));
    root.appendChild(back);
    for (let i = 0; i < 40; i++) {
      root.appendChild(piece(i % 2 ? 'star' : 'petal', i, `left:${(((i * 11) % 40 + rnd(i, 1)) / 40 * 100).toFixed(1)}%;--dx:${((rnd(i, 2) - .5) * 120).toFixed(0)}px;--dy:${(-48 - rnd(i, 3) * 60).toFixed(0)}vh;--r:${Math.round((rnd(i, 4) - .5) * 620)}deg;--d:${(.15 + rnd(i, 5) * 1.35).toFixed(2)}s;--t:${(1.5 + rnd(i, 6) * .7).toFixed(2)}s;--z:${(8 + rnd(i, 7) * 12).toFixed(1)}px`));
    }
    const mid = el('div', 'cele-mid'), seal = el('div', 'cele-seal');
    seal.innerHTML = SEAL;                               // our own drawing, no words from anyone
    seal.appendChild(el('i', 'cele-shine'));
    mid.appendChild(el('i', 'cele-shock'));
    mid.appendChild(seal);
    root.appendChild(mid);
    if (o.title) root.appendChild(words('b', 'cele-title', o.title));
    if (o.title || o.line) root.appendChild(el('i', 'cele-rule'));
    if (o.line) root.appendChild(words('span', 'cele-line', o.line));
  },
  // a card opens with a glow behind it
  milestone(root, o) {
    root.appendChild(el('div', 'cele-back'));
    const wrap = el('div', 'cele-mid'), card = el('div', 'cele-card');
    wrap.appendChild(el('i', 'cele-halo'));
    for (let i = 0; i < 12; i++) {
      const a = i * 30 + 14, far = 46 + (i % 3) * 6;
      wrap.appendChild(piece('star', i, `left:calc(50% + ${(Math.cos(a * DEG) * far * .95).toFixed(1)}%);top:calc(50% + ${(Math.sin(a * DEG) * far * 1.3).toFixed(1)}%);--d:${(.45 + rnd(i, 1) * .85).toFixed(2)}s;--z:${(9 + rnd(i, 2) * 10).toFixed(1)}px;--r:${Math.round(rnd(i, 3) * 90)}deg`));
    }
    const gem = el('span', 'cele-badge');
    gem.innerHTML = SEAL;
    card.appendChild(gem);
    if (o.title) card.appendChild(words('b', 'cele-title', o.title));
    if (o.line) card.appendChild(words('span', 'cele-line', o.line));
    wrap.appendChild(card);
    root.appendChild(wrap);
  },
};

// For someone who has asked their device for less movement: the words only, on a quiet plate.
function quiet(root, o) {
  if (!o.title && !o.line) return false;
  const card = el('div', 'cele-card');
  if (o.title) card.appendChild(words('b', 'cele-title', o.title));
  if (o.line) card.appendChild(words('span', 'cele-line', o.line));
  root.appendChild(card);
  return true;
}

// Draws one celebration and settles when it is over. It never fails: this is decoration, and
// nothing that waits for it may be held up by it.
function play(level, o) {
  return new Promise(done => {
    let root = null;
    try {
      if (!document.body || document.hidden) { done(); return; }
      const big = level === 'week' || level === 'milestone', still = calm();
      root = el('div', `cele cele-${level}${still ? ' cele-calm' : ''}`);
      if (level === 'tick') root.setAttribute('aria-hidden', 'true'); else root.setAttribute('role', 'status');
      if (still) { if (!quiet(root, o)) { done(); return; } } else SHOW[level](root, o);
      document.body.appendChild(root);
      // a short buzz, only once the person has touched the page (a browser refuses it before that)
      try { const ua = navigator.userActivation; if (!still && navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(BUZZ[level]); } catch (e) { /* this phone has no buzz */ }
      let over = false, timer = 0;
      const key = e => { if (e.key === 'Escape') end(); };
      const gone = () => { document.removeEventListener('keydown', key); if (root.parentNode) root.parentNode.removeChild(root); done(); };
      const end = () => {
        if (over) return;
        over = true;
        clearTimeout(timer);
        if (!big && !still) { gone(); return; }
        root.classList.add('cele-out');                  // the big ones fade away
        setTimeout(gone, 340);
      };
      if (big) { root.addEventListener('click', end); document.addEventListener('keydown', key); }   // a tap, or Escape, closes the big ones
      timer = setTimeout(end, (still ? Math.max(1600, MS[level]) : MS[level]) - (big || still ? 340 : 0));
    } catch (e) {
      if (root && root.parentNode) root.parentNode.removeChild(root);
      done();
    }
  });
}

let line = Promise.resolve(), waiting = 0;

export function celebrate(level, opts) {
  const kind = Object.prototype.hasOwnProperty.call(MS, level) ? level : 'tick', o = opts && typeof opts === 'object' ? opts : {};
  if (typeof document === 'undefined') return Promise.resolve();
  if (kind === 'tick') return play(kind, o);             // ticks never wait: several can burst at once
  if (waiting >= 4) return Promise.resolve();            // more than a few in a row would only hold the page up
  waiting++;
  const turn = line.then(() => play(kind, o)).then(() => { waiting--; });
  line = turn;
  return turn;
}
