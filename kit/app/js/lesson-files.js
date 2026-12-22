// Copies and files of lessons: a fresh copy of a lesson, the example lessons, the backup of all lessons and
// bringing one back, cleaning a lesson that comes from somewhere else, and sending a copy to another teacher.
// Used by the Teacher dashboard (view-lead.js), Settings (view-settings.js) and lesson files (view-print.js).
// Each gives back the sentence to show.
// words: lead
import { arr, rid } from './ui.js';
import { t, tn } from './i18n.js';
import { db } from './db.js';
import { THEMES, isMine, isPic, cleanData } from './themes.js';
import { picturesOf, bringPicture, bringTheme, copyPicture } from './mytheme.js';
import { APP_NAME } from './brand.js';
import { putImage } from './images.js';
import { SAMPLE } from './sample.js';
import { GAME_SAMPLE } from './sample-game.js';
import { lessonsOf, lessonAt, withAt, sharedAt, wordsOf, wordsAt } from './lessons.js';
import { WORD_LANGS, LINE_MAX } from './lesson-words.js';
import { TYPES, TILE_TYPES, riseOf } from './blocks.js';
import { newId, BODY_MAX } from './classroom.js';
import { can } from './roles.js';

// A copy with fresh ids throughout (a Question Board's questions get fresh ids too).
export const copyOf = (l, title) => {
  const blocks = JSON.parse(JSON.stringify(arr(l.blocks)));
  for (const b of blocks) { b.id = 'b' + rid(); for (const c of arr(b.cats)) for (const t of arr(c.tiles)) t.id = 'b' + rid(); }
  const { heldAt, ...rest } = l;      // a copy has not been used yet
  return { ...rest, id: 'l' + rid(), title, createdAt: db.now(), updatedAt: db.now(), blocks };
};

// ---------- a lesson's words in other languages (PLAN.md C4, lesson-words.js) ----------
// They live beside the lesson (words/UID/LID) and follow it: a copy takes them along, the backup keeps them, a deleted lesson takes
// them with it. Only the languages and lines the rules allow are ever written (a damaged file never stops the rest).
export function cleanWords(w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  const out = {};
  for (const c of WORD_LANGS) {
    const d = w[c], o = {};
    if (!d || typeof d !== 'object') continue;
    for (const k of Object.keys(d).slice(0, 3000)) if (/^[0-9a-z]{1,13}$/.test(k) && typeof d[k] === 'string' && d[k].length >= 1 && d[k].length <= LINE_MAX) o[k] = d[k];
    if (Object.keys(o).length) out[c] = o;
  }
  return Object.keys(out).length ? out : null;
}
// The words of lesson `id` (of `by`, '' for your own) written beside your lesson `to`. Only a lesson that was translated (said) has any.
export async function copyWords(l, by, to) {
  if (!l || !l.said) return;
  const w = cleanWords(await db.get(wordsAt(l.id, by || undefined)).catch(() => null));
  if (w) await db.set(wordsAt(to), w);
}

export async function addSample() {
  for (const s of [GAME_SAMPLE, SAMPLE].filter(Boolean)) {
    for (const [id, rec] of Object.entries(s.images || {})) await putImage(id, rec);
    const l = copyOf(s.lesson, s.lesson.title);
    await db.set(lessonAt(l.id), l);
  }
  return t('The two example lessons were added: a normal week and a game week.');
}

// ---------- backup and restore ----------
// Your own lessons (lessons/UID, lessons.js). The file keeps the shape it always had, { lessons: { LID: lesson }, ... }, so a file
// saved earlier (every teacher's lessons) still restores: into your own lessons.

export const backupAt = () => `state/${db.uid()}/backup`;
export async function backup() {
  const lessons = (await db.get(lessonsOf())) || {}, mine = (await db.get('themes')) || {}, images = {};
  const ids = new Set(); for (const l of Object.values(lessons)) imageIds(l.blocks, ids);
  for (const [id, rec] of await Promise.all([...ids].map(async id => [id, await db.get('images/' + id)]))) if (rec) images[id] = rec;
  const themes = {}; // the leader's own themes that these lessons use
  for (const l of Object.values(lessons)) if (isMine(l.theme) && mine[l.theme.slice(3)]) themes[l.theme.slice(3)] = mine[l.theme.slice(3)];
  const pictures = await picturesOf(lessons); // "Your own picture" of each lesson that wears one (mytheme.js)
  const words = Object.values(lessons).some(l => l && l.said) ? (await db.get(wordsOf()).catch(() => null)) || {} : {};      // the lessons in other languages (lesson-words.js)
  const blob = new Blob([JSON.stringify({ app: 'halaqah-live', version: 1, savedAt: new Date().toISOString(), lessons, images, themes, pictures, ...(Object.keys(words).length ? { words } : {}) })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `halaqah-lessons-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  db.set(backupAt(), db.now()).catch(err => console.warn(err));      // (when it was: the quiet line on the dashboard, view-lead.js)
  return tn(Object.keys(lessons).length, 'A copy of {n} lesson was saved on this device.', 'A copy of {n} lessons was saved on this device.');
}

export async function restore(file) {
  if (!file) return '';
  try {
    const data = JSON.parse(await file.text());
    if (data.app !== 'halaqah-live' || !data.lessons) throw new Error('not a backup');
    for (const [id, rec] of Object.entries(data.images || {})) if (rec && rec.data) await putImage(id, rec);
    const pics = new Map(), had = (await db.get(lessonsOf())) || {}, mine = (await db.get('themes')) || {};
    for (const [k, t] of Object.entries(data.themes || {})) if (/^[\w-]{1,40}$/.test(k) && t && typeof t === 'object' && !mine[k]) await db.set('themes/' + k, await bringTheme(cleanData(t), data.pictures, pics));
    let n = 0, same = 0;
    const bare = l => { const { updatedAt, heldAt, said, ...x } = l; return JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((o, i) => { o[i] = v[i]; return o; }, {}) : v)); };
    for (const l of Object.values(data.lessons)) {
      if (!l || typeof l !== 'object' || !/^[\w-]{1,40}$/.test(l.id)) continue;   // a damaged file must never write over the whole list
      const exists = had[l.id];
      if (exists && bare(exists) === bare(l)) { same++; continue; }      // here already, word for word: no second one beside it
      const copy = exists ? copyOf(l, l.title) : l;
      // its own picture: put back from the backup (or kept if it is still here); else the standard theme
      if (copy && isPic(copy.theme)) copy.theme = (await bringPicture(copy.theme, data.pictures, pics)) || 'andalus';
      await db.set(lessonAt(copy.id), copy);
      const w = data.words && cleanWords(data.words[l.id]);      // its words in other languages, beside it again
      if (w) await db.set(wordsAt(copy.id), w).catch(err => console.warn(err));
      n++;
    }
    const kept = same ? tn(same, '{n} lesson was already here and stayed as it is.', '{n} lessons were already here and stayed as they are.') : '';
    return [n || !same ? tn(n, '{n} lesson restored.', '{n} lessons restored.') : '', kept].filter(x => x).join(' ');
  } catch (err) {      // (a lesson the site did not take is no fault of the file)
    if (/permission|network|offline|disconnect/i.test(String((err && (err.code || err.message)) || ''))) return t('That could not be saved. Check the internet connection and try again.');
    return t('That file is not a {name} backup.', { name: APP_NAME });
  }
}

// One lesson saved as a file (view-print.js).
export const openFile = file => (file ? import('./view-print.js').then(m => m.openLessonFile(file)).then(w => w || t('The lesson was added.')).catch(() => t('That file could not be opened.')) : Promise.resolve(''));

// ---------- a lesson from somewhere else ----------
// A lesson file ("Add a lesson from a file", view-print.js openLessonFile) and a copy another teacher sent (keepCopy below) are
// cleaned the same way: plain words, numbers, yes/no, lists and groups within sizes this app ever uses, only kinds of block this
// site knows, and fresh ids. Nothing in it is run or turned into markup.
export const MAX_BLOCKS = 300, MAX_TEXT = 60000, MAX_LIST = 120, MAX_KEYS = 60, MAX_DEPTH = 6; // text long enough never to be cut
const str = v => (v == null ? '' : typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '');
const BAD_KEYS = ['__proto__', 'constructor', 'prototype'];
export function clean(v, depth = 0) {
  if (typeof v === 'string') return v.slice(0, MAX_TEXT);
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v;
  if (!v || typeof v !== 'object' || depth > MAX_DEPTH) return undefined;
  if (Array.isArray(v)) return v.slice(0, MAX_LIST).map(x => clean(x, depth + 1)).filter(x => x !== undefined);
  const out = {};
  for (const k of Object.keys(v).slice(0, MAX_KEYS)) {
    if (BAD_KEYS.includes(k) || !/^[A-Za-z0-9_-]{1,40}$/.test(k)) continue;
    const x = clean(v[k], depth + 1);
    if (x !== undefined) out[k] = x;
  }
  return out;
}

// A picture id of this site's own slide pictures (images/ID): 'i' and letters and digits (the example lessons' too).
export const STORED_PIC = /^i\w{1,40}$/;
// Picture ids anywhere in a block (a slide's picture, or a picture inside a newer kind of block).
export function imageIds(v, out = new Set(), depth = 0) {
  if (!v || typeof v !== 'object' || depth > MAX_DEPTH) return out;
  for (const [k, x] of Object.entries(v)) {
    if (k === 'image' && typeof x === 'string' && STORED_PIC.test(x)) out.add(x);
    else if (x && typeof x === 'object') imageIds(x, out, depth + 1);
  }
  return out;
}
// Every picture id in the blocks becomes to(id) ('' leaves the picture out).
export function swapImages(v, to) { if (!v || typeof v !== 'object') return; for (const k of Object.keys(v)) { if (k === 'image' && typeof v[k] === 'string') v[k] = to(v[k]); else swapImages(v[k], to); } }

// Only kinds of block this site knows; each one gets a fresh id (and so does each question on a board). left: how many were left out.
export function cleanBlocks(list) {
  let left = 0;
  const blocks = [];
  for (const raw of (Array.isArray(list) ? list : []).slice(0, MAX_BLOCKS)) {
    const b = clean(raw);
    if (!b || typeof b.type !== 'string' || !Object.prototype.hasOwnProperty.call(TYPES, b.type)) { left++; continue; }
    b.id = 'b' + rid();
    if (b.type === 'board') b.cats = arr(b.cats).filter(c => c && typeof c === 'object').map(c => ({ name: str(c.name).slice(0, 60), tiles: arr(c.tiles).filter(x => x && typeof x === 'object' && TILE_TYPES.includes(x.type)).map(x => ({ ...x, id: 'b' + rid() })) }));
    blocks.push(b);
  }
  return { blocks, left };
}
// The new lesson around the cleaned blocks: its title, theme (already checked), the rising points and "Play together", made now.
export function lessonFrom(src, theme, blocks) {
  const lesson = { id: 'l' + rid(), title: str(src.title).slice(0, 80), theme: theme || 'andalus', rising: src.rising !== false, ...(riseOf(src) !== 10 ? { rise: riseOf(src) } : {}), createdAt: db.now(), updatedAt: db.now(), blocks };
  if (src.mosaic === true) lesson.mosaic = true; // "Play together"
  return lesson;
}

// ---------- sending a copy to another teacher (PLAN.md B2, built) ----------
// sent/TO/ID = { from, title, at, lesson }: from = the sender's uid, lesson = the lesson record as text (without its date presented).
// No name is kept in it: the receiver's dashboard looks the sender's name up (people/UID/name). Slide pictures are not copied: the
// copy keeps the same picture ids (images/ID, never deleted by any teacher's page). database.rules.json "sent" says who may do what.
export const sentOf = (uid = db.uid()) => 'sent/' + uid;
export const sentAt = (id, uid = db.uid()) => sentOf(uid) + '/' + id;
const textOf = l => { const { heldAt, ...rest } = l || {}; return JSON.stringify(rest); };
export const tooLong = l => textOf(l).length > BODY_MAX;

// ---------- teachers' names ----------
// One teacher's name, read once (people/UID/name) and kept until forgetNames() (the dashboard calls it when it opens). Never an
// email. Gives back the name; '' for a teacher with no name; null for someone who has no name and is no longer a teacher (their
// account was deleted). A read that fails is not kept, so the next call asks again.
// Every teacher's name on the teachers' pages comes through here (the pickers of "Send a copy" and "Work together", "From NAME"
// and "With NAME" on the dashboard). Since the Roles step (PLAN.md B3) only the owner and a teacher with "People" read all of
// `people` (names and emails); any teacher may read the name of an account that is a teacher (people/UID/name). So the teacher
// place is asked first, and the name of someone who is no longer a teacher only where all of `people` may be read; elsewhere
// they are someone who has left. Never all of `people`.
const names = new Map();
export const forgetNames = () => names.clear();
const okUid = u => typeof u === 'string' && /^[^.$#[\]/]{1,128}$/.test(u);
export function teacherName(uid) {
  if (!okUid(uid)) return Promise.resolve(null);
  if (!names.has(uid)) {
    const p = (async () => {
      const lead = (await db.get('leaders/' + uid).catch(() => null)) === true;
      if (!lead && !can('people')) return null;
      const n = await db.get(`people/${uid}/name`);
      if (typeof n === 'string' && n.trim()) return n.trim();
      return lead ? '' : null;
    })();
    names.set(uid, p);
    p.catch(() => { if (names.get(uid) === p) names.delete(uid); });
  }
  return names.get(uid);
}

// The other teachers: every teacher but you (the owner too), by name, never an email. Read only when a sheet opens.
export async function teachers() {
  const lead = await db.get('leaders'), me = db.uid();
  const list = await Promise.all(Object.keys(lead || {}).filter(u => lead[u] === true && u !== me)
    .map(async uid => ({ uid, name: (await teacherName(uid)) || t('A teacher') })));
  return list.sort((a, b) => a.name.localeCompare(b.name));
}

// Sends a copy of lesson l to the teacher `to`. '' when sent, 'long' when it is too long to send this way (nothing is written).
// A translated lesson carries its words in other languages inside the same text (as `words`), when they fit; else it goes without them.
export async function sendCopy(l, to) {
  let lesson = textOf(l);
  if (lesson.length > BODY_MAX) return 'long';
  const w = l.said ? cleanWords(await db.get(wordsAt(l.id)).catch(() => null)) : null;
  if (w) { const withWords = textOf({ ...l, words: w }); if (withWords.length <= BODY_MAX) lesson = withWords; }
  const rec = { from: db.uid(), at: db.now(), lesson }, title = str(l.title).slice(0, 80);
  if (title) rec.title = title;
  await db.set(sentAt(newId('s'), to), rec);
  return '';
}

// Keeps a copy that was sent to you: cleaned as a lesson file is, then saved as one of your own lessons (a fresh id, made now).
// Slide pictures keep their ids when they are stored pictures, else they are left out. A theme you made ('my:KEY') is kept if it
// still exists; "Your own picture" ('pic:KEY') gets its own copy (mytheme.js copyPicture); else the standard theme.
// Gives back the new lesson, or null when the text cannot be used (nothing is written then). A failed save throws.
export async function keepCopy(text) {
  let src;
  try { src = JSON.parse(String(text)); } catch { return null; }
  if (!src || typeof src !== 'object' || !Array.isArray(src.blocks)) return null;
  const { blocks } = cleanBlocks(src.blocks);
  if (!blocks.length) return null;
  swapImages(blocks, id => (STORED_PIC.test(id) ? id : ''));
  let theme = str(src.theme);
  if (isPic(theme)) theme = await copyPicture(theme);
  else if (isMine(theme) && theme.charAt(3) !== '-') { if (!(await db.get('themes/' + theme.slice(3)))) theme = ''; } // ("my:-..." is a preview-only theme)
  else if (!Object.prototype.hasOwnProperty.call(THEMES, theme)) theme = '';
  const lesson = lessonFrom(src, theme, blocks);
  await db.set(lessonAt(lesson.id), lesson);
  const w = cleanWords(src.words);      // the words in other languages it came with (sendCopy): kept beside it; the dashboard tells whether they still fit
  if (w) await db.set(wordsAt(lesson.id), w).catch(err => console.warn(err));
  return lesson;
}

// ---------- working on a lesson together (PLAN.md B2, built; the paths are in lessons.js) ----------
// It stays one lesson, in its maker's folder. The maker lets another teacher change it (with/ME/LID/TO, then the index
// shared/TO/ME/LID), takes it back (the other way round), and alone deletes it. The other teacher may step out.

// The teachers who may change your lesson `id` (uids), as they are stored.
export const sharedWith = v => Object.keys(v && typeof v === 'object' ? v : {}).filter(u => v[u] === true);

// You let the teacher `to` change your lesson `id`.
export async function shareWith(id, to) {
  await db.set(withAt(id, to), true);
  await db.set(sharedAt(db.uid(), id, to), true);
}
// You take it back.
export async function stopSharing(id, to) {
  await db.remove(withAt(id, to));
  await db.remove(sharedAt(db.uid(), id, to));
}
// You stop working on another teacher's lesson: it stays theirs, and leaves your dashboard.
export async function stepOut(from, id) {
  await db.remove(withAt(id, db.uid(), from));
  await db.remove(sharedAt(from, id));
}
// When the sheet opens: an account that is no longer a teacher loses its access quietly, and the index of each teacher who
// has access is written again (you cannot read another teacher's index: writing it is safe and changes nothing if it is there).
// Gives back the teachers who still have access.
export async function tidyShared(id) {
  const v = await db.get(withAt(id)), lead = (await db.get('leaders')) || {}, keep = [];
  for (const to of sharedWith(v)) {
    if (lead[to] === true) { await db.set(sharedAt(db.uid(), id, to), true); keep.push(to); }
    else { await db.remove(withAt(id, to)); await db.remove(sharedAt(db.uid(), id, to)).catch(err => console.warn(err)); }
  }
  return keep;
}
// Deletes your lesson `id`. Whoever worked on it with you loses it first (with, then their index), then the lesson goes.
// Gives back a function that writes it all back exactly as it was ("Undo", undo.js): the lesson first, because the rules let its words and
// `with` stand only beside a lesson that is there, and `shared` only beside `with`. It may be called again when it failed half-way.
export async function deleteLesson(id) {
  const [v, w, l] = await Promise.all([db.get(withAt(id)), db.get(wordsAt(id)), db.get(lessonAt(id))]), to = sharedWith(v);
  if (v) await db.remove(withAt(id));
  for (const t of to) await db.remove(sharedAt(db.uid(), id, t)).catch(err => console.warn(err));
  await db.remove(wordsAt(id));      // its words in other languages (lesson-words.js)
  await db.remove(lessonAt(id));
  return async () => {
    if (!l) return;
    await db.set(lessonAt(id), l);
    if (w) await db.set(wordsAt(id), w);
    for (const t of to) {
      try { await db.set(withAt(id, t), true); await db.set(sharedAt(db.uid(), id, t), true); }
      catch (err) { if (!/permission/i.test(String((err && (err.code || err.message)) || ''))) throw err; console.warn(err); }      // (no teacher any more since then: the rules refuse them)
    }
  };
}
