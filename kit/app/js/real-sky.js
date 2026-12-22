// The real weather at the class's place (HANDOFF.md sections 23 and 30), for the gardens: the garden's sky is as clouded as the real one
// (clear, a few clouds, half, mostly, covered), and when it truly rains, snows, storms, is foggy or very windy there, it does so in the
// garden (garden/weather.js, `real`). What would not fit such a sky, the garden leaves out.
// It is asked of Open-Meteo (free, no account, https://open-meteo.com, CC BY 4.0: named in the teacher's garden settings and the guide).
// What is sent: the class's place, rounded to about ten kilometres as it is stored, and nothing else: no name, no account, no cookie,
// no address of the page it comes from. At most once in half an hour on a phone, and only while the garden is open.
// Without internet, or when the service does not answer, nothing happens: the garden simply keeps its own weather.
const KEY = 'hl.sky.real', FRESH = 30 * 60000, OLD = 3 * 3600000, AGAIN = 10 * 60000;
const NONE = { rain: 0, snow: 0, cover: 0, storm: 0, fog: 0, wind: 0, chill: 0 };
let now = null, tried = 0, busy = false, where = '';                       // now = { was, is, since }: what it was, what it is, when that changed
const part = v => Math.round(Math.max(0, Math.min(1, v)) * 100) / 100;

// What the service says, as numbers from 0 to 1 (weather_code: https://open-meteo.com/en/docs; amounts are those of a quarter of an hour)
// hours: the last day hour by hour (snowfall in centimetres, temperature), from which follows how much of the new snow still lies; chill: how far below freezing.
const lying = t => { let cm = 0; const S = t && t.snowfall, T = t && t.temperature_2m; if (Array.isArray(S) && Array.isArray(T)) for (let i = 0; i < S.length; i++) cm = Math.max(0, cm + (+S[i] || 0) - 0.18 * Math.max(0, +T[i] || 0)); return cm; };
export function readSky(c, hours) {
  const n = k => (isFinite(+c[k]) ? +c[k] : 0), code = n('weather_code'), wet = n('rain') + n('showers'), white = n('snowfall'), deep = Math.max(100 * n('snow_depth'), lying(hours)), warm = c.temperature_2m == null ? 2 : n('temperature_2m');
  const snowing = (code >= 71 && code <= 77) || code === 85 || code === 86 || white > 0.02, raining = !snowing && ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95 || wet > 0.05);
  // cloud = the clouds low and half high together, as one sees them from below; thin = the veils far up. Without those numbers: the whole.
  const pc = k => (isFinite(+c[k]) && c[k] != null ? part(+c[k] / 100) : null), low = pc('cloud_cover_low'), half = pc('cloud_cover_mid'), all = pc('cloud_cover');
  const cloud = low != null && half != null ? part(1 - (1 - low) * (1 - 0.85 * half)) : all, sky = cloud == null ? {} : { cloud: raining || snowing ? Math.max(0.9, cloud) : cloud, thin: pc('cloud_cover_high') || 0 };
  return { ...sky, rain: raining ? part(0.3 + wet / 2.5) : 0, snow: snowing ? part(0.35 + white / 0.7) : 0, cover: deep > 0.3 ? part(0.42 + deep * 0.11) : 0, chill: part((1 - warm) / 8), storm: code >= 95 ? 0.8 : 0, fog: code === 45 || code === 48 ? 0.8 : 0, wind: part((n('wind_speed_10m') - 28) / 30) };
}
const kept = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.where === where && Date.now() - o.at < OLD && o.at <= Date.now() ? o : null; } catch { return null; } };
const same = (a, b) => [...Object.keys(NONE), 'cloud', 'thin'].every(k => Math.abs((a[k] || 0) - (b[k] || 0)) < 0.02);
function take(is) { if (now && same(now.is, is)) return false; now = now ? { was: now.is, is, since: Date.now() } : { was: is, is, since: 0 }; return true; }

// cg: the class's garden settings (lat, lon; weather === false: the teacher has switched it off). changed(): called when something new is known.
// Gives what to hand to the garden (garden.set({ real })): null, or { was, is, since }.
export function realSky(cg, changed) {
  const lat = cg && cg.lat != null ? +cg.lat : NaN, lon = cg && cg.lon != null ? +cg.lon : NaN; if (!isFinite(lat) || !isFinite(lon) || cg.weather === false) { now = null; where = ''; return null; }
  const at = lat.toFixed(1) + ',' + lon.toFixed(1); if (at !== where) { where = at; now = null; tried = 0; }
  const k = kept(); if (!now && k && k.is) take(Object.assign({}, NONE, k.is));
  if (!busy && (!k || Date.now() - k.at > FRESH) && Date.now() - tried > AGAIN && !document.hidden && navigator.onLine !== false) {
    busy = true; tried = Date.now(); const stop = typeof AbortController === 'function' ? new AbortController() : null, timer = setTimeout(() => stop && stop.abort(), 9000);
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(1)}&longitude=${lon.toFixed(1)}&hourly=snowfall,temperature_2m&past_hours=24&forecast_hours=1&current=weather_code,temperature_2m,rain,showers,snowfall,snow_depth,wind_speed_10m,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high`, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop ? stop.signal : undefined })
      .then(r => (r.ok ? r.json() : null)).then(d => {
        if (!d || !d.current || at !== where) return; const is = readSky(d.current, d.hourly);
        try { localStorage.setItem(KEY, JSON.stringify({ where: at, at: Date.now(), is })); } catch { /* not kept */ }
        if (take(is)) changed();
      }).catch(() => { /* the garden keeps its own weather */ }).finally(() => { clearTimeout(timer); busy = false; });
  }
  return now;
}
