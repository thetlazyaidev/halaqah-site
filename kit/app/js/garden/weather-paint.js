// The drawing of what falls, drifts and lies (weather.js decides how much of it there is; scene.js calls
// this in the right places of a frame). Nothing here is drawn drop by drop: rain, snow and drifting grains
// are small pictures made once, laid end to end and slid along, a few depths of them at different speeds;
// mist, fog, dust and blowing sand are one soft seamless bank of noise, tinted and laid in bands between the
// rows of trees. So a heavy shower costs a handful of draws.
//
// v, the same object for a whole frame: { w: the weather, st: the sky, cw, ch, U, cx, t, camX, PX, PY, PS, gust(x),
// dir: which way the wind blows (1 right, -1 left), lean: how strongly just now (0..1.5), q: 0..1 how much may be
// drawn (the governor), run: how far the wind has carried things (units), X: the canvas of the sky, calm }. Everything is in canvas pixels; c's transform is left as the plain one.
import { TAU, clamp, lerp, smooth, hash, mix, css } from './sky.js';
import { rng } from './clouds.js';

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };
const mod = (a, n) => ((a % n) + n) % n;
const some = (v, at) => clamp((v.q - at) * 5);                            // a layer that thins out, and is not drawn at all, as the governor takes v.q down towards `at`

export function createWeather() {
  const made = new Map(), keep = (k, f) => { let v = made.get(k); if (!v) { v = f(); made.set(k, v); } return v; };

  // ----- the small pictures -----
  // A bank of mist: smooth noise that meets itself at its two ends, thick in the middle, gone at its upper and lower edge.
  const bank = () => keep('bank', () => {
    const W = 384, H = 96, r = rng(4711), cv = sheet(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data, f = new Float32Array(W * H); let sum = 0;
    for (const [nx, ny, a] of [[3, 2, 1], [6, 4, 0.7], [13, 8, 0.42], [27, 16, 0.22], [56, 30, 0.1]]) {
      sum += a; const g = new Float32Array(nx * (ny + 2)); for (let i = 0; i < g.length; i++) g[i] = r();
      for (let y = 0; y < H; y++) { const fy = y / H * ny, y0 = fy | 0, ty = smooth(fy - y0); for (let x = 0; x < W; x++) { const fx = x / W * nx, x0 = fx | 0, x1 = (x0 + 1) % nx, tx = smooth(fx - x0), p = y0 * nx; f[y * W + x] += a * lerp(lerp(g[p + x0], g[p + x1], tx), lerp(g[p + nx + x0], g[p + nx + x1], tx), ty); } }
    }
    for (let y = 0; y < H; y++) { const v = y / H, win = smooth(v / 0.5) * smooth((1 - v) / 0.3); for (let x = 0; x < W; x++) { const n = f[y * W + x] / sum, i = (y * W + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = 255 * win * clamp(0.12 + 1.5 * smooth((n - 0.3) / 0.42) * 0.62); } }
    c.putImageData(im, 0, 0); return cv;
  });
  const tints = new Map();
  function tinted(pic, name, col) {                                        // a white picture in another colour (kept for the last few colours)
    const k = name + (col[0] >> 3) + ',' + (col[1] >> 3) + ',' + (col[2] >> 3); let cv = tints.get(k);
    if (!cv) { if (tints.size > 14) tints.delete(tints.keys().next().value); cv = sheet(pic.width, pic.height); const c = cv.getContext('2d'); c.drawImage(pic, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = css(col); c.fillRect(0, 0, cv.width, cv.height); tints.set(k, cv); }
    return cv;
  }
  // Rain: thin streaks, faint above and bright at the tip. Two pictures: fine ones, and the few long blurred ones close to the eye.
  const streaks = near => keep('rain' + near, () => {
    const N = near ? 512 : 256, cv = sheet(N, N), c = cv.getContext('2d'), r = rng(near ? 91 : 17), n = near ? 13 : 84; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = r() * N, y = r() * N, len = near ? 70 + 90 * r() : 12 + 26 * r(), a = near ? 0.16 + 0.2 * r() : 0.3 + 0.6 * r() * r();
      for (const dy of y + len > N ? [0, -N] : [0]) { const g = c.createLinearGradient(0, y + dy, 0, y + dy + len); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, `rgba(255,255,255,${a})`); g.addColorStop(1, `rgba(255,255,255,${a * 0.5})`); c.strokeStyle = g; c.lineWidth = near ? 1.6 + 1.6 * r() : 0.8 + 0.5 * r(); c.beginPath(); c.moveTo(x, y + dy); c.lineTo(x, y + dy + len); c.stroke(); }
    }
    return cv;
  });
  // Flakes: size 0 fine and far, 1 in the middle (some of them small loose clumps, softly edged).
  const flakes = size => keep('snow' + size, () => {
    const N = 256, cv = sheet(N, N), c = cv.getContext('2d'), r = rng(301 + size), n = size ? 34 : 110;
    for (let i = 0; i < n; i++) {
      const x = r() * N, y = r() * N, R = size ? 1.5 + 2 * r() * r() : 0.6 + 0.8 * r(), a = size ? 0.65 + 0.35 * r() : 0.4 + 0.5 * r();
      for (const dx of x < 8 ? [0, N] : x > N - 8 ? [0, -N] : [0]) for (const dy of y < 8 ? [0, N] : y > N - 8 ? [0, -N] : [0]) for (let k = size ? 3 : 1; k > 0; k--) { const X = x + dx + (k > 1 ? (hash(i * 3 + k) - 0.5) * R * 1.3 : 0), Y = y + dy + (k > 1 ? (hash(i * 5 + k) - 0.5) * R : 0), q = R * (k > 1 ? 0.8 : 1.15), g = c.createRadialGradient(X, Y, 0, X, Y, q); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.75})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, q, 0, TAU); c.fill(); }
    }
    return cv;
  });
  const puff = () => keep('puff', () => { const cv = sheet(64, 64), c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.72)'); g.addColorStop(0.65, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return cv; });
  // A drop that bursts on stone: six moments side by side.
  const splash = () => keep('splash', () => {
    const cv = sheet(6 * 48, 40), c = cv.getContext('2d'); c.strokeStyle = '#fff'; c.fillStyle = '#fff';
    for (let i = 0; i < 6; i++) {
      const f = (i + 0.6) / 6, X = i * 48 + 24, Y = 32, a = 1 - f; c.globalAlpha = 0.75 * a; c.lineWidth = 1.6; c.beginPath(); c.ellipse(X, Y, 3 + 18 * f, (3 + 18 * f) * 0.27, 0, 0, TAU); c.stroke();
      c.globalAlpha = Math.min(1, 1.3 * a); for (const [vx, vy, r] of [[-1, 1, 1.7], [0.9, 1.15, 1.6], [-0.35, 1.5, 1.4], [0.4, 1.35, 1.3], [1.5, 0.7, 1.1], [-1.5, 0.65, 1.1]]) { c.beginPath(); c.arc(X + vx * 11 * f, Y - 4 * vy * 17 * f * (1 - f) * 0.5 - 1, r * (1 - 0.4 * f), 0, TAU); c.fill(); }
    }
    return cv;
  });
  const star = () => keep('star', () => {
    const cv = sheet(64, 64), c = cv.getContext('2d'); c.translate(32, 32); let g = c.createRadialGradient(0, 0, 0, 0, 0, 13); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-13, -13, 26, 26);
    for (const a of [0, Math.PI / 2]) { c.save(); c.rotate(a); g = c.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-30, 0); c.quadraticCurveTo(0, -1.5, 30, 0); c.quadraticCurveTo(0, 1.5, -30, 0); c.fill(); c.restore(); }
    return cv;
  });

  // ----- laying them down -----
  // A picture N across, laid end to end over the whole frame: k = pixels for one of its dots, (ox, oy) how far it
  // has slid, slant = how far it leans for each step down. One draw.
  const pats = new Map();
  function tile(c, v, pic, name, k, ox, oy, slant, a, y0, y1) {
    if (a < 0.01) return; const N = pic.width, key = name + (c === v.X ? 'x' : 'l'); let p = pats.get(key); if (!p || p.of !== pic) { p = { pat: c.createPattern(pic, 'repeat'), of: pic }; pats.set(key, p); }
    const X = mod(ox, N * k) - N * k, down = mod(oy / k, N), top = (y0 || 0) / k, hh = ((y1 || v.ch) - (y0 || 0)) / k, lo = Math.min(slant * top, slant * (top + hh)), hi = Math.max(slant * top, slant * (top + hh));
    c.setTransform(k, 0, slant * k, k, X, 0); c.translate(0, down); c.globalAlpha = Math.min(1, a); c.fillStyle = p.pat; c.fillRect(-X / k - hi, top - down, v.cw / k + hi - lo, hh);   // (it slides along its own slant, so drops fall the way they point)
    c.globalAlpha = 1; c.setTransform(1, 0, 0, 1, 0, 0);
  }
  // One bank of mist standing at depth y: high = its height and wide = the length of one piece, in units at that depth.
  function lay(c, v, y, high, wide, col, a, go, off, lift) {
    if (a < 0.012) return; const s = v.PS(y), w = wide * s, h = high * s, cv = tinted(bank(), 'b', col), top = v.PY(y) - h * 0.86 - (lift || 0) * s;
    c.globalAlpha = Math.min(1, a); for (let x = mod(v.cx + (off + go - v.camX) * s, w) - w; x < v.cw; x += w) c.drawImage(cv, x, top, w + 1, h); c.globalAlpha = 1;
  }

  // Between the far country and the garden (c = the sky's canvas): the fog bank over the hills or the sea, and the far curtain of rain or snow.
  function behind(c, v, base) {
    const { w, st } = v, t = v.t, n = st.night; c.setTransform(1, 0, 0, 1, 0, 0);
    const pale = mix(st.hor, st.air, 0.5), far = (high, wide, a, go, off, dy, col) => { if (a < 0.012) return; const W = wide * v.U, H = high * v.U, cv = tinted(bank(), 'b', col || pale); c.globalAlpha = Math.min(1, a); for (let x = mod(v.cx + (off + go) * v.U - v.camX * 0.1 * v.U, W) - W; x < v.cw; x += W) c.drawImage(cv, x, base - dy * v.U - H * 0.8, W + 1, H); c.globalAlpha = 1; };
    const m = Math.max(w.fog, 0.75 * w.mist);
    if (m > 0.02) { const col = mix(pale, [250, 250, 252], 0.3 * (1 - n)); far(90, 900, 0.85 * m, t * 3 * v.dir, 0, 0, col); far(70, 620, 0.6 * m, -t * 2, 300, 34, col); }
    if (w.fog > 0.02) { far(230, 1100, 0.95 * w.fog, t * 6 * v.dir, 120, 0); far(150, 760, 0.7 * w.fog, t * 10 * v.dir, 500, 70); }
    if (w.dust > 0.02) { const col = mix(pale, mix([232, 188, 124], [60, 46, 46], n), 0.5); far(250, 1200, 0.75 * w.dust, t * 12 * v.dir + v.run, 60, 0, col); far(130, 700, 0.6 * w.dust, t * 22 * v.dir + v.run * 1.3, 420, 30, col); }
    if (w.rain > 0.02) tile(c, v, streaks(0), 'rf', v.U * 0.3, v.dir * t * 60 * v.U, t * 420 * v.U, v.dir * (0.05 + 0.12 * v.lean), 0.34 * w.rain * some(v, 0.36), 0, base);
    if (w.snow > 0.02) tile(c, v, flakes(0), 'sf', v.U * 0.4, (Math.sin(t * 0.3) * 9 + v.dir * (t * 6 + v.run * 0.3)) * v.U, t * 26 * v.U, 0, 0.85 * w.snow, 0, base + 40 * v.U);
  }

  // Between the rows of trees (c = the land's canvas, which still gets the light of the hour): scene.js calls it once for each of DEPTHS, the farthest first.
  const DEPTHS = [330, 368, 408, 452, 506, 566];
  function between(c, v, i) {
    const { w, st } = v, y = DEPTHS[i], t = v.t, near = i / 5; c.setTransform(1, 0, 0, 1, 0, 0);
    const white =mix([244, 247, 250], st.air, 0.28 + 0.2 * st.warm), go = v.dir * t * (4 + 7 * near) + v.run * 0.25, off = hash(i * 5.3) * 900;
    if (w.mist > 0.02) { lay(c, v, y, 62 + 26 * hash(i * 2.2), 560 + 260 * hash(i * 3.7), white, w.mist * lerp(0.95, 0.5, near), go + Math.sin(t * 0.11 + i) * 14, off, -4 + 5 * Math.sin(t * 0.09 + i * 2)); lay(c, v, y, 40, 380, white, w.mist * lerp(0.5, 0.34, near) * some(v, 0.4), -go * 0.6, off + 260, -8); }
    if (w.fog > 0.02) { lay(c, v, y, 270 - 120 * near, 900, white, w.fog * lerp(1.05, 0.62, near), go * 1.6, off + 100, -12); lay(c, v, y, 130 - 50 * near, 620, white, w.fog * lerp(0.8, 0.5, near) * some(v, 0.4), go * 0.8, off + 430, -10); }
    if (w.dust > 0.02) lay(c, v, y, 190 - 60 * near, 820, mix([234, 190, 126], st.air, 0.25), w.dust * lerp(0.5, 0.24, near), v.dir * t * 22 + v.run, off, -8);
    if (w.sand > 0.02) {                                                   // sand that runs low over the ground in long ribbons, thicker where a gust passes
      const g = clamp(0.35 + 0.5 * v.gust(v.camX + (hash(i * 7) - 0.5) * 260)); for (let k = 0; k < 3; k++) lay(c, v, y + 6 + k * 13, [64, 20, 30][k], [760, 430, 560][k], mix([238, 198, 136], st.air, 0.12), w.sand * (k > 1 ? some(v, 0.4) : 1) * (k ? g * lerp(1.3, 0.95, near) : 0.35 + 0.4 * g), v.dir * t * (150 + 60 * k + 60 * near) + v.run * 2.4, off + k * 170, -5);
    }
    if (w.snow > 0.05 && i === 2) tile(c, v, flakes(0), 'sm', v.U * 0.62, (Math.sin(t * 0.42 + 1) * 14 + v.dir * (t * 10 + v.run * 0.55)) * v.U, t * 44 * v.U, 0, 0.9 * w.snow, v.PY(150), v.PY(500));
  }

  // On the lawn and the paths, after the ground and before anything stands on it: the dark wet stone and its shine, puddles, the shadows of clouds.
  const PUDDLES = [[444, 410, 11], [458, 441, 13], [441, 456, 8], [462, 524, 14], [442, 548, 12], [112, 586, 30], [238, 594, 22], [372, 583, 26], [520, 595, 30], [655, 585, 20], [770, 592, 27], [880, 584, 18]];
  const blobs = PUDDLES.map((p, i) => { const r = rng(i * 37 + 5), n = 11, out = []; for (let k = 0; k < n; k++) { const a = k / n * TAU, d = 0.72 + 0.42 * r(); out.push([Math.cos(a) * d, Math.sin(a) * d * 0.34]); } return out; });
  function puddle(c, x, y, r, pts, grow) {
    c.beginPath(); const n = pts.length, at = i => pts[mod(i, n)], P = i => [x + at(i)[0] * r * grow, y + at(i)[1] * r * grow];
    let a = P(0), b = P(1); c.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 1; i <= n; i++) { a = P(i); b = P(i + 1); c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath();
  }
  // All of them in one picture, soft at the edge, with the sky of the moment in them: paler far off, darker near us.
  const CW = 96, CH = 44; let pond = null;
  function puddles(now) {
    const n = now.night, st = { hor: mix(now.hor, [176, 186, 214], 0.85 * n), mid: mix(now.mid, [150, 162, 200], 0.85 * n) };      // (night falls on them later, with the whole land)
    const key = [st.hor, st.mid].map(k => k.map(n => n >> 3).join('.')).join('|'); if (pond && pond.key === key) return pond.cv;
    const cv = pond ? pond.cv : sheet(CW, CH * PUDDLES.length), c = cv.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height); pond = { key, cv };
    const soft = (i, blur, col, grow, dy) => { c.save(); c.shadowColor = col; c.shadowBlur = blur; c.shadowOffsetX = 4000; c.fillStyle = '#000'; puddle(c, CW / 2 - 4000, (i + 0.5) * CH + dy, 36, blobs[i], grow); c.fill(); c.restore(); };
    PUDDLES.forEach((p, i) => soft(i, 3, '#000', 0.96, 0)); c.globalCompositeOperation = 'source-in';
    c.save(); for (let i = 0; i < PUDDLES.length; i++) { const y = i * CH, g = c.createLinearGradient(0, y + 8, 0, y + CH - 8); g.addColorStop(0, css(mix(st.hor, [104, 100, 98], 0.5), 0.8)); g.addColorStop(0.5, css(mix(st.hor, [92, 92, 98], 0.22), 0.95)); g.addColorStop(1, css(mix(st.mid, [70, 72, 80], 0.42), 0.9)); if (!i) c.globalCompositeOperation = 'source-atop'; c.fillStyle = g; c.fillRect(0, y, CW, CH); } c.restore();
    c.globalCompositeOperation = 'destination-over'; PUDDLES.forEach((p, i) => soft(i, 6, 'rgba(44,36,32,.5)', 1.06, -1));      // the darker, damp stone round it
    return cv;
  }
  function ground(c, v, lands, strip, oval, road) {
    const { w, st } = v; c.setTransform(1, 0, 0, 1, 0, 0);
    if (w.wet > 0.02) {
      const path = land => { c.beginPath(); road(land.x0); if (land.path) { strip(y => land.x0 + land.walk(y), land.half, land.from, 570); oval(land.x0 + 450, 489, 78); } };
      for (const land of lands) { c.fillStyle = `rgba(58,48,44,${0.34 * w.wet})`; path(land); c.fill(); }
      const y0 = v.PY(380), y1 = v.PY(606), g = c.createLinearGradient(0, y0, 0, y1), sky = mix(st.hor, st.mid, 0.3); g.addColorStop(0, css(sky, 0.3 * w.wet)); g.addColorStop(0.6, css(sky, 0.1 * w.wet)); g.addColorStop(1, css(sky, 0.26 * w.wet));   // wet stone shines where we look at it flat
      for (const land of lands) { c.fillStyle = g; path(land); c.fill(); }
      const full = smooth((w.wet - 0.3) / 0.6); if (full > 0.03) for (const land of lands) PUDDLES.forEach(([px, py, r], i) => {
        if (py < 568 && (!land.path || py < land.from + 6)) return; const gx = land.x0 + (py < 568 ? land.walk(py) + px - 450 : px), x = v.PX(gx, py), y = v.PY(py, gx), s = v.PS(py); if (x < -r * s * 1.5 || x > v.cw + r * s * 1.5) return;
        const R = r * s * (0.6 + 0.4 * full) * CW / 2 / 36, cv = puddles(st); c.globalAlpha = 0.9 * full; c.drawImage(cv, 0, i * CH, CW, CH, x - R, y - R * CH / CW, R * 2, R * 2 * CH / CW);
      });
      c.globalAlpha = 1;
    }
    const sh = w.shade * st.light.a * (st.light.moon ? 0 : 1);             // great soft shadows of clouds that pass over the lawn
    if (sh > 0.03) { const cv = tinted(puff(), 'p', [14, 34, 40]); for (let i = 0; i < 4; i++) { const span = 2400, x = mod(i * 610 + 200 * hash(i) + v.dir * v.t * 34 + v.run * 0.5 - v.camX, span) - span / 2, y = 350 + 62 * i, s = v.PS(y), X = v.cx + x * s * 0.8, rw = 560 * s, rh = 74 * v.U; if (X + rw < 0 || X - rw > v.cw) continue; c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.34 * sh; c.drawImage(cv, X - rw, v.PY(y) - rh, rw * 2, rh * 2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } }
  }
  // A gust seen on the lawn: the grass it lays over shows its pale side, a band of light that runs across the garden.
  function ripple(c, v, fronts) {
    if (v.w.gust < 0.05 || !fronts.length) return; const cv = tinted(puff(), 'p', [222, 240, 170]); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-atop';
    for (const [x, a] of fronts) for (let i = 0; i < 5; i++) { const y = 348 + 48 * i, s = v.PS(y), X = v.PX(x - v.dir * (i * 26 + 16 * Math.sin(i * 2.4 + v.t * 0.6)), y), rw = (120 + 34 * Math.sin(i * 1.9 + x)) * s, rh = 21 * s; if (X + rw < 0 || X - rw > v.cw) continue; c.globalAlpha = 0.3 * a * (1 - 0.6 * v.st.night) * (1 - v.w.cover); c.drawImage(cv, X - rw, v.PY(y, x - v.dir * (i * 26)) - rh, rw * 2, rh * 2); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }

  // In front of everything (c = the finished picture, before its last touch): splashes, the near rain, snow and dust, steam, dew.
  function front(c, v, lands) {
    const { w, st } = v, t = v.t, n = st.night, U = v.U; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
    if (w.steam > 0.03 && !v.calm) {                                       // the sun on wet stone: thin steam that rises and is gone
      const cv = tinted(puff(), 'p', mix([255, 252, 244], st.sunCol, 0.25)), k = w.steam * (1 - n) * clamp(1 - 1.4 * st.cast); if (k > 0.02) for (let i = 0; i < Math.round(22 * v.q); i++) {
        const u = t * (0.13 + 0.06 * hash(i * 3.1)) + hash(i * 7.7), m = Math.floor(u), f = u - m, road = i % 3 === 0, y = road ? 574 + 26 * hash(i + m * 1.7) : 345 + 215 * hash(i * 2.3 + m), x = v.camX + (hash(i * 5.1 + m * 3.3) - 0.5) * (v.cw / v.PS(y) + 120), s = v.PS(y), r = (22 + 34 * f) * s;
        c.globalAlpha = 0.3 * k * Math.sin(Math.PI * f); c.drawImage(cv, v.PX(x + v.dir * 16 * f, y) - r * 0.8, v.PY(y, x) - 46 * f * s - r * 1.1, r * 1.6, r * 1.5);
      }
    }
    if (w.rain > 0.02) {
      const pic = tinted(streaks(0), 'r0', mix([232, 240, 252], [150, 168, 214], n)), lean = v.dir * (0.05 + 0.17 * v.lean), day = 1 - 0.35 * n, shine = 1 + 0.9 * w.sunny;
      if (v.calm) { tile(c, v, pic, 'rc', U * 0.5, 0, 0, lean, 0.2 * w.rain); }
      else {
        tile(c, v, pic, 'r1', U * 0.42, v.dir * t * 50 * U, t * 600 * U, lean, (0.3 + 0.35 * w.rain) * Math.min(1, w.rain * 3) * day * shine);
        tile(c, v, pic, 'r2', U * 0.78, v.dir * t * 90 * U + 70, t * 900 * U, lean * 1.1, (0.22 + 0.4 * w.rain) * Math.min(1, w.rain * 3) * day * shine);
        if (w.rain > 0.3) tile(c, v, tinted(streaks(1), 'r3', mix([236, 242, 252], [160, 176, 216], n)), 'r3', U * 0.95, v.dir * t * 160 * U, t * 1500 * U, lean * 1.2, 0.75 * some(v, 0.4) * smooth((w.rain - 0.3) / 0.5) * day);
        // drops that burst on the stone, and small ones on the lawn
        const sp = splash(), many = Math.round(90 * Math.min(1, w.rain + 0.25) * v.q);
        for (let i = 0; i < many; i++) {
          const u = t * (2.1 + 0.9 * hash(i * 3.9)) + hash(i * 8.3), m = Math.floor(u), f = u - m, h1 = hash(i * 1.7 + m * 2.31), h2 = hash(i * 4.3 + m * 0.77); let x, y, a = 0.55;
          if (i % 3 === 0) { y = 572 + 32 * h2; x = v.camX + (h1 - 0.5) * (v.cw / v.PS(y) + 20); } else if (i % 3 === 1 && lands.length) { const land = lands[i % lands.length]; if (!land.path) continue; y = land.from + (570 - land.from) * h2; x = land.x0 + land.walk(y) + (h1 - 0.5) * (y > 470 && y < 508 ? 130 : 40); } else { y = 345 + 220 * h2; x = v.camX + (h1 - 0.5) * (v.cw / v.PS(y) + 20); a = 0.32; }
          const s = v.PS(y) * 0.28, X = v.PX(x, y), Y = v.PY(y, x); if (X < -20 || X > v.cw + 20) continue; c.globalAlpha = a * (1 - 0.45 * n); c.drawImage(sp, Math.min(5, (f * 6) | 0) * 48, 0, 48, 40, X - 24 * s, Y - 32 * s, 48 * s, 40 * s);
        }
        c.globalAlpha = 1;
      }
    }
    if (w.snow > 0.02) {
      const a = 1 - 0.3 * n, go = v.dir * (t * 14 + v.run * 0.8);
      tile(c, v, flakes(1), 's1', U * 0.46, v.calm ? 0 : (Math.sin(t * 0.5) * 16 + go) * U, v.calm ? 0 : t * 62 * U, 0, 0.95 * Math.min(1, w.snow * 1.6) * a);
      if (w.snow > 0.45) tile(c, v, flakes(1), 's2', U * 0.72, v.calm ? 90 : (Math.sin(t * 0.37 + 2) * 22 + go * 1.3) * U, v.calm ? 60 : t * 88 * U, 0, smooth((w.snow - 0.45) / 0.4) * a * some(v, 0.4));
      const pf = puff(), many = v.calm ? 0 : Math.round(34 * w.snow * v.q);      // the flakes right before our eyes: large, soft, slow to cross
      for (let i = 0; i < many; i++) { const u = t * (0.1 + 0.07 * hash(i * 2.7)) + hash(i * 6.1), m = Math.floor(u), f = u - m, r = (2.6 + 4.6 * hash(i * 9.1)) * U, x = mod(hash(i * 3.3 + m) * v.cw * 1.2 + (Math.sin(t * (0.6 + 0.5 * hash(i)) + i * 2) * 22 + go * 1.5) * U, v.cw + 4 * r) - 2 * r; c.globalAlpha = (0.4 + 0.4 * hash(i * 4.9)) * a; c.drawImage(pf, x - r, f * (v.ch + 4 * r) - 3 * r, r * 2, r * 2); }
      c.globalAlpha = 1;
    }
    if (w.dust > 0.02 || w.sand > 0.02) {
      const gold = mix([244, 204, 140], [84, 66, 62], n), d = Math.max(w.dust, 0.5 * w.sand);
      const col = mix(gold, st.sunCol, 0.3 * (1 - n)); for (let k = 0; k < 2; k++) { const W = (k ? 900 : 640) * U, H = (k ? 520 : 330) * U, cv = tinted(bank(), 'b', col); c.globalAlpha = (k ? 0.24 : 0.2) * d; for (let x = mod(v.dir * (t * (k ? 46 : 80) + 0) * U + v.run * 1.4 * U + k * 400, W) - W; x < v.cw; x += W) c.drawImage(cv, x, v.ch - H * (k ? 1.02 : 0.84), W + 1, H); }
      if (!v.calm) tile(c, v, tinted(flakes(0), 'g0', mix([255, 226, 164], [120, 100, 90], n)), 'g0', U * 0.5, v.dir * (t * 70 + v.run * 2.4) * U, (t * 5 + Math.sin(t * 0.6) * 7) * U, 0, 0.34 * d, v.ch * 0.2);
      if (w.sand > 0.05 && !v.calm) { const N = 256, k = U * 0.6, pic = tinted(streaks(0), 'g1', mix([250, 222, 168], [110, 92, 84], n)); let p = pats.get('g1'); if (!p || p.of !== pic) pats.set('g1', p = { pat: c.createPattern(pic, 'repeat'), of: pic }); c.save(); c.beginPath(); c.rect(0, v.PY(400), v.cw, v.ch); c.clip(); c.globalAlpha = Math.min(1, 0.55 * w.sand * (0.4 + 0.6 * v.gust(v.camX))); c.translate(v.dir > 0 ? 0 : v.cw, v.PY(400)); c.rotate(v.dir > 0 ? -1.5 : 1.5); c.translate(0, mod(t * 520 * U, N * k)); c.scale(k, k); c.fillStyle = p.pat; c.fillRect(-v.ch / k * 1.2, -(N + v.cw / k), v.ch / k * 2.4, v.cw / k * 2 + 2 * N); c.restore(); }   // the grains themselves, streaking past close to the ground
      c.globalAlpha = 1;
    }
    const gem = Math.max(w.dew, 0.75 * w.frost, 0.45 * w.cover) * (1 - n) * smooth((st.alt + 0.5) / 4) * clamp(1 - 1.4 * st.cast) * (1 - w.fog);   // dew, frost and snow that catch the sun: small stars that wake and go out
    if (gem > 0.03) {
      const cv = star(), kf = v.PS(345), step = 2.6, i0 = Math.floor((v.camX - v.cx / kf) / step), i1 = Math.ceil((v.camX + v.cx / kf) / step); c.globalCompositeOperation = 'lighter';
      for (let i = i0; i <= i1; i++) { const y = 345 + Math.pow(hash(i * 5.9 + 1), 0.8) * 222, x = i * step + hash(i * 2.7) * step, p = v.calm ? (i % 4 ? 0 : 0.5) : Math.pow(Math.max(0, Math.sin(t * (0.5 + 0.7 * hash(i * 1.3)) + i * 2.1)), 3.5); if (p < 0.06) continue; const X = v.PX(x, y); if (X < -9 || X > v.cw + 9) continue; const s = v.PS(y), r = (2.6 + 4.4 * hash(i * 7.1) * hash(i * 3.9)) * 1.25 * s * (0.6 + 0.4 * p); c.globalAlpha = Math.min(1, gem * p * 1.1); c.drawImage(cv, X - r, v.PY(y, x) - r - 2 * s, r * 2, r * 2); }
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
  }

  // The white on a kept picture (a tree, a wall, a pot): its upper edges, and (if `leaves`) along its leaves and branches. Painted once, small (sp.whiteRes).
  function snowOf(sp, leaves, thick, land) {                               // (land: the far end of the garden, where the meadows between the bushes are white too)
    if (sp.white) return sp.white; const k = leaves ? Math.min(sp.res / 2, 1.25) : sp.res / 2, w = Math.max(1, Math.round(sp.cv.width * k / sp.res)), h = Math.max(1, Math.round(sp.cv.height * k / sp.res)), cv = sp.white = sheet(w, h), up = Math.max(1, (thick || 2.6) * k); sp.whiteRes = k;
    if (leaves) {                                                          // snow rests where a leaf or a frond is lighter than what is just above it: along its upper side
      const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(sp.cv, 0, 0, w, h); const im = c.getImageData(0, 0, w, h), d = im.data, n = w * h, L = new Float32Array(n), A = new Float32Array(n); for (let i = 0; i < n; i++) { const q = i * 4; A[i] = d[q + 3] / 255; L[i] = (0.3 * d[q] + 0.6 * d[q + 1] + 0.1 * d[q + 2]) * A[i]; }
      const b = Math.max(1, Math.round(1.4 * k)), NX = 24, seed = w * 7 + h; const lump = new Float32Array(NX * NX); for (let i = 0; i < lump.length; i++) lump[i] = hash(i * 1.31 + seed);
      for (let y = 0; y < h; y++) { const low = y / h, keepK = land || low < 0.5 ? 1 : 1 - smooth((low - 0.5) / 0.3), fy = y / k / 11, y0 = Math.floor(fy), ty = smooth(fy - y0); for (let x = 0; x < w; x++) {
        const i = y * w + x, q = i * 4, a = A[i]; if (a < 0.1) { d[q + 3] = 0; continue; }
        const j = i - b * w, above = y >= b ? L[j] : 0, open = y >= b ? 1 - A[j] : 1, fx = x / k / 15, x0 = Math.floor(fx), tx = smooth(fx - x0), at = (u, v) => lump[(v % NX) * NX + u % NX], m = lerp(lerp(at(x0, y0), at(x0 + 1, y0), tx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
        const s = clamp((Math.max((L[i] - above) / 26 * (1 - open), open * 1.2) - 0.28 + 0.9 * (m - 0.45)) * 1.5) * (0.35 + 0.65 * keepK) * a, v = L[i] / 255, grass = land ? clamp((d[q + 1] - Math.max(d[q] * 0.94, d[q + 2])) / 22) * clamp((v - 0.3) * 5) * clamp(0.5 + 1.5 * m) * a : 0;
        d[q] = 226 + 24 * v; d[q + 1] = 236 + 16 * v; d[q + 2] = 250; d[q + 3] = 255 * Math.min(0.96, Math.max(s, 0.94 * grass));
      } }
      c.putImageData(im, 0, 0); return cv;
    }
    const c = cv.getContext('2d'); c.drawImage(sp.cv, 0, 0, w, h); c.globalCompositeOperation = 'destination-out'; c.drawImage(sp.cv, 0, up, w, h); c.drawImage(sp.cv, up * 0.5, up, w, h); c.globalCompositeOperation = 'source-in'; c.fillStyle = 'rgb(248,251,255)'; c.fillRect(0, 0, w, h);
    return cv;
  }
  // A whole picture gone white (tufts and the grass at the front), kept beside it.
  function whiteOf(sp) { if (sp.white) return sp.white; const cv = sp.white = sheet(sp.cv.width, sp.cv.height), c = cv.getContext('2d'); c.drawImage(sp.cv, 0, 0); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, 'rgba(250,252,255,.96)'); g.addColorStop(0.45, 'rgba(240,246,253,.72)'); g.addColorStop(0.8, 'rgba(226,236,248,.2)'); g.addColorStop(1, 'rgba(226,236,248,.1)'); c.fillStyle = g; c.fillRect(0, 0, cv.width, cv.height); return cv; }

  return { behind, between, ground, ripple, front, snowOf, whiteOf, DEPTHS, clear() { made.clear(); tints.clear(); pats.clear(); } };
}
