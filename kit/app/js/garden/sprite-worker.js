// The helper that paints the garden's pictures beside the page, so that the page itself never has to wait
// (sprite.js, `ask`). The drawings are the same files; here a "canvas" is one that is never shown.
self.document = { createElement: () => new OffscreenCanvas(1, 1) };
// All of it is painted in ordinary memory. On the graphics chip a lawn, with its thousands of strokes, would keep that chip busy
// for a tenth of a second, and the page, which shows its pictures through the same chip, would stand still meanwhile.
{ const get = OffscreenCanvas.prototype.getContext; OffscreenCanvas.prototype.getContext = function (kind, o) { return get.call(this, kind, Object.assign({ willReadFrequently: true }, o)); }; }
const FILES = { './plants.js': ['drawPlant', 'drawFlowers'], './palace.js': ['drawHouse'], './build.js': ['drawLantern', 'drawFountain', 'drawFeature'], './builds.js': ['drawBuild', 'drawPot'], './wild.js': ['drawWild'], './back.js': ['drawKiosk'], './lake-art.js': ['drawLake'] };
const art = {}; let tools = null, far = null, finely = null, lands = null, ground = null, paintBack = null, falls = null;
// A large picture goes to the page in strips, which are laid down one in a frame: all at once it would be a jerk.
const STRIP = 300000;
function strips(cv) { const n = Math.ceil(cv.width * cv.height / STRIP), out = [], h = Math.ceil(cv.height / n); for (let y = 0; y < cv.height; y += h) { const p = new OffscreenCanvas(cv.width, Math.min(h, cv.height - y)); p.getContext('2d', { willReadFrequently: true }).drawImage(cv, 0, -y); out.push(p.transferToImageBitmap()); } return out; }
const snowy = async (sp, how) => { if (!falls) falls = (await import('./weather-paint.js')).createWeather(); return falls.snowOf(sp, ...how).transferToImageBitmap(); };
let begun = null; const ready = () => begun || (begun = load()); const load = async () => { try { await loadAll(); } catch (e) { postMessage({ none: true }); throw e; } };
const loadAll = async () => {
  const t = new OffscreenCanvas(2, 2).getContext('2d'); if (!t) throw new Error('no canvas');
  far = await import('./views.js'); tools = await import('./sprite.js'); lands = (await import('./ground.js')).createGround; tools.inHelper();
  for (const f of Object.keys(FILES)) { const m = await import(f); for (const k of FILES[f]) art[k] = m[k]; if (m.finely) finely = m.finely; if (m.paintBack) paintBack = m.paintBack; }
};
function draw(name, c, a, b) { c.save(); try { return tools.TWO[name] ? art[name](c, a, b) : art[name](c, a); } finally { c.restore(); } }
// ----- pictures kept on the phone (kept.js): looked for first, and kept after they were painted -----
let kept = null; const keeps = self.name === 'keeps' ? import('./kept.js').then(m => { kept = m; }, () => {}) : null;
const copy = p => { const cv = new OffscreenCanvas(p.width, p.height); cv.getContext('2d').drawImage(p, 0, 0); return cv; };
const SIDE = ['cv', 'mask', 'white'];
// Sends a picture to the page. big: a canvas that goes in strips; otherwise sp.cv and its companions go as they are.
function send(id, sp, big, key) {
  const pics = {}, all = [];
  if (key) { if (big) pics.big = big; for (const n of SIDE) if (sp[n]) pics[n] = copy(sp[n]); }
  const o = Object.assign({}, sp); for (const n of SIDE) if (sp[n]) { delete o[n]; all.push(sp[n]); }
  if (big) { sp.strips = strips(big); sp.w = big.width; sp.h = big.height; all.push(...sp.strips); }
  postMessage({ id, sp }, all); if (key) kept.keep(key, o, pics);
}
// Many pictures at once. They go to the page as copies; the canvases themselves are kept.
function many(id, o, pics, key) {
  const out = {}, all = []; for (const n of Object.keys(pics)) if (!n.endsWith('#png')) { const cv = pics[n]; all.push(out[n] = (key ? copy(cv) : cv).transferToImageBitmap()); }
  postMessage({ id, sp: Object.assign({}, o, { pics: out }) }, all); if (key) kept.keep(key, o, pics);
}
// The palace as last raised here: its shapes stay, for the sun.
const had = new Map();
async function raised(p, res) {
  const K = await import('./palace-kit.js'), name = JSON.stringify(p), old = had.get(name); if (old && res != null) return old;
  const keep1 = v => { had.set(name, v); while (had.size > 7) had.delete(had.keys().next().value); };
  if (res != null && kept) { const got = await kept.find(kept.keyOf({ palace: p }, res)); if (got) { const v = { K, S: null, shapes: K.shapesFrom(got.o.walls, got.pics) }; keep1(v); for (const n of Object.keys(got.pics)) got.pics[n].close(); return v; } }
  const raise = p.of ? (await import('./solids.js')).SOLIDS[p.of].raise : (await import('./palace-parts.js')).raise, S = K.createSet(p.res); for (const run of [raise(S, p.st, p.look), S.solve()]) while (!run.next().done);
  const v = { K, S, shapes: new Map([...S.walls].map(([n, w]) => [n, w.kit.geo])) }; keep1({ K, S: null, shapes: v.shapes }); return v;
}let lane = Promise.resolve();                                            // (the palace and its sun one after the other)
onmessage = e => { const j = e.data.job; if (j.palace || j.sun) lane = lane.then(() => handle(e)); else handle(e); };
const handle = async e => {
  const { id, job, res } = e.data;
  try {
    if (job.tidy) { if (keeps) { await keeps; if (kept) kept.tidy(); } return; }
    // (the phone has the pictures already: then the drawings are fetched later, when the garden is open)
    if (job.warm && keeps) { await keeps; if (kept && await kept.some()) { postMessage({ id, sp: null }); setTimeout(() => ready().catch(() => {}), 9000); return; } }
    let key = '';
    if (keeps && !job.warm && !job.snow) {
      await keeps; if (kept) { kept.later(); key = kept.keyOf(job, res); const got = job.sun ? null : await kept.find(key); if (got && (job.palace || job.sky)) { const all = Object.values(got.pics); postMessage({ id, sp: Object.assign({}, got.o, { pics: got.pics }) }, all); return; }
      if (got) { const { big, ...more } = got.pics; send(id, Object.assign({}, got.o, more), big || null, ''); if (big) big.close(); return; } }
    }
    if (job.sky) {                                                       // one layer of the day's clouds (clouds.js): masks, and a few plain numbers
      const C = await import('./clouds.js'), all = C.layerOf(job.sky, job.s, job.amount), o = {}, pics = {}; for (const n of Object.keys(all)) if (all[n] && all[n].getContext) pics[n] = all[n]; else o[n] = all[n];
      many(id, { o }, pics, key); return;
    }
    if (job.palace) {                                                    // the walls of the palace (palace-kit.js)
      const set = await raised(job.palace, null), { walls, pics } = set.K.packSet(set.S); many(id, { walls }, pics, key); return;
    }
    if (job.sun) {                                                       // the sun's shadows on them, from one side
      const set = await raised(job.sun, res), pics = {}; for (const [n, g] of set.shapes) { const run = set.K.sunOn(g, job.x, job.up); let r; do r = run.next(); while (!r.done); pics[n] = r.value; }
      many(id, {}, pics, ''); return;
    }
    await ready(); if (job.warm) { postMessage({ id, sp: null }); return; }
    if (job.land) {                                                      // one land of the garden (ground.js)
      if (!ground) ground = lands({ stream: job.stream });
      send(id, {}, ground.take(job.land, job.Q), key); return;
    }
    if (job.range) {                                                     // one range of the country beyond the walls (views.js; air.js colours it)
      const V = far, run = V.buildRange(V.VIEWS[job.range.id][job.range.i], job.range.i * 37 + 5, job.range.sea, job.range.id); let r; do r = run.next(); while (!r.done);
      send(id, {}, r.value, key); return;
    }
    if (job.snow) { const q = { cv: job.cv, res: job.res }, cv = await snowy(q, job.snow); job.cv.close(); postMessage({ id, sp: { cv, res: q.whiteRes } }, [cv]); return; }      // the snow on a picture that is there already
    if (job.back) {                                                      // the far end of a land (back.js)
      const sp = paintBack(job.back, res), big = sp.cv; sp.cv = null; if (job.white) try { const q = Object.assign({}, sp, { cv: big }); sp.white = await snowy(q, [true, 3, true]); sp.whiteRes = q.whiteRes; } catch (err) { sp.white = null; }
      send(id, sp, big, key); return;
    }
    const sp = tools.paintJob(job, res, draw, finely), cv = sp.cv;
    if (cv) { if (!job.tree) sp.mask = tools.maskFor(cv).transferToImageBitmap(); if (job.white) sp.white = await snowy(sp, job.white); sp.cv = cv.transferToImageBitmap(); }
    send(id, sp, null, key);
  } catch (err) { console.warn('helper', err); postMessage({ id, sp: null }); }
};