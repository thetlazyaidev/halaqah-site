// What each teacher may do (PLAN.md B3, the Roles tab on People). The owner ticks, per teacher, which of seven features that
// teacher has; database.rules.json enforces the ticks, and the pages show only what is ticked (db.auth.can(key)).
//   grants/UID/KEY = true    a tick (only true is ever stored; no tick, no entry). Written only by the owner; read by that
//                            account and by the owner.
//   settings/roles = true    "the ticks are in force". Until it is there, every teacher has every feature, so uploading the
//                            rules changes nothing for anyone. The owner's page sets it once (switchOn, below).
// The owner always has everything. Owner only, never a tick: Roles, making and removing teachers, deleting accounts, Google sign-in.
import { db } from './db.js';
import { tl } from './i18n-lead.js';

// [key, the label on the Roles tab, one line under it]. A function, so that the words are in this phone's language when the tab is
// drawn (tl: only a teacher sees them, so they are in the `lead` pack, i18n-lead.js).
export const KEYS = ['lessons', 'run', 'week', 'asks', 'did', 'people', 'settings'];
export const roles = () => [
  ['lessons', tl('Lessons'), tl('Make, change and rehearse their own lessons, themes and the flyer')],
  ['run', tl('Run a halaqah'), tl('Start a lesson live and use the remote')],
  ['week', tl('The week'), tl('Set goals, homework, the notice, the question of the day and the class mosaic')],
  ['asks', tl('Students’ questions'), tl('Read and answer what students ask, and see the lessons and gardens they send')],
  ['did', tl('Who did what'), tl('Finished homework, “Heard it”, attendance, roses and Results')],
  ['people', tl('People'), tl('Let students in and rename them; sees email addresses')],
  ['settings', tl('Settings'), tl('The switches, the gardens’ settings and the site’s name')],
];
export const ALL = Object.fromEntries(KEYS.map(k => [k, true]));
// What a teacher made from now on starts with.
export const FIRST = { lessons: true, run: true, week: true, did: true };
export const grantsOf = uid => 'grants/' + uid;
export const ROLES_ON = 'settings/roles';

// May this account do this? (A store without the question, as in the rules tests' stand-ins, answers yes: as before the ticks.)
export const can = k => !db.auth || typeof db.auth.can !== 'function' || db.auth.can(k);
export const canAny = (...ks) => ks.some(can);
// A teacher with no tick at all (the dashboard says so).
export const nothing = () => !KEYS.some(can);

// The owner's page puts the ticks in force once, without taking anything from anyone: every teacher there is today gets all
// seven, and only then is settings/roles written. Safe to run twice or on two devices; a failure shows nothing and is tried
// again the next time the page opens (no timer). Gives back true once the ticks are in force.
let once = null;
export function switchOn() {
  if (!db.auth || !db.auth.owner || !db.auth.owner()) return Promise.resolve(false);
  if (!once) {
    once = (async () => {
      if ((await db.get(ROLES_ON)) === true) return true;
      const lead = (await db.get('leaders')) || {}, me = db.uid(), owner = (db.auth.ownerId && db.auth.ownerId()) || me;
      for (const uid of Object.keys(lead)) if (lead[uid] === true && uid !== owner && uid !== me) await db.set(grantsOf(uid), ALL);
      await db.set(ROLES_ON, true);   // last
      return true;
    })();
    once.catch(err => { console.warn(err); once = null; });
  }
  return once.catch(() => false);
}

// The owner makes an account a teacher (People): its first ticks (FIRST) are written before it becomes a teacher, so that a press
// cut short never leaves it with nothing or with everything by accident. Removing one takes the teacher place first, then the ticks.
export async function makeTeacher(uid) {
  await switchOn();
  await db.set(grantsOf(uid), FIRST);
  await db.set('leaders/' + uid, true);
}
export async function removeTeacher(uid) {
  await db.remove('leaders/' + uid);
  await db.remove(grantsOf(uid));
}
// One tick given or taken away (the Roles tab, owner only).
export const setTick = (uid, k, on) => (on ? db.set(grantsOf(uid) + '/' + k, true) : db.remove(grantsOf(uid) + '/' + k));
