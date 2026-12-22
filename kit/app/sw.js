// Keeps the site's own files on the phone, so that this site opens at once and not after a hundred small questions to the server.
//
// How a new upload reaches a phone: the files that are kept are shown first. A little later (js/main.js asks for it) the whole
// site is gathered again, quietly, beside the old one. If anything in it has changed, the new set takes over as a whole the next
// time the app is opened. So old and new files are never mixed, and a new upload shows from the second opening on.
// Nothing needs to be listed here: the files are found by following the links from the first page.
// The upload (tools/preload.ps1) writes version.txt, a mark of all the files: after an opening only that small file is asked for, and the
// site is gathered again only when the mark has changed, or when the last whole look is more than a day old (an upload made another way).
//
// What students write and read (the database, signing in) never passes through here.
//
// To take this away for good: upload a sw.js with only this line in it:
//   self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.map(n => caches.delete(n)))).then(() => self.registration.unregister())));
const BOOK = 'halaqah-book', FAR = 'halaqah-far', PAINT = 'halaqah-painting', HOME = new URL('./', self.location).href;
// the book says which set is in use and which one waits: { use: 'halaqah-set-…', next: '' }
let book = null;
const readBook = async () => book || (book = await (await caches.open(BOOK)).match(HOME + 'book').then(r => (r ? r.json() : {}), () => ({})));
const writeBook = async b => { book = b; await (await caches.open(BOOK)).put(HOME + 'book', new Response(JSON.stringify(b))); };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

const bare = url => { const u = new URL(url); return u.origin + (u.pathname.replace(/\/index\.html$/, '/')); };
const isFar = u => (u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/')) || u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';

self.addEventListener('fetch', e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== 'GET' || q.headers.has('range')) return;
  if (isFar(u)) { e.respondWith(far(q)); return; }                       // files of others whose address names their version
  if (u.origin !== self.location.origin || u.pathname.startsWith('/__/') || u.pathname.startsWith('/lab/') || u.pathname === '/sw.js') return;
  if (u.pathname.startsWith('/img/class/') && u.search) { e.respondWith(painting(q, u.search)); return; }
  e.respondWith(own(q));
});
// The painting of the class garden: fetched when it is looked at, then kept. Its address ends in a mark (?a); pictures with another mark are old.
async function painting(q, mark) {
  const c = await caches.open(PAINT), hit = await c.match(q.url); if (hit) return hit;
  const r = await fetch(q); if (r.ok) { c.put(q.url, r.clone()).catch(() => {}); c.keys().then(l => l.forEach(k => { if (new URL(k.url).search !== mark) c.delete(k); })).catch(() => {}); } return r;
}
async function far(q) {
  const c = await caches.open(FAR), hit = await c.match(q.url); if (hit) return hit;
  const r = await fetch(q); if (r.ok || r.type === 'opaque') c.put(q.url, r.clone()).catch(() => {}); return r;
}
async function own(q) {
  try {
    let b = await readBook();
    if (q.mode === 'navigate' && b.next) {                               // the app is being opened: the newer set takes over
      const old = b.use; b = Object.assign({}, b, { use: b.next, next: '', old }); await writeBook(b);
    }
    if (b.use) { const hit = await (await caches.open(b.use)).match(bare(q.url)); if (hit) return hit; }
  } catch (err) { /* then from the server */ }
  return fetch(q);
}

// ----- gathering the site -----
self.addEventListener('message', e => { if (e.data === 'look') e.waitUntil(look()); });
let looking = null;
const look = () => looking || (looking = gather().catch(() => {}).then(() => { looking = null; }));
const LINKS = { html: /(?:href|src)="([^":?#]+\.(?:css|js|png|svg|webmanifest))"|'((?:js|css)\/[\w./-]+|config\.js)'/g, js: /['"`](\.{1,2}\/[\w./-]+\.(?:js|css))['"`]/g, css: /url\(\s*['"]?([^'":)]+\.(?:png|svg|woff2?|css))['"]?\s*\)/g };
const DAY = 24 * 3600 * 1000;
async function gather() {
  let mark = '';
  try { const v = await fetch(HOME + 'version.txt', { cache: 'no-cache', credentials: 'same-origin' }); if (v.ok) mark = (await v.text()).trim().slice(0, 64); } catch (err) { /* then the whole look */ }
  const was = await readBook();
  if (mark && was.mark === mark && Date.now() - (+was.at || 0) < DAY && was.use && await caches.has(was.use) && (!was.next || await caches.has(was.next))) return;      // nothing new was uploaded
  const b = await readBook(), name = 'halaqah-set-' + Date.now(), got = new Map(), seen = new Set([HOME]);
  let line = [HOME];
  while (line.length) {
    const next = [], part = line.splice(0, 8);
    await Promise.all(part.map(async url => {
      const r = await fetch(url, { cache: 'no-cache', credentials: 'same-origin' });
      if (r.status === 404) return;                                      // (only named in a comment)
      if (!r.ok) throw new Error('not whole');                           // then the set that is there stays
      const type = url.endsWith('.js') ? 'js' : url.endsWith('.css') ? 'css' : /\.(png|svg|webmanifest)$/.test(url) ? '' : 'html';
      if (type) { const text = await r.clone().text(); for (const m of text.matchAll(LINKS[type])) { const to = bare(new URL(m[1] || m[2], url).href); if (to.startsWith(HOME) && !seen.has(to)) { seen.add(to); next.push(to); } } }
      got.set(url, r);
    }));
    line.push(...next);
  }
  if (got.size < 40) return;                                             // not the whole site (a sign-in page of a guest network, for example)
  const now = b.next || b.use; let same = false;
  if (now) {
    const c = await caches.open(now); same = (await c.keys()).length === got.size;
    for (const [url, r] of got) { if (!same) break; const was = await c.match(url); same = !!was && equal(await was.arrayBuffer(), await r.clone().arrayBuffer()); }
  }
  if (!same) {
    const c = await caches.open(name); for (const [url, r] of got) await c.put(url, r);
    await writeBook(b.use ? { use: b.use, next: name, old: b.old } : { use: name, next: '' });
  }
  await writeBook(Object.assign({}, await readBook(), { mark, at: Date.now() }));      // (the mark of what was looked at, and when)
  const keep = await readBook(); for (const k of await caches.keys()) if (k.startsWith('halaqah-set-') && ![keep.use, keep.next].includes(k)) await caches.delete(k);
}
const equal = (a, b) => { if (a.byteLength !== b.byteLength) return false; const x = new Uint8Array(a), y = new Uint8Array(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };