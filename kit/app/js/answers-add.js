// More answers that count, added to a lesson that already exists, never taking one away or moving one (PLAN.md C3, C5 step 1):
// (Earlier also "Add the other languages" on the dashboard.) Used by "Also accept this from now on" on the remote (view-remote.js).
// Imported only when one of them is pressed. Nothing here sends anything anywhere: the words come from the teacher's own paste or
// tap, and the lesson is saved where it lives (lessons.js), as the lesson builder saves it.
import { arr } from './ui.js';
import { db } from './db.js';
import { normText, ACCEPT_MAX } from './blocks.js';
import { BODY_MAX } from './classroom.js';

export const ANSWER_LEN = 60, ALTS_LEN = 120;      // as "Paste a lesson" and the lesson builder allow (quick.js, view-editor.js)

const text = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const keyOf = v => normText(v).replace(/ /g, '');      // the same answer for matchAny (blocks.js): capitals, accents, "the", spaces
const altsOf = a => String(a.alts || '').split(/[,\u060C]/).map(text).filter(Boolean);

// Every place in a lesson where teams type an answer, in the lesson's order: FILL IN and CLUE BY CLUE, the FILL IN questions of a
// Question Board, and each line of TOP ANSWERS. { b: the block, a: the TOP ANSWERS line (or null), list: what it accepts now }
export function typedOf(lesson) {
  const out = [];
  const one = b => {
    if (!b || typeof b !== 'object') return;
    if (b.type === 'blank' || b.type === 'clues') { const list = arr(b.answers).map(text).filter(Boolean); if (list.length) out.push({ b, a: null, list }); }
    else if (b.type === 'top') { for (const a of arr(b.answers)) if (a && typeof a === 'object' && text(a.text)) out.push({ b, a, list: [text(a.text), ...altsOf(a)] }); }
    else if (b.type === 'board') { for (const c of arr(b.cats)) for (const t of arr(c && c.tiles)) one(t); }
  };
  for (const b of arr(lesson && lesson.blocks)) one(b);
  return out;
}

// Adds words to one place, after what is there: none that counts the same as an answer it has already, none too long, and none
// past the most it may hold (ACCEPT_MAX answers; on a TOP ANSWERS line, ALTS_LEN letters of "also accept").
export function addWords(it, words) {
  const seen = new Set(it.list.map(keyOf).filter(Boolean));
  let added = 0, full = 0;
  for (const w0 of words) {
    const w = text(w0), k = keyOf(w);
    if (!w || !k || w.length > ANSWER_LEN || seen.has(k)) continue;
    if (it.a) {
      if (/[,\u060C]/.test(w)) continue;      // the commas there part one answer from the next
      const next = it.a.alts && text(it.a.alts) ? text(it.a.alts) + ', ' + w : w;
      if (next.length > ALTS_LEN) { full++; continue; }
      it.a.alts = next;
    } else {
      if (it.list.length >= ACCEPT_MAX) { full++; continue; }
      it.b.answers = arr(it.b.answers).concat(w);
    }
    seen.add(k); it.list.push(w); added++;
  }
  return { added, full };
}

// The lesson as it is saved: too long to keep safely (the size lesson-files.js tooLong allows for a copy)?
const tooBig = l => { const { heldAt, ...rest } = l; return JSON.stringify(rest).length > BODY_MAX; };

// Reads the lesson again, lets change() add to a copy of it, and saves the copy where it lives, with a new updatedAt so that a lesson
// builder open elsewhere takes it in (view-editor.js). change gives back what to report; with nothing added, nothing is saved.
// Gives back { ...what change gave, saved } or { gone } or { long }.
export async function addToLesson(at, change) {
  const now = await db.get(at);
  if (!now || typeof now !== 'object') return { gone: true };
  const copy = JSON.parse(JSON.stringify(now)), r = change(copy) || {};
  if (!r.added) return { ...r, saved: false };
  if (tooBig(copy)) return { ...r, long: true, saved: false };
  copy.updatedAt = db.now();
  await db.set(at, copy);
  return { ...r, saved: true };
}

// "Also accept this from now on": one team's typed answer becomes one more answer that counts, on the FILL IN or CLUE BY CLUE with that
// id (a Question Board's question too). Gives back 'added', 'had' (it counts already), 'full', 'long' or 'gone'.
export async function acceptOne(at, blockId, words) {
  const r = await addToLesson(at, l => { const it = typedOf(l).find(x => !x.a && x.b.id === blockId); return it ? { found: true, ...addWords(it, [words]) } : { found: false }; });
  if (r.gone || r.found === false) return 'gone';
  if (r.long) return 'long';
  return r.saved ? 'added' : r.full ? 'full' : 'had';
}
