// Where a slide's picture stands. Without `at` the slide is laid out by itself, as before. With
// at = { x, y, w } (hundredths of the slide: its left edge, its top edge, its width) the picture stands
// exactly there on the big screen, and the words make room on the side with the most space.
// In the lesson builder it is dragged on the preview itself; the gold corner changes its size.
import { html, invalidate } from './ui.js';
import { tl } from './i18n-lead.js';

const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v * 2) / 2));
export function cleanAt(at) {
  if (!at || typeof at !== 'object' || ![at.x, at.y, at.w].every(v => typeof v === 'number' && Number.isFinite(v))) return null;
  const w = num(at.w, 10, 100);
  return { x: num(at.x, 0, 100 - w), y: num(at.y, 0, 90), w };
}

export const PLACES = [['left', 'Left', { x: 0, y: 14, w: 44 }], ['right', 'Right', { x: 56, y: 14, w: 44 }], ['middle', 'Middle', { x: 28, y: 34, w: 44 }], ['corner', 'Corner', { x: 74, y: 0, w: 26 }]];
// The places' names on the builder's buttons, in the teacher's language (PLACES keeps the English).
const placeName = k => (k === 'left' ? tl('Left') : k === 'right' ? tl('Right') : k === 'middle' ? tl('Middle') : tl('Corner'));
export const placeNamed = word => { const p = PLACES.find(x => x[0] === word); return p ? { ...p[2] } : null; };

// How the slide is laid out for such a picture: the figure's place, and the room left for the words.
export function placing(at) {
  const right = at.x + at.w, words = at.x >= 34 ? `margin-right:${100 - at.x + 3}%` : right <= 66 ? `margin-left:${right + 3}%` : '';
  return { fig: `left:${at.x}%;top:${at.y}%;width:${at.w}%;max-height:${100 - at.y}%`, words, side: words ? '' : at.y > 24 ? 'up' : 'down' };
}

// The buttons and the size under the picture in the lesson builder.
export function placeField(b, touch) {
  const at = cleanAt(b.at), is = p => !!at && at.x === p.x && at.y === p.y && at.w === p.w;
  const put = p => { if (p) b.at = { ...p }; else delete b.at; touch(); };
  return html`<div class="fld"><span class="fld-l">${tl('Where the picture stands')}</span>
    <div class="seg pic-place"><button type="button" class="${at ? '' : 'on'}" aria-pressed="${!at}" data-onclick="${() => put(null)}">${tl('By itself')}</button>
      ${PLACES.map(([k, , p]) => html`<button type="button" class="${is(p) ? 'on' : ''}" aria-pressed="${is(p)}" data-onclick="${() => put(p)}">${placeName(k)}</button>`)}</div>
    ${at ? html`<label class="pic-size"><span>${tl('Size')}</span><input type="range" min="10" max="100" step="1" value="${at.w}" aria-label="${tl('Size of the picture')}" data-oninput="${e => { b.at = cleanAt({ ...at, w: +e.target.value }); touch(); }}"></label>` : ''}
    <span class="fld-h">${tl('Or drag the picture on the preview to any spot, and pull its gold corner to change its size. Phones always show it under the heading.')}</span></div>`;
}

// Dragging on the preview. picture() gives the selected slide; touch() saves. Returns a function that stops listening.
export function dragPictures(picture, touch) {
  let d = null;
  const down = e => {
    const fig = e.target.closest && e.target.closest('.ed-prev .s-slide figure'), b = fig && picture();
    if (!b || !b.image || (e.button != null && e.button > 0)) return;
    const s = fig.closest('.s-slide').getBoundingClientRect(), img = fig.querySelector('img'), r = img && img.getBoundingClientRect();
    if (!r || !s.width || !r.width) return;
    e.preventDefault();
    const was = cleanAt(b.at) || cleanAt({ x: (r.left - s.left) / s.width * 100, y: (r.top - s.top) / s.height * 100, w: r.width / s.width * 100 });
    d = { b, id: e.pointerId, px: e.clientX, py: e.clientY, s, was, h: r.height / s.height * 100, size: !!e.target.closest('.s-grip'), moved: false };
  };
  const move = e => {
    if (!d || e.pointerId !== d.id) return;
    const dx = (e.clientX - d.px) / d.s.width * 100, dy = (e.clientY - d.py) / d.s.height * 100;
    if (!d.moved && Math.abs(e.clientX - d.px) + Math.abs(e.clientY - d.py) < 4) return;
    d.moved = true;
    if (d.size) { const most = Math.min(100 - d.was.x, d.was.w * (100 - d.was.y) / Math.max(1, d.h)); d.b.at = cleanAt({ ...d.was, w: Math.max(10, Math.min(most, d.was.w + dx)) }); }
    else {
      let x = Math.max(0, Math.min(100 - d.was.w, d.was.x + dx)); const y = Math.max(0, Math.min(Math.max(0, 100 - d.h), d.was.y + dy));
      if (Math.abs(x + d.was.w / 2 - 50) < 1.5) x = 50 - d.was.w / 2;      // it settles in the middle when it is nearly there
      d.b.at = cleanAt({ x, y, w: d.was.w });
    }
    invalidate();
  };
  const up = e => { if (!d || e.pointerId !== d.id) return; const did = d.moved; d = null; if (did) { touch(); invalidate(); } };
  document.addEventListener('pointerdown', down); document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); };
}
