// The finished pictures of the garden (lawns, trees, the far ends, the country beyond the walls, the walls of the palace), kept on
// the phone, so that the garden is simply there when it is opened again and is not painted from nothing each time.
// They lie in the browser's own storage (IndexedDB). Only pictures: nothing about the student.
//
// MADE is the mark of the drawing files. tools/preload.ps1 writes it before an upload; when a drawing file has changed the mark is
// another one, and all pictures kept under the old mark are thrown away. So: always run preload.ps1 before an upload.
export const MADE = '0b490e1fec';
const NAME = 'halaqah-garden', STORE = 'pictures', MOST = 70e6, OLD = 21 * 864e5;
// On the computer the site is worked on nothing is kept, so that every change shows at once (there: ?kept=1 in the address).
export const keeping = () => { try { return typeof indexedDB !== 'undefined' && typeof OffscreenCanvas === 'function' && (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]kept=1/.test(location.search)); } catch (e) { return false; } };

let opened = null;
const asked = q => new Promise((yes, no) => { q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); });
function book() {
  return opened || (opened = new Promise((yes, no) => {
    const q = indexedDB.open(NAME, 1);
    q.onupgradeneeded = () => { q.result.createObjectStore(STORE, { keyPath: 'k' }).createIndex('at', 'at'); };
    q.onsuccess = () => yes(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked'));
  }));
}
export const keyOf = (job, res) => MADE + '|' + (+res || 0).toFixed(3) + '|' + JSON.stringify(job);

// Looks for a picture: { o: everything but the pictures, pics: { name: ImageBitmap } }, or null.
export async function find(key) {
  try {
    const db = await book(), got = await asked(db.transaction(STORE).objectStore(STORE).get(key)); if (!got) return null;
    const names = Object.keys(got.pics), maps = await Promise.all(names.map(n => createImageBitmap(got.pics[n]))), pics = {}; names.forEach((n, i) => { pics[n] = maps[i]; });
    if (Date.now() - got.at > 864e5) { got.at = Date.now(); db.transaction(STORE, 'readwrite').objectStore(STORE).put(got); }
    return { o: got.o, pics };
  } catch (e) { return null; }
}

// Is there anything kept for these drawings at all?
export async function some() { try { return !!(await asked((await book()).transaction(STORE).objectStore(STORE).getKey(IDBKeyRange.bound(MADE + '|', MADE + '|￿')))); } catch (e) { return false; } }

// Keeps a picture, when there is nothing else to do. pics: { name: OffscreenCanvas }, ours alone by now.
// (never more than about 40 MB of pictures wait for it; and after three seconds it begins even while the helper is still painting)
const line = []; let busy = false, rest = 0, first = 0, wait = 0;
const area = it => Object.values(it.pics).reduce((n, cv) => n + cv.width * cv.height, 0);
export function keep(key, o, pics) { const it = { key, o, pics }; it.px = area(it); wait += it.px; line.push(it); while (wait > 10e6 && line.length > 1) wait -= line.shift().px; if (!first) first = Date.now(); later(); }
export function later() { clearTimeout(rest); rest = setTimeout(next, first && Date.now() - first > 3000 ? 30 : 700); }      // (called again with every new job: first the garden, then this)
async function next() {
  if (busy || !line.length) return; busy = true; const it = line.shift(); wait -= it.px;
  try {
    const pics = {}; let size = 0;
    for (const n of Object.keys(it.pics)) { const cv = it.pics[n]; pics[n] = await cv.convertToBlob(n.endsWith('#png') ? { type: 'image/png' } : { type: 'image/webp', quality: 0.97 }); size += pics[n].size; cv.width = cv.height = 1; }
    const db = await book(), t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ k: it.key, at: Date.now(), size, o: it.o, pics });
    await new Promise((yes, no) => { t.oncomplete = yes; t.onerror = t.onabort = () => no(t.error); });
  } catch (e) { line.length = wait = 0; }                                        // (no room, or a private window: the garden is painted each time, as before)
  busy = false; if (line.length) { clearTimeout(rest); rest = setTimeout(next, 60); } else first = 0;
}
// Throws away what was made by older drawing files, what has not been seen for three weeks, and the oldest when it is too much.
export async function tidy() {
  try {
    const db = await book(), t = db.transaction(STORE, 'readwrite'), s = t.objectStore(STORE), now = Date.now(); let sum = 0;
    s.index('at').openCursor(null, 'prev').onsuccess = e => { const c = e.target.result; if (!c) return; const v = c.value; sum += v.size || 0; if (!String(v.k).startsWith(MADE + '|') || now - v.at > OLD || sum > MOST) c.delete(); c.continue(); };
  } catch (e) { /* another time */ }
}