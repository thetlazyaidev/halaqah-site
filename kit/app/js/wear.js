// The theme a teacher chose for their OWN pages: the dashboard, Students' work, People, Results, Settings, Customize,
// Print, a lesson's words and Help. Andalus for whoever never chose, for everyone who is not a teacher, and when the chosen theme is
// gone. The lesson builder, rehearsal, the remote and the big screen go on wearing the lesson's theme, and the start page, the
// sign-in page and the student's page their own look.
// It is kept at state/UID/theme (a ready theme's key, or "my:KEY"), which only that teacher reads and writes, so that it follows them to
// another device; and on this device under `hl.wear` with the account it belongs to, so that the next opening wears it from the
// first drawing. A theme made by hand is kept there with its colours. The account's answer is asked for once in a visit; a choice that
// could not be saved yet (no connection) is marked `todo` and sent then instead.
//   wearMine()     a teacher page's enter() calls it, in place of applyTheme(...)
//   mine()         the key that is chosen now
//   wear(key)      chooses one: the page wears it at once
//   soonMine()     when a teacher page is the first page: fetches that theme's drawings while the sign-in is looked up
import { db } from './db.js';
import { THEMES, applyTheme, registerTheme, unregisterTheme, themeData, isMine, drawingsOf } from './themes.js';

const KEEP = 'hl.wear', FIRST = 'andalus';
const read = () => { try { const o = JSON.parse(localStorage.getItem(KEEP) || 'null'); return o && typeof o === 'object' && typeof o.id === 'string' ? o : null; } catch { return null; } };
const ready = id => Object.prototype.hasOwnProperty.call(THEMES, id);
const here = id => ready(id) || (isMine(id) && !!themeData(id));
let who = '', id = FIRST, asked = '', picks = 0;

function keep(todo) {
  try {
    if (id === FIRST && !todo) localStorage.removeItem(KEEP);
    else localStorage.setItem(KEEP, JSON.stringify({ u: who, id, ...(isMine(id) && themeData(id) ? { d: themeData(id) } : {}), ...(todo ? { todo: 1 } : {}) }));
  } catch { /* (no room, or not allowed) it comes from the account next time */ }
}
// Is this one of the pages that wear it? (the answer from the account may come when another page is open)
const ours = () => /^#\/(lead(\/(?!edit\/|run\/|rehearse\/)|$)|guide|check\/)/.test(location.hash);
const put = () => applyTheme(here(id) ? id : FIRST);

export const mine = () => (here(id) ? id : FIRST);

export function wearMine() {
  if (!db.auth || !db.auth.leader()) { applyTheme(FIRST); return; }
  const uid = db.uid();
  if (who !== uid) {
    const o = read();
    who = uid; id = FIRST; asked = '';
    if (o && o.u === uid) { if (o.d && isMine(o.id) && !themeData(o.id)) registerTheme(o.id, o.d); id = o.id; }
  }
  put();
  if (asked !== uid) { asked = uid; ask(uid, picks); }
}

async function ask(uid, n) {
  const still = () => who === uid && picks === n, o = read();
  try {
    let v = id;
    if (o && o.u === uid && o.todo) await send(uid, id);
    else { v = await db.get(`state/${uid}/theme`); if (typeof v !== 'string' || !(ready(v) || isMine(v))) v = FIRST; }
    // one made by hand: its colours as they are now, or it was deleted
    const d = isMine(v) ? await db.get('themes/' + v.slice(3)) : null;
    if (!still()) return;
    if (d && typeof d === 'object') registerTheme(v, d);
    else if (isMine(v)) { unregisterTheme(v); v = FIRST; db.remove(`state/${uid}/theme`).catch(err => console.warn(err)); }
    id = v; keep(false);
    if (ours()) put();
  } catch (err) { console.warn('wear', err); }      // (no connection: what this device keeps stays)
}
const send = (uid, k) => (k === FIRST ? db.remove(`state/${uid}/theme`) : db.set(`state/${uid}/theme`, k));

export function wear(k) {
  if (!db.auth.leader() || !here(k)) return;
  const uid = who = db.uid(), n = ++picks;
  id = k; keep(true); put();
  send(uid, k).then(() => { if (who === uid && picks === n) keep(false); }, err => console.warn('wear', err));
}

export function soonMine() { const o = read(); if (o && ready(o.id)) drawingsOf(o.id); }
