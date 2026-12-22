// "Clue by clue" (Who am I?): the clues come one at a time, the hardest first. A team may
// try once with every clue, and the earlier it has the answer, the more points it gets.
//
// block:  { type: 'clues', question, clues: ['…'], answers: ['…'], discuss, seconds, points }
// The clues not shown yet never leave the leader's remote: pub.clue = { k, n, list } holds only the ones
// shown so far; priv/clues/BLOCK = { k, at: [time of each] } says later what each team had seen.
//
//   blocks.js     cleanClues, shareAt, seenBy      host.js        cluePub
//   stage.js      clueStage, clueFit               view-play.js   cluePhone
//   view-remote   cluePanel                        view-editor    clueFields, clueDemo
import { html, arr, tip } from './ui.js';
import { icon } from './icons.js';
import { t, tn } from './i18n.js';
import { tl } from './i18n-lead.js';

export const MAX_CLUES = 8;
// A typed answer (FILL IN, CLUE BY CLUE): at most this many accepted answers, each up to 60 letters. 12 (was 8), so that
// an answer fits in English, Arabic, Urdu, Turkish and Somali with the English-letter spellings (settings.js LANGS).
export const ACCEPT_MAX = 12;
export const cleanClues = b => arr(b && b.clues).map(c => String((c == null ? '' : c)).trim()).filter(Boolean).slice(0, MAX_CLUES);

// The share of the points that is left once k of the n clues have been shown.
export const shareAt = (n, k) => (n < 1 ? 1 : Math.max(1, n - Math.max(1, +k || 1) + 1) / n);
export const pointsAt = (worth, n, k) => Math.round(((+worth || 0) * shareAt(n, k)) / 5) * 5;
// How many clues had been shown when an answer was sent.
export const seenBy = (times, at) => Math.max(1, arr(times).filter(t => +t <= (+at || 0)).length);

// What the phones and the big screen may see.
export function cluePub(b, st) {
  const all = cleanClues(b), k = Math.max(1, Math.min(all.length, +(st && st.k) || 1));
  return { k, n: all.length, list: all.slice(0, k) };
}

const rows = (list, fresh) => html`<ol class="cb-list n${Math.min(8, list.length)}">${list.map((c, i) => html`<li class="${i === fresh ? 'new' : ''}" data-key="c${i}"><i>${i + 1}</i><span dir="auto">${c}</span></li>`)}</ol>`;

// The teams that have found it already (host.js clueCheck).
export const clueHave = p => Object.entries((p.clue && p.clue.res) || {}).filter(([, r]) => r && r.ok).map(([id]) => id);

// ---------- making the clues fit the big screen (stage.css, .act.many) ----------
// Up to six clues stand under each other in large words (stage.css, .cb) for as long as that fits (roomy). When it does not, and always
// with seven or eight, the question is set smaller; then the clues stay under each other if that is enough, and else the older ones stand
// two by two (1 2, 3 4, 5 6), the newest across the whole width under them, in the largest of these sizes that fits. How many lines a clue
// takes is worked out from the width of its words (kept, so each is measured once, and off the page: no layout). Everything is in the big
// screen's own unit (--u: a hundredth of its width) and must agree with stage.css.
const MANY = 7;
const SIZES = [['f1', 2.1, 2.9], ['f2', 1.9, 2.6], ['f3', 1.8, 2.5], ['f4', 1.7, 2.4], ['f5', 1.6, 2.2], ['f6', 1.5, 2.1], ['f7', 1.4, 1.9], ['f7 tight', 1.4, 1.9]]; // class, older clues, the newest
let pen = null, penLang = null;
const known = new Map();
// The width of each word at size 1, the width of a space first. head: in the letters of the headings.
function widths(s, head) {
  const root = document.documentElement;
  if (!pen || penLang !== root.lang) {
    pen = document.createElement('canvas').getContext('2d'); penLang = root.lang; known.clear();
    pen.font = '20px ' + (getComputedStyle(root).getPropertyValue('--body').trim() || 'sans-serif');
  }
  const font = head && '600 20px ' + (getComputedStyle(root).getPropertyValue('--head').trim() || 'sans-serif');
  let there = true; try { there = !document.fonts || document.fonts.check(font, s); } catch (err) { /* a browser that cannot say */ }
  const key = head ? (there ? '1 ' : '0 ') + s : s;      // (the headings' own letters may arrive after the page)
  let w = known.get(key);
  if (!w) {
    if (known.size > 100) known.clear();
    const body = pen.font; if (head) pen.font = font;
    known.set(key, w = [' ', ...s.split(/\s+/)].map(x => pen.measureText(x).width / 20));
    pen.font = body;
  }
  return w;
}
function lines(s, size, room, head) {
  const w = widths(String(s || ''), head), full = room / size / 1.01;      // (a hair of room to spare)
  let n = 1, at = 0;
  for (let i = 1; i < w.length; i++) {
    if (at && at + w[0] + w[i] > full) { n++; at = 0; }
    at += (at ? w[0] : 0) + w[i];
    if (at > full) { const more = Math.ceil(at / full) - 1; n += more; at -= more * full; }      // one endless word is broken
  }
  return n;
}
const URDU = () => document.documentElement.lang === 'ur';
const TALL = () => /^(ar|fa|ps|bn|hi|ur)$/.test(document.documentElement.lang);
// The usual look: the labels and the question above the clues (stage.css, .act-q; the sizes xl, lg, md, sm of stage.js) ...
function above(b) {
  const q = String(b.question || ''), size = q.length <= 50 ? 4.6 : q.length <= 110 ? 3.6 : q.length <= 200 ? 2.9 : 2.3;
  return 7.4 + lines(q, size, 64, true) * size * (URDU() ? 1.9 : /^(bn|hi)$/.test(document.documentElement.lang) ? 1.5 : TALL() ? 1.45 : 1.15);
}
// ... and is there room for these clues under each other below it? (.cb and .cb-list)
function roomy(b, head, list, rev, answer) {
  const urdu = URDU();
  const small = list.length > 5 || (list.length === 5 && TALL()), pad = rev ? .25 : small ? .3 : .7, old = rev ? 1.6 : small ? 1.7 : 2.1, fresh = small ? 2.2 : 2.9;
  const row = (c, size) => Math.max(1.445, lines(c, size, 84.1 - 1.46 * size) * (urdu ? 1.45 : 1.25)) * size + 2 * pad + .2;
  const high = list.reduce((h, c, i) => h + (i ? (rev ? .4 : .8) : 0) + row(c, !rev && i === list.length - 1 ? fresh : old), 0)
    + (rev ? lines(answer, 4.5, 83, true) * 5.28 + 4 + (urdu ? 4.6 : 3.5) : urdu ? 4.1 : 4);
  const free = 45.75 - head - high;      // (it may take a little of the empty edge under the page, and touch the line under the clock)
  return free > (b.n < 5 ? -3.6 : -2.3) && (rev || head + Math.max(0, free / 2) > 13.2);
}
function manyFit(b, list, rev, answer) {
  const urdu = URDU(), lh = urdu ? 1.45 : 1.25, tall = urdu ? 1.9 : TALL() ? 1.5 : 1.15;
  const q = String(b.question || ''), qs = q.length <= 50 ? (urdu ? 3.2 : 4) : q.length <= 110 ? 2.9 : 2.3;      // (stage.js: xl, lg, md)
  // What stands above and below the list: the labels and the question (bolder letters: a tenth wider), next to them the clock; then the
  // line under the list, or on the answer screen the answer with "2 of 3 teams got it" beside it, or under it when the answer is long.
  const head = 7.4 + lines(q, qs * 1.1, 64) * qs * tall;
  const room = 45.4 - (rev ? head + lines(answer, 3.74, 83) * 4.1 + 2 + (lines(answer, 3.74, 46) > 1 ? 4.6 : 0) : Math.max(head, 13.9) + 3.8);
  const old = rev ? list : list.slice(0, -1), last = rev ? '' : list[list.length - 1];
  const high = (f, g, one, tight) => {
    const gap = tight ? .4 : .6, row = (c, size, w) => Math.max(1.45, lines(c, size, w - 1.45 * size) * lh) * size + (tight ? .7 : 1);
    let h = rev ? -gap : row(last, g, 86.4);
    for (let i = 0; i < old.length; i += one ? 1 : 2) h += gap + (one || i === old.length - 1 ? row(old[i], f, 86.4) : Math.max(row(old[i], f, 41), row(old[i + 1], f, 41)));
    return h - (tight ? 2.6 : 0);
  };
  if ((b.n < MANY || (!rev && list.length < 5)) && high(2.1, 2.9, true) <= room) return ' one f1';      // under each other, as always
  return ' two ' + (SIZES.find(([c, f, g]) => high(f, g, false, c.length > 2) <= room) || SIZES[SIZES.length - 1])[0];
}
// The classes that make the clues on the screen now fit; '': the usual look does. (Once a clue did not fit in the usual look, the clues
// after it do not go back to it: six stand in smaller rows than five.)
export function clueFit(b, p) {
  const rev = p.step === 'reveal', r = p.reveal || {}, list = arr(rev ? r.clues : p.clue && p.clue.list);
  if (!list.length) return '';
  if (b.n < MANY) {
    const head = above(b);
    if (rev ? roomy(b, head, list, true, r.answer) : list.every((c, i) => roomy(b, head, list.slice(0, i + 1), false))) return '';
  }
  return manyFit(b, list, rev, r.answer);
}

// The big screen. fit: clueFit's classes. teams: the row of teams and how they did (made by stage.js), once the answer is shown.
export function clueStage(b, p, rev, teams, fit) {
  if (rev) {
    const r = p.reveal || {};
    return html`<div class="cb done${fit}"><div class="cb-ans" data-key="ans" dir="auto">${r.answer || ''}</div>${teams}${rows(arr(r.clues), -1)}</div>`;
  }
  const c = p.clue || {}, list = arr(c.list);
  return html`<div class="cb${fit}">${rows(list, list.length - 1)}${teams || ''}${c.k < c.n ? html`<p class="cb-more">${tn(c.n - c.k, '{n} more clue', '{n} more clues')}</p>` : html`<p class="cb-more">${t('That was the last clue')}</p>`}</div>`;
}

// On a team's phone: the clues so far, above the place to type.
export function cluePhone(b, p) {
  const c = p.clue || {}, list = arr(c.list);
  return html`<div class="ph-card cb-ph">${list.length ? rows(list, list.length - 1) : ''}
    <p class="hint">${p.worth ? html`${t('Right now a right answer is worth {n} points.').split('{n}').map((x, i) => (i ? html`<b>${pointsAt(p.worth, c.n, c.k)}</b>${x}` : x))} ` : ''}<span class="cb-once">${t('You can try once with every clue: guess now, or wait for the next one.')}</span></p></div>`;
}

// On the leader's remote: every clue, with a tick on the ones the room has seen.
export function cluePanel(b, p) {
  const all = cleanClues(b), k = p.step === 'ready' ? 0 : p.step === 'reveal' ? all.length : +(p.clue && p.clue.k) || 1;
  return html`<section class="card rm-card"><div class="eyebrow">${tl('The clues')}</div>
    <ol class="cb-rm">${all.map((c, i) => html`<li class="${i < k ? 'on' : ''}"><i>${i < k ? icon('check') : i + 1}</i><span dir="auto">${c}</span>${p.worth ? html`<small>${pointsAt(p.worth, all.length, i + 1)}</small>` : ''}</li>`)}</ol>
    ${tip(tl('The number is what a right answer is worth while that clue is the newest one. Each team can try once with every clue, until it has the answer.'))}</section>`;
}

// The form in the lesson builder.
export function clueFields(b, { fld, area, timing, touch }) {
  if (!Array.isArray(b.clues) || !b.clues.length) b.clues = ['', '', ''];
  const list = (key, max, ph, size, what) => html`${b[key].map((v, i) => html`<div class="opt-row">
      <input type="text" maxlength="${size}" dir="auto" placeholder="${ph(i)}" value="${v}" data-oninput="${e => { b[key][i] = e.target.value; touch(); }}">
      <button type="button" class="btn sm ghost" aria-label="${tl('Remove')}" ${b[key].length <= 1 ? 'disabled' : ''} data-onclick="${() => { b[key].splice(i, 1); touch(); }}">${icon('x')}</button></div>`)}
    ${b[key].length < max ? html`<button type="button" class="btn sm" data-onclick="${() => { b[key].push(''); touch(); }}">${icon('plus')} ${what}</button>` : ''}`;
  return html`${fld(tl('Question'), area(b, 'question', tl('For example: Who am I? Which city is it?'), 1))}
    <div class="fld"><span class="fld-l">${tl('The clues, the hardest first')}</span>${list('clues', MAX_CLUES, i => (i ? tl('Clue {n}', { n: i + 1 }) : tl('Clue 1: the hardest')), 160, tl('Add a clue'))}
      <span class="fld-h">${tl('You show them one at a time from your remote. With every clue a right answer is worth a little less.')}</span></div>
    <div class="fld"><span class="fld-l">${tl('Answers you accept')}</span>${list('answers', ACCEPT_MAX, i => (i ? tl('Another spelling, wording or the Arabic') : tl('The answer shown on the big screen')), 60, tl('Another spelling'))}</div>
    ${timing(b, true, tl('Points on the first clue'))}`;
}

export const clueDemo = b => cluePub(b, { k: Math.min(2, cleanClues(b).length) });
