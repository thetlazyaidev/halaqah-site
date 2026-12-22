// The checking page for a language file (#/check/CODE, e.g. #/check/tr), for someone who reads that language and whom the teacher
// asks to look through it. No longer linked from anywhere (decision 14: no speaker checks the files); kept for the day it is
// wanted, reached by typing the address. It needs no account. Every sentence of app/lang/CODE.js stands
// beside its English, grouped by screen (the file's `screens`). The checker ticks what is wrong or odd and may type a better
// wording; "Copy my notes" puts a plain list on the clipboard, to send to the teacher. Nothing is saved to the database and
// nothing is sent anywhere: the notes are kept only in this browser (KEEP), so that a reload does not lose them.
// The page itself stays in English (the checker reads both); it is never passed through t().
import { html, QUIET } from './ui.js';
import { wearMine } from './wear.js';
import { peek, nameOf, LANGUAGES } from './i18n.js';

const ENGLISH = { tr: 'Turkish', so: 'Somali', ar: 'Arabic', ur: 'Urdu' };
const KEEP = c => 'halaqah-check-' + c;
let S = null;

export async function enter(code) {
  wearMine();
  S = { code, file: null, notes: {}, msg: '' };
  try { S.notes = JSON.parse(localStorage.getItem(KEEP(code)) || '{}') || {}; } catch (e) { S.notes = {}; }
  try { S.file = await peek(code); } catch (e) { S.file = null; }
}
export function leave() { save(); S = null; }
function save() { if (!S) return; try { const n = {}; for (const k in S.notes) if (S.notes[k] && (S.notes[k].odd || S.notes[k].better)) n[k] = S.notes[k]; if (Object.keys(n).length) localStorage.setItem(KEEP(S.code), JSON.stringify(n)); else localStorage.removeItem(KEEP(S.code)); } catch (e) { /* only for now */ } }

const dirOf = c => { for (const l of LANGUAGES) if (l.code === c) return l.dir; return 'ltr'; };
const shown = k => k.split('|').join('  /  ');       // a plural's key is 'one|other'
const formsOf = v => (Array.isArray(v) ? v : [v]);

function notesText() {
  const w = S.file.words, lines = [`Notes on the ${ENGLISH[S.code] || S.code} screens of the site (${nameOf(S.code)})`, ''];
  let i = 0;
  for (const k of Object.keys(w)) {
    const n = S.notes[k]; if (!n || !(n.odd || (n.better || '').trim())) continue;
    i++; lines.push(`${i}. English: ${shown(k)}`, `   Now: ${formsOf(w[k]).join('  /  ')}`);
    if ((n.better || '').trim()) lines.push(`   Better: ${n.better.trim()}`);
    lines.push('');
  }
  if (!i) lines.push('Every sentence reads well.');
  return lines.join('\n');
}
async function copy() {
  const text = notesText();
  try { await navigator.clipboard.writeText(text); S.msg = 'Copied. Paste it into a message to the teacher.'; }
  catch (e) {
    // older phones: through a hidden text box
    const box = document.createElement('textarea'); box.value = text; box.setAttribute('readonly', ''); box.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(box); box.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; } box.remove();
    S.msg = ok ? 'Copied. Paste it into a message to the teacher.' : 'This phone did not allow copying. Take a screenshot of your notes instead.';
  }
}

function row(k, v) {
  const n = S.notes[k] || {}, c = S.code;
  const set = (key, val) => { S.notes[k] = Object.assign({}, S.notes[k], { [key]: val }); };
  return html`<div class="ck-row ${n.odd ? 'odd' : ''}" data-key="${k}">
    <p class="ck-en" lang="en" dir="ltr">${shown(k)}</p>
    ${formsOf(v).map(x => html`<p class="ck-tr" lang="${c}" dir="${dirOf(c)}">${x}</p>`)}
    <label class="ck-tick"><input type="checkbox" ${n.odd ? 'checked' : ''} data-onchange="${e => { set('odd', e.target.checked); save(); }}"> Wrong or odd</label>
    ${n.odd ? html`<label class="fld"><span class="fld-l">A better wording (if you like)</span>
      <textarea rows="2" lang="${c}" dir="${dirOf(c)}" data-oninput="${e => { set('better', e.target.value); return QUIET; }}" data-onchange="${() => { save(); return QUIET; }}">${n.better || ''}</textarea></label>` : ''}
  </div>`;
}

export function view() {
  if (!S) return '';
  const c = S.code, name = ENGLISH[c] || c;
  if (!S.file || !S.file.words) return html`<div class="home"><div class="home-card card"><h1>No such language</h1><p class="muted">There is no ${name} file to check yet.</p><a class="btn primary big" href="#/">Back to the start</a></div></div>`;
  const w = S.file.words, heads = {}; for (const [h, first] of S.file.screens || []) heads[first] = h;
  const marked = Object.keys(w).filter(k => S.notes[k] && (S.notes[k].odd || (S.notes[k].better || '').trim())).length;
  return html`<div class="lead ck-page" lang="en" dir="ltr">
    <header class="lead-head"><h1>Checking the ${name} screens</h1></header>
    <section class="card ck-intro">
      <p>Each English sentence is shown with the ${name} the site would show (${nameOf(c)}). Tick any line that is wrong or sounds odd, and type a better wording if you like.</p>
      <p class="muted">Words in curly brackets, such as {name} or {n}, are filled in by the site (a name, a number). Please keep them as they are.
        Nothing here is saved online or sent anywhere. When you are done, press “Copy my notes” and paste them into a message to the teacher.</p>
    </section>
    <div class="ck-list">${Object.keys(w).map(k => html`${heads[k] ? html`<h2 class="ck-h">${heads[k]}</h2>` : ''}${row(k, w[k])}`)}</div>
    <div class="ck-bar">
      ${S.msg ? html`<p class="notice ok" data-key="msg">${S.msg}</p>` : ''}
      <button class="btn primary big" data-onclick="${copy}">Copy my notes${marked ? ` (${marked})` : ''}</button>
    </div>
  </div>`;
}
