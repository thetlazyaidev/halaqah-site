// The students' area, shared by the teacher's page (view-class.js) and the student page:
// ids, limits, an account deleted for good, and the lesson a student can make, with its
// conversion into one of the teacher's lessons.
//
// Where it is kept: see "Database layout" in the hub brief; database.rules.json ("classroom",
// "garden", "tally") says who may read and write each part. A student is an account (UID).
//   classroom/lessons/UID/LID   { title, theme, body, made, at, sent }  a student's own lesson (LID is l0 to l19)
//   classroom/replies/UID/KEY   { text, at }                   the teacher's reply to a goal (KEY = goal id) or a question
//   classroom/added/UID/LID     time                           teachers only: when that lesson was added to "Your lessons"
import { html, arr, rid } from './ui.js';
import { imgSrc, picPath, putImage, MY_PIC } from './images.js';
import { db } from './db.js';
import { lessonsOf, withOf, sharedOf, wordsOf } from './lessons.js';
import { canAny, grantsOf } from './roles.js';
import { icon } from './icons.js';
import { t } from './i18n.js';
import { tl } from './i18n-lead.js';
import { TYPES, TILE_TYPES, typeLabel, newBlock, fixBlock, problems, summary, answerKey, topAnswers } from './blocks.js';

export const at = (...parts) => ['classroom', ...parts].join('/');

// The garden's class settings (GARDEN-HANDOFF.md 3.2):
//   classroom/garden     { lat, lon, lines: [up to 8], pause, resume }   teachers write, members read
//   classroom/came/UID/DATE: true   who came to the halaqah (a rose each); classroom/shown/UID { name, at, g }
// The leader's own words, used when the teacher has saved no lines of their own. A du'a, never a
// statement of what the student now has.
export const GARDEN_LINE = 'May Allah subhanahu wa ta’ala accept this deed from you and prepare for you a garden in Jannah.';
export const GARDEN_LINES = 8, GARDEN_LINE_MAX = 160;

// An id for a new goal, question or week entry: a letter and ten random letters and digits.
function randomFrom(alphabet, n) {
  const fair = 256 - (256 % alphabet.length), buf = new Uint8Array(n * 2), out = [];
  while (out.length < n) {
    crypto.getRandomValues(buf);
    for (const b of buf) if (b < fair && out.length < n) out.push(alphabet[b % alphabet.length]);
  }
  return out.join('');
}
export const newId = pre => pre + randomFrom('abcdefghijklmnopqrstuvwxyz0123456789', 10);
export const cleanName = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 24);

// The longest text each part may hold (database.rules.json checks the same numbers).
export const LIMITS = { title: 120, detail: 300, answer: 1200, reply: 600, ask: 600, notice: 400, reward: 160, passage: 1500 };

// Goals removed (one, or a past week's), and every answer to them: work, replies and "Heard it" (Students' work, view-class.js).
// seen: the parts this teacher could read ({ work, replies, heard }, roles.js); a part that could not be read (a teacher with
// "The week" but not "Who did what") is cleared for every student in the class (uids) without being read.
export async function dropGoals(gids, seen, uids) {
  const ids = [...new Set(gids)].filter(okId);
  if (!ids.length) return;
  await db.update(at('goals'), Object.fromEntries(ids.map(id => [id, null])));
  for (const p of ['work', 'replies', 'heard']) {
    const v = seen && seen[p];
    if (v && typeof v === 'object') {
      for (const [uid, x] of Object.entries(v)) {
        const gone = {};
        for (const id of ids) if (x && x[id] != null) gone[id] = null;
        if (Object.keys(gone).length) await db.update(at(p, uid), gone);
      }
    } else {
      const gone = {};
      for (const uid of (uids || []).filter(okId)) for (const id of ids) gone[uid + '/' + id] = null;
      if (Object.keys(gone).length) await db.update(at(p), gone);
    }
  }
}

// ---------- an account deleted for good ----------
// The owner deletes another account on People; anyone but the owner deletes their own with "Delete my account"
// (account-delete.js). Both run this. deleted/UID = true comes first: it holds only the id, and keeps that sign-in
// from ever writing its name again (so it never comes back under "Waiting to join"); the rules also let a marked
// account delete its own things, and nothing else. The name and email (people/UID) go last, so that if this stops
// half-way the owner still sees the row and can press again, and the account itself lands on the "removed" screen
// next time, which runs this again. Safe to run twice. Kept on purpose: results of past halaqahs, live halaqahs,
// the class garden's count and the mosaic (none of them holds this account's name). A teacher's own lessons
// (lessons/UID) go with the account, and so do copies sent to them and not kept yet (sent/UID) and the lists of lessons
// worked on together (with/UID, shared/UID); the slide pictures they used stay (images/ID, whose ids copies share).
const OWN_PARTS = ['work', 'heard', 'replies', 'asks', 'lessons', 'added', 'came', 'shown', 'visit', 'roses', 'away'];
const okId = id => !!id && typeof id === 'string' && !/[.$#[\]/]/.test(id);

// The weeks this account finished (classroom/weeks/WEEK/UID). A teacher reads them all. An account removing itself
// may not, so it takes every week it can see: the weeks of the goals, and this week.
async function weeksOf(uid) {
  let all = null;
  if (canAny('did', 'week')) try { all = await db.get(at('weeks')); } catch { all = null; }      // (only asked where the rules allow it)
  const ids = new Set();
  if (all && typeof all === 'object') for (const w of Object.keys(all)) if (all[w] && all[w][uid] != null) ids.add(w);
  try { const goals = await db.get(at('goals')); for (const g of Object.values(goals || {})) if (g && typeof g.w === 'string') ids.add(g.w); } catch { /* not a student */ }
  try { const w = await db.get(at('week', 'id')); if (typeof w === 'string') ids.add(w); } catch { /* not a student */ }
  return [...ids].filter(okId);
}

export async function deleteAccount(uid) {
  if (!okId(uid)) throw new Error('Not an account id: ' + uid);
  if ((await db.get('deleted/' + uid)) !== true) await db.set('deleted/' + uid, true);
  const weeks = await weeksOf(uid);          // read while this account can still see the class
  await db.remove('leaders/' + uid);         // no longer a teacher
  await db.remove(grantsOf(uid));            // ... and none of the owner's ticks stays (roles.js)
  for (const part of OWN_PARTS) await db.remove(at(part, uid));
  if (weeks.length) await db.update(at('weeks'), Object.fromEntries(weeks.map(w => [w + '/' + uid, null])));
  for (const top of ['garden', 'album', 'lessonpics', 'state', 'live']) await db.remove(top + '/' + uid);
  await db.remove(withOf(uid));              // who else could change their lessons (lessons.js); the others' index entries then clean themselves
  await db.remove(sharedOf(uid));            // other teachers' lessons they worked on: those lessons stay with their makers
  await db.remove(wordsOf(uid));             // their lessons' words in other languages (lesson-words.js), before the lessons themselves
  await db.remove(lessonsOf(uid));           // the lessons they made as a teacher (lessons.js); slide pictures stay (shared ids)
  await db.remove('sent/' + uid);            // copies other teachers sent them, not kept yet (lesson-files.js); copies they sent stay (no name in them)
  await db.remove(at('students', uid));
  await db.remove('people/' + uid);          // last
}

// ---------- a lesson made by a student ----------
// A student makes a lesson in the teacher's own lesson builder (view-editor.js), with every kind of slide, question
// and game, and pictures. It is kept as { title, theme, made, at, sent, body }: body is its list of blocks as text.
// Their pictures are at lessonpics/UID/p0 to p59, outside `classroom`, which the teachers' page reads whole.
export const MAX_LESSONS = 20, MAX_PICS = 60, BODY_MAX = 200000;
export const lessonSlots = () => Array.from({ length: MAX_LESSONS }, (_, i) => 'l' + i);

// What a student's account saved is only trusted as plain text, numbers and lists of a sensible size.
function tame(v, deep = 0) {
  if (typeof v === 'string') return v.slice(0, 4000);
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v;
  if (!v || typeof v !== 'object' || deep > 6) return null;
  if (Array.isArray(v)) return v.slice(0, 60).map(x => tame(x, deep + 1));
  const out = {};
  for (const k of Object.keys(v).slice(0, 40)) if (/^\w{1,20}$/.test(k) && k !== '__proto__') out[k] = tame(v[k], deep + 1);
  return out;
}
function tameBlock(b) {
  const t = tame(b);
  if (!t || !Object.prototype.hasOwnProperty.call(TYPES, t.type)) return null;
  const d = newBlock(t.type);
  for (const k of Object.keys(d)) if (typeof d[k] === 'string' && t[k] != null && typeof t[k] !== 'string') t[k] = '';
  if (!/^\w{2,24}$/.test(t.id || '')) t.id = d.id;
  if (t.image && !MY_PIC.test(t.image)) t.image = '';
  if (Array.isArray(t.cats)) for (const c of t.cats) if (c) c.tiles = (Array.isArray(c.tiles) ? c.tiles : []).filter(x => x && TILE_TYPES.includes(x.type)).map(tameBlock);
  return fixBlock(t);
}
export function readDraft(d) {
  d = d && typeof d === 'object' ? d : {};
  let list = [];
  try { list = JSON.parse(String(d.body || '[]')); } catch { /* an empty lesson */ }
  return { title: String(d.title || ''), theme: String(d.theme || 'andalus'), made: +d.made || 0, at: +d.at || 0, sent: +d.sent || 0, blocks: (Array.isArray(list) ? list : []).slice(0, 80).map(tameBlock).filter(Boolean) };
}
export const writeDraft = d => ({ title: String(d.title || '').slice(0, 80), theme: String(d.theme || 'andalus').slice(0, 40), made: d.made || d.at, at: d.at, sent: d.sent || null, body: JSON.stringify(d.blocks) });
export const picsOf = d => [...new Set(d.blocks.map(b => b.image).filter(Boolean))];

// What is still missing. An ayah or hadith may come with only where it is from: the teacher adds the words from a source.
export const draftIssues = b => (b.type === 'ayah' && String(b.reference || '').trim() ? [] : problems(b));
export function draftProblems(d) {
  const out = [], bad = d.blocks.filter(b => draftIssues(b).length).length;
  if (!String(d.title || '').trim()) out.push(t('Give your lesson a name.'));
  if (!d.blocks.length) out.push(t('Add at least one slide or question.'));
  if (bad) out.push(bad === 1 ? t('One part is not finished yet. It has a small sign beside it.') : t('{n} parts are not finished yet. They have a small sign beside them.', { n: bad }));
  return out;
}

// One part laid out to be read: the teacher's preview, and the student's own lesson once it is sent (so its words are in the base pack;
// the kind's name, typeLabel() in blocks.js, is in the lead pack: today only a teacher's page, Students' work, shows this).
export function partRead(b, i) {
  const [ans, ansAfter] = t('Answer: {key}').split('{key}');
  const pts = String(b.body || '').split('\n').map(l => l.trim()).filter(Boolean), key = b.type === 'choice' ? '' : answerKey(b);
  const body = b.type === 'title' ? html`<b class="cl-part-h" dir="auto">${b.title}</b>${b.subtitle ? html`<p dir="auto">${b.subtitle}</p>` : ''}`
    : b.type === 'slide' ? html`${b.heading ? html`<b class="cl-part-h" dir="auto">${b.heading}</b>` : ''}${pts.length ? html`<ul>${pts.map(l => html`<li dir="auto">${l}</li>`)}</ul>` : ''}${b.image ? html`<img class="cl-part-pic" src="${imgSrc(b.image)}" alt="">` : ''}${b.caption ? html`<p dir="auto">${b.caption}</p>` : ''}`
    : b.type === 'ayah' || b.type === 'memorise' ? html`<b class="cl-part-h" dir="auto">${b.reference || t('No reference given')}</b>${b.arabic || b.text ? html`<p class="cl-part-ar" dir="auto">${b.arabic || b.text}</p>` : ''}${b.translation ? html`<p dir="auto">${b.translation}</p>` : ''}${b.type === 'ayah' && !b.arabic && !b.translation ? html`<p class="cl-part-note">${t('Only where it is from. The teacher adds the words from a source.')}</p>` : ''}`
    : b.type === 'board' ? html`<b class="cl-part-h" dir="auto">${b.title}</b>${arr(b.cats).map(c => html`<p dir="auto"><b>${c.name}</b></p><ul>${arr(c.tiles).map(x => html`<li dir="auto">${x.points}: ${summary(x) || t('Not written yet')} ${answerKey(x) ? html`<span class="tick">(${answerKey(x)})</span>` : ''}</li>`)}</ul>`)}`
    : html`<b class="cl-part-h" dir="auto">${b.type === 'clues' ? b.question : summary(b)}</b>${b.image ? html`<img class="cl-part-pic" src="${imgSrc(b.image)}" alt="">` : ''}
      ${b.options ? html`<ul>${arr(b.options).map((o, j) => (String(o).trim() ? html`<li dir="auto" class="${b.type === 'choice' && j === (b.correct | 0) ? 'right' : ''}">${o}${b.type === 'choice' && j === (b.correct | 0) ? html` <span class="tick">${icon('check')} ${t('right answer')}</span>` : ''}</li>` : ''))}</ul>` : ''}
      ${b.type === 'clues' ? html`<ol>${arr(b.clues).filter(x => String(x).trim()).map(x => html`<li dir="auto">${x}</li>`)}</ol>` : ''}
      ${b.type === 'top' ? html`<ul>${topAnswers(b).map(a => html`<li dir="auto">${a.text}: ${a.points}</li>`)}</ul>` : key ? html`<p>${ans}<b>${key}</b>${ansAfter || ''}</p>` : ''}`;
  return html`<div class="cl-part" data-key="r${i}"><span class="cl-part-k">${icon(TYPES[b.type].icon)} ${i + 1}. ${typeLabel(b.type)}</span>${body}${b.notes ? html`<p class="cl-part-note" dir="auto">${t('What they want to say: {notes}', { notes: b.notes })}</p>` : ''}</div>`;
}

// The student's lesson as one of the teacher's normal lessons. Its pictures are copied, so the student can
// change or delete theirs later. by: the student's name, which goes only into the teacher's private notes.
export async function toLesson(d, by, now) {
  const blocks = JSON.parse(JSON.stringify(d.blocks)), kept = {};
  for (const id of picsOf(d)) { const rec = await db.get(picPath(id)); if (rec && rec.data) { const nid = 'i' + rid(); await putImage(nid, rec); kept[id] = nid; } }
  for (const b of blocks) if (b.image) { b.image = kept[b.image] || ''; if (!b.image && b.type === 'spot') b.spot = null; }
  const title = d.title.trim().slice(0, 80), said = by ? tl('Made by {name}. Before you use this lesson, check any Qur’an or hadith wording in it against a source you trust.', { name: by })
    : tl('Before you use this lesson, check any Qur’an or hadith wording in it against a source you trust.');
  if (!blocks.length || blocks[0].type !== 'title') blocks.unshift({ ...newBlock('title'), title });
  blocks[0].notes = [said, blocks[0].notes].filter(Boolean).join('\n');
  return { id: 'l' + rid(), title, theme: d.theme, rising: true, createdAt: now, updatedAt: now, blocks };
}
