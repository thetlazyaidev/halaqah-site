// Quick quiz: one question at a time. A question answered wrongly comes back at the end.

// words: class
import { html, icon, str, clean, lines, unbullet, tooBig, BIG, mixed, fresh, later, finish, endScreen, top, fld, input, removeBtn, addBtn, lessonBlocks, arr } from './common.js';
import { t } from '../i18n.js';
import { tl } from '../i18n-lead.js';

const MAXQ = 15, MAXO = 4;
const newQ = () => ({ q: '', opts: ['', '', ''], a: 0 });

// The questions that can be played: text, at least two answers, a right answer among them.
function playable(data) {
  const out = [];
  for (const x of arr(data && data.qs)) {
    if (!x) continue;
    const opts = arr(x.opts).map((t, i) => ({ t: clean(t), i })).filter(o => o.t);
    const a = opts.findIndex(o => o.i === (x.a | 0));
    if (clean(x.q) && opts.length >= 2 && a >= 0) out.push({ q: str(x.q).trim(), opts: opts.map(o => o.t), a });
  }
  return out.slice(0, MAXQ);
}

const game = {
  id: 'quiz',
  name: 'Quick quiz',      // English: the title a game gets when the teacher gives none (saved), and the key of nm() on the student page
  get label() { return tl('Quick quiz'); },      // its name on the teacher's pages
  get blurb() { return tl('One question at a time with two to four answers; a missed question comes back at the end.'); },
  blank: () => ({ qs: [newQ()] }),
  get pasteHelp() { return [tl('What is the capital of France?'), '* ' + tl('Paris'), tl('London')].join('\n'); },

  form(data, changed) {
    if (!Array.isArray(data.qs)) data.qs = [newQ()];
    return html`<div class="gm-form">
      ${data.qs.map((x, qi) => html`<div class="gm-fq">
        <div class="opt-row"><span class="tag">${qi + 1}</span>${input(x, 'q', tl('Question'), changed, 200)}${removeBtn(data.qs, qi, 1, changed)}</div>
        <div class="fld"><span class="fld-l">${tl('Answers (tick the right one)')}</span>
          ${x.opts.map((o, i) => html`<div class="opt-row">
            <input type="radio" name="gmq-${qi}" aria-label="${tl('Right answer')}" ${(x.a | 0) === i ? 'checked' : ''} data-onchange="${() => { x.a = i; changed(); }}">
            <input type="text" maxlength="90" placeholder="${tl('Answer {n}', { n: i + 1 })}" value="${o}" data-oninput="${e => { x.opts[i] = e.target.value; changed(); }}">
            <button type="button" class="btn sm ghost" aria-label="${tl('Remove')}" ${x.opts.length <= 2 ? 'disabled' : ''} data-onclick="${() => { x.opts.splice(i, 1); if (x.a === i) x.a = 0; else if (x.a > i) x.a--; changed(); }}">${icon('x')}</button>
          </div>`)}
          ${addBtn(x.opts, MAXO, () => '', tl('Add an answer'), changed)}
        </div>
      </div>`)}
      ${addBtn(data.qs, MAXQ, newQ, tl('Add a question'), changed)}
    </div>`;
  },

  // A question, then its answers on the lines below; a * before the right one.
  // A blank line, or a line ending in ?, starts the next question. from: the line before the first one (Paste the week counts on).
  parse(text, from = 0) {
    const qs = [], problems = [];
    let cur = null;
    const close = () => { if (cur) qs.push(cur); cur = null; };
    lines(text).forEach((line, k) => {
      const t = line.trim();
      if (!t) { close(); return; }
      const star = /^\*/.test(t);
      const body = unbullet(t.replace(/^\*\s*/, '').replace(/\s*\*$/, ''));
      const isQ = !cur || (!star && /\?$/.test(t) && cur.opts.length >= 2);
      if (isQ) { close(); cur = { q: body, opts: [], a: -1, line: from + k + 1 }; return; }
      if (cur.opts.length >= MAXO) { problems.push(tl('line {n}: a question can have at most {max} answers.', { n: from + k + 1, max: MAXO })); return; }
      if (star || /\s\*$/.test(t)) cur.a = cur.opts.length;
      cur.opts.push(body);
    });
    close();
    const out = [];
    for (const x of qs) {
      if (x.opts.length < 2) { problems.push(tl('line {n}: "{q}" needs at least two answers under it.', { n: x.line, q: x.q })); continue; }
      if (x.a < 0) { problems.push(tl('line {n}: put a * before the right answer to "{q}".', { n: x.line, q: x.q })); x.a = 0; }
      if (out.length >= MAXQ) { problems.push(tl('line {n}: at most {max} questions; the rest were left out.', { n: x.line, max: MAXQ })); break; }
      out.push({ q: x.q, opts: x.opts, a: x.a });
    }
    return { data: { qs: out.length ? out : [newQ()] }, problems };
  },

  check(data) {
    const n = playable(data).length, all = arr(data && data.qs).length;
    if (!n) return tl('Add a question with at least two answers, and tick the right one.');
    if (n < all) return tl('One of the questions is missing its wording or an answer.');
    if (tooBig(data)) return BIG();
    return '';
  },

  fromLesson(lesson) {
    const qs = [];
    for (const b of lessonBlocks(lesson)) {
      if (qs.length >= MAXQ) break;
      if (b.type === 'truefalse' && clean(b.question)) qs.push({ q: str(b.question).trim(), opts: ['True', 'False'], a: b.correct ? 0 : 1 });
      if (b.type === 'choice' && clean(b.question)) {
        const opts = arr(b.options).map((t, i) => ({ t: clean(t), i })).filter(o => o.t);
        const right = opts.find(o => o.i === (b.correct | 0));
        if (!right || opts.length < 2) continue;
        const keep = [right].concat(opts.filter(o => o !== right).slice(0, MAXO - 1)).sort((x, y) => x.i - y.i);
        qs.push({ q: str(b.question).trim(), opts: keep.map(o => o.t), a: keep.indexOf(right) });
      }
    }
    return qs.length ? { qs } : null;
  },

  size: data => playable(data).length,
  start: data => fresh(game, data),

  begin(data) {
    const qs = playable(data), order = mixed(qs.length);
    return {
      qs,
      mix: qs.map(x => (x.opts.length === 2 ? [0, 1] : mixed(x.opts.length))),
      queue: order.slice(), first: order.slice(),
      pos: 0, pick: null, phase: 'ask', missed: {}, got: {},
    };
  },

  view(s, done) {
    if (s.end) return endScreen(game, s);
    if (!s.qs.length) return html`<p class="gm-say">${t('There is nothing to play yet.')}</p>`;
    const qi = s.queue[s.pos], x = s.qs[qi];
    const tf = x.opts.length === 2 && x.opts[0] === 'True' && x.opts[1] === 'False';      // a true or false question from a lesson: its two answers in the page's language
    const dotsList = s.first.map(i => (i === qi ? 'now' : s.got[i] ? (s.missed[i] ? 'late' : 'ok') : s.missed[i] ? 'miss' : ''));
    const choose = i => {
      if (s.phase !== 'ask') return;
      s.pick = i; s.tries++;
      if (i === x.a) {
        s.phase = 'right'; s.got[qi] = true;
        later(s, 850, next);
      } else {
        s.phase = 'wrong'; s.missed[qi] = true; s.queue.push(qi);
      }
    };
    const next = () => {
      s.pos++; s.pick = null; s.phase = 'ask';
      if (s.pos >= s.queue.length) {
        const n = s.qs.filter((_, i) => !s.missed[i]).length;
        finish(s, done, n, s.qs.length);
      }
    };
    const again = s.queue.slice(0, s.pos).indexOf(qi) >= 0;
    return html`<div class="gm gm-quiz">
      ${top(again ? t('Here it is again') : t('Question {n} of {all}', { n: s.pos + 1, all: s.qs.length }), dotsList)}
      <div class="gm-card gm-in" data-key="q${s.pos}"><p class="gm-q" dir="auto">${x.q}</p></div>
      <div class="gm-opts ${s.phase !== 'ask' ? 'done' : ''}">
        ${s.mix[qi].map(i => {
          const right = s.phase !== 'ask' && i === x.a, wrong = s.phase === 'wrong' && i === s.pick;
          return html`<button type="button" class="gm-tile ${right ? 'ok' : ''} ${wrong ? 'no' : ''}" data-key="o${s.pos}-${i}${wrong ? 'x' : ''}${right ? 'v' : ''}"
            dir="auto" ${s.phase !== 'ask' && !right && !wrong ? 'disabled' : ''} data-onclick="${() => choose(i)}">
            <span>${tf ? (i ? t('False') : t('True')) : x.opts[i]}</span>${right ? icon('check') : wrong ? icon('x') : ''}</button>`;
        })}
      </div>
      <div class="gm-foot">
        ${s.phase === 'right' ? html`<p class="gm-yes" data-key="y${s.pos}">${icon('check')} ${t('Right!')}</p>` : ''}
        ${s.phase === 'wrong' ? html`<p class="gm-hint" data-key="w${s.pos}">${t('Not quite. It will come back at the end.')}</p>
          <button type="button" class="btn primary big" data-onclick="${next}">${t('Next')}</button>` : ''}
      </div>
    </div>`;
  },
};

export default game;
