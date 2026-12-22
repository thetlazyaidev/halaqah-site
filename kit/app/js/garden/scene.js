// The living picture of a student's garden: the sky of the hour, the long land you walk along,
// the beds and what stands on them, wind, water, light, and the camera. GARDEN-HANDOFF.md, part
// 3.4, is the contract this file keeps. The sums come from model.js; trees, house, lanterns and
// fountains are drawn by plants.js and build.js (plain stand-ins are used until those load).
//
// How a frame is made (as in samples/garden-sample.html, with more in it): the sky (sky.js) and
// the far hills (air.js) go straight onto the canvas; the land and everything on it is drawn in
// daylight colours onto a second, unseen canvas (its ground comes from ground.js), the light of
// the hour is laid over that, and it is put on top of the sky; then everything that gives light
// is added, and last a fine grain and darker corners.
import { MAX_SECTIONS, bedXY, bedsOf, siteXY, landOf, things, sections, nextLand, layout, suggestBed, growth, HOUSE_SCALE, BUILD_SCALE, road, STREAM, PATH_LIGHTS, GAP, nearestSpot, NEAR_Y, PLACES } from './model.js';
import { TREES, total } from '../garden-art.js';
import { TAU, clamp, lerp, smooth, hash, mix, css, skyState, createSky } from './sky.js';
import { createAir } from './air.js';
import { TREE, BEHIND } from './views.js';
import { createGround, middlePath, FORE, G_EDGE, G_FAR, G_NEAR, G_PAD, G_TOP, K_FAR, POOL, SOFT } from './ground.js';
import { createFilms } from './film.js';
import { LOOKS, LOOK_KEYS, lookOf } from './looks.js';
import { NIGHTS } from './night.js';
import { createPalace, tall, reach, STAGES } from './palace.js';
import { PLAN, FRONT, see, standing } from './palace-view.js';
import { SOLIDS } from './solids.js';
import { createPlay } from './play.js';
import { createOrnaments, SIZE as ORN } from './ornaments.js';
import { restPace, wind, createTurns, strength, remembered, PIXELS as DOTS, ASLEEP } from './rest.js';
import { cleanFeast, placeFeast, drawFeast, hitFeast, FEAST_SIZE } from './feast.js';
import { envOf, FAIR } from './env.js';
import { weatherAt, realDay, dayNumber, lightning, CALM } from './weather.js';
import { lift as hill, depthAt, between, idOf, shapeOf as landNo, pathY } from './terrain.js';
import { createWeather } from './weather-paint.js';
import { realSeason, tone } from './season.js';
export { warm } from './sprite.js';
import { paintJob, makeSprite, maskFor, ask, asked, TWO } from './sprite.js';
import { forget, release, watchPictures, picturesGone } from './fresh.js';
import { paintBack, placeOf, ridge, footOf, hangs, HIGH, BOX as BD } from './back.js';
import { LAND_WILD, BESIDE } from './wild.js';
const TURNS = { fig: 1, pomegranate: 1, almond: 1, vine: 1, cherry: 1, redbud: 1, magnolia: 1, maple: 1, ginkgo: 1, plum: 1, flame: 1, trumpet: 1, jacaranda: 1 };             // the trees that turn in fall and stand bare in winter (as FALLS in plants.js)

const HORIZON = 318, BACK = 322, LAND = 900, MIN_W = 420, TALL_W = 320, PIXELS = 2.6e6, FOCUS = 420, SKY_UP = 100;
const kAt = y => clamp(1 - (558 - y) / 405.9, 0.15, 1.25);     // how large things are at a depth (model.js's ROW_S, for any y)
const KB = kAt(BACK);
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };

// ---------- the drawings made by plants.js and build.js ----------
// They are loaded on their own so that the garden still shows (with plain stand-ins) if one is
// missing or broken. `artSeen` goes up when a drawing arrives, so pictures kept from before are made again.
const art = {}, NAMES = ['drawPlant', 'drawHouse', 'drawLantern', 'drawFountain', 'drawFlowers', 'drawFeature', 'drawFestive', 'drawBuild', 'drawPot', 'drawWild', 'drawKiosk'], WANT = { './plants.js': ['drawPlant', 'drawFlowers'], './palace.js': ['drawHouse'], './build.js': ['drawLantern', 'drawFountain', 'drawFeature'], './festive.js': ['drawFestive'], './builds.js': ['drawBuild', 'drawPot'], './wild.js': ['drawWild'], './back.js': ['drawKiosk'] };
// what may fall from a plant that is tapped (plants.js: fruitOf, leafOf, petalOf); plain colours until it is there
const kin = {};
let artSeen = 0;
const atHome = typeof location !== 'undefined' && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
const written = f => typeof f === 'function' && !/\{\s*\}\s*$/.test(Function.prototype.toString.call(f));       // not an empty place-holder
function loadArt(turn) {
  const jobs = [];
  for (const file of Object.keys(WANT)) {
    if (WANT[file].every(k => art[k] !== undefined)) continue;
    jobs.push(import(file + (turn ? '?again=' + turn : '')).then(m => { for (const k of NAMES) if (written(m[k]) && art[k] === undefined) { art[k] = m[k]; artSeen++; } for (const k of ['fruitOf', 'leafOf', 'petalOf', 'finely']) if (typeof m[k] === 'function') kin[k] = m[k]; }, () => {}));
  }
  // while the site is being worked on (on this computer only), look again for drawings that are not written yet
  Promise.all(jobs).then(() => { if (atHome && turn < 150 && NAMES.some(k => art[k] === undefined)) setTimeout(() => loadArt(turn + 1), 7000); });
}
loadArt(0);
// One of their drawings, or the stand-in when it is not there or has just failed.
function draw(name, c, a, b) {
  const f = art[name];
  if (f) {
    c.save();
    try { const out = TWO[name] ? f(c, a, b) : f(c, a); c.restore(); return out; }
    catch (e) { c.restore(); art[name] = null; artSeen++; if (typeof console !== 'undefined') console.warn('garden: ' + name + ' failed, using the plain drawing', e); }
  }
  c.save(); const out = TWO[name] ? STAND[name](c, a, b) : STAND[name](c, a); c.restore(); return out;
}

const STAND = {
  drawBuild(c, id, o) { const k = clamp((o.stage || 0) / 5); c.fillStyle = '#ead7aa'; c.fillRect(-80, -150 * k, 160, 150 * k); if (k >= 1) { c.fillStyle = '#c8744a'; c.beginPath(); c.moveTo(-94, -150); c.lineTo(-60, -190); c.lineTo(60, -190); c.lineTo(94, -150); c.closePath(); c.fill(); } return { h: 190 }; },
  drawPot(c) { c.fillStyle = '#5aa653'; c.beginPath(); c.arc(0, -24, 12, 0, TAU); c.fill(); c.fillStyle = '#bb653d'; c.fillRect(-8, -16, 16, 16); return { h: 36 }; },
  drawPlant(c, kind, o) {
    const g = clamp(o.g == null ? 1 : o.g), dry = clamp(o.dry || 0), seed = o.seed || 0, pts = [];
    if (g <= 0.01) return { h: 0, pts };
    const lean = Math.sin((o.t || 0) * 1.3 + seed) * 5 * (o.wind || 0);
    const H = (kind === 'rose' ? 70 : kind === 'vine' ? 125 : kind === 'palm' || kind === 'cypress' ? 235 : 175) * (0.1 + 0.9 * g);
    const leaf = css(mix([63, 143, 74], [201, 145, 47], dry * 0.8)), leaf2 = css(mix([95, 174, 86], [217, 176, 74], dry * 0.8));
    c.lineCap = 'round';
    if (g < 0.16) {
      const k = g / 0.16;
      c.strokeStyle = '#4c9a4e'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-2, -9 * k, lean * 0.2, -18 * k); c.stroke();
      c.fillStyle = '#62b35a'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * 6 * k + lean * 0.2, -18 * k, 7 * k, 3.4 * k, d * -0.5, 0, TAU); c.fill(); }
      return { h: 20 * k, pts: [[0, -18 * k]] };
    }
    c.strokeStyle = '#6d4a2e'; c.lineWidth = Math.max(2, (kind === 'rose' ? 3 : 9) * g);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(lean * 0.3, -H * 0.4, lean, -H * 0.72); c.stroke();
    if (kind === 'cypress') { c.fillStyle = leaf; c.beginPath(); c.ellipse(lean * 0.6, -H * 0.55, H * 0.13, H * 0.46, 0, 0, TAU); c.fill(); pts.push([lean, -H * 0.9], [0, -H * 0.5]); }
    else if (kind === 'palm') {
      c.strokeStyle = leaf; c.lineWidth = 5 * g;
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (0.05 + 0.9 * i / 8), L = H * 0.36, x = lean + Math.cos(a) * L, y = -H * 0.72 + Math.sin(a) * L * 0.4 + L * 0.25; c.beginPath(); c.moveTo(lean, -H * 0.72); c.quadraticCurveTo(lean + Math.cos(a) * L * 0.7, -H * 0.72 + Math.sin(a) * L, x, y); c.stroke(); pts.push([x, y]); }
    } else {
      const R = H * (kind === 'rose' ? 0.42 : 0.3);
      for (let i = 0; i < 6; i++) { const a = hash(seed + i * 3.1) * TAU, d = R * 0.55 * hash(seed + i * 1.7), x = lean + Math.cos(a) * d * 1.3, y = -H * 0.72 + Math.sin(a) * d; c.fillStyle = i % 2 ? leaf : leaf2; c.beginPath(); c.arc(x, y, R * (0.55 + 0.3 * hash(i + seed)), 0, TAU); c.fill(); pts.push([x, y]); }
      const dots = kind === 'rose' ? '#e86a92' : o.fruit > 0.3 ? '#e8843a' : o.bloom > 0.3 ? '#ffeef3' : null;
      if (dots && dry < 0.5) { c.fillStyle = dots; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(lean + (hash(seed + i * 5.3) - 0.5) * R * 2, -H * 0.72 + (hash(seed + i * 2.9) - 0.5) * R * 1.3, 3, 0, TAU); c.fill(); } }
    }
    return { h: H, pts };
  },
  drawHouse(c, o) {
    const st = Math.max(0, Math.min(12, o.stage | 0)), part = n => (st > n ? 1 : st === n ? clamp(o.reveal == null ? 1 : o.reveal) : 0);
    if (part(1) > 0) { c.fillStyle = '#8a6a48'; c.beginPath(); c.ellipse(0, 0, 150 * part(1), 12, 0, 0, TAU); c.fill(); }
    if (part(2) > 0) { c.fillStyle = '#d9c7a0'; c.fillRect(-135, -12 * part(2), 270, 12 * part(2)); }
    const wall = 120 * Math.max(part(3) * 0.5, part(4));
    if (wall > 0) { c.fillStyle = '#ead6ae'; c.fillRect(-125, -12 - wall, 250, wall); }
    if (part(5) > 0) { c.fillStyle = '#7a5230'; c.fillRect(-20, -12 - 70 * part(5), 40, 70 * part(5)); }
    if (part(6) > 0) { c.fillStyle = mix([70, 110, 150], [255, 214, 130], o.night || 0).reduce((s, v) => s + (v | 0) + ',', 'rgba(') + part(6) + ')'; c.fillRect(-90, -100, 30, 40); c.fillRect(60, -100, 30, 40); if (o.night > 0.3 && o.emit) { o.emit(-75, -80, 60, [255, 200, 120], 0.4 * o.night); o.emit(75, -80, 60, [255, 200, 120], 0.4 * o.night); } }
    if (part(7) > 0) { c.fillStyle = '#c8744a'; c.fillRect(-135, -132 - 14 * part(7), 270, 14 * part(7)); }
    if (part(8) > 0) { c.fillStyle = '#3fa7a3'; c.beginPath(); c.ellipse(0, -146, 70 * part(8), 80 * part(8), 0, Math.PI, 0); c.fill(); }
    return { h: 240 };
  },
  drawLantern(c, o) {
    const r = clamp(o.reveal == null ? 1 : o.reveal), lit = clamp(o.lit || 0), fl = 0.93 + 0.07 * Math.sin((o.t || 0) * 2.6 + (o.seed || 0));
    c.strokeStyle = '#3d3a4a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -78 * r); c.stroke();
    if (r > 0.6) { const k = (r - 0.6) / 0.4; c.fillStyle = '#c9952f'; c.fillRect(-9 * k, -96, 18 * k, 4); c.fillStyle = css(mix([185, 180, 165], [255, 233, 168], lit)); c.fillRect(-7 * k, -92, 14 * k, 18); if (lit > 0.02 && o.emit) { o.emit(0, -83, 100, [255, 196, 110], 0.6 * lit * fl); o.emit(0, -83, 10, [255, 244, 210], 0.9 * lit); } }
  },
  drawFountain(c, o) {
    const r = clamp(o.reveal == null ? 1 : o.reveal), flow = clamp(o.flow == null ? 1 : o.flow), t = o.t || 0;
    c.fillStyle = '#d9c7a0'; c.beginPath(); c.ellipse(0, -8 * r, 58 * r, 14 * r, 0, 0, TAU); c.fill(); c.fillRect(-58 * r, -8 * r, 116 * r, 8 * r);
    c.fillStyle = '#6fb1d0'; c.beginPath(); c.ellipse(0, -9 * r, 50 * r, 10 * r, 0, 0, TAU); c.fill();
    if (r > 0.5) { c.fillStyle = '#d9c7a0'; c.fillRect(-5, -40 * r, 10, 32 * r); }
    if (flow > 0.02 && r > 0.9) { c.strokeStyle = 'rgba(235,248,255,.85)'; c.lineWidth = 2.5; c.lineCap = 'round'; for (const d of [-1, 0, 1]) { c.beginPath(); c.moveTo(0, -40); c.quadraticCurveTo(d * 16, -40 - 30 * flow + Math.sin(t * 6 + d) * 2, d * 30, -10); c.stroke(); } }
  },
  drawFlowers(c, o) {
    const n = Math.max(1, Math.min(7, o.n | 0)), open = clamp(o.open == null ? 1 : o.open), cols = ['#f6a9c6', '#ffffff', '#ffd166', '#cdb9ff'];
    for (let i = 0; i < n; i++) {
      const x = (hash((o.seed || 0) + i * 3.7) - 0.5) * 34, hh = 9 + hash((o.seed || 0) + i * 8.8) * 8, sw = Math.sin((o.t || 0) * 1.8 + i) * 2 * (o.wind || 0);
      c.strokeStyle = '#3e7d45'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x, -hh * 0.6, x + sw, -hh); c.stroke();
      c.fillStyle = cols[(i + ((o.seed || 0) | 0)) % 4]; c.beginPath(); c.arc(x + sw, -hh, 1.2 + 2.6 * open, 0, TAU); c.fill();
    }
  },
  drawFeature(c, id, o) {
    const r = clamp(o.reveal == null ? 1 : o.reveal), lit = clamp(o.lit || 0);
    if (id === 'pathlight') { c.fillStyle = '#5a5668'; c.fillRect(-2, -22 * r, 4, 22 * r); c.fillStyle = css(mix([190, 185, 170], [255, 233, 168], lit)); c.beginPath(); c.arc(0, -25 * r, 5 * r, 0, TAU); c.fill(); if (lit > 0.02 && o.emit) o.emit(0, -25, 55, [255, 200, 120], 0.5 * lit); return; }
    if (id === 'bridge') { c.fillStyle = '#d9c7a0'; c.beginPath(); c.moveTo(-70 * r, 0); c.quadraticCurveTo(0, -34 * r, 70 * r, 0); c.lineTo(70 * r, -8); c.quadraticCurveTo(0, -46 * r, -70 * r, -8); c.closePath(); c.fill(); return; }
    if (id === 'tiles') { c.fillStyle = '#e8dcc0'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = (i % 2 ? 62 : 100) * r; c.lineTo(Math.cos(a) * q, -14 + Math.sin(a) * q * 0.3); } c.fill(); c.fillStyle = '#6fb1d0'; c.beginPath(); c.ellipse(0, -14, 50 * r, 14 * r, 0, 0, TAU); c.fill(); return; }
    if (id === 'rosearch') { c.strokeStyle = '#8a6a48'; c.lineWidth = 9; c.beginPath(); c.moveTo(-70, 0); c.lineTo(-70, -90 * r); c.quadraticCurveTo(0, -190 * r, 70, -90 * r); c.lineTo(70, 0); c.stroke(); c.fillStyle = '#e86a92'; for (let i = 0; i < 26 * r; i++) { const a = Math.PI * (1 + i / 26); c.beginPath(); c.arc(Math.cos(a) * 72, -90 + Math.sin(a) * 70, 6, 0, TAU); c.fill(); } return; }
    c.fillStyle = '#d9c7a0'; c.beginPath(); c.ellipse(0, -10 * r, 100 * r, 22 * r, 0, 0, TAU); c.fill(); c.fillRect(-8, -120 * r, 16, 110 * r); c.beginPath(); c.ellipse(0, -80 * r, 46 * r, 9 * r, 0, 0, TAU); c.fill();
    if ((o.flow || 0) > 0.02) { c.strokeStyle = 'rgba(235,248,255,.85)'; c.lineWidth = 3; for (const d of [-1, 1]) { c.beginPath(); c.moveTo(0, -120); c.quadraticCurveTo(d * 30, -150 * o.flow, d * 60, -14); c.stroke(); } }
  },
  drawWild() { return { h: 0 }; }, drawKiosk() { return { h: 0 }; },
  drawFestive() { return { h: 0, w: 0 }; },                              // no stand-in: without festive.js the garden is simply not dressed
};

// The stream of the second land runs between the beds (STREAM in model.js, which also keeps things off it).
const nearStream = (x, y, pad) => { for (const p of STREAM) if (Math.abs(p.x - x) < 20 + pad && Math.abs(p.y - y) < 9 + pad * 0.5) return true; return false; };

// Is this spot of a land's lawn free of beds, paths and water? (for grass and flowers; open: beds do not count,
// for what asks the things themselves where they stand)
const OWN = {}; for (const p of Object.values(PLACES)) OWN[landOf(p.s).id] = p;
function clearSpot(id, x, y, pad, open) {
  if (y > 566 || y < 328) return false;
  if (Math.abs(x - 450) < 24 + pad && y > 380 && !(id === 'stream' && y < 468)) return false;
  if (Math.pow((x - 450) / (80 + pad), 2) + Math.pow((y - 489) / (25 + pad * 0.5), 2) < 1) return false;
  if (Math.abs(x - 450) < 150 && y > 350 && y < 398) return false;
  if (id === 'court' && Math.abs(x - 450) < 330 + pad && y < 420 + pad * 0.3) return false;            // the palace, its terrace and its two pools
  const own = OWN[id]; if (own && Math.abs(x - own.x + own.s * LAND) < own.w + 14 + pad && y > own.y - own.up - 5 && y < own.y + 14 + pad * 0.4) return false;      // where a chosen building stands, or will
  if (!open) for (const b of bedsOf(0)) { const p = bedXY(b), dx = Math.abs(x - p.x), dy = y - p.y; if (dx < 52 * p.k + pad && dy > -12 - pad * 0.4 && dy < 15 + pad * 0.4) return false; }
  if (id === 'stream' && nearStream(x, y, pad)) return false;
  if (id === 'tiles' && Math.pow((x - 450) / (236 + pad), 2) + Math.pow((y - 374) / (28 + pad * 0.5), 2) < 1) return false;
  return true;
}

const FLOWERS_SHOWN = 60, PER_LAND = 8;

// =====================================================================================================
// The garden a page gets: the picture itself (paintGarden) and a keeper round it.
// A phone may take back the memory of every picture while the app is in the background, or when memory runs short: all that
// was painted is empty then, and stays so. The keeper notices it (the browser says so, or a test picture is found empty) and
// paints the garden again, as it was: the same things, the same place, the same hour.
// When that happens while one is looking, or the page was killed while the garden was shown, this phone has little memory
// to spare: from then on (for a week) the garden keeps fewer and smaller pictures (`thrift`).
const THRIFT = 'hl.garden.thrift', SHOWN = 'hl.garden.shown', memo = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* not kept */ } return null; };
let thrift = 1;
const spare1 = () => { thrift = Math.min(2.4, thrift * 1.5); memo(THRIFT, thrift.toFixed(2) + '|' + Date.now()); };
{ const [k, at] = String(memo(THRIFT) || '').split('|'); if (+k > 1 && Date.now() - at < 6048e5) thrift = Math.min(2.4, +k); else if (k) memo(THRIFT, null);
  const t = +memo(SHOWN); if (t && Date.now() - t < 9e5) spare1(); memo(SHOWN, null); }
export function createGarden(canvas, opts) {
  let own = paintGarden(canvas, opts), given = {}, on = true, framing = null, arranging = false, dead = false, lately = [], wait = 0, beat = 0;
  if (!picturesGone()) watchPictures();
  const showing = () => { memo(SHOWN, on && !dead && !document.hidden && canvas.isConnected ? String(Date.now()) : null); };
  // everything again, with fresh pictures
  function again(seen) {
    clearTimeout(wait); wait = 0; if (dead) return;
    const c = canvas.getContext('2d'); if (c && c.isContextLost && c.isContextLost()) { wait = setTimeout(() => again(seen), 400); return; }      // (the browser is not ready yet)
    const t = Date.now(); lately = lately.filter(v => t - v < 60000); if (lately.length >= 4) { wait = setTimeout(() => again(seen), 15000); return; } lately.push(t);
    if (seen) spare1();
    const x = own._stats().cam; try { own.destroy(); } catch (e) { /* it is empty anyway */ }
    forget(); watchPictures(); own = paintGarden(canvas, opts);
    own.set(given); own.look({ x }, true); if (arranging) own.arrange(true); if (framing) own.frame(framing); if (!on) own.stop();
  }
  const check = seen => { if (!dead && !wait && !document.hidden && picturesGone()) again(seen); };
  const lost = () => { if (!document.hidden) { clearTimeout(wait); wait = setTimeout(() => again(true), 300); } }, back = () => { clearTimeout(wait); wait = setTimeout(() => again(!document.hidden && beat > 0), 60); };      // (beat > 0: it had been shown for a while)
  const turned = () => { showing(); beat = 0; if (document.hidden) { try { own._trim(); } catch (e) { /* fine */ } } else { check(false); setTimeout(() => check(false), 700); } }, leaving = () => memo(SHOWN, null);
  canvas.addEventListener('contextlost', lost); canvas.addEventListener('contextrestored', back);
  document.addEventListener('visibilitychange', turned); window.addEventListener('pageshow', turned); window.addEventListener('pagehide', leaving);
  // (every half minute while shown: "still shown" is noted, it only has to be within the last 15 minutes; and the test picture is looked at)
  const watch = setInterval(() => { if (document.hidden || !on) return; beat++; showing(); if (own._still()) check(true); }, 30000); showing();
  const out = {
    set(o) { Object.assign(given, o); own.set(o); }, frame(o) { framing = o || null; return own.frame(o); }, arrange(v) { arranging = !!v; return own.arrange(v); },
    start() { on = true; showing(); own.start(); check(false); }, stop() { on = false; showing(); own.stop(); },
    destroy() { if (dead) return; dead = true; clearInterval(watch); clearTimeout(wait); memo(SHOWN, null); canvas.removeEventListener('contextlost', lost); canvas.removeEventListener('contextrestored', back); document.removeEventListener('visibilitychange', turned); window.removeEventListener('pageshow', turned); window.removeEventListener('pagehide', leaving); own.destroy(); },
    _again: again, _thrift: () => thrift,
  };
  for (const k of Object.keys(own)) if (!out[k]) out[k] = (...a) => own[k](...a);
  return out;
}

function paintGarden(canvas, opts) {
  opts = opts || {};
  const host = canvas.parentNode, X = canvas.getContext('2d', { alpha: false });
  let layer = document.createElement('canvas'), L = layer.getContext('2d');      // (let: the freshly painted land is handed over as the kept plate, and the old plate becomes the layer: keepBase)
  // The picture's last touch, a little darkness toward its corners, lies over the canvas as a layer of the page (air.finish painted it into
  // every picture: a whole screen of pixels each time). The browser lays it over on the graphics chip; a film darkens it with its opacity.
  const corners = document.createElement('div'); corners.className = 'gd-corners'; corners.setAttribute('aria-hidden', 'true');
  corners.style.cssText = 'position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;opacity:0.16'; canvas.insertAdjacentElement('afterend', corners); let cornersOp = 0.16;
  const placeCorners = (w, h) => { const r0 = 0.35 * Math.min(w, h), r1 = Math.hypot(w, h) * 0.62, s = corners.style; s.left = canvas.offsetLeft + 'px'; s.top = canvas.offsetTop + 'px'; s.width = w + 'px'; s.height = h + 'px'; s.background = 'radial-gradient(circle ' + r1.toFixed(1) + 'px at ' + (w / 2).toFixed(1) + 'px ' + (h * 0.58).toFixed(1) + 'px, rgba(5,8,25,0) ' + r0.toFixed(1) + 'px, rgb(5,8,25) ' + r1.toFixed(1) + 'px)'; };
  const darken = op => { if (Math.abs(op - cornersOp) > 0.001) { cornersOp = op; corners.style.opacity = op.toFixed(3); } };
  const quiet = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const calm = () => !!(opts.calm || (quiet && quiet.matches));
  const help = (job, done) => ask(job, 1, got => { if (!dead) done(got); }), sky = createSky(help), air = createAir({ ask: (job, done) => ask(job, 1, got => { if (dead) return; if (got && got.strips) layDown(got, cv => done({ cv })); else done(got); }) }), ground = createGround({ stream: STREAM, ask: askLaid }), palace = createPalace(help), falls = createWeather();

  // Large pictures (lawns, far ends) come from the helper in strips. One strip a frame is laid into a picture of our own, so
  // that no frame has to take in a large picture at once.
  const laying = [];
  function layDown(got, done) { laying.push({ got, cv: sheet(got.w, got.h), y: 0, done }); }
  // Each of the two helpers for lands gets one job at a time, and always the one that is nearest to what is in view (a soft picture
  // before a sharp one): who swipes far in one go does not wait for the lands that went by.
  const desk = [[], []], atWork = [0, 0];
  function askLaid(job, res, done) {
    const l = job.land ? 0 : 1; if (atWork[l] < 0) return false;
    desk[l].push({ job, res, done, at: job.land ? job.land.s : job.at, soft: job.land ? job.Q === SOFT : !!job.soft }); hand(l); return atWork[l] >= 0;
  }
  function hand(l) {
    const list = desk[l]; if (dead || atWork[l] || !list.length) return;
    let n = 0, best = 1e9; list.forEach((q, i) => { const far = Math.abs(q.at * LAND + 450 - camX) / LAND - (q.soft ? 0.9 : 0); if (far < best) { best = far; n = i; } });
    const q = list.splice(n, 1)[0]; atWork[l] = 1;
    const ok = ask(q.job, q.res, got => { atWork[l] = 0; if (dead) return; if (got && got.strips) layDown(got, cv => { got.cv = cv; got.strips = null; q.done(got); }); else q.done(got); hand(l); });
    if (!ok) { atWork[l] = -1; const all = [q, ...list.splice(0)]; setTimeout(() => { if (!dead) for (const w of all) w.done(null); }, 0); }       // (no helper: they are painted here)
  }
  function lay(n) {
    while (laying.length && n-- > 0) {
      const q = laying[0], p = q.got.strips.shift(); if (p) { q.cv.getContext('2d').drawImage(p, 0, q.y); q.y += p.height; p.close(); }
      if (!q.got.strips.length) { laying.shift(); q.done(q.cv); }
    }
  }
  // is a land's feature built? (asked for every plant in every frame: the garden is counted once a frame)
  let sumOf = null, sumAt = -1, sum = 0;
  const built = (gg, s) => { if (s === 0) return true; if (sumOf !== gg || sumAt !== frames) { sumOf = gg; sumAt = frames; sum = total(gg); } return sum >= landOf(s).at; };

  let snowed = false;

  // While the opening screen of the page still lies over the garden (cover(true)) nothing has to look right yet: few frames are
  // drawn, so that the time goes into the pictures, and what arrives is simply there, without fading in.
  let covered = false;

  // ----- what is shown -----
  let g = {}, sig = '', open = 1, all = [], order = [], patches = [], place = null, rest = 0, restTo = 0, lines = [], clockOff = 0, hourFix = null, wxFix = null, hasGarden = false;
  // whenFix: 'rise', 'set' or 'night' (a garden shown at the halaqah as its student chose): the hour follows the day's real sunrise and sunset there
  let whenFix = null, whenAt = '', whenVal = null, nightFix = null;       // nightFix: one of the skies of night.js, whatever the date says
  const nightShown = () => nightFix || (framed && framed.type === 'night' && NIGHTS[lk.night] ? lk.night : null);
  function hourNow() {
    if (hourFix != null) return hourFix;
    const at = framed && framed.type === 'night' ? 'night' : whenFix;     // (choosing a night sky: the garden is shown at night)
    if (!at) return null;
    const now = new Date(Date.now() + clockOff), k = at + now.getFullYear() + '.' + now.getMonth() + '.' + now.getDate() + (place ? place.lat + ',' + place.lon : '');
    if (k !== whenAt) {
      whenAt = k;
      const s0 = skyState({ place, now }), rise = isFinite(s0.rise) ? s0.rise : 6.5, set = isFinite(s0.set) ? s0.set : 18.5;
      whenVal = at === 'rise' ? rise + 0.3 : at === 'set' ? set - 0.15 : Math.min(23.6, set + 2.6);
    }
    return whenVal;
  }
  // the student's colours (looks.js, every part filled in; lkKey names them for kept pictures) and the season ('ramadan', 'eid' or '')
  let lawn = 0;                                                                        // the garden's own number (looks.js seedOf): its lawn is sown by it
  let lk = lookOf(null), lkKey = '', lkGlow = [255, 200, 120], season = '';         // lkGlow: the light of the chosen lantern glass on the ground
  let W = 0, H = 0, cw = 0, ch = 0, dpr = 1, U = 1, oy = 0, cx = 0, lift = 0, liftTo = 0;
  let tm = Math.random() * 40, running = false, dead = false, frames = 0, seenArt = artSeen, st = null, restNow = 0;
  const cam = { x: 450, v: 0, to: null, lo: 450, hi: 450 }, moved = new Map();
  // what a film asks of the picture (film.js writes, this file reads), and what waits for its film
  const fx = { cam: null, bars: 0, vign: 0, veil: 0, shift: null, rest: null, rain: 0, cloud: 0, sub: null, focus: null, mist: null, bloom: null, flow: 0, grow: null, flowers: null, feature: null, glows: [], rings: [], sweep: null,
    sky: null, lights: 0, haze: null, warm: 0 };   // a film's moods: sky = { shower, moon, moonA, rays, bow } (sky.js), lights = more drifting lights 0..1, haze = { a, lift, part, x } a ground mist
  const hold = { hide: new Set(), house: null, flowers: null, grew: false, land: null, rest: null, build: null, pots: null };   // build: { building: the parts shown }, pots: how many show
  let rd = road(null);                                                     // what is built of the house, the other buildings and the pots (model.js)

  // ----- the camera of this frame -----
  let camX = 450, Z = 1, FY = FOCUS, AY = 0;
  const zk = k => 1 + (Z - 1) * (0.25 + 0.75 * Math.min(1, k));
  const PS = y => { const k = kAt(y); return U * k * zk(k); };
  // The land has hills (terrain.js): a place is seen in the row y - hill(x, y); how large things are there is still decided by y alone.
  // PY without an x is a row of the picture itself, as on flat ground.
  // (above BACK, where the far end stands, the ground no longer narrows: its hills there move as one piece with what stands behind them; G_EDGE in ground.js)
  const kRow = r => kAt(Math.max(BACK, r));
  const PX = (x, y) => { const k = kRow(y - hill(x, y)); return cx + (x - camX) * U * k * zk(k); };
  const PY = (y, x) => { const r = x === undefined ? y : y - hill(x, y); return AY + (r - FY) * U * zk(kRow(r)); };
  // The way back: the place on the land that is seen at a point of the picture.
  function spotAt(px, py) { let r = FY + (py - AY) / U; if (Z !== 1) for (let k = 0; k < 3; k++) r = FY + (py - AY) / (U * zk(kRow(r))); const k = kRow(r), x = camX + (px - cx) / (U * k * zk(k)); return { x, y: depthAt(x, r) }; }
  // The wind at a place: a breath that always comes and goes (0..1), more of it as the weather brings wind, and the
  // gusts: fronts that run across the garden one after another, so one sees them coming through grass and trees.
  // Everything that leans, leans the way the clouds drift (`dir`).
  const G_SPAN = 1500, G_RUN = 290;
  let WX = CALM, dir = 1;
  const frontOf = n => 0.5 + 0.5 * hash(n * 1.93 + 0.7);
  function front(x) { if (WX.gust < 0.02 || calm()) return 0; const p = (x * dir - tm * G_RUN) / G_SPAN, n = Math.floor(p), f = p - n; return WX.gust * frontOf(n) * smooth((1 - f) / 0.1) * (1 - smooth((0.9 - f) / 0.42)); }
  const gust = x => calm() ? 0.5 + 0.35 * WX.wind : clamp(0.5 + 0.42 * Math.sin(x * 0.0032 * dir - tm * 0.6 + 1.3 * Math.sin(tm * 0.11)) + 0.18 * Math.sin(x * 0.009 * dir - tm * 1.37 + 2)) * (1 - 0.6 * WX.still) * (1 + 0.3 * WX.wind) + 0.35 * WX.wind + 1.5 * front(x) + puff(x);
  // a tap on the open sky by day sends a breath of wind through the garden, both ways from where the finger was
  let breath = null;
  function puff(x) { if (!breath) return 0; const t = tm - breath.t0; if (t > 2.6) { breath = null; return 0; } const q = (Math.abs(x - breath.x) - t * 640) / 190; return 2.3 * Math.exp(-q * q) * (1 - smooth((t - 1.5) / 1)); }
  const gusting = x => Math.min(1, gust(x));                             // for what only knows 0..1
  const sway = (x, ph) => (calm() ? 0 : dir * (0.016 * WX.wind + 0.05 * front(x)) * (1 + 0.5 * Math.sin(tm * 3.1 + (ph || 0))));   // a lamp in the wind
  // the white that lies on things: snow, or (less) the hoarfrost of a winter morning; and how much may be drawn just now (govern, below)
  let white = 0, flash = { a: 0, x: 0 }, leanNow = 0, ran = 0, V = null, fine = 1, plenty = 1;
  // The season of the garden: the student's choice (looks.js), else the real one. sea: what the painters are told ('' = summer, as everything is painted).
  let sea = '', time4 = 'summer';
  const GREENS = { drawPlant: 1, drawWild: 1, drawFlowers: 1, drawKiosk: 1 };
  function seasonNow(now) {
    time4 = wxForce && wxForce.season ? (wxForce.season === 'autumn' ? 'fall' : wxForce.season) : lk.season && lk.season !== 'real' ? lk.season : realSeason(now, !!place && place.lat < 0);
    const s = time4 === 'summer' ? '' : time4; if (s === sea) return; sea = s; ground.season(sea); farNow(); for (const v of softs.values()) if (v) letGo(v); softs.clear(); seenTrees.length = 0;
  }
  // The country beyond the walls is painted white once snow truly lies there in winter (season.js, 'snow'), and bare and brown again when it has melted.
  let snowy = false;
  function farNow() { snowy = sea === 'winter' && full.cover > (snowy ? 0.5 : 0.6); air.view(lk.view, snowy ? 'snow' : sea); }
  const bloomNow = kind => (WX.spring > 0.2 && (kind === 'almond' || kind === 'cherry' || kind === 'magnolia' || kind === 'pomegranate' || kind === 'orange' || kind === 'olive') ? (WX.spring > 0.6 ? 1 : 0.5) : 0);   // spring: these stand in blossom, whatever they have earned
  const goldNow = kind => (WX.autumn > 0.1 && TURNS[kind] ? Math.round(WX.autumn * 4) / 4 * 0.9 : 0);

  // ----- pictures kept from frame to frame -----
  // A thing that is drawn once is painted by a helper beside the page (sprite.js): the garden goes on meanwhile and puts the
  // picture in when it is there, softly, or at once in the place of another picture of the same thing (`alike`).
  const sprites = new Map(), sheets = new Map(), tufts = new Map(), backs = new Map(), coming = new Set(), likes = new Map();
  let spritePixels = 0, madeThisFrame = 0, madeMs = 0, atOnce = false, era = 0;
  const bare = sp => { if (sp.snowy) { spritePixels -= sp.snowy.px || 0; release(sp.snowy.cv); } else if (sp.white) release(sp.white); sp.snowy = sp.white = null; };     // its snow is gone
  const drop = sp => { spritePixels -= sp.px || 0; bare(sp); release(sp.mask); release(sp.cv); sp.cv = sp.mask = null; };
  function stored(key, sp, alike) {
    if (atOnce || covered || !running || (alike && likes.get(alike) && likes.get(alike).cv)) sp.born = null; else sp.born = tm;
    sp.used = frames; sprites.set(key, sp); spritePixels += sp.px; if (alike) likes.set(alike, sp);
    if (spritePixels > 15e6 / thrift || sprites.size > 260) for (const [k, v] of sprites) if (v.used < frames - 240) { sprites.delete(k); drop(v); }
    return sp;
  }
  // what: a job for sprite.js, or a function that makes the picture here and now (the sign with a name on it)
  let houseWas = 0;                                                      // which paved court lay before the palace when last seen whole (layLands)
  let missing = 0, early = false;                                        // how much of this frame was not there yet (early: it is only asked for beforehand)
  function keep(key, what, res, alike) {
    if (sea && (what.tree || GREENS[what.d])) { key += '|' + sea; what.sea = sea; }
    const sp = sprites.get(key); if (sp) { sp.used = frames; if (alike) likes.set(alike, sp); return sp; }
    const was = (alike && likes.get(alike)) || null, like = was && was.cv ? was : null; if (like) like.used = frames;
    if (!like && !early) missing++;
    if (coming.has(key)) return atOnce ? stored(key, made(what, res), alike) : like;
    if (!atOnce) {
      const mine = era; if (white > 0.03 && SNOWY[what.tree ? 'tree' : what.d]) what.white = SNOWY[what.tree ? 'tree' : what.d];
      if (typeof what !== 'function' && !byHand.has(key) && ask(what, res, got => {
        if (dead || mine !== era) { if (got) { release(got.cv); release(got.mask); release(got.white); } return; }
        coming.delete(key); if (sprites.has(key)) return;
        if (got) stored(key, got, alike); else byHand.add(key);
        if (!running) { clearTimeout(soon); soon = setTimeout(() => { if (!running && !dead) render(); }, 30); }
      })) { coming.add(key); return like; }
      if (madeThisFrame && (madeThisFrame >= 3 || madeMs > 5) && frames > 2) return like;                 // painted here: a few in a frame, so that nothing stutters
    }
    const t0 = performance.now(), out = stored(key, made(what, res), alike); out.mine = true; madeThisFrame++; madeMs += performance.now() - t0; return out;
  }
  const byHand = new Set(), made = (what, res) => (typeof what === 'function' ? what() : paintJob(what, res, draw, atOnce ? kin.finely : null)); let soon = 0;
  // All pictures are to be made again (another size, a drawing that has just arrived). What is there stays to be seen until its successor comes.
  function afresh() { era++; coming.clear(); byHand.clear(); sprites.clear(); spritePixels = 0; }
  const tierOf = px => (px <= 0.6 * U ? 0.55 : px <= 1.35 * U ? 1 : 2);
  function plantSprite(it, gr, dq, px) {
    const rl = it.kind === 'rose' ? lk : null;                          // only the rose takes a chosen colour (look.rose)
    const bl = gr.g > 0.3 ? Math.max(Math.round(gr.bloom * 2), 2 * bloomNow(it.kind)) : Math.round(gr.bloom * 2), gold = goldNow(it.kind);
    const tier = tierOf(px), key = it.kind + '|' + it.var + '|' + Math.round(gr.g * 25) + '|' + bl + '|' + Math.round(gr.fruit * 2) + '|' + dq + '|' + tier + (rl ? '|' + rl.rose : '') + (gold ? '|g' + gold : '');
    return keep(key, { d: 'drawPlant', a: it.kind, b: { g: Math.round(gr.g * 25) / 25, bloom: bl / 2, fruit: Math.round(gr.fruit * 2) / 2, dry: dq / 3, gold, wind: 0, t: 0, seed: 1 + it.var * 7.3, look: rl } }, Math.min(4.2, U * tier), it.key + '|' + it.kind);
  }
  const CUT = [0, 0.34, 0.67, 1], POW = CUT.map(v => Math.pow(v, 1.7));
  // Puts a kept picture on the land, bent by the wind: the foot stays, the top leans.
  let topY = 0, topWas = 0;                                                  // how high up in the picture something stands on the land's sheet: what is above is empty and need not be touched
  function putSprite(sp, sx, sy, s, flip, bend, alpha) {
    if (!sp || !sp.cv) return;
    if (sp.born != null) { const f = (tm - sp.born) / 0.4; if (f >= 1 || f < 0) sp.born = null; else alpha *= smooth(f); }     // (just arrived: it comes in softly)
    L.globalAlpha = alpha; const high = sy + sp.y0 * s - 3; if (high < topY) topY = high;
    const hgt = -sp.y0, w = sp.x1 - sp.x0;
    if (Math.abs(bend) < 0.002 || hgt < 8) { L.setTransform(s * flip, 0, 0, s, sx, sy); L.drawImage(sp.cv, sp.x0, sp.y0, w, sp.y1 - sp.y0); L.globalAlpha = 1; return; }
    for (let i = 0; i < 3; i++) {
      const v0 = CUT[i], v1 = CUT[i + 1], o0 = bend * hgt * POW[i], o1 = bend * hgt * POW[i + 1], m = (o1 - o0) / (v1 - v0), sh = -m / hgt, e = o0 - v0 * m;
      const rowTop = Math.round((-v1 * hgt - sp.y0) * sp.res), rowBot = i === 0 ? sp.cv.height : Math.round((-v0 * hgt - sp.y0) * sp.res) + 1;
      L.setTransform(s * flip, 0, s * sh, s, sx + s * e, sy);
      L.drawImage(sp.cv, 0, rowTop, sp.cv.width, rowBot - rowTop, sp.x0, sp.y0 + rowTop / sp.res, w, (rowBot - rowTop) / sp.res);
    }
    L.globalAlpha = 1;
  }
  // The snow on a kept picture, put on it after it is drawn, in the same way (leaves: also little heaps on the foliage).
  // The helper makes it, with the picture when there is snow already, else afterwards.
  const SNOWY = { drawPlant: [true], tree: [true], drawFlowers: [true, 2], drawWild: [true, 2], drawPot: [false, 2], drawLantern: [false, 2], drawFountain: [false, 2], drawBuild: [false, 3] };
  let whitesMade = 0;
  function whiten(sp, leaves, thick, land) {
    if (sp.snowy || !sp.cv) return sp.snowy;
    const put = (cv, late) => { const px = sp.px ? cv.width * cv.height : 0; spritePixels += px; return (sp.snowy = { cv, res: sp.whiteRes, x0: sp.x0, y0: sp.y0, x1: sp.x1, y1: sp.y1, px, born: late && running && !atOnce && !covered ? tm : null }); };
    if (sp.white) return put(sp.white);
    if (sp.asked && !atOnce) { if (covered && !early) missing++; return null; }
    if (whitesMade >= (covered ? 40 : 2) && !atOnce) return null; whitesMade++;
    if (!atOnce && sp.cv.close && sp.asked !== false) {
      sp.asked = ask({ snow: [leaves, thick, land], cv: sp.cv, res: sp.res }, 1, got => { sp.asked = !got && false; if (!got) return; if (dead || !sp.cv || sp.snowy) { release(got.cv); return; } sp.white = got.cv; sp.whiteRes = got.res; put(got.cv, true); });
      if (sp.asked) { if (covered && !early) missing++; return null; }
    }
    const cv = falls.snowOf(sp, leaves, thick, land); return put(cv, true);
  }
  function putWhite(sp, sx, sy, s, flip, bend, alpha, leaves, thick) {
    if (white < 0.03 || !sp || !sp.cv || !(alpha > 0.02)) return;
    const w = whiten(sp, leaves, thick); if (w) putSprite(w, sx, sy, s, flip, bend, alpha * Math.min(1, white * 1.15));
  }
  // soft round light, a soft shadow and a soft puff of mist, each made once
  const glowCache = new Map();
  function glowOf(col) {
    const key = (col[0] >> 3) + ',' + (col[1] >> 3) + ',' + (col[2] >> 3);
    let cv = glowCache.get(key);
    if (!cv) {
      if (glowCache.size > 90) glowCache.clear();
      cv = sheet(64, 64); const c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, css(col, 1)); gr.addColorStop(0.35, css(col, 0.42)); gr.addColorStop(1, css(col, 0)); c.fillStyle = gr; c.fillRect(0, 0, 64, 64); glowCache.set(key, cv);
    }
    return cv;
  }
  const blob = (inner, outer) => { const cv = sheet(96, 96), c = cv.getContext('2d'), gr = c.createRadialGradient(48, 48, 0, 48, 48, 48); gr.addColorStop(0, inner); gr.addColorStop(0.5, outer); gr.addColorStop(1, outer.replace(/[\d.]+\)$/, '0)')); c.fillStyle = gr; c.fillRect(0, 0, 96, 96); return cv; };
  const shadowBlob = blob('rgba(16,40,24,.55)', 'rgba(16,40,24,.22)'), mistBlob = blob('rgba(240,244,248,.75)', 'rgba(240,244,248,.3)');
  const ramp = (() => { const cv = sheet(128, 1), c = cv.getContext('2d'), gr = c.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, 'rgba(238,242,246,0)'); gr.addColorStop(1, 'rgba(238,242,246,1)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 1); return cv; })();

  // ----- lights gathered while the land is drawn, added afterwards -----
  const lights = []; let nLights = 0, em = null;
  function light(x, y, r, col, a, flat) { if (!(a > 0.004) || !(r > 0.3)) return; let o = lights[nLights]; if (!o) o = lights[nLights] = {}; o.x = x; o.y = y; o.r = r; o.col = col; o.a = a; o.flat = flat || 0; nLights++; }
  const emit = (x, y, r, col, a) => { if (em && (!em.cap || em.cap.n++ < em.cap.max)) light(em.x + (x * em.f - y * em.k) * em.s, em.y + y * em.s, r * em.s, col || [255, 220, 150], a * em.a); };
  // Draws one of the others' things, alive, with its foot at (sx, sy). `lean` (set just before, then cleared) tips it
  // about its foot (a tapped lantern swings); `lightCap` = { n, max } limits how many lights it may give (the festive pieces).
  let lean = 0, lightCap = null;
  function live(name, sx, sy, s, flip, alpha, a, b) {
    L.setTransform(s * flip, 0, -lean * s, s, sx, sy); L.globalAlpha = alpha; em = { x: sx, y: sy, s, f: flip, a: alpha, k: lean, cap: lightCap };
    const o = TWO[name] ? b : a; o.emit = emit;
    const out = draw(name, L, a, b); em = null; lean = 0; L.globalAlpha = 1; L.globalCompositeOperation = 'source-over';
    return out;
  }

  // ----- the garden as a list of things with places -----
  const KINDS = {}; TREES.forEach((t, i) => { KINDS[t.id] = i; });
  const FLEX = { palm: 1.25, cypress: 1.15, vine: 0.45, rose: 0.5 }, BOX = { tree: [150, 190], rose: [80, 70], lantern: [40, 96], fountain: [120, 72] };
  function grOf(i, daysBack) {
    const a = growth(daysBack ? Object.assign({}, g, { days: Math.max(0, (+g.days || 0) - daysBack) }) : g, i);
    return { g: a.g, bloom: a.bloom, fruit: a.fruit, age: a.age };
  }
  // the palace's paved court: none before it has begun, a small one, and a wide one once it has its towers (ground.js)
  const houseKind = () => { const n = hold.house != null ? hold.house : rd.stage; return n > 15 ? 2 : n > 0 ? 1 : 0; };
  // which of the chosen buildings has been begun in this land (its ground is laid then: ground.js)
  const siteIn = s => { for (const b of rd.builds) if (b.spot.s === s && (hold.build && hold.build[b.i] != null ? hold.build[b.i] : b.n) > 0) return b.id; return ''; };
  function landLook(s) {
    if (s < 0 || s >= MAX_SECTIONS) return { id: 'edge', name: '', built: false, s, sea };
    if (s > open) return { id: 'far', name: '', built: false, s, sea };
    const l = landOf(s);
    return { id: l.id, name: l.name, s, built: s === 0 || s === open || built(g, s), path: lk.path, lawn, sea, house: s === 0 ? houseKind() : 0, site: siteIn(s) };       // the land in the mist shows what it will hold; path: the colour of its paths (looks.js); lawn: this garden's own number
  }
  // one thing of the garden as the picture keeps it: where its foot is (x, y: any depth), its own small differences
  function itemOf(t, bed) {
    const p = bedXY(bed), h1 = hash(t.i * 7.31 + t.type.length * 3.7), box = BOX[t.type];
    return { what: 'thing', key: t.key, type: t.type, i: t.i, kind: t.kind, bed, x: p.x, y: p.y, k: p.k, var: t.i % 3, flip: h1 < 0.5 ? -1 : 1, size: 0.95 + 0.1 * hash(t.i * 3.17 + 1), ph: h1 * 9, flex: FLEX[t.kind] || 1, bw: box[0], bh: box[1], calm: 0 };
  }
  const byDepth = (a, b) => (a.z || a.y) - (b.z || b.y) || a.x - b.x;                       // nearer things are drawn later, over the farther ones
  function rebuild() {
    const n = sections(g), lay = layout(g), now = Date.now();
    for (const [key, m] of moved) { if (now - m.at > 6000 || (g.bed && +g.bed[key] === m.bed)) { moved.delete(key); continue; } if ((lay.has(key) || key.charAt(0) === 'o') && ![...lay.values()].includes(m.bed)) lay.set(key, m.bed); }
    open = hold.land != null ? Math.min(n, hold.land) : n;
    all = [];
    for (const t of things(g)) {
      const bed = lay.get(t.key); if (bed == null) continue;
      const it = itemOf(t, bed);
      if (t.type === 'tree') { it.gr = grOf(t.i, 0); const o = grOf(t.i, 1); it.old = o.age < it.gr.age && (o.g !== it.gr.g || o.bloom !== it.gr.bloom || o.fruit !== it.gr.fruit) ? o : null; }
      else it.gr = { g: 1, bloom: 1, fruit: 0, age: 99 };
      all.push(it);
    }
    // flowers: every patch keeps its place for good
    patches = [];
    const F = Math.max(0, Math.floor(+g.flowers || 0)), P = Math.min(FLOWERS_SHOWN, F);
    for (let j = 0; j < P; j++) {
      let s = Math.floor(j / PER_LAND); if (s >= n) s = j % n;
      const id = landOf(s).id; let x = 450, y = 540;
      for (let k = 0; k < 40; k++) { x = 26 + hash(j * 12.9 + k * 7.7 + 3) * 848; y = 336 + Math.pow(hash(j * 5.3 + k * 3.1 + 8), 0.75) * 226; if (clearSpot(id, x, y, 9)) break; }
      patches.push({ what: 'flowers', j, x: s * LAND + x, y, n: Math.min(7, 3 + Math.floor(hash(j * 3.3) * 3) + 2 * Math.floor((F - 1 - j) / FLOWERS_SHOWN)), seed: 1 + j * 1.618 });
    }
    order = all.concat(patches);
    for (let s = 0; s < n; s++) if (!s || built(g, s)) growWild(s);
    growBefore();
    for (let s = 0; s <= Math.min(n, MAX_SECTIONS - 1); s++) { const p = siteXY(s); order.push({ what: 'site', s, x: p.x, y: p.y, k: p.k }); }
    for (let s = 1; s < n; s++) if (landOf(s).id === 'lights') {
      for (const [dx, y] of PATH_LIGHTS) order.push({ what: 'plight', s, x: s * LAND + 450 + dx, y, k: kAt(y), seed: dx + y });
    }
    rd = road(g);
    for (const b of rd.builds) order.push({ what: 'build', i: b.i, id: b.id, n: b.n, s: b.spot.s, x: b.spot.x, y: b.spot.y, k: b.spot.k });
    potSpots(n, rd.pots).forEach((p, j) => order.push({ what: 'pot', j, x: p.x, y: p.y, k: kAt(p.y), seed: j }));
    if (season) for (const dx of [-31, 31]) order.push({ what: 'fest', x: 450 + dx, y: 404, k: kAt(404), seed: dx > 0 ? 2 : 1 });   // two lanterns along the path to the house (between the beds)
    if (typeof g.name === 'string' && g.name.trim()) order.push({ what: 'sign', x: SIGN_X, y: SIGN_Y, k: kAt(SIGN_Y) });   // the garden's name, beside the path
    for (const b of rd.builds) if (b.n > 0) atTheFootOf(b);
    if (rd.stage > 1) atTheFoot(Math.min(266, reach(rd.stage, 1)) * HOUSE_SCALE);
    if (put && put.it.what !== 'orn') putBack();                                                  // the thing that is being placed or moved just now stays in the hand
    order.push(...placeFeast(feast));
    // the ornaments of the road of days, and the pot with the surprise seed; what grows wild makes room for them
    const set0 = orns.place(Math.max(0, Math.floor(+g.days || 0)), n, (s, x, y, pad) => clearSpot(landOf(s).id, x, y, pad * 0.8) && !underThing(s * LAND + x, y, pad, 13) && !order.some(o => (o.what === 'pot' || o.what === 'sign') && Math.abs(o.x - s * LAND - x) < 26 + pad && Math.abs(o.y - y) < 14), opts.readonly ? null : seedling, lay);
    if (set0.length) { const clear = o => !set0.some(q => Math.abs(o.x - q.x) < ORN[q.id][0] + 16 && o.y > q.y - 9 && o.y < q.y + 16); order = order.filter(o => (o.what !== 'wild' && o.what !== 'flowers') || clear(o)); order.push(...set0); for (const o of set0) o.k = kAt(o.y); }
    if (put && put.it.what === 'orn') putBack();
    order.sort(byDepth);
    order.push(...toys.place(Array.from({ length: n }, (x, s) => s).filter(s => !s || built(g, s)).map(s => ({ s, id: landOf(s).id })),
      (s, x, y, pad) => clearSpot(landOf(s).id, x, y, Math.min(12, pad * 0.6)) && !underThing(s * LAND + x, y, pad, 13) && !order.some(o => (o.what === 'pot' || o.what === 'wild' || o.what === 'sign' || o.what === 'orn') && Math.abs(o.x - s * LAND - x) < (o.what === 'orn' ? ORN[o.id][0] * 0.8 : 22) + Math.min(16, pad) && Math.abs(o.y - y) < (pad > 30 ? 7 : 11)),
      opts.find ? opts.find() : null));
    order.sort(byDepth);
    tufts.clear(); backs.clear(); limits();
  }
  // Things to play with (play.js).
  const toys = createPlay({ lift: hill, gust, dir: () => dir, calm, spawn: (type, o) => spawn(type, o), wide: () => Math.max(1, open) * LAND, found: id => { if (opts.onTap) opts.onTap({ type: 'find', id }); } });
  // The ornaments (ornaments.js).
  let feast = null;                                                       // Ramadan's lantern path, the last ten nights, the first days of Dhul-Hijjah (feast.js; set({ feast }))
  let seedling = null;                                                    // the surprise seed that waits: { n, left, of } (set({ seed }))
  const orns = createOrnaments({ gust, dir: () => dir, calm, spawn: (type, o) => spawn(type, o), night: () => (st ? st.night : 0), hour: () => { const h = hourNow(); if (h != null) return h; const n = new Date(Date.now() + clockOff); return n.getHours() + n.getMinutes() / 60; }, star: () => { if (!meteor) shootStar(cw * rnd(0.25, 0.75), ch * rnd(0.08, 0.2)); } });
  // a thing that can be moved, by its key: of the beds, or an ornament (not the pot with the seed)
  const byKey = key => all.find(t => t.key === key) || orns.list().find(t => t.key === key && t.id !== 'seed') || null;
  function movable(px, py) { const hit = thingAt(px, py), orn = ornAt(px, py, true); return orn && orn.id !== 'seed' && !(hit && hit.y > orn.y + 3) ? orn : hit; }
  function ornAt(px, py, moving) {
    if (films.busy() || pickS || (arr.on && !moving) || lapse) return null; let best = null;
    for (const it of orns.list()) { const s = PS(it.y), x = (px - PX(it.x, it.y)) / s, y = (py - PY(it.y, it.x)) / s; if (Math.abs(x) < 160 && orns.hit(it, x, y, 14 * dpr / s) && (!best || it.y > best.y)) best = it; }
    return best;
  }
  function toyAt(px, py) {
    if (films.busy() || pickS || arr.on || lapse) return null;
    const list = toys.list(); let best = null;
    for (const it of list) { const s = PS(it.y), x = (px - PX(it.x, it.y)) / s, y = (py - PY(it.y, it.x)) / s; if (Math.abs(x) < 320 && toys.hit(it, x, y, 17 * dpr / s) && (!best || it.y > best.y)) best = it; }
    return best;
  }
  // What grows and lies about in an opened land by itself (wild.js: LAND_WILD), in loose groups, clear of beds, paths and water;
  // by the stream along its banks. Near the next land also its plants come in, and between two lands stand groups of bushes of
  // both (BESIDE), so that one passes into the other. Where a thing stands now, nothing grows; the rest keeps its place.
  // What grows round the foot of the palace, so that it stands in the garden and not on it: low lavender, box and roses along its
  // terrace on both sides of the steps, taller bushes at its corners.
  function atTheFoot(half) {
    const add = (kind, x, y, size, q) => order.push({ what: 'wild', foot: 1, kind, v: q % 3, s: 0, x: 450 + x, y, k: kAt(y), size, flip: hash(q + 7) < 0.5 ? -1 : 1, ph: hash(q + 8) * 9 });
    for (const d of [-1, 1]) {
      let q = d < 0 ? 40 : 60;
      add('laurel', d * (half + 12), 372, 1.05, q++); add('rosemary', d * (half + 4), 382, 1.1, q++); add('lavender', d * (half + 30), 387, 0.95, q++); add('box', d * (half - 16), 387.5, 0.95, q++);
      for (let x = half - 56, i = 0; x > 92; x -= 46, i++) add(['lavender', 'box', 'lavender', 'roses'][i % 4], d * (x + 8 * (hash(q) - 0.5)), 386 + 2.5 * hash(q + 3), 0.72 + 0.14 * hash(q + 5), q++);
      add('box', d * 78, 386, 0.8, q++); add('lavender', d * 60, FORE + 4, 0.8, q++); add('white', d * 92, FORE + 5, 0.9, q++);
    }
  }
  // The same for each of the other buildings: bushes close round its corners and along its front, left and right of its steps.
  const FOOT_OF = { pavilion: ['roses', 'lavender', 'box'], library: ['rosemary', 'lavender', 'roses'], gate: ['box', 'lavender', 'box'], orangery: ['lavender', 'white', 'rosemary'], wheel: ['iris', 'fern', 'white'] };
  function atTheFootOf(b) {
    const p = PLACES[b.id], f = p.k / 0.6, L3 = FOOT_OF[b.id]; let q = 80 + b.i * 30;
    const add = (kind, dx, dy, size) => { order.push({ what: 'wild', foot: 1, kind, v: q % 3, s: p.s, x: p.x + dx, y: p.y + dy * f, k: kAt(p.y + dy * f), size, flip: hash(q + 7) < 0.5 ? -1 : 1, ph: hash(q + 8) * 9 }); q++; };
    for (const d of [-1, 1]) {
      const w = p.w - (b.id === 'wheel' && d < 0 ? 0 : 2); add('laurel', d * (w + 10), -15, 0.86); add(L3[1], d * (w + 20), -5, 0.95); add(L3[0], d * (w + 5), 2, 0.9); add(L3[2], d * (w - 16), 4.5, 0.66); add(L3[1], d * (w - 40), 5.5, 0.62);
    }
  }  const WIDE = { lavender: 30, roses: 24, box: 20, rosemary: 22, meadow: 14, thyme: 14 };
  function growWild(s) {
    const id = landOf(s).id, here = [], x0 = s * LAND; let m = 0;
    const free = (x, y, pad) => { const n = x >= LAND ? 1 : 0; return clearSpot(n ? idOf(s + 1) : id, x - n * LAND, y, pad) && !underThing(x0 + x, y, 12, 12) && !patches.some(o => Math.abs(o.x - x0 - x) < 34 && Math.abs(o.y - y) < 12); };
    const add = (kind, x, y, size, q) => { const it = { what: 'wild', kind, v: m % 3, s, x: x0 + x, y, k: kAt(y), size, flip: hash(q + 7) < 0.5 ? -1 : 1, ph: hash(q + 8) * 9 }; here.push(it); order.push(it); };
    for (let c = 0; c < 4; c++) { const q0 = s * 23.7 + c * 9.1, cx = LAND + (hash(q0) - 0.5) * 150, cy = 344 + 58 * c + 30 * hash(q0 + 1); for (let j = 0; j < 4; j++, m++) { const q = q0 + j * 3.3, x = cx + (hash(q + 2) - 0.5) * 96, y = cy + (hash(q + 3) - 0.5) * 20, L = BESIDE[idOf(hash(q + 4) < 0.5 ? s : s + 1)]; if (y < 338 || y > 560 || !free(x, y, 8)) continue; add(L[(hash(q + 5) * L.length) | 0], x, y, 0.85 + 0.6 * hash(q + 6), q); } }
    for (const [own, count] of LAND_WILD[id] || []) for (let j = 0; j < count; j++, m++) {
      let kind = own;
      const bank = id === 'stream' && kind !== 'grass' && j % 4 !== 3;
      for (let t = 0; t < 26; t++) {
        const q = s * 41.3 + m * 5.7 + t * 2.9, grp = s * 17.9 + Math.floor(m / 4) * 8.3 + Math.floor(t / 6) * 3.1; let x, y;
        if (bank) { const p = STREAM[2 + Math.floor(hash(q) * (STREAM.length - 4))], d = (hash(q + 1) < 0.5 ? -1 : 1) * (27 + 16 * hash(q + 2)); x = p.x + p.nx * d; y = p.y + p.ny * d * 0.3 + 4 * hash(q + 3); }
        else { x = 30 + hash(grp) * 840 + (hash(q + 4) - 0.5) * 120; y = 340 + Math.pow(hash(grp + 1), 0.9) * 214 + (hash(q + 5) - 0.5) * 26; }
        if (x < 16 || x > 884 || y < 336 || y > 562 || !clearSpot(id, x, y, bank ? 1 : WIDE[kind] || 7) || underThing(x0 + x, y, 12, 12) || here.some(o => Math.abs(o.x - x0 - x) < 22 && Math.abs(o.y - y) < 6) || patches.some(o => Math.abs(o.x - x0 - x) < 34 && Math.abs(o.y - y) < 12)) continue;
        if (!bank) { const [a, b, u] = between(x0 + x, n => n), other = a === id ? b : a, far = a === id ? u : 1 - u, L = LAND_WILD[other]; if (L && hash(q + 9) < far) kind = L[(hash(q + 10) * Math.min(3, L.length)) | 0][0]; }
        add(kind, x, y, 0.75 + 0.6 * hash(q + 6), q); break;
      }
    }
  }
  // The lawn left of the palace, before the first land begins (a wide screen shows it): wildflowers in loose drifts, a few bushes
  // among them and lavender toward the palace, so that it is as full as the lawn on the other side.
  function growBefore() {
    const here = [], KIND = [['meadow', 'meadow', 'grass', 'white'], ['laurel', 'white', 'meadow'], ['lavender', 'white', 'rosemary'], ['meadow', 'wood', 'grass', 'meadow'], ['box', 'lavender', 'meadow']];
    for (let c = 0, m = 0; c < 21; c++) {
      const q0 = 611.3 + c * 13.7, cx = 190 - (c % 7) * 128 - 50 * hash(q0), cy = [360, 424, 500][(c / 7) | 0] + 44 * (hash(q0 + 1) - 0.5), L = KIND[(hash(q0 + 2) * KIND.length) | 0], n = 2 + ((hash(q0 + 3) * 3) | 0);
      for (let j = 0; j < n; j++, m++) {
        const q = q0 + j * 3.1, x = cx + (hash(q + 4) - 0.5) * 92, y = cy + (hash(q + 5) - 0.5) * 30;
        if (y < 338 || y > 552 || (x > 10 && !clearSpot(idOf(0), x, y, 12)) || underThing(x, y, 14, 12) || here.some(o => Math.abs(o.x - x) < 26 && Math.abs(o.y - y) < 9) || order.some(o => o.what === 'wild' && Math.abs(o.x - x) < 26 && Math.abs(o.y - y) < 9) || patches.some(o => Math.abs(o.x - x) < 34 && Math.abs(o.y - y) < 12)) continue;
        const it = { what: 'wild', kind: L[j % L.length], v: m % 3, s: 0, x, y, k: kAt(y), size: 0.8 + 0.55 * hash(q + 6), flip: hash(q + 7) < 0.5 ? -1 : 1, ph: hash(q + 8) * 9 }; here.push(it); order.push(it);
      }
    }
  }
  // The small pots that come when everything is built: in two lines across the lawn, between the rows of beds
  // (below the crowns, so no tree hides them), in the first land first and from its path outwards,
  // clear of the paths, the beds, the water and the garden's name.
  function potSpots(lands, want) {
    const out = [];
    for (let s = 0; s < lands && out.length < want; s++) {
      const here = [], gaps = [];                                        // in pairs with a gap between them, not one long row like a hedge; the gaps are used last
      for (const y0 of [524, 454]) for (let d = 36, i = 0; d <= 400; d += 36, i++) for (const x0 of [450 - d, 450 + d]) {
        const j = i * 2 + (x0 > 450 ? 1 : 0) + s * 7 + y0, x = x0 + 8 * (hash(j * 3.1) - 0.5), y = y0 + 9 * (hash(j * 5.7) - 0.5);
        if (y0 === 454 && s === 0 && x0 > 450 && x0 < 600) continue;      // the garden's name stands there
        if (clearSpot(landOf(s).id, x, y, 10)) (i % 3 === 2 ? gaps : here).push({ x: s * LAND + x, y });
      }
      out.push(...here, ...gaps);
    }
    // a pot whose place is taken by a thing the student put there goes to the next place; the others stay where they are
    const show = out.slice(0, want), more = out.slice(want), free = p => !underThing(p.x, p.y, 8, 12);
    for (let i = 0; i < show.length; i++) while (show[i] && !free(show[i])) show[i] = more.shift();
    return show.filter(Boolean);
  }
  // Is this spot of the ground under a thing that stands in the garden? (grass, pots and wildflowers keep clear of it)
  function underThing(x, y, pad, low) { for (const it of all) { const k = kAt(it.y); if (Math.abs(x - it.x) < (it.type === 'fountain' ? 62 : it.type === 'lantern' ? 14 : 40) + pad && Math.abs(y - it.y) < low * k + 2) return true; } return false; }
  function limits() {
    if (!cw) return;
    const hw = cw / (2 * U), a = -70 + hw, b = open * LAND + (nextLand(g) || hold.land != null ? 340 : 70) - hw;
    if (a > b) cam.lo = cam.hi = (a + b) / 2; else { cam.lo = a; cam.hi = b; }
    if (!opts.tour) cam.lo -= 120;                                        // room for what stands to the left of the palace (model.js LEFT)
  }

  // ----- size -----
  let wasFine = 1;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!(w > 1) || !(h > 1)) { cw = 0; return; }
    let d = Math.min(2, window.devicePixelRatio || 1);
    const most = Math.min(PIXELS, opts.tour ? PIXELS : DOTS) / thrift; if (w * h * d * d > most) d = Math.max(Math.min(d, 0.8), Math.sqrt(most / (w * h)));
    d *= fine;                                                           // (the governor's sharpness)
    if (w === W && h === H && d === dpr && cw) return;
    const old = U / wasFine; wasFine = fine;
    W = w; H = h; dpr = d; cw = canvas.width = layer.width = Math.round(w * d); ch = canvas.height = layer.height = Math.round(h * d); placeCorners(w, h);
    // an upright phone comes closer (fewer units across), so that the garden, not the sky, fills the screen
    U = Math.min(ch / 600, cw / (h > w * 1.25 ? TALL_W : MIN_W)); cx = cw / 2; oy = ch - 600 * U;
    // (kept pictures stay as they are when only the sharpness changes)
    if (Math.abs(U / fine / old - 1) > 0.06) { afresh(); dressed.clear(); ground.clear(); }
    host.style.setProperty('--gd-f', clamp(Math.min(w * 0.042, h * 0.058), 13, 44).toFixed(1) + 'px');
    limits(); cam.x = clamp(cam.x, cam.lo, cam.hi);
    if (framed) aim();
    if (!running || document.hidden) render(); else { stir(); render(); }      // (a canvas of a new size is empty: not for a moment)
  }

  // ================================= drawing the land =================================
  // The far hills and woods beyond the walls (air.js paints them, already in the colours of the hour):
  // they go straight onto the canvas, over the sky and behind the land.
  function drawHills(c = X) {
    c.setTransform(1, 0, 0, 1, 0, 0);
    air.hills(c, st, { w: cw, base: PY(HORIZON) + 3 * U, cx, cam: camX, U, zoom: Z, t: tm }, { rest: restNow, warm: fx.warm, rain: Math.max(WX.rain, 0.8 * (fx.rain || 0)), calm: calm() });
  }
  // The light and the air on the walls and the trees behind them: a low sun stands behind them, so they
  // are dark against it; and there is a little of the sky's own colour in front of them, more on a hazy day.
  function drawHaze() {                                                    // (strongest at the far end of the lawn, gone a little way towards us)
    const y1 = PY(BACK), y0 = y1 - 440 * PS(BACK), y2 = y1 + 62 * U, at = (y1 - y0) / (y2 - y0), wash = (col, a0, a1) => { const gr = L.createLinearGradient(0, y0, 0, y2); gr.addColorStop(0, css(col, a0)); gr.addColorStop(at, css(col, a1)); gr.addColorStop(at + (1 - at) * 0.4, css(col, a1 * 0.4)); gr.addColorStop(1, css(col, 0)); L.fillStyle = gr; L.fillRect(0, y0, cw, y2 - y0); };
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-atop';
    const low = smooth(1 - st.alt / 10) * smooth((st.alt + 9) / 6) * (1 - 0.7 * st.cast) * (1 - 0.5 * restNow);
    if (low > 0.03) wash(mix([34, 38, 84], [48, 36, 84], st.pm), 0.4 * low, 0.4 * low);
    const thick = Math.max(0.55 * WX.fog, 0.4 * WX.dust, 0.22 * WX.snow, 0.24 * WX.rain, 0.2 * WX.sand), a = clamp(0.1 + 0.22 * st.wx.haze + 0.3 * st.mist + thick, 0, 0.85) * (1 - 0.6 * st.night);
    if (a >= 0.02) wash(st.air, a * (0.35 + 0.5 * thick), a);
    L.globalCompositeOperation = 'source-over';
  }
  // The far end of a land: rolling ground, walls, what that land has there (back.js paints it, beside the page when it can).
  // Null until it is there; another size is asked for while the old one is still shown.
  const wanted = new Set(), spare = new Map(); let lastBack = -99;
  const viewNow = () => (BEHIND[lk.view] ? lk.view : 'hills');
  function backSheet(look) {
    const place = placeOf(look.id, look.built), v = landNo(look.s), view = viewNow(), res = Math.min(2.2, Math.round(U / fine * KB * 1.25 * 20) / 20), alike = place + '|' + v + (look.built ? '|1' : '|0'), key = alike + '|' + view + '|' + sea, sh = sheets.get(key);
    if (sh) { sh.used = frames; spare.set(alike, sh); if (Math.abs(sh.res / res - 1) < 0.08) return sh; }
    const job = { id: place === 'far' ? 'far' : look.id, built: !!look.built, s: v, view, sea: sea || undefined }, snow = white > 0.03, like = sh || spare.get(alike);
    const put = got => { const was = sheets.get(key); got.used = frames; got.born = atOnce || covered || !running || (spare.get(alike) && spare.get(alike).cv) ? null : tm; sheets.set(key, got); spare.set(alike, got); if (was && was !== got) letGo(was); if (sheets.size > 5) for (const [k, o] of sheets) if (o.used < frames - 90) { sheets.delete(k); letGo(o); } return got; };
    if (atOnce) return put(paintBack(job, res));
    if (!wanted.has(key)) {
      const come = got => { wanted.delete(key); if (dead) return; put(got || paintBack(job, res)); if (!running) { clearTimeout(soon); soon = setTimeout(() => { if (!running && !dead) render(); }, 30); } };
      if (askLaid({ back: job, white: snow, at: look.s }, res, come)) wanted.add(key);
      else if (frames - lastBack > 20 || frames < 3) { lastBack = frames; return put(paintBack(job, res)); }           // (no helper: one at a time, here)
    }
    return like && like.cv ? like : softBack(look);
  }
  // the small, soft picture of a far end
  const softs = new Map();
  function softBack(look) {
    const place = placeOf(look.id, look.built), v = landNo(look.s), view = viewNow(), key = place + '|' + v + (look.built ? '|1' : '|0') + '|' + view + '|' + sea, sh = softs.get(key);
    if (sh !== undefined) return sh;
    if (atOnce || !running) return null;
    softs.set(key, null);
    if (!askLaid({ back: { id: place === 'far' ? 'far' : look.id, built: !!look.built, s: v, view, sea: sea || undefined }, white: white > 0.03, soft: true, at: look.s }, 0.5, got => { if (!got || !got.cv) return; if (viewNow() !== view || softs.get(key) !== null) { release(got.cv); release(got.white); softs.delete(key); return; } got.born = covered ? null : tm; got.used = frames; softs.set(key, got); })) return null;
    return null;
  }
  function letGo(o) { bare(o); release(o.cv); o.cv = null; for (const [k, v] of spare) if (v === o) spare.delete(k); }
  // ----- Ramadan and Eid -----
  // The walls: strings of lights (warm for Ramadan, many-coloured for Eid) from pier to pier or tower to tower,
  // bunting for Eid, and in the courtyard a few crescents hanging in the arches. Painted once, in daylight
  // colours, into the wall's picture; the light each bulb gives at night is kept with the wall's own lamps
  // (at most WALL_LIGHTS of them a land).
  const WALL_LIGHTS = 40, dummy = sheet(4, 4).getContext('2d');
  const dressed = new Map();
  function dressOf(look) {
    if (!season || !art.drawFestive || look.s < 0 || look.s >= open) return null;
    const place = placeOf(look.id, look.built), key = season + '|' + place + '|' + landNo(look.s); let o = dressed.get(key); if (o) return o;
    const eid = season === 'eid', got = [], lamps = [], res = Math.min(2, U / fine * KB * 1.15), cv = sheet((LAND + 2 * BD.M) * res, (BD.TOP + BD.BOT) * res), c = cv.getContext('2d'); c.setTransform(res, 0, 0, res, BD.M * res, BD.TOP * res);
    const piece = (what, x, y, o, sc) => {
      const base = Object.assign({ t: 0, wind: 0, night: 0, seed: (x * 0.37 - y * 0.11 + 90) % 7, colors: eid ? 'many' : 'warm' }, o);
      c.save(); c.translate(x, y); if (sc) c.scale(sc, sc); draw('drawFestive', c, what, Object.assign({}, base, { emit: NOLIGHT })); c.restore();
      // the same piece again, unseen, at night: only to learn where its lights are
      dummy.setTransform(1, 0, 0, 1, 0, 0); draw('drawFestive', dummy, what, Object.assign({}, base, { night: 1, emit: (ex, ey, r, col, a) => got.push([x + ex * (sc || 1), y + ey * (sc || 1), r * (sc || 1), col, a]) }));
    };
    hangs(look.id, look.built, look.s).forEach(([x0, y0, x1, y1], i) => piece(eid && place !== 'court' && i % 2 ? 'bunting' : 'lights', x0, y0, { w: x1 - x0, dy: y1 - y0, sag: Math.min(24, (x1 - x0) * 0.1) }));
    if (place === 'court') { const u = footOf(look.s, 450); if (eid) for (const x of [76, 225, 525, 675]) piece('bunting', x, -94 - u, { w: 149, dy: 0, sag: 9 }); else for (const x of [150, 300, 600, 750]) piece('crescent', x, -149 - u, {}, 0.8); }
    const step = Math.ceil(got.length / WALL_LIGHTS);                       // fewer, larger lights rather than too many
    for (let i = 0; i < got.length; i += step) { const q = got[i]; lamps.push([q[0], q[1], q[2] * (1 + 0.25 * (step - 1)), q[3], q[4], 1]); }
    o = { cv, res, lamps }; dressed.set(key, o); return o;
  }
  const festCap = { n: 0, max: 44 };                                       // the most lights the pieces drawn live may give in a frame
  const festLit = n => Math.min(1, n * 2.4);                            // the season's lights come on at sunset (iftar), before the garden's own lamps
  const festNight = () => festLit(st.night) * (1 - smooth(restNow * 1.6));
  function festLive(id, sx, sy, s, o) { lightCap = festCap; live('drawFestive', sx, sy, s, 1, 1, id, o); lightCap = null; }
  // The palace: lights along its walls and over its gate, a banner in the great arch, Eid's garlands along the
  // terrace, and two Ramadan lanterns standing before the steps. Measures are the palace's own (palace-parts.js).
  function dressHouse(sx, sy, s, stage) {
    const eid = season === 'eid', o = { t: tm, wind: calm() ? 0 : gusting(450) * 0.4 + 0.5 * front(450), night: festNight(), colors: eid ? 'many' : 'warm' };
    const eye = standing((cw / 2 - sx) / s), at = (id, x, y, more, k, z) => { const p = see(x, y, z == null ? FRONT : z, eye); festLive(id, sx + p[0] * s, sy + p[1] * s, s * (k || 1) * p[2], Object.assign({}, o, more)); };      // z: which of its walls it hangs on
    for (const d of [-1, 1]) at('fanous', d * 78, 29, { seed: d > 0 ? 3 : 0 }, 0.56);
    if (stage < 4) return;
    at('lights', -62, -182, { w: 124, dy: 0, sag: 13, seed: 4 }, 1, 3);
    if (stage >= 6) for (const d of [-1, 1]) { const y = stage >= 13 ? -150 : -90; at('lights', d > 0 ? 88 : -156, y, { w: 68, dy: 0, sag: 7, seed: 5 + d }, 1, PLAN.halls + 3); if (eid) at('garland', d > 0 ? 66 : -150, -14, { w: 84, dy: 0, sag: 7, seed: 2 + d }); }
    at('banner', -35, -101, { w: 70, text: eid ? 'Eid Mubarak' : 'Ramadan Mubarak', seed: 6 }, 1, 2);
  }
  const TREES_BEHIND = { court: 6, arches: 4, orchard: 9, canopy: 4, stream: 5, terrace: 6 };
  function backTrees(look) {
    let t = backs.get(look.s);
    if (!t) {
      t = []; const s = look.s, n = TREES_BEHIND[placeOf(look.id, look.built)] || 7;
      for (let i = 0; i < n; i++) {
        const h1 = hash(s * 13.7 + i * 5.3 + 2), h2 = hash(s * 7.1 + i * 9.7 + 4), x = (i + 0.15 + 0.7 * h2) * LAND / n;
        let kind = 'round', q = h1 * 100; if (look.id !== 'orchard') for (const [k, n2] of BEHIND[lk.view]) { kind = k; q -= n2; if (q < 0) break; }   // the trees of the chosen view (views.js)
        t.push({ x: s * LAND + x, kind, v: i % 3, sc: 0.7 + 0.44 * hash(s + i * 3.9), up: ridge(s * LAND + x) - 9 });       // (they stand just behind the top of the slope)
      }
      backs.set(s, t);
    }
    return t;
  }
  const farTree = (t, px) => keep('back|' + t.kind + t.v + '|' + tierOf(px), { tree: t.kind, v: t.v }, Math.min(3, U * tierOf(px)), 'back|' + t.kind + t.v);
  function drawBackdrops() {
    const sc = PS(BACK), half = cw / (2 * sc), a = Math.floor((camX - half - 90) / LAND), b = Math.floor((camX + half + 90) / LAND), gy = PY(BACK), lit = st.night * (1 - restNow), wide = (LAND + 2 * BD.M) * sc, high = (BD.TOP + BD.BOT) * sc, top = gy - BD.TOP * sc;
    for (let s = a; s <= b; s++) {
      const look = landLook(s);
      for (const t of backTrees(look)) {
        const sx = cx + (t.x - camX) * sc; if (sx < -90 * sc || sx > cw + 90 * sc) continue;
        const px = sc * t.sc, sp = farTree(t, px);
        const bend = calm() ? 0 : dir * (0.01 + 0.03 * gust(t.x)) * (t.kind === 'round' ? 0.5 : 1);
        putSprite(sp, sx, gy - t.up * sc, px, 1, bend, 1); putWhite(sp, sx, gy - t.up * sc, px, 1, bend, 1, true);
      }
    }
    L.setTransform(1, 0, 0, 1, 0, 0); L.fillStyle = css(ground.lawnAt(G_FAR + 22)); L.fillRect(0, PY(HORIZON), cw, 14 * U);          // (grass, until the rest is there)
    if (films.busy() && wanted.size < 2) for (const s of [b + 1, a - 1]) backSheet(landLook(s));       // a film may walk on
    for (let s = a; s <= b; s++) {
      const look = landLook(s), sh = backSheet(look), x = cx + (s * LAND - BD.M - camX) * sc; if (x > cw || x + wide < 0) continue;
      let rise = 1, saved = false;
      if (fx.feature && fx.feature.s === s && (look.id === 'arches' || look.id === 'terrace')) {            // being built, in its film
        rise = fx.feature.reveal; const plain = backSheet({ id: 'far', s, built: false });
        if (plain) L.drawImage(plain.cv, x, top, wide, high);
        if (rise <= 0.001 || !sh) continue;
        L.save(); saved = true; L.beginPath(); L.rect(x, gy - BD.TOP * sc * rise, wide, BD.TOP * sc * rise + BD.BOT * sc); L.clip(); L.globalAlpha = smooth(rise * 3);
      }
      if (!sh) { missing++; continue; }
      let come = 1; if (sh.born != null) { const f = (tm - sh.born) / 0.5; if (f >= 1 || f < 0) sh.born = null; else come = smooth(f); }
      if (come < 1) { const under = softs.get(placeOf(look.id, look.built) + '|' + landNo(look.s) + (look.built ? '|1' : '|0') + '|' + viewNow()); if (under && under !== sh && under.cv) L.drawImage(under.cv, x, top, wide, high); L.globalAlpha = come; }
      L.drawImage(sh.cv, x, top, wide, high);
      if (white > 0.03) { const w = whiten(sh, true, 3, true); if (w) { const f = w.born == null ? 1 : clamp((tm - w.born) / 0.5); L.globalAlpha = Math.min(1, white * 1.1) * come * smooth(f); L.drawImage(w.cv, x, top, wide, high); } }
      const dress = dressOf(look); if (dress) { L.globalAlpha = come; L.drawImage(dress.cv, x, top, wide, high); }
      L.globalAlpha = 1; if (saved) { L.restore(); L.globalAlpha = 1; }                     // always undone (it was left clipped when the reveal reached 1, hiding the lawn for good)
      if (lit > 0.02 && s < open) for (const list of [sh.lamps, dress ? dress.lamps : []]) for (const [lx, ly, r, col, al, fest] of list) light(x + (lx + BD.M) * sc, gy + ly * sc, r * sc, col, al * (fest ? festLit(lit) : lit) * (0.97 + 0.03 * Math.sin(tm * 1.1 + lx)));      // lamps burn steady
    }
  }
  // a four-sided piece of the ground, given in the land's own measures
  const edge = (xa, ya, xb, yb, n, go) => { for (let i = 0; i <= n; i++) { const x = lerp(xa, xb, i / n), y = lerp(ya, yb, i / n); if (go && !i) L.moveTo(PX(x, y), PY(y, x)); else L.lineTo(PX(x, y), PY(y, x)); } };
  const quad = (x0, y0, x1, y1) => { const n = Math.max(1, Math.ceil((x1 - x0) / 40)), m = Math.max(1, Math.ceil((y1 - y0) / 10)); edge(x0, y0, x1, y0, n, true); edge(x1, y0, x1, y1, m); edge(x1, y1, x0, y1, n); edge(x0, y1, x0, y0, m); L.closePath(); };
  // the path along the front, which winds a little (terrain.js)
  // a strip that follows the ground: mid(y) its middle, wide(y) half its width, from depth y0 to y1
  const strip = (mid, wide, y0, y1) => { const n = Math.ceil((y1 - y0) / 4), row = i => lerp(y0, y1, i / n); for (let i = 0; i <= n; i++) { const y = row(i), x = mid(y) + wide(y); if (i) L.lineTo(PX(x, y), PY(y, x)); else L.moveTo(PX(x, y), PY(y, x)); } for (let i = n; i >= 0; i--) { const y = row(i), x = mid(y) - wide(y); L.lineTo(PX(x, y), PY(y, x)); } L.closePath(); };
  const frontPath = x0 => { for (let i = 0; i <= 30; i++) { const x = x0 + i * 30, y = pathY(x) - 16; if (i) L.lineTo(PX(x, y), PY(y, x)); else L.moveTo(PX(x, y), PY(y, x)); } for (let i = 30; i >= 0; i--) { const x = x0 + i * 30, y = pathY(x) + 16; L.lineTo(PX(x, y), PY(y, x)); } L.closePath(); };
  const oval = (x, y, rx, flat) => { const s = PS(y), px = PX(x, y), py = PY(y, x); L.moveTo(px + rx * s, py); L.ellipse(px, py, rx * s, rx * s * (flat || 0.3), 0, 0, TAU); };
  // The ground. ground.js paints each land's lawn, paths and courts once, in the picture's own
  // perspective; here a land's picture is laid down with one slanted draw (in thin bands while a
  // film has moved in close, which bends the perspective a little).
  function drawGround() {
    L.setTransform(1, 0, 0, 1, 0, 0);
    const y0 = PY(HORIZON), kf = PS(HORIZON), a = Math.floor((camX - cx / kf) / LAND), b = Math.floor((camX + cx / kf) / LAND), nowT = performance.now(), found = [];
    const laid = []; let whole = true;
    for (let s = a; s <= b; s++) {                                         // (a land's small, soft picture lies there until the sharp one has come)
      const look = landLook(s), m = ground.land(look, U / fine), there = m && (covered || nowT - m.born >= 420), q = there || atOnce ? null : ground.land(look, SOFT);
      if (s === 0) {                                                       // the palace has just begun or got its towers: the court as it was until the new one is there
        if (there) houseWas = look.house;
        else if (houseWas !== look.house) { const o = Object.assign({}, look, { house: houseWas }), p = ground.land(o, U / fine) || ground.land(o, SOFT); if (p) laid.push(o, p); }
      }
      found.push(look, m); if (q) laid.push(look, q); if (!there && (covered || !(q && nowT - q.born >= 420))) whole = false;
    }
    laid.push(...found); if (!whole) missing++;
    if (WX.cover > 0.03) for (let s = a; s <= b; s++) { const look = landLook(s), m = ground.snow(look, U / fine, WX.cover, calm()); if (m) laid.push(look, m); }   // the snow lies over them
    if (!whole) {                                                         // until a land's own picture is ready: a plain lawn
      const gr = L.createLinearGradient(0, y0, 0, PY(G_NEAR)); for (const f of [0, 0.16, 0.42, 0.74, 1]) gr.addColorStop(f, css(ground.lawnAt(G_FAR + f * (G_NEAR - G_FAR))));
      L.fillStyle = gr; L.fillRect(0, PY(HORIZON + 5), cw, ch - PY(HORIZON + 5) + 2);
    }
    const yn = PY(G_NEAR) - 1;                                            // the near side of the path (seen when a film lifts the picture)
    if (yn < ch) { const gr = L.createLinearGradient(0, yn, 0, yn + 170 * U); gr.addColorStop(0, css(tone([71, 131, 76], sea))); gr.addColorStop(1, css(tone([43, 92, 59], sea))); L.fillStyle = gr; L.fillRect(0, yn, cw, ch - yn); L.fillStyle = 'rgba(60,44,24,.3)'; L.fillRect(0, yn, cw, Math.max(1, 2 * U)); }
    const step = Math.abs(Z - 1) < 0.002 ? 0 : clamp(0.5 / (Math.abs(Z - 1) * 0.00185 * cx), 0.75, 24);
    for (let i = 0; i < laid.length; i += 2) {
      const look = laid[i], m = laid[i + 1]; if (!m) continue;
      const q = U / m.Q, C = camX - look.s * LAND + G_PAD, wide = m.cv.width;
      L.globalAlpha = covered ? 1 : clamp((nowT - m.born) / 400);
      const over = Math.ceil((G_EDGE - G_TOP) * m.Q - 1e-6), r0 = G_TOP + over / m.Q, zf = zk(K_FAR); L.setTransform(q * zf, 0, 0, q * zf, cx - C * U * K_FAR * zf, PY(r0)); L.drawImage(m.cv, 0, 0, Math.ceil(wide * K_FAR / kAt(G_NEAR)) + 2, over, 0, -over, Math.ceil(wide * K_FAR / kAt(G_NEAR)) + 2, over);      // (the hills that stand above the row of the far end, r0: they move as one piece with it)
      if (!step) { L.setTransform(q, 0, -C * q / 405.9, q, cx - C * U * kAt(r0), PY(r0)); L.drawImage(m.cv, 0, over, wide, m.cv.height - over, 0, 0, wide, m.cv.height - over); continue; }
      for (let ya = r0; ya < G_NEAR;) {
        const yb = ya >= 558 ? G_NEAR : Math.min(558, ya + step), sa = PY(ya), sb = PY(yb);
        if (sb >= -2 && sa <= ch + 2) {
          const ka = kAt(ya), kb = kAt(yb), za = zk(ka), zb = zk(kb), zm = (za + zb) / 2, ra = over + (ya - r0) * m.Q, rows = (yb - ya) * m.Q, mc = C * m.Q * (ka + kb) / 2;
          const sl = (q * mc * (zb - za) - C * U * (kb * zb - ka * za)) / rows, dy = (sb - sa) / rows, tall = Math.min(rows + 1, m.cv.height - ra);
          L.setTransform(q * zm, 0, sl, dy, cx + q * mc * (za - zm) - C * U * ka * za - sl * ra, sa - dy * ra);
          L.drawImage(m.cv, 0, ra, wide, tall, 0, ra, wide, tall);
        }
        ya = yb;
      }
    }
    L.globalAlpha = 1; L.setTransform(1, 0, 0, 1, 0, 0);
    if (WX.frost > 0.03) { const gr = L.createLinearGradient(0, y0, 0, ch), k = 0.42 * WX.frost * (1 - WX.cover); gr.addColorStop(0, css([226, 238, 250], 0)); gr.addColorStop(0.08, css([226, 238, 250], k)); gr.addColorStop(0.6, css([226, 238, 250], 0.7 * k)); gr.addColorStop(1, css([226, 238, 250], 0.4 * k)); L.fillStyle = gr; L.fillRect(0, y0, cw, ch - y0); }   // hoarfrost
    try { falls.ground(L, V, landsNow(), strip, oval, frontPath); if (!calm()) falls.ripple(L, V, fronts()); } catch (err) { L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1; L.globalCompositeOperation = 'source-over'; oops(err); }
    // water lies open to the sky and takes its colour
    for (let i = 0; i < found.length; i += 2) {
      const look = found[i], x0 = look.s * LAND;
      if (look.id === 'court' && !look.house) { L.fillStyle = css(mix(st.mid, st.hor, 0.45), 0.62); L.beginPath(); quad(x0 + POOL[0], 328.3, x0 + POOL[1], 335.7); L.fill(); }
      if (look.id === 'stream' && look.built) drawStream(x0);
    }
    drawGlints(L); toys.water(L, (x, y) => [PX(x, y), PY(y, x), PS(y)]);
  }
  // the lands in view, as the weather needs them: where each begins, and where its path begins (none on the land that is not open yet)
  function landsNow() {
    const kf = PS(HORIZON), out = [];
    for (let s = Math.floor((camX - cx / kf) / LAND); s <= Math.floor((camX + cx / kf) / LAND); s++) { const look = landLook(s), path = look.id !== 'edge' && look.id !== 'far'; const way = middlePath(look.id, s); out.push({ x0: s * LAND, path: path && way.kind === 'gravel', from: way.from, walk: way.walk, half: way.half }); }
    return out;
  }
  // the gusts that are crossing the garden now: [where its head is, how strong]
  function fronts() { if (WX.gust < 0.05 || calm()) return []; const out = [], n0 = Math.floor((camX * dir - tm * G_RUN) / G_SPAN); for (let n = n0 - 1; n <= n0 + 1; n++) out.push([dir * ((n + 0.86) * G_SPAN + tm * G_RUN), WX.gust * frontOf(n)]); return out; }
  let oopsed = false; const oops = err => { if (!oopsed && typeof console !== 'undefined') { oopsed = true; console.warn('garden: weather', err); } };
  function drawStream(x0) {
    const wide = 15, bank = (w, col) => {
      L.fillStyle = col; L.beginPath();
      for (let i = 0; i < STREAM.length; i++) { const p = STREAM[i], x = x0 + p.x + p.nx * w, y = p.y + p.ny * w * 0.3; if (i) L.lineTo(PX(x, y), PY(y, x)); else L.moveTo(PX(x, y), PY(y, x)); }
      for (let i = STREAM.length - 1; i >= 0; i--) { const p = STREAM[i], x = x0 + p.x - p.nx * w, y = p.y - p.ny * w * 0.3; L.lineTo(PX(x, y), PY(y, x)); }
      L.closePath(); L.fill();
    };
    bank(wide - 0.5, css(mix(st.mid, st.hor, 0.3), 0.6)); bank(wide * 0.45, css(mix(st.mid, st.hor, 0.8), 0.38));
  }

  function tuftsOf(look) {
    let t = tufts.get(look.s);
    if (!t) {
      t = []; const s = look.s, wild = look.id === 'edge' || look.id === 'far', sown = s + lawn * 0.137, mown = look.id === 'court' || look.id === 'tiles' || look.id === 'fountain' || look.id === 'rosearch';
      for (let j = 0; j < (mown ? 110 : 250); j++) {                        // in little families, not evenly strewn; fewer and smaller where the lawn is mown
        const m = Math.floor(j / 4), near = (j % 4) * 11;
        const x = (hash(sown * 31.7 + m * 3.3 + 1) * LAND + (hash(sown + j * 8.3) - 0.5) * near * 2 + LAND) % LAND, y = Math.min(564, 330 + Math.pow(hash(sown * 17.3 + m * 7.1 + 2), 0.66) * 236 + (hash(sown + j * 4.9) - 0.5) * near * 0.5);
        if (y < 330 || (!wild && (!clearSpot(look.id, x, y, 4, true) || underThing(s * LAND + x, y, 2, 11)))) continue;
        t.push({ x: s * LAND + x, y, size: (mown ? 0.42 : 0.5) + (mown ? 0.4 : 0.72) * hash(j * 5.5 + s), v: Math.floor(hash(j * 9.1 + s * 3) * 8), flip: hash(j * 6.7 + s * 1.3) < 0.5 ? -1 : 1, ph: hash(j * 2.2 + s) * 6 });
      }
      t.sort((p, q) => p.y - q.y);
      tufts.set(s, t);
    }
    return t;
  }
  // Tufts that stand up out of the lawn and move in the wind (ground.js paints a dozen of them once, side by side in one picture).
  function drawTufts() {
    const kf = PS(HORIZON), a = Math.floor((camX - cx / kf) / LAND), b = Math.floor((camX + cx / kf) / LAND), still = calm();
    const at = ground.tufts(U / fine), cell = at.wide * at.res, rows = at.cv.height, up = at.tall * at.res, dry = clamp(restNow * 0.85), pale = white > 0.03 ? falls.whiteOf(at) : null, all = pale && white > 0.85 ? pale : at.cv, half = pale && all !== pale ? white : 0;
    for (let s = a; s <= b; s++) for (const t of tuftsOf(landLook(s))) {
      const px = PX(t.x, t.y); if (px < -22 * U || px > cw + 22 * U) continue;
      const sc = PS(t.y) * t.size / at.res, lean = still ? 0 : dir * Math.min(1.1, gust(t.x) * 0.34) + Math.sin(tm * 2.6 + t.ph) * 0.07;
      L.setTransform(sc * t.flip, 0, -lean * sc, sc, px, PY(t.y, t.x));
      L.drawImage(all, t.v * cell, 0, cell, rows, -cell / 2, -up, cell, rows);
      if (half) { L.globalAlpha = half; L.drawImage(pale, t.v * cell, 0, cell, rows, -cell / 2, -up, cell, rows); L.globalAlpha = 1; }
      if (dry > 0.03) { L.globalAlpha = dry; L.drawImage(at.cv, (8 + t.v % 4) * cell, 0, cell, rows, -cell / 2, -up, cell, rows); L.globalAlpha = 1; }   // a garden at rest: the grass goes dry
    }
    L.setTransform(1, 0, 0, 1, 0, 0);
  }
  // A soft patch of earth in the lawn right under each tree and rose, at whatever depth it stands (ground.js paints
  // the patches once, in a few sizes); a lantern or a fountain stands on the grass. It follows a thing that is moved.
  function drawBeds() {
    L.setTransform(1, 0, 0, 1, 0, 0);
    for (const it of order) {
      if (it.what !== 'thing' || (it.type !== 'tree' && it.type !== 'rose') || (hold.hide.has(it.key) && !(fx.sub && fx.sub.key === it.key))) continue;
      const px = PX(it.x, it.y); if (px < -80 * U || px > cw + 80 * U) continue;
      const strewn = it.type !== 'tree' || it.kind === 'palm' || it.kind === 'cypress' || it.gr.g < 0.9 ? '' : bloomNow(it.kind) ? 'petal' : sea === 'winter' && TURNS[it.kind] ? '' : it.kind !== 'almond' || sea === 'fall' ? 'leaf' : it.gr.bloom > 0.5 ? 'petal' : '';   // fallen petals or leaves round a grown tree
      const sc = PS(it.y), sp = ground.bed(it.type, Math.ceil(sc / fine * 2) / 2, it.i % 3, strewn), py = PY(it.y + 0.6, it.x);
      L.globalAlpha = put && put.it === it ? 0.85 : 1 - 0.72 * WX.cover;  // (snow covers the soil)
      L.drawImage(sp.cv, px + sp.x0 * sc, py + sp.y0 * sc, sp.w * sc, sp.h * sc); L.globalAlpha = 1;
    }
  }

  // ----- what stands on the land -----
  // Shadows. Every thing asks for its shadow as it is drawn: shadow(where its foot is, how large it is
  // drawn, its width and height, how strong; and, when there is one, its own kept picture, which way
  // it faces and how far the wind bends it). A soft dark place under its foot is laid at once. The
  // shadow that the sun (or a bright moon) throws is only noted: all of them are painted together
  // in the next frame, small, into one picture which is laid on the ground before anything stands
  // on it. So they are soft, and where two of them cross there is no darker patch.
  const shade = sheet(8, 8), SC = shade.getContext('2d'), castBlob = blob('rgba(0,0,0,.95)', 'rgba(0,0,0,.62)'), FLAT = 0.3;
  let casts = [], castsWere = [], nCast = 0; const stands = { x: 0, y: 0, sx: 0, sy: 0 };                  // stands: the thing that is being drawn, its place in the garden and in the picture
  function shadow(sx, sy, s, w, h, a, sp, flip, lean) {
    if (!(a > 0.02) || !(s > 0)) return;
    const hw = w * s * 0.42;
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = Math.min(1, 0.42 * a * (1 - 0.4 * restNow)); L.drawImage(shadowBlob, sx - hw, sy - 5 * s, hw * 2, 10 * s); L.globalAlpha = 1;
    if (st.light.a < 0.03) return;
    const at = sx === stands.sx && sy === stands.sy ? stands : spotAt(sx, sy), y = at.y, k = kAt(y), f = U * k * zk(k);          // which place that is
    let o = casts[nCast]; if (!o) o = casts[nCast] = {}; nCast++;
    o.x = at.x; o.y = y; o.f = s / f; o.w = w; o.h = h; o.a = a; o.sp = sp && sp.cv ? sp : null; o.flip = flip || 1; o.lean = lean || 0;
  }
  // The shape of a thing that is drawn afresh in every frame (a lantern, a fountain, the house), kept small: only its shadow needs it.
  const shapeOf = (name, a, b) => keep('shape|' + name + '|' + (typeof a === 'string' ? a + (b && b.stage ? '|' + b.stage : '') : a.stage || ''), { d: name, a: plain(a), b: plain(b) }, Math.min(1.2, U * 0.5));
  const plain = o => { if (!o || typeof o !== 'object') return o; const r = {}; for (const k in o) if (typeof o[k] !== 'function') r[k] = o[k]; return r; };
  const NOLIGHT = () => {};
  // A kept picture's shape, made small and soft once (halved again and again): a shadow needs no more,
  // and thrown from the full picture, laid nearly flat, it would glitter.
  let masksMade = 0;
  function maskOf(sp) {
    if (sp.mask || !sp.cv) return sp.mask;                                // (the helper sends it along)
    if (masksMade >= 1 && !atOnce) return null; masksMade++;
    return (sp.mask = maskFor(sp.cv));
  }
  function drawShadows() {
    const n = nCast, list = casts; casts = castsWere; castsWere = list; nCast = 0; masksMade = 0;     // what was asked for while the last frame was drawn
    const li = st.light, al = li.a * (1 - 0.4 * restNow);
    if (al < 0.03) return;
    const SQ = dpr > 1.4 ? 4 : 3, top = Math.max(0, Math.floor(PY(G_TOP))), sw = Math.ceil(cw / SQ), sh = Math.ceil((ch - top) / SQ);
    if (sh < 2) return;
    if (shade.width !== sw || shade.height !== sh) { shade.width = sw; shade.height = sh; }
    SC.setTransform(1, 0, 0, 1, 0, 0); SC.globalCompositeOperation = 'source-over'; SC.globalAlpha = 1; SC.clearRect(0, 0, sw, sh);
    const lx = li.x, ly = Math.max(0.1, li.y * FLAT), sb = PS(BACK);
    {                                                                      // what stands at the far end shades the lawn before it, along hills and hollows
      const gr = SC.createLinearGradient(0, 0, 0, 1), step = 3; for (const [f, v] of [[0, 0], [0.25, 0.33], [0.5, 1], [0.72, 0.7], [1, 0]]) gr.addColorStop(f, 'rgba(0,0,0,' + v + ')'); SC.fillStyle = gr;
      const high = x => { const q = x / LAND - 0.5, s = Math.floor(q), of = n => { const look = landLook(n); return HIGH[placeOf(look.id, look.built)]; }; return lerp(of(s), of(s + 1), smooth((q - s - 0.3) / 0.4)); };
      for (let i = 0; i < sw; i += step) { const x = camX + ((i + step / 2) * SQ - cx) / sb, tall = high(x - 0.6 * lx * 100), far = tall * ly * KB, m = clamp((far - 4) / 30); if (m < 0.02) continue; const ya = (PY(HORIZON, x) - top) / SQ, yb = (PY(BACK + Math.max(26, far), x) - top) / SQ; SC.globalAlpha = 0.42 * m; SC.setTransform(1, 0, 0, yb - ya, 0, ya); SC.fillRect(i, 0, step, 1); }      // (a low wall throws hardly any, else it is a dark stripe)
    }
    for (let i = 0; i < n; i++) {
      const o = list[i], k = kAt(o.y), f = U * k * zk(k), s = o.f * f, sx = PX(o.x, o.y), sy = PY(o.y, o.x), reach = o.h * s, lxx = lx + o.lean;
      if (sx + Math.max(0, reach * lxx) + o.w * s < 0 || sx + Math.min(0, reach * lxx) - o.w * s > cw) continue;
      SC.globalAlpha = Math.min(1, o.a);
      const mask = o.sp ? maskOf(o.sp) : null;
      if (mask) { const sp = o.sp; SC.setTransform(s * o.flip / SQ, 0, -s * lxx / SQ, -s * ly / SQ, sx / SQ, (sy - top) / SQ); SC.drawImage(mask, sp.x0, sp.y0, sp.x1 - sp.x0, sp.y1 - sp.y0); }
      else { const hw = o.w * s * 0.42, tx = reach * lxx, ty = reach * ly; SC.setTransform(hw / 48 / SQ, 0, tx / 96 / SQ, (ty / 2 + hw * 0.3) / 48 / SQ, (sx + tx / 2) / SQ, (sy + ty / 2 - top) / SQ); SC.drawImage(castBlob, -48, -48); }
    }
    SC.setTransform(1, 0, 0, 1, 0, 0); SC.globalAlpha = 1; SC.globalCompositeOperation = 'source-in';
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-atop';
    const warm = li.moon ? 0 : st.warm * (1 - st.night);
    if (warm > 0.06) {                                                    // in the last light the shadows have a warm edge
      SC.fillStyle = 'rgb(255,150,64)'; SC.fillRect(0, 0, sw, sh); L.globalAlpha = Math.min(1, 0.1 * warm * al);
      for (const [dx, dy] of [[-1.3, 0], [1.3, 0], [0, -1.3], [0, 1.3]]) L.drawImage(shade, 0, 0, sw, sh, dx * SQ, top + dy * SQ, sw * SQ, sh * SQ);
    }
    SC.fillStyle = css(li.col); SC.fillRect(0, 0, sw, sh);
    L.globalAlpha = Math.min(1, 0.56 * al); L.drawImage(shade, 0, 0, sw, sh, 0, top, sw * SQ, sh * SQ);
    L.globalAlpha = 1; L.globalCompositeOperation = 'source-over';
  }
  const patchSprite = (it, ten, s) => keep('fl|' + it.seed + '|' + it.n + '|' + ten + '|' + lk.bloom + '|' + tierOf(s), { d: 'drawFlowers', a: { n: it.n, open: ten, wind: 0, t: 0, seed: it.seed, look: lk }, h: 26 }, Math.min(4.2, U * tierOf(s)), 'fl|' + it.seed + '|' + it.n + '|' + lk.bloom);
  const potSprite = (it, s) => keep('pot|' + (it.seed % 6) + '|' + tierOf(s) + '|' + lk.rose, { d: 'drawPot', a: { seed: it.seed, look: lk }, h: 60 }, Math.min(3, U * tierOf(s)), 'pot|' + (it.seed % 6) + '|' + lk.rose);
  const wildSprite = (it, s) => keep('wild|' + it.kind + it.v + '|' + tierOf(s), { d: 'drawWild', a: { kind: it.kind, seed: it.v } }, Math.min(3.6, U * tierOf(s)), 'wild|' + it.kind + it.v);
  // While there is nothing else to paint, the pictures of what stands just outside the view are asked for: they are there when you walk on.
  function ahead() {
    if (covered || frames % 8 || frames < 30 || asked() > 2 || atOnce || films.busy()) return;
    const far = cw * 1.25; let room = 3; const was = coming.size;
    if (!ground.busy()) { const w = cx / PS(HORIZON); for (const s of [Math.floor((camX + w) / LAND) + 1, Math.floor((camX - w) / LAND) - 1]) if (s * LAND < cam.hi + w && (s + 1) * LAND > cam.lo - w && !ground.land(landLook(s), U / fine)) break; }      // the land next door
    for (const it of order) {
      if (coming.size - was >= room) return;
      if (it.what !== 'thing' && it.what !== 'flowers' && it.what !== 'pot' && it.what !== 'wild') continue;
      const s = PS(it.y), sx = PX(it.x, it.y); if (sx < -far || sx > cw + far || (sx > 0 && sx < cw)) continue;
      if (it.what === 'flowers') { if (restNow < 0.01 && hold.flowers == null) patchSprite(it, 1, s); } else if (it.what === 'pot') potSprite(it, s); else if (it.what === 'wild') wildSprite(it, s * it.size);
      else if ((it.type === 'tree' || it.type === 'rose') && !hold.hide.has(it.key) && !it.old) plantSprite(it, it.gr, Math.min(3, Math.floor(restNow * 3 + 0.001)), s * it.size);
    }
    // and one after another, from here outwards, the soft pictures of all lands
    if (!desk[0].length && !desk[1].length && frames > 120) {
      const s0 = Math.round((camX - 450) / LAND), most = Math.min(open, MAX_SECTIONS - 1);
      for (let n = 0, left = 1; n <= most && left; n++) for (const s of n ? [s0 + n, s0 - n] : [s0]) if (s >= 0 && s <= most && left) { if (!ground.land(landLook(s), SOFT)) left = 0; if (!softBack(landLook(s))) left = 0; }
    }
    if (!wanted.size) { const w = cx / PS(BACK), s0 = Math.floor((camX - w) / LAND), s1 = Math.floor((camX + w) / LAND); for (const s of [s1 + 1, s0 - 1]) if (s * LAND < cam.hi + w && (s + 1) * LAND > cam.lo - w) backSheet(landLook(s)); if (open >= s0 && open <= s1 && ['arches', 'terrace'].includes(landLook(open).id)) backSheet({ id: 'far', s: open, built: false }); }     // (and what its film starts from)
    const sc = PS(BACK), half = cw / (2 * sc) + far / sc, a = Math.floor((camX - half) / LAND), b = Math.floor((camX + half) / LAND);
    for (let n = a; n <= b; n++) for (const t of backTrees(landLook(n))) { if (coming.size - was >= room) return; const sx = cx + (t.x - camX) * sc; if (sx > -far && sx < cw + far) farTree(t, sc * t.sc); }
  }
  const seenTrees = [];
  function drawThings() {
    seenTrees.length = 0;
    const lit = Math.max(smooth((st.night - 0.22) / 0.4), 0.75 * smooth((WX.storm - 0.3) / 0.4)) * (1 - smooth(restNow * 1.6)), flow = Math.max(0, 1 - restNow * 1.25) + (fx.flow || 0), still = calm();   // (the lamps come on in a storm too)
    let air1 = 1; const airy = WX.mist > 0.02 || WX.fog > 0.02 || WX.dust > 0.02 || WX.sand > 0.02 || WX.snow > 0.05;      // what drifts between the rows of trees (weather-paint.js)
    const between = y => { while (airy && air1 < falls.DEPTHS.length && falls.DEPTHS[air1] < y) { L.globalAlpha = 1; falls.between(L, V, air1++); } };
    const fo = fx.focus, fsx = fo ? PX(fo.x, fo.y) : 0;
    const hand = put && put.it, hx = hand ? PX(hand.x, hand.y) : 0, hy = hand ? PY(hand.y, hand.x) : 0, hs = hand ? PS(hand.y) : 0;
    for (const it of order) {
      between(it.y);
      const s0 = PS(it.y), sx = PX(it.x, it.y);
      const broad = it.what === 'site' && it.s === 0 ? 370 : 260;            // (the palace is wide)
      if (sx < -broad * s0 || sx > cw + broad * s0) continue;
      const sy = PY(it.y, it.x); topY = Math.min(topY, it.what === 'feast' || (it.what === 'toy' && it.kind === 'kite') ? 0 : sy - (it.what === 'orn' ? 1.5 * ORN[it.id][1] + 60 : it.what === 'toy' || it.what === 'build' || it.what === 'site' ? 460 : 170) * s0); stands.x = it.x; stands.y = it.y; stands.sx = sx; stands.sy = sy;
      if (it.what === 'flowers') {
        let op = hold.flowers != null && it.j >= hold.flowers ? 0 : 1 - restNow;
        if (fx.flowers) { const v = fx.flowers(it); if (v != null) op = v; }
        if (op <= 0.001 && hold.flowers != null && it.j >= hold.flowers) continue;
        const sh = shakeOf('p' + it.j), bl = bloomOf('p' + it.j); if (bl < 1) op *= bl;     // a tapped patch sways, closes and springs open again
        // in full flower, or closed to a tenth, a patch is a kept picture that the wind bends; while a film opens it, it is drawn afresh
        const shut = clamp(op), ten = Math.round(shut * 10) / 10, sp = op >= 0.3 && bl === 1 && (!fx.flowers || op > 0.995) && (hold.flowers == null || ten === 1) ? patchSprite(it, ten, s0) : null;
        const bend = still ? 0 : dir * Math.min(0.5, 0.11 * gust(it.x)) + 0.045 * Math.sin(tm * 2.4 + it.j * 1.7) + 0.02 * Math.sin(tm * 4.3 + it.j) + sh * 0.5;
        if (sp) { putSprite(sp, sx, sy, s0, 1, bend, 1); putWhite(sp, sx, sy, s0, 1, bend, 0.8, true, 2); continue; }
        if (op >= 0.3 && !fx.flowers && bl === 1) continue;                          // (on its way)
        lean = sh * 0.5;
        live('drawFlowers', sx, sy, s0 * (op < 0.3 ? 0.4 + 2 * op : 1), 1, 1, { n: it.n, open: shut, wind: still ? 0 : Math.min(1, gust(it.x) + Math.abs(sh) * 6), t: tm + it.j, seed: it.seed, look: lk });
        continue;
      }
      if (it.what === 'site') { drawSite(it, sx, sy, s0, lit, flow); continue; }
      if (it.what === 'toy') {
        if (fo && it.y > fo.y + 2) continue;                             // (not in front of what a film shows)
        const m = it.st, w = { ball: 20, swing: 70, wheel: 14, clock: 24 }[it.kind]; if (w) shadow(sx, sy, s0, w, it.kind === 'swing' ? 100 : it.kind === 'ball' ? 18 : 40, it.kind === 'ball' ? clamp(1 - m.h / 160, 0.3, 1) : 0.6);
        L.save(); L.setTransform(s0, 0, 0, s0, sx, sy); L.globalAlpha = 1; try { toys.draw(L, it); } catch (err) { oops(err); } L.restore(); L.globalAlpha = 1;
        if (it.kind === 'boat' && m.on && lit > 0.02) light(sx, sy - 8 * s0, 55 * s0, [255, 206, 128], 0.5 * lit * clamp(m.f), 0.2);      // at night each carries a small light
        if (it.kind === 'find' && !m.took && lit > 0.02) light(sx, sy - 8 * s0, 34 * s0, [255, 226, 150], 0.3 * lit, 0.2);
        continue;
      }
      if (it.what === 'feast') {
        if (!feast || (fo && it.y > fo.y + 2)) continue;
        let gives = null; L.save(); L.setTransform(s0, 0, 0, s0, sx, sy); L.globalAlpha = 1; try { gives = drawFeast(L, it, { t: calm() ? 0 : tm, wind: still ? 0 : clamp(gusting(it.x) * 0.6 + 0.4 * front(it.x)), dir, night: festNight(), tap: flareOf(it.key), feast }); } catch (err) { oops(err); } L.restore(); L.globalAlpha = 1;
        for (const q of gives || []) light(sx + q[0] * s0, sy + q[1] * s0, q[2] * s0, q[3], q[4]);
        continue;
      }
      if (it.what === 'orn') {
        const own = fx.sub && fx.sub.key === it.key ? fx.sub : null; if (hold.hide.has(it.key) && !own) continue; if (fo && !own && it.y > fo.y + 2) continue;
        const r = own ? own.reveal : 1, k = s0 * (own ? 0.4 + 0.6 * r : 1); if (r <= 0.01) continue;
        if (it === hand) drawPutRing();
        if (it.id !== 'pond') shadow(sx, sy, k, ORN[it.id][0] * 1.7, ORN[it.id][1], 0.62 * r);
        let gives = null; L.save(); L.setTransform(k, 0, 0, k, sx, sy); L.globalAlpha = smooth(r * 2); try { gives = orns.draw(L, it); } catch (err) { oops(err); } L.restore(); L.globalAlpha = 1;
        for (const q of gives || []) light(sx + q[0] * k, sy + q[1] * k, q[2] * k, q[3], q[4] * r, q[5] ? 0.28 : 0);
        continue;
      }
      if (it.what === 'plight') { if (it.s < open && built(g, it.s)) { const k = 'pl' + it.s + '|' + it.seed, fl = flareOf(k); lean = swingOf(k) + 0.6 * sway(it.x, it.seed); live('drawFeature', sx, sy, s0, 1, 1, 'pathlight', { reveal: fx.feature && fx.feature.s === it.s ? fx.feature.reveal : 1, lit, flow: 1, wind: 0, dry: restNow, t: tm, seed: it.seed, look: lk, flare: fl }); if (lit > 0.02 || fl > 0.02) light(sx, sy, 60 * s0, [255, 200, 120], 0.28 * Math.max(lit, fl), 0.26); } continue; }
      if (it.what === 'fest') { lean = swingOf('fest' + it.seed); festLive('fanous', sx, sy, s0 * 0.62, { t: tm, wind: still ? 0 : gusting(it.x) * 0.5 + 0.5 * front(it.x), night: festNight(), seed: it.seed }); continue; }
      if (it.what === 'build') { drawBuilding(it, sx, sy, s0, flow); continue; }
      if (it.what === 'pot') {
        const sub = fx.sub && fx.sub.pot ? fx.sub : null, r = sub && it.j >= sub.from ? clamp(sub.reveal * sub.n - (it.j - sub.from)) : hold.pots != null && it.j >= hold.pots ? 0 : 1; if (r <= 0) continue;
        const sp = potSprite(it, s0);
        shadow(sx, sy, s0, 26, 50, r, sp); lean = 0; putSprite(sp, sx, sy, s0 * (r < 1 ? smooth(r) * (1 + 0.14 * Math.sin(Math.PI * r)) : 1), 1, shakeOf('pot' + it.j) * 0.5, 1); if (r >= 1) putWhite(sp, sx, sy, s0, 1, shakeOf('pot' + it.j) * 0.5, 1, false, 2); continue;
      }
      if (it.what === 'wild') {
        if (it.foot && hold.house === 0) continue;                       // (the film of the palace's first stone: they come with it)
        const s = s0 * it.size, sp = wildSprite(it, s); if (!sp || !sp.cv) continue; const hard = it.kind === 'rocks' || it.kind === 'ruin' || it.kind === 'hive', grown = fx.feature && fx.feature.s === it.s ? smooth(fx.feature.reveal * 1.6 - 0.6 * hash(it.ph)) : 1; if (grown < 0.02) continue;
        if (hard || it.kind === 'box' || it.kind === 'roses' || it.kind === 'rosemary' || it.kind === 'wood') shadow(sx, sy, s, 34, 22, 0.8 * grown, sp, it.flip);
        const pop = popOf(wildKey(it)), bend = still ? 0 : (hard ? 0 : dir * Math.min(0.4, 0.07 * gust(it.x)) + 0.02 * Math.sin(tm * 2.2 + it.ph)) + (hard ? 0.25 : 1) * it.flip * shakeOf(wildKey(it)), hop = hopOf(wildKey(it)) * s, alpha = (fo && it.y > fo.y + 2 && Math.abs(sx - fsx) < fo.hw * PS(fo.y) + 20 * s0 ? lerp(1, 0.07, fo.f) : 1) * (1 - 0.3 * restNow);
        const one = (p, a) => { let k = a; if (p.born != null) { const f = (tm - p.born) / 0.4; if (f >= 1 || f < 0) p.born = null; else k *= smooth(f); } L.globalAlpha = k; L.setTransform(s * grown * it.flip * pop[0], 0, -bend * s * grown, s * grown * pop[1], sx, sy - hop); L.drawImage(p.cv, p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0); L.globalAlpha = 1; };
        one(sp, alpha); if (white > 0.03) { const w = whiten(sp, true, 2); if (w) one(w, alpha * Math.min(1, white * 1.1)); }
        continue;
      }
      if (it.what === 'sign') { try { drawNameSign(it, sx, sy, s0); } catch (err) { /* no sign */ } continue; }
      // a tree, a rose, a lantern or a fountain on its bed
      const sub = fx.sub && fx.sub.key === it.key ? fx.sub : null;
      if (!sub && hold.hide.has(it.key)) continue;
      let alpha = 1, s = s0 * it.size, up = 0;
      if (!sub && g.fav === it.key) { try { drawFav(it, sx, sy, s0 * it.size); } catch (err) { /* no ring */ } }
      if (fo && !sub && it.y > fo.y + 2 && Math.abs(sx - fsx) < fo.hw * PS(fo.y) + it.bw * 0.42 * s0) alpha = lerp(1, 0.07, fo.f);      // do not stand in front of the film
      if (hand) {
        if (it === hand) { drawPutRing(); alpha = 1 - (pickS ? 0.34 : 0.18) * put.now; }                      // the thing in the student's hand stands half clear in its ring
        else if (it.y > hand.y + 2 && Math.abs(sx - hx) < hand.bw * 0.3 * hs + it.bw * 0.36 * s0 && sy - it.bh * s0 < hy) alpha = 1 - 0.6 * put.now;      // and what stands before it lets it be seen
      }
      if (it.calm < 1) it.calm = Math.min(1, it.calm + 0.012);
      if (it.type === 'tree' || it.type === 'rose') {
        const bend = still ? 0 : (dir * (0.01 + 0.034 * gust(it.x)) + (0.007 + 0.007 * WX.wind) * Math.sin(tm * 2.3 + it.ph)) * it.flex * (1 - 0.4 * restNow) * it.calm + shakeOf(it.key) * it.flex;
        if (sub) {
          shadow(sx, sy, s, it.bw * sub.g, it.bh * sub.g, alpha * smooth(sub.g * 2));
          const out = live('drawPlant', sx, sy - up, s, it.flip, alpha * (sub.alpha == null ? 1 : sub.alpha), it.kind, { g: sub.g, bloom: sub.bloom || 0, fruit: sub.fruit || 0, dry: 0, gold: goldNow(it.kind), sea, wind: sub.wind == null ? 0.5 : sub.wind, t: tm, seed: 1 + it.var * 7.3, look: it.kind === 'rose' ? lk : null });
          // grown up: the finely painted picture of the same plant comes in over the one that grew
          const fin = plantSprite(it, it.gr, 0, s), near = smooth((sub.g - it.gr.g + 0.07) / 0.06) * (1 - clamp(2 * (Math.abs((sub.bloom || 0) - it.gr.bloom) + Math.abs((sub.fruit || 0) - it.gr.fruit))));
          if (fin && near > 0.01) putSprite(fin, sx, sy - up, s, it.flip, 0, alpha * (sub.alpha == null ? 1 : sub.alpha) * near);
          sub.out = out; sub.sx = sx; sub.sy = sy; sub.s = s; it.calm = 0;
          continue;
        }
        let gr = it.gr, was = null, p = 1;
        if (it.old && (hold.grew || fx.grow)) { p = fx.grow ? fx.grow(it) : 0; if (p < 1) { was = it.old; if (p <= 0) gr = it.old; } }
        const dq = restNow * 3, d0 = Math.min(3, Math.floor(dq + 0.001)), df = dq - d0;
        const sp = plantSprite(it, gr, d0, s);
        if (!sp) continue;
        if (sp.cv) { it.bw = sp.x1 - sp.x0; it.bh = -sp.y0; }
        shadow(sx, sy + up * 0.2, s, it.bw, it.bh, alpha * (up ? 0.5 : 1), sp, it.flip, bend);
        if (was && p > 0) {                                              // swelling a size, in the film of a new day
          const sw = 1 + 0.12 * Math.sin(Math.PI * p);
          putSprite(plantSprite(it, was, d0, s), sx, sy - up, s * sw, it.flip, bend, alpha * (1 - smooth(p * 1.4)));
          putSprite(sp, sx, sy - up, s * sw, it.flip, bend, alpha * smooth(p * 1.4));
        } else {
          putSprite(sp, sx, sy - up, s * swellOf(it.key), it.flip, bend, alpha);
          if (df > 0.03 && d0 < 3) putSprite(plantSprite(it, gr, d0 + 1, s), sx, sy - up, s, it.flip, bend, alpha * df);
          putWhite(sp, sx, sy - up, s, it.flip, bend, alpha, true);
          if (!up && alpha > 0.5) footFlowers(it, sx, sy, s);
        }
        if (fx.bloom && it.type === 'tree' && gr.bloom < 1) { const bl = fx.bloom(it.x); if (bl > 0.02) putSprite(plantSprite(it, { g: gr.g, bloom: 1, fruit: gr.fruit }, 0, s), sx, sy - up, s, it.flip, bend, alpha * bl); }
        if (sp.cv && alpha > 0.5 && it !== hand) { seenTrees.push(it, sp); for (const e of sp.emits) light(sx + e[0] * s * it.flip, sy + e[1] * s, e[2] * s, e[3] || [255, 220, 150], e[4]); }
      } else if (it.type === 'lantern') {
        const l = sub ? sub.lit || 0 : lit, fl = sub ? 0 : flareOf(it.key), pool = lkGlow;
        shadow(sx, sy, s, 30, 95, alpha * (sub ? smooth(sub.reveal * 2) : 1), shapeOf('drawLantern', { reveal: 1, lit: 0, t: 0, seed: 1, emit: NOLIGHT }));
        const sw = lean = sub ? 0 : swingOf(it.key) + sway(it.x, it.ph);
        live('drawLantern', sx, sy - up, s, 1, alpha, { reveal: sub ? sub.reveal : 1, lit: l, t: tm + it.ph, seed: it.i + 1, look: lk, flare: fl });
        if (!sub) putWhite(shapeOf('drawLantern', { reveal: 1, lit: 0, t: 0, seed: 1, emit: NOLIGHT }), sx, sy - up, s, 1, sw, alpha, false, 2);
        const pl = Math.max(l, fl);                                       // its pool of light on the ground, in the colour of its glass
        if (pl > 0.02) light(sx, sy, 95 * s * (1 + 0.3 * fl), pool, 0.3 * pl * (0.93 + 0.07 * Math.sin(tm * 2.6 + it.ph + Math.sin(tm * 0.9) * 2)), 0.24);
      } else {
        shadow(sx, sy, s, 120, 52, alpha * (sub ? smooth(sub.reveal * 2) : 1), shapeOf('drawFountain', { reveal: 1, flow: 0, t: 0, seed: 1, emit: NOLIGHT }));
        live('drawFountain', sx, sy - up, s, 1, alpha, { reveal: sub ? sub.reveal : 1, flow: sub ? sub.flow || 0 : flow, t: tm + it.ph, seed: it.i + 1, gush: sub ? 0 : gushOf(it.key), look: lk, blow: still ? 0 : dir * Math.min(1, 0.12 * gust(it.x) + 0.5 * front(it.x) * (0.8 + 0.2 * Math.sin(tm * 5 + it.ph))) });
        if (!sub) putWhite(shapeOf('drawFountain', { reveal: 1, flow: 0, t: 0, seed: 1, emit: NOLIGHT }), sx, sy - up, s, 1, 0, alpha * 0.9, false, 2);
      }
    }
    between(1e9);
  }
  // ----- the student's own touches (HANDOFF.md 10.2 P1) -----
  // The favourite (g.fav, a key such as 't3'): a small ring of flowers round its foot, with a few lights
  // that twinkle in it (brighter at night). Drawn just before the thing, so the thing stands in it.
  const FAV_FL = [[255, 250, 244], [246, 196, 214], [255, 214, 110], [236, 150, 176], [214, 200, 255]];
  function drawFav(it, sx, sy, s) {
    const rx = (it.type === 'tree' ? 50 : it.type === 'fountain' ? 70 : it.type === 'rose' ? 40 : 30) * s, ry = rx * 0.27, n = it.type === 'fountain' ? 22 : it.type === 'lantern' ? 12 : 16;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.fillStyle = 'rgba(46,96,52,.55)'; L.beginPath(); L.ellipse(sx, sy, rx * 1.06, ry * 1.25, 0, 0, TAU); L.lineWidth = Math.max(1, 4.5 * s); L.strokeStyle = 'rgba(52,110,58,.7)'; L.stroke();
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + 0.2, x = sx + Math.cos(a) * rx, y = sy + Math.sin(a) * ry, r = (2.3 + 0.8 * hash(i * 3.1 + it.i)) * s, col = FAV_FL[(i + it.i) % FAV_FL.length];
      L.fillStyle = 'rgba(40,92,48,.9)'; L.beginPath(); L.ellipse(x - r * 0.9, y + r * 0.35, r * 0.9, r * 0.42, -0.4, 0, TAU); L.ellipse(x + r * 0.9, y + r * 0.35, r * 0.9, r * 0.42, 0.4, 0, TAU); L.fill();
      L.fillStyle = css(col); L.beginPath(); for (let p = 0; p < 5; p++) { const b = p / 5 * TAU + i; L.moveTo(x + Math.cos(b) * r * 0.62 + r * 0.42, y - r * 0.5 + Math.sin(b) * r * 0.42); L.arc(x + Math.cos(b) * r * 0.62, y - r * 0.5 + Math.sin(b) * r * 0.42, r * 0.42, 0, TAU); } L.fill();
      L.fillStyle = 'rgba(250,206,80,.95)'; L.beginPath(); L.arc(x, y - r * 0.5, r * 0.26, 0, TAU); L.fill();
      if (i % 3 === 0) { const tw = 0.6 + 0.4 * Math.sin(tm * 2.1 + i * 1.7); light(x, y - 5 * s, (10 + 6 * st.night) * s, [255, 226, 150], (0.16 + 0.5 * st.night) * tw); }
    }
  }
  // The garden's name (g.name) on a small carved sign beside the path in the first land. Painted once
  // into a kept picture; at night a little lamp on its post lights it, so the name can still be read.
  const SIGN_X = 476, SIGN_Y = 452;                                       // SIGN_X: where its left edge stands (the path's edge is at 471)
  function signLines(c, name) {
    c.font = '600 13px Georgia, "Times New Roman", serif';
    if (c.measureText(name).width <= 104 || name.indexOf(' ') < 0) return [name];
    let best = [name], bw = 1e9;
    for (let i = name.indexOf(' '); i > 0; i = name.indexOf(' ', i + 1)) { const a = name.slice(0, i), b = name.slice(i + 1), w = Math.max(c.measureText(a).width, c.measureText(b).width); if (w < bw) { bw = w; best = [a, b]; } }
    return best;
  }
  function paintSign(c, name) {
    const lines = signLines(c, name), tw = Math.min(150, Math.max(...lines.map(l => c.measureText(l).width))), bw = Math.max(44, tw + 18), bh = 10 + lines.length * 14, top = -24 - bh;
    for (const x of [-bw / 2 + 8, bw / 2 - 8]) { c.fillStyle = '#6e4a2c'; c.fillRect(x - 2.6, top + 4, 5.2, -top - 4); c.fillStyle = 'rgba(255,230,190,.25)'; c.fillRect(x - 2.6, top + 4, 1.4, -top - 4); }
    const rr = 4, path = () => { c.beginPath(); c.moveTo(-bw / 2 + rr, top); c.arcTo(bw / 2, top, bw / 2, top + bh, rr); c.arcTo(bw / 2, top + bh, -bw / 2, top + bh, rr); c.arcTo(-bw / 2, top + bh, -bw / 2, top, rr); c.arcTo(-bw / 2, top, bw / 2, top, rr); c.closePath(); };
    c.fillStyle = 'rgba(40,24,10,.35)'; c.save(); c.translate(1.2, 1.6); path(); c.fill(); c.restore();
    const gr = c.createLinearGradient(0, top, 0, top + bh); gr.addColorStop(0, '#d2a56f'); gr.addColorStop(1, '#ad7b4a'); c.fillStyle = gr; path(); c.fill();
    c.strokeStyle = 'rgba(70,40,18,.55)'; c.lineWidth = 0.6; for (let i = 1; i < 4; i++) { const y = top + bh * i / 4 + (i % 2 ? 0.8 : -0.6); c.beginPath(); c.moveTo(-bw / 2 + 3, y); c.quadraticCurveTo(0, y + (i % 2 ? 1.2 : -1), bw / 2 - 3, y); c.stroke(); }   // the grain of the wood
    c.strokeStyle = '#5c3a1e'; c.lineWidth = 1.6; path(); c.stroke(); c.strokeStyle = 'rgba(255,226,180,.45)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-bw / 2 + rr, top + 1.2); c.lineTo(bw / 2 - rr, top + 1.2); c.stroke();
    c.font = '600 13px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    lines.forEach((l, i) => { const y = top + 6 + 14 * i + 7.5; c.fillStyle = 'rgba(255,238,206,.6)'; c.fillText(l, 0.6, y + 0.8, 150); c.fillStyle = '#2a1405'; c.fillText(l, 0, y, 150); });   // carved: dark letters with a light lower edge
    c.fillStyle = '#3c3228'; c.fillRect(bw / 2 - 9.6, top - 7, 1.2, 7.5); c.fillRect(bw / 2 - 12.5, top - 8, 7, 1.4);               // a little lamp on the right post
    c.fillStyle = '#f3d79a'; c.fillRect(bw / 2 - 11.5, top - 6.6, 5, 4.4); c.fillStyle = '#3c3228'; c.fillRect(bw / 2 - 12, top - 2.4, 6, 1.1);
    return { lamp: [bw / 2 - 9, top - 4.4], top, bw };
  }
  function drawNameSign(it, sx, sy, s) {
    const name = typeof g.name === 'string' ? g.name.trim().slice(0, 24) : '';
    if (!name) return;
    const sp = keep('sign|' + name + '|' + tierOf(s), () => { let info = null; const out = makeSprite(c => { info = paintSign(c, name); return {}; }, Math.min(4.2, U * Math.max(1.4, tierOf(s)))); out.sign = info; return out; }, 0, 'sign');
    if (!sp || !sp.cv) return;
    if (sp.sign) sx = PX(SIGN_X + sp.sign.bw / 2, it.y);                  // its left edge just beside the path, however long the name
    shadow(sx, sy, s, Math.min(170, (sp.x1 - sp.x0)), 40, 0.7, sp);
    putSprite(sp, sx, sy, s, 1, 2.2 * shakeOf('sign'), 1);
    const lamp = sp.sign && sp.sign.lamp, lit = smooth((st.night - 0.2) / 0.45);
    if (lamp && lit > 0.02) { light(sx + lamp[0] * s, sy + lamp[1] * s, 26 * s, [255, 214, 150], 0.55 * lit); light(sx, sy + (sp.sign.top + 12) * s, 62 * s, [255, 206, 140], 0.42 * lit, 0.6); }
  }
  // One of the buildings the student chose (solids.js): made, lit and put in space like the palace. DRESS: where the season's lights hang: [from x, to x, y, z]
  const DRESS = { pavilion: [-82, 82, -125, 16], library: [-70, 70, -133, 6], gate: [-50, 50, -130, 12], orangery: [-100, 100, -83, 10], wheel: [62, 106, -148, 10] }, solids = new Map();
  const solidOf = id => { let p = solids.get(id); if (!p) { p = createPalace(help, SOLIDS[id]); solids.set(id, p); } return p; };
  const solidsRest = () => { for (const [id, p] of solids) if (p.seen < frames - 1200) { p.clear(); solids.delete(id); } };      // (one that has not been near for a while gives its pictures back)
  function drawBuilding(it, sx, sy, s, flow) {
    const sub = fx.sub && fx.sub.build === it.i ? fx.sub : null, stage = sub ? sub.stage : hold.build && hold.build[it.i] != null ? hold.build[it.i] : it.n;
    if (stage <= 0 || !SOLIDS[it.id]) return;
    s *= BUILD_SCALE; const fl = sub ? 0 : flareOf('b' + it.i), own = solidOf(it.id); own.seen = frames;
    if (stage > 1 || it.id === 'gate') shadow(sx, sy, s, 2 * SOLIDS[it.id].wide, SOLIDS[it.id].tall, 1, shapeOf('drawBuild', it.id, { stage, shape: true }));
    em = { x: sx, y: sy, s, f: 1, a: 1, k: 0, cap: null };
    const up = own.paint(X, L, sx, sy, s, { ms: covered ? 60 : 0, stage, reveal: sub ? sub.reveal : 1, next: sub ? stage + 1 : 0, t: tm, dt: 0.016, env, look: lk, lamps: Math.max(fl, 0.85 * smooth((WX.storm - 0.3) / 0.4)), flow: Math.min(1, flow), still: calm(), emit });
    if (covered && !(up && own.ready)) missing++;
    em = null; L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1;
    const f = DRESS[it.id];
    if (season && !sub && f && stage >= 2) { const eye = standing((cw / 2 - sx) / s), p = see(f[0], f[2], f[3], eye), q = see(f[1], f[2], f[3], eye), eid = season === 'eid'; festLive('lights', sx + p[0] * s, sy + p[1] * s, s, { t: tm, wind: calm() ? 0 : gusting(it.x) * 0.4, night: festNight(), colors: eid ? 'many' : 'warm', w: q[0] - p[0], dy: q[1] - p[1], sag: (q[0] - p[0]) / 14, seed: 7 + it.i }); }
  }
  // The middle of the back of each land: the house in the first, the land's own feature in the others.
  function drawSite(it, sx, sy, s, lit, flow) {
    const look = landLook(it.s);
    if (it.s === 0) {
      const sub = fx.sub && fx.sub.house ? fx.sub : null, stage = sub ? sub.stage : hold.house != null ? hold.house : rd.stage;
      s *= HOUSE_SCALE;
      const dv = sub ? 0 : doorOf();                                     // a tap opens the door and lights the windows
      if (stage > 0) {
        if (stage > 2) shadow(sx, sy, s, 2 * reach(stage, 1), tall(stage), 1, shapeOf('drawHouse', { stage, shape: true }));
        // (the palace has its own light: it goes onto the sky's canvas, and its shape is cut out of the land's: palace.js)
        em = { x: sx, y: sy, s, f: 1, a: 1, k: 0, cap: null };
        const up = palace.paint(X, L, sx, sy, s, { ms: covered ? 60 : 0, stage, reveal: sub ? sub.reveal : 1, next: sub ? stage + 1 : 0, t: tm, dt: 0.016, env, look: lk, door: dv, lamps: Math.max(dv, 0.85 * smooth((WX.storm - 0.3) / 0.4)), flow: Math.min(1, flow), still: calm(), emit }); if (covered && !(up && palace.ready)) missing++;
        em = null;
      }
      if (season && stage >= 2 && !sub) dressHouse(sx, sy, s, stage);
      return;
    }
    if (it.s > open || !look.built) return;
    const mine = fx.feature && fx.feature.s === it.s ? fx.feature : null, rv = mine ? mine.reveal : 1, key = 'site' + it.s, fl = flareOf(key);
    const o = { reveal: rv, lit, flow: it.s === open ? 0 : mine ? flow * smooth((rv - 0.8) / 0.2) : flow, wind: calm() ? 0 : gusting(it.x), dry: restNow, t: tm, seed: it.s * 3.1, look: lk, gush: gushOf(key), flare: fl };
    if (rv <= 0.001) return;
    const id = look.id;
    if (id === 'stream') live('drawFeature', sx, sy + 6 * s, s, 1, 1, 'bridge', o);
    else if (id === 'tiles' || id === 'rosearch' || id === 'fountain') { if (id !== 'tiles') shadow(sx, sy, s, 200, 150, rv, shapeOf('drawFeature', id, { reveal: 1, lit: 0, flow: 0, wind: 0, dry: 0, t: 0, seed: 1, emit: NOLIGHT })); live('drawFeature', sx, sy, s, 1, 1, id, o); }
    else if (id === 'lights') { const sw = swingOf(key); for (const d of [-1, 1]) { lean = sw; live('drawFeature', sx + d * 84 * s, sy + 4 * s, s * 1.5, 1, 1, 'pathlight', o); if (lit > 0.02 || fl > 0.02) light(sx + d * 84 * s, sy + 4 * s, 80 * s, [255, 200, 120], 0.3 * Math.max(lit, fl), 0.26); } }
    else if (id === 'canopy') { const l = it.s === open ? 0 : lit; shadow(sx, sy, s * 1.9, 30, 95, rv, shapeOf('drawLantern', { reveal: 1, lit: 0, t: 0, seed: 1, emit: NOLIGHT })); lean = swingOf(key); live('drawLantern', sx, sy, s * 1.9, 1, 1, { reveal: rv, lit: l, t: tm, seed: 77, look: lk, flare: fl }); if ((l > 0.02 || fl > 0.02) && it.s < open) light(sx, sy, 190 * s, lkGlow, 0.34 * Math.max(l, fl), 0.24); }
    else if (id === 'orchard') { const sp = keep('pavilion|' + (it.s % 3) + '|' + tierOf(s), { d: 'drawKiosk', a: { v: it.s % 3 } }, Math.min(4, U * tierOf(s))); if (sp) { shadow(sx, sy, s, 170, 200, rv, sp); L.save(); L.setTransform(1, 0, 0, 1, 0, 0); if (rv < 1) { L.beginPath(); L.rect(0, sy - 210 * s * rv, cw, 210 * s * rv + 20 * s); L.clip(); } putSprite(sp, sx, sy, s, 1, 0, 1); L.restore(); } }
  }
  // ----- small things on the air -----
  const parts = [];
  function spawn(type, o) { if (parts.length >= 520 || calm() || (type === 'spark' && !sparkles)) return null; const p = Object.assign({ type, x: 0, y: 420, h: 0, vx: 0, vh: 0, age: 0, life: 2, r: Math.random(), rot: Math.random() * TAU, size: 1 }, o); parts.push(p); return p; }
  const PATCH = [[246, 169, 198], [255, 255, 255], [255, 209, 102], [205, 185, 255]];
  const LEAF = [[63, 143, 74], [95, 174, 86], [47, 122, 69]], AUT = [[222, 146, 44], [192, 74, 36], [226, 182, 72]], PETAL = [[255, 238, 243], [246, 190, 210], [255, 250, 250]];
  function world(dt) {
    if (!st) return;
    const still = calm();
    // the wind: how far it has carried what drifts, and how hard it leans on the rain
    if (!still) ran += dt * dir * (46 * WX.wind + 70 * WX.gust * front(camX)); leanNow += (Math.min(1.5, 0.75 * WX.wind + 0.8 * front(camX)) - leanNow) * Math.min(1, dt * 1.4);
    if (!still) blown(dt);
    // leaves and petals let go, now and then on any day, more in the wind, in autumn and when the trees are in blossom, many when the garden rests
    if (!still && seenTrees.length && Math.random() < (restNow > 0.25 ? restNow * 0.35 : 0.02 + 0.07 * WX.gust + 0.13 * WX.autumn + 0.06 * WX.spring) * dt * 60) {
      const k = (Math.random() * seenTrees.length / 2 | 0) * 2, it = seenTrees[k], sp = seenTrees[k + 1], pt = sp.pts.length ? sp.pts[(Math.random() * sp.pts.length) | 0] : [0, sp.y0 * 0.7];
      const petal = restNow < 0.2 && (it.gr.bloom > 0.4 || bloomNow(it.kind) > 0) && Math.random() < 0.7;
      if (WX.cover < 0.5 || Math.random() < 0.2) spawn(petal ? 'petal' : 'leaf', { x: it.x + pt[0] * it.size * it.flip, y: it.y + 0.5, h: -pt[1] * it.size, vh: -6, life: 9, col: petal ? PETAL[(Math.random() * 3) | 0] : restNow > 0.25 || sea === 'fall' ? AUT[(Math.random() * 3) | 0] : LEAF[(Math.random() * 3) | 0] });
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.age += dt;
      if (p.age > p.life) { parts.splice(i, 1); continue; }
      const w = dir * (Math.min(1.9, gust(p.x)) - 0.3) * 60;
      if (p.blow) {                                                      // a leaf that a gust chases over the lawn: it rolls, leaps up and is gone
        const f = front(p.x); p.x += dir * (30 + 130 * WX.wind + 260 * f) * (0.7 + 0.6 * p.r) * dt; p.vh += ((f > 0.15 ? 150 * f * Math.max(0, Math.sin(p.age * 4 + p.r * 9)) : 0) - 70) * dt; p.vh = clamp(p.vh, -70, 90); p.h += p.vh * dt; if (p.h < 0) { p.h = 0; p.vh = 0; } p.rot += dt * (2 + 9 * f);
        continue;
      }
      if (p.keep) {                                                      // carried by a film's wind or current: it keeps its speed (vy moves it nearer or farther)
        p.x += (p.vx + Math.sin(p.age * 2.2 + p.r * 6) * (p.type === 'petal' ? 26 : 8)) * dt; p.y += (p.vy || 0) * dt; p.h = Math.max(0, p.h + (p.vh + Math.sin(p.age * 1.7 + p.r * 9) * (p.type === 'petal' ? 24 : 6)) * dt); p.rot += dt * 3;
        if (p.turn && p.y >= p.turn) { p.y = p.turn; p.vx = (p.r < 0.5 ? -1 : 1) * (30 + 40 * p.r); p.vy = 0; p.turn = 0; }
        continue;
      }
      if (p.type === 'leaf' || p.type === 'petal') {
        if (p.h > 0) { p.vh = Math.max(p.type === 'petal' ? -20 : -44, p.vh - 30 * dt); p.x += (Math.sin(p.age * 2.4 + p.r * 6) * 22 + w * (p.type === 'petal' ? 1.2 : 0.7) + (p.vx || 0)) * dt; p.h += p.vh * dt; p.rot += dt * 2.4; if (p.vx) p.vx *= Math.exp(-dt * 1.5); } else { p.h = 0; if (p.life - p.age > 2.5) p.life = p.age + 2.5; }
      } else if (p.type === 'puff') { p.vh -= 300 * dt; p.x += p.vx * dt; p.h = Math.max(0, p.h + p.vh * dt); }
      else if (p.type === 'fluff') { p.vh = lerp(p.vh, -7, Math.min(1, dt * 0.9)); p.x += (p.vx + w * 0.8 + Math.sin(p.age * 1.9 + p.r * 9) * 12) * dt; p.h = Math.max(0, p.h + (p.vh + 5 * Math.sin(p.age * 2.3 + p.r * 6)) * dt); p.vx *= Math.exp(-dt * 0.5); }
      else if (p.type === 'mote' || p.type === 'spark') { p.x += (p.vx + w * 0.25 + Math.sin(p.age * 3 + p.r * 9) * 10) * dt; p.h += p.vh * dt; p.vx *= Math.exp(-dt * 0.8); if (p.type === 'spark') p.vh -= 60 * dt; }
      else if (p.type === 'drop') { p.vh -= 420 * dt; p.x += p.vx * dt; p.h += p.vh * dt; if (p.h < 0) p.life = 0; }
      else if (p.type === 'fruit' && (p.h > 0 || p.vh > 0)) {          // a fruit shaken down: it falls, bounces once, rests and fades
        p.vh -= 560 * dt; p.x += p.vx * dt; p.h += p.vh * dt; p.rot += p.vx * dt * 0.08;
        if (p.h <= 0) { p.h = 0; if (p.bounce) { p.bounce = 0; p.vh = -p.vh * 0.3; p.vx *= 0.5; } else { p.vh = 0; p.vx = 0; p.life = Math.min(p.life, p.age + 1.2); } }
      }
      else if (p.type === 'mist') { p.x += (p.vx + w * 0.2) * dt; p.h += p.vh * dt; }
    }
  }
  // What the weather lets loose: leaves that a gust chases through the garden, and drops that still fall from the trees after the rain.
  function blown(dt) {
    const half = cw / (2 * PS(450)) + 60, f = front(camX);
    if (WX.gust > 0.15 && Math.random() < (0.02 + 0.22 * f) * WX.gust * plenty * dt * 60) {
      const sandy = lk.view === 'desert', petal = !sandy && WX.spring > 0.3 && Math.random() < 0.5, leafy = WX.autumn > 0.3 || sandy ? AUT : LEAF;
      spawn(petal ? 'petal' : 'leaf', { blow: 1, x: camX - dir * half * (0.2 + 0.9 * Math.random()), y: 336 + 225 * Math.random(), h: 8 + 120 * Math.random() * Math.random(), life: 6, size: 0.8 + 0.4 * Math.random(), col: petal ? PETAL[(Math.random() * 3) | 0] : leafy[(Math.random() * 3) | 0] });
    }
    if (WX.wet > 0.25 && seenTrees.length && Math.random() < (0.12 + 0.2 * f) * WX.wet * plenty * dt * 60) {
      const k = (Math.random() * seenTrees.length / 2 | 0) * 2, it = seenTrees[k], sp = seenTrees[k + 1]; if (sp.pts.length) { const pt = sp.pts[(Math.random() * sp.pts.length) | 0]; spawn('drop', { x: it.x + pt[0] * it.size * it.flip, y: it.y + 1, h: -pt[1] * it.size, vh: 0, life: 3, size: 0.8 }); }
    }
  }
  function drawPartsOnLand() {
    for (const p of parts) {
      if (p.type === 'mote' || p.type === 'spark') continue;
      const s = PS(p.y), sx = PX(p.x, p.y), sy = PY(p.y, p.x) - p.h * s;
      if (sx < -40 || sx > cw + 40) continue;
      if (p.type === 'leaf' || p.type === 'petal') {
        const a = Math.min(1, (p.life - p.age) / 1.5) * Math.min(1, p.age * 4), c = Math.cos(p.rot) * s * p.size, sn = Math.sin(p.rot) * s * p.size;
        L.setTransform(c, sn, -sn, c, sx, sy); L.fillStyle = css(p.col, a); L.beginPath();
        if (p.type === 'leaf') L.ellipse(0, 0, 4.8, 2.6 * (0.4 + 0.6 * Math.abs(Math.cos(p.age * 3 + p.r * 5))), 0, 0, TAU); else L.ellipse(0, 0, 3.2, 2.2 * (0.35 + 0.65 * Math.abs(Math.cos(p.age * 4 + p.r * 5))), 0, 0, TAU);
        L.fill();
      } else if (p.type === 'fluff') {                                   // a dandelion's seed on its parasol
        L.setTransform(s, 0, 0, s, sx, sy); L.rotate(0.35 * Math.sin(p.age * 2 + p.r * 7)); L.globalAlpha = Math.min(1, p.life - p.age); L.strokeStyle = 'rgba(255,255,255,.95)'; L.lineWidth = 0.55; L.beginPath(); for (let k = 0; k < 7; k++) { const a = Math.PI * (1.12 + 0.76 * k / 6); L.moveTo(0, 0); L.lineTo(Math.cos(a) * 4.4, Math.sin(a) * 4.4); } L.moveTo(0, 0); L.lineTo(0, 4.4); L.stroke(); L.fillStyle = '#8a6a3c'; L.beginPath(); L.ellipse(0, 5, 0.6, 1.4, 0, 0, TAU); L.fill(); L.globalAlpha = 1;
      } else if (p.type === 'puff') { L.setTransform(1, 0, 0, 1, 0, 0); L.fillStyle = css(p.col || [122, 84, 52], 1 - p.age / p.life); L.beginPath(); L.arc(sx, sy, 2.8 * s * p.size, 0, TAU); L.fill(); }
      else if (p.type === 'drop') { L.setTransform(1, 0, 0, 1, 0, 0); L.fillStyle = css([225, 242, 255], 0.85 * (1 - p.age / p.life)); L.beginPath(); L.arc(sx, sy, 1.7 * s * p.size, 0, TAU); L.fill(); }
      else if (p.type === 'mist') { const r = (40 + 50 * p.age) * s * p.size; L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 0.5 * Math.sin(Math.PI * Math.min(1, p.age / p.life)); L.drawImage(mistBlob, sx - r, sy - r * 0.6, r * 2, r * 1.2); L.globalAlpha = 1; }
      else if (p.type === 'fruit') {
        const r = p.size * s, a = Math.min(1, (p.life - p.age) / 1.2);
        L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = a;
        if (p.h > 0.5) { L.fillStyle = 'rgba(20,30,20,.18)'; L.beginPath(); L.ellipse(sx, PY(p.y, p.x), r, r * 0.3, 0, 0, TAU); L.fill(); }      // its small shadow below it
        L.fillStyle = css(p.col); L.beginPath(); L.arc(sx, sy - r, r, 0, TAU); L.fill();
        L.fillStyle = css(mix(p.col, [0, 0, 0], 0.3), 0.5); L.beginPath(); L.arc(sx + r * 0.25, sy - r * 0.8, r * 0.75, 0.2, 2.2); L.fill();
        L.fillStyle = 'rgba(255,255,255,.45)'; L.beginPath(); L.arc(sx - r * 0.35, sy - r * 1.35, r * 0.28, 0, TAU); L.fill();
        L.globalAlpha = 1;
      }
      else if (p.type === 'seed') { L.setTransform(s, 0, 0, s, sx, sy); L.rotate(0.4 + p.age * 5); L.fillStyle = '#8a5a2b'; L.beginPath(); L.ellipse(0, 0, 4.4, 5.8, 0, 0, TAU); L.fill(); L.fillStyle = 'rgba(255,240,210,.5)'; L.beginPath(); L.ellipse(-1.2, -1.6, 1.4, 2.2, 0, 0, TAU); L.fill(); }
    }
    L.setTransform(1, 0, 0, 1, 0, 0);
  }

  // The taller grass and wild flowers at the very front (ground.js paints the strip once): nearer to us
  // than the lawn, so it passes faster as we walk, and it leans with the wind. It stands below the front
  // beds and hides none of them; a low picture (the strip on the home page) has none.
  function drawFringe() {
    const show = clamp((H - 250) / 230); if (show < 0.05) return;
    const kn = 1.25, sc = U * kn * Z, base = PY(613), sp = ground.fringe(sc / fine), tall = sp.tall * sc * (0.5 + 0.5 * show), pale = white > 0.03 ? falls.whiteOf(sp) : null, half = Math.min(1, white);
    if (base - tall > ch) return;
    const cut = 16, n = sp.wide / cut, rows = sp.cv.height, sw = cut * sp.res, still = calm();
    L.globalAlpha = 1;
    for (let j = Math.floor((camX - cx / sc) / cut) - 1, j1 = Math.ceil((camX + cx / sc) / cut) + 1; j <= j1; j++) {
      const wx = j * cut, at = ((j % n) + n) % n, lean = still ? 0 : (dir * Math.min(20, gust(wx) * 7) + Math.sin(tm * 2.1 + wx * 0.021) * 2) * sc * 0.55, sl = -lean / rows;
      L.setTransform(sc / sp.res, 0, sl, tall / rows, cx + (wx - camX) * sc - sl * rows, base - tall);
      if (!pale || half < 0.9) L.drawImage(sp.cv, at * sw, 0, at === n - 1 ? sw : sw + 1, rows, 0, 0, at === n - 1 ? sw : sw + 1, rows);
      if (pale) { L.globalAlpha = half < 0.9 ? half : 1; L.drawImage(pale, at * sw, 0, at === n - 1 ? sw : sw + 1, rows, 0, 0, at === n - 1 ? sw : sw + 1, rows); L.globalAlpha = 1; }
    }
    L.setTransform(1, 0, 0, 1, 0, 0);
  }

  // The land that is not open yet lies in mist; mistAt is where the mist begins.
  // It is painted small and laid over the land large, which makes it soft.
  const mistCv = sheet(8, 8), MC = mistCv.getContext('2d'), MS = 10;
  function drawMist() {
    const at = fx.mist != null ? fx.mist : open * LAND;
    if (PX(at - 320, 600) > cw + 20) return;
    const mw = Math.ceil(cw / MS) + 1, mh = Math.ceil(ch / MS) + 1, still = calm() ? 0 : 1;
    if (mistCv.width !== mw || mistCv.height !== mh) { mistCv.width = mw; mistCv.height = mh; }
    MC.setTransform(1, 0, 0, 1, 0, 0); MC.globalAlpha = 1; MC.clearRect(0, 0, mw, mh); MC.fillStyle = 'rgb(238,242,246)';
    const hy = PY(HORIZON), top = hy - 380 * PS(BACK); let x0 = mw, y0 = mh;      // (x0, y0: where anything of the mist begins, so that only that much is laid over the land)
    for (let j = Math.max(0, Math.floor(top / MS)); j < mh; j++) {
      const sy = (j + 0.5) * MS;
      let y = BACK;                                                      // which depth lies at this height of the picture (above the lawn: the back wall's)
      if (sy > hy) { y = FY + (sy - AY) / U; for (let k = 0; k < 3; k++) y = FY + (sy - AY) / (U * zk(kAt(y))); y = Math.max(BACK, y); }
      const s = PS(y) / MS, kw = kRow(y), x = (cx + (at - camX) * U * kw * zk(kw)) / MS + (Math.sin(sy * 0.011 / dpr + tm * 0.31 * still) * 22 + Math.sin(sy * 0.027 / dpr - tm * 0.2 * still) * 10) * s, soft = 330 * s;
      const a = sy > hy ? 1 : smooth((sy - top) / (hy - top) * 1.5);
      if (x - 90 * s > mw) continue;
      x0 = Math.min(x0, x - 90 * s); y0 = Math.min(y0, j);
      for (const [at0, k] of [[-90, 0.84], [500, 0.62]]) {                  // (the two meet on a whole pixel: a gap there showed as a dark streak in the mist)
        const xs = x + at0 * s, xe = Math.round(xs + soft);
        MC.globalAlpha = k * a; MC.drawImage(ramp, xs, j, xe - xs, 1); if (xe < mw) MC.fillRect(xe, j, mw, 1);
      }
    }
    for (let i = 0; i < 18; i++) {                                       // puffs that drift along the edge of the mist
      const y = 326 + hash(i * 3.7) * 266, s = PS(y) / MS, dx = -150 + hash(i * 5.1) * 430 + Math.sin(tm * still * (0.1 + 0.08 * hash(i)) + i * 2.1) * 56, x = PX(at + dx, y) / MS, r = (80 + 90 * hash(i * 7.9)) * s;
      if (x - r > mw || x + r < 0) continue;
      const py = PY(y, at + dx) / MS - r * (0.5 + 0.2 * hash(i)); x0 = Math.min(x0, x - r); y0 = Math.min(y0, py);
      MC.globalAlpha = 0.4 + 0.3 * hash(i * 2.3); MC.drawImage(mistBlob, x - r, py, r * 2, r * 0.8);
    }
    // (with two clear dots to spare on each side, the softening reads the same dots as before: the picture is the same)
    const c0 = Math.max(0, Math.floor(x0) - 2), r0 = Math.max(0, Math.floor(y0) - 2); if (c0 >= mw || r0 >= mh) return;
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1; L.imageSmoothingEnabled = true; L.drawImage(mistCv, c0, r0, mw - c0, mh - r0, c0 * MS, r0 * MS, (mw - c0) * MS, (mh - r0) * MS);
  }
  // The sign at the edge of the mist: how many more open the next land.
  function drawSign() {
    const nx = hold.land == null ? nextLand(g) : null; if (!nx || fx.mist != null) return;
    const y = 506, x = open * LAND + 24, sx = PX(x, y), s = PS(y);
    if (sx < -200 * dpr || sx > cw + 200 * dpr) return;
    // on the big screen (readonly) no count is shown: how far a student has come stays theirs
    const sy = PY(y, x), f = Math.max(11.5 * dpr, 13 * s), l1 = opts.readonly ? 'Still to come' : nx.need + ' more to open', l2 = nx.name;
    X.setTransform(1, 0, 0, 1, 0, 0); X.textAlign = 'center'; X.textBaseline = 'middle';
    X.font = '600 ' + f * 0.82 + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; const w1 = X.measureText(l1).width;
    X.font = '700 ' + f + 'px Georgia, "Times New Roman", serif'; const w2 = X.measureText(l2).width;
    const bw = Math.max(w1, w2) + f * 1.6, bh = f * 3.1, top = sy - 46 * s - bh, dim = 1 - 0.45 * st.night;
    const tone = c => css(c.map(v => v * dim));
    X.fillStyle = tone([109, 79, 51]); X.fillRect(sx - 3 * s, top + bh - 2, 6 * s, sy - top - bh + 2);
    X.fillStyle = 'rgba(20,30,40,.25)'; X.beginPath(); X.ellipse(sx, sy, 14 * s, 3.5 * s, 0, 0, TAU); X.fill();
    const r = f * 0.5; X.fillStyle = tone([250, 240, 214]); X.strokeStyle = tone([150, 112, 66]); X.lineWidth = Math.max(1.5, f * 0.16);
    X.beginPath(); X.moveTo(sx - bw / 2 + r, top); X.arcTo(sx + bw / 2, top, sx + bw / 2, top + bh, r); X.arcTo(sx + bw / 2, top + bh, sx - bw / 2, top + bh, r); X.arcTo(sx - bw / 2, top + bh, sx - bw / 2, top, r); X.arcTo(sx - bw / 2, top, sx + bw / 2, top, r); X.closePath(); X.fill(); X.stroke();
    X.fillStyle = tone([92, 70, 44]); X.font = '600 ' + f * 0.82 + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; X.fillText(l1, sx, top + bh * 0.31);
    X.fillStyle = tone([52, 40, 24]); X.font = '700 ' + f + 'px Georgia, "Times New Roman", serif'; X.fillText(l2, sx, top + bh * 0.68);
    signBox = { x: sx - bw / 2, y: top, w: bw, h: sy - top };
  }
  let signBox = null;

  // ----- light: lanterns, water, lights on the air -----
  // Glints on the water, and the rings that rain makes on it. Drawn on the land (X: its canvas) with the ground, so
  // that what stands before the water hides them.
  function drawGlints(X) {
    X.setTransform(1, 0, 0, 1, 0, 0);
    const kf = PS(HORIZON), a = Math.floor((camX - cx / kf) / LAND), b = Math.floor((camX + cx / kf) / LAND), mood = 1 - restNow, still = calm() ? 0 : 1;
    for (let s = Math.max(0, a); s <= Math.min(b, open - 1); s++) {
      const id = landOf(s).id;
      if (V.w.rain > 0.03 && !calm() && ((id === 'court' && !houseKind()) || (id === 'stream' && built(g, s)))) { try { drawRipples(X, s, id); } catch (err) { /* none */ } X.globalAlpha = 1; }
      if (id === 'court' && !houseKind()) {
        X.fillStyle = '#fff';
        for (let i = 0; i < 22; i++) { const x = s * LAND + POOL[0] + ((hash(i * 4.4 + s) * 640 + tm * still * (10 + (i % 5) * 4) * (0.2 + 0.8 * mood)) % 640), y = 329.5 + (i % 4) * 1.8, al = (0.25 + 0.3 * Math.sin(tm * 2 + i)) * (0.3 + 0.7 * mood) * (1 - 0.5 * st.night); if (al > 0.02) { X.globalAlpha = al; X.fillRect(PX(x, y), PY(y, x), (12 + (i % 3) * 8) * PS(y), Math.max(1, 1.1 * PS(y))); } }
      }
      if (id === 'stream' && built(g, s)) {
        X.strokeStyle = '#fff'; X.lineCap = 'round';
        { const sb = PS(BACK), fx0 = PX(s * LAND + 430, BACK), fy0 = PY(BACK, s * LAND + 430); X.lineWidth = Math.max(1, 1.2 * sb);            // it falls from the rocks at the back (back.js)
          for (let i = 0; i < 16; i++) { const f = (hash(i * 4.1) + tm * still * (0.5 + 0.2 * hash(i * 6.1)) * (0.25 + 0.75 * mood)) % 1, wx = (hash(i * 8.7) - 0.5) * (18 + 14 * f) - 2 * f, wy = -54 + 60 * f * f; X.globalAlpha = 0.62 * Math.sin(Math.PI * f) * (0.3 + 0.7 * mood) * (1 - 0.6 * st.night); X.beginPath(); X.moveTo(fx0 + wx * sb, fy0 + wy * sb); X.lineTo(fx0 + wx * 1.04 * sb, fy0 + (wy + 7 + 9 * f) * sb); X.stroke(); } }
        for (let i = 0; i < 26; i++) {
          const f = (hash(i * 3.3) + tm * still * (0.05 + 0.03 * hash(i * 7.7)) * (0.25 + 0.75 * mood)) % 1, k = f * (STREAM.length - 2), j = k | 0, p = STREAM[j], q = STREAM[j + 1], off = (hash(i * 9.1) - 0.5) * 18;
          const x = s * LAND + lerp(p.x, q.x, k - j) + p.nx * off, y = lerp(p.y, q.y, k - j) + p.ny * off * 0.3, sc = PS(y), al = (0.3 + 0.3 * Math.sin(tm * 3 + i * 2)) * (0.3 + 0.7 * mood) * (1 - 0.5 * st.night) * Math.sin(Math.PI * f);
          if (al < 0.03) continue;
          X.globalAlpha = al; X.lineWidth = Math.max(1, 1.3 * sc); X.beginPath(); X.moveTo(PX(x, y), PY(y, x)); X.lineTo(PX(x + (q.x - p.x) * 0.7, y + (q.y - p.y) * 0.7), PY(y + (q.y - p.y) * 0.7, x + (q.x - p.x) * 0.7)); X.stroke();
        }
      }
    }
    X.globalAlpha = 1;
  }
  function drawLights() {
    X.setTransform(1, 0, 0, 1, 0, 0);
    const kf = PS(HORIZON), a = Math.floor((camX - cx / kf) / LAND), b = Math.floor((camX + cx / kf) / LAND), mood = 1 - restNow, still = calm() ? 0 : 1;
    X.globalAlpha = 1; X.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nLights; i++) {
      const o = lights[i]; X.globalAlpha = Math.min(1, o.a);
      if (o.flat) X.drawImage(glowOf(o.col), o.x - o.r, o.y - o.r * o.flat, o.r * 2, o.r * 2 * o.flat); else X.drawImage(glowOf(o.col), o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
    }
    // small lights that drift over the lawn at night, and above the land of the sky of lanterns
    const night = st.night * mood;
    if (night > 0.03) {
      const gl = glowOf([255, 232, 160]), i0 = Math.floor((camX - cx / kf) / 64), i1 = Math.ceil((camX + cx / kf) / 64), dry = 1 - clamp(2.5 * Math.max(WX.rain, WX.snow, WX.sand, 0.6 * WX.cover));   // (they stay away while it rains or snows)
      if (dry > 0.02) for (let i = i0; i <= i1; i++) {
        if (i < 0 || i * 64 > open * LAND) continue;
        const y = 348 + hash(i * 5.9) * 215, x = i * 64 + hash(i * 2.7) * 60 + Math.sin(tm * 0.3 * still + i) * 26, up = 12 + 34 * hash(i * 8.3) + Math.sin(tm * 0.5 * still + i * 2) * 12, sc = PS(y), al = night * dry * (0.2 + 0.8 * (0.5 + 0.5 * Math.sin(tm * 1.4 + i * 1.9))) * 0.8, r = 9 * sc;
        X.globalAlpha = al; X.drawImage(gl, PX(x, y) - r, PY(y, x) - up * sc - r, r * 2, r * 2);
      }
      // a film's night: many more of them, some higher in the air
      const more = (fx.lights || 0) * Math.max(0.5, night);
      if (more > 0.02) for (let i = Math.floor((camX - cx / kf) / 23); i <= Math.ceil((camX + cx / kf) / 23); i++) {
        if (i < 0 || i * 23 > open * LAND) continue;
        const y = 340 + hash(i * 3.9 + 7) * 240, x = i * 23 + hash(i * 6.1) * 20 + Math.sin(tm * 0.35 * still + i * 1.3) * 30, up = 10 + 110 * hash(i * 2.3) * hash(i * 4.4) + Math.sin(tm * 0.6 * still + i) * 14, sc = PS(y), r = (6 + 6 * hash(i * 1.7)) * sc;
        X.globalAlpha = more * (0.25 + 0.75 * (0.5 + 0.5 * Math.sin(tm * 1.7 + i * 2.3))) * 0.85; X.drawImage(gl, PX(x, y) - r, PY(y, x) - up * sc - r, r * 2, r * 2);
      }
      for (let s = Math.max(1, a); s <= Math.min(b, open - 1); s++) if (landOf(s).id === 'canopy' && built(g, s)) {
        const g2 = glowOf([255, 190, 110]), g3 = glowOf([255, 240, 200]);
        for (let i = 0; i < 34; i++) {
          const y = 330 + hash(i * 3.1) * 200, sc = PS(y), x = s * LAND - 80 + hash(i * 7.3) * 1060 + Math.sin(tm * 0.2 * still + i) * 30, up = 190 + hash(i * 5.7) * 300 + ((tm * still * (3 + 3 * hash(i))) % 60) + Math.sin(tm * 0.4 + i * 3) * 8, r = (20 + 16 * hash(i * 9.9)) * sc, al = night * (0.55 + 0.25 * Math.sin(tm * 2.2 + i * 1.3));
          X.globalAlpha = al * 0.7; X.drawImage(g2, PX(x, y) - r, PY(y, x) - up * sc - r, r * 2, r * 2); X.globalAlpha = al; X.drawImage(g3, PX(x, y) - r * 0.22, PY(y, x) - up * sc - r * 0.22, r * 0.44, r * 0.44);
        }
      }
    }
    // what a film adds: light where something new stands
    for (const q of fx.glows) { const sc = PS(q.y), r = q.r * sc; X.globalAlpha = Math.min(1, q.a); X.drawImage(glowOf(q.col || [255, 236, 190]), PX(q.x, q.y) - r, PY(q.y, q.x) - (q.h || 0) * sc - r * (q.flat || 1), r * 2, r * 2 * (q.flat || 1)); }
    for (const p of parts) {
      if (p.type !== 'mote' && p.type !== 'spark') continue;
      const sc = PS(p.y), r = (p.type === 'spark' ? 4 : 6.5) * sc * p.size; X.globalAlpha = Math.sin(Math.PI * p.age / p.life) * 0.85;
      X.drawImage(glowOf(p.col || [255, 226, 140]), PX(p.x, p.y) - r, PY(p.y, p.x) - p.h * sc - r, r * 2, r * 2);
    }
    X.globalAlpha = 1;
    for (const q of fx.rings) { const sc = PS(q.y); X.strokeStyle = css(q.col || [255, 236, 170], q.a); X.lineWidth = Math.max(1, (q.w || 3) * sc); X.beginPath(); X.ellipse(PX(q.x, q.y), PY(q.y, q.x), q.r * sc, q.r * sc * 0.26, 0, 0, TAU); X.stroke(); }
    X.globalCompositeOperation = 'source-over';
  }
  // a little mist over the lawn in the first light
  let mistLit = null, mistKey = '';
  function drawDawnMist(X) {
    const hz = fx.haze, m = hz ? hz.a : st.mist * (1 - 0.5 * restNow); if (m < 0.02) return;
    const tone = mix([240, 244, 248], st.air, 0.5), key = (tone[0] >> 3) + '.' + (tone[1] >> 3) + '.' + (tone[2] >> 3);      // the mist takes the colour of the first light
    if (key !== mistKey) { mistKey = key; mistLit = blob(css(tone, 0.75), css(tone, 0.3)); }
    X.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 9; i++) {
      const y = 322 + hash(i * 4.7) * 120, s = PS(y), span = cw + 700 * s, x = ((((hash(i * 9.3) * span + tm * (4 + 5 * hash(i)) * s - camX * s * 0.6) % span) + span) % span) - 350 * s, r = (230 + 160 * hash(i * 2.9)) * s;
      X.globalAlpha = Math.min(1, m * (0.28 + 0.2 * hash(i * 6.1))); X.drawImage(mistLit, x - r, PY(y) - r * 0.16 - (hz ? hz.lift * 70 * s : 0), r * 2, r * 0.3);
    }
    // a film's mist lies on the whole lawn, lifts and parts (a dawn, the first visit)
    if (hz) for (let i = 0; i < 12; i++) {
      const y = 360 + hash(i * 3.3 + 1) * 230, s = PS(y), dx = (hash(i * 6.7) - 0.5) * 1300, side = dx < 0 ? -1 : 1, x = PX((hz.x || camX) + dx + side * (hz.part || 0) * 520 + Math.sin(tm * 0.2 + i) * 30, y), r = (260 + 170 * hash(i * 8.1)) * s;
      if (x + r < 0 || x - r > cw) continue;
      X.globalAlpha = Math.min(1, m * (0.34 + 0.2 * hash(i * 4.9))); X.drawImage(mistLit, x - r, PY(y) - r * 0.22 - hz.lift * 90 * s, r * 2, r * 0.44);
    }
    X.globalAlpha = 1;
  }

  // ----- choosing a place, moving things (HANDOFF.md 11.2 G1) -----
  // `put` is the one thing in the student's hand: the tree to be planted (pickS), or a thing picked up while
  // arranging (arr.held). It stands on the lawn itself, in the picture's own order. bed: where it would stand, the
  // allowed place nearest to the wish (model.js nearestSpot); (x, y): where it is drawn, gliding there.
  // now: how far it has come forward (0..1, its ring and its clearness); from: the place it had (arranging).
  let pickS = null, put = null, undo = null; const arr = { on: false, held: null };
  function wish(x, y) {
    const b = nearestSpot(x, y, put.it.type, all.filter(it => it.key !== put.it.key).map(it => ({ x: it.x, y: it.y, r: GAP[it.type] })).concat(orns.list().filter(it => it.fixed && it.key !== put.it.key).map(it => ({ x: it.x, y: it.y, r: GAP[it.id] }))), open); if (b < 0) return;
    const p = bedXY(b); put.bed = b; put.tx = p.x; put.ty = p.y;
    if (pickS) pickS.sel = b;
  }
  function putBack() {
    if (pickS) { order.push(put.it); return; }
    const it = byKey(arr.held);
    if (!it) { put = null; arr.held = null; heldNow(); return; }
    put.it = it; it.x = put.x; it.y = put.y; it.k = kAt(it.y);
  }
  // once a frame: it glides to its place (while the finger holds it, close behind the finger)
  function putTick(dt) {
    if (!put) return;
    put.now = Math.min(1, put.now + dt / 0.25);
    const f = calm() ? 1 : 1 - Math.exp(-dt * 18), it = put.it; if (put.x === put.tx && put.y === put.ty) return;
    put.x += (put.tx - put.x) * f; put.y += (put.ty - put.y) * f;
    if (Math.abs(put.tx - put.x) < 0.3 && Math.abs(put.ty - put.y) < 0.1) { put.x = put.tx; put.y = put.ty; }
    const was = it.y; it.x = put.x; it.y = put.y; it.k = kAt(it.y); if (it.y !== was) order.sort(byDepth);
  }
  // Is this point on the thing in the hand, or on its ring? (a little generous: a thumb is wide)
  function onPut(px, py) {
    if (!put) return false;
    const it = put.it, s = PS(it.y) * it.size, sx = PX(it.x, it.y), sy = PY(it.y, it.x);
    return Math.abs(px - sx) < Math.max(it.bw * 0.4 * s, 34 * dpr) && py < sy + Math.max(14 * s, 36 * dpr) && py > sy - Math.max(it.bh * 0.95 * s, 60 * dpr);
  }
  // The finger holds the thing at (px, py). At first the thing keeps its distance to the finger, so it never jumps; as the
  // finger travels, its foot comes to stand a little above a thumb, where it can be seen (a mouse hides nothing).
  function grab(p, px, py) { p.put = true; p.ox = PX(put.x, put.y) - px; p.oy = PY(put.y, put.x) - py; p.far = 0; p.px = px; p.py = py; cam.to = null; cam.v = 0; }
  function drag() {
    const p = ptr, k = p.touch ? smooth(p.far / 130) : 0, at = spotAt(p.px + p.ox * (1 - k), p.py + lerp(p.oy, -40 * dpr, k));
    wish(at.x, clamp(at.y, 300, 600));
  }
  // Near the side of the picture the garden glides along under the thing in the hand.
  function glide(dt) {
    const p = ptr, edge = Math.max(0.15 * cw, 46 * dpr), d = p.px < edge ? p.px / edge - 1 : p.px > cw - edge ? 1 - (cw - p.px) / edge : 0;
    if (d) { const x = clamp(cam.x + Math.sign(d) * (70 + 460 * d * d) * dt, cam.lo, cam.hi); if (x !== cam.x) { cam.x = x; camX = x; drag(); } }
  }
  // A thing that was moved while arranging is saved where it stands now.
  function putDown() {
    if (!put || pickS) return;
    const it = put.it;
    if (!undo || undo.key !== it.key) undo = { key: it.key, from: put.from };
    if (put.bed !== it.bed) save(it, put.bed);
    showHint();
  }
  function save(it, bed) {
    const what = { key: it.key, type: it.type, i: it.i };
    moved.set(it.key, { bed, at: Date.now() }); rebuild();
    if (opts.onMove) try { opts.onMove(what, bed); } catch (err) { console.error(err); }
  }
  // Picks up a thing (or puts down the one in the hand: null).
  function take(key) {
    const it = key ? byKey(key) : null;
    if (put && !pickS) { const w = put.it; w.x = put.tx; w.y = put.ty; w.k = kAt(w.y); order.sort(byDepth); }
    arr.held = it ? key : null;
    put = it ? { it, bed: it.bed, from: undo && undo.key === key ? undo.from : it.bed, x: it.x, y: it.y, tx: it.x, ty: it.y, now: 0 } : null;
    showHint(); heldNow();
  }
  // "Put it back": the thing moved last goes back to where it was when it was first picked up.
  function putItBack() {
    const it = undo && byKey(undo.key); if (!it) return;
    const bed = undo.from, p = bedXY(bed);
    if (arr.held !== it.key) take(it.key);
    undo = null; put.bed = put.from = bed; put.tx = p.x; put.ty = p.y;
    if (it.bed !== bed) save(it, bed);
    const x = PX(p.x, p.y); if (x < 0.1 * cw || x > 0.9 * cw) look({ bed });      // only if it stands out of sight
    showHint();
  }
  function drawPutRing() {                                                // the ring under the thing in the hand, on the lawn (things nearer to us pass before it)
    const it = put && put.it; if (!it) return;
    const s = PS(it.y), sx = PX(it.x, it.y), sy = PY(it.y, it.x), r = it.what === 'orn' ? ORN[it.id][0] + 12 : it.type === 'fountain' ? 74 : it.type === 'lantern' ? 34 : 50, pulse = calm() ? 0.5 : 0.5 + 0.5 * Math.sin(tm * 3.2), a = put.now * (ptr && ptr.put && ptr.drag ? 1 : 0.8 + 0.2 * pulse);
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.fillStyle = css([255, 240, 190], 0.3 * a); L.strokeStyle = css([255, 236, 160], 0.98 * a); L.lineWidth = Math.max(1.6 * dpr, 3 * s);
    L.beginPath(); L.ellipse(sx, sy, (r + 2 * pulse) * s, (r + 2 * pulse) * 0.28 * s, 0, 0, TAU); L.fill(); L.stroke();
    light(sx, sy, (r + 34) * s, [255, 226, 150], 0.34 * a, 0.3);
  }
  function drawRings() {
    if (framed && framed.spot && !pickS) {                                // the Colours panel: a soft ring a moment round the foot of what is being coloured
      const f = framed.spot, a = (tm - f.t0) / 2.6;
      if (a >= 0 && a < 1) {
        const s = PS(f.y), al = Math.sin(Math.PI * a);
        X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.lineWidth = Math.max(1.5, 2.4 * s);
        X.strokeStyle = css([255, 240, 200], 0.75 * al); X.fillStyle = css([255, 240, 200], 0.14 * al);
        X.beginPath(); X.ellipse(PX(f.x, f.y), PY(f.y, f.x), f.w * s, f.w * 0.28 * s, 0, 0, TAU); X.fill(); X.stroke();
      }
    }
    // press and hold: a thin ring fills round the finger
    const p = ptr && ptr.who && !ptr.fired ? ptr : null, f = p ? clamp((performance.now() - p.t0 - HOLD_FROM) / (HOLD_MS - HOLD_FROM)) : 0;
    if (f > 0) {
      const r = (p.touch ? 38 : 24) * dpr;
      X.setTransform(1, 0, 0, 1, 0, 0); X.lineCap = 'round'; X.globalAlpha = Math.min(1, f * 5);
      X.strokeStyle = 'rgba(8,14,18,.4)'; X.lineWidth = 5 * dpr; X.beginPath(); X.arc(p.px, p.py, r, 0, TAU); X.stroke();
      X.strokeStyle = 'rgb(255,232,160)'; X.lineWidth = 3 * dpr; X.beginPath(); X.arc(p.px, p.py, r, -TAU / 4, -TAU / 4 + TAU * f); X.stroke(); X.globalAlpha = 1;
    }
  }
  function thingAt(px, py) {
    for (let i = order.length - 1; i >= 0; i--) {
      const it = order[i]; if (it.what !== 'thing' || hold.hide.has(it.key)) continue;
      const s = PS(it.y) * it.size, sx = PX(it.x, it.y), sy = PY(it.y, it.x);
      const low = it.type === 'tree' && it.kind !== 'cypress' && sy - py < it.bh * 0.24 * s;      // beside the trunk, under the crown, is whatever stands there: flowers, a pot
      if (Math.abs(px - sx) < Math.max(it.bw * (low ? 0.1 : 0.36) * s, (low ? 14 : 18) * dpr) && py < sy + 8 * s && py > sy - Math.max(it.bh * 0.95 * s, 30 * dpr)) return it;
    }
    return null;
  }

  // ----- the words and buttons laid over the picture -----
  const say = w => (opts.say && opts.say[w]) || w;      // (the page gives these few words in its own language: view-portal.js gardenWords)
  const dom = (cls, tag, html) => { const e = document.createElement(tag || 'div'); e.className = cls; if (html) e.innerHTML = html; host.appendChild(e); return e; };
  host.classList.add('gd-host'); canvas.classList.add('gd-canvas');
  if (!canvas.hasAttribute('role')) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'A moving picture of your garden'); }
  const cap = dom('gd-cap', 'div', '<div class="gd-cap-title"></div><div class="gd-cap-line"></div><div class="gd-cap-more"></div><div class="gd-cap-seal"></div>'); cap.setAttribute('role', 'status');
  const bar = dom('gd-bar', 'div', '<button type="button" class="gd-btn"></button>'); bar.hidden = true;
  const hint = dom('gd-hint'); hint.hidden = true;
  const skipEl = dom('gd-skip'); skipEl.textContent = say('Tap to skip'); skipEl.hidden = true;
  bar.firstChild.addEventListener('click', () => { if (pickS) { if (pickS.sel != null) endPick(pickS.sel); } else if (arr.on) putItBack(); });

  function pick(o) {
    o = o || {};
    if (pickS) endPick(pickS.sel);
    return new Promise(resolve => {
      const begin = () => {
        const type = ['tree', 'lantern', 'fountain', 'rose'].includes(o.type) ? o.type : 'tree', sug = suggestBed(g, type);
        if (opts.readonly || dead || sug < 0) { resolve(sug < 0 ? null : sug); return; }
        if (arr.held) take(null);
        const kind = type === 'tree' ? (KINDS[o.kind] != null ? o.kind : 'palm') : type;
        // the young tree itself, exactly as it will stand there: it has the number the new tree will get
        const it = itemOf({ key: '+', type, i: all.filter(t => t.type === type).length, kind }, sug);
        it.gr = { g: type === 'tree' ? 0.6 : 1, bloom: type === 'rose' ? 1 : 0, fruit: 0, age: 0 }; it.calm = 1;
        pickS = { type, kind, sel: sug, resolve };
        put = { it, bed: sug, from: sug, x: it.x, y: it.y, tx: it.x, ty: it.y, now: 0 };
        order.push(it); order.sort(byDepth);
        bar.firstChild.textContent = say(type === 'tree' || type === 'rose' ? 'Plant here' : 'Place here');
        bar.hidden = false; hint.hidden = true; liftTo = bar.offsetHeight || 52; canvas.style.touchAction = 'none';
        look({ bed: sug });
      };
      if (films.busy()) films.after(begin); else begin();
    });
  }
  function endPick(bed) {
    const p = pickS; pickS = null;
    if (put) { const i = order.indexOf(put.it); if (i >= 0) order.splice(i, 1); put = null; }
    if (ptr) ptr.put = false;
    bar.hidden = true; liftTo = 0; canvas.style.touchAction = arr.on ? 'none' : ''; showHint(); if (p) p.resolve(bed);
  }
  // ----- watering: a deed after the first one of a day waters a tree. water() lets the student tap one; the can comes,
  // pours, the tree swells a little, and the promise gives the tree's number (null: "not now"). waterAny() takes one in view.
  let pour = null; const POUR = 2.3;
  function water() {
    if (pour) endPour(null);
    return new Promise(resolve => {
      const begin = () => { if (opts.readonly || dead || !all.some(t => t.type === 'tree')) { resolve(null); return; } if (arr.held) take(null); pour = { resolve, it: null, t0: 0, from: tm }; if (!all.some(t => t.type === 'tree' && inSight(t))) { const it = all.filter(t => t.type === 'tree').pop(); look({ x: it.x }); } };
      if (films.busy()) films.after(begin); else begin();
    });
  }
  const inSight = t => { const x = PX(t.x, t.y); return x > cw * 0.08 && x < cw * 0.92; };
  function pourOn(it) { if (!pour || pour.it || !it) return; host.classList.add('gd-pour'); pour.it = it; pour.t0 = tm; look({ x: it.x }); }
  function waterAny() { if (!pour || pour.it) return; const T = all.filter(t => t.type === 'tree'), near = T.filter(inSight), L2 = near.length ? near : T; L2.sort((a, b) => Math.min(14, a.gr.age) - Math.min(14, b.gr.age) || b.y - a.y); pourOn(L2[0]); }
  function endPour(v) { const p = pour; pour = null; host.classList.remove('gd-pour'); if (p) p.resolve(v); }
  function pourTick(dt) {
    if (!pour || !pour.it) return; const f = tm - pour.t0, it = pour.it, w = -62 * it.size;
    if (!calm() && f > 0.62 && f < 1.75) for (let n = 0; n < 3; n++) spawn('drop', { x: it.x + w + 34 + rnd(-3, 3), y: it.y + 1.2, h: 92 + rnd(-3, 3), vx: rnd(40, 74), vh: rnd(-10, 20), life: 1.3, size: rnd(0.8, 1.2) });
    if (f > 0.95 && !pour.did) { pour.did = true; ans.set(it.key, { t0: tm, amp: 0.05, swell: 1 }); shine(it.x, it.y, 60, 8); for (let n = 0; n < 8; n++) bit('leaf', { x: it.x + rnd(-40, 40), y: it.y + 0.6, h: rnd(60, 150), vx: rnd(-20, 20), vh: rnd(0, 30), life: 5, col: pickOf(LEAF) }); }
    if (f > POUR) endPour(it.i);
  }
  // Each watering leaves a small flower round the foot of the tree, up to fourteen; the pictures are painted once.
  let drops = null; const FOOT = ['#f6a9c6', '#ffffff', '#ffd166', '#cdb9ff', '#ff9f80'];
  function footFlowers(it, sx, sy, s) {
    const n = Math.min(14, (g.water && it.type === 'tree' && g.water[it.i]) | 0); if (!n) return;
    if (!drops) drops = FOOT.map(col => { const cv = document.createElement('canvas'); cv.width = cv.height = 40; const c = cv.getContext('2d'); c.translate(20, 20); c.fillStyle = col; for (let k = 0; k < 5; k++) { c.save(); c.rotate(TAU * k / 5); c.beginPath(); c.ellipse(0, -9.5, 6.4, 8.6, 0, 0, TAU); c.fill(); c.restore(); } c.fillStyle = 'rgba(120,40,80,.16)'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); c.fillStyle = col === '#ffd166' ? '#b8741a' : '#f2b92e'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); return cv; });
    const was = ageOf(it.key), fresh = was >= 0 && was < 1 && ans.get(it.key).swell ? smooth(was / 0.8) : 1; L.setTransform(1, 0, 0, 1, 0, 0);
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + it.var * 9, r = 20 + 22 * (((k * 7) % 14) / 14), x = sx + Math.cos(a) * r * 1.25 * s, y = sy + (Math.sin(a) * r * 0.3 + 3) * s, z = (10 + 2.6 * ((k * 5) % 3)) * s * (k === n - 1 ? fresh : 1), lean = calm() ? 0 : Math.sin(tm * 1.7 + k + it.ph) * 1.1 * s;
      L.strokeStyle = '#3c7a37'; L.lineWidth = 1.5 * s; L.beginPath(); L.moveTo(x, y); L.lineTo(x + lean, y - 8 * s); L.stroke(); L.drawImage(drops[(k + it.i) % FOOT.length], x + lean - z / 2, y - 8 * s - z / 2, z, z * 0.86);
    }
  }
  const swellOf = key => { const t = ageOf(key), a = t < 0 ? null : ans.get(key); return a && a.swell ? 1 + 0.075 * Math.sin(Math.PI * clamp(t / 1.2)) : 1; };
  function drawPour() {
    if (!pour) return;
    const it = pour.it;
    if (!it) {                                                           // which one? a drop hangs over every tree in view
      for (const t of all) { if (t.type !== 'tree' || !inSight(t)) continue; const s = PS(t.y), x = PX(t.x, t.y), y = PY(t.y, t.x) - Math.min(t.bh * 0.5, 100) * s * t.size - (6 + 5 * Math.sin(tm * 3 + t.ph)) * dpr, r = 9 * dpr;
        L.setTransform(1, 0, 0, 1, x, y); L.globalAlpha = smooth((tm - pour.from) / 0.4); L.fillStyle = 'rgba(255,255,255,.94)'; L.beginPath(); L.arc(0, 0, r * 1.55, 0, TAU); L.fill(); L.fillStyle = '#2f8fc0'; L.beginPath(); L.moveTo(0, -r); L.bezierCurveTo(r * 0.3, -r * 0.5, r * 0.78, -r * 0.1, r * 0.72, r * 0.34); L.arc(0, r * 0.3, r * 0.72, 0, Math.PI); L.bezierCurveTo(-r * 0.78, -r * 0.1, -r * 0.3, -r * 0.5, 0, -r); L.fill(); L.fillStyle = 'rgba(255,255,255,.75)'; L.beginPath(); L.ellipse(-r * 0.28, r * 0.2, r * 0.13, r * 0.28, 0.3, 0, TAU); L.fill(); }
      L.globalAlpha = 1; L.setTransform(1, 0, 0, 1, 0, 0); return;
    }
    const f = tm - pour.t0, s = PS(it.y) * 1.25, a = smooth(f / 0.35) * (1 - smooth((f - 1.95) / 0.3)), tip = 0.62 * smooth((f - 0.35) / 0.3) * (1 - smooth((f - 1.7) / 0.3)), x = PX(it.x - 62 * it.size, it.y), y = PY(it.y, it.x) - (92 + 26 * (1 - smooth(f / 0.5))) * PS(it.y);
    L.save(); L.setTransform(s, 0, 0, s, x, y); L.rotate(tip - 0.1); L.globalAlpha = a; L.lineCap = 'round'; L.lineJoin = 'round';
    L.strokeStyle = '#8a4a24'; L.lineWidth = 3; L.beginPath(); L.arc(-3, -7, 13, Math.PI * 1.02, TAU * 0.98); L.stroke(); L.beginPath(); L.moveTo(-13, -6); L.quadraticCurveTo(-25, -2, -14, 9); L.stroke();
    L.strokeStyle = '#b9683a'; L.lineWidth = 4.4; L.beginPath(); L.moveTo(11, 8); L.quadraticCurveTo(19, 4, 25, -9); L.stroke(); L.fillStyle = '#d98a54'; L.beginPath(); L.ellipse(26.4, -11, 6.4, 2.6, 0.62, 0, TAU); L.fill();
    const gr = L.createLinearGradient(-14, 0, 14, 0); gr.addColorStop(0, '#f2b487'); gr.addColorStop(0.4, '#cf7f4c'); gr.addColorStop(1, '#8a4526'); L.fillStyle = gr; L.beginPath(); L.moveTo(-12, -8); L.lineTo(12, -8); L.lineTo(14, 13); L.quadraticCurveTo(0, 17, -14, 13); L.closePath(); L.fill(); L.fillStyle = '#f2c85a'; L.fillRect(-13, 0, 26.6, 2.6); L.fillStyle = '#5c2c16'; L.beginPath(); L.ellipse(0, -8, 12, 3, 0, 0, TAU); L.fill(); L.restore(); L.globalAlpha = 1; L.setTransform(1, 0, 0, 1, 0, 0);
  }
  // the one line at the foot while arranging, and "Put it back" once something was moved
  function showHint() {
    const on = arr.on && !pickS && !films.busy();
    hint.hidden = !on; if (on) hint.textContent = say(arr.held ? 'Drag it, or tap the lawn where it should stand' : opts.onHeld ? 'Tap a thing to move it or make it your favourite' : 'Tap a thing to move it');
    if (pickS) return;
    const it = on && undo ? byKey(undo.key) : null, back = !!it && it.bed !== undo.from;
    bar.firstChild.textContent = say('Put it back'); bar.hidden = !back; bar.classList.toggle('gd-back', back); hint.classList.toggle('gd-up', back);
  }
  function arrange(on) { if (put && !pickS) take(null); arr.on = !!on && !opts.readonly; arr.held = null; undo = null; canvas.style.touchAction = arr.on || pickS ? 'none' : ''; showHint(); heldNow(); }
  // tells the page which thing is picked up while arranging (it offers "My favourite" for it): onHeld({ key, type, i, kind } | null)
  let heldWas = null;
  function heldNow() {
    if (heldWas === arr.held || !opts.onHeld) { heldWas = arr.held; return; }
    heldWas = arr.held;
    const it = arr.held ? byKey(arr.held) : null;
    try { opts.onHeld(it ? { key: it.key, type: it.type, i: it.i, kind: it.kind } : null); } catch (err) { console.error(err); }
  }

  // ----- things answer a tap (full screen only) -----
  // A tree shakes and lets leaves, petals and fruit fall; a rose or a patch of flowers sways and lets petals go;
  // a fountain gushes; a lantern or a path light flares and swings; the house opens its door and lights its
  // windows (a second tap closes it); at night a tap on the open sky sends one shooting star across it.
  // One answer at a time per thing; at most TAP_BITS small things falling from taps at once. Under reduce
  // motion nothing falls or shakes, but the water, the lights and the door still answer.
  const ans = new Map(), TAP_BITS = 40;
  let meteor = null, sparkles = true; const marks = [];                  // sparkles: the student may switch the glitter off (set({ sparkle }))
  const taps = () => !opts.readonly && (opts.taps != null ? !!opts.taps : host.classList.contains('full'));
  const ageOf = key => { const a = ans.get(key); return a ? tm - a.t0 : -1; };
  function shakeOf(key) { const t = ageOf(key); if (t < 0 || t > 1.4 || calm()) return 0; return ans.get(key).amp * Math.exp(-3.2 * t) * Math.sin(TAU * 2.2 * t); }
  function gushOf(key) { const t = ageOf(key); return t < 0 ? 0 : smooth(t / 0.3) * (1 - smooth((t - 0.6) / 1.4)); }
  function flareOf(key) { const t = ageOf(key); return t < 0 ? 0 : smooth(t / 0.15) * (1 - smooth((t - 0.5) / 1.2)); }
  function swingOf(key) { const t = ageOf(key); return t < 0 || calm() ? 0 : 0.07 * Math.exp(-2.4 * t) * Math.sin(TAU * 1.3 * t); }
  // a flower bed that was touched: shut in a moment, then open again a little further than before. 1 = as always
  function bloomOf(key) { const t = ageOf(key); if (t < 0 || t > 1.25 || calm() || !ans.get(key).bloom) return 1; return t < 0.24 ? 1 - 0.8 * smooth(t / 0.24) : Math.min(1, 0.2 + 0.8 * smooth((t - 0.24) / 0.8)); }
  // a bush that was touched: pressed flat for a moment, then it springs back. [across, up]
  const POP = [1, 1];
  function popOf(key) { const t = ageOf(key), a = t < 0 || t > 1.5 || calm() ? null : ans.get(key); if (!a || !a.pop) { POP[0] = POP[1] = 1; return POP; } const w = a.pop * smooth(t / 0.07) * Math.exp(-3.2 * t) * Math.cos(TAU * 1.9 * t); POP[0] = 1 + 0.75 * w; POP[1] = 1 - w; return POP; }
  function hopOf(key) { const t = ageOf(key), a = t < 0 || t > 0.5 || calm() ? null : ans.get(key); return a && a.hop ? a.hop * 4 * (t / 0.5) * (1 - t / 0.5) : 0; }      // a stone leaps up a little
  const wildKey = it => it.key || (it.key = 'w' + Math.round(it.x) + '_' + Math.round(it.y * 4));
  // what flies up from each kind of bush: [what, colours]
  const FROM = { lavender: ['petal', [[150, 120, 214], [122, 92, 190], [196, 178, 242]]], iris: ['petal', [[104, 92, 198], [150, 140, 226], [240, 210, 120]]], rosemary: ['petal', [[140, 160, 226], [190, 204, 244]]], thyme: ['petal', [[214, 150, 200], [240, 196, 226]]], white: ['petal', [[255, 255, 255], [250, 244, 225]]],
    meadow: ['petal', [[246, 169, 198], [255, 255, 255], [255, 209, 102], [205, 185, 255]]], reeds: ['fluff'], grass: ['fluff'], mushroom: ['puff', [[240, 226, 200], [222, 204, 172]]], rocks: ['puff', [[190, 180, 160]]], ruin: ['puff', [[214, 200, 170]]], hive: ['drop'] };
  const TALL_AS = { lavender: 30, roses: 40, box: 32, rosemary: 36, laurel: 54, reeds: 60, iris: 40, fern: 30, wood: 56, hive: 40, ruin: 40, rocks: 18 };
  // what stands around it answers too, a little later the farther it is: like a ring in water
  function ripple(from, key, reachOf) {
    for (const o of order) {
      const k = o.what === 'flowers' ? 'p' + o.j : o.what === 'wild' ? wildKey(o) : o.what === 'thing' && o.type === 'rose' ? o.key : ''; if (!k || k === key || ans.has(k) || (o.what === 'wild' && FROM[o.kind] && FROM[o.kind][0] === 'puff')) continue;
      const q = Math.hypot(o.x - from.x, (o.y - from.y) * 2.4) / reachOf; if (q < 1) ans.set(k, { soft: true, t0: tm + q * 0.5, amp: 0.14 * (1 - q), pop: 0.16 * (1 - q), bloom: o.what === 'flowers' && q < 0.75 });
    }
  }
  const shine = (x, y, h, n) => { if (sparkles) for (let i = 0; i < n; i++) bit('spark', { x: x + rnd(-14, 14), y: y + 0.8, h: h * rnd(0.4, 1.1), vx: rnd(-34, 34), vh: rnd(24, 74), life: rnd(0.8, 1.5), col: [255, 226, 150] }); };
  function doorOf() { const a = ans.get('house'); return a ? smooth(a.v) : 0; }
  function answers(dt) {
    for (const [k, a] of ans) {
      if (k === 'house') { if (a.open && tm - a.t0 > 6) a.open = false; a.v = clamp(a.v + (a.open ? dt / 0.7 : -dt / 0.8)); if (!a.open && a.v <= 0) ans.delete(k); }
      else if (tm - a.t0 > 2.2) ans.delete(k);
    }
    if (meteor && tm - meteor.t0 > meteor.life) meteor = null;
  }
  function bit(type, o) { let n = 0, old = null; for (const p of parts) if (p.tap) { n++; if (!old) old = p; } if (n >= TAP_BITS && old) parts.splice(parts.indexOf(old), 1);      // (the oldest makes room: the next bush always answers in full)
    const p = spawn(type, o); if (p) p.tap = true; return p; }
  const pickOf = a => a[(Math.random() * a.length) | 0];
  const rnd = (a, b) => a + Math.random() * (b - a);
  // what a tap at (px, py) would wake: { key, act, it } or null
  function answerAt(px, py) {
    if (feast) for (const it of order) {                                   // the things of a great day stand before everything else
      if (it.what !== 'feast') continue; const s = PS(it.y); if (hitFeast(it, (px - PX(it.x, it.y)) / s, (py - PY(it.y, it.x)) / s, 12 * dpr / s)) return { key: it.key, act: 'feast', it };
    }
    const hit = thingAt(px, py), toy = toyAt(px, py), orn = ornAt(px, py);
    if (orn && !(hit && hit.y > orn.y + 3) && !(toy && toy.y > orn.y + 3)) return { key: orn.key, act: 'orn', it: orn };
    if (toy && !(hit && hit.y > toy.y + 3)) return { key: toy.key, act: 'toy', it: toy };
    if (hit) return { key: hit.key, act: hit.type === 'tree' || hit.type === 'rose' ? 'shake' : hit.type === 'fountain' ? 'gush' : 'flare', it: hit };
    const near = (x, y, w, h, lo) => Math.abs(px - x) < Math.max(w, 16 * dpr) && py > y - Math.max(h, 24 * dpr) && py < y + (lo || 8 * dpr);
    for (let i = order.length - 1; i >= 0; i--) {
      const it = order[i], s = PS(it.y), sx = PX(it.x, it.y), sy = PY(it.y, it.x);
      if (sx < -100 * s || sx > cw + 100 * s) continue;
      if (it.what === 'flowers' && !(hold.flowers != null && it.j >= hold.flowers) && near(sx, sy, 48 * s, 30 * s, 6 * s)) return { key: 'p' + it.j, act: 'shake', it };
      if (it.what === 'plight' && it.s < open && built(g, it.s) && near(sx, sy, 10 * s, 32 * s)) return { key: 'pl' + it.s + '|' + it.seed, act: 'flare', it };
      if (it.what === 'sign' && near(sx + 60 * s, sy, 62 * s, 62 * s)) return { key: 'sign', act: 'wag', it };
      if (it.what === 'fest' && near(sx, sy, 12 * s, 46 * s)) return { key: 'fest' + it.seed, act: 'flare', it };
      if (it.what === 'wild' && near(sx, sy, (WIDE[it.kind] || 18) * 1.1 * s * it.size, (TALL_AS[it.kind] || 24) * s * it.size, 5 * s)) return { key: wildKey(it), act: 'wild', it };
      if (it.what === 'pot' && near(sx, sy, 10 * s, 50 * s, 4 * s)) return { key: 'pot' + it.j, act: 'sway', it };
      if (it.what === 'build' && it.n > 0 && near(sx, sy, 92 * s * BUILD_SCALE, (it.n > 2 ? 170 : 70) * s * BUILD_SCALE)) return { key: 'b' + it.i, act: 'flare', it };   // its lamps light up for a moment
      if (it.what !== 'site') continue;
      if (it.s === 0) {
        const st0 = rd.stage, k = s * HOUSE_SCALE;
        if (st0 >= 5 && near(sx, sy, houseSize(st0).w * k, houseSize(st0).h * k, 10 * k)) return { key: 'house', act: 'door', it };
        continue;
      }
      const id = landOf(it.s).id; if (it.s >= open || !built(g, it.s)) continue;
      if ((id === 'fountain' && near(sx, sy, 95 * s, 190 * s)) || (id === 'tiles' && near(sx, sy, 100 * s, 40 * s, 16 * s))) return { key: 'site' + it.s, act: 'gush', it };
      if (id === 'canopy' && near(sx, sy, 18 * s, 180 * s)) return { key: 'site' + it.s, act: 'flare', it };
      if (id === 'lights' && (near(sx - 84 * s, sy + 4 * s, 14 * s, 50 * s) || near(sx + 84 * s, sy + 4 * s, 14 * s, 50 * s))) return { key: 'site' + it.s, act: 'flare', it };
    }
    return null;
  }
  // ----- press and hold: what grew this? (HANDOFF.md 11.2 G1) -----
  // After HOLD_MS on a thing the page is told which one, opts.onHold({ what, ..., box }), and shows a small card beside it;
  // onHold(null) the moment the garden is swiped or touched again. box: the thing in CSS pixels of the canvas. The
  // ring that fills meanwhile is drawn in drawRings. Never on the big screen (it passes no onHold and takes no taps).
  const HOLD_MS = 700, HOLD_FROM = 160, ARM_MS = 350;
  const houseSize = n => ({ w: n ? reach(n, 1) : 110, h: Math.max(70, tall(n) * 0.9) });        // the house's half width and height at a stage
  let held = false;
  function tellHold(o) {
    if (!o && !held) return;
    held = !!o; if (opts.onHold) try { opts.onHold(o); } catch (err) { console.error(err); }
  }
  // What stands at this point: { what: 'thing' | 'flowers' | 'pot' | 'build' | 'house' | 'land', ..., box } or null
  function whoAt(px, py) {
    const a = answerAt(px, py), it = a && a.it, c = canvas.clientWidth / (cw || 1);
    const box = (sx, sy, w, h) => ({ x0: (sx - w) * c, x1: (sx + w) * c, y0: (sy - h) * c, y1: (sy + 4 * dpr) * c });
    const at = (x, w, h) => { const s = PS(x.y); return box(PX(x.x, x.y), PY(x.y, x.x), w * s, h * s); };
    if (it && it.what === 'thing') return { what: 'thing', key: it.key, type: it.type, i: it.i, kind: it.kind, box: at(it, it.bw * 0.42 * it.size, it.bh * it.size) };
    if (it && it.what === 'orn') return { what: 'orn', id: it.id, seed: it.seed || null, box: at(it, ORN[it.id][0], ORN[it.id][1]) };
    if (it && it.what === 'flowers') return { what: 'flowers', j: it.j, box: at(it, 48, 30) };
    if (it && it.what === 'pot') return { what: 'pot', j: it.j, box: at(it, 16, 50) };
    if (it && it.what === 'build') return { what: 'build', i: it.i, id: it.id, box: at(it, 92 * BUILD_SCALE, (it.n > 2 ? 170 : 70) * BUILD_SCALE) };
    if (it && it.what === 'plight') return { what: 'land', s: it.s, id: landOf(it.s).id, box: at(it, 12, 34) };
    const home = siteXY(0), size = houseSize(rd.stage), hb = rd.stage > 0 ? at(home, size.w * HOUSE_SCALE, size.h * HOUSE_SCALE) : null, x = px * c, y = py * c;
    if ((it && it.s === 0) || (!it && hb && x > hb.x0 && x < hb.x1 && y > hb.y0 && y < hb.y1)) return { what: 'house', box: hb };
    const spot = spotAt(px, py), s = it ? it.s : Math.floor(spot.x / LAND); if (s < 1 || s >= open || !built(g, s)) return null;
    const id = landOf(s).id, lx = spot.x - s * LAND, p = siteXY(s), wall = PY(BACK, spot.x);
    const land = b => ({ what: 'land', s, id, box: b }), SIZE = { rosearch: [100, 150], orchard: [85, 205], fountain: [100, 190], tiles: [100, 40], canopy: [30, 180], lights: [100, 55], stream: [70, 34] }[id];
    if (it) return land(at(p, SIZE[0], SIZE[1]));
    if (id === 'stream' && py > wall && nearStream(lx, spot.y, 4)) return land(box(px, py, 30 * dpr, 24 * dpr));
    if ((id === 'arches' || id === 'terrace') && py < wall && py > wall - HIGH[id] * PS(BACK)) return land(box(px, py, 34 * dpr, 34 * dpr));      // the wall at the back is what this land brought
    if (SIZE) { const b = at(p, SIZE[0], SIZE[1]); if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 + 6) return land(b); }
    return null;
  }
  function holdTick() {
    if (!ptr || ptr.fired || ptr.drag) return;
    const t = performance.now() - ptr.t0;
    if (ptr.arm && t > ARM_MS) { take(ptr.arm); ptr.arm = null; if (put) { grab(ptr, ptr.px, ptr.py); ptr.armed = true; buzz(); } return; }      // arranging: held long enough, it is in the hand
    if (!ptr.who || t < HOLD_MS) return;
    const o = ptr.who; ptr.who = null;
    if (films.busy() || pickS || arr.on || lapse) return;
    ptr.fired = true; buzz(); tellHold(o);
  }
  function buzz() { try { if (navigator.vibrate && !(navigator.userActivation && !navigator.userActivation.hasBeenActive)) navigator.vibrate(10); } catch (err) { /* no buzz on this device */ } }
  function shootStar(px, py) { const dir = px < cw / 2 ? 1 : -1, ang = rnd(0.32, 0.55); meteor = { x: px - dir * 30 * U, y: py - 20 * U, vx: Math.cos(ang) * dir, vy: Math.sin(ang), t0: tm, life: 0.9, len: Math.min(cw * 0.5, 260 * U) }; }
  // Wakes it. Returns true when something answered.
  function answer(px, py) {
    const a = answerAt(px, py);
    if (!a) {
      try { if (skyTap(px, py) || lawnTap(px, py) || groundTap(px, py) || rareTap(px, py) || viewTap(px, py)) return true; } catch (err) { /* a fun touch failed: the tap does what it did before */ }
      // the open sky, at night
      const s = PS(BACK), wall = 240;
      if (!st || calm() || py > PY(BACK, spotAt(px, py).x) - wall * s) return false;
      if (st.night < 0.5) {                                              // by day: a breath of wind, with a few leaves and petals in it
        if (breath && tm - breath.t0 < 0.9) return false;
        breath = { t0: tm, x: camX + (px - cx) / PS(480) };
        for (let i = 0; i < 12; i++) bit(i % 3 ? 'petal' : 'leaf', { keep: 1, x: breath.x + rnd(-60, 60), y: rnd(400, 545), h: rnd(40, 190), vx: (i % 2 ? 1 : -1) * rnd(140, 420), vh: rnd(-22, 16), life: rnd(1.6, 3), size: rnd(0.8, 1.2), col: pickOf(i % 3 ? PETAL : LEAF) });
        return true;
      }
      if (meteor) return false;
      shootStar(px, py); return true;
    }
    if (a.act === 'toy') { const s = PS(a.it.y); return toys.tap(a.it, (px - PX(a.it.x, a.it.y)) / s, (py - PY(a.it.y, a.it.x)) / s); }
    if (a.act === 'feast') {
      ans.set(a.key, { t0: tm, amp: 0 }); const s = PS(a.it.y), k = canvas.clientWidth / (cw || 1); shine(a.it.x, a.it.y, a.it.id === 'lamp' ? 34 : 90, 6);
      if (opts.onTap) opts.onTap({ type: 'feast', kind: feast.kind, id: a.it.id, n: a.it.n, day: feast.day, x: PX(a.it.x, a.it.y) * k, y: (PY(a.it.y, a.it.x) - FEAST_SIZE[a.it.id][1] * s) * k });
      return true;
    }
    if (a.act === 'orn') {
      const s = PS(a.it.y), sx = PX(a.it.x, a.it.y), sy = PY(a.it.y, a.it.x); orns.tap(a.it, (px - sx) / s, (py - sy) / s);
      if (a.it.id === 'seed' && opts.onTap) { const k = canvas.clientWidth / (cw || 1); opts.onTap({ type: 'seed', left: a.it.seed.left, x: sx * k, y: (sy - 50 * s) * k }); }
      return true;
    }
    if (a.act === 'door') { const h = ans.get('house'); if (h) { h.open = !h.open; h.t0 = tm; } else ans.set('house', { t0: tm, open: true, v: 0 }); return true; }
    const now0 = ans.get(a.key); if (now0 && !now0.soft && tm - now0.t0 < 0.35) return false;      // (one answer at a time; what only sways with its neighbour answers a finger at once)
    const it = a.it, sz = it.size || 1;
    ans.set(a.key, { t0: tm, amp: it.what === 'flowers' ? 0.2 : it.what === 'wild' ? 0.24 : it.kind === 'rose' ? 0.14 : 0.1, pop: it.what === 'wild' ? 0.3 : 0.2, bloom: it.what === 'flowers', hop: it.what === 'wild' && FROM[it.kind] && FROM[it.kind][0] === 'puff' ? 7 : 0 });
    if (calm()) return true;
    if (a.act === 'wild') {
      const H = (TALL_AS[it.kind] || 24) * sz, W = (WIDE[it.kind] || 18) * 0.8 * sz, rose = it.kind === 'roses' && kin.petalOf ? kin.petalOf('rose', lk).color : null, [what, cols] = rose ? ['petal', [rose, mix(rose, [255, 255, 255], 0.35)]] : FROM[it.kind] || ['leaf', LEAF];
      const n = what === 'petal' ? 11 : what === 'fluff' ? 9 : what === 'drop' ? 6 : 7;
      for (let k = 0; k < n; k++) {
        const o = { x: it.x + rnd(-W, W), y: it.y + 0.6, h: H * rnd(0.45, 1) };
        if (what === 'petal') Object.assign(o, { keep: 1, vx: rnd(-26, 26), vh: rnd(16, 62), life: rnd(2, 3.6), size: rnd(0.8, 1.15), col: pickOf(cols) });
        else if (what === 'fluff') Object.assign(o, { vx: dir * rnd(4, 44), vh: rnd(14, 40), life: rnd(3, 6) });
        else if (what === 'leaf') Object.assign(o, { vx: rnd(-70, 70), vh: rnd(30, 90), life: 5, size: rnd(0.7, 1), col: pickOf(cols) });
        else if (what === 'puff') Object.assign(o, { vx: rnd(-40, 40), vh: rnd(20, 80), life: rnd(0.5, 0.9), size: rnd(0.5, 1), col: pickOf(cols) });
        else Object.assign(o, { vx: rnd(-20, 20), vh: rnd(10, 60), life: 1.2, size: 1.1 });
        bit(what, o);
      }
      if (what !== 'puff') { ripple(it, a.key, 210); shine(it.x, it.y, H, 4); }
      return true;
    }
    if (it.what === 'flowers' || it.kind === 'rose') { ripple(it, a.key, 210); shine(it.x, it.y, 26, 5); }
    if (a.act === 'gush') {                                               // a few drops over the rim
      const top = it.what === 'site' ? 150 : 44 * sz;
      for (let k = 0; k < 8; k++) bit('drop', { x: it.x + rnd(-10, 10), y: it.y + 0.6, h: top, vx: rnd(-70, 70), vh: rnd(160, 280), life: 1.4 });
    } else if (a.act === 'shake') {
      const kind = it.what === 'flowers' ? 'flowers' : it.kind, gr = it.gr || { bloom: 1, fruit: 0 };
      const sp = it.what === 'thing' ? plantSprite(it, gr, Math.min(3, Math.floor(restNow * 3 + 0.001)), PS(it.y) * sz) : null;
      const pts = sp && sp.pts && sp.pts.length ? sp.pts : [[0, it.what === 'flowers' ? -12 : -(it.bh || 60) * 0.7]];
      const at = () => { const q = pickOf(pts); return { x: it.x + q[0] * sz * (it.flip || 1) + rnd(-6, 6), y: it.y + 0.5, h: Math.max(4, -q[1] * sz + rnd(-8, 8)) }; };
      if (it.what === 'flowers' || kind === 'rose') {                     // petals in its own colour
        let cols = PATCH;
        if (kind === 'rose') { const p = kin.petalOf && kin.petalOf('rose', lk); if (p) cols = [p.color]; }
        else if (lk.bloom !== LOOKS.bloom.pick[0].id) { const p = LOOKS.bloom.pick.find(q => q.id === lk.bloom); if (p) cols = [hexRgb(p.hex), mix(hexRgb(p.hex), [255, 255, 255], 0.3)]; }
        for (let k = 0; k < 12; k++) bit('petal', Object.assign(at(), k % 3 ? { keep: 1, vx: rnd(-30, 30), vh: rnd(18, 70), life: rnd(2, 3.8), size: rnd(0.8, 1.2), col: pickOf(cols) } : { vx: rnd(-40, 40), vh: rnd(20, 60), life: 5, col: pickOf(cols) }));
      } else {
        const leaf = restNow > 0.25 ? null : kin.leafOf ? kin.leafOf(kind).color : null;
        for (let k = 0; k < 4; k++) bit('leaf', Object.assign(at(), { vx: rnd(-30, 30), vh: rnd(-6, 14), life: 7, col: leaf ? mix(leaf, pickOf(LEAF), 0.3) : pickOf(restNow > 0.25 ? AUT : LEAF) }));
        const pet = gr.bloom > 0.4 && restNow < 0.2 && kin.petalOf ? kin.petalOf(kind, lk) : null;
        if (pet) for (let k = 0; k < 5; k++) bit('petal', Object.assign(at(), { vx: rnd(-40, 40), vh: rnd(10, 40), life: 6, col: mix(pet.color, [255, 255, 255], Math.random() * 0.3) }));
        const fr = gr.fruit > 0.4 && restNow < 0.5 && kin.fruitOf ? kin.fruitOf(kind) : null;
        if (fr) for (let k = 0, n = 1 + Math.floor(Math.random() * 3); k < n; k++) { const q = at(); q.h = Math.max(20, q.h * 0.85); bit('fruit', Object.assign(q, { vx: rnd(-26, 26), vh: rnd(-10, 30), life: 3.2, col: fr.color, size: fr.r * 1.2, bounce: 1 })); }
      }
    }
    return true;
  }
  function drawMeteor() {
    if (!meteor) return;
    const f = (tm - meteor.t0) / meteor.life; if (f < 0 || f > 1) return;
    const m = meteor, d = smooth(f) * m.len, tail = Math.min(d, m.len * 0.45), hx = m.x + m.vx * d, hy = m.y + m.vy * d, a = Math.sin(Math.PI * f) * clamp((st.night - 0.4) / 0.3);
    if (a < 0.01) return;
    X.setTransform(1, 0, 0, 1, 0, 0);
    const gr = X.createLinearGradient(hx, hy, hx - m.vx * tail, hy - m.vy * tail); gr.addColorStop(0, css([255, 255, 255], a)); gr.addColorStop(1, css([190, 210, 255], 0));
    X.strokeStyle = gr; X.lineWidth = 1.7 * dpr; X.lineCap = 'round'; X.beginPath(); X.moveTo(hx, hy); X.lineTo(hx - m.vx * tail, hy - m.vy * tail); X.stroke();
    X.globalCompositeOperation = 'lighter'; X.globalAlpha = a; const r = 7 * dpr; X.drawImage(glowOf([220, 230, 255]), hx - r, hy - r, r * 2, r * 2); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  }

  // ===== fun touches (HANDOFF.md 9.2 E). Each block stands alone: remove a block (and its one line in
  // render, tick or tap, marked "fun") to remove it. Each fails silently. None makes a sound. =====

  // E1. "Watch a day go by": about twelve seconds in which the light runs from dawn through noon, sunset and
  // night, then settles back on the real hour (a soft dip of the picture). With reduce motion: five still
  // moments that fade into each other. A tap (or day(false)) stops it. day() resolves when it is over.
  let lapse = null;
  const LAPSE_RUN = 10.4, LAPSE_END = 12, LAPSE_STILL = [6.2, 9.5, 13, 17.3, 21.5];
  function day(on) {
    if (on === false) { endLapse(); return Promise.resolve(); }
    if (dead) return Promise.resolve();
    if (lapse) return lapse.done;
    let resolve = null; const done = new Promise(r => { resolve = r; });
    lapse = { t: 0, saved: hourFix, resolve, done, still: calm() };
    return done;
  }
  function endLapse() {
    if (!lapse) return;
    const l = lapse; lapse = null; hourFix = l.saved; canvas.style.opacity = '';
    try { l.resolve(); } catch (err) { /* fine */ }
  }
  function lapseTick(dt) {
    const l = lapse; l.t += dt;
    if (l.t >= LAPSE_END) { endLapse(); return; }
    let op = 1;
    if (l.still) {                                                        // five still moments, each fading into the next
      const k = Math.min(4, Math.floor(l.t / (LAPSE_END / 5))), u = (l.t % (LAPSE_END / 5)) / (LAPSE_END / 5);
      hourFix = LAPSE_STILL[k]; op = Math.max(0.2, Math.min(1, u / 0.14, k === 4 ? 1 : (1 - u) / 0.14));
    } else if (l.t < LAPSE_RUN) { const u = l.t / LAPSE_RUN; hourFix = 6.2 + 16.3 * (0.6 * u + 0.4 * smooth(u)); }
    else { const u = (l.t - LAPSE_RUN) / (LAPSE_END - LAPSE_RUN); op = 1 - 0.85 * Math.sin(Math.PI * u); if (u > 0.5) hourFix = l.saved; }
    canvas.style.opacity = op < 0.999 ? op.toFixed(3) : '';
  }

  // E2. The sun and the moon answer a tap: the sun flares softly; the moon tells the page (onTap({ type: 'moon',
  // phase, lit, x, y }), CSS pixels), which shows a small label with the Islamic date and the moon's shape.
  let sunFlare = -9, skyPos = null;                                     // skyPos: where render last put the sun and the moon (canvas pixels)
  function skyTap(px, py) {
    if (!st || !skyPos) return false;
    const r = Math.max(30 * dpr, 24 * U);
    const m = skyPos.moon, s = skyPos.sun;
    if (m && Math.hypot(px - m.x, py - m.y) < r) {
      if (opts.onTap) { try { opts.onTap({ type: 'moon', phase: st.moon.phase, lit: st.moon.lit, x: m.x / dpr, y: m.y / dpr }); } catch (err) { console.warn(err); } }
      return true;
    }
    if (s && Math.hypot(px - s.x, py - s.y) < r) { if (tm - sunFlare > 1.2) sunFlare = tm; return true; }
    return false;
  }
  // A night with a rare light (night.js): a tap on the sky tells the page what it is (onTap({ type: 'rare', say, x, y })).
  function rareTap(px, py) {
    if (!opts.onTap || !st || !st.look.rare || st.tonight < 0.6 || py > PY(HORIZON) - (SKY_UP + 12) * U) return false;
    try { opts.onTap({ type: 'rare', say: st.look.say, x: px / dpr, y: py / dpr }); } catch (err) { console.warn(err); }
    return true;
  }
  // The country beyond the walls: a tap on it tells the page, which offers to change the view (onTap({ type: 'view', x, y })).
  function viewTap(px, py) {
    if (!opts.onTap || opts.readonly) return false;
    const s = PS(BACK), y = PY(BACK, spotAt(px, py).x); if (py > y - 12 * s || py < y - 400 * s) return false;
    try { opts.onTap({ type: 'view', x: px / dpr, y: py / dpr }); } catch (err) { console.warn(err); }
    return true;
  }
  function drawSunFlare(sun) {
    const t = tm - sunFlare; if (!(t >= 0 && t < 2.2) || !sun) return;
    const a = smooth(t / 0.3) * (1 - smooth((t - 0.5) / 1.6)); if (a < 0.01) return;
    const R = Math.max(46 * dpr, 52 * U) * (0.8 + 0.4 * a);
    X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.6 * a;
    X.drawImage(glowOf([255, 232, 180]), sun.sx - R, sun.sy - R, R * 2, R * 2);
    X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
  }

  // E3. A tap on bare lawn: a few wildflowers spring up there (in the student's flower colour) and fade after
  // about twenty seconds; never more than a dozen patches at once. They are not saved.
  const wild = [], WILD_MAX = 12, WILD_LIFE = 20;
  let lawnWhy = '';
  function lawnTap(px, py) {
    if (Z !== 1 || fx.cam) return false;
    const { x, y } = spotAt(px, py), s = Math.floor(x / LAND); lawnWhy = 'y ' + Math.round(y); if (y < 352 || y > 640) return false;
    lawnWhy = 'x ' + Math.round(x) + ' y ' + Math.round(y);
    if (s < 0 || s >= open || x < 10) return false;
    if (!clearSpot(landOf(s).id, x - s * LAND, y, 8, true)) { lawnWhy += ' path'; return false; }   // not on the paths or the stream
    if (underThing(x, y, 0, 13)) { lawnWhy += ' bed'; return false; }     // nor right under a thing
    lawnWhy += ' ok';
    if (wild.length >= WILD_MAX) wild.shift();
    wild.push({ x, y, t0: tm, seed: 3 + Math.random() * 90, n: 4 + Math.floor(Math.random() * 3) });
    return true;
  }
  // A tap on a path: a star of light opens on the stones and is gone. On the stream: rings, and a few drops.
  function groundTap(px, py) {
    if (Z !== 1 || fx.cam) return false;
    const { x, y } = spotAt(px, py), s = Math.floor(x / LAND); if (y < 350 || y > 600 || s < 0 || s >= open) return false;
    const wet = landOf(s).id === 'stream' && nearStream(x - s * LAND, y, 2);
    if (wet) { toys.ring(x, y); for (let k = 0; k < 7; k++) bit('drop', { x: x + rnd(-6, 6), y: y + 0.6, h: 2, vx: rnd(-46, 46), vh: rnd(60, 150), life: 0.9 }); return true; }
    if (underThing(x, y, 0, 13)) return false;
    if (marks.length > 7) marks.shift(); marks.push({ x, y, t0: tm }); if (!calm()) shine(x, y, 6, 4); return true;
  }
  function drawMarks() {
    for (let i = marks.length - 1; i >= 0; i--) {
      const m = marks[i], f = (tm - m.t0) / 1.5; if (f >= 1) { marks.splice(i, 1); continue; }
      const s = PS(m.y), sx = PX(m.x, m.y), sy = PY(m.y, m.x), a = Math.sin(Math.PI * Math.sqrt(f)) * 0.95;
      L.setTransform(s, 0, 0, s * 0.36, sx, sy); L.lineJoin = 'round';
      for (const [r, w] of [[10 + 30 * smooth(f * 1.2), 2.2], [4 + 17 * smooth(f * 1.2), 1.4]]) { L.beginPath(); for (let k = 0; k < 16; k++) { const q = k * TAU / 16 + f * 0.7, l = k % 2 ? r * 0.74 : r; L.lineTo(Math.cos(q) * l, Math.sin(q) * l); } L.closePath(); L.fillStyle = css(w > 2 ? [38, 138, 140] : [240, 200, 98], (w > 2 ? 0.5 : 0.85) * a); L.fill(); L.strokeStyle = css(w > 2 ? [250, 226, 150] : [255, 250, 226], a); L.lineWidth = w; L.stroke(); }
      L.setTransform(1, 0, 0, 1, 0, 0); light(sx, sy, 46 * s, [255, 226, 150], 0.3 * a, 0.34);
    }
  }
  function drawWild() {
    if (marks.length) drawMarks();
    for (let i = wild.length - 1; i >= 0; i--) if (tm - wild[i].t0 > WILD_LIFE + 2.5) wild.splice(i, 1);
    if (!wild.length) return;
    const still = calm();
    for (const w of wild) {
      const age = tm - w.t0, op = still ? 1 : smooth(age / 0.9), alpha = 1 - smooth((age - WILD_LIFE) / 2.5), s = PS(w.y), sx = PX(w.x, w.y), sy = PY(w.y, w.x);
      if (alpha < 0.01 || sx < -40 * s || sx > cw + 40 * s) continue;
      live('drawFlowers', sx, sy, 1.25 * s * (still ? 1 : 0.5 + 0.5 * op), 1, alpha, { n: w.n, open: op, wind: still ? 0 : gust(w.x), t: tm, seed: w.seed, look: lk });
    }
  }

  // E4. Depth: with a mouse, and on phones that report their tilt without asking (no permission is ever asked),
  // the view shifts very slightly (at most about 24 CSS pixels on the nearest row, eased); far rows move less,
  // the sky not at all. Off with reduce motion, while dragging, during films, choosing, arranging or Colours.
  const depth = { x: 0, to: 0, g0: null };
  const DEPTH_PX = 24;
  function depthMouse(e) { if (e.pointerType !== 'mouse' || ptr) return; const r = canvas.getBoundingClientRect(); depth.to = clamp(((e.clientX - r.left) / (r.width || 1) - 0.5) * 2, -1, 1); }
  function depthTilt(e) {
    if (e.gamma == null || !isFinite(e.gamma)) return;
    if (depth.g0 == null) depth.g0 = e.gamma;
    depth.g0 += (e.gamma - depth.g0) * 0.004;                             // slowly takes the way the phone is held as level
    depth.to = clamp((e.gamma - depth.g0) / 25, -1, 1);
  }
  function depthTick(dt) {
    const off = calm() || opts.readonly || opts.tour || ptr || films.busy() || pickS || arr.on || framed || lapse;
    const go = (off ? 0 : depth.to) - depth.x; if (Math.abs(go) > 0.09) depth.on = true; else if (Math.abs(go) < 0.006) depth.on = false;      // (a hand is never quite still: the smallest tilts do not count, or nothing could ever be kept)
    if (depth.on) depth.x += go * (1 - Math.exp(-dt * 3));
  }
  const depthUnits = () => (Math.abs(depth.x) < 0.001 ? 0 : -depth.x * DEPTH_PX * dpr / (U * 1.25));   // 1.25: the nearest row's size
  // (the tilt is listened to only while the garden is awake: the phone's motion sensor stays off while it sleeps or is hidden; paceNow)
  let tilting = false; const tiltOn = on => { if (on === tilting || typeof window.DeviceOrientationEvent !== 'function') return; tilting = on; try { if (on) window.addEventListener('deviceorientation', depthTilt); else window.removeEventListener('deviceorientation', depthTilt); } catch (err) { /* no depth */ } };
  try { canvas.addEventListener('pointermove', depthMouse); tiltOn(true); } catch (err) { /* no depth */ }

  // ----- the camera -----
  let ptr = null, tourT = 0, tourWait = 0, first = true;
  function look(where, atOnce) {
    let x = 450; tellHold(null);
    if (where === 'end') x = cam.hi; else if (where && where.bed != null) x = bedXY(+where.bed).x; else if (where && where.land != null) x = (+where.land || 0) * LAND + 450; else if (where && typeof where.x === 'number') x = where.x;
    x = clamp(x, cam.lo, cam.hi); cam.v = 0;
    if (atOnce || calm() || !cw) { cam.x = x; cam.to = null; } else cam.to = x;
  }
  // The page's Colours panel (HANDOFF.md 9.2 A): the thing being coloured ('house', 'lantern', 'flowers' or 'rose') is
  // brought into the free space above the panel, which covers `bottom` CSS pixels at the foot of the picture; `top`
  // pixels at the top are kept for the page's buttons. The picture slides sideways to it and lifts (what the lift
  // uncovers lies under the panel). frame(null) puts the camera back where it was and drops the lift.
  // Returns false when the garden has no such thing yet (the picture then stays where it was).
  let framed = null;
  function frameTarget(type) {
    if (type === 'house') {
      const st0 = rd.stage; if (!st0) return null;
      const p = siteXY(0); return { x: p.x, y: p.y, h: tall(st0) * HOUSE_SCALE, w: 150 * HOUSE_SCALE };
    }
    if (type === 'path') { const s = Math.max(0, Math.min(open - 1, Math.round((framed.cam - 450) / LAND))); return { x: s * LAND + 450, y: 540, h: 150, w: 60 }; }   // the path of the land in view
    const list = type === 'flowers' ? patches : all.filter(it => it.type === type && !hold.hide.has(it.key));
    let best = null;
    for (const it of list) { const d = Math.abs(it.x - framed.cam) - it.y * (type === 'flowers' ? 0.8 : 0.3); if (!best || d < best.d) best = { d, it }; }   // near the camera, and nearer rows first
    if (!best) return null;
    const it = best.it, sz = it.size || 1;
    return { x: it.x, y: it.y, h: (type === 'lantern' ? 100 : type === 'rose' ? 74 : type === 'fountain' ? 70 : 30) * sz, w: (type === 'lantern' ? 24 : type === 'rose' ? 40 : type === 'fountain' ? 66 : 30) * sz };
  }
  function aim() {
    if (!framed || !cw) return;
    if (framed.type === 'view') {                                       // the country beyond the walls: best seen between two lands, where no house stands before it
      framed.found = true; framed.spot = null; if (!pickS) liftTo = 0;
      look({ x: open > 1 ? LAND * clamp(Math.round(framed.cam / LAND), 1, open - 1) : framed.cam }); return;
    }
    if (framed.type === 'night') { framed.found = true; framed.spot = null; if (!pickS) liftTo = 0; look({ x: framed.cam }); return; }      // only the sky
    const t = frameTarget(framed.type);
    if (!t) { framed.found = false; framed.spot = null; if (!pickS) liftTo = 0; look({ x: framed.cam }); return; }
    framed.found = true;
    const was = framed.spot;
    if (!was || was.x !== t.x || was.y !== t.y) framed.spot = { x: t.x, y: t.y, w: t.w, t0: tm + 0.5 };
    look({ x: t.x });
    const foot = (oy + t.y * U) / dpr, top = foot - t.h * U * kAt(t.y) / dpr, free = H - framed.bottom;
    let want = foot + 14 - free;
    want = Math.min(want, top - framed.top);                            // never lifted past the buttons at the top
    if (!pickS) liftTo = Math.max(0, want);
  }
  function frame(o) {
    if (!o || !o.type) {
      if (framed) { const back = framed.cam; framed = null; if (!pickS) liftTo = 0; look({ x: back }); }
      return true;
    }
    if (!framed) framed = { cam: cam.to != null ? cam.to : cam.x };
    Object.assign(framed, { type: String(o.type), bottom: Math.max(0, +o.bottom || 0), top: Math.max(0, +o.top || 0) });
    aim();
    return framed.found;
  }
  function moveCamera(dt) {
    lift += (liftTo - lift) * (1 - Math.exp(-dt * 7));
    if (ptr && ptr.drag) { if (ptr.put && put) glide(dt); return; }
    if (cam.to != null) { cam.x += (cam.to - cam.x) * (1 - Math.exp(-dt * 4.2)); if (Math.abs(cam.to - cam.x) < 0.5) { cam.x = cam.to; cam.to = null; } return; }
    if (opts.tour && !pickS && !films.busy()) {
      if (tourWait > 0) { tourWait -= dt; tourT = -1; } else {
        const span = cam.hi - cam.lo;
        if (span > 30) { const period = Math.max(14, span / 34); if (tourT < 0) tourT = Math.acos(clamp(1 - 2 * (cam.x - cam.lo) / span, -1, 1)) / Math.PI * period; tourT += dt; cam.x = cam.lo + span * (0.5 - 0.5 * Math.cos(Math.PI * tourT / period)); }
        else cam.x = (cam.lo + cam.hi) / 2 + Math.sin(tm * 0.15) * 30;
        return;
      }
    }
    if (Math.abs(cam.v) > 1) { cam.x += cam.v * dt; cam.v *= Math.exp(-dt * (cam.x < cam.lo || cam.x > cam.hi ? 14 : 3)); } else cam.v = 0;
    if (cam.x < cam.lo) cam.x += (cam.lo - cam.x) * (1 - Math.exp(-dt * 9)); else if (cam.x > cam.hi) cam.x += (cam.hi - cam.x) * (1 - Math.exp(-dt * 9));
  }
  const point = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * (cw / (r.width || 1)), (e.clientY - r.top) * (ch / (r.height || 1))]; };
  function down(e) {
    if (e.button > 0 || dead) return;
    stir(); tellHold(null);
    if (ptr && ptr.put && ptr.id !== e.pointerId) return;                 // a second finger does not take the thing out of the first one's hand
    const two = !!ptr && ptr.id !== e.pointerId, [px, py] = point(e), free = !two && !films.busy() && !lapse;
    ptr = { id: e.pointerId, x0: e.clientX, y0: e.clientY, cam0: cam.x, t0: performance.now(), drag: false, lx: e.clientX, lt: performance.now(), v: 0, px, py, touch: e.pointerType !== 'mouse', far: 0, put: false, who: null, arm: null, fired: false };
    if (free) {
      if (put && onPut(px, py)) grab(ptr, px, py);
      else if (arr.on && !pickS) { const hit = movable(px, py); ptr.arm = hit ? hit.key : null; }
      else if (!pickS && taps() && (ptr.toy = toyAt(px, py)) && (ptr.toy.kind === 'ball' || (ptr.toy = null))) { const hit = thingAt(px, py); if (hit && hit.y > ptr.toy.y + 3) ptr.toy = null; }      // a ball: it can be swept away with the finger
      else if (!pickS && opts.onHold && taps()) { try { ptr.who = whoAt(px, py); } catch (err) { ptr.who = null; } }
    }
    if (!films.busy()) { cam.to = null; cam.v = 0; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* an old browser: dragging still works inside the picture */ }
  }
  function move(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const dx = e.clientX - ptr.x0, dy = e.clientY - ptr.y0;
    [ptr.px, ptr.py] = point(e); ptr.far = Math.max(ptr.far, Math.hypot(dx, dy));
    if (ptr.put) { if (!ptr.drag && ptr.far > 6) ptr.drag = true; if (ptr.drag) drag(); return; }
    if (ptr.arm && !ptr.touch && ptr.far > 6) {                           // arranging with a mouse: a thing is simply dragged (a finger taps or holds it first, or it could not swipe)
      const x = ptr.px, y = ptr.py; take(ptr.arm); ptr.arm = null;
      if (put) { grab(ptr, x - dx * dpr, y - dy * dpr); ptr.px = x; ptr.py = y; ptr.drag = true; drag(); return; }
    }
    if (ptr.toy) return;
    if (ptr.far > 8) { ptr.who = ptr.arm = null; if (ptr.fired) tellHold(null); }      // a swipe, not a press
    if (!ptr.drag && Math.abs(dx) > 8 && (Math.abs(dx) > Math.abs(dy) || e.pointerType === 'mouse')) ptr.drag = !films.busy();
    if (!ptr.drag) return;
    let x = ptr.cam0 - dx * dpr / U;
    if (x < cam.lo) x = cam.lo - (cam.lo - x) * 0.35; else if (x > cam.hi) x = cam.hi + (x - cam.hi) * 0.35;
    cam.x = x; tourWait = 7;
    const now = performance.now(), d = now - ptr.lt;
    if (d > 8) { ptr.v = lerp(ptr.v, -(e.clientX - ptr.lx) * dpr / U / (d / 1000), 0.5); ptr.lx = e.clientX; ptr.lt = now; }
  }
  function up(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    const p = ptr; ptr = null;
    if (p.put && (p.drag || p.armed)) { if (p.drag) putDown(); return; }
    if (p.toy && p.far > 12 && e.type !== 'pointercancel') { const d = Math.max(40, performance.now() - p.t0) / 1000, k = dpr / PS(p.toy.y) / d; toys.flick(p.toy, (e.clientX - p.x0) * k, (e.clientY - p.y0) * k); buzz(); return; }
    if (p.fired) return;                                                  // the press was answered with the card: no tap
    if (p.drag) { cam.v = performance.now() - p.lt < 90 ? clamp(p.v, -5000, 5000) : 0; return; }
    if (e.type === 'pointercancel' || Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 10 || performance.now() - p.t0 > 700) return;
    const [px, py] = point(e); tap(px, py);
  }
  function tap(px, py) {
    if (pour) { const t = thingAt(px, py); if (t && t.type === 'tree') pourOn(t); return; }
    if (lapse) { endLapse(); return; }                                    // fun (E1): a tap stops "Watch a day go by"
    if (films.busy()) { films.skip(); return; }
    const spot = spotAt(px, py), onGrass = py > PY(HORIZON, spot.x) + 4 * dpr, goes = () => { wish(spot.x, spot.y); const sx = PX(put.tx, put.ty); if (sx < cw * 0.16 || sx > cw * 0.84) look({ bed: put.bed }); };
    if (pickS) { if (put && onGrass && !(onPut(px, py) && py < PY(put.y, put.x) - 20 * dpr)) goes(); return; }      // a tap on the lawn: the tree goes there
    if (arr.on) {
      const hit = movable(px, py);
      if (put && onPut(px, py) && (!hit || hit.key === arr.held)) take(null);                              // a tap on the thing in the hand puts it down
      else if (hit && hit.key !== arr.held) take(hit.key);
      else if (put && onGrass) { goes(); putDown(); }
      return;
    }
    const onSign = signBox && px > signBox.x && px < signBox.x + signBox.w && py > signBox.y && py < signBox.y + signBox.h;
    if (!onSign && taps() && answer(px, py)) { try { if (navigator.vibrate) navigator.vibrate(10); } catch (err) { /* no buzz on this device */ } }
    if (!opts.onTap) return;
    const hit = thingAt(px, py);
    try {
      if (hit) { const k = canvas.clientWidth / (cw || 1); opts.onTap({ key: hit.key, type: hit.type, i: hit.i, kind: hit.kind, bed: hit.bed, x: PX(hit.x, hit.y) * k, y: (PY(hit.y, hit.x) - Math.min(hit.bh * 0.9, 150) * PS(hit.y) * hit.size) * k }); }
      else if (signBox && px > signBox.x && px < signBox.x + signBox.w && py > signBox.y && py < signBox.y + signBox.h) opts.onTap(Object.assign({ type: 'next' }, nextLand(g)));
    } catch (err) { console.error(err); }
  }
  function key(e) { stir();
    if (films.busy()) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { films.skip(); e.preventDefault(); } return; }
    if (put && /^Arrow/.test(e.key)) {                                    // with the keyboard: the arrows walk the thing in the hand across the lawn
      const dx = e.key === 'ArrowLeft' ? -50 : e.key === 'ArrowRight' ? 50 : 0, dy = e.key === 'ArrowUp' ? -22 : e.key === 'ArrowDown' ? 22 : 0, was = put.bed;
      for (let n = 1; n < 12 && put.bed === was; n++) wish(put.tx + dx * n, put.ty + dy * n);
      look({ bed: put.bed }); if (!pickS) putDown(); e.preventDefault(); return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { tellHold(null); look({ x: (cam.to != null ? cam.to : cam.x) + (e.key === 'ArrowLeft' ? -150 : 150) }); tourWait = 7; e.preventDefault(); }
    else if (e.key === 'Enter' && pickS && pickS.sel != null) { endPick(pickS.sel); e.preventDefault(); }
  }
  function wheel(e) { stir(); tellHold(null); if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !films.busy()) { cam.to = null; cam.x = clamp(cam.x + e.deltaX * dpr / U, cam.lo - 40, cam.hi + 40); tourWait = 7; } }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('keydown', key); canvas.addEventListener('wheel', wheel, { passive: true });
  const menu = e => { if (ptr && ptr.touch) e.preventDefault(); };         // a long press on a phone opens no menu of the browser's own
  canvas.addEventListener('contextmenu', menu);
  if (!canvas.hasAttribute('tabindex')) canvas.tabIndex = 0;

  // ----- small living details (HANDOFF.md 10.2 P1.6) -----
  // The weather (weather.js decides it, this only asks): WX is what there is in this frame. It steps aside while a
  // film plays or the hours run (those have their own moods; what lies on the ground stays) and comes back
  // slowly. The big screen and a garden shown at an hour of its own have fair weather; while the hour is set
  // by hand only what belongs to the hour. No sound.
  let calmSky = !!opts.calm, real = null, wxForce = null, full = CALM, fullAt = -1e9, shown = 1;                // wxForce: for trying out (set({ event: { kind, k, f, season } }))
  const STAYS = { wet: 1, cover: 1, frost: 1, dew: 1, k: 1, spring: 1, summer: 1, autumn: 1, winter: 1 };
  const busyNow = () => { try { return films.busy() || !!lapse; } catch (err) { return true; } };
  // the clouds of the day: those truly over the class's place when they are known, else (null) the garden's own for the date
  const dayWx = () => (wxFix != null ? wxFix : !real || !real.is || whenFix || calmSky || wxForce || opts.readonly ? null : realDay(dayNumber(new Date(Date.now() + clockOff)), real.is));
  function weatherNow() {
    const t = performance.now();
    if (Math.abs(t - fullAt) > 150) {
      fullAt = t; const now = new Date(Date.now() + clockOff), h = st && !fx.shift ? st : skyState({ place, now });
      seasonNow(now); full = weatherAt({ now, sea: time4, view: lk.view, seed: lawn, rise: h.rise, set: h.set, fixed: hourFix != null, fair: !!opts.readonly || !!whenFix || calmSky, force: wxForce, real }); farNow();
    }
    const out = busyNow(); if (wxForce && !out) shown = 1;
    if (shown >= 1) { WX = full; return; }
    WX = Object.assign({}, full); for (const k in WX) if (typeof WX[k] === 'number' && !STAYS[k]) WX[k] *= smooth(shown);
  }
  function drawRipples(X, s, id) {
    X.setTransform(1, 0, 0, 1, 0, 0); X.strokeStyle = '#fff'; X.lineWidth = Math.max(1, 0.8 * dpr);
    const n = id === 'stream' ? 18 : 26;
    for (let i = 0; i < n; i++) {
      const u = (tm * (0.55 + 0.3 * hash(i * 5.3)) + hash(i * 2.9 + s)) % 1, seed = Math.floor(tm * (0.55 + 0.3 * hash(i * 5.3)) + hash(i * 2.9 + s));
      let x, y;
      if (id === 'stream') { const f = hash(i * 7.7 + seed * 1.3), k = f * (STREAM.length - 2), j = k | 0, p = STREAM[j], q = STREAM[j + 1]; x = s * LAND + lerp(p.x, q.x, k - j); y = lerp(p.y, q.y, k - j) + (hash(i + seed) - 0.5) * 6; }
      else { x = s * LAND + lerp(POOL[0], POOL[1], hash(i * 4.1 + seed * 0.37)); y = 329.5 + hash(i * 3.3 + seed) * 5; }
      const sc = PS(y), r = (1.5 + 7 * u) * sc;
      X.globalAlpha = 0.6 * (1 - u) * Math.min(1, 1.6 * V.w.rain) * (1 - 0.5 * st.night); X.beginPath(); X.ellipse(PX(x, y), PY(y, x), r, r * 0.28, 0, 0, TAU); X.stroke();
    }
    X.globalAlpha = 1;
  }

  // The moment for the painters that have light of their own (env.js): the palace, the metal of every dome. The weather is in st.w.
  let env = FAIR;
  function envNow() {
    const rain = Math.max(WX.rain, fx.rain || 0), [hue, wash] = washNow();
    return envOf(st, Object.assign({ t: tm, rest: restNow, wind: calm() ? 0 : gusting(450), rain, wet: Math.max(WX.wet, rain), flash: flash.a, wash: wash > 0.004 ? hue.map(v => v / wash) : [0, 0, 0], washA: wash }, envFix));
  }
  let envFix = null;                                                      // for trying out: values of env.js set by hand (_env)
  // The light of the hour over the land as one colour (its three parts already times its strength) and its strength.
  function washNow() {
    let wash = 0, hue = [0, 0, 0];
    const lay = (c, a) => { if (!(a > 0.004)) return; a = Math.min(1, a); hue = [hue[0] * (1 - a) + c[0] * a, hue[1] * (1 - a) + c[1] * a, hue[2] * (1 - a) + c[2] * a]; wash = 1 - (1 - wash) * (1 - a); };
    for (const [c, a] of st.tints) lay(c, a);
    lay([78, 82, 100], 0.36 * restNow); lay([255, 150, 70], 0.16 * (fx.warm || 0)); lay([206, 216, 246], 0.05 * flash.a);     // (the weather's own light is in st.tints; a far flash of lightning)
    return [hue, wash];
  }

  // What casts shade in the beams near us (light.js), as ovals on the canvas: crowns, trunks, the palace with its dome, the other buildings.
  function shaders() {
    const out = [];
    for (const it of order) {
      if (it.what === 'thing' && it.type === 'tree') {
        const s = PS(it.y) * it.size * (0.45 + 0.55 * clamp(it.gr ? it.gr.g : 1)), x = PX(it.x, it.y), y = PY(it.y, it.x); if (x < -it.bw * s || x > cw + it.bw * s) continue;
        out.push([x, y - it.bh * 0.66 * s, it.bw * 0.42 * s, it.bh * 0.33 * s, it.kind === 'palm' ? 0.75 : 0.95], [x, y - it.bh * 0.2 * s, Math.max(5 * s, cw / 60), it.bh * 0.3 * s, 0.9]);
      } else if (it.what === 'build' || (it.what === 'site' && it.s === 0 && rd && rd.stage > 0)) {
        const house = it.what === 'site', s = PS(it.y) * (house ? HOUSE_SCALE : 1), x = PX(it.x, it.y), y = PY(it.y, it.x), h = house ? tall(rd.stage) * s : 150 * s, w = house ? 150 * s : 70 * s;
        out.push([x, y - h * 0.2, w * (house ? 1.5 : 1), h * 0.34, 1], [x, y - h * 0.58, w * 0.4, h * 0.38, 1]);
      }
    }
    return out;
  }

  // ================================= one frame =================================
  // What hardly changes is not painted anew for every picture. While the view stands still, the sky, the land with its shadows, and the air in front are
  // kept as finished sheets and looked after now and then (REST: milliseconds); only what truly moves is drawn each time. (One whole picture is eighteen
  // screens of paint, one over the sheets about a third of that.)
  const REST = { sky: 125, land: 72 }, plates = { sky: null, land: null, base: null, hills: null, front: null, key: '', skyAt: 0, landAt: 0, n: 0 };
  // The land just painted in the layer becomes the kept land as it is, and the old kept land's canvas the layer, to be cleared and drawn on:
  // the same as copying it over, without the copy (a whole screen of pixels, and on a phone's graphics chip a wait).
  const KEEP_STATE = ['lineCap', 'lineJoin', 'lineWidth', 'miterLimit', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'font', 'textAlign', 'textBaseline'];
  const keepBase = () => {
    let cv = plates.base; plates.base = layer;
    if (!cv || cv === layer) cv = document.createElement('canvas');
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    const k = cv.getContext('2d'); for (const p of KEEP_STATE) if (k[p] !== L[p]) k[p] = L[p];
    layer = cv; L = k;
  };
  // Where the kept land is solid to the bottom of the picture (plates.solid = { key, y }): below y nothing that lies under the land is drawn
  // (sky, beams, far country, hills, clouds), as it would be covered anyway. Looked for once each time the view comes to rest, in a copy in
  // ordinary memory, a little after (never on the graphics chip's own canvas: a browser makes a canvas that is read from slow).
  let solidT = 0, clipped = false;
  let solidFor = '';
  const solidSoon = key => { if (solidT && solidFor === key) return; clearTimeout(solidT); solidFor = key; solidT = setTimeout(() => {
    solidT = 0; const b = plates.base; if (dead || !b || plates.whole !== key || plates.key !== key || missing || b.width !== cw || b.height !== ch) return;
    try {
      const w = cw, h = ch, p = document.createElement('canvas'); p.width = w; p.height = h; const k = p.getContext('2d', { willReadFrequently: true });
      k.drawImage(b, 0, 0); const d = k.getImageData(0, 0, w, h).data; p.width = p.height = 0;
      let y = h - 1; scan: for (; y >= 0; y--) for (let i = y * w * 4 + 3, e = i + w * 4; i < e; i += 4) if (d[i] < 255) break scan;
      const top = y + 1 + Math.ceil(2 * dpr); plates.solid = top < h * 0.95 ? { key, y: top, w, h } : null;      // (two dots to spare: the soft edge of what stands on the land)
    } catch (err) { plates.solid = null; }
  }, 400); };
  const saveTo = (name, from) => { const cv = plates[name] || (plates[name] = document.createElement('canvas')); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; } const k = cv.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalAlpha = 1; if (!from) return k; k.globalCompositeOperation = 'copy'; k.drawImage(from, 0, 0); k.globalCompositeOperation = 'source-over'; return k; };
  const noPlates = () => { for (const n of ['sky', 'land', 'base', 'hills', 'front']) if (plates[n]) { plates[n].width = plates[n].height = 1; plates[n] = null; } plates.key = plates.whole = plates.rough = plates.hazy = ''; };      // (they come again with the next picture)
  const lay1 = (c, name) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'copy'; c.drawImage(plates[name], 0, 0); c.globalCompositeOperation = 'source-over'; };
  // Under the opening screen nobody sees the garden: everything is asked for and made ready, but next to nothing is painted (an old phone
  // needs its strength for the pictures themselves).
  function render() {
    if (!covered) return picture();
    for (const c of [X, L]) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, 0, 2, 2); c.clip(); }
    try { picture(); } finally { X.restore(); L.restore(); }
  }
  // The light is one wash: the blue of night and of dusk, the warmth of a low sun, the grey of a heavy sky or of a garden at rest, a film's golden
  // hour, laid one over another as colours and made into a single one.
  const airyNow = () => WX.mist > 0.02 || WX.fog > 0.02 || WX.dust > 0.02 || WX.sand > 0.02 || WX.snow > 0.05 || PX(open * LAND - 320, 600) < cw + 20;      // (mist lies on the land, or over what is not open yet)
  function washLand(hue, wash, side, y = 0) {
    L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1; L.globalCompositeOperation = 'source-atop';
    const plain = wash > 0.004 ? css(hue.map(v => v / wash), wash) : null, sunny = st.warm > 0.02 && st.alt > -4 ? 0.16 * st.warm * (1 - st.night) * (1 - restNow) : 0;
    if (sunny > 0.004) {                                                 // the low sun's side of the land is warmer
      hue = hue.map((v, i) => v * (1 - sunny) + [255, 176, 96][i] * sunny); wash = 1 - (1 - wash) * (1 - sunny);
      const gr = L.createLinearGradient(0, 0, cw, 0);
      gr.addColorStop(side > 0 ? 1 : 0, css(hue.map(v => v / wash), wash)); gr.addColorStop(side > 0 ? 0.2 : 0.8, plain || css([255, 176, 96], 0)); L.fillStyle = gr; L.fillRect(0, y, cw, ch - y);
    } else if (plain) { L.fillStyle = plain; L.fillRect(0, y, cw, ch - y); }
    L.globalCompositeOperation = 'source-over';
  }
  function picture() {
    if (!cw || dead) return;
    if (clipped) { X.restore(); clipped = false; }      // (a picture that stopped half way must not leave its cut behind)
    frames++; missing = 0; madeThisFrame = 0; madeMs = 0; whitesMade = 0; nLights = 0; signBox = null; festCap.n = 0;
    if (seenArt !== artSeen) { seenArt = artSeen; for (const [k, v] of sprites) if (v.mine) { sprites.delete(k); spritePixels -= v.px; } }       // (a drawing has arrived: what was painted here with a stand-in is painted again)
    const f = fx.cam;
    camX = f ? f.x : cam.x + depthUnits(); FY = f ? f.y : FOCUS;         // (fun: depthUnits, E4)
    const home = oy + FY * U - lift * dpr;
    Z = f ? Math.max(1, f.z) : 1; AY = f ? lerp(home, f.at * ch, f.m) : home;
    restNow = fx.rest != null ? fx.rest : hold.rest != null ? hold.rest : rest;
    try { weatherNow(); } catch (err) { WX = CALM; oops(err); }
    st = skyState({ place, now: new Date(Date.now() + clockOff), hour: hourNow(), shift: fx.shift, weather: dayWx(), air: WX, night: nightShown(), sky: lk.night });
    const side = st.sun.x - 0.5, still = calm(), bolt = still || WX.thunder < 0.05 ? null : lightning(tm);
    dir = st.wx.wind > 0 ? -1 : 1; white = Math.max(WX.cover, 0.5 * WX.frost); flash.a = bolt ? bolt.a * WX.thunder : 0; flash.x = bolt ? bolt.x : 0;
    V = { w: fx.rain > WX.rain ? Object.assign({}, WX, { rain: fx.rain }) : WX, st, cw, ch, U, cx, t: still ? 12 : tm, camX, PX, PY, PS, gust: gusting, dir, lean: leanNow, q: plenty, run: ran, X, calm: still };
    env = envNow();
    const seen = sky.seen(), cloudy = (1 - seen) * st.day * smooth((st.alt - 2) / 8) * (1 - st.cast) * (1 - restNow); st.light.a *= st.light.moon ? 1 : 0.42 + 0.58 * seen;      // a cloud before the sun: softer shadows, and a little less light on the land
    lay(covered ? 99 : ground.ready() && frames > 90 ? 1 : 4);
    if (white > 0.03) snowed = true; else if (snowed && frames % 60 === 0) { snowed = false; for (const v of sprites.values()) bare(v); for (const v of sheets.values()) bare(v); }      // the snow has gone: its pictures too
    ground.work(covered ? 40 : ground.ready() ? 4 : 14);                                // a little more of the painting of the lands that are coming into view
    if (covered) air.work(20); else if (ground.ready() && !(ground.busy() && frames & 1)) air.work(4);   // and of the country beyond the walls, once the first lawn is there

    // the sky, the far hills against it, and the sun's wide light over both (the sky ends at the level
    // of the sea's horizon, SKY_UP above the far end of the lawn: the sun sets there, not at our feet)
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    const zs = 1 + (Z - 1) * 0.12, hy0 = oy + (HORIZON - SKY_UP) * U, hy = PY(HORIZON) - SKY_UP * U * (1 + (Z - 1) * 0.26), box = { w: cw, h: ch, hy: hy0, s: U, drift: cam.x * U, below: (SKY_UP + 8) * U, run: -ran * 0.09, horizon: (PY(HORIZON) - hy + hy0 * zs) / zs, top: (hy - hy0 * zs) / zs, at: camX * PS(BACK) / zs, things: shaders }, more = { hurry: covered, rest: restNow, cloud: fx.cloud || 0, calm: still, rare: fx.sky, flash: flash.a, flashX: flash.x };
    const nowP = performance.now(), rests = !f && !lapse && !covered && !meteor && !put && !films.busy() && flash.a < 0.01 && tm - sunFlare > 3 && running && !atOnce, key = rests ? [cw, ch, camX.toFixed(2), AY.toFixed(1), Z].join() : '', same = key !== '' && key === plates.key;
    const wet = WX.rain > 0.01 || WX.snow > 0.01 || WX.storm > 0.01 || WX.sand > 0.01 || WX.dust > 0.01 || WX.fog > 0.01 || WX.mist > 0.01 || (fx.rain || 0) > 0.01, breath = plates.fr === frames - 1, newSky = !same || !plates.sky || (nowP - plates.skyAt >= REST.sky && !breath), newLand = !same || !(wet ? plates.land && plates.rough === key : plates.base && plates.whole === key) || (nowP - plates.landAt >= REST.land && !breath && !(newSky && nowP - plates.landAt < 2 * REST.land));      // (never both in one picture, unless they must; and never in two pictures running: a phone slower than the plates' pace would else paint one in every picture, and keeping them would save it nothing)
    if (newSky || newLand) plates.fr = frames;
    plates.key = key; let [hue, wash] = washNow(); if (cloudy > 0.02) { const a = 0.13 * cloudy; hue = hue.map((v, i) => v * (1 - a) + [84, 98, 126][i] * a); wash = 1 - (1 - wash) * (1 - a); }
    // While the view stands still three pictures are kept: the sky with its thin high clouds, the far hills, and the land in the light of the hour. The heaped
    // clouds go between the first two, laid anew in every picture, so that they glide.
    const sol = plates.solid, cut = key && !wet && sol && sol.key === key && sol.w === cw && sol.h === ch ? sol.y : ch;      // (below cut the kept land covers everything: nothing under it is drawn)
    if (cut < ch) { X.save(); X.beginPath(); X.rect(0, 0, cw, cut); X.clip(); clipped = true; }
    if (!newSky) lay1(X, 'sky'); else {
    X.fillStyle = css(st.hor); X.fillRect(0, hy - 2, cw, ch - hy + 2);
    if (hy - hy0 * zs > 0.5) { X.fillStyle = css(st.top); X.fillRect(0, 0, cw, hy - hy0 * zs + 1); }     // above the sky, when a film has moved the picture down
    X.setTransform(zs, 0, 0, zs, cx * (1 - zs), hy - hy0 * zs);
    const sun = sky.draw(X, st, box, tm, key ? Object.assign({ under: true }, more) : more);
    try {                                                                 // fun (E2): the sun's flare, and where the sun and the moon are for a tap
      drawSunFlare(sun);
      const sy0 = hy - hy0 * zs, at = (x, y) => ({ x: zs * x + cx * (1 - zs), y: zs * y + sy0 });
      skyPos = sun ? { sun: st.sun.up > 0.03 && st.night < 0.7 ? at(sun.sx, sun.sy) : null, moon: st.moon.show > 0.3 && st.moon.lit > 0.015 && st.moon.up > 0.03 && st.night > 0.15 ? at(sun.mx, sun.my) : null } : null;
    } catch (err) { skyPos = null; }
    drawMeteor();
    if (key) { saveTo('sky', canvas); plates.skyAt = nowP; } }
    const skyT = () => { X.setTransform(zs, 0, 0, zs, cx * (1 - zs), hy - hy0 * zs); }, foot = Math.min(ch, Math.ceil(PY(HORIZON) + 40 * U)); skyT(); sky.streak(X, tm); if (key) sky.over(X, st, box, tm, newSky ? more : Object.assign({ quiet: true }, more));
    const over = plates.over = box.overHill = smooth(((hy0 - (hy0 - st.sun.up * hy0 * 0.9)) / U - 96) / 70);      // a sun that still stands behind the hills sends no beams before them
    if (over < 0.99) { try { sky.beams(X, box, 1 - over); } catch (err) { X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; oops(err); } }
    if (!key) drawHills(); else { if (newSky || !plates.hills) { const k = saveTo('hills'); k.clearRect(0, 0, cw, ch); drawHills(k); } X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(plates.hills, 0, 0, cw, foot, 0, 0, cw, foot); }
    // a rainbow stands before the hills, in the rain between them and us; the beams that the clouds cut out of the sunlight fall there too (light.js)
    skyT(); try { sky.bow(X, st, box, tm, more); if (over > 0.01) sky.beams(X, box, over); } catch (err) { X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; oops(err); }
    skyT(); sky.bloom(X, st, box, tm, more); skyT();
    try { falls.behind(X, V, PY(HORIZON) + 3 * U); } catch (err) { X.globalAlpha = 1; oops(err); }
    X.setTransform(zs, 0, 0, zs, cx * (1 - zs), hy - hy0 * zs);

    // the land, in daylight colours, then the light of the hour over it
    if (clipped) { X.restore(); clipped = false; }
    const alone = key && !wet, clean = y => { L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.clearRect(0, y, cw, ch - y); };
    const n0 = nLights;      // the lights given while the land is painted are kept with it (plates.glows) and given again with the kept land, or they would be there one picture in three and blink
    if (newLand) { clean(0); drawBackdrops(); drawGround(); drawHaze(); falls.between(L, V, 0); drawBeds(); drawTufts(); drawShadows(); plates.landAt = nowP; plates.glows = lights.slice(n0, nLights).map(o => Object.assign({}, o)); plates.rough = plates.whole = ''; if (alone) { washLand(hue, wash, side); keepBase(); plates.whole = key; clean(0); const s = plates.solid; if (!s || s.key !== key || s.w !== cw || s.h !== ch) solidSoon(key); } else if (key) { saveTo('land', layer); plates.rough = key; } }
    else { nCast = 0; if (alone) clean(topWas); else lay1(L, 'land'); for (const o of plates.glows || []) light(o.x, o.y, o.r, o.col, o.a, o.flat); }
    if (alone) { X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(plates.base, 0, 0); }
    topY = alone && !parts.length && !airyNow() ? ch : 0;
    try { drawWild(); } catch (err) { wild.length = 0; }                 // fun (E3): wildflowers from a tap on the lawn
    drawThings(); drawPartsOnLand(); drawPour(); drawFringe(); drawMist();
    topY = Math.max(0, Math.min(ch - 1, Math.floor(Math.min(topY, PY(613) - 90 * U)))); topWas = alone ? topY : 0; washLand(hue, wash, side, topY);
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.drawImage(layer, 0, topY, cw, ch - topY, 0, topY, cw, ch - topY);

    // light in the air before us: beams in the mist or the dust, between the shade of the trees, and the sun's glow spilling round what stands before it
    X.setTransform(zs, 0, 0, zs, cx * (1 - zs), hy - hy0 * zs);
    const hazy = sky.nearly() > 0.02 || fx.haze || st.mist > 0.02, inAir = c => { if (hazy) { c.setTransform(zs, 0, 0, zs, cx * (1 - zs), hy - hy0 * zs); sky.near(c, box, plates.over); drawDawnMist(c); } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; };      // (mist and beams between the trees; the picture's last touch, darker corners, is the page layer over it: darken)
    darken(0.16 + 0.5 * (fx.vign || 0));
    if (hazy && same) { if (newLand || !plates.front || plates.hazy !== key) { plates.hazy = key; if (!plates.front) plates.front = document.createElement('canvas'); if (plates.front.width !== cw || plates.front.height !== ch) { plates.front.width = cw; plates.front.height = ch; } const k = plates.front.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.clearRect(0, 0, cw, ch); inAir(k); } X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(plates.front, 0, 0); }
    else { inAir(X); plates.hazy = ''; }
    X.setTransform(zs, 0, 0, zs, cx * (1 - zs), hy - hy0 * zs); sky.bloom(X, st, box, tm, { rest: restNow, wrap: 0.2 * (0.3 + 0.7 * plates.over) });
    drawLights();
    try { falls.front(X, V, landsNow()); } catch (err) { X.setTransform(1, 0, 0, 1, 0, 0); oops(err); }       // what falls and blows before our eyes
    X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; drawSign(); drawRings();

    // the frame of a film
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    early = true; try { ahead(); } catch (err) { oops(err); } early = false;
    if (fx.veil > 0.004) { X.fillStyle = css([5, 8, 25], 0.5 * fx.veil); X.fillRect(0, 0, cw, ch); }
    if (fx.bars > 0.004) { X.fillStyle = '#05081a'; const bh = ch * 0.085 * fx.bars; X.fillRect(0, 0, cw, bh); X.fillRect(0, ch - bh, cw, bh); }
  }

  // ----- time -----
  let timer = 0, last = 0, lastRaf = 0, inView = true;
  // The quiet governor. When frames have come too slowly for a second and a half it goes one step down: first fewer
  // drops, flakes and leaves (they thin out softly), then a little less sharpness, a step at a time. After half
  // a minute of easy frames it tries one step up, and if that was too much it never tries again. A phone that
  // shows thirty pictures a second to save its battery, and does its work easily, is left alone. It does not
  // judge while the garden is still being painted, just after the start, or while a finger is down.
  const STEPS = [[1, 1], [0.6, 1], [0.35, 1], [0.35, 0.85], [0.2, 0.72], [0.2, 0.6]];      // [how much falls, sharpness]
  const beat = { gap: 16.7, gaps: [], each: 1, n: 0, high: 0 };            // the screen's own pace: gap = ms between its pictures, each = we draw every one or every second one
  const gov = { step: opts.tour ? 0 : remembered.get('fine'), top: 0, wait: 4, n: 0, sum: 0, work: 0, easy: 0, tried: false, avg: 0, cost: 0 };
  // How often the picture is drawn. A garden nobody touches only sways a little: thirty pictures a second look the same there and need half
  // the battery, twenty after a minute, fewer still behind an open sheet. A finger, a film, a moving view: at once the full pace.
  let stirred = 0, dozing = false, pace = 0, flow = 1;
  const stir = (more = 0) => { stirred = Math.max(stirred, performance.now() + more); turns.kick(); }, restful = () => ({ calm: calm(), dozing, tour: !!opts.tour });
  function paceNow(now) { const p = paceOf(now); tiltOn(p !== ASLEEP && !dead); return p; }
  function paceOf(now) {
    if (covered) return 70; if ((document.hidden || !inView) && !films.busy()) return ASLEEP;      // (nobody sees it: no picture is even asked for; coming back into sight wakes it, io and rest.js)
    if (films.busy() || lapse || pour || pickS || ptr || cam.to != null || Math.abs(cam.v) > 1 || cam.x < cam.lo - 1 || cam.x > cam.hi + 1 || Math.abs(liftTo - lift) > 0.5) return 0; if (opts.tour) return 0;
    const p = restPace(now - stirred, restful()); return missing && p !== ASLEEP ? Math.min(Math.max(p, 33.3), 60) : p;      // (while pictures are still being painted the phone's strength goes there; a garden left alone still falls asleep)
  }
  function govern(gap, work) {
    const aim = STEPS[gov.step]; plenty += clamp(aim[0] - plenty, -gap * 0.5, gap * 0.5);
    if (gov.off || covered || gap > 0.3 || ptr || sky.busy() || air.busy() || ground.busy()) { gov.n = gov.sum = gov.work = 0; return; }
    if (gov.pace !== pace) { gov.pace = pace; gov.n = gov.sum = gov.work = 0; return; }
    if (gov.wait > 0) { gov.wait -= gap; return; }
    gov.n++; gov.sum += gap; gov.work += work; if (gov.sum < 1.5 || gov.n < 12) return;
    const avg = gov.avg = gov.sum / gov.n * 1000, cost = gov.cost = gov.work / gov.n; gov.n = gov.sum = gov.work = 0;
    const aimed = Math.max(Math.min(beat.gap, 16.7) * beat.each, pace), thrifty = avg > 30 && avg < 36 && cost < 9;
    if (beat.each === 1 && beat.gap < 12 && avg > aimed * 1.2) { beat.high = -1; beat.each = 2; gov.wait = 1.2; return; }      // ninety a second was too much: every second one, evenly
    if (beat.each === 2 && beat.gap > 10 && beat.high === 0 && cost < 5 && gov.step === 0) { beat.high = 1; beat.each = 1; gov.wait = 1.2; return; }
    if (avg > 23 && pace > 1 && pace < 20) { strength.tired(); gov.wait = 1.2; return; }      // (sixty are too many for this phone: thirty, and evenly)
    if (avg > Math.max(22, aimed * 1.18) && !thrifty) {
      gov.easy = 0; if (gov.tried) { gov.top = gov.step + 1; gov.tried = false; }
      if (gov.step < STEPS.length - 1 && !(films.busy() && STEPS[gov.step + 1][1] !== aim[1])) { gov.step++; gov.wait = 1.2; }
    } else if (gov.step > gov.top && avg < Math.max(20.5, aimed * 1.1) && cost < 8) {
      gov.easy += 1.5; if (gov.easy > 30 && !films.busy()) { gov.easy = 0; gov.step--; gov.tried = true; gov.wait = 1.2; }
    } else gov.easy = 0;
    if (gov.step !== gov.kept && !opts.tour) { gov.kept = gov.step; remembered.set('fine', gov.step); }
    if (STEPS[gov.step][1] !== fine) { fine = STEPS[gov.step][1]; resize(); render(); }           // (drawn again at once: a canvas of a new size is empty)
  }
  function tick(dt, blind) {
    const out = busyNow(); shown = clamp(shown + (out ? -dt / 0.9 : dt / 7));
    if (!films.busy() && !lapse && !pour) dt *= flow += clamp(wind(performance.now() - stirred, restful()) - flow, -dt * 0.4, dt * 3);      // (the wind dies down before the garden rests)
    tm += dt; rest += clamp(restTo - rest, -dt / 2.6, dt / 2.6);
    moveCamera(dt); putTick(dt); holdTick(); films.update(dt); answers(dt); pourTick(dt); world(dt); try { orns.step(dt); if (toys.step(dt)) order.sort(byDepth); } catch (err) { oops(err); }
    try { if (lapse) lapseTick(dt); depthTick(dt); } catch (err) { endLapse(); }   // fun (E1, E4)
    if (!blind) render();
  }
  function pump(now) {
    if (!running || dead) return;
    const dt = (now - last) / 1000; if (dt < (covered ? 0.07 : 0.006)) return;
    const away = document.hidden || !inView;
    if (away && !films.busy()) { last = now; return; }
    last = now; const t0 = performance.now(); tick(Math.min(away ? 1.5 : 0.1, dt), away);
    if (!away) govern(dt, performance.now() - t0);                       // (after the frame: a change shows in the next one)
  }
  // Time goes by the screen's own beat (t, when this picture is due), not by when our turn came: else what moves steadily would
  // seem to stutter. A screen of 120 pictures a second gets every second one; one of 90 too, unless the phone does its work easily.
  const onRaf = (at, slow) => {
    lastRaf = performance.now();
    const gap = slow ? 0 : at - beat.at; beat.at = at;
    if (gap > 3 && gap < 60) { beat.gaps.push(gap); if (beat.gaps.length > 40) { const s = beat.gaps.sort((a, b) => a - b); beat.gap = s[10]; beat.gaps = []; if (beat.gap >= 12) beat.each = 1; else if (beat.gap < 10 || beat.high <= 0) beat.each = 2; } }
    beat.n++; if (!slow && at - last < Math.max(beat.each === 2 ? beat.gap * 1.5 : 0, (pace || 5) - Math.min(beat.gap, 16.7) * 0.5)) return;
    pump(at);
  };
  // (a film goes on even where the screen's beat has stopped: then a clock takes over)
  const onTimer = () => { const now = performance.now(); if (now - lastRaf > 140) pump(now); };
  const turns = createTurns({ draw: onRaf, pace: () => { pace = paceNow(performance.now()); const film = films.busy(); if (film && !timer) timer = setInterval(onTimer, 100); else if (!film && timer) { clearInterval(timer); timer = 0; } return pace; }, wake: () => stir() });
  function start() { if (running || dead) return; running = true; last = performance.now(); stir(4000); turns.start(); }
  function stop() { running = false; turns.stop(); clearInterval(timer); timer = 0; tiltOn(false); }
  const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; if (inView) turns.kick(); }) : null; if (io) io.observe(canvas);
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null; if (ro) ro.observe(host);
  const onWin = () => resize(); window.addEventListener('resize', onWin);

  // ----- what the page may ask -----
  function apply(o) {
    if (!o || dead) return;
    stir(400);
    if ('sky' in o) place = o.sky && isFinite(+o.sky.lat) && isFinite(+o.sky.lon) ? { lat: +o.sky.lat, lon: +o.sky.lon } : null;
    if ('now' in o) clockOff = o.now instanceof Date && !isNaN(o.now) ? o.now.getTime() - Date.now() : 0;
    if ('hour' in o) hourFix = o.hour == null || !isFinite(+o.hour) ? null : +o.hour;
    if ('calm' in o && !!o.calm !== calmSky) { calmSky = !!o.calm; fullAt = -1e9; }
    if ('real' in o && o.real !== real) { real = o.real || null; fullAt = -1e9; }
    if ('event' in o) { wxForce = o.event && typeof o.event === 'object' ? o.event : null; fullAt = -1e9; }  // for trying out: { kind, k, f, season } of weather.js at once
    if ('when' in o) whenFix = o.when === 'rise' || o.when === 'set' || o.when === 'night' ? o.when : null;   // how a shown garden is seen: at sunrise, at sunset or at night (else the real hour)
    if ('sparkle' in o) sparkles = o.sparkle !== false;
    if ('night' in o) nightFix = NIGHTS[o.night] ? o.night : null;
    if ('weather' in o) wxFix = o.weather && typeof o.weather === 'object' ? o.weather : o.weather == null || o.weather === '' || !isFinite(+o.weather) ? null : +o.weather;   // for trying out: another day's weather (its number), or parts of one by hand
    if ('lines' in o) lines = (Array.isArray(o.lines) ? o.lines : []).filter(s => typeof s === 'string' && s.trim()).map(s => s.trim());
    if ('rest' in o) { restTo = clamp(+o.rest || 0); if (!hasGarden) rest = restTo; }
    if ('lawn' in o) { const n = isFinite(+o.lawn) ? Math.abs(Math.round(+o.lawn)) % 10000 : 0; if (n !== lawn) { lawn = n; tufts.clear(); } }
    if ('look' in o) { const l = lookOf(o.look), k = LOOK_KEYS.filter(p => p !== 'night').map(p => l[p]).join('.'); lk.night = l.night; if (k !== lkKey) { if (l.view !== lk.view) { backs.clear(); for (const v of softs.values()) if (v) letGo(v); softs.clear(); } lk = l; lkKey = k; fullAt = -1e9; farNow(); const p = LOOKS.lamp.pick.find(q => q.id === l.lamp); lkGlow = l.lamp === LOOKS.lamp.pick[0].id || !p ? [255, 200, 120] : mix(hexRgb(p.hex), [255, 236, 200], 0.25); } }
    if ('seed' in o) seedling = o.seed && isFinite(+o.seed.left) ? { n: +o.seed.n || 0, left: +o.seed.left, of: Math.max(1, +o.seed.of || 1) } : null;
    if ('feast' in o) { const f = cleanFeast(o.feast); if (JSON.stringify(f) !== JSON.stringify(feast)) { feast = f; if (hasGarden) rebuild(); } }
    if ('season' in o) { const s2 = o.season === 'ramadan' || o.season === 'eid' ? o.season : ''; if (s2 !== season) { season = s2; if (hasGarden) rebuild(); } }
    if ('g' in o) {
      g = o.g && typeof o.g === 'object' ? o.g : {};
      const s2 = JSON.stringify([g.trees, g.bed, g.born, g.days, g.house, g.lanterns, g.fountains, g.flowers, g.roses, hold.land, g.name, g.parts, g.plan, g.water, seedling]);
      if (s2 !== sig || !hasGarden) { sig = s2; rebuild(); }
      if (!hasGarden) {
        hasGarden = true; if (!cw) resize(); look('home', true);
        // on the big screen the tour begins at the student's favourite, and stays there a few seconds first
        const fav = opts.tour && typeof g.fav === 'string' ? all.find(it => it.key === g.fav) : null;
        if (fav) { look({ x: fav.x }, true); tourWait = 6; }
      }
      if (pickS && put) wish(put.tx, put.ty);                             // (something else may have come to stand there meanwhile)
    }
  }
  function set(o) { apply(o); if (!running || document.hidden) render(); }

  const stage = {
    fx, hold, apply, spawn, rebuild, look, calm,
    get g() { return g; }, get open() { return open; }, get rest() { return rest; }, get restTo() { return restTo; }, grand(on) { cap.classList.toggle('gd-grand', !!on); }, get things() { return all; }, get patches() { return patches; }, get lines() { return lines; }, get time() { return tm; },
    cam: () => cam.x, setCam: x => { cam.x = clamp(x, cam.lo, cam.hi); cam.to = null; cam.v = 0; },
    view: () => ({ cw, ch, U, dpr, oy, lo: cam.lo, hi: cam.hi, wide: cw / U, tall: ch / U }),
    limits, kAt, opts, get road() { return rd; }, pot: j => order.find(it => it.what === 'pot' && it.j === j), orn: id => orns.list().find(it => it.id === id), ornSize: id => ORN[id],
    realSky: () => skyState({ place, now: new Date(Date.now() + clockOff), hour: hourNow(), weather: dayWx(), air: WX, night: nightShown(), sky: lk.night }),   // the hour as it really is, without a film's light
    caption(title, line, more, seal) {
      cap.children[0].textContent = title || ''; cap.children[1].textContent = line || ''; cap.children[2].textContent = more || '';
      const box = cap.children[3]; box.textContent = ''; if (seal) box.appendChild(seal);
    },
    // how far down the picture the words begin (0 top .. 1 bottom), so that a film can keep its subject above them
    capTop() { const h = host.clientHeight || 1, first = cap.children[0].textContent ? cap.children[0] : cap.children[1]; return cap.classList.contains('gd-grand') ? 0.9 : clamp((cap.offsetTop + first.offsetTop) / h, 0.3, 0.9); },
    words(a, b, c) { cap.style.opacity = a > 0.003 || b > 0.003 ? 1 : 0; cap.children[0].style.opacity = a; cap.children[1].style.opacity = b; cap.children[2].style.opacity = c == null ? b : c; cap.children[3].style.opacity = c == null ? b : c; cap.classList.toggle('gd-on', a > 0.003 || b > 0.003); },
    filming(on) { host.classList.toggle('gd-film', !!on); skipEl.hidden = !on; if (on) { tellHold(null); if (put && !pickS) take(null); arr.held = null; } showHint(); },
  };
  const films = createFilms(stage);

  resize(); start();
  return {
    set, pick, arrange, look, frame, day, water, waterAny, unwater() { if (pour && !pour.it) endPour(null); },
    unpick() { if (pickS) endPick(null); },     // the page's "Not now": the pick resolves with null
    play(events, o) { return dead ? Promise.resolve() : films.play(events, o || {}); },
    sound() {},                                  // the garden makes no sound (kept so that older pages calling it still work)
    resize, start, stop,
    // a picture of the garden to keep: the darker corners that lie over the canvas are painted into it (view-portal.js takePicture, album.js)
    corners(c, w, h) { air.finish(c, w, h, fx.vign || 0); },
    destroy() {
      if (dead) return; if (pickS) endPick(pickS.sel); endPour(null); endLapse(); films.stop(); stop(); dead = true; corners.remove(); clearTimeout(solidT);
      try { canvas.removeEventListener('pointermove', depthMouse); tiltOn(false); } catch (err) { /* fine */ }
      if (io) io.disconnect(); if (ro) ro.disconnect(); window.removeEventListener('resize', onWin);
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('keydown', key); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('contextmenu', menu);
      for (const e of [cap, bar, hint, skipEl]) e.remove(); host.classList.remove('gd-host', 'gd-film'); canvas.classList.remove('gd-canvas'); afresh(); likes.clear(); for (const o of sheets.values()) letGo(o); sheets.clear(); spare.clear(); dressed.clear(); ground.clear(); air.clear(); palace.clear(); for (const p of solids.values()) p.clear(); solids.clear(); noPlates();
    },
    // for the test page: move time on by hand, and see how the picture is doing
    _tick(dt) { tick(dt == null ? 1 / 30 : dt); },
    _light: () => sky.light(), _fans: () => sky.fans(), _cloud: k => sky.cloud(k),
  _settle() { lay(1e9); sky.settle(); air.settle(); ground.settle(); atOnce = true; try { render(); } finally { atOnce = false; } palace.settle(); for (const p of solids.values()) p.settle(); },
    // the app goes to the background: what is not in view gives its memory back
    _trim() {
      if (films.busy()) return;
      for (const [k, v] of sprites) if (v.used < frames - 2) { sprites.delete(k); drop(v); }
      for (const [k, o] of sheets) if (o.used < frames - 2) { sheets.delete(k); letGo(o); }
      ground.trim(); noPlates();
    },
    // is what is in view all there? (the page takes its loading screen away then)
    painted: () => !!cw && hasGarden && frames > (covered ? 1 : 3) && !missing && air.ready(),
    // ... and everything else too, down to the clouds and the moon? (the opening screen waits for this)
    complete: () => !!cw && hasGarden && frames > 1 && !missing && air.ready() && !laying.length && !sky.busy(),
    cover(on) { on = !!on; if (on === covered) return; covered = on; if (!on) { ground.shown(); air.shown(); sky.shown(); stir(); if (cw && hasGarden) render(); } last = 0; },
    // the colours at the very top and the very foot of the picture: the strips round the page take them (stone.js edges)
    edges: () => { if (!st || !hasGarden) return null; const [h, w] = washNow(), l = mix([92, 132, 66], [226, 232, 240], clamp(white)), hex = c => '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); return [hex(st.top), hex(l.map((v, i) => (v * (1 - w) + h[i]) * 0.82))]; },
    dark: () => (st && hasGarden ? st.night : null),                       // 0 by day .. 1 at night (the page's buttons change with it)
    _order: () => order.map(it => ({ what: it.what, kind: it.kind || it.type || '', key: it.key || '', j: it.j, x: PX(it.x, it.y) / dpr, y: PY(it.y, it.x) / dpr, k: PS(it.y) / dpr })),
    _tap: (x, y) => answer(x * dpr, y * dpr),
    _toys: () => toys.list().map(it => ({ kind: it.kind, id: it.id || '', s: it.s, x: Math.round(it.x), y: Math.round(it.y), px: PX(it.x, it.y) / dpr, py: PY(it.y, it.x) / dpr, k: PS(it.y) / dpr, on: it.st.on, h: it.st.h })),      // (for tests)
    _still: () => !films.busy() && !ptr && Math.abs(cam.v) < 1 && cam.to == null && !asked(),      // nothing is moving or being painted
    _env(o) { envFix = o || null; },                                      // _env({ rain: 1, cover: 0.8 }): values of env.js by hand; _env() gives them back
    // where (CSS pixels in the canvas) a thing of a type ('tree', 'fountain', 'lantern', 'rose', 'house'; 'fruit' a tree in fruit; or a key 't3') stands in view, to tap it in a test;
    // and what is answering a tap now
    _spot(type) {
      const k = canvas.clientWidth / (cw || 1);
      if (type === 'house') { const p = siteXY(0); return { x: PX(p.x, p.y) * k, y: (PY(p.y, p.x) - 70 * PS(p.y) * HOUSE_SCALE) * k, key: 'house' }; }
      const own = order.find(it => (it.what === 'build' && 'b' + it.i === type) || (it.what === 'pot' && 'pot' + it.j === type));   // 'b0' a chosen building, 'pot3' a pot
      if (own) return { x: PX(own.x, own.y) * k, y: (PY(own.y, own.x) - (own.what === 'pot' ? 16 : 150) * PS(own.y)) * k, key: type, worldX: own.x };
      let best = null;
      for (const it of order) if (it.what === 'thing' && (it.type === type || it.key === type || (type === 'fruit' && it.gr.fruit > 0.4)) && !hold.hide.has(it.key)) { const sx = PX(it.x, it.y), d = Math.abs(sx - cw / 2); if (sx > cw * 0.08 && sx < cw * 0.92 && (!best || d < best.d)) best = { d, x: sx * k, y: (PY(it.y, it.x) - it.bh * (it.type === 'lantern' ? 0.8 : 0.5) * PS(it.y) * it.size) * k, key: it.key }; }
      return best;
    },
    _weather: () => Object.assign({ shown, dir, flash: flash.a, front: front(camX) }, WX),       // the weather of this frame (front: the gust in the middle of the picture)
    doze(on) { if (dozing === !!on) return; dozing = !!on; stir(); }, _pace: () => pace,
    _gov: o => { if (o) Object.assign(gov, o); return Object.assign({ fine, plenty, dpr, gap: beat.gap, each: beat.each }, gov); },   // the governor (below `tick`), and to set it in a test
    _fun: () => ({ rain: +WX.rain.toFixed(3), when: whenFix, whenHour: hourNow(), fav: g.fav || '', sign: order.some(it => it.what === 'sign'), lapse: lapse ? +lapse.t.toFixed(2) : null, hour: hourFix, opacity: canvas.style.opacity, wild: wild.length, lawn: lawnWhy, flare: tm - sunFlare < 2.2, dpr, sky: skyPos && { sun: skyPos.sun && [skyPos.sun.x / dpr, skyPos.sun.y / dpr], moon: skyPos.moon && [skyPos.moon.x / dpr, skyPos.moon.y / dpr] }, depth: +depth.x.toFixed(3) }),
    // the thing in the student's hand: its place, where its foot is and may be seen (CSS pixels), and who has hold of it
    _hand: () => { const k = canvas.clientWidth / (cw || 1); return { on: arr.on, held: arr.held, pick: !!pickS, bed: put ? put.bed : null, x: put ? PX(put.x, put.y) * k : null, y: put ? PY(put.y, put.x) * k : null, wx: put ? put.x : null, wy: put ? put.y : null, drag: !!(ptr && ptr.put && ptr.drag), cam: cam.x, back: !bar.hidden && !pickS, card: held }; },
    _at: bed => { const k = canvas.clientWidth / (cw || 1), p = bedXY(bed); return { x: PX(p.x, p.y) * k, y: PY(p.y, p.x) * k }; },
    _orns: () => orns.list().map(o => [o.id, o.key, o.bed, Math.round(PX(o.x, o.y) / dpr), Math.round(PY(o.y, o.x) / dpr), !!o.fixed, Math.round(o.x)]),
    _drawn: () => order.filter(it => it.what === 'thing').map(it => [it.key, it.bed, Math.round(it.x), +it.y.toFixed(1)]),
    _framed: () => ({ on: !!framed, type: framed ? framed.type : '', found: framed ? !!framed.found : false, lift, liftTo, cam: cam.x }),
    _answers: () => ({ now: [...ans.keys()], bits: parts.filter(p => p.tap).length, fruit: parts.filter(p => p.type === 'fruit').length, door: doorOf(), meteor: !!meteor }),          // finish at once what is otherwise painted a little at a time (clouds, hills, lawns)
    _stats: () => ({ frames, sprites: sprites.size, pixels: spritePixels, parts: parts.length, lights: nLights, art: Object.keys(art).filter(k => art[k]), size: [cw, ch], U, things: all.length, open, cam: cam.x, lo: cam.lo, hi: cam.hi, soft: [...softs.values()].filter(Boolean).length, missing, air: air.ready(), lawns: ground.ready(), painting: sky.busy() || air.busy() || ground.busy(), weather: st ? st.wx : null }),
  };
}
