// Memorise: the leader pastes a line to learn by heart. The big screen shows it large; on the
// remote, "Hide more" covers about a quarter more of the words each time, and the room recites
// it together, filling the gaps from memory. No phones, no scoring.
//
// The site never writes or changes the text: it is only cut into words at spaces and line
// breaks, and every character is shown exactly as pasted. A covered word keeps its place and
// its width (it is drawn in a see-through colour over a soft bar).
//
// What is covered lives in pub/mem: { id: the block, lv: 0 to 4 quarters, seed: which words }.
import { html, raw, tip } from './ui.js';
import { db } from './db.js';
import { icon, star } from './icons.js';
import { shuffled } from './blocks.js';
import { t } from './i18n.js';
import { tl } from './i18n-lead.js';

export const LEVELS = ['All words showing', 'A quarter covered', 'Half covered', 'Three quarters covered', 'Every word covered'];

const isArabic = s => (String(s).match(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g) || []).length > (String(s).match(/[A-Za-z]/g) || []).length;
const size = (text, steps) => { const n = String(text || '').length; for (const [max, cls] of steps) if (n <= max) return cls; return ''; };

// The text in pieces: words and the spaces between them, nothing added or taken away.
const pieces = text => String(text || '').split(/(\s+)/).filter(s => s !== '');
// A piece that can be covered: one with a letter or a number in it (not a lone mark).
const coverable = s => /[\p{L}\p{N}]/u.test(s);

// Which pieces are covered at level lv (0 to 4) with this seed. Each level covers the
// words of the level before and some more, so "Hide more" never brings a word back.
export function covered(text, lv, seed) {
  const ps = pieces(text), words = ps.map((s, i) => (coverable(s) ? i : -1)).filter(i => i >= 0), n = words.length;
  lv = Math.max(0, Math.min(4, +lv || 0));
  if (!lv || !n) return new Set();
  const k = lv >= 4 ? n : Math.max(1, Math.round((n * lv) / 4));
  return new Set(shuffled(n, String(seed || 'x')).slice(0, k).map(j => words[j]));
}

// The words, with the covered ones as soft bars. On the remote (open) the covered words stay readable.
function words(text, gaps) {
  return pieces(text).map((s, i) => (/\S/.test(s) ? html`<span class="mw ${gaps.has(i) ? 'gap' : ''}">${s}</span>` : s));
}

const stateOf = (p, b) => (p && p.mem && p.mem.id === b.id ? p.mem : { lv: 0, seed: '' });

// ---------- the big screen ----------

export function memStage(b, p) {
  const st = stateOf(p, b), gaps = covered(b.text, st.lv, st.seed), ar = isArabic(b.text);
  const cls = ar ? `arabic ${size(b.text, [[90, 'lg'], [200, 'md'], [360, 'sm'], [1e9, 'xs']])}` : `mem-lat ${size(b.text, [[70, 'lg'], [170, 'md'], [340, 'sm'], [1e9, 'xs']])}`;
  return html`<div class="s-ayah s-mem"><div class="frame">
    <div class="kind">${st.lv ? t('Recite together') : t('Learn by heart')}</div>
    <p class="mem-text ${cls}" dir="auto" ${ar ? raw('lang="ar"') : ''}>${words(b.text, gaps)}</p>
    ${b.translation ? html`<div class="divider">${star()}</div><p class="trans ${size(b.translation, [[160, 'md'], [1e9, 'sm']])}" dir="auto">${b.translation}</p>` : ''}
    ${b.reference ? html`<p class="ref" dir="auto">${b.reference}</p>` : ''}
    ${st.lv ? html`<div class="mem-dots" aria-label="${levelName(+st.lv)}">${[1, 2, 3, 4].map(k => html`<i class="${k <= st.lv ? 'on' : ''}"></i>`)}</div>` : ''}
  </div></div>`;
}

// ---------- the team phone ----------

// words: this phone shows the words (its slides are on, view-play.js), with the same words covered as on the big screen; own: the
// small button that turns them on or off for this phone only (empty when the teacher shows the slides on every phone).
export function memPhone(b, p, big, starMark, words, own) {
  const lf = b.listen ? html`<div class="ph-card listen"><div class="eyebrow">${icon('listen')} ${t('Listen for')}</div><p dir="auto">${b.listen}</p></div>` : '';
  if (words) return html`<section class="ph-big" data-key="mem-${b.id}">${memCard(b, p)}${lf}${own}</section>`;
  return html`<section class="ph-big" data-key="mem-${b.id}">${starMark()}
  <h2>${t('Let\'s recite together')}</h2>
  <p class="hint">${t('Look at the big screen and say the words with everyone. When a word is covered, fill it in from memory.')}</p>
  ${lf}${own}
</section>`;
}
// LEVELS in the phone's own language (also on the big screen and the remote; LEVELS itself stays English for view-portal.js).
const levelName = lv => (lv === 1 ? t('A quarter covered') : lv === 2 ? t('Half covered') : lv === 3 ? t('Three quarters covered') : lv >= 4 ? t('Every word covered') : t('All words showing'));
// The words on a phone, as the big screen shows them: a covered word keeps its place as a soft bar.
function memCard(b, p) {
  const st = stateOf(p, b), gaps = covered(b.text, st.lv, st.seed), ar = isArabic(b.text);
  return html`<div class="ph-card slide ph-mem">
    <div class="eyebrow">${st.lv ? t('Recite together') : t('Learn by heart')}</div>
    <p class="mem-text ${ar ? 'arabic' : 'mem-ph'}" dir="auto" ${ar ? raw('lang="ar"') : ''}>${words(b.text, gaps)}</p>
    ${b.translation ? html`<p dir="auto">${b.translation}</p>` : ''}
    ${b.reference ? html`<p class="hint" dir="auto">${b.reference}</p>` : ''}
    ${st.lv ? html`<div class="mem-dots" aria-label="${levelName(+st.lv)}">${[1, 2, 3, 4].map(k => html`<i class="${k <= st.lv ? 'on' : ''}"></i>`)}</div>` : ''}
  </div>`;
}

// ---------- the leader's remote ----------

const newSeed = () => Math.random().toString(36).slice(2, 8);
const setMem = (code, b, lv, seed) => db.set(`sessions/${code}/pub/mem`, { id: b.id, lv, seed: seed || newSeed() });

// ctx: { code, b, p, act }
export function memPanel({ code, b, p, act }) {
  const st = stateOf(p, b), lv = +st.lv || 0, gaps = covered(b.text, lv, st.seed);
  return html`<section class="card rm-card">
    <div class="rm-where"><span class="eyebrow">${tl('Memorise')}</span><span class="tag ${lv ? 'gold' : ''}">${levelName(lv)}</span></div>
    <div class="rm-mini mem-btns">
      <button class="btn primary" ${lv >= 4 ? 'disabled' : ''} data-onclick="${() => act(() => setMem(code, b, lv + 1, st.seed))}">${icon('eye')} ${tl('Hide more')}</button>
      <button class="btn" ${lv ? '' : 'disabled'} data-onclick="${() => act(() => setMem(code, b, 0, st.seed))}">${tl('Show all')}</button>
      <button class="btn" ${lv && lv < 4 ? '' : 'disabled'} data-onclick="${() => act(() => setMem(code, b, lv, newSeed()))}">${icon('refresh')} ${tl('Shuffle the gaps')}</button>
    </div>
    ${b.text ? html`<p class="rm-mem ${isArabic(b.text) ? 'ar' : ''}" dir="auto">${words(b.text, gaps)}</p>` : html`<p class="muted">${tl('There are no words here yet. Add them in the lesson builder.')}</p>`}
    ${tip(tl('The room recites together. Each “Hide more” covers about a quarter more of the words. You still see every word here, with the covered ones underlined, so that you can prompt.'))}
  </section>`;
}

// ---------- the lesson builder ----------

let preview = 0; // how many quarters the builder's preview covers

export const memDemo = b => ({ id: b.id, lv: preview, seed: 'preview' });

// f: the builder's own form pieces { fld, text, touch }
export const memFields = (b, f) => html`
  ${f.fld(tl('Words to learn by heart'), html`<textarea rows="4" dir="auto" class="${isArabic(b.text || '') ? 'arabic' : ''}" placeholder="${tl('Paste an ayah, a hadith, a du\'a or any line')}" data-oninput="${e => { b.text = e.target.value; f.touch(); }}">${(b.text == null ? '' : b.text)}</textarea>`,
    tl('Paste it from a source you trust. This site never writes or changes these words; it only covers some of them.'))}
  ${f.fld(tl('Translation'), html`<textarea rows="2" dir="auto" placeholder="${tl('Optional')}" data-oninput="${e => { b.translation = e.target.value; f.touch(); }}">${(b.translation == null ? '' : b.translation)}</textarea>`, tl('Optional. It stays showing while words are covered.'))}
  ${f.fld(tl('Reference'), f.text(b, 'reference', tl('Optional. For example: Al-Baqarah 2:153'), 120))}
  <div class="fld"><span class="fld-l">${tl('Preview with words covered')}</span>
    <div class="seg">${[tl('None'), '¼', '½', '¾', tl('All')].map((l, k) => html`<button type="button" class="${preview === k ? 'on' : ''}" data-onclick="${() => { preview = k; }}">${l}</button>`)}</div>
    <span class="fld-h">${tl('During the halaqah, “Hide more” on your remote covers more words each time the room recites it.')}</span></div>`;
