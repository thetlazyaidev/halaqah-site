// The short films of the garden: one for each thing a student can earn (GARDEN-HANDOFF.md, 3.4).
// A film draws nothing itself. It is a director: every frame it tells the picture (scene.js)
// where the camera is, what is still hidden, how far the new thing has grown, what light and
// what small things on the air to add, and which words to show.
// What was earned is already saved before a film starts, so a film can be skipped at any moment.
import { clamp, lerp, smooth } from './sky.js';
import { siteXY, landOf, HOUSE_SCALE, BUILD_SCALE, HOUSE_ALL, PLACES, housePart, bedsOf, bedXY } from './model.js';
import { treeOf } from '../garden-art.js';
import { ornKey } from './gifts.js';

const ORDER = ['welcome', 'wake', 'tree', 'house', 'build', 'pot', 'lantern', 'fountain', 'rose', 'flowers', 'grew', 'gift', 'land', 'week'];
const DUA = 'May Allah subhanahu wa ta’ala accept this deed from you and prepare for you a garden in Jannah.';
const WELCOME = 'Every good deed you tick helps it grow.';
const LETTER = { tree: 't', lantern: 'l', fountain: 'f', rose: 'r' };
let lineAt = 0;
try { lineAt = Math.max(0, parseInt(localStorage.getItem('gd-line'), 10) || 0); } catch (e) { /* no storage: start at the first line */ }

// So that no two films are alike. The films of things (not 'welcome', 'wake' or 'week') each take
//   a mood   (e.mood forces one): 'plain' as it is, 'golden' hour, 'dawn', 'night', 'rain' (then the sun)
//   a camera (e.cam forces one):  'push' in, 'glide' sideways while pushing in, 'rise' from low on the ground, 'tilt' down from the sky
//   and about one film in ten, never two in a row, a rare moment (e.rare forces one; e.rare: 'none' forbids it).
// The last mood, camera and whether the last film had a rare moment are kept on the device, so none repeats at once;
// every rare moment seen is added once to the JSON list 'gd-moments' (the student's page shows them).
const THINGS = ['tree', 'house', 'build', 'pot', 'lantern', 'fountain', 'rose', 'flowers', 'grew', 'gift', 'land'];
const MOODS = { plain: 0.4, golden: 0.15, dawn: 0.15, night: 0.15, rain: 0.15 };
const CAMS = ['push', 'glide', 'rise', 'tilt'];
export const RARE = {
  stars: { mood: 'night', say: 'a shower of shooting stars', sky: true },
  rainbow: { mood: 'rain', say: 'a rainbow', sky: true },
  petals: { mood: null, say: 'a wind of blossom' },
  moon: { mood: 'night', say: 'a great full moon', sky: true },
  lights: { mood: 'night', say: 'a river of lights' },
  dawn: { mood: 'dawn', say: 'the first light', sky: true },
};
const keep = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* no storage: only the repeats are less well avoided */ } },
};
function remember(id) {
  let list = [];
  try { list = JSON.parse(keep.get('gd-moments') || '[]'); } catch (e) { list = []; }
  if (!Array.isArray(list)) list = [];
  if (!list.includes(id)) { list.push(id); keep.set('gd-moments', JSON.stringify(list)); }
}
const any = list => list[(Math.random() * list.length) | 0];
// Chooses how this film will look. Returns null for the films that keep their own look.
function direct(e, realSky) {
  if (!THINGS.includes(e.type)) return null;
  const dark = !!realSky && realSky.alt < -6;                          // the real hour is night
  let rare = null;
  if (typeof e.rare === 'string' && RARE[e.rare]) rare = e.rare;
  else if (e.rare === true || (e.rare == null && keep.get('gd-rare-last') !== '1' && Math.random() < 0.1)) {
    const can = Object.keys(RARE).filter(k => !(dark && k === 'rainbow') && !(MOODS[e.mood] && RARE[k].mood && RARE[k].mood !== e.mood));
    if (can.length) rare = any(can);
  }
  keep.set('gd-rare-last', rare ? '1' : '0');
  if (rare) remember(rare);
  const last = keep.get('gd-mood');
  let mood = MOODS[e.mood] ? e.mood : rare && RARE[rare].mood ? RARE[rare].mood : null;
  if (!mood) {
    const can = Object.keys(MOODS).filter(m => m !== last && !(dark && m === 'golden'));
    let r = Math.random() * can.reduce((s, m) => s + MOODS[m], 0); mood = can[can.length - 1];
    for (const m of can) { r -= MOODS[m]; if (r < 0) { mood = m; break; } }
  }
  if (dark && mood === 'golden') mood = 'plain';                       // no golden hour in the middle of the night
  keep.set('gd-mood', mood);
  let cam = CAMS.includes(e.cam) ? e.cam : null;
  if (!cam && rare && RARE[rare].sky) cam = 'tilt';                     // a moment in the sky: the film opens on the sky and comes down to the thing
  if (!cam) { const lastCam = keep.get('gd-cam'); cam = any(CAMS.filter(c => c !== lastCam && !(e.type === 'land' && c === 'glide'))); }
  keep.set('gd-cam', cam);
  return { mood, cam, rare, dark, side: Math.random() < 0.5 ? -1 : 1 };
}

// When things happen in a film, in seconds. A full film and a short one.
function times(short, more) {
  return Object.assign(short
    ? { D: 5.6, bar: 0.4, in0: 0.05, in1: 1.2, act0: 0.9, act1: 3.0, cap0: 2.3, cap1: 2.65, pull0: 3.5, pull1: 4.8, out: 4.9 }
    : { D: 9.6, bar: 0.7, in0: 0.25, in1: 2.3, act0: 2.5, act1: 5.7, cap0: 5.5, cap1: 5.9, pull0: 6.2, pull1: 8.5, out: 8.8 }, more);
}

export function createFilms(stage) {
  const fx = stage.fx, hold = stage.hold, jobs = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  let now = null, later = [], dir = null;                               // dir: the mood, camera and rare moment of the film now playing

  const thing = key => stage.things.find(t => t.key === key);
  const glow = (x, y, h, r, a, col, flat) => { if (a > 0.004) fx.glows.push({ x, y, h, r, a, col, flat }); };
  const ring = (x, y, r, a, w) => { if (a > 0.004 && r > 0) fx.rings.push({ x, y, r, a, w }); };
  function clear() {
    fx.cam = null; fx.bars = 0; fx.vign = 0; fx.veil = 0; fx.shift = null; fx.rest = null; fx.rain = 0; fx.cloud = 0; fx.sub = null; fx.focus = null; fx.mist = null;
    fx.bloom = null; fx.flow = 0; fx.grow = null; fx.flowers = null; fx.feature = null; fx.glows.length = 0; fx.rings.length = 0; stage.words(0, 0); stage.grand(false);
    fx.sky = null; fx.lights = 0; fx.haze = null; fx.warm = 0; dir = null;
  }
  function nextLine() {
    const L = stage.lines; if (!L.length) return DUA;
    const s = L[lineAt % L.length]; lineAt++;
    try { localStorage.setItem('gd-line', String(lineAt % 1000)); } catch (e) { /* fine */ }
    return s;
  }
  // the words under a film's title: its own, none (line: false: the page keeps the teacher's words for
  // the first film of each week), or the next of the teacher's lines
  const lineOf = (e, dflt) => (e.line === false ? '' : e.line || (dflt != null ? dflt : nextLine()));
  const TITLE = {
    welcome: () => 'Your garden',
    wake: () => 'Your garden wakes',
    tree: e => { const k = treeOf(e.kind), name = k ? k.name.toLowerCase() : 'tree'; return (e.first ? 'Your first ' : 'A new ') + name; },
    house: e => 'Your palace: ' + housePart(e.stage | 0).toLowerCase(), build: () => 'A new part is built', pot: () => 'A pot of flowers for your garden',
    lantern: () => 'A lantern is lit', fountain: () => 'A fountain for your garden', rose: () => 'A halaqah rose',
    gift: e => 'New in your garden', flowers: () => 'Flowers for a full day', grew: e => (e.n === 1 ? 'A tree grew today' : 'Your garden grew'),
    land: e => e.name || landOf(e.s | 0).name, week: () => 'The whole week',
  };

  // ---------- the camera of a film ----------
  // Where the camera should be at its closest for something w wide and h high (its own units) drawn at
  // size k: how much larger it is shown (mag), and how it sits above the words once they have come.
  function shot(x, y, w, h, k, o) {
    const v = stage.view(), kk = 0.25 + 0.75 * Math.min(1, k);
    const mag = clamp(Math.min(v.ch * 0.5 / (h * k * v.U), v.cw * 0.64 / (w * k * v.U)), 1 + 0.1 * kk, 1 + 1.5 * kk);
    const room = Math.max(0.16, stage.capTop() - 0.105), tall = h * k * v.U * mag / v.ch;
    return Object.assign({ x0: stage.cam(), x, y: y - h * k * 0.5, foot: y, k: Math.min(1, k), kk, mag, magCap: Math.max(1, mag * Math.min(1, room * 0.9 / tall)), at: 0.53, atCap: Math.min(0.53, 0.1 + room * 0.52), wide: 0.36 }, o);
  }
  // A framing of the garden as it lies, a little closer, with nothing in particular in the middle.
  function wideShot(x, y, mag) { const v = stage.view(), at = (y * v.U + v.oy) / v.ch; return { x0: stage.cam(), x, y, foot: y + 70, k: 0.8, kk: 1, mag, magCap: mag, at, atCap: at, wide: 0.5 }; }
  // Bars, camera and words for this moment of a film. Returns how far each part of it has come.
  function frame(t, T, S) {
    const inn = smooth((t - T.in0) / (T.in1 - T.in0)), creep = clamp((t - T.in1) / (T.pull0 - T.in1)), pull = smooth((t - T.pull0) / (T.pull1 - T.pull0)), out = smooth((t - T.out) / (T.D - T.out - 0.04));
    const v = stage.view(), xEnd = clamp(S.x, v.lo, v.hi), cap = smooth((t - T.cap0 + 0.8) / 1.3);       // the picture makes room for the words just before they come
    fx.bars = smooth(t / T.bar) * (1 - out); fx.vign = fx.bars;
    const mv = dir ? dir.cam : 'push', back = smooth((t - T.pull0) / (T.D - T.pull0));
    const full = (lerp(S.mag * (1 + 0.05 * creep), S.magCap, cap) - 1) * (1 - (1 - S.wide) * pull) * (1 - out), mag = 1 + full * inn;
    fx.cam = { x: lerp(lerp(S.x0, S.x, inn), xEnd, back), y: S.y, z: 1 + (mag - 1) / S.kk, at: lerp(S.at, S.atCap, cap), m: inn * (1 - out) };
    if (mv !== 'push') {
      // The other moves open on a cut (hidden by a quick fade from the dark) and have settled on the same framing
      // as the push-in by the time the words come, so the thing always ends well framed.
      const settle = smooth((t - T.in0) / Math.max(0.6, T.cap0 - 0.3 - T.in0)), zF = 1 + full / S.kk;
      fx.veil = Math.max(fx.veil || 0, 1.6 * (1 - smooth(t / 0.6)));
      fx.cam.m = 1 - out; fx.cam.x = lerp(S.x, xEnd, back);
      if (mv === 'glide') { fx.cam.x += dir.side * 0.42 * v.wide / Math.max(1, S.mag) / Math.max(0.35, S.kk) * (1 - settle); fx.cam.z = 1 + (zF - 1) * (0.3 + 0.7 * inn); }
      else if (mv === 'rise') { const s2 = smooth((t - T.in0 - 0.3) / Math.max(0.6, T.cap0 - 0.6 - T.in0)); fx.cam.y = lerp(S.foot - 4, S.y, s2); fx.cam.at = lerp(0.56, fx.cam.at, s2); fx.cam.z = lerp(zF * 1.3 + 0.2, zF, s2); }
      else if (mv === 'tilt') {
        const hold = dir.rare && RARE[dir.rare].sky ? (T.D > 7 ? 1.8 : 0.6) : 0, s3 = hold ? smooth((t - T.in0 - hold) / Math.max(0.6, T.cap0 - 0.3 - T.in0 - hold)) : settle;   // a moment in the sky is held a little first
        fx.cam.y = lerp(130, S.y, s3); fx.cam.at = lerp(0.4, fx.cam.at, s3); fx.cam.z = 1 + (zF - 1) * (0.75 + 0.25 * s3);
      }    }
    const gone = 1 - smooth((t - T.out + 0.15) / 0.5);
    stage.words(smooth((t - T.cap0) / 0.6) * gone, smooth((t - T.cap1) / 0.9) * gone);
    return { inn, pull, out, a: clamp((t - T.act0) / (T.act1 - T.act0)), xEnd };
  }
  const once = (did, name, when) => { if (when && !did[name]) { did[name] = 1; return true; } return false; };
  // light and small lights for the moment something has come to be
  function crown(t, at, x, y, h, quiet, pts, it, strength) {
    const k = strength || 1, tp = (t - (at - 0.9)) / 1.9, tr = t - (at - 0.55);
    glow(x, y, h * 0.62, 185 * k, 0.26 * Math.sin(Math.PI * clamp(tp)));
    if (tr > 0 && tr < 1.5) ring(x, y, tr * 150 * k, (1 - tr / 1.5) * 0.6);
    if (k > 1 && tr > 0.3 && tr < 2) ring(x, y, (tr - 0.3) * 190, (1 - (tr - 0.3) / 1.7) * 0.4, 2);
    if (!quiet && t > at - 0.75 && t < at + 0.95) for (let n = 0; n < (k > 1 ? 3 : 2); n++) {
      if (Math.random() < 0.45) continue;                                 // fewer: many at once pile up into a white cloud
      const p = pts && pts.length ? pts[(Math.random() * pts.length) | 0] : [rnd(-0.3, 0.3) * h, -rnd(0.3, 0.95) * h], sz = it ? it.size : 1, fl = it ? it.flip : 1;
      stage.spawn('mote', { x: x + p[0] * sz * fl, y: y + 0.6, h: -p[1] * sz, vx: rnd(-16, 16), vh: rnd(18, 60), life: rnd(2, 3.4) });
    }
  }

  // ---------- the films ----------
  // The new parts of the house or of another building, from part e.from to part e.stage, each raised in turn.
  // p: its place, size: how large it is drawn there, most: how many parts it can have, high(parts): its height,
  // wide: how much of the picture's width it wants, sub: whose parts these are (scene.js), done: when it is over.
  function raise(e, short, p, size, most, high, wide, sub, done) {
    const from = Math.max(0, Math.min(most, e.from | 0)), to = Math.max(from, Math.min(most, e.stage | 0)), parts = Math.max(1, to - from);
    const more = short ? 0 : Math.min(8, Math.max(0, parts - 2)) * 0.7, T = short ? times(true) : times(false, { act1: 5.7 + more, cap0: 5.5 + more, cap1: 5.9 + more, pull0: 6.2 + more, pull1: 8.5 + more, out: 8.8 + more, D: 9.6 + more });
    const H = high(to), hw = wide * 0.48, S = shot(p.x, p.y, wide, H, p.k * size), did = {};
    return {
      T, step(t, dt, quiet) {
        const f = frame(t, T, S), pos = f.a * parts, n = Math.min(parts - 1, Math.floor(pos)), rv = f.a >= 1 ? 1 : smooth((pos - n) / 0.82);
        fx.focus = { x: p.x, y: p.y, hw, f: f.inn * (1 - f.out) };
        sub.stage = t < T.act0 ? from : from + n + 1; sub.reveal = t < T.act0 ? 1 : rv; fx.sub = sub;
        glow(p.x, p.y, H * 0.3, 330, 0.2 * fx.bars);
        if (t >= T.act0 && f.a < 1) {
          if (!quiet && once(did, 'p' + n, true)) { for (let k = 0; k < 12; k++) stage.spawn('puff', { x: p.x + rnd(-hw, hw) * 0.94, y: p.y + 1, h: 2, vx: rnd(-40, 40), vh: rnd(30, 90), life: 0.8, col: [214, 196, 160], size: 1.5 }); }
          glow(p.x, p.y, H * 0.5, 260, 0.2 * Math.sin(Math.PI * clamp((pos - n) / 0.9)));
        }
        crown(t, T.act1 + 0.1, p.x, p.y + 2, H, quiet, null, null, 1.7);
      },
      end() { done(); stage.setCam(S.x); },
    };
  }
  const FILM = {
    // A seed falls, earth flies, a sprout, a young tree.
    tree(e, short) {
      const it = thing('t' + e.i); if (!it) return plain(e, short);
      const T = short ? times(true) : times(false, { act0: 2.95, act1: 6.2, cap0: 5.9, cap1: 6.3, pull0: 6.6, pull1: 8.8, out: 9.1, D: 9.9 });
      const G = it.gr.g, tall = it.kind === 'palm' || it.kind === 'cypress', H = (it.kind === 'vine' ? 135 : tall ? 245 : 190) * (0.25 + 0.75 * G), Wd = tall ? 125 : 170;
      const S = shot(it.x, it.y, Wd, H, it.k * it.size), s0 = short ? 0.08 : 1.35, s1 = short ? 0.58 : 2.3, sub = { key: it.key }, did = {};
      let seed = null;
      return {
        T, step(t, dt, quiet) {
          const grow = clamp((t - T.act0) / (T.act1 - T.act0));
          const up = grow < 0.2 ? 0.2 * smooth(grow / 0.2) : grow < 0.3 ? 0.2 + 0.02 * (grow - 0.2) / 0.1 : 0.22 + 0.78 * smooth((grow - 0.3) / 0.7);
          S.y = it.y - H * it.k * it.size * 0.5 * Math.max(0.35, up);
          const f = frame(t, T, S);
          fx.focus = { x: it.x, y: it.y, hw: Wd / 2, f: f.inn * (1 - f.out) };
          sub.g = G * up; sub.bloom = it.gr.bloom * smooth((grow - 0.8) / 0.2); sub.fruit = it.gr.fruit * smooth((grow - 0.8) / 0.2); sub.wind = 0.55 * (1 - smooth((t - T.out) / (T.D - T.out - 0.1))); fx.sub = sub;
          const sf = (t - s0) / (s1 - s0);
          if (sf > 0 && sf < 1) {                                          // the seed comes down in its own small light
            if (!seed && !quiet) seed = stage.spawn('seed', { x: it.x, y: it.y + 0.4, h: 330, life: 9 });
            if (seed) seed.h = 330 * (1 - sf * sf) + 3;
            glow(it.x, it.y, 330 * (1 - sf * sf) + 3, 26, 0.6);
          } else if (sf >= 1 && once(did, 'land', true)) {
            if (seed) seed.life = 0;
            if (!quiet) { for (let k = 0; k < 16; k++) stage.spawn('puff', { x: it.x + rnd(-8, 8), y: it.y + 0.6, h: 2, vx: rnd(-60, 60), vh: rnd(70, 150), life: 0.7 }); }
          }
          glow(it.x, it.y, H * 0.4 * it.size, 210, 0.2 * fx.bars);
          if (sf >= 1 && grow < 0.25) glow(it.x, it.y, 4, 46, 0.3 * (0.6 + 0.4 * Math.sin(t * 7)) * (1 - grow * 4));           // a held breath over the soil
          crown(t, T.act1, it.x, it.y, H * G / (0.25 + 0.75 * G) * it.size, quiet, sub.out && sub.out.pts, it, e.first ? 1.35 : 1);
          if (e.first && !quiet && t > T.act1 - 0.2 && t < T.act1 + 0.5) stage.spawn('petal', { x: it.x + rnd(-40, 40), y: it.y + 0.7, h: rnd(40, H), vx: rnd(-50, 50), vh: rnd(20, 70), life: 6, col: [255, 244, 214] });
        },
        end() { hold.hide.delete(it.key); stage.setCam(S.x); },
      };
    },
    // Each new part of the house is built in turn.
    house(e, short) { return raise(e, short, siteXY(0), HOUSE_SCALE, HOUSE_ALL, to => (to <= 2 ? 70 : to <= 6 ? 170 : 265), e.stage > 12 ? 380 : 310, { house: true }, () => { hold.house = null; }); },
    // A part of one of the buildings the student chose: the same film, at its own place.
    build(e, short) { const p = PLACES[e.id]; return p ? raise(e, short, p, BUILD_SCALE, 12, to => (to <= 1 ? 100 : to <= 2 ? 165 : 215), 230, { build: e.i | 0 }, () => { if (hold.build) delete hold.build[e.i | 0]; }) : plain(e, short); },
    // After everything is built: the small pots of flowers.
    pot(e, short) {
      const it = stage.pot(e.i | 0); if (!it) return plain(e, short);
      const T = times(short), S = shot(it.x, it.y, 120, 90, it.k), sub = { pot: true, from: e.i | 0, n: Math.max(1, e.n | 0), reveal: 0 };
      return {
        T, step(t, dt, quiet) {
          const f = frame(t, T, S); sub.reveal = smooth(f.a); fx.sub = sub;
          fx.focus = { x: it.x, y: it.y, hw: 50, f: f.inn * (1 - f.out) };
          glow(it.x, it.y, 30, 170, 0.18 * fx.bars); crown(t, T.act1, it.x, it.y, 56, quiet);
          if (!quiet && f.a > 0.5 && f.a < 1 && Math.random() < 0.3) stage.spawn('petal', { x: it.x + rnd(-16, 16), y: it.y + 0.7, h: rnd(14, 40), vx: rnd(-30, 30), vh: rnd(20, 50), life: 4, col: [255, 214, 226] });
        },
        end() { hold.pots = null; stage.setCam(S.x); },
      };
    },
    // Dusk falls for a moment so that the new light can be seen.
    lantern(e, short) { return onBed(e, short, 'l' + e.i, 60, 100, (sub, a, t, T, it, quiet, did) => {
      fx.shift = { alt: -5.5, f: smooth(t / (short ? 0.7 : 1.9)) * (1 - smooth((t - T.pull0 - 0.4) / (T.D - T.pull0 - 0.5))), dir: -1 };
      sub.reveal = smooth(a / 0.5); sub.lit = smooth((a - 0.58) / 0.3) * (0.95 + 0.05 * Math.sin(t * 2.6));
      if (!quiet && once(did, 'lit', a > 0.58)) { for (let k = 0; k < 14; k++) stage.spawn('spark', { x: it.x + rnd(-6, 6), y: it.y + 0.6, h: 84 * it.size, vx: rnd(-34, 34), vh: rnd(30, 120), life: rnd(1, 2), col: [255, 214, 130] }); }
      if (!quiet && a > 0.6 && Math.random() < 0.09) stage.spawn('mote', { x: it.x + rnd(-10, 10), y: it.y + 0.6, h: 88 * it.size, vx: rnd(-22, 22), vh: rnd(14, 40), life: rnd(2, 3.4), size: rnd(0.5, 0.9), col: [255, 214, 130] });
      glow(it.x, it.y, 84 * it.size, 260, 0.26 * sub.lit); glow(it.x, it.y, 0, 150, 0.2 * sub.lit, [255, 200, 120], 0.26);
    }); },
    // The basin is set down, then the water rises.
    fountain(e, short) { return onBed(e, short, 'f' + e.i, 140, 84, (sub, a, t, T, it, quiet, did) => {
      sub.reveal = smooth(a / 0.5); sub.flow = smooth((a - 0.55) / 0.35);
      if (!quiet && once(did, 'set', a > 0.02)) { for (let k = 0; k < 10; k++) stage.spawn('puff', { x: it.x + rnd(-50, 50), y: it.y + 1, h: 2, vx: rnd(-40, 40), vh: rnd(30, 80), life: 0.7, col: [214, 196, 160] }); }
      if (!quiet && a > 0.56 && a < 1 && Math.random() < 0.6) stage.spawn('drop', { x: it.x + rnd(-8, 8), y: it.y + 0.6, h: 44 * it.size, vx: rnd(-46, 46), vh: rnd(90, 190), life: 1.2 });
      fx.flow = 0.5 * Math.sin(Math.PI * clamp((a - 0.55) / 0.45));
      glow(it.x, it.y, 40, 190, 0.22 * sub.flow, [214, 240, 255]);
    }); },
    // The rose that only comes from being at the halaqah: it grows, then opens.
    rose(e, short) { return onBed(e, short, 'r' + e.i, 110, 84, (sub, a, t, T, it, quiet, did) => {
      sub.g = smooth(a / 0.75); sub.bloom = smooth((a - 0.6) / 0.4); sub.wind = 0.5 * (1 - smooth((t - T.out) / (T.D - T.out - 0.1)));
      if (!quiet && a > 0.7 && t < T.act1 + 0.8 && Math.random() < 0.5) stage.spawn('petal', { x: it.x + rnd(-30, 30), y: it.y + 0.7, h: rnd(20, 70), vx: rnd(-60, 60), vh: rnd(30, 80), life: 6, col: [[246, 169, 198], [232, 106, 146], [255, 240, 244]][(Math.random() * 3) | 0] });
      glow(it.x, it.y, 40, 170, 0.2 * sub.bloom, [255, 214, 226]);
    }); },
    // An ornament from the road of days (gifts.js), or the pot with a surprise seed, comes to stand on the lawn.
    gift(e, short) {
      const it = stage.orn(e.id); if (!it) return plain(e, short);
      const [w, h] = stage.ornSize(e.id), T = times(short), S = shot(it.x, it.y, Math.max(110, w * 2.3), Math.max(84, h * 1.15), stage.kAt(it.y)), sub = { key: it.key, reveal: 0 }, did = {};
      return {
        T, step(t, dt, quiet) {
          const f = frame(t, T, S), a = smooth(f.a / 0.7); sub.reveal = a; fx.sub = sub; fx.focus = { x: it.x, y: it.y, hw: w * 1.1, f: f.inn * (1 - f.out) };
          if (!quiet && once(did, 'set', f.a > 0.02)) for (let k = 0; k < 14; k++) stage.spawn('puff', { x: it.x + rnd(-w, w) * 0.8, y: it.y + 1, h: 2, vx: rnd(-40, 40), vh: rnd(30, 80), life: 0.7, col: [214, 196, 160] });
          glow(it.x, it.y, h * 0.5, 150 + w, 0.2 * fx.bars); crown(t, T.act1, it.x, it.y, h, quiet, null, null, 1.3);
        },
        end() { hold.hide.delete(it.key); stage.setCam(S.x); },
      };
    },
    // New flowers open, then a wave runs through every flower on the lawn.
    flowers(e, short) {
      const P = stage.patches, firstNew = hold.flowers != null ? hold.flowers : P.length;
      const it = P[Math.min(P.length - 1, firstNew)] || P[P.length - 1]; if (!it) return plain(e, short);
      const T = times(short), k = stage.kAt(it.y), S = shot(it.x, it.y, 150, 70, k, { wide: 0.12 }), wave = T.act0 + (T.act1 - T.act0) * 0.55, speed = short ? 1500 : 620;
      return {
        T, step(t, dt, quiet) {
          const f = frame(t, T, S), d = (t - wave) * speed;
          fx.focus = { x: it.x, y: it.y, hw: 60, f: f.inn * (1 - f.out) };
          fx.flowers = q => {
            const far = Math.abs(q.x - it.x);
            if (q.j >= firstNew) return smooth((f.a - Math.min(0.4, far / 2000)) / 0.5);
            const ph = clamp((d - far) / 170); if (ph > 0 && ph < 1 && !quiet && !q.sent) { q.sent = 1; for (let n = 0; n < 3; n++) stage.spawn('petal', { x: q.x + rnd(-14, 14), y: q.y + 0.6, h: rnd(8, 20), vx: rnd(-40, 40), vh: rnd(40, 100), life: 5, col: [[246, 169, 198], [255, 255, 255], [255, 209, 102], [205, 185, 255]][(Math.random() * 4) | 0] }); }
            return ph > 0 && ph < 1 ? 1 - 0.6 * Math.sin(Math.PI * ph) : null;
          };
          glow(it.x, it.y, 10, 130, 0.3 * smooth(f.a * 2) * fx.bars, [255, 236, 190]);
          if (d > 0 && d < 2600) { ring(it.x, it.y, d, 0.5 * (1 - d / 2600), 4); ring(it.x, it.y, d * 0.8, 0.25 * (1 - d / 2600), 2); }
          if (!quiet && f.a > 0.2 && f.a < 0.9 && Math.random() < 0.4) stage.spawn('mote', { x: it.x + rnd(-40, 40), y: it.y + 0.6, h: rnd(4, 20), vx: rnd(-14, 14), vh: rnd(14, 44), life: rnd(1.6, 3) });
        },
        end() { hold.flowers = null; for (const q of P) q.sent = 0; stage.setCam(S.x); },
      };
    },
    // A new day: the trees that grew swell a size, one after another.
    grew(e, short) {
      const grown = stage.things.filter(t => t.old); if (!grown.length) return plain(e, short);
      const cam = stage.cam(), near = grown.reduce((a, b) => (Math.abs(b.x - cam) < Math.abs(a.x - cam) ? b : a)), group = grown.filter(t => Math.abs(t.x - near.x) < 520);
      const mid = group.reduce((s, t) => s + t.x, 0) / group.length, T = times(short, short ? {} : { act1: 5.4 }), S = wideShot(mid, 470, 1.22);
      return {
        T, step(t, dt, quiet) {
          const f = frame(t, T, S), span = T.act1 - T.act0;
          fx.grow = it => {
            const p = clamp((t - T.act0 - Math.min(span * 0.6, Math.abs(it.x - mid) / 900 * span * 0.5 + (it.ph % 1) * 0.3)) / (short ? 0.7 : 1.15));
            if (p > 0.3 && !it.lit && !quiet) { it.lit = 1; for (let n = 0; n < 5; n++) stage.spawn('mote', { x: it.x + rnd(-50, 50), y: it.y + 0.6, h: rnd(40, 170), vx: rnd(-14, 14), vh: rnd(20, 60), life: rnd(2, 3.2) }); }
            if (p > 0 && p < 1) glow(it.x, it.y, it.bh * 0.6, 150, 0.22 * Math.sin(Math.PI * p));
            return p;
          };
          glow(mid, 470, 60, 520, 0.12 * fx.bars);
        },
        end() { hold.grew = false; for (const it of stage.things) it.lit = 0; stage.setCam(S.x); },
      };
    },
    // The mist parts, and the new land lies open with what it holds.
    land(e, short) {
      const s = Math.max(1, e.s | 0), p = siteXY(s), edge = s * 900, T = short ? times(true, { act0: 0.5 }) : times(false, { in1: 2.1, act0: 2.2, act1: 6.3, cap0: 5.9, cap1: 6.3, pull0: 6.8, pull1: 8.9, out: 9.2, D: 10 });
      const S = shot(p.x, p.y, 420, 300, p.k, { wide: 0.1 }), x0 = stage.cam(), did = {};
      S.mag = clamp(S.mag, 1.05, 1.26); S.magCap = Math.min(S.magCap, S.mag);
      return {
        T, step(t, dt, quiet) {
          const f = frame(t, T, S), part = smooth(f.a / 0.72), v = stage.view();
          if (once(did, 'open', t >= T.act0)) { const rest = jobs[0] ? jobs[0].list.filter(q => q.type === 'land').map(q => q.s | 0) : []; hold.land = rest.length ? Math.min.apply(null, rest) : null; stage.rebuild(); }
          // the camera walks to the edge of the mist, then on into the new land
          fx.cam.x = lerp(lerp(x0, edge - v.wide * 0.16, f.inn), lerp(p.x, f.xEnd, smooth((t - T.pull0) / (T.D - T.pull0))), smooth(f.a / 0.8));
          fx.cam.z = 1 + (fx.cam.z - 1) * (0.4 + 0.6 * smooth(f.a / 0.8));
          fx.mist = t < T.act0 ? edge : lerp(edge, edge + 900, part);
          fx.feature = { s, reveal: smooth((f.a - 0.3) / 0.6) };
          glow(p.x, p.y, 60, 560, 0.1 * Math.sin(Math.PI * clamp(f.a * 0.9)), [255, 236, 190]);
          if (!quiet && t >= T.act0 && part < 1) for (let n = 0; n < 2; n++) stage.spawn('mist', { x: fx.mist + rnd(-60, 160), y: rnd(330, 590), h: rnd(0, 70), vx: rnd(50, 130), vh: rnd(8, 30), life: rnd(1.6, 2.6), size: rnd(0.8, 1.6) });
          crown(t, T.act1, p.x, p.y + 2, 200, quiet, null, null, 1.8);
        },
        end() { stage.setCam(S.x); },
      };
    },
    // The whole week: a sweep along the garden in golden light, everything in blossom, water rising, then the words.
    week(e, short, opts) {
      const v = stage.view(), home = clamp(450, v.lo, v.hi), far = Math.min(v.hi, home + (short ? 900 : 2700)), D = short ? 5.2 : 14.2, sweep0 = short ? 0.3 : 1.2, sweep1 = short ? 2.6 : 9.4, capAt = short ? 2.4 : 9.6, out = D - 0.75;
      const T = { D }, start = stage.cam();
      let seal = null; const maker = (opts && opts.seal) || stage.opts.seal;
      if (typeof maker === 'function') try { const el = maker(e); if (el && el.nodeType === 1) seal = el; } catch (err) { /* no seal then */ }
      stage.caption(e.title || TITLE.week(e), lineOf(e), e.reward ? String(e.reward) : '', seal); stage.grand(true);
      return {
        T, words: true, step(t, dt, quiet) {
          const inn = smooth(t / 1.1), go = smooth((t - sweep0) / (sweep1 - sweep0)), off = smooth((t - out) / (D - out - 0.04)), gold = inn * (1 - smooth((t - out + 0.6) / 1.2));
          fx.bars = inn * (1 - off); fx.vign = fx.bars * 0.6;
          fx.shift = { alt: 6, f: gold, dir: 0 };
          const x = far > home + 40 ? lerp(lerp(start, far, smooth(t / sweep0)), home, go) : home;
          fx.cam = { x, y: 452, z: 1 + 0.2 * smooth(t / 1.4) * (1 - 0.5 * smooth((t - sweep1 + 1) / 2.2)) * (1 - off), at: (452 * v.U + v.oy) / v.ch, m: 1 };
          fx.bloom = () => gold; fx.flow = 0.7 * gold;
          fx.flowers = () => (gold > 0.05 ? Math.min(1, 0.5 + gold) : null);
          glow(x, 470, 120, 640, 0.14 * gold, [255, 214, 150]);
          if (!quiet) {
            const w = v.wide * 0.6;
            for (let n = 0; n < 2; n++) if (Math.random() < gold) stage.spawn('petal', { x: x + rnd(-w, w), y: rnd(336, 590), h: rnd(120, 300), vx: rnd(-20, 60), vh: rnd(-30, -6), life: 8, col: [[255, 238, 243], [246, 190, 210], [255, 250, 250], [255, 226, 150]][(Math.random() * 4) | 0] });
            if (Math.random() < gold * 0.8) stage.spawn('mote', { x: x + rnd(-w, w), y: rnd(340, 580), h: rnd(4, 60), vx: rnd(-10, 10), vh: rnd(14, 50), life: rnd(2, 3.6) });
            for (const it of stage.things) if (it.type === 'fountain' && Math.abs(it.x - x) < w && Math.random() < 0.5 * gold) stage.spawn('drop', { x: it.x + rnd(-6, 6), y: it.y + 0.6, h: 46, vx: rnd(-50, 50), vh: rnd(140, 260), life: 1.4 });
          }
          const tr = t - capAt;
          if (tr > 0 && tr < 2.6) { ring(home, 489, tr * 260, 0.6 * (1 - tr / 2.6), 4); ring(home, 489, tr * 180, 0.4 * (1 - tr / 2.6), 2); }
          glow(home, 450, 120, 520, 0.3 * Math.sin(Math.PI * clamp(tr / 3)), [255, 236, 190]);
          const gone = 1 - smooth((t - out + 0.2) / 0.6);
          stage.words(smooth(tr / 0.7) * gone, smooth((tr - 0.6) / 1) * gone, smooth((tr - 1.5) / 1) * gone);
        },
        end() { stage.setCam(home); },
      };
    },
    // The garden wakes from its rest: rain, then the colour comes back.
    wake(e, short) {
      const T = times(short, short ? {} : { act1: 6.0, cap0: 5.6, cap1: 6.0 }), x = stage.cam(), R0 = hold.rest != null ? hold.rest : 1, v = stage.view();
      const S = wideShot(x, 430, 1.14);
      return {
        T, step(t, dt, quiet) {
          const f = frame(t, T, S), back = smooth((f.a - 0.42) / 0.58);
          fx.rain = smooth(t / (short ? 0.3 : 0.9)) * (1 - smooth((f.a - 0.35) / 0.5)); fx.cloud = 0.9 * smooth(t / 0.8) * (1 - back);
          fx.rest = lerp(R0, stage.restTo, back);
          const sw = x + (back - 0.5) * v.wide * 1.3;
          glow(sw, 460, 90, 600, 0.26 * Math.sin(Math.PI * back), [255, 226, 170]);
          if (!quiet && back > 0.1 && back < 1 && Math.random() < 0.7) stage.spawn('mote', { x: sw + rnd(-260, 260), y: rnd(340, 580), h: rnd(4, 80), vx: rnd(-10, 10), vh: rnd(14, 50), life: rnd(2, 3.4) });
          if (back >= 1) hold.rest = null;
        },
        end() { hold.rest = null; },
      };
    },
  };
  // A thing that is set on a bed (lantern, fountain, rose): the same film, each with its own middle.
  function onBed(e, short, key, w, h, act) {
    const it = thing(key); if (!it) return plain(e, short);
    const T = times(short), S = shot(it.x, it.y, w, h, it.k * it.size), sub = { key: it.key, reveal: 0, g: 0 }, did = {};
    return {
      T, step(t, dt, quiet) {
        const f = frame(t, T, S);
        fx.focus = { x: it.x, y: it.y, hw: w / 2, f: f.inn * (1 - f.out) };
        fx.sub = sub; act(sub, f.a, t, T, it, quiet, did);
        glow(it.x, it.y, h * 0.4, 190, 0.18 * fx.bars);
        crown(t, T.act1, it.x, it.y, h * it.size, quiet, sub.out && sub.out.pts, it, 1);
      },
      end() { hold.hide.delete(it.key); stage.setCam(S.x); },
    };
  }
  // ---------- the welcome: the first visit ----------
  // Dawn over the empty courtyard: the mist parts, the light spreads, the camera glides along the waiting beds
  // to the place where the house will stand, then the words.
  FILM.welcome = function (e, short) {
    const v = stage.view(), p = siteXY(0), k = short ? 0.62 : 1, D = short ? 6 : 9.4;
    const T = { D, act1: 6.1 * k, cap0: 6.3 * k, cap1: 6.9 * k, pull0: D - 1.5, out: D - 0.75 };
    const xEnd = clamp(p.x, v.lo, v.hi), x0 = p.x + Math.min(400, v.wide * 0.42), S = shot(p.x, p.y, 330, 220, p.k * HOUSE_SCALE);
    const zS = () => 1 + (S.magCap - 1) / S.kk, atNear = (505 * v.U + v.oy) / v.ch;
    const beds = bedsOf(0).map(b => { const q = bedXY(b); return { x: q.x, y: q.y, at: (0.9 + 3.9 * clamp((x0 - q.x) / (x0 - p.x + 330))) * k + (q.y < 400 ? 0.3 : 0), sent: false }; });
    return {
      T, words: true, step(t, dt, quiet) {
        const go = smooth((t - 0.2) / (T.act1 - 0.2)), up = smooth((t - 1.4 * k) / (T.act1 - 1.4 * k)), cap = smooth((t - T.cap0 + 0.8) / 1.3), out = smooth((t - T.out) / (D - T.out - 0.04));
        fx.bars = smooth(t / 0.8) * (1 - out); fx.vign = fx.bars;
        fx.veil = 2 * (1 - smooth(t / (1.8 * k)));                         // out of the dark
        fx.mist = stage.open * 900;                                       // the land still to come stays in its mist, without its sign
        fx.shift = { alt: lerp(-6, 3.5, smooth((t - 0.2) / (T.act1 * 0.95))), f: 1 - smooth((t - T.pull0) / (D - T.pull0 - 0.1)), dir: 0, pm: 0 };
        fx.haze = { a: 1.3 * (1 - 0.86 * smooth((t - 1.0 * k) / (T.act1 - 0.6 * k))) * (1 - out), lift: smooth((t - 2 * k) / (5 * k)), part: smooth((t - 1.2 * k) / (T.act1 - 0.8 * k)), x: lerp(x0, p.x, go) };
        fx.cam = { x: lerp(x0, lerp(S.x, xEnd, out), go), y: lerp(505, S.y, up), z: 1 + (lerp(1.5, zS(), up) - 1) * (1 - out), at: lerp(atNear, lerp(S.at, S.atCap, cap), up), m: 1 - out };
        for (const b of beds) {                                            // a small light wakes on each waiting bed as the dawn passes
          const tb = t - b.at; if (tb < 0) continue;
          glow(b.x, b.y, 2, 70, 0.5 * smooth(tb / 0.5) * (1 - 0.6 * smooth((tb - 0.5) / 1.4)) * (1 - out), [255, 226, 160], 0.32);
          if (!quiet && !b.sent) { b.sent = true; stage.spawn('mote', { x: b.x + rnd(-8, 8), y: b.y + 0.6, h: 4, vx: rnd(-6, 6), vh: rnd(18, 34), life: rnd(2.4, 3.4) }); }
        }
        glow(p.x, p.y, 60, 300, 0.3 * smooth((t - T.act1 + 1.2) / 1.4) * (1 - out), [255, 230, 180]);
        crown(t, T.act1 + 0.1, p.x, p.y + 2, 130, quiet, null, null, 1.5);
        const gone = 1 - smooth((t - T.out + 0.15) / 0.5);
        stage.words(smooth((t - T.cap0) / 0.7) * gone, smooth((t - T.cap1) / 0.9) * gone);
      },
      end() { stage.setCam(xEnd); },
    };
  };

  // ---------- the mood of a film, laid over whatever the film itself does ----------
  const PINK = [[255, 238, 243], [246, 190, 210], [255, 250, 250], [250, 214, 226]];
  function weather(f, t, quiet, dt) {
    const d = f.dir; if (!d) return;
    const T = f.T, short = f.short, v = stage.view(), fo = fx.focus, cx = fx.cam ? fx.cam.x : stage.cam(), z = fx.cam ? fx.cam.z : 1;
    // the light changes slowly under a push-in; under a cut (the other moves) the film opens already in its own hour
    const env = smooth(t / (d.cam !== 'push' ? 0.45 : short ? 0.9 : 2)) * (1 - smooth((t - T.pull0) / Math.max(0.5, T.D - 0.15 - T.pull0)));
    const prog = clamp((t - T.act0) / (T.act1 - T.act0)), fxX = fo ? fo.x : cx, fxY = fo ? fo.y : 470;
    const rainEnd = d.rare === 'rainbow' ? (short ? 1.3 : 2.2) : short ? 1.8 : T.act0 + (T.act1 - T.act0) * 0.3, sun = smooth((t - rainEnd) / 1.2);
    const sky = {};
    if (d.mood === 'golden') {
      fx.shift = { alt: f.e.type === 'lantern' ? -1.5 : 1.6, f: env, dir: 0, pm: 1 }; fx.warm = env;
    } else if (d.mood === 'dawn') {
      fx.shift = { alt: 1.5, f: env, dir: 0, pm: 0 };
      const lift = smooth((t - T.act0 + 0.6) / (T.act1 - T.act0 + 0.8));
      fx.haze = { a: 0.8 * env * (1 - 0.8 * lift), lift, part: 0.3 * lift, x: fxX };
    } else if (d.mood === 'night') {
      if (!d.dark) fx.shift = { alt: -12, f: env, dir: -1 };
      fx.lights = env;
      for (const q of fx.glows) q.a *= 1 - 0.45 * env;                     // a film's light is made for the day: in the dark it would burn white
      if (f.e.type !== 'lantern') glow(fxX, fxY, 50, 240, 0.2 * env * smooth(prog * 1.4), [255, 214, 150]);   // the new thing glows in the dark (a lantern has its own light)
    } else if (d.mood === 'rain') {
      fx.rain = smooth(t / 0.5) * (1 - smooth((t - rainEnd + 0.6) / 0.8));
      fx.cloud = smooth(t / 0.8) * (1 - sun);
      fx.veil = Math.max(fx.veil || 0, 0.42 * smooth(t / 0.6) * (1 - sun));                   // the grey of the rain over everything
      glow(cx + (sun - 0.5) * v.wide * 0.9 / z, 430, 170, 700, 0.13 * Math.sin(Math.PI * sun), [255, 214, 150]);
      if (!d.near) d.near = stage.things.filter(it => Math.abs(it.x - cx) < v.wide * 0.9 && it.type !== 'flowers').slice(0, 80);
      if (!quiet && sun > 0.05 && t < T.pull1) for (let n = Math.floor(70 * dt * sun + Math.random()); n > 0; n--) {   // everything glints, wet in the new sun
        const it = d.near.length && Math.random() < 0.75 ? any(d.near) : null;
        if (it) stage.spawn('mote', { x: it.x + rnd(-0.32, 0.32) * (it.bw || 80) * it.size, y: it.y + 0.6, h: rnd(0.15, 0.95) * (it.bh || 80) * it.size, life: rnd(0.4, 0.9), size: rnd(0.35, 0.6), col: [255, 255, 250] });
        else stage.spawn('mote', { x: cx + rnd(-0.6, 0.6) * v.wide / z, y: rnd(380, 590), h: rnd(0, 6), life: rnd(0.4, 0.8), size: rnd(0.3, 0.5), col: [240, 250, 255] });
      }
    }
    // the rare moments
    const r = d.rare;
    if (r === 'stars') sky.shower = smooth((t - 0.25) / 0.8) * (1 - smooth((t - T.pull1 + 0.2) / 1));
    else if (r === 'moon') { sky.moon = smooth((t - 0.05) / (short ? 1.3 : 2.4)); sky.moonA = env; }
    else if (r === 'dawn') sky.rays = smooth((t - 0.3) / (short ? 0.8 : 1.6)) * env;
    else if (r === 'rainbow') sky.bow = smooth((t - rainEnd + 1) / 1.5) * (1 - smooth((t - T.pull0) / Math.max(0.5, T.D - T.pull0 - 0.2)));
    else if (r === 'petals' && !quiet && t > (short ? 0.4 : 1) && t < T.pull1) {
      for (let n = Math.floor(55 * dt + Math.random()); n > 0; n--) {    // a wind of blossom across the whole garden (about 55 a second)
        const y = rnd(332, 596), kz = stage.kAt(y) * z, half = v.wide * 0.5 / kz;
        stage.spawn('petal', { x: cx - d.side * half * 1.08, y, h: rnd(8, 280) / Math.max(0.5, kz), vx: d.side * rnd(110, 190) / Math.max(0.5, kz) * 0.7, vh: rnd(-14, 8), life: 5.5, size: rnd(0.8, 1.4), keep: true, col: any(PINK) });
      }
    } else if (r === 'lights' && !quiet && t > 0.4 && t < T.pull1) {
      const s = clamp(Math.round((cx - 450) / 900), 0, Math.max(0, stage.open - 1)), mx = s * 900 + 450;
      for (let n = Math.floor(26 * dt + Math.random()); n > 0; n--) {     // a river of small lights down the path and along the lawn (about 26 a second)
        if (Math.random() < 0.5) stage.spawn('mote', { x: mx + rnd(-15, 15), y: rnd(384, 392), h: rnd(3, 16), vx: 0, vy: rnd(38, 56), vh: 0, turn: rnd(540, 578), keep: true, life: rnd(7, 9), size: rnd(0.4, 0.75), col: [255, 210, 130] });
        const y = rnd(500, 590), kz = stage.kAt(y) * z;
        if (Math.random() < 0.6) stage.spawn('mote', { x: cx - d.side * v.wide * 0.55 / kz, y, h: rnd(4, 30), vx: d.side * rnd(50, 80) / Math.max(0.5, kz), vh: 0, keep: true, life: 9, size: rnd(0.4, 0.75), col: [255, 200, 120] });
      }
    }
    if (sky.shower || sky.moonA || sky.rays || sky.bow) fx.sky = sky;
  }

  // When there is nothing to point the camera at: the bars and the words alone.
  function plain(e, short) {
    const T = times(short), S = wideShot(stage.cam(), 430, 1.1);
    return { T, step(t) { frame(t, T, S); }, end() { reveal(e); } };
  }
  // For people who ask their device for less movement: no camera, nothing flying; a calm fade and the words.
  function still(e, short) {
    const D = short ? 3 : 6, T = { D };
    let shown = false;
    return {
      T, step(t) {
        fx.veil = smooth(t / 0.5) * (1 - smooth((t - D + 0.7) / 0.6));
        if (!shown && t > 0.5) { shown = true; reveal(e); if (e.bed != null) stage.look({ bed: e.bed }, true); else if (e.type === 'land') stage.look({ land: e.s }, true); else if (e.type === 'house' || e.type === 'welcome') stage.look('home', true); else if (e.type === 'build' && PLACES[e.id]) stage.look({ x: PLACES[e.id].x }, true); else if (e.type === 'pot' && stage.pot(e.i | 0)) stage.look({ x: stage.pot(e.i | 0).x }, true); }
        const w = smooth((t - 0.6) / 0.6) * (1 - smooth((t - D + 0.8) / 0.5)); stage.words(w, w);
      },
      end() { reveal(e); },
    };
  }
  // Shows what an event stands for at once, with no film.
  function reveal(e) {
    if (LETTER[e.type]) hold.hide.delete(LETTER[e.type] + e.i);
    if (e.type === 'gift') hold.hide.delete(ornKey(e.id));
    if (e.type === 'house') hold.house = null;
    if (e.type === 'build' && hold.build) delete hold.build[e.i | 0];
    if (e.type === 'pot') hold.pots = null;
    if (e.type === 'flowers') hold.flowers = null;
    if (e.type === 'grew') hold.grew = false;
    if (e.type === 'wake') hold.rest = null;
    if (e.type === 'land') { const rest = jobs[0] ? jobs[0].list.filter(q => q.type === 'land' && q !== e).map(q => q.s | 0) : []; hold.land = rest.length ? Math.min.apply(null, rest) : null; stage.rebuild(); }
  }

  // ---------- running them ----------
  function begin(job) {
    job.begun = true;
    const restWas = stage.rest;
    if (job.o.state) stage.apply(job.o.state);
    for (const e of job.list) {
      if (LETTER[e.type]) hold.hide.add(LETTER[e.type] + e.i);
      if (e.type === 'gift') hold.hide.add(ornKey(e.id));
      if (e.type === 'house') hold.house = Math.min(hold.house == null ? HOUSE_ALL : hold.house, Math.max(0, e.from | 0));
      if (e.type === 'build') { const i = e.i | 0, h = hold.build || (hold.build = {}); h[i] = Math.min(h[i] == null ? 99 : h[i], Math.max(0, e.from | 0)); }
      if (e.type === 'pot') hold.pots = Math.min(hold.pots == null ? 1e9 : hold.pots, Math.max(0, e.i | 0));
      if (e.type === 'flowers') hold.flowers = Math.max(0, (hold.flowers == null ? stage.patches.length : hold.flowers) - Math.max(1, e.n | 0));
      if (e.type === 'grew') hold.grew = true;
      if (e.type === 'land') hold.land = Math.min(hold.land == null ? 99 : hold.land, Math.max(1, e.s | 0));
      if (e.type === 'wake') hold.rest = Math.max(restWas, 0.92);
    }
    stage.rebuild();
  }
  function settle() { hold.hide.clear(); hold.house = null; hold.build = null; hold.pots = null; hold.flowers = null; hold.grew = false; hold.rest = null; if (hold.land != null) { hold.land = null; } stage.rebuild(); }
  function next() {
    const job = jobs[0];
    if (!job) { stage.filming(false); const w = later; later = []; for (const fn of w) { try { fn(); } catch (err) { console.error(err); } } return; }
    if (!job.begun) begin(job);
    const e = job.list.shift();
    if (!e) { jobs.shift(); settle(); job.resolve(); next(); return; }
    let f = null; dir = null;
    if (!stage.calm()) try { dir = direct(e, stage.realSky ? stage.realSky() : null); } catch (err) { console.error(err); dir = null; }
    if (e.type !== 'week') { stage.caption(e.title || TITLE[e.type](e), lineOf(e, e.type === 'welcome' ? WELCOME : null), dir && dir.rare ? 'A rare moment: ' + RARE[dir.rare].say : ''); stage.grand(false); }
    const brief = e.short != null ? !!e.short : e.type === 'welcome' ? false : !!job.o.short;   // an event may say its own length (the welcome is always whole unless it says so)
    try { f = stage.calm() ? still(e, brief) : FILM[e.type](e, brief, job.o); } catch (err) { console.error(err); f = null; }
    if (f) { f.dir = dir; f.short = brief; }
    if (stage.calm() && e.type === 'week') { const mk = job.o.seal || stage.opts.seal; let sl = null; try { sl = typeof mk === 'function' ? mk(e) : null; } catch (err) { sl = null; } stage.caption(e.title || TITLE.week(e), lineOf(e), e.reward ? String(e.reward) : '', sl && sl.nodeType === 1 ? sl : null); }
    if (!f) { reveal(e); next(); return; }
    now = f; f.t = 0; f.e = e; stage.filming(true);
  }
  function finish() {
    const f = now; now = null;
    try { f.end(); } catch (err) { console.error(err); }
    reveal(f.e); clear(); next();
  }

  return {
    // Shows `o.state` (as set does) and plays the films of these events in their fixed order.
    play(events, o) {
      return new Promise(resolve => {
        const list = (Array.isArray(events) ? events : []).filter(e => e && ORDER.includes(e.type)).map(e => Object.assign({}, e)).sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
        jobs.push({ list, o: o || {}, resolve });
        if (!now && jobs.length === 1) next();
      });
    },
    update(dt) {
      if (!now) return;
      now.t += dt; fx.glows.length = 0; fx.rings.length = 0; fx.veil = 0; fx.sky = null; fx.lights = 0; fx.haze = null; fx.warm = 0;
      if (now.t >= now.T.D) { finish(); return; }
      try { now.step(now.t, dt, now.quiet); weather(now, now.t, now.quiet, dt); } catch (err) { console.error(err); finish(); }
    },
    // A tap: straight to the end of this film.
    skip() { if (now && now.t < now.T.D - 0.5) { now.quiet = true; now.t = now.T.D - 0.5; } },
    busy: () => !!now || jobs.length > 0,
    after(fn) { if (now || jobs.length) later.push(fn); else fn(); },
    // Ends everything at once (when the picture is taken away).
    stop() { if (now) { try { now.end(); } catch (err) { /* going away anyway */ } now = null; } clear(); settle(); for (const j of jobs.splice(0)) { if (!j.begun && j.o.state) stage.apply(j.o.state); j.resolve(); } stage.filming(false); },
  };
}
