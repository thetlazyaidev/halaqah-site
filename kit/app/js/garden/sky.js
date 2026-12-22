// The garden's sky: where the sun and the moon really are for a place and a moment, the weather
// of the day, the colours that follow the sun's height, and the drawing of it all (stars, moon,
// sun, clouds). Nothing here knows about the garden itself; scene.js asks for a state and has it
// drawn. The clouds themselves are made in clouds.js; this file tells them how the light falls.
import { createClouds } from './clouds.js';
import { createLight } from './light.js';
import { weatherOf, dayNumber, CALM } from './weather.js';
import { NIGHTS, nightOf, nightNo, turnOf, nightLook, lateName, createNight } from './night.js';

// ---------- small helpers (scene.js and film.js use them too) ----------
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const back = t => { t = clamp(t); const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const rgb = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
export const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${+clamp(a).toFixed(3)})`;

// ---------- the sun and the moon ----------
const RAD = Math.PI / 180, DEG = 180 / Math.PI, DAY = 86400000, J2000 = Date.UTC(2000, 0, 1, 12);
const norm = d => ((d % 360) + 360) % 360;
const wrap = d => norm(d + 180) - 180;                      // -180 .. 180
const days = date => (date.getTime() - J2000) / DAY;
const tilt = d => (23.439 - 0.00000036 * d) * RAD;

// The sun among the stars on day d (counted from noon): the usual short formulas,
// good to about a hundredth of a degree, far finer than a picture needs.
function sunStars(d) {
  const g = norm(357.529 + 0.98560028 * d) * RAD;
  const lam = norm(280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)), l = lam * RAD, e = tilt(d);
  return { lam, ra: Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)), dec: Math.asin(Math.sin(e) * Math.sin(l)) };
}
// The moon among the stars (the short series from the Astronomical Almanac, good to a third of a degree).
function moonStars(d) {
  const T = d / 36525, s = x => Math.sin(x * RAD);
  const lam = 218.32 + 481267.881 * T + 6.29 * s(135.0 + 477198.87 * T) - 1.27 * s(259.3 - 413335.36 * T) + 0.66 * s(235.7 + 890534.22 * T)
    + 0.21 * s(269.9 + 954397.74 * T) - 0.19 * s(357.5 + 35999.05 * T) - 0.11 * s(186.5 + 966404.03 * T);
  const bet = 5.13 * s(93.3 + 483202.02 * T) + 0.28 * s(228.2 + 960400.89 * T) - 0.28 * s(318.3 + 6003.15 * T) - 0.17 * s(217.6 - 407332.21 * T);
  const e = tilt(d), l = lam * RAD, b = bet * RAD;
  const x = Math.cos(b) * Math.cos(l), y = Math.cos(e) * Math.cos(b) * Math.sin(l) - Math.sin(e) * Math.sin(b), z = Math.sin(e) * Math.cos(b) * Math.sin(l) + Math.cos(e) * Math.sin(b);
  return { lam: norm(lam), ra: Math.atan2(y, x), dec: Math.asin(z) };
}
// From a place among the stars to a height above the horizon and a direction (0 north, 90 east).
function fromGround(ra, dec, d, lat, lon) {
  const turn = wrap(norm((18.697374558 + 24.06570982441908 * d) * 15) + lon - ra * DEG), ha = turn * RAD, la = lat * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
  return { alt: alt * DEG, az: norm(az * DEG), turn };      // turn: degrees since it stood highest (negative before)
}

// Where the sun is: { alt, az, turn } in degrees.
export function sunAt(date, lat, lon) { const d = days(date), s = sunStars(d); return fromGround(s.ra, s.dec, d, lat, lon); }

// How much of the moon is lit, whatever the place: phase 0 new, 0.25 first quarter, 0.5 full; lit 0..1.
export function moonPhase(date) {
  const d = days(date), elong = norm(moonStars(d).lam - sunStars(d).lam);
  return { phase: elong / 360, lit: (1 - Math.cos(elong * RAD)) / 2 };
}
export function moonAt(date, lat, lon) { const d = days(date), m = moonStars(d); return Object.assign(fromGround(m.ra, m.dec, d, lat, lon), moonPhase(date)); }

// Sunrise and sunset on the day of `date` (the device's calendar day): { rise, set, noon } as Dates,
// rise and set null where the sun does not cross the horizon that day.
export function sunTimes(date, lat, lon) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  let noon = start.getTime();
  for (let k = 0; k < 2; k++) noon -= sunAt(new Date(noon), lat, lon).turn / 15.041 * 3600000;
  const edge = sign => {
    let t = noon;
    for (let k = 0; k < 3; k++) {
      const dec = sunStars((t - J2000) / DAY).dec, la = lat * RAD;
      const c = (Math.sin(-0.833 * RAD) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec));
      if (c > 1 || c < -1) return null;
      t = noon + sign * Math.acos(c) * DEG / 15.041 * 3600000;
    }
    return new Date(t);
  };
  return { rise: edge(-1), set: edge(1), noon: new Date(noon) };
}

// Without a place: sunrise at 6:00 and sunset at 18:30 by the device's clock, the sun passing through the south.
const RISE = 6, SET = 18.5;
function plainSun(h) {
  h = ((h % 24) + 24) % 24;
  if (h >= RISE && h <= SET) { const p = (h - RISE) / (SET - RISE); return { alt: 62 * Math.sin(Math.PI * p), az: 90 + 180 * p, turn: wrap((h - (RISE + SET) / 2) * 15) }; }
  const q = ((h - SET + 24) % 24) / (24 - (SET - RISE));
  return { alt: -52 * Math.sin(Math.PI * q), az: norm(270 + 180 * q), turn: wrap((h - (RISE + SET) / 2) * 15) };
}

// The weather, of the day (weatherOf) and of the moment (weatherAt), is decided in weather.js.

// ---------- the colours of the hour ----------
// The sky from its top down to the horizon, in five steps (at STOPS), by the sun's height in
// degrees: one list for the morning (cooler: peach and rose), one for the evening (hotter:
// orange to red to violet), and for each the same hours on a day when the sky really burns.
// The night is the night the garden always had.
const K = rows => rows.map(r => [r[0]].concat(r.slice(1).map(rgb)));
function ramp(keys, alt) {
  let i = 0; while (i < keys.length - 2 && alt >= keys[i + 1][0]) i++;
  const a = keys[i], b = keys[i + 1], t = smooth((alt - a[0]) / (b[0] - a[0])), out = [];
  for (let j = 1; j < a.length; j++) out.push(mix(a[j], b[j], t));
  return out;
}
const STOPS = [0, 0.3, 0.58, 0.82, 1];
const NIGHT = ['0a0f2e', '10163a', '151c46', '1f2954', '27335f'], N0 = [-90].concat(NIGHT), N1 = [-18].concat(NIGHT);
const HIGH = [[30, '3384d6', '5a9fe3', '85bdef', 'b3d7f5', 'd9ecf8'], [60, '2c7cd3', '5097e0', '7cb8ee', 'add3f4', 'd4e9f8'], [90, '2a78d0', '4d94de', '78b5ed', 'a9d1f3', 'd0e7f7']];
const AM10 = [10, '4d92d4', '78b0e3', 'a5cbed', 'd2e4f1', 'eef4f0'], PM10 = [10, '478cd2', '73a9df', 'a9c5e2', 'e3d8bc', 'fbe2ae'];
const SKY_AM = K([N0, N1, [-12, '0d1438', '131b48', '1c2656', '2c3768', '3e4878'], [-7, '111c4c', '1b2c66', '2c4382', '4c5f96', '7878a6'],
  [-3.5, '25386f', '40528c', '7c74a4', 'c895a4', 'f4b89c'], [0, '3b568f', '6378aa', 'a79ab6', 'ebb8a6', 'ffdcae'], [4, '4a7aba', '7ca1d0', 'b7c2d8', 'ebd5c4', 'ffe8c6'], AM10].concat(HIGH));
const SKY_PM = K([N0, N1, [-12, '0e1236', '171848', '241f54', '3b2b62', '52386a'], [-7, '1a1f52', '30296a', '5c3c80', 'a0507c', 'd2706a'],
  [-3.5, '2a2f6e', '4f4086', '96527f', 'de6c54', 'f89c50'], [0, '3a4a8c', '6c5e9a', 'c2768c', 'f4945e', 'ffc668'], [4, '4273b6', '7c96c8', 'c6b2b2', 'f5c486', 'ffd88a'], PM10].concat(HIGH));
const HOT_AM = K([N0, N1, [-12, '0e1438', '161b4a', '22285a', '3a3a6e', '54507e'], [-7, '131c4e', '22306c', '40488a', '7a6aa0', 'b488a8'],
  [-3.5, '263870', '4a5090', '9a70a8', 'e48ca0', 'ffb090'], [0, '3c5290', '6c72ac', 'c090b4', 'f8a898', 'ffd49a'], [4, '4a78ba', '80a0d0', 'c4bcd4', 'f6ccb8', 'ffe6c0'], AM10].concat(HIGH));
const HOT_PM = K([N0, N1, [-12, '100f38', '1e1548', '321b56', '58285e', '7a3458'], [-7, '1c1a54', '3c2470', '7a2e7c', 'c03a5e', 'e85a40'],
  [-3.5, '2c2468', '642c80', 'bc3862', 'f25030', 'ff8c30'], [0, '3a3486', '7e4094', 'dc525e', 'ff7632', 'ffb440'], [4, '4264ae', '8a7eba', 'de9a90', 'ffb660', 'ffd272'], [10, '478ad0', '76a6dc', 'b4c4e0', 'e8d8c4', 'fbe6b8']].concat(HIGH));
// the sun's own colour, and the glow it leaves along the horizon
const SUN = K([[-6, 'ff5a30'], [-1.5, 'ff7c38'], [1, 'ffa44e'], [4, 'ffca7c'], [10, 'ffeabc'], [25, 'fff8e8'], [90, 'fffdf4']]);
const GLOW_AM = K([[-12, '44386a'], [-7, 'a0648c'], [-3.5, 'ff9080'], [0, 'ffb482'], [4, 'ffd4a0'], [10, 'ffeacc'], [20, 'fff4e4']]);
const GLOW_PM = K([[-12, '4a2a5a'], [-7, 'b04a5c'], [-3.5, 'ff6a3a'], [0, 'ff9a46'], [4, 'ffc274'], [10, 'ffe4b4'], [20, 'fff2dc']]);
// the clouds: their own body where no light reaches, their tops in the light, and the side a low sun lights from below
const BODY_AM = K([[-18, '161c40'], [-12, '1c2248'], [-7, '303862'], [-3, '50548a'], [0, '6c6c98'], [4, '8488b0'], [10, '8e9cc0'], [20, '909ec4'], [90, '92a2c8']]);
const BODY_PM = K([[-18, '161c40'], [-12, '1c2048'], [-7, '34305e'], [-3, '52447a'], [0, '645286'], [4, '7c749e'], [10, '8a96ba'], [20, '909ec4'], [90, '92a2c8']]);
const TOP_AM = K([[-18, '2a3262'], [-9, '2c3466'], [-4, '6e6494'], [-1, 'd898a0'], [1.5, 'ffc0a0'], [5, 'ffe2c4'], [10, 'fff2e0'], [20, 'ffffff'], [90, 'ffffff']]);
const TOP_PM = K([[-18, '2a3262'], [-9, '2c3466'], [-4, '6c5c8c'], [-1, 'd08c84'], [1.5, 'ffb07a'], [5, 'ffdcaa'], [10, 'fff0d8'], [20, 'ffffff'], [90, 'ffffff']]);
const UNDER_AM = K([[-9.5, '34386c'], [-7, '826090'], [-4.5, 'dc6e96'], [-2, 'ff828c'], [0.5, 'ffa082'], [4, 'ffc496'], [9, 'ffe2be']]);
const UNDER_PM = K([[-9.5, '3a3468'], [-7, '8c4070'], [-4.5, 'e24a60'], [-2, 'ff5c48'], [0.5, 'ff7e3c'], [4, 'ffaa60'], [9, 'ffd6a0']]);
const THIN_AM = K([[-18, '2a3260'], [-12, '2a3464'], [-9, '56548c'], [-6.5, 'a878a8'], [-4, 'ee8cae'], [-1.5, 'ffa6a6'], [1, 'ffc8b0'], [5, 'ffe8d0'], [12, 'ffffff'], [90, 'ffffff']]);
const THIN_PM = K([[-18, '2a3260'], [-12, '2a3260'], [-9, '5a4a80'], [-6.5, 'b4608c'], [-4, 'f06c84'], [-1.5, 'ff8a78'], [1, 'ffb890'], [5, 'ffe4c0'], [12, 'ffffff'], [90, 'ffffff']]);
const grey = c => { const l = 0.3 * c[0] + 0.5 * c[1] + 0.2 * c[2]; return [l, l, l * 1.05]; };
const vivid = (c, k) => { const l = 0.3 * c[0] + 0.5 * c[1] + 0.2 * c[2]; return [clamp(c[0] + (c[0] - l) * k, 0, 255), clamp(c[1] + (c[1] - l) * k, 0, 255), clamp(c[2] + (c[2] - l) * k, 0, 255)]; };

// What storm, dust and fog do to the sky's five colours, top to horizon.
const STORM = [[66, 74, 94], [84, 92, 112], [108, 116, 134], [140, 147, 160], [172, 178, 184]], DUSTY = [222, 190, 142], DUSTY_LOW = [236, 168, 102], DZ = [0.4, 0.5, 0.62, 0.74, 0.82], FZ = [0.74, 0.84, 0.94, 1, 1], SZ = [0.56, 0.62, 0.7, 0.78, 0.84];

// Sunrise and sunset are the same all day: worked out once for a day and a place.
let timesKey = '', timesVal = [RISE, SET];
function riseSet(date, p) {
  const k = dayNumber(date) + '|' + p.lat + '|' + p.lon;
  if (k !== timesKey) { timesKey = k; const t = sunTimes(date, p.lat, p.lon), hr = d => (d ? d.getHours() + d.getMinutes() / 60 : null); timesVal = [hr(t.rise), hr(t.set)]; }
  return timesVal;
}

// How far the moon leans, as we see it: tilted to the left when it rises, upright in the south, tilted to the right when it sets.
function moonRoll(m, p) {
  const la = (p ? p.lat : 40) * RAD, H = (m.turn || 0) * RAD, q = Math.atan2(Math.sin(H), Math.tan(la) * 0.97);
  return q;                                                             // (south of the equator it hangs the other way up: the sum gives that by itself)
}

// Everything the picture needs to know about this moment.
//   o = { place: { lat, lon } | null, now: Date, hour: 0..24 (instead of the clock, for trying out),
//         shift: { alt, f, dir, pm } (a film lets the sun sink or rise: f 0..1 of the way to that height;
//         dir -1 only ever lower, 1 only ever higher, 0 either way; pm 0 morning colours, 1 evening),
//         weather: a day's number to take the weather of instead of today's, or { cum, wisp, deck, haze,
//         fire, ... } to set parts of it by hand (for trying out),
//         air: what passes over the garden at this moment (weather.js weatherAt; missing = nothing) }
//         night: the sky this night has (night.js; missing = the one the date gives), sky: the one the student chose for every night
// What comes back, besides where the sun and the moon are: grad (the sky's five colours, top to
// horizon; top, mid and hor are three of them), air (the colour of the haze), sunCol and sunR (the
// sun's colour and its size in units), glow (the light along the horizon), wx (the weather), fire and
// cast (as in the weather, but as a film may have changed them), light (how shadows fall: a = how
// dark, x and y = how far a shadow reaches sideways and toward us for each unit of height, col),
// tints (the light laid over the land).
export function skyState(o) {
  o = o || {};
  const real = o.now instanceof Date && !isNaN(o.now) ? o.now : new Date();
  const date = o.hour == null ? real : new Date(new Date(real.getFullYear(), real.getMonth(), real.getDate()).getTime() + clamp(+o.hour || 0, 0, 24) * 3600000);
  const hour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const p = o.place && isFinite(+o.place.lat) && isFinite(+o.place.lon) ? { lat: clamp(+o.place.lat, -89, 89), lon: +o.place.lon } : null;
  const ph = moonPhase(date);
  let sun, moon, rise = RISE, set = SET;
  if (p) {
    sun = sunAt(date, p.lat, p.lon); moon = moonAt(date, p.lat, p.lon);
    const t = riseSet(date, p); rise = t[0]; set = t[1];
  } else {
    sun = plainSun(hour);
    moon = Object.assign(plainSun(hour - ph.phase * 24), ph); moon.alt *= 0.85;
  }
  const south = !p || p.lat >= 0 ? 180 : 0;                             // we look toward the sun's side of the sky
  let pm = clamp(0.5 + 1.2 * Math.sin(sun.turn * RAD)), alt = sun.alt, az = sun.az, film = 0;
  if (o.shift && o.shift.f > 0 && !(o.shift.dir < 0 && alt <= o.shift.alt) && !(o.shift.dir > 0 && alt >= o.shift.alt)) {
    const f = clamp(o.shift.f), to = o.shift.pm != null ? o.shift.pm : 1;   // shift.pm: 0 a morning light, 1 (default) an evening one
    alt = lerp(alt, o.shift.alt, f); pm = lerp(pm, to, f); film = f;
    if (o.shift.alt > -8) az += wrap(south + (to > 0.5 === (south === 180) ? 64 : -64) - az) * f;   // a film's low sun stands where a low sun does: ahead of us, to one side
  }
  const own = NIGHTS[o.night] ? o.night : nightOf(date, o.sky, ph.lit), late = smooth((-8 - alt) / 7), look = nightLook(own, late);      // (late: the last of the sunset is gone)
  const base = o.weather != null && typeof o.weather !== 'object' && isFinite(+o.weather) ? weatherOf(+o.weather) : weatherOf(dayNumber(date));
  const w = o.air || CALM;                                               // what passes over the garden just now (weather.js weatherAt)
  let wx = o.weather && typeof o.weather === 'object' ? Object.assign({}, base, o.weather) : base;
  const hazy = Math.max(w.haze, 0.5 * w.fog, 0.8 * w.dust); if (hazy > wx.haze) wx = Object.assign({}, wx, { haze: hazy });
  let fire = clamp(lerp(wx.dawn, wx.fire, pm)), free = smooth((-5.5 - alt) / 9) * (look.rare ? 0.9 : 0.55), cast = clamp(Math.max(wx.cast * (1 - 0.8 * w.open), w.cast) * (1 - free * (1 - clamp(1.5 * Math.max(w.storm, w.rain, w.snow)))));      // (free: how much of a night the clouds leave open)
  if (film > 0) { fire = lerp(fire, Math.max(fire, 0.8), film); cast *= 1 - film; }     // the low sun of a film is always a good one

  const night = smooth((4 - alt) / 16), stars = smooth((-3 - alt) / 9), warm = smooth(1 - Math.abs(alt - 1.5) / 13);
  const dusk = smooth(1 - Math.abs(alt + 4) / 7);                       // the blue and violet minutes when the sun is just under the horizon
  // the sky's colours: morning or evening, burning or dull, milky or clear, under heavy cloud greyer
  const low = smooth(1 - Math.abs(alt + 1) / 12), heat = clamp((fire - 0.45) / 0.55), dull = clamp((0.45 - fire) / 0.45) * low, hz = clamp(wx.haze) * (1 - night);
  const am = ramp(SKY_AM, alt), ev = ramp(SKY_PM, alt), amH = heat > 0.01 ? ramp(HOT_AM, alt) : am, evH = heat > 0.01 ? ramp(HOT_PM, alt) : ev;
  const tonight = smooth((-5.5 - alt) / 9) * (1 - 0.55 * cast);                // how far the sky has taken on the colours of this night (night.js)
  const pale = mix([226, 234, 240], mix([255, 232, 206], [255, 222, 182], pm), warm), HZ = [0.06, 0.12, 0.22, 0.34, 0.46];
  const grad = am.map((c, i) => {
    let v = mix(mix(c, ev[i], pm), mix(amH[i], evH[i], pm), heat);
    if (dull > 0.01) v = mix(v, grey(v), 0.42 * dull);
    if (tonight > 0.01) v = mix(v, mix(look.sky[i], [104, 122, 176], 0.1 * smooth((moon.alt + 1) / 12) * ph.lit), tonight);
    v = mix(v, pale, hz * HZ[i]);
    if (cast > 0.01) v = mix(v, mix(grey(v), [150, 156, 170], 0.3 * (1 - night)), 0.62 * cast);
    if (w.storm > 0.01) v = mix(v, mix(STORM[i], [14, 17, 34], night), 0.8 * w.storm);                                             // a thunderstorm: slate above, paler under the clouds' far edge
    if (w.dust > 0.01) v = mix(v, mix(mix(DUSTY, DUSTY_LOW, warm), [52, 42, 46], night), w.dust * DZ[i]);                       // dust in the air: the sky goes the colour of the sand, most of all low down
    if (w.snow > 0.01) v = mix(v, mix(mix([196, 206, 220], [226, 206, 206], 0.6 * warm), [44, 52, 78], night), Math.min(1, 1.3 * w.snow) * SZ[i]);      // falling snow: a pale, even sky
    if (w.fog > 0.01) v = mix(v, mix(mix([206, 213, 219], [238, 214, 196], 0.6 * warm), [40, 48, 72], night), w.fog * FZ[i]);
    return v;
  });
  const top = grad[0], mid = grad[2], hor = grad[4];
  const place = (alt, az) => ({ x: 0.5 + wrap(az - south) / 250, up: Math.sin(alt * RAD) });
  const sp = place(alt, az), mp = place(moon.alt, moon.az);
  const moonUp = smooth((moon.alt + 1) / 6), moonLight = moonUp * moon.lit * night;
  const lowSun = smooth(1 - alt / 14);
  const sunCol = mix(mix(ramp(SUN, alt)[0], [255, 206, 172], 0.28 * (1 - pm) * lowSun), [255, 190, 112], 0.55 * w.dust);
  const glowCol = vivid(mix(ramp(GLOW_AM, alt)[0], ramp(GLOW_PM, alt)[0], pm), 0.3 * heat);
  const glowA = smooth((alt + 12) / 6) * (1 - 0.8 * smooth((alt - 1) / 8)) * (1 - smooth((alt - 8) / 14)) * (0.55 + 0.6 * fire) * (1 - 0.7 * cast) * (1 - 0.6 * w.fog);
  const air = mix(mix(hor, [238, 243, 247], 0.3 * (1 - night) * (1 - warm)), glowCol, 0.3 * Math.min(1, glowA)).map((v, i) => lerp(v, [54, 52, 104][i], 0.75 * smooth((-3.5 - alt) / 4)));      // (once the sun is well down the mountains turn blue, not red)
  // shadows: from the sun while it is up, faintly from a bright moon at night
  // (the picture holds the sun's whole path in front of us, so its light always comes from ahead and from one side)
  const rel = a => clamp(wrap(a - south), -125, 125) * 0.52 * RAD;
  const sunA = smooth((alt + 0.6) / 4) * clamp(1 - cast * 1.5) * (1 - 0.75 * w.fog) * (1 - 0.6 * w.snow) * (1 - 0.45 * w.dust), moonA = 0.36 * moonLight * smooth((-alt - 5) / 5);
  const byMoon = moonA > sunA, la = byMoon ? rel(moon.az) : rel(az), lh = byMoon ? Math.max(moon.alt, 8) : alt;
  const len = 0.3 + 1.6 * Math.pow(clamp(1 - lh / 40), 2.2);
  return {
    date, hour, rise, set, alt, pm, night, stars, warm, dusk, day: 1 - night, top, mid, hor, grad, air,
    sun: { x: sp.x, up: sp.up, alt, az },
    moon: { x: mp.x, up: mp.up, alt: moon.alt, az: moon.az, phase: moon.phase, lit: moon.lit, show: moonUp, roll: moonRoll(moon, p) },
    own, tonight, look, late, seed: nightNo(date), south: south === 0, turn: turnOf(hour, south === 0),
    moonLight, wx, fire, cast, sunCol, sunR: 12.5 + 8.5 * lowSun, glow: { col: glowCol, a: glowA },
    clock: (date.getTime() - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 1000, fixed: o.hour != null,
    light: { a: Math.max(sunA, moonA), x: -Math.sin(la) * len, y: Math.cos(la) * len, moon: byMoon, col: byMoon ? [10, 16, 48] : mix([22, 50, 74], [46, 36, 86], warm) },
    mist: Math.max(0.9 * w.mist, smooth((alt + 7) / 5) * (1 - smooth((alt - 3) / 9)) * (1 - pm) * (0.22 + 0.78 * wx.mist)),   // a little mist in the first light, more on some mornings
    w,
    // the light that falls on the land: [colour, strength] laid over it in turn
    // (around the full moon, while it is up, the night garden is a little brighter still: HANDOFF.md 10.2 P1.6)
    tints: [[mix([14, 20, 60], look.land, 0.7 * tonight), (0.62 - 0.12 * moonLight - 0.1 * moonUp * smooth(1 - Math.abs(moon.phase - 0.5) / 0.06)) * night], [mix([52, 72, 142], [74, 60, 140], pm), 0.24 * dusk * (1 - 0.5 * night)],
      [mix([255, 172, 124], [255, 150, 80], pm), (0.12 + 0.1 * fire) * warm * (1 - night)], [[122, 130, 148], 0.24 * cast * (1 - night)],
      [[44, 54, 78], 0.36 * w.storm * (1 - 0.6 * night)], [[46, 58, 66], 0.13 * w.wet * (1 - 0.5 * night)], [mix([238, 186, 118], [240, 150, 84], warm), 0.26 * w.dust * (1 - 0.7 * night)], [[196, 204, 212], 0.16 * w.fog * (1 - night)], [[255, 226, 170], 0.12 * Math.max(w.open, 0.5 * w.sunny) * (1 - night)]],
  };
}

// ---------- drawing ----------
function glow(c, x, y, r, col, a) {
  if (a <= 0.004 || r <= 0) return;
  const g = c.createRadialGradient(x, y, 0, x, y, r);                  // fading the way real light does, so that no edge shows
  g.addColorStop(0, css(col, a)); g.addColorStop(0.2, css(col, a * 0.62)); g.addColorStop(0.4, css(col, a * 0.34)); g.addColorStop(0.6, css(col, a * 0.15)); g.addColorStop(0.8, css(col, a * 0.04)); g.addColorStop(1, css(col, 0));
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };

// A soft glow that is wider than it is high (rx across, ry up and down).
function oval(c, x, y, rx, ry, col, a) {
  if (a <= 0.004 || rx <= 0 || ry <= 0) return;
  c.save(); c.translate(x, y); c.scale(1, ry / rx); glow(c, 0, 0, rx, col, a); c.restore();
}

// How the light of this moment falls on each kind of cloud (clouds.js colours them from this):
// shade = the cloud's own body, top to bottom of its picture (the bottom is nearer the horizon);
// lights = [mask, colours, strength]: 'ul' and 'ur' the light from the upper left and right,
// 'dn' the light a low sun throws on the undersides, 'up' on the tops, 'core' the thick middle.
function cloudLight(st, heavy) {
  const alt = st.alt, pm = st.pm, n = st.night, heat = clamp((st.fire - 0.4) / 0.6), dull = clamp((0.4 - st.fire) / 0.4);
  const two = (a, b, at) => mix(ramp(a, at)[0], ramp(b, at)[0], pm);
  const dim = (c, to) => (heavy > 0.01 ? mix(c, mix(to || [140, 146, 164], [40, 46, 80], n), heavy * 0.8) : c);   // under a grey sky the clouds are grey, and darker than it
  const body = at => dim(two(BODY_AM, BODY_PM, at), [84, 90, 112]);
  const under = at => dim(mix(vivid(two(UNDER_AM, UNDER_PM, at), 0.45 * heat), two(BODY_AM, BODY_PM, at), 0.7 * dull));
  const top = dim(mix(two(TOP_AM, TOP_PM, alt), [104, 118, 172], 0.55 * st.moonLight * n));
  const thin = dim(mix(mix(vivid(two(THIN_AM, THIN_PM, alt), 0.35 * heat), two(BODY_AM, BODY_PM, alt), 0.5 * dull * smooth(1 - Math.abs(alt + 2) / 9)), [112, 126, 178], 0.4 * st.moonLight * n));
  const wDn = smooth((9 - alt) / 7) * smooth((alt + 9.5) / 4.5) * (1 - 0.8 * heavy) * (1 - 0.5 * dull);
  const wTop = Math.max(smooth((alt + 3) / 8), n * (0.3 + 0.5 * st.moonLight));
  const src = n > 0.6 && st.moon.show > 0.3 ? st.moon.x : st.sun.x, sd = clamp((src - 0.5) * 3, -1, 1), l = clamp(0.5 - sd * 0.75), r = clamp(0.5 + sd * 0.75), m = Math.max(l, r, 0.01);
  const tn = 0.8 * st.tonight * (1 - 0.7 * heavy), near = c => (tn > 0.01 ? mix(c, st.look.cloud[0], tn) : c), edge = c => (tn > 0.01 ? mix(c, st.look.cloud[1], 0.62 * tn) : c);
  const b0 = near(body(alt)), air = st.air;
  const out = {
    wisps: { shade: [edge(thin)], lights: [['core', [mix(thin, b0, 0.42)], 0.7]] },
    deck: { shade: [mix(b0, air, 0.25), mix(b0, air, 0.5)], lights: [['up', [mix(top, air, 0.2), mix(top, air, 0.45)], wTop * 0.85], ['dn', tn > 0.3 ? [st.look.cloud[1], st.look.cloud[1]] : [under(alt - 2), mix(under(alt + 3), st.glow.col, 0.35)], Math.max(wDn, 0.7 * tn)]] },
    cumulus: { shade: [b0, mix(b0, air, 0.3)], lights: [['ul', [top, mix(top, air, 0.25)], wTop * l / m], ['ur', [top, mix(top, air, 0.25)], wTop * r / m], ['dn', tn > 0.3 ? [st.look.cloud[1], st.look.cloud[1]] : [under(alt - 1.5), under(alt + 2.5)], Math.max(wDn, 0.62 * tn)]] },
    sheet: { shade: [mix([112, 117, 136], [28, 32, 58], n)], lights: [['up', [mix([160, 166, 182], [46, 52, 86], n)], 0.7]] },
  };
  const w = st.w, dark = 0.7 * w.storm, dirt = c => mix(mix(c, mix([76, 84, 106], [20, 24, 44], n), dark), mix([226, 186, 132], [60, 48, 50], n), 0.55 * w.dust), foggy = c => mix(c, st.mid, Math.max(0.6 * w.fog, 0.45 * w.snow));
  if (dark > 0.01 || w.dust > 0.01 || w.fog > 0.01 || w.snow > 0.01) for (const k of Object.keys(out)) { const s = out[k]; s.shade = s.shade.map(c => foggy(dirt(c))); for (const v of s.lights) v[1] = v[1].map(c => foggy(mix(c, dirt(c), 0.75))); }
  // the great heaps the weather brings: bright above while the sun reaches them, their bellies heavy and grey
  const belly = mix(b0, mix([98, 106, 130], [24, 28, 50], n), 0.35 + 0.4 * w.storm), crown = c => mix(c, mix([128, 136, 156], [36, 42, 70], n), 0.62 * w.storm);
  out.heap = { shade: [foggy(dirt(mix(belly, top, 0.1))), foggy(dirt(mix(belly, air, 0.22)))], lights: out.cumulus.lights.map(v => [v[0], v[1].map(crown), v[2] * (1 - 0.35 * w.storm)]) };
  const q = c => (c[0] >> 2) + '.' + (c[1] >> 2) + '.' + (c[2] >> 2);
  for (const k of Object.keys(out)) { const s = out[k]; s.key = s.shade.map(q).join('/') + '|' + s.lights.map(v => v[0] + v[1].map(q).join('/') + ':' + Math.round(v[2] * 24)).join('|'); }
  return out;
}

export function createSky(help) {
  // The falling star, on its own, every frame, over the sky (which the gardens keep and paint again only now and then).
  function streak(c, t) {
    if (!shoot) return; const f = (t - shoot.t0) / shoot.life;
    if (f >= 1 || f < 0) { shoot = null; nextShoot = t + 10 + Math.random() * 24; return; }
    const s = shoot.s, d = f * 420 * s, tail = Math.min(d, 150 * s), hx = shoot.x + shoot.vx * d, hY = shoot.y + shoot.vy * d, a = Math.sin(Math.PI * f) * shoot.a;
    c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';      // (in the sky's own place: the caller has set it)
    const g = c.createLinearGradient(hx, hY, hx - shoot.vx * tail, hY - shoot.vy * tail); g.addColorStop(0, css([255, 255, 255], a)); g.addColorStop(1, css([190, 210, 255], 0));
    c.strokeStyle = g; c.lineWidth = 1.6 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(hx, hY); c.lineTo(hx - shoot.vx * tail, hY - shoot.vy * tail); c.stroke();
    glow(c, hx, hY, 7 * s, [255, 255, 255], a); c.restore();
  }                                          // (help: the helper beside the page, for the clouds)
  let shoot = null, nextShoot = 6, atOnce = 0, moonSeen = false;
  const night = createNight(), veilCv = sheet(8, 8), VC = veilCv.getContext('2d');
  const clouds = createClouds(help), dome = sheet(8, 8), DC = dome.getContext('2d'), low = sheet(8, 8), LC = low.getContext('2d'), light = createLight(clouds.through);
  const LAYERS = ['wisps', 'deck', 'cumulus', 'sheet', 'heap'], LOW = 0.3;       // LOW: how much of the sky, from the horizon up, the haze takes
  let domeKey = '', lightKey = '', specs = null, madeSeen = -1, turn = 0, eager = true;

  // The sky itself, without sun, stars or clouds: painted small (it is all soft) whenever the light
  // has changed, and laid on large. The colours from top to horizon; the glow on the sun's side when
  // it is low and the brighter sky round it by day; the far side cooler, with the rose band and the
  // blue shadow under it that follow a sunset; milky air near the horizon on a hazy day.
  function paintDome(st, dw, dh, heavy, bright) {
    const c = DC;
    if (dome.width !== dw || dome.height !== dh) { dome.width = dw; dome.height = dh; }
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const g = c.createLinearGradient(0, 0, 0, dh); st.grad.forEach((col, i) => g.addColorStop(STOPS[i], css(col))); c.fillStyle = g; c.fillRect(0, 0, dw, dh);
    const sx = st.sun.x * dw, sy = dh - st.sun.up * dh * 0.9, ga = st.glow.a * bright, far = sx < dw / 2 ? dw * 1.04 : -dw * 0.04;
    c.globalCompositeOperation = 'screen';
    if (st.alt > -2) oval(c, sx, sy, dh * 0.62, dh * 0.62, mix([255, 255, 255], st.sunCol, 0.5), 0.24 * smooth((st.alt + 2) / 8) * bright * (1 - 0.6 * st.cast));   // the sky is brighter round the sun
    if (ga > 0.01) {
      oval(c, sx, dh * 1.02, dw * 1.0 + dh * 0.6, dh * 0.62, st.glow.col, 0.5 * ga);
      oval(c, sx, dh * 1.0, dw * 0.45 + dh * 0.3, dh * 0.3, mix(st.glow.col, st.sunCol, 0.5), 0.62 * ga);
      oval(c, sx, dh * 0.99, dw * 0.2 + dh * 0.12, dh * 0.13, mix(st.sunCol, [255, 255, 236], 0.35), 0.5 * ga * smooth((st.alt + 7) / 6));
    }
    const belt = smooth((1.5 - st.alt) / 3.5) * (1 - smooth((-st.alt - 5) / 4.5)) * (1 - st.cast) * bright;
    if (belt > 0.01) oval(c, far, dh * 0.8, dw * 0.95, dh * 0.17, mix([236, 158, 186], [244, 150, 170], st.pm), 0.34 * belt);
    c.globalCompositeOperation = 'source-over';
    if (belt > 0.01) oval(c, far, dh * 1.02, dw * 0.9, dh * 0.13, [52, 66, 118], 0.34 * belt);
    const lowDay = smooth(1 - Math.abs(st.alt - 2) / 12) * (1 - st.night);
    if (lowDay > 0.01) { const fg = c.createLinearGradient(sx, 0, far, 0); fg.addColorStop(0, 'rgba(26,30,76,0)'); fg.addColorStop(1, css([26, 30, 76], 0.2 * lowDay)); c.fillStyle = fg; c.fillRect(0, 0, dw, dh); }
    const hz = clamp(st.wx.haze) * (1 - st.night);
    if (hz > 0.02) { const hg = c.createLinearGradient(0, dh * 0.45, 0, dh); hg.addColorStop(0, css(st.air, 0)); hg.addColorStop(1, css(st.air, 0.6 * hz)); c.fillStyle = hg; c.fillRect(0, dh * 0.45, dw, dh * 0.55); }
    if (heavy > 0.01) { c.fillStyle = css(mix([104, 110, 130], [30, 34, 60], st.night), 0.3 * heavy); c.fillRect(0, 0, dw, dh); }
    // its lowest part once more, fading out upward: this is laid over the far clouds as the air between
    const lh = Math.max(4, Math.round(dh * LOW)), l = LC;
    if (low.width !== dw || low.height !== lh) { low.width = dw; low.height = lh; }
    l.setTransform(1, 0, 0, 1, 0, 0); l.globalAlpha = 1; l.globalCompositeOperation = 'copy'; l.drawImage(dome, 0, dh - lh, dw, lh, 0, 0, dw, lh);
    l.globalCompositeOperation = 'destination-in';
    const lg = l.createLinearGradient(0, 0, 0, lh); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.55, 'rgba(0,0,0,0.4)'); lg.addColorStop(1, 'rgba(0,0,0,1)'); l.fillStyle = lg; l.fillRect(0, 0, dw, lh);
    l.globalCompositeOperation = 'source-over';
  }
  // Lightning as it is seen from far off at night: no bolt, only a soft light that swells behind the clouds.
  function farGlow(c, w, hy, s, x, a, st) {
    const X = x * w, Y = hy * (0.5 + 0.22 * hash(x * 31)), k = a * (1.05 - 0.15 * st.night);
    c.globalCompositeOperation = 'screen';
    oval(c, X, Y, 250 * s, 120 * s, [186, 200, 246], 0.6 * k); oval(c, X + (hash(x * 7) - 0.5) * 150 * s, Y - 36 * s, 130 * s, 60 * s, [222, 228, 255], 0.62 * k); oval(c, X - 50 * s, Y + 34 * s, 96 * s, 40 * s, [236, 232, 255], 0.5 * k);
    c.globalCompositeOperation = 'source-over';
  }

  // Paints the whole sky. box = { w, h: size in the canvas's own pixels, hy: the horizon's y, s: pixels for one
  // unit of the picture, drift: how far the walker has gone (clouds slide a little) }, more = { rest, cloud, calm }.
  // (bloom, below, adds the sun's wide light afterwards, over whatever stands on the horizon.)
  // more.under: only what hardly moves, up to the thin high clouds. That may be kept as a picture for a moment; over() then lays the
  // heaped clouds before it in every picture, so that they glide evenly.
  const onWay = (st, t) => { const wx = st.wx; if (way == null || waySeed !== wx.seed || st.fixed !== wayFixed) { way = (st.fixed ? t + 500 : st.clock) * wx.wind; waySeed = wx.seed; wayFixed = st.fixed; } else way += clamp(t - wayAt, 0, 2) * wx.wind; wayAt = t; };
  const thinned = st => 1 - st.tonight * (st.look.rare ? 0.62 : 0.42), layer = (c, st, box, calm) => { const { w, hy, s } = box, u = s * clamp(hy / (300 * s), 0.6, 1.1), gone = calm ? 0 : way + (box.run || 0), walk = box.drift || 0; return (k, base, a) => { const hh = k === 'sheet' ? Math.max(clouds.tall(k) * u, hy + 8 * u) : clouds.tall(k) * u; clouds.draw(c, k, -gone * clouds.speed(k) * u - walk * clouds.along(k), hy - base * u - hh, hh, u, w, a, calm); }; };      // (a low sky has smaller clouds; box.run: how much farther a strong wind has carried them)
  function draw(c, st, box, t, more) {
    const { w, h, hy, s } = box, rest = (more && more.rest) || 0, calm = more && more.calm, heavy = clamp(((more && more.cloud) || 0) + rest * 0.6);
    const rare = (more && more.rare) || null;                             // what a film may add: { shower, moon, moonA, rays, bow } each 0..1
    const wx = st.wx, bright = 0.55 + 0.45 * (1 - rest);
    const grey = clamp(heavy + 0.9 * smooth((st.cast - 0.3) / 0.35));     // the grey sheet: a film's rain, or a heavy day
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const dw = Math.max(24, Math.ceil(w / 5)), dh = Math.max(24, Math.ceil(hy / 5));
    const dk = [dw, dh, Math.round(st.alt * 16), Math.round(st.pm * 24), Math.round(st.sun.x * 160), Math.round(st.fire * 24), Math.round(st.cast * 24), Math.round(heavy * 32), Math.round(rest * 32), wx.seed, st.own, Math.round(st.tonight * 40), Math.round(st.moonLight * 12), Math.round(wx.haze * 24), Math.round(st.w.storm * 24), Math.round(st.w.dust * 24), Math.round(st.w.fog * 24), Math.round(st.w.snow * 24)].join('|');
    if (dk !== domeKey) { domeKey = dk; paintDome(st, dw, dh, heavy, bright); }
    c.drawImage(dome, 0, 0, dw, dh, 0, 0, w, hy + 1); c.fillStyle = css(st.hor); c.fillRect(0, hy, w, Math.min(h - hy, 6 * s + 2));

    const sx = st.sun.x * w, sy = hy - st.sun.up * hy * 0.9, mx = st.moon.x * w, my = hy - st.moon.up * hy * 0.9;
    const sunCol = st.sunCol;

    // stars (none through a storm, fog, falling snow or thick dust)
    const veil = clamp(1.2 * Math.max(st.w.storm, st.w.fog, st.w.rain, st.w.snow, 0.8 * st.w.dust)), deep = Math.max(8, Math.round(hy) + 1);
    const starA = st.stars * (0.45 + 0.55 * (1 - rest)) * (1 - veil) * (1 - 0.4 * clamp(st.cast * 1.4)) * (1 - (st.look.rare ? 0.22 : 0.42) * st.moonLight);
    if (st.stars > 0.01 && veil < 0.99) {
      night.draw(c, lateName(st.own, st.late), w, deep, s, t, { a: starA, calm, all: calm || atOnce > 0, seed: st.seed, turn: st.turn, south: st.south, moon: st.moon.show > 0.5 ? { x: mx, y: my, r: 17 * s } : null });
      c.globalCompositeOperation = 'lighter';      // now and then a star falls
      if (!calm && st.stars > 0.85 && veil < 0.2) {
        if (!shoot && t > nextShoot) {
          const dir = Math.random() < 0.5 ? -1 : 1, ang = 0.3 + Math.random() * 0.4;
          shoot = { x: w * (0.2 + 0.6 * Math.random()), y: hy * (0.05 + 0.3 * Math.random()), vx: Math.cos(ang) * dir, vy: Math.sin(ang), t0: t, life: 0.55 + Math.random() * 0.4, s, a: st.stars };
        }
        if (shoot) shoot.a = st.stars;      // (it is drawn by streak(), over the sky the garden keeps: the sky need not be painted again for it)
      } else if (t > nextShoot) nextShoot = t + 4 + Math.random() * 10;
      c.globalCompositeOperation = 'source-over';
    }
    // a shower of falling stars (a rare moment of a film): they all fly out from one place in the sky
    if (rare && rare.shower > 0.01 && !calm && st.stars > 0.15) {
      c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      for (let i = 0; i < 16; i++) {
        const P = 0.8 + hash(i * 4.1) * 1.1, ph = t / P + hash(i * 7.3), n = Math.floor(ph), f = (ph - n) * P / 0.7;
        if (f >= 1) continue;
        const sd = i * 13.7 + n * 3.3, x0 = w * (0.04 + 0.92 * hash(sd)), y0 = hy * (0.03 + 0.5 * hash(sd + 1.7));
        let dx = x0 - w * 0.8, dy = y0 + hy * 0.12; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
        const len = (240 + 260 * hash(sd + 2.9)) * s, d = f * len, tail = Math.min(d, (80 + 100 * hash(sd + 4.4)) * s), hx = x0 + dx * d, hY = y0 + dy * d;
        const a = Math.sin(Math.PI * f) * rare.shower * st.stars * bright * clamp((hy * 0.92 - hY) / (hy * 0.2));
        if (a < 0.02) continue;
        const g = c.createLinearGradient(hx, hY, hx - dx * tail, hY - dy * tail); g.addColorStop(0, css([255, 255, 255], a)); g.addColorStop(0.3, css([226, 234, 255], a * 0.5)); g.addColorStop(1, css([190, 210, 255], 0));
        c.strokeStyle = g; c.lineWidth = (1.3 + 1.1 * hash(sd + 5.1)) * s; c.beginPath(); c.moveTo(hx, hY); c.lineTo(hx - dx * tail, hY - dy * tail); c.stroke();
        glow(c, hx, hY, 7 * s, [255, 255, 255], a);
      }
      c.globalCompositeOperation = 'source-over';
    }

    // the moon, in the shape it really has tonight, with its real face (night.js)
    if (st.moon.show > 0.01 && st.moon.lit > 0.012) {
      moonSeen = true; night.moonWork(more && more.hurry ? 60 : st.night > 0.3 ? 6 : 2, calm || atOnce > 0);
      if (night.moonReady()) {
        const R = 16.5 * s, clear = bright * (1 - 0.85 * veil) * (1 - clamp(rare ? rare.moonA || 0 : 0)), a = st.moon.show * (0.3 + 0.7 * st.night) * clear, low = smooth(1 - (st.moon.alt - 1) / 15) * st.night, col = mix([252, 249, 240], [255, 206, 148], 0.75 * low), f = night.face('sky', R, st.moon.phase, col), m = -f.n / 2, shine = st.moonLight * clear, halo = mix([196, 212, 255], [255, 208, 160], 0.6 * low);
        const dark = smooth((st.night - 0.6) / 0.35) * st.moon.show * clear, px = Math.ceil(R);
        c.imageSmoothingEnabled = true;
        if (dark > 0.01) {                                              // no star shines through its dark side: the sky's plain colours there, fading out before its edge, so that no round shape shows
          if (veilCv.width !== px * 2) veilCv.width = veilCv.height = px * 2; const v = VC; v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'source-over'; v.globalAlpha = 1; v.translate(px - mx, px - my);
          v.drawImage(dome, 0, 0, dw, dh, 0, 0, w, hy + 1); night.plain(v, w, deep, starA); v.setTransform(1, 0, 0, 1, 0, 0); v.globalCompositeOperation = 'destination-in';
          const vg = v.createRadialGradient(px, px, px * 0.4, px, px, px); vg.addColorStop(0, 'rgba(0,0,0,1)'); vg.addColorStop(1, 'rgba(0,0,0,0)'); v.fillStyle = vg; v.fillRect(0, 0, px * 2, px * 2);
          c.globalAlpha = dark; c.drawImage(veilCv, mx - px, my - px); c.globalAlpha = 1;
        }
        // the light comes from the lit side, not from the middle of the whole ball
        const off = 0.8 * R * (1 - st.moon.lit) * (st.moon.phase < 0.5 ? 1 : -1), gx = mx + Math.cos(st.moon.roll) * off, gy = my + Math.sin(st.moon.roll) * off;
        c.globalCompositeOperation = 'screen';                          // its light in the air: strong and narrow, then wide and hardly there
        glow(c, gx, gy, R * 13, mix(halo, st.look.low[0], 0.15), 0.26 * shine); glow(c, gx, gy, R * 4.6, halo, 0.44 * shine); glow(c, gx, gy, R * 2, mix(halo, [255, 255, 255], 0.5), 0.42 * shine * (0.4 + 0.6 * st.moon.lit));
        c.globalCompositeOperation = 'source-over';
        c.save(); c.translate(mx, my); c.rotate(st.moon.roll);
        c.globalAlpha = clamp(a); c.drawImage(f.lit, m, m); c.restore(); c.globalAlpha = 1;
      }
    }
    // a great full moon that rises behind the garden wall (a rare moment): the land is drawn over its lower part
    if (rare && rare.moonA > 0.01) {
      night.moonWork(40, calm || atOnce > 0);
      const R = Math.min(44 * s, w * 0.13), x = w * 0.64, y = hy + R * 1.2 - clamp(rare.moon) * (R * 1.2 + hy * 0.4), a = clamp(rare.moonA) * bright;
      c.globalCompositeOperation = 'screen';
      glow(c, x, y, R * 6, [186, 200, 246], 0.2 * a); glow(c, x, y, R * 1.9, [226, 230, 250], 0.34 * a);
      c.globalCompositeOperation = 'source-over';
      if (night.moonReady()) { const f = night.face('great', R, 0.5, [255, 251, 240]); c.globalAlpha = a; c.save(); c.translate(x, y); c.rotate(-0.5); c.drawImage(f.lit, -f.n / 2, -f.n / 2); c.restore(); c.globalAlpha = 1; }
    }
    night.lights(c, st.own, w, deep, t, { calm, glow: clamp(starA * 1.02) * smooth((st.tonight - 0.3) / 0.6) });      // northern lights pass before the stars and the moon

    // the sun: a soft disc in its own light, larger and redder when it is low (the clouds pass in front of it)
    if (st.alt > -9) {
      const up = smooth((st.alt + 9) / 9) * bright * (1 - 0.5 * st.cast) * (1 - 0.85 * smooth(st.w.snow * 1.6)) * (1 - 0.6 * st.w.storm) * (1 - 0.35 * st.w.fog), R = st.sunR * s, high = smooth((st.alt - 4) / 16);
      c.globalCompositeOperation = 'screen';                            // (screen, not lighter: the blue round a high sun pales to white, it does not turn green)
      glow(c, sx, sy, R * (2.6 + 1.8 * (1 - high)), sunCol, (0.5 + 0.1 * (1 - high)) * up);
      c.globalCompositeOperation = 'source-over';
      // (a low sun is a disc with an edge; a high one is too bright to have one: it melts into its own glare)
      const core = mix(mix(sunCol, [255, 246, 214], 0.45), [255, 255, 250], high), g = c.createRadialGradient(sx, sy, 0, sx, sy, R), e = lerp(0.6, 0.3, high);
      g.addColorStop(0, css(core, up)); g.addColorStop(e, css(core, up)); g.addColorStop(lerp(0.85, 0.62, high), css(mix(core, sunCol, 0.7), up * lerp(0.9, 0.5, high))); g.addColorStop(1, css(sunCol, 0));
      c.fillStyle = g; c.beginPath(); c.arc(sx, sy, R, 0, TAU); c.fill();
    }

    // the clouds of the day: made once (clouds.js), coloured again only when the light has changed enough to see
    // (one layer a frame at most), and otherwise only slid along
    const W = st.w;
    clouds.want(wx.seed, wx); if (grey > 0.01) clouds.wantSheet(); if (W.heap > 0.01) clouds.wantHeap(wx.seed);
    const lk = [Math.round(st.alt * 8), Math.round(st.pm * 16), Math.round(st.fire * 16), Math.round(grey * 20), Math.round(st.moonLight * 8), Math.round(st.sun.x * 10), Math.round(st.moon.x * 6), wx.seed, st.own, Math.round(st.tonight * 10), Math.round(wx.haze * 12), Math.round(st.cast * 12), Math.round(W.storm * 12), Math.round(W.dust * 12), Math.round(W.fog * 12), Math.round(W.snow * 12)].join('|');
    if (lk !== lightKey || !specs) { lightKey = lk; specs = cloudLight(st, grey); }
    if (clouds.made() !== madeSeen) { madeSeen = clouds.made(); eager = true; }
    for (let i = 0; i < 5; i++) { const k = LAYERS[(turn + i) % 5]; if ((k === 'heap' && W.heap < 0.01) || (k === 'sheet' && grey <= 0.01)) continue; if (clouds.tint(k, specs[k]) && !eager) { turn = (turn + i + 1) % 5; break; } }
    eager = false;
    // How far the wind has carried them is added up from picture to picture (onWay): it starts from the clock, but a wind that
    // changes only changes their speed from then on (it never moves them from where they are).
    onWay(st, t); const u = s * clamp(hy / (300 * s), 0.6, 1.1), lay = layer(c, st, box, calm);
    // how far above the horizon each layer's lower edge is; the highest first
    lay('wisps', Math.max(96, Math.min(150, hy / u - 214)), (0.95 - 0.5 * st.night) * (0.5 + 0.5 * clamp(wx.wisp * 1.5))); lay('deck', 8, (1 - 0.15 * st.night) * thinned(st));
    if (grey > 0.01) lay('sheet', -6, grey);
    if (more && more.flash > 0.004) farGlow(c, w, hy, s, more.flashX, more.flash, st);      // lightning far away: the clouds light up from inside
    if (!(more && more.under)) over(c, st, box, t, more); if (atOnce > 0) atOnce--;
    return { sx, sy, mx, my };
  }
  // (more.quiet: the beams of light are not worked out anew in this picture)
  function over(c, st, box, t, more) {
    const { w, h, hy, s } = box, rest = (more && more.rest) || 0, calm = more && more.calm, rare = (more && more.rare) || null, wx = st.wx, W = st.w, bright = 0.55 + 0.45 * (1 - rest), sx = st.sun.x * w, sy = hy - st.sun.up * hy * 0.9, sunCol = st.sunCol;
    onWay(st, t); const u = s * clamp(hy / (300 * s), 0.6, 1.1), gone = calm ? 0 : way + (box.run || 0), lay = layer(c, st, box, calm); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    lay('cumulus', 30, (1 - 0.75 * W.storm) * (1 - 0.2 * st.night) * thinned(st));
    if (W.heap > 0.01) lay('heap', Math.min(34, hy / u - 300), smooth(W.heap));
    if (more && more.flash > 0.004) farGlow(c, w, hy, s, more.flashX, more.flash * 0.45, st);
    // the edges of the clouds round the sun shine: its light comes through where they are thin
    if (st.alt > -5) clouds.edges(c, sx, sy, hy * (0.42 + 0.3 * smooth(1 - st.alt / 20)), mix(mix(sunCol, [255, 250, 236], 0.4), st.glow.col, 0.25 * smooth(1 - st.alt / 10)), 0.95 * smooth((st.alt + 5) / 5) * bright * clamp(1 - 1.1 * st.cast) * (1 - 0.8 * W.storm) * (1 - 0.7 * W.snow) * (1 - 0.6 * W.fog), [mix(mix(st.mid, [74, 82, 112], 0.72), [112, 84, 104], 0.45 * st.warm), 0.64 * smooth((st.alt + 2) / 4) * (1 - 0.55 * smooth((st.alt - 25) / 25)) * bright * clamp(1 - 1.2 * st.cast) * (1 - 0.6 * W.fog) * (1 - 0.6 * W.snow)]);
    // the air near the horizon, laid over the far clouds: they sink into it
    const air = (0.34 + 0.5 * clamp(wx.haze)) * (1 - 0.5 * st.night);
    c.globalAlpha = air; c.drawImage(low, 0, 0, low.width, low.height, 0, hy * (1 - LOW), w, hy * LOW + 1); c.globalAlpha = 1;
    // what the clouds leave of the sunlight (light.js): the beams for this moment; scene.js lays them where they belong
    if (!(more && more.quiet)) try { light.work(st, box, { sx, sy }, calm ? 12 : t, { rest, cloud: more && more.cloud, rays: rare && rare.rays, things: box.things, gone, now: eagerLight > 0, noBeams: !!(more && more.noBeams) }); if (eagerLight > 0) eagerLight--; } catch (e) { if (!told) { told = true; console.warn('garden: light', e); } }
  }
  let eagerLight = 2, told = false, way = null, wayAt = 0, waySeed = null, wayFixed = null;
  // A rainbow: the weather's own, opposite the sun, or the one a film brings after its rain.
  function bow(c, st, box, t, more) {
    const rest = (more && more.rest) || 0, rare = more && more.rare, W = st.w, { w, hy } = box, clock = more && more.calm ? 12 : t;
    if (rare && rare.bow > 0.01) {                                       // a film's own stands opposite the sun as well: its foot comes down well away from it
      const R = Math.max(w * 0.5, hy * 0.9), sx = st.sun.x * w, away = R * 1.05 + w * 0.08; light.bow(c, st, box, clock, clamp(rare.bow) * (0.55 + 0.45 * (1 - rest)), { x: st.sun.x > 0.5 ? Math.min(w * 0.42, sx - away) : Math.max(w * 0.58, sx + away), y: hy + R * 0.22, R });
    }
    else if (W.bow > 0.01) light.bow(c, st, box, clock, smooth(W.bow) * (1 - rest));
  }

  // The sun's wide light, laid over the sky and whatever stands on the horizon (scene.js calls this
  // once the far hills are drawn): a soft bloom, weaker while a cloud stands before the sun.
  // With more.wrap (0..1) it is laid, fainter, over the land as well: the light of a low sun spills
  // round whatever stands in front of it.
  function bloom(c, st, box, t, more) {
    if (st.alt <= -10) return;
    const { w, hy, s } = box, rest = (more && more.rest) || 0, wrap = (more && more.wrap) || 0;
    const sx = st.sun.x * w, sy = hy - st.sun.up * hy * 0.9, lowSun = smooth(1 - st.alt / 16);
    const up = smooth((st.alt + 10) / 8) * (0.55 + 0.45 * (1 - rest)) * clamp(1 - 1.3 * st.cast) * (0.4 + 0.6 * smooth((st.alt + 3) / 5)) * (0.4 + 0.6 * light.seen());
    if (wrap) {
      const a = wrap * lowSun * up * smooth((st.alt + 4) / 4);
      if (a > 0.01) { c.globalCompositeOperation = 'screen'; glow(c, sx, sy, (90 + 50 * lowSun) * s, mix(st.sunCol, st.glow.col, 0.5), a); c.globalCompositeOperation = 'source-over'; }
      return;
    }
    c.save(); c.beginPath(); c.rect(0, 0, w, hy + (box.below || 8 * s)); c.clip();      // (box.below: how far the country under the horizon reaches)
    c.globalCompositeOperation = 'screen';
    glow(c, sx, sy, (120 + 120 * lowSun) * s, mix(st.sunCol, st.glow.col, 0.55 * lowSun), (0.2 + 0.2 * lowSun) * up);
    c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }

  // Finishes the day's clouds at once instead of a little at a time (for pictures taken by a script).
  function settle() { atOnce = 2; clouds.settle(); eager = true; madeSeen = -1; eagerLight = 2; }

  return { before: (c, x, base, unit, wide, a, far) => { if (!clouds.has('cumulus')) return; if (far) { clouds.again(c, 'cumulus', x - (820 + (way || 0) * 3.1) * unit, base - clouds.tall('cumulus') * unit, clouds.tall('cumulus') * unit, unit, wide, a); return; } c.translate(wide, 0); c.scale(-1, 1);      /* (turned round, so that nobody sees the same cloud twice) */ clouds.again(c, 'cumulus', wide - x + (way || 0) * 5.4 * unit, base - clouds.tall('cumulus') * unit, clouds.tall('cumulus') * unit, unit, wide, a); }, cloud: k => clouds.where(k), draw, over, bloom, bow, settle, beams: light.sky, near: light.land, nearly: light.nearly, seen: light.seen, light: light._state, fans: light._fans, busy: () => clouds.busy() || (moonSeen && !night.moonReady()), shown: clouds.shown, shooting: () => !!shoot, streak };      // (shooting: a star is crossing; the gardens then paint the sky every frame, not from their kept copy)
}
