// The air between us and the horizon (scene.js asks for it): the country beyond the garden's walls,
// which takes the colour of the hour and grows paler with distance; (the sunbeams are light.js) and
// the darker corners laid over the finished picture.
//
// What lies beyond the walls is one of the four settings of views.js, each made of ranges one behind
// the other. A range is painted once, in daylight colours, a little at a time (`work`), and fades in
// when it is ready. The colour of the hour is laid over a copy of it only when the light has changed
// enough to see, one range in a frame; in between the copies are only slid along, each range at its
// own pace, the farthest the slowest. Another setting is painted while the first still shows, and the
// one then melts into the other.
import { clamp, smooth, mix, css, hash } from './sky.js';
import { rng } from './clouds.js';
import { VIEWS, buildRange } from './views.js';
import { tone, LIES } from './season.js';
import { release } from './fresh.js';

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const FADE = 700;                                                        // how long (thousandths of a second) a range takes to appear

export function createAir(o) {                                            // o.ask(job, done): the helper beside the page paints a range (sprite-worker.js)
  let want = 'hills|', cur = null, prev = null, lightKey = '', washes = null, fin = null, finKey = '', glint = null;

  // want: a setting of views.js and the season it is seen in ('' = summer), as 'hills|fall'
  const dress = (R, sea, id) => { if (!sea || !R.flat) return R; const f = tone(R.flat, sea); return Object.assign({}, R, { flat: sea === 'snow' ? mix(f, [206, 215, 232], 0.8 * LIES[id]) : f, white: sea === 'snow' }); };
  const make = want => { const [id, sea] = want.split('|'); return { id: want, at: 0, ranges: VIEWS[id].map((R, i) => ({ R: dress(R, sea, id), i, cv: null, born: 0, tint: null, key: '', job: buildRange(R, i * 37 + 5, sea, id) })) }; };
  const free = set => { for (const g of set.ranges) { g.job = null; for (const cv of [g.cv, g.tint]) if (cv) cv.width = cv.height = 1; } };
  const waiting = set => (set ? set.ranges.find(g => g.job) : null);
  // Which setting to show (views.js); an unknown one changes nothing.
  function view(id, sea) {
    if (!VIEWS[id]) return; id += '|' + (sea || ''); if (id === want) return;
    want = id;
    if (!cur) return;
    if (prev && prev.id === id) { const p = prev; prev = cur; cur = p; cur.at = 0; }                       // back again before the change was over
    else if (prev && waiting(cur)) { free(cur); cur = make(id); }                                           // changed again before it was painted: the first still shows
    else { if (prev) free(prev); prev = cur; cur = make(id); }
  }
  function step(g) {
    let out;
    try { out = g.job.next(); } catch (e) { g.job = null; g.cv = sheet(4, 4); if (typeof console !== 'undefined') console.warn('garden: a range could not be painted', e); return; }
    if (out.done) { g.cv = out.value; g.job = null; g.born = now(); }
  }
  // A few thousandths of a second of painting; scene.js calls this once a frame. Where there is a helper, all ranges of a setting
  // are asked for at once and nothing is painted here.
  let alone = !(o && o.ask);
  function work(ms) {
    if (!cur) cur = make(want);
    if (!alone) {
      const set = cur; if (set.asked) return; set.asked = true;
      for (const g of set.ranges) if (g.job && !o.ask({ range: { id: set.id.split('|')[0], i: g.i, sea: set.id.split('|')[1] || undefined } }, got => {
        if (!g.job) { release(got && got.cv); return; }                    // (not wanted any more)
        if (!got || !got.cv) { alone = true; return; }
        g.cv = got.cv; g.job = null; g.born = now();
      })) { alone = true; break; }
      return;
    }
    const t0 = now();
    for (let g = waiting(cur); g; g = g.job ? g : waiting(cur)) { step(g); if (now() - t0 > ms) break; }
  }

  // The colour of each range at this moment: what is laid over its daylight colours, one wash over another.
  function tones(st, more) {
    const rest = (more && more.rest) || 0, warm = (more && more.warm) || 0, rain = (more && more.rain) || 0, n = st.night, haze = clamp(st.wx.haze), mist = clamp(st.mist), w = st.w, thick = Math.max(w.fog, 0.62 * w.dust, 0.55 * w.snow);   // thick: the weather stands between us and them
    const low = smooth(1 - st.alt / 12) * smooth((st.alt + 9) / 6);      // a low sun stands behind them: they are dark against it
    const lit = (1 - n) * (1 - 0.75 * st.cast) * (1 - 0.55 * low) * (1 - 0.5 * rest) * (1 - 0.6 * rain);
    const grey = Math.max(rain, clamp(st.cast)) * (1 - n), air = mix(st.air, [138, 147, 161], 0.72 * grey);     // under rain clouds the distance is grey, never brighter than they are
    const q = c => (c[0] >> 2) + '.' + (c[1] >> 2) + '.' + (c[2] >> 2);
    return R => {
      let a = 0, hue = [0, 0, 0];
      const lay = (c, k) => { if (!(k > 0.004)) return; k = Math.min(1, k); hue = [hue[0] * (1 - k) + c[0] * k, hue[1] * (1 - k) + c[1] * k, hue[2] * (1 - k) + c[2] * k]; a = 1 - (1 - a) * (1 - k); };
      const nearer = 1 - R.far, sea = R.kind === 'sea';
      if (!sea) lay(R.flat, 0.46 * (1 - lit));                           // no sun on it: light and shade draw together
      if (!sea && (w.cover > 0.02 || w.frost > 0.02)) lay([236, 242, 250], R.white ? 0.1 * w.cover : Math.max(0.56 * w.cover, 0.26 * w.frost));          // snow lies on them
      lay([40, 34, 78], (sea ? 0.2 : 0.4 + 0.26 * nearer) * low);
      for (const t of st.tints) lay(t[0], t[1]);
      lay([78, 82, 100], 0.36 * rest); lay([255, 150, 70], 0.16 * warm);
      lay([76, 86, 102], 0.34 * grey);
      lay([10, 15, 44], 0.4 * n);                                      // at night the land is always darker than the sky
      const d = clamp(1 - (1 - clamp(R.far * (1 - 0.45 * low) + (0.2 * haze + 0.26 * mist + 0.3 * rain) * nearer)) * (1 - thick * (0.62 + 0.36 * Math.sqrt(R.far))));
      const o = { wash: hue.map(v => (a > 0.004 ? v / a : 0)), a, air, d, rose: sea ? 0 : 0.5 * smooth(R.far * 3.2) * low * (1 - n) * (1 - st.cast) * (1 - rain), roseCol: mix(st.sunCol, [255, 130, 90], 0.5),
        mist: mix(air, [244, 246, 250], 0.22 * (1 - n) * (1 - st.warm) * (1 - 0.6 * grey)), kMist: sea ? 0 : clamp((0.1 + 0.36 * haze + 0.75 * mist + 0.1 * low + 0.3 * rain) * (0.4 + 0.7 * R.far)) };
      if (sea) {                                                         // the water: the sky lies on it, palest at the horizon
        o.d = Math.max(o.d, 0.62 * w.fog);
        const hour = v => { for (const t of st.tints) if (t[1] > 0.004) v = mix(v, t[0], t[1]); return mix(v, [14, 22, 58], 0.5 * n); }, sky = mix(mix(st.hor, st.air, 0.4), [138, 147, 161], 0.6 * grey), day = (1 - 0.7 * low) * (1 - 0.5 * grey);
        o.water = [mix(hour([86, 148, 182]), sky, 0.62 + 0.1 * low), mix(hour([38, 112, 156]), mix(st.hor, st.mid, 0.4), 0.26 + 0.3 * (1 - day)), mix(hour([70, 164, 176]), st.mid, 0.16 + 0.34 * (1 - day))];
        o.waves = (0.5 + 0.5 * lit) * (1 - 0.7 * n);
      }
      o.key = [q(o.wash), Math.round(o.a * 50), q(o.air), Math.round(o.d * 50), Math.round(o.rose * 20), q(o.mist), Math.round(o.kMist * 25)].concat(o.water ? [o.water.map(q).join(','), Math.round(o.waves * 20)] : []).join('|');
      return o;
    };
  }
  function paint(g, o) {
    const cv = g.cv, W = cv.width, H = cv.height;
    if (!g.tint) g.tint = sheet(W, H);
    const c = g.tint.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    if (o.water) {
      c.globalCompositeOperation = 'copy'; const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, css(o.water[0])); gr.addColorStop(0.3, css(o.water[1])); gr.addColorStop(1, css(o.water[2])); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = clamp(o.waves); c.drawImage(cv, 0, 0); c.globalAlpha = 1;
      const ag = c.createLinearGradient(0, 0, 0, H * 0.5); ag.addColorStop(0, css(o.air, clamp(o.d * 1.6))); ag.addColorStop(1, css(o.air, 0)); c.fillStyle = ag; c.fillRect(0, 0, W, H * 0.5);
    } else {
      c.globalCompositeOperation = 'copy'; c.drawImage(cv, 0, 0);
      c.globalCompositeOperation = 'source-atop';
      if (o.a > 0.004) { c.fillStyle = css(o.wash, o.a); c.fillRect(0, 0, W, H); }
      if (o.rose > 0.02) {                                               // the last light on the heights
        c.globalCompositeOperation = 'soft-light'; const gr = c.createLinearGradient(0, 0, 0, H * 0.75); gr.addColorStop(0, css(o.roseCol, o.rose)); gr.addColorStop(1, css(o.roseCol, o.rose * 0.2)); c.fillStyle = gr; c.fillRect(0, 0, W, H);
        c.globalCompositeOperation = 'destination-in'; c.drawImage(cv, 0, 0); c.globalCompositeOperation = 'source-atop';
      }
      const ag = c.createLinearGradient(0, 0, 0, H); ag.addColorStop(0, css(o.air, o.d)); ag.addColorStop(1, css(o.air, clamp(o.d + 0.08))); c.fillStyle = ag; c.fillRect(0, 0, W, H);
      const mg = c.createLinearGradient(0, H * 0.3, 0, H); mg.addColorStop(0, css(o.mist, 0)); mg.addColorStop(0.6, css(o.mist, o.kMist * 0.5)); mg.addColorStop(1, css(o.mist, o.kMist)); c.fillStyle = mg; c.fillRect(0, H * 0.3, W, H * 0.7);   // each range stands in the mist of the valley before it
      c.globalCompositeOperation = 'source-over';
    }
    g.key = o.key;
  }
  // The light of the sun or the moon on the water: many short strokes, close together under it.
  function glintOf() {
    if (glint) return glint;
    glint = sheet(256, 256); const c = glint.getContext('2d'), r = rng(77);
    for (let k = 0; k < 2; k++) for (let i = 0; i < 420; i++) { const f = r(), y = k * 128 + 3 + f * 121, w = (0.14 + 0.2 * f) * 256, x = 128 + (r() + r() + r() - 1.5) * w, len = (3 + 15 * r()) * (0.35 + f); c.fillStyle = css([255, 255, 255], (0.25 + 0.75 * r()) * (1 - Math.min(1, Math.abs(x - 128) / 128))); c.fillRect(x - len / 2, y, len, 0.8 + 1.3 * f); }
    return glint;
  }
  function glints(c, st, box, sc, tall, more) {
    const t = (more && more.calm) ? 0 : box.t || 0, veil = 1 - ((more && more.rain) || 0), top = box.base - tall;
    for (const [x, up, col, a] of [[st.sun.x, st.sun.up, st.sunCol, (0.5 + 0.45 * smooth(1 - st.alt / 14)) * smooth((st.alt + 1) / 3) * clamp(1 - 1.3 * st.cast) * (1 - st.night)], [st.moon.x, st.moon.up, [206, 220, 255], 0.75 * st.moonLight * st.night]]) {
      if (!(a * veil > 0.02) || up < -0.02) continue;
      const g = glintOf(), w = (150 + 150 * up) * sc, X = x * box.w - w / 2;
      c.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 2; k++) { c.globalAlpha = clamp(a * veil * (0.5 + 0.3 * Math.sin(t * 1.3 + k * 3.1))); c.drawImage(g, 0, k * 128, 256, 128, X + (k ? 4 : -4) * sc, top, w, tall); }
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = clamp(a * veil * 0.3); const gr = c.createRadialGradient(x * box.w, top, 0, x * box.w, top, w * 0.7); gr.addColorStop(0, css(col, 0.9)); gr.addColorStop(1, css(col, 0)); c.fillStyle = gr; c.fillRect(X, top, w, tall); c.globalAlpha = 1;
    }
  }

  // White caps: in a strong wind the crests break, far ones as fine dashes, near ones as short curls of foam that swell and sink.
  function caps(c, st, box, sc, tall) {
    const k = st.w.caps * (1 - 0.55 * st.night), top = box.base - tall, dir = st.wx.wind > 0 ? -1 : 1, t = box.t || 0;
    c.fillStyle = css(mix([250, 253, 255], st.air, 0.25));
    for (let i = 0; i < 90; i++) {
      const u = t * (0.16 + 0.1 * hash(i * 3.3)) + hash(i * 7.1), n = Math.floor(u), f = u - n, deep = Math.pow(hash(i * 5.9 + n * 1.7), 1.3), y = top + (0.04 + 0.9 * deep) * tall, size = (0.3 + 1.5 * deep) * sc, a = Math.sin(Math.PI * f) * k * (0.35 + 0.6 * hash(i * 2.2 + n));
      if (a < 0.03) continue;
      const x = ((hash(i * 9.7 + n * 2.9) * 1.1 - 0.05) * box.w) + dir * f * 16 * size, len = (3 + 8 * hash(i * 4.1 + n)) * size;
      c.globalAlpha = a; c.beginPath(); c.ellipse(x, y, len, 0.62 * size, 0, 0, Math.PI * 2); c.ellipse(x - dir * len * 0.5, y + 0.8 * size, len * 0.55, 0.4 * size, 0, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  }

  // The country beyond the walls. box = { w: the canvas's width, base: the y of its foot, cx: the middle, cam:
  // where the walker is, U: pixels for one unit, zoom: a film's zoom, t: seconds }, more = { rest, warm, rain, calm }.
  function hills(c, st, box, more) {
    if (!cur) return;
    const m = more || {}, lk = [Math.round(st.alt * 8), Math.round(st.pm * 16), Math.round(st.fire * 16), Math.round(st.cast * 12), Math.round(st.moonLight * 8), st.own, Math.round(st.tonight * 16), st.wx.seed, Math.round(st.wx.haze * 12), Math.round(st.mist * 16), Math.round((m.rest || 0) * 16), Math.round((m.warm || 0) * 16), Math.round((m.rain || 0) * 16), Math.round(st.w.storm * 16), Math.round(st.w.dust * 16), Math.round(st.w.fog * 20), Math.round(st.w.snow * 10), Math.round(st.w.cover * 12), Math.round(st.w.frost * 10), Math.round(st.w.wet * 6), Math.round(Math.max(st.w.open, 0.5 * st.w.sunny) * 10)].join('|');
    if (lk !== lightKey || !washes) { lightKey = lk; washes = new Map(); washes.of = tones(st, more); }
    const t = now();
    let melt = 1;
    if (prev) { if (waiting(cur)) melt = 0; else { if (!cur.at) cur.at = t; melt = clamp((t - cur.at) / FADE); if (melt >= 1) { free(prev); prev = null; } } }
    let painted = false;
    const show = (set, alpha, own) => {
      for (const g of set.ranges) {
        if (!g.cv) continue;
        const R = g.R; let o = washes.get(R); if (!o) { o = washes.of(R); washes.set(R, o); }
        if (g.key !== o.key && (!painted || !g.key)) { paint(g, o); painted = true; }
        const a = alpha * (own ? smooth((t - g.born) / FADE) : 1); if (a < 0.004) continue;
        const sc = box.U * (1 + ((box.zoom || 1) - 1) * (0.25 + 0.75 * R.par)), wide = R.len * sc, tall = R.tall * sc;
        c.globalAlpha = a;
        const heat = m.calm ? 0 : st.w.shimmer;
        for (let x = ((((box.cx - box.cam * R.par * sc) % wide) + wide) % wide) - wide; x < box.w; x += wide) {
          if (x + wide < 0) continue;
          if (heat < 0.03) { c.drawImage(g.tint, x, box.base - tall, wide + 1, tall); continue; }
          const n = 26, H = g.tint.height, W = g.tint.width;              // hot air: the land beyond trembles, most of all close to the ground
          for (let i = 0; i < n; i++) { const f = i / n, q = heat * (0.25 + 0.75 * f) * box.U, dx = (Math.sin(box.t * 5.2 + i * 1.15) * 1.1 + Math.sin(box.t * 8.1 + i * 2.3) * 0.6) * q; c.drawImage(g.tint, 0, H * f, W, H / n, x + dx, box.base - tall + tall * f + Math.sin(box.t * 6.3 + i * 1.7) * 0.35 * q, wide + 1, tall / n + 1); }
        }
        c.globalAlpha = 1;
        if (R.kind === 'sea' && a > 0.5) { glints(c, st, box, sc, tall, more); if (st.w.caps > 0.02 && !m.calm) caps(c, st, box, sc, tall); }
      }
    };
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    if (prev && melt < 1) show(prev, 1 - melt * melt * melt, false);
    if (melt > 0) show(cur, prev ? smooth(melt) : 1, !prev);
    // a morning's mist lies along the foot of the hills
    if (st.mist > 0.04) { const hh = 46 * box.U, mg = c.createLinearGradient(0, box.base - hh, 0, box.base), col = mix(st.air, [244, 246, 250], 0.22 * (1 - st.night) * (1 - st.warm)); mg.addColorStop(0, css(col, 0)); mg.addColorStop(1, css(col, clamp(0.55 * st.mist))); c.fillStyle = mg; c.fillRect(0, box.base - hh, box.w, hh + 1); }
  }

  // The picture's last touch: a little darkness toward its corners (more of it in a film: vign 0..1)
  // Painted once for a size and a darkness. (There was a fine grain over the whole picture too: it looked like an oily screen to the teacher, gone.)
  function finish(c, w, h, vign) {
    const fw = w, fh = h, key = fw + 'x' + fh + '|' + Math.round(vign * 50);
    if (key !== finKey) {
      finKey = key;
      if (!fin) fin = sheet(fw, fh);
      if (fin.width !== fw || fin.height !== fh) { fin.width = fw; fin.height = fh; }
      const f = fin.getContext('2d');
      f.setTransform(1, 0, 0, 1, 0, 0); f.globalAlpha = 1; f.clearRect(0, 0, fw, fh);
      const vg = f.createRadialGradient(fw / 2, fh * 0.58, Math.min(fw, fh) * 0.35, fw / 2, fh * 0.58, Math.hypot(fw, fh) * 0.62);
      vg.addColorStop(0, 'rgba(5,8,25,0)'); vg.addColorStop(1, css([5, 8, 25], 0.16 + 0.5 * vign)); f.fillStyle = vg; f.fillRect(0, 0, fw, fh);
    }
    c.drawImage(fin, 0, 0);
  }

  return { shown() { if (cur) { cur.at = -1e9; for (const g of cur.ranges) if (g.cv) g.born = -1e9; } if (prev && cur && !waiting(cur)) { free(prev); prev = null; } }, view, work, hills, finish, busy: () => !cur || !!waiting(cur) || !!prev, ready: () => !!cur && !waiting(cur),
    settle() { if (!cur) cur = make(want); for (const g of cur.ranges) { while (g.job) step(g); g.born = -1e9; } if (prev) { free(prev); prev = null; } cur.at = 0; },
    clear() { if (cur) free(cur); if (prev) free(prev); cur = prev = null; } };
}
