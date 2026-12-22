// "“Patience” was deleted.  Undo": a line at the bottom of the page for 12 seconds after a lesson (view-lead.js) or a theme (view-themes.js)
// was deleted. The deletion itself is done by then: whoever closes the page in those seconds has deleted it. What
// was taken away is held in memory by `back`, which writes it all back as it was (lesson-files.js deleteLesson, view-themes.js takeAway).
//   offerUndo(name, back, more)   shows it, in place of one that is still there. back(): gives a promise; more: one more sentence
//   undoBar()                     in the page's template, always (it is empty until there is something to say)
//   forgetUndo()                  the page's leave() calls it
// One timer, there only while the line is. When putting it back fails, the line stays, says so, and Undo can be pressed again.
// words: lead
import { html, invalidate } from './ui.js';
import { t } from './i18n.js';
import { icon } from './icons.js';

const STAYS = 12000, SAID = 4000;
let now = null, timer = 0;

// Why something was not saved, in plain words: refused (this teacher may not), or the connection.
export const failWords = err => (/permission/i.test(String((err && (err.code || err.message)) || '')) ? t('That could not be saved: the site refused it. Check that you are signed in as a teacher, then try again.')
  : t('That could not be saved. Check the internet connection and try again.'));

export function forgetUndo() { clearTimeout(timer); timer = 0; now = null; }
const goIn = ms => { clearTimeout(timer); timer = setTimeout(() => { forgetUndo(); invalidate(); }, ms); };
export function offerUndo(name, back, more) {
  now = { name, back, more: more || '', busy: false, done: false, err: '' };
  goIn(STAYS); invalidate();
}
async function undo() {
  const u = now;
  if (!u || u.busy || u.done) return;      // (pressed twice: once is enough)
  const el = document.querySelector('.undo-in'), r = el && el.getBoundingClientRect();
  if (r) u.room = `min-width:${Math.floor(r.width)}px;min-height:${Math.floor(r.height)}px`;      // ("It is back." keeps the size of the line: a second tap must not land on what lies under it)
  u.busy = true; u.err = ''; clearTimeout(timer);
  try { await u.back(); u.done = true; } catch (err) { console.warn(err); u.err = failWords(err); }
  u.busy = false;
  if (now === u && u.done) goIn(SAID);
}

export function undoBar() {
  const u = now;
  if (!u) return html`<div class="undo" role="status" data-key="undo"></div>`;
  const [a, b] = t('“{name}” was deleted.').split('{name}');
  return html`<div class="undo" role="status" data-key="undo"><div class="undo-in ${u.done ? 'done' : ''}" style="${u.done && u.room ? u.room : ''}">
    <p>${u.done ? t('It is back.') : u.err || html`${a}<bdi>${u.name}</bdi>${b || ''}${u.more ? html` ${u.more}` : ''}`}</p>
    ${u.done ? '' : html`<button type="button" class="btn" ${u.busy ? 'disabled' : ''} data-onclick="${undo}">${t('Undo')}</button>`}
    ${u.err ? html`<button type="button" class="btn undo-x" aria-label="${t('Close')}" data-onclick="${forgetUndo}">${icon('x')}</button>` : ''}
  </div></div>`;
}
