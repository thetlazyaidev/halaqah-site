// Put in order: tap the items in the right order, first one first.

// words: class
import { html, str, clean, norm, lines, unbullet, tooBig, BIG, mixed, fresh, later, finish, endScreen, top, fld, input, removeBtn, addBtn, lessonBlocks, arr, icon } from './common.js';
import { t } from '../i18n.js';
import { tl } from '../i18n-lead.js';

const MAX = 8;
const playable = data => arr(data && data.items).map(t => str(t).trim()).filter(Boolean).slice(0, MAX);

const game = {
  id: 'order',
  name: 'Put in order',      // English: the title a game gets when the teacher gives none (saved), and the key of nm() on the student page
  get label() { return tl('Put in order'); },      // its name on the teacher's pages
  get blurb() { return tl('Tap the items in the right order, first one first. Up to {n} items.', { n: MAX }); },
  blank: () => ({ q: '', items: ['', '', ''] }),
  get pasteHelp() { return [tl('From smallest to biggest:'), '1. ' + tl('Seed'), '2. ' + tl('Sapling'), '3. ' + tl('Tree')].join('\n'); },

  form(data, changed) {
    if (!Array.isArray(data.items)) data.items = ['', '', ''];
    return html`<div class="gm-form">
      ${fld(tl('Instruction (optional)'), input(data, 'q', tl('For example: From smallest to biggest'), changed, 120))}
      <div class="fld"><span class="fld-l">${tl('Items, in the right order')}</span>
        ${data.items.map((t, i) => html`<div class="opt-row"><span class="tag">${i + 1}</span>
          <input type="text" maxlength="80" placeholder="${tl('Item {n}', { n: i + 1 })}" value="${t}" data-oninput="${e => { data.items[i] = e.target.value; changed(); }}">
          ${removeBtn(data.items, i, 3, changed)}</div>`)}
        ${addBtn(data.items, MAX, () => '', tl('Add an item'), changed)}
        <span class="fld-h">${tl('Type them in the right order. Students see them mixed up.')}</span>
      </div>
    </div>`;
  },

  // One item per line, in the right order. A first line ending in : or ? is the instruction.
  // from: the line before the first one (Paste the week counts on).
  parse(text, from = 0) {
    const items = [], problems = [];
    let q = '';
    lines(text).forEach((line, k) => {
      const t = line.trim();
      if (!t) return;
      if (!q && !items.length && /[:?]$/.test(t)) { q = t.replace(/:$/, ''); return; }
      if (items.length >= MAX) { problems.push(tl('line {n}: at most {max} items; the rest were left out.', { n: from + k + 1, max: MAX })); return; }
      items.push(unbullet(t));
    });
    if (items.length < 3) problems.push(tl('Give at least three items, one on each line.'));
    while (items.length < 3) items.push('');
    return { data: { q, items }, problems };
  },

  check(data) {
    if (playable(data).length < 3) return tl('Add at least three items, in the right order.');
    if (tooBig(data)) return BIG();
    return '';
  },

  fromLesson(lesson) {
    for (const b of lessonBlocks(lesson)) {
      if (b.type !== 'order') continue;
      const items = arr(b.items).map(t => str(t).trim()).filter(Boolean);
      if (items.length >= 3) return { q: clean(b.question), items: items.slice(0, MAX) };
    }
    return null;
  },

  size: data => playable(data).length,
  start: data => fresh(game, data),

  begin(data) {
    const items = playable(data);
    return { items, q: clean(data && data.q), mix: mixed(items.length), placed: [], missed: {}, oops: null, k: 0 };
  },

  view(s, done) {
    if (s.end) return endScreen(game, s);
    const of = s.items.length, at = s.placed.length;
    const tap = i => {
      if (s.placed.indexOf(i) >= 0 || at >= of) return;
      s.tries++;
      if (norm(s.items[i]) === norm(s.items[at])) {
        s.placed.push(i); s.oops = null;
        if (s.placed.length === of) later(s, 700, () => finish(s, done, s.items.filter((_, j) => !s.missed[j]).length, of));
      } else {
        s.missed[at] = true; s.oops = i; s.k++;
        later(s, 550, () => { s.oops = null; });
      }
    };
    const dotsList = s.items.map((_, j) => (j < at ? (s.missed[j] ? 'late' : 'ok') : j === at ? 'now' : ''));
    return html`<div class="gm gm-order">
      ${top(s.q || t('Tap them in the right order'), dotsList)}
      ${at ? html`<ol class="gm-line">${s.placed.map((i, j) => html`<li class="gm-tile ok gm-in" data-key="p${i}" dir="auto"><b class="tag ${s.missed[j] ? 'gold' : 'ok'}">${j + 1}</b><span>${s.items[i]}</span></li>`)}</ol>` : ''}
      ${at < of ? html`<p class="gm-next">${at ? t('And next?') : t('Which comes first?')}</p>
      <div class="gm-opts">${s.mix.filter(i => s.placed.indexOf(i) < 0).map(i => html`<button type="button" class="gm-tile ${s.oops === i ? 'no' : ''}" dir="auto"
        data-key="m${i}${s.oops === i ? 'x' + s.k : ''}" data-onclick="${() => tap(i)}"><span>${s.items[i]}</span></button>`)}</div>` : html`<p class="gm-yes">${icon('check')} ${t('All in order!')}</p>`}
      <div class="gm-foot">${s.oops != null ? html`<p class="gm-hint" data-key="w${s.k}">${t('Not that one yet.')}</p>` : ''}</div>
    </div>`;
  },
};

export default game;
