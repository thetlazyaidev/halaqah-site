// What this device knows about the teacher who uses it, so that the Teacher dashboard stands there at once when the site is opened, and
// not after the sign-in, the database and every question about the account have been answered one after another.
//   localStorage hl.me   who: the account's id, its name, whether it is the organizer's, its ticks (db-firebase.js writes it after each look)
//   the store "halaqah"    what the dashboard showed last: the lessons, the themes made by hand, the languages (view-lead.js)
// It only decides what is SHOWN in the first second or two: the real sign-in is looked up behind it, every answer comes from the database,
// and the rules there (database.rules.json) let nobody read or write more than before. Only for a teacher. It is taken away when they sign
// out, when somebody else signs in, when they are no teacher any more, and when their account is deleted.
const ME = 'hl.me', KEPT = 'hl.kept';      // hl.kept: something is in the store (so that clearing it, cut short by a page that closes, is done the next time)
let was;      // (what was read or written last, as text)

// {u, o, n, g, r, p, off} or null
export function me() {
  try { was = localStorage.getItem(ME) || ''; const m = was ? JSON.parse(was) : null; return m && typeof m === 'object' && typeof m.u === 'string' && m.u ? m : null; } catch { return null; }
}
export function keepMe(m) {
  try { const text = JSON.stringify(m); if (text === was) return; localStorage.setItem(ME, text); localStorage.setItem('hl.kind', 'lead'); was = text; } catch { /* (no room, or not allowed) then it opens as it always did */ }
}
export function forgetMe() {
  was = ''; before = null;
  try { if (localStorage.getItem(ME) !== null) localStorage.removeItem(ME); if (localStorage.getItem(KEPT) === null) return; } catch { return; }
  put(null).then(ok => { if (ok && !me()) try { localStorage.removeItem(KEPT); } catch { /* fine */ } });
}

// ----- what the dashboard showed last -----
const open = () => new Promise((done, fail) => {
  const q = indexedDB.open('halaqah', 1);
  q.onupgradeneeded = () => q.result.createObjectStore('kept');
  q.onsuccess = () => done(q.result); q.onerror = q.onblocked = () => fail(q.error);
});
const put = v => open().then(d => new Promise(done => {
  const x = d.transaction('kept', 'readwrite'), s = x.objectStore('kept');
  if (v) s.put(v, 'dash'); else s.clear();
  x.oncomplete = () => { d.close(); done(true); }; x.onabort = x.onerror = () => { d.close(); done(false); };
})).catch(() => false);
const take = () => open().then(d => new Promise(done => {
  const q = d.transaction('kept').objectStore('kept').get('dash');
  q.onsuccess = () => { d.close(); done(q.result || null); }; q.onerror = () => { d.close(); done(null); };
})).catch(() => null);
let before = null;
// Asked for as early as possible (db-firebase.js), so that it is there when the dashboard is.
export const readKept = () => before || (before = Promise.race([take(), new Promise(r => setTimeout(r, 600, null))]));
// What this account's dashboard showed last, or null. Only for the opening: once it has been given it is not given again.
export const lastSeen = uid => { const p = before, m = me(); if (!p || !m || m.u !== uid) return Promise.resolve(null); return p.then(v => { before = null; return v && v.u === uid ? v : null; }); };
export const keepSeen = (uid, v) => { const m = me(); if (!m || m.u !== uid) return; try { localStorage.setItem(KEPT, '1'); } catch { return; } put({ ...v, u: uid }); };
