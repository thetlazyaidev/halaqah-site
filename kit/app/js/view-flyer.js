// The weekly flyer (#/lead/flyer, HANDOFF 9.1): a picture to send to the masjid's WhatsApp group before each halaqah.
// The lesson builder's way: a slim bar on top (template and theme open as pictures in a sheet that closes again, Share),
// the words in a card and the flyer beside them. Square or tall; the words fill in from a lesson and every one can be changed.
// What was chosen is kept (flyer/last in the database), so next week only what is new needs changing.
// Nothing runs on its own: the picture is drawn once after a change (one one-off timer), and saved once after typing stops.
// The words typed for the flyer (and the first words of a new one, which are saved) are in English. it can be shown, saved and
// shared in any of the twelve languages: "Language of the flyer" at the top of the words. The boxes stay the English original; what a
// line is called in a language is found, asked for and kept in flyer-say.js, with the sheet of the lessons (say-sheet.js). The language last chosen
// is remembered on this device.
// words: lead
import { html, QUIET, invalidate, ahead } from './ui.js';
import { t, tn, nameOf, enNameOf, dirOf, hasFile } from './i18n.js';
import { db, scope, seen } from './db.js';
import { registerAll, themeOf, themeData, isPic, drawingsOf, isBare, onDrawings } from './themes.js';
import { themeChoice } from './theme-pick.js';
import { wearMine } from './wear.js';
import { picKey, picLook } from './mytheme.js';
import { wayBack } from './logo.js';
import { designTabs, besides } from './design-tabs.js';
import { icon, closeX } from './icons.js';
import { leaves, leafOf, largeLetters } from './pages.js';
import { drawFlyer, LAYOUTS, SHAPES } from './flyer-art.js';
import { esc, plain, toHtml, fromDom } from './flyer-rich.js';
import { lessonsOf } from './lessons.js';
import { WORD_LANGS } from './lesson-words.js';
import { langList } from './lesson-help.js';
import { FIELDS, linesOfFlyer, drawnIn, wordsOf, load, ready as known, forget, keepLines, keepLine, flyerRequest, numbersLost } from './flyer-say.js';

const two = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
// The coming Friday (today, on a Friday).
const nextFriday = () => { const d = new Date(db.now()); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7)); return ymd(d); };

const LANG_KEEP = 'halaqah-flyer-lang';
let sel = null, S, sc, drawTimer = 0, thumbTimer = 0, saveTimer = 0, blobTimer = 0, ver = 0, ready = null, thumbsFor = '', thumbFrame = 0, thumbQueue = [], thumbRun = 0, photoFor = '', photo = null;
// What the flyer was when it was left, and the picture itself (one canvas): coming back, it stands there at once and is drawn anew only when
// something about it has changed. put: what the picture on the page shows (as drawnAs() says it).
let left = null, put = '';

// The flyer as it is kept, read while another tab of Customize is looked at (design-tabs.js), so that a first visit has less to wait for.
let early = null;
export const warm = () => { const uid = db.uid(); return left || early ? null : db.get('flyer/last').then(v => { early = { uid, v: v || null }; }); };

export function enter() {
  wearMine();
  // lang: the language it is shown in; other: the one beside English in the switch; wait: its words are on their way; miss: how many lines are still
  // in English; langs: the list of languages is open; say: the sheet "Translate this flyer" { m: its module, o }; rows: the boxes being changed by hand
  S = { uid: db.uid(), f: null, lessons: null, dock: '', msg: '', saved: 'Saved', lang: 'en', other: '', wait: false, miss: 0, langs: false, say: null, rows: {} };
  try { const [on, other] = (localStorage.getItem(LANG_KEEP) || '').split(','); if (hasFile(other)) { S.other = other; S.lang = on === other ? other : 'en'; } } catch (e) { /* English */ }
  forget();
  ready = null; thumbsFor = ''; sel = null; photoFor = ''; photo = null; put = '';
  const uid = db.uid();
  if (left && left.uid !== uid) left = null;
  if (early && early.uid !== uid) early = null;
  S.lessons = seen(lessonsOf()) || null;
  if (left) { S.f = left.f; if (S.f.on < ymd(new Date(db.now()))) S.f.on = nextFriday(); photoFor = left.photoFor; photo = left.photo; requestAnimationFrame(putBack); changed(true, true); fetchWords(); }
  else if (early && S.lessons) start(S.kept = early.v);
  document.addEventListener('selectionchange', remember); document.addEventListener('paste', pastePlain, true);
  document.addEventListener('visibilitychange', thumbsSeen);
  sc = scope();
  sc.watch('themes', 'themes', v => { registerAll(v); if (S.f && drawnAs() !== asked) changed(true); }, true);      // the teacher's own themes
  sc.watch('lessons', lessonsOf(), v => { S.lessons = v || {}; if (!S.f && S.kept !== undefined) start(S.kept); later(); }, true);
  // The one kept is asked for in any case: it may have been changed on another device. It never takes the place of what was changed here meanwhile.
  const mine = S, had = S.f, at = left ? left.at : early && early.v ? +early.v.at || 0 : 0;
  db.get('flyer/last').then(v => {
    if (S !== mine) return;
    if (had) { if (v && +v.at > at && !S.touched) start(v); return; }
    S.kept = v || null; if (S.lessons) start(S.kept);
  }, () => { if (S === mine && !had) { S.kept = null; if (S.lessons) start(null); } });
  ahead(...besides('flyer'));
}
export function leave() {
  clearTimeout(drawTimer); clearTimeout(blobTimer); drawTimer = blobTimer = 0; stopThumbs(); ver++;      // (a drawing on its way is not put up any more)
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = 0; keep(); }
  if (S.dock) { S.dock = ''; document.removeEventListener('keydown', dockKey); }
  const cv = document.querySelector('.fl-pic');
  small = null;
  if (S.f) left = { uid: S.uid, f: S.f, at: S.at || (left ? left.at : early && early.v ? +early.v.at || 0 : 0), photoFor, photo, cv: put && cv && !drawing ? cv : null, put };
  early = null;
  sc.clear(); ready = null; sel = null;
  document.removeEventListener('selectionchange', remember); document.removeEventListener('paste', pastePlain, true);
  document.removeEventListener('visibilitychange', thumbsSeen);
}
const later = () => invalidate();

// The lessons, those not presented yet first, then the newest.
const lessonList = () => Object.values(S.lessons || {}).filter(l => l && l.id).sort((a, b) => (!a.heldAt - !b.heldAt) * -1 || (b.createdAt || b.updatedAt || 0) - (a.createdAt || a.updatedAt || 0));

// What was kept last week, or a first flyer from the newest lesson. A date gone by becomes the coming Friday.
function start(kept) {
  S.at = +(kept && kept.at) || 0;
  const k = kept && typeof kept === 'object' ? kept : null, first = lessonList()[0], w = (k && k.words) || {};
  S.f = {
    design: k && LAYOUTS[k.design] ? k.design : 'arch',
    shape: k && SHAPES[k.shape] ? k.shape : 'square',
    theme: k && k.theme ? k.theme : first ? first.theme || 'andalus' : 'andalus',
    lesson: k ? k.lesson || '' : first ? first.id : '',
    on: k && k.on && k.on >= ymd(new Date(db.now())) ? k.on : nextFriday(),
    words: k ? Object.assign({ head: 'This week' }, w) : { eyebrow: 'Weekly Halaqah', head: 'This week', title: first ? esc(first.title || '') : '', e1: 'A team quiz on the big screen', e2: 'Play on your phone with your team', footer: 'Everyone welcome' },      // (their translations: OWN in flyer-say.js)
  };
  later(); changed(true, true); quick = false; fetchWords();      // (one drawing, the large one: nothing was tapped)
}

// ---------- the language it is shown in ----------

// Its words (what is kept, the lesson's, the site's own) are read once; until then the last picture stays, and nothing is shared.
function fetchWords() {
  const mine = S, c = S.lang, lid = S.f.lesson;
  if (c === 'en' || known([c], lid)) { S.wait = false; count(); return; }
  S.wait = true;
  load([c], lid).then(ok => {
    if (S !== mine || S.lang !== c || S.f.lesson !== lid) return;
    S.wait = false; if (!ok) say(t('The translations kept so far could not be read. Check the connection and open this again.'));
    changed(true, true); later();
  });
}
function count() {
  const lines = S.lang === 'en' ? [] : linesOfFlyer(S.f.words), d = wordsOf(lines, S.lang, S.f.lesson), n = lines.filter(x => !d[x.k]).length;
  if (n !== S.miss) { S.miss = n; later(); }
}
function showIn(c) {
  S.lang = c; S.langs = false; S.rows = {};
  if (c !== 'en') S.other = c;
  try { localStorage.setItem(LANG_KEEP, c + ',' + S.other); } catch (e) { /* only for now */ }
  fetchWords(); changed(true, true);
}
// The sheet: the lines still missing go into one request, for one language or several (say-sheet.js).
function translate() {
  const mine = S;
  import('./say-sheet.js').then(m => {
    if (S !== mine) return;
    let bad = false;      // (something could not be read: the sheet says so, and shows what is known)
    const lid = S.f.lesson, lines = () => linesOfFlyer(S.f.words);
    const fl = {
      lines, look: numbersLost, request: plan => flyerRequest(plan.batch, plan.langs, plan.want),
      words: langs => { if (!bad && !known(langs, lid)) return null; const W = {}; for (const c of langs) W[c] = wordsOf(lines(), c, lid); return W; },
      load: langs => load(langs, lid).then(ok => { bad = !ok; return ok; }),
      save: rows => keepLines(rows, lines()).then(n => { if (S === mine) { S.rows = {}; changed(true, true); } return n; }),
    };
    S.say = { m, o: m.openFlyerSay(fl, S.lang) }; later();
  }, err => { console.warn(err); say(t('That could not be opened. Check the connection and try again.')); });
}

const art = () => { const v = S.lang === 'en' ? null : drawnIn(S.f.words, S.lang, S.f.lesson), w = v ? v.words : S.f.words; return { eyebrow: w.eyebrow, title: w.title, on: S.f.on, time: w.time, place: w.place, head: w.head || '', expect: [w.e1, w.e2, w.e3, w.e4], footer: w.footer, typed: v ? v.typed : [] }; };
const opts = extra => { const w = art(); return Object.assign({ layout: S.f.design, theme: S.f.theme, shape: S.f.shape, words: w, lang: S.lang, typed: w.typed, pic: photo }, extra); };
// A theme with a picture of the teacher's own: the picture is fetched once, and until it is there the flyer shows the theme's small copy of it.
function fetchPhoto() {
  const key = picKey(S.f.theme), mine = S;
  if (key === photoFor) return;
  photoFor = key; photo = null;
  if (!key) return;
  db.get('pictures/' + key).then(rec => {
    if (S !== mine || photoFor !== key || !rec || typeof rec.big !== 'string') return;
    const whole = isPic(S.f.theme), look = picLook(whole ? rec : themeData(S.f.theme) || rec);
    photo = { src: rec.big, veil: Math.max(look.dim, look.floor), tone: whole ? look.tone : '' }; thumbsFor = ''; changed(true);
  }, () => {});      // (the small copy stays)
}

// All that the picture depends on, as a text.
const drawnAs = () => { const o = opts(); return JSON.stringify([o.layout, o.theme, o.shape, o.words, o.lang, themeData(o.theme), photo ? photoFor : '']); };
// The picture as it was when the page was left, in the place of the new empty one.
function putBack() {
  const cv = document.querySelector('.fl-pic');
  if (!cv || put || !S || !S.f || !left || !left.cv || cv === left.cv) return;
  cv.replaceWith(left.cv); put = left.put; left.cv = null; fillBoxes();
}
// After a change: the big picture in a moment, the small ones a little later, and the words kept once typing stops.
function changed(noSave, now) {
  fetchPhoto();
  count(); ver++; ready = null; clearTimeout(blobTimer); blobTimer = 0;
  asked = drawnAs(); quick = !!now; clearTimeout(drawTimer); drawTimer = setTimeout(drawBig, now ? 0 : 120);
  if (S.dock === 'tpl') { stopThumbs(); thumbTimer = setTimeout(drawThumbs, 450); }
  if (!noSave) { S.touched = true; clearTimeout(saveTimer); saveTimer = setTimeout(() => { saveTimer = 0; keep(); }, 1200); status('Saving…'); }
}
// The word beside the way back (Saved, Saving…).
function status(text) { if (S.saved === text) return; S.saved = text; later(); }      // (once a burst of typing, not on every letter)
function keep() {
  if (!S || !S.f) return;
  const words = {};
  for (const k of FIELDS) {
    let v = String(S.f.words[k] || '');
    if (v.length > 600) v = esc(plain(v).slice(0, 140));      // (too much styling: the words are kept, plain)
    if (!plain(v).trim()) v = '';
    if (v || k === 'head') words[k] = v;      // (an emptied heading is kept empty)
  }
  const mine = S, out = { design: S.f.design, theme: S.f.theme, shape: S.f.shape, on: S.f.on, at: db.now(), ...(S.f.lesson ? { lesson: S.f.lesson } : {}), ...(Object.keys(words).length ? { words } : {}) };
  S.at = out.at;
  db.set('flyer/last', out).then(() => { if (S === mine) status('Saved'); }, err => { console.warn(err); if (S !== mine) return; status('Not saved'); say(t('The flyer could not be kept. Check the connection.')); });
}
// One at a time, and the last wish always comes last: what was asked for while one was being drawn is drawn after it.
// After a tap (a theme, a template, a shape) a phone that needs long for the large picture gets a small one first, laid out just the same and
// laid over the whole canvas, and the large one when nothing was tapped for a moment.
let drawing = false, quick = false, slow = true, asked = '', small = null;
async function drawBig() {
  drawTimer = 0;
  if (!S || !S.f || !document.querySelector('.fl-pic')) return;
  fillBoxes();
  if (S.wait) return;      // (fetchWords draws)
  putBack();
  const cv = document.querySelector('.fl-pic'), v = ver, mine = S, as = drawnAs();
  if (as === put && !bare) { blobTimer = setTimeout(makeBlob, 900); return; }      // (it stands there already)
  if (drawing) return;
  const o = opts(), rough = quick && slow;
  drawing = true;
  try {
    await drawingsOf(o.theme);
    if (v === ver) {
      const t0 = performance.now();
      if (rough) {
        small = await drawFlyer(small || document.createElement('canvas'), Object.assign({}, o, { scale: 0.5 }));
        cv.width = small.width * 2; cv.height = small.height * 2; cv.getContext('2d').drawImage(small, 0, 0, cv.width, cv.height);
      } else await drawFlyer(cv, o);
      put = rough ? '' : as; bare = isBare(o.theme);
      if (S === mine) reshape(cv, o.shape);
      if (!rough) requestAnimationFrame(() => setTimeout(() => { slow = performance.now() - t0 > 70; }, 0));
    }
  } catch (err) { console.warn(err); }
  drawing = false;
  if (S !== mine) { if (S && S.f && !drawTimer) drawBig(); return; }
  if (v !== ver) { if (!drawTimer) drawBig(); }
  else if (rough) { quick = false; drawTimer = setTimeout(drawBig, 420); }
  else blobTimer = setTimeout(makeBlob, S.dock ? 2500 : 900);
}
// The frame takes the new shape only with the new picture in it (a shape set first stretched the old one), and fades it in.
function reshape(cv, shape) {
  const was = cv.getAttribute('data-shape');
  if (was === shape) return;
  cv.setAttribute('data-shape', shape); if (was && cv.animate) cv.animate([{ opacity: 0.25, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
}
// A theme's drawings that could not be fetched at first have come after all: the flyer is drawn again with them.
let bare = false;
onDrawings(() => { if (bare && document.querySelector('.fl-pic')) { bare = false; put = ''; thumbsFor = ''; changed(true); } });
function drawThumbs() {
  thumbTimer = 0;
  if (!S || !S.f || S.wait || document.hidden) return;      // (thumbsSeen begins again)
  const key = [S.f.theme, S.f.shape, S.lang, JSON.stringify(art())].join('|');
  if (key === thumbsFor) return;
  // Those in view first; the others in the next frames, so that thirty of them never hold the page in one piece.
  const body = document.querySelector('.fl-tpl .pgs-in') || document.querySelector('.fl-tpl .tp-body'), box = body ? body.getBoundingClientRect() : null, all = Array.from(document.querySelectorAll('.fl-thumb'));
  const seen = cv => { const b = cv.getBoundingClientRect(); return !box || (b.bottom > box.top && b.top < box.bottom && b.right > box.left && b.left < box.right); }, near = all.filter(seen);
  thumbQueue = near.concat(all.filter(cv => near.indexOf(cv) < 0));
  if (!thumbQueue.length) return;
  const run = ++thumbRun;
  thumbFrame = requestAnimationFrame(() => someThumbs(run, key));
}
// One step: as many as fit in a few milliseconds, at least one. The next step is asked for only while some are left.
async function someThumbs(run, key) {
  thumbFrame = 0;
  const t0 = performance.now();
  do {
    const cv = thumbQueue[0];
    try { await drawFlyer(cv, opts({ layout: cv.getAttribute('data-design'), scale: 0.26 })); } catch (e) { /* this one stays empty */ }
    if (run !== thumbRun) return;      // (closed, left, hidden or begun anew meanwhile)
    thumbQueue.shift();
  } while (thumbQueue.length && performance.now() - t0 < 12);
  if (thumbQueue.length) thumbFrame = requestAnimationFrame(() => someThumbs(run, key)); else thumbsFor = key;
}
function stopThumbs() { clearTimeout(thumbTimer); cancelAnimationFrame(thumbFrame); thumbTimer = thumbFrame = 0; thumbQueue = []; thumbRun++; }
// Hidden: the small pictures stop. Seen again: they go on, if the sheet is open and not all of them are drawn.
function thumbsSeen() {
  if (document.hidden) stopThumbs();
  else if (S.dock === 'tpl') { stopThumbs(); thumbTimer = setTimeout(drawThumbs, 30); }
}
// The picture to send is made ahead, when the flyer has stood still for a moment: a phone lets a page share only straight after a tap.
// (a small picture stands there for a moment after a tap: then the large one is drawn on a canvas of its own, for only that one is sent)
function makeBlob() {
  blobTimer = 0;
  const cv = document.querySelector('.fl-pic'), v = ver, o = S && S.f && !S.wait ? opts() : null;
  if (!cv || !o) return Promise.resolve(null);
  const from = put && put === asked ? Promise.resolve(cv) : drawingsOf(o.theme).then(() => drawFlyer(document.createElement('canvas'), o));
  return from.then(c => new Promise(ok => c.toBlob(b => { if (b && v === ver) ready = { blob: b, v }; ok(ready); }, 'image/jpeg', 0.92)));
}

const say = msg => { S.msg = msg; later(); setTimeout(() => { if (S && S.msg === msg) { S.msg = ''; later(); } }, 5000); };
const fileName = () => `halaqah-${S.f.on}${S.lang === 'en' ? '' : '-' + S.lang}.jpg`;
function saveFile(blob) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
function share() {
  if (!ready || ready.v !== ver) { say(t('The picture is being made. Tap Share again in a moment.')); makeBlob(); return QUIET; }
  const file = new File([ready.blob], fileName(), { type: 'image/jpeg' });
  if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).catch(e => { if (e && e.name === 'NotAllowedError') say(t('Tap Share again.')); else if (!e || e.name !== 'AbortError') saveFile(ready.blob); });
  } else { saveFile(ready.blob); say(t('This device cannot share from a page, so the picture was saved instead.')); }
  return QUIET;
}
function savePicture() {
  if (ready && ready.v === ver) saveFile(ready.blob);
  else makeBlob().then(r => { if (r) saveFile(r.blob); });
  return QUIET;
}

// ---------- the page ----------

const set = (k, v) => { S.f[k] = v; changed(false, k === 'shape' || k === 'design' || k === 'theme'); };
function useLesson(id) {
  S.f.lesson = id;
  const l = S.lessons && S.lessons[id];
  if (l) { S.f.words.title = esc(l.title || ''); S.f.theme = l.theme || S.f.theme; }
  changed(); fetchWords();
}
// ---------- the boxes where words can be made bold, slanted or coloured (flyer-rich.js) ----------
// Each box is the browser's own editable text; what is in it is read back as markup after each change, and put in again
// only when it changed from outside (a lesson chosen, a theme with another highlight colour).
const accent = () => themeOf(S.f.theme).accent;
function fillBoxes(all) {
  if (!S || !S.f) return;
  for (const el of document.querySelectorAll('.fl-rich')) {
    const v = S.f.words[el.getAttribute('data-k')] || '';
    if (all || el._v !== v) { el.innerHTML = toHtml(v, accent()); el._v = v; }
  }
}
function edited(e, el) {
  if (!el.textContent) el.innerHTML = '';      // (so that the hint shows again)
  const v = fromDom(el, accent());
  el._v = v; S.f.words[el.getAttribute('data-k')] = v; changed();
  return QUIET;
}
const noEnter = e => { if (e.key === 'Enter') e.preventDefault(); return QUIET; };
function pastePlain(e) {
  const box = e.target && e.target.closest && e.target.closest('.fl-rich');
  if (!box) return;
  e.preventDefault();
  document.execCommand('insertText', false, ((e.clipboardData && e.clipboardData.getData('text/plain')) || '').replace(/\s+/g, ' '));
}
// The words chosen in a box, kept while a style button is tapped (the tap takes the focus away from the box).
function remember() {
  const s = document.getSelection();
  if (!s || !s.rangeCount) return;
  const r = s.getRangeAt(0), n = r.commonAncestorContainer, el = (n.nodeType === 1 ? n : n.parentNode).closest('.fl-rich');
  if (el) sel = { el, range: r.cloneRange() };
}
// Bold, slanted, a colour or plain again: for the words chosen, or the whole line when none are.
function style(cmd, value) {
  if (!sel || !document.contains(sel.el)) { say(t('Tap in a line, or choose some words in it, first.')); return QUIET; }
  const el = sel.el, s = document.getSelection(), r = sel.range.cloneRange();
  el.focus();
  if (r.collapsed) r.selectNodeContents(el);
  s.removeAllRanges(); s.addRange(r);
  document.execCommand('styleWithCSS', false, false);
  document.execCommand(cmd, false, value);
  edited(null, el); remember();
  return QUIET;
}
const COLOURS = () => [['#c0392b', t('Red')], ['#d4a017', t('Gold')], ['#2e8b57', t('Green')], ['#2f6fd6', t('Blue')], ['#7d3cb5', t('Purple')], ['#ffffff', t('White')], ['#1c1c1c', t('Black')]];
// A template's name and a shape's name in the teacher's language (LAYOUTS and SHAPES in flyer-art.js keep the English).
function layoutName(k) {
  switch (k) {
    case 'arch': return t('Arch');
    case 'picture': return t('Picture on top');
    case 'card': return t('Framed card');
    case 'bold': return t('Bold date');
    case 'medallion': return t('Medallion');
    case 'border': return t('Tiled border');
    case 'moorish': return t('Moorish arch');
    case 'lantern': return t('Lantern');
    case 'domes': return t('Domes');
    case 'crescent': return t('Crescent');
    case 'ribbon': return t('Ribbon');
    case 'invitation': return t('Invitation');
    case 'calendar': return t('Calendar page');
    case 'split': return t('Date panel');
    case 'side': return t('Tiled side');
    case 'simple': return t('Simple');
    case 'arches': return t('Three arches');
    case 'scroll': return t('Scroll');
    case 'book': return t('Open book');
    case 'window': return t('Window view');
    case 'dome': return t('Great dome');
    case 'postcard': return t('Postcard');
    case 'programme': return t('Programme');
    case 'bunting': return t('Bunting');
    case 'diagonal': return t('Slanted band');
    case 'rosettes': return t('Corner rosettes');
    case 'bands': return t('Poster bands');
    case 'headline': return t('Headline');
    case 'note': return t('Pinned note');
    case 'banner': return t('Hanging banner');
    default: return LAYOUTS[k] || '';
  }
}
const shapeName = k => (k === 'square' ? t('Square') : k === 'tall' ? t('Tall') : SHAPES[k].name);
function toolbar() {
  const a = accent();
  return html`<div class="fl-tools" role="toolbar" aria-label="${t('Style the chosen words')}">
    <button type="button" class="fl-tb" title="${t('Bold')}" aria-label="${t('Bold')}" data-onclick="${() => style('bold')}"><b>B</b></button>
    <button type="button" class="fl-tb" title="${t('Slanted (italic)')}" aria-label="${t('Italic')}" data-onclick="${() => style('italic')}"><i>I</i></button>
    <span class="fl-tsep"></span>
    <button type="button" class="fl-sw2 hl" title="${t('The theme\'s highlight colour')}" aria-label="${t('The theme\'s highlight colour')}" style="--c:${a}" data-onclick="${() => style('foreColor', a)}"></button>
    ${COLOURS().map(([c, name]) => html`<button type="button" class="fl-sw2" title="${name}" aria-label="${name}" style="--c:${c}" data-onclick="${() => style('foreColor', c)}"></button>`)}
    <label class="fl-sw2 any" title="${t('Any colour')}"><input type="color" value="#2a9d8f" aria-label="${t('Any colour')}" data-onchange="${e => style('foreColor', e.target.value)}"></label>
    <span class="fl-tsep"></span>
    <button type="button" class="fl-tb plain" title="${t('Back to plain')}" aria-label="${t('Back to plain')}" data-onclick="${() => style('removeFormat')}">${icon('x')}</button>
  </div>`;
}
const rich = (k, hint, label) => html`<div class="fl-rich" contenteditable="true" role="textbox" spellcheck="true" aria-label="${label}" data-key="r-${k}" data-k="${k}" data-ph="${hint}" data-keep data-oninput="${edited}" data-onkeydown="${noEnter}"></div>`;
const field = (k, label, hint) => html`<div class="fld"><span class="fld-l">${label}</span>${rich(k, hint, label)}</div>`;

// ---------- the choice of a template or a theme, with the flyer in sight ----------
// Not a sheet over the page: a phone held upright shows the flyer above and the choice below it, a phone on its side and a narrow window the two beside
// each other, a wide window has the choice in the place of the words (dash.css, .fl-dock). Every tap changes the flyer at once and the choice stays
// open; the x, Escape or the same button again closes it, and the page stands where it stood.
let pageAt = 0;
const OPENERS = { tpl: '.fl-o-tpl', pick: '.fl-o-pick' };
function openDock(k) {
  if (S.dock === k) { closeDock(); return; }
  const top = document.querySelector('.fl-top'); if (top) S.bar = Math.round(top.offsetHeight);
  if (!S.dock) { pageAt = scrollY; document.addEventListener('keydown', dockKey); }
  S.dock = k; stopThumbs();
  if (k === 'tpl') { thumbsFor = ''; thumbTimer = setTimeout(drawThumbs, 30); }
  requestAnimationFrame(() => {
    const d = document.querySelector('.fl-dock'); if (!d) return;
    d.focus({ preventScroll: true });      // (so that the keyboard goes on from here)
    const row = d.querySelector('.sub-tabs'), on = row && row.querySelector('.on');
    if (on) { const a = row.getBoundingClientRect(), b = on.getBoundingClientRect(); row.scrollLeft += (b.left + b.right - a.left - a.right) / 2; }
    const now = d.querySelector('.tp-one.on');      // (the one that is worn is in sight)
    if (now) { if (k === 'tpl') leafOf(now); if (largeLetters()) now.scrollIntoView({ block: 'nearest' }); }
  });
}
function closeDock() {
  const k = S.dock; if (!k) return;
  S.dock = ''; stopThumbs(); document.removeEventListener('keydown', dockKey);
  if (S.f && put === asked) { clearTimeout(blobTimer); blobTimer = setTimeout(makeBlob, 300); }
  later();
  Promise.resolve().then(() => { if (Math.abs(scrollY - pageAt) > 1) scrollTo({ top: pageAt, behavior: 'instant' }); const b = document.querySelector(OPENERS[k]); if (b && (document.activeElement === document.body || !document.activeElement)) b.focus({ preventScroll: true }); });
}
const dockKey = e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('.modal')) closeDock(); };
const dock = (k, title, cls, body) => html`<section class="fl-dock card tp ${cls}" data-key="dock-${k}" role="dialog" aria-label="${title}" tabindex="-1" style="--bar:${S.bar || 96}px">${closeX(closeDock)}<div class="tp-head"><h2>${title}</h2></div>${body}</section>`;
const themeDock = () => dock('pick', t('Choose a theme'), '', themeChoice({ current: S.f.theme, title: plain(S.f.words.title) || 'Weekly Halaqah', plain: true, own: true, onPick: k => { if (k === S.f.theme) return QUIET; set('theme', k); fillBoxes(true); } }));
// The templates, each drawn small with this week's words and theme.
const tplDock = () => dock('tpl', t('Choose a template'), 'fl-tpl', html`<div class="tp-body">${leaves('tpl', html`<div class="fl-tgrid ${S.f.shape}">${Object.keys(LAYOUTS).map(k => html`<button type="button" class="tp-one ${S.f.design === k ? 'on' : ''}" data-key="t-${k}" aria-pressed="${String(S.f.design === k)}" data-onclick="${() => { if (k === S.f.design) return QUIET; set('design', k); }}"><canvas class="fl-thumb" data-keep data-design="${k}"></canvas><span class="tp-name">${S.f.design === k ? icon('check') : ''}${layoutName(k)}</span></button>`)}</div>`, 'one')}</div>`);

// The language of the flyer, at the top of the words: English and the last other one a tap away, the rest behind the globe. In another language: how
// many lines are still in English, the way to translate them, and the translated lines to look at or change by hand (folded).
function langPart() {
  const c = S.lang, other = S.other;
  return html`<section class="fl-lang" aria-label="${t('Language of the flyer')}">
    <div class="fl-lr"><span class="fld-l">${t('Language of the flyer')}</span>
      <div class="fl-lp">${other ? html`<div class="seg" role="group" aria-label="${t('Language of the flyer')}">${['en', other].map(x => html`<button type="button" lang="${x}" class="${c === x ? 'on' : ''}" aria-pressed="${String(c === x)}" data-onclick="${() => showIn(x)}">${nameOf(x)}</button>`)}</div>` : ''}
        <button type="button" class="lang-pick" aria-haspopup="dialog" aria-label="${t('Language of the flyer')}: ${nameOf(c)}" data-onclick="${() => { S.langs = true; }}"><span>${icon('globe')}<b lang="en" dir="ltr">${c.toUpperCase()}</b></span></button></div></div>
    ${c === 'en' || S.wait ? '' : html`<div class="fl-ls" role="status">${S.miss ? html`<p>${tn(S.miss, '{n} line is still in English.', '{n} lines are still in English.')}</p><button type="button" class="btn sm primary" data-onclick="${translate}">${icon('globe')} ${t('Translate this flyer')}</button>`
      : html`<p class="ok">${icon('check')} <span>${t('Every line is in {langs} now.', { langs: langList([c]) })}</span></p>`}</div>
      ${handPart(c)}`}
  </section>`;
}
// The lines one by one, as on the page of a translated lesson (view-words.js, its looks too). A box is saved when it is left, after the same checks.
// rows[KEY]: { typed: what stands in the box while it is not saved, why, may: it can be saved all the same }
function handPart(c) {
  const lines = linesOfFlyer(S.f.words), d = wordsOf(lines, c, S.f.lesson);
  if (!lines.length) return '';
  return html`<details class="fl-hand" data-key="hand-${c}"><summary>${t('Look at the words in {lang} or change them', { lang: langList([c]) })}</summary>
    ${lines.map(x => { const row = S.rows[x.k], id = 'fh-' + x.k; return html`<div class="wl-row ${row && row.why ? 'why' : ''}" data-key="${x.k}">
      <div class="wl-en"><label for="${id}"><span dir="auto" lang="en">${x.en}</span></label></div>
      <textarea id="${id}" rows="1" lang="${c}" dir="${dirOf(c)}" spellcheck="false" data-oninput="${e => { (S.rows[x.k] = S.rows[x.k] || {}).typed = e.target.value; return QUIET; }}" data-onchange="${e => byHand(x, e.target.value)}"
        data-onkeydown="${e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.blur(); } return QUIET; }}">${row && row.typed !== undefined ? row.typed : d[x.k] || ''}</textarea>
      <div class="wl-note" role="status">${row && row.why ? html`<p><b>${t('Not saved')}</b>: ${row.why}</p>${row.may ? html`<button type="button" class="btn sm" data-onclick="${() => byHand(x, row.typed, true)}">${t('Save it anyway')}</button>` : ''}<button type="button" class="btn sm" data-onclick="${() => { delete S.rows[x.k]; }}">${t('Undo')}</button>` : ''}</div>
    </div>`; })}</details>`;
}
async function byHand(x, text, anyway) {
  const mine = S, c = S.lang, was = wordsOf([x], c, S.f.lesson)[x.k] || '';
  if (text.replace(/\s+/g, ' ').trim() === was) { delete S.rows[x.k]; return; }
  let a;
  try { const m = await import('./say-names.js'); a = await keepLine(c, x, text, linesOfFlyer(S.f.words), { looks: [m.nameLost, numbersLost], drop: m.notAllah, anyway }); }
  catch (err) { console.warn(err); a = { why: t('It could not be saved. Check the connection and try again.') }; }
  if (S !== mine || S.lang !== c) return;
  if (a.saved) { delete S.rows[x.k]; changed(true, true); } else S.rows[x.k] = { typed: text, why: a.why || a.flag, may: !!a.flag };
  later();
}
function langSheet() {
  const close = () => { S.langs = false; };
  return html`<div class="modal" data-onclick="${e => { if (e.target.classList.contains('modal')) close(); }}">
    <div class="sheet lang-sheet" role="dialog" aria-label="${t('Language of the flyer')}">${closeX(close)}<h2>${t('Language of the flyer')}</h2>
      <div class="lang-list">${['en'].concat(WORD_LANGS).map(c => html`<button type="button" class="lang-row ${c === S.lang ? 'on' : ''}" aria-pressed="${String(c === S.lang)}" data-onclick="${() => showIn(c)}">
        <span class="lang-t"><span class="lang-l1"><b lang="${c}" dir="${dirOf(c)}">${nameOf(c)}</b><i lang="en" dir="ltr">${c.toUpperCase()}</i></span>${c !== 'en' ? html`<small lang="en">${enNameOf(c)}</small>` : ''}</span>
        ${c === S.lang ? icon('check') : ''}</button>`)}</div>
    </div></div>`;
}

// The words, laid out as the lesson builder lays out a slide's text.
function wordsCard() {
  const f = S.f, list = lessonList();
  return html`<section class="card ed-form fl-form" aria-label="${t('Words')}">
    <div class="ed-form-head"><span class="bl-ic">${icon('pen')}</span><div><b>${t('Words')}</b><small>${t('Choose words, then a style. An empty line is left out.')}</small></div></div>
    ${langPart()}
    ${toolbar()}
    ${list.length ? html`<label class="fld"><span class="fld-l">${t('Lesson')} <small class="fl-sub">${t('fills in its title and theme')}</small></span><select data-onchange="${e => useLesson(e.target.value)}">
        <option value="" ${f.lesson ? '' : 'selected'}>${t('None')}</option>
        ${list.map(l => html`<option value="${l.id}" ${f.lesson === l.id ? 'selected' : ''}>${l.title || t('Untitled lesson')}</option>`)}</select></label>` : ''}
    ${field('title', t('Title'), t('The lesson’s title'))}
    <div class="row3">
      <label class="fld"><span class="fld-l">${t('Date')}</span><input type="date" value="${f.on}" data-onchange="${e => { if (/^\d{4}-\d{2}-\d{2}$/.test(e.target.value)) set('on', e.target.value); }}"></label>
      ${field('time', t('Time'), '17:00')}
      ${field('place', t('Place'), t('Main hall'))}
    </div>
    <div class="fl-two">${field('eyebrow', t('Line on top'), t('Weekly Halaqah'))}${field('footer', t('Line at the bottom'), t('Everyone welcome'))}</div>
    <fieldset class="fl-list">
      <legend class="fld-l">${t('The list')}</legend>
      <div class="fl-lh">${rich('head', t('Its heading, e.g. This week'), t('Heading of the list'))}</div>
      <div class="fl-two">${['e1', 'e2', 'e3', 'e4'].map((k, i) => rich(k, i ? t('Another line') : t('One line'), t('Line {n} of the list', { n: i + 1 })))}</div>
    </fieldset>
  </section>`;
}

export function view() {
  const f = S && S.f, th = f && themeOf(f.theme);
  return html`<div class="flp ${f && S.dock ? 'choosing ' + f.shape : ''}">
    <header class="fl-top">
      <div class="lh-row">${wayBack('#/lead', t('Teacher dashboard'))}${f ? html`<span class="saved fl-saved">${S.saved === 'Saved' ? icon('check') : ''}<span>${S.saved === 'Saved' ? t('Saved') : S.saved === 'Saving…' ? t('Saving…') : t('Not saved')}</span></span>` : ''}</div>
      ${designTabs('flyer')}
      ${f ? html`<div class="fl-opts">
        <div class="ed-theme"><span>${t('Template')}</span><button class="btn sm fl-o-tpl" aria-expanded="${S.dock === 'tpl'}" aria-label="${t('Choose a template')}" data-onclick="${() => openDock('tpl')}"><span>${layoutName(f.design)}</span> ${icon('board')}</button></div>
        <div class="ed-theme"><span>${t('Theme')}</span><button class="btn sm fl-o-pick" aria-expanded="${S.dock === 'pick'}" aria-label="${t('Choose a theme')}" data-onclick="${() => openDock('pick')}"><span dir="auto">${th.name}</span> ${icon('image')}</button></div>
      </div>
      <div class="fl-acts">
        <button type="button" class="btn sm" data-onclick="${savePicture}">${icon('download')} <span>${t('Save picture')}</span></button>
        <button type="button" class="btn sm primary" data-onclick="${share}">${icon('upload')} ${t('Share')}</button>
      </div>` : ''}
    </header>
    ${!f ? html`<div class="center"><div class="spinner"></div></div>` : html`<main class="fl-body">
      <section class="fl-prev" aria-label="${t('The flyer')}">
        <div class="ed-prev-head"><span class="eyebrow">${t('The flyer')}</span>
          <div class="seg fl-shape" role="group" aria-label="${t('Shape')}">${Object.keys(SHAPES).map(k => html`<button type="button" class="${f.shape === k ? 'on' : ''}" aria-pressed="${f.shape === k}" data-onclick="${() => set('shape', k)}">${shapeName(k)}</button>`)}</div></div>
        <div class="fl-stage ${f.shape}"><canvas class="fl-pic" data-keep aria-label="${t('The flyer')}"></canvas></div>
        ${S.msg ? html`<p class="notice ok fl-msg">${S.msg}</p>` : html`<p class="fld-h fl-note">${f.shape === 'tall' ? t('Tall fills a phone screen, for a WhatsApp Status.') : t('Square shows whole in a WhatsApp chat.')} ${t('Share sends it as a picture.')}</p>`}
      </section>
      ${wordsCard()}
      ${S.dock === 'pick' ? themeDock() : S.dock === 'tpl' ? tplDock() : ''}
    </main>`}
    ${S && S.langs ? langSheet() : ''}
    ${S && S.say ? S.say.m.saySheet(S.say.o, null, { onClose: () => { S.say = null; }, done: msg => { S.say = null; say(msg); } }) : ''}
  </div>`;
}
