// "Find it on the picture": a map or a photo, and a place on it to find. Each team taps the picture on its
// phone. Inside the circle the teacher drew: all points. The closest team also gets all points, and a team
// that came near gets half.
//
// block:  { type: 'spot', question, image, ratio (width / height), spot: { x, y, r }, discuss, seconds, points }
// answer: 'x,y'. Every number is in hundredths of the picture: x and r of its width, y of its height.
// The place itself is never sent before the reveal (blocks.js publicBlock).
import { html, invalidate } from './ui.js';
import { icon } from './icons.js';
import { imgSrc } from './images.js';
import { t, tn } from './i18n.js';
import { tl } from './i18n-lead.js';

export const SIZES = [[4, 'Small'], [7, 'Medium'], [12, 'Large']];
const pct = v => Math.max(0, Math.min(100, Math.round(v * 10) / 10));
export const cleanSpot = s => (s && Number.isFinite(+s.x) && Number.isFinite(+s.y) ? { x: pct(+s.x), y: pct(+s.y), r: Math.max(2, Math.min(30, +s.r || 7)) } : null);
export function tapped(v) {
  const m = /^(\d{1,3}(?:\.\d)?),(\d{1,3}(?:\.\d)?)$/.exec(String((v == null ? '' : v)));
  return m ? { x: pct(+m[1]), y: pct(+m[2]) } : null;
}
// How far a tap is from the middle of the circle, in hundredths of the picture's width.
export function farFrom(b, v) {
  const s = cleanSpot(b.spot), t = tapped(v);
  return s && t ? Math.hypot(t.x - s.x, (t.y - s.y) / (+b.ratio > 0 ? +b.ratio : 1.5)) : Infinity;
}
export const inside = (b, v) => { const s = cleanSpot(b.spot); return !!s && farFrom(b, v) <= s.r; };
// { team: { ok, part, hit } }: ok = in the circle, or the closest of all.
export function spotMarks(b, all) {
  const out = {}, s = cleanSpot(b.spot), far = all.map(([id, a]) => [id, farFrom(b, a && a.v)]), best = Math.min(...far.map(x => x[1]));
  for (const [id, d] of far) { const hit = !!s && d <= s.r, ok = Number.isFinite(d) && (hit || d - best < 0.05); out[id] = { ok, hit, part: ok ? 1 : s && d <= s.r * 2.5 ? 0.5 : 0 }; }
  return out;
}

// The picture's own shape, known as soon as it has loaded.
const shapes = new Map();
export function ratioOf(src) {
  if (!src) return 0;
  if (!shapes.has(src)) {
    shapes.set(src, 0);
    const i = new Image();
    i.onload = () => { shapes.set(src, i.naturalWidth && i.naturalHeight ? i.naturalWidth / i.naturalHeight : 1.5); invalidate(); };
    i.src = src;
  }
  return shapes.get(src);
}

// The picture with what lies on it. o: spot (the circle), dots [{ id, x, y, body, cls }], tap(x, y), cls
export function spotPicture(image, o = {}) {
  const src = imgSrc(image), ratio = ratioOf(src);
  if (!src || !ratio) return html`<div class="sp-wait"><div class="spinner"></div></div>`;
  const s = cleanSpot(o.spot);
  const at = (e, el) => { const r = el.getBoundingClientRect(); if (r.width && r.height) o.tap(pct(((e.clientX - r.left) / r.width) * 100), pct(((e.clientY - r.top) / r.height) * 100)); };
  return html`<div class="sp-pic ${o.cls || ''} ${o.tap ? 'can' : ''}" style="--r:${ratio.toFixed(4)}" ${o.tap ? html`data-onclick="${at}"` : ''}>
    <img src="${src}" alt="${o.alt || t('The picture of this question')}" draggable="false">
    ${s ? html`<i class="sp-ring" style="left:${s.x}%;top:${s.y}%;width:${s.r * 2}%"></i>` : ''}
    ${(o.dots || []).map(d => html`<span class="sp-dot ${d.cls || ''}" data-key="dot-${d.id}" style="left:${d.x}%;top:${d.y}%">${d.body || ''}</span>`)}
  </div>`;
}

// ---------- the phone ----------
// "Make the picture bigger": the picture two and a half times as wide, in a frame the team moves round with a finger (a tap still
// marks the place, a slide only moves the picture). For a wide map that is small on a phone, and for anyone who sees it better large.
// Kept on this phone until it is made smaller again.
let zoomed = false, centring = 0;
const centred = new WeakSet();
// A frame that has just opened is moved so that the team's own mark, or else the circle, or else the middle, is in view. One short
// timer after the drawing, only when the screen was drawn anyway; a frame is moved once, so the team's own moving is never undone.
function centreSoon() {
  if (centring) return;
  centring = setTimeout(() => {
    centring = 0;
    for (const z of document.querySelectorAll('.sp-zoom')) {
      if (centred.has(z)) continue;
      centred.add(z);
      const pic = z.firstElementChild, at = z.querySelector('.sp-dot.me') || z.querySelector('.sp-ring');
      if (!pic) continue;
      const x = at ? parseFloat(at.style.left) / 100 : 0.5, y = at ? parseFloat(at.style.top) / 100 : 0.5;
      z.scrollLeft = x * pic.offsetWidth - z.clientWidth / 2; z.scrollTop = y * pic.offsetHeight - z.clientHeight / 2;
    }
  }, 0);
}
function zoomable(b, pic) {
  if (!ratioOf(imgSrc(b.image))) return pic;
  if (zoomed) centreSoon();
  return html`${zoomed ? html`<div class="sp-zoom" data-key="sp-zoom">${pic}</div>` : pic}
    <button type="button" class="btn sm ghost ph-own sp-zoom-btn" data-onclick="${() => { zoomed = !zoomed; }}">${icon('expand')} ${zoomed ? t('Make the picture smaller') : t('Make the picture bigger')}</button>`;
}
export function spotInput(b, S, waiting, send) {
  const at = tapped(S.draft);
  return html`<div class="ph-stack">
    ${zoomable(b, spotPicture(b.image, { tap: waiting || S.busy ? null : (x, y) => { S.draft = `${x},${y}`; invalidate(); }, dots: at ? [{ id: 'me', ...at, cls: 'me' }] : [], cls: 'sp-p' }))}
    <button type="button" class="btn primary big" ${waiting || S.busy || !at ? 'disabled' : ''} data-onclick="${() => send(S.draft)}">${icon('lock')} ${waiting ? t('Opens soon') : at ? t('Lock in this place') : t('Tap the picture')}</button>
  </div>`;
}
export function spotResult(b, r, rev, answer, big, burst, key) {
  const at = tapped(answer), pts = r && r.d ? tn(r.d, '+{n} point', '+{n} points') : '';
  const head = !r ? big(key, html`<div class="mark no">${icon('clock')}</div>`, t('No answer sent'), '')
    : r.ok ? big(key, html`<div class="mark ok pop">${icon('check')}${burst()}</div>`, r.hit ? t('You found it!') : t('Closest!'), pts)
    : r.d > 0 ? big(key, html`<div class="mark ok">${icon('check')}</div>`, t('Very near'), pts)
    : big(key, html`<div class="mark no">${icon('x')}</div>`, t('Not this time'), '');
  return html`<div class="ph-stack sp-res" data-key="${key}-w">${head}${rev && rev.spot ? zoomable(b, spotPicture(b.image, { spot: rev.spot, dots: at ? [{ id: 'me', ...at, cls: 'me' }] : [], cls: 'sp-p' })) : ''}</div>`;
}

// ---------- the big screen ----------
// teams: [{ id, chip, name, res }] once it is revealed
export function spotStage(b, rev, teams) {
  if (!rev) return html`<div class="pz sp-st">${spotPicture(b.image, { cls: 'sp-s' })}</div>`;
  // Plain dots and a count, never which team tapped where: phones tell each team privately.
  const n = teams.filter(t => t.res.ok).length, of = teams.length;
  return html`<div class="pz sp-st">${spotPicture(b.image, { spot: rev.spot, cls: 'sp-s', dots: teams.map(t => ({ id: t.id, ...(tapped(t.res.v) || {}), cls: 'anon' })).filter(d => d.x != null) })}
    <p class="getready stage-tally">${!of ? t('No answers came in') : !n ? t('No team was close this time') : tn(of, '{n} of {all} team found it or came closest', '{n} of {all} teams found it or came closest', { n: '{n}', all: of }).split('{n}').map((x, k) => (k ? html`<b>${n}</b>${x}` : x))}</p></div>`;
}

// ---------- the remote: where the teams tapped, seen only by the teacher ----------
export const spotPanel = (b, answers, chipOf, shown) => html`<div class="sp-panel">${spotPicture(b.image, { spot: b.spot, cls: 'sp-r', dots: Object.entries(answers || {}).map(([id, a]) => ({ id, ...(tapped(a && a.v) || {}), body: chipOf(id) })).filter(d => d.x != null) })}
  ${shown ? '' : html`<p class="sp-note">${tl('Only you see this until you reveal it.')}</p>`}</div>`;

// ---------- the editor ----------
export function spotFields(b, { fld, area, timing, touch, imageField }) {
  const src = imgSrc(b.image), s = cleanSpot(b.spot), r = s ? s.r : +(b.spot && b.spot.r) || 7;
  return html`
    ${fld(tl('Question'), area(b, 'question', tl('For example: Where is the Red Sea?'), 2))}
    ${imageField(b)}
    ${b.image ? html`<div class="fld"><span class="fld-l">${tl('The right place')}</span>
      <span class="fld-h">${s ? tl('The circle is the right place. Tap somewhere else to move it.') : tl('Tap the picture where the right place is.')}</span>
      ${spotPicture(b.image, { spot: s, cls: 'sp-e', tap: (x, y) => { b.spot = { x, y, r }; b.ratio = Math.round((ratioOf(src) || 1.5) * 1000) / 1000; touch(); invalidate(); } })}
      ${s ? html`<div class="team-btns sp-size" role="group" aria-label="${tl('Size of the circle')}"><span>${tl('Circle')}</span>${SIZES.map(([k]) => html`<button type="button" class="btn sm ${r === k ? 'on' : ''}" aria-pressed="${r === k}" data-onclick="${() => { b.spot = { ...s, r: k }; touch(); }}">${k === 4 ? tl('Small') : k === 7 ? tl('Medium') : tl('Large')}</button>`)}</div>` : ''}</div>` : ''}
    <p class="fld-h">${tl('Teams tap the picture on their phones. A team inside the circle gets all the points, and so does the closest one. A team that came near gets half.')}</p>
    ${timing(b, true)}`;
}
// made-up taps for the preview
export const spotDemo = (b, worth) => {
  const s = cleanSpot(b.spot) || { x: 50, y: 50, r: 7 }, p = (dx, dy) => `${pct(s.x + dx)},${pct(s.y + dy)}`;
  return { d1: { ok: true, hit: true, d: worth, v: p(s.r * 0.4, 2) }, d2: { ok: false, d: Math.round(worth / 10) * 5, v: p(-s.r * 1.7, -5) }, d3: { ok: false, d: 0, v: p(s.x > 50 ? -34 : 34, 10) } };
};
