// Shared parts of the homework mini-games: mixing, progress dots, the finish screen,
// small form helpers and forgiving readers for pasted text.
// words: class
// (what a student sees while playing goes through t(); the teacher's side, the forms in Students' work, their parse problems and
// check() sentences, goes through tl() from i18n-lead.js, so it lands in the lead pack: a student's phone never fetches it)

import { html, raw, invalidate, arr } from '../ui.js';
import { icon, burst } from '../icons.js';
import { t, tn } from '../i18n.js';
import { tl } from '../i18n-lead.js';

export { html, arr, icon };

export const MAX_JSON = 6000;

// ---------- text ----------

export const str = v => String(v == null ? '' : v);
export const clean = v => str(v).replace(/\s+/g, ' ').trim();
export const norm = v => clean(v).toLowerCase();
export const lines = text => str(text).split(/\r?\n/);
export const unbullet = s => s.replace(/^\s*(?:[-*•]|\d{1,2}[.)]|[a-dA-D][.)])\s+/, '').trim();

// Splits "left = right" at the first =, or failing that at " - ", " : " or ":".
export function splitPair(line) {
  const s = str(line);
  for (const sep of ['=', ' – ', ' — ', ' - ', ':']) {
    const i = s.indexOf(sep);
    if (i > 0) return [clean(s.slice(0, i)), clean(s.slice(i + sep.length))];
  }
  return null;
}

export const tooBig = data => JSON.stringify(data).length > MAX_JSON;
export const BIG = () => tl('This is too long to save. Make it a little shorter or split it into two games.');

// ---------- mixing ----------

export function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
  return a;
}

// Mixed so that it is never already in the right order (when it can be helped).
export function mixed(n) {
  const id = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return id;
  for (let k = 0; k < 8; k++) { const p = shuffle(id); if (p.some((x, i) => x !== i)) return p; }
  return id.slice(1).concat(0);
}

// ---------- the round ----------

// A fresh state for a round, keeping the page's own values (best, and anything it added).
export function fresh(game, data, keep) {
  const s = game.begin(data);
  s.data = data;
  s.r = Math.random();
  s.tries = 0;
  if (keep && keep.best != null) s.best = keep.best;
  return s;
}

// Starts again in place, because the page keeps the same state object.
export function again(game, state) {
  const prev = state.best == null ? null : (typeof state.best === 'object' ? +state.best.n : +state.best);
  const got = state.end ? state.end.n : null;
  const best = got == null ? state.best : Math.max(prev == null || isNaN(prev) ? 0 : prev, got);
  // Only our own keys are reset (every game's begin() names all it uses), so the page's own stay.
  Object.assign(state, fresh(game, state.data, null), { end: null });
  if (best != null) state.best = best;
}

// Something that happens a moment later (a wrong answer clearing, the next question).
// Ignored if the round has been restarted in the meantime.
export function later(state, ms, fn) {
  const r = state.r;
  setTimeout(() => { if (state.r === r) { fn(); invalidate(); } }, ms);
}

// The end of a round: tells the page once.
export function finish(state, done, n, of) {
  if (state.end) return;
  state.end = { n, of };
  if (typeof done === 'function') { try { done({ n, of }); } catch (e) { console.error(e); } }
}

export const starCount = (n, of) => (!of ? 3 : n / of >= 0.85 ? 3 : n / of >= 0.5 ? 2 : 1);

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>';

const WORDS = () => [t('Good effort!'), t('Well done!'), t('Excellent!')];
const LINES = () => [t('Play again to get more right first time.'), t('Most of them right first time.'), t('Every one right first time.')];

// The finish screen: stars, the count, the best so far, and Play again.
export function endScreen(game, state) {
  const { n, of } = state.end, k = starCount(n, of);
  const b = state.best == null ? null : typeof state.best === 'object' ? state.best : { n: +state.best, of };
  const bn = b && !isNaN(b.n) ? b.n : null;
  const line = k === 3 && n === of ? LINES()[2] : k >= 2 ? LINES()[1] : LINES()[0];
  const right = tn(of, '{n} of {all} right first time', '{n} of {all} right first time', { n: '{n}', all: of }).split('{n}');
  return html`<div class="gm-end" data-key="end${state.r}">
    <div class="gm-stars" aria-label="${tn(k, '{n} of 3 stars', '{n} of 3 stars')}">
      ${[0, 1, 2].map(i => html`<span class="gm-star ${i < k ? 'on' : ''}" style="--i:${i}">${raw(STAR)}</span>`)}
      ${burst(14, 7)}
    </div>
    <h2>${WORDS()[k - 1]}</h2>
    <p class="gm-score">${right[0]}<b>${n}</b>${right.slice(1).join('')}</p>
    ${bn != null ? html`<p class="gm-best">${n > bn ? t('A new best! Before: {n} of {all}', { n: bn, all: b.of || of }) : t('Best: {n} of {all}', { n: bn, all: b.of || of })}</p>` : ''}
    <p class="gm-sub">${line}</p>
    <button type="button" class="btn primary big gm-again" data-onclick="${() => again(game, state)}">${icon('refresh')} ${t('Play again')}</button>
  </div>`;
}

// Progress dots: 'ok' right first time, 'late' got there in the end, 'now' the current one.
export const dots = list => html`<div class="gm-dots" aria-hidden="true">${list.map(d => html`<i class="${d}"></i>`)}</div>`;

// The heading line of a game: an instruction and the dots.
export const top = (say, list) => html`<div class="gm-top"><p class="gm-say">${say}</p>${dots(list)}</div>`;

// ---------- forms (teacher) ----------

export const fld = (label, control, hint) => html`<label class="fld"><span class="fld-l">${label}</span>${control}${hint ? html`<span class="fld-h">${hint}</span>` : ''}</label>`;
export const input = (o, k, ph, changed, max = 120) => html`<input type="text" maxlength="${max}" placeholder="${ph}" value="${o[k] == null ? '' : o[k]}" data-oninput="${e => { o[k] = e.target.value; changed(); }}">`;
export const area = (o, k, ph, changed, rows = 3, max = 1500) => html`<textarea rows="${rows}" maxlength="${max}" dir="auto" placeholder="${ph}" data-oninput="${e => { o[k] = e.target.value; changed(); }}">${o[k] == null ? '' : o[k]}</textarea>`;
export const removeBtn = (list, i, min, changed) => html`<button type="button" class="btn sm ghost" aria-label="${tl('Remove')}" ${list.length <= min ? 'disabled' : ''} data-onclick="${() => { list.splice(i, 1); changed(); }}">${icon('x')}</button>`;
export const addBtn = (list, max, make, label, changed) => (list.length < max ? html`<button type="button" class="btn sm" data-onclick="${() => { list.push(make()); changed(); }}">${icon('plus')} ${label}</button>` : '');

// Every question-like block of a lesson, including the tiles of a Question Board.
export function lessonBlocks(lesson) {
  const out = [];
  for (const b of arr(lesson && lesson.blocks)) {
    if (!b) continue;
    if (b.type === 'board') { for (const c of arr(b.cats)) for (const tile of arr(c && c.tiles)) if (tile) out.push(tile); }
    else out.push(b);
  }
  return out;
}
