// Unscramble: tap the letters of a word into the right order, with a clue.

// words: class
import { html, str, clean, lines, unbullet, splitPair, tooBig, BIG, mixed, fresh, later, finish, endScreen, top, input, removeBtn, addBtn, lessonBlocks, arr, icon } from './common.js';
import { t } from '../i18n.js';
import { tl } from '../i18n-lead.js';

const MAX = 8, MAXLEN = 14;
const newWord = () => ({ w: '', clue: '' });
const letters = w => Array.from(str(w)).filter(ch => !/\s/.test(ch));
const low = ch => ch.toLowerCase();
const fits = w => { const l = letters(w), n = l.length; return n >= 2 && n <= MAXLEN && l.filter(ch => !/[0-9.,;:!?'"()\-]/.test(ch)).length >= 2; };
const playable = data => arr(data && data.words).filter(x => x && fits(clean(x.w))).map(x => ({ w: clean(x.w), clue: clean(x.clue) })).slice(0, MAX);

const game = {
  id: 'unscramble',
  name: 'Unscramble',      // English: the title a game gets when the teacher gives none (saved), and the key of nm() on the student page
  get label() { return tl('Unscramble'); },      // its name on the teacher's pages
  get blurb() { return tl('The letters of a word are mixed up; tap them into the right order, with a clue. Up to {n} words.', { n: MAX }); },
  blank: () => ({ words: [newWord(), newWord(), newWord()] }),
  get pasteHelp() { return [tl('Patience') + ' = ' + tl('Staying calm when things are hard'), tl('Mercy') + ' = ' + tl('Kindness that forgives'), tl('Ocean') + ' = ' + tl('A very big sea')].join('\n'); },

  form(data, changed) {
    if (!Array.isArray(data.words)) data.words = [newWord()];
    return html`<div class="gm-form fld"><span class="fld-l">${tl('Words, each with a clue')}</span>
      ${data.words.map((x, i) => html`<div class="pair-row"><span class="tag">${i + 1}</span>
        ${input(x, 'w', tl('Word'), changed, 20)}${input(x, 'clue', tl('Clue'), changed, 100)}${removeBtn(data.words, i, 1, changed)}</div>`)}
      ${addBtn(data.words, MAX, newWord, tl('Add a word'), changed)}
      <span class="fld-h">${tl('Words of 2 to {max} letters. Spaces are kept as gaps.', { max: MAXLEN })}</span>
    </div>`;
  },

  // One word per line: word = clue (the clue is optional). from: the line before the first one (Paste the week counts on).
  parse(text, from = 0) {
    const words = [], problems = [];
    lines(text).forEach((line, k) => {
      const t = unbullet(line);
      if (!t) return;
      const p = splitPair(t) || [clean(t), ''];
      if (!fits(p[0])) { problems.push(tl('line {n}: "{word}" should have 2 to {max} letters.', { n: from + k + 1, word: p[0], max: MAXLEN })); return; }
      if (words.length >= MAX) { problems.push(tl('line {n}: at most {max} words; the rest were left out.', { n: from + k + 1, max: MAX })); return; }
      words.push({ w: p[0], clue: p[1] });
    });
    if (!words.length) words.push(newWord());
    return { data: { words }, problems };
  },

  check(data) {
    const all = arr(data && data.words).filter(x => x && (clean(x.w) || clean(x.clue)));
    if (!playable(data).length) return tl('Add at least one word.');
    const bad = all.find(x => !fits(clean(x.w)));
    if (bad) return clean(bad.w) ? tl('"{word}" should have 2 to {max} letters.', { word: clean(bad.w), max: MAXLEN }) : tl('One clue has no word.');
    if (tooBig(data)) return BIG();
    return '';
  },

  // Single-word answers to fill-in-the-blank questions, with the sentence as the clue.
  fromLesson(lesson) {
    const words = [];
    for (const b of lessonBlocks(lesson)) {
      if (b.type !== 'blank' || words.length >= MAX) continue;
      const w = arr(b.answers).map(a => clean(a)).find(Boolean);
      if (!w || /\s/.test(w) || !fits(w)) continue;
      words.push({ w, clue: clean(b.sentence).replace(/_{2,}/, '___') });
    }
    return words.length ? { words } : null;
  },

  size: data => playable(data).length,
  start: data => fresh(game, data),

  begin(data) {
    const words = playable(data);
    return { words, mixes: words.map(x => mixed(letters(x.w).length)), pos: 0, picked: [], hint: 0, phase: null, missed: {}, k: 0 };
  },

  view(s, done) {
    if (s.end) return endScreen(game, s);
    const of = s.words.length, x = s.words[s.pos], ls = letters(x.w), mix = s.mixes[s.pos];
    // The first `n` letters put in place for the student (after a miss, one more each time).
    const placeHint = n => {
      const out = [];
      for (let p = 0; p < n && p < ls.length - 1; p++) {
        const j = mix.find(t => out.indexOf(t) < 0 && low(ls[t]) === low(ls[p]));
        if (j == null) break;
        out.push(j);
      }
      return out;
    };
    const check = () => {
      if (s.picked.length < ls.length) return;
      s.tries++;
      if (s.picked.every((j, p) => low(ls[j]) === low(ls[p]))) {
        s.phase = 'ok';
        later(s, 950, () => {
          s.pos++; s.picked = []; s.hint = 0; s.phase = null;
          if (s.pos >= of) finish(s, done, s.words.filter((_, i) => !s.missed[i]).length, of);
        });
      } else {
        s.phase = 'no'; s.missed[s.pos] = true; s.k++;
        later(s, 750, () => { s.hint++; s.picked = placeHint(s.hint); s.phase = null; });
      }
    };
    const pick = j => { if (s.phase || s.picked.indexOf(j) >= 0) return; s.picked.push(j); check(); };
    const unpick = p => { if (s.phase || p < s.hint) return; s.picked.splice(p, 1); };
    let slot = -1;
    const dotsList = s.words.map((_, i) => (i < s.pos ? (s.missed[i] ? 'late' : 'ok') : i === s.pos ? 'now' : ''));
    return html`<div class="gm gm-unscr">
      ${top(t('Word {n} of {all}', { n: s.pos + 1, all: of }), dotsList)}
      <div class="gm-card gm-in" data-key="c${s.pos}"><p class="gm-clue" dir="auto">${x.clue || t('Put the letters in the right order')}</p></div>
      <div class="gm-slots ${s.phase || ''}" data-key="s${s.pos}${s.phase === 'no' ? 'x' + s.k : ''}${s.phase === 'ok' ? 'v' : ''}" dir="auto">
        ${Array.from(x.w).map(ch => {
          if (/\s/.test(ch)) return html`<span class="gm-space"></span>`;
          slot++;
          const p = slot, j = s.picked[p];
          return j == null ? html`<span class="gm-slot"></span>`
            : html`<button type="button" class="gm-slot full ${p < s.hint ? 'given' : ''}" aria-label="${t('Take back {letter}', { letter: ls[j] })}" data-onclick="${() => unpick(p)}">${ls[j]}</button>`;
        })}
      </div>
      <div class="gm-letters">${mix.map(j => html`<button type="button" class="gm-letter ${s.picked.indexOf(j) >= 0 ? 'used' : ''}" ${s.picked.indexOf(j) >= 0 ? 'disabled' : ''} data-onclick="${() => pick(j)}">${ls[j]}</button>`)}</div>
      <div class="gm-foot">
        ${s.phase === 'ok' ? html`<p class="gm-yes" data-key="y${s.pos}">${icon('check')} ${t('Right!')}</p>`
          : s.phase === 'no' ? html`<p class="gm-hint" data-key="w${s.k}">${t('Not quite. Here is a letter to help.')}</p>`
          : s.picked.length > s.hint ? html`<button type="button" class="btn sm" data-onclick="${() => { s.picked = s.picked.slice(0, s.hint); }}">${icon('refresh')} ${t('Clear')}</button>` : ''}
      </div>
    </div>`;
  },
};

export default game;
