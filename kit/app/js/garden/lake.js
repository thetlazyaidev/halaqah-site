// The class garden: one wide landscape that the whole class grows together, a bay between the sea and a snowy volcano.
//   const lake = createLake(canvas, { onTap, tour, still }); lake.set({ n, day, sky, hour, when, real, season }); lake.start(); lake.destroy();
// n = how many good deeds the class has ticked so far (commons/n); what is open goes by that number (commons.js LAKE).
// day = { n, c0 .. c5 }: today's lanterns on the water, one for every good deed ticked today (gold) and those students lit in a colour
// of their own (commons/day/DATE). Nobody's name is known here.
//
// The landscape is a painting, made beforehand with the garden's own brushes (app/lab/class-brush.html, class-pack.html; GARDEN-HANDOFF.md
// "The class garden"). It lies in app/img/class in three parts: the land, the water under it, and a corner of the near bank; for each season
// the first day, and for every thing that opens a small sheet of the squares it changes (lake-map.js says where they go). So everything that
// opens is painted INTO the landscape, with its own light, shade and reflection. Here is added what lives: the sky of the hour and its mirror in
// the lake, the waves (lake-water.js), the waterfall, smoke and steam, the lanterns, boats, balloons, and the lights of the evening.
// Coordinates are units: the painting is 1600 wide and 900 high.
import { TAU, clamp, lerp, smooth, hash, mix, css, createSky, skyState } from './sky.js';
import { realDay, dayNumber, weatherAt, lightning, CALM } from './weather.js';
import { createWeather } from './weather-paint.js';
import { realSeason } from './season.js';
import { ask, paintJob } from './sprite.js';
import { release } from './fresh.js';
import { LAKE, lakeOf } from './commons.js';
import { HUES } from './lake-art.js';
import { createWater } from './lake-water.js';
import { createLand } from './lake-land.js';
import { createPlay } from './lake-play.js';
import { restPace, wind, createTurns, strength, PIXELS, remembered, ASLEEP } from './rest.js';
import { MAPS, MADE } from './lake-map.js';

const LEFT = -200, WIDE = 2000, TALL = 900, MID = 800, HY = MAPS.HY, K = MAPS.K, [FX, FW] = MAPS.front,  sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w || 1)); cv.height = Math.max(1, Math.round(h || 1)); return cv; };
// How far a thing moves when one walks along: 1 the nearest, 0.67 the mountain (class-brush.html and lake-water.js have the same sum). On the lake and on
// the sea it goes by the place in the picture: lower is nearer.
const share = z => 0.6 + 0.4 * Math.sqrt(112 / Math.max(112, z)), plane = (y, level) => { const { at, F, up, foc } = MAPS.cam; return share((level - at[1]) / Math.min(-4e-4, F[1] * foc + up[1] * (450 - Math.max(y, HY + 0.7)) / 900) * foc); }, afloat = y => plane(y, MAPS.cam.level);
// The distances are parted a little more than they truly are, so that one feels them on a small screen too (the painting and its nets keep the true ones).
const DEEP = 1.5, deep = f => 1 - (1 - f) * DEEP;
const depth = y => lerp(0.34, 1.2, clamp((y - 560) / 320));                 // how large a thing is that floats at y
const IDS = LAKE.map(s => s.id);                                            // (a thing's place in the list is its number in the painting)
const PIC = name => new URL(`../../img/class/${name}.webp?${MADE}`, import.meta.url).href;
// Where things are, for a tap and for showing something new: [x, y, half its width, half its height, how much it moves]
const AREA = { flowers: [190, 745, 60, 40, 0.93], path: [180, 800, 30, 70, 0.95], rowboat: [1044, 645, 18, 10, 0.838], bridge: [248, 690, 40, 20, 0.89], walls: [400, 650, 60, 12, 0.83], falls: [1405, 490, 40, 90, 0.725], jetty: [985, 646, 36, 10, 0.835], house: [900, 575, 66, 28, 0.818], barn: [564, 596, 32, 22, 0.821], village: [1068, 562, 46, 16, 0.741], spring: [470, 560, 20, 12, 0.781], cliffhome: [942, 536, 26, 16, 0.721], steps: [286, 636, 22, 26, 0.727], fields: [510, 510, 70, 30, 0.71], windows: [900, 575, 66, 28, 0.818], smoke: [1196, 70, 60, 60, 0.67], lava: [1190, 170, 70, 60, 0.67], shimmer: [760, 780, 1, 1, 0.94] };
const BALLOONS = [[830, 236, 0.36, 0], [505, 312, 0.25, 1], [262, 206, 0.31, 2]], FISHING = [742, 716], SHIP_Y = 553, AIRY = 0.66;                               // (AIRY: how much the balloons and the plane move)
const D = (a, b) => ({ d: 'drawLake', a, b });

const pics = new Map();                                                     // the pictures as they came, for the next time this page shows the garden
const load = name => { let p = pics.get(name); if (!p) { p = fetch(PIC(name)).then(r => { if (!r.ok) throw new Error(name); return r.blob(); }); pics.set(name, p); p.catch(() => pics.delete(name)); } return p.then(b => (typeof createImageBitmap === 'function' ? createImageBitmap(b) : new Promise((y, n) => { const i = new Image(), u = URL.createObjectURL(b); i.onload = () => { URL.revokeObjectURL(u); y(i); }; i.onerror = n; i.src = u; }))); };
let art = null;                                                             // only where the browser has no helper beside the page
const drawings = async () => art || (art = await import('./lake-art.js'));

export function createLake(canvas, opts) {
  opts = opts || {}; const host = canvas.parentNode, X = canvas.getContext('2d', { alpha: false }), layer = sheet(), L = layer.getContext('2d'), mir = sheet(), M = mir.getContext('2d');
  const quiet = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null, calm = () => !!(quiet && quiet.matches);
  let dead = false, cw = 0, ch = 0, dpr = 1, U = 1, oy = 0, cx = 0, tm = 8, st = null, frames = 0, running = false, last = 0, missing = 0;
  let real = null, n = 0, day = {}, place = null, hourFix = null, whenFix = null, nowFix = null, have = false, open = new Set(), spark = 0, date = new Date(), hue = [0, 0, 0], wash = 0;
  const cam = { x: 0, v: 0, to: null }, sprites = new Map(), rings = [], motes = [], boats = [];
  const help = (job, done) => ask(job, 1, got => { if (!dead) done(got); }), sky = createSky(help);
  if (host) host.style.touchAction = 'none'; canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none'; if (!opts.still) { canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'Our class garden: a bay under a snowy mountain'); }

  let flat = false;                                                          // a browser without a graphics chip: one picture, everything moves alike
  const PX = (x, f) => cx + (x - MID - cam.x * (flat ? 1 : deep(f))) * U, PY = y => oy + y * U, UX = (x, f) => (x - cx) / U + cam.x * (flat ? 1 : deep(f)) + MID, UY = y => (y - oy) / U;
  function resize() {
    const r = canvas.getBoundingClientRect(); if (!(r.width > 4 && r.height > 4)) return;
    dpr = Math.min(2, window.devicePixelRatio || 1); if (!opts.tour) dpr = Math.min(dpr, Math.max(0.8, Math.sqrt(PIXELS / (r.width * r.height)))); const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w === cw && h === ch) return;
    cw = w; ch = h; canvas.width = layer.width = w; canvas.height = layer.height = h; if (running) setTimeout(() => { if (running) { stir(); render(); } }, 0); const u = Math.max(h / TALL, w / 1600), other = Math.abs(u - U) > 0.01; U = u; cx = w / 2;
    oy = -0.28 * Math.max(0, TALL * U - h); mir.width = Math.ceil(w / 3); mir.height = Math.ceil(HY * U / 3);      // (a wide, low window leaves out some sky and more of the water)
    if (other) { for (const s of sprites.values()) if (s.cv) release(s.cv); sprites.clear(); fitFront(); if (full && u > full.r * 1.15 && full.r < K) { shown = ''; paint(); } } limit(); if (have) render();
  }
  const reach = () => Math.max(0, (WIDE - cw / U) / 2), limit = () => { const m = reach(); cam.x = clamp(cam.x, -m, m); return m; };

  // ----- the painting: its first day and, over it, the squares of everything that is open -----
  let sea = 'summer', seaFix = null, full = null, shown = '', want = '', busy = false, failed = 0, land = null, front = null, lit = null, litFront = null, litKey = '', grew = 0, born = 0, info = null, lava = null, still2d = null;
  let water = null, ground = null, tries = 0; const newWater = () => { water = createWater(); ground = water && createLand(); if (ground) { ground.nets(MAPS.nets.slice(0, 4)); water.shares(MAPS.nets[4]); } else if (water) { water.destroy(); water = null; } flat = !water; if (water) water.cam(MAPS.cam, HY); }; newWater();
  // a phone may take the graphics chip away while the page is hidden: then the water is set up again
  const again = () => { sway = null; if (dead || tries > 5) return; tries++; const w = water, g = ground; water = ground = null; setTimeout(() => { if (dead) return; w.destroy(); g.destroy(); newWater(); info = null; shown = ''; paint(); }, 800); };
  function seasonNow() { const s = seaFix || realSeason(new Date(), !!place && place.lat < 0), w = real && real.is, winter = s === 'winter' || s === 'snow'; sea = s === 'snow' || (winter && !!w && Math.max(w.cover || 0, w.snow > 0.1 && w.chill > 0.05 ? 1 : 0) > 0.6) || (winter && WX.cover > 0.6) ? 'snow' : s; if (!MAPS.steps[sea]) sea = 'summer'; }
  const steps = () => Object.keys(MAPS.steps[sea]).map(Number).filter(k => open.has(IDS[k])).sort((a, b) => a - b);
  async function paint() {
    const key = sea + ':' + steps().join('.') + (open.has('flowers') ? 'f' : ''); want = key; if (busy || key === shown || dead) return; busy = true; missing++;
    try {
      const list = steps(), name = sea, S = MAPS.side * K, crop = MAPS.steps[name].crop, [b, f, m, sw, lv, ...rest] = await Promise.all([load(name + '-water'), load(name + '-front-' + (open.has('flowers') ? 1 : 0)), info ? null : load('info'), sway ? null : load('sway'), lava || !open.has('lava') ? null : load('lava'), ...crop.map((c, k) => load(name + '-land-' + k)), load(name + '-mirror'), ...list.map(k => load(name + '-' + k))]), base = rest.slice(0, 5), more = rest.slice(5); if (dead) return;
      // the sheets, 0 to 3 the land from far to near, 4 the water, 5 what is mirrored in it, each with the squares of what is open laid into it
      const at0 = [...crop.map(c => [c[0] * S, c[1] * S]), [0, MAPS.water], [0, MAPS.water]], T = [...crop.map(c => sheet(c[2] * S, c[3] * S)), sheet(MAPS.W, MAPS.H - MAPS.water), sheet(MAPS.W, MAPS.H - MAPS.water)], cs = T.map(t => t.getContext('2d')); cs.forEach((c, k) => c.drawImage(k < 4 ? base[k] : k < 5 ? b : base[4], 0, 0));
      list.forEach((k, i) => { const { cols, at } = MAPS.steps[name][k]; at.split(' ').forEach((q, j) => { const [w, x, y] = q.split(',').map(Number), X1 = x * S - at0[w][0], Y = y * S - at0[w][1]; cs[w].clearRect(X1, Y, S, S); cs[w].drawImage(more[i], (j % cols) * S, Math.floor(j / cols) * S, S, S, X1, Y, S, S); }); });
      if (m) { const q = sheet(500, 225), qc = q.getContext('2d', { willReadFrequently: true }); qc.drawImage(m, 0, 0, 500, 225); info = qc.getImageData(0, 0, 500, 225).data; } if (sw) swayOf(sw); if (lv) lavaOf(lv);
      cliffOn(T[1], crop[1]); ridgeOn(T[0], crop[0]); touchOf(T, crop); if (m || mapPx) shoreOf(T, crop, m); const had = land && shown.split(':')[0] === sea, r = Math.min(K, U * 1.15), Mi = T.pop(), W = T.pop(), less = (src, most, q) => { const k = Math.min(q, most / src.width); if (k > 0.93 && src.width <= most) return src; const cv = sheet(src.width * k, src.height * k), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(src, 0, 0, cv.width, cv.height); release(src); return cv; };
      if (water) {                                                           // (no larger than it is shown; something new grows into the picture that is there)
        const w2 = less(W, water.most, r / K), m2 = less(Mi, water.most, Math.min(0.6, r / K)); water.picture(w2, m2, MAPS.water / K); release(w2); release(m2); const T2 = T.map((t, k) => softened(less(t, ground.most, r / K), k, crop[k])); ground.set(T2.map((cv, k) => ({ cv, x: LEFT + crop[k][0] * MAPS.side, y: crop[k][1] * MAPS.side, w: crop[k][2] * MAPS.side, h: crop[k][3] * MAPS.side })), had); T2.forEach(release);
      } else { const wc = W.getContext('2d'); wc.globalCompositeOperation = 'destination-over'; wc.drawImage(Mi, 0, 0); release(Mi); still2d = W; if (land) release(land); land = sheet(WIDE * r, TALL * r); const c = land.getContext('2d'); c.imageSmoothingQuality = 'high'; T.forEach((t, k) => { c.drawImage(t, crop[k][0] * MAPS.side * r, crop[k][1] * MAPS.side * r, crop[k][2] * MAPS.side * r, crop[k][3] * MAPS.side * r); release(t); }); }
      if (had) grew = performance.now(); else born = performance.now(); full = { f, r }; if (water) land = true; fitFront(); shown = key; layLamps(); for (const p of [b, m, ...base, ...more]) release(p);
    } catch (e) { if (!dead) { console.warn('class garden', e); failed++; setTimeout(() => { if (!dead) paint(); }, Math.min(30000, 2000 * failed)); } } finally { missing--; busy = false; }
    if (!dead) { if (shown && want !== shown) paint(); else if (!running) render(); else turns.kick(); }      // (a resting garden shows the new painting at once)
  }
  // The far cliff ended just where the near one hides it in the painting; but at the left end of the walk the two part, and one saw a slit of sea and sky
  // between them. So the rock goes on a little behind the near cliff: its last part once more, turned round, so that the layers of the stone run on.
  function cliffOn(cv, [a, b]) { const S = 2, x = (396 - LEFT - a * MAPS.side) * S, y = (552 - b * MAPS.side) * S, w = 34 * S, h = 66 * S, c = cv.getContext('2d'); c.save(); c.clearRect(x - 4 * S, y + 59 * S, 16 * S, 10 * S); c.translate(2 * x, 0); c.scale(-1, 1); c.globalCompositeOperation = 'destination-over'; c.drawImage(cv, x - w, y, w, h, x - w, y, w, h); c.restore(); }
  // And behind the green hilltop beside it the far land was torn into threads, with the sky between them: there its own grass is laid, as a ridge behind the hill.
  function ridgeOn(cv, [a, b]) {
    const S = 2, X1 = v => (v - LEFT - a * MAPS.side) * S, Y = v => (v - b * MAPS.side) * S, c = cv.getContext('2d'), grass = sheet(24, 12); grass.getContext('2d').drawImage(cv, X1(468), Y(431), 36, 8, 0, 0, 24, 12);
    c.clearRect(0, Y(505), X1(351), cv.height); c.save(); c.beginPath(); for (const [x, y] of [[439, 446], [414, 459.5], [388, 478.5], [367, 501], [351, 520], [351, 560], [470, 505], [600, 492], [618, 475], [560, 462], [500, 444], [478, 440], [456, 443]]) c.lineTo(X1(x), Y(y)); c.closePath(); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(grass, X1(345), Y(436), 290 * S, 130 * S); c.restore(); release(grass);
  }
  // Depth: what is far away is a little soft, the mountain most and the village hardly, so that the eye goes to the island. Done once, when the pictures come.
  function softened(cv, k, box) {
    const n = MAPS.nets[k], much = 1.2, x0 = LEFT + box[0] * MAPS.side, y0 = box[1] * MAPS.side, zx = cv.width / (box[2] * MAPS.side), zy = cv.height / (box[3] * MAPS.side), AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; if (k > 2) return cv;
    const mask = sheet(n.w, n.h), mc = mask.getContext('2d'), im = mc.createImageData(n.w, n.h); let any = 0; for (let i = 0; i < n.w * n.h; i++) { const f = 0.6 + (AB.indexOf(n.s[i * 2]) * 64 + AB.indexOf(n.s[i * 2 + 1])) / 4095 * 0.4, a = 255 * smooth((0.765 - f) / 0.09); im.data[i * 4 + 3] = a; any = Math.max(any, a); } if (any < 8) return cv; mc.putImageData(im, 0, 0);
    const lay = c => { c.imageSmoothingQuality = 'high'; c.drawImage(mask, ((n.x - 0.5) * 20 - 200 - x0) * zx, ((n.y - 0.5) * 10 - y0) * zy, n.w * 20 * zx, n.h * 10 * zy); };
    const s = Math.min(0.9, 1 / (much * zx)), small = sheet(cv.width * s, cv.height * s), sc = small.getContext('2d'), soft = sheet(cv.width, cv.height), c = soft.getContext('2d'); sc.imageSmoothingQuality = 'high'; sc.drawImage(cv, 0, 0, small.width, small.height); c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, cv.width, cv.height); release(small);
    c.globalCompositeOperation = 'destination-in'; lay(c); const o = cv.getContext('2d'); o.save(); o.setTransform(1, 0, 0, 1, 0, 0); o.globalCompositeOperation = 'destination-out'; lay(o); o.globalCompositeOperation = 'lighter'; o.drawImage(soft, 0, 0); o.restore(); release(soft); release(mask); return cv;
  }
  // What stands where, for a finger: every layer's picture once more, small (a dot for four units), so that a tap is answered by what is truly seen there.
  let touch = [], sway = null, coastCv = null; const DOT = 4;
  function touchOf(T, crop) { touch = [0, 1, 2, 3].map(k => { const [a, b, w, h] = crop[k], W = w * MAPS.side / DOT, H = h * MAPS.side / DOT, cv = sheet(W, H), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(T[k], 0, 0, W, H); const r = { d: c.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height, x: LEFT + a * MAPS.side, y: b * MAPS.side }; cv.width = cv.height = 1; return r; }); }
  const FIRM = [[848, 545, 968, 591], [532, 574, 595, 613], [1020, 545, 1116, 578], [914, 518, 970, 554], [262, 608, 310, 664], [206, 668, 290, 712], [948, 636, 1022, 657]];      // buildings, steps, the bridge and the jetty: they stand firm, whatever sways round them
  function swayOf(img) { const cv = sheet(1000, 450), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, 1000, 450); c.fillStyle = c.shadowColor = '#000'; c.shadowBlur = 4; for (const [a, b, x, y] of FIRM) c.fillRect((a - LEFT) / 2, b / 2, (x - a) / 2, (y - b) / 2); sway = c.getImageData(0, 0, 1000, 450).data; if (ground) ground.maps(cv, null); cv.width = cv.height = 1; }
  const highAt = (k, x, y) => { if (!sway || !k) return 0; const i = ((y >> 1) * 1000 + ((x - LEFT) >> 1)) * 4 + k - 1; return (sway[i] || 0) / 4; };
  // Where the water meets the land (a dot for two units), from the painted land itself: for every place of the land how far the water is and whether that
  // is the sea (lake-land.js lets the waves run up there), and for every place of the sea how far its shore is (lake-water.js: there the waves break).
  let mapPx = null;
  function shoreOf(T, crop, img) {
    const W = 1000, H = 450, N = W * H, S = MAPS.side / 2, cv = sheet(W, H), c = cv.getContext('2d', { willReadFrequently: true }); if (img) { c.drawImage(img, 0, 0, W, H); mapPx = c.getImageData(0, 0, W, H); c.clearRect(0, 0, W, H); }
    const top = Math.ceil(HY / 2) + 1, put = k => c.drawImage(T[k], crop[k][0] * S, crop[k][1] * S, crop[k][2] * S, crop[k][3] * S), m = mapPx.data, read = () => c.getImageData(0, 0, W, H);
    const far = y => 163 / Math.max(0.02, 0.0995 * -0.93 + 0.995 * (y * 2 - 450) / 900), sweep = f => { for (const [y0, y1, dy, x0, x1, dx] of [[1, H, 1, 1, W, 1], [H - 2, 0, -1, W - 2, 0, -1], [1, H, 1, W - 2, 0, -1], [H - 2, 0, -1, 1, W, 1]]) for (let y = y0; y !== y1; y += dy) f(y, x0, x1, dx, dy * W); };      // (how far away the sea is at that height of the picture)
    // the sea's shores: those of the far land, and those of the near cliff, which passes faster when one walks along
    rocks = []; const shoreline = (d, near) => {
      const dry = new Uint8Array(N), E = new Float32Array(N); for (let i = 0; i < N; i++) dry[i] = d[i * 4 + 3] < 120 && i >= top * W ? 0 : 1;
      // (the upper edge of a far cliff is no shore: the sea goes on behind it. Only where water lies under the rock do waves break)
      for (let i = 0; i < N; i++) E[i] = dry[i] && (near || (i < N - 4 * W && i >= top * W && !(dry[i + W] && dry[i + 2 * W] && dry[i + 4 * W]))) ? 0 : 99;
      sweep((y, x0, x1, dx, up) => { if (y <= top) return; const z = far(y), wx = 2 * z / 837, wy = 2 * z * z / 147000; for (let x = x0; x !== x1; x += dx) { const i = y * W + x; if (!dry[i]) E[i] = Math.min(E[i], E[i - dx] + wx, E[i - up] + wy); } });
      for (let y = top + 4; y < H - 4; y += 2) for (let x = 2; x < W - 2; x += 2) { const i = y * W + x; if (!dry[i] && m[i * 4 + 1] > 128 && dry[i - 2 * W]) rocks.push([LEFT + x * 2, y * 2 + 1, near && ground ? ground.share(3, LEFT + x * 2, y * 2) : plane(y * 2, 0)]); }
      const I = new Float32Array(N); for (let i = 0; i < N; i++) I[i] = dry[i] ? 99 : 0; sweep((y, x0, x1, dx, up) => { for (let x = x0; x !== x1; x += dx) { const i = y * W + x; I[i] = Math.min(I[i], I[i - dx] + 14, I[i - up] + 14); } }); for (let i = 0; i < N; i++) if (I[i]) E[i] = I[i] > 98 ? 99 : I[i] - 14; return E;      // (under the land there is no surf: that water shows when the land has passed on)
    };
    for (const k of [0, 1, 2]) put(k); const E1 = shoreline(read().data, false); c.clearRect(0, 0, W, H); put(3); const E2 = shoreline(read().data, true); for (const k of [0, 1, 2]) put(k); rocks = rocks.filter(([x, y]) => seaAt(x, y + 3));      // (only where the sea is truly seen)
    const im = read(), d = im.data, D = new Float32Array(N), K1 = new Uint8Array(N); for (let i = 0; i < N; i++) { const wet = d[i * 4 + 3] < 120 && i >= top * W; D[i] = wet ? 0 : 99; K1[i] = wet && m[i * 4 + 1] > 128 ? 255 : 0; }
    const past = new Uint8Array(N); for (let i = top * W; i < N - 4 * W; i++) if (!D[i] && K1[i] && (D[i + W] || D[i + 2 * W] || D[i + 4 * W])) past[i] = 1; for (let i = 0; i < N; i++) if (past[i]) D[i] = 99;      // (and no wave of the sea behind a cliff washes over its top)
    sweep((y, x0, x1, dx, up) => { for (let x = x0; x !== x1; x += dx) { const i = y * W + x, a = i - dx, b = i - up; if (past[i]) continue; if (D[a] + 2 < D[i]) { D[i] = D[a] + 2; K1[i] = K1[a]; } if (D[b] + 3.6 < D[i]) { D[i] = D[b] + 3.6; K1[i] = K1[b]; } } });
    const out = new ImageData(new Uint8ClampedArray(m), W, H), o = out.data; for (let i = 0; i < N; i++) { const q = i * 4; if (o[q + 1] > 128) o[q] = Math.min(255, E1[i] / 80 * 255); d[q] = Math.min(255, D[i] / 24 * 255); d[q + 1] = K1[i]; d[q + 2] = Math.min(255, E2[i] / 80 * 255); d[q + 3] = 255; }
    c.putImageData(im, 0, 0); if (ground) ground.maps(null, cv); if (water) { water.coast(cv, ground ? ground.share(3, 130, 780) : 1); c.putImageData(out, 0, 0); water.map(cv); } cv.width = cv.height = 1;
  }  // The lava creeps down: its picture in twenty-four steps that go round, brighter clots wandering from the crater over the dark crust.
  const STEPS24 = 24, lavaSteps = []; let lavaPx = null;
  function lavaOf(img) { lava = img; const cv = sheet(208, 144), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, 208, 144); lavaPx = c.getImageData(0, 0, 208, 144); lavaSteps.length = 0; }
  function lavaStep(k) {
    if (lavaSteps[k] || !lavaPx) return lavaSteps[k]; const cv = sheet(208, 144), c = cv.getContext('2d'), im = c.createImageData(208, 144), a = lavaPx.data, b = im.data, turn = k / STEPS24 * TAU;
    for (let y = 0; y < 144; y++) for (let x = 0; x < 208; x++) { const i = (y * 208 + x) * 4; if (a[i + 3] < 6) continue; const X1 = 1070 + x * 1.25 - 1192, Y1 = y * 1.25 - 24, r = Math.hypot(X1 * 0.8, Y1), q = Math.sin(X1 * 0.21) * 1.3 + Math.sin(X1 * 0.07 + 1) * 2, v = 0.5 + 0.5 * Math.sin(r * 0.42 - 2 * turn + q), w = 0.5 + 0.5 * Math.sin(r * 0.19 - turn + q * 1.7 + 2), h = Math.pow(v, 1.6) * 0.6 + w * 0.4; b[i] = 255; b[i + 1] = 44 + 180 * h * h; b[i + 2] = 14 + 96 * h * h * h; b[i + 3] = a[i + 3] * (0.34 + 0.66 * h); }
    c.putImageData(im, 0, 0); return (lavaSteps[k] = cv);
  }
  // the corner right before us, at the size it is shown here
  function fitFront() { if (!full) return; const r = Math.min(K, U), cv = sheet(FW * r, 220 * r), c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(full.f, 0, 0, cv.width, cv.height); if (front) release(front); front = cv; litKey = ''; }
  // the corner (and the land, where it is one picture) in the light of the hour: washed once, and again only when the light has changed
  function light() {
    const key = hue.map(v => v >> 1).join() + (wash * 200 | 0) + '|' + (gloom * 50 | 0) + '|' + front.width + shown; if (key === litKey) return; litKey = key;
    for (const [src, was] of flat ? [[land, lit], [front, litFront]] : [[front, litFront]]) { let cv = was; if (!cv || cv.width !== src.width || cv.height !== src.height) { if (cv) release(cv); cv = sheet(src.width, src.height); if (src === front) litFront = cv; else lit = cv; } const c = cv.getContext('2d'); c.globalCompositeOperation = 'copy'; c.globalAlpha = 1; c.drawImage(src, 0, 0); if (wash > 0.004) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = css(hue, wash); c.fillRect(0, 0, cv.width, cv.height); if (gloom > 0.02) { c.fillStyle = css([6, 12, 40], gloom * 0.72); c.fillRect(0, 0, cv.width, cv.height); } } c.globalCompositeOperation = 'source-over'; }
  }
  // the night on the land: how dark the distance is, how much the moon silvers it, and the lamps that light up what stands round them
  let gloom = 0, silver = 0, lampsOn = [], swell = 0.6; const LAMPS = [['house', 900, 592, 100, 1.3, 255, 158, 80], ['barn', 560, 608, 66, 1.25, 255, 154, 74], ['village', 1068, 572, 90, 1.25, 255, 158, 78], ['jetty', 1012, 642, 34, 1, 255, 180, 96], ['cliffhome', 942, 542, 56, 0.85, 255, 124, 48]];
  function nightNow(dusk) {
    gloom = st.night * (0.5 - 0.12 * st.moonLight); const round = Math.pow(st.moon.lit, 3); swell = calm() ? 0.25 : clamp(0.72 + 0.6 * round + 0.45 * WX.wind + 0.8 * WX.storm + 0.3 * WX.gust, 0, 1.9);      // (the sea goes high round the full moon, and in a storm)
    silver = 0.34 * st.moonLight * (1 - 0.8 * st.cast) * (1 - haze); const on = open.has('windows') ? dusk : 0; lampsOn = on > 0.02 ? LAMPS.filter(l => open.has(l[0])).map(([id, x, y, r, k, R, G, B]) => [x, y, r, k * on, R / 255, G / 255, B / 255, AREA[id][4]]) : [];
    if (open.has('lava') && st.night > 0.05) lampsOn.push([1190, 168, 96, 1.1 * st.night, 1, 0.34, 0.12, 0.67]);
  }
  // a small flame on the wind: it swells and sinks, and now and then a gust makes it flare
  const flame = i => { if (calm()) return 0.8; const t = tm + i * 7.3; return clamp(0.78 + 0.07 * Math.sin(t * 0.9) + 0.04 * Math.sin(t * 2.1 + 1.3 * Math.sin(t * 0.6)) + 0.07 * Math.pow(Math.max(0, Math.sin(t * 0.37)), 6) - 0.05 * Math.pow(Math.max(0, Math.sin(t * 0.23 + 2)), 10), 0.3, 1.1); };      // a lamp burns nearly steady: only a slow breath (quick changes read as a faulty light)
  // What lives in the land: the wind in the trees, a tree that was shaken, the rowing boat that rocks, and how far the waves run up the shores.
  const shakes = []; let breeze = 0, breath = 0, rocked = -99, lap = 0;
  const shake = (x, y, r, a) => { shakes.push({ x, y, r, a, at: tm }); if (shakes.length > 4) shakes.shift(); }, big = () => clamp(0.95 * dpr / U, 1, 2);      // (big: on a screen that shows everything small, what answers a finger moves farther)
  // The wind: how strong it is, and how much of a gust there is at a place just now (the very same sum as in lake-land.js, so that everything bows to one wind).
  const blow = () => (0.62 + 0.9 * WX.wind + 0.8 * WX.gust + 0.6 * WX.storm + 1.2 * breeze) * (0.6 + 0.4 * big()), windAt = x => { const T = tm % 4000, g = 0.5 + 0.5 * Math.sin(T * 0.75 - x * dir * 0.0075 + 4.8 + 0.9 * Math.sin(T * 0.17)); return g * g * (0.72 + 0.28 * Math.sin(T * 0.23 + 1)); };
  const alive0 = () => { if (calm()) return { t: 12, wind: 0, dir, lake: 1.6, sea: 2, shakes: [] }; const k = (tm - rocked) / 5; return { t: tm, wind: blow(), dir, lake: 6 + 1.5 * WX.wind + 4 * lap, sea: 4 + 5 * swell, shakes: shakes.map(s => [s.x, s.y, s.r, s.a * Math.max(0, 1 - (tm - s.at) / 2.6) ** 1.4, ]), bob: [1045, 644, 25, (0.012 * Math.sin(tm * 1.15) + (k > 0 && k < 1 ? 0.13 * Math.sin(tm * 4.2) * (1 - k) * (1 - k) : 0))] }; };
  // The layers from..to of the land. While the view stands still each group is kept as a picture: the mountain until its light changes, the plants for
  // every second picture (o.turn: in which of the two it is renewed, so that the chip never has everything to do at once).
  // (each layer is laid only down to the last row it has in any season, crop: [x, y, w, h] in squares, with a square to spare: below that it is empty)
  const TOPS = [0, 1, 2, 3].map(k => Math.min(...Object.values(MAPS.steps).map(s => s.crop[k][1])) * MAPS.side), FEET = [0, 1, 2, 3].map(k => (Math.max(...Object.values(MAPS.steps).map(s => s.crop[k][1] + s.crop[k][3])) + 1) * MAPS.side);
  const kept = [[0, 0, FEET[0]], [Math.min(TOPS[1], TOPS[2]), 1, Math.max(FEET[1], FEET[2])], [TOPS[3], 0, FEET[3]]].map(([top, turn, foot]) => ({ cv: sheet(), key: '', top, turn, foot })); let still = false, stood = '';
  const lie = (src, top, foot) => { const y = Math.max(0, Math.floor(PY(top))), e = Math.min(ch, Math.ceil(PY(foot))); if (y < e) X.drawImage(src, 0, y, cw, e - y, 0, y, cw, e - y); };
  function layers(from, to, o) {
    if (flat) { if (!from) X.drawImage(lit, PX(LEFT, 1), PY(0), WIDE * U, TALL * U); return; }
    let grown = 1; if (ground.growing()) { const f = (performance.now() - grew) / 2600; if (f >= 1) ground.settle(); else grown = smooth(f); }
    const lives = to > 0 && !calm(), key = [cam.x.toFixed(1), U.toFixed(4), oy | 0, cw, ch, hue.map(v => v >> 1), wash * 200 | 0, haze * 120 | 0, airC.map(v => v >> 2), gloom * 100 | 0, silver * 100 | 0, lampsOn.map(l => l[3] * 50 | 0), grown.toFixed(2), shown].join();
    if (o.key === key && (!lives || (pace < 30 && (frames & 1) !== o.turn))) { lie(o.cv, o.top, o.foot); return; }
    const got = ground.draw({ w: cw, h: ch, cx, oy, U, cam: cam.x, deep: DEEP, hue, wash, air: airC, haze, grown, dark: gloom, silver, lamps: lampsOn, alive: alive0() }, from, to); if (!got) return;
    if (still && (!lives || pace < 30)) { if (o.cv.width !== cw || o.cv.height !== ch) { o.cv.width = cw; o.cv.height = ch; } const c = o.cv.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(got, 0, 0); o.key = key; } else o.key = ''; lie(got, o.top, o.foot);
  }
  // ----- the weather: what truly falls and blows at the class's place, and between that what passes by itself, the same for the whole class (weather.js,
  // ----- as in a student's own garden; its painters too) -----
  let WX = CALM, force = null, wxAt = -1e9, seenAt = 0, dir = 1, ran = 0, lean = 0, flash = { a: 0, x: 0 }, haze = 0, airC = [230, 236, 242], V = null; const falls = createWeather();
  function weatherNow() {
    const t = performance.now(); if (Math.abs(t - wxAt) < 150) return; wxAt = t; const h = st || skyState({ place, now: date });
    WX = weatherAt({ now: date, sea: sea === 'snow' ? 'winter' : sea, view: 'bay', seed: 7, rise: h.rise, set: h.set, fixed: hourFix != null, fair: !!opts.tour || !!whenFix, force, real }); if (have && t - seenAt > 20000) { const was = sea; seenAt = t; seasonNow(); if (sea !== was) paint(); }
  }
  const gust = x => (calm() ? 0.5 + 0.35 * WX.wind : clamp(0.25 + 0.9 * windAt(x)) + 0.35 * WX.wind + WX.gust * windAt(x));
  // the air over the far land: a thin veil on every day, for the depth; fog swallows the mountain first and the island last
  function airNow() {
    const w = WX, n = st.night, dusty = Math.max(w.dust, w.sand); haze = clamp(0.08 * (1 - 0.5 * n) + 0.97 * w.fog + 0.42 * w.mist * (1 - w.fog) + 0.5 * dusty + 0.4 * w.rain + 0.2 * w.storm + 0.46 * w.snow + 0.25 * w.haze, 0, 0.97);
    airC = shade(mix(mix([238, 242, 246], st.air, 0.45), [226, 190, 134], 0.7 * dusty / (0.2 + dusty + w.fog + w.rain + w.snow))); if (w.storm > 0.02) airC = mix(airC, mix([104, 116, 136], [30, 35, 54], st.night), (0.5 + 0.4 * st.night) * w.storm * (1 - w.fog));
    const band = y => lerp(HY, TALL, (y - 330) / 270), PS = y => U * lerp(0.55, 1.35, clamp((y - 330) / 270));      // (the painters of the weather think in the places of a student's garden)
    V = { w, st, cw, ch, U, cx, t: calm() ? 12 : tm, camX: cam.x, PX: (x, y) => cx + (x - cam.x) * PS(y), PY: y => PY(band(y)), PS, gust: x => Math.min(1, gust(x)), dir, lean, q: fine, run: ran, X, calm: calm() }; void n;
  }
  const misty = () => WX.mist > 0.02 || WX.fog > 0.02 || WX.dust > 0.02 || WX.sand > 0.02 || WX.snow > 0.05, banks = (a, b) => { if (misty()) inLight(HY - 240, TALL, c => { for (let i = a; i <= b; i++) falls.between(c, V, i); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; }); };
  // ----- the pictures of what moves -----
  function sprite(job, scale) {
    const res = Math.max(0.3, Math.min(4, Math.round(scale * U * 10) / 10)), key = JSON.stringify(job) + res; let s = sprites.get(key);
    if (!s) {
      sprites.set(key, s = { cv: null, at: 0 }); missing++; const done = sp => { missing--; if (dead) { if (sp) release(sp.cv); return; } if (sp && sp.cv) Object.assign(s, sp, { at: performance.now() }); };
      const here = () => drawings().then(A => done(paintJob(job, res, (name, c, a, b) => { c.save(); try { return A.drawLake(c, a, b); } finally { c.restore(); } }, null))).catch(e => { console.warn('lake', e); done(null); });
      if (!ask(job, res, sp => (sp && sp.cv ? done(sp) : here()))) here();
    }
    return s.cv ? s : null;
  }
  // one of them at its place (in points); tilt: how far it leans; flip: its picture in the water, for a moment in a layer of its own so that it takes the light of the hour
  const draw = (c, s, x, y, k, a, tilt) => { const z = k * U / s.res, q = tilt || 0; c.setTransform(z, q * z, -q * z, z, x, y); c.globalAlpha = a * smooth((performance.now() - s.at) / 600); c.drawImage(s.cv, s.x0 * s.res, s.y0 * s.res); c.globalAlpha = 1; };
  const tint = (c, x, y, w, h) => { if (wash < 0.004) return; c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = css(hue, wash); c.fillRect(x, y, w, h); c.globalCompositeOperation = 'source-over'; };
  const inLight = (y0, y1, fn) => { const a = Math.max(0, Math.floor(PY(y0))), h = Math.min(ch, Math.ceil(PY(y1))) - a; if (h < 2) return; L.setTransform(1, 0, 0, 1, 0, 0); L.globalAlpha = 1; L.clearRect(0, a, cw, h); fn(L); tint(L, 0, a, cw, h); X.setTransform(1, 0, 0, 1, 0, 0); X.drawImage(layer, 0, a, cw, h, 0, a, cw, h); };      // (only the band between y0 and y1)
  const shade = c => mix(c, hue, wash);
  const washNow = () => { wash = 0; hue = [0, 0, 0]; for (let [c, a] of st.tints) { if (!(a > 0.004)) continue; a = Math.min(1, a); hue = hue.map((v, i) => v * (1 - a) + c[i] * a); wash = 1 - (1 - wash) * (1 - a); } if (wash > 0.004) hue = hue.map(v => v / wash); };

  // ----- lanterns -----
  const shoreAt = (x, y) => { const i = ((y / 4 | 0) * 500 + ((x - LEFT) / 4 | 0)) * 4; return info && x > LEFT + 4 && x < LEFT + WIDE - 4 && y > 4 && y < 896 && info[i + 2] > 250 && info[i + 1] < 5 ? info[i] / 255 * 80 : -1; };
  const free = (x, y) => shoreAt(x, y) > (y > 660 ? 7 : 12) && !(x > 1210 && y > 900 - (x - 1210) * 0.52 - 46) && !(Math.abs(x - FISHING[0]) < 112 && Math.abs(y - FISHING[1] + 12) < 34) && !(Math.abs(x - 1044) < 34 && Math.abs(y - 645) < 16) && y < 872;
  // Where the lanterns of the day float. Every lantern that could come has its place from the morning on, so nothing moves when another one is
  // lit: the first ones near the island, later ones farther out, each as clear as can be of all before it.
  let spots = null, spotsOf = -1;
  function places() {
    const seed = date.getDate(); if (spots && spotsOf === seed) return spots; spots = new Map(); spotsOf = seed; const all = [], P = [];
    for (let i = 0; i < 44; i++) all.push([i * 1.5, i, 0]); for (let h = 0; h < 6; h++) for (let j = 0; j < 14; j++) all.push([2.2 + h * 1.1 + j * 13, 100 + h * 100 + j, h]);
    all.sort((a, b) => a[0] - b[0]).forEach(([, i, h], k) => {
      const far = Math.min(680, 230 + k * 16); let best = [900, 700], room = -1;
      for (let q = 0; q < 34; q++) { const s = seed * 7.1 + k * 1.7 + q * 5.3, x = 890 + (hash(s) * 2 - 1) * far, y = 660 + 188 * Math.pow(hash(s + 3.1), 1.5); if (!free(x, y)) continue; let near = 999; for (const p of P) near = Math.min(near, Math.hypot(p[0] - x, (p[1] - y) * 1.9) / depth((p[1] + y) / 2)); if (near > room) { room = near; best = [x, y]; } }
      P.push(best); spots.set(i, { i, hue: h, x: best[0], y: best[1] });
    }); return spots;
  }
  // (i is a lantern's own number, the same however many others come: gold ones 0, 1, 2 .., a colour's 100 x colour + 100 ..)
  function lanterns() {
    const out = [], S = places(), lot = (count, most, base) => { for (let i = 0; i < Math.min(most, Math.floor(+count || 0)); i++) out.push(Object.assign({}, S.get(base + i))); };
    lot(day.n, 44, 0); for (let h = 0; h < 6; h++) lot(day['c' + h], 14, 100 + h * 100); return out;
  }  const fresh = new Map(); let lamps = [];                                   // fresh: lanterns that are only now being set on the water: number -> when they set out
  function layLamps() { if (!info) return; lamps = lanterns().map(b => boats.find(o => o.i === b.i) || Object.assign(b, { dx: 0, dy: 0, vx: 0, vy: 0, glow: 0 })); boats.length = 0; boats.push(...lamps); lamps = lamps.slice().sort((a, b) => a.y - b.y); }
  function whereLamp(b) {
    const q = calm() ? 0 : 1, k = depth(b.y); let x = b.x + b.dx + q * 10 * k * Math.sin(tm * 0.11 + b.i * 2.1), y = b.y + b.dy + q * 3 * k * Math.sin(tm * 0.17 + b.i), a = 1; const at = fresh.get(b.i + '.' + b.hue);
    if (at != null) { const f = clamp((tm - at) / 4.6); if (f <= 0) a = 0; else { const e = smooth(f); x = lerp(b.x + (b.x > 900 ? 50 : -50), x, e); y = lerp(Math.min(884, b.y + 150), y, e); a = smooth(f * 5); if (f >= 1) fresh.delete(b.i + '.' + b.hue); } }
    return { x, y, a, bob: q * 1.1 * Math.sin(tm * 1.1 + b.i * 1.9), tilt: q * 0.05 * Math.sin(tm * 0.8 + b.i) };
  }
  let sail = -99, looped = -99; const lift = [-99, -99, -99], bell = (at, life) => { const k = (tm - at) / life; return k > 0 && k < 1 ? Math.pow(Math.sin(Math.PI * k), 2) : 0; };
  // where the little plane is now, and how it leans; tapped, it flies a loop. null: it is away
  const planeAt = () => { const f = ((tm + 34) % 96) / 46; if (f >= 1) return null; let x = lerp(1680, -80, f), y = 214 - 46 * f + 9 * Math.sin(f * 9), turn = -0.05 * Math.cos(f * 9); const k = (tm - looped) / 2.4; if (k > 0 && k < 1) { const a = TAU * smooth(k); x -= 46 * Math.sin(a); y -= 46 * (1 - Math.cos(a)); turn += a; } return [x, y, turn]; };
  const roam = () => [FISHING[0] - 92 * bell(sail, 16) + (calm() ? 0 : 26 * Math.sin(tm * 0.021)), FISHING[1] + (calm() ? 0 : 5 * Math.sin(tm * 0.013 + 1))];

  // ----- what answers a tap, and small things that happen by themselves (lake-play.js) -----
  const play = createPlay({ blob: c => blob(c) }); let rocks = null;
  const env = () => ({ PX, PY, UX, U, W: cw, shade, night: st.night, calm: calm(), open, sea, high: 0, big: big() });
  const seaAt = (x, y) => { const i = ((y / 4 | 0) * 500 + ((x - LEFT) / 4 | 0)) * 4; return !!info && x > LEFT + 4 && x < LEFT + WIDE - 4 && y > HY && y < 896 && info[i + 2] > 250 && info[i + 1] > 250; };
  // What a finger touches: the nearest layer of the land that is painted there. { k: which, x, y: where in the painting, f: how much it moves, high: how tall a plant is there, is }
  function pick(px, y) {
    if (y < 0 || y > 899) return null; for (let k = 3; k >= 0; k--) {
      const M1 = touch[k]; if (!M1) return null; let f = 0.85, x = 0; for (let i = 0; i < 4; i++) { x = UX(px, f); if (!flat) f = ground.share(k, x, y); } const i = (x - M1.x) / DOT | 0, j = (y - M1.y) / DOT | 0; if (i < 0 || j < 0 || i >= M1.w || j >= M1.h) continue;
      const q = (j * M1.w + i) * 4, [r, g, b, a] = [M1.d[q], M1.d[q + 1], M1.d[q + 2], M1.d[q + 3]]; if (a < 120) continue; const high = highAt(k, x | 0, y | 0), l = 0.3 * r + 0.59 * g + 0.11 * b;
      return { k, x, y, f, high, col: [r, g, b], is: !k ? (y < 190 && (r > b + 24 || Math.abs(x - 1192) < 46) ? 'lava' : 'avalanche') : high > 1.2 ? 'trees' : r - b > 26 && r * 1.03 >= g && l > 150 && (k > 2 || shoreAt(x, y + 9) >= 0) ? 'sand' : g > r - 4 && g > b + 14 ? 'grass' : 'rock' };
    } return null;
  }
  // ----- light and soft things: one small picture of each, drawn large or small -----
  const blobs = new Map();
  function blob(col) { const key = col.map(v => v >> 3).join(); let cv = blobs.get(key); if (!cv) { if (blobs.size > 40) blobs.clear(); cv = sheet(64, 64); const c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [t, a] of [[0, 1], [0.2, 0.62], [0.4, 0.34], [0.6, 0.15], [0.8, 0.04], [1, 0]]) g.addColorStop(t, css(col, a)); c.fillStyle = g; c.fillRect(0, 0, 64, 64); blobs.set(key, cv); } return cv; }
  function glow(x, y, r, col, a, flat) { if (a < 0.01 || x + r < 0 || x - r > cw) return; X.globalAlpha = Math.min(1, a); X.drawImage(blob(col), x - r, y - r * (flat || 1), 2 * r, 2 * r * (flat || 1)); X.globalAlpha = 1; }

  function heavens() {                                                       // what is in the air, behind the mountain
    const q = calm() ? 0 : 1, night = st.night, lights = [];
    if (open.has('balloons') || open.has('plane')) inLight(130, 330, c => {
      if (open.has('balloons')) for (const [bx, by, k, h] of BALLOONS) { const s = sprite(D('balloon', { hue: h }), k); if (!s) continue; const x = PX(bx + q * 34 * Math.sin(tm * 0.019 + h * 2), AIRY), y = PY(by - 62 * bell(lift[h], 13) + q * 8 * Math.sin(tm * 0.07 + h * 1.7)); draw(c, s, x, y, k, 1); lights.push([x, y - 84 * k * U, 70 * k * U, h]); }
      if (open.has('plane') && q) { const f = ((tm + 34) % 96) / 46; if (f < 1) { const s = sprite(D('plane'), 0.34), [x, y, turn] = planeAt(); if (s) { c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = 1.1 * U; c.beginPath(); for (let i = 1; i <= 24; i++) { const g = f - i * 0.0042; if (g > 0) c.lineTo(PX(lerp(1680, -80, g), AIRY), PY(214 - 46 * g + 9 * Math.sin(g * 9) - 2)); } c.stroke(); const z = 0.34 * U / s.res; c.setTransform(z * Math.cos(turn), z * Math.sin(turn), -z * Math.sin(turn), z * Math.cos(turn), PX(x, AIRY), PY(y)); c.drawImage(s.cv, s.x0 * s.res, s.y0 * s.res); } } }
    });
    if (night > 0.05 && lights.length) { X.globalCompositeOperation = 'lighter'; for (const [x, y, r, h] of lights) glow(x, y, r, [255, 176, 96], (0.6 + q * 0.12 * Math.sin(tm * 1.7 + h * 2)) * night); X.globalCompositeOperation = 'source-over'; }
    if (open.has('smoke')) keep(smoky, SM, 0.67, U * 0.5, [U.toFixed(3), q ? tm * 14 | 0 : 0, night * 50 | 0, wash * 50 | 0, open.has('lava')].join(), c => { plume(c, 1194, 124, 1, 0, night); plume(c, 1146, 134, 0.5, 7, night); });
  }
  // Smoke and the lights of the windows change slowly: each is painted into a picture of its own now and then, and that is laid down every time.
  const smoky = { cv: sheet(), key: '' }, SM = [1110, -30, 490, 190];
  function keep(o, [x, y, w, h], f, scale, key, paintIt) { if (o.key !== key) { o.key = key; const W = Math.ceil(w * scale), H = Math.ceil(h * scale), c = o.cv.getContext('2d'); if (o.cv.width !== W || o.cv.height !== H) { o.cv.width = W; o.cv.height = H; } c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.setTransform(scale, 0, 0, scale, -x * scale, -y * scale); paintIt(c); } X.drawImage(o.cv, PX(x, f), PY(y), w * U, h * U); }
  function plume(c, x0, y0, big, seed, night) {
    const N = big > 0.8 ? 60 : 28, pale = blob(shade([250, 250, 252])), dim = blob(shade([186, 196, 218])), hot = blob([255, 110, 50]), red = open.has('lava') ? night : 0, go = calm() ? 0.3 : tm * 0.55;
    for (let i = N - 1; i >= 0; i--) {
      const f = Math.pow((i + go % 1) / N, 1.45), j = Math.floor(go) - i, h = hash(j * 3.7 + seed), r = (4.5 + 62 * Math.pow(f, 0.8)) * big * (0.7 + 0.6 * h), x = x0 + (330 * Math.pow(f, 1.12) + 9 * Math.sin(tm * 0.21 + f * 9 + seed)) * big + (h - 0.5) * r * 0.4, y = y0 - (112 * Math.pow(f, 0.58) + 7 * Math.sin(f * 12 - tm * 0.16)) * big + (hash(j * 1.9 + seed) - 0.5) * r * 0.5, a = 0.46 * Math.pow(1 - f, 1.35) * smooth(f * 60);
      if (a < 0.01) continue; c.globalAlpha = a * 0.7; c.drawImage(dim, x - r * 0.9, y - r * 0.6, 2 * r, 1.6 * r); c.globalAlpha = a; c.drawImage(pale, x - r, y - r * 0.85, 2 * r, 1.5 * r); if (red > 0.05 && f < 0.2) { c.globalAlpha = red * 0.35 * (1 - f * 5); c.drawImage(hot, x - r, y - r * 0.6, 2 * r, 1.6 * r); }
    } c.globalAlpha = 1;
  }
  // [belongs to, its part of the picture, layer it stands in (0 behind, 1 in front)]
  const ROOMS = [[8, 'house', [770, 520, 270, 170], 1], [9, 'barn', [500, 550, 130, 90], 1], [7, 'jetty', [990, 620, 60, 40], 1], [11, 'village', [980, 530, 180, 90], 0], [13, 'cliffhome', [900, 500, 90, 70], 0]].map(([from, id, box, near]) => ({ from, id, box, near, cv: sheet(), key: '' }));
  function rooms(near, dusk) { const on = open.has('windows') ? dusk : 0; X.globalCompositeOperation = 'lighter'; for (const o of ROOMS) { if (o.near !== near || !open.has(o.id)) continue; const a = Math.max(on, play.lit(o.id)); if (a < 0.02) continue; if (o.id === 'cliffhome') flames(a); else keep(o, o.box, AREA[o.id][4], U, [U.toFixed(3), a * 50 | 0].join(), c => windows(c, a, o)); } X.globalCompositeOperation = 'source-over'; }
  // the homes in the cliff have no lamps but small fires: each opening glows by itself, and the rock round it with it
  function flames(dusk) {
    const f = AREA.cliffhome[4]; let all = 0, k = 0; MAPS.lights.forEach(([x, y, w, h, from], i) => { if (from !== 13) return; const a = smooth(dusk * 2.2 - 0.9 * hash(i * 4.1)); if (a < 0.02) return; const s = Math.min(1.25, flame(i * 0.4) * (0.8 + 0.2 * flame(i)) + 0.35 * play.lit('cliffhome')), ww = Math.max(0.9, w), hh = Math.max(1.2, h), px = PX(x, f); if (px < -60 * U || px > cw + 60 * U) return; all += s; k++;
      X.fillStyle = css([255, 128 + 44 * s, 44 + 34 * s], Math.min(0.95, 0.3 + 0.66 * s) * a); X.fillRect(px - ww * 0.8 * U, PY(y - hh), ww * 1.6 * U, hh * 1.9 * U); glow(px, PY(y + hh * 0.5), (3 + 2.6 * hh) * U * (0.8 + 0.3 * s), [255, 108, 36], 0.42 * a * s); });
    if (k) { all /= k; glow(PX(942, f), PY(544), 64 * U * (0.8 + 0.25 * all), [255, 104, 36], 0.2 * dusk * all, 0.7); }
  }
  function windows(c, night, o) {
    const lamp = (x, y, r, col, a, flat1) => { c.globalAlpha = Math.min(1, a); c.drawImage(blob(col), x - r, y - r * (flat1 || 1), 2 * r, 2 * r * (flat1 || 1)); c.globalAlpha = 1; }; c.globalCompositeOperation = 'lighter';
    MAPS.lights.forEach(([x, y, w, h, from], i) => { if (from !== o.from) return; const a = smooth(night * 2.2 - 0.9 * hash(i * 4.1)); if (a < 0.02) return; const ww = Math.max(0.9, w), hh = Math.max(1.2, h); c.fillStyle = css([255, 206, 124], 0.95 * a); c.fillRect(x - ww * 0.8, y - hh, ww * 1.6, hh * 1.9); lamp(x, y, 4 + 2 * hh, [255, 160, 74], 0.32 * a); });
    if (o.id === 'house') { lamp(900, 584, 88, [255, 150, 72], 0.12 * night, 0.5); lamp(905, 668, 92, [255, 150, 70], 0.3 * night, 0.3); } if (o.id === 'village') lamp(1068, 590, 70, [255, 156, 76], 0.3 * night, 0.26); if (o.id === 'jetty') lamp(1016, 640, 13, [255, 200, 120], 0.75 * night); if (o.id === 'barn') lamp(566, 606, 40, [255, 160, 84], 0.24 * night, 0.5);
  }
  let wetKey = '', skyNew = true; const acts = [];
  function lakeNow(sk) {
    const top = Math.max(0, Math.floor(PY(HY - 2))), tall = ch - top, q = fine * (cw * tall > 1.5e6 ? 0.7 : 1); if (tall < 2) return; const y0 = Math.max(0, oy), h = PY(HY) - y0; if (still && wetKey === stood && pace < 30 && (frames & 1) && water && water.ready()) { X.drawImage(water.last(), 0, top, cw, tall); return; } wetKey = stood;
    const fresh = skyNew || !still; if (fresh) { M.setTransform(1, 0, 0, 1, 0, 0); M.globalCompositeOperation = 'copy'; M.drawImage(canvas, 0, y0, cw, h, 0, 0, mir.width, mir.height); M.globalCompositeOperation = 'source-over'; skyNew = false; }
    if (water && water.lost()) again(); const day2 = 1 - st.night, got = water && water.draw({ fresh, acts: acts.slice(0, 2).map(a => [a.w[0], a.w[1], Math.max(0, tm - a.at), a.out ? clamp(1 - (tm - a.out) / 0.55) : 1]), w: cw * q, h: tall * q, left: -cx / U + MID, walk: cam.x, deep: DEEP, swell, foam: 0.55 + 0.4 * Math.min(1, swell), flat, air: airC, haze, top: UY(top), per: 1 / (U * q), t: tm, hue, wash, dark: gloom, night: st.night, sky: mir, shimmer: open.has('shimmer') ? 1 : 0, calm: calm(), move: 1 + 0.7 * WX.wind + 0.5 * WX.gust + 0.5 * WX.storm, rings: rings.map(r => { const f = (tm - r.at) / r.life; return [r.w[0], r.w[1], f * r.life * r.v, f < 0 || f > 1 ? 0 : (1 - f) * r.k]; }),
      sun: { x: (st.sun.x * cw - cx) / U + MID, col: st.sunCol, a: st.sun.up > 0 ? day2 * smooth((st.alt + 1) / 4) * (1 - 0.85 * st.cast) : 0 }, moon: { x: (st.moon.x * cw - cx) / U + MID, col: [196, 214, 255], a: st.moon.up > 0 ? 0.9 * st.moonLight : 0 } });
    if (got) { X.drawImage(got, 0, top, cw, tall); return; }
    X.save(); X.beginPath(); X.rect(0, top, cw, tall); X.clip(); X.translate(0, 2 * PY(HY)); X.scale(1, -1); X.drawImage(mir, 0, y0, cw, h); X.restore(); if (still2d) inLight(HY - 6, TALL, c => c.drawImage(still2d, PX(LEFT, 1), PY(MAPS.water / K), WIDE * U, still2d.height / MAPS.W * WIDE * U)); else { X.fillStyle = css(shade([40, 124, 186]), 0.8); X.fillRect(0, top, cw, tall); }
  }
  const shipAt = () => -260 + ((calm() ? 390 : tm * 1.1 + 380) % 760);
  function farShip() { if (!open.has('ship')) return; const s = sprite(D('ship'), 0.4), x = shipAt(), f = plane(SHIP_Y, 0); if (s) inLight(SHIP_Y - 34, SHIP_Y + 6, c => draw(c, s, PX(x, f), PY(SHIP_Y), 0.4, 1)); if (s && st.night > 0.2) { X.globalCompositeOperation = 'lighter'; for (const dx of [-14, -6, 2, 9]) glow(PX(x + dx, f), PY(SHIP_Y - 11), 7 * U, [255, 214, 140], 0.9 * st.night); X.globalCompositeOperation = 'source-over'; } }

  // The falling water: a band of streaks that goes down faster and faster, laid between the rocks it falls past.
  let fallCv = null;
  function pourDown(F) {
    if (!fallCv) { fallCv = sheet(48, 256); const c = fallCv.getContext('2d'); for (let i = 0; i < 230; i++) { const x = hash(i * 3.1) * 48, y = hash(i * 7.7) * 256, l = 18 + 70 * hash(i * 1.9), w = 0.7 + 2.2 * hash(i * 5.3) ** 2, a = 0.16 + 0.6 * hash(i * 2.7), blue = hash(i * 9.1) < 0.3; for (const o of [0, -256]) { const g = c.createLinearGradient(0, y + o, 0, y + o + l), q = blue ? '120,176,214' : '255,255,255'; g.addColorStop(0, `rgba(${q},0)`); g.addColorStop(0.6, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(x, y + o, w, l); } } }
    const f = AREA.falls[4], rows = F.length - 1; X.globalAlpha = 0.85 * (1 - 0.45 * st.night); for (const [v, k] of [[62, 1], [96, 0.72]]) for (let i = 0; i < rows; i++) { const [y, x, w] = F[i], d = F[i + 1][0] - y, s = ((i * i * 0.35 + i * 8 - tm * v * k * 1.6) % 224 + 224) % 224; X.drawImage(fallCv, k < 1 ? 6 : 0, s, 42, 30, PX(x - w * k, f), PY(y), 2 * w * k * U, (d + 0.4) * U); } X.globalAlpha = 1;
  }
  // ----- what lives on the land: the falling water, steam, the lights of the evening -----
  function alive(near, dusk) {
    const q = calm() ? 0 : 1, night = st.night, white = blob(shade([250, 253, 255])); if (near) { rooms(1, dusk); return; }
    if (open.has('falls') && MAPS.falls.length) {
      const F = MAPS.falls, rows = F.length - 1; X.lineCap = 'round'; if (!calm()) pourDown(F); for (let i = 0; i < 30; i++) { const f = (hash(i * 3.7) + q * tm * (0.34 + 0.14 * hash(i))) % 1, g = Math.pow(f, 1.35) * rows, a = F[Math.min(rows, g | 0)], u = hash(i * 9.2 + Math.floor(hash(i * 3.7) + tm * (0.34 + 0.14 * hash(i)))) * 1.8 - 0.9, b = F[Math.min(rows, (g | 0) + 2 + (f * 3 | 0))]; if (a[2] < 1) continue; X.strokeStyle = css(shade(hash(i * 5.1) < 0.24 ? [168, 208, 232] : [255, 255, 255]), 0.62 * smooth(f * 9) * smooth((1 - f) * 9)); X.lineWidth = (0.6 + 1.1 * hash(i * 2.3)) * U; X.beginPath(); X.moveTo(PX(a[1] + u * a[2], AREA.falls[4]), PY(a[0])); X.lineTo(PX(b[1] + u * b[2], AREA.falls[4]), PY(b[0])); X.stroke(); }
      const [fy, fx, fw] = F[rows]; for (let i = 0; i < 12; i++) { const f = (hash(i * 1.9) + q * tm * 0.13 * (0.6 + hash(i * 7))) % 1, r = (5 + 20 * f) * U, x = PX(fx + (hash(i * 4.4) * 2 - 1) * (fw + 8) * (0.5 + f), AREA.falls[4]), y = PY(fy + 2 - 22 * f); X.globalAlpha = 0.34 * Math.sin(Math.PI * f); X.drawImage(white, x - r, y - r * 0.8, 2 * r, 1.6 * r); } X.globalAlpha = 1;
    }
    if (open.has('spring')) for (let i = 0; i < 12; i++) { const f = (i / 12 + (q ? tm * 0.06 : 0.3)) % 1, h = hash(i * 3.3), r = (3 + 13 * f) * U, x = PX(466 + (h - 0.5) * 22 + 12 * f + 3 * Math.sin(tm * 0.6 + i), AREA.spring[4]), y = PY(560 - 34 * f); X.globalAlpha = 0.5 * Math.sin(Math.PI * Math.pow(f, 0.6)); X.drawImage(white, x - r, y - r, 2 * r, 2 * r); X.globalAlpha = 1; }
    rooms(0, dusk);
  }
  let flared = -99;
  function lavaNow() {
    const q = calm() ? 0 : 1, night = st.night; if (open.has('lava') && lava) { X.globalCompositeOperation = 'lighter'; const at = q * tm * 9 % STEPS24, i = at | 0, hot = Math.max(0, 1 - (tm - flared) / 5), one = lavaStep(i), two = lavaStep((i + 1) % STEPS24), box = [PX(1070, 0.67), PY(100), 260 * U, 180 * U]; X.globalCompositeOperation = night > 0.4 ? 'lighter' : 'source-over'; const a = 0.8 + 0.2 * night; if (one) { X.globalAlpha = a; X.drawImage(one, ...box); } if (two) { X.globalAlpha = a * (at - i); X.drawImage(two, ...box); } X.globalCompositeOperation = 'lighter'; if (hot > 0.02 || night > 0.05) { X.globalAlpha = Math.min(1, 0.6 * night + 0.5 * hot); X.drawImage(lava, ...box); } X.globalAlpha = 1; for (const [x, y, r, k] of [[1156, 150, 46, 0.5], [1190, 140, 40, 0.5], [1234, 152, 34, 0.36], [1180, 124, 90, 0.26]]) glow(PX(x, 0.67), PY(y), r * U, [255, 96, 36], k * night * (1 - q * 0.14 * Math.sin(tm * 0.9 + x))); X.globalCompositeOperation = 'source-over'; }
  }

  // ----- the whole picture -----
  let skyCv = null, skyWas = '', skyAt = 0, rustled = -99;
  function render() {
    if (!cw || !have || dead) return; frames++; date = nowFix || new Date(); let hour = hourFix; const w0 = whenFix && skyState({ place, now: date }); if (whenFix) hour = whenFix === 'rise' ? (+w0.rise || 6) + 0.25 : whenFix === 'set' ? (+w0.set || 18.5) - 0.2 : 22;
    try { weatherNow(); } catch (e) { WX = CALM; console.warn('class garden weather', e); } st = skyState({ place, now: date, hour, weather: real && !whenFix ? realDay(dayNumber(date), real.is) : null, air: WX }); if (st.moon.up > 0) st.moon = Object.assign({}, st.moon, { up: Math.pow(Math.min(1, st.moon.up), 0.6) });      // (a little higher than it is, so that the mountain does not hide it so long)
    washNow(); dir = st.wx && st.wx.wind > 0 ? -1 : 1; lean = calm() ? 0.2 : Math.min(1.5, 0.9 * WX.wind + WX.gust * gust(cam.x)); const bolt = calm() || WX.thunder < 0.05 ? null : lightning(tm); flash = { a: bolt ? bolt.a * WX.thunder : 0, x: bolt ? bolt.x : 0 }; const quiet2 = calm(), t = quiet2 ? 12 : tm, hy = PY(HY), q = quiet2 ? 0 : 1;
    const box = { w: cw, h: ch, hy, s: U, drift: cam.x * U * 0.3, below: 4 * U, run: -ran * 0.09, horizon: hy, top: 0, things: null }, more = { rest: 0, calm: quiet2, flash: flash.a, flashX: flash.x, noBeams: true }, dusk = Math.max(st.night, 0.8 * smooth((WX.storm - 0.3) / 0.4)); if (flash.a > 0.01) { const a = 0.07 * flash.a, w2 = 1 - (1 - wash) * (1 - a); hue = hue.map((v, i) => (v * wash * (1 - a) + [206, 216, 246][i] * a) / w2); wash = w2; } airNow();
    X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; const here = [cw, ch, cam.x.toFixed(1), oy].join(); still = here === stood && !flat && running; stood = here; const skyKey = still && flash.a < 0.01 ? here + hour : '', nowS = performance.now();      // (while the view stands still the sky is kept for a moment, and the mountain with the clouds before it too: see scene.js)
    if (skyKey && skyKey === skyWas && nowS - skyAt < 125) { X.globalCompositeOperation = 'copy'; X.drawImage(skyCv, 0, 0); X.globalCompositeOperation = 'source-over'; }
    else {
      X.fillStyle = css(st.hor); X.fillRect(0, 0, cw, ch); X.save(); sky.draw(X, st, box, t, Object.assign({ under: true }, more)); X.restore();
      skyWas = skyKey; if (skyKey) { if (!skyCv) skyCv = sheet(); if (skyCv.width !== cw || skyCv.height !== ch) { skyCv.width = cw; skyCv.height = ch; } const k = skyCv.getContext('2d'); k.globalCompositeOperation = 'copy'; k.drawImage(canvas, 0, 0); skyAt = nowS; } skyNew = true;
    }
    X.save(); sky.streak(X, t); sky.over(X, st, box, t, skyNew ? more : Object.assign({ quiet: true }, more)); sky.bow(X, st, box, t, more); X.restore();      // the heaped clouds are laid anew in every picture: kept for a moment they would move by jerks
  const high = flat ? 0 : clamp(0.95 * (1 - WX.storm) * (1 - 0.6 * WX.fog)) * (1 - 0.3 * st.night); if (high > 0.02) { X.save(); sky.before(X, PX(620, 0.5), PY(236), U * 0.8, cw, high, true); X.restore(); X.setTransform(1, 0, 0, 1, 0, 0); }      // some clouds pass behind the summit, others (further down) before it
    falls.behind(X, V, hy + 3 * U); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
    nightNow(dusk); heavens(); lakeNow(); X.setTransform(1, 0, 0, 1, 0, 0);
    const come = land ? smooth((performance.now() - born) / 900) : 0;
    if (land) { light(); farShip(); X.globalAlpha = come;
      const E = env(), low = flat ? 0 : clamp(1.04 * (1 - WX.storm) * (1 - 0.7 * WX.fog)) * (1 - 0.25 * st.night), clouds = c => { c.save(); c.beginPath(); c.rect(0, 0, cw, PY(440)); c.clip(); sky.before(c, PX(1480, 0.72), PY(368), U * 1.12, cw, low * come); c.restore(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; };
      if (low > 0.02) {
        layers(0, 0, kept[0]); X.globalAlpha = 1; if (come > 0.9) { lavaNow(); play.draw(X, 0, E); }
        clouds(X);
        X.globalAlpha = come; layers(1, 2, kept[1]);
      } else { layers(0, 0, kept[0]); if (!flat) layers(1, 2, kept[1]); X.globalAlpha = 1; if (come > 0.9) { lavaNow(); play.draw(X, 0, E); } } X.globalAlpha = 1; if (come > 0.9) alive(0, dusk); banks(0, 2); X.globalAlpha = come; layers(3, 3, kept[2]); X.globalAlpha = 1; if (come > 0.9) alive(1, dusk); }
    try { sky.bloom(X, st, box, t, more); } catch (e) { /* none */ } X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.setTransform(1, 0, 0, 1, 0, 0);
    // what floats, far to near
    const lights = [], soft = Math.min(1, Math.sqrt(14 / Math.max(1, lamps.length))), all = lamps.map(b => { const p = whereLamp(b); return { y: p.y, b, p }; }); let boat = null; if (open.has('fishing')) { const [x, y] = roam(); all.push(boat = { y, x }); } all.sort((a, b) => a.y - b.y);
    if (land && come > 0.5 && all.length) {
      // first their own pictures in the water
      X.globalAlpha = 1; inLight(all[0].y - 4, TALL, c => { for (const o of all) { const s = o.b ? sprite(D('lantern', { hue: o.b.hue }), 1) : sprite(D('fishing', { seed: 2 }), 0.62); if (!s) continue; const k = o.b ? depth(o.y) : 0.62, x = PX(o.b ? o.p.x : o.x, afloat(o.y)), y = PY(o.y + (o.b ? 0 : 2)), z = k * U / s.res; if (x < -80 * U || x > cw + 80 * U) continue; c.save(); c.setTransform(z, 0, (q * 0.03 * Math.sin(tm * 1.3 + x * 0.01)) * z, -0.8 * z, x, y); c.globalAlpha = (o.b ? 0.36 : 0.5) * (o.b ? o.p.a : 1); c.drawImage(s.cv, s.x0 * s.res, s.y0 * s.res); c.restore(); c.globalAlpha = 1; } });
      inLight(all[0].y - 80, TALL, c => { for (const o of all) {
        if (!o.b) { const s = sprite(D('fishing', { seed: 2 }), 0.62), f = afloat(o.y); if (s) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'rgba(12,50,84,.34)'; c.beginPath(); c.ellipse(PX(o.x, f), PY(o.y + 1.5), 38 * U, 4 * U, 0, 0, TAU); c.fill(); draw(c, s, PX(o.x, f), PY(o.y + q * 0.8 * Math.sin(tm * 0.8)), 0.62, 1, q * 0.018 * Math.sin(tm * 0.63)); lights.push([PX(o.x + 12, f), PY(o.y - 28), 22 * U, [255, 200, 120], 0.55 * st.night]); } continue; }
        const { p, b } = o, k = depth(p.y), s = sprite(D('lantern', { hue: b.hue }), 1); if (!s || p.a <= 0) continue; const x = PX(p.x, afloat(p.y)), y = PY(p.y + p.bob * k); if (x < -40 * U || x > cw + 40 * U) continue; draw(c, s, x, y, k, p.a, p.tilt); lights.push([x, y - 10 * k * U, (44 + 40 * b.glow) * k * U, HUES[b.hue][1], p.a * ((0.16 + 0.58 * st.night) * soft + 0.45 * b.glow), y + 6 * k * U, k]);
      } });
      X.globalCompositeOperation = 'lighter'; const lift = 1 + 0.8 * spark;
      for (const [x, y, r, col, a, foot, k] of lights) { glow(x, y, r, col, Math.min(0.95, a * lift)); if (foot && st.night > 0.05) for (let i = 0; i < 6; i++) { const f = i / 6, dx = q * Math.sin(tm * 2.2 + i * 1.4 + x) * (1 + 3 * f) * U * k; X.fillStyle = css(col, a * 0.5 * (1 - f) * (0.2 + 0.8 * st.night)); X.beginPath(); X.ellipse(x + dx, foot + i * 6 * k * U, (8.5 - 4 * f + 1.5 * Math.sin(tm * 3 + i * 2.2)) * k * U, 1.7 * k * U, 0, 0, TAU); X.fill(); } }
      X.globalCompositeOperation = 'source-over';
    }
    if (land) { play.draw(X, 1, env()); extras(); X.globalAlpha = come; const f = flat ? 1 : deep(1.2), end = MID + reach() * f + cw / U / 2; const foot = PY(912), hit = Math.max(0, 1 - (tm - rustled) / 2.3), G = windAt(FX), lean2 = calm() ? 0 : dir * Math.min(2.2, blow()) * (0.006 + 0.036 * G + (0.005 + 0.013 * G) * Math.sin(tm % 4000 * 1.75 - FX * dir * 0.012)) + 0.05 * hit * hit * Math.sin(tm * 6.5); X.setTransform(1, 0, -lean2, 1, lean2 * foot, 0); X.drawImage(litFront, cx + (FX - MID + Math.max(0, end - FX - FW) - cam.x * f) * U, PY(680), FW * U, 220 * U); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; } banks(4, 5); try { falls.front(X, V, []); } catch (e) { console.warn(e); } X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; void q;
  }
  // sparks, petals on the wind, fireflies at night
  function extras() {
    const night = st.night; X.globalCompositeOperation = 'lighter';
    if (night > 0.3 && !calm()) for (let i = 0; i < 26; i++) { const a = Math.pow(Math.max(0, Math.sin(tm * 0.8 + i * 2.3)), 2) * 0.7 * night, u = hash(i * 1.3), [x0, y0] = i % 3 ? [300 + 350 * u, 668 - 46 * u] : [790 + 250 * u, 616 + 18 * hash(i)]; if (a > 0.02 && !/winter|snow/.test(sea)) glow(PX(x0 + 16 * Math.sin(tm * 0.3 + i), i % 3 ? 0.84 : 0.82), PY(y0 - 14 * hash(i * 3.1) + 6 * Math.sin(tm * 0.5 + i * 1.7)), 6 * U, [214, 250, 140], a); }
    for (const m of motes) { const f = (tm - m.at) / m.life; if (f < 0 || f > 1) continue; glow(PX(m.x + m.vx * f * m.life, m.f), PY(m.y + m.vy * f * m.life + 22 * f * f), m.r * U, m.col, (1 - f) * 0.9); } X.globalCompositeOperation = 'source-over';
  }
  const burst = (x, y, col, count, f) => { for (let i = 0; i < count; i++) { const a = hash(tm + i * 3.3) * TAU, v = 12 + 44 * hash(tm * 2 + i); motes.push({ x, y, f: f || 0.82, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 16, at: tm, life: 0.9 + hash(i + tm), r: 6 + 6 * hash(i * 2 + tm), col }); } };
  // where on the lake a point of the picture lies (the same camera as the painting)
  const onLake = (x, y, sea1) => { const { at, F, rt, up, foc } = MAPS.cam, level = sea1 ? 0 : MAPS.cam.level, a = (x - MID) / 900, b = (450 - y) / 900, d = [0, 1, 2].map(i => F[i] * foc + rt[i] * a + up[i] * b), k = (level - at[1]) / Math.min(d[1], -1e-4); return [at[0] + d[0] * k, at[2] + d[2] * k]; };
  const ring = (x, y, k) => { rings.push({ w: onLake(x, y), v: 9 + 8 * (1 - depth(y)), at: tm, life: 3.2, k }); if (rings.length > 4) rings.shift(); };

  function tick(dt) {
    if (!calm()) { tm += dt; ran += dir * dt * (26 * WX.wind + 60 * WX.gust * gust(cam.x)); } else if (rings.length || motes.length) tm += dt;
    if (cam.to != null && calm()) { cam.x = cam.to; cam.to = null; } else if (cam.to != null) { const d = cam.to - cam.x; cam.x += clamp(d * 2, -230, 230) * dt; if (Math.abs(d) < 0.6) cam.to = null; } else if (Math.abs(cam.v) > 2 && !drag) { cam.x += cam.v * dt; cam.v *= Math.exp(-dt * 3.4); }
    breath = Math.max(0, breath - dt / 3.4); breeze += (breath - breeze) * Math.min(1, 2.2 * dt); lap = Math.max(0, lap - dt / 5); for (let i = acts.length; i--;) if (tm - acts[i].at > 8 || (acts[i].out && tm - acts[i].out > 0.55)) acts.splice(i, 1); for (let i = shakes.length; i--;) if (tm - shakes[i].at > 2.6) shakes.splice(i, 1); if (st) play.step(dt, tm, env(), rocks, swell); if (opts.tour && !calm()) cam.x = Math.sin(tm * 0.035) * reach(); limit(); spark = Math.max(0, spark - dt / 5);
    for (const b of boats) { b.glow = Math.max(0, b.glow - dt / 3); if (Math.abs(b.vx) + Math.abs(b.vy) < 0.05) continue; const nx = b.dx + b.vx * dt, ny = b.dy + b.vy * dt; if (free(b.x + nx, b.y + ny)) { b.dx = nx; b.dy = ny; } else { b.vx *= -0.35; b.vy *= -0.35; } const slow = Math.exp(-dt * 0.55); b.vx *= slow; b.vy *= slow; }      // a pushed lantern drifts on and stays where it comes to rest, anywhere on the open water (it bumps softly off the shore)
    for (let i = rings.length; i--;) if (tm - rings[i].at > rings[i].life) rings.splice(i, 1); for (let i = motes.length; i--;) if (tm - motes[i].at > motes[i].life) motes.splice(i, 1);
    render();
  }
  let stirred = 0, dozing = false, fine = [1, 0.7, 0.5][remembered.get('lake')] || 1, slowly = 0, timed = 0;             // fine: how finely the water is worked out; a phone that cannot keep up gets less of it
  const restful = () => ({ calm: calm() && !rings.length && !motes.length, dozing, tour: !!opts.tour }), stir = () => { stirred = performance.now(); turns.kick(); };
  let pace = 0, paceWas = 0, flow = 1;
  function paceNow() {
    const now = performance.now(), goes = drag || cam.to != null || Math.abs(cam.v) > 2; if (goes || fresh.size || (ground && ground.growing()) || rings.length) stirred = now;
    if (document.hidden) return (pace = ASLEEP);      // (nobody sees it: no picture is even asked for; rest.js wakes it when the app is back)
    const p = restPace(now - stirred, restful());
    return (pace = (missing || !land) && p !== ASLEEP ? 33.3 : goes ? 0 : p);      // (while pictures are still coming, thirty a second; left alone, it falls asleep even then)
  }
  // A phone that cannot keep up gets thirty even pictures a second; if that is still too much, the water is worked out less finely.
  function loop(now, slow) {
    if (!running || dead) return; let dt = (now - last) / 1000; last = now; if (document.hidden) return;
    if (paceWas !== pace) { paceWas = pace; slowly = timed = 0; } else if (!slow && !missing && land && dt < 0.2 && pace && pace < 40) { timed++; slowly += dt; if (timed >= 50) { const avg = slowly / timed; if (pace < 30) { if (avg > 0.0235) strength.tired(); } else if (avg > 0.045 && fine > 0.5) { fine = fine > 0.8 ? 0.7 : 0.5; remembered.set('lake', fine > 0.6 ? 1 : 2); } slowly = timed = 0; } }
    dt = Math.min(0.1, dt); tick(dt * (flow += clamp(wind(performance.now() - stirred, restful()) - flow, -dt * 0.4, dt * 3)));      // (the wind dies down before the scene rests)
  }  const turns = createTurns({ draw: loop, pace: paceNow, wake: () => stir() });

  // ----- the finger -----
  const HOLD = 0.9; let drag = null; const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * dpr, (e.clientY - r.top) * dpr]; };
  let frontMask = null, frontOf = '';
  // is it one of the plants right before us? (their own picture says so)
  function frontHit(px, py) {
    if (!front) return false; if (frontOf !== shown + front.width) { frontOf = shown + front.width; const cv = sheet(FW / 4, 55), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(front, 0, 0, cv.width, 55); frontMask = { d: c.getImageData(0, 0, cv.width, 55).data, w: cv.width }; }
    const f = flat ? 1 : deep(1.2), e = MID + reach() * f + cw / U / 2, x = (px - cx) / U + cam.x * f + MID - Math.max(0, e - FX - FW) - FX, y = UY(py) - 680, i = x / 4 | 0, j = y / 4 | 0; return x > 0 && y > 0 && i < frontMask.w && j < 55 && frontMask.d[(j * frontMask.w + i) * 4 + 3] > 110;
  }
  function tap(px, py) {
    const y = UY(py), xw = UX(px, afloat(y)), xa = UX(px, AIRY), tell = o => { if (opts.onTap) opts.onTap(Object.assign({ x: px / dpr, y: py / dpr }, o)); };
    for (const b of lamps.slice().reverse()) { const p = whereLamp(b), k = depth(p.y), x = UX(px, afloat(p.y)); if (p.a > 0.5 && Math.abs(x - p.x) < 13 * k + 7 && y < p.y + 8 && y > p.y - 26 * k - 6) { b.glow = 1; b.vx += (p.x > x ? 1 : -1) * 14; b.vy -= 5; ring(p.x, p.y, 0.8); burst(p.x, p.y - 12 * k, HUES[b.hue][1], 9, afloat(p.y)); tell({ type: 'lantern', hue: b.hue }); return 'lantern'; } }
    const hit = (id, f) => { const x = UX(px, f); if (!calm() && play.has(id)) play.tap(id, x, y, f, env()); else burst(x, y, [255, 226, 150], 12, f); tell({ type: 'thing', id }); return id; };
    if (open.has('fishing')) { const [bx, by] = roam(), f = afloat(by); if (Math.abs(UX(px, f) - bx) < 42 && y > by - 62 && y < by + 8) { ring(bx, by, 1); if (tm - sail > 16) sail = tm; return hit('fishing', f); } }
    if (open.has('balloons')) for (const [bx, by, k, h] of BALLOONS) { const up = 62 * bell(lift[h], 13); if (Math.abs(xa - bx) < 40 && y > by - up - 160 * k - 14 && y < by - up + 16) { if (tm - lift[h] > 13) lift[h] = tm; return hit('balloons', AIRY); } }
    if (open.has('plane')) { const p = planeAt(); if (p && Math.abs(xa - p[0]) < 34 && Math.abs(y - p[1]) < 26) { if (tm - looped > 2.4) looped = tm; return hit('plane', AIRY); } }
    const tell0 = (id, x, f, more) => { if (!calm()) play.tap(id, x, y, f, Object.assign(env(), more)); tell({ type: 'sky' }); return id; };
    if (frontHit(px, py)) { rustled = tm; return tell0('front', UX(px, flat ? 1 : 1.2), flat ? 1 : 1.2); }
    if (open.has('ship') && Math.abs(y - SHIP_Y) < 22) { const f = plane(SHIP_Y, 0), x = UX(px, f); if (x < 460 && Math.abs(x - shipAt()) < 40) return hit('ship', f); }
    if (open.has('smoke') && y < 112 && Math.abs(UX(px, 0.67) - 1200) < 54 && !pick(px, y)) return hit('smoke', 0.67);
    const on = pick(px, y);
    if (on) {
      // a thing the class has opened stands there (the nearest one, and only where its own part of the land is); else a plant, sand, grass, rock or snow
      let best = null, near = 1; for (const id of Object.keys(AREA)) { if (!open.has(id) || /^(shimmer|windows|smoke)$/.test(id)) continue; const [ax, ay, w, h, f] = AREA[id], d = Math.max(Math.abs(on.x - ax) / (w + 4), Math.abs(y - ay) / (h + 4)); if (d >= near || Math.abs(on.f - f) > 0.07) continue; if (on.high > 3.5 && d > 0.55 && !/^(flowers|falls)$/.test(id)) continue; if (id === 'path' && on.is !== 'sand') continue; if (id === 'lava' && on.is !== 'lava') continue; if (id === 'flowers' && on.is !== 'trees' && on.is !== 'grass') continue; if (id === 'falls' && Math.abs(on.x - 1409) > 34) continue; near = d; best = id; }
      if (!open.has('lava') && on.is === 'lava') on.is = 'avalanche'; if (!calm() && on.high > 0.6 && (!best || /^(flowers|fields|falls|walls|path|spring)$/.test(best))) shake(on.x, y - on.high * 0.2, (16 + on.high) * (0.5 + 0.5 * big()), big());
      if (best === 'lava' || (!best && on.is === 'lava')) { flared = tm; return hit('lava', on.f); }
      if (best === 'rowboat') { rocked = tm; ring(1046, 651, 0.9); } if (best === 'jetty') ring(1013, 656, 0.9); if (best === 'bridge') ring(292, 712, 0.5);
      if (best) return hit(best, on.f); if (on.is === 'sand') lap = 1; return tell0(on.is, on.x, on.f, { high: on.high, leaf: on.col });
    }
    if (shoreAt(xw, y) >= 0) { const x = xw; ring(x, y, 1.25); for (const b of boats) { const p = whereLamp(b), d = Math.hypot(p.x - x, (p.y - y) * 2); if (d < 170) { const q = (1 - d / 170) * 46; b.vx += (p.x - x) / (d + 8) * q; b.vy += (p.y - y) / (d + 8) * q * 0.6; b.glow = Math.max(b.glow, 0.5 * (1 - d / 170)); } } tell({ type: 'water' }); return 'water'; }      // (one ring, and the lanterns near it rock)
    const xs = UX(px, plane(y, 0)); if (y > HY + 6 && (seaAt(xs, y) || xw < 420)) { if (!calm()) { if (acts.length > 1) { const old = acts[0]; if (!old.out) old.out = tm; if (acts.length > 2) acts.pop(); acts.push({ w: onLake(xs, y, true), at: tm + 0.6 }); } else acts.push({ w: onLake(xs, y, true), at: tm }); } tell({ type: 'sky' }); return 'sea'; }      // (a great wave that rolls in; two at most: the older one melts first. Nothing else of the sea changes, or all of it would jump)
    if (y > HY) { tell({ type: 'sky' }); return 'none'; }    const near2 = (b, r) => b.up > 0 && Math.hypot(px - b.x * cw, py - (PY(HY) - b.up * PY(HY) * 0.9)) < r * U;
    if (st.moon.show > 0.3 && st.moon.lit > 0.03 && st.night > 0.2 && near2(st.moon, 34)) { if (!calm()) play.tap('moon', px / U, py / U); tell({ type: 'say', text: moonWords() }); return 'moon'; }
    if (st.sun.up > 0 && near2(st.sun, 34)) { if (!calm()) play.tap('sun', px / U, py / U); tell({ type: 'sky' }); return 'sun'; }
    if (!calm()) { if (st.night > 0.5 && y < 300) play.tap('star', px / U, py / U); else { breath = 1; play.tap('breeze', 0, y, 0.85, env()); } }
    tell({ type: 'sky' }); return 'sky';
  }
  function moonWords() { const p = st.moon.phase, lit = Math.round(st.moon.lit * 100), n = Math.round(((0.5 - p + 1) % 1) * 29.53), name = lit > 97 ? 'a full moon' : lit < 4 ? 'a new moon' : Math.abs(lit - 50) < 7 ? (p < 0.5 ? 'the first quarter' : 'the last quarter') : (p < 0.5 ? 'growing' : 'shrinking') + ', ' + lit + '% lit'; return `The moon tonight: ${name}.` + (lit > 97 ? ' The sea goes high.' : n === 1 ? ' Full moon tomorrow.' : `  Full moon in ${n} days.`.replace('  ', ' ')); }
  const down = e => { if (opts.still) return; stir(); const [x, y] = at(e); drag = { id: e.pointerId, x, y, x0: x, y0: y, cam: cam.x, t: performance.now(), far: false, px: x }; cam.v = 0; cam.to = null; try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* fine */ } };
  const move = e => { if (!drag || e.pointerId !== drag.id) return; const [x, y] = at(e), now = performance.now(); if (Math.hypot(x - drag.x0, y - drag.y0) > 9 * dpr) drag.far = true; if (drag.far) { cam.x = drag.cam - (x - drag.x0) / U * HOLD; limit(); const dt = Math.max(8, now - drag.t) / 1000; cam.v = clamp(lerp(cam.v, -(x - drag.px) / U / dt * HOLD, 0.4), -560, 560); drag.px = x; drag.t = now; } };
  const up = e => { stir(); if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.far) { cam.v = 0; tap(d.x0, d.y0); } else if (performance.now() - d.t > 90) cam.v = 0; };
  const wheel = e => { stir(); e.preventDefault(); cam.to = null; cam.x += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.45; limit(); }, key = e => { const s = { ArrowLeft: -160, ArrowRight: 160 }[e.key]; if (s) { stir(); cam.to = clamp((cam.to == null ? cam.x : cam.to) + s, -reach(), reach()); e.preventDefault(); } };
  if (!opts.still) { canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', () => { drag = null; }); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('keydown', key); }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => resize()) : null; if (ro && host) ro.observe(host);
  const lost = () => { for (const s of sprites.values()) release(s.cv); sprites.clear(); blobs.clear(); full = land = front = lit = litFront = null; shown = ''; for (const o of kept) o.key = ''; skyWas = ''; skyAt = 0; for (const o of ROOMS) o.key = ''; smoky.key = ''; cw = 0; resize(); paint(); }; canvas.addEventListener('contextrestored', lost);
  // the app goes to the background: the kept sheets give their memory back, and come again with the next picture
  const away = () => { if (!document.hidden) return; for (const o of kept) { o.cv.width = o.cv.height = 1; o.key = ''; } if (skyCv) { skyCv.width = skyCv.height = 1; } skyWas = ''; }; document.addEventListener('visibilitychange', away);

  const hex = c => '#' + c.map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  return {
    set(o) {
      stir();
      if ('sky' in o) place = o.sky && isFinite(+o.sky.lat) && isFinite(+o.sky.lon) ? { lat: +o.sky.lat, lon: +o.sky.lon } : null; if ('season' in o) seaFix = o.season || null;
      if ('now' in o) nowFix = o.now || null;      // (another day, for trying things out)
    if ('hour' in o) hourFix = o.hour == null ? null : +o.hour; if ('when' in o) whenFix = /^(rise|set|night)$/.test(o.when) ? o.when : null; if ('real' in o) { real = o.real || null; wxAt = -1e9; } if ('event' in o) { force = o.event && typeof o.event === 'object' ? o.event : null; wxAt = -1e9; }      // (event: for trying out a kind of weather, as in scene.js)
           // the clouds truly over the class's place (real-sky.js)
      if ('n' in o) { const was = open; n = Math.max(0, Math.floor(+o.n || 0)); open = new Set(lakeOf(n).open.map(s => s.id)); if (have) for (const id of open) if (!was.has(id)) { const a = AREA[id] || { fishing: FISHING, balloons: BALLOONS[0], ship: [200, SHIP_Y], plane: [800, 230] }[id]; if (a) { const f = AREA[id] ? AREA[id][4] : id === 'fishing' ? afloat(FISHING[1]) : AIRY; cam.to = clamp((a[0] - MID) / deep(f), -reach(), reach()); burst(a[0], a[1] - 20, [255, 222, 130], 40, f); } spark = 1; } }
      if ('day' in o) { const before = new Set(boats.map(b => b.i + '.' + b.hue)), first = !have; day = o.day && typeof o.day === 'object' ? o.day : {}; layLamps(); if (!first && !calm()) { let k = 0; for (const b of boats) if (!before.has(b.i + '.' + b.hue)) fresh.set(b.i + '.' + b.hue, tm + 0.35 * k++); } }
      seasonNow(); have = true; if (!cw) resize(); paint(); if (!running) render();
    },
    // the last k lanterns come from the shore again: what the class did since this student was last here
    // (it waits for the painting, but not for ever: offline it may never come)
    arrive(k) { stir(); const until = performance.now() + 120000; const go = () => { if (dead || calm()) return; if (!info || !land) { if (performance.now() < until) setTimeout(go, 200); return; } boats.slice(-Math.min(k, 20)).forEach((b, i) => fresh.set(b.i + '.' + b.hue, tm + 0.6 + 0.4 * i)); }; go(); },
    look(o) { cam.to = null; cam.v = 0; cam.x = +o.x || 0; limit(); stir(); }, go(x) { cam.to = clamp(x, -reach(), reach()); stir(); },
    doze(on) { if (dozing === !!on) return; dozing = !!on; stir(); }, _pace: () => pace,
    start() { if (running || dead) return; running = true; last = stirred = performance.now(); turns.start(); }, stop() { running = false; turns.stop(); }, resize,
    destroy() { if (dead) return; dead = true; running = false; turns.stop(); if (ro) ro.disconnect(); canvas.removeEventListener('contextrestored', lost); document.removeEventListener('visibilitychange', away); for (const s of sprites.values()) release(s.cv); sprites.clear(); if (water) water.destroy(); if (ground) ground.destroy(); falls.clear(); for (const cv of [canvas, layer, mir, flat ? land : null, front, lit, litFront, still2d, smoky.cv, ...ROOMS.map(o => o.cv), ...kept.map(o => o.cv), skyCv]) if (cv) cv.width = cv.height = 1; full = null; },
    dark: () => (st ? st.night : null), edges: () => { if (!st) return null; return [hex(st.top), hex(shade([36, 112, 176]))]; },
    painted: () => frames > 3 && !missing && !!land, _tap: (x, y) => tap(x * dpr, y * dpr), _stats: () => ({ frames, missing, sprites: sprites.size, cam: cam.x, U, size: [cw, ch], lamps: lamps.length, open: [...open], shown, sea, water: !!(water && water.ready()), fine, flat, reach: reach() }), _weather: () => Object.assign({ dir, flash: flash.a, haze }, WX), _at: (x, y, f) => [PX(x, f || 0.82) / dpr, PY(y) / dpr],
  };
}
