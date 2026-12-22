// The online data store: Google Firebase (Realtime Database + sign-in). It is used once
// config.js holds your project's settings. It has the same shape as the "this browser
// only" store in db-local.js, so every screen works the same way with either.
//
// Who is who:
//   Team phones and the big screen sign in without an account (an anonymous visitor id).
//   Everyone else signs in with an email and password (or with Google, if the owner has
//   switched that on). The first account to sign in on a new site becomes its leader and
//   its owner. The owner can make other accounts teachers ("leaders" in the database), who
//   share the results and students; each has their own lessons. Every other account is a student, or waiting
//   to be let into the class. database.rules.json enforces all of this on the server.

import { me, keepMe, forgetMe, readKept } from './known.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.4.0/';

// Firebase refuses "undefined"; it means "nothing here", which is null.
const clean = v => (v === undefined ? null : JSON.parse(JSON.stringify(v, (k, x) => (x === undefined ? null : x))));

export async function createFirebaseDb(config) {
  if (!config.databaseURL) throw Object.assign(new Error('config.js has no databaseURL'), { code: 'hl/no-database-url' });
  const [{ initializeApp }, A, D] = await Promise.all([
    import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js'), import(SDK + 'firebase-database.js'),
  ]);
  // ?as=NAME in the address gives a tab its own visitor identity, so one browser can be
  // the leader in one tab and a team phone in another (handy for trying things out).
  const as = (new URLSearchParams(location.search).get('as') || '').replace(/[^\w-]/g, '');
  const app = as ? initializeApp(config, 'as-' + as) : initializeApp(config);
  // The library would load Google's sign-in window (a script and a frame from another address) at EVERY opening on a phone, and only then
  // say who is signed in, although hardly anybody signs in that way. It is loaded where it may be needed instead (auth.warm, below).
  const Window = A.browserPopupRedirectResolver, early = !!new Window()._shouldInitProactively;
  const auth = A.initializeAuth(app, { persistence: [A.indexedDBLocalPersistence, A.browserLocalPersistence, A.browserSessionPersistence],
    popupRedirectResolver: class extends Window { get _shouldInitProactively() { return false; } } });
  const warm = () => { const w = early && auth._popupRedirectResolver; return Promise.race([w && w._initialize ? w._initialize(auth).catch(err => console.warn('Google', err && err.code)) : null, new Promise(r => setTimeout(r, 3000))]); };
  const rtdb = D.getDatabase(app);
  const ref = path => { const p = String(path || '').split('/').filter(Boolean).join('/'); return p ? D.ref(rtdb, p) : D.ref(rtdb); };

  // A teacher this device knows (known.js): the pages open at once as theirs, `kept` stands in for the sign-in until it has been looked
  // up, and whatever is asked or saved meanwhile waits for it (hold, at the end). Everybody else waits here, as before.
  let kept = as ? null : me();
  // First of all: is the sign-in that lies on this device still theirs? (A few milliseconds, nothing is asked of the network.) On a shared
  // device it may be a student's by now, or gone: then nothing of the teacher is shown, not even for a moment. What cannot be read is a no.
  if (kept) {
    const key = `firebase:authUser:${config.apiKey}:${app.name}`;
    let u = null;
    try { for (const K of [A.indexedDBLocalPersistence, A.browserLocalPersistence, A.browserSessionPersistence]) if ((u = await new K()._get(key))) break; } catch (err) { console.warn(err); u = null; }
    if (!u || u.uid !== kept.u) { forgetMe(); kept = null; }
  }
  if (kept) readKept();
  const signedUp = (async () => {
    await auth.authStateReady();
    if (kept) {
      const u = auth.currentUser;
      // Not that account any more (signed out in another place, deleted): nothing of it stays, and the site opens again as for anybody.
      if (!u || u.isAnonymous || u.uid !== kept.u) { forgetMe(); location.reload(); await new Promise(() => {}); }
      kept = null;
    }
    if (!auth.currentUser) await A.signInAnonymously(auth);
  })();
  if (!kept) await signedUp;
  // What the library says of its own line. (The line is made by the first of these. Never before a known teacher is confirmed: the page may
  // open again at that moment, and a line cut off while it is being made has the library begin with a slower way the next time.)
  const info = (path, cb) => (kept ? signedUp.then(() => D.onValue(ref(path), cb)) : D.onValue(ref(path), cb));
  const myId = () => (kept ? kept.u : auth.currentUser.uid);

  // The server's clock, so that every phone counts down to the same moment.
  let offset = (kept && +kept.off) || 0;
  info('.info/serverTimeOffset', s => { if (s.val() !== null) offset = +s.val() || 0; });

  let up = false;      // the browser believes in the line just now
  // A line that has gone silent without anyone being told (a phone that moved from Wi-Fi to mobile data, or slept): the browser may
  // believe in it for minutes, and all that while an answer is not sent and nothing new is heard. So: something small that was asked
  // or saved and is not answered within a few seconds gets a fresh line (all that still waits goes on over it). One timer, there only
  // while something waits for its answer; the next fresh line waits longer each time, so that a slow line is not cut again and again;
  // while something big is on its way (a picture, a whole lesson) the line is left alone, for 45 seconds at the most.
  const PATIENCE = 4500, BIG = 20000, small = new Set(), big = new Set();
  let armed = 0, heardAt = Date.now(), fresh = 0, pause = 15000, asking = false;
  const rewire = () => { fresh = Date.now(); D.goOffline(rtdb); D.goOnline(rtdb); };
  function arm() {
    if (armed || !up || !small.size) return;
    const due = () => Math.max(Math.min(...small) + PATIENCE, heardAt + PATIENCE, fresh ? fresh + pause : 0, big.size ? Math.min(Date.now() + 3000, Math.max(...big) + 45000) : 0);
    armed = setTimeout(() => {
      armed = 0;
      if (!up || !small.size) return;
      if (due() > Date.now()) { arm(); return; }
      if (fresh) pause = Math.min(pause * 2, 120000);
      console.warn('a fresh line'); rewire();
    }, Math.max(100, due() - Date.now()));
  }
  const watch = (p, size) => {
    const all = size > BIG ? big : small; let since = Date.now();
    while (all.has(since)) since += 0.01;
    all.add(since);
    const done = () => {
      all.delete(since);
      heardAt = Date.now(); if (heardAt - since < 2500) { fresh = 0; pause = 15000; }
      if (!small.size) { clearTimeout(armed); armed = 0; }
    };
    p.then(done, done); arm();
    return p;
  };
  // Somebody touches the page or looks at it again, and nothing was heard for a while: one small question, to find out whether the
  // line still answers (if not, see above). Never by itself: a page that nobody touches asks nothing.
  const look = quiet => {
    if (asking || !up || document.hidden || Date.now() - heardAt < quiet) return;
    asking = true; const over = () => { asking = false; };
    watch(D.get(ref('sessions/0/meta')), 0).then(over, over);
  };
  for (const e of ['pointerdown', 'keydown']) document.addEventListener(e, () => look(10000), { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => look(5000));
  window.addEventListener('online', () => look(0));
  // What may be big when it is fetched: everything but a halaqah's own small records and the switches.
  const sizeAt = path => (/^(sessions\/[^/]+\/(?!pic|say)|settings|commons|classroom|people|grants|owner|state)/.test(path) ? 0 : Infinity);
  const sizeOf = v => (typeof v === 'string' ? v.length : v && typeof v === 'object' ? JSON.stringify(v).length : 0);

  // "Reconnecting" is only worth showing if the connection stays down for a few seconds.
  let connected = true, downTimer = null;
  const announce = () => window.dispatchEvent(new Event('hl-connection'));
  info('.info/connected', s => {
    clearTimeout(downTimer);
    up = !!s.val(); if (up) arm(); else { clearTimeout(armed); armed = 0; }
    if (s.val()) { if (!connected) { connected = true; announce(); } }
    else downTimer = setTimeout(() => { connected = false; announce(); }, 4000);
  });

  const withAccount = () => !!kept || (!!auth.currentUser && !auth.currentUser.isAnonymous);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // What is at a path anyone may read: null when nothing is there (or the rules do not know the
  // path yet), undefined when the question could not be asked at all.
  // ms: how long to wait for the answer at the most (undefined after that). Without it, as long as it takes.
  const read = (path, ms) => {
    const ask = D.get(ref(path)).then(s => s.val(), err => (/permission/i.test(String((err && (err.code || err.message)) || '')) ? null : undefined));
    return ms ? new Promise(r => { const x = setTimeout(r, ms); ask.then(v => { clearTimeout(x); r(v); }); }) : ask;
  };
  // Something only this account may read. Asked just after a sign-in, the database may not
  // know the new visitor yet and refuse: it is asked again before giving up.
  const readMine = async path => {
    for (let i = 0; i < 3; i++) { try { return (await D.get(ref(path))).val(); } catch { if (i < 2) await wait(500); } }
    return undefined;
  };
  const tidy = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 24).trim();
  // leader: a teacher (the owner counts as one). owner: the id of the account that owns the site.
  // profile: this account's own record at people/ID (its name and email, for the teachers' People page).
  // unsure: the last look at who this visitor is could not finish (no connection); it is taken again below.
  // newName, newFor: the name typed while making an account, and the account it was typed for.
  // gone: this account was deleted for good (deleted/ID, PLAN.md A2): it is never a teacher here and never writes its name again.
  // grants: the owner's ticks for this account (grants/ID, roles.js); rolesOn: settings/roles, the ticks are in force. Both are
  // listened to only while this account is a teacher (and not the owner, who has everything).
  let leader = false, claimed = false, owner = '', profile = null, newName = '', newFor = '', seen = null, stopRole = null, busy = 0, unsure = false, gone = false;
  let grants = null, rolesOn = false;
  if (kept) { leader = claimed = true; owner = kept.o || ''; profile = { name: kept.n || '' }; seen = kept.u; grants = kept.g || null; rolesOn = kept.r === true; }
  const heard = new Set();
  const tell = () => { remember(); for (const fn of [...heard]) { try { fn(); } catch (err) { console.error(err); } } };
  // What was worked out belongs to one visitor: it never counts for whoever signs in next.
  const mine = () => withAccount() && myId() === seen;
  // What this device knows for the next opening (known.js): a teacher, or nothing.
  const remember = () => {
    if (as || kept) return;
    if (!withAccount() || gone) forgetMe();
    else if (unsure || !mine()) return;
    else if (leader) keepMe({ u: seen, o: owner, n: (profile && profile.name) || '', g: grants, r: rolesOn, p: auth.currentUser.providerData.some(x => x && x.providerId === 'password'), off: offset });
    else forgetMe();
  };

  // Works out who this visitor is. Every step catches its own failure: a slip in here must
  // never keep the site from opening, or keep the leader out.
  async function checkLeader() {
    if (stopRole) { stopRole(); stopRole = null; }
    const user = withAccount() ? auth.currentUser : null, uid = user ? user.uid : '';
    const now = auth.currentUser ? auth.currentUser.uid : null;
    if (now !== seen) { leader = false; profile = null; gone = false; grants = null; rolesOn = false; } // a different visitor: nothing carries over
    seen = now;
    const [c, o, l, p, d, g, r] = await Promise.all([read('claimed', uid ? 0 : 8000), read('owner', uid ? 0 : 8000), uid ? readMine('leaders/' + uid) : null, uid ? readMine('people/' + uid) : null, uid ? readMine('deleted/' + uid) : null,
      uid ? readMine('grants/' + uid) : null, uid ? read('settings/roles') : null]);
    // A deleted account: an answer that did not come changes nothing (the rules refuse its name anyway).
    if (d !== undefined) gone = d === true;
    if (g !== undefined) grants = g && typeof g === 'object' ? g : null;
    if (r !== undefined) rolesOn = r === true;
    // (A visitor without an account waits 8 seconds at the most: a dead line must not keep a team phone from opening at all.)
    // An answer that did not come is not a "no": it changes nothing, nothing is claimed or
    // written on a guess, and until the site can be asked it is taken to have its leader already.
    unsure = c === undefined || o === undefined || l === undefined;
    claimed = c === undefined || !!c;
    if (o !== undefined) owner = typeof o === 'string' ? o : '';
    if (!uid) return;
    if (l !== undefined) leader = l === true;
    if (leader) claimed = true;
    if (!leader && !claimed) {
      // A new site: the first account to sign in becomes its leader and its owner (written together).
      // Tried twice, in case the database has not caught up with the new sign-in yet; the second
      // try leaves the owner for the step below.
      for (let i = 0; i < 2 && !leader && !claimed; i++) {
        if (i) await wait(800);
        const first = { ['leaders/' + uid]: true, claimed: true };
        try { await D.update(ref(''), i ? first : { ...first, owner: uid }); leader = true; claimed = true; unsure = false; if (!i) owner = uid; }
        catch { claimed = !!(await read('claimed')); }
      }
    }
    // The leader of a site that was set up before there were teachers becomes its owner here, on
    // the next visit. The rules allow this once, and only to an account that is already a leader.
    if (leader && !owner && o !== undefined) {
      try { await D.set(ref('owner'), uid); owner = uid; }
      catch { const again = await read('owner'); owner = typeof again === 'string' ? again : ''; }
    }
    // Every account has one small record of who it is. It is made the first time the account is
    // used (with the name given at sign-up) and left alone after that: it is only written when
    // the database has answered that there is none.
    if (p !== undefined) profile = p && typeof p === 'object' && typeof p.name === 'string' ? p : null;
    if (p === null && user.email && !gone) {
      const typed = newFor === uid ? tidy(newName) : '';
      const rec = { name: typed || tidy(String(user.displayName || '').trim().split(' ')[0]) || tidy(user.email.split('@')[0]) || 'Friend', email: user.email, at: Date.now() + offset };
      for (let i = 0; i < 2 && !profile; i++) {
        if (i) await wait(800);
        try { await D.set(ref('people/' + uid), rec); profile = rec; } catch (err) { console.warn('people', err && err.code); }
      }
    }
    if (profile && newFor === uid) { newName = ''; newFor = ''; }
    // A tick given or taken away (roles.js) shows at once too: two small listeners, only while this account is a teacher.
    const still = () => auth.currentUser && auth.currentUser.uid === uid;
    let offTicks = null;
    const ticks = on => {
      if (offTicks) { offTicks(); offTicks = null; }
      if (!on || uid === owner) return;
      const a = D.onValue(ref('grants/' + uid), s => {
        const v = s.val(), now2 = v && typeof v === 'object' ? v : null;
        if (still() && JSON.stringify(now2) !== JSON.stringify(grants)) { grants = now2; if (!busy) tell(); }
      }, () => {});
      const b = D.onValue(ref('settings/roles'), s => {
        const v = s.val() === true;
        if (still() && v !== rolesOn) { rolesOn = v; if (!busy) tell(); }
      }, () => {});
      offTicks = () => { a(); b(); };
    };
    ticks(leader);
    // A role given or taken away while the page is open shows at once.
    const offRole = D.onValue(ref('leaders/' + uid), s => {
      const is = s.val() === true;
      if (is !== leader && still()) { leader = is; ticks(is); if (!busy) tell(); } // (while an account deletes itself, the pages hear once, at the end)
    }, () => {});
    // So does this account being deleted by the owner: the page turns to the "removed" screen.
    const offGone = D.onValue(ref('deleted/' + uid), s => {
      if (s.val() === true && !gone && still()) { gone = true; if (!busy) tell(); }
    }, () => {});
    stopRole = () => { offRole(); offGone(); ticks(false); };
  }
  // One check at a time, and a failure is never passed on. A check that could not finish is
  // taken again by itself: a few times a little later, and whenever the connection comes back.
  let line = Promise.resolve(), again = null, tries = 0;
  const lookAgain = () => { if (unsure && !busy) checkRoles().then(tell); };
  const checkRoles = () => (line = line.then(checkLeader).catch(err => console.warn(err)).then(() => {
    remember(); clearTimeout(again);
    if (!unsure) tries = 0; else if (tries < 3) { tries++; again = setTimeout(lookAgain, 3000); }
  }));
  const listen = () => {
    // Signing in or out in another tab of this browser reaches this tab too.
    A.onAuthStateChanged(auth, u => { if (!busy && u && u.uid !== seen) checkRoles().then(tell); });
    D.onValue(ref('.info/connected'), s => { if (s.val()) lookAgain(); });
  };
  let settled = null;      // (a known teacher: what they may do has been looked up, not only remembered)
  if (kept) settled = signedUp.then(checkRoles).then(() => { listen(); tell(); }, err => console.warn(err)); else { await checkRoles(); listen(); }

  const plain = (err, google) => {
    const code = (err && err.code) || '';
    if (/invalid-credential|wrong-password|user-not-found|invalid-login/.test(code)) return 'That email and password do not match.';
    if (/email-already-in-use/.test(code)) return 'That email already has an account here. Sign in instead.';
    if (/account-exists-with-different-credential/.test(code)) return 'That email already has an account here. Sign in with your email and password.';
    if (/invalid-email/.test(code)) return 'That does not look like an email address.';
    if (/weak-password/.test(code)) return 'Choose a longer password.';
    if (/too-many-requests/.test(code)) return 'Too many tries. Wait a few minutes and try again.';
    if (/network-request-failed/.test(code)) return 'No connection. Check the internet and try again.';
    if (/popup-blocked/.test(code)) return 'The Google window was blocked. Allow pop-ups for this site, then try again.';
    if (/popup-closed-by-user|cancelled-popup-request|user-cancelled/.test(code)) return 'The Google window was closed before you finished. Try again.';
    if (/unauthorized-domain/.test(code)) return 'This site’s address is not on the list allowed for Google sign-in yet. Use your email and a password.';
    if (/operation-not-allowed/.test(code)) return google ? 'Google sign-in is not switched on for this site. Use your email and a password.'
      : 'Email sign-in is not switched on for this site yet (Firebase console, Authentication, Sign-in method).';
    return 'That did not work. Try again.';
  };
  // Runs one sign-in action, then looks again at who this visitor is and tells the pages.
  const attempt = async (fn, google) => {
    await signedUp; busy++; tries = 0;
    try { await fn(); await checkRoles(); return ''; }
    catch (err) {
      console.warn(err);
      if ((auth.currentUser ? auth.currentUser.uid : null) !== seen) await checkRoles(); // it got part of the way
      return plain(err, google);
    } finally { busy--; tell(); }
  };

  const store = {
    mode: 'online',
    uid: myId,
    now: () => Date.now() + offset,
    connected: () => connected,
    get: path => watch(D.get(ref(path)), sizeAt(path)).then(s => s.val()),
    look: () => look(5000),      // something was expected by now and did not come (a question's time is up): does the line still answer?
    // Does the database know this visitor by now? (sure.js: a refusal is only believed when it does.) Until it does it refuses
    // everything: just after a sign-in, after a sleep in which the sign-in's token ran out, or on a new line whose sign-in was not
    // taken yet. sessions/0/meta can never exist (a code is five letters), and its rule lets every signed-in visitor hear that.
    // When it is refused too, the sign-in is made fresh, which the database is told at once.
    async known() {
      const probe = () => D.get(ref('sessions/0/meta')).then(() => true, () => false);
      try {
        if (!auth.currentUser) { if (busy) return false; await A.signInAnonymously(auth); }
        else if (await probe()) return true;
        else await auth.currentUser.getIdToken(true);
      } catch (err) { console.warn('known', err && err.code); return false; }
      return probe();
    },
    // A new line to the database in place of one that has gone silent (a phone that moved from Wi-Fi to mobile data, or slept).
    // Every watch and every question still open goes on over the new one.
    rewire,
    set: (path, value) => { const v = clean(value); return watch(D.set(ref(path), v), sizeOf(v)); },
    update: (path, patch) => { const v = clean(patch); return watch(D.update(ref(path), v), sizeOf(v)); },
    remove: path => watch(D.remove(ref(path)), 0),
    push: async (path, value) => { const r = D.push(ref(path)), v = clean(value); await watch(D.set(r, v), sizeOf(v)); return r.key; },
    on: (path, cb) => D.onValue(ref(path), s => cb(s.val()), err => { console.warn(path, err && err.code); cb(null); }),
    auth: {
      leader: () => leader && mine() && !gone, // signed in, and this account is a teacher (the owner counts as one)
      // May this teacher use this feature (roles.js)? The owner always; anyone who is not a teacher never; a teacher when the
      // owner ticked it, or while the ticks are not in force yet (settings/roles).
      can: k => leader && mine() && !gone && (myId() === owner || rolesOn !== true || !!(grants && grants[k] === true)),
      deleted: () => gone && mine(),     // this account was deleted for good: it only sees the "removed" screen
      warm,                              // Google's sign-in window may be wanted soon (a page with its button is open): resolves when it can open, 3 s at the most
      hasPassword: () => (kept ? kept.p === true : withAccount() && auth.currentUser.providerData.some(x => x && x.providerId === 'password')), // signs in with a password (else with Google)
      settled: () => settled || Promise.resolve(),
      owner: () => withAccount() && myId() === owner, // the one account that adds and removes teachers
      ownerId: () => owner,              // that account's id ('' until known): nobody may remove it from the class
      claimed: () => claimed,            // the site already has a leader
      signedIn: withAccount,
      email: () => (!kept && withAccount() && auth.currentUser.email) || '',
      name: () => (mine() && profile && profile.name) || '',
      // Each of these returns '' when it worked, or a sentence saying what went wrong.
      async setName(name) {
        await signedUp;
        const n = String(name || '').replace(/\s+/g, ' ').trim(), user = withAccount() ? auth.currentUser : null;
        if (!user) return 'Sign in first.';
        if (!n) return 'Type a name.';
        if (n.length > 24) return 'That name is too long: use 24 letters or fewer.';
        try {
          const had = mine() ? profile : null, rec = { email: user.email || '', at: Date.now() + offset, ...(had || {}), name: n };
          if (had) await D.update(ref('people/' + user.uid), { name: n }); else await D.set(ref('people/' + user.uid), rec);
          if (mine() && auth.currentUser.uid === user.uid) profile = rec;
          tell();
          return '';
        } catch (err) { console.warn(err); return 'Your name could not be saved. Check the internet connection and try again.'; }
      },
      signIn: (email, password) => attempt(() => A.signInWithEmailAndPassword(auth, email, password)),
      create: (email, password, name) => {
        newName = name; newFor = '';
        return attempt(async () => { await A.createUserWithEmailAndPassword(auth, email, password); newFor = auth.currentUser ? auth.currentUser.uid : ''; });
      },
      google: () => attempt(() => A.signInWithPopup(auth, new A.GoogleAuthProvider()), true),
      // An email with no account here gets the same answer as one that has: nobody learns who has signed up.
      reset: async email => { try { await A.sendPasswordResetEmail(auth, email); return ''; } catch (err) { console.warn(err); return /user-not-found/.test((err && err.code) || '') ? '' : plain(err); } },
      signOut: () => attempt(async () => { forgetMe(); await A.signOut(auth); await A.signInAnonymously(auth); try { localStorage.removeItem('hl.garden.last'); localStorage.removeItem('hl.kind'); } catch { /* fine */ } }),   // nothing of the last person stays on a shared phone
      retry: () => attempt(async () => {}), // look again at who this account is
      // Deletes this account for good ("Delete my account", PLAN.md A2). Never the owner's. In this order: the password
      // once more (Firebase deletes a sign-in only just after one), then cleanUp(uid) as the account itself (the mark and
      // all of its things: classroom.js deleteAccount), then the sign-in. If the sign-in cannot be deleted after the
      // things are gone, the mark is there: the next sign-in shows the "removed" screen, which offers this again.
      async remove(password, cleanUp) {
        await signedUp;
        const user = withAccount() ? auth.currentUser : null;
        if (!user) return 'Sign in first.';
        if (!owner || user.uid === owner) return 'The organizer’s account cannot be deleted.';
        const google = !user.providerData.some(x => x && x.providerId === 'password');
        busy++; tries = 0;
        try {
          try {
            if (google) await A.reauthenticateWithPopup(user, new A.GoogleAuthProvider());
            else await A.reauthenticateWithCredential(user, A.EmailAuthProvider.credential(user.email, String(password || '')));
          } catch (err) {
            console.warn(err);
            return /invalid-credential|wrong-password|invalid-login|user-mismatch|missing-password/.test((err && err.code) || '') ? 'That password does not match.' : plain(err, google);
          }
          try { if (cleanUp) await cleanUp(user.uid); }
          catch (err) { console.warn(err); await checkRoles(); return 'Not everything could be removed. Check the internet connection and try again.'; }
          gone = true;
          try { await A.deleteUser(user); }
          catch (err) { console.warn(err); return 'Your things are removed, but your sign-in could not be. Check the internet connection and try again.'; }
          try { localStorage.removeItem('hl.garden.last'); localStorage.removeItem('hl.kind'); } catch { /* fine */ }
          try { await A.signInAnonymously(auth); } catch (err) { console.warn(err); }
          await checkRoles();
          return '';
        } finally { busy--; tell(); }
      },
      // Removes the sign-in of an account that is ALREADY deleted for good, by itself, with nothing to press and no password
      // (main.js dropGone calls it). Firebase allows that only shortly after a sign-in; a remembered sign-in is refused,
      // and then all stays as it was (the "removed" screen with its button). Returns '' when the sign-in is gone, 'no' when this
      // is not a deleted account (nothing was touched), 'later' when it could not be done now. Never throws.
      async dropSignIn(cleanUp) {
        const user = withAccount() ? auth.currentUser : null;
        if (!user || !gone || !mine() || !owner || user.uid === owner) return 'no';   // everyone who is not deleted stops here: nothing asked, nothing changed
        if (busy) return 'later';      // a sign-in, a sign-out or remove() is running
        busy++;
        try {
          if ((await readMine('deleted/' + user.uid)) !== true) return 'no';          // the mark itself, asked again now
          await cleanUp(user.uid);
          if (!mine() || auth.currentUser.uid !== user.uid) return 'later';           // someone signed out or in meanwhile
          await A.deleteUser(user);
          try { localStorage.removeItem('hl.garden.last'); localStorage.removeItem('hl.kind'); } catch { /* fine */ }
          return '';
        } catch (err) { console.warn('dropSignIn', err && err.code); return 'later'; }
        finally {
          // The sign-in is gone (here, in another tab or in the console): a visitor without an account again, looked at afresh.
          if (!auth.currentUser) { try { await A.signInAnonymously(auth); } catch (err) { console.warn(err); } }
          if ((auth.currentUser ? auth.currentUser.uid : null) !== seen) await checkRoles();
          busy--; tell();
        }
      },
      onChange(fn) { heard.add(fn); return () => heard.delete(fn); }, // fn runs after any sign-in, sign-out or change of role
    },
  };
  // Until the sign-in of a known teacher has been looked up, what the pages ask and save waits for it (in the order it came).
  if (kept) {
    for (const k of ['get', 'known', 'set', 'update', 'remove', 'push']) { const f = store[k]; store[k] = (...a) => (kept ? signedUp.then(() => f(...a)) : f(...a)); }
    const on = store.on;
    store.on = (path, cb) => { if (!kept) return on(path, cb); let off = null, left = false; signedUp.then(() => { if (!left) off = on(path, cb); }); return () => { left = true; if (off) off(); }; };
  }
  return store;
}
