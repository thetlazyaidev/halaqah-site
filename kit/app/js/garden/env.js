// The moment, as every painter needs it: where the sun and the moon stand, the colours of the sky,
// the weather, and the wash of colour that scene.js lays over the land. HANDOFF.md 11.2 (G2).
// Painters get it as `o.env`; without one they use FAIR, a fair afternoon.
//   sunX, moonX  -1 (far left) .. 1 (far right)      sunAlt, moonAlt  degrees above the horizon
//   sun          how strong the direct sun is, 0..1   sunCol, skyTop, skyMid, skyLow, ground  [r, g, b]
//   moonLit      0..1 (nothing when the moon is down)
//   night, wind, cloud, cast (a grey sky), rain, wet, snow (falling), cover (lying), dust, fog, flash, rest  0..1
//   wash, washA  the colour laid over the land after it is drawn, and how strongly
//   t            seconds
import { clamp, smooth, mix } from './sky.js';

export const FAIR = { sunX: -0.5, sunAlt: 44, sun: 1, sunCol: [255, 244, 222], skyTop: [74, 140, 205], skyMid: [140, 190, 228], skyLow: [214, 232, 242], ground: [104, 142, 78],
  moonX: 0.4, moonAlt: -30, moonLit: 0, night: 0, warm: 0, wind: 0.3, cloud: 0.4, cast: 0, rain: 0, wet: 0, snow: 0, cover: 0, dust: 0, fog: 0, flash: 0, rest: 0, wash: [0, 0, 0], washA: 0, t: 0 };

// st: what skyState() of sky.js gives; more: anything of the list above that is known besides it (the weather).
export function envOf(st, more) {
  if (!st) return Object.assign({}, FAIR, more);
  const wx = st.wx || {}, night = st.night;
  return Object.assign({}, FAIR, {
    sunX: clamp((st.sun.x - 0.5) * 2.1, -1, 1), sunAlt: st.alt, sun: smooth((st.alt + 0.6) / 4) * clamp(1 - st.cast * 1.5), sunCol: st.sunCol,
    skyTop: st.top, skyMid: st.mid, skyLow: st.hor, ground: mix([104, 142, 78], [16, 26, 40], night),
    moonX: clamp((st.moon.x - 0.5) * 2.1, -1, 1), moonAlt: st.moon.alt, moonLit: (st.moon.show || 0) * (st.moon.lit || 0) * night,
    night, warm: st.warm * (1 - night), cast: st.cast, cloud: clamp(Math.max(wx.cum || 0, 0.7 * (wx.deck || 0), 1.2 * st.cast)),
    fog: 0.5 * (st.mist || 0),
  }, st.w && { rain: st.w.rain, wet: Math.max(st.w.wet, st.w.rain), snow: st.w.snow, cover: Math.max(st.w.cover, 0.2 * st.w.frost), dust: Math.max(st.w.dust, 0.5 * st.w.sand), fog: Math.max(0.4 * (st.mist || 0), st.w.fog) }, more);   // what passes over the garden (weather.js)
}

// A number that changes when the light has changed enough to be painted again.
const q = (v, n) => Math.round((v || 0) * n);
export const lightKey = e => [q(e.sunX, 30), q(e.sunAlt, 0.8), q(e.sun, 24), q(e.night, 40), q(e.cast, 20), q(e.rain, 12), q(e.wet, 12), q(e.cover, 24), q(e.dust, 16), q(e.fog, 16), q(e.flash, 5), q(e.rest, 24), q(e.washA, 60),
  q(e.wash[0], 0.2), q(e.wash[1], 0.2), q(e.wash[2], 0.2), q(e.skyLow[0], 0.2), q(e.skyLow[2], 0.2), q(e.skyTop[2], 0.2), q(e.moonLit, 10), q(e.moonX, 12)].join(',');
// A colour that the wash of the hour will turn into `c` (as far as that can be done): for things drawn before it.
export function unwash(c, e) {
  const a = Math.min(0.9, e.washA || 0); if (a < 0.004) return c;
  return [0, 1, 2].map(i => clamp((c[i] - e.wash[i] * a) / (1 - a), 0, 255));
}
