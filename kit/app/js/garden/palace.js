// The palace as the garden shows it. HANDOFF.md 11.2 (G2), GARDEN-HANDOFF.md 3.3.
// palace-parts.js says what it is made of: some thirty walls, each painted flat by itself, once for each stage and choice of
// colours; palace-kit.js works out its light; palace-view.js says where it stands in space. This file lights the walls for the
// hour, puts them together as they look from where we stand (`build`: again whenever we walk on), and adds roofs and floors, the
// metal domes (palace-metal.js), the water, the door, the lamps.
//
// createPalace().paint(X, L, sx, sy, s, o) is for scene.js. The palace has its own light, so it goes straight
// onto the picture X (where the sky is by then) and its shape is cut out of L, the land still to be laid on
// top: what stands before it, drawn on L later, covers it as it should.
// drawHouse(c, o) is the plain way, in daylight colours, for small pictures of it and for its shadow.
import { clamp, lerp, smooth, hash, css } from './sky.js';
import { createSet, arch, wallsFrom } from './palace-kit.js';
import { BOX, P, STAGES, METAL, POOL, GLASS, raise, tall, reach, areaOf, leaf } from './palace-parts.js';
import { PLAN, FRONT, SLIDE, see, standing, inPlane, place, bent } from './palace-view.js';
import { turned, shine, put as shown1, hazeOf } from './palace-metal.js';
import { FAIR, lightKey } from './env.js';
import { onForget, release } from './fresh.js';

export { STAGES, tall, reach };
const W = BOX.x1 - BOX.x0, H = BOX.y1 - BOX.y0, WARM = [255, 188, 108];
const HALL = { x0: BOX.x0 - 50, x1: BOX.x1 + 50, y0: BOX.y0 - 24, y1: BOX.y1 + 4 };      // what it may cover when seen from the side
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
const lookKey = l => [l.wall, l.roof, l.door, l.lamp, l.rose].join('.');

// One stage of it in one choice of colours: painted a little at a time by `work`, ready when `done`.
// help(job, done): a helper beside the page makes it (sprite-worker.js), and it is kept on the phone; without one it is made here.
function bakery(st, look, res, help, D) {
  const b = { st, look, res, kit: createSet(res), done: false, at: 0, sunKey: '', suns: [null, null], k: 1, key: '', n: 0, view: '', waited: 0 };
  const job = { st, look: { wall: look.wall, roof: look.roof, door: look.door, lamp: look.lamp, rose: look.rose }, res }; if (D.id) job.of = D.id; let local = !help, sent = false;
  b.run = (function* () { yield* D.raise(b.kit, st, look); yield* b.kit.solve(); b.walls = b.kit.walls; })();
  b.work = ms => {
    if (!local && ms > 1000) local = true;                                 // (wanted at once)
    if (!local) {
      if (!sent) { sent = true; if (!help({ palace: job }, got => { if (b.done || local) return; if (!got) { local = true; return; } b.walls = wallsFrom(got.walls, got.pics); b.pics = got.pics; b.far = true; b.done = true; })) local = true; }
      if (!local) return false;
    }
    const t0 = performance.now(); do { if (b.run.next().done) { b.done = true; break; } } while (performance.now() - t0 < ms); return b.done; };
  // the sun's shadows from one side: null while they are on their way
  b.sunAt = (sk, sp) => {
    if (b.sunFor !== sk) { b.sunFor = sk; b.sunGot = null; if (!help({ sun: job, x: sp.x, up: sp.up }, got => { if (b.sunFor !== sk) return; if (got) b.sunGot = new Map(Object.entries(got.pics)); else { b.far = b.done = false; local = true; b.sunFor = ''; } })) { b.far = b.done = false; local = true; } }
    return b.sunGot;
  };
  return b;
}
// The light of this moment as numbers the kit understands.
const sunSpot = e => { const by = e.sun < 0.05 && e.moonLit > 0.1, x = by ? e.moonX : e.sunX, a = by ? e.moonAlt : e.sunAlt; return { x: Math.round(clamp(x, -1, 1) * 4) / 4, up: Math.round(clamp(Math.sin(Math.max(0, a) * Math.PI / 180)) * 4) / 4, by }; };
function lightOf(e) {
  const g = 1 - 0.1 * e.cast, w = e.warm, wet = 1 - 0.2 * e.wet, f = e.flash * 70, n = e.night;
  const amb = [lerp(162, 144, w) * g + 66 * e.cast, lerp(171, 147, w) * g + 60 * e.cast, lerp(188, 176, w) * g + 50 * e.cast].map((v, i) => Math.min(255, (v + 26 * e.cover + f + n * [46, 46, 40][i]) * wet));
  const s = e.sun * (1 - 0.75 * e.rain) * (1 - 0.6 * e.fog) * (1 - 0.5 * e.dust), m = e.sun < 0.05 ? e.moonLit * 0.5 : 0;
  const sun = s > 0.01 ? [e.sunCol[0] * 0.9 * s * wet, e.sunCol[1] * lerp(0.8, 0.74, w) * s * wet, e.sunCol[2] * lerp(0.66, 0.5, w) * s * wet] : m > 0.02 ? [150 * m, 170 * m, 215 * m] : null;
  return { ambv: amb, sunv: sun || [0, 0, 0], amb: css(amb), sun: sun && css(sun), s: sun ? Math.max(s, m * 0.6) : 0 };
}

// D: which building (solids.js): { id, BOX, STAGES, METAL, raise, areaOf, build, live, spill }; none: the palace itself.
const PALACE = { id: '', BOX, STAGES, METAL, raise, areaOf };
export function createPalace(help, D) {
  D = D || PALACE; const { BOX, STAGES, METAL, areaOf } = D, own = !D.id, ROOM = own ? HALL : { x0: BOX.x0 - 90, x1: BOX.x1 + 90, y0: BOX.y0 - 10, y1: BOX.y1 + 4 };
  let bakes = [], pieces = new Map(), shown = null, turn = 0, lastBake = null, shines = 0, lastX = 0, lastS = 0; const glows = new Map();
  const letGo = b => { if (b.pics) for (const n of Object.keys(b.pics)) release(b.pics[n]); for (const m of b.suns) if (m && b.far) for (const p of m.values()) release(p); b.pics = null; };      // (the helper's pictures give their memory back at once)
  const find = (st, look, res) => bakes.find(b => b.st === st && b.res === res && b.lk === lookKey(look));
  function want(st, look, res) {
    let b = find(st, look, res);
    if (!b) { b = bakery(st, look, res, help, D); b.lk = lookKey(look); bakes.push(b); while (bakes.length > 4) { const i = bakes.findIndex(x => x !== shown && x !== b); letGo(bakes.splice(i < 0 ? 0 : i, 1)[0]); } }
    b.used = ++turn; return b;
  }
  // brings a stage's pictures up to this moment's light; false when there is nothing to show yet
  function bring(b, e, ms, lamps, dt) {
    if (!b.done && !b.work(ms)) return false;
    const sp = sunSpot(e), sk = sp.x + ',' + sp.up, any = lightOf(e);
    if (any.sun && sk !== b.sunKey && b.far) {
      const got = b.sunAt(sk, sp); if (got) { if (b.suns[1]) for (const p of b.suns[1].values()) release(p); b.suns = [got, b.suns[0]]; b.k = b.suns[1] ? 0 : 1; b.sunKey = sk; } else if (!b.suns[0] || !b.done) return false;
    } else if (any.sun && sk !== b.sunKey) {
      if (!b.sunRun || b.sunFor !== sk) { b.sunRun = b.kit.sun(sp.x, sp.up); b.sunFor = sk; }
      const t0 = performance.now(); let r; do { r = b.sunRun.next(); } while (!r.done && performance.now() - t0 < (b.suns[0] ? Math.min(ms, 5) : ms));
      if (r.done) { b.suns = [r.value, b.suns[0]]; b.k = b.suns[1] ? 0 : 1; b.sunKey = sk; b.sunRun = null; } else if (!b.suns[0]) return false;
    }
    if (b.k < 1) b.k = ms > 1000 ? 1 : Math.min(1, b.k + (dt || 0.016) / 0.9);
    const key = lightKey(e) + '|' + Math.round(lamps * 40) + '|' + b.sunKey + '|' + Math.round(b.k * 12);
    if (key !== b.key) {
      b.key = key; b.n++; b.any = any; b.spot = sp; const [hc, ha] = hazeOf(e), air = [0, 1, 2].map(i => lerp(e.skyLow[i], e.skyMid[i], 0.4));
      for (const w of b.walls.values()) {
        if (!w.cv) { w.cv = sheet((w.box[2] - w.box[0]) * b.res, (w.box[3] - w.box[1]) * b.res); w.c = w.cv.getContext('2d'); }
        const c = w.c, own = b.suns.map(s => s && s.get(w.name)), far = w.round ? w.round.z : w.a ? (w.a[1] + w.b[1]) / 2 : w.z || 0;
        w.kit.light(c, { amb: any.amb, sun: any.sun, suns: own, k: b.k, wash: css(e.wash), washA: e.washA, lamps });
        if (e.cover > 0.02) snow(w, e, b.res);
        c.globalCompositeOperation = 'source-atop'; const d = clamp(-far * 0.0011, 0, 0.12) * (1 - 0.7 * e.night);      // a breath of air before what stands farther back
        if (d > 0.01) { c.fillStyle = css(air, d); c.fillRect(0, 0, w.cv.width, w.cv.height); }
        if (ha > 0.005) { c.fillStyle = css(hc, ha); c.fillRect(0, 0, w.cv.width, w.cv.height); }
        c.globalCompositeOperation = 'source-over';
      }
    }
    return true;
  }
  // snow lies on every ledge, roof and rail: the upper edge of whatever stands free
  function snow(w, e, res) {
    const c = w.c, cv = w.cv; let m = w.snow;
    if (!m) { m = w.snow = sheet(cv.width, cv.height); const d = m.getContext('2d'), k = w.kit, up = Math.max(1, Math.round(2.6 * res)); d.drawImage(k.A.canvas, 0, 0); d.globalCompositeOperation = 'destination-out'; d.drawImage(k.A.canvas, 0, up); d.globalCompositeOperation = 'source-over'; k.ledges(d); d.globalCompositeOperation = 'source-in'; d.fillStyle = '#f6f9ff'; d.fillRect(0, 0, cv.width, cv.height); }
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = Math.min(1, e.cover * 1.25) * (1 - 0.62 * e.night); c.drawImage(m, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  // ----- put together -----
  // The colour of a floor or a roof in this light. up: how much of the sun falls on it, 0..1
  function flat(col, b, e, up, dark) {
    const L = b.any, snowy = Math.min(1, e.cover * 1.25), n = b.lampsNow || 0;
    return col.map((v, i) => { const base = lerp(v, [246, 249, 255][i], snowy) / 255, l = L.ambv[i] * (dark || 0.94) + L.sunv[i] * up + [46, 30, 16][i] * n; return lerp(Math.min(255, base * l), e.wash[i], e.washA); });
  }
  const poly = (c, pts, y, cx) => { c.beginPath(); pts.forEach(([x, z], i) => { const p = see(x, y, z, cx); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); };
  // a flat roof behind its crown, with the back of the wall on its far side
  function roof(c, b, e, cx, pts, y, back, high, col) {
    const up = 0.35 + 0.6 * b.spot.up; c.fillStyle = css(flat(col || [214, 198, 170], b, e, up)); poly(c, pts, y, cx); c.fill();
    const A = see(back[0], y, back[2], cx), B = see(back[1], y, back[2], cx), g = c.createLinearGradient(0, A[1], 0, A[1] + 9); g.addColorStop(0, 'rgba(34,26,40,.4)'); g.addColorStop(1, 'rgba(34,26,40,0)'); c.fillStyle = g; c.fill();
    // the far side: its inner face, and the points of its crown against the sky
    const h = high * A[2], w = B[0] - A[0], n = Math.max(3, Math.round((back[1] - back[0]) / 8)), face = css(flat([222, 208, 182], b, e, 0.34)); c.fillStyle = face; c.fillRect(A[0], A[1] - h * 0.6, w, h * 0.6);
    if (high > 3) { c.beginPath(); for (let i = 0; i < n; i++) { const x = A[0] + w * (i + 0.5) / n, r = w / n * 0.4; c.moveTo(x - r, A[1] - h * 0.5); c.lineTo(x - r, A[1] - h * 1.1); c.quadraticCurveTo(x - r * 0.4, A[1] - h * 1.3, x, A[1] - h * 1.6); c.quadraticCurveTo(x + r * 0.4, A[1] - h * 1.3, x + r, A[1] - h * 1.1); c.lineTo(x + r, A[1] - h * 0.5); } c.fill(); }
    c.fillStyle = css(flat([250, 245, 234], b, e, up), 0.8); c.fillRect(A[0], A[1] - h * 0.6 - 0.6, w, 0.9);
  }
  // the marble floor of the terrace, on which the walls stand: its joints, the dark along their feet, the shadow of the great hall
  function floor(c, b, e, cx) {
    const st = b.st, l = -reach(st, -1), r = reach(st, 1), Z1 = PLAN.back, y = -15, up = 0.4 + 0.6 * b.spot.up;
    c.save(); poly(c, [[l, FRONT], [r, FRONT], [r, Z1], [l, Z1]], y, cx); c.fillStyle = css(flat([206, 194, 173], b, e, up * 0.9)); c.fill(); c.clip();
    c.fillStyle = 'rgba(255,250,238,.13)'; for (let z = FRONT, i = 0; z > Z1; z -= 14, i++) if (i % 2) { poly(c, [[l, z], [r, z], [r, z - 14], [l, z - 14]], y, cx); c.fill(); }      // (every other row of slabs is lighter)
    c.strokeStyle = 'rgba(96,72,46,.26)'; c.lineWidth = 0.5; c.beginPath();
    for (let x = Math.ceil(l / 16) * 16; x < r; x += 16) { const p = see(x, y, FRONT, cx), q = see(x, y, Z1, cx); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    for (let z = FRONT - 14; z > Z1; z -= 14) { const p = see(l, y, z, cx), q = see(r, y, z, cx); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }
    c.stroke();
    if (st >= P.arch) {
      const S = PLAN, X = b.spot.x * 1.02, s = b.any.s;
      if (s > 0.02 && Math.abs(X) > 0.06) {                               // the hall's shadow falls away from the sun, back along the floor
        const d = X > 0 ? -1 : 1, dz = 150, dx = Math.abs(X) / 0.8 * dz; c.fillStyle = `rgba(30,34,66,${(0.4 * s).toFixed(3)})`;
        poly(c, [[d * S.corner, 0], [d * S.side, S.cut], [d * (S.side + dx), S.cut - dz], [d * S.side, S.cut - dz]], y, cx); c.fill();
        if (st >= P.towerR) { for (const t of [-S.towerX, S.towerX]) { if (t < 0 ? st < P.towerL : false) continue; poly(c, [[t - 25, S.tower], [t, S.tower + 25], [t + 25, S.tower], [t + 25 + d * dx, S.tower - dz], [t - 25 + d * dx, S.tower - dz]], y, cx); c.fill(); } }
      }
      const foot = (pts, k) => { for (const [w, a] of [[16, 0.07], [10, 0.09], [5, 0.13], [2, 0.16]]) { c.strokeStyle = `rgba(36,26,34,${a * k})`; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, z], i) => { const p = see(x, y, z, cx); if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); } };
      const halls = st >= P.halls, end = d => (halls ? [[d * S.hallOut, S.hallBack], [d * S.hallOut, S.halls], [d * S.side, S.cut]] : [[d * S.side, S.back], [d * S.side, S.cut]]); foot(end(-1).concat([[-S.corner, 0], [S.corner, 0]], end(1).reverse()), 1);      // one line, round the whole building
      for (const d of [-1, 1]) {
        if (halls) { poly(c, [[d * S.side, S.halls], [d * S.hallOut, S.halls], [d * S.hallOut, S.gallery], [d * S.side, S.gallery]], y, cx); c.fillStyle = 'rgba(32,24,38,.42)'; c.fill(); }
        if (st >= (d < 0 ? P.towerL : P.towerR)) foot([0, 1, 2, 3, 4, 5, 6].map(i => [d * S.towerX - Math.cos(i * Math.PI / 6) * 28, S.tower + Math.sin(i * Math.PI / 6) * 28]), 1);
        if (st >= (d < 0 ? P.wingL : P.wingR)) { foot([[d * S.wingA, S.wing], [d * S.wingB, S.wing], [d * S.wingB, S.wingBack]], 1); poly(c, [[d * S.wingA, S.wing], [d * S.wingB, S.wing], [d * S.wingB, S.wingIn], [d * S.wingA, S.wingIn]], y, cx); c.fillStyle = 'rgba(32,24,38,.42)'; c.fill(); }
        if (st >= (d < 0 ? P.pavL : P.pavR)) foot([[d * 235, S.pav], [d * 265, S.pav], [d * 265, S.pavBack]], 1);
      }
      poly(c, [[-36, 0], [36, 0], [36, S.recess], [-36, S.recess]], y, cx); c.fillStyle = 'rgba(32,24,38,.34)'; c.fill();
    }
    c.restore();
  }
  // Everything from back to front, into the picture b.C (one unit is `s` points; x0, y0: where its corner is).
  function build(b, e, cx, s, dx, dy, R) {
    const cw = Math.ceil((ROOM.x1 - ROOM.x0) * s) + 2, ch = Math.ceil((ROOM.y1 - ROOM.y0) * s) + 2; let C = b.C;
    if (!C || C.canvas.width < cw || C.canvas.height < ch || C.canvas.width > cw * 1.5) C = b.C = sheet(cw * 1.06, ch * 1.06).getContext('2d');
    const c = C, st = b.st, has = n => st >= n, S = PLAN; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(s, 0, 0, s, dx - ROOM.x0 * s, dy - ROOM.y0 * s); c.imageSmoothingQuality = 'high';
    const put = n => { const w = b.walls.get(n); if (w) place(c, w, cx); };
    // What stands behind an opening is seen only through it: from far to the side a back wall would come out past the wall before it (a dark box).
    const behind = (n, z, p, q) => { const A = see(Math.min(p, q), 0, z, cx), B = see(Math.max(p, q), 0, z, cx); c.save(); c.beginPath(); c.rect(A[0], ROOM.y0, B[0] - A[0], ROOM.y1 - ROOM.y0); c.clip(); put(n); c.restore(); };
    const domes = on => METAL.forEach((m, i) => { if (m.on !== on || m.at > st) return; const p = pieceOf(i, R); c.save(); inPlane(c, m.z, cx); if (m.kind === 'dome') { const key = m.z + '|' + m.y; let q = p.bent || (p.bent = {}); if (!q[key] || q[key].at !== p.drawn) q[key] = bent(p, m, q[key]); q = q[key]; c.drawImage(q.cv, m.x + q.x0, m.y + q.y0, q.w, q.h); } else shown1(c, p, m.x, m.y); c.restore(); });
    if (D.build) { D.build({ c, b, e, cx, st, has, put, domes, roof, poly, flat, sides: cx < 0 ? [1, -1] : [-1, 1], roofs: ROOFS[b.look.roof] || ROOFS.terracotta }); b.lay = { s, dx, dy }; return; }
    put('court');
    if (has(P.terrace)) floor(c, b, e, cx);
    const sides = cx < 0 ? [1, -1] : [-1, 1];
    for (const d of sides) put('ten' + d);
    // the great hall's roof and side walls: before the side halls, for whatever stands on those stands before these walls
    if (has(P.arch)) { roof(c, b, e, cx, [[-S.corner, 0], [S.corner, 0], [S.side, S.cut], [S.side, S.back], [-S.side, S.back], [-S.side, S.cut]], -187, [-S.side, S.side, S.back], 7); for (const d of sides) put('side' + d); }
    for (const d of sides) {                                              // the side halls: their roof, what stands on it, the gallery, the front
      if (!has(P.halls)) break; const y = has(P.upper) ? -154 : -90, a = d * S.side, o = d * S.hallOut;
      roof(c, b, e, cx, [[a, S.halls], [o, S.halls], [o, S.hallBack], [a, S.hallBack]], y, [Math.min(a, o), Math.max(a, o), S.hallBack], 6);
      put('gdn' + d); put('foot' + d); domes('foot' + d); put('out' + d); behind('gal' + d, S.halls, a, o); put('inn' + d); put('hal' + d);
    }
    for (const d of sides) {
      const a = d * (S.wingA - 1), o = d * S.wingB; if (has(d < 0 ? P.wingL : P.wingR)) { roof(c, b, e, cx, [[a, S.wing], [o, S.wing], [o, S.wingBack], [a, S.wingBack]], has(P.roofs) ? -86 : -72, [Math.min(a, o), Math.max(a, o), S.wingBack], has(P.roofs) ? 2 : 6, has(P.roofs) ? ROOFS[b.look.roof] || ROOFS.terracotta : null); put('wen' + d); behind('wgl' + d, S.wing, a, o); put('wne' + d); put('win' + d); }
      if (has(d < 0 ? P.towerL : P.towerR)) { put('tow' + d); domes('tow' + d); }
      if (has(d < 0 ? P.pavL : P.pavR)) { put('pvb' + d); const far = see(d * 250, 0, 0, cx)[0] < cx ? -1 : 1; put('pvs' + d + far); put('pvs' + d + -far); put('pav' + d); domes('pav' + d); }
    }
    if (has(P.arch)) {
      if (has(P.drum)) { const q = [], y = -187; for (let i = 0; i <= 24; i++) q.push([Math.cos(i / 24 * 6.2832) * 64, S.drum + Math.sin(i / 24 * 6.2832) * 64]); c.fillStyle = 'rgba(34,26,40,.3)'; poly(c, q, y, cx); c.fill(); }
      put('drum'); domes('drum');
      for (const d of sides) put('cham' + d);
      for (const d of sides) { put('kio' + d); domes('kio' + d); }
      for (const n of ['rec', 'jam' + sides[0], 'jam' + sides[1], 'vlt', 'hng']) behind(n, 0, -62, 62); put('hall');
    }
    put('terr'); put('step'); for (const d of sides) put('chk' + d); put('pots');
    b.lay = { s, dx, dy };
  }
  const ROOFS = { terracotta: [185, 95, 59], emerald: [44, 122, 88], azure: [47, 112, 166], slate: [92, 104, 118], gold: [189, 141, 49] };
  function pieceOf(i, res) { const k = i + '|' + res; let s = pieces.get(k); if (!s) { if (pieces.size > 60) pieces.clear(); const m = METAL[i]; s = turned({ w: m.w, h: m.h, ribs: m.ribs || 0, kind: m.kind, res: m.kind === 'finial' ? Math.max(res, 1.6) : res }); pieces.set(k, s); } return s; }

  // o = { stage, reveal, t, env, look, lamps (a tap: 0..1), door 0..1, emit(x, y, r, col, a), still, dt, ms, next (a stage to make ready) }
  function paint(X, L, sx, sy, s, o) {
    const e = o.env || FAIR, st = Math.min(STAGES, o.stage | 0), res = o.res || Math.max(0.5, Math.min(2.6, Math.round(s * 10) / 10)), ms = o.ms || (shown ? 5 : 12), still = !!o.still, t = still ? 0 : o.t || 0;
    if (st < 1) return false;
    if (lastBake && Math.abs(lastBake - res) / res < 0.12 && !o.res) o.res = lastBake;
    const R = o.res || res; lastBake = R;
    // (even: the lamps without their flicker. Only the glow round them flickers: lighting the whole palace again for it cost a lot every night)
    const even = Math.max(smooth(e.night * 1.35) * (1 - 0.6 * e.rest), 0.75 * (o.lamps || 0)), lamps = even * (0.97 + 0.03 * Math.sin(t * 5.1) * Math.sin(t * 2.3)); let rv = o.reveal == null ? 1 : clamp(o.reveal);
    let b = want(st, o.look, R), was = rv < 1 && st > 1 ? want(st - 1, o.look, R) : null;
    let ok = bring(b, e, ms, even, o.dt);
    if (was && !bring(was, e, ms, even, o.dt)) was = shown && shown !== b && shown.n && shown.st === st - 1 && bring(shown, e, 2, even, o.dt) ? shown : null;      // (the same stage as it is seen now, made for another size, will do until then)
    if (!ok) { const old = shown && shown.n && shown !== b ? shown : was; if (!old) return false; if (old !== was) bring(old, e, 2, even, o.dt); b = old; was = null; ok = true; rv = 1; }   // until it is ready: what was there before, whole
    else { if (!was || was !== shown) shown = b; if (o.next && o.next !== st && o.next <= STAGES) { const n = want(o.next, o.look, R); if (!n.done) n.work(4); else if (n.far && lightOf(e).sun) { const q = sunSpot(e); n.sunAt(q.x + ',' + q.up, q); } } }
    if (b.born == null) b.born = o.ms ? -1e9 : performance.now();
    const full = o.ms ? 1 : b.fade === 1 || bakes.some(x => x !== b && x.fade === 1) ? (b.fade = 1) : (b.fade = clamp((performance.now() - b.born) / 500)), area = areaOf(st);
    const env = Object.assign({}, e, { lamps: lamps * (!own || b.st >= P.lights ? 1 : 0.5), t }), metal = (o.look && o.look.dome) || 'gold';
    // the domes are looked at in turn, a few thousand points a frame, so that the clouds slide over them and nothing stutters
    // (three or four looks a second are enough: what they mirror moves less than a pixel in between)
    // (but when the light itself changes, as in a far flash of lightning, they follow it together)
    let room = o.ms ? 1e9 : e.flash > 0.02 ? 40000 : 2600; const lk = lightKey(e) + metal + Math.round(even * 12);
    const have = METAL.map((m, i) => (m.at <= b.st ? i : -1)).filter(i => i >= 0);
    have.sort((p, q) => (pieceOf(p, R).at || 0) - (pieceOf(q, R).at || 0));
    for (const i of have) { const p = pieceOf(i, R), due = p.key !== lk || (!still && Math.abs(t - p.at) > (METAL[i].kind === 'finial' ? 1.4 : 0.3)); if (!due && !p.job) continue; if (p.key !== '' && room <= 0) continue;
      if (p.key === '' || o.ms || e.flash > 0.02) { p.key = lk; p.at = t; room -= p.mw * p.mh; shine(p, metal, env); p.drawn = ++shines; continue; }
      if (!p.job) p.next = lk; const left = p.mw * p.mh - (p.job ? p.job.k : 0), done = shine(p, metal, env, false, Math.max(200, room)); room -= left;      // the same small share of work in every frame
      if (done) { p.key = p.next; p.at = t; p.drawn = ++shines; }
    }

    // where we stand decides how the walls lie to one another; the picture is put together again only when something in it has changed
    const cx = o.eye != null ? o.eye : Math.round(standing((X.canvas.width / 2 - sx) / s) * 4) / 4, ox = Math.floor(sx + ROOM.x0 * s), oy = Math.floor(sy + ROOM.y0 * s), dx = Math.round((sx + ROOM.x0 * s - ox) * 8) / 8, dy = Math.round((sy + ROOM.y0 * s - oy) * 8) / 8, moving = !o.ms && (Math.abs(sx - lastX) > 0.4 || s !== lastS); lastX = sx; lastS = s;
    b.lampsNow = lamps; if (was) was.lampsNow = lamps;
    // (while one walks: every other frame, and moved along in between; as soon as one stands still: exactly)
    const made = bk => {
      const v = [bk.n, Math.round(lamps * 20), bk.st].join('|'), l = bk.lay, still = !moving && l && (l.cx !== cx || l.s !== s || l.dx !== dx || l.dy !== dy || l.shines !== shines);
      if (v !== bk.view || !bk.C || still || l.s !== s || (Math.abs(l.cx - cx) > 1.6 && ++bk.waited >= 2)) { bk.waited = 0; bk.view = v; build(bk, env, cx, s, dx, dy, R); bk.lay.cx = cx; bk.lay.shines = shines; }
      return bk; };
    const show = (c, bk) => c.drawImage(bk.C.canvas, ox + dx - bk.lay.dx, oy + dy - bk.lay.dy);
    const pic = made(b), old = rv < 1 && was ? made(was) : null;
    const draw = c => {
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = full;
      if (rv >= 1 || !old) { c.globalAlpha = full * (rv < 1 ? smooth(rv) : 1); show(c, pic); c.globalAlpha = 1; return; }
      show(c, old);                                           // what stood before, and over it the new part, rising behind a line of light
      const y = lerp(area[3], area[1], rv), soft = smooth((rv - 0.55) / 0.45);
      if (soft > 0) { c.globalAlpha = full * soft; show(c, pic); c.globalAlpha = full; }
      c.save(); c.beginPath(); c.rect(sx + area[0] * s, sy + y * s, (area[2] - area[0]) * s, (area[3] - y) * s); c.clip(); show(c, pic); c.restore();
      c.globalAlpha = 1;
    };
    X.save(); X.globalCompositeOperation = 'source-over'; draw(X);
    if (L) { L.save(); L.globalCompositeOperation = 'destination-out'; draw(L); L.restore(); }
    X.setTransform(s, 0, 0, s, sx, sy); X.globalAlpha = full;
    const lit = (x, y, r, c, a) => glow(X, x, y, r, c, a * full);          // a glow on the palace itself: what stands before it covers it
    if (rv < 1 && was) { const y = lerp(area[3], area[1], rv), a = Math.sin(Math.PI * rv), n = 7; for (let i = 0; i < n; i++) lit(lerp(area[0], area[2], (i + 0.5) / n), y, (area[2] - area[0]) / n * 1.1, [255, 222, 150], 0.34 * a); if (o.emit) o.emit(lerp(area[0], area[2], 0.5), y, (area[2] - area[0]) * 0.4, [255, 214, 140], 0.16 * a); }
    if (own && b.st >= P.doors && o.door > 0.01) { X.save(); const A = see(-36, 0, 0, cx), B = see(36, 0, 0, cx); X.beginPath(); X.rect(A[0], -300, B[0] - A[0], 320); X.clip(); inPlane(X, PLAN.recess, cx); door(X, b, o.door, lamps, lit); X.restore(); }
    if (own && b.st >= P.pool) { X.save(); X.transform(1, 0, -cx * SLIDE, 1, 0, 0); water(X, b, env, t, still, b.st === P.pool ? smooth((rv - 0.4) / 0.6) : 1, b.st > P.jets ? 1 : b.st === P.jets ? rv : 0, lit, o.flow == null ? 1 : o.flow); X.restore(); }
    lights(b, env, t, lamps, lit, cx);
    X.restore();
    if (D.live) { const C = L || X; C.save(); C.setTransform(s, 0, 0, s, sx, sy); C.globalAlpha = full; C.globalCompositeOperation = 'source-over'; try { D.live(C, { st, part: n => (st > n ? 1 : st === n ? rv : 0), t, cx, look: o.look, flow: o.flow == null ? 1 : o.flow, e: env }); } finally { C.restore(); } }
    if (D.spill && o.emit && lamps > 0.03) for (const [x, y, r, a] of D.spill) o.emit(x, y, r, WARM, a * lamps);
    return true;
  }

  // ----- what is alive -----
  function glow(c, x, y, r, col, a) {                                      // a soft round light, from a small picture kept for each colour
    if (!(a > 0.004)) return;
    const k = col.map(v => v >> 3).join(',');
    let g = glows.get(k);
    if (!g) {
      if (glows.size > 40) glows.clear();
      g = document.createElement('canvas'); g.width = g.height = 64;
      const d = g.getContext('2d'), f = d.createRadialGradient(32, 32, 0, 32, 32, 32), at = v => 'rgba(' + col.map(n => Math.round(n)).join(',') + ',' + v + ')';
      f.addColorStop(0, at(1)); f.addColorStop(0.35, at(0.42)); f.addColorStop(1, at(0)); d.fillStyle = f; d.fillRect(0, 0, 64, 64); glows.set(k, g);
    }
    c.save(); c.globalAlpha = Math.min(1, a); c.globalCompositeOperation = 'lighter'; c.drawImage(g, x - r, y - r, r * 2, r * 2); c.restore();
  }
  function door(c, b, v, lamps, lit) {                                     // the two leaves swing in, and warm light falls out
    const DR = { walnut: ['#7a4c2c', '#4c2c17'], teal: ['#1f6f72', '#10474a'], green: ['#2f6a3d', '#1a4527'], blue: ['#2c4f8a', '#1a315a'], red: ['#8e2f2a', '#5c1a17'] }[b.look.door] || ['#7a4c2c', '#4c2c17'];
    c.save(); c.beginPath(); c.rect(-12.4, -46.5, 24.8, 32.5); c.clip();
    const g = c.createLinearGradient(0, -47, 0, -14); g.addColorStop(0, '#b4712f'); g.addColorStop(0.6, '#f4c378'); g.addColorStop(1, '#ffe3ae'); c.fillStyle = g; c.fillRect(-12.4, -47.4, 24.8, 33.4);
    c.fillStyle = 'rgba(120,64,26,.55)'; for (const [x, w] of [[-8, 1.2], [8, 1.2]]) c.fillRect(x - w / 2, -44, w, 30); c.strokeStyle = 'rgba(120,64,26,.5)'; c.lineWidth = 1; c.beginPath(); arch(c, 0, 8, -14, -34, -43, 'point'); c.stroke(); c.fillStyle = 'rgba(150,84,36,.35)'; c.fillRect(-12.4, -18, 24.8, 4);
    const k = 1 - 0.84 * smooth(v);
    for (const d of [-1, 1]) { c.save(); c.translate(d * 12.4, 0); c.transform(d * k, d * 0.04 * (1 - k), 0, 1, 0, 0); c.translate(-12.4, 0); leaf(c, DR, 0, 12.4); c.fillStyle = `rgba(30,14,6,${(0.18 + 0.4 * (1 - k)).toFixed(2)})`; c.fillRect(0, -47.4, 12.4, 33.4); c.restore(); }
    c.restore(); lit(0, -30, 46, WARM, 0.4 * v); lit(0, 2, 60, WARM, 0.3 * v);
  }
  // The mirror pools: the palace upside down in them, the sky's colour over it, small waves, and later the jets.
  function water(c, b, e, t, still, show, jets, lit, flow) {
    if (show <= 0.01) return;
    const y0 = POOL.y0 + 1.4, y1 = POOL.y1, n = 11, cv = b.C.canvas, R = b.lay.s, ga = c.globalAlpha, wind = 0.25 + 0.75 * e.wind;
    const dim = 1 - 0.75 * e.night, sky = [0, 1, 2].map(i => e.skyMid[i] * 0.55 + e.skyLow[i] * 0.3 + [4, 16, 26][i] * dim), deep = [0, 1, 2].map(i => e.skyTop[i] * 0.45 + [8, 34, 46][i] * dim);
    for (const d of [-1, 1]) {
      const x1 = POOL.x1(b.st, d); c.save(); c.beginPath(); c.moveTo(d * POOL.x0, y0); c.lineTo(d * x1, y0); c.lineTo(d * (x1 + 1.6), y1); c.lineTo(d * (POOL.x0 - 1), y1); c.closePath(); c.clip();
      const a = d < 0 ? -x1 - 2 : POOL.x0 - 2, w = x1 - POOL.x0 + 4; c.globalAlpha = ga * show;
      const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, css(sky)); g.addColorStop(1, css(deep)); c.fillStyle = g; c.fillRect(a, y0, w, y1 - y0);
      for (let i = 0; i < n; i++) {                                       // the picture turned over, in thin slices, each a little to one side
        const f0 = i / n, f1 = (i + 1) / n, up = 200, ya = -f0 * up, yb = -f1 * up, dx = Math.sin(t * 1.3 + i * 1.9) * (0.5 + 1.9 * f0) * wind, yy = lerp(y0, y1, f0), hh = (y1 - y0) / n;
        c.globalAlpha = ga * show * (0.5 - 0.34 * f0) * (1 + 0.5 * e.night); c.save(); c.translate(0, yy + hh); c.scale(1, -1); c.drawImage(cv, (a - ROOM.x0) * R + b.lay.dx, (yb - ROOM.y0) * R + b.lay.dy, w * R, (ya - yb) * R, a + dx, 0, w, hh + 0.25); c.restore();
      }
      c.globalAlpha = ga * show; c.fillStyle = css([lerp(255, e.sunCol[0], 0.6), lerp(255, e.sunCol[1], 0.6), lerp(255, e.sunCol[2], 0.6)], 1);   // the light on the ripples
      for (let i = 0; i < 26; i++) { const u = hash(i * 3.7 + d), v = hash(i * 5.1 + d * 2), x = a + ((u * w + t * (1.5 + 2 * v)) % w), y = lerp(y0 + 0.6, y1 - 0.5, v), al = (0.16 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.2 + u) + i * 2.4), 3)) * (0.35 + 0.65 * e.sun) * (1 - 0.6 * e.night); c.globalAlpha = ga * show * al; c.fillRect(x, y, (2.4 + 5 * u) * (0.6 + v), 0.34 + 0.3 * v); }
      c.globalAlpha = ga * show * 0.3; c.fillStyle = '#0c2c3c'; c.fillRect(a, y0, w, 0.9); c.restore();
      if (jets > 0.02 && flow > 0.02) {                                  // the jets: each a thread of water that falls back in a veil
        const m = Math.max(3, Math.round((x1 - POOL.x0) / 34));
        for (let i = 0; i < m; i++) {
          const x = d * lerp(POOL.x0 + 12, x1 - 12, m > 1 ? i / (m - 1) : 0.5), y = 15.5, h = (15 + 2.2 * Math.sin(t * 1.7 + i * 1.3) + 1.2 * Math.sin(t * 4.1 + i)) * jets * Math.min(1, flow), lean = Math.sin(t * 0.7 + i) * 1.3 * e.wind;
          c.strokeStyle = css(mixw([236, 247, 255], e)); c.lineCap = 'round';
          for (const [k, lw, al] of [[0, 1.1, 0.85], [2.2, 0.6, 0.6], [-2.2, 0.6, 0.6], [4.4, 0.5, 0.42], [-4.4, 0.5, 0.42]]) { c.globalAlpha = ga * al; c.lineWidth = lw; c.beginPath(); c.moveTo(x, y); if (!k) { c.lineTo(x + lean * 0.5, y - h); } else c.bezierCurveTo(x + k * 0.1, y - h * 1.25, x + k * 0.95 + lean, y - h * 1.1, x + k * 1.25 + lean, y - 0.4); c.stroke(); }
          c.globalAlpha = ga * 0.9; for (let j = 0; j < 5; j++) { const p = (t * 1.1 + j / 5 + hash(i * 3 + j)) % 1, q = (j % 2 ? 1 : -1) * (1.5 + 4 * hash(j + i)); c.fillStyle = '#fff'; c.fillRect(x + q * p + lean * p, y - h * 4 * p * (1 - p) * 0.95, 0.6, 0.6); }
          c.globalAlpha = ga * 0.5; c.lineWidth = 0.4; const r = 2 + 5 * ((t * 0.7 + i * 0.37) % 1); c.beginPath(); c.ellipse(x, y, r, r * 0.26, 0, 0, 7); c.stroke();
          if (e.lamps > 0.05 && b.st >= P.lights) lit(x, y - 5, 11, WARM, 0.5 * e.lamps);
        }
      }
    }
    c.globalAlpha = ga;
  }
  const mixw = (c, e) => { const a = e.washA * 0.7; return [0, 1, 2].map(i => c[i] * (1 - a) + e.wash[i] * a); };
  function lights(b, e, t, lamps, lit, cx) {                                   // the glow round the lamps, the light the front throws on the lawn, the sun's star on the spires
    if (lamps > 0.03) {
      for (const w of b.walls.values()) w.kit.halos.forEach(([x, y, r, col, k], i) => {
        let p; if (w.a) { const u = (x - w.box[0]) / (w.box[2] - w.box[0]); p = see(lerp(w.a[0], w.b[0], u), y, lerp(w.a[1], w.b[1], u), cx); } else if (w.slide) p = [x, y, 1]; else p = see(x, y, w.round ? w.round.z + w.round.r * 0.8 : w.z, cx);
        lit(p[0], p[1], r * 1.5, col, 0.34 * Math.min(1.1, k) * lamps * (0.88 + 0.12 * Math.sin(t * 6.3 + x + Math.sin(t * 2.9 + i))));
      });
      if (own) lit(0, -88, 74, WARM, 0.2 * lamps); if (own && b.st >= P.lights) for (const x of [-190, -90, 0, 90, 190]) lit(x, 12, 92, WARM, 0.14 * lamps);
    }
    if (own && e.sun > 0.25 && e.rain < 0.4 && b.st >= P.spire) {                 // it wakes and goes out as if the air moved before it
      const f = e.sun * (1 - e.cast) * (1 - 0.8 * e.fog) * (1 - e.dust) * (0.35 + 0.65 * Math.pow(Math.max(0, Math.sin(t * 0.43)), 6)), q = see(e.sunX * 3, -348, PLAN.drum, cx), x = q[0], warm = [255, lerp(246, 214, e.warm), lerp(224, 150, e.warm)];
      lit(x, q[1], 9, warm, 0.8 * f); lit(x, q[1], 3, [255, 255, 246], f);
    }
  }
  return {
    paint, get ready() { return !!(shown && shown.done); },
    // finish at once what is otherwise made a little at a time
    settle() { for (const b of bakes) if (!b.done) b.work(1e6); },
    clear() { bakes.forEach(letGo); bakes = []; pieces.clear(); shown = null; lastBake = null; },
  };
}

// ---------- the plain way ----------
// o = { stage, look, env, res, shape }: shape = only its outline (for the shadow on the grass).
const plain = new Map(); onForget(() => plain.clear());
export function drawHouse(c, o) {
  const st = Math.min(STAGES, (o && o.stage) | 0), top = tall(st); if (st < 1) return { h: 0 };
  if (o.shape) { outline(c, st); return { h: top }; }
  const m = c.getTransform ? c.getTransform() : { a: 1, b: 0 }, look = o.look || {}, res = clamp(Math.round(Math.hypot(m.a, m.b) * (m.a < 1 ? 1.5 : 1) * 10) / 10, 0.6, 2.4), key = 'p' + res;
  let p = plain.get(key); if (!p) { if (plain.size > 2) plain.clear(); p = createPalace(); plain.set(key, p); }
  const lk = { wall: look.wall || 'sand', roof: look.roof || 'terracotta', door: look.door || 'walnut', lamp: look.lamp || 'amber', rose: look.rose || 'mixed', dome: look.dome || 'gold' };
  // it sets its own place on the canvas, so it is drawn on a picture of its own first
  const cv = sheet(W * res, H * res); p.paint(cv.getContext('2d'), null, -BOX.x0 * res, -BOX.y0 * res, res, { stage: st, reveal: o.reveal, t: o.t || 0, look: lk, env: o.env, lamps: o.lamps, door: o.door, emit: o.emit, res, ms: 1e7, eye: 0 });
  c.drawImage(cv, BOX.x0, BOX.y0, W, H);
  return { h: top };
}
function outline(c, st) {
  const R = (x0, y0, x1, y1) => c.rect(x0, y0, x1 - x0, y1 - y0); c.fillStyle = '#806a4c'; c.beginPath();
  if (st >= P.terrace) R(-reach(st, -1), -15, reach(st, 1), 2);
  if (st >= P.arch) R(-80, -198, 80, 0);
  if (st >= P.drum) R(-52, -240, 52, -190);
  for (const d of [-1, 1]) { const f = (a, y0, b) => R(Math.min(d * a, d * b), y0, Math.max(d * a, d * b), 0); if (st >= P.halls) f(64, st >= P.upper ? -162 : -105, 157); if (st >= (d < 0 ? P.towerL : P.towerR)) f(154, -174, 204); if (st >= (d < 0 ? P.wingL : P.wingR)) f(202, -86, 238); if (st >= (d < 0 ? P.pavL : P.pavR)) f(235, -78, 265); }
  c.fill();
  for (const m of METAL) if (m.at <= st && m.kind === 'dome') { c.beginPath(); c.moveTo(m.x - m.w * 0.48, m.y + 2); c.bezierCurveTo(m.x - m.w * 0.58, m.y - m.h * 0.5, m.x - m.w * 0.24, m.y - m.h * 0.8, m.x, m.y - m.h); c.bezierCurveTo(m.x + m.w * 0.24, m.y - m.h * 0.8, m.x + m.w * 0.58, m.y - m.h * 0.5, m.x + m.w * 0.48, m.y + 2); c.fill(); }
}
export { GLASS };
