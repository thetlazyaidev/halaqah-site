// The student's page (#/class): the garden over the whole window (HANDOFF.md 7.2 A). On it only a
// menu button (top left), the time and prayer line (top right), one button at the foot (My tasks)
// and the caption; today's ticks and homework open as sheets from the bottom, everything else
// is in the menu. main.js asks for an account first; an account sees this page once a teacher has
// let it into the class. Nothing here ever shows another student's name, work or progress
// (database.rules.json enforces that). What earns what: hub.js. Styles: hub.css and portal.css.
// words: class
// Its sentences go through t() (i18n.js); the names of the garden's things through nm() (class-words.js). Never through t(): the
// garden's caption, the du'a and the teacher's approved notes (hijri.js), and anything the teacher or a student typed.
import { html, raw, invalidate, arr } from './ui.js';
import { strength } from './garden/rest.js';
import { leaves, largeLetters, lettersRow } from './pages.js';
import { fullRow } from './full.js';
import { db, scope } from './db.js';
import { applyTheme, THEMES, CORE, themeArt } from './themes.js';
import { icon, star } from './icons.js';
import { homeLink } from './logo.js';
import { stayHome } from './view-home.js';
import { prayerLine, prayerTimes, prayerNow, placeOf, cleanPray, clockText, TIMES as PRAY_TIMES, LABEL as PRAY_LABEL } from './prayer.js';
import { TREES, SEED_TREES, treeOf, HOUSE, total, gardenScene, treeIcon, houseIcon, milestoneIcon, nextUnlocks } from './garden-art.js';
import { celebrate, sealMark } from './celebrate.js';
import { gameById } from './games/index.js';
import { starCount } from './games/common.js';
import { mosaicSvg, TILE_COUNT } from './mosaic.js';
import { covered } from './memorise.js';
import { kindLabel, gameData } from './week.js';
import { LIMITS, MAX_LESSONS, lessonSlots, readDraft, picsOf, partRead } from './classroom.js';
import { picPath } from './images.js';
import { C, MAX_OWN, dayKey, cleanGarden, openTrees, nextTreeKind, weekGoals, ownGoals, weekStart, stateOf, weekProgress, plant, waterTree, tickedToday, settle, addTile, lantern, saveOwn, removeOwn,
  move, showGarden, hideGarden, openGate, closeGate, restOf, rosesHidden, forPicture, setLook as saveLook, roseTitle, setGardenName, setFav, setWhen, chooseBuild, WHY } from './hub.js';
import { LANDS, landOf, sections, snapshot, things, growth, road, nextPart, housePart, BUILDS, SECOND, HOUSE_ALL } from './garden/model.js';
import { FINDS, findPicture } from './garden/play.js';
import { realSeason } from './garden/season.js';
import { LOOKS, LOOK_KEYS, lookOf, withView, seedOf, isFirst } from './garden/looks.js';
import { LAKE, lakeOf } from './garden/commons.js';
import { HUES } from './garden/lake-art.js';
import { roadOfDays, openedOf, nextOf, dayOf, mayWear, seedNow, setSeeds } from './garden/gifts.js';
import { realSky } from './real-sky.js';
import { isOn, remindOf } from './settings.js';
import { APP_NAME, FIRST } from './brand.js';
import { QGOAL, questionOn, quizCard } from './qotd.js';
import * as Album from './album.js';
import { hijriDate, sacredNote, feastNow, seasonFor, SACRED_NOTES, LAST_TEN_NOTE } from './hijri.js';
import { layStone, edges } from './stone.js';
import { t, tn, lang, offers, nameOf, dirOf } from './i18n.js';
import { langList, readOffers } from './lang-button.js';
import { nm, low, loc, num, ago, giftName, authSay, hijriText as hText } from './class-words.js';
import { dayIn } from './dates.js';

let S, sc, settleTimer, showTimer, ticker = 0;

// The colours a student picked for this page are remembered on the device, not online.
const LOOK = 'hl.class.look';
const look = () => { try { const k = localStorage.getItem(LOOK); return CORE.includes(k) ? k : 'andalus'; } catch { return 'andalus'; } };
function setLook(k) { try { localStorage.setItem(LOOK, k); } catch { /* still changes; just not remembered */ } applyTheme(k); }

const fresh = () => ({
  uid: db.uid(), me: undefined, away: false,
  week: undefined, notice: null, goals: undefined, work: undefined, heard: undefined, replies: {}, asks: {}, lessons: {}, mosaic: undefined, n: 0, mzWas: null,
  graw: undefined, sealed: false, today: dayKey(),
  screen: 'home', pick: null, task: null, ed: null, grow: null, tickAt: 0, settling: false, again: false,
  fail: '', busy: false, looks: false, own: { title: '', times: 3 }, ask: '', asked: false, name: '', named: '', signOut: false, seen0: 0, allReplies: false,
  // the garden: classroom/garden (cg), the halaqahs this student came to, full screen, films waiting to play
  cg: undefined, came: undefined, arrange: false, sheet: '', fold: '', filming: false, picking: false, holding: false, queue: [], note: '',
  shownSeen: false, shownSig: '', showFail: '',
  // a picture of the garden (its sheet), the daily reminder's sheet, the welcome ('film', 'card'), pointing at the first goal
  pic: null, remindAt: '18:00', welcome: '', point: false,
  // where a page opened from a sheet goes back to ('menu', 'homework'), the minute the time line shows, the last touch of the garden
  ret: '', minute: '', touchedAt: 0,
  // the first-visit tour: the card shown (-1: none) and its cards; the part being coloured in Colours
  tour: -1, tourList: null, lookPart: 'view', peek: null, found: null,
  // fun touches: "Watch a day go by" running, the moon's label
  lapse: false, moon: null,
  // the student's own touches (HANDOFF.md 10.2 P1): the thing picked up while arranging, the garden's name
  // being typed, the prayer whose time it is (its line glows a moment when it changes); the card of a thing
  // that is pressed and held, and the one line that teaches it (11.2 G1)
  held: null, card: null, holdHint: false, gname: '', gnamed: '', prayWas: '', glowAt: 0,
});

export function enter(to) {
  applyTheme(look());
  clearTimeout(settleTimer); clearTimeout(ticker); ticker = 0;
  S = fresh();
  if (to === 'lessons') S.screen = 'lessons';
  wakeLive();
  sc = scope();
  try { S.seen0 = +localStorage.getItem('hl.hub.seen.' + S.uid) || 0; } catch { S.seen0 = 0; }
  const uid = S.uid;
  sc.watch('me', C('students', uid), v => { const was = S.me && S.me.name; S.me = v || null; if (S.me && was && was !== S.me.name) shownLater(); if (S.me) member(); else notMember(); invalidate(); });
  sc.watch('away', C('away', uid), v => { S.away = v === true; invalidate(); });
  sc.watch('join', C('set', 'join'), v => { S.closed = v === false; invalidate(); });
  // The page rolls over to a new day by itself (and checks when the phone wakes up). The time line follows the clock; the camera
  // drifts home after about a minute untouched. (tick: every five seconds while the garden moves, on the minute while it sleeps,
  // and not at all while the app is hidden.)
  ticks = 0; tickSoon(5000);
  document.addEventListener('visibilitychange', onShow);
  document.addEventListener('keydown', onKey);
  window.addEventListener('resize', placeTour);
  window.addEventListener('resize', cardAway); document.addEventListener('pointerdown', cardAway, true); document.addEventListener('keydown', cardAway, true);
  loadScene(); loadInstall();
  readOffers();      // which languages are switched on: the menu's "Language" shows only then (lang-button.js)
  try { localStorage.setItem('hl.kind', db.auth.leader() ? 'lead' : 'class'); } catch { /* fine */ }
  before = false; bootWatch();
}
export function leave() {
  clearTimeout(settleTimer); clearTimeout(showTimer); clearTimeout(ticker); ticker = 0; clearTimeout(tourTimer);
  document.removeEventListener('visibilitychange', onShow);
  document.removeEventListener('keydown', onKey);
  window.removeEventListener('resize', placeTour);
  window.removeEventListener('resize', cardAway); document.removeEventListener('pointerdown', cardAway, true); document.removeEventListener('keydown', cardAway, true);
  clearTimeout(hintTimer); hintTimer = 0;
  dropPic();
  if (Leave) Leave.dropLeave();
  sc.clear();
  if (!restLive()) dropLive();
  lockScroll(false); edges();
}
let ticks = 0;
function tickSoon(ms) { clearTimeout(ticker); ticker = document.hidden ? 0 : setTimeout(tick, ms); }
function tick() {
  ticker = 0; if (!S || document.hidden) return;
  const pic = lake || live, asleep = !!(pic && pic._pace && pic._pace() === Infinity);      // (a garden left alone sleeps: then only the minute on the clock changes)
  if (asleep || ++ticks % 4 === 0) dayCheck(); everyFew();
  tickSoon(asleep ? 60250 - (Date.now() % 60000) : 5000);
}
function onShow() { dayCheck(); tickSoon(5000); }
function dayCheck() { if (S && dayKey() !== S.today) { S.today = dayKey(); if (S.me) watchLake(); invalidate(); later(); } }
// After dark the plaques on the garden are of another material (portal.css, .pg.night).
function lookDark() { if (!S || !live || !live.dark) return; const pic = lake || live, e = pic.edges && (S.screen === 'home' || S.screen === 'visit') ? pic.edges() : null; if (e) edges(e[0], e[1]); else edges(); const k = pic.dark(); if (k == null) return; const now = S.dark ? k > 0.42 : k > 0.5; if (now !== !!S.dark) { S.dark = now; invalidate(); } }
function everyFew() {
  lookDark(); keepAlbum();
  if (!S || (S.screen !== 'home' && S.screen !== 'visit')) { edges(); return; }
  const m = clockText(new Date());
  if (m !== S.minute) { S.minute = m; invalidate(); }
  // when the prayer changes while the page is open, the time line glows softly a few seconds (HANDOFF.md 10.2 P1.6)
  try {
    const pn = prayerLine(new Date(), S.cg).name || '';
    if (S.prayWas && pn && pn !== S.prayWas) { S.glowAt = Date.now(); invalidate(); }
    S.prayWas = pn;
  } catch (err) { /* no glow */ }
  if (S.cg) realNow();                                                  // (asks again after half an hour: real-sky.js)
  if (live && S.touchedAt && Date.now() - S.touchedAt > 60000 && !S.filming && !S.picking && !S.arrange && S.sheet !== 'looks') {
    S.touchedAt = 0;
    try { live.look('home'); } catch (err) { console.warn(err); }
  }
}
// Notices and answers count as seen once the student has opened them (the dot on the menu goes then).
function markSeen() { S.seen0 = db.now(); try { localStorage.setItem('hl.hub.seen.' + S.uid, String(S.seen0)); } catch { /* fine */ } }
const hasNew = () => !!((S.notice && (S.notice.at || 0) > S.seen0) || Object.values(S.replies || {}).some(r => r && r.text && !r.off && (r.at || 0) > S.seen0));

// Escape closes what is open over the garden: the tree list, a sheet or the menu, choosing a bed, arranging.
function onKey(e) {
  if (e.key !== 'Escape' || !S || !(S.screen === 'home' || (S.screen === 'visit' && S.sheet)) || !S.me) return;
  if (S.lapse) stopDay();
  else if (S.tour >= 0) endTour();
  else if (S.picking) cancelPick();
  else if (S.pick) S.pick = null;
  else if (S.sheet) closeSheet();
  else if (S.arrange) toggleArrange();
  else return;
  e.preventDefault(); invalidate();
}

// ---------- the data ----------

const watchLake = () => sc.watch('lakeday', 'commons/day/' + S.today, v => { S.lakeDay = v && typeof v === 'object' ? v : {}; invalidate(); });      // today's lanterns on the lake
const PARTS_WATCHED = ['week', 'sealed', 'notice', 'goals', 'mosaic', 'tally', 'work', 'heard', 'replies', 'asks', 'lessons', 'garden', 'cgarden', 'came', 'given', 'shown', 'commons', 'visit', 'lakeday', 'set', 'quiz'];
function member() {
  const uid = S.uid, w = (name, path, fn) => sc.watch(name, path, v => { fn(v); invalidate(); later(); });
  w('week', C('week'), v => {
    S.week = v && v.id ? v : null;
    sc.watch('sealed', S.week ? C('weeks', S.week.id, uid) : null, x => { S.sealed = !!x; S.sealSeen = true; invalidate(); });
    if (!S.week) { S.sealed = false; S.sealSeen = true; }
  });
  w('notice', C('notice'), v => { S.notice = v && v.text ? v : null; });
  w('goals', C('goals'), v => { S.goals = v || {}; });
  w('mosaic', C('mosaic'), v => {
    S.mosaic = v && v.round ? v : null;
    sc.watch('tally', S.mosaic ? `tally/${S.mosaic.round}/n` : null, n => { S.mzWas = S.nSeen ? tilesOf(S.n) : null; S.nSeen = true; S.n = +n || 0; invalidate(); later(); });
    if (!S.mosaic) S.n = 0;
  });
  w('work', C('work', uid), v => { S.work = v || {}; });
  w('heard', C('heard', uid), v => { S.heard = v || {}; });
  w('replies', C('replies', uid), v => { S.replies = v || {}; });
  w('asks', C('asks', uid), v => { S.asks = v || {}; });
  w('lessons', C('lessons', uid), v => { S.lessons = v || {}; });
  w('garden', 'garden/' + uid, v => { S.graw = v || null; shownLater(); });
  // the teacher's settings for every garden (resting, the place for the sky, the du'a lines)
  w('cgarden', C('garden'), v => { S.cg = v && typeof v === 'object' ? v : null; });
  // what the teacher switched on or off (settings.js), and the questions of the last halaqah (qotd.js)
  w('set', C('set'), v => { S.set = v && typeof v === 'object' ? v : {}; setSeeds(isOn(S.set, 'seeds')); if (S.sheet !== 'remind' && !store.get(REMIND)) S.remindAt = remindOf(S.set); });
  w('quiz', C('quiz'), v => { S.quiz = v && typeof v === 'object' ? v : null; });
  // the halaqah days this student came to (a rose bush for each), and how many halaqahs the teacher counted by hand
  w('came', C('came', uid), v => { S.came = v && typeof v === 'object' ? v : {}; shownLater(); });
  w('given', C('roses', uid), v => { S.given = Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0; shownLater(); });
  w('commons', 'commons/n', v => { S.commons = Math.max(0, Math.floor(+v || 0)); });      // the garden the whole class grows
  watchLake();
  // the gardens classmates have opened for visits; when a teacher takes mine down, my switch goes off
  w('visit', C('visit'), v => { S.open = v && typeof v === 'object' ? v : {}; if (S.open[uid]) S.gateSeen = true; else if (S.gateSeen && gateOn()) { S.gateSeen = false; store.set(GATE(), '0'); } });
  // the garden offered for the big screen; when a teacher takes it down, the switch goes off
  sc.watch('shown', C('shown', uid), v => {
    if (v) S.shownSeen = true;
    else if (S.shownSeen && shownOn()) { S.shownSeen = false; setShownFlag(false); }
    invalidate();
  });
}
function notMember() {
  for (const k of PARTS_WATCHED) sc.watch(k, null);
  Object.assign(S, { week: undefined, goals: undefined, work: undefined, heard: undefined, mosaic: undefined, graw: undefined, cg: undefined, came: undefined, given: undefined, screen: 'home', pick: null, task: null, ed: null });
}
const loaded = () => S.me && S.week !== undefined && S.goals !== undefined && S.work !== undefined && S.heard !== undefined && S.mosaic !== undefined && S.graw !== undefined
  && S.cg !== undefined && S.came !== undefined && S.given !== undefined;
const G = () => cleanGarden(S.graw);
// The garden as it is SHOWN (hub.js forPicture): a rose bush whose day the teacher removed, or whose
// hand count the teacher lowered, is left out until the teacher restores it. Stored counts are never lowered.
const hideOf = g => rosesHidden(g, S.came, S.given);
const PG = g => { g = g || G(); return forPicture(g, hideOf(g)); };
const ctx = () => ({ goals: S.goals, work: S.work, heard: S.heard, week: S.week, mosaic: S.mosaic, tiles: S.n, sealed: S.sealed || !S.sealSeen, cgarden: S.cg, came: S.came, roses: S.given });
const myName = () => db.auth.name() || (S.me && S.me.name) || '';

// ---------- rewards ----------

// Whatever is owed is given a moment after the data settles (see hub.js: never twice, never lost).
function later() { if (!loaded()) return; clearTimeout(settleTimer); settleTimer = setTimeout(runSettle, 450); }
async function runSettle() {
  if (!loaded()) return;
  if (S.settling || S.holding) { S.again = true; return; }
  const mine = S;
  S.settling = true;
  try {
    const r = await settle(mine.uid, ctx());
    if (mine === S) { if (live && r.films && r.films.length) { S.queue.push(r); pump(); } else show(live ? r.events.filter(e => !e.wait) : r.events, r.grow); }
  } catch (err) { console.warn(err); }
  mine.settling = false;
  if (mine === S && S.again && !S.holding) { S.again = false; later(); }
}

// Celebrations play in order, after a tick's own burst has had its moment.
function show(events, grow) {
  if (grow) { S.grow = grow; invalidate(); }
  if (!events || !events.length) return;
  const wait = Math.max(0, S.tickAt + 1000 - Date.now());
  setTimeout(() => { for (const e of events) celebrate(e.level, { title: e.title, line: e.line }); }, wait);
}

// A tick: first the tree is chosen; choosing it is what saves the tick.
// The first tick of a day plants a tree; every further one waters a tree the student taps (hub.js waterTree).
function askPlant(goal, e, el) {
  const r = el.getBoundingClientRect(), p = { goal, from: { x: r.left + r.width / 2, y: r.top + r.height / 2 } };
  if (tickedToday(G(), S.today)) waterLive(p); else S.pick = p;
}
async function choose(id) {
  const p = S.pick;
  if (!p) return;
  S.pick = null; S.fail = '';
  if (live && S.screen === 'home' && !S.filming) return plantLive(p, id);
  celebrate('tick', { from: p.from });
  S.tickAt = Date.now(); S.grow = 'tree';
  S.sheet = '';
  try {
    const r = await plant(S.uid, p.goal, id, ctx());
    if (r.already) return;
    show(r.events, r.grow);
  } catch (err) { console.warn(err); S.fail = t('That tick could not be saved. Check the internet connection and try again.'); }
}

// ---------- the living garden (garden/scene.js, GARDEN-HANDOFF.md 3.4) ----------
// The picture is loaded on demand. Until it is there (or if it cannot load), the first garden
// picture (gardenScene) is shown and rewards use the celebrations, so the page always works.
// There is ONE garden for the page: its canvas lives in `host`, which is put into the page's slot
// after each render (the slot keeps it with data-keep). It fills the window, always with taps on.

let Scene = null, sceneTried = false, live = null, host = null, liveSig = '', wasFull = false, installHint = null, installer = null, installTried = false;

function loadScene() {
  if (Scene || sceneTried) return;
  sceneTried = true;
  import('./garden/scene.js').then(m => {
    if (!m || typeof m.createGarden !== 'function') return;
    if (!document.querySelector('link[href$="garden2.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/garden2.css'; document.head.appendChild(l); }
    Scene = m; invalidate();
  }, err => { sceneTried = false; console.info('The new garden picture could not be loaded; the first picture is shown.', err && err.message); });
}
function loadInstall() {
  if (installTried) return;
  installTried = true;
  import('./install.js').then(m => { if (m && typeof m.installHint === 'function') { installHint = m.installHint; installer = m; invalidate(); } }, () => { installTried = false; /* no home-screen hint (yet) */ });
}
const onHome = () => { try { return !!(installer && installer.standalone()); } catch (e) { return false; } };
const installSheet = () => panel('install', t('Add {name} to my phone', { name: FIRST.en }), installer ? installer.installGuide() : '');

// The garden makes no sound.

function makeLive() {
  if (live || !Scene) return live;
  try {
    host = document.createElement('div');
    host.className = 'hb-live';
    const canvas = document.createElement('canvas');
    canvas.className = 'hb-canvas';
    host.appendChild(canvas);
    live = Scene.createGarden(canvas, { readonly: false, say: gardenWords(), tour: false, find: findToday, onMove: (item, bed) => moveThing(item, bed),
      // while arranging, the thing picked up can be made the favourite (arrangeUi)
      onHeld: item => { if (S) { S.held = item; invalidate(); } },
      // press and hold: the card that says what grew a thing (null: it goes)
      onHold: holdCard,
      // the sign in the mist opens "What comes next"; the moon shows a small label (moonTap); nothing else writes anything
      onTap: item => {
        if (!S.filming && !S.picking && !S.arrange && !S.sheet && S.screen === 'home' && item && item.type === 'next') { S.sheet = 'next'; invalidate(); }
        else if (item && item.type === 'moon') moonTap(item);
        else if (item && item.type === 'rare') moonTap(item);
        else if (item && item.type === 'view') viewTap(item);
        else if (item && item.type === 'find') foundIt(item.id);
        else if (item && item.type === 'seed') seedTap(item);
        else if (item && item.type === 'feast') feastTap(item);
      } });
    // ?sky=aurora (arc, cone, violet, ember, pearl, rose, silver) in the address shows that night sky, at once and only here
    const sky = (/[?&]sky=([a-z]+)/.exec(location.search) || [])[1]; if (sky) live.set({ night: sky, hour: 22 });
    // for testing on this computer only: the picture itself (its _fun, _framed, _spot)
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__garden = live;
    // The camera stays where the student leaves it; it drifts home after about a minute untouched (everyFew).
    const touched = () => { if (S) S.touchedAt = Date.now(); };
    canvas.addEventListener('pointerdown', touched);
    canvas.addEventListener('wheel', touched, { passive: true });
    canvas.addEventListener('keydown', touched);
    liveSig = ''; wasFull = false;
    if (window.siteBoot && !window.siteBoot.over && bootTimer) live.cover(true);      // (it is painted faster while nobody sees it)
  } catch (err) { console.warn('garden', err); live = null; host = null; Scene = null; }
  return live;
}
// A student who looks at their lessons, at Help or at a practice and comes back within a minute finds the garden as it was: it rests, out of the page and
// drawing nothing, instead of being painted anew (seconds on a phone). After that minute, or on the way to any other page, its memory is given back.
let restTimer = 0, restOfUid = '';
function restLive() {
  clearTimeout(restTimer);
  if (!live || !host || !S || S.filming || S.screen === 'visit' || !/^#\/(class|guide)(\/|$)/.test(location.hash)) return false;
  dropLake();
  try { live.stop(); if (host.parentNode) host.parentNode.removeChild(host); live.look('home', true); live._trim(); } catch (err) { console.warn(err); return false; }
  liveSig = ''; restOfUid = S.uid; restTimer = setTimeout(dropLive, 60000);
  return true;
}
function wakeLive() {
  if (live && restOfUid !== S.uid) dropLive();
  if (live && S.screen === 'home') clearTimeout(restTimer);
}
function dropLive() {
  clearTimeout(restTimer); dropLake();
  if (live) { try { live.destroy(); } catch (err) { console.warn(err); } }
  if (host && host.parentNode) host.parentNode.removeChild(host);
  live = null; host = null; liveSig = '';
}

// ----- the class garden: a bay of its own (garden/lake.js). It takes the garden's place in the page while it is looked at. -----
let Lake = null, lake = null, lakeHost = null, lakeSig = '';
const LAKE_SEEN = () => 'hl.lake.seen.' + S.uid, MINE = () => 'hl.lake.mine.' + S.uid;
const lakeNew = () => S.commons > (+store.get(LAKE_SEEN()) || 0);
function dropLake() { if (lake) { try { lake.destroy(); } catch (e) { /* fine */ } } if (lakeHost && lakeHost.parentNode) lakeHost.parentNode.removeChild(lakeHost); lake = lakeHost = null; lakeSig = ''; }
function placeLake(slot) {
  if (!(S.screen === 'visit' && S.at && S.at.common)) { if (lakeHost) dropLake(); return false; }
  if (host.parentNode) { host.parentNode.removeChild(host); try { live.stop(); } catch (e) { /* fine */ } }
  if (!Lake) { if (!S.lakeAsked) { S.lakeAsked = true; import('./garden/lake.js').then(m => { Lake = m; invalidate(); }, err => { console.warn(err); if (S) { S.lakeAsked = false; goHome(); } }); } return true; }
  const pl = placeOf(S.cg), sig = JSON.stringify([S.commons, S.lakeDay, pl, S.today]);
  if (!lake) {
    lakeHost = document.createElement('div'); lakeHost.className = 'hb-live'; const canvas = document.createElement('canvas'); lakeHost.appendChild(canvas); slot.appendChild(lakeHost);
    lake = Lake.createLake(canvas, { onTap: lakeTap }); const was = +store.get(LAKE_SEEN()) || 0; S.since = was ? Math.max(0, S.commons - was) : 0;
    lake.set({ n: S.commons, day: S.lakeDay || {}, sky: pl ? { lat: pl.lat, lon: pl.lon } : null, real: realNow() }); lakeSig = sig; lake.look({ x: -260 }); lake.start(); lake.go(90); if (S.since) lake.arrive(S.since);
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__lake = lake;
    setTimeout(() => { lookDark(); invalidate(); }, 500);
  } else if (sig !== lakeSig) { lakeSig = sig; lake.set({ n: S.commons, day: S.lakeDay || {}, sky: pl ? { lat: pl.lat, lon: pl.lon } : null }); }
  if (lakeHost.parentNode !== slot) slot.appendChild(lakeHost);
  store.set(LAKE_SEEN(), String(S.commons)); return true;
}
const firstUp = s => (lang() === 'en' ? s.charAt(0).toUpperCase() : s.charAt(0).toLocaleUpperCase(lang())) + s.slice(1);
function lakeTap(o) {
  if (!S) return; let text = '';
  if (o.type === 'lantern') text = o.hue ? t('A lantern someone in your class lit today') : t('A good deed someone in your class did today');
  else if (o.type === 'thing') { const s = LAKE.find(q => q.id === o.id); if (s && s.at) text = tn(s.at, '{name}. Your class opened this with {n} task.', '{name}. Your class opened this with {n} tasks.', { name: firstUp(nm(s.name)) }); }
  else if (o.type === 'say') text = o.text;
  if (!text) { if (S.moon) { S.moon = null; invalidate(); } return; }
  const at = Date.now(), mine = S; S.moon = { x: o.x, y: o.y, at, text }; invalidate(); setTimeout(() => { if (mine === S && S.moon && S.moon.at === at) { S.moon = null; invalidate(); } }, 4200);
}
async function lightMine(h) { S.hues = false; store.set(MINE(), S.today); invalidate(); if (!(await lantern('c' + h))) { store.set(MINE(), ''); S.hueFail = true; invalidate(); } }
// On the landscape itself stands one small button (its ring fills up until the next thing opens); everything there is to read is in its sheet.
// "Light a lantern" shows only while it can be done: a good deed ticked today and no lantern lit yet.
function lakeUi() {
  const c = lakeOf(S.commons).next, mine = store.get(MINE()) === S.today, may = !mine && tickedToday(G(), S.today), full = c ? Math.round((S.commons - c.from) / Math.max(1, c.at - c.from) * 100) : 100;
  return html`<div class="pg-ui" data-key="lakeui"><div class="pg-top"><button class="pg-pill" data-onclick="${goHome}">${icon('back')}<span>${t('My garden')}</span></button>${timePill()}</div>
    <div class="pg-foot pg-lakefoot">
      ${S.hues ? html`<div class="pg-say pg-common pg-hues" role="group" aria-label="${t('Choose a colour')}"><b>${t('Choose a colour')}</b><span class="pg-huerow">${HUES.map(([name, col], h) => html`<button type="button" aria-label="${nm(name)}" title="${nm(name)}" style="--hue:rgb(${col.join(',')})" data-onclick="${() => lightMine(h)}"></button>`)}</span></div>`
        : html`${S.hueFail ? html`<p class="pg-say">${t('That could not be saved. Check the internet connection.')}</p>` : ''}
        <button class="pg-pill pg-ourbtn" aria-haspopup="dialog" data-onclick="${openSheet('ours')}"><i class="pg-ring" style="--full:${full}%" aria-hidden="true"></i><span>${t('Our progress')}</span>${S.since ? html`<i class="pg-n" aria-label="${t('{n} new', { n: S.since })}">+${S.since}</i>` : ''}</button>
        ${may ? html`<button class="pg-pill pg-ourbtn" data-onclick="${() => { S.hues = true; S.hueFail = false; }}"><span>${t('Light a lantern')}</span></button>` : ''}`}</div></div>`;
}
// What the class has done together, what it opened and what is still to come, and how the lanterns work. Made to fit on one screen.
function oursSheet() {
  const l = lakeOf(S.commons), c = l.next, d = S.lakeDay || {}, today = Object.values(d).reduce((a, v) => a + (+v || 0), 0), list = LAKE.filter(q => q.at);
  const done = tn(+S.commons || 0, '{n} task completed together', '{n} tasks completed together', { n: '{n}' }).split('{n}'), more = c ? tn(c.left, '{n} more for {name}', '{n} more for {name}', { n: num(c.left), name: '{name}' }).split('{name}') : null;
  return panel('ours', t('Our class garden'), html`
    <div class="pg-ours"><p>${done[0]}<b>${num(S.commons)}</b>${done.slice(1).join('')}${S.since ? html` <i class="pg-new">${tn(S.since, '{n} new since your last visit', '{n} new since your last visit')}</i>` : ''}</p>
      ${c ? html`<i class="pg-gbar" aria-hidden="true"><i style="width:${Math.round((S.commons - c.from) / Math.max(1, c.at - c.from) * 100)}%"></i></i><p class="pg-oursnext">${more[0]}<b>${nm(c.name)}</b>${more.slice(1).join('')}</p>` : html`<p class="pg-oursnext">${t('Everything is open.')}</p>`}</div>
    <ul class="pg-opens">${list.map(q => { const open = S.commons >= q.at, nx = c && c.name === q.name; return html`<li class="${open ? 'open' : nx ? 'next' : ''}"><span>${lang() === 'en' ? firstUp(q.name.replace(/^the /, '')) : firstUp(nm(q.name))}</span>${open ? html`<i aria-label="${t('open')}">${icon('check')}</i>` : html`<small>${num(q.at)}</small>`}</li>`; })}</ul>
    <p class="hb-small"><b>${today ? tn(today, '{n} lantern on the water today.', '{n} lanterns on the water today.') : t('The lanterns.')}</b> ${t('Every task anyone in the class ticks today floats a lantern on the water. Tick one of yours and you can light a lantern in a colour you choose.')}</p>`, { cls: 'pg-oursheet' });
}
// What the picture is given (garden.set / garden.play).
// Ramadan's lantern path and the rest (garden/feast.js). On this computer ?feast=ramadan-23 or ?feast=hajj-4 in the address shows one.
const feast = () => { const m = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]feast=(ramadan|hajj)-(\d+)/.exec(location.search); return m ? { kind: m[1], day: +m[2] } : feastNow(S.cg); };
const FEAST_MONTH = { ramadan: 'Ramadan', hajj: 'Dhul-Hijjah' };
// "23 Ramadan" in the page's language (the day and the month's name)
const dayOfMonth = (n, month) => t('{day} {month}', { day: n, month: nm(month) });
function feastTap(item) {
  if (!S || S.sheet || S.filming || S.picking || S.arrange || S.lapse || S.welcome || S.tour >= 0) return;
  const at = Date.now(), mine = S, name = dayOfMonth(item.n, FEAST_MONTH[item.kind]);
  // in the student's own garden the stars, and a flag already raised, open the note the teacher approved (hijri.js)
  if (S.screen === 'home' && (item.id === 'stars' || (item.kind === 'hajj' && item.n <= item.day))) { S.feastNote = item.id === 'stars' ? { title: t('The last ten nights of Ramadan'), words: LAST_TEN_NOTE } : { title: item.n === item.day ? t('{day}, today', { day: name }) : name, words: SACRED_NOTES.m12 }; S.moon = S.peek = S.news = null; S.sheet = 'feast'; invalidate(); return; }
  const text = item.id === 'stars' ? t('The last ten nights of Ramadan') : item.n === item.day ? t('{day}. This is today.', { day: name }) : item.n < item.day ? name : t('{day} is still to come.', { day: name });
  S.moon = { x: +item.x || 0, y: +item.y || 0, at, text }; S.peek = null; invalidate();
  setTimeout(() => { if (mine === S && S.moon && S.moon.at === at) { S.moon = null; invalidate(); } }, 3800);
}
const feastSheet = () => panel('feast', S.feastNote.title, html`<section class="pg-sacred" ${lang() === 'en' ? '' : raw('lang="en"')}><p dir="auto">${S.feastNote.words}</p></section>`);      // the note stays in English (an Islam-teaching note)
// Said once, on the first visit after it begins.
function maybeNews() {
  if (!live || !loaded() || S.news || S.found || S.screen !== 'home' || S.sheet || S.pick || S.filming || S.picking || S.holding || S.arrange || S.welcome || S.tour >= 0 || S.lapse || S.queue.length) return;
  const f = feast(); if (!f) return;
  const part = f.kind === 'hajj' ? 'hajj' : f.day >= 21 ? 'ten' : 'ramadan', h = hijriLine(), key = 'hl.garden.feast.' + S.uid, mark = part + (h ? h.year : '');
  if (store.get(key) === mark) return; store.set(key, mark);
  S.news = { at: Date.now(), part }; invalidate(); const mine = S; setTimeout(() => { if (mine === S) { S.news = null; invalidate(); } }, 7000);
}
const NEWS = () => ({ ramadan: [t('Ramadan has begun'), t('A new lantern is lit on your path each day.')], ten: [t('The last ten nights have begun'), t('Each night lights one more golden star.')], hajj: [t('The first ten days of Dhul-Hijjah have begun'), t('A new flag goes up each day.')] });
const newsLabel = () => { const w = NEWS()[S.news.part]; return html`<div class="pg-found pg-news" data-key="news-${S.news.at}" role="status"><span><b>${w[0]}</b><small>${w[1]}</small></span></div>`; };
function liveState(g) {
  const cg = S.cg || {}, lines = arr(cg.lines).filter(x => typeof x === 'string' && x.trim()).slice(0, 8);
  const sky = cg.lat != null && cg.lon != null && isFinite(+cg.lat) && isFinite(+cg.lon) ? { lat: +cg.lat, lon: +cg.lon } : null;
  const pg = PG(g);
  // look: the student's colours (garden/looks.js); season: 'ramadan', 'eid' or '' (season.js, the teacher's setting)
  // (the view beyond the walls and the garden's own lawn come from the student's id until a view is chosen)
  return { g: pg, sky, rest: restOf(G(), ctx()), lines, now: Date.now(), look: withView(pg.look, S.uid), lawn: seedOf(S.uid), seed: seedNow(S.uid, g || G()), sparkle: sparkleOn(), season: seasonFor(cg), feast: feast(), real: realNow(), calm: cg.fair === true };
}
// the real weather at the class's place, when there is any (real-sky.js); the garden is told as soon as something new is known
const realNow = () => realSky(S.cg, () => { if (live && S) try { const r = realNow(); live.set({ real: r }); if (lake) lake.set({ real: r }); } catch (err) { console.warn(err); } });
// The garden as it was when this phone last showed it (only the picture: what grows there, its colours, the place for the sky).
// It is painted while the data is still on its way, behind the loading screen.
const LAST = 'hl.garden.last';
function lastState() { try { const o = JSON.parse(localStorage.getItem(LAST) || 'null'); return o && o.uid === S.uid && o.st && o.st.g ? o.st : null; } catch { return null; } }
function keepState(st) { try { localStorage.setItem(LAST, JSON.stringify({ uid: S.uid, st: { g: st.g, sky: st.sky, rest: st.rest, look: st.look, lawn: st.lawn, season: st.season, lines: [] } })); } catch { /* not kept */ } }
export function forgetState() { try { localStorage.removeItem(LAST); localStorage.removeItem('hl.kind'); } catch { /* fine */ } }
let before = false, bootTimer = 0;
// The loading screen goes when the picture is there and the student's data is in (or after a while in any case).
function bootWatch() {
  const boot = window.siteBoot; if (!boot || boot.over || bootTimer) return;
  const t0 = Date.now(); let ready = 0;
  bootTimer = setInterval(() => {
    if (boot.over || !S) { clearInterval(bootTimer); bootTimer = 0; if (live) live.cover(false); return; }
    const there = S.me === null || (S.me && loaded()); if (there && !ready) ready = Date.now();
    // the whole garden, down to the clouds; on a phone that needs very long, what is in view; and never longer than 20 seconds
    const since = ready ? Date.now() - ready : 0, pic = S.me === null || S.screen === 'lessons' || (sceneTried && !Scene && Date.now() - t0 > 6000) || (live && (live.complete() || (since > 11000 && live.painted())));
    if ((there && pic) || Date.now() - t0 > 20000) { clearInterval(bootTimer); bootTimer = 0; lookDark(); if (live) live.cover(false); boot.done(); }
  }, 60);
}
function sync() {
  if (!live || S.filming || !loaded()) return;
  if (S.screen === 'visit') {                                          // another garden: never kept as "my garden as it was"
    const st = visitState(), sig = 'visit' + JSON.stringify([S.at, st.g, st.sky, st.season, st.feast]); if (sig === liveSig) return; liveSig = sig;
    try { live.set(st); } catch (err) { console.warn(err); }
    return;
  }
  const st = liveState(), sig = JSON.stringify([S.graw, st.sky, st.rest, st.lines, st.g.roses, st.season, st.feast, st.seed, st.g.bed]);
  if (sig === liveSig) return;
  liveSig = sig;
  before = false; keepState(st);
  window.__gardenState = st; // for testing: what the picture was last given
  try { live.set(st); } catch (err) { console.warn(err); }
}

// After every render: the garden goes into the page's slot (or off, on another screen: drawing stops),
// and focus follows a sheet that opened or closed.
function afterRender() { if (S && S.screen !== 'home' && S.screen !== 'visit') edges(); layStone(document.querySelector('.pg'), look(), S && S.dark); placeLive(); focusFix(); frameColours(); placeTour(); placeCard(); if (live && loaded()) maybeHoldHint(); }
function placeLive() {
  if (!live || !host) return;
  const slot = document.querySelector('.pg-slot.live');
  const under = !!S.sheet && S.sheet !== 'looks'; if (live.doze) live.doze(under); if (lake) lake.doze(under);      // behind an open sheet the garden moves slowly: that saves battery
  if (slot && placeLake(slot)) return;
  if (!slot) { if (host.parentNode) { host.parentNode.removeChild(host); try { live.stop(); } catch (e) { /* fine */ } } return; }
  let moved = false;
  if (host.parentNode !== slot) { slot.appendChild(host); moved = true; }
  // the class `full` lets the picture answer taps (garden/scene.js 3.4)
  if (!wasFull) { host.classList.add('full'); wasFull = true; moved = true; }
  if (!loaded()) { const st = before ? null : lastState(); if (st) { before = true; try { live.set(Object.assign({ now: Date.now() }, st)); } catch (err) { console.warn(err); } } }
  sync();
  maybeWelcome();
  maybeTour();
  if (moved) nextFrame().then(() => { if (!live) return; try { live.resize(); live.start(); } catch (err) { console.warn(err); } });
  pump();
  maybeChoose();
  maybeNews();
}

// Focus goes into a sheet when it opens, and back to what opened it (or the menu button) when it closes.
let focusOn = '', opener = null;
function focusFix() {
  const open = S && S.me && S.screen === 'home' ? (S.pick ? 'plant' : S.sheet) : '';
  if (open === focusOn) return;
  if (open) {
    if (!focusOn) opener = document.activeElement;
    const el = document.querySelector('.pg-sheet');
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  } else if (focusOn) {
    const to = opener && opener.isConnected && opener !== document.body ? opener : document.querySelector('.pg-menu-btn');
    if (to) { try { to.focus({ preventScroll: true }); } catch (e) { to.focus(); } }
    opener = null;
  }
  focusOn = open;
}

// Two frames, so the full-screen box has its size; a hidden tab gets no frames, so a timer stands in.
const nextFrame = () => new Promise(r => { const t = setTimeout(r, 120); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); })); });
function lockScroll(on) { document.documentElement.classList.toggle('hb-locked', !!on); }
// Whatever lies over the garden is put away (before a film, choosing a bed, the welcome).
function clearOver() { S.sheet = ''; S.note = ''; S.card = null; S.holdHint = false; dropPic(); }
function toggleArrange() {
  S.arrange = !S.arrange; S.note = ''; S.sheet = '';
  try { live.arrange(S.arrange); } catch (err) { console.warn(err); }
}
async function moveThing(item, bed) {
  // the picture numbers the roses it shows from 0; the saved garden counts the hidden ones first
  let key = String(item && item.key || '');
  if (/^r\d+$/.test(key)) key = 'r' + (+key.slice(1) + hideOf(G()));
  try { if (!(await move(S.uid, key, bed))) S.note = t('That could not be moved there. Try another place.'); }
  catch (err) { console.warn(err); S.note = t('That could not be saved. Check the internet connection and try again.'); }
  invalidate();
}

// Films, in the order of 3.4, played full screen; then back to where the student was.
const ORDER = ['wake', 'tree', 'house', 'build', 'pot', 'lantern', 'fountain', 'rose', 'flowers', 'grew', 'gift', 'land', 'week'];
// Full length the first time for each kind of thing and for the big ones (a land, a fountain, the
// week, waking, the house, a lantern, a rose); shorter for an everyday tree, flowers and growing.
// Each film carries its own length (`short` on the event), so a big one stays big beside a small one.
const isShort = e => (e.type === 'tree' && !e.first) || e.type === 'flowers' || e.type === 'grew' || e.type === 'pot';
// The week's seal, shown at the end of the 'week' film (film.js asks for it): the same seal the week card shows.
function filmSeal() {
  const el = document.createElement('div');
  el.className = 'hb-filmseal';
  el.innerHTML = `${sealMark().s}<span>${t('Show this to your teacher')}</span>`;
  return el;
}
// The road's films (garden/model.js roadFilms) carry English titles: in another language the film shows the part's own name, which the class pack has.
function filmTitle(e) {
  const b = e.type === 'build' ? BUILDS.find(x => x.id === e.id) : null;
  const title = e.type === 'house' ? nm(housePart(e.stage)) : b ? nm(e.stage >= b.parts.length ? b.name : b.parts[e.stage - 1]) : e.type === 'pot' ? nm('A pot of flowers') : e.title;
  return Object.assign({}, e, { title });
}
async function playFilms(list, g, events) {
  list = list.map((e, i) => [e, i]).sort((a, b) => ORDER.indexOf(a[0].type) - ORDER.indexOf(b[0].type) || a[1] - b[1]).map(x => x[0]);
  // a rose film names the rose as the picture numbers it (hidden roses left out: see PG)
  const hide = g ? hideOf(g) : 0, roses = list.filter(e => e.type === 'rose');
  // films from several saves at once (queued): still ONE rose film, for the newest rose, saying how many
  if (roses.length > 1) {
    const n = roses.reduce((s, e) => s + (e.n || 1), 0), last = roses[roses.length - 1];
    list = list.filter(e => e.type !== 'rose' || e === last);
    last.title = roseTitle(n); last.n = n;
  }
  list = list.map(e => (e.type === 'rose' && hide ? Object.assign({}, e, { i: e.i - hide }) : e)).filter(e => e.type !== 'rose' || e.i >= 0);
  if (lang() !== 'en') list = list.map(filmTitle);
  if (list.length && live) {
    // The teacher's words (or the du'a) close only the first film of each week, the week the goals use;
    // the other films of that week end on their own title (HANDOFF.md 7.2 D). Remembered on this phone.
    const wk = weekStart(S.week) || 'none', key = 'hl.hub.line.' + S.uid, firstOfWeek = store.get(key) !== wk;
    list = list.map((e, i) => (e.line || (i === list.length - 1 && firstOfWeek) ? e : Object.assign({}, e, { line: false })));
    if (firstOfWeek) store.set(key, wk);
    // for testing: every film asked for, in order (line: the words it closes on, false when none)
    (window.__films = window.__films || []).push(...list.map(e => ({ type: e.type, i: e.i, title: e.title || '', line: e.line === false ? false : e.line || 'teacher' })));
    try { await live.play(list.map(e => Object.assign({}, e, { short: isShort(e) })), { state: liveState(g), seal: filmSeal }); } catch (err) { console.warn(err); }
  }
  liveSig = '';
  // what is not a thing in the garden (a tree kind opened, the class mosaic) still gets its card
  for (const e of events || []) if (e.keep) celebrate(e.level, { title: e.title, line: e.line });
}

// Rewards that came by themselves (homework, a recitation heard, a rose): played on the page.
// They wait while a sheet or the menu is open, or while things are being arranged.
async function pump() {
  if (!live || S.filming || S.holding || !S.queue.length || S.screen !== 'home' || S.pick || S.sheet || S.arrange || S.welcome || S.tour >= 0 || S.lapse) return;
  const mine = S, items = S.queue.splice(0);
  S.filming = true;
  clearOver();
  invalidate();
  await nextFrame();
  await playFilms([].concat(...items.map(r => r.films)), items[items.length - 1].state, [].concat(...items.map(r => r.events)));
  if (mine !== S) return;
  S.filming = false;
  invalidate();
}

// A tick that waits for the connection never locks the garden: after a few seconds the buttons are back, and the tick (it shows in the
// list) is saved by itself when the line returns; its film then waits its turn. The timer is one-off; slow.stop() says whether it came to that.
function patience(mine) {
  let slow = false;
  const tm = setTimeout(() => { if (mine !== S) return; slow = true; S.filming = false; S.holding = false; S.sheet = 'today'; invalidate(); }, 6000);
  return { stop: () => { clearTimeout(tm); return slow; } };
}
function afterSlow(r, r2) {
  if (r && r.ok) { S.tickAt = Date.now(); if (live) { S.queue.push(r); if (r2) S.queue.push(r2); pump(); } }
  invalidate(); later();
}

// "Not now" while choosing a place: nothing is saved and the goal stays unticked.
function cancelPick() { try { if (live && live.unpick) live.unpick(); } catch (err) { console.warn(err); } }

// A tick with the living garden: the tree is chosen, then its place, then it is saved, then its film.
async function plantLive(p, id) {
  const mine = S;
  S.holding = true; S.picking = true;
  celebrate('tick', { from: p.from });
  clearOver(); invalidate();
  await nextFrame();
  let bed = null;
  const pic = live;
  try { bed = await pic.pick({ type: 'tree', kind: id }); } catch (err) { console.warn(err); bed = null; }
  if (mine !== S) return;
  S.picking = false;
  if (live !== pic) bed = null;   // the page was left (the picture went away) while choosing: not planted
  if (bed == null) { S.holding = false; S.sheet = 'today'; invalidate(); later(); return; }   // not planted: the tick is not saved; back to the list
  S.filming = true; invalidate();
  let r = null, r2 = null;
  const slow = patience(mine);
  try { r = await plant(S.uid, p.goal, id, ctx(), bed); } catch (err) { console.warn(err); S.fail = t('That tick could not be saved. Check the internet connection and try again.'); }
  if (r && r.ok) { try { r2 = await settle(S.uid, ctx()); } catch (err) { console.warn(err); } }
  const wasSlow = slow.stop();
  if (mine !== S) return;
  if (wasSlow) { afterSlow(r, r2); return; }
  if (r && r.ok) {
    S.tickAt = Date.now();
    await playFilms(r.films.concat(r2 ? r2.films : []), (r2 && r2.state) || r.state, r.events.concat(r2 ? r2.events : []));
  }
  if (mine !== S) return;
  S.filming = false; S.holding = false;
  // back on the garden (a save that failed says so in Today)
  if (S.fail) S.sheet = 'today';
  invalidate();
  later();
}

// A further tick on the same day: a tree is tapped, the can pours, and then it is saved.
async function waterLive(p) {
  const mine = S, pic = live && typeof live.water === 'function' && S.screen === 'home' && !S.filming ? live : null;
  S.fail = ''; celebrate('tick', { from: p.from }); let i = -1;
  S.holding = true;
  if (pic) {
    S.watering = true; clearOver(); invalidate();
    await nextFrame();
    try { i = await pic.water(); } catch (err) { console.warn(err); i = -1; }
    if (mine !== S) return;
    S.watering = false;
    if (i == null || live !== pic) { S.holding = false; S.sheet = 'today'; invalidate(); later(); return; }      // "Not now": the tick is not saved
    S.filming = true; invalidate();
  }
  let r = null, r2 = null;
  const slow = patience(mine);
  try { r = await waterTree(S.uid, p.goal, i, ctx()); } catch (err) { console.warn(err); S.fail = t('That tick could not be saved. Check the internet connection and try again.'); }
  if (r && r.ok) { try { r2 = await settle(S.uid, ctx()); } catch (err) { console.warn(err); } }
  const wasSlow = slow.stop();
  if (mine !== S) return;
  if (wasSlow) { afterSlow(r, r2); return; }
  if (r && r.ok) {
    S.tickAt = Date.now(); const ev = r.events.concat(r2 ? r2.events : []);
    if (pic) await playFilms(r.films.concat(r2 ? r2.films : []), (r2 && r2.state) || r.state, ev); else show(ev, 'tree');
  }
  if (mine !== S) return;
  S.filming = false; S.holding = false;
  if (S.fail || qWaits() || openDeeds(weekGoals(S.goals, S.week), G(), weekStart(S.week))) S.sheet = 'today';      // more to tick: back to the list at once
  invalidate(); later();
}
const waterUi = () => html`<div class="pg-ui" data-key="waterui"><div class="pg-top">
    <button class="pg-pill" data-onclick="${() => { if (live && live.unwater) live.unwater(); }}">${icon('x')}<span>${t('Not now')}</span></button></div>
  <div class="pg-foot"><p class="pg-say">${t('Tap a tree to water it')}</p><button class="pg-pill pg-any" data-onclick="${() => { if (live && live.waterAny) live.waterAny(); }}"><span>${t('Choose one for me')}</span></button></div></div>`;

// ---------- our class garden, and visits to classmates (only to gardens their owners opened) ----------
// S.screen 'visit' with S.at = { common: true } or { uid, name }: the same living picture shows another garden, and nothing can be changed there.
const GATE = () => 'hl.garden.gate.' + S.uid, gateOn = () => store.get(GATE()) === '1';
async function setGate(on) {
  S.gateFail = ''; store.set(GATE(), on ? '1' : '0');
  try { if (on) { const g = PG(); await openGate(S.uid, S.me.name, g); S.gateSig = copyOf(g); } else { S.gateSeen = false; S.gateSig = ''; await closeGate(S.uid); } }
  catch (err) { console.warn(err); store.set(GATE(), on ? '0' : '1'); S.gateFail = t('That could not be saved. Check the internet connection and try again.'); }
  invalidate();
}
const neighbours = () => Object.entries(S.open || {}).filter(([uid, x]) => uid !== S.uid && x && x.g && x.name).map(([uid, x]) => { const g = cleanGarden(x.g); return { uid, name: String(x.name).slice(0, 24), at: +x.at || 0, raw: x.g, g, trees: g.trees.length, kinds: new Set(g.trees).size }; });
function goVisit(to) { S.at = to; S.screen = 'visit'; S.sheet = ''; S.card = S.moon = S.peek = null; liveSig = ''; invalidate(); if (live) setTimeout(() => { try { live.look({ x: 450 }); } catch (e) { /* fine */ } }, 60); }
function goHome() { S.at = null; S.hues = false; S.since = 0; S.screen = 'home'; S.card = S.moon = null; liveSig = ''; invalidate(); if (live) setTimeout(() => { try { live.look({ x: 450 }); } catch (e) { /* fine */ } }, 60); }
function visitState() {
  const st = liveState(), at = S.at || {}, x = at.common ? null : neighbours().find(n => n.uid === at.uid);
  if (!x) return Object.assign(st, { g: cleanGarden(null), look: { view: 'hills' }, lawn: 77, seed: null, rest: 0, lines: [] });
  return Object.assign(st, { g: x.g, look: withView(x.g.look, x.uid), lawn: seedOf(x.uid), seed: null, rest: 0, lines: [] });
}
function visitUi() {
  const at = S.at || {}; if (at.common) return lakeUi();
  const list = neighbours(), i = list.findIndex(n => n.uid === at.uid), x = list[i], nx = list.length > 1 ? list[(i + 1) % list.length] : null;
  return html`<div class="pg-ui" data-key="visitui"><div class="pg-top"><button class="pg-pill" data-onclick="${goHome}">${icon('back')}<span>${t('My garden')}</span></button>${timePill()}</div>
    <div class="pg-foot">${x ? html`<div class="pg-say pg-common"><b dir="auto">${t('{name}’s garden', { name: x.name })}</b><span>${treesKinds(x)}${x.g.name ? html` · <i dir="auto">“${x.g.name}”</i>` : ''}</span></div>` : html`<p class="pg-say">${t('This garden is closed now')}</p>`}
      ${nx ? html`<button class="pg-pill" data-onclick="${() => goVisit({ uid: nx.uid })}"><span>${t('Next garden')}</span></button>` : ''}
      <p class="pg-cap" ${lang() === 'en' ? '' : raw('lang="en"')}>This garden is only a reminder. The real reward is with Allah\u00A0ﷻ.</p></div></div>`;
}
// "3 trees · 2 kinds" of a classmate's garden
const treesKinds = x => `${tn(x.trees, '{n} tree', '{n} trees')} · ${tn(x.kinds, '{n} kind', '{n} kinds')}`;
const gateSwitch = () => { const on = gateOn(); return html`<label class="hb-show pg-mi pg-showrow pg-gate"><input type="checkbox" ${on ? 'checked' : ''} data-onchange="${e => setGate(e.target.checked)}"><i class="hb-sw" aria-hidden="true"></i>
        <span><b>${t('Let classmates visit mine')}</b><small>${on ? t('On: they can see your garden and your name, not what you ticked.') : t('They would see your garden and your name, not what you ticked.')}</small></span></label>${S.gateFail ? html`<p class="err">${S.gateFail}</p>` : ''}`; };
function classSheet() {
  const list = neighbours(), by = S.visitBy || 'new';
  list.sort(by === 'trees' ? (a, b) => b.trees - a.trees || b.kinds - a.kinds : by === 'kinds' ? (a, b) => b.kinds - a.kinds || b.trees - a.trees : (a, b) => b.at - a.at);
  return panel('class', t('Visit a classmate'), html`
      ${gateSwitch()}
      ${list.length > 1 ? html`<div class="seg pg-by" role="group" aria-label="${t('Order')}">${[['new', t('Newest')], ['trees', t('Most trees')], ['kinds', t('Most kinds')]].map(([k, w]) => html`<button type="button" class="${by === k ? 'on' : ''}" aria-pressed="${by === k}" data-onclick="${() => { S.visitBy = k; }}">${w}</button>`)}</div>` : ''}
      ${list.length ? html`<div class="pg-doors">${list.map(x => html`<button type="button" class="pg-gift pg-go" data-key="v${x.uid}" data-onclick="${() => goVisit({ uid: x.uid })}"><span class="pg-gart">${treeIcon(x.trees ? x.g.trees[x.trees - 1] : 'palm', !x.trees)}</span><span><b dir="auto">${x.name}</b><small>${treesKinds(x)}</small></span>${icon('next')}</button>`)}</div>`
        : html`<p class="hb-small">${gateOn() ? t('No classmate has opened a garden yet. Open gardens appear here.') : t('No classmate has opened a garden yet. Switch yours on and be the first. Open gardens appear here.')}</p>`}`);
}

// Showing my garden at the halaqah: remembered on this device; the copy online is kept up to date.
const SHOWN = () => 'hl.garden.shown.' + S.uid;
const shownOn = () => { try { return localStorage.getItem(SHOWN()) === '1'; } catch { return false; } };
function setShownFlag(on) { try { localStorage.setItem(SHOWN(), on ? '1' : '0'); } catch { /* fine */ } }
async function setShown(on) {
  S.showFail = '';
  setShownFlag(on);
  try {
    if (on) { const g = PG(); await showGarden(S.uid, S.me.name, g); S.shownSig = copyOf(g); }
    else { S.shownSeen = false; S.shownSig = ''; await hideGarden(S.uid); }
  } catch (err) { console.warn(err); setShownFlag(!on); S.showFail = t('That could not be saved. Check the internet connection and try again.'); }
  invalidate();
}
// How it is shown on the big screen (HANDOFF.md 10.2 P1.3): saved in garden/UID/when, carried by the offered copy.
// Choosing one lets the student's own picture show that light for a few seconds.
const WHEN_PICK = () => [['', t('As it is now')], ['rise', t('At sunrise')], ['set', t('At sunset')], ['night', t('At night')]];
let whenTimer = 0;
async function pickWhen(w) {
  S.showFail = '';
  const was = S.graw;
  S.graw = Object.assign({}, S.graw || {}, { when: w || null }); invalidate();
  clearTimeout(whenTimer);
  try { if (live) { live.set({ when: w || null }); if (w) { const pic = live; whenTimer = setTimeout(() => { try { pic.set({ when: null }); } catch (e) { /* fine */ } }, 5000); } } } catch (err) { /* no preview */ }
  try { await setWhen(S.uid, w); } catch (err) { console.warn(err); S.graw = was; S.showFail = t('That could not be saved. Check the internet connection and try again.'); invalidate(); }
}
// What an open or shown garden's copy holds: the garden and the name (a new name goes out too, not only a changed garden).
const copyOf = g => S.me.name + JSON.stringify(snapshot(g));
// While it is on, a changed garden is sent again (a moment later, once).
function shownLater() {
  if (!S || !S.graw || !(shownOn() || gateOn())) return;
  clearTimeout(showTimer);
  const mine = S;
  showTimer = setTimeout(() => {
    if (mine !== S || !(shownOn() || gateOn()) || S.came === undefined || S.given === undefined) return;
    const g = PG(), sig = copyOf(g);
    if (gateOn() && sig !== S.gateSig) { S.gateSig = sig; openGate(S.uid, S.me.name, g).catch(err => { console.warn(err); S.gateSig = ''; }); }
    if (!shownOn() || sig === S.shownSig) return;
    S.shownSig = sig;
    showGarden(S.uid, S.me.name, g).catch(err => { console.warn(err); S.shownSig = ''; });
  }, 1200);
}

// ---------- reasons to come back: a welcome, tomorrow, a picture, a daily reminder ----------
// All of it lives on this device (localStorage), nothing new is saved online.
const store = {
  get: k => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* fine: just not remembered */ } },
};

// The welcome: the first time a student whose garden is still empty opens the page (per account).
const WELCOMED = () => 'hl.garden.welcomed.' + S.uid;
const wait = ms => new Promise(r => setTimeout(r, ms));
function maybeWelcome() {
  if (!S || S.welcome || !live || !loaded() || S.screen !== 'home' || S.pick || S.filming || S.holding || S.picking || S.sheet || S.arrange) return;
  if (store.get(WELCOMED())) return;
  const g = G();
  if (things(g).length || g.house) { store.set(WELCOMED(), '1'); return; }   // a garden already begun needs no welcome
  store.set(WELCOMED(), '1');
  welcome();
}
async function welcome() {
  const mine = S, pic = live;
  S.welcome = 'film'; S.holding = true; S.filming = true;
  clearOver(); invalidate();
  await nextFrame();
  // If the picture does not know this film yet, it plays nothing and simply returns; a slow or stuck
  // film never holds the page for long.
  try { await Promise.race([pic.play([{ type: 'welcome', title: t('Your garden'), line: t('Every good deed you tick helps it grow.') }], { state: liveState() }), wait(20000)]); }
  catch (err) { console.warn(err); }
  if (mine !== S) return;
  liveSig = '';
  S.filming = false; S.welcome = live ? 'card' : '';
  if (!S.welcome) { S.holding = false; later(); }
  invalidate();
}
function endWelcome() {
  S.welcome = ''; S.holding = false;
  // Today opens, and the first goal glows a moment
  S.sheet = 'today'; S.point = true; invalidate(); later();
  const mine = S;
  setTimeout(() => {
    if (mine !== S) return;
    const el = document.querySelector('.hb-row.hb-point');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 350);
  setTimeout(() => { if (mine === S) { S.point = false; invalidate(); } }, 6000);
}
function welcomeCard() {
  return html`<div class="hb-welcome" data-key="welcome" role="dialog" aria-label="${t('Your garden')}">
    <div class="hb-wcard">
      <h2>${t('Your garden')}</h2>
      <ul>
        <li>${treeIcon('olive', false)}<span>${t('The first tick of a day plants a tree. Every other tick waters one.')}</span></li>
        <li>${houseIcon(7, false)}<span>${t('Homework builds your palace.')}</span></li>
        <li>${roseArt()}<span>${t('Coming to the halaqah brings a rose bush.')}</span></li>
      </ul>
      <button class="btn primary big" data-onclick="${endWelcome}">${t('Plant my first tree')}</button>
    </div>
  </div>`;
}
const roseArt = () => raw('<svg class="g-ico hb-rose" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 44V26" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M24 34c-5-1-8-4-8-7 4 0 7 2 8 7zM24 31c4-1 7-3 7-6-4 0-6 2-7 6z" class="hb-leaf"/><circle cx="24" cy="17" r="9" class="hb-bloom"/><path d="M24 11c-3 2-4 5-2 7 2 2 5 1 6-1M19 17c1 4 6 5 9 2" fill="none" stroke="rgba(0,0,0,.25)" stroke-width="1.4" stroke-linecap="round"/></svg>');

// The first-visit tour (HANDOFF.md 9.2 C): up to five small cards, one sentence each, each pointing at the
// real button with a soft ring. Once per account on this device (localStorage), after the welcome film if
// there is one, never over a film or an open sheet (films wait while it shows). "Show me around" in the
// menu plays it again. The sentences are the leader's, word for word: do not add teaching text here.
// The first card is the garden's caption ("only a reminder"): it is never translated.
// The few words the garden itself writes on its buttons, in the page's language (scene.js keeps the English, so in English nothing is given).
const gardenWords = () => (lang() === 'en' ? null : { 'Plant here': t('Plant here'), 'Place here': t('Place here'), 'Put it back': t('Put it back'), 'Tap to skip': t('Tap to skip'),
  'Drag it, or tap the lawn where it should stand': t('Drag it, or tap the lawn'), 'Tap a thing to move it': t('Tap a thing to move it'),
  'Tap a thing to move it or make it your favourite': t('Tap a thing to move it or make it your favourite') });
const TOURED = () => 'hl.garden.tour.' + S.uid;
const TOUR = [
  { at: '', text: () => 'This is your garden. It grows when you do good deeds. It is only a reminder: the real reward is with Allah\u00A0ﷻ.' },
  { at: '.pg-today-btn', text: () => t('My tasks holds your homework and the good deeds of the day. Homework builds your palace, one part at a time. The first deed you tick plants a tree, the others water your trees.') },
  { at: '.pg-time', text: () => t('The time, and the prayer whose time it is. Tap it for today’s prayer times and the Islamic date.') },
  { at: '', text: () => t('What lies beyond your garden is your choice: olive hills, the sea, the desert or snowy mountains. Tap the view to change it. Many other things answer a tap too, and each day something small is hidden in the grass.') },
  { at: '.pg-menu-btn', text: () => t('Everything else is in the menu: what comes next, the view and colours of your garden, your class, your own goals.') },
];
let tourTimer = 0;
const tourFree = () => S && live && loaded() && S.screen === 'home' && !S.welcome && !S.filming && !S.holding && !S.picking && !S.pick && !S.sheet && !S.arrange && !S.queue.length && S.tour < 0 && !S.lapse;
function maybeTour() {
  if (tourTimer || !tourFree() || !store.get(WELCOMED()) || store.get(TOURED())) return;
  // a moment first, so that a reward waiting to be given plays before the tour
  const mine = S;
  tourTimer = setTimeout(() => {
    tourTimer = 0;
    if (mine !== S || !tourFree() || S.settling || store.get(TOURED())) return;
    store.set(TOURED(), '1');
    startTour();
  }, 1600);
}
function startTour() {
  S.tourList = TOUR.filter(c => !c.at || document.querySelector(c.at));
  S.tour = 0; S.note = ''; invalidate();
}
function endTour() { S.tour = -1; S.tourList = null; invalidate(); later(); }
function nextTour() { if (S.tour + 1 >= (S.tourList || []).length) endTour(); else S.tour++; }
function tourUi() {
  const list = S.tourList || [], i = S.tour, st = list[i];
  if (!st) return '';
  const last = i === list.length - 1;
  // the layer takes every tap, so nothing opens under the card while it shows
  return html`<div class="pg-tour" data-key="tour" role="dialog" aria-modal="true" aria-label="${t('A short tour of your page')}">
    ${st.at ? html`<i class="pg-tour-ring" data-key="tr-${i}" aria-hidden="true"></i>` : ''}
    <div class="pg-tour-card ${st.at ? '' : 'mid'}" data-key="tc-${i}">
      <p ${i === 0 && !st.at && lang() !== 'en' ? raw('lang="en"') : ''}>${st.text()}</p>
      <div class="pg-tour-row"><span class="pg-tour-dots" aria-label="${t('{n} of {all}', { n: i + 1, all: list.length })}">${list.map((x, j) => html`<i class="${j === i ? 'on' : ''}"></i>`)}</span>
        ${last ? '' : html`<button type="button" class="pg-tour-skip" data-onclick="${endTour}">${t('Skip')}</button>`}
        <button type="button" class="pg-tour-next" data-onclick="${nextTour}">${last ? t('Done') : t('Next')}</button></div>
    </div>
  </div>`;
}
// After each render (and on resize): the ring goes round the button, the card beside it, focus on "Next".
function placeTour() {
  if (!S || S.tour < 0 || !S.tourList) return;
  const st = S.tourList[S.tour], card = document.querySelector('.pg-tour-card'), ring = document.querySelector('.pg-tour-ring');
  if (!st || !card) return;
  const el = st.at ? document.querySelector(st.at) : null, W = innerWidth, H = innerHeight;
  if (el && ring) {
    const r = el.getBoundingClientRect(), cw = card.offsetWidth, ch = card.offsetHeight, pad = 6;
    Object.assign(ring.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
    const top = r.top < H / 2 ? r.bottom + 18 : r.top - 18 - ch;
    Object.assign(card.style, { left: Math.max(12, Math.min(W - cw - 12, r.left + r.width / 2 - cw / 2)) + 'px', top: Math.max(12, Math.min(H - ch - 12, top)) + 'px' });
  }
  const next = card.querySelector('.pg-tour-next');
  if (next && !card.contains(document.activeElement)) { try { next.focus({ preventScroll: true }); } catch (e) { next.focus(); } }
}

// Fun touches on the page's side (HANDOFF.md 9.2 E; the rest is in garden/scene.js). Each fails silently.
// E1 "Watch a day go by" (menu, My garden): the buttons step aside; a tap on the picture or Escape stops it.
async function watchDay() {
  if (!live || typeof live.day !== 'function' || S.lapse) return;
  const mine = S, pic = live;
  S.sheet = ''; dropPic(); S.lapse = true; S.moon = null; invalidate();
  try { await Promise.race([pic.day(), wait(20000)]); } catch (err) { console.warn(err); }
  if (mine !== S) return;
  S.lapse = false; invalidate(); later();
}
function stopDay() { try { if (live && live.day) live.day(false); } catch (err) { /* fine */ } }
// E2 a tap on the moon: a small label with the Islamic date and the moon's shape in words, for a few seconds.
let moonTimer = 0;
function moonShape(phase) {
  const p = ((+phase % 1) + 1) % 1;
  return p < 0.03 || p > 0.97 ? t('New moon') : p < 0.22 ? t('Thin crescent, growing') : p < 0.28 ? t('Half moon, growing') : p < 0.47 ? t('Nearly full, growing')
    : p < 0.53 ? t('Full moon') : p < 0.72 ? t('Nearly full, waning') : p < 0.78 ? t('Half moon, waning') : t('Thin crescent, waning');
}
function moonTap(item) {
  try {
    if (!S || S.screen !== 'home' || S.sheet || S.filming || S.picking || S.arrange || S.lapse || S.tour >= 0) return;
    const h = hijriLine();
    S.moon = { x: +item.x || 0, y: +item.y || 0, text: item.say ? item.say : (h ? hText(h) + ' · ' : '') + moonShape(item.phase), at: Date.now() };
    clearTimeout(moonTimer);
    const mine = S;
    moonTimer = setTimeout(() => { if (mine === S) { S.moon = null; invalidate(); } }, 4500);
    invalidate();
  } catch (err) { /* no label */ }
}
// The small thing hidden in the grass each day (garden/play.js). Which ones were found is kept on this phone only: it is a game,
// not something earned, and nobody else sees it.
const FOUND = () => 'hl.finds.' + S.uid, dayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
function finds() { try { const o = JSON.parse(store.get(FOUND()) || '{}') || {}; return { day: +o.day || 0, got: (Array.isArray(o.got) ? o.got : []).filter(id => FINDS.some(f => f.id === id)) }; } catch { return { day: 0, got: [] }; } }
function findToday() {
  if (!S || S.screen === 'visit') return null;
  const o = finds(), day = dayNumber(), first = seedOf(S.uid) % FINDS.length; if (o.day === day) return null;
  const line = FINDS.map((f, i) => FINDS[(i * 5 + first) % FINDS.length]), next = line.find(f => !o.got.includes(f.id)) || line[day % line.length];
  return { id: next.id, day };
}
// A tap on the pot with the surprise seed says when it opens.
function seedTap(item) {
  if (!S || S.screen !== 'home' || S.sheet || S.pick || S.filming || S.picking || S.arrange || S.lapse || S.welcome || S.tour >= 0) return;
  const at = Date.now(), mine = S; S.moon = { x: +item.x || 0, y: +item.y || 0, at, text: item.left <= 1 ? t('A surprise seed. It opens on your next garden day.') : tn(item.left, 'A surprise seed. It opens after {n} more garden day.', 'A surprise seed. It opens after {n} more garden days.') }; S.peek = null; invalidate();
  setTimeout(() => { if (mine === S && S.moon && S.moon.at === at) { S.moon = null; invalidate(); } }, 4500);
}
const SPARK = 'hl.garden.sparkle', sparkleOn = () => store.get(SPARK) !== '0';
function setSparkle(on) { store.set(SPARK, on ? '1' : '0'); if (live) live.set({ sparkle: on }); invalidate(); }
let foundTimer = 0;
function foundIt(id) {
  const o = finds(), f = FINDS.find(q => q.id === id); if (!f) return;
  if (!o.got.includes(id)) o.got.push(id);
  store.set(FOUND(), JSON.stringify({ day: dayNumber(), got: o.got }));
  S.found = { id, name: f.name, n: o.got.length, at: Date.now() }; S.peek = S.moon = null; invalidate();
  clearTimeout(foundTimer); const mine = S; foundTimer = setTimeout(() => { if (mine === S) { S.found = null; invalidate(); } }, 5200);
}
const foundLabel = () => html`<div class="pg-found" data-key="found-${S.found.at}" role="status"><img src="${findPicture(S.found.id)}" alt="" width="56" height="56"><span><b>${t('You found {name}', { name: nm(S.found.name) })}</b><small>${t('{n} of {all}. Tomorrow something else is hidden.', { n: S.found.n, all: FINDS.length })}</small></span></div>`;
function findsPart() {
  const got = finds().got;
  return html`<h3 class="hb-h3">${t('Found in the grass')}</h3>
      <p class="hb-small">${t('Each day something small is hidden in your garden.')} ${got.length ? t('You have found {n} of {all}.', { n: got.length, all: FINDS.length }) : t('Look for a little glint.')}</p>
      <div class="pg-finds">${FINDS.map(f => html`<img class="${got.includes(f.id) ? 'on' : ''}" src="${findPicture(f.id)}" width="44" height="44" alt="${got.includes(f.id) ? nm(f.name) : t('not found yet')}" title="${got.includes(f.id) ? nm(f.name) : ''}">`)}</div>`;
}

// A tap on the hills, the sea or the mountains beyond the garden: a small button to choose another view.
let peekTimer = 0;
function viewTap(item) {
  if (!S || S.screen !== 'home' || S.sheet || S.pick || S.filming || S.picking || S.arrange || S.lapse || S.welcome || S.tour >= 0) return;
  S.peek = { x: +item.x || 0, y: +item.y || 0, at: Date.now() }; S.moon = null; invalidate();
  clearTimeout(peekTimer);
  const mine = S;
  peekTimer = setTimeout(() => { if (mine === S && S.peek) { S.peek = null; invalidate(); } }, 5000);
}
function peekLabel() {
  const m = S.peek, half = 72, left = Math.max(half + 8, Math.min(innerWidth - half - 8, m.x));
  return html`<button type="button" class="pg-moon pg-peek" data-key="peek-${m.at}" style="left:${left}px;top:${Math.max(110, m.y - 14)}px" data-onclick="${() => { S.peek = null; openView(); }}">${MOUNTS} ${t('Change the view')}</button>`;
}
const openSeason = () => { S.lookPart = 'season'; S.lookFail = ''; S.sheet = 'looks'; };
const openView = () => { S.lookPart = 'view'; S.lookFail = ''; S.sheet = 'looks'; };
function moonLabel() {
  const m = S.moon;
  if (!m) return '';
  const half = Math.min(140, innerWidth / 2 - 8), left = Math.max(half + 8, Math.min(innerWidth - half - 8, m.x)), below = m.y < 120;
  return html`<p class="pg-moon ${below ? 'below' : ''}" data-key="moon-${m.at}" role="status" style="left:${left}px;top:${below ? m.y + 26 : m.y - 26}px">${m.text}</p>`;
}

// Press and hold (HANDOFF.md 11.2 G1): a small card beside the thing says what it is, what grew or brought it, the
// day, and how many things that has grown here. A quick tap writes nothing. The card goes the moment the garden is
// swiped or anything else is touched (scene.js onHold(null), and cardAway below). It says only what is known: the
// words are kept in garden/UID/deed (hub.js), never in what is offered to the big screen.
const dayText = at => { const d = new Date(at), h = (() => { try { return hijriDate(d, S.cg); } catch (e) { return null; } })(); return h ? hText(h) : dayIn(d, { day: 'numeric', month: 'long', year: 'numeric' }); };
const sameWords = w => w.trim().toLowerCase();
function grewFrom(item) {
  const g = G(), hide = hideOf(g), r = road(g), w = d => nm(d.w);      // (the words a deed was kept with: a goal's title, or the garden's own, in English)
  const on = (d, how) => (d ? how(dayText(d.at)) : '');
  // how many things one deed has grown; "at least" while some trees stand from before the words were kept
  const times = d => { const n = Object.keys(g.deed).filter(k => /^p?\d+$/.test(k) && sameWords(g.deed[k].w) === sameWords(d.w)).length, all = g.trees.every((x, i) => g.deed[i]); return all ? tn(n, 'This deed has grown {n} thing in your garden.', 'This deed has grown {n} things in your garden.') : tn(n, 'This deed has grown at least {n} thing in your garden.', 'This deed has grown at least {n} things in your garden.'); };
  const parts = tn(r.built, 'Homework has built {n} part of your garden so far.', 'Homework has built {n} parts of your garden so far.');
  const part = (name, k) => (name ? (g.deed['h' + k] ? t('Newest part: {name}, by “{deed}”.', { name: lower(name), deed: w(g.deed['h' + k]) }) : t('Newest part: {name}.', { name: lower(name) })) : '');
  if (item.what === 'thing' && item.type === 'tree') {
    const kind = treeOf(g.trees[item.i] || item.kind), d = g.deed[item.i], wet = g.water[item.i] || 0, drank = wet ? ' ' + tn(wet, 'You have watered it {n} time.', 'You have watered it {n} times.') : '';
    if (d && d.w === WHY.seed) return { name: kind ? nm(kind.name) : t('A tree'), by: t('It came out of a surprise seed'), when: on(d, x => t('Opened {date}', { date: x })), count: t('Seeds come as your garden days go on.') + drank };
    return { name: kind ? nm(kind.name) : t('A tree'), by: d ? t('Grown by “{deed}”', { deed: w(d) }) : t('Grown by a good deed you ticked'), when: d ? on(d, x => t('Planted {date}', { date: x })) : t('It was planted before your garden kept the names of deeds.'), count: (d ? times(d) : tn(g.trees.length, 'Your good deeds have grown {n} tree.', 'Your good deeds have grown {n} trees.')) + drank };
  }
  if (item.type === 'lantern') { const d = g.deed['l' + item.i]; return { name: t('Lantern'), by: d ? t('Lit when your teacher heard you recite “{deed}”', { deed: w(d) }) : t('Lit when your teacher heard you recite'), when: on(d, x => t('Lit {date}', { date: x })), count: tn(g.lanterns, 'Your recitations have lit {n} lantern in your garden.', 'Your recitations have lit {n} lanterns in your garden.') }; }
  if (item.type === 'fountain') { const d = g.deed['f' + item.i]; return { name: t('Fountain'), by: t('Brought by finishing every goal of a week'), when: on(d, x => t('It began to flow {date}', { date: x })), count: tn(g.fountains, 'Full weeks have brought {n} fountain to your garden.', 'Full weeks have brought {n} fountains to your garden.') }; }
  if (item.type === 'rose') { const d = g.deed['r' + (item.i + hide)], n = Math.max(1, g.roses - hide); return { name: t('Rose bush'), by: t('Grown by coming to the halaqah'), when: on(d, x => t('The halaqah of {date}', { date: x })), count: tn(n, 'Coming to the halaqah has grown {n} rose bush in your garden.', 'Coming to the halaqah has grown {n} rose bushes in your garden.') }; }
  if (item.what === 'flowers') {
    const d = g.deed['p' + item.j], deed = d && d.w !== WHY.day;
    return { name: t('Flowers'), by: deed ? t('Grown by “{deed}”', { deed: w(d) }) : !d && g.trees.length > 399 ? t('Opened for your good deeds') : t('Opened on a day when you did every goal'), when: on(d, x => t('Opened {date}', { date: x })), count: deed ? times(d) : g.flowers === 1 ? t('Flowers have opened here once.') : tn(g.flowers, 'Flowers have opened here {n} time.', 'Flowers have opened here {n} times.') };
  }
  if (item.what === 'orn') {
    if (item.id === 'seed') return { name: t('A surprise seed'), by: t('It came for your garden days'), when: '', count: item.seed && item.seed.left > 1 ? tn(item.seed.left, 'It opens after {n} more garden day.', 'It opens after {n} more garden days.') : t('It opens on your next garden day.') };
    const x = roadOfDays(S.uid).find(q => q.id === item.id); return x ? { name: giftName(x), by: t('Opened by coming back to your deeds'), when: t('Garden day {n}', { n: x.at }), count: tn(g.days, 'Your garden has had {n} garden day so far.', 'Your garden has had {n} garden days so far.') } : null;
  }
  if (item.what === 'house') return { name: t('Your palace'), by: t('Built by your homework, part by part'), when: part(housePart(r.stage), r.stage), count: parts };
  if (item.what === 'build') { const b = r.builds[item.i]; if (!b) return null; return { name: nm(b.name), by: t('You chose it, and your homework builds it'), when: part(b.parts[b.n - 1], HOUSE_ALL + r.builds.slice(0, b.i).reduce((n, x) => n + x.n, 0) + b.n), count: parts }; }
  if (item.what === 'pot') { const d = g.deed['h' + (r.built + item.j + 1)]; return { name: t('Pot of flowers'), by: d ? t('Brought by “{deed}”', { deed: w(d) }) : t('Brought by a finished homework'), when: on(d, x => t('On {date}', { date: x })), count: tn(r.pots, 'Homework has brought {n} pot of flowers.', 'Homework has brought {n} pots of flowers.') }; }
  if (item.what === 'land') { const l = landOf(item.s); return { name: nm(l.name), by: tn(l.at, 'It opened when your garden reached {n} thing', 'It opened when your garden reached {n} things'), when: t('All your deeds together opened it.'), count: tn(total(PG(g)), 'Your garden has {n} thing now.', 'Your garden has {n} things now.') }; }      // counted as the picture counts (PG: hidden roses left out)
  return null;
}
function holdCard(item) {
  if (!S) return;
  if (!item) { cardAway(); return; }
  try {
    if (S.screen !== 'home' || S.sheet || S.pick || S.filming || S.picking || S.arrange || S.lapse || S.welcome || S.tour >= 0) return;
    const c = grewFrom(item); if (!c) return;
    S.card = Object.assign(c, { box: item.box, at: Date.now() }); S.moon = null; S.holdHint = false; store.set(HOLD_TOLD(), '1');
    invalidate();
  } catch (err) { console.warn(err); }
}
// Any touch (a button too), any key and a turned phone put the card away, and with it the labels of the moon and of the view, and the hint.
function cardAway(e) {
  if (e && e.target && e.target.closest && e.target.closest('.pg-peek')) return;      // (the label itself is tapped: it opens the views)
  if (S && (S.card || S.holdHint || S.moon || S.peek)) { S.card = null; S.holdHint = false; S.moon = S.peek = null; invalidate(); }
}
const cardUi = () => html`<div class="pg-card" data-key="card-${S.card.at}" role="status" dir="auto"><b>${S.card.name}</b><span>${S.card.by}</span>${S.card.when ? html`<small>${S.card.when}</small>` : ''}<small>${S.card.count}</small></div>`;
// After each render: beside the thing, never over it, inside the window and clear of the buttons: to its right or left
// if there is room, else above, else below; a thing too large for that keeps the side with most room.
function placeCard() {
  const el = S && S.card ? document.querySelector('.pg-card') : null; if (!el) return;
  const W = innerWidth, H = innerHeight, w = el.offsetWidth, h = el.offsetHeight, b = S.card.box, gap = 12, lo = 68, foot = document.querySelector('.pg-foot'), hi = (foot ? foot.getBoundingClientRect().top : H) - 8;
  const x0 = Math.max(0, b.x0), x1 = Math.min(W, b.x1), y0 = Math.max(0, b.y0), y1 = Math.min(H, b.y1), mx = Math.max(8, Math.min(W - w - 8, (x0 + x1 - w) / 2)), my = Math.max(lo, Math.min(hi - h, y0 + (y1 - y0) * 0.35 - h / 2));
  const tries = [[x1 + gap, my], [x0 - gap - w, my], [mx, y0 - gap - h], [mx, y1 + gap]], fits = ([x, y]) => x >= 8 && x + w <= W - 8 && y >= lo && y + h <= hi;
  const room = [W - x1, x0, y0 - lo, hi - y1], at = tries.find(fits) || (room[2] >= room[3] ? [mx, lo] : [mx, hi - h]);
  el.style.left = Math.round(at[0]) + 'px'; el.style.top = Math.round(at[1]) + 'px'; el.style.visibility = 'visible';
}
// The first time, one line teaches it: once per account on this phone, in a quiet moment, when something stands in the garden.
const HOLD_TOLD = () => 'hl.garden.holdhint.' + S.uid;
let hintTimer = 0;
const hintFree = () => tourFree() && !S.card && store.get(TOURED()) && !store.get(HOLD_TOLD()) && !document.querySelector('.pg-offer') && things(PG()).length > 0;
function maybeHoldHint() {
  if (hintTimer || S.holdHint || !hintFree()) return;
  const mine = S;
  hintTimer = setTimeout(() => {
    hintTimer = 0;
    if (mine !== S || !hintFree() || S.settling) return;
    store.set(HOLD_TOLD(), '1'); S.holdHint = true; invalidate();
    setTimeout(() => { if (mine === S && S.holdHint) { S.holdHint = false; invalidate(); } }, 9000);
  }, 2200);
}

// Tomorrow: one warm line about what the next day with a deed will bring (garden/model.js growth()).
// Trees grow on each new day something is done; never a count of days missed, never a warning.
const treeWord = id => (id === 'almond' ? t('almond tree') : id === 'cherry' ? t('cherry tree') : lower((treeOf(id) || TREES[1]).name));
function ahead(g, canDo) {
  const did = g.last === S.today;
  if (!did && !canDo) return '';
  const next = { days: g.days + 1, born: g.born };
  let grow = 0, top = 0, kinds = [];
  for (let i = 0; i < g.trees.length; i++) {
    if (g.born[i] == null) continue;
    const a = growth(g, i), b = growth(next, i);
    if (a.g === b.g && a.bloom === b.bloom && a.fruit === b.fruit) continue;
    grow++;
    if (b.stage > a.stage && b.stage >= top) { if (b.stage > top) { top = b.stage; kinds = []; } kinds.push(g.trees[i]); }
  }
  if (!grow) return '';
  // one whole sentence for each case, so that every language can build it its own way
  if (top) {
    const one = kinds.length === 1, tree = one ? treeWord(kinds[0]) : '', n = kinds.length;
    if (did) return top === 1 ? (one ? t('Come back tomorrow: your {tree} is full grown.', { tree }) : tn(n, 'Come back tomorrow: {n} of your trees is full grown.', 'Come back tomorrow: {n} of your trees are full grown.'))
      : top === 2 ? (one ? t('Come back tomorrow: your {tree} comes into blossom.', { tree }) : tn(n, 'Come back tomorrow: {n} of your trees comes into blossom.', 'Come back tomorrow: {n} of your trees come into blossom.'))
      : one ? t('Come back tomorrow: your {tree} bears fruit.', { tree }) : tn(n, 'Come back tomorrow: {n} of your trees bears fruit.', 'Come back tomorrow: {n} of your trees bear fruit.');
    return top === 1 ? (one ? t('Tick a deed today and your {tree} is full grown.', { tree }) : tn(n, 'Tick a deed today and {n} of your trees is full grown.', 'Tick a deed today and {n} of your trees are full grown.'))
      : top === 2 ? (one ? t('Tick a deed today and your {tree} comes into blossom.', { tree }) : tn(n, 'Tick a deed today and {n} of your trees comes into blossom.', 'Tick a deed today and {n} of your trees come into blossom.'))
      : one ? t('Tick a deed today and your {tree} bears fruit.', { tree }) : tn(n, 'Tick a deed today and {n} of your trees bears fruit.', 'Tick a deed today and {n} of your trees bear fruit.');
  }
  if (did) return grow === 1 ? t('Come back tomorrow and a tree will grow.') : tn(grow, 'Come back tomorrow and {n} tree will grow.', 'Come back tomorrow and {n} trees will grow.');
  return grow === 1 ? t('Tick a deed today and a tree will grow.') : tn(grow, 'Tick a deed today and {n} tree will grow.', 'Tick a deed today and {n} trees will grow.');
}

// A picture of my garden: the canvas as it is on screen, with a band at its foot. Nothing about
// the student (no name, no numbers, no ticks).
function dropPic() { if (S && S.pic && S.pic.url) { try { URL.revokeObjectURL(S.pic.url); } catch (e) { /* fine */ } } if (S) S.pic = null; }
function closeSheet() { if (S.sheet === 'notes') markSeen(); S.sheet = ''; dropPic(); }
const openSheet = name => () => { if (S.sheet === 'notes') markSeen(); S.sheet = name; };
function takePicture() {
  const cv = host && host.querySelector('canvas.hb-canvas');
  if (!cv || !cv.width || !cv.height) return;
  try {
    const w = cv.width, h = cv.height, band = Math.round(Math.max(44, Math.min(w, h) * 0.12));
    const out = document.createElement('canvas');
    out.width = w; out.height = h + band;
    const c = out.getContext('2d');
    c.drawImage(cv, 0, 0);
    if (live && live.corners) live.corners(c, w, h);      // (the darker corners lie over the canvas, not in it)
    const gr = c.createLinearGradient(0, h, 0, h + band);
    gr.addColorStop(0, '#24332e'); gr.addColorStop(1, '#16201d');
    c.fillStyle = gr; c.fillRect(0, h, w, band);
    c.fillStyle = 'rgba(232, 196, 120, .75)'; c.fillRect(0, h, w, Math.max(1, Math.round(band * 0.04)));
    const font = getComputedStyle(document.body).fontFamily || 'system-ui, sans-serif', pad = Math.round(band * 0.42);
    c.textBaseline = 'middle';
    c.fillStyle = '#fbf3e2'; c.font = `600 ${Math.round(band * 0.4)}px ${font}`; c.textAlign = 'left';
    c.fillText(G().name || t('My garden'), pad, h + band * 0.53, w * 0.7);   // the garden's name, when it has one
    c.fillStyle = 'rgba(251, 243, 226, .72)'; c.font = `600 ${Math.round(band * 0.26)}px ${font}`; c.textAlign = 'right';
    c.fillText(APP_NAME, w - pad, h + band * 0.55);
    out.toBlob(b => {
      if (!b || !S) return;
      dropPic();
      let file = null;
      try { file = new File([b], 'my-garden.png', { type: 'image/png' }); } catch (e) { file = null; }
      let share = false;
      try { share = !!(file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })); } catch (e) { share = false; }
      S.pic = { url: URL.createObjectURL(b), file, share };
      S.sheet = 'pic'; invalidate();
    }, 'image/png');
  } catch (err) { console.warn('picture', err); }
}
// The garden album (album.js): once a week a small picture is kept quietly, while the garden stands as it opens.
function keepAlbum() {
  if (!S || !S.me || S.keeping || !live || !host || !S.graw || S.set === undefined || !isOn(S.set, 'album') || S.screen !== 'home' || S.filming || S.picking || S.watering || S.arrange || S.welcome || S.holding) return;
  const g = G(), k = live.dark ? live.dark() : 0, dark = k != null && k > 0.45, cv = host.querySelector('canvas.hb-canvas');
  if (!(g.days >= 1) || !cv || !cv.width || !Album.wanted(S.uid, dark) || Date.now() - (S.touchedAt || 0) < 60000) return;
  S.keeping = true; const mine = S;
  Album.keep(S.uid, cv, g, dark, live.corners).catch(err => console.warn('album', err)).finally(() => { setTimeout(() => { mine.keeping = false; }, 60000); });
}
let albumTimer = 0;
const calmMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function openAlbum() {
  S.sheet = 'album'; S.album = null; const mine = S;
  Album.load(S.uid).then(list => { if (mine !== S) return; S.album = { list, i: Math.max(0, list.length - 1), play: false }; if (list.length > 1 && !calmMotion()) playAlbum(); invalidate(); }, () => { if (mine === S) { S.album = { list: [], i: 0, fail: true }; invalidate(); } });
}
function playAlbum() {
  const a = S.album; if (a.i >= a.list.length - 1) a.i = 0;
  a.play = true; clearInterval(albumTimer);
  albumTimer = setInterval(() => {
    if (!S || S.sheet !== 'album' || S.album !== a || !a.play) { clearInterval(albumTimer); return; }
    if (a.i < a.list.length - 1) a.i++;
    if (a.i === a.list.length - 1) { a.play = false; clearInterval(albumTimer); }
    invalidate();
  }, 1500);
}
const albumSheet = () => panel('album', t('Garden album'), Album.filmView(S.album, i => { S.album.play = false; S.album.i = i; invalidate(); }, () => { if (S.album.play) S.album.play = false; else playAlbum(); invalidate(); }), { cls: 'al-sheet' });
async function sharePic() {
  const p = S.pic;
  if (!p || !p.file) return;
  try { await navigator.share({ files: [p.file], title: t('My garden') }); }
  catch (err) { if (!err || err.name !== 'AbortError') console.warn(err); }
}
function picSheet() {
  const p = S.pic;
  if (!p) return '';
  return panel('pic', t('Picture of my garden'), html`
      <img class="hb-pic" src="${p.url}" alt="${t('A picture of my garden')}">
      <div class="hb-two">
        ${p.share ? html`<button class="btn primary" data-onclick="${sharePic}">${icon('upload')} ${t('Share')}</button>` : ''}
        <a class="btn ${p.share ? '' : 'primary'}" href="${p.url}" download="my-garden.png">${icon('download')} ${t('Save')}</a>
      </div>`, { cls: 'hb-picsheet' });
}

// A daily reminder: a calendar file with one event that repeats every day. The phone's own calendar
// does the reminding, so nothing is sent from here and the student can remove it there.
const REMIND = 'hl.garden.remind';
const two = n => String(n).padStart(2, '0');
const timeText = hm => { const [h, m] = String(hm).split(':').map(Number); const d = new Date(); d.setHours(h || 0, m || 0, 0, 0); return d.toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }); };
export function reminderFile(time, origin, now = new Date()) {
  const [h, m] = /^\d{1,2}:\d{2}$/.test(time) ? time.split(':').map(Number) : [18, 0];
  const day = `${now.getFullYear()}${two(now.getMonth() + 1)}${two(now.getDate())}`;
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const site = String(origin || '').replace(/[,;\\\r\n]/g, '');
  const id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36), name = APP_NAME.replace(/[\\,;]/g, ' ');
  const what = t('My garden ({name})', { name }).replace(/[\\,;\r\n]/g, ' '), open = t('Open your garden: {site}', { site: site + '/#/class' }).replace(/[\\,;\r\n]/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Halaqah//Garden reminder//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:garden-${id}@halaqah`, `DTSTAMP:${stamp}`, `DTSTART:${day}T${two(h)}${two(m)}00`, 'DURATION:PT15M', 'RRULE:FREQ=DAILY',
    `SUMMARY:${what}`, `DESCRIPTION:${open}`, `URL:${site}/#/class`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${what}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
function addReminder() {
  const hm = /^\d{1,2}:\d{2}$/.test(S.remindAt) ? S.remindAt : remindOf(S.set);
  try {
    const url = URL.createObjectURL(new Blob([reminderFile(hm, location.origin)], { type: 'text/calendar;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'my-garden-reminder.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    store.set(REMIND, hm);
    S.sheet = '';
  } catch (err) { console.warn('reminder', err); }
}
// In the menu: "Daily reminder" (what was added, or the offer to add one) opens its sheet.
function openRemind() { const had = store.get(REMIND); S.remindAt = had && /^\d{1,2}:\d{2}$/.test(had) ? had : remindOf(S.set); S.sheet = 'remind'; }
// The same reminder, offered once by itself as a small card above the bottom row, as soon as the garden
// has begun (after the first tick, or the first time an older garden opens). "Add" or "Not now": never again.
// It steps aside while a sheet, Colours, the tour, a film or Arrange is open (the last two have no bottom row).
const OFFERED = 'hl.garden.remindOffer';
function remindOffer(g) {
  if (store.get(OFFERED) || store.get(REMIND) || S.welcome || S.point || S.sheet || S.pick || S.tour >= 0 || !(g.days >= 1 || things(g).length || g.house)) return '';
  const done = () => { store.set(OFFERED, '1'); invalidate(); };
  return html`<section class="pg-offer" data-key="remindoffer" aria-label="${t('A daily reminder')}">
    <p class="pg-offer-t">${icon('clock')}<span><b>${t('Want a daily reminder?')}</b> ${t('It goes into this phone’s calendar.')}</span></p>
    <div class="pg-offer-row"><label class="pg-offer-time"><span>${t('At')}</span><input type="time" value="${S.remindAt}" aria-label="${t('Reminder time')}" data-oninput="${e => { S.remindAt = e.target.value; }}"></label>
      <button class="btn sm" data-onclick="${done}">${t('Not now')}</button>
      <button class="btn sm primary" data-onclick="${() => { addReminder(); done(); }}">${t('Add')}</button></div>
  </section>`;
}
function remindSheet() {
  const had = store.get(REMIND);
  return panel('remind', t('Daily reminder'), html`
      ${had ? html`<p class="hb-ok">${icon('check')} ${t('Added to your calendar · {time}', { time: timeText(had) })}</p>` : ''}
      <label class="fld"><span class="fld-l">${t('At what time?')}</span>
        <input type="time" value="${S.remindAt}" data-oninput="${e => { S.remindAt = e.target.value; }}"></label>
      <p class="hb-small">${t('Your phone’s calendar will remind you every day. To stop it, remove the event in your calendar.')}</p>
      <div class="sheet-btns"><button class="btn primary" data-onclick="${addReminder}">${icon('clock')} ${had ? t('Add it again') : t('Add to my calendar')}</button></div>`, { cls: 'hb-remsheet' });
}

// Rare moments the films show now and then; film.js records their ids in localStorage 'gd-moments'.
const MOMENTS = [
  ['stars', 'A shower of stars', '<path d="M14 9l1.6 4.4L20 15l-4.4 1.6L14 21l-1.6-4.4L8 15l4.4-1.6z" class="f"/><path d="M33 7l1 2.8 2.8 1-2.8 1-1 2.8-1-2.8-2.8-1 2.8-1z" class="f"/><path d="M30 26l1.2 3.3 3.3 1.2-3.3 1.2L30 35l-1.2-3.3-3.3-1.2 3.3-1.2z" class="f"/><path d="M22 24l-8 14M42 18l-6 10M20 6l-4 6"/>'],
  ['rainbow', 'A rainbow', '<path d="M6 36a18 18 0 0 1 36 0"/><path d="M11 36a13 13 0 0 1 26 0" class="a"/><path d="M16 36a8 8 0 0 1 16 0"/><path d="M4 38h10M34 38h10"/>'],
  ['petals', 'A wind of petals', '<path d="M5 30c10-8 22 6 38-4"/><ellipse cx="14" cy="16" rx="4" ry="2.2" transform="rotate(-30 14 16)" class="f"/><ellipse cx="28" cy="12" rx="4" ry="2.2" transform="rotate(20 28 12)" class="f"/><ellipse cx="36" cy="22" rx="3.4" ry="2" transform="rotate(-50 36 22)" class="f"/><ellipse cx="20" cy="36" rx="3.4" ry="2" transform="rotate(35 20 36)" class="f"/>'],
  ['moon', 'The great moon', '<circle cx="24" cy="22" r="12" class="f"/><circle cx="24" cy="22" r="17" class="a"/><path d="M6 40h36"/>'],
  ['lights', 'A river of lights', '<path d="M4 30c8-6 14 6 22 0s14-6 18 0"/><circle cx="10" cy="24" r="2" class="f"/><circle cx="18" cy="31" r="2" class="f"/><circle cx="27" cy="26" r="2" class="f"/><circle cx="36" cy="22" r="2" class="f"/><circle cx="22" cy="18" r="1.4" class="f"/><circle cx="40" cy="31" r="1.4" class="f"/>'],
  ['dawn', 'The first light', '<path d="M4 32h40"/><path d="M14 32a10 10 0 0 1 20 0" class="f"/><path d="M24 12v6M12 18l4 4M36 18l-4 4M6 26h5M37 26h5"/><path d="M10 38h28" class="a"/>'],
];
function seenMoments() {
  try { const v = JSON.parse(store.get('gd-moments') || '[]'); return new Set(Array.isArray(v) ? v.filter(x => typeof x === 'string') : []); } catch { return new Set(); }
}
function momentsPart() {
  const seen = seenMoments();
  const NAME = { stars: t('A shower of stars'), rainbow: t('A rainbow'), petals: t('A wind of petals'), moon: t('The great moon'), lights: t('A river of lights'), dawn: t('The first light') };
  return html`<h3 class="hb-h3">${t('Rare moments')}</h3>
    <p class="hb-small">${t('Now and then a film shows something rare.')}</p>
    <div class="hb-grid">${MOMENTS.map(([id, name, art]) => (seen.has(id)
      ? html`<div class="hb-item on hb-moment">${raw(`<svg class="hb-mo" viewBox="0 0 48 48" aria-hidden="true">${art}</svg>`)}<b>${NAME[id] || name}</b><small>${t('Seen')}</small></div>`
      : html`<div class="hb-item hb-moment"><svg class="hb-mo none" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="15"/></svg><b>${NAME[id] || name}</b><small>${t('Not seen yet')}</small></div>`))}</div>`;
}

// Homework: what is kept, and one tile on the mosaic the first time it is finished.
async function saveWork(goal, w) {
  const had = S.work[goal.gid];
  S.busy = true; S.fail = ''; invalidate();
  try {
    await db.set(C('work', S.uid, goal.gid), { ...w, at: db.now(), done: true });
    // The first time: a tile, and (for a written answer or a recitation) back to the garden to see the house grow.
    if (!(had && had.done)) {
      S.tickAt = Date.now(); addTile(S.mosaic);
      if (goal.k !== 'game') { const mine = S; setTimeout(() => { if (mine === S && S.screen === 'task') { back(false); invalidate(); } }, 700); }
    }
    return true;
  } catch (err) { console.warn(err); S.fail = t('That could not be saved. Check the internet connection and try again.'); return false; }
  finally { S.busy = false; invalidate(); }
}

// ---------- small pieces ----------

const TICK = raw('<svg class="hb-ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.6l4.3 4.3L19.2 7"/></svg>');
const lower = s => low(nm(String(s || '')));      // a name inside a sentence (class-words.js: in the page's language)
const stars = k => html`<span class="hb-stars" aria-label="${tn(k, '{n} of 3 stars', '{n} of 3 stars')}">${[1, 2, 3].map(i => html`<i class="${i <= k ? 'on' : ''}">${star()}</i>`)}</span>`;
const tilesOf = n => (S.mosaic ? Math.min(TILE_COUNT, Math.floor((Math.min(n, S.mosaic.size || 60) / (S.mosaic.size || 60)) * TILE_COUNT + 1e-9)) : 0);
const fit40 = (n, of) => (of > 40 ? [Math.round((n * 40) / of), 40] : [Math.max(0, n | 0), Math.max(0, of | 0)]);
// Back to the garden, and to the sheet the page was opened from (back(false): to the garden itself).
const back = keep => { if (/^#\/class\/lessons/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#/class'); S.screen = 'home'; S.task = null; S.ed = null; S.sheet = keep === false ? '' : S.ret || ''; S.ret = ''; window.scrollTo(0, 0); };
// A page of its own (my goals, asking, my name, making a lesson) opened from a sheet or the menu.
const goTo = (screen, prep) => () => { S.ret = S.sheet || ''; S.sheet = ''; if (prep) prep(); S.screen = screen; window.scrollTo(0, 0); };
const head = (title, onBack) => html`<header class="hb-bar"><button class="btn sm" data-onclick="${onBack || back}">${icon('back')} ${t('Back')}</button><b>${title}</b></header>`;

function tease(u) {
  if (u.kind === 'tree') return html`<b>${tn(u.left, '{n} more tree', '{n} more trees')}</b>: ${t('the {tree}', { tree: lower(u.name) })}`;
  if (u.kind === 'house') return html`<b>${t('1 more homework')}</b>: ${lower(u.name)}`;
  return html`<b>${tn(u.left, '{n} more to grow', '{n} more to grow')}</b>: ${lower(u.name)}`;
}

// ---------- the page for a member ----------

// The week at the top of Today: how much is done (goals and homework), the reward, the seal.
function weekCard(list, g, from) {
  const p = weekProgress(list, g, S.work, S.heard, S.today, from), pct = p.of ? Math.round((p.n / p.of) * 100) : 0;
  const sealed = !!(S.week && (S.sealed || g.got['week_' + S.week.id] === true)), reward = S.week && S.week.reward;
  if (!list.length) return html`<div class="pg-week empty" data-key="wk-empty"><div class="eyebrow">${star()} ${t('This week')}</div>
    <p>${t('Your teacher has not set this week’s goals yet. Your own goals and your garden are here for you meanwhile.')}</p></div>`;
  const of = t('{n} of {all} done', { n: '{n}', all: p.of }).split('{n}'), rw = reward ? t('For finishing the week: {reward}', { reward: '{reward}' }).split('{reward}') : null;
  return html`<div class="pg-week ${sealed ? 'sealed' : ''}" data-key="wk">
    <div class="pg-week-t"><span class="eyebrow">${t('This week')}</span><span>${of[0]}<b data-count="${p.n}" data-from="0" data-keep>${p.n}</b>${of.slice(1).join('')}</span></div>
    <div class="pg-bar ${p.full ? 'full' : ''}" role="img" aria-label="${t('{n} percent of this week done', { n: pct })}"><i style="width:${pct}%"></i></div>
    ${reward ? html`<p class="hb-reward">${star()} <span>${rw[0]}<b dir="auto">${reward}</b>${rw.slice(1).join('')}</span></p>` : ''}
    ${sealed ? html`<div class="hb-seal" data-key="seal">${sealMark()}<div><b>${t('Week complete')}</b><span>${t('Show this to your teacher')}</span></div></div>` : ''}
  </div>`;
}

function doRow(goal, g, from, pt) {
  const s = stateOf(goal, g, S.work, S.heard, S.today, from), dots = Math.max(goal.times, Math.min(7, s.n));
  const line = s.today ? t('Ticked today · {n} of {all} this week', { n: s.n, all: goal.times })
    : s.n >= goal.times ? (goal.times === 1 ? t('Done this week · you may tick again') : t('{n} of {all}: target reached · you may tick again', { n: s.n, all: goal.times }))
    : goal.times === 1 ? t('Once this week') : t('{n} of {all} this week', { n: s.n, all: goal.times });
  return html`<div class="hb-row ${s.today || s.done ? 'done' : ''} ${pt ? 'hb-point' : ''}" data-key="r-${goal.gid}">
    <button class="hb-tick ${s.today ? 'on' : s.done ? 'met' : ''}" aria-label="${s.today ? t('Ticked today: {title}', { title: goal.title }) : t('Tick: {title}', { title: goal.title })}" ${s.today ? raw('aria-disabled="true"') : ''}
      data-onclick="${(e, el) => { if (!s.today) askPlant(goal, e, el); }}">${s.today || s.done ? TICK : ''}</button>
    <div class="hb-rt"><b dir="auto">${goal.title}</b>${goal.own ? html`<small class="hb-mine">${t('My goal')}</small>` : ''}
      ${goal.detail ? html`<small dir="auto">${goal.detail}</small>` : ''}
      ${dots < 2 ? '' : html`<span class="hb-dots" aria-hidden="true">${Array.from({ length: dots }, (_, i) => html`<i class="${i < s.n ? 'on' : ''}"></i>`)}</span>`}
      <small>${line}</small></div>
  </div>`;
}

const LABEL = { write: () => t('Write'), game: () => t('Play'), mem: () => t('Practise') };
function hwRow(goal, pt) {
  const s = stateOf(goal, G(), S.work, S.heard, S.today, ''), w = s.w;
  const kind = nm(kindLabel(goal)), open = () => openTask(goal);
  let line = kind;
  if (s.done && goal.k === 'write') line = S.replies[goal.gid] ? t('Sent · your teacher wrote back') : t('Sent to your teacher');
  if (s.done && goal.k === 'mem') line = s.heard ? t('Your teacher heard it') : t('Ready to recite to your teacher');
  return html`<div class="hb-row hw ${s.done ? 'done' : ''} ${pt ? 'hb-point' : ''}" data-key="r-${goal.gid}">
    <span class="hb-tick ${s.done ? 'on' : 'hw'}" aria-hidden="true">${s.done ? TICK : icon(goal.k === 'game' ? 'play' : goal.k === 'mem' ? 'book' : 'pen')}</span>
    <div class="hb-rt"><b dir="auto">${goal.title}</b>
      ${s.done && goal.k === 'game' && w && w.of ? html`<small>${stars(starCount(w.n | 0, w.of | 0))} ${t('Best: {n} of {all}', { n: w.n | 0, all: w.of | 0 })}</small>` : html`<small>${line}</small>`}</div>
    <button class="btn ${s.done ? 'sm' : 'primary'} hb-go" data-onclick="${open}">${s.done ? (goal.k === 'game' ? t('Play again') : goal.k === 'mem' ? t('Practise') : t('Open')) : LABEL[goal.k]()}</button>
  </div>`;
}

// "My tasks": the homework of the week, and the good deeds to tick today (the teacher's and the student's own), on one page.
const deedsOf = (list, g) => list.filter(x => x.k === 'do').concat(isOn(S.set, 'own') ? ownGoals(g) : []);
// Question of the day (qotd.js). What was tapped is remembered on this phone only, for that day and that question.
const QPICK = () => 'hl.qotd.' + S.uid;
function qToday() {
  const x = isOn(S.set, 'qotd') ? questionOn(S.quiz) : null;
  if (!x) return null;
  const id = `|${S.quiz.at}|${x.n}|`, had = store.get(QPICK()) || '', pick = had.startsWith(id) ? +had.slice(id.length) : null;
  return { x, id, pick, ticked: !!(G().ticks[QGOAL.gid] && G().ticks[QGOAL.gid][S.today]) };
}
const qWaits = () => { const q = qToday(); return !!q && !q.ticked; };
function qCard(g) {
  const q = qToday(); if (!q) return '';
  return quizCard({ x: q.x, pick: q.pick, ticked: q.ticked, first: !tickedToday(g, S.today), choose: i => { store.set(QPICK(), q.id + i); invalidate(); }, grow: (e, el) => askPlant(QGOAL, e, el) });
}
const openDeeds = (list, g, from) => deedsOf(list, g).filter(x => { const s = stateOf(x, g, S.work, S.heard, S.today, from); return !s.today && !s.done; }).length;
const homeworkOf = list => list.filter(x => x.k !== 'do');
const hwDone = (x, g) => stateOf(x, g, S.work, S.heard, S.today, '').done;
const hwLeft = (list, g) => homeworkOf(list).filter(x => !hwDone(x, g)).length;
function todaySheet(list, g, from) {
  const doList = deedsOf(list, g);
  const rows = doList.map(x => ({ x, done: (s => s.today || s.done)(stateOf(x, g, S.work, S.heard, S.today, from)) }));
  const left = rows.filter(r => !r.done).length;
  const ordered = rows.filter(r => !r.done).concat(rows.filter(r => r.done));
  // after the welcome: the first goal still to tick is pointed at
  const pt = S.point ? ordered.find(r => !r.done) : null;
  // something still to do today (a goal to tick or homework to finish), for the line about tomorrow
  const soon = ahead(g, left > 0 || hwLeft(list, g) > 0);
  const day = dayIn(new Date(), { weekday: 'long', day: 'numeric', month: 'long' }), hd = hijriLine();
  const hw = homeworkOf(list), hwN = hwLeft(list, g), r = road(g), part = nextPart(g), due = r.choose.length > 0;
  const homework = hw.length || due || r.built ? html`<section class="pg-tk pg-tk-hw" aria-label="${t('Homework this week')}">
      <h3><span>${t('Homework this week')}</span>${hw.length ? html`<small class="${hwN ? '' : 'ok'}">${hwN ? t('{n} to do', { n: hwN }) : t('all done')}</small>` : ''}</h3>
      ${hw.length ? html`<div class="hb-rows">${hw.filter(x => !hwDone(x, g)).concat(hw.filter(x => hwDone(x, g))).map(x => hwRow(x, false))}</div>` : html`<p class="hb-empty">${t('No homework this week.')}</p>`}
      <details class="pg-builds" ${S.sheet === 'homework' || due ? 'open' : ''}><summary>${BUILT}<span><b>${t('What your homework builds')}</b><small>${due ? t('Choose what to build next') : r.done ? t('Everything is built') : t('Next: {name}', { name: r.stage === 0 ? t('the first three parts of your palace') : lower(part.name) })}</small></span>${icon('down')}</summary>${roadPart(g)}</details>
    </section>` : '';
  return panel('today', t('My tasks'), html`
    <p class="pg-date">${day}${hd ? html` · <span class="pg-hijri">${hText(hd)}</span>` : ''}</p>
    ${weekCard(list, g, from)}
    ${S.notice ? html`<div class="pg-notice" data-key="notice"><div class="eyebrow">${icon('chat')} ${t('Notice · {when}', { when: ago(S.notice.at || 0, db.now()) })}</div><p dir="auto">${S.notice.text}</p></div>` : ''}
    ${S.fail ? html`<p class="err">${S.fail}</p>` : ''}
    ${qCard(g)}
    <div class="pg-tks ${homework ? '' : 'one'}">${homework}
    <section class="pg-tk pg-tk-day" aria-label="${t('Good deeds today')}">
      <h3><span>${t('Today')}</span>${rows.length ? html`<small class="${left ? '' : 'ok'}">${left ? t('{n} to tick', { n: left }) : t('all ticked')}</small>` : ''}</h3>
      ${rows.length && !left ? html`<div class="hb-alldone" data-key="alldone">${star()}<div><b>${t('All done for today')}</b><span>${t('Well done. See you tomorrow.')}</span></div></div>` : ''}
      ${rows.length ? html`<div class="hb-rows">${ordered.map(r => doRow(r.x, g, from, r === pt))}</div>`
        : html`<p class="hb-empty">${t('Nothing to tick today.')}${isOn(S.set, 'own') ? ' ' + t('You can add a goal of your own.') : ''}</p>`}
      ${soon ? html`<p class="hb-ahead" data-key="ahead">${LEAF}<span>${soon}</span></p>` : ''}
      ${doList.length ? html`<p class="hb-small">${t('Your teacher sees which goals you finished, not which days you ticked.')}</p>` : ''}
      ${isOn(S.set, 'own') ? html`<button class="link pg-link" data-onclick="${goTo('own')}">${icon('target')} ${ownGoals(g).length ? t('My own goals') : t('Add a goal of my own')}</button>` : ''}
    </section></div>`, { cls: 'pg-today' });
}
const BUILT = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21h18M5 21V11M19 21V11M7.5 11c0-3 2-4.600 4.500-6.500 2.500 1.900 4.500 3.5 4.500 6.500zM4 11h16M12 4.500V2.500M9.500 21v-4.500a2.500 2.500 0 0 1 5 0V21"/></svg>');
const countsOf = g => ({ trees: g.trees, house: g.house, lanterns: g.lanterns, fountains: g.fountains, flowers: g.flowers, roses: g.roses, parts: g.parts });

// ---------- the road of the house: what is being built, what comes after, choosing the next building (HANDOFF.md 10.2 PART 1B) ----------

// Small pictures of the house and the buildings, drawn once each by the garden's own drawings (garden/build.js,
// garden/builds.js) in the student's colours. Until those are loaded (or if they cannot be) there is no picture, only words.
let Art = null, artTried = false;
const pics = new Map();
function loadArt() {
  if (Art || artTried) return;
  artTried = true;
  Promise.all([import('./garden/build.js'), import('./garden/builds.js')]).then(([a, b]) => { Art = { house: a.drawHouse, build: b.drawBuild }; invalidate(); }, () => { artTried = false; });
}
// id: 'house' or a building's id; stage: how much of it is built; whole: show the rest faintly
function roadPic(id, stage, whole, lookG) {
  loadArt();
  if (!Art) return html`<span class="rd-pic" aria-hidden="true"></span>`;
  const lk = lookOf(lookG), key = [id, stage, whole, LOOK_KEYS.map(k => lk[k]).join('.')].join('|');
  if (!pics.has(key)) {
    try {
      const cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = 320; cv.height = 240;
      const k = id === 'house' ? (whole > 12 ? 0.55 : 0.6) : 0.9, one = n => { if (!n) return; c.setTransform(k, 0, 0, k, 160, 222); if (id === 'house') Art.house(c, { stage: n, reveal: 1, t: 0, night: 0, look: lk }); else Art.build(c, id, { stage: n, reveal: 1, t: 0, night: 0, look: lk }); };
      if (whole > stage) { c.globalAlpha = 0.2; one(whole); c.globalAlpha = 1; }
      one(stage);
      pics.set(key, cv.toDataURL());
    } catch (err) { console.warn(err); pics.set(key, ''); }
  }
  return pics.get(key) ? html`<img class="rd-pic" src="${pics.get(key)}" alt="">` : html`<span class="rd-pic" aria-hidden="true"></span>`;
}
// What is being built now, what comes after it, and how much is built in all.
function roadPart(g) {
  const r = road(g), due = r.choose.length > 0;
  const now = r.stage < 12 ? { id: 'house', name: t('Your palace'), parts: HOUSE, n: r.house, stage: r.house, whole: 12 }
    : r.second < SECOND.length ? { id: 'house', name: t('Your palace, the second chapter'), parts: SECOND, n: r.second, stage: r.stage, whole: HOUSE_ALL }
    : r.now ? { id: r.now.id, name: nm(r.now.name), parts: r.now.parts, n: r.now.n, stage: r.now.n, whole: r.now.of } : null;
  const left = BUILDS.length - r.builds.length, done = (r.stage >= HOUSE_ALL ? [t('Your palace')] : []).concat(r.builds.filter(b => b.n >= b.of).map(b => nm(b.name))), next = nextPart(g);
  const after = r.stage < 12 ? t('After this, a second chapter for your palace, then buildings that you choose.')
    : r.second < SECOND.length ? t('After this, you choose a new building for your garden.')
    : now ? (left ? tn(left, 'After this, you choose the next building. {n} more to come.', 'After this, you choose the next building. {n} more to come.') : t('After this, every homework brings a pot of flowers.')) : '';
  const built = tn(r.all, '{n} of {all} part', '{n} of {all} parts', { n: '{n}', all: r.all }).split('{n}');
  return html`<section class="pg-road" data-key="road" aria-label="${t('What homework builds')}">
    ${due ? html`<div class="rd-due" data-key="rd-due"><b>${t('Choose what to build next')}</b>
      <span>${r.waiting ? tn(r.waiting, '{n} part is waiting, and will be built as soon as you choose.', '{n} parts are waiting, and will be built as soon as you choose.') : t('Your next homework will begin it.')}</span>
      <button class="btn primary" data-onclick="${openSheet('choose')}">${star()} ${t('Choose')}</button></div>` : ''}
    ${now ? html`<div class="rd-now" data-key="rd-now">${roadPic(now.id, now.stage, now.whole, g.look)}
      <div><b>${now.name}</b><span>${tn(now.parts.length, '{n} of {all} part built', '{n} of {all} parts built', { n: now.n, all: now.parts.length })}</span><span class="rd-next">${t('Next homework:')} <b>${r.stage === 0 ? t('the first three parts') : lower(next.name)}</b></span></div></div>
      <ol class="rd-parts">${now.parts.map((p, i) => html`<li class="${i < now.n ? 'on' : i === now.n || (r.stage === 0 && i < 3) ? 'nx' : ''}">${i < now.n ? TICK : ''}${nm(p)}</li>`)}</ol>` : ''}
    ${r.done ? html`<p class="rd-all">${star()} <span><b>${t('Everything is built.')}</b> ${r.pots ? t('Every homework now brings a small pot of flowers: {n} so far.', { n: r.pots }) : t('Every homework now brings a small pot of flowers.')}</span></p>` : ''}
    ${after ? html`<p class="hb-small">${after}</p>` : ''}
    <div class="rd-sum"><span>${t('Built in all')}</span><span>${built[0]}<b>${r.built}</b>${built.slice(1).join('')}</span></div>
    <div class="pg-bar ${r.done ? 'full' : ''}" role="img" aria-label="${tn(r.all, '{n} of {all} part built', '{n} of {all} parts built', { n: r.built, all: r.all })}"><i style="width:${Math.round((r.built / r.all) * 100)}%"></i></div>
    ${done.length ? html`<p class="rd-done">${done.map(n => html`<span>${TICK}${n}</span>`)}</p>` : ''}
  </section>`;
}
// Choosing the next building. A part of it that was waiting is built at once, with its film.
function chooseSheet(g) {
  const r = road(g);
  return panel('choose', t('What will you build next?'), html`
    <p class="hb-small">${r.waiting ? tn(r.waiting, '{n} part is waiting to be built.', '{n} parts are waiting to be built.') + ' ' : ''}${t('Choose one. You can build the others after it.')}</p>
    ${S.fail ? html`<p class="err">${S.fail}</p>` : ''}
    <div class="rd-choose">${BUILDS.filter(b => r.choose.indexOf(b.id) >= 0).map(b => html`<button class="rd-build" data-key="rb-${b.id}" ${S.busy ? 'disabled' : ''} data-onclick="${() => pickBuild(b.id)}">
      ${roadPic(b.id, b.parts.length, 0, g.look)}<span><b>${nm(b.name)}</b><small>${nm(b.say)}</small><small class="rd-n">${tn(b.parts.length, '{n} homework', '{n} homeworks')}</small></span></button>`)}</div>`, { cls: 'pg-choose' });
}
async function pickBuild(id) {
  if (S.busy) return;
  const mine = S;
  S.busy = true; S.fail = ''; invalidate();
  try {
    const r = await chooseBuild(S.uid, id, ctx());
    if (mine !== S) return;
    S.sheet = 'homework';                                               // it shows what was chosen and what the next homework builds
    if (r.films.length) { if (live) { S.sheet = ''; S.queue.push(r); } }
  } catch (err) { console.warn(err); S.fail = t('That could not be saved. Check the internet connection and try again.'); }
  finally { mine.busy = false; invalidate(); }
}
// When a choice is due, the sheet opens by itself: once for each part that came since (remembered on this phone).
function maybeChoose() {
  if (!live || !loaded() || S.screen !== 'home' || S.sheet || S.pick || S.filming || S.picking || S.holding || S.settling || S.arrange || S.welcome || S.tour >= 0 || S.lapse || S.queue.length) return;
  const g = G(), key = 'hl.hub.choose.' + S.uid;
  if (!road(g).choose.length || store.get(key) === String(g.parts)) return;
  store.set(key, String(g.parts)); S.sheet = 'choose'; invalidate();
}

// ---------- what lies on the garden ----------

const MENU = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>');
const LEAF = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V11"/><path d="M12 12c-4 0-7-3-7-7 4 0 7 3 7 7zM12 14c3 0 6-2 6-6-3 0-6 2-6 6z"/></svg>');

// The time and the prayer whose time it is, top right in every garden: a tap opens today's prayer times.
// The prayer's name on the time line (prayer.js prayerLine: "Dhuhr" or "Dhuhr 12:38"), in the page's language.
const prayName = line => (line.now && PRAY_LABEL[line.now] ? line.name.replace(PRAY_LABEL[line.now], nm(PRAY_LABEL[line.now])) : line.name);
const timePill = () => { const line = prayerLine(new Date(), S.cg), sacred = sacredDot(), pn = prayName(line);
  return html`<button class="pg-pill pg-time ${S.glowAt && Date.now() - S.glowAt < 6000 ? 'pg-glow' : ''}" data-key="time-${S.glowAt}" aria-haspopup="dialog" aria-label="${line.name ? t('{time}. Prayer times', { time: `${line.clock} · ${pn}` }) : t('{time}. Prayer times', { time: line.clock })}${sacred ? ' ' + t('(something new)') : ''}" data-onclick="${openSheet('pray')}"><b dir="auto">${line.clock}</b>${line.name ? html`<span class="pg-sep" aria-hidden="true">·</span><span>${pn}</span>` : ''}${sacred ? html`<i class="pg-dot" aria-hidden="true"></i>` : ''}</button>`; };
// The garden as it is day to day: the menu button, the time and prayer line, one row of buttons,
// the reminder offer (once) and the caption. Small glass pills that read over any sky.
function gardenUi(g, list, from) {
  const todo = openDeeds(list, g, from) + hwLeft(list, g) + (road(g).choose.length > 0 ? 1 : 0) + (qWaits() ? 1 : 0);
  const fresh = hasNew();
  return html`<div class="pg-ui" data-key="ui">
    <div class="pg-top">
      <button class="pg-pill pg-round pg-menu-btn" aria-label="${fresh ? t('Menu (something new from your class)') : t('Menu')}" aria-haspopup="dialog" data-onclick="${() => { S.fold = ''; openSheet('menu')(); }}">${MENU}${fresh ? html`<i class="pg-dot" aria-hidden="true"></i>` : ''}</button>
      ${timePill()}
    </div>
    <div class="pg-foot">
      ${remindOffer(g)}
      ${S.holdHint ? html`<p class="pg-say pg-holdhint" data-key="holdhint" role="status">${t('Press and hold anything to see what grew it')}</p>` : ''}
      <nav class="pg-row" aria-label="${t('My day')}">
        <button class="pg-pill pg-today-btn" aria-haspopup="dialog" data-onclick="${openSheet('today')}"><span>${t('My tasks')}</span>${todo ? html`<i class="pg-n" aria-label="${t('{n} to do', { n: todo })}">${todo}</i>` : ''}</button>
      </nav>
      <p class="pg-cap" ${lang() === 'en' ? '' : raw('lang="en"')}>This garden is only a reminder. The real reward is with Allah\u00A0ﷻ.</p>
    </div>
  </div>`;
}
// Arranging: only "Done" and what to do (the picture says what to tap at its foot). While a thing is
// picked up, "My favourite" makes it the favourite (or stops it being one): HANDOFF.md 10.2 P1.2.
const HEART = raw('<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.5 7.8 3.6 4.5 7 4.5c2.1 0 3.6 1.1 5 3 1.4-1.9 2.9-3 5-3 3.4 0 5.5 3.3 4.3 6.6-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>');
const favKey = held => { const k = String(held && held.key || ''); return /^r\d+$/.test(k) ? 'r' + (+k.slice(1) + hideOf(G())) : k; };   // roses: saved numbering (see moveThing)
async function toggleFav() {
  const h = S.held;
  if (!h) return;
  const key = favKey(h), on = G().fav === key;
  const was = S.graw;
  S.graw = Object.assign({}, S.graw || {}, { fav: on ? null : key }); S.note = on ? '' : t('This is your favourite now. It has a ring of flowers, and at the halaqah the big screen begins with it.');
  invalidate();
  try { await setFav(S.uid, on ? '' : key); } catch (err) { console.warn(err); S.graw = was; S.note = t('That could not be saved. Check the internet connection and try again.'); invalidate(); }
}
const arrangeUi = () => { const h = S.held, fav = !!(h && G().fav === favKey(h)); return html`<div class="pg-ui" data-key="arrange"><div class="pg-top">
    <button class="pg-pill on" aria-pressed="true" data-onclick="${toggleArrange}">${icon('check')}<span>${t('Done')}</span></button>
    ${h && /^o/.test(h.key) ? html`<span class="pg-say">${t('Drag it, or tap the lawn')}</span>` : h ? html`<button class="pg-pill pg-fav-btn" aria-pressed="${fav}" data-onclick="${toggleFav}">${HEART}<span>${t('My favourite')}</span></button>` : html`<span class="pg-say">${t('Arranging my garden')}</span>`}</div>
    ${S.note ? html`<p class="pg-note" role="status">${S.note}</p>` : ''}</div>`; };
// Choosing where to plant: "Not now" (the tick is not saved) and what to do.
const pickUi = () => html`<div class="pg-ui" data-key="pickui"><div class="pg-top">
    <button class="pg-pill" data-onclick="${cancelPick}">${icon('x')}<span>${t('Not now')}</span></button>
    <span class="pg-say">${t('Drag it, or tap the lawn')}</span></div></div>`;

// What is longer than a sheet is laid on leaves to turn (pages.js); these sheets have a frame of their own.
const WHOLE = new Set(['menu', 'pic', 'album', 'looks', 'pray', 'sacred', 'ours', 'lang']);
// Every sheet and the menu share one frame: it rises from the bottom on a phone (the garden stays in
// view above it) and is a panel of at most 480 px on a wide screen. A tap outside, the close button
// or Escape closes it.
function panel(key, title, body, o = {}) {
  const close = o.close || closeSheet;
  return html`<div class="pg-over ${o.light ? 'light' : ''} ${o.ocls || ''}" data-key="ov-${key}" data-onclick="${(e, el) => { if (e.target === el) close(); }}">
    <section class="pg-sheet ${o.cls || ''}" role="dialog" aria-modal="true" aria-labelledby="pgh-${key}" tabindex="-1" data-sheet="${key}">
      <header class="pg-sh"><h2 id="pgh-${key}">${title}</h2><button class="pg-x" type="button" aria-label="${t('Close')}" data-onclick="${close}">${icon('x')}</button></header>
      ${largeLetters() || WHOLE.has(key) ? html`<div class="pg-sb" data-key="sb-${key}">${body}</div>` : leaves('sh-' + key, body, 'one insheet', 'pg-sb')}
    </section>
  </div>`;
}

// The menu: everything that is not needed every day. The four things used most stand open; the rest is in four
// folds of things that belong together (one open at a time), so that the closed menu fits on a phone without scrolling.
function foldMenu(key) {
  S.fold = S.fold === key ? '' : key; S.looks = false; S.signOut = false;
  if (S.fold) setTimeout(() => { const e = document.querySelector('.pg-fold.on'); if (e) e.scrollIntoView({ block: 'nearest' }); }, 60);
}
function menuSheet(g) {
  const shown = shownOn(), had = store.get(REMIND), mine = ownGoals(g).length, fresh = hasNew();
  const item = (ic, label, fn, note, extra, typed) => html`<button class="pg-mi" type="button" data-onclick="${fn}">${ic}<span><b>${label}</b>${note ? html`<small ${typed ? raw('dir="auto"') : ''}>${note}</small>` : ''}</span>${extra || ''}${icon('next')}</button>`;
  const fold = (key, ic, label, note, body, extra) => { const on = S.fold === key; return html`<div class="pg-fold ${on ? 'on' : ''}" data-key="fold-${key}">
      <button class="pg-mi pg-fh" type="button" aria-expanded="${on}" data-onclick="${() => foldMenu(key)}">${ic}<span><b>${label}</b><small>${note}</small></span>${extra || ''}${icon('down')}</button>
      ${on ? html`<div class="pg-group" role="group" aria-label="${label}">${body()}</div>` : ''}</div>`; };
  const join = () => { stayHome(); location.hash = '#/'; };
  return panel('menu', t('Menu'), html`
    <div class="pg-group pg-first">
      ${item(icon('play'), t('Join a lesson'), join)}
      ${item(LEAF, t('What comes next'), openSheet('next'))}
      ${live && isOn(S.set, 'lake') ? item(LAKEI, t('Our class garden'), () => goVisit({ common: true }), '', lakeNew() ? html`<span class="hb-new">${t('New')}</span>` : '') : ''}
      ${live && isOn(S.set, 'visit') ? item(DOOR, t('Visit a classmate'), openSheet('class'), gateOn() ? t('They can visit yours too') : t('Let them visit yours, too')) : ''}
    </div>
    ${fold('class', icon('chat'), t('My class'), isOn(S.set, 'ask') || isOn(S.set, 'make') ? t('Notices, questions, lessons') : t('From your teacher'), () => html`
      ${item(icon('chat'), t('Notices and answers'), openSheet('notes'), '', fresh ? html`<span class="hb-new">${t('New')}</span>` : '')}
      ${isOn(S.set, 'ask') ? item(icon('pen'), t('Ask my teacher'), goTo('ask')) : ''}
      ${isOn(S.set, 'make') ? item(icon('book'), t('Make a lesson'), goTo('lessons')) : ''}
      ${S.mosaic ? item(MOSAIC, t('Our class mosaic'), openSheet('mosaic'), tn(S.mosaic.size || 60, '{n} of {all} tile', '{n} of {all} tiles', { n: Math.min(S.n, S.mosaic.size || 60), all: S.mosaic.size || 60 })) : ''}
      <label class="hb-show pg-mi pg-showrow"><input type="checkbox" ${shown ? 'checked' : ''} data-onchange="${e => setShown(e.target.checked)}"><i class="hb-sw" aria-hidden="true"></i>
        <span><b>${t('Show my garden at the halaqah')}</b><small>${shown ? t('On: your teacher can put it on the big screen.') : t('Your teacher may put it on the big screen. What you ticked stays private.')}</small></span></label>
      ${live && shown ? html`<div class="pg-showwhen" role="group" aria-label="${t('Show it')}"><span>${t('Show it')}</span><div class="seg">${WHEN_PICK().map(([w, label]) => html`<button type="button" class="${(g.when || '') === w ? 'on' : ''}" aria-pressed="${(g.when || '') === w}" data-onclick="${() => pickWhen(w)}">${label}</button>`)}</div></div>` : ''}
      ${S.showFail ? html`<p class="err">${S.showFail}</p>` : ''}`, fresh ? html`<span class="hb-new">${t('New')}</span>` : '')}
    ${fold('garden', TREEI, t('My garden'), t('Name, view, arrange, picture'), () => html`
      ${item(icon('pen'), t('Name my garden'), goTo('gname', () => { S.gname = g.name || ''; S.gnamed = ''; }), g.name ? `“${g.name}”` : t('For a small sign on the lawn'), '', !!g.name)}
      ${item(MOUNTS, t('View and colours'), openView, t('Hills, sea or mountains, and your colours'))}
      ${item(SEASONI, t('Season'), openSeason, t('Spring, summer, fall or winter'))}
      ${live ? item(icon('grid'), t('Arrange'), toggleArrange, t('Move things, or choose your favourite')) : ''}
      ${live ? item(icon('image'), t('Picture of my garden'), takePicture, t('To keep or share')) : ''}
      ${isOn(S.set, 'album') ? item(ALBUMI, t('Garden album'), openAlbum, t('A picture every week, like a short film')) : ''}
      ${live && typeof live.day === 'function' ? item(SUN, t('Watch a day go by'), watchDay, t('From dawn to night in a few seconds')) : ''}
      <label class="hb-show pg-mi pg-showrow"><input type="checkbox" ${sparkleOn() ? 'checked' : ''} data-onchange="${e => setSparkle(e.target.checked)}"><i class="hb-sw" aria-hidden="true"></i>
        <span><b>${t('Sparkles')}</b><small>${t('Small lights when you tap things')}</small></span></label>`)}
    ${fold('day', icon('clock'), t('My day'), t('Goals and daily reminder'), () => html`
      ${isOn(S.set, 'own') ? item(icon('target'), t('My own goals'), goTo('own'), mine ? t('{n} of {all}', { n: mine, all: MAX_OWN }) : t('Up to three, private to you')) : ''}
      ${item(icon('clock'), t('Daily reminder'), openRemind, had ? t('Added · {time}', { time: timeText(had) }) : t('In this phone’s calendar'))}`)}
    ${fold('set', GEAR, t('Settings'), t('My name, colours, help, sign out'), () => html`
      ${offers().length ? html`<button class="pg-mi" type="button" aria-haspopup="dialog" data-onclick="${openSheet('lang')}">${icon('globe')}<span><b>${t('Language')}</b><small lang="${lang()}" dir="${dirOf(lang())}">${nameOf(lang())}</small></span>${icon('next')}</button>` : ''}
      ${item(icon('pen'), t('My name'), goTo('name', () => { S.name = myName(); S.named = ''; }), myName(), '', true)}
      ${item(SWATCH, t('Menu colours'), () => { S.looks = !S.looks; if (S.looks) setTimeout(() => { const e = document.querySelector('.pg-looks'); if (e) e.scrollIntoView({ block: 'nearest' }); }, 60); }, t('This menu and the garden’s buttons'))}
      ${S.looks ? html`<div class="sp-looks pg-looks" role="group" aria-label="${t('Menu colours')}">${CORE.map(k => [k, THEMES[k]]).map(([k, th]) => html`<button type="button" class="sp-look ${look() === k ? 'on' : ''}" style="${themeArt(k)}" title="${th.name}" aria-label="${t('{name} colours', { name: th.name })}" aria-pressed="${look() === k}" data-onclick="${() => setLook(k)}"></button>`)}</div>` : ''}
      ${lettersRow('hb-show pg-mi pg-showrow')}${fullRow('hb-show pg-mi pg-showrow')}
      <label class="hb-show pg-mi pg-showrow"><input type="checkbox" ${strength.saving ? 'checked' : ''} data-onchange="${e => { strength.save(e.target.checked); invalidate(); }}"><i class="hb-sw" aria-hidden="true"></i>
        <span><b>${t('Save battery')}</b><small>${t('The gardens move a little less smoothly')}</small></span></label>
      ${live ? item(star(), t('Show me around'), () => { S.sheet = ''; dropPic(); startTour(); }) : ''}
      ${installer && !onHome() ? item(PHONE, t('Add {name} to my phone', { name: FIRST.en }), openSheet('install')) : ''}
      ${S.signOut ? html`<div class="pg-mi pg-confirm"><span><b>${t('Sign out?')}</b></span><button class="btn sm" data-onclick="${async () => { await db.auth.signOut(); forgetState(); location.hash = '#/'; }}">${t('Yes, sign out')}</button><button class="btn sm" data-onclick="${() => { S.signOut = false; }}">${t('Stay')}</button></div>`
        : item(icon('back'), t('Sign out'), () => { S.signOut = true; })}
      ${mayLeave() ? item(icon('trash'), t('Delete my account'), () => { closeSheet(); return leaveNow(); }) : ''}`)}
    ${db.auth.leader() ? html`<div class="pg-group"><a class="pg-mi" href="#/lead">${icon('board')}<span><b>${t('Teacher dashboard')}</b></span>${icon('next')}</a></div>` : ''}
    `, { cls: 'pg-menu', ocls: 'pg-menu-over' });
}
const TREEI = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-8M8 21h8M12 3a5 5 0 0 1 4.6 7A4 4 0 0 1 15 17H9a4 4 0 0 1-1.6-7A5 5 0 0 1 12 3z"/></svg>');
const LINED = d => raw(`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`);
const SEASONI = LINED('<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15M4 21c2-5 5-8 9-10"/>');
const LAKEI = LINED('<path d="M12 15v-5M12 2.5c-3.8 0-6.5 2-6.5 4.6S8 11 12 11s6.5-1.3 6.5-3.9S15.8 2.500 12 2.500zM3 17.500c1.500-1.300 3-1.300 4.500 0s3 1.300 4.500 0 3-1.300 4.500 0 3 1.300 4.500 0M7 21.300c1.700-1 3.300-1 5 0s3.300 1 5 0"/>'), DOOR = LINED('<path d="M5 21V10a7 7 0 0 1 14 0v11M3 21h18M12 4v17M9.5 13v2M14.5 13v2"/>'), PHONE = LINED('<rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M12 7v7M9 11l3 3 3-3M10.5 18.5h3"/>');
const GEAR = LINED('<path d="M10.11 5.16L10.38 2.54L13.62 2.54L13.89 5.16L15.5 5.82L17.54 4.16L19.84 6.46L18.18 8.5L18.84 10.11L21.46 10.38L21.46 13.62L18.84 13.89L18.18 15.5L19.84 17.54L17.54 19.84L15.5 18.18L13.89 18.84L13.62 21.46L10.38 21.46L10.11 18.84L8.5 18.18L6.46 19.84L4.16 17.54L5.82 15.5L5.16 13.89L2.54 13.62L2.54 10.38L5.16 10.11L5.82 8.5L4.16 6.46L6.46 4.16L8.5 5.82z"/><circle cx="12" cy="12" r="3.1"/>');
const MOSAIC = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2l3 5-3 5-3-5z"/><path d="M12 12l3 5-3 5-3-5z"/><path d="M2 12l5-3 5 3-5 3z"/><path d="M12 12l5-3 5 3-5 3z"/></svg>');
const ALBUMI = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/><path d="M6 18l4-5 3 3.5 1.5-1.5L17 18"/></svg>');
const SUN = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 6v3M5.6 9.6l2 2M18.4 9.6l-2 2"/></svg>');
const SWATCH = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><circle cx="17" cy="17" r="4"/></svg>');

// The Islamic date (hijri.js; null when this browser lacks the calendar), and the built-in note for a
// sacred month: shown in the prayer times sheet, with a dot on the time line until it is opened once that month.
const hijriLine = () => { try { return hijriDate(new Date(), S.cg); } catch (err) { return null; } };
// "5 Rajab 1448" (hijri.js h.text) in the page's language
const SACRED_SEEN = () => 'hl.garden.sacred.' + S.uid;
function sacredNow() { try { return sacredNote(hijriLine()); } catch (err) { return null; } }
const sacredDot = () => { const w = sacredNow(); return !!(w && store.get(SACRED_SEEN()) !== w.mark); };
// In a sacred month the whole sheet of prayer times wears a golden band with the name of the month, and under the times a way to its note.
function sacredBand(h) {
  const w = h ? sacredNote(h) : null; if (!w) return '';
  if (store.get(SACRED_SEEN()) !== w.mark) store.set(SACRED_SEEN(), w.mark);
  return html`<div class="pg-holy"><b>${nm(h.name)}</b><span>${hText(h)} · ${lang() === 'en' ? 'one of the four sacred months' : html`<span lang="en">one of the four sacred months</span>`}</span></div>`;
}
const sacredMore = h => (h && sacredNote(h) ? html`<button type="button" class="pg-holymore" data-onclick="${openSheet('sacred')}"><span>${t('Learn more about the holy month of {month}', { month: nm(h.name) })}</span>${icon('next')}</button>` : '');
// The note of the month (hijri.js, approved words), on one screen: the letters go by the size of the screen.
function sacredSheet() {
  const h = hijriLine(), w = h ? sacredNote(h) : null; if (!w) { S.sheet = 'pray'; return praySheet(); }
  return panel('sacred', nm(h.name), html`<div class="pg-holytext" ${lang() === 'en' ? '' : raw('lang="en"')}><p dir="auto">${w.words}</p>${w.why ? html`<h3>The four sacred months</h3><p dir="auto">${w.why}</p>` : ''}</div>
    <button type="button" class="btn sm pg-holyback" data-onclick="${openSheet('pray')}">${icon('back')}<span>${t('Prayer times')}</span></button>`, { cls: 'pg-holysheet pg-holynote' });
}
// Today's prayer times, the one now marked. Worked out on this phone (prayer.js).
function praySheet() {
  const pl = placeOf(S.cg), set = cleanPray(S.cg && S.cg.pray), now = new Date(), h = hijriLine();
  const w = sacredBand(h), cls = `pg-pray${w ? ' pg-holysheet' : ''}`, date = html`${w}<p class="pg-date">${dayIn(now, { weekday: 'long', day: 'numeric', month: 'long' })}${h && !w ? html` · <b class="pg-hijri">${hText(h)}</b>` : ''}</p>`;
  if (!pl || !set.show) return panel('pray', t('Prayer times'), html`${date}<p class="hb-small">${!pl ? t('Prayer times show here once your teacher has set the class’s place.') : t('Your teacher has switched prayer times off for the class.')}</p>${sacredMore(h)}`, { cls });
  const tm = prayerTimes(now, pl.lat, pl.lon, set), c0 = prayerNow(now, pl.lat, pl.lon, set);
  // marked only when it is one of the times listed (before Fajr, the Isha that began yesterday is not)
  const cur = c0 && (c0.next || (tm[c0.name] && tm[c0.name] <= now)) ? c0 : null;
  return panel('pray', t('Prayer times'), html`
    ${date}
    <ul class="pg-times">${PRAY_TIMES.map(k => html`<li class="${cur && cur.name === k ? (cur.next ? 'next' : 'on') : ''} ${k === 'sunrise' ? 'sun' : ''}"><span>${nm(PRAY_LABEL[k])}${cur && cur.name === k ? html`<small>${cur.next ? t('next') : t('now')}</small>` : ''}</span><b dir="auto">${tm[k] ? clockText(tm[k]) : html`<small>${t('not today')}</small>`}</b></li>`)}</ul>
    <p class="hb-small">${t('Your masjid’s times may differ by a few minutes: follow your masjid.')}</p>
    ${sacredMore(h)}`, { cls });
}

function mosaicSheet() {
  const m = S.mosaic;
  if (!m) return panel('mosaic', t('Our class mosaic'), html`<p class="hb-small">${t('There is no class mosaic just now.')}</p>`);
  const size = m.size || 60, n = Math.min(S.n, size), tiles = tilesOf(S.n), was = S.mzWas == null ? tiles : Math.min(S.mzWas, tiles);
  const st = { N: TILE_COUNT, tiles, was, gold: 0, wasGold: 0, done: S.n >= size };
  const of = tn(size, '{n} of {all} tile', '{n} of {all} tiles', { n: '{n}', all: size }).split('{n}');
  return panel('mosaic', t('Our class mosaic'), html`
    <p class="pg-date">${of[0]}<b data-count="${n}" data-keep>${n}</b>${of.slice(1).join('')}</p>
    <div class="hb-mz">${mosaicSvg(st)}</div>
    <p class="hb-small">${st.done ? t('Complete! Your teacher will start a new one.') : t('Every tick and every finished task by anyone in the class adds a tile.')}</p>`);
}

// An answer the student is done with leaves their page (replies/UID/KEY/off); the teacher keeps it. A question without an answer can be
// taken back: then it is gone for the teacher too.
const repliesShown = () => Object.entries(S.replies || {}).filter(([, r]) => r && r.text && !r.off).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
async function dropNow(fn) {
  S.busy = true; S.dropFail = '';
  try { await fn(); } catch (err) { console.warn(err); S.dropFail = t('That did not work. Check the internet connection and try again.'); }
  S.busy = false; invalidate();
}
const putAway = keys => dropNow(() => Promise.all(keys.map(k => db.set(C('replies', S.uid, k, 'off'), true))));
// The little bin in the corner of a question or an answer: one tap.
const binBtn = (word, go) => html`<button type="button" class="hb-bin" aria-label="${word}" title="${word}" ${S.busy ? 'disabled' : ''} data-onclick="${go}">${icon('trash')}</button>`;
const dropSay = () => (S.dropFail ? html`<p class="err" role="alert">${S.dropFail}</p>` : '');
function replyAbout(key) {
  const g = S.goals[key], a = S.asks[key], l = S.lessons[key];
  return g ? g.title : a ? t('Your question: {text}', { text: String(a.text).slice(0, 60) }) : l ? (l.title ? t('Your lesson: {title}', { title: l.title }) : t('Your lesson: no title')) : '';
}
// The teacher's notice and their answers (to homework, questions, lessons).
function notesSheet() {
  const reps = repliesShown();
  const shown = S.allReplies ? reps : reps.slice(0, 5);
  return panel('notes', t('Notices and answers'), html`
    ${!S.notice && !reps.length ? html`<p class="hb-empty">${t('No notices or answers yet.')}</p>` : ''}
    ${S.notice ? html`<div class="pg-notice"><div class="eyebrow">${(S.notice.at || 0) > S.seen0 ? html`<span class="hb-new">${t('New')}</span>` : ''}${icon('chat')} ${t('Notice · {when}', { when: ago(S.notice.at || 0, db.now()) })}</div><p dir="auto">${S.notice.text}</p></div>` : ''}
    ${shown.map(([key, r]) => html`<div class="pg-notice hb-reply" data-key="rp-${key}">
      <div class="eyebrow">${(r.at || 0) > S.seen0 ? html`<span class="hb-new">${t('New')}</span>` : ''}${replyAbout(key) ? html`<span dir="auto">${replyAbout(key)}</span>` : t('Your teacher wrote')}</div>
      <p dir="auto">${r.text}</p>${binBtn(t('Delete this answer'), () => putAway([key]))}</div>`)}
    ${dropSay()}
    ${reps.length > 5 ? html`<button class="link hb-more" data-onclick="${() => { S.allReplies = !S.allReplies; }}">${S.allReplies ? t('Show fewer') : t('Show all {n}', { n: reps.length })}</button>` : ''}`);
}

// The colours of my garden (garden/looks.js): a sheet at the bottom, the garden in view above it.
// A tap saves at once (garden/UID/look/KEY) and the picture changes.
const MOUNTS = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 19l6-10 3.6 5.8M9.5 19l5.6-8.6L21.5 19z"/><circle cx="17.5" cy="5.6" r="1.8"/></svg>');
// small pictures of the four views
const viewArt = (sky, d) => raw('<svg viewBox="0 0 96 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="96" height="60" fill="' + sky + '"/>' + d + '</svg>');
const VIEW_ART = {
  hills: viewArt('#a9d3ee', '<path fill="#9db3a0" d="M0 30Q18 18 38 28T78 24T96 28V60H0z"/><path fill="#a3b872" d="M0 38Q24 24 50 37T96 34V60H0z"/><path fill="#7c9a55" d="M0 48Q30 36 60 47T96 45V60H0z"/><path fill="#3f6b45" d="M20 47q-4-13 0-19q4 6 0 19zM29 46q-3-10 0-14q3 4 0 14zM74 46q-4-13 0-19q4 6 0 19z"/><circle cx="50" cy="43" r="4" fill="#6f8f5a"/><circle cx="57" cy="44" r="3" fill="#6f8f5a"/>'),
  coast: viewArt('#bfe3f5', '<path fill="#2f86ae" d="M0 30h96v30H0z"/><path fill="#5fb0c9" d="M0 42h96v18H0z"/><path fill="#8aa58a" d="M58 30q10-12 22-10t16 6v4z"/><path fill="#fff" d="M30 30V16l9 13zM29 30V19l-6 10z"/><path fill="#8e5a36" d="M22 31h19l-3 4H25z"/><path fill="#efdcae" d="M0 54q30-8 60-3t36-2v11H0z"/>'),
  desert: viewArt('#b9dcef', '<path fill="#cf9170" d="M0 34l10-12h16l6 10h14l8-7h14l5 9h23v26H0z"/><path fill="#f0cd93" d="M0 42Q26 28 52 41T96 36V60H0z"/><path fill="#dba968" d="M0 52Q34 38 62 51T96 48V60H0z"/><path fill="none" stroke="#7a5232" stroke-width="2" d="M76 48q2-9-1-17"/><path fill="none" stroke="#4f7d45" stroke-width="2.4" stroke-linecap="round" d="M75 31q-7-4-11 3M75 31q7-4 11 3M75 31q-3-7-9-6M75 31q3-7 9-6"/>'),
  peaks: viewArt('#9cc8ea', '<path fill="#8e9bb3" d="M-6 46L22 12l14 16 14-20 24 30 8-9 20 17z"/><path fill="#fff" d="M22 12l9 11-5 2-4-3-5 4-6-1zM50 8l13 16-6 2-5-5-5 6-8-4zM82 29l7 6-5 2-6-2z"/><path fill="#5d8068" d="M0 46q48-8 96 0v14H0z"/><path fill="#2f5a43" d="M12 54l6-16 6 16zM26 56l5-13 5 13zM72 55l6-16 6 16z"/>'),
};
// small pictures of the four seasons (and of the first choice: one tree in all four)
const seaTree = (c1, c2, x) => `<g transform="translate(${x || 0})"><path fill="none" stroke="#6b4d38" stroke-width="3" stroke-linecap="round" d="M48 50V34M48 41l-6-6M48 39l6-6"/><circle cx="48" cy="21" r="11" fill="${c1}"/><circle cx="39" cy="28" r="8.5" fill="${c1}"/><circle cx="57" cy="28" r="8.500" fill="${c1}"/><circle cx="44" cy="18" r="6" fill="${c2}"/><circle cx="37" cy="26" r="4" fill="${c2}"/><circle cx="54" cy="25" r="4.500" fill="${c2}"/></g>`;
const seaHill = c => `<path fill="${c}" d="M0 50Q28 41 52 48T96 45V60H0z"/>`, seaDots = (c, L) => L.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r || 1.6}" fill="${c}"/>`).join('');
const SEASON_ART = {
  real: viewArt('#b9dcf0', '<path fill="#8ccc5e" d="M0 46h24v14H0z"/><path fill="#5c9c4c" d="M24 46h24v14H24z"/><path fill="#b9a24a" d="M48 46h24v14H48z"/><path fill="#cdc6a0" d="M72 46h24v14H72z"/><path fill="none" stroke="#6b4d38" stroke-width="3" stroke-linecap="round" d="M12 48V32M36 48V32M60 48V32M84 48V24M84 37l-6-7M84 35l6-7M84 29l-3-5"/><circle cx="12" cy="25" r="9" fill="#f4a9c4"/><circle cx="36" cy="25" r="9" fill="#3f8f46"/><circle cx="60" cy="25" r="9" fill="#de7a2c"/>'),
  spring: viewArt('#bfe4f6', seaHill('#8ccc5e') + seaTree('#f09cbb', '#fbd3e0') + seaDots('#fff', [[14, 53], [26, 50], [70, 52], [84, 51]]) + seaDots('#f4c93f', [[20, 56], [77, 56], [36, 56]])),
  summer: viewArt('#8fcdf2', '<circle cx="80" cy="13" r="7" fill="#ffd95a"/>' + seaHill('#5c9c4c') + seaTree('#3c8a44', '#6cb457') + seaDots('#f4f1e2', [[16, 54], [74, 54]])),
  fall: viewArt('#cfe0e8', seaHill('#b9a24a') + seaTree('#d4672a', '#f0ab42') + seaDots('#c9502a', [[28, 53, 2], [66, 52, 2], [38, 56, 1.8]]) + seaDots('#e9a73c', [[58, 56, 2], [22, 57, 1.8], [76, 55, 2], [70, 38, 1.8]])),
  winter: viewArt('#c3d0dc', '<path fill="#a3a68f" d="M0 44Q20 34 44 40T96 36V60H0z"/><path fill="#bdb489" d="M0 48Q28 39 52 46T96 43V60H0z"/><g fill="none" stroke="#6a5750" stroke-linecap="round"><path stroke-width="3.2" d="M48 50V30"/><path stroke-width="2" d="M48 39L37 26M48 36l11-13M48 30l-4-15M48 30l6-13"/><path stroke-width="1.200" d="M41 31l-9-1M39 28l1-9M55 28l9-1M57 25l0-8M45 20l-6-5M52 21l6-7"/></g>' + seaDots('#8a7a4e', [[16, 53, 1.3], [30, 50, 1.2], [68, 53, 1.3], [82, 50, 1.2]])),
};
const southHere = () => { const p = placeOf(S.cg); return !!p && p.lat < 0; };
const PALETTE = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.2-1.6-1.2-2.8 0-1 .8-1.7 1.8-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7" r="1.2"/></svg>');
async function pickLook(key, id) {
  S.lookFail = ''; const G1 = G(); if (!mayWear(S.uid, G1, key, id)) { const n = dayOf(S.uid, key, id) - G1.days; S.lookFail = tn(n, 'This opens after {n} more garden day.', 'This opens after {n} more garden days.'); invalidate(); return; }
  const was = S.graw;
  // shown at once; the saved copy follows a moment later
  const look = Object.assign({}, (S.graw && S.graw.look) || {});
  if (isFirst(key, id)) delete look[key]; else look[key] = id;
  S.graw = Object.assign({}, S.graw || {}, { look }); invalidate();
  try { await saveLook(S.uid, key, id); } catch (err) { console.warn(err); if (S.graw && S.graw.look === look) S.graw = was; S.lookFail = t('That could not be saved. Check the internet connection and try again.'); invalidate(); }
}
// The panel is small (one row of parts, one row of swatches), and the picture brings the part being
// coloured into the free space above it (garden.frame, HANDOFF.md 9.2 A): the house for its walls, roof
// and door, a lantern for the lamps, a flower patch for the flowers, a rose bush for the roses.
const LOOK_PARTS = [['view', 'View', 'view'], ['season', 'Season', 'view'], ['night', 'Night', 'night'], ['wall', 'Walls', 'house'], ['roof', 'Roof', 'house'], ['dome', 'Domes', 'house'], ['door', 'Door', 'house'], ['lamp', 'Lanterns', 'lantern'], ['bloom', 'Flowers', 'flowers'], ['rose', 'Roses', 'rose'],
  ['path', 'Paths', 'path'], ['pool', 'Fountains', 'fountain']];
const LOCK = raw('<svg class="pg-lk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 11h12v9H6z" fill="currentColor"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/></svg>');
const FRAME = {}; LOOK_PARTS.forEach(([k, , f]) => { FRAME[k] = f; });
const NONE_YET = () => ({ house: t('Your palace is not begun yet: your colour is kept for it.'), lantern: t('No lanterns in your garden yet: your colour is kept for them.'),
  flowers: t('No flowers in your garden yet: your colour is kept for them.'), rose: t('No rose bushes in your garden yet: your colour is kept for them.'),
  fountain: t('No fountains in your garden yet: your colour is kept for them.') });
function hasFramed(g, what) { const p = PG(g); return what === 'path' || what === 'view' || what === 'season' || what === 'night' ? true : what === 'house' ? p.house > 0 : what === 'lantern' ? p.lanterns > 0 : what === 'flowers' ? p.flowers > 0 : what === 'fountain' ? p.fountains > 0 : p.roses > 0; }
function looksSheet(g) {
  const now = lookOf(withView(g.look, S.uid)), key = LOOKS[S.lookPart] ? S.lookPart : 'wall', cur = LOOKS[key].pick.find(p => p.id === now[key]) || LOOKS[key].pick[0];
  const shut = (k, id) => (mayWear(S.uid, g, k, id) ? 0 : dayOf(S.uid, k, id) - g.days);      // garden days until it opens
  const pics = key === 'view' ? VIEW_ART : key === 'season' ? SEASON_ART : null;
  const partName = nm(LOOKS[key].name), pickName = p => nm(p.name);
  return panel('looks', html`${key === 'view' ? t('The view') : key === 'season' ? t('The season') : t('Garden colours')} <small class="pg-col-now">${pics ? '' : partName + ': '}${pickName(cur)}</small>`, html`
    <div class="pg-col-parts" role="tablist" aria-label="${t('What to colour')}">${LOOK_PARTS.map(([k, label]) => html`<button type="button" role="tab" class="pg-col-part ${k === key ? 'on' : ''}" aria-selected="${k === key}" data-onclick="${() => { S.lookPart = k; S.lookFail = ''; }}">${nm(label)}</button>`)}</div>
    ${pics ? html`<div class="pg-views ${key === 'season' ? 'five' : ''}" role="group" aria-label="${key === 'view' ? t('The view beyond your garden') : t('The season in your garden')}">${LOOKS[key].pick.map(p => html`<button type="button" class="pg-view ${now[key] === p.id ? 'on' : ''} ${shut(key, p.id) ? 'shut' : ''}" aria-pressed="${now[key] === p.id}" data-onclick="${() => pickLook(key, p.id)}">${pics[p.id]}<span>${pickName(p)}</span>${shut(key, p.id) ? html`<i class="pg-lock">${LOCK}${shut(key, p.id)}</i>` : ''}</button>`)}</div>` : html`<div class="hb-swatches pg-col-sw" role="group" aria-label="${partName}">${LOOKS[key].pick.map(p => html`<button type="button" class="hb-swatch ${now[key] === p.id ? 'on' : ''} ${shut(key, p.id) ? 'shut' : ''}" style="--sw:${p.sw || p.hex}" title="${pickName(p)}" aria-label="${shut(key, p.id) ? t('{part}: {name}, not open yet', { part: partName, name: pickName(p) }) : `${partName}: ${pickName(p)}`}" aria-pressed="${now[key] === p.id}" data-onclick="${() => pickLook(key, p.id)}">${now[key] === p.id ? TICK : shut(key, p.id) ? LOCK : ''}</button>`)}</div>`}
    ${S.lookFail ? html`<p class="err">${S.lookFail}</p>` : live && !hasFramed(g, FRAME[key]) ? html`<p class="hb-small pg-col-none">${NONE_YET()[FRAME[key]]}</p>` : key === 'season' && now.season === 'real' ? html`<p class="hb-small pg-col-none">${t('It is {season} now. Your garden changes with the year.', { season: nm(realSeason(new Date(), southHere())) })}</p>` : key === 'night' ? html`<p class="hb-small pg-col-none">${t('On a few nights a rare light comes by itself.')}</p>` : ''}`, { light: true, cls: 'pg-colours', ocls: 'pg-colours-over' });
}
// After each render: while Colours is open, the picture keeps the chosen part in view above the panel.
let framedKey = '';
function frameColours() {
  if (!live || typeof live.frame !== 'function') { framedKey = ''; return; }
  const open = S && S.me && S.screen === 'home' && S.sheet === 'looks' && !S.filming && !S.picking && !S.arrange;
  if (!open) { if (framedKey) { framedKey = ''; try { live.frame(null); } catch (err) { console.warn(err); } } return; }
  const el = document.querySelector('.pg-sheet[data-sheet="looks"]'), part = LOOKS[S.lookPart] ? S.lookPart : 'wall';
  const bottom = el ? el.offsetHeight : 0, top = 66, key = part + '|' + bottom + '|' + innerWidth + 'x' + innerHeight;
  if (key === framedKey) return;
  framedKey = key;
  try { live.frame({ type: FRAME[part], bottom, top }); } catch (err) { console.warn(err); }
}

// The road of days (garden/gifts.js): the next thing to open with a bar, the two after it half hidden, and what is open already.
let Orn = null; const ornPics = new Map();
function ornPic(id) {
  if (ornPics.has(id)) return ornPics.get(id);
  if (!Orn) { Orn = {}; import('./garden/ornaments.js').then(m => { Orn = m; invalidate(); }).catch(() => { Orn = null; }); return ''; }
  if (!Orn.createOrnaments) return '';
  const cv = document.createElement('canvas'), [w, h] = Orn.SIZE[id], k = 148 / Math.max(w * 2.1, h * 1.12); cv.width = cv.height = 160; const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 80, 80 + h * 0.5 * k);
  const o = Orn.createOrnaments({ gust: () => 0.5, dir: () => 1, calm: () => false, spawn() {}, night: () => 0, hour: () => 10, star() {} }); o.step(0.4);
  o.draw(c, { id, x: 0, y: 0, seed: { left: 1, of: 3 }, st: { tap: -99, a: id === 'pond' ? 1 : 0.5, va: 0, n: 0, up: [] } }); const u = cv.toDataURL('image/png'); ornPics.set(id, u); return u;
}
function giftArt(x) {
  if (x.kind === 'thing') return html`<img src="${ornPic(x.id) || 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='}" alt="" width="64" height="64">`;
  if (x.kind === 'view') return html`<span class="pg-gv">${VIEW_ART[x.id]}</span>`;
  return html`<span class="pg-gs" style="--sw:${x.hex}"></span>`;
}
function daysPart(g) {
  const days = G().days, all = roadOfDays(S.uid), done = openedOf(S.uid, days), [a, b, c] = nextOf(S.uid, days, 3), from = done.length ? done[done.length - 1].at : 0, sd = seedNow(S.uid, G());
  const n = x => x.at - days, dayWord = k => tn(k, '{n} more garden day', '{n} more garden days');
  const count = tn(days, '{n} garden day', '{n} garden days', { n: '{n}' }).split('{n}'), VEILED = { thing: t('Something for the lawn'), view: t('A new view'), night: t('A night sky'), colour: t('A new colour') };
  return html`<h3 class="hb-h3">${t('Your garden days')}</h3>
      <div class="pg-days">
        <p class="pg-dcount">${count[0]}<b>${days}</b>${count.slice(1).join('')}<small>${t('A day with at least one good deed. A missed day takes nothing away.')}</small></p>
        ${a ? html`<div class="pg-gift next">${giftArt(a)}<span><small>${t('Opens next')}</small><b>${giftName(a)}</b><i class="pg-gbar" aria-hidden="true"><i style="width:${Math.round((days - from) / Math.max(1, a.at - from) * 100)}%"></i></i><small>${dayWord(n(a))}</small></span></div>` : html`<p class="hb-small">${t('Everything on this road is open. Well done.')}</p>`}
        ${sd ? html`<div class="pg-gift">${giftArt({ kind: 'thing', id: 'seed' })}<span><small>${t('In its pot')}</small><b>${t('A surprise seed')}</b><small>${sd.left <= 1 ? t('It opens on your next garden day') : tn(sd.left, 'It opens after {n} more garden day', 'It opens after {n} more garden days')}</small></span></div>` : ''}
        <div class="pg-glater">${[b, c].filter(Boolean).map(x => html`<div class="pg-gift veiled">${giftArt(x)}<span><b>${VEILED[x.kind]}</b><small>${dayWord(n(x))}</small></span></div>`)}</div>
        ${done.length ? html`<p class="hb-small">${t('Open: {n} of {all}', { n: done.length, all: all.length })}</p><div class="pg-gdone">${done.slice().reverse().map(x => html`<span title="${giftName(x)}">${giftArt(x)}<small>${giftName(x, 'small')}</small></span>`)}</div>` : ''}
      </div>`;
}

// "What comes next": the next thing to grow, what is in the garden, and what is still to come.
function nextSheet(g) {
  const sum = total(countsOf(g)), open = sections(g), kinds = {}, rd = road(g);
  // after the house's first twelve parts the next homework still builds something (garden/model.js nextPart)
  const u = g.house < 12 || rd.done ? nextUnlocks(countsOf(g))[0] : { kind: 'house', left: 1, name: rd.choose.length ? t('a new building, which you choose') : nextPart(g).name, icon: houseIcon(12, false) };
  g.trees.forEach(k => { kinds[k] = (kinds[k] || 0) + 1; });
  const item = (art, name, note, on) => html`<div class="hb-item ${on ? 'on' : ''}">${art}<b>${name}</b><small>${note}</small></div>`;
  const B = (n, s) => { const p = s.split('{n}'); return html`<span>${p[0]}<b>${n}</b>${p.slice(1).join('')}</span>`; };      // a count with its number in bold (s keeps "{n}" in its place)
  const built = tn(rd.all, '{n} of {all} part built', '{n} of {all} parts built', { n: '{n}', all: rd.all }).split('{n}');
  return panel('next', t('What comes next'), html`
      ${u ? html`<div class="hb-next1">${u.icon}<span><span class="hb-next-l">${t('Next')}</span> ${tease(u)}</span></div>` : html`<p class="hb-small">${t('Everything is open in your garden. Keep planting.')}</p>`}
      <div class="hb-counts">
        ${B(g.trees.length, tn(g.trees.length, '{n} tree', '{n} trees', { n: '{n}' }))}<span>${built[0]}<b>${rd.built}</b>${built.slice(1).join('')}</span>
        ${B(g.lanterns, tn(g.lanterns, '{n} lantern', '{n} lanterns', { n: '{n}' }))}${B(g.fountains, tn(g.fountains, '{n} fountain', '{n} fountains', { n: '{n}' }))}
        ${B(g.roses, tn(g.roses, '{n} rose bush', '{n} rose bushes', { n: '{n}' }))}${B(g.flowers, tn(g.flowers, '{n} flower bed', '{n} flower beds', { n: '{n}' }))}
      </div>
      ${daysPart(g)}
      <p class="hb-small hb-c">${t('The first tick of a day plants a tree; the others water one. Homework builds your palace. A recitation your teacher has heard lights a lantern. Coming to the halaqah brings a rose bush. A full day brings flowers; a full week, a fountain.')}</p>
      <h3 class="hb-h3">${t('Trees')}</h3>
      <div class="hb-grid">${TREES.map(k => item(treeIcon(k.id, g.trees.length < k.at), nm(k.name), g.trees.length >= k.at ? (kinds[k.id] ? t('{n} planted', { n: kinds[k.id] }) : t('Open to plant')) : tn(k.at - g.trees.length, '{n} more tree', '{n} more trees'), g.trees.length >= k.at))}${SEED_TREES.map(k => item(treeIcon(k.id, !kinds[k.id]), kinds[k.id] ? nm(k.name) : t('A secret'), kinds[k.id] ? (kinds[k.id] > 1 ? t('From a seed · {n}', { n: kinds[k.id] }) : t('From a seed')) : t('In a surprise seed'), !!kinds[k.id]))}</div>
      <h3 class="hb-h3">${t('What homework builds')}</h3>
      ${roadPart(g)}
      <h3 class="hb-h3">${t('The lands')}</h3>
      <div class="hb-grid">${LANDS.slice(1).map((l, i) => { const s = i + 1, has = s < open || sum >= l.at; return item(milestoneIcon(l.id, !has), nm(l.name), has ? firstUp(t('open')) : tn(Math.max(1, l.at - sum), '{n} more to open', '{n} more to open'), has); })}</div>
      ${findsPart()}
      ${momentsPart()}`, { cls: 'hb-nextsheet' });
}

function plantSheet(g) {
  const p = S.pick, n = g.trees.length, open = openTrees(n), nx = nextTreeKind(n);
  const close = () => { S.pick = null; };
  return panel('plant', t('Plant a tree'), html`
      <p class="hb-for" dir="auto">${t('for “{title}”', { title: p.goal.title })}</p>
      <div class="hb-trees">${open.map(k => html`<button class="hb-tree" data-onclick="${() => choose(k.id)}">${treeIcon(k.id, false)}<span>${nm(k.name)}</span></button>`)}
        ${nx ? html`<div class="hb-tree locked" aria-label="${t('{name}: not open yet', { name: nm(nx.name) })}">${treeIcon(nx.id, true)}<span>${nm(nx.name)}</span><small>${tn(nx.at - n, '{n} more tree', '{n} more trees')}</small></div>` : ''}</div>
      <div class="sheet-btns"><button class="btn" data-onclick="${close}">${t('Not now')}</button></div>`, { close, cls: 'hb-plant' });
}

// The page for a member: the garden over the whole window, and on it what 7.2 A allows.
// While a film plays, a bed is chosen or things are arranged, the buttons step aside.
function homePage() {
  const g = G(), list = weekGoals(S.goals, S.week), from = weekStart(S.week), pg = PG(g);
  if (Scene && !live) makeLive();
  const over = S.screen === 'visit' ? visitUi() : S.picking ? pickUi() : S.watering ? waterUi() : S.welcome === 'card' ? welcomeCard() : S.filming || S.welcome || S.lapse ? '' : S.arrange ? arrangeUi() : gardenUi(g, list, from);
  const sheet = S.screen === 'visit' ? (S.sheet === 'pray' ? praySheet() : S.sheet === 'sacred' ? sacredSheet() : S.sheet === 'ours' && S.at && S.at.common ? oursSheet() : '') : S.picking || S.watering || S.filming || S.arrange || S.welcome || S.lapse ? '' : S.pick ? plantSheet(g)
    : S.sheet === 'menu' ? menuSheet(g) : S.sheet === 'today' || S.sheet === 'homework' ? todaySheet(list, g, from) : S.sheet === 'choose' ? chooseSheet(g)
    : S.sheet === 'next' ? nextSheet(pg) : S.sheet === 'looks' ? looksSheet(g) : S.sheet === 'pic' ? picSheet() : S.sheet === 'remind' ? remindSheet()
    : S.sheet === 'pray' ? praySheet() : S.sheet === 'sacred' ? sacredSheet() : S.sheet === 'album' ? albumSheet() : S.sheet === 'mosaic' ? mosaicSheet() : S.sheet === 'class' ? classSheet() : S.sheet === 'install' ? installSheet() : S.sheet === 'feast' && S.feastNote ? feastSheet() : S.sheet === 'notes' ? notesSheet() : S.sheet === 'lang' && offers().length ? panel('lang', t('Language'), langList(closeSheet)) : '';
  return html`<div class="pg ${S.dark ? 'night' : ''}" data-key="home">
    ${live ? html`<div class="pg-slot live" data-keep data-key="slot-live"></div>`
      : html`<div class="pg-slot old" data-key="slot-old">${gardenScene(countsOf(pg), { grow: S.grow })}</div>`}
    ${over}
    ${sheet}
    ${S.tour >= 0 && !sheet && !S.pick && !S.picking && !S.filming && !S.welcome && !S.arrange && !S.lapse ? tourUi() : ''}
    ${S.found && !sheet && S.screen === 'home' ? foundLabel() : S.news && !sheet && !S.filming && S.screen === 'home' ? newsLabel() : ''}
    ${S.peek && !sheet && !S.filming && !S.picking && !S.arrange && !S.lapse && !S.welcome && S.tour < 0 ? peekLabel() : ''}
    ${S.moon && !sheet && !S.filming && !S.picking && !S.arrange && !S.lapse && !S.welcome ? moonLabel() : ''}
    ${S.card && !sheet && !S.filming && !S.picking && !S.arrange && !S.lapse && !S.welcome ? cardUi() : ''}
    ${leaveSheet()}
  </div>`;
}

// ---------- homework, full screen ----------

function openTask(goal) {
  const tk = { gid: goal.gid, text: null, lv: 0, peek: {} };
  if (goal.k === 'game') {
    const game = gameById(goal.g), data = gameData(goal);
    if (game && data) { tk.st = game.start(data); const w = S.work[goal.gid]; if (w && w.of) tk.st.best = { n: w.n | 0, of: w.of | 0 }; }
  }
  S.ret = S.sheet || ''; S.sheet = '';
  S.task = tk; S.screen = 'task'; window.scrollTo(0, 0);
}

function writeTask(goal, tk) {
  const w = S.work[goal.gid], saved = (w && w.text) || '', cur = tk.text == null ? saved : tk.text, changed = cur.trim() !== saved.trim();
  const send = async () => { const x = cur.trim().slice(0, LIMITS.answer); if (x && changed && goal.open && await saveWork(goal, { text: x })) tk.text = null; };
  const rep = S.replies[goal.gid];
  return html`<section class="ph-card hb-task">
    <div class="eyebrow">${icon('pen')} ${t('Short answer')}</div>
    <h2 dir="auto">${goal.title}</h2>
    ${goal.detail ? html`<p class="hb-pre" dir="auto">${goal.detail}</p>` : ''}
    <form class="hb-write" data-onsubmit="${send}">
      <textarea rows="6" maxlength="${LIMITS.answer}" dir="auto" aria-label="${t('Your answer')}" placeholder="${t('Write your answer here')}" data-oninput="${e => { tk.text = e.target.value; S.fail = ''; }}">${cur}</textarea>
      ${saved && !changed ? html`<p class="hb-ok">${icon('check')} ${t('Sent to your teacher {when}', { when: ago(w.at || 0, db.now()) })}</p>` : html`<p class="hb-small">${saved ? t('You changed your answer. Send it again to keep the change.') : t('Only your teacher reads this.')}</p>`}
      ${S.fail ? html`<p class="err">${S.fail}</p>` : ''}
      ${goal.open ? html`<button class="btn primary big" type="submit" ${S.busy || !cur.trim() || !changed ? 'disabled' : ''}>${saved ? t('Send the change') : t('Send to my teacher')}</button>` : html`<p class="hb-small">${t('This one is closed now: it can be looked at, not changed.')}</p>`}
    </form>
    ${rep && rep.text ? html`<div class="hb-said"><b>${icon('chat')} ${t('Your teacher wrote')}</b><p dir="auto">${rep.text}</p></div>` : ''}
  </section>`;
}

const pieces = text => String(text || '').split(/(\s+)/).filter(s => s !== '');
// memorise.js LEVELS, in the page's language (the same sentences the team phones use)
const levelName = lv => (lv === 1 ? t('A quarter covered') : lv === 2 ? t('Half covered') : lv === 3 ? t('Three quarters covered') : lv >= 4 ? t('Every word covered') : t('All words showing'));
function memTask(goal, tk) {
  const w = S.work[goal.gid], ready = !!(w && w.ready), heard = !!S.heard[goal.gid], gaps = covered(goal.text, tk.lv, goal.gid);
  return html`<section class="ph-card hb-task">
    <div class="eyebrow">${icon('book')} ${t('Memorise')}</div>
    <h2 dir="auto">${goal.title}</h2>
    <p class="hb-small">${t('Read it a few times, then hide more words and say it from memory. Tap a hidden word to peek.')}</p>
    <div class="hb-mem" dir="auto">${pieces(goal.text).map((s, i) => (/\S/.test(s) ? html`<span class="hb-w ${gaps.has(i) && !tk.peek[i] ? 'gap' : ''}" data-onclick="${() => { if (gaps.has(i)) tk.peek[i] = !tk.peek[i]; }}">${s}</span>` : s))}</div>
    <p class="hb-lv">${levelName(tk.lv)}</p>
    <div class="hb-two">
      <button class="btn" ${tk.lv ? '' : 'disabled'} data-onclick="${() => { tk.lv = 0; tk.peek = {}; }}">${t('Show all words')}</button>
      <button class="btn ${tk.lv < 4 ? 'primary' : ''}" ${tk.lv < 4 ? '' : 'disabled'} data-onclick="${() => { tk.lv = Math.min(4, tk.lv + 1); tk.peek = {}; }}">${t('Hide more words')}</button>
    </div>
    ${heard ? html`<p class="hb-ok">${icon('check')} ${t('Your teacher heard you recite it.')}</p>`
      : ready ? html`<p class="hb-ok">${icon('check')} ${t('Ready. Recite it to your teacher; when they have heard it, a lantern is lit in your garden.')}</p>`
      : goal.open ? html`<button class="btn primary big" ${S.busy ? 'disabled' : ''} data-onclick="${() => saveWork(goal, { ready: true })}">${icon('check')} ${t('Ready to recite')}</button>` : ''}
    ${S.fail ? html`<p class="err">${S.fail}</p>` : ''}
  </section>`;
}

function gameTask(goal, tk) {
  const game = gameById(goal.g);
  if (!game || !tk.st) return html`<section class="ph-card hb-task"><p>${t('This game cannot be opened. Ask your teacher to check it.')}</p></section>`;
  const done = r => {
    const w = S.work[goal.gid], [n, of] = fit40(r.n, r.of);
    if (!goal.open || (w && w.done && (+w.n || 0) >= n)) return;
    saveWork(goal, { n, of });
  };
  return html`<section class="hb-game">${game.view(tk.st, done)}</section>`;
}

function taskPage() {
  const tk = S.task, raw0 = S.goals[tk.gid], goal = raw0 ? { ...raw0, gid: tk.gid } : null;
  if (!goal) return html`<div class="hb" data-key="task-gone">${head(t('Homework'))}<p class="hb-empty">${t('This homework is not there any more.')}</p></div>`;
  const body = goal.k === 'write' ? writeTask(goal, tk) : goal.k === 'mem' ? memTask(goal, tk) : goal.k === 'game' ? gameTask(goal, tk) : '';
  return html`<div class="hb" data-key="task-${tk.gid}">
    ${head(goal.k === 'game' ? nm(kindLabel(goal)) : goal.k === 'mem' ? t('Memorise') : t('Short answer'))}
    ${goal.k === 'game' ? html`<h2 class="hb-gt" dir="auto">${goal.title}</h2>` : ''}
    ${!goal.open ? html`<p class="hb-small">${t('This one is closed now: it can be looked at, not changed.')}</p>` : ''}
    ${body}
  </div>`;
}

// ---------- my own goals, asking, my name ----------

function ownPage() {
  const g = G(), mine = ownGoals(g), o = S.own;
  const add = async () => { if (!o.title.trim()) return; S.busy = true; try { if (await saveOwn(S.uid, g, o.title, o.times)) { S.own = { title: '', times: 3 }; } } catch (err) { console.warn(err); S.fail = t('That could not be saved. Try again.'); } finally { S.busy = false; } };
  return html`<div class="hb" data-key="own">${head(t('My own goals'))}
    <section class="ph-card hb-task">
      <p class="hb-small">${t('Up to three goals of your own, private to you: your teacher does not see them. They grow your garden just like the others.')}</p>
      ${mine.map(x => html`<div class="hb-ownrow" data-key="${x.gid}"><span dir="auto"><b>${x.title}</b><small>${x.times === 1 ? t('Once a week') : tn(x.times, '{n} time a week', '{n} times a week')}</small></span>
        <button class="btn sm ghost" data-onclick="${() => { S.fail = ''; return removeOwn(S.uid, x.gid).catch(err => { console.warn(err); S.fail = t('That could not be saved. Try again.'); invalidate(); }); }}">${icon('trash')} ${t('Remove')}</button></div>`)}
      ${mine.length < MAX_OWN ? html`<form class="hb-form" data-onsubmit="${add}">
        <label class="fld"><span class="fld-l">${t('A new goal')}</span><input type="text" maxlength="80" dir="auto" placeholder="${t('For example: Read 10 pages of a good book')}" value="${o.title}" data-oninput="${e => { o.title = e.target.value; }}"></label>
        <div class="fld"><span class="fld-l">${t('Times a week')}</span><div class="seg">${[1, 2, 3, 4, 5, 6, 7].map(k => html`<button type="button" class="${o.times === k ? 'on' : ''}" data-onclick="${() => { o.times = k; }}">${k}</button>`)}</div></div>
        <button class="btn primary big" type="submit" ${S.busy || !o.title.trim() ? 'disabled' : ''}>${icon('plus')} ${t('Add my goal')}</button>
      </form>` : html`<p class="hb-small">${t('That is three: remove one to add another.')}</p>`}
      ${S.fail ? html`<p class="err">${S.fail}</p>` : ''}
    </section></div>`;
}

function askPage() {
  const mine = Object.entries(S.asks || {}).filter(([id, a]) => a && a.text && !(S.replies[id] && S.replies[id].off)).sort((a, b) => (b[1].at || 0) - (a[1].at || 0));
  const send = async () => {
    const text = S.ask.trim().slice(0, LIMITS.ask);
    if (!text) return;
    S.busy = true; S.fail = '';
    try { await db.set(C('asks', S.uid, 'q' + Date.now().toString(36)), { text, at: db.now() }); S.ask = ''; S.asked = true; }
    catch (err) { console.warn(err); S.fail = t('That could not be sent. Check the internet connection and try again.'); }
    finally { S.busy = false; }
  };
  return html`<div class="hb" data-key="ask">${head(t('Ask my teacher'))}
    <section class="ph-card hb-task">
      <form class="hb-write" data-onsubmit="${send}">
        <textarea rows="4" maxlength="${LIMITS.ask}" dir="auto" aria-label="${t('Your question')}" placeholder="${t('Anything you would like to ask')}" data-oninput="${e => { S.ask = e.target.value; S.asked = false; }}">${S.ask}</textarea>
        <p class="hb-small">${t('Only your teacher reads this.')}${mine.length ? ' ' + t('The bin beside a question deletes it.') : ''}</p>
        ${S.asked ? html`<p class="hb-ok">${icon('check')} ${t('Sent. Your teacher’s answer will show here and on your page.')}</p>` : ''}
        ${S.fail ? html`<p class="err">${S.fail}</p>` : ''}
        <button class="btn primary big" type="submit" ${S.busy || !S.ask.trim() ? 'disabled' : ''}>${t('Send to my teacher')}</button>
      </form>
    </section>
    ${mine.map(([id, a]) => { const r = S.replies[id]; return html`<div class="ph-card hb-reply" data-key="${id}"><div class="eyebrow">${t('You asked · {when}', { when: ago(a.at || 0, db.now()) })}</div><p dir="auto">${a.text}</p>
      ${r && r.text ? html`<div class="hb-said"><b>${icon('chat')} ${t('Your teacher wrote')}</b><p dir="auto">${r.text}</p></div>${binBtn(t('Delete this question and its answer'), () => putAway([id]))}` : html`<p class="hb-small">${t('Not answered yet.')}</p>${binBtn(t('Take this question back'), () => dropNow(() => db.remove(C('asks', S.uid, id))))}`}</div>`; })}${dropSay()}
  </div>`;
}

function namePage() {
  // The account's own name, and the same name in the class: teachers and classmates read that one. The copies of an open or shown
  // garden follow (shownLater).
  const save = async () => {
    S.busy = true; S.named = '';
    try {
      const e = await db.auth.setName(S.name), n = db.auth.name();
      if (!e && S.me && n && S.me.name !== n) await db.update(C('students', S.uid), { name: n });
      S.named = e || 'ok';
    } catch (err) { console.warn(err); S.named = 'Your name could not be saved. Check the internet connection and try again.'; }
    finally { S.busy = false; }
  };
  return html`<div class="hb" data-key="name">${head(t('My name'))}
    <section class="ph-card hb-task"><form class="hb-form" data-onsubmit="${save}">
      <label class="fld"><span class="fld-l">${t('First name or nickname')}</span><input type="text" maxlength="24" dir="auto" value="${S.name}" data-autofocus data-oninput="${e => { S.name = e.target.value; S.named = ''; }}"></label>
      ${S.named === 'ok' ? html`<p class="hb-ok">${icon('check')} ${t('Saved.')}</p>` : S.named ? html`<p class="err">${authSay(S.named)}</p>` : ''}
      <button class="btn primary big" type="submit" ${S.busy || !S.name.trim() ? 'disabled' : ''}>${t('Save')}</button>
      <p class="hb-small">${t('Your teacher sees your name. Classmates see it only if you let them visit your garden.')}</p>
    </form></section></div>`;
}

// The garden's name (HANDOFF.md 10.2 P1.1): at most 24 letters, saved in garden/UID/name. It shows on a
// small sign in the garden, on the picture, and on the big screen only after the teacher has seen it and tapped it.
function gardenNamePage() {
  const save = async () => {
    S.busy = true; S.gnamed = '';
    try { const n = await setGardenName(S.uid, S.gname); S.gname = n; S.gnamed = n ? 'ok' : 'gone'; }
    catch (err) { console.warn(err); S.gnamed = t('That could not be saved. Check the internet connection and try again.'); }
    finally { S.busy = false; }
  };
  const had = G().name;
  return html`<div class="hb" data-key="gname">${head(t('Name my garden'))}
    <section class="ph-card hb-task"><form class="hb-form" data-onsubmit="${save}">
      <label class="fld"><span class="fld-l">${t('My garden’s name')}</span><input type="text" maxlength="24" dir="auto" placeholder="${t('For example: The Garden of Light')}" value="${S.gname}" data-autofocus data-oninput="${e => { S.gname = e.target.value; S.gnamed = ''; }}"></label>
      ${S.gnamed === 'ok' ? html`<p class="hb-ok">${icon('check')} ${t('Saved. Look for the small sign beside the path.')}</p>` : S.gnamed === 'gone' ? html`<p class="hb-ok">${icon('check')} ${t('The name is taken off.')}</p>` : S.gnamed ? html`<p class="err">${S.gnamed}</p>` : ''}
      <button class="btn primary big" type="submit" ${S.busy || (!S.gname.trim() && !had) ? 'disabled' : ''}>${S.gname.trim() || !had ? t('Save') : t('Take the name off')}</button>
      <p class="hb-small">${t('Up to 24 letters. If you show your garden at the halaqah, your teacher sees the name before anyone else does.')}</p>
    </form></section></div>`;
}

// ---------- making a lesson ----------
// The lesson itself is made in the teacher's lesson builder (view-editor.js, #/class/lesson/ID). Here: the list, and what was sent.

const myLessons = () => Object.entries(S.lessons || {}).filter(([, l]) => l).map(([lid, l]) => ({ lid, d: readDraft(l) })).sort((a, b) => (b.d.at || 0) - (a.d.at || 0));
const toLessons = () => { S.ed = null; S.screen = 'lessons'; window.scrollTo(0, 0); };

function openLesson(lid) {
  if (!lid) lid = lessonSlots().find(k => !(S.lessons || {})[k]);
  if (!lid) return;
  if (!(S.lessons[lid] || {}).sent) { location.hash = '#/class/lesson/' + lid; return; }
  S.ed = { lid, ask: false, failed: false };
  S.screen = 'lesson'; window.scrollTo(0, 0);
}
async function takeBack() {
  const e = S.ed;
  try { await db.remove(C('lessons', S.uid, e.lid, 'sent')); location.hash = '#/class/lesson/' + e.lid; } catch (err) { console.warn(err); e.failed = true; }
}
async function deleteLesson() {
  const e = S.ed, kept = new Set(myLessons().filter(x => x.lid !== e.lid).flatMap(x => picsOf(x.d))), gone = picsOf(readDraft(S.lessons[e.lid])).filter(id => !kept.has(id));
  try { await db.remove(C('lessons', S.uid, e.lid)); for (const id of gone) db.remove(picPath(id)).catch(() => {}); toLessons(); } catch (err) { console.warn(err); e.failed = true; }
}

function lessonPage() {
  const e = S.ed, d = readDraft(S.lessons[e.lid]), rep = S.replies[e.lid], mine = rep && (rep.at || 0) >= d.made ? rep : null;
  const wipe = e.ask ? html`<div class="sp-row"><span>${t('Delete this lesson for good?')}</span><button type="button" class="btn sm" data-onclick="${() => { e.ask = false; }}">${t('Keep')}</button><button type="button" class="btn sm danger" data-onclick="${deleteLesson}">${t('Delete')}</button></div>`
    : html`<button type="button" class="link" data-onclick="${() => { e.ask = true; }}">${t('Delete this lesson')}</button>`;
  return html`<div class="hb" data-key="lesson">${head(t('Your lesson'), toLessons)}
    <main class="sp-main"><section class="ph-card" data-key="sent">
      <div class="eyebrow">${icon('check')} ${t('Sent to your teacher {when}', { when: ago(d.sent, db.now()) })}</div>
      <h2 dir="auto">${d.title}</h2>
      ${mine && mine.text ? html`<div class="sp-reply"><b>${icon('chat')} ${t('Your teacher wrote')}</b><p class="sp-pre" dir="auto">${mine.text}</p></div>` : ''}
      <div class="cl-parts">${d.blocks.map(partRead)}</div>
      <button type="button" class="btn" data-onclick="${takeBack}">${icon('pen')} ${t('Take it back to change it')}</button>
      <p class="hint">${t('If you change it, send it again when you are happy with it.')}</p>
      ${e.failed ? html`<p class="err">${t('That did not work. Check the internet connection, then try again.')}</p>` : ''}
      ${wipe}
    </section></main>
  </div>`;
}
function lessonsPage() {
  const list = myLessons();
  return html`<div class="hb" data-key="lessons">${head(t('Make a lesson'))}
    <section class="ph-card sp-make">
      <h3>${t('Is there something you would like to teach?')}</h3>
      <p class="hint">${t('Make a lesson with slides, pictures, questions and games, the same ones your teacher uses, and send it to them. You might be asked to present it.')}</p>
      ${list.map(x => { const rep = S.replies[x.lid], fr = rep && rep.text && (rep.at || 0) >= x.d.made; return html`<button type="button" class="sp-lesson" data-key="${x.lid}" data-onclick="${() => openLesson(x.lid)}">
        <span class="sp-ic ${x.d.sent ? 'q' : ''}">${icon(x.d.sent ? 'check' : 'pen')}</span>
        <span class="sp-part-t"><b dir="auto">${x.d.title || t('A lesson with no title yet')}</b>
          <small>${x.d.sent ? t('Sent to your teacher {when}', { when: ago(x.d.sent, db.now()) }) : tn(x.d.blocks.length, 'Not sent yet · {n} part', 'Not sent yet · {n} parts')}${fr ? ' · ' + t('your teacher wrote back') : ''}</small></span>
        ${icon('next')}</button>`; })}
      ${S.set !== undefined && !isOn(S.set, 'make') ? html`<p class="hint">${t('Your teacher has switched making lessons off for the class.')}</p>` : list.length < MAX_LESSONS ? html`<button type="button" class="btn ${list.length ? '' : 'primary'} big" data-onclick="${() => openLesson('')}">${icon('plus')} ${list.length ? t('Start another lesson') : t('Start a lesson')}</button>`
        : html`<p class="hint">${t('You have {n} lessons here, which is the most this page keeps. Delete one to make room for a new one.', { n: MAX_LESSONS })}</p>`}
    </section></div>`;
}

// ---------- "Delete my account" (account-delete.js, fetched only when it is pressed) ----------
let Leave = null;
const mayLeave = () => db.auth.signedIn() && !!db.auth.ownerId() && !db.auth.owner();   // never the owner (as account-delete.js canLeave)
const leaveNow = () => import('./account-delete.js').then(m => { Leave = m; m.askLeave(); }, err => console.warn(err));
const leaveSheet = () => (Leave ? Leave.leaveSheet() : '');

// ---------- before the class: waiting, declined, a teacher ----------

function outside() {
  const name = myName(), signOut = async () => { await db.auth.signOut(); forgetState(); location.hash = '#/'; };
  const teacher = db.auth.leader();
  const join = html`<button class="btn big" data-onclick="${() => { stayHome(); location.hash = '#/'; }}">${icon('play')} ${t('Join a lesson')}</button>`;      // (a code on the big screen is open to everyone)
  const leave = mayLeave() ? html`<button class="btn big ghost" data-onclick="${leaveNow}">${t('Delete my account')}</button>` : '';
  const as = t('You signed up as {name}.', { name: '{name}' }).split('{name}');
  const body = teacher ? html`<h1>${t('My garden')}</h1>
      <p class="muted">${t('You are a teacher, so you are not in the class as a student yet. To have a garden of your own and see the page as a student does, add yourself as a student on the People page.')}</p>
      <a class="btn primary big" href="#/lead/people">${t('Open People')}</a><a class="btn big" href="#/lead">${t('Teacher dashboard')}</a>`
    : S.away ? html`<h1>${t('Not in the class')}</h1>
      <p class="muted">${t('Your teacher has not added this account to the class. If you think this is a mistake, have a word with your teacher.')}</p>
      ${join}<button class="btn big" data-onclick="${signOut}">${t('Sign out')}</button>${leave}`
    : S.closed ? html`<h1>${t('Joining is closed')}</h1>
      <p class="muted">${t('Your teacher is not taking new students right now. Ask them to open it, then come back to this page.')}</p>
      ${join}<button class="btn big" data-onclick="${signOut}">${t('Sign out')}</button>${leave}`
    : html`<h1>${t('Waiting for your teacher')}</h1>
      <p class="muted">${as[0]}<b dir="auto">${name || t('a student')}</b>${as.slice(1).join('')} ${t('Your teacher will let you into the class. This page opens by itself when they do.')}</p>
      <div class="hb-wait" aria-hidden="true">${star()}${star()}${star()}</div>
      ${join}<button class="btn big" data-onclick="${signOut}">${t('Sign out')}</button>${leave}`;
  return html`<div class="hb" data-key="outside"><header class="hb-top">${homeLink()}</header>
    <div class="ph-card hb-out">${body}</div>${leaveSheet()}</div>`;
}

// until the data is in: the garden as it was last time, if this phone knows it (the first opening, and back from a page beside it: restLive)
function early() {
  if (!((window.siteBoot && !window.siteBoot.over || (live && S.screen === 'home')) && lastState())) return html`<div class="center"><div class="spinner"></div></div>`;
  if (Scene && !live) makeLive();
  lockScroll(true);
  return html`<div class="pg" data-key="home">${live ? html`<div class="pg-slot live" data-keep data-key="slot-live"></div>` : ''}</div>`;
}
export function view() {
  // once this render is on the page, the living garden is put in its place
  Promise.resolve().then(afterRender);
  if (S.me === undefined) return early();
  if (!S.me) { lockScroll(false); return outside(); }
  if (!loaded()) return early();
  // the garden page does not scroll; the pages of their own do
  lockScroll(S.screen === 'home' || S.screen === 'visit');
  if (S.screen !== 'home' && S.arrange) { S.arrange = false; try { if (live) live.arrange(false); } catch (e) { /* fine */ } }
  if (S.screen === 'lesson' && S.ed) return lessonPage();
  if (S.screen === 'task' && S.task) return taskPage();
  if (S.screen === 'own') return ownPage();
  if (S.screen === 'ask') return askPage();
  if (S.screen === 'name') return namePage();
  if (S.screen === 'gname') return gardenNamePage();
  if (S.screen === 'lessons') return lessonsPage();
  return homePage();
}
