// "Translate this lesson" (PLAN.md C4): the sheet behind a lesson's three dots, its "needs translating" tag on the Teacher dashboard,
// and the last step of "Paste a lesson". In three steps: copy a request that holds
// the lesson's lines still missing in the screen languages that are on, paste it into any AI chat, paste the reply back, look it over,
// Save. The site itself sends nothing anywhere. Imported by view-lead.js only when one of those is pressed. The logic is lesson-say.js.
// The request stays in English (the AI chat reads it); the sheet goes through t().
// : the teacher ticks which of the languages that
// are on to translate now, and chooses how much one request asks for (SIZES); both are kept on this device. A request asks each
// language only for the lines it still lacks (planOf), so a reply cut off half-way loses nothing that arrived.
// one request may ask each language for its own lines (the plan's `want`), so that the few lines left over in every
// language after a reply go into one request, not one for each language.
// the answers teams type are among the lines (shown as "patience: sabır / sabr"), and a line the site's own look
// finds something missing in (lesson-say.js arabicLost, say-names.js nameLost) is left out unless ticked. The teacher cannot read most of
// these languages: the sheet says what is missing in plain words, and never asks for a translation to be judged.
// THE FLYER uses the same sheet: openFlyerSay(fl, lang), and saySheet reads the lines, the request and the saving from o.fl
// (view-flyer.js) in place of the lesson. A flyer's few lines always fit one request, so there is no size to choose, and the ticks are not kept
// (the language the flyer is shown in starts ticked, alone).
// words: lead
import { html, invalidate } from './ui.js';
import { t, tn } from './i18n.js';
import { langList } from './lesson-help.js';
import { icon, closeX } from './icons.js';
import { db } from './db.js';
import { wordsAt } from './lessons.js';
import { copyOut, pasteIn } from './quick.js';
import { linesOf, missing, missingIn, planOf, roundsLeft, SIZES, requestText, readReply, checkReply, saveReply, heal, removeLang } from './lesson-say.js';
import { nameLost, notAllah } from './say-names.js';
import { withSigns } from './say-glory.js';
import { WORD_LANGS } from './lesson-words.js';

// On this device: the size of a request, and the languages left unticked (a language switched on later starts ticked).
const SIZE_KEEP = 'halaqah-say-size', OFF_KEEP = 'halaqah-say-off', LOOK_KEEP = 'halaqah-words-lang';      // (the last: the language view-words.js opens in)
const kept = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const keep = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* only for now */ } };
const sizeOf = () => { const s = kept(SIZE_KEEP); return s && Object.prototype.hasOwnProperty.call(SIZES, s) ? s : 'usual'; };
const offOf = () => (kept(OFF_KEEP) || '').split(',').filter(Boolean);

// o: { id, by: the maker of a lesson shared with you ('' for your own), title, langs: the screen languages that are on, off: those
//      unticked, any: the flagged lines ticked "Save it anyway", size, W: the words (undefined while read), round: the request copied, the whole plan { langs, batch, want } (null: none yet), text, busy,
//      err, msg, fresh: just pasted }
export function openSay(l, by, langs, fresh) {
  const o = { id: l.id, by: by || '', title: String(l.title || 'Untitled lesson'), untitled: !l.title, langs: langs.slice(), off: offOf(), any: {}, size: sizeOf(), W: undefined, round: null, text: '', busy: false, err: '', msg: '', fresh: !!fresh };
  db.get(wordsAt(l.id, o.by || undefined)).then(W => { o.W = W && typeof W === 'object' ? W : {}; heal(l, o.by, o.W, o.langs).catch(err => console.warn(err)); invalidate(); },
    err => { console.warn(err); o.W = {}; o.err = t('The translations kept so far could not be read. Check the connection and open this again.'); invalidate(); });
  return o;
}
// fl: { lines() as linesOf gives them, words(langs): what is known, or null while it is read, load(langs), save(rows), request(plan), look: one more look at a line }
// The closing words of Settings use it too (bye-say.js): fl.title, and fl.langs: these languages alone, all of them ticked.
export function openFlyerSay(fl, c) {
  const o = { fl, id: '', by: '', title: '', langs: fl.langs || WORD_LANGS.slice(), off: fl.langs ? [] : WORD_LANGS.filter(x => x !== c), any: {}, size: 'usual', W: undefined, round: null, text: '', busy: false, err: '', msg: '' };
  known(o, fl.langs || [c]);
  return o;
}
function known(o, langs) { o.fl.load(langs).then(ok => { if (!ok) o.err = t('The translations kept so far could not be read. Check the connection and open this again.'); invalidate(); }); }
const chosenOf = o => o.langs.filter(c => o.off.indexOf(c) < 0);
// A change of the ticks or the size makes the next request anew (a reply already pasted is still read against the request it answers).
const fresh = o => { if (!o.text.trim()) { o.round = null; o.copied = false; } };
function tick(o, c, on) {
  const off = o.off.filter(x => x !== c);
  if (!on) off.push(c);
  o.off = off; fresh(o);
  if (o.fl) known(o, chosenOf(o)); else keep(OFF_KEEP, off.join(','));
}
function setSize(o, s) { o.size = s; keep(SIZE_KEEP, s === 'usual' ? null : s); fresh(o); }

async function save(o, l, rows, done) {
  if (o.busy) return;
  o.busy = true; o.err = ''; o.msg = '';
  let r;
  try { r = o.fl ? { n: await o.fl.save(rows) } : await saveReply(o.id, o.by, rows); } catch (err) { console.warn(err); o.busy = false; o.err = t('It could not be saved. Check the connection and try again.'); return; }
  o.busy = false;
  if (r.gone) { o.err = t('This lesson is not there any more.'); return; }
  o.W = o.fl ? o.fl.words(chosenOf(o)) : r.W; o.text = ''; o.any = {}; o.copied = false; o.byHand = ''; o.round = null;
  const lines = o.fl ? o.fl.lines() : l ? linesOf(l) : [], left = missing(lines, o.W, chosenOf(o)).length, all = o.fl ? 0 : missing(lines, o.W, o.langs).length;
  const saved = tn(r.n, '{n} line saved.', '{n} lines saved.');
  if (left) { o.msg = saved + ' ' + tn(left, '{n} line still to do: copy the next request.', '{n} lines still to do: copy the next request.'); return; }
  if (all) { o.msg = saved + ' ' + t('Every line is in {langs} now.', { langs: langList(chosenOf(o)) }); return; }
  if (o.fl) { done(t('Every line is in {langs} now.', { langs: langList(chosenOf(o)) })); return; }
  done(t('“{title}” is translated into {langs}. The phones show it in their own language.', { title: titleOf(o), langs: langList(o.langs) }));
}

// A few of a language's lines, and a few of its answers, so that both kinds are seen; the rest are counted.
const sample = rows => rows.filter(r => !r.ans).slice(0, 3).concat(rows.filter(r => r.ans).slice(0, 3));
// A line beside its English; an answer teams type as "patience: sabır / sabr".
const pair = (r, c) => (r.ans ? html`${r.n}. <span dir="auto">${r.en}</span>: <b dir="auto" lang="${c}">${r.text}</b>` : html`${r.n}. ${r.en}<br><span dir="auto" lang="${c}">${r.text}</span>`);
// A flagged line and its tick (kept by its words: a new paste starts unticked).
const anyKey = (c, r) => c + '/' + r.k + '/' + r.text;
function flags(o, c, list) {
  if (!list.length) return '';
  const out = list.filter(r => !o.any[anyKey(c, r)]).length;
  return html`${list.map(r => { const k = anyKey(c, r); return html`<div class="say-flag" data-key="f-${c}${r.n}"><p class="quick-name">${pair(r, c)}<br><i class="why">${r.why}</i></p>
      <label class="check inline"><input type="checkbox" ${o.any[k] ? 'checked' : ''} data-onchange="${e => { o.any[k] = e.target.checked; }}"><span>${t('Save it anyway')}</span></label></div>`; })}
    ${out ? html`<p class="quick-empty">${tn(out, '{n} line is left out. The next request asks for it again.', '{n} lines are left out. The next request asks for them again.')}</p>` : ''}`;
}
const titleOf = o => (o.untitled ? t('Untitled lesson') : o.title);
// Why a line of the reply was not kept (lesson-say.js checkReply), as the teacher reads it.
const whyOf = r => t('line {n}, {why}', { n: r.n, why: r.why });
// How many requests are left: worked out again only when the words, the ticks or the size change (not on every letter typed).
function roundsOf(o, lines, chosen) {
  const key = chosen.join(',') + '/' + o.size + '/' + lines.length;
  if (!o.memo || o.memo.W !== o.W || o.memo.key !== key) o.memo = { W: o.W, key, n: roundsLeft(lines, o.W, chosen, SIZES[o.size]) };
  return o.memo.n;
}

// The choices above the steps: which languages now, and how much one request asks for.
// Folded to one line with "Change" (they are kept on this device, so most rounds need nothing here; on a small phone twelve ticks
// would push "Copy the request" out of view).
function choices(o) {
  if (o.fl && o.langs.length === 1) return '';
  const sizes = [['less', t('Less at a time')], ['usual', t('The usual')], ['most', t('As much as possible')]], chosen = chosenOf(o);
  if (!o.opts && chosen.length) {
    const what = chosen.length > 3 ? tn(chosen.length, '{n} language', '{n} languages') : langList(chosen), size = sizes.filter(s => s[0] === o.size)[0][1];
    return html`<section class="say-sum" data-key="sum"><div>${o.langs.length > 1 ? html`<p><b>${t('Translate into')}</b> ${what}</p>` : ''}${o.fl ? '' : html`<p><b>${t('How much to ask for at once')}</b> ${size}</p>`}</div>
      <button type="button" class="btn sm" aria-expanded="false" data-onclick="${() => { o.opts = true; }}">${t('Change')}</button></section>`;
  }
  const shut = chosen.length ? html`<button type="button" class="btn sm" data-key="shut" aria-expanded="true" data-onclick="${() => { o.opts = false; }}">${t('Done')}</button>` : '';
  return html`<section class="say-opts" data-key="opts">
    ${o.langs.length > 1 ? html`<div class="say-langs" role="group" aria-label="${t('Translate into')}"><p class="fld-l">${t('Translate into')}</p>
      <div class="say-ticks">${o.langs.map(c => html`<label class="check inline" data-key="t-${c}"><input type="checkbox" ${o.off.indexOf(c) < 0 ? 'checked' : ''} data-onchange="${e => tick(o, c, e.target.checked)}"><span>${langList([c])}</span></label>`)}</div></div>` : ''}
    ${o.fl ? '' : html`<div class="say-size"><p class="fld-l">${t('How much to ask for at once')}</p>
      <div class="seg sm" role="group" aria-label="${t('How much to ask for at once')}">${sizes.map(([k, w]) => html`<button type="button" class="${o.size === k ? 'on' : ''}" aria-pressed="${String(o.size === k)}" data-onclick="${() => setSize(o, k)}">${w}</button>`)}</div>
      <p class="fld-h">${t('If the AI stops in the middle of its replies, choose “Less at a time”. What arrived is kept either way.')}</p></div>`}
    ${o.fl ? html`<div class="say-two">${chosen.length < o.langs.length ? html`<button type="button" class="btn sm" data-key="all" data-onclick="${() => { o.off = []; fresh(o); known(o, o.langs); }}">${t('All')}</button>` : ''}${shut}</div>` : shut}
  </section>`;
}

// The translations this lesson has (any language with a line kept, switched on or not), each with Look (the page view-words.js, on that language) and Remove, with a confirm in the sheet.
async function drop(o, c) {
  if (o.busy) return;
  o.busy = true; o.err = ''; o.msg = '';
  try { await removeLang(o.id, o.by, c); } catch (err) { console.warn(err); o.busy = false; o.err = t('It could not be removed. Check the connection and try again.'); return; }
  o.busy = false; o.drop = '';
  const W = Object.assign({}, o.W); delete W[c]; o.W = W; fresh(o);
  o.msg = t('The {lang} translation of this lesson was removed.', { lang: langList([c]) });
}
function keptPart(o, lines) {
  const have = WORD_LANGS.filter(c => o.W && o.W[c] && typeof o.W[c] === 'object' && Object.keys(o.W[c]).length);
  if (!have.length) return '';
  return html`<section class="say-kept" data-key="kept"><p class="fld-l">${t('Translations kept')}</p>
    <ul class="say-list">${have.map(c => { const n = lines.length - missingIn(lines, o.W, c); return html`<li data-key="k-${c}">${o.drop === c
      ? html`<div class="confirm">${t('Remove the {lang} translation of this lesson? You can translate it again.', { lang: langList([c]) })}
          <span class="two"><button type="button" class="btn sm" data-onclick="${() => { o.drop = ''; }}">${t('Keep it')}</button>
          <button type="button" class="btn sm danger" ${o.busy ? 'disabled' : ''} data-onclick="${() => drop(o, c)}">${t('Remove')}</button></span></div>`
      : html`<span><b>${langList([c])}</b> <small>${n === lines.length ? t('every line') : t('{n} of {all} lines', { n, all: lines.length })}</small></span>
          <span class="say-do"><a class="btn sm" href="#/lead/words/${o.id}${o.by ? '/' + o.by : ''}" aria-label="${t('Look at {title}', { title: langList([c]) })}" data-onclick="${() => keep(LOOK_KEEP, c)}">${t('Look')}</a>
          <button type="button" class="btn sm ghost" data-onclick="${() => { o.drop = c; o.msg = ''; }}">${icon('trash')} ${t('Remove')}</button></span>`}</li>`; })}</ul>
  </section>`;
}

// The sheet. l: the lesson as the dashboard has it now; onClose; done(message); open(): the lesson builder (after "Paste a lesson").
export function saySheet(o, l, { onClose, done, open }) {
  const fl = o.fl, chosen = chosenOf(o), flTitle = fl && (fl.title || t('Translate this flyer'));
  if (fl) o.W = fl.words(chosen) || undefined;
  const lines = fl ? fl.lines() : l ? linesOf(l) : [], todo = o.W ? missing(lines, o.W, chosen) : [];
  const plan = o.W && todo.length ? planOf(lines, o.W, chosen, SIZES[o.size]) : null, cur = o.round || plan;
  const reply = o.text.trim() && cur ? readReply(o.text, cur.langs, cur.want) : null, checked = reply ? checkReply(reply, cur.batch, cur.langs, { want: cur.want, W: o.W, looks: fl ? [nameLost, fl.look] : [nameLost], drop: notAllah, sign: withSigns }) : null;
  const rows = {};
  if (checked) for (const c of cur.langs) rows[c] = checked[c].ok.concat(checked[c].flagged.filter(r => o.any[anyKey(c, r)]));
  const nOk = checked ? cur.langs.reduce((s, c) => s + rows[c].length, 0) : 0, nFlag = checked ? cur.langs.reduce((s, c) => s + checked[c].flagged.length, 0) : 0;
  const step = (k, title, more) => html`<div class="pl-h"><i>${k}</i><b>${title}</b>${more || ''}</div>`;
  const take = () => { if (!o.round) o.round = plan; };
  const copy = () => { o.round = plan; o.err = ''; o.msg = ''; return copyOut(o, 'copied', fl ? fl.request(plan) : requestText(o.title, plan.batch, plan.langs, plan.want)); };
  const left = plan ? roundsOf(o, lines, chosen) : 0, head = t('Translate “{title}” for the screens').split('{title}');
  return html`<div class="modal mid" data-key="say" data-onclick="${e => { if (e.target.classList.contains('modal')) onClose(); }}">
    <div class="sheet xwide quick" role="dialog" aria-label="${fl ? flTitle : t('Translate this lesson')}">${closeX(onClose)}
      <h2>${fl ? flTitle : html`${head[0]}<span dir="auto">${titleOf(o)}</span>${head[1] || ''}`}</h2>
      ${o.fresh ? html`<p class="notice ok">${t('The lesson is saved. You can translate its words for the phones now, or later from its three dots.')}</p>` : ''}
      ${o.W === undefined ? html`<div class="center"><div class="spinner"></div></div>`
        : !lines.length ? html`<p class="notice">${t('This lesson has no words to translate yet.')}</p>`
        : html`${choices(o)}${!chosen.length ? html`<p class="notice">${t('Tick at least one language.')}</p>`
        : !todo.length && !reply ? html`<p class="notice ok">${fl ? t('Every line is in {langs} now.', { langs: langList(chosen) }) : t('Every line of this lesson is in {langs} already. A sentence you change later shows in English until it is translated again.', { langs: langList(chosen) })}</p>`
        : html`<section class="pl-step">
        ${step(1, t('Copy the request'))}
        ${cur ? html`<p class="fld-h">${t('This request asks for {lines} in {langs}.', { lines: tn(cur.batch.length, '{n} line', '{n} lines'), langs: langList(cur.langs) })}
          ${!plan ? '' : left === 1 ? t('It is the last request.') : tn(left, '{n} request is left at this size, this one included.', '{n} requests are left at this size, this one included.')}
          ${cur.batch.some(x => x.ans) ? t('The words teams type as answers are asked for too.') : ''}
          ${t('It holds nothing typed by a student. Paste it into any AI chat.')}
          ${fl ? (fl.title ? '' : t('Times, phone numbers and links stay as you typed them.')) : t('An ayah, a hadith or a du\'a block is never in it, nor a part you marked “Keep this part as written”.')}</p>` : ''}
        <button type="button" class="btn primary lg-copy" ${(l || fl) && plan ? '' : 'disabled'} data-onclick="${copy}">${icon(o.copied ? 'check' : 'copy')} ${o.copied ? t('Copied. Now paste it into the AI chat') : t('Copy the request')}</button>
        ${o.byHand ? html`<label class="fld"><span class="fld-l">${t('Select all of this and copy it')}</span><textarea class="quick-help" readonly rows="6">${o.byHand}</textarea></label>` : ''}
      </section>
      <div class="quick-cols">
        <section class="pl-step">
          ${step(2, t('Paste what it wrote'), html`<button type="button" class="btn sm ${o.round && !o.text.trim() ? 'primary' : ''}" data-onclick="${() => { take(); return pasteIn(o); }}">${icon('download')} ${t('Paste')}</button>${o.text ? html`<button type="button" class="btn sm ghost" data-onclick="${() => { o.text = ''; o.err = ''; }}">${t('Clear')}</button>` : ''}`)}
          ${o.noPaste ? html`<p class="fld-h">${t('Click in the box and press Ctrl+V (on a phone: hold your finger on it and choose Paste).')}</p>` : ''}
          <textarea class="quick-text" spellcheck="false" dir="auto" aria-label="${t('The reply')}" placeholder="[${cur ? cur.langs[0] : chosen[0]}]&#10;1. …&#10;2. …" data-oninput="${e => { o.text = e.target.value; o.err = ''; o.msg = ''; take(); }}">${o.text}</textarea>
        </section>
        <section class="pl-step">
          ${step(3, nOk ? t('Check it: {list}', { list: tn(nOk, '{n} line', '{n} lines') }) : t('Check it'))}
          <div class="quick-out">
            ${!checked ? html`<p class="quick-empty">${t('Nothing yet. The lines appear here beside the English.')}</p>`
              : cur.langs.map(c => { const x = checked[c], n = rows[c].length, some = sample(x.ok), still = o.W ? missingIn(lines, o.W, c) : 0; return html`<div data-key="c-${c}">
                <p class="quick-name"><b>${langList([c])}</b>: ${still ? tn(n, '{n} line (of {left} still to do)', '{n} lines (of {left} still to do)', { left: still }) : tn(n, '{n} line', '{n} lines')}</p>
                ${some.map(r => html`<p class="quick-name" data-key="${c}${r.n}">${pair(r, c)}</p>`)}
                ${x.ok.length > some.length ? html`<p class="quick-empty">${tn(x.ok.length - some.length, 'and {n} more line', 'and {n} more lines')}</p>` : ''}
                ${flags(o, c, x.flagged)}
                ${x.refused.length ? html`<p class="quick-name"><i class="why">${t('Not kept: {list}', { list: x.refused.map(whyOf).join('; ') })}</i></p>` : ''}
              </div>`; })}
            ${checked && !nOk && !nFlag ? html`<p class="quick-empty">${t('Nothing could be read yet. Each line should start with its number, under its language, as in the request.')}</p>` : ''}
          </div>
        </section>
      </div>`}`}
      ${!fl && o.W && lines.length ? keptPart(o, lines) : ''}
      ${o.err ? html`<p class="notice" data-key="err">${o.err}</p>` : ''}
      ${o.msg ? html`<p class="notice ok" data-key="msg">${o.msg}</p>` : ''}
      ${todo.length ? html`<p class="notice">${t('The site looks at each line by itself and says so when something is missing. A line that is left out simply shows in English.')}</p>` : ''}
      ${open || todo.length || reply ? html`<div class="sheet-btns">${open ? html`<button class="btn" data-onclick="${open}">${icon('pen')} ${t('Open the lesson')}</button>` : html`<button class="btn" data-onclick="${onClose}">${t('Cancel')}</button>`}
        ${todo.length || reply ? html`<button class="btn primary" ${nOk && !o.busy ? '' : 'disabled'} data-onclick="${() => save(o, l, rows, done)}">${icon('check')} ${nOk ? tn(nOk, 'Save {n} line', 'Save {n} lines') : t('Save')}</button>` : ''}</div>` : ''}
    </div>
  </div>`;
}
