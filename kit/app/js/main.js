// Starts the site and shows the right screen for the address.
//   #/                  start page: join with a code, or go on to your own pages
//   #/signin            sign in, create an account, forgot password
//   #/play/CODE         team phone          #/tv/CODE          big screen
//   #/lead              Teacher dashboard   #/lead/edit/ID     lesson builder
//   #/lead/run/CODE     your remote         #/lead/rehearse/ID rehearsal
//   #/lead/history      results: season standings and past halaqahs (add /ID for one halaqah)
//   #/lead/people       who is waiting to join, students, teachers
//   #/class             the student's own page: their garden over the whole window (needs an account)
// Everything under #/lead is for teachers. Joining, the big screen and the guide need no account.
import { mount, invalidate, html, ahead, meanwhile, standStill, newPage } from './ui.js';
import { watchPages, fixPage } from './pages.js';
import { db, initDb, whose, forgetAll } from './db.js';
import { applyTheme } from './themes.js';
import { wearMine, soonMine } from './wear.js';
import { APP_NAME, keepBrand } from './brand.js';
import { icon } from './icons.js';
import { startFull, inApp } from './full.js';
import { startKeyboard } from './keyboard.js';
import { t, startLang, waitWords, pageWords } from './i18n.js';
import { guardWays, moved } from './logo.js';
import * as Home from './view-home.js';
import * as Signin from './view-signin.js';

// A fridge or a phone of many years ago does not leave the gaps between things in a row: pages.css gives it some (.nogap).
try { const q = document.createElement('div'); q.style.cssText = 'display:flex;flex-direction:column;row-gap:1px;position:absolute;visibility:hidden'; q.append(document.createElement('i'), document.createElement('i')); document.body.append(q); if (q.scrollHeight !== 1) document.documentElement.classList.add('nogap'); q.remove(); } catch (e) { /* as it is */ }

// Every page but the start page and the sign-in page is loaded only when it is opened, so that a phone fetches
// no more than it needs: a student's phone never loads the teachers' pages.
function lazy(load) { const p = { view: () => '', async enter(...a) { const m = await load(); p.view = m.view; p.leave = m.leave; return m.enter && m.enter(...a); } }; return p; }
const Play = lazy(() => import('./view-play.js')), Tv = lazy(() => import('./view-tv.js')), Guide = lazy(() => import('./view-guide.js'));
// A teacher's lesson is #/lead/edit/ID (your own) or #/lead/edit/ID/MAKER (a lesson another teacher lets you change, PLAN.md B2); the
// same for rehearse, print, words and themes/for. The builder and rehearsal take the maker third: their second is "a student's own".
const ours = load => lazy(() => load().then(m => ({ view: m.view, leave: m.leave, enter: (id, by) => m.enter(id, false, by || '') })));
const Lead = lazy(() => import('./view-lead.js')), Editor = ours(() => import('./view-editor.js')), Remote = lazy(() => import('./view-remote.js')), Rehearse = ours(() => import('./view-rehearse.js')), Results = lazy(() => import('./view-history.js'));
// A student's own lesson: the teacher's builder and rehearsal, over the student's own records (#/class/lesson/ID, #/class/practise/ID)
const theirs = load => lazy(() => load().then(m => ({ view: m.view, leave: m.leave, enter: id => m.enter(id, true) })));
const Maker = theirs(() => import('./view-editor.js')), Practise = theirs(() => import('./view-rehearse.js'));
const Themes = lazy(() => import('./view-themes.js'));      // my themes (#/lead/themes, or #/lead/themes/for/LESSONID from the lesson builder)
const Print = lazy(() => import('./view-print.js'));        // print a lesson (#/lead/print/ID)
const Said = lazy(() => import('./view-words.js'));        // a lesson in another language, line by line (#/lead/words/ID)
const Look = lazy(() => import('./view-look.js'));        // the theme of the teacher's own pages (#/lead/look)
const Flyer = lazy(() => import('./view-flyer.js'));        // the weekly flyer for WhatsApp (#/lead/flyer)
const Students = lazy(() => import('./view-class.js'));     // the students' area, for the teacher
const Settings = lazy(() => import('./view-settings.js')); // everything that can be changed without touching a file (#/lead/settings)
const Portal = lazy(() => import('./view-portal.js'));      // the student's own page: the garden
const Check = lazy(() => import('./view-check.js'));       // a language file beside the English (#/check/CODE, not linked anywhere)
const People = lazy(() => import('./view-people.js'));      // who is waiting to join, students and teachers

// The loading screen (index.html) stands before the page until there is something to see. The garden says itself when it is
// painted (view-portal.js); every other page is there as soon as it is drawn.
const bootDone = () => { if (window.siteBoot) window.siteBoot.done(); };
const routes = [
  [/^\/signin\/?$/, Signin],
  [/^\/lead\/people\/?$/, People],
  [/^\/lead\/class\/?$/, Students],
  [/^\/lead\/settings\/?$/, Settings],
  [/^\/class\/?$/, Portal],
  [/^\/class\/(lessons)$/, Portal],
  [/^\/class\/lesson\/(l1?[0-9])$/, Maker],
  [/^\/class\/practise\/(l1?[0-9])$/, Practise],
  [/^\/lead\/print\/([\w-]+)(?:\/([\w-]+))?$/, Print],
  [/^\/lead\/words\/([\w-]+)(?:\/([\w-]+))?$/, Said],
  [/^\/lead\/look\/?$/, Look],
  [/^\/lead\/flyer\/?$/, Flyer],
  [/^\/lead\/themes\/?$/, Themes],
  [/^\/lead\/themes\/for\/([\w-]+)(?:\/([\w-]+))?$/, Themes],
  [/^\/?$/, Home],
  [/^\/guide\/?$/, Guide],
  [/^\/check\/([a-z]{2})$/, Check],
  [/^\/play\/([A-Za-z]+)$/, Play],
  [/^\/tv\/([A-Za-z]+)$/, Tv],
  [/^\/lead\/?$/, Lead],
  [/^\/lead\/edit\/([\w-]+)(?:\/([\w-]+))?$/, Editor],
  [/^\/lead\/run\/([A-Za-z]+)$/, Remote],
  [/^\/lead\/rehearse\/([\w-]+)(?:\/([\w-]+))?$/, Rehearse],
  [/^\/lead\/history\/?$/, Results],
  [/^\/lead\/history\/([\w-]+)$/, Results],
];
// Which language packs (i18n.js) a page's sentences are in, by address; the first that matches. Every other page (the start page,
// team phones, the big screen) needs only the base file. A student's own lesson is the teacher's builder: it needs `lead` too.
const WORDS = [
  [/^\/class\/(lesson|practise)\//, ['class', 'lead']],
  [/^\/(class|signin)(\/|$)/, ['class']],
  [/^\/lead\/settings\/?$/, ['lead', 'class']],      // Settings shows the student's "Delete my account" and "Add this site to my phone" (account-delete.js, install.js)
  [/^\/lead\/class\/?$/, ['lead', 'class']],      // Students' work: "Try it as a student" plays a homework game, whose screens are in the class pack (games/*.js)
  [/^\/lead(\/|$)/, ['lead']],
  [/^\/guide\/?$/, ['lead', 'help']],
];
const wordsOf = path => { for (const [re, p] of WORDS) if (re.test(path)) return p; return null; };
const forStudents = mod => mod === Portal || mod === Maker || mod === Practise;
const leaderOnly = mod => mod === Students || mod === Settings || mod === People || mod === Lead || mod === Editor || mod === Remote || mod === Rehearse || mod === Results || mod === Themes || mod === Print || mod === Said || mod === Look || mod === Flyer;
// Who may open a page: the teachers' pages need a teacher, the student's page needs an account.
// '' means go ahead. Otherwise the sign-in page stands in: 'in' (sign in first) or 'teachers'
// (signed in, but this part is not for this account).
// An account deleted for good ('gone', PLAN.md A2) sees only the sign-in page's "removed" screen in front of both.
const gone = () => db.auth.signedIn() && !!(db.auth.deleted && db.auth.deleted());
// A teacher's page also needs its tick on the Roles tab (PLAN.md B3, roles.js; the rules enforce the same): 'off' when it is not given.
// Print, Settings, Customize > My pages and the dashboard are for every teacher. (The seven keys are written here too, so that a student's phone does not load roles.js.)
const TICKS = ['lessons', 'run', 'week', 'asks', 'did', 'people', 'settings'];
const may = k => !db.auth.can || db.auth.can(k);
const needs = mod => (mod === Editor || mod === Rehearse || mod === Themes || mod === Said || mod === Flyer ? ['lessons'] : mod === Remote ? ['run'] : mod === Students ? ['week', 'asks', 'did']
  : mod === People ? ['people'] : mod === Results ? ['did'] : null);
const ticked = mod => { const n = needs(mod); return !n || n.some(may); };
// A halaqah that this teacher has begun may be finished on the remote, even when "Run a halaqah" is switched off in the middle: begun is its
// code. The remote that is open simply stays; opened again, the halaqah is asked for first. The rules allow the same, for 12 hours and that halaqah only.
let begun = '';
const HOURS = 12 * 3600 * 1000;
const mayFinish = code => db.get(`sessions/${code}/meta`).then(m => !!m && m.host === db.uid() && db.now() - m.at < HOURS, () => false);
const gateFor = (mod, args) => ((leaderOnly(mod) || forStudents(mod)) && gone() ? 'gone' : leaderOnly(mod) ? (db.auth.leader() ? (ticked(mod) || (mod === Remote && begun && args && String(args[0]).toUpperCase() === begun) ? '' : 'off') : db.auth.signedIn() ? 'teachers' : 'in') : forStudents(mod) && !db.auth.signedIn() ? 'in' : '');
// What stands in front of a teacher's page whose tick is not given.
const Off = { view: () => html`<div class="home acc-page"><div class="home-card card signin">
  <h1>${t('This part is not switched on for you')}</h1>
  <p class="muted">${t('The organizer of this site chooses what each teacher can do.')}</p>
  <a class="btn primary big" href="#/lead">${t('Teacher dashboard')}</a></div></div>` };
// The sign-in of a deleted account is removed by itself. Asked here, because every page passes here: once when
// the site opens and after each sign-in or change of role (whoChanged), and only once for each sign-in: `tried` is the account it was
// tried for, forgotten when that account signs out. It works when the sign-in is fresh; else the "removed" screen stays as it is.
let tried = '';
function dropGone() {
  const uid = db.auth.signedIn() ? db.uid() : '';
  if (uid !== tried) tried = '';
  if (tried || !gone()) return;
  tried = uid;
  db.auth.dropSignIn(async id => { const m = await import('./classroom.js'); await m.deleteAccount(id); }).then(left => {
    if (left) return;
    Signin.farewell(true);      // the "removed" screen says so once, on the sign-in page, whatever page this was
    const hit = find(here());
    if (!hit || hit[0] !== Signin) location.replace('#/signin');
    invalidate();
  });
}
const tickSig = () => TICKS.map(k => (may(k) ? 1 : 0)).join('');
let sig = '';
const find = path => { for (const [re, mod] of routes) { const m = path.match(re); if (m) return [mod, m.slice(1)]; } return null; };
guardWays(p => { const h = find(p); return !!h && !gateFor(h[0], h[1]); });      // "back" never leads to a page this visitor may not open now (logo.js)
const here = () => location.hash.replace(/^#/, '') || '/';
// Someone who is signed in has no use for the sign-in page (unless setting up the site was cut short).
const pastSignin = mod => mod === Signin && db.auth.signedIn() && db.auth.claimed();

// Which kind of screen this is, for the styles: the background pattern drifts for people who are
// watching (join page, phones, big screen) and holds still where the leader is working.
const kind = mod => (mod === Play ? 'play' : mod === Tv ? 'tv' : mod === Home || mod === Signin ? 'home' : 'lead');
const app = document.getElementById('app');
// The pages that wear the teacher's own theme (wear.js): every teacher page but those that wear a lesson's.
const wearsMine = mod => mod === Guide || mod === Check || (leaderOnly(mod) && mod !== Editor && mod !== Rehearse && mod !== Remote);
// A new screen eases in: the page itself moves, once it is drawn (a class on #app did it, and taking that off again had the whole page's
// style worked out anew). Between the three tabs of Customize nothing eases: there a tap shows the other tab at once.
const TABS = mod => mod === Look || mod === Flyer || mod === Themes;
let stood = null;
// The page that is left stays in sight until the next one is ready, a tenth of a second at the most; then the turning ring stands in for it.
// Only among the pages a teacher works in: a garden, a phone in a lesson, the remote and rehearsal's little screens go at once.
const STAY = 100, stays = mod => mod === Guide || (leaderOnly(mod) && mod !== Remote && mod !== Rehearse);
let waitAt = 0, held = false;
const makeRoom = () => { clearTimeout(waitAt); held = false; standStill(false); };
// (a link that was tapped holds the focus: taking it away while the page is still as it was costs nothing, later it has all of it laid out again)
const letFocusGo = () => { const el = document.activeElement; if (el && el !== document.body && !/^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(el.tagName) && !el.isContentEditable) el.blur(); };
function easeIn(mod) {
  makeRoom();
  document.documentElement.dataset.view = kind(mod);
  document.documentElement.toggleAttribute('data-mine', wearsMine(mod));
  const beside = stood !== mod && TABS(stood) && TABS(mod); stood = mod;
  if (!beside) newPage();
  invalidate();      // (the page is drawn first, then this)
  Promise.resolve().then(() => { fixPage(); if (beside || matchMedia('(prefers-reduced-motion: reduce)').matches) return; for (const el of app.children) if (!el.classList.contains('offline') && el.animate) el.animate([{ opacity: .3, transform: 'translateY(6px)' }, {}], { duration: 240, easing: 'cubic-bezier(.2, .8, .2, 1)' }); });
}
// A page whose content fits the screen does not move: the empty room under its last line goes (base.css, .fits), so there is nothing to scroll.
function fitPage() {
  const root = document.documentElement, p = app.querySelector(':scope > .lead'), tall = innerHeight;
  let end = p ? 0 : root.scrollHeight - 1;
  if (p) for (const e of p.children) { const s = getComputedStyle(e); if (s.position !== 'fixed' && s.position !== 'absolute') end = Math.max(end, e.getBoundingClientRect().bottom + scrollY + 14); }
  root.classList.toggle('fits', end <= tall);
}
let fitAt = 0; const fitSoon = () => { cancelAnimationFrame(fitAt); fitAt = requestAnimationFrame(fitPage); };
if (typeof ResizeObserver === 'function') new ResizeObserver(fitSoon).observe(app);
window.addEventListener('resize', fitSoon);

let openAs = '';      // who the page was opened as: somebody else's page is never left standing, not even for a moment (route, whoChanged)
let playAs = '';      // who the team phone's page was opened as (whoChanged)
let current = null, ready = false, turn = 0, failed = '', stuck = false, stuckTimes = 0;
const NO_NET = 'Check the internet connection, then try again.';      // shown through t() (the two set-up slips above it stay English: only the organizer meets them)
let gate = ''; // what stands in front of the page for this address just now (see gateFor)
// A page that finished loading after another one had been asked for was never shown, but it had started its timers, listeners and
// screen lock: it is let go once the page that is shown is settled (unless that one is the same page, which has taken them over).
let orphans = [];
const letGo = now => { for (const o of orphans.splice(0)) if (o.leave && o.leave !== now.leave) { try { o.leave(); } catch (err) { console.error(err); } } };

// Rehearsal's little screens (frames) are one screen each and stay it: a way out in one of them would open the practice copy of the whole
// site inside it. A link to the teacher's pages does what the rehearsal's own way back does (for a student too).
const framed = (() => { try { return window.top !== window; } catch { return true; } })(); let own = '';
// On a real team phone, a thin line in the theme's colour runs round the screen, as the phones in Rehearsal have (css/play.css .edge).
if (!framed) { const edge = document.createElement('div'); edge.className = 'edge'; edge.setAttribute('aria-hidden', 'true'); document.body.appendChild(edge); }
if (framed) document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
  e.preventDefault(); e.stopPropagation();
  if (/^#\/lead(\/history.*)?$/.test(a.getAttribute('href'))) try { const b = window.top.document.querySelector('.reh .lh-back'); if (b) b.click(); else window.top.location.hash = '#/lead'; } catch { /* it stays */ }
}, true);

async function route() {
  const path = here();
  if (framed) { if (!own) own = path; else if (path !== own) { location.replace('#' + own); return; } }
  const join = path.match(/^\/join\/([A-Za-z]+)$/);
  if (join) { location.replace('#/play/' + join[1].toUpperCase()); return; }
  const hit = find(path);
  if (!hit) { location.replace('#/'); return; }
  const [mod, args] = hit;
  if (pastSignin(mod)) { location.replace(Signin.homeOf()); return; }
  if (mod !== Signin) Signin.farewell(false);
  if (!framed) moved(path);
  const mine = ++turn;
  letFocusGo();
  const from = current, last = from && from.leave ? from.leave() : null, rest = from === Said ? last : null;
  const who = whose(), other = openAs !== who; openAs = who;
  if (other || meanwhile.to !== path) meanwhile.view = null;
  ahead();
  current = null; ready = false; stuck = false; clearTimeout(waitAt);
  if (!other && (held || (from && stays(from))) && !meanwhile.view) { held = true; standStill(true); waitAt = setTimeout(() => { if (mine === turn) { makeRoom(); newPage(); invalidate(); } }, STAY); }
  else { makeRoom(); if (!(TABS(from) && TABS(mod))) newPage(); invalidate(); }
  // The teachers' pages and the student's page ask for the right sign-in first.
  if (mod === Remote && db.auth.leader() && !gone()) {
    const code = args[0].toUpperCase();
    // (a remote stays open once it was allowed: so that is decided by the ticks as they are, never by what this device remembers of them)
    if (db.auth.settled) { await db.auth.settled(); if (mine !== turn) return; }
    begun = ticked(mod) || (await mayFinish(code)) ? code : '';
    if (mine !== turn) return;
  }
  gate = gateFor(mod, args); sig = tickSig();
  // The page's language: the phone's own only when every pack this page needs has a file in it; else the whole page is English (i18n.js).
  const need = gate === 'off' ? ['lead'] : gate ? ['class'] : wordsOf(path) || [];
  pageWords(need);
  if (gate === 'off') { wearMine(); current = Off; ready = true; easeIn(Lead); invalidate(); letGo(Off); window.scrollTo(0, 0); bootDone(); return; }
  // In another language the first draw waits for the page's pack of sentences, 1.5 s at the most (i18n.js waitWords); English: null.
  const say = waitWords(need, 1500);
  if (gate) { if (say) { await say; if (mine !== turn) return; } Signin.gate(forStudents(mod) ? 'class' : 'lead'); current = Signin; ready = true; easeIn(Signin); invalidate(); letGo(Signin); window.scrollTo(0, 0); bootDone(); return; }
  // A page that cannot fetch what it needs says so, instead of showing half of itself. (Some browsers keep a file that failed once
  // failed until the page is loaded afresh: the second "Try again" does that.)
  // (a translated line changed just before leaving is saved first, 2 s at the most: the next page reads the same lesson)
  if (rest) { await Promise.race([rest, new Promise(r => setTimeout(r, 2000))]); if (mine !== turn) return; }
  if (mod === Play) playAs = db.uid();
  try { await mod.enter(...args); } catch (err) { console.error(err); if (mine === turn) { if (leaderOnly(mod)) wearMine(); else applyTheme('andalus'); makeRoom(); stuck = true; stuckTimes++; invalidate(); bootDone(); } return; }
  if (say && mine === turn) await say;
  if (mine !== turn) { if (mod.leave) orphans.push(mod); return; }
  stuckTimes = 0; current = mod; ready = true; meanwhile.view = null; easeIn(mod); invalidate(); letGo(mod);
  if (mod !== Portal && !(mod === Home && here() !== '/' && here() !== '')) requestAnimationFrame(() => { if (mine === turn) bootDone(); });
  window.scrollTo(0, 0);
}

// After a sign-in, a sign-out or a change of role: show what this visitor may see now.
function whoChanged() {
  forgetAll();
  dropGone();
  const hit = find(here());
  if (!hit) return;
  if (pastSignin(hit[0])) { location.replace(Signin.homeOf()); return; }
  if (gateFor(hit[0], hit[1]) !== gate) { route(); return; }
  // Somebody else signed in, in another tab: a page of the last person's own is opened afresh as theirs.
  if (openAs !== whose() && (leaderOnly(hit[0]) || forStudents(hit[0]))) { route(); return; }
  // Signed in or out in another tab while this phone is in a halaqah: what it listens to and where it writes belong to the visitor it
  // was. Opened afresh, it is the same team again (view-play.js comeBack).
  if (hit[0] === Play && current === Play && playAs !== db.uid()) { route(); return; }
  // The owner changed this teacher's ticks: the dashboard, Students' work, Settings and People are opened afresh, so that they read
  // only what is allowed now. Any other page stays as it is (a halaqah on the remote is never cut short); its buttons follow at once.
  const now = tickSig();
  if (now !== sig) { sig = now; if (hit[0] === Lead || hit[0] === Students || hit[0] === Settings || hit[0] === People) { route(); return; } }
  invalidate();
}

// The connection, said at the top of every page: lost, then for a moment that it is back, then nothing.
// The store carries on by itself, so this only speaks; it never covers a button (it lets taps through).
let wasOff = false, backAt = 0;
function connection() {
  const off = !!(db.connected && !db.connected());
  if (wasOff && !off) { backAt = Date.now(); setTimeout(invalidate, 2600); }
  wasOff = off;
  return off ? 'off' : Date.now() - backAt < 2500 ? 'back' : '';
}

// Escape closes an open sheet, as a tap beside it does. From a field the first press only leaves the
// field, so that one key never throws away what was typed. (The student's page has its own.)
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  const sheet = [...app.querySelectorAll('.modal')].pop(), t = e.target;
  if (!sheet) return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|radio)$/.test(t.type) && sheet.contains(t)) t.blur(); else sheet.click();
});

function page() {
  if (failed) return html`<div class="home"><div class="home-card card"><h1>${t('Could not connect')}</h1><p class="muted">${failed === NO_NET ? t('Check the internet connection, then try again.') : failed}</p><button class="btn primary big" data-onclick="${() => location.reload()}">${t('Try again')}</button></div></div>`;
  const net = connection();
  const body = stuck ? html`<div class="home"><div class="home-card card"><h1>${t('This page could not load')}</h1><p class="muted">${t('Check the internet connection, then try again.')}</p><button class="btn primary big" data-onclick="${() => (stuckTimes > 1 ? location.reload() : route())}">${t('Try again')}</button></div><nav class="home-links"><a href="#/" data-onclick="${Home.stayHome}">${t('Back to the start')}</a></nav></div>`
    : ready && current ? current.view() : meanwhile.view ? meanwhile.view() : html`<div class="center"><div class="spinner"></div></div>`;
  return html`<div class="offline ${net}" role="status" ${net ? '' : 'hidden'}>${net === 'off' ? html`${icon('refresh')}<span>${t('No connection. Stay on this page: it carries on by itself.')}</span>` : net ? html`${icon('check')}<span>${t('Connected again')}</span>` : ''}</div>${body}`;
}

document.title = APP_NAME;
// A phone that chose another language: its file is fetched while the database starts, and the first page waits for it 1.5 s at the
// most, counted from now (i18n.js startLang). In English there is nothing to fetch or wait for (null).
pageWords(wordsOf(here()) || []);      // (so that a teacher's page never starts in another language's lang and dir)
const word = startLang(1500);
applyTheme('andalus');
if (/^\/lead(\/|$)/.test(here())) soonMine();      // a teacher's own theme (wear.js)
mount(app, page);
watchPages();      // pages that are as tall as the screen, with leaves to turn (pages.js)
// A student's phone: the garden's own files and its helpers are fetched while the sign-in is still being looked up.
if (window.siteBoot && window.siteBoot.student) { import('./view-portal.js').catch(() => {}); import('./garden/scene.js').then(m => { if (m.warm) m.warm(); }).catch(() => {}); }
try { await initDb(); } catch (err) {
  console.error(err);
  // Two set-up slips have their own message, because "check the internet" would send you the wrong way.
  const code = String((err && err.code) || '');
  failed = code === 'hl/no-database-url' ? 'The site’s settings (config.js) are missing the databaseURL line. Create the Realtime Database in the Firebase console, then copy the settings again.'
    : /configuration-not-found/.test(code) ? 'Sign-in has not been set up for this site yet. In the Firebase console, open Authentication, choose Get started, then enable Anonymous and Email/Password.'
    : /operation-not-allowed|admin-restricted-operation/.test(code) ? 'Anonymous sign-in is switched off for this site. In the Firebase console, open Authentication, Sign-in method, and enable Anonymous.'
    : NO_NET;
  if (failed === NO_NET) window.addEventListener('online', () => location.reload(), { once: true });      // (opened without a connection: it opens by itself when there is one)
  invalidate(); bootDone();
}
if (!failed) {
  db.get('settings/name').then(v => { keepBrand(v); invalidate(); }, () => {});      // the site's name, as the teacher set it (brand.js)
  db.auth.onChange(whoChanged);
  window.addEventListener('hl-connection', invalidate);
  window.addEventListener('hashchange', route);
// Kept on the home screen, the app keeps the phone's bar with the clock; the whole screen is a choice (full.js).
if (!framed) startFull();
const over = !framed && inApp('(display-mode: fullscreen), (display-mode: standalone)') && startKeyboard();      // the keyboard lies over a page that stays still (keyboard.js)
// Where that is not possible: a few phones lay their keyboard over the page without making room for it:
// the field being written in is moved to the upper part of the screen.
document.addEventListener('focusin', e => {
  if (over || !inApp('(display-mode: fullscreen)')) return;
  const el = e.target, writes = el && (el.tagName === 'TEXTAREA' || el.isContentEditable || (el.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color|file)$/.test(el.type)));
  if (!writes) return;
  document.documentElement.classList.add('writing');
  setTimeout(() => { if (el.isConnected && el.getBoundingClientRect().bottom > innerHeight * 0.42) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 350);
  el.addEventListener('blur', () => document.documentElement.classList.remove('writing'), { once: true });
});
  if (word) await word;      // (a phone that chose another language: its file, a moment at the most; see above)
  route();
  dropGone();
}

// The site's files are kept on the phone (sw.js), and looked at again a little after each opening. Not on the computer the site
// is worked on, where every change must show at once (there: ?sw=1 in the address).
if ('serviceWorker' in navigator && (!/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || new URLSearchParams(location.search).has('sw'))) {
  setTimeout(() => navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then(() => navigator.serviceWorker.ready).then(r => { if (r.active) r.active.postMessage('look'); }).catch(() => {}), 7000);
}
