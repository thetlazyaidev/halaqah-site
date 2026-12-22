// The garden's weather: the one place that decides it (HANDOFF.md 11.2, G3). Sums only, no drawing
// (weather-paint.js, sky.js, air.js and scene.js draw it), no network and no Math.random: the day, the
// hour, the view and the garden's own number decide, so one student sees the same on every device. Only when it truly rains or
// snows at the class's place (o.real, from real-sky.js) does that come in between.
//
// 1. The day's sky (weatherOf): the clouds, the haze and the evening's fire, the same for a whole class.
// 2. What passes over the garden (weatherAt): the day is cut into pieces of 36 minutes, and in four
//    out of five of them something happens for 8 to 25 minutes, easing in and out: a short visit is calm
//    about six times in ten, and somebody who comes once a day meets something two to four times a week. What it may be
//    depends on the view beyond the walls, the season, the hour and the day's sky.
// 3. What it leaves behind: wet stone and puddles that dry, snow that lies and melts. And what belongs to
//    an hour or a season: the mist of some mornings, dew, hoarfrost, blossom in spring, gold in autumn.
import { clamp, lerp, smooth, hash } from './sky.js';
import { rng } from './clouds.js';

const DAY = 86400000;

// ---------- the sky of a day ----------
// Every day has a sky of its own, the same for everyone who looks that day: it is worked out
// from the day's number alone. cum, wisp, deck = how much of each kind of cloud (0..1); haze =
// how milky the air is; fire = how strongly the evening sky burns (blaze: an evening that
// truly blazes, about one in five); dawn = the same for the morning; cast = how much the clouds
// dull the sunlight (shadows fade under a heavy sky); mist = the morning's mist; wind = how
// fast and which way the clouds drift.
//             kind      share  cum           wisp          deck          haze          fire          cast
const SKIES = [['clear', 0.17, [0.02, 0.10], [0.10, 0.45], [0.00, 0.20], [0.08, 0.30], [0.40, 0.70], 0],
  ['fair', 0.32, [0.22, 0.42], [0.10, 0.55], [0.10, 0.35], [0.12, 0.40], [0.40, 0.85], 0],
  ['wispy', 0.16, [0.04, 0.20], [0.60, 0.95], [0.30, 0.65], [0.15, 0.45], [0.60, 0.95], 0],
  ['broken', 0.20, [0.48, 0.66], [0.20, 0.60], [0.40, 0.70], [0.15, 0.45], [0.50, 0.95], 0.15],
  ['hazy', 0.09, [0.08, 0.30], [0.20, 0.50], [0.20, 0.50], [0.75, 1.00], [0.30, 0.70], 0.2],
  ['heavy', 0.06, [0.74, 0.90], [0.05, 0.20], [0.65, 0.90], [0.40, 0.70], [0.05, 0.30], 0.62]];
// The number of a calendar day (the device's own calendar: a class in one town shares it).
export const dayNumber = date => Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY);
const skies = new Map();
export function weatherOf(seed) {
  seed = Math.round(+seed) || 0;
  let w = skies.get(seed); if (w) return w;
  const r = rng(seed * 2654435 + 97), pick = p => lerp(p[0], p[1], r());
  let roll = r(), kind = SKIES[SKIES.length - 1];
  for (const k of SKIES) { roll -= k[1]; if (roll < 0) { kind = k; break; } }
  w = { seed, kind: kind[0], cum: pick(kind[2]), wisp: pick(kind[3]), deck: pick(kind[4]), haze: pick(kind[5]), fire: pick(kind[6]), cast: kind[7] * (0.8 + 0.4 * r()) };
  w.blaze = (w.kind === 'fair' || w.kind === 'wispy' || w.kind === 'broken') && r() < 0.3;
  if (w.blaze) { w.fire = 1; w.deck = Math.max(w.deck, 0.55); w.wisp = Math.max(w.wisp, 0.5); w.cast = 0; }
  w.dawn = clamp(0.25 + 0.75 * r() - 0.5 * w.cast); w.mist = clamp((w.kind === 'hazy' ? 0.6 : 0.1) + 0.7 * r() * r());
  w.wind = (0.55 + 0.9 * r()) * (r() < 0.5 ? -1 : 1);
  if (skies.size > 60) skies.clear();
  skies.set(seed, w);
  return w;
}

// The sky of a day as it truly is over the class's place (R = real-sky.js: cloud and thin, 0..1), in five steps, so that the clouds are
// painted anew only when it really looks different outside. null = not known: the day keeps the sky above. Everybody in the class sees the same.
//              cum           deck          haze          cast  fire
const REAL = [[[0, 0], [0, 0], [0.06, 0.2], 0, 1], [[0.14, 0.26], [0, 0.06], [0.1, 0.25], 0, 1], [[0.44, 0.56], [0.2, 0.4], [0.15, 0.35], 0.08, 1], [[0.66, 0.78], [0.5, 0.7], [0.25, 0.45], 0.3, 0.7], [[0.8, 0.9], [0.8, 0.92], [0.4, 0.6], 0.5, 0.35]];
export const stepOf = c => (c < 0.12 ? 0 : c < 0.38 ? 1 : c < 0.65 ? 2 : c < 0.88 ? 3 : 4);
const reals = new Map();
export function realDay(day, R) {
  if (!R || R.cloud == null) return null;
  const n = stepOf(R.cloud), veil = Math.round(clamp(+R.thin || 0) * 4), key = day + '|' + n + '|' + veil; let w = reals.get(key); if (w) return w;
  const base = weatherOf(day), seed = day * 16 + n, r = rng(seed * 2654435 + 41), pick = p => lerp(p[0], p[1], r()), v = REAL[n];
  w = Object.assign({}, base, { seed, kind: ['clear', 'fair', 'broken', 'broken', 'heavy'][n], cum: pick(v[0]), deck: pick(v[1]), haze: pick(v[2]), cast: v[3], fire: base.fire * v[4], dawn: base.dawn * v[4], blaze: false, wisp: n === 4 ? 0.1 : 0.22 * veil, mist: base.mist });
  if (reals.size > 30) reals.clear(); reals.set(key, w); return w;
}

// ---------- what may pass over the garden ----------
// Each kind: its plain name, how many minutes it lasts, and what it does as it goes by (f 0..1, k = how
// strong, 0.5..1). `on(a, b)` rises from a to b, `off(a, b)` falls. Everything is 0..1 (NONE below).
export const KINDS = {
  breeze: { name: 'A light breeze', min: [10, 22], go: (k, on, off) => ({ wind: 0.55 * on(0, 0.15) * off(0.85, 1), gust: 0.42 * k * on(0.05, 0.2) * off(0.82, 1) }) },
  gusts: { name: 'Gusty wind', min: [10, 22], go: (k, on, off) => ({ wind: (0.5 + 0.35 * k) * on(0, 0.15) * off(0.85, 1), gust: (0.55 + 0.45 * k) * on(0.05, 0.2) * off(0.82, 1), caps: k * on(0.05, 0.2) * off(0.8, 1), heap: 0.35 * on(0, 0.2) * off(0.8, 1) }) },
  clouds: { name: 'Heavy clouds', min: [14, 25], go: (k, on, off) => ({ heap: (0.75 + 0.25 * k) * on(0, 0.2) * off(0.8, 1), cloud: 0.25 * k * on(0.1, 0.3) * off(0.7, 0.9), cast: (0.2 + 0.2 * k) * on(0.05, 0.25) * off(0.75, 0.95), wind: 0.3 * on(0, 0.2) * off(0.8, 1), shade: on(0, 0.2) * off(0.8, 1) }) },
  shower: { name: 'A shower of rain', min: [12, 24], go: (k, on, off) => ({ cloud: (0.55 + 0.25 * k) * on(0, 0.14) * off(0.6, 0.8), heap: 0.7 * on(0, 0.1) * off(0.8, 1), cast: 0.5 * on(0, 0.16) * off(0.58, 0.74), rain: (0.34 + 0.4 * k) * on(0.1, 0.24) * off(0.56, 0.72), wind: 0.35 * on(0.05, 0.2) * off(0.7, 0.9), gust: 0.25 * on(0.05, 0.2) * off(0.6, 0.8), wet: on(0.12, 0.3), bow: (0.65 + 0.35 * k) * on(0.6, 0.72) * off(0.9, 1), steam: 0.8 * on(0.68, 0.78) * off(0.92, 1) }) },
  sunshower: { name: 'Rain in the sunshine', min: [8, 18], go: (k, on, off) => ({ heap: 0.6 * on(0, 0.12) * off(0.85, 1), cast: 0.1 * on(0, 0.1) * off(0.8, 1), rain: (0.26 + 0.2 * k) * on(0.06, 0.2) * off(0.66, 0.82), sunny: on(0.06, 0.2) * off(0.7, 0.85), wet: 0.8 * on(0.1, 0.3), bow: (0.75 + 0.25 * k) * on(0.25, 0.4) * off(0.88, 1), steam: 0.7 * on(0.7, 0.82) * off(0.92, 1), wind: 0.2 }) },
  storm: { name: 'A thunderstorm', min: [18, 25], go: (k, on, off) => ({ cloud: on(0, 0.17) * off(0.7, 0.86), heap: on(0, 0.1) * off(0.9, 1), storm: (0.75 + 0.25 * k) * on(0.06, 0.22) * off(0.68, 0.8), cast: 0.66 * on(0, 0.16) * off(0.68, 0.8), rain: (0.7 + 0.3 * k) * on(0.2, 0.32) * off(0.58, 0.74), wind: 0.8 * on(0.05, 0.18) * off(0.62, 0.8), gust: (0.6 + 0.4 * k) * on(0.06, 0.2) * off(0.6, 0.78), caps: on(0.08, 0.2) * off(0.6, 0.8), wet: on(0.22, 0.36), thunder: on(0.1, 0.2) * off(0.66, 0.74), open: on(0.74, 0.84) * off(0.95, 1), bow: on(0.78, 0.86) * off(0.95, 1), steam: 0.6 * on(0.82, 0.9) * off(0.96, 1) }) },
  mist: { name: 'Mist', min: [14, 25], go: (k, on, off) => ({ mist: (0.6 + 0.4 * k) * on(0, 0.25) * off(0.75, 1), still: 1 }) },
  seafog: { name: 'Sea fog', min: [14, 25], go: (k, on, off) => ({ mist: 0.8 * on(0.1, 0.35) * off(0.72, 0.95), fog: (0.5 + 0.35 * k) * on(0, 0.3) * off(0.72, 1), cast: 0.3 * on(0, 0.3) * off(0.7, 0.95), open: 0.6 * on(0.72, 0.85) * off(0.94, 1), still: 1 }) },
  squall: { name: 'A squall from the sea', min: [8, 14], go: (k, on, off) => ({ cloud: 0.85 * on(0, 0.14) * off(0.56, 0.78), heap: on(0, 0.1) * off(0.86, 1), storm: 0.5 * on(0.04, 0.18) * off(0.54, 0.74), cast: 0.58 * on(0, 0.14) * off(0.56, 0.74), rain: (0.75 + 0.25 * k) * on(0.14, 0.22) * off(0.5, 0.66), wind: on(0, 0.12) * off(0.7, 0.95), gust: on(0.02, 0.14) * off(0.66, 0.9), caps: on(0.02, 0.14) * off(0.75, 1), wet: on(0.16, 0.26), bow: on(0.64, 0.76) * off(0.92, 1), open: 0.7 * on(0.64, 0.76) * off(0.92, 1) }) },
  dust: { name: 'Dust in the air', min: [16, 25], go: (k, on, off) => ({ dust: (0.6 + 0.4 * k) * on(0, 0.25) * off(0.75, 1), wind: 0.45 * on(0, 0.2) * off(0.8, 1), gust: 0.35 * on(0.05, 0.2) * off(0.8, 1), sand: 0.35 * k * on(0.1, 0.3) * off(0.7, 0.9) }) },
  sand: { name: 'Blowing sand', min: [10, 20], go: (k, on, off) => ({ sand: (0.65 + 0.35 * k) * on(0, 0.18) * off(0.82, 1), dust: (0.3 + 0.2 * k) * on(0, 0.2) * off(0.8, 1), wind: 0.75 * on(0, 0.15) * off(0.85, 1), gust: (0.6 + 0.3 * k) * on(0.02, 0.18) * off(0.82, 1) }) },
  shimmer: { name: 'The heat shimmers', min: [14, 25], go: (k, on, off) => ({ shimmer: (0.6 + 0.4 * k) * on(0, 0.2) * off(0.8, 1), haze: 0.5 * on(0, 0.2) * off(0.8, 1), still: 1 }) },
  snow: { name: 'Snow', min: [16, 25], go: (k, on, off) => ({ snow: lerp(0.25, 1, clamp(k * 2 - 1)) * on(0.04, 0.22) * off(0.8, 1), cloud: 0.42 * on(0, 0.15) * off(0.82, 1), cast: 0.36 * on(0, 0.18) * off(0.8, 1), cover: lerp(0.4, 1, clamp(k * 2 - 1)) * on(0.14, 0.9), wind: 0.15, still: 0.5 }) },
};
const NONE = { wind: 0, gust: 0, cloud: 0, heap: 0, shade: 0, cast: 0, rain: 0, sunny: 0, snow: 0, cover: 0, frost: 0, wet: 0, mist: 0, fog: 0, dust: 0, sand: 0, shimmer: 0, haze: 0, storm: 0, thunder: 0, open: 0, bow: 0, steam: 0, caps: 0, dew: 0, still: 0 };
export const CALM = Object.assign({ kind: '', name: '', k: 0, spring: 0, autumn: 0, winter: 0 }, NONE);

// How likely each kind is in each view (compared with the others there).
const LIKELY = {
  hills: { breeze: 1.8, gusts: 1.1, clouds: 1.3, shower: 1.2, sunshower: 1.5, storm: 0.8, mist: 2.2, snow: 0.9 },
  coast: { breeze: 1, gusts: 2.4, clouds: 1.1, shower: 0.9, storm: 0.9, seafog: 1.7, squall: 1.6 },
  desert: { breeze: 0.9, gusts: 0.7, clouds: 0.6, dust: 2.4, sand: 2, shimmer: 2, shower: 0.25, storm: 0.15 },
  peaks: { breeze: 1, gusts: 1, clouds: 1.2, snow: 3, mist: 1.5, shower: 0.9, storm: 0.7 },
  bay: { breeze: 1.2, gusts: 1.5, clouds: 1.2, shower: 1, sunshower: 1.3, storm: 0.9, squall: 1.1, mist: 1.3, seafog: 1.2, snow: 1, shimmer: 0.6, dust: 0.4, sand: 0.25 },      // the class garden (lake.js): a little of everything
};
const SLOT = 36, SLOTS = 40, SHARE = 0.82;                               // a piece of the day in minutes, how many there are, and in how many of them something happens
const near = (h, a, b, soft) => smooth((h - a) / soft + 1) * smooth((b - h) / soft + 1);   // 1 between a and b, falling to 0 within `soft` hours outside

// The season by the real date, for the northern half of the world (turned round for the southern one).
export function seasonOf(date, south) {
  let d = (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / DAY; if (south) d = (d + 182) % 365;
  const up = (a, b) => smooth((d - a) / (b - a));
  return { spring: up(62, 84) * (1 - up(128, 152)), autumn: up(268, 294) * (1 - up(332, 346)), winter: Math.max(up(318, 346), 1 - up(48, 78)), summer: up(150, 172) * (1 - up(250, 272)) };
}

// What happens in one piece of one day: null, or { kind, at (minutes since midnight), len, k }.
const plans = new Map();
function planOf(day, i, o) {
  const key = day * SLOTS + i + '|' + o.view + '|' + o.seed + '|' + (o.rise | 0) + '|' + (o.set | 0); let p = plans.get(key); if (p !== undefined) return p;
  const before = i > 0 ? planRaw(day, i - 1, o) : null; p = planRaw(day, i, o);
  if (p && before && before.kind === p.kind) p = planRaw(day, i, o, p.kind);       // not the same twice running
  if (plans.size > 400) plans.clear(); plans.set(key, p);
  return p;
}
function planRaw(day, i, o, not) {
  const r = rng(day * 7919 + i * 104729 + (o.seed | 0) * 31 + o.view.length * 1009 + o.view.charCodeAt(0)), roll = r(), at = r(), long = r(), k = 0.5 + 0.5 * r(), which = r();
  if (roll > SHARE) return null;
  const h = (i + 0.5) * SLOT / 60, sky = weatherOf(day).kind, se = o.season, up = near(h, o.rise + 0.9, o.set - 0.9, 0.2), wet = sky === 'heavy' ? 2 : sky === 'broken' ? 1.5 : sky === 'clear' ? 0.5 : sky === 'hazy' ? 0.7 : 1;
  const want = { breeze: sky === 'clear' ? 1.3 : 1, clouds: sky === 'clear' ? 0.5 : sky === 'broken' || sky === 'heavy' ? 1.5 : 1, shower: wet, sunshower: up * wet, storm: wet * (0.5 + se.summer + 0.6 * se.spring), squall: wet,
    mist: 0.3 + 1.7 * near(h, o.rise - 1, o.rise + 2.4, 1) + 0.6 * (1 - near(h, o.rise, o.set, 0.5)), seafog: 0.5 + near(h, o.rise - 1, o.rise + 4, 1), dust: (sky === 'hazy' ? 1.6 : 1) * (0.3 + 2.2 * near(h, o.set - 2.6, o.set + 0.4, 0.5)),
    sand: near(h, o.rise, o.set + 0.5, 1), shimmer: near(h, Math.max(10, o.rise + 2), Math.min(16.5, o.set - 1.4), 0.4) * (1 - 0.6 * se.winter), snow: o.view === 'peaks' ? 0.25 + 0.85 * Math.max(se.winter, 0.5 * (se.autumn + se.spring)) : se.winter };
  if (o.view === 'peaks') { want.shower *= 1 - 0.8 * se.winter; want.storm *= 1 - 0.8 * se.winter; }
  const list = Object.entries(LIKELY[o.view]).map(([id, n]) => [id, id === not ? 0 : n * (want[id] == null ? 1 : want[id])]); let q = which * list.reduce((a, e) => a + e[1], 0), kind = list[0][0];
  for (const [id, n] of list) { q -= n; if (q < 0 && n > 0) { kind = id; break; } }
  const K = KINDS[kind], len = lerp(K.min[0], K.min[1], long);
  return { kind, at: i * SLOT + at * (SLOT - len), len, k };
}

function phase(kind, f, k) {
  const on = (a, b) => smooth((f - a) / (b - a)), off = (a, b) => 1 - smooth((f - a) / (b - a));
  return KINDS[kind].go(k, on, off);
}
const most = (w, v) => { for (const n in v) if (v[n] > w[n]) w[n] = v[n]; };

// The weather of this moment.
//   o = { now: Date, view, seed: the garden's number, rise, set: hours, fixed: the hour is set by hand,
//         fair: only fair weather (the big screen), south, real: what the weather truly is at the class's place (real-sky.js), force: { kind, k, f } for trying out (f left out: at its
//         height; also kind 'after' = the rain has gone, 'lying' = snow on the ground, 'dew', 'frost', 'calm') }
// What comes back is CALM with numbers in it: what moves the air (wind, gust), the sky (cloud, heap, cast,
// storm, thunder, bow, open = the light breaks through), what falls (rain, snow), what lies (wet, cover, frost,
// o.sea: the garden's season (season.js: 'spring', 'summer', 'fall', 'winter'; none: by the date). It changes what grows and what the garden's own
// weather may be; real rain is rain and real snow is snow in every season, and where no snow lies outside none lies in the garden.
// dew), what hangs in the air (mist, fog, dust, sand, shimmer, haze, steam); kind, name, k; and the seasons.
export function weatherAt(o) {
  const now = o.now, day = dayNumber(now), m = now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000, h = m / 60, se = o.sea ? { spring: +(o.sea === 'spring'), summer: +(o.sea === 'summer'), autumn: +(o.sea === 'fall'), winter: +(o.sea === 'winter') } : seasonOf(now, o.south);
  const w = Object.assign({}, CALM, se), view = LIKELY[o.view] ? o.view : 'hills', rise = isFinite(o.rise) && o.rise != null ? o.rise : 6, set = isFinite(o.set) && o.set != null ? o.set : 18.5, q = { view, seed: o.seed || 0, rise, set, season: se };
  const F = o.force;
  if (F && F.kind) {
    const k = F.k == null ? 0.8 : clamp(+F.k);
    if (KINDS[F.kind]) { const top = { shower: 0.4, storm: 0.45, squall: 0.35, sunshower: 0.5, snow: 0.8 }[F.kind] || 0.5; most(w, phase(F.kind, F.f == null ? top : clamp(+F.f), 0.5 + 0.5 * k)); w.kind = F.kind; w.name = KINDS[F.kind].name; w.k = k; }
    else if (F.kind === 'after') { w.wet = k; w.steam = 0.6 * k; } else if (F.kind === 'lying') w.cover = k; else if (F.kind === 'dew') w.dew = k; else if (F.kind === 'frost') w.frost = k;
    if (F.season) { w.spring = w.autumn = w.winter = w.summer = 0; w[F.season] = 1; }
    return w;
  }
  // the air of a morning: a mist that belongs to the hour, dew, and some winter mornings hoarfrost
  const luck = hash(day * 1.37 + (o.seed || 0) * 0.011 + view.length), early = near(h, rise - 0.7, rise + 1.3, 1.1), damp = { hills: 1, coast: 0.8, desert: 0.12, peaks: 1, bay: 0.9 }[view];
  w.mist = damp * early * (luck < 0.42 ? 0.5 + 1.1 * luck : 0.08);
  if (o.fair) { w.mist = Math.min(0.3, w.mist); w.wind = 0.22; w.gust = 0.15 * smooth(Math.sin(h * 2.1 + day)); return w; }
  const cold = { hills: 0.3, coast: 0.1, desert: 0.12, peaks: 0.5, bay: 0.3 }[view] * se.winter;
  w.frost = hash(day * 2.71 + 0.4) < cold ? near(h, rise - 3, rise + 1.2, 1.3) : 0;
  w.dew = (1 - se.winter) * damp * near(h, rise - 0.6, rise + 2, 1) * (hash(day * 3.3 + 1.1) < 0.7 ? 1 : 0.3);
  if (view === 'peaks' && !(o.real && o.real.is) && se.winter > 0.3 && hash(day * 4.9 + 2.2 + (o.seed || 0)) < 0.34) w.cover = Math.max(w.cover, 0.62 * se.winter * (1 - smooth((h - 9) / 10)));     // it snowed in the night
  const step = o.real && o.real.is && o.real.is.cloud != null ? stepOf(o.real.is.cloud) : -1;
  if (step === 4) { w.cloud = Math.max(w.cloud, 0.62); w.heap = Math.max(w.heap, 0.5); }      // covered: a grey sheet over it all
  if (o.fixed) return w;
  // what truly falls or blows at the class's place (real-sky.js): it comes in and goes over a few minutes, and swells and eases a little
  const R = o.real, falls = R ? realInto(w, R, +now, h, h > rise + 0.6 && h < set - 0.6, rise) : 0;  // what passes now, and what earlier weather has left behind (wet dries within the hour, snow melts in a few hours)
  const i0 = Math.floor(m / SLOT), melt = lerp(50, 420, se.winter);
  for (let i = i0 - 11; i <= i0; i++) {
    const p = i < 0 ? planOf(day - 1, i + SLOTS, q) : planOf(day, i, q), since = p ? m - p.at + (i < 0 ? 1440 : 0) : 0; if (!p || (falls > 0.15 && NOT_THEN[p.kind]) || (step >= 0 && !(FITS[p.kind] >= step))) continue;
    const f = since / p.len; if (f < 0) continue;
    if (f <= 1) { most(w, phase(p.kind, f, p.k)); if (falls <= 0.15) { w.kind = p.kind; w.name = KINDS[p.kind].name; w.k = p.k; } continue; }
    const end = phase(p.kind, 1, p.k), ago = since - p.len;
    if (end.wet) w.wet = Math.max(w.wet, end.wet * (1 - smooth(ago / (h > rise && h < set ? 32 : 60))));
    if (end.cover) w.cover = Math.max(w.cover, end.cover * (1 - smooth(ago / melt)));
  }
  return w;
}

// The real weather: R = { was, is, since } with rain, snow, cover, storm, fog, wind (0..1). Gives how much of it there is.
const FITS = { breeze: 4, mist: 4, dust: 2, shimmer: 1 };      // while the real sky is known, only these of the garden's own, and under no more clouds than this step
const NOT_THEN = { shower: 1, sunshower: 1, storm: 1, squall: 1, snow: 1, shimmer: 1, sand: 1, dust: 1 };      // of the garden's own, what does not come while it truly rains or snows
function realInto(w, R, now, h, sun, rise0) {
  const ago = now - (R.since || 0), e = smooth(ago / 240000), v = k => lerp(+R.was[k] || 0, +R.is[k] || 0, e), swell = 0.82 + 0.18 * Math.sin(h * 13.1) * Math.sin(h * 5.3 + 1), part = (kind, f, k, s) => { const p = phase(kind, f, k); for (const n in p) p[n] *= s; most(w, p); w.kind = kind; w.name = KINDS[kind].name; w.k = k; };
  const wind = v('wind'), fog = v('fog'), rain = v('rain'), snow = v('snow'), storm = v('storm'), cover = v('cover'), chill = v('chill');
  // below freezing: hoarfrost on the grass, thick in the early morning, thin on a cold grey day (chill: 0 at one degree above freezing, 1 at seven below)
  w.frost = chill > 0.12 ? smooth(chill * 2.2) * (0.25 + 0.75 * near(h, rise0 - 5, rise0 + 2, 1.6)) * (1 - 0.6 * Math.min(1, wind + rain)) : 0;
  if (wind > 0.05) part('gusts', 0.5, 0.4 + 0.6 * wind, Math.min(1, 0.4 + wind));
  if (fog > 0.05) part('mist', 0.5, 0.8, fog);
  if (rain > 0.03) { part('shower', 0.4, 0.5 + 0.5 * rain, Math.min(1, rain * 3)); w.rain = rain * swell; w.bow = 0; }
  if (storm > 0.05) part('storm', 0.45, 0.6, storm);
  if (snow > 0.03) { const c = w.cover; part('snow', 0.5, 0.5 + 0.5 * snow, Math.min(1, snow * 3)); w.snow = snow * swell; w.cover = Math.max(c, (0.8 + 0.2 * clamp(snow * 2)) * clamp(0.4 + chill * 6)); }      // (above freezing it hardly stays)
  if (cover > 0.02) w.cover = Math.max(w.cover, cover);
  if (R.since && R.was.rain > 0.1 && !(R.is.rain > 0.03)) { const m = ago / 60000; w.wet = Math.max(w.wet, 1 - smooth((m - 8) / 35)); if (sun) w.bow = Math.max(w.bow, 0.9 * smooth((m - 2) / 3) * (1 - smooth((m - 14) / 6))); }     // the rain is over: wet stone, and a rainbow
  return Math.max(rain, snow, storm);
}
// Lightning: how bright the far glow in the clouds is at second t (0..1), and where (x 0..1 across the sky).
// Time is cut into pieces of nine seconds; a piece holds at most one glow, always near its beginning, so two are
// never less than eight seconds apart. It swells and fades softly: light behind a cloud, never a strobe.
export function lightning(t) {
  const n = Math.floor(t / 9), u = t - n * 9 - 0.5 * hash(n * 3.1 + 0.2); if (hash(n * 5.7 + 0.9) > 0.62 || u < 0 || u > 2.2) return { a: 0, x: 0, n };
  const a = smooth(u / 0.16) * Math.exp(-2.1 * Math.max(0, u - 0.16)) * (1 + 0.22 * Math.sin(u * 7)) * smooth((2.2 - u) / 0.5);
  return { a: a * (0.55 + 0.45 * hash(n * 2.3)), x: 0.12 + 0.76 * hash(n * 7.7 + 0.1), n };
}
