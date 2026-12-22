// A lesson in another language, for the teacher to look through and change.
//   #/lead/words/ID, #/lead/words/ID/MAKER   the lesson part by part: each line in English and, under it, a box with its translation; an
//                                            answer teams type is a line too, its words parted by " / "
// Opened from the lesson builder ("Translations") and from "Translate this lesson" ("Look", say-sheet.js, which chooses the language first).
// The lesson and its words are read once, when the page opens. A box is saved when it is left (saveLine in lesson-say.js, with the checks of
// a pasted reply); typing only remembers the words (QUIET: no redraw), and a redraw always gives a box back what stands in it.
// The page is in the teacher's own language; only the boxes follow the language chosen. Nothing here runs by itself.
// words: lead
import { html, invalidate, arr, raw, QUIET } from './ui.js';
import { t, lang, dirOf } from './i18n.js';
import { db } from './db.js';
import { wearMine } from './wear.js';
import { icon } from './icons.js';
import { wayBack } from './logo.js';
import { typeLabel } from './blocks.js';
import { tvName } from './lesson-help.js';
import { WORD_LANGS } from './lesson-words.js';
import { partsOf, missingIn, saveLine } from './lesson-say.js';
import { nameLost, notAllah } from './say-names.js';
import { lessonAt, wordsAt, withAt } from './lessons.js';

const KEEP = 'halaqah-words-lang';      // the language last looked at, on this device (say-sheet.js writes it too)
const EN = raw(' lang="en"');
let S = null, queue = Promise.resolve();

// by: the maker of a lesson another teacher lets you change (PLAN.md B2). It opens only while the maker lets you, as the lesson builder does.
export async function enter(id, by) {
  const maker = by && by !== db.uid() ? by : '', mine = { id, by: maker, tail: maker ? '/' + maker : '', lesson: undefined, W: {}, langs: [], c: '', parts: [], lines: [], rows: {}, wide: 34 };
  S = mine;
  wearMine();
  await read(mine);
}
// Reads the lesson and its words. What stands unsaved in a box stays there, as long as the lesson still has its line.
async function read(mine) {
  let l = null;
  const words = db.get(wordsAt(mine.id, mine.by || undefined)); words.catch(() => {});      // (asked for together with the lesson; a refusal counts only below, when there is a lesson)
  try {
    const got = await Promise.all([mine.by ? db.get(withAt(mine.id, db.uid(), mine.by)) : true, db.get(lessonAt(mine.id, mine.by || undefined))]);
    l = got[0] === true ? got[1] : null;
  } catch (err) { if (!mine.by) throw err; console.warn(err); }
  const W = l && typeof l === 'object' ? await words : null;
  mine.W = W && typeof W === 'object' ? W : {};
  mine.lesson = l && typeof l === 'object' ? l : null;
  mine.parts = partsOf(mine.lesson); mine.lines = [].concat(...mine.parts.map(p => p.lines));
  mine.no = new Map(arr(mine.lesson && mine.lesson.blocks).map((b, i) => [b && b.id, i + 1]));
  mine.kept = arr(mine.lesson && mine.lesson.blocks).some(b => b && (b.type === 'ayah' || b.type === 'memorise' || b.asis === true));
  mine.langs = WORD_LANGS.filter(c => mine.W[c] && typeof mine.W[c] === 'object' && Object.keys(mine.W[c]).length);
  if (mine.langs.indexOf(mine.c) < 0) {
    let was = ''; try { was = localStorage.getItem(KEEP); } catch (e) { /* the first one then */ }
    mine.c = [was, lang()].concat(mine.langs).find(c => mine.langs.indexOf(c) >= 0) || '';
  }
  mine.wide = Math.max(18, Math.floor((Math.min(innerWidth, 820) - 70) / 8.5));      // about how many letters a box holds in one row
}
// A box still being written in when the page is left (the phone's own way back) is saved too. Gives back a promise: done when all is saved.
export function leave() {
  for (const key of Object.keys(S ? S.rows : {})) { const r = S.rows[key]; if (r.typed !== undefined && r.fresh) save(S, r.c, r.x, r.typed); }
  return queue;
}

// ---------- one box ----------

// rows[LANG/KEY]: { c, x: the line, typed: what stands in the box while it is not the saved words, fresh: written since the last save, state: 'busy' | 'ok' | 'flag' | 'no' | 'lost' | 'off', why }
const wordsAtRow = (mine, c, x) => { const v = mine.W[c] && mine.W[c][x.k]; return typeof v === 'string' ? v : ''; };
const rowOf = (mine, c, x) => mine.rows[c + '/' + x.k] || (mine.rows[c + '/' + x.k] = { c, x });
const tidy = s => s.replace(/\s+/g, ' ').trim();

function write(c, x, e) { const r = rowOf(S, c, x); r.typed = e.target.value; r.fresh = true; if (r.state === 'ok') r.state = ''; return QUIET; }
function left(c, x, e) {
  const r = rowOf(S, c, x);
  if (tidy(e.target.value) !== wordsAtRow(S, c, x)) return save(S, c, x, e.target.value);
  if (r.state !== 'busy') undo(r);
}
function undo(r) { r.typed = undefined; r.fresh = false; r.state = r.why = ''; }
// One after the other, so that the stamp on the lesson is always made from the words as they are.
function save(mine, c, x, text, anyway) {
  const r = rowOf(mine, c, x), turn = r.turn = (r.turn || 0) + 1;
  r.typed = text; r.state = 'busy'; r.why = ''; r.fresh = false;
  const run = queue.then(async () => {
    let a = null;
    try { a = await saveLine(mine.id, mine.by, c, x.k, text, { looks: [nameLost], drop: notAllah, anyway }); } catch (err) { console.warn(err); }
    if (a && a.saved) { const d = mine.W[c] || (mine.W[c] = {}); if (a.text) d[x.k] = a.text; else delete d[x.k]; }
    if (r.turn !== turn) return;      // changed again meanwhile: that save says how it went
    const more = r.typed !== text;      // (being written in again)
    r.state = !a ? 'off' : a.saved ? 'ok' : a.flag ? 'flag' : a.why ? 'no' : 'lost';
    r.why = !a ? '' : a.saved ? a.left.join('; ') : a.flag || a.why || (a.gone ? 'gone' : 'changed');
    if (!more && (r.state === 'ok' || r.state === 'no')) r.typed = undefined;      // (refused: the old words are back)
    if (more && r.state === 'ok') r.state = '';
  });
  queue = run.catch(err => console.warn(err));
  return run;
}
async function again(mine) {
  const was = mine.rows;
  try { await read(mine); } catch (err) { console.warn(err); return; }
  mine.rows = {};
  for (const x of mine.lines) for (const c of mine.langs) { const r = was[c + '/' + x.k]; if (r && r.typed !== undefined) mine.rows[c + '/' + x.k] = { c, x, typed: r.typed, state: r.state === 'lost' ? '' : r.state, why: r.why, turn: r.turn }; }
}

// What is said under a box.
function note(r) {
  if (!r || !r.state || r.state === 'busy') return '';
  const mine = S, btn = (words, fn) => html`<button type="button" class="btn sm" data-onclick="${fn}">${words}</button>`;
  const back = () => btn(t('Undo'), () => undo(r)), not = why => html`<p><b>${t('Not saved')}</b>: ${why}</p>`;
  switch (r.state) {
    case 'ok': return r.why ? html`<p>${t('Not kept: {list}', { list: r.why })}</p>` : '';
    case 'no': return not(r.why);
    case 'flag': return html`${not(r.why)}${btn(t('Save it anyway'), () => save(mine, r.c, r.x, r.typed, true))}${back()}`;
    case 'off': return html`<p>${t('It could not be saved. Check the connection and try again.')}</p>${btn(t('Try again'), () => save(mine, r.c, r.x, r.typed))}${back()}`;
    default: return r.why === 'gone' ? html`<p>${t('This lesson is not there any more.')}</p>` : html`<p>${t('This line was changed in the lesson meanwhile.')}</p>${btn(t('Read the lesson again'), () => again(mine))}`;
  }
}
// The boxes of a line keep their place in the page whatever is said about them: nothing comes or goes between them (ui.js moves nodes then,
// and the box in use would lose its focus).
function row(x) {
  const c = S.c, r = S.rows[c + '/' + x.k], kept = wordsAtRow(S, c, x), st = r ? r.state : '', id = 'w-' + x.k;
  const size = Math.min(9, Math.max(1, Math.ceil((kept || x.en).length / S.wide)));
  return html`<div class="wl-row ${st === 'flag' || st === 'no' || st === 'lost' || st === 'off' ? 'why' : ''}" data-key="${x.k}">
    <div class="wl-en"><label for="${id}">${x.ans ? html`<i>${t('Teams type:')}</i> ` : ''}<span dir="auto"${EN}>${x.ans ? [x.en].concat(x.also).join(' / ') : x.en}</span></label>
      <span class="wl-st" role="status">${st === 'busy' ? html`<i class="wl-dot" title="${t('Saving…')}"></i>` : st === 'ok' ? html`<i title="${t('Saved')}" aria-label="${t('Saved')}">${icon('check')}</i>` : ''}</span></div>
    <textarea id="${id}" rows="${size}" lang="${c}" dir="${dirOf(c)}" spellcheck="false" data-oninput="${e => write(c, x, e)}" data-onchange="${e => left(c, x, e)}"
      data-onkeydown="${e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.blur(); } return QUIET; }}">${r && r.typed !== undefined ? r.typed : kept}</textarea>
    <div class="wl-note" role="status">${note(r)}</div>
  </div>`;
}
const part = p => html`<section class="card wl-part" data-key="p-${p.id}"><h2>${p.id ? html`<span class="bl-n">${S.no.get(p.id) || ''}</span> ${typeLabel(p.type)}` : t('Lesson name')}</h2>
  ${p.lines.map(row)}</section>`;

// ---------- the page ----------

function choose(c) { S.c = c; try { localStorage.setItem(KEEP, c); } catch (e) { /* only for now */ } }

export function view() {
  if (S.lesson === undefined) return html`<div class="center"><div class="spinner"></div></div>`;
  if (!S.lesson) return html`<div class="lead"><p class="notice">${t('That lesson could not be found.')}</p><a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a></div>`;
  const all = S.lines.length, n = S.c ? all - missingIn(S.lines, S.W, S.c) : 0;
  return html`<div class="lead wl">
    <div class="lh-row">${wayBack('#/lead', t('Teacher dashboard'))}</div>
    <h1><span dir="auto">${S.lesson.title || t('Untitled lesson')}</span></h1>
    ${!S.c ? html`<p class="notice">${t('This lesson has no translation yet.')}</p>` : html`
    <div class="wl-top"><label class="fld"><span class="fld-l">${t('Language')}</span>
        <select data-onchange="${e => choose(e.target.value)}">${S.langs.map(c => html`<option value="${c}" ${c === S.c ? 'selected' : ''}>${tvName(c)}</option>`)}</select></label>
      <b class="wl-n">${n === all ? t('every line') : t('{n} of {all} lines', { n, all })}</b></div>
    <p class="fld-h">${t('An empty box shows in English. “Translate this lesson”, behind the lesson’s three dots on the dashboard, asks an AI for the empty ones.')}
      ${S.lines.some(x => x.ans) ? t('Put “/” between the words that teams may type.') : ''}</p>
    <div data-key="${'in-' + S.c}">${S.parts.map(part)}</div>
    ${S.kept ? html`<p class="fld-h" data-key="kept">${t('Not on this page, because they are never translated: the words of an ayah, a hadith or a du’a, Memorise parts, and parts marked “Keep this part as written”.')}</p>` : ''}`}
  </div>`;
}
