// Fill the gaps: a passage with words taken out and a bank of words to tap.
// The passage is shown exactly as the teacher gave it (it may be Arabic, right to left).

// words: class
import { html, str, clean, norm, lines, tooBig, BIG, mixed, fresh, later, finish, endScreen, top, fld, area, lessonBlocks, arr, icon } from './common.js';
import { t } from '../i18n.js';
import { tl, tln } from '../i18n-lead.js';

const MAXG = 15, MAXTEXT = 1500;
// Punctuation that stays visible next to a hidden word (Latin and Arabic marks, quotes, brackets).
const PUNCT = '.,;:!?"\'()\\[\\]{}<>،؛؟۔“”‘’«»…–—-';
const EDGE = new RegExp('^([' + PUNCT + ']*)(.*?)([' + PUNCT + ']*)$');
const ARABIC = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/;

// The passage as pieces: { t } plain text, { g } a gap with its word.
export function pieces(data) {
  const text = str(data && data.text), every = +(data && data.every) || 0, out = [];
  if (every >= 2) {
    let w = 0;
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { out.push({ t: part }); continue; }
      w++;
      const m = part.match(EDGE);
      if (w % every === 0 && m && m[2]) {
        if (m[1]) out.push({ t: m[1] });
        out.push({ g: m[2] });
        if (m[3]) out.push({ t: m[3] });
      } else out.push({ t: part });
    }
  } else {
    const re = /\[([^\[\]\n]+)\]/g;
    let at = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > at) out.push({ t: text.slice(at, m.index) });
      if (m[1].trim()) out.push({ g: m[1].trim() }); else out.push({ t: m[0] });
      at = m.index + m[0].length;
    }
    if (at < text.length) out.push({ t: text.slice(at) });
  }
  // Join neighbouring plain pieces; keep at most MAXG gaps (later ones stay as words).
  const joined = [];
  let g = 0;
  for (const p of out) {
    const q = p.g != null && g >= MAXG ? { t: p.g } : p;
    if (q.g != null) g++;
    const last = joined[joined.length - 1];
    if (q.t != null && last && last.t != null) last.t += q.t; else joined.push(q);
  }
  return joined;
}
const gapsOf = data => pieces(data).filter(p => p.g != null).map(p => p.g);
const countRaw = data => (+(data && data.every) >= 2 ? Infinity : (str(data && data.text).match(/\[([^\[\]\n]+)\]/g) || []).length);

const game = {
  id: 'gaps',
  name: 'Fill the gaps',      // English: the title a game gets when the teacher gives none (saved), and the key of nm() on the student page
  get label() { return tl('Fill the gaps'); },      // its name on the teacher's pages
  get blurb() { return tl('A passage with words taken out and a bank of words to tap into the gaps.'); },
  blank: () => ({ text: '', every: 0 }),
  // Square brackets hide a word. A first line "Hide every 4th word" hides every 4th word instead (that line is read in English only).
  get pasteHelp() { return [tl('The [sun] rises in the [east].'), tl('Plants need [water] to grow.'), tl('The [moon] shines at night.')].join('\n'); },

  form(data, changed) {
    const every = +data.every || 0, gaps = gapsOf(data), hideEvery = tl('Hide every {n} word').split('{n}');
    return html`<div class="gm-form">
      ${fld(tl('The text'), area(data, 'text', every ? tl('Paste the text here') : tl('The [sun] rises in the [east].'), changed, 5, MAXTEXT))}
      <div class="fld"><span class="fld-l">${tl('Which words to hide')}</span>
        <div class="seg">
          <button type="button" class="${every ? '' : 'on'}" data-onclick="${() => { data.every = 0; changed(); }}">${tl('Words in [brackets]')}</button>
          <button type="button" class="${every ? 'on' : ''}" data-onclick="${() => { data.every = every || 4; changed(); }}">${tl('Every few words')}</button>
        </div>
        ${every ? html`<label class="gm-every">${hideEvery[0]}<select data-onchange="${e => { data.every = +e.target.value; changed(); }}">${[2, 3, 4, 5, 6, 7, 8].map(n => html`<option value="${n}" ${n === every ? 'selected' : ''}>${n === 2 ? tl('2nd') : n === 3 ? tl('3rd') : tl('{n}th', { n })}</option>`)}</select>${hideEvery.slice(1).join('')}</label>`
          : html`<span class="fld-h">${tl('Put [square brackets] around each word to hide. The text is shown exactly as you type it.')}</span>`}
        <span class="fld-h">${gaps.length ? tln(gaps.length, '{n} gap: {list}', '{n} gaps: {list}', { list: gaps.slice(0, 8).join(', ') + (gaps.length > 8 ? ' ...' : '') }) : tl('No gaps yet.')}</span>
      </div>
    </div>`;
  },

  // from: the line before the first one (Paste the week counts on).
  parse(text, from = 0) {
    const all = lines(text), problems = [];
    let every = 0;
    while (all.length && !all[0].trim()) all.shift();
    const m = all.length && all[0].trim().match(/^(?:hide\s+)?every\s+(\d+)(?:st|nd|rd|th)?(?:\s+words?)?\s*:?$/i);
    if (m) { every = Math.max(2, Math.min(8, +m[1])); all.shift(); }
    const body = all.join('\n').replace(/^\s*\n/, '').replace(/\s+$/, '');
    const data = { text: body, every };
    const n = gapsOf(data).length;
    if (!body) problems.push(tl('There is no text yet.'));
    else if (!n) problems.push(tl('line {n}: put [square brackets] around the words to hide, or start with the line "{line}".', { n: from + 1, line: 'Hide every 4th word' }));
    if (body.length > MAXTEXT) problems.push(tl('The text is longer than {max} letters. Make it a little shorter.', { max: MAXTEXT }));
    if (countRaw(data) > MAXG && countRaw(data) !== Infinity) problems.push(tl('At most {max} gaps; only the first {max} will be gaps.', { max: MAXG }));
    return { data, problems };
  },

  check(data) {
    const n = gapsOf(data).length;
    if (!clean(data && data.text)) return tl('Add the text.');
    if (!n) return +data.every >= 2 ? tl('The text is too short to hide any words.') : tl('Put [square brackets] around at least one word to hide.');
    if (countRaw(data) !== Infinity && countRaw(data) > MAXG) return tl('At most {max} gaps. Take the brackets off some words.', { max: MAXG });
    if (str(data.text).length > MAXTEXT || tooBig(data)) return BIG();
    return '';
  },

  fromLesson(lesson) {
    const rows = [];
    for (const b of lessonBlocks(lesson)) {
      if (b.type !== 'blank') continue;
      const s = str(b.sentence), ans = arr(b.answers).map(a => clean(a)).find(Boolean);
      if (!clean(s) || !ans || /[\[\]]/.test(s + ans)) continue;
      rows.push(/_{2,}/.test(s) ? s.replace(/_{2,}/, '[' + ans + ']') : s.trim() + ' [' + ans + ']');
      if (rows.length >= MAXG) break;
    }
    return rows.length ? { text: rows.join('\n'), every: 0 } : null;
  },

  size: data => gapsOf(data).length,
  start: data => fresh(game, data),

  begin(data) {
    const segs = pieces(data), gaps = segs.filter(p => p.g != null).map(p => p.g);
    return { segs, gaps, bank: mixed(gaps.length), used: {}, cur: 0, missed: {}, oops: null, k: 0, ar: ARABIC.test(str(data && data.text)) };
  },

  view(s, done) {
    if (s.end) return endScreen(game, s);
    const of = s.gaps.length;
    const tap = j => {
      if (s.used[j] || s.cur >= of) return;
      s.tries++;
      if (norm(s.gaps[j]) === norm(s.gaps[s.cur])) {
        s.used[j] = true; s.cur++; s.oops = null;
        if (s.cur === of) later(s, 800, () => finish(s, done, s.gaps.filter((_, i) => !s.missed[i]).length, of));
      } else {
        s.missed[s.cur] = true; s.oops = j; s.k++;
        later(s, 550, () => { s.oops = null; });
      }
    };
    let gi = -1;
    const dotsList = s.gaps.map((_, i) => (i < s.cur ? (s.missed[i] ? 'late' : 'ok') : i === s.cur ? 'now' : ''));
    return html`<div class="gm gm-gaps">
      ${top(s.cur < of ? t('Tap the word that fits the glowing gap') : t('All filled!'), dotsList)}
      <div class="gm-card"><p class="gm-text ${s.ar ? 'gm-ar' : ''}" dir="auto">${s.segs.map(p => {
        if (p.g == null) return p.t;
        gi++;
        const done1 = gi < s.cur, now = gi === s.cur;
        return html`<span class="gm-gap ${done1 ? (s.missed[gi] ? 'late' : 'ok') : ''} ${now ? 'now' : ''}" data-key="g${gi}${done1 ? 'v' : ''}">${done1 ? p.g : now ? '?' : ' '}</span>`;
      })}</p></div>
      ${s.cur < of ? html`<div class="gm-bank ${s.ar ? 'gm-ar' : ''}">${s.bank.map(j => html`<button type="button" class="gm-chip ${s.used[j] ? 'used' : ''} ${s.oops === j ? 'no' : ''}" dir="auto"
        data-key="c${j}${s.oops === j ? 'x' + s.k : ''}" ${s.used[j] ? 'disabled aria-hidden="true"' : ''} data-onclick="${() => tap(j)}">${s.gaps[j]}</button>`)}</div>`
        : html`<p class="gm-yes">${icon('check')} ${t('Every gap filled!')}</p>`}
      <div class="gm-foot">${s.oops != null ? html`<p class="gm-hint" data-key="w${s.k}">${t('That one goes somewhere else.')}</p>` : ''}</div>
    </div>`;
  },
};

export default game;
