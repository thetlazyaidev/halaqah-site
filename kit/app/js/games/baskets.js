// Two baskets: sort cards into two named groups with two big buttons, or a swipe.

// words: class
import { html, str, clean, norm, lines, unbullet, tooBig, BIG, mixed, fresh, later, finish, endScreen, top, fld, input, removeBtn, addBtn, lessonBlocks, arr, icon } from './common.js';
import { t } from '../i18n.js';
import { tl } from '../i18n-lead.js';

const MAX = 16;
const newCard = () => ({ t: '', s: 0 });
const playable = data => arr(data && data.cards).filter(c => c && clean(c.t)).map(c => ({ t: str(c.t).trim(), s: c.s ? 1 : 0 })).slice(0, MAX);
const names = data => [clean(data && data.left) || 'First', clean(data && data.right) || 'Second'];
const shown = n => (n === 'First' ? t('First') : n === 'Second' ? t('Second') : n);      // the two names when the teacher gave none, in the page's language

// A sideways swipe on the card presses the matching basket button (the buttons are always there too).
let swipeReady = false;
function swipes() {
  if (swipeReady || typeof document === 'undefined') return;
  swipeReady = true;
  let card = null, x0 = 0, y0 = 0, dx = 0, id = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest('.gm-swipe');
    if (!el || el.classList.contains('busy')) return;
    card = el; x0 = e.clientX; y0 = e.clientY; dx = 0; id = e.pointerId;
  });
  document.addEventListener('pointermove', e => {
    if (!card || e.pointerId !== id) return;
    dx = e.clientX - x0;
    if (Math.abs(dx) < 8 && Math.abs(e.clientY - y0) > 12) { card = null; return; } // a scroll, not a swipe
    card.style.transition = 'none';
    card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`;
    const pick = card.closest('.gm-baskets');
    if (pick) pick.setAttribute('data-lean', dx < -40 ? 'L' : dx > 40 ? 'R' : '');
  });
  const up = e => {
    if (!card || e.pointerId !== id) return;
    const el = card, wrap = el.closest('.gm-baskets');
    card = null;
    if (wrap) wrap.removeAttribute('data-lean');
    const btn = Math.abs(dx) > 70 && wrap && wrap.querySelector(`[data-side="${dx < 0 ? 'L' : 'R'}"]`);
    el.style.transition = '';
    if (btn && !btn.disabled) btn.click(); else el.style.transform = '';
  };
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
}

const game = {
  id: 'baskets',
  name: 'Two baskets',      // English: the title a game gets when the teacher gives none (saved), and the key of nm() on the student page
  get label() { return tl('Two baskets'); },      // its name on the teacher's pages
  get blurb() { return tl('Cards to sort into two groups, for example true and false. Tap a basket or swipe the card.'); },
  blank: () => ({ left: '', right: '', cards: [newCard(), { t: '', s: 1 }, newCard(), { t: '', s: 1 }] }),
  get pasteHelp() { const y = tl('True'), n = tl('False'); return [y + ': ' + tl('The sun is a star'), n + ': ' + tl('The moon makes its own light'), y + ': ' + tl('Water boils at 100 degrees')].join('\n'); },

  form(data, changed) {
    if (!Array.isArray(data.cards)) data.cards = [newCard(), { t: '', s: 1 }];
    const [l, r] = names(data);
    return html`<div class="gm-form">
      <div class="pair-row gm-two"><span class="tag">${icon('grid')}</span>${input(data, 'left', tl('First basket, e.g. True'), changed, 30)}${input(data, 'right', tl('Second basket, e.g. False'), changed, 30)}<span></span></div>
      <div class="fld"><span class="fld-l">${tl('Cards, and the basket each one belongs in')}</span>
        ${data.cards.map((c, i) => html`<div class="opt-row gm-cardrow">
          <input type="text" maxlength="90" placeholder="${tl('Card {n}', { n: i + 1 })}" value="${c.t}" data-oninput="${e => { c.t = e.target.value; changed(); }}">
          <div class="seg gm-seg">${[0, 1].map(v => html`<button type="button" class="${(c.s ? 1 : 0) === v ? 'on' : ''}" data-onclick="${() => { c.s = v; changed(); }}">${v ? r : l}</button>`)}</div>
          ${removeBtn(data.cards, i, 2, changed)}</div>`)}
        ${addBtn(data.cards, MAX, () => ({ t: '', s: data.cards.length % 2 }), tl('Add a card'), changed)}
      </div>
    </div>`;
  },

  // Each line: basket name, a colon, the card. A line that is only "Name:" starts a group of cards under it.
  // from: the line before the first one (Paste the week counts on).
  parse(text, from = 0) {
    const bask = [], cards = [], problems = [];
    let cur = -1;
    const which = name => {
      const k = norm(name);
      let i = bask.findIndex(b => norm(b) === k);
      if (i < 0 && bask.length < 2) { bask.push(clean(name)); i = bask.length - 1; }
      return i;
    };
    lines(text).forEach((line, k) => {
      const t = unbullet(line);
      if (!t) return;
      const head = t.match(/^([^:]{1,30}):\s*$/);
      if (head) { cur = which(head[1]); if (cur < 0) problems.push(tl('line {n}: there can only be two baskets.', { n: from + k + 1 })); return; }
      const m = t.match(/^([^:]{1,30}):\s*(.+)$/);
      let side = -1, body = t;
      if (m) {
        const known = bask.findIndex(b => norm(b) === norm(m[1]));
        if (known >= 0 || bask.length < 2) { side = which(m[1]); body = m[2].trim(); }
      }
      if (side < 0) side = cur;
      if (side < 0) { problems.push(tl('line {n}: start the line with its basket and a colon, like "{eg}".', { n: from + k + 1, eg: tl('True') + ': ...' })); return; }
      if (cards.length >= MAX) { problems.push(tl('line {n}: at most {max} cards; the rest were left out.', { n: from + k + 1, max: MAX })); return; }
      cards.push({ t: body, s: side });
    });
    if (bask.length < 2) problems.push(tl('Name two baskets, for example "{a}" and "{b}".', { a: tl('True') + ':', b: tl('False') + ':' }));
    while (cards.length < 2) cards.push(newCard());
    return { data: { left: bask[0] || '', right: bask[1] || '', cards }, problems };
  },

  check(data) {
    if (!clean(data && data.left) || !clean(data && data.right)) return tl('Name both baskets.');
    if (norm(data.left) === norm(data.right)) return tl('Give the two baskets different names.');
    const c = playable(data);
    if (c.length < 2) return tl('Add at least two cards.');
    if (tooBig(data)) return BIG();
    return '';
  },

  fromLesson(lesson) {
    const cards = [];
    for (const b of lessonBlocks(lesson)) if (b.type === 'truefalse' && clean(b.question) && cards.length < MAX) cards.push({ t: str(b.question).trim(), s: b.correct ? 0 : 1 });
    return cards.length >= 3 ? { left: 'True', right: 'False', cards } : null;
  },

  size: data => playable(data).length,
  start: data => fresh(game, data),

  begin(data) {
    const cards = playable(data);
    return { cards, names: names(data), mix: mixed(cards.length), pos: 0, phase: null, side: null, missed: {}, inL: 0, inR: 0, k: 0 };
  },

  view(s, done) {
    swipes();
    if (s.end) return endScreen(game, s);
    const of = s.cards.length, ci = s.mix[s.pos], c = s.cards[ci];
    const next = () => {
      if (c.s) s.inR++; else s.inL++;
      s.pos++; s.phase = null; s.side = null;
      if (s.pos >= of) finish(s, done, s.cards.filter((_, i) => !s.missed[i]).length, of);
    };
    const put = side => {
      if (s.phase || !c) return;
      s.tries++;
      if (side === c.s) { s.phase = 'ok'; s.side = side; later(s, 420, next); }
      else { s.phase = 'no'; s.side = side; s.missed[ci] = true; s.k++; later(s, 1300, () => { s.phase = 'fix'; later(s, 420, next); }); }
    };
    const dotsList = s.mix.map((i, j) => (j < s.pos ? (s.missed[i] ? 'late' : 'ok') : j === s.pos ? 'now' : ''));
    const fly = s.phase === 'ok' ? (s.side ? 'fly-r' : 'fly-l') : s.phase === 'fix' ? (c.s ? 'fly-r' : 'fly-l') : '';
    const bk = (side, count) => html`<button type="button" class="gm-bk ${s.phase === 'ok' && s.side === side ? 'got' : ''} ${s.phase && s.phase !== 'ok' && c.s === side ? 'right' : ''}"
      data-side="${side ? 'R' : 'L'}" data-key="b${side}-${count}" ${s.phase ? 'disabled' : ''} data-onclick="${() => put(side)}" dir="auto">
      <span class="gm-bk-n">${count}</span><span class="gm-bk-name">${side ? '' : icon('back')}<span>${shown(s.names[side])}</span>${side ? icon('next') : ''}</span></button>`;
    return html`<div class="gm gm-baskets">
      ${top(t('Card {n} of {all}', { n: Math.min(s.pos + 1, of), all: of }), dotsList)}
      <div class="gm-deck">
        ${s.pos + 1 < of ? html`<div class="gm-under" aria-hidden="true"></div>` : ''}
        ${c ? html`<div class="gm-card gm-swipe gm-pop ${fly} ${s.phase === 'no' ? 'no' : ''} ${s.phase ? 'busy' : ''}" data-key="k${s.pos}${s.phase === 'no' ? 'x' + s.k : ''}" dir="auto"><p class="gm-q">${c.t}</p></div>` : ''}
      </div>
      <div class="gm-foot">${s.phase === 'no' || s.phase === 'fix' ? html`<p class="gm-hint" data-key="w${s.k}">${t('This one goes in "{name}".', { name: shown(s.names[c.s]) })}</p>` : html`<p class="gm-tip">${t('Tap a basket, or swipe the card')}</p>`}</div>
      <div class="gm-bks">${bk(0, s.inL)}${bk(1, s.inR)}</div>
    </div>`;
  },
};

export default game;
