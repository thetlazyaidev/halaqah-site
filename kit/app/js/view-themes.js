// My themes: the leader's own themes, and the maker. A made theme is a few colours and a pattern
// (a built-in one or the leader's own) and, if they like, a picture of theirs behind everything. It is stored at
// themes/KEY, its picture at pictures/KEY (leader only); lessons refer to it as "my:KEY".
// The preview uses the real big-screen drawing, wearing the theme being made.
// words: lead
import { html, invalidate, rid, QUIET, ahead } from './ui.js';
import { t, tn } from './i18n.js';
import { fit, leaves } from './pages.js';
import { db, scope, seen } from './db.js';
import { PATTERNS, themeOf, themeStyle, themeNotes, varsFor, registerTheme, registerAll, unregisterTheme, cleanData, dataFrom, blankData } from './themes.js';
import { pictureFrom, pictureAt, storePicture, coloursFrom, patternFrom, mirrorTile, seeThrough, floorOf, veil, veils, veilOf, startDim, phoneDim, showDraft, dropIfUnused, themeShot, mendThemes } from './mytheme.js';
import { SCENES } from './scenes.js';
import { wearMine } from './wear.js';
import { themeGroups } from './theme-pick.js';
import { tileGrid, keyAt } from './theme-tiles.js';
import { icon, star, chip, shape, closeX } from './icons.js';
import { wayBack } from './logo.js';
import { designTabs, besides } from './design-tabs.js';
import { newBlock, publicBlock } from './blocks.js';
import { stage } from './stage.js';
import { lessonsOf, lessonAt } from './lessons.js';
import { teacherName } from './lesson-files.js';
import { offerUndo, undoBar, forgetUndo, failWords } from './undo.js';

let S, sc;
const DRAFT = 'my:-draft'; // the theme being made, for the preview only

// lessonId, by: from the lesson builder (#/lead/themes/for/ID, or ID/MAKER for a lesson another teacher lets you change).
export function enter(lessonId, by) {
  wearMine();
  S = { forLesson: lessonId || null, forBy: by && by !== db.uid() ? by : '', themes: seen('themes') === undefined ? undefined : seen('themes') || {}, lessons: seen(lessonsOf()) || {}, edit: null, confirm: null, msg: '', on: true, names: new Map() };
  sc = scope();
  sc.watch('themes', 'themes', v => { S.themes = v || {}; registerAll(v); invalidate(); mendThemes(v); }, true);
  sc.watch('lessons', lessonsOf(), v => { S.lessons = v || {}; invalidate(); }, true);      // your own lessons (themes are shared by the teachers)
  if (!lessonId) ahead(...besides('themes'));
}
export function leave() { S.on = false; forgetUndo(); sc.clear(); unregisterTheme(DRAFT); }

const say = msg => { S.msg = msg; invalidate(); setTimeout(() => { if (S.msg === msg) { S.msg = ''; invalidate(); } }, 4000); };
const usedBy = key => Object.values(S.lessons || {}).filter(l => l && l.theme === 'my:' + key);
const forEnd = () => S.forLesson + (S.forBy ? '/' + S.forBy : '');
const back = () => (S.forLesson ? '#/lead/edit/' + forEnd() : '#/lead');

// ---------- list ----------

function open(key, data, isNew) {
  const e = S.edit = { key, isNew, data: cleanData(data), was: (data && data.pic) || '', pic: null, busy: '', err: '' };
  if (isNew && data && !data.name) e.data.name = '';
  S.confirm = null;
  window.scrollTo(0, 0);
  if (e.was) {
    e.busy = t('Opening your picture…');
    pictureAt(e.was).catch(() => null).then(p => { e.busy = ''; if (p) { e.pic = p; showDraft(p); } else { noPicture(e); } invalidate(); });
  }
  if (e.data.tile) lookThrough(e);
  return e;
}

// A picture behind everything, or a small picture to repeat as a pattern, from a file the leader chose.
function noPicture(e) { e.pic = null; for (const k of ['pic', 'dim', 'thumb', 'floor']) delete e.data[k]; wearTile(e); }

// The own pattern in two ways: as it is, and with the plain colour behind its design taken away (mytheme.js seeThrough).
// Over a picture the second is used, unless the teacher says otherwise: the first would cover and dim the picture.
async function lookThrough(e) {
  const d = e.data, solid = { tile: d.tile, tileW: d.tileW, tileH: d.tileH }, clear = await seeThrough(d.tile).catch(() => null);
  if (e.data.tile !== solid.tile) return;
  e.tiles = clear ? { solid, clear } : null;
  wearTile(e); invalidate();
}
function wearTile(e) { if (e.tiles) Object.assign(e.data, e.data.solid || !e.data.pic ? e.tiles.solid : e.tiles.clear); }
async function addPicture(e, file, colours) {
  if (!file || e.busy) return;
  e.busy = t('Making the picture smaller…'); e.err = ''; invalidate();
  try {
    const p = await pictureFrom(file);
    if (colours) Object.assign(e.data, coloursFrom(p.smp));
    else if (!e.pic && e.data.pattern !== 'own') e.data.pattern = 'plain';      // a ready theme's pattern steps aside for a first picture; the leader's own stays, and any can be chosen again
    e.pic = { ...p, fresh: true };
    Object.assign(e.data, { pic: 'draft', thumb: p.thumb, back: e.data.back === 'box' ? 'box' : 'clear' });
    e.data.dim = startDim(floorFor(e));
    wearTile(e); showDraft(p);
  } catch (err) { e.err = (err && err.message) || t('That picture could not be used.'); }
  e.busy = ''; invalidate();
}
async function addPattern(e, work) {
  if (e.busy) return;
  e.busy = t('Making the pattern…'); e.err = ''; invalidate();
  try { Object.assign(e.data, await work(), { pattern: 'own' }); if (e.data.back === 'soft') e.data.back = 'clear'; await lookThrough(e); const least = e.pic ? 0.35 : 0.1; if (!(e.data.strength >= least)) e.data.strength = Math.max(0.3, least); } catch (err) { e.err = (err && err.message) || t('That picture could not be used.'); }
  e.busy = ''; invalidate();
}
const fileFrom = then => ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) then(f); };

async function duplicate(key) {
  const d = cleanData(S.themes[key]);
  const k = rid();
  await db.set('themes/' + k, { ...d, by: db.uid(), name: t('{name} (copy)', { name: d.name }).replace(/[\u2068\u2069]/g, '').slice(0, 40), updatedAt: db.now() });
  say(t('A copy was made.'));
}

// Deletes a theme: lessons that wore it go back to Andalus, so that nothing points at a theme that is gone. Gives back a function that puts
// it all back ("Undo", undo.js): its picture, the theme as it was, and the theme on those lessons that still wear Andalus.
async function takeAway(key, users) {
  const rec = await db.get('themes/' + key), id = 'my:' + key;
  for (const lid of users) await db.update(lessonAt(lid), { theme: 'andalus' });
  await db.remove('themes/' + key);
  const pic = rec && rec.pic ? await dropIfUnused('pic:' + rec.pic, null, key, true).catch(() => null) : null;
  unregisterTheme(id); wearMine();      // (these pages may have worn it)
  return async () => {
    if (!rec) return;
    if (pic) await db.set('pictures/' + rec.pic, pic);
    await db.set('themes/' + key, rec);
    for (const lid of users) if ((await db.get(lessonAt(lid) + '/theme')) === 'andalus') await db.update(lessonAt(lid), { theme: id });
    registerTheme(id, rec); if (S.on) wearMine();
  };
}
async function remove(key) {
  const mine = S, users = usedBy(key).map(l => l.id), name = themeOf('my:' + key).name;
  S.confirm = null;
  try {
    const back = await takeAway(key, users);
    if (mine.on) offerUndo(name, back, users.length ? tn(users.length, '{n} lesson went back to Andalus.', '{n} lessons went back to Andalus.') : '');
  } catch (err) { console.warn(err); say(failWords(err)); }
}

async function useHere(key) {
  await db.update(lessonAt(S.forLesson, S.forBy || undefined), { theme: 'my:' + key, updatedAt: db.now() });
  location.hash = '#/lead/edit/' + forEnd();
}

// A pattern's name in the teacher's language (PATTERNS in themes.js keeps the English).
function patName(k) {
  switch (k) {
    case 'star8': return t('Eight-point stars');
    case 'star8small': return t('Small eight-point stars');
    case 'hex6': return t('Six-point stars');
    case 'girih': return t('Twelve-point rosettes');
    case 'circles': return t('Interlaced circles');
    case 'diamonds': return t('Diamonds');
    case 'petals': return t('Four petals');
    case 'ogee': return t('Tulip lattice');
    case 'nights': return t('Night sky');
    case 'burst': return t('Festive stars');
    case 'lobenet': return t('Net of lobed arches');
    case 'sixteen': return t('Sixteen-point stars');
    case 'lustre': return t('Tiles on their corners');
    case 'twelvenet': return t('Net of twelve-point stars');
    case 'inlay': return t('Interlaced squares and knots');
    case 'relief': return t('Triangles and niches');
    case 'bosses': return t('Brass studs on lozenges');
    case 'beams': return t('Painted ceiling beams');
    case 'turned': return t('Turned wood beads');
    case 'studs': return t('Studs in circles');
    case 'glasses': return t('Coloured glass tracery');
    case 'knotstar': return t('Knotted stars');
    case 'sixtiles': return t('Six-sided tiles');
    case 'bricks': return t('Basket weave bricks');
    case 'scrollnet': return t('Scrolls in a net');
    case 'marblescreen': return t('Marble screen');
    case 'starflowers': return t('Star flower trellis');
    case 'redscreen': return t('Pierced stone screen');
    case 'crackedice': return t('Cracked ice window');
    case 'canework': return t('Woven cane');
    case 'vaultplan': return t('Vault of rhombs');
    case 'rosebud': return t('Rosebud sprigs');
    case 'figleaf': return t('Fig leaves');
    case 'orangeblossom': return t('Blossom stars');
    case 'gardenplan': return t('Garden plans');
    case 'hyacinthsprig': return t('Hyacinth sprigs');
    case 'lotusflower': return t('Lotus flowers');
    case 'vinesprig': return t('Vine sprigs');
    case 'frangipaniflower': return t('Scattered flowers');
    case 'suzani': return t('Round embroidered flowers');
    case 'ikat': return t('Feathered silk zigzags');
    case 'kilim': return t('Stepped diamonds');
    case 'ebru': return t('Combed paper');
    case 'binding': return t('Stamped knots');
    case 'maghribpage': return t('Linked knotwork');
    case 'lapis': return t('Curling stems');
    case 'album': return t('Gold flecks');
    case 'paisley': return t('Leaning leaf cones');
    case 'kaftan': return t('Balls and waves');
    case 'batik': return t('Four ovals');
    case 'songket': return t('Flower in a diamond');
    case 'tatreez': return t('Stitched stars and trees');
    case 'ajrak': return t('Printed star rounds');
    case 'sugarbits': return t('Diamonds and dots');
    case 'softweave': return t('Plain weave');
    case 'tentcloth': return t('Sewn medallions');
    case 'nicherows': return t('Rows of niches');
    case 'leafweave': return t('Palm leaf weave');
    case 'copperteal': return t('Ten-point stars');
    case 'cobalt': return t('Overlapping scallops');
    case 'slatesilver': return t('Linked three-armed shapes');
    case 'onyxjade': return t('Interlaced hexagons');
    case 'olivebrass': return t('Palmettes back to back');
    case 'amber': return t('Rayed medallions');
    case 'violet': return t('Six-lobed clouds');
    case 'turquoise': return t('Curved triangles');
    case 'ivoryebony': return t('Small inlaid triangles');
    case 'saffron': return t('Long-petalled rosettes');
    case 'plain': return t('Plain (no pattern)');
    case 'own': return t('Your own pattern');
    default: return PATTERNS[k] ? PATTERNS[k].name : '';
  }
}

// Who made a theme (themes/KEY/by, the teacher's id; themes are shared by the teachers): "Made by you", "Made by NAME", or nothing when it is
// not known or they have left. room: some theme on the page has such a line, so every card keeps its place and nothing moves when a name comes.
const madeBy = key => { const by = S.themes && S.themes[key] && S.themes[key].by; return typeof by === 'string' ? by : ''; };
function whoLine(key) {
  const by = madeBy(key), mine = S;
  if (!by) return '';
  if (by === db.uid()) return t('Made by you');
  if (!mine.names.has(by)) { mine.names.set(by, ''); teacherName(by).then(n => { mine.names.set(by, n || ''); if (mine.on) invalidate(); }, err => console.warn(err)); }
  const name = mine.names.get(by), [a, b] = t('Made by {name}').split('{name}');
  return name ? html`${a}<bdi>${name}</bdi>${b || ''}` : '';
}
function card(key, th, room) {
  const n = usedBy(key).length;
  return html`<article class="lesson card tm-card" data-key="${key}">
    ${themeShot('my:' + key, th.name)}
    <h3 dir="auto">${th.name}</h3>
    <p class="meta">${th.tone === 'dark' ? t('Dark') : t('Light')} · ${th.data.pic ? (th.data.pattern === 'plain' ? t('Your own picture') : th.data.pattern === 'own' ? t('Your own picture and pattern') : t('Your own picture, {pattern}', { pattern: patName(th.data.pattern).toLowerCase() })) : patName(th.data.pattern)} · ${n ? tn(n, 'used by {n} lesson', 'used by {n} lessons') : t('not used yet')}</p>
    ${room ? html`<p class="meta tm-by">${whoLine(key) || '\u00a0'}</p>` : ''}
    <div class="acts">
      ${S.forLesson ? html`<button class="btn primary sm" data-onclick="${() => useHere(key)}">${icon('check')} ${t('Use in this lesson')}</button>` : ''}
      <button class="btn sm ${S.forLesson ? '' : 'primary'}" data-onclick="${() => open(key, S.themes[key], false)}">${icon('pen')} ${t('Edit')}</button>
      <button class="btn sm ghost" title="${t('Make a copy')}" aria-label="${t('Make a copy')}" data-onclick="${() => duplicate(key)}">${icon('copy')}</button>
      <button class="btn sm ghost" title="${t('Delete')}" aria-label="${t('Delete')}" data-onclick="${() => { S.confirm = key; }}">${icon('trash')}</button>
    </div>
  </article>`;
}

// "Delete this theme?" is asked in a pop-up: a card that grew by the question went over to the next page.
function askDelete() {
  const key = S.confirm, th = key && S.themes && S.themes[key] ? themeOf('my:' + key) : null, shut = () => { S.confirm = null; };
  if (!th) return '';
  const n = usedBy(key).length;
  return html`<div class="modal mid" data-key="del" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}"><div class="sheet" role="dialog" aria-label="${t('Delete')}">${closeX(shut)}
    <h2 dir="auto">${th.name}</h2>
    <p>${n ? tn(n, 'Delete this theme? {n} lesson using it will go back to Andalus.', 'Delete this theme? {n} lessons using it will go back to Andalus.') : t('Delete this theme for good?')} ${t('Every teacher sees these themes: another teacher’s lesson may be using it too.')}</p>
    <div class="sheet-btns"><button class="btn" data-onclick="${shut}">${t('Keep')}</button><button class="btn danger" data-onclick="${() => remove(key)}">${t('Delete')}</button></div>
  </div></div>`;
}

function listPage() {
  const mine = Object.entries(S.themes || {}).filter(([, d]) => d && typeof d === 'object')
    .map(([k]) => [k, themeOf('my:' + k)]).filter(([, th]) => th.custom).sort((a, b) => a[1].name.localeCompare(b[1].name));
  return html`<div class="lead tm ${fit()}" data-onclick="${e => { const k = keyAt(e); if (!k) return QUIET; open(rid(), dataFrom(k), true); }}">
    <header class="fl-top tm-bar">
      <div class="lh-row">${wayBack(back(), S.forLesson ? t('Back to the lesson') : t('Teacher dashboard'))}<span></span></div>
      ${S.forLesson ? html`<h1 class="tm-bar-h">${t('My themes')}</h1>` : designTabs('themes')}
    </header>
    ${S.msg ? html`<p class="notice ok">${S.msg}</p>` : ''}
    ${S.forLesson ? html`<p class="muted tm-lead">${t('Make a theme, or pick one of yours, for this lesson.')}</p>` : ''}
    ${leaves('themes', html`<h2 class="tm-h">${t('Make your own from the start')}</h2>
    <div class="tm-starts">
      <button class="tm-start tm-own" data-onclick="${() => { open(rid(), blankData(), true); }}"><i>${icon('pen')}</i><span>${t('An empty theme')}<small>${t('White. You choose every colour.')}</small></span></button>
      <label class="tm-start tm-own" tabindex="0"><i>${icon('image')}</i><span>${t('My own background')}<small>${t('A photo or picture behind everything.')}</small></span><input type="file" accept="image/*" hidden data-onchange="${fileFrom(f => addPicture(open(rid(), blankData(), true), f, true))}"></label>
      <label class="tm-start tm-own" tabindex="0"><i>${icon('board')}</i><span>${t('My own pattern')}<small>${t('A small picture, repeated like tiles.')}</small></span><input type="file" accept="image/*" hidden data-onchange="${fileFrom(f => addPattern(open(rid(), blankData(), true), () => patternFrom(f)))}"></label>
    </div>
    <h2 class="tm-h">${t('Your themes')}</h2>
    ${S.themes === undefined ? html`<div class="center"><div class="spinner"></div></div>`
      : mine.length ? html`<div class="lessons">${mine.map(([k, th]) => card(k, th, mine.some(x => madeBy(x[0]))))}</div>`
      : html`<div><p class="muted">${t('You have not made a theme yet.')}</p></div>`}
    <h2 class="tm-h">${t('Or start from a ready one and change it')}</h2>
    <p class="muted tm-lead">${t('To use one as it is, choose it in the lesson itself, under “Theme”.')}</p>
    ${themeGroups().map(([name, list], i) => html`<h3 class="tm-g">${name}</h3>${tileGrid('start-' + i, list)}`)}`, 'one')}
    ${undoBar()}${askDelete()}
  </div>`;
}

// ---------- the maker ----------

const COLOURS = () => [
  ['bg1', t('Background (top)'), t('The main colour behind everything.')],
  ['bg2', t('Background (bottom)'), t('The background fades into this.')],
  ['ink', t('Words'), t('Words that sit on the background.')],
  ['accent', t('Highlights'), t('The leaderboard and the main buttons.')],
  ['brand', t('Second colour'), t('Buttons and marks on cards.')],
  ['panel', t('Cards'), t('Questions and phones sit on these.')],
  ['panelInk', t('Words on cards'), ''],
];

// With a picture behind everything, the two background colours are what it is dimmed with.
const GROUND = k => (k === 'bg1' ? t('Your picture is dimmed with this colour at the top.') : k === 'bg2' ? t('And with this one at the bottom.') : '');

async function save() {
  const e = S.edit;
  if (e.busy) return;
  e.busy = t('Saving…'); e.err = ''; invalidate();
  let d;
  try {
    if (e.pic) { e.data.floor = floorFor(e); if (e.pic.fresh) { e.data.pic = await storePicture(e.pic, e.data.tone, e.data.dim, e.data.floor); e.pic.fresh = false; } }
    d = cleanData(e.data);
    if (!String(e.data.name || '').trim()) d.name = 'My theme';
    if (d.pattern !== 'own') { delete d.tile; delete d.tileW; delete d.tileH; delete d.solid; } // a pattern that is not used is not kept
    const by = e.isNew ? db.uid() : madeBy(e.key);      // (who made it stays; nobody knows it of a theme from earlier)
    await db.set('themes/' + e.key, { ...d, ...(by ? { by } : {}), updatedAt: db.now() });
  } catch (err) { console.error(err); e.busy = ''; e.err = t('The theme could not be saved. Check the connection and try again.'); invalidate(); return; }
  registerTheme('my:' + e.key, d);
  if (e.was && e.was !== d.pic) await dropIfUnused('pic:' + e.was, null, e.key).catch(() => {});
  S.edit = null;
  if (S.forLesson) { await useHere(e.key); return; }
  say(t('“{name}” is saved. Choose it in the lesson builder, under My themes.', { name: d.name }));
}

// The thinnest veil at which this theme's words can be read on its picture (worked out again when a colour changes).
function floorFor(e) {
  const d = e.data, key = [d.tone, d.bg1, d.bg2, d.ink, d.accent].join();
  if (e.pic.floorKey !== key) { registerTheme(DRAFT, d); e.pic.floor = floorOf(e.pic.smp, DRAFT, veilOf(d)); e.pic.floorKey = key; }
  return e.pic.floor;
}

// While a colour or a slider moves, only the preview's own colours are set, once per picture the screen draws. The rest (the
// notes, how well words can be read) is worked out when the hand rests for a moment.
let frame = 0, rest = 0;
function live(e) {
  clearTimeout(rest);
  rest = setTimeout(() => { if (S.edit === e) invalidate(); }, 260);
  if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (S.edit === e) paint(e); });
  return QUIET;
}
function paint(e) {
  const el = document.querySelector('.tm-prev');
  if (!el) return;
  for (const [k, v] of Object.entries({ ...varsFor(e.data), ...veilVars(e) })) if (e.worn[k] !== v) { e.worn[k] = v; el.style.setProperty(k, v); }
}
function veilVars(e) {
  const d = e.data;
  if (!e.pic) return {};
  const [a, b] = veils(d.tone, d.dim, d);
  return { '--pv': a, '--pve': b, '--pv2': veil(d.tone, phoneDim(Math.max(e.pic.floor || 0, d.dim)), veilOf(d)) };
}

const BEHIND = k => (k === 'clear' ? t('The words stand straight on the background.') : k === 'soft' ? t('The background fades a little in the middle.') : k === 'box' ? t('The words stand on a see-through box.') : '');

// The background: a picture of the leader's, a pattern, or both (the pattern lies over the picture).
function groundRows(e, set, slide) {
  const d = e.data, choose = (label, on) => html`<label class="btn sm ${e.busy ? 'off' : ''}">${icon('upload')} ${label}<input type="file" accept="image/*" hidden data-onchange="${fileFrom(on)}"></label>`;
  const range = (label, k, min, max, step, v, hint) => html`<label class="tm-row"><span>${label}${hint ? html`<small>${hint}</small>` : ''}</span><input type="range" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${label}" data-oninput="${ev => { if (ev.target.nextElementSibling) ev.target.nextElementSibling.textContent = told(k, +ev.target.value); return slide(k, +ev.target.value); }}"><output>${told(k, v)}</output></label>`;
  const told = (k, v) => (k === 'size' ? v.toFixed(1) + '×' : Math.round(v * 100) + '%');
  const floor = e.pic ? floorFor(e) : 0;
  const picture = e.pic ? html`<div class="tm-row"><span>${t('Background picture')}<small>${t('Behind everything. A pattern can lie over it.')}</small></span><img class="tm-thumb" src="${e.pic.thumb}" alt=""></div>
      <div class="tm-btns">${choose(t('Change it'), f => addPicture(e, f))}<button type="button" class="btn sm" data-onclick="${() => { noPicture(e); }}">${icon('x')} ${t('Take it away')}</button></div>
      ${range(t('Dim the picture'), 'dim', 0, 0.95, 0.01, d.dim)}
      ${d.back !== 'box' && d.dim < floor - 0.005 ? html`<div class="tm-tip"><span>${t('Words may be hard to read from the back of the room.')}</span><button type="button" class="btn sm" data-onclick="${() => set('dim', floor)}">${t('Dim to {n}%', { n: Math.round(floor * 100) })}</button></div>` : ''}`
    : html`<div class="tm-row"><span>${t('Background picture')}<small>${t('A photo or picture behind everything, without people or animals.')}</small></span></div>
    <div class="tm-btns">${choose(t('Add my picture'), f => addPicture(e, f))}</div>`;
  return html`${picture}
    ${e.pic ? '' : html`<label class="tm-row"><span>${t('Decoration')}</span><select data-onchange="${ev => set('scene', ev.target.value || undefined)}"><option value="">${t('None')}</option>
      ${Object.entries(SCENES).map(([k, s]) => html`<option value="${k}" ${d.scene === k ? 'selected' : ''}>${s.name}</option>`)}</select></label>`}
    <label class="tm-row"><span>${t('Pattern')}</span><select data-onchange="${ev => { if (ev.target.value !== 'plain' && !(d.strength > 0)) d.strength = 0.15; set('pattern', ev.target.value); }}">
      ${Object.entries(PATTERNS).filter(([k]) => k !== 'own' || d.tile).map(([k]) => html`<option value="${k}" ${d.pattern === k ? 'selected' : ''}>${patName(k)}</option>`)}</select></label>
    <div class="tm-btns">${choose(d.tile ? t('Change my pattern') : t('Add my own pattern'), f => addPattern(e, () => patternFrom(f)))}
      ${d.pattern === 'own' && d.tile ? html`<button type="button" class="btn sm" title="${t('Puts its mirror image beside and below it')}" data-onclick="${() => addPattern(e, () => mirrorTile(e.tiles ? e.tiles.solid.tile : d.tile))}">${t('Make the edges meet')}</button>` : ''}</div>
    ${d.pattern === 'own' && e.tiles && e.pic ? html`<label class="check tm-check"><input type="checkbox" ${d.solid ? '' : 'checked'} data-onchange="${ev => { if (ev.target.checked) delete d.solid; else d.solid = true; wearTile(e); }}"><span><b>${t('Only the design of my pattern')}</b><small>${t('Takes away the plain colour behind it, so your picture shows through.')}</small></span></label>` : ''}
    ${d.pattern === 'plain' ? '' : html`${range(t('Pattern strength'), 'strength', 0, 1, 0.02, d.strength)}${range(t('Pattern size'), 'size', 0.3, 3, 0.1, d.size || 1)}`}
    <div class="tm-row tm-behind"><span>${t('Behind the words')}<small>${BEHIND(d.back)}</small></span><div class="tm-seg" role="group" aria-label="${t('Behind the words')}">
      ${[['clear', t('Nothing')], ['soft', t('Soft fade')], ['box', t('A box')]].map(([k, l]) => html`<button type="button" class="${d.back === k ? 'on' : ''}" aria-pressed="${d.back === k ? 'true' : 'false'}" data-onclick="${() => set('back', k)}">${l}</button>`)}</div></div>`;
}

const TEAMS = { d1: { name: 'Noor', e: 'lantern', c: 0 }, d2: { name: 'Sabr', e: 'crescent', c: 1 }, d3: { name: 'Ihsan', e: 'palm', c: 2 } };

function previews(d, e) {
  const title = { ...newBlock('title'), id: 'tm-t', title: d.name || t('My theme'), subtitle: t('How the title of a lesson looks') };
  const q = { ...newBlock('choice'), id: 'tm-q', question: t('Which of these is a good way to start the day?'), options: [t('A kind word'), t('A glass of water'), t('A short walk'), t('All of these')] };
  const m = pub => stage({ title: t('Preview'), code: 'DEMO', joinHost: t('your site'), autoNames: true, teams: TEAMS, marks: 2, pub });
  const box = (label, body) => html`<figure class="tm-fig"><figcaption class="eyebrow">${label}</figcaption><div class="preview">${body}</div></figure>`;
  if (e.pic) floorFor(e);
  e.worn = {};
  return html`<div class="tm-prev ${e.pic ? 'mypic-prev' : ''} ${e.pic && d.pattern !== 'plain' ? 'pat' : ''}" data-words="${d.back}" style="${themeStyle(DRAFT)}${Object.entries(veilVars(e)).map(([k, v]) => `;${k}:${v}`).join('')}">
    ${box(t('Title slide'), m({ idx: 0, total: 5, block: publicBlock(title), step: 'show' }))}
    ${box(t('A question'), m({ idx: 1, total: 5, block: publicBlock(q), step: 'live', opensAt: 0, endsAt: null, worth: 100 }))}
    ${box(t('Leaderboard'), m({ idx: 1, total: 5, block: publicBlock(q), step: 'show', board: true, scores: { d1: 300, d2: 200, d3: 100 } }))}
    <figure class="tm-fig"><figcaption class="eyebrow">${t('A team phone')}</figcaption>
      <div class="tm-phone">
        <header class="ph-head">${chip(TEAMS.d1)}<span class="nm">Noor</span><span class="pts">300</span></header>
        <div class="ph-card"><div class="eyebrow">${t('Question {n}', { n: 2 })}</div><h2 class="ph-q">${q.question}</h2></div>
        <div class="ph-opts">${q.options.slice(0, 2).map((x, i) => html`<button type="button" class="ph-opt c${i} ${i === 0 ? 'sel' : ''}" tabindex="-1"><span class="shape">${shape(i)}</span><span>${x}</span></button>`)}</div>
        <button type="button" class="btn primary big" tabindex="-1">${icon('lock')} ${t('Lock in')}</button>
      </div>
    </figure>
  </div>`;
}

function maker() {
  const e = S.edit, d = e.data;
  registerTheme(DRAFT, d);
  const set = (k, v) => { d[k] = v; invalidate(); }, slide = (k, v) => { d[k] = v; return live(e); };
  const notes = themeNotes(d);
  return html`<div class="flp tm-make">
    <header class="fl-top">
      <div class="lh-row">${wayBack(() => { S.edit = null; }, t('Cancel'))}<span class="saved">${e.busy || ''}</span></div>
      <input class="ed-title tm-name" type="text" maxlength="40" value="${d.name}" dir="auto" placeholder="${t('Name this theme')}" aria-label="${t('Theme name')}" data-oninput="${ev => set('name', ev.target.value)}">
      <div class="fl-opts"><div class="ed-theme"><span>${t('Feel')}</span><div class="seg" role="group" aria-label="${t('Light or dark')}">
        ${[['light', t('Light')], ['dark', t('Dark')]].map(([k, l]) => html`<button type="button" class="${d.tone === k ? 'on' : ''}" aria-pressed="${d.tone === k ? 'true' : 'false'}" data-onclick="${() => set('tone', k)}">${l}</button>`)}</div></div></div>
      <div class="fl-acts">
        <button type="button" class="btn sm primary" data-onclick="${save}">${icon('check')} ${S.forLesson ? t('Save and use it') : t('Save')}</button>
      </div>
    </header>
    ${e.err ? html`<p class="notice tm-err">${e.err}</p>` : ''}
    <main class="tm-body">
      <section class="card ed-form tm-ctl" aria-label="${t('Colours and background')}">
        <div class="ed-form-head"><span class="bl-ic">${icon('pen')}</span><div><b>${e.isNew ? t('Make a theme') : t('Change a theme')}</b><small>${t('Colours, a pattern and a picture. The preview shows each change.')}</small></div></div>
        <h2 class="tm-sh">${t('Colours')}</h2>
        <div class="tm-cols">${COLOURS().map(([k, label, hint]) => [k, label, (e.pic && GROUND(k)) || hint]).map(([k, label, hint]) => html`<label class="tm-col" title="${hint}"><input type="color" value="${d[k]}" aria-label="${label}" data-oninput="${ev => slide(k, ev.target.value)}"><span>${label}${hint ? html`<small>${hint}</small>` : ''}</span></label>`)}</div>
        <h2 class="tm-sh">${t('Background')}</h2>
        ${groundRows(e, set, slide)}
        ${notes.length ? html`<div class="tm-notes"><b>${icon('check')} ${t('Kept readable for you')}</b>${notes.map(n => html`<p>${n}</p>`)}</div>` : ''}
      </section>
      <section class="tm-show" aria-label="${t('Preview')}">
        <div class="ed-prev-head"><span class="eyebrow">${t('How it looks')}</span></div>
        ${previews(d, e)}
      </section>
    </main>
  </div>`;
}

export function view() {
  return S.edit ? maker() : listPage();
}
