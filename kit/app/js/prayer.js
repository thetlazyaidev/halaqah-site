// Prayer times for the student's garden page and the teacher's card (HANDOFF.md 7.2 B).
// Worked out on the phone from the class's place (classroom/garden lat, lon: the same setting the
// sky uses) and the phone's own clock, with the standard sun formulas. Nothing is sent anywhere.
// The teacher's choices are classroom/garden/pray = { show, method, asr, adj: { fajr: -2, ... } }
// (every part may be missing: the defaults below). The place itself is never written in code.
//
// A prayer's start is rounded UP to the minute and sunrise DOWN, so a time is never shown as begun
// too early. Where the sun does not reach the angle a time needs (far north in summer, for Fajr and
// Isha), that time is left out (null): never guessed, never shown wrong.

const RAD = Math.PI / 180, DEG = 180 / Math.PI, HOUR = 3600000, DAYMS = 86400000, MIN = 60000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const norm = d => ((d % 360) + 360) % 360;

// How Fajr and Isha are found: the sun's angle below the horizon, or (Umm al-Qura) minutes after Maghrib.
export const METHODS = {
  isna: { name: 'North America (ISNA)', fajr: 15, isha: 15 },
  mwl: { name: 'Muslim World League', fajr: 18, isha: 17 },
  uqura: { name: 'Umm al-Qura', fajr: 18.5, ishaMin: 90 },
  egypt: { name: 'Egyptian', fajr: 19.5, isha: 17.5 },
  karachi: { name: 'Karachi', fajr: 18, isha: 18 },
};
// Asr begins when a thing's shadow is its own length (Standard) or twice it (Hanafi), plus its shadow at noon.
export const ASR = { std: { name: 'Standard', k: 1 }, hanafi: { name: 'Hanafi', k: 2 } };
export const TIMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
export const LABEL = { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
export const ADJ_MAX = 30;           // minutes the teacher may add or take off, per time
const RISE = -0.833;                 // the sun's top at the horizon, with the bending of its light by the air

// The teacher's setting, cleaned: anything missing or odd becomes the default.
export function cleanPray(v) {
  const o = v && typeof v === 'object' ? v : {}, a = o.adj && typeof o.adj === 'object' ? o.adj : {}, adj = {};
  for (const k of TIMES) { const n = Math.round(+a[k]); adj[k] = Number.isFinite(n) ? Math.max(-ADJ_MAX, Math.min(ADJ_MAX, n)) : 0; }
  return { show: o.show !== false, method: METHODS[o.method] ? o.method : 'isna', asr: ASR[o.asr] ? o.asr : 'std', adj };
}

// The class's place from classroom/garden, or null.
export function placeOf(cg) {
  const g = cg && typeof cg === 'object' ? cg : {};
  if (g.lat == null || g.lon == null) return null;
  const lat = +g.lat, lon = +g.lon;
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

// The sun at a moment t (ms): its declination (radians) and the equation of time (hours: how far the
// sun's own clock runs ahead of the mean clock). The usual short formulas for the sun's place.
export function sunPos(t) {
  const d = (t - J2000) / DAYMS;
  const g = norm(357.529 + 0.98560028 * d) * RAD;
  const q = norm(280.459 + 0.98564736 * d);
  const L = norm(q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;
  const ra = norm(Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) * DEG) / 15;
  let eqt = q / 15 - ra;
  eqt = ((eqt + 12) % 24 + 24) % 24 - 12;
  return { dec: Math.asin(Math.sin(e) * Math.sin(L)), eqt };
}

// How high the sun stands (degrees above the horizon, without the bending of light) at moment t.
export function sunHeight(t, lat, lon) {
  const { dec, eqt } = sunPos(t), utc = ((t % DAYMS) + DAYMS) % DAYMS / HOUR;
  const H = (utc + lon / 15 + eqt - 12) * 15 * RAD, la = lat * RAD;
  return Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H)) * DEG;
}

// The moments (ms, not rounded) of the day of `date` (the phone's calendar day), or null each where
// the sun never reaches the angle. Also the sun's declination at noon (for the Asr check in the tests).
export function rawTimes(date, lat, lon, set) {
  const s = cleanPray(set), m = METHODS[s.method], k = ASR[s.asr].k, la = lat * RAD;
  const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const noonAt = t => base + (12 - lon / 15 - sunPos(t).eqt) * HOUR;
  let noon = base + (12 - lon / 15) * HOUR;
  for (let i = 0; i < 3; i++) noon = noonAt(noon);
  // the moment the sun is at height `alt` (degrees), before noon (side -1) or after it (side 1)
  const at = (alt, side) => {
    let t = noon;
    for (let i = 0; i < 6; i++) {
      const dec = sunPos(t).dec, c = (Math.sin(alt * RAD) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec));
      if (!(c >= -1 && c <= 1)) return null;
      t = noonAt(t) + side * Math.acos(c) * DEG / 15 * HOUR;
    }
    return t;
  };
  const decNoon = sunPos(noon).dec, z = Math.abs(la - decNoon);
  // (where the sun does not rise at all that day there is no shadow to measure: no Asr)
  const asrAlt = z < Math.PI / 2 ? Math.atan(1 / (k + Math.tan(z))) * DEG : null;
  const maghrib = at(RISE, 1);
  return {
    fajr: at(-m.fajr, -1), sunrise: at(RISE, -1), dhuhr: noon, asr: asrAlt == null ? null : at(asrAlt, 1), maghrib,
    isha: m.ishaMin ? (maghrib == null ? null : maghrib + m.ishaMin * MIN) : at(-m.isha, 1),
    decNoon, asrAlt,
  };
}

// Today's times as Dates (or null), rounded and with the teacher's minutes added.
export function prayerTimes(date, lat, lon, set) {
  const s = cleanPray(set), r = rawTimes(date, lat, lon, s), out = {};
  for (const k of TIMES) {
    const t = r[k];
    out[k] = t == null || !Number.isFinite(t) ? null : new Date((k === 'sunrise' ? Math.floor(t / MIN) : Math.ceil(t / MIN)) * MIN + s.adj[k] * MIN);
  }
  return out;
}

// A clock time the way this phone writes it, with a small "am" / "pm".
export function clockText(d, bare) {
  let s = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  s = s.replace(/\s*([AaPp])\.?\s?[Mm]\.?$/, (x, p) => (bare ? '' : ' ' + p.toLowerCase() + 'm'));
  return s.trim();
}

// The prayer whose time it is now: { name, at, next } (next: between sunrise and Dhuhr, Dhuhr is
// the one to come), or null when it cannot be told (a time it depends on is missing).
export function prayerNow(now, lat, lon, set) {
  const d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12), d1 = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const seq = [];
  for (const d of [d0, d1]) { const p = prayerTimes(d, lat, lon, set); for (const k of TIMES) seq.push({ name: k, at: p[k] }); }
  const t = now.getTime();
  let i = -1;
  for (let j = 0; j < seq.length; j++) if (seq[j].at && seq[j].at.getTime() <= t) i = j;
  if (i < 0) return null;
  // a missing time between the last one begun and now: which prayer it is cannot be told
  for (let j = i + 1; j < seq.length; j++) { if (!seq[j].at) return null; if (seq[j].at.getTime() > t) break; }
  if (seq[i].name === 'sunrise') { const n = seq[i + 1]; return n && n.at ? { name: 'dhuhr', at: n.at, next: true } : null; }
  return { name: seq[i].name, at: seq[i].at, next: false };
}

// The line on the garden: "4:52 pm · Asr", "9:10 am · Dhuhr 12:38", or just the clock.
export function prayerLine(now, cg) {
  const clock = clockText(now), place = placeOf(cg), set = cleanPray(cg && cg.pray);
  if (!place || !set.show) return { clock, name: '', text: clock };
  const p = prayerNow(now, place.lat, place.lon, set);
  if (!p) return { clock, name: '', text: clock };
  const name = LABEL[p.name] + (p.next ? ' ' + clockText(p.at, true) : '');
  return { clock, name, now: p.name, next: p.next, text: `${clock} · ${name}` };
}
