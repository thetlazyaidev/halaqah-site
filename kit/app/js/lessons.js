// Where the teachers' lessons are kept (PLAN.md B2, built). Each lesson lives at lessons/UID/LID, UID being
// the teacher who made it, and a teacher reads and writes only their own folder (database.rules.json "lessons"; the
// owner may read all of `lessons` and delete, never write, another teacher's whole folder). Every page builds these
// paths here, never by hand. A student's own lesson (classroom/lessons/UID/LID, classroom.js) is something else.
// Kept tiny on purpose: the remote and history.js import it.
import { db } from './db.js';
import { rid } from './ui.js';

export const LESSONS = 'lessons';                                        // everybody's: the owner alone may read it whole
export const lessonsOf = (uid = db.uid()) => LESSONS + '/' + uid;          // one teacher's lessons
export const lessonAt = (id, uid = db.uid()) => lessonsOf(uid) + '/' + id;   // one lesson of that teacher
// A lesson's words in other languages (PLAN.md C4, lesson-words.js): words/UID/LID/LANG/KEY = the line in that language. Beside the
// lesson, never in it, and the same people as the lesson (database.rules.json "words").
export const wordsOf = (uid = db.uid()) => 'words/' + uid;
export const wordsAt = (id, uid = db.uid()) => wordsOf(uid) + '/' + id;
export const wordsInAt = (id, c, uid = db.uid()) => wordsAt(id, uid) + '/' + c;      // one language of them
// The stamp "every line has language c" on the lesson (lesson-say.js sumOf): lessons/UID/LID/said/LANG.
export const saidAt = (id, c, uid = db.uid()) => lessonAt(id, uid) + '/said/' + c;

// Working on a lesson together (PLAN.md B2, built). The lesson itself stays where it is, in its maker's folder.
//   with/FROM/LID/TO = true     FROM (the maker) lets TO change lesson LID: what the rules trust, and the maker's own list
//   shared/TO/FROM/LID = true   only an index, so that TO finds it (nobody may list another teacher's lessons); written after
//                               `with`, removed after it
export const withOf = (uid = db.uid()) => 'with/' + uid;
export const withAt = (id, to, from = db.uid()) => withOf(from) + '/' + id + (to ? '/' + to : '');
// live/MAKER/LID/CODE = when it began: this lesson is being run now. An index only, written by the remote (host.js setLive) and read by the
// teachers who work on that lesson together (view-lead.js); it gives nobody anything, the rules look at `with` themselves.
export const liveOf = (uid = db.uid()) => 'live/' + uid;
export const liveAt = (id, code, from = db.uid()) => liveOf(from) + '/' + id + (code ? '/' + code : '');
export const sharedOf = (uid = db.uid()) => 'shared/' + uid;
export const sharedAt = (from, id, to = db.uid()) => sharedOf(to) + '/' + from + '/' + id;

// ---------- the lessons from earlier ----------
// They were kept at lessons/LID, readable by every teacher. The teacher decided they are all the owner's (PLAN.md,
// decision 5). A teacher's folder holds only records; an old lesson always has plain values (id, title) right under it.
export const oldShape = v => !!v && typeof v === 'object' && Object.keys(v).some(k => typeof v[k] !== 'object');
const oldAt = key => LESSONS + '/' + key;
// The old lessons in a reading of the whole of `lessons` (only the owner may read it). One with no id is junk that the
// dashboard never showed: it stays where it is.
export const oldIn = all => Object.keys(all || {}).filter(k => oldShape(all[k]) && typeof all[k].id === 'string' && all[k].id !== '');

// Brings the old lessons into the owner's own folder, one at a time, the same key and the same record. Run by the owner's
// Teacher dashboard (view-lead.js) after the upload. Safe to run twice, on two devices at once, or to resume after it
// stopped half-way: each old lesson is read again first (gone: another device moved it, and a stale copy is never written
// back), copied only if the new place does not hold it yet, and removed from the old place only after that.
// If the new place holds an OLDER record under that key (a backup restored there first), both are kept: the old one gets
// a fresh id. Set and remove are two steps in both stores (the local one cannot update all of `lessons` at once).
// Gives back how many could not be brought over (offline, refused); the next opening tries again.
let moving = null;
export function moveOld(all) {
  const uid = db.uid();
  if (moving) return moving;
  if (!oldIn(all).length) return Promise.resolve(0);
  moving = (async () => {
    let failed = 0;
    for (const key of oldIn(all)) {
      if (key === uid) continue;
      try { await bring(key, uid); } catch (err) { console.warn(err); failed++; }
    }
    return failed;
  })();
  const done = () => { moving = null; };
  moving.then(done, done);
  return moving;
}
async function bring(key, uid) {
  const rec = await db.get(oldAt(key));
  if (!oldShape(rec) || typeof rec.id !== 'string' || !rec.id) return;      // gone already, or junk
  const at = lessonAt(key, uid), now = await db.get(at);
  if (!now) await db.set(at, rec);
  else if (!((+now.updatedAt || 0) >= (+rec.updatedAt || 0))) { const id = 'l' + rid(); await db.set(lessonAt(id, uid), { ...rec, id }); }
  await db.remove(oldAt(key));
}
