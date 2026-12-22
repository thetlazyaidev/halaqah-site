// One step at a time, also when two remotes are open on one halaqah (one teacher with a phone and a laptop, or two teachers).
//
// Every press on a remote is "from what I see now, go on to this": it reads where the halaqah stands and writes where it stands next.
// Two presses in the same moment would both start from the same place, and the second one would undo, double or overtake the first. So
// whatever moves the halaqah on goes out in ONE write, and that write counts the step:
//   sessions/CODE/pub/rev = { n: the step's number, t: a mark of this very write }
// The database takes a write only when its n follows the one that is there (database.rules.json, pub/rev/n). The first press counts; the
// second is refused as a whole. Then:
//   - the halaqah has moved on (standing() differs): the press was meant for what is gone, so it does nothing (late). The remote of that
//     teacher shows the new state already;
//   - it stands where it stood, and only something beside it was written (a bonus, a late answer marked): worked out again, sent again.
//   - `always` is for what must be done whatever the other remote did (a bonus, a mark by hand): worked out again until it is in.
// The same holds for a press that waited for a lost connection: it never lands on a question that came meanwhile.
// The practice store (db-local.js) checks no rules: there only the number goes up.
import { db } from './db.js';
import { arr } from './ui.js';

const S = code => `sessions/${code}`;

// A lesson in other languages (lesson-say.js): given what pub is about to show, it writes the words first (host.js beforePub).
let before = null;
export const beforePub = f => { before = f; };
export async function say(code, patch) { if (before) { try { await before(code, patch); } catch (err) { console.warn('say', err); } } }

export const late = () => Object.assign(new Error('the other remote was first'), { late: true });
const refused = e => /permission/i.test(String((e && `${e.code || ''} ${e.message || ''}`) || ''));

// Where the halaqah stands: what a press is meant for. (Not in it: scores, names, who has answered, what is shown beside the lesson.)
export function standing(p) {
  p = p || {};
  const bz = p.bz || {}, rows = arr(p.reveal && p.reveal.rows);
  return JSON.stringify([p.idx == null ? -1 : p.idx, p.tile || 0, p.step || 0, !!p.ended, (p.block && p.block.id) || 0, p.turn || 0, p.opensAt || 0, (p.clue && p.clue.k) || 0,
    p.turns || 0, bz.i || 0, bz.st || 0, bz.open || 0, bz.who || 0, bz.ans ? 1 : 0, rows.filter(r => r && r.text != null).length]);
}

// change(code, make): make(p) is given pub as it is and gives what the step writes: { pub: { … }, 'priv/run/ID': …, … } (paths below
// sessions/CODE, null takes away; say: pub's new words as pub holds them, when `pub` gives only paths into them), or nothing when there
// is nothing to do. It may be asked more than once, so it only works things out.
export async function change(code, make, always) {
  const at = `${S(code)}/pub`;
  let first = null;
  for (let i = 0; i < 9; i++) {
    const p = (await db.get(at)) || {}, now = standing(p);
    if (first === null) first = now;
    if (!always && now !== first) throw late();
    const o = await make(p);
    if (!o) return false;
    const n = (p.rev && +p.rev.n) || 0, t = Math.random().toString(36).slice(2, 9), out = { 'pub/rev': { n: n + 1, t } };
    for (const k of Object.keys(o)) if (k !== 'pub' && k !== 'say') out[k] = o[k];
    for (const k of Object.keys(o.pub || {})) out['pub/' + k] = o.pub[k];
    if (before) await say(code, o.say || o.pub || {});
    try { await db.update(S(code), out); return true; }
    catch (err) {
      if (!refused(err)) throw err;
      const r = await db.get(at + '/rev').catch(() => null);
      if (r && r.t === t) return true;                  // it was in; only its receipt had been lost with the line
      if (((r && +r.n) || 0) === n) throw err;          // nobody was before it: it is really not allowed
    }
  }
  throw late();
}
