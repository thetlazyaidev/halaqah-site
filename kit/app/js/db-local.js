// "This browser only" data store. Everything is kept in this browser (IndexedDB) and
// changes are shared between tabs on the same computer. It is used before the site is
// online and for Rehearsal. It has the same shape as the online store (a tree of paths),
// so every screen works the same way with either.

const rid = () => Math.random().toString(36).slice(2, 10);
const split = p => String(p).split('/').filter(Boolean);
const clone = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));

// The online store keeps data in a particular shape: nothing empty is stored (no empty
// list or object), and a list is kept by position. This store keeps data the same way,
// so that whatever works here works the same once the site is online.
const BAD_KEY = /[.$#[\]/]|^$/;
function pack(v) {
  if (v === null || v === undefined) return null;
  if (typeof v !== 'object') return typeof v === 'number' && !Number.isFinite(v) ? null : v;
  const out = {};
  for (const [k, x] of Object.entries(v)) {
    if (BAD_KEY.test(k)) throw new Error('This name cannot be stored: "' + k + '"');
    const p = pack(x);
    if (p !== null) out[k] = p;
  }
  return Object.keys(out).length ? out : null;
}
// Reading back: numbered entries come back as a list when most of the numbers are there.
function unpack(v) {
  if (v === null || typeof v !== 'object') return v;
  const keys = Object.keys(v), out = {};
  let max = -1, ints = keys.length > 0;
  for (const k of keys) {
    out[k] = unpack(v[k]);
    if (ints && /^(0|[1-9]\d*)$/.test(k)) max = Math.max(max, +k); else ints = false;
  }
  if (ints && max < 2 * keys.length) { const list = []; for (const k of keys) list[k] = out[k]; return list; }
  return out;
}

function getIn(o, segs) {
  for (const s of segs) { if (o == null || typeof o !== 'object') return null; o = o[s]; }
  return o === undefined ? null : o;
}

function setIn(o, segs, val) {
  if (!segs.length) return val;
  const top = o && typeof o === 'object' ? o : {};
  let cur = top;
  for (let i = 0; i < segs.length - 1; i++) {
    const s = segs[i];
    if (cur[s] == null || typeof cur[s] !== 'object') cur[s] = {};
    cur = cur[s];
  }
  const last = segs[segs.length - 1];
  if (val == null) delete cur[last]; else cur[last] = val;
  return top;
}

export async function createLocalDb() {
  const who = new URLSearchParams(location.search).get('as') || '';
  const idb = await new Promise((res, rej) => {
    const r = indexedDB.open('halaqah-live', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('docs');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  const chan = 'BroadcastChannel' in self ? new BroadcastChannel('halaqah-live') : null;
  const subs = new Set();

  let uid = localStorage.getItem('hl.uid.' + who);
  if (!uid) { uid = 'u' + rid(); localStorage.setItem('hl.uid.' + who, uid); }

  const tx = (mode, fn) => new Promise((res, rej) => {
    const t = idb.transaction('docs', mode);
    let result = null;
    t.oncomplete = () => res(result);
    t.onerror = t.onabort = () => rej(t.error);
    fn(t.objectStore('docs'), v => { result = v; });
  });

  function get(path) {
    const segs = split(path);
    if (segs.length === 1) {
      return tx('readonly', (st, done) => {
        const pre = segs[0] + '/', all = {};
        const req = st.openCursor(IDBKeyRange.bound(pre, pre + '￿'));
        req.onsuccess = () => {
          const c = req.result;
          if (c) { all[c.key.slice(pre.length)] = c.value; c.continue(); }
          else done(unpack(pack(all)));
        };
      });
    }
    return tx('readonly', (st, done) => {
      const r = st.get(segs[0] + '/' + segs[1]);
      r.onsuccess = () => done(unpack(pack(getIn(r.result === undefined ? null : r.result, segs.slice(2)))));
    });
  }

  function write(path, changes) {
    const segs = split(path);
    if (segs.length < 2) return Promise.reject(new Error('Path too short: ' + path));
    const key = segs[0] + '/' + segs[1];
    return tx('readwrite', st => {
      const r = st.get(key);
      r.onsuccess = () => {
        let doc = pack(r.result === undefined ? null : r.result);
        for (const [sub, val] of changes) doc = setIn(doc, sub, val);
        doc = pack(doc); // drops whatever a change left empty
        if (doc == null) st.delete(key); else st.put(doc, key);
      };
    }).then(() => {
      // Only what was written is reported: one update at sessions/CODE that changes two small parts must not wake every watcher of
      // that halaqah (the online store wakes only the watchers of what changed). Here each watcher is woken once; another tab
      // is told path by path.
      const done = changes.length ? changes.map(([sub]) => [key, ...sub].join('/')) : [segs.join('/')];
      notify(done); if (chan) for (const p of done) chan.postMessage(p);
    });
  }

  // A problem with the value (a name that cannot be stored) is reported the way the online store reports it.
  const attempt = fn => { try { return fn(); } catch (err) { return Promise.reject(err); } };
  const set = (path, value) => attempt(() => write(path, [[split(path).slice(2), pack(clone(value))]]));
  const remove = path => set(path, null);
  const update = (path, patch) => attempt(() => {
    const base = split(path).slice(2);
    return write(path, Object.entries(patch).map(([k, v]) => [[...base, ...split(k)], pack(clone(v))]));
  });
  const push = async (path, value) => {
    const key = Date.now().toString(36) + rid().slice(0, 4);
    await set(path + '/' + key, value);
    return key;
  };

  const related = (a, b) => a === b || a.startsWith(b + '/') || b.startsWith(a + '/');
  function notify(paths) {      // one path, or the list of paths one write changed
    const ps = (Array.isArray(paths) ? paths : [paths]).map(p => split(p).join('/'));
    for (const s of subs) if (ps.some(p => related(s.path, p))) refresh(s);
  }
  function refresh(s) {
    if (s.busy) { s.again = true; return; }
    s.busy = true;
    get(s.path).then(v => {
      s.busy = false;
      if (!subs.has(s)) return;
      s.cb(v);
      if (s.again) { s.again = false; refresh(s); }
    }, () => { s.busy = false; });
  }
  function on(path, cb) {
    const s = { path: split(path).join('/'), cb, busy: false, again: false };
    subs.add(s);
    refresh(s);
    return () => subs.delete(s);
  }
  if (chan) chan.onmessage = e => notify(e.data);

  // ---------- who is using this browser ----------
  // The plain address is the owner, with nothing to type, as it always was. An address with
  // ?as=NAME is a separate visitor who starts signed out and can make test accounts. Those are
  // kept in this browser only and are for trying things out: nothing protects them. Teachers and
  // profiles sit in the same places as online (leaders/ID, people/ID), so the People page works
  // the same way here. A test visitor can become a teacher, never the owner.
  const guest = !!who, visitor = uid;
  const tidy = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
  const mail =s => String(s || '').trim().toLowerCase();
  const scramble = s => { let h = 5381; for (const c of String(s)) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
  const accounts = () => { try { return JSON.parse(localStorage.getItem('hl.accounts')) || {}; } catch { return {}; } };
  // gone: this pretend account was deleted for good (deleted/ID), as online: never a teacher, never writes its name again.
  let leader = !guest, email = '', profile = null, stopRole = null, gone = false, busy = 0;
  // The owner's ticks for this pretend teacher (grants/ID) and whether they are in force (settings/roles), as online (roles.js).
  let grants = null, rolesOn = false;
  const heard = new Set();
  const tell = () => { for (const fn of [...heard]) { try { fn(); } catch (err) { console.error(err); } } };

  // Works out who this visitor is now.
  async function settle() {
    if (stopRole) { stopRole(); stopRole = null; }
    const acc = guest ? accounts()[localStorage.getItem('hl.in.' + who) || ''] : null;
    uid = acc ? acc.uid : visitor;
    email = acc ? acc.email : '';
    profile = null; gone = false; grants = null; rolesOn = false;
    if (!guest) {
      leader = true;
      if ((await get('leaders/' + uid)) !== true) await set('leaders/' + uid, true);
      profile = await get('people/' + uid);
      return;
    }
    gone = !!acc && (await get('deleted/' + uid)) === true;
    leader = !!acc && !gone && (await get('leaders/' + uid)) === true;
    if (!acc) return;
    profile = await get('people/' + uid);
    if (!profile && !gone) { profile = { name: tidy(email.split('@')[0]) || 'Friend', email, at: Date.now() }; await set('people/' + uid, profile); }
    // A role given or taken away in another tab shows at once.
    const mine = uid;
    // ... and so does a tick (only listened to while this account is a teacher).
    let offTicks = null, turn = 0;
    const ticks = async yes => {
      const t = ++turn;
      if (offTicks) { offTicks(); offTicks = null; }
      if (!yes) return;
      const g = await get('grants/' + mine), r = await get('settings/roles');
      if (uid !== mine || t !== turn) return;
      grants = g && typeof g === 'object' ? g : null; rolesOn = r === true;
      const a = on('grants/' + mine, v => { const n = v && typeof v === 'object' ? v : null; if (uid === mine && JSON.stringify(n) !== JSON.stringify(grants)) { grants = n; if (!busy) tell(); } });
      const b = on('settings/roles', v => { if (uid === mine && (v === true) !== rolesOn) { rolesOn = v === true; if (!busy) tell(); } });
      offTicks = () => { a(); b(); };
    };
    await ticks(leader);
    const offRole = on('leaders/' + uid, v => { if (uid === mine && (v === true && !gone) !== leader) { leader = v === true && !gone; ticks(leader).then(() => { if (!busy) tell(); }); } });
    // ... and this account being deleted by the owner in another tab: the page turns to the "removed" screen.
    const offGone = on('deleted/' + uid, v => { if (uid === mine && v === true && !gone) { gone = true; leader = false; ticks(false); if (!busy) tell(); } });
    stopRole = () => { offRole(); offGone(); ticks(false); };
  }
  await settle();
  // This store needs no connection. For trying out what a page says when the Wi-Fi drops: add &net=1 to
  // the address, and it listens to the browser's own "online" and "offline".
  const net = new URLSearchParams(location.search).has('net');
  if (net) for (const e of ['online', 'offline']) window.addEventListener(e, () => window.dispatchEvent(new Event('hl-connection')));
  // The account that signed in since this page was loaded. Online, Firebase lets an account delete its sign-in only shortly after
  // signing in; here a sign-in counts as "old" once the page is loaded afresh (dropSignIn below then answers 'later').
  let freshIn = '';
  const enter = async e => { freshIn = e; localStorage.setItem('hl.in.' + who, e); await settle(); tell(); return ''; };

  return {
    mode: 'local',
    uid: () => uid,
    now: () => Date.now(),
    connected: () => !net || navigator.onLine,
    get, set, update, push, remove, on,
    known: async () => true, rewire: () => {},      // (sure.js: this store knows its visitor, and has no line to lose)
    auth: {
      signedIn: () => !guest || !!email,
      leader: () => leader,              // a teacher (the owner counts as one)
      // May this teacher use this feature (roles.js)? As online: the owner always, a teacher when ticked or before the ticks are in force.
      can: k => leader && (!guest || rolesOn !== true || !!(grants && grants[k] === true)),
      owner: () => !guest,
      ownerId: () => localStorage.getItem('hl.uid.') || '', // the plain address's visitor ('' until it has opened once)
      claimed: () => true,
      email: () => email,
      name: () => (profile && profile.name) || '',
      async setName(name) {
        const n = String(name || '').replace(/\s+/g, ' ').trim();
        if (guest && !email) return 'Sign in first.';
        if (!n) return 'Type a name.';
        if (n.length > 24) return 'That name is too long: use 24 letters or fewer.';
        profile = { email, at: Date.now(), ...(profile || {}), name: n };
        await set('people/' + uid, profile);
        tell();
        return '';
      },
      // Each of these returns '' when it worked, or a sentence saying what went wrong.
      async signIn(address, password) {
        if (!guest) return '';
        const acc = accounts()[mail(address)];
        if (!acc || acc.key !== scramble(password)) return 'That email and password do not match.';
        return enter(acc.email);
      },
      async create(address, password, name) {
        if (!guest) return '';
        const e = mail(address), all = accounts();
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return 'That does not look like an email address.';
        if (all[e]) return 'That email already has an account here. Sign in instead.';
        if (String(password || '').length < 6) return 'Choose a longer password.';
        all[e] = { uid: 'a' + rid(), email: e, key: scramble(password) };
        localStorage.setItem('hl.accounts', JSON.stringify(all));
        await set('people/' + all[e].uid, { name: tidy(name) || tidy(e.split('@')[0]) || 'Friend', email: e, at: Date.now() });
        return enter(e);
      },
      google: async () => (guest ? 'Google sign-in only works once the site is online. Use an email and a password here.' : ''),
      reset: async () => '',
      async signOut() { if (guest) { localStorage.removeItem('hl.in.' + who); await settle(); tell(); } return ''; },
      async retry() { await settle(); tell(); return ''; },
      deleted: () => gone,
      hasPassword: () => guest && !!email,
      // "Delete my account", as online (db-firebase.js): the password once more, then cleanUp(uid) as this account, then
      // the pretend sign-in itself goes from this browser's list, so the whole way can be tried here. Never the owner's.
      async remove(password, cleanUp) {
        if (!guest) return 'The organizer’s account cannot be deleted.';
        if (!email) return 'Sign in first.';
        const acc = accounts()[email];
        if (!acc || acc.key !== scramble(password)) return 'That password does not match.';
        busy++;
        try {
          try { if (cleanUp) await cleanUp(acc.uid); }
          catch (err) { console.warn(err); await settle(); return 'Not everything could be removed. Check the internet connection and try again.'; }
          const all = accounts(); delete all[acc.email];
          localStorage.setItem('hl.accounts', JSON.stringify(all));
          localStorage.removeItem('hl.in.' + who);
          try { localStorage.removeItem('hl.garden.last'); localStorage.removeItem('hl.kind'); } catch { /* fine */ }
          await settle();
          return '';
        } finally { busy--; tell(); }
      },
      // The sign-in of an account already deleted for good goes by itself, as online (db-firebase.js): '' gone, 'no' not a deleted
      // account, 'later' not now. To try both: sign in as the deleted account (gone at once), or load its page afresh first ('later').
      async dropSignIn(cleanUp) {
        const acc = guest && email ? accounts()[email] : null, org = localStorage.getItem('hl.uid.') || '';
        if (!acc || !gone || acc.uid !== uid || !org || uid === org) return 'no';
        if (busy) return 'later';
        busy++;
        try {
          if ((await get('deleted/' + acc.uid)) !== true) return 'no';
          await cleanUp(acc.uid);
          if (uid !== acc.uid || freshIn !== acc.email) return 'later';
          const all = accounts(); delete all[acc.email];
          localStorage.setItem('hl.accounts', JSON.stringify(all));
          localStorage.removeItem('hl.in.' + who);
          localStorage.removeItem('hl.garden.last'); localStorage.removeItem('hl.kind');
          await settle();
          return '';
        } catch (err) { console.warn('dropSignIn', err); return 'later'; }
        finally { busy--; tell(); }
      },
      onChange(fn) { heard.add(fn); return () => heard.delete(fn); },
    },
  };
}
