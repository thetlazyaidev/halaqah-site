// Match the pairs: tap a word, then its partner.

// words: class
import { html, str, clean, lines, unbullet, splitPair, tooBig, BIG, mixed, fresh, later, finish, endScreen, top, input, removeBtn, addBtn, lessonBlocks, arr, icon } from './common.js';
import { t } from '../i18n.js';
import { tl } from '../i18n-lead.js';

const MAX = 8;
const newPair = () => ({ a: '', b: '' });
const playable = data => arr(data && data.pairs).filter(p => p && clean(p.a) && clean(p.b)).map(p => ({ a: str(p.a).trim(), b: str(p.b).trim() })).slice(0, MAX);

const game = {
  id: 'match',
  name: 'Match the pairs',      // English: the title a game gets when the teacher gives none (saved), and the key of nm() on the student page
  get label() { return tl('Match the pairs'); },      // its name on the teacher's pages
  get blurb() { return tl('Tap a word, then its partner, for example a word and its meaning. Up to {n} pairs.', { n: MAX }); },
  blank: () => ({ pairs: [newPair(), newPair(), newPair()] }),
  // the Arabic words stay as they are; their meanings in the teacher's language
  get pasteHelp() { return ['Sabr = ' + tl('Patience'), 'Shukr = ' + tl('Thankfulness'), 'Tawbah = ' + tl('Turning back to Allah ﷻ')].join('\n'); },

  form(data, changed) {
    if (!Array.isArray(data.pairs)) data.pairs = [newPair(), newPair()];
    return html`<div class="gm-form fld"><span class="fld-l">${tl('Pairs: each word with its partner')}</span>
      ${data.pairs.map((p, i) => html`<div class="pair-row"><span class="tag">${i + 1}</span>
        ${input(p, 'a', tl('Word'), changed, 60)}${input(p, 'b', tl('Its partner'), changed, 60)}${removeBtn(data.pairs, i, 2, changed)}</div>`)}
      ${addBtn(data.pairs, MAX, newPair, tl('Add a pair'), changed)}
    </div>`;
  },

  // One pair per line: word = partner. from: the line before the first one (Paste the week counts on).
  parse(text, from = 0) {
    const pairs = [], problems = [];
    lines(text).forEach((line, k) => {
      const t = unbullet(line);
      if (!t) return;
      const p = splitPair(t);
      if (!p || !p[0] || !p[1]) { problems.push(tl('line {n}: put = between the word and its partner.', { n: from + k + 1 })); return; }
      if (pairs.length >= MAX) { problems.push(tl('line {n}: at most {max} pairs; the rest were left out.', { n: from + k + 1, max: MAX })); return; }
      pairs.push({ a: p[0], b: p[1] });
    });
    while (pairs.length < 2) pairs.push(newPair());
    return { data: { pairs }, problems };
  },

  check(data) {
    const n = playable(data).length;
    if (n < 2) return tl('Add at least two pairs, with both sides filled in.');
    if (arr(data.pairs).some(p => p && (clean(p.a) ? !clean(p.b) : !!clean(p.b)))) return tl('One of the pairs is missing a side.');
    const seen = {};
    for (const p of playable(data)) for (const side of ['a', 'b']) {
      const k = side + clean(p[side]).toLowerCase();
      if (seen[k]) return tl('"{word}" is there twice. Make each one different.', { word: p[side] });
      seen[k] = 1;
    }
    if (tooBig(data)) return BIG();
    return '';
  },

  fromLesson(lesson) {
    let best = null;
    for (const b of lessonBlocks(lesson)) {
      if (b.type !== 'match') continue;
      const pairs = arr(b.pairs).filter(p => p && clean(p.a) && clean(p.b)).map(p => ({ a: str(p.a).trim(), b: str(p.b).trim() }));
      if (pairs.length >= 2 && (!best || pairs.length > best.length)) best = pairs;
    }
    return best ? { pairs: best.slice(0, MAX) } : null;
  },

  size: data => playable(data).length,
  start: data => fresh(game, data),

  begin(data) {
    const pairs = playable(data);
    return { pairs, left: mixed(pairs.length), right: mixed(pairs.length), selL: null, selR: null, first: null, matched: {}, missed: {}, oops: null, k: 0 };
  },

  view(s, done) {
    if (s.end) return endScreen(game, s);
    const of = s.pairs.length, have = Object.keys(s.matched).length;
    const tap = (side, i) => {
      if (s.matched[i] || s.oops) return;
      if (side === 'L') { s.selL = s.selL === i ? null : i; } else { s.selR = s.selR === i ? null : i; }
      if (s.selL == null || s.selR == null) { s.first = s.selL != null ? 'L' : s.selR != null ? 'R' : null; return; }
      s.tries++;
      if (s.selL === s.selR) {
        s.matched[i] = true; s.selL = s.selR = null; s.first = null;
        if (Object.keys(s.matched).length === of) later(s, 650, () => finish(s, done, s.pairs.filter((_, j) => !s.missed[j]).length, of));
      } else {
        s.missed[s.first === 'R' ? s.selR : s.selL] = true;
        s.oops = { L: s.selL, R: s.selR }; s.k++;
        later(s, 600, () => { s.oops = null; s.selL = s.selR = null; s.first = null; });
      }
    };
    const tile = (side, i) => {
      const p = s.pairs[i], ok = s.matched[i], sel = side === 'L' ? s.selL === i : s.selR === i, no = s.oops && s.oops[side] === i;
      return html`<button type="button" class="gm-tile ${ok ? 'ok gm-gone' : ''} ${sel ? 'sel' : ''} ${no ? 'no' : ''}" dir="auto"
        data-key="${side}${i}${no ? 'x' + s.k : ''}${ok ? 'v' : ''}" ${ok ? 'disabled' : ''} data-onclick="${() => tap(side, i)}"><span>${side === 'L' ? p.a : p.b}</span></button>`;
    };
    const dotsList = s.left.map(i => (s.matched[i] ? (s.missed[i] ? 'late' : 'ok') : s.missed[i] ? 'miss' : ''));
    return html`<div class="gm gm-match">
      ${top(have === of ? t('All matched!') : s.selL != null || s.selR != null ? t('Now tap its partner') : t('Tap a word, then its partner'), dotsList)}
      <div class="gm-cols">
        <div class="gm-col">${s.left.map(i => tile('L', i))}</div>
        <div class="gm-col">${s.right.map(i => tile('R', i))}</div>
      </div>
      <div class="gm-foot">${s.oops ? html`<p class="gm-hint" data-key="w${s.k}">${t('Not those two. Try again.')}</p>` : have && have < of ? html`<p class="gm-yes" data-key="y${have}">${icon('check')} ${t('{n} of {all}', { n: have, all: of })}</p>` : ''}</div>
    </div>`;
  },
};

export default game;
