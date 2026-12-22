// "No halaqah is using that code" is said only when the database has really answered that nothing is there (at a real
// halaqah phones were told so about a good code, until the browser was closed and opened again). Three small things, used by the
// start page, the team phone, the big screen and the remote, and by db.js when the site starts:
//   sure(db, path, alive)   asks a question whose "no" must be real. It gives { is, value, closed }:
//                             'there'  value is what is there
//                             'none'   the database answered: nothing is there (closed: true when the rules keep it shut although
//                                      the database knows this visitor: a code older than three days)
//                             'lost'   it could not be asked: no answer, or the database never came to know this visitor
//                             'left'   alive() said that nobody waits for the answer any more
//                           One read when all is well. Else a few more, spaced out, and an end after about ten seconds.
//   door({ … })             the same care for a page that WATCHES a halaqah (a watch that was refused never comes back by itself)
//   readConfig({ … })       the site's settings: a file that could not be fetched is a connection problem, never "no settings"
// The store (db-firebase.js, db-local.js) gives get(path), known() (does the database know this visitor? it helps with that too) and
// rewire() (a fresh line in place of one that has gone silent, as closing and opening the browser would give).
// Nothing here runs by itself while a halaqah runs: no timer, no listener, no read. Tested by tools/join-test.js (no page needed).
const LIMIT = 2500, TOTAL = 9500, PAUSES = [300, 700, 1200, 1800, 2500];
const wait = ms => new Promise(r => setTimeout(r, ms));
const refusal = e => /permission/i.test(String((e && (e.code || '') + ' ' + (e.message || '')) || e || ''));
// What p gives, or 'silent' when it takes longer than ms (or fails).
const within = (p, ms) => new Promise(done => { const x = setTimeout(() => done('silent'), ms); p.then(v => { clearTimeout(x); done(v); }, () => { clearTimeout(x); done('silent'); }); });

export function sure(db, path, alive = () => true, { limit = LIMIT, total = TOTAL, pauses = PAUSES } = {}) {
  return new Promise(done => {
    let over = false, round = 0, end = 0, slept = false;
    const finish = r => { if (over) return; over = true; clearTimeout(end); done(alive() ? r : { is: 'left' }); };
    // An answer counts whenever it comes, also to a try that had been given up on (a slow line).
    const ask = () => Promise.resolve().then(() => db.get(path)).then(
      v => { finish(v == null ? { is: 'none' } : { is: 'there', value: v }); return 'answered'; },
      e => (refusal(e) ? 'refused' : 'failed'));
    async function go() {
      const mine = ++round, began = Date.now();
      let silent = 0;
      // A phone that slept meanwhile wakes with its time used up: it gets its tries once more.
      end = setTimeout(() => { if (!slept && Date.now() - began > total + 2000) { slept = true; go(); } else finish({ is: 'lost' }); }, total);
      for (let i = 0; i <= pauses.length; i++) {
        if (i) await wait(pauses[i - 1]);
        if (over || mine !== round) return;
        if (!alive()) { finish({ is: 'left' }); return; }
        let r = await within(ask(), limit);
        if (over || mine !== round) return;
        // Refused: only believed from a database that knows this visitor, so it is asked again after that is certain.
        if (r === 'refused' && (await within(Promise.resolve().then(() => db.known()), limit)) === true) {
          if (over || mine !== round) return;
          r = await within(ask(), limit);
          if (over || mine !== round) return;
          if (r === 'refused') { finish({ is: 'none', closed: true }); return; }
        }
        if (over || mine !== round) return;
        if (r === 'silent' && ++silent === 2) { try { db.rewire(); } catch (e) { /* the old line, then */ } }
      }
      finish({ is: 'lost' });
    }
    go();
  });
}

// A page that watches a halaqah: door({ db, path, open, shut, none, draw }).
//   path   sessions/CODE/meta      open()   opens all the page's watches (also a second time)      shut()   closes them
//   none() there really is no such halaqah: the page's own "no" (it calls said(null) once more, and is let through)
//   draw() draw the page again
// The page calls start() on entering and leave() on leaving, and hands each value of its `meta` watch to said(v): true means "go on
// with it", false "wait, this is being looked into". state: '' waiting, 'in', 'ask', 'none', or 'lost' (the page then says that it
// could not connect, with a button for again()). In 'lost' it also tries again by itself when the connection is back or the page is
// looked at again (two listeners, there only in that state).
export function door({ db, path, open, shut, none, draw, first = 4000, opts }) {
  let turn = 0, timer = 0, stop = null, rounds = 0;
  const rest = () => { clearTimeout(timer); timer = 0; if (stop) { stop(); stop = null; } };
  const d = {
    state: '',
    start() {
      open();
      // Nothing heard at all a few seconds after opening: it is asked for beside the watch. (Put away by the first answer.)
      if (d.state === '') timer = setTimeout(() => { if (d.state === '') look(true); }, first);
    },
    said(v) {
      if (v != null) { turn++; rounds = 0; rest(); d.state = 'in'; return true; }
      if (d.state === 'none') return true;
      if (d.state !== 'ask') look(false);
      return false;
    },
    again() { rounds = 0; look(false); },
    leave() { turn++; rest(); d.state = 'left'; },
  };
  async function look(beside) {
    const mine = ++turn;
    rest(); d.state = 'ask';
    if (!beside) shut();      // (all were refused, or are gone, together: the others need not say so one by one)
    draw();
    const r = await sure(db, path, () => mine === turn, opts);
    if (mine !== turn || r.is === 'left') return;
    // It is there, and yet the watch was refused each time: said as "could not connect", never tried for ever.
    if (r.is === 'there' && ++rounds <= 3) { d.state = ''; shut(); d.start(); }
    else if (r.is === 'none') { d.state = 'none'; shut(); none(); if (!r.closed) open(); }      // (watched on, as before: a halaqah that starts later shows)
    else {
      d.state = 'lost';
      const retry = () => { if (!document.hidden && (!db.connected || db.connected())) d.again(); };
      window.addEventListener('hl-connection', retry); document.addEventListener('visibilitychange', retry);
      stop = () => { window.removeEventListener('hl-connection', retry); document.removeEventListener('visibilitychange', retry); };
    }
    draw();
  }
  return d;
}

// config.js at the start (db.js). load(n) imports it (n: which try; a browser may keep a failed address failed, so each try has its
// own), missing() says whether the server answered that there is no such file. Gives the settings, or null when the file says there
// are none or there is no file: the practice store. A file that could not be FETCHED ends in an error: main.js says "Could not connect".
export async function readConfig({ load, missing, pauses = [500, 1500, 3000] }) {
  let last = null;
  for (let i = 0; i <= pauses.length; i++) {
    if (i) await wait(pauses[i - 1]);
    try { return (await load(i)).firebaseConfig || null; } catch (e) { last = e; }
    if (await missing()) return null;
  }
  console.warn('config.js', last);
  throw Object.assign(new Error('config.js could not be fetched'), { code: 'hl/no-settings' });
}
