// The lesson builder. A lesson is a list of blocks; you add a block, fill in its form,
// and see on the right what the big screen will show. Everything saves by itself.
// words: lead
import { html, raw, invalidate, arr, QUIET } from './ui.js';
import { t, tn } from './i18n.js';
import { db, scope, seen as known } from './db.js';
import { applyTheme, shotStyle, themeOf, themeData, isMine, loadMyThemes } from './themes.js';
import { themeDock } from './theme-pick.js';
import { showPick } from './theme-tiles.js';
import { icon, closeX } from './icons.js';
import { wayBack } from './logo.js';
import { TYPES, typeLabel, typeHint, SPEAK, PLAY, GAMES, TILE_TYPES, newBlock, fixBlock as fix, newTile, newCat, newTopAnswer, playing, topAnswers, isActivity, isGraded, summary, problems, publicBlock, revealOf, worthOf, riseOf, cleanOptions, cleanPairs, cleanItems, ACCEPT_MAX } from './blocks.js';
import { stage } from './stage.js';
import { saveImage, saveMyImage, imageFrom, imgSrc } from './images.js';
import { at, readDraft, writeDraft, picsOf, draftIssues, draftProblems, MAX_PICS, BODY_MAX } from './classroom.js';
import { spotFields, spotDemo } from './spot.js';
import { pasteSheet, reuseSheet } from './quick.js';
import { loadSet } from './settings.js';
import { clueFields, clueDemo } from './clues.js';
import { dragPictures, placeField } from './slide-pic.js';
import { cloudFields, demoCloud } from './cloud.js';
import { memFields, memDemo } from './memorise.js';
import { buzzerFields, buzzerDemo, buzzerDemoTabs, buzzerNote } from './buzzer.js';
import { wearLesson, openSheet, picSheet, dropIfUnused } from './mytheme.js';
import { isPic } from './themes.js';
import { lessonAt, lessonsOf, withAt } from './lessons.js';

let S, saveTimer, undrag = null, sc = null;
// The part that was open when the builder was left: coming back to the same lesson (from Print, Rehearsal, the themes) opens it there again.
let last = null;
const partAt = () => { const l = S.lesson, was = last && last.at === S.at && l.blocks.some(b => b.id === last.sel); return was ? last.sel : l.blocks.length ? l.blocks[0].id : null; };

const DEMO_TEAMS = { d1: { name: 'Noor', e: 'lantern', c: 0 }, d2: { name: 'Sabr', e: 'crescent', c: 1 }, d3: { name: 'Ihsan', e: 'palm', c: 2 } };
// A copy of a block with fresh ids (a Question Board's questions get fresh ids too).
function copyBlock(b) {
  const c = JSON.parse(JSON.stringify(b));
  c.id = newBlock(b.type).id;
  for (const cat of arr(c.cats)) for (const t of arr(cat.tiles)) t.id = newBlock(t.type).id;
  return c;
}

const isPlay = b => isActivity(b) || b.type === 'board' || b.type === 'buzzer';

// own: a student's lesson (#/class/lesson/ID). The same builder, kept under their account (classroom.js) and sent to the teacher.
const issues = b => (S.own ? draftIssues(b) : problems(b));
async function enterOwn(id) {
  const uid = db.uid(), all = (await db.get(at('lessons', uid))) || {}, had = !!all[id], d = readDraft(all[id]);
  S.own = { uid, others: Object.entries(all).filter(([k]) => k !== id).flatMap(([, l]) => picsOf(readDraft(l))), send: false, failed: '' };
  if (!had) { d.made = db.now(); d.blocks = [newBlock('title')]; }
  S.lesson = d; S.at = at('lessons', uid, id); S.sel = partAt();
  loadSet(); applyTheme(d.theme);
}
// by: the maker of a lesson another teacher lets you change (#/lead/edit/ID/MAKER, PLAN.md B2); '' for your own.
export async function enter(id, own, by) {
  if (sc) { sc.clear(); sc = null; }
  const me = db.uid(), maker = by && by !== me ? by : '';
  S = { id, lesson: undefined, sel: null, adding: false, saved: true, drag: null, over: null, step: 'live', err: '', tile: null, paste: null, reuse: null, own: null,
    by: maker, at: lessonAt(id, maker || undefined), tail: maker ? '/' + maker : '', lost: false };
  if (own) { await enterOwn(id); listen(); return; }
  // Everything it needs is asked for at once, not one answer after another.
  const mine = S, ask = p => db.get(p), own1 = loadMyThemes(ask), fresh = ask(S.at), let_ = ask(withAt(id, maker ? me : undefined, maker || undefined)).catch(() => null);      // own1: the leader's own themes, for the picker; let_: who may change it
  fresh.catch(() => {});
  // A lesson shared with you: it opens only while its maker still lets you change it (asked here too: the local copy checks no rules),
  // and a refused read says the same.
  let l = null;
  const was = maker ? undefined : known(S.at);
  if (was && typeof was === 'object' && was.id === id) {
    // One of your own, as the dashboard had it a moment ago: it stands there at once. The newest comes in the next moment and is taken over as
    // a change from elsewhere would be (it hardly ever is one); nothing is saved before that.
    l = JSON.parse(JSON.stringify(was)); mine.sure = false;
    fresh.then(v => { mine.sure = true; if (mine === S) taken(mine, v); else if (!v) mine.saved = true; else if (!mine.saved && (+v.updatedAt || 0) !== mine.seen) mine.lesson = blend(mine, v); }, err => { console.warn(err); mine.sure = true; }).then(() => { if (!mine.saved && mine.lesson) save(mine); });
  } else {
    try { l = await fresh; if (maker && (await let_) !== true) l = null; } catch (err) { if (!maker) throw err; console.warn(err); l = null; }
    if (mine !== S) return;
  }
  if (!l || typeof l !== 'object') { S.lesson = null; S.lost = !!maker; return; }
  l.blocks = arr(l.blocks).map(fix);
  S.lesson = l; S.seen = +l.updatedAt || 0;
  S.sel = partAt();
  const setFor = S; loadSet();
  // With a screen language on (settings/langs, PLAN.md C4) each part gets the tick "Keep this part as written"; with none, nothing changes.
  db.get('settings/langs').then(v => { if (setFor === S && v && typeof v === 'object' && Object.keys(v).some(k => v[k] === true)) { setFor.slangs = true; invalidate(); } }, () => {});
  const worn = () => mine === S && !!mine.lesson && mine.lesson.theme === l.theme;
  if (isMine(l.theme) && !themeData(l.theme)) await own1; else own1.then(() => { if (worn()) { if (isMine(l.theme)) applyTheme(l.theme); invalidate(); } });
  if (mine !== S) return;
  applyTheme(l.theme);
  wearLesson(l.theme, worn); // "Your own picture" (mytheme.js): it comes when it is here, the page does not wait for it
  // Worked on together (shared with you, or yours and shared): listen to it while it is open, so that two people do not overwrite each
  // other. A lesson nobody else may change gets no listener and behaves as it always did.
  const together = () => {
    sc = scope();
    sc.watch('lesson', mine.at, v => taken(mine, v));
    // The line gone: nothing is sent until it is back and what the other teacher changed meanwhile has arrived (taken), or the whole lesson
    // as it was here would lie over their work.
    sc.watch('line', '.info/connected', v => {
      mine.down = v === false;
      if (v === true && mine.waits) { mine.waits = false; clearTimeout(saveTimer); saveTimer = setTimeout(flush, 1500); }
    });
    // the maker taking the access back: online the lesson's own read is refused too; the local copy checks no rules
    if (maker) sc.watch('grant', withAt(id, me, maker), v => { if (v !== true) taken(mine, null); });
  };
  if (maker) together(); else let_.then(v => { if (mine === S && !sc && sharedTo(v)) together(); });
  listen();
}
// "Translations" beside Print (view-words.js) shows once the lesson has a kept translation: the stamps on it say so (said, lesson-say.js).
const saidIn = l => !!l.said && typeof l.said === 'object' && Object.keys(l.said).length > 0;
const sharedTo = v => !!v && typeof v === 'object' && Object.keys(v).some(k => v[k] === true);

// The lesson changed somewhere else (another teacher, or you on another device). Your own last save comes back too: it is known by its
// time (updatedAt) and left alone. With nothing unsaved, the lesson on screen becomes the new one; with an unsaved change, the part you
// are on (and the title while you type it) stays yours, everything else is taken from the new one, and your save goes ahead.
// The lesson as it is now (v), with the unsaved change of this page in it: the part one is on, and the title while it is typed.
function blend(mine, v) {
  const now = mine.lesson, next = { ...v, blocks: arr(v.blocks).map(fix) };
  if (!mine.saved) {
    const i = now.blocks.findIndex(b => b.id === mine.sel), at = next.blocks.findIndex(b => b.id === mine.sel);
    if (i >= 0) { if (at >= 0) next.blocks[at] = now.blocks[i]; else next.blocks.splice(Math.min(i, next.blocks.length), 0, now.blocks[i]); }
    const el = document.activeElement;
    if (el && el.classList && el.classList.contains('ed-title')) next.title = now.title;
  }
  return next;
}
function taken(mine, v) {
  if (mine !== S || !mine.lesson || mine.own) return;
  if (!v || typeof v !== 'object') {         // deleted, or no longer shared with you: nothing more is saved
    clearTimeout(saveTimer); mine.saved = true; mine.lesson = null; mine.lost = !!mine.by;
    if (sc) { sc.clear(); sc = null; }
    invalidate(); return;
  }
  if ((+v.updatedAt || 0) === mine.seen) return;
  const now = mine.lesson, next = blend(mine, v);
  mine.seen = +v.updatedAt || 0;
  mine.lesson = next; mine.undo = null;     // (what could be put back belonged to the lesson as it was)
  if (!next.blocks.some(b => b.id === mine.sel)) mine.sel = next.blocks.length ? next.blocks[Math.min(Math.max(0, now.blocks.findIndex(b => b.id === mine.sel)), next.blocks.length - 1)].id : null;
  if (mine.tile && !next.blocks.some(b => arr(b.cats).some(c => arr(c.tiles).some(t => t.id === mine.tile)))) mine.tile = null;
  if (next.theme !== now.theme) { applyTheme(next.theme); wearLesson(next.theme, () => mine.lesson === next && next.theme === mine.lesson.theme); }
  invalidate();
}
// How much of the screen is to be seen above the keyboard (--seen), so that on a phone the slide stays in view while its text is written.
const page = document.documentElement, writes = el => !!el && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color|file)$/.test(el.type)));
function seen() {
  const v = window.visualViewport, kb = parseFloat(page.style.getPropertyValue('--kb')) || 0, h = Math.round(Math.min(innerHeight - kb, v && Math.abs(v.scale - 1) < 0.05 ? v.height : innerHeight)), small = Math.min(screen.width, screen.height) < 600;
  if (h > 80) page.style.setProperty('--seen', h + 'px'); page.classList.toggle('ed-typing', small && writes(document.activeElement) && !!document.activeElement.closest('.ed-form') && h < Math.max(innerHeight, page.clientHeight, innerWidth < innerHeight ? screen.height * 0.8 : screen.height * 0.75) * 0.78);
  if (page.classList.contains('ed-typing') && (window.scrollY || page.scrollTop)) window.scrollTo(0, 0);
}
let seenTimer = 0; const seenSoon = () => { seen(); clearTimeout(seenTimer); seenTimer = setTimeout(() => { seen(); const el = document.activeElement; if (page.classList.contains('ed-typing') && writes(el)) el.scrollIntoView({ block: 'nearest' }); }, 180); };
function watchSeen(on) {
  const f = on ? 'addEventListener' : 'removeEventListener'; window[f]('resize', seenSoon); window[f]('halaqah-keyboard', seenSoon); if (window.visualViewport) window.visualViewport[f]('resize', seenSoon);
  for (const e of ['focusin', 'focusout']) document[f](e, seenSoon); if (navigator.virtualKeyboard) navigator.virtualKeyboard[f]('geometrychange', seenSoon);
  if (on) seen(); else { page.style.removeProperty('--seen'); page.classList.remove('ed-typing'); }
}
const showChosen = () => setTimeout(() => { const el = document.querySelector('.ed-list .bl.sel'); if (el) el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, 80);
// (opened again where it was left: the chosen part in the middle of the list, clear of the button that lies over the list's end)
const midChosen = () => { const el = document.querySelector('.ed-list .bl.sel'); if (!el) return; const box = el.parentNode, r = el.getBoundingClientRect(), b = box.getBoundingClientRect(); box.scrollTop += (r.top + r.bottom - b.top - b.bottom) / 2; box.scrollLeft += (r.left + r.right - b.left - b.right) / 2; };
function listen() {
  watchSeen(true); document.addEventListener('paste', onPaste); window.addEventListener('beforeunload', closing);
  if (last && last.at === S.at && last.sel === S.sel) setTimeout(midChosen, 80);
  if (undrag) undrag(); undrag = dragPictures(() => { const b = S && S.lesson ? selected() : null; return b && b.type === 'slide' ? b : null; }, touch);
}

export function leave() { clearTimeout(restAt); restAt = 0; document.removeEventListener('keydown', themeKey); if (S && S.lesson) last = { at: S.at, sel: S.sel }; watchSeen(false); document.removeEventListener('paste', onPaste); window.removeEventListener('beforeunload', closing); if (undrag) undrag(); undrag = null; flush(true); if (sc) { sc.clear(); sc = null; } }

// ver: each change has its number, so that a save which arrives late never says "Saved" about a change made after it (it was then never sent).
function touch() { S.saved = false; S.ver = (S.ver || 0) + 1; clearTimeout(saveTimer); saveTimer = setTimeout(flush, 500); }
function flush(now) {
  clearTimeout(saveTimer);
  if (!S || !S.lesson || S.saved) return;
  if (S.down && !S.own && now !== true) { S.waits = true; return; }
  if (S.own) { flushOwn(S); return; }
  if (S.sure !== false) save(S);      // (else it is saved as soon as the newest is here: enter)
}
function save(s) {
  const ver = s.ver;
  s.lesson.updatedAt = s.seen = db.now();       // (seen: this save, coming back from a listener, is not a change from elsewhere)
  db.set(s.at, s.lesson).then(() => { s.failed = ''; if (s.ver === ver) s.saved = true; invalidate(); }, err => {
    console.warn(err);
    s.failed = refused(err) ? t('That could not be saved: the site refused it. Check that you are signed in as a teacher, then try again.') : t('That could not be saved. Check the internet connection, then change anything to try again.');
    invalidate();
  });
}
const refused = err => /permission/i.test(String((err && (err.code || err.message)) || ''));
// The page closed or reloaded with a change still on its way: sent at once; without a connection the browser asks first (it would be lost).
function closing(e) { if (!S || !S.lesson || S.saved) return; flush(); if (db.connected && !db.connected()) { e.preventDefault(); e.returnValue = ''; } }

function flushOwn(s) {
  const ver = s.ver;
  s.lesson.at = db.now();
  const rec = writeDraft(s.lesson);
  if (rec.body.length > BODY_MAX) { s.own.failed = t('This lesson is too long to save. Make it a little shorter.'); invalidate(); return Promise.resolve(false); }
  return db.set(at('lessons', s.own.uid, s.id), rec).then(() => { s.own.failed = ''; if (s.ver === ver) s.saved = true; invalidate(); return true; },
    err => { console.warn(err); s.own.failed = refused(err) ? t('Your teacher has switched making lessons off for the class.') : t('That could not be saved. Check the internet connection, then change anything to try again.'); invalidate(); return false; });
}
async function send() {
  if (draftProblems(S.lesson).length) return;
  const s = S; clearTimeout(saveTimer); s.saved = false; s.lesson.sent = db.now(); s.own.busy = true;
  const ok = await flushOwn(s); s.own.busy = false;
  if (ok) location.hash = '#/class/lessons'; else s.lesson.sent = 0;
}

const blocks = () => S.lesson.blocks;
// A lesson nothing was written in yet: at most its title page, with no words of its own. Pasted text then brings its theme and choices too.
const fresh = () => { const b = blocks(); return !b.length || (b.length === 1 && b[0].type === 'title' && !String(b[0].subtitle || '').trim() && !b[0].notes); };
function pasteIn(l, r) {
  const isNew = fresh(), first = r.blocks[0], head = isNew && first && first.type === 'title' ? first.title : '';
  if (!l.title) l.title = r.title || head || l.title;
  if (isNew) {
    Object.assign(l, r.settings); if (r.settings.theme) applyTheme(l.theme);
    if (head && blocks().length && !String(blocks()[0].title || '').trim()) blocks().splice(0, 1);      // (its own title page takes the empty one's place)
  }
  insertMany(r.blocks.map(fix));
}
const selected = () => blocks().find(b => b.id === S.sel) || null;

function insertAfterSelected(b) {
  showChosen();
  const i = blocks().findIndex(x => x.id === S.sel);
  blocks().splice(i < 0 ? blocks().length : i + 1, 0, b);
  S.sel = b.id; S.adding = false; S.step = 'live'; S.tile = null;
  touch();
}
// Several blocks at once (pasted as text, or copied from another lesson), in order, after the selected one.
function insertMany(list) {
  showChosen();
  if (!list.length) return;
  const i = blocks().findIndex(x => x.id === S.sel);
  blocks().splice(i < 0 ? blocks().length : i + 1, 0, ...list);
  S.sel = list[0].id; S.adding = false; S.paste = S.reuse = null; S.step = 'live'; S.tile = null;
  touch();
}
function openReuse() {
  const o = S.reuse = { lessons: undefined, sessions: [], from: null, ticked: {} };
  S.adding = false;
  db.get(lessonsOf()).then(v => { o.lessons = v || {}; invalidate(); }, () => { o.lessons = {}; invalidate(); });      // your own lessons
  // Past halaqahs tell the recap which questions the teams found hardest.
  // (Only a teacher who may read them: "Run a halaqah" or "Who did what" on the Roles tab, PLAN.md B3.)
  const may = k => !db.auth.can || db.auth.can(k);
  if (may('run') || may('did')) db.get('history/sessions').then(v => { o.sessions = Object.values(v || {}).sort((a, b) => (b.at || 0) - (a.at || 0)); invalidate(); }, () => {});
}
function move(b, dir) {
  const i = blocks().indexOf(b), j = i + dir;
  if (j < 0 || j >= blocks().length) return;
  blocks().splice(i, 1); blocks().splice(j, 0, b); touch();
}
// What was just deleted can be put back for a while (a slide, a category or a question of a board): no question is asked first.
let undoTimer = 0;
function canUndo(text, back) { S.undo = { text, back }; clearTimeout(undoTimer); const mine = S.undo; undoTimer = setTimeout(() => { if (S && S.undo === mine) { S.undo = null; invalidate(); } }, 10000); }
const undoBar = () => (S.undo ? html`<div class="ed-undo" role="status" data-key="undo"><span>${S.undo.text}</span><button type="button" class="btn sm" data-onclick="${() => { const u = S.undo; S.undo = null; u.back(); touch(); }}">${t('Undo')}</button></div>` : '');
function takeOut(list, i, text) { const [x] = list.splice(i, 1); S.tile = null; touch(); canUndo(text, () => { list.splice(Math.min(i, list.length), 0, x); S.tile = null; }); }
function removeBlock(b) {
  const i = blocks().indexOf(b);
  blocks().splice(i, 1);
  S.sel = (blocks()[i] || blocks()[i - 1] || {}).id || null;
  touch(); canUndo(t('Deleted'), () => { blocks().splice(Math.min(i, blocks().length), 0, b); S.sel = b.id; S.tile = null; showChosen(); });
}
function dropOn(target) {
  const from = blocks().findIndex(b => b.id === S.drag), to = blocks().indexOf(target);
  if (from >= 0 && to >= 0 && from !== to) { const [b] = blocks().splice(from, 1); blocks().splice(to, 0, b); touch(); }
  S.drag = S.over = null;
}

// ---------- pictures ----------

async function attach(file, b) {
  if (!file) return;
  S.err = '';
  try {
    let id;
    if (S.own) {
      const used = new Set([...S.own.others, ...picsOf(S.lesson)]);
      id = Array.from({ length: MAX_PICS }, (_, i) => `s~${S.own.uid}~p${i}`).find(x => !used.has(x));
      if (!id) throw new Error(t('Your lessons hold {n} pictures, which is the most. Remove one to make room.', { n: MAX_PICS }));
      await saveMyImage(file, id);
    } else id = await saveImage(file);
    if (b && (b.type === 'slide' || b.type === 'spot')) { b.image = id; if (b.type === 'spot') b.spot = null; }
    else { const nb = newBlock('slide'); nb.image = id; insertAfterSelected(nb); }
    touch();
  } catch (err) { S.err = err.message || t('That picture could not be added.'); }
  invalidate();
}
function onPaste(e) {
  const file = imageFrom(e.clipboardData);
  if (!file || !S || !S.lesson) return;
  e.preventDefault();
  attach(file, selected());
}

// ---------- form pieces ----------

// A sentence with a typed bit in bold wherever the language puts it: {idea} is kept by t() and filled here (as view-play.js does).
const bold = (str, v) => str.split(/\{(\w+)\}/).map((x, i) => (i % 2 ? html`<b dir="auto">${v[x]}</b>` : x));
const fld = (label, control, hint) => html`<label class="fld"><span class="fld-l">${label}</span>${control}${hint ? html`<span class="fld-h">${hint}</span>` : ''}</label>`;
const text = (o, k, ph = '', max = 300, cls = '') => html`<input type="text" class="${cls}" dir="auto" maxlength="${max}" placeholder="${ph}" value="${(o[k] == null ? '' : o[k])}" data-oninput="${e => { o[k] = e.target.value; touch(); }}">`;
const area = (o, k, ph = '', rows = 3, cls = '') => html`<textarea rows="${rows}" class="${cls}" dir="auto" placeholder="${ph}" data-oninput="${e => { o[k] = e.target.value; touch(); }}">${(o[k] == null ? '' : o[k])}</textarea>`;
const num = (o, k, min, max, step = 5) => html`<input type="number" min="${min}" max="${max}" step="${step}" value="${(o[k] == null ? 0 : o[k])}" data-oninput="${e => { o[k] = Math.max(min, Math.min(max, +e.target.value || 0)); touch(); }}">`;

function optionRows(b, withCorrect) {
  const max = 6;
  return html`<div class="fld"><span class="fld-l">${withCorrect ? t('Answers (tick the correct one)') : t('Choices')}</span>
    ${b.options.map((o, i) => html`<div class="opt-row">
      ${withCorrect ? html`<input type="radio" name="correct-${b.id}" aria-label="${t('Correct answer')}" ${(b.correct | 0) === i ? 'checked' : ''} data-onchange="${() => { b.correct = i; touch(); }}">` : ''}
      <input type="text" dir="auto" maxlength="90" placeholder="${withCorrect ? t('Answer {n}', { n: i + 1 }) : t('Choice {n}', { n: i + 1 })}" value="${o}" data-oninput="${e => { b.options[i] = e.target.value; touch(); }}">
      <button type="button" class="btn sm ghost" aria-label="${t('Remove')}" ${b.options.length <= 2 ? 'disabled' : ''} data-onclick="${() => { b.options.splice(i, 1); if (withCorrect) { if (b.correct === i) b.correct = 0; else if (b.correct > i) b.correct--; } touch(); }}">${icon('x')}</button>
    </div>`)}
    ${b.options.length < max ? html`<button type="button" class="btn sm" data-onclick="${() => { b.options.push(''); touch(); }}">${icon('plus')} ${withCorrect ? t('Add an answer') : t('Add a choice')}</button>` : ''}
  </div>`;
}

function timing(b, withPoints, pointsLabel = t('Points')) {
  return html`<div class="row3">
    ${fld(t('Talk time (seconds)'), num(b, 'discuss', 0, 120), t('Answers stay locked this long.'))}
    ${fld(t('Answer time (seconds)'), num(b, 'seconds', 0, 600), t('0 means no limit.'))}
    ${withPoints ? fld(pointsLabel, num(b, 'points', 0, 1000, 10)) : ''}
  </div>`;
}

function imageField(b) {
  const src = imgSrc(b.image);
  return html`<div class="fld"><span class="fld-l">${t('Picture')}</span>
    <div class="img-drop ${S.over === 'img' ? 'over' : ''}"
      data-ondragover="${e => { e.preventDefault(); S.over = 'img'; }}" data-ondragleave="${() => { S.over = null; }}"
      data-ondrop="${e => { e.preventDefault(); S.over = null; attach(imageFrom(e.dataTransfer), b); }}">
      ${b.image && b.type === 'spot' ? '' : b.image ? html`<img src="${src}" alt="">` : html`<p>${icon('image')} ${matchMedia('(pointer: coarse)').matches ? t('Choose a picture from this phone.') : t('Paste a picture (Ctrl+V), drop one here, or choose a file.')}</p>`}
      <div class="img-btns">
        <label class="btn sm">${b.image ? t('Change') : t('Choose a picture')}<input type="file" accept="image/*" hidden data-onchange="${e => attach(e.target.files[0], b)}"></label>
        ${b.image ? html`<button type="button" class="btn sm ghost" data-onclick="${() => { b.image = ''; if (b.type === 'spot') b.spot = null; touch(); }}">${t('Remove')}</button>` : ''}
      </div>
    </div>
    ${!b.image && b.want ? html`<span class="fld-h">${bold(t('Idea from the lesson text: {idea}'), { idea: b.want })}</span>` : ''}
    ${S.err ? html`<span class="err">${S.err}</span>` : ''}
  </div>`;
}

// Top Answers: the answers hidden on the board.
function topFields(b) {
  return html`
    ${fld(t('Question'), area(b, 'question', t('Name something that… / Name one of the…'), 2), t('A question with several right answers works best.'))}
    <div class="fld"><span class="fld-l">${t('Answers on the board')}</span>
      <div class="top-row top-head"><span></span><span>${t('Answer')}</span><span>${t('Points')}</span><span></span></div>
      ${b.answers.map((a, i) => html`<div class="opt-row top-row">
        <span class="tag gold">${i + 1}</span>
        <input type="text" dir="auto" maxlength="60" placeholder="${t('Answer')}" value="${(a.text == null ? '' : a.text)}" data-oninput="${e => { a.text = e.target.value; touch(); }}">
        <input type="number" min="0" max="500" step="5" aria-label="${t('Points')}" title="${t('Points')}" value="${(a.points == null ? 0 : a.points)}" data-oninput="${e => { a.points = Math.max(0, Math.min(500, +e.target.value || 0)); touch(); }}">
        <button type="button" class="btn sm ghost" aria-label="${t('Remove')}" ${b.answers.length <= 2 ? 'disabled' : ''} data-onclick="${() => { b.answers.splice(i, 1); touch(); }}">${icon('x')}</button>
        <input type="text" class="alts" dir="auto" maxlength="120" placeholder="${t('Also accept (commas between)')}" value="${(a.alts == null ? '' : a.alts)}" data-oninput="${e => { a.alts = e.target.value; touch(); }}">
      </div>`)}
      ${b.answers.length < 8 ? html`<button type="button" class="btn sm" data-onclick="${() => { b.answers.push(newTopAnswer(10)); touch(); }}">${icon('plus')} ${t('Add an answer')}</button>` : ''}
      <span class="fld-h">${t('Give the answers teams are least likely to think of the most points, or the most important ones: your choice. Spelling slips are forgiven, and during the halaqah you can give or take an answer by hand.')}</span>
    </div>
    <label class="check"><input type="checkbox" ${b.turns ? 'checked' : ''} data-onchange="${e => { b.turns = e.target.checked; touch(); }}">
      <span><b>${t('Take turns out loud')}</b><small>${t('Phones do not type. Teams take turns to say a guess; you tap the answer it matches, or Not on the board. Three misses and a team sits out the rest of this board.')}</small></span></label>
    ${b.turns ? '' : html`<div class="row3">
      ${fld(t('Guesses per team'), num(b, 'guesses', 1, 8, 1), t('Fewer guesses than answers makes teams choose carefully.'))}
      ${fld(t('Talk time (seconds)'), num(b, 'discuss', 0, 180), t('Guessing stays locked this long.'))}
      ${fld(t('Guessing time (seconds)'), num(b, 'seconds', 0, 600), t('0 means no limit.'))}
    </div>`}`;
}

// Question Board: categories, each with a few questions worth more as they get harder.
function boardFields(b) {
  const setType = (c, ti, type) => {
    const t = c.tiles[ti], words = t.question || t.sentence || '';
    if (t.type === type) return;
    c.tiles[ti] ={ ...newTile(t.points, type), id: t.id, [type === 'blank' ? 'sentence' : 'question']: words };
    touch();
  };
  return html`
    ${fld(t('Title'), text(b, 'title', t('Question Board'), 60))}
    ${b.cats.map((c, ci) => html`<div class="qb-ed" data-key="cat-${ci}">
      <div class="opt-row"><input type="text" dir="auto" maxlength="28" placeholder="${t('Category {n}, for example: Prophets', { n: ci + 1 })}" value="${(c.name == null ? '' : c.name)}" data-oninput="${e => { c.name = e.target.value; touch(); }}">
        <button type="button" class="btn sm ghost" title="${t('Remove this category')}" aria-label="${t('Remove this category')}" ${b.cats.length <= 1 ? 'disabled' : ''} data-onclick="${() => takeOut(b.cats, ci, t('Category deleted'))}">${icon('trash')}</button></div>
      ${c.tiles.map((q, ti) => S.tile === q.id ? html`<div class="qb-ed-open" data-key="open-${q.id}">
          <div class="qb-ed-top">
            <label class="qb-ed-pts"><span class="fld-l">${t('Points')}</span><input type="number" min="0" max="1000" step="50" value="${(q.points == null ? 0 : q.points)}" data-oninput="${e => { q.points = Math.max(0, Math.min(1000, +e.target.value || 0)); touch(); }}"></label>
            <div class="seg">${TILE_TYPES.map(k => html`<button type="button" class="${q.type === k ? 'on' : ''}" data-onclick="${() => setType(c, ti, k)}">${typeLabel(k)}</button>`)}</div>
          </div>
          ${fields(q, true)}
          <div class="sheet-btns">
            <button type="button" class="btn sm ghost" data-onclick="${() => takeOut(c.tiles, ti, t('Question deleted'))}">${icon('trash')} ${t('Remove this question')}</button>
            <button type="button" class="btn sm primary" data-onclick="${() => { S.tile = null; }}">${icon('check')} ${t('Done')}</button>
          </div>
        </div>`
        : html`<button type="button" class="qb-ed-tile" data-key="tile-${q.id}" data-onclick="${() => { S.tile = q.id; S.step = 'live'; }}">
          <span class="tag gold">${(q.points == null ? 0 : q.points)}</span><span class="tx" dir="auto">${summary(q) || t('Write this question')}</span>
          ${problems(q).length ? html`<span class="bl-warn" title="${t('Not finished')}">${icon('alert')}</span>` : icon('pen')}</button>`)}
      ${c.tiles.length < 5 ? html`<button type="button" class="btn sm" data-onclick="${() => { const t = newTile(((c.tiles[c.tiles.length - 1] || {}).points || 0) + 100); c.tiles.push(t); S.tile = t.id; touch(); }}">${icon('plus')} ${t('Add a question')}</button>` : ''}
    </div>`)}
    ${b.cats.length < 6 ? html`<button type="button" class="btn sm" data-onclick="${() => { b.cats.push(newCat()); touch(); }}">${icon('plus')} ${t('Add a category')}</button>` : ''}
    <div class="row3">
      ${fld(t('Talk time (seconds)'), num(b, 'discuss', 0, 120), t('For every question on the board.'))}
      ${fld(t('Answer time (seconds)'), num(b, 'seconds', 0, 600), t('0 means no limit.'))}
    </div>`;
}

function fields(b, bare = false) {
  switch (b.type) {
    case 'top': return topFields(b);
    case 'board': return boardFields(b);
    case 'cloud': return cloudFields(b, { fld, area, timing });
    case 'memorise': return memFields(b, { fld, text, touch });
    case 'spot': return spotFields(b, { fld, area, timing, touch, imageField });
    case 'clues': return clueFields(b, { fld, area, timing, touch });
    case 'buzzer': return buzzerFields(b, { fld, text, num, touch });
    case 'title': return html`${fld(t('Title'), text(b, 'title', t('For example: Sabr'), 80))}${fld(t('Line underneath'), text(b, 'subtitle', t('Optional'), 140))}`;
    case 'slide': return html`
      ${fld(t('Heading'), text(b, 'heading', t('Optional'), 120))}
      ${fld(t('Points'), area(b, 'body', t('One point per line'), 4), t('Each line becomes one point on the screen. Keep them short: you do the talking.'))}
      ${imageField(b)}
      ${b.image ? html`${placeField(b, touch)}${fld(t('Caption'), text(b, 'caption', t('Optional'), 140))}` : ''}`;
    case 'ayah': return html`
      <div class="seg">${['ayah', 'hadith'].map(k => html`<button type="button" class="${b.kind === k ? 'on' : ''}" data-onclick="${() => { b.kind = k; touch(); }}">${k === 'ayah' ? t('Ayah') : t('Hadith')}</button>`)}</div>
      ${fld(t('Arabic'), area(b, 'arabic', t('Paste the Arabic text'), 3, 'arabic'), S.own ? t('Copy it from a source you trust, never from memory. If you are not sure, fill in only the reference: your teacher adds the words.') : t('Paste it from a source you trust. This site never writes or changes this text.'))}
      ${fld(t('Translation'), area(b, 'translation', t('Paste or type the translation'), 3))}
      ${fld(t('Reference'), text(b, 'reference', b.kind === 'hadith' ? t('For example: {ref}', { ref: 'Sahih Muslim 2999' }) : t('For example: {ref}', { ref: 'Al-Baqarah 2:153' }), 120))}`;
    case 'choice': return html`${fld(t('Question'), area(b, 'question', t('What do you want teams to decide?'), 2))}${optionRows(b, true)}${bare ? '' : timing(b, true)}`;
    case 'poll': return html`${fld(t('Question'), area(b, 'question', t('A question with no single right answer'), 2))}${optionRows(b, false)}${timing(b, false)}`;
    case 'truefalse': return html`
      ${fld(t('Statement'), area(b, 'question', t('A statement that is true or false'), 2))}
      <div class="fld"><span class="fld-l">${t('The statement is')}</span><div class="seg">${[true, false].map(v => html`<button type="button" class="${!!b.correct === v ? 'on' : ''}" data-onclick="${() => { b.correct = v; touch(); }}">${v ? t('True') : t('False')}</button>`)}</div></div>
      ${bare ? '' : timing(b, true)}`;
    case 'blank': return html`
      ${fld(t('Sentence'), area(b, 'sentence', 'Indeed, Allah is with the ___.', 2), t('Type ___ (three underscores) where the missing word goes.'))}
      <div class="fld"><span class="fld-l">${t('Answers you accept')}</span>
        ${b.answers.map((a, i) => html`<div class="opt-row">
          <input type="text" dir="auto" maxlength="60" placeholder="${i ? t('Another spelling, wording or the Arabic') : t('The answer shown on the big screen')}" value="${a}" data-oninput="${e => { b.answers[i] = e.target.value; touch(); }}">
          <button type="button" class="btn sm ghost" aria-label="${t('Remove')}" ${b.answers.length <= 1 ? 'disabled' : ''} data-onclick="${() => { b.answers.splice(i, 1); touch(); }}">${icon('x')}</button>
        </div>`)}
        ${b.answers.length < ACCEPT_MAX ? html`<button type="button" class="btn sm" data-onclick="${() => { b.answers.push(''); touch(); }}">${icon('plus')} ${t('Add another accepted answer')}</button>` : ''}
        <span class="fld-h">${t('Capitals, “the”, “al-” and small spelling slips are forgiven. You can also accept an answer by hand during the halaqah.')}</span>
      </div>
      ${bare ? '' : timing(b, true)}`;
    case 'match': return html`
      ${fld(t('Instruction'), area(b, 'question', t('For example: Match each prophet to the book he was given.'), 2))}
      <div class="fld"><span class="fld-l">${t('Pairs: each item with its match')}</span>
        ${b.pairs.map((p, i) => html`<div class="pair-row"><span class="tag">${i + 1}</span>
          <input type="text" dir="auto" maxlength="60" placeholder="${t('Item')}" value="${p.a}" data-oninput="${e => { p.a = e.target.value; touch(); }}">
          <input type="text" dir="auto" maxlength="60" placeholder="${t('Its match')}" value="${p.b}" data-oninput="${e => { p.b = e.target.value; touch(); }}">
          <button type="button" class="btn sm ghost" aria-label="${t('Remove')}" ${b.pairs.length <= 2 ? 'disabled' : ''} data-onclick="${() => { b.pairs.splice(i, 1); touch(); }}">${icon('x')}</button>
        </div>`)}
        ${b.pairs.length < 6 ? html`<button type="button" class="btn sm" data-onclick="${() => { b.pairs.push({ a: '', b: '' }); touch(); }}">${icon('plus')} ${t('Add a pair')}</button>` : ''}
        <span class="fld-h">${t('Teams see the right-hand side mixed up. They score for every pair they get right.')}</span>
      </div>
      ${timing(b, true)}`;
    case 'order': return html`
      ${fld(t('Question'), area(b, 'question', t('For example: Put the five daily prayers in order, starting at dawn.'), 2))}
      <div class="fld"><span class="fld-l">${t('Items, in the right order')}</span>
        ${b.items.map((it, i) => html`<div class="opt-row"><span class="tag">${i + 1}</span>
          <input type="text" dir="auto" maxlength="60" placeholder="${t('Item {n}', { n: i + 1 })}" value="${it}" data-oninput="${e => { b.items[i] = e.target.value; touch(); }}">
          <button type="button" class="btn sm ghost" aria-label="${t('Remove')}" ${b.items.length <= 3 ? 'disabled' : ''} data-onclick="${() => { b.items.splice(i, 1); touch(); }}">${icon('x')}</button>
        </div>`)}
        ${b.items.length < 6 ? html`<button type="button" class="btn sm" data-onclick="${() => { b.items.push(''); touch(); }}">${icon('plus')} ${t('Add an item')}</button>` : ''}
        <span class="fld-h">${t('Type them in the right order. Teams see them mixed up, and score for every one they put in the right place.')}</span>
      </div>
      ${timing(b, true)}`;
    case 'guess': return html`
      ${fld(t('Question'), area(b, 'question', t('A “how many” question'), 2))}
      <div class="row3">
        ${fld(t('The right number'), text(b, 'answer', t('For example: 114'), 12))}
        ${fld(t('What it counts'), text(b, 'unit', t('Optional: surahs, years…'), 20))}
      </div>
      <p class="fld-h">${t('The team with the nearest number scores. If two teams are equally near, both score.')}</p>
      ${timing(b, true)}`;
    case 'short': return html`${fld(t('Question'), area(b, 'question', t('A “why” or “what would you do” question'), 2))}${timing(b, true, t('Points for a starred answer'))}`;
    default: return '';
  }
}

function form(b) {
  const T = TYPES[b.type], i = blocks().indexOf(b), probs = issues(b);
  return html`<section class="card ed-form" data-key="form-${b.id}">
    <header class="ed-form-head">
      <span class="bl-ic ${isPlay(b) ? 'play' : ''}">${icon(T.icon)}</span>
      <div><b>${typeLabel(b.type)}</b><small>${typeHint(b.type)}</small></div>
      <div class="ed-tools">
        <button class="btn sm ghost" title="${t('Move up')}" aria-label="${t('Move up')}" ${i === 0 ? 'disabled' : ''} data-onclick="${() => move(b, -1)}">${icon('up')}</button>
        <button class="btn sm ghost" title="${t('Move down')}" aria-label="${t('Move down')}" ${i === blocks().length - 1 ? 'disabled' : ''} data-onclick="${() => move(b, 1)}">${icon('down')}</button>
        <button class="btn sm ghost" title="${t('Make a copy')}" aria-label="${t('Make a copy')}" data-onclick="${() => insertAfterSelected(copyBlock(b))}">${icon('copy')}</button>
        <button class="btn sm ghost" title="${t('Delete')}" aria-label="${t('Delete')}" data-onclick="${() => removeBlock(b)}">${icon('trash')}</button>
      </div>
    </header>
    ${fields(b)}
    ${SPEAK.includes(b.type) && b.type !== 'title' ? fld(t('Listen for'), text(b, 'listen', t('For example: Who does Allah ﷻ say He is with?'), 140, 'own-way'), t('Shown on the phones while you speak, to give them something to listen for.')) : ''}
    ${S.slangs && !S.own && b.type !== 'ayah' && b.type !== 'memorise' ? html`<label class="check"><input type="checkbox" ${b.asis === true ? 'checked' : ''} data-onchange="${e => { if (e.target.checked) b.asis = true; else delete b.asis; touch(); }}"><span><b>${t('Keep this part as written')}</b><small>${t('Its words are never translated for the phones and the big screen.')}</small></span></label>` : ''}
    ${S.own ? fld(t('What you want to say'), area(b, 'notes', t('Notes for when you present it. Your teacher sees them too, the room does not.'), 3)) : fld(t('Your private notes'), area(b, 'notes', t('What you want to say here. Only you see this, on your remote.'), 3))}
    ${probs.length ? html`<p class="warn">${icon('alert')} ${probs.join(' ')}</p>` : ''}
  </section>`;
}

// ---------- preview of the big screen ----------

function preview(outer) {
  // On a Question Board, the question being edited is previewed; otherwise the grid.
  const tile = outer.type === 'board' ? playing(outer, S.tile) : null, b = tile || outer;
  const act = isActivity(b), step = act ? S.step : 'show', idx = blocks().indexOf(outer);
  const pub = { idx, total: blocks().length, block: publicBlock(b), step, opensAt: 0, endsAt: null, worth: tile ? +tile.points || null : act ? worthOf(S.lesson, idx) || null : null };
  if (b.type === 'board') { pub.turn = 'd1'; const first = arr(arr(b.cats)[0] && b.cats[0].tiles)[0]; if (first) pub.done = { [first.id]: true }; }
  if (b.type === 'top' && b.turns && step === 'live') { // taking turns: one answer found, one team with a miss
    pub.turns = { live: true, now: 'd2', miss: { d3: 1 } };
    pub.reveal = { rows: topAnswers(b).map((a, i) => (i === 1 ? { pts: +a.points || 0, text: a.text, teams: ['d1'] } : {})) };
  } else if (b.type === 'top' && step === 'reveal') {
    pub.reveal = { rows: topAnswers(b).map((a, i) => (i === 0 ? { pts: +a.points || 0 } : { pts: +a.points || 0, text: a.text, teams: i % 2 ? ['d1'] : ['d1', 'd2'] })) };
    pub.last = { id: b.id, res: {} };
  } else if (step === 'reveal') {
    const right = b.type === 'choice' ? cleanOptions(b).findIndex(o => o.i === (b.correct | 0)) : b.type === 'truefalse' ? !!b.correct : 0;
    const wrong = b.type === 'truefalse' ? !b.correct : right === 0 ? 1 : 0;
    pub.reveal = revealOf(b, { d1: { v: right }, d2: { v: right }, d3: { v: wrong } });
    const n = b.type === 'match' ? cleanPairs(b).length : cleanItems(b).length, half = Math.round(((pub.worth || 0) / 2) / 5) * 5;
    pub.last = { id: b.id, res: !isGraded(b) ? {}
      : b.type === 'spot' ? spotDemo(b, pub.worth || 0)
      : b.type === 'guess' ? { d1: { ok: true, d: pub.worth, v: (+b.answer || 0) + 2 }, d2: { ok: false, d: 0, v: (+b.answer || 0) - 9 } }
      : b.type === 'match' || b.type === 'order' ? { d1: { ok: true, d: pub.worth, n, of: n }, d2: { ok: false, d: half, n: Math.ceil(n / 2), of: n } }
      : { d1: { ok: true, d: pub.worth }, d2: { ok: true, d: pub.worth }, d3: { ok: false, d: 0 } } };
  }
  if (b.type === 'cloud' && step !== 'ready') pub.wall = demoCloud();
  if (b.type === 'memorise') pub.mem = memDemo(b);
  const bzr = b.type === 'buzzer';
  if (bzr) pub.bz = buzzerDemo(b, S.step);
  if (b.type === 'clues' && step === 'live') pub.clue = clueDemo(b);
  return html`<aside class="ed-prev">
    <div class="ed-prev-head"><span class="eyebrow">${t('On the big screen')}</span>
      ${bzr ? buzzerDemoTabs(S.step, k => { S.step = k; }) : ''}
      ${act ? html`<div class="seg sm">${[['ready', t('Question')], ['live', t('Answering')], ['reveal', t('Reveal')]].map(([k, l]) => html`<button type="button" class="${S.step === k ? 'on' : ''}" data-onclick="${() => { S.step = k; }}">${l}</button>`)}</div>` : ''}
    </div>
    <div class="preview" ${S.themes && S.dress && plain(S.lesson.theme) ? raw(`style="${String(shotStyle(S.lesson.theme)).replace(/"/g, '&quot;')}"`) : ''}>${stage({ title: S.lesson.title, code: 'DEMO', joinHost: t('your site'), autoNames: true, pub, teams: DEMO_TEAMS, marks: 2, edit: true })}</div>
    <p class="fld-h">${bzr ? buzzerNote() : act ? t('Teams answer on their phones. The numbers here are made up for the preview.')
      : b.type === 'board' ? t('Teams take turns to pick on their phones, or you tap the tile on your remote. Open one of the questions to preview it.')
      : b.type === 'slide' && b.image ? t('Drag the picture to any spot, and pull its gold corner to change its size.') : t('Phones show “Eyes up” and your “Listen for” line while this is on screen.')}</p>
  </aside>`;
}

// ---------- the page ----------

function addSheet() {
  const tile = t => html`<button class="add-tile" data-onclick="${() => insertAfterSelected(newBlock(t))}"><span class="bl-ic ${SPEAK.includes(t) ? '' : 'play'}">${icon(TYPES[t].icon)}</span><span><b>${typeLabel(t)}</b><small>${typeHint(t)}</small></span></button>`;
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) S.adding = false; }}">
    <div class="sheet wide">${closeX(() => { S.adding = false; })}
      <h2>${t('Add to the lesson')}</h2>
      <div class="add-cols">
        <div><div class="eyebrow">${t('You speak')}</div>${SPEAK.map(tile)}<div class="eyebrow">${t('Game rounds')}</div>${GAMES.map(tile)}</div>
        <div><div class="eyebrow">${t('Teams play')}</div>${PLAY.map(tile)}</div>
      </div>
      ${S.own ? '' : html`<div class="add-quick">
        <div class="eyebrow">${t('Several at once')}</div>
        <button class="add-tile" data-onclick="${() => { S.adding = false; S.paste = { text: '' }; }}"><span class="bl-ic">${icon('pen')}</span><span><b>${t('Paste as text')}</b><small>${t('Type or paste several parts at once')}</small></span></button>
        <button class="add-tile" data-onclick="${openReuse}"><span class="bl-ic">${icon('copy')}</span><span><b>${t('From another lesson')}</b><small>${t('Copy parts of it, or add a recap of an earlier week')}</small></span></button>
      </div>`}
    </div>
  </div>`;
}

// (a theme with a picture behind it is put on the usual way: mytheme.js puts the picture up)
const plain = t => !isPic(t) && !(isMine(t) && (!themeData(t) || themeData(t).pic));
let restAt = 0;
const restNow = () => { if (!restAt) return; clearTimeout(restAt); restAt = 0; if (S && S.lesson) applyTheme(S.lesson.theme); };
// The lesson puts on another theme; a picture of its own that is no longer worn is thrown away when the list is closed.
function wear(t) {
  const l = S.lesson, was = l.theme;
  if (t === was) return;
  // The slide and the button first, all the rest of the page a moment later: putting a theme on the whole page has every part of it worked
  // out again (a tenth of a second on a phone), and the slide waited for that. Of quick taps one after another only the last does it.
  const slide = S.themes && plain(t) && plain(was) && document.querySelector('.ed-prev > .preview');
  if (slide) {
    const mine = S; l.theme = t; S.dress = true; touch(); slide.setAttribute('style', shotStyle(t)); showPick(t);
    clearTimeout(restAt); restAt = setTimeout(() => { restAt = 0; if (S === mine && S.lesson && S.lesson.theme === t) { applyTheme(t); invalidate(); } }, 90);
    return QUIET;
  }
  if (S.own) { l.theme = t; applyTheme(t); touch(); return; }
  l.theme = t; applyTheme(t); wearLesson(t, () => S.lesson === l && l.theme === t); touch();
  if (isPic(was)) S.dropped = was;
}
// The themes, with the slide in sight (themeDock, lead.css .ed-dock): a phone held upright has the slide above and the choice below it, a phone on its side
// the two beside each other, a computer the choice in the place of the text. Every tap dresses the slide at once and the choice stays open; the x,
// Escape or the same button again closes it, and the text stands where it stood.
let stood = null;
const scrolled = () => ['.ed-main', '.ed-form'].map(s => [s, document.querySelector(s)]).filter(([, e]) => e);
function openThemes() {
  if (S.themes) { closeThemes(); return; }
  stood = scrolled().map(([s, e]) => [s, e.scrollTop]);
  S.more = false; S.themes = true; document.addEventListener('keydown', themeKey);
  requestAnimationFrame(() => {
    const d = document.querySelector('.ed-dock'); if (!d) return;
    d.focus({ preventScroll: true });      // (so that the keyboard goes on from here)
    const row = d.querySelector('.sub-tabs'), on = row && row.querySelector('.on');
    if (on) { const a = row.getBoundingClientRect(), b = on.getBoundingClientRect(); row.scrollLeft += (b.left + b.right - a.left - a.right) / 2; }
    const now = document.documentElement.classList.contains('large') && d.querySelector('.tp-one.on'); if (now) now.scrollIntoView({ block: 'nearest' });
  });
}
const themeKey = e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.modal')) { closeThemes(); invalidate(); } };
function closeThemes() {
  document.removeEventListener('keydown', themeKey);
  if (!S || !S.themes) return;
  restNow(); S.themes = S.dress = false;
  const was = stood; stood = null;
  requestAnimationFrame(() => {
    for (const [s, y] of was || []) { const e = document.querySelector(s); if (e && y) e.scrollTop = y; }
    const b = ['.ed-theme .btn', '.ed-more'].map(s => document.querySelector('.ed-top ' + s)).find(e => e && e.getClientRects().length);
    if (b && (!document.activeElement || document.activeElement === document.body)) b.focus({ preventScroll: true });
  });
  if (!S.lesson) return;
  // (never on a lesson another teacher made: what is thrown away is checked against your own lessons only)
  if (S.dropped && S.dropped !== S.lesson.theme && !S.by) { flush(); dropIfUnused(S.dropped, S.id).catch(() => {}); }
  S.dropped = null;
}

// On a phone the theme, the choices and printing wait behind one small button, so that the slide and its text have the room.
const moreBtn = () => html`<button type="button" class="btn sm ed-more" aria-label="${t('Theme and choices')}" aria-expanded="${!!S.more}" data-onclick="${() => { S.more = !S.more; }}">${icon(S.more ? 'x' : 'gear')}</button>`;

// A student's lesson: its name, its look, trying it out, and sending it.
function ownTop(l) {
  return html`<header class="ed-top own ${S.more ? 'more' : ''}">
      <div class="lh-row">${wayBack('#/class/lessons', t('Your lessons'))}<span class="saved">${S.own.failed ? t('Not saved') : S.saved ? html`${icon('check')} ${t('Saved')}` : t('Saving…')}</span></div>
      <input class="ed-title" type="text" dir="auto" maxlength="80" placeholder="${t('Name your lesson')}" aria-label="${t('Lesson name')}" value="${(l.title == null ? '' : l.title)}" data-oninput="${e => { l.title = e.target.value; touch(); }}">
      ${moreBtn()}
      <div class="ed-opts"><div class="ed-theme"><span>${t('Theme')}</span><button class="btn sm" aria-label="${t('Choose a theme')}" aria-expanded="${!!S.themes}" data-onclick="${openThemes}"><span dir="auto">${themeOf(l.theme).name}</span> ${icon('image')}</button></div>
      <a class="btn sm" href="#/class/practise/${S.id}">${icon('play')} ${t('Try it out')}</a></div>
      <button class="btn sm primary own-send" aria-label="${t('Send to my teacher')}" data-onclick="${() => { S.own.send = true; }}">${icon('upload')} <span>${t('Send to my teacher')}</span></button>
      ${S.own.failed ? html`<p class="err">${S.own.failed}</p>` : ''}
    </header>`;
}
function sendSheet(l) {
  const probs = draftProblems(l), shut = () => { S.own.send = false; };
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet">${closeX(shut)}
    <h2>${probs.length ? t('Almost ready') : t('Send this lesson to your teacher?')}</h2>
    ${probs.length ? html`<ul>${probs.map(p => html`<li>${p}</li>`)}</ul>` : html`<p>${t('Your teacher reads it, can write back to you, and may ask you to present it. You can take it back later to change it.')}</p>`}
    ${S.own.failed ? html`<p class="err">${S.own.failed}</p>` : ''}
    <div class="sheet-btns"><button class="btn" data-onclick="${shut}">${probs.length ? t('Keep working on it') : t('Not yet')}</button>${probs.length ? '' : html`<button class="btn primary" ${S.own.busy ? 'disabled' : ''} data-onclick="${send}">${icon('upload')} ${t('Send')}</button>`}</div>
  </div></div>`;
}

const themes = l => themeDock({ current: l.theme, title: l.title, onPick: wear, onClose: closeThemes, plain: !!S.own,
  onPicture: () => { closeThemes(); S.pic = openSheet(S.id, l.theme, !!S.by); }, onMake: () => { closeThemes(); location.hash = '#/lead/themes/for/' + S.id + S.tail; } });

export function view() {
  if (S.lesson === undefined) return html`<div class="center"><div class="spinner"></div></div>`;
  if (!S.lesson) return html`<div class="lead"><p class="notice">${S.lost ? t('This lesson is no longer shared with you.') : t('That lesson could not be found.')}</p><a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a></div>`;
  const l = S.lesson, b = selected();
  return html`<div class="ed ${S.themes ? 'choosing' : ''} ${S.own ? 'own' : ''}">
    ${S.own ? ownTop(l) : html`<header class="ed-top ${S.more ? 'more' : ''}">
      <div class="lh-row">${wayBack('#/lead', t('Teacher dashboard'))}<span class="saved">${S.failed ? t('Not saved') : S.saved ? html`${icon('check')} ${t('Saved')}` : t('Saving…')}</span></div>
      <input class="ed-title" type="text" dir="auto" maxlength="80" placeholder="${t('Name this lesson')}" aria-label="${t('Lesson name')}" value="${(l.title == null ? '' : l.title)}" data-oninput="${e => { l.title = e.target.value; touch(); }}">
      ${moreBtn()}
      <div class="ed-opts"><div class="ed-theme"><span>${t('Theme')}</span><button class="btn sm" aria-label="${t('Choose a theme')}" aria-expanded="${!!S.themes}" data-onclick="${openThemes}"><span dir="auto">${themeOf(l.theme).name}</span> ${icon('image')}</button></div>
      <label class="check inline" title="${t('Each marked question is worth {n}% more than the one before', { n: riseOf(l) })}"><input type="checkbox" ${l.rising !== false ? 'checked' : ''} data-onchange="${e => { l.rising = e.target.checked; touch(); }}"><span>${t('Later questions are worth more')}</span></label>
      <label class="check inline" title="${t('Every point any team earns lays tiles of one mosaic for the whole room. Team scores are still kept for your results.')}"><input type="checkbox" ${l.mosaic ? 'checked' : ''} data-onchange="${e => { l.mosaic = e.target.checked; touch(); }}"><span>${t('Play together: fill one shared mosaic instead of a leaderboard')}</span></label>
      <a class="btn sm" href="#/lead/print/${S.id}${S.tail}">${t('Print')}</a>
      ${saidIn(l) ? html`<a class="btn sm" href="#/lead/words/${S.id}${S.tail}">${t('Translations')}</a>` : ''}</div>
      <a class="btn sm primary" href="#/lead/rehearse/${S.id}${S.tail}">${icon('play')} ${t('Rehearse')}</a>
      ${S.failed ? html`<p class="err">${S.failed}</p>` : ''}
    </header>`}
    <div class="ed-body" data-onclick="${() => { if (S.more) S.more = false; }}">
      <nav class="ed-list">
        ${blocks().map((x, i) => html`<div class="bl ${x.id === S.sel ? 'sel' : ''} ${S.over === x.id ? 'over' : ''}" data-key="${x.id}" draggable="true" role="button" tabindex="0"
          data-onclick="${() => { S.sel = x.id; S.step = 'live'; S.tile = null; S.more = false; showChosen(); }}" data-onkeydown="${e => { if (e.key === 'Enter') { S.sel = x.id; S.tile = null; } }}"
          data-ondragstart="${e => { S.drag = x.id; e.dataTransfer.effectAllowed = 'move'; }}" data-ondragover="${e => { e.preventDefault(); S.over = x.id; }}"
          data-ondrop="${e => { e.preventDefault(); dropOn(x); }}" data-ondragend="${() => { S.drag = S.over = null; }}">
          <span class="bl-n">${i + 1}</span><span class="bl-ic ${isPlay(x) ? 'play' : ''}">${icon(TYPES[x.type].icon)}</span>
          <span class="bl-t"><b>${typeLabel(x.type)}</b><small dir="auto">${summary(x) || t('Empty')}</small></span>
          ${issues(x).length ? html`<span class="bl-warn" title="${t('Not finished')}">${icon('alert')}</span>` : ''}
        </div>`)}
        <button class="btn primary add-btn" aria-label="${t('Add a slide, question or game')}" data-onclick="${() => { closeThemes(); S.adding = true; }}">${icon('plus')} <span>${t('Add a slide, question or game')}</span></button>
      </nav>
      <main class="ed-main">${b ? html`${form(b)}${preview(b)}` : html`<p class="notice">${t('This lesson is empty. Add a slide, question or game to begin.')}</p>${S.themes ? preview({ id: 'none', type: 'title', title: l.title || '', sub: '' }) : ''}`}${S.themes ? themes(l) : ''}</main>
    </div>
    ${S.adding ? addSheet() : ''}
    ${S.paste ? pasteSheet(S.paste, { heading: t('Paste as text'), addLabel: n => tn(n, 'Add this part', 'Add {n} parts'), onClose: () => { S.paste = null; },
      keepsLook: !fresh(), onAdd: r => pasteIn(l, r) }) : ''}
    ${S.reuse ? reuseSheet(S.reuse, { currentId: S.by ? '' : S.id, onClose: () => { S.reuse = null; }, onAdd: list => insertMany(list.map(x => fix(copyBlock(x)))) }) : ''}
    ${S.own && S.own.send ? sendSheet(l) : ''}${undoBar()}
    ${S.pic ? picSheet(S.pic, { title: l.title, onClose: () => { S.pic = null; },
      onSaved: async t => { l.theme = t; S.pic = null; touch(); flush(); invalidate(); }, onRemoved: async () => { l.theme = 'andalus'; S.pic = null; touch(); flush(); invalidate(); } }) : ''}
  </div>`;
}
