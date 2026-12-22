// Light in the air: sunbeams and the rainbow, worked out from what is really in the sky of that moment.
//
// SUNBEAMS. From the sun a fan of rays is followed outward, step by step. Where a ray meets cloud (the very clouds
// that are drawn: clouds.js `through`) the air behind that cloud lies in its shade, and the shade fades out slowly
// farther on. What is seen is the DIFFERENCE between neighbouring rays: light where a gap lets the sun through,
// a darker streak behind a cloud. So a clear sky has no beams, a closed grey one has none either, a broken one
// has them exactly where its gaps are, and they move, widen and close with the clouds. How strongly they show
// is decided by what hangs in the air (haze, mist, dust, rain just gone) and by the height of the sun.
// There are two such pictures: `far`, in the sky, behind the garden; and `near`, in the mist or dust between the
// trees, where the crowns and the palace cast shade too (scene.js says where they stand).
// The sums are small (a fan of 192 rays) and are shared out over several frames; the picture is a small one,
// laid on large and soft, and it eases from one state to the next.
//
// THE RAINBOW. Its colours are added up from the wavelengths of sunlight, each bent by its own angle and blurred by
// the width of the sun's disc and the size of the drops, so they run into each other as real ones do. Big drops
// make it vivid, fine ones broad and pale; a low sun takes its blue away. It only shows where rain
// hangs in the sunlight, so parts of it fade, thin out and come back as the shower drifts.
import { clamp, lerp, smooth, hash, mix, css, TAU } from './sky.js';

const A = 192;                                                           // how many rays
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };
// smooth chance numbers along a line, and several sizes of them on top of each other (about 0..1)
const noise = x => { const i = Math.floor(x), f = x - i; return lerp(hash(i * 1.7 + 0.31), hash((i + 1) * 1.7 + 0.31), f * f * (3 - 2 * f)); };
const rough = x => 0.55 * noise(x) + 0.3 * noise(x * 2.3 + 11) + 0.15 * noise(x * 4.9 + 37);

// The same once round the circle (a 0..1), so that its end meets its beginning.
const round = (a, f, t) => { const e = smooth((a - 0.9) / 0.1), p = rough(a * f + t); return e > 0 ? p * (1 - e) + rough((a - 1) * f + t) * e : p; };

// How strong a beam (or a dark streak) of a given difference is laid on.
const UP = new Float32Array(1024), DOWN = new Float32Array(1024); for (let i = 0; i < 1024; i++) { UP[i] = 255 * 0.72 * (1 - Math.exp(-4 * i / 400)); DOWN[i] = 255 * 0.5 * (1 - Math.exp(-3.2 * i / 400)); }

// One fan of rays and its picture. n = steps along a ray, wide = how many dots across its picture has.
function fan(n, wide) {
  const N = A * n, F = { to: new Float32Array(N), cur: new Float32Array(N), cv: null, fresh: true, part: 1 }, T = new Float32Array(N), S = new Float32Array(N), W = new Float32Array(N), B = new Float32Array(N), RR = new Float32Array(n), LOSE = new Float32Array(n), LEN = new Float32Array(n), fall = new Float32Array(n), POW = 1.25;
  const cos = new Float32Array(A), sin = new Float32Array(A); for (let a = 0; a < A; a++) { cos[a] = Math.cos(a / A * TAU); sin[a] = Math.sin(a / A * TAU); }
  let g = null, tabKey = '', k0Of = null, k1Of = null, faOf = null, fiOf = null, img = null, c = null, speck = null, two = null, was = 0;

  // Follows every ray. o = { ox, oy: the sun, far: how far the rays go, block(x, y): how much is in the way there 0..1,
  // inside(x, y), thick: through how much cloud a third of the light still comes, mem: how far behind a cloud its shade reaches, fine: how much the small gaps change that [least, how much more], t: how far they have drifted, over: how little is seen before the cloud itself, start(angle 0..1): shade a ray already has at its beginning }
  // part: one share of the rays out of parts, so that no frame has too much to do (F.sum() once all are there); none = all at once
  F.cast = (o, part, parts) => {
    if (part > 0) { if (!g) return; o = g; } else {
      g = o; let last = 0;
      for (let i = 0; i < n; i++) { const r = o.far * Math.pow((i + 1) / n, POW); RR[i] = r; LOSE[i] = Math.exp(-(r - last) / o.mem); LEN[i] = (r - last) / o.thick; last = r; }
    }
    for (let a = parts ? Math.round(A * part / parts) : 0, to = parts ? Math.round(A * (part + 1) / parts) : A; a < to; a++) {
      // the small gaps between leaves, finer than the sums can see: each ray meets a little more or a little less. (Only for things that stand still.
      // The gaps of a cloud belong to the cloud and go with it, see clouds.js `torn`; gaps that belonged to the ray made the same star behind every cloud.)
      const fine = !o.fine ? 1 : o.fine[0] + o.fine[1] * smooth((0.45 * round(a / A, 13, o.t * 0.6) + 0.35 * round(a / A, 31, 20 + o.t) + 0.2 * round(a / A, 67, 40 - o.t * 1.4) - 0.3) / 0.4);
      let dark = o.start ? o.start(a / A) : 0;
      // In the sky the air between us and the far clouds is lit all along a ray: each gap the ray has passed adds its light, each piece of cloud
      // takes some away, and the last ones count most (o.air = how much faster that goes within a cloud). So the outline of a passing cloud decides every beam.
      if (o.air) {
        let lit = Math.exp(-dark) * o.seen, rest = Math.exp(-dark);
        for (let i = 0; i < n; i++) {
          const r = RR[i], x = o.ox + cos[a] * r, y = o.oy + sin[a] * r, k = a * n + i, ok = o.inside(x, y), b = ok ? o.block(x, y) : 0;
          W[k] = ok ? 1 : 0; B[k] = b; T[k] = lit; const in_ = smooth(b * 5), f = LOSE[i] * (1 - in_) + in_ * Math.pow(LOSE[i], o.air); rest = 1 - (1 - rest) * LOSE[i]; lit = lit * f + (1 - f) * (1 - smooth(b * 1.35)) * rest;      // (within a cloud the light changes fast, behind it slowly)
        }
        continue;
      }
      for (let i = 0; i < n; i++) {
        const r = RR[i], x = o.ox + cos[a] * r, y = o.oy + sin[a] * r, k = a * n + i, ok = o.inside(x, y);
        T[k] = Math.exp(-dark); W[k] = ok ? 1 : 0;                       // (the shade begins behind the cloud, not on it)
        dark *= LOSE[i]; B[k] = 0; if (ok) { const b = B[k] = o.block(x, y, fine); dark += b * LEN[i]; }      // the more cloud on its way, the less is left: a notch in a cloud's edge lets a beam out
      }
    }
    if (!parts) F.sum();
  };
  F.sum = () => {
    const o = g; if (!o) return;
    // soft from ray to ray, and then only what differs from the rays round about
    const H = o.wide || 17, knee = o.knee || 0.13;
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < A; a++) S[a * n + i] = 0.25 * T[((a + A - 1) % A) * n + i] + 0.5 * T[a * n + i] + 0.25 * T[((a + 1) % A) * n + i];
      let sum = 0, cnt = 0, most = 0; for (let a = -H; a <= H; a++) { const k = ((a + A) % A) * n + i; sum += S[k] * W[k]; cnt += W[k]; }
      for (let a = 0; a < A; a++) { const k = a * n + i; if (W[k] && S[k] > most) most = S[k]; }
      for (let a = 0; a < A; a++) {
        const k = a * n + i; const mean = cnt > 4 ? sum / cnt : 0, v = W[k] && cnt > 4 ? (S[k] - mean) / (0.22 + 0.78 * mean) * smooth(most * 2.2) : 0;      // (beside a dim one a beam looks brighter)
        F.to[k] = v * Math.abs(v) / (Math.abs(v) + knee) * (1 - (o.over || 0) * B[k]);                                                          // slight differences are not seen at all, and before the cloud itself hardly any
        const out = ((a - H + A) % A) * n + i, inn = ((a + H + 1) % A) * n + i; sum += S[inn] * W[inn] - S[out] * W[out]; cnt += W[inn] - W[out];
      }
    }
  };
  // Eases toward the newest sums and paints the small picture. p = { w, h: the place it covers, light, shade: colours,
  // amp: how strong, soft: how far from the sun they reach, hole: none nearer to the sun than this, rows(y 0..1): strength by height }
  F.paint = (p, k) => {
    if (!g) return;
    let first = F.fresh; if (first) { F.cur.set(F.to); F.fresh = false; } else for (let i = 0; i < N; i++) F.cur[i] += (F.to[i] - F.cur[i]) * k;
    const w = wide, h = Math.max(8, Math.min(260, Math.round(wide * p.h / p.w)));
    if (!F.cv || F.cv.width !== w || F.cv.height !== h) { first = true; F.cv = sheet(w, h); two = [sheet(w, h), sheet(w, h)]; c = F.cv.getContext('2d'); img = c.createImageData(w, h); k0Of = new Uint16Array(w * h); k1Of = new Uint16Array(w * h); faOf = new Float32Array(w * h); fiOf = new Float32Array(w * h); speck = new Float32Array(w * h); for (let i = 0; i < w * h; i++) speck[i] = hash(i * 0.731 + 3); tabKey = ''; }
    const key = [Math.round(g.ox / p.w * 400), Math.round(g.oy / p.h * 400), Math.round(g.far), Math.round(p.w), Math.round(p.h)].join(',');
    if (key !== tabKey) {                                                // which ray and how far along it, for every dot (only when the sun has moved)
      tabKey = key;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (x + 0.5) / w * p.w - g.ox, dy = (y + 0.5) / h * p.h - g.oy, j = y * w + x, an = ((Math.atan2(dy, dx) / TAU + 1) % 1) * A, ri = clamp(n * Math.pow(Math.hypot(dx, dy) / g.far, 1 / POW) - 1, 0, n - 1.001), i0 = ri | 0, a0 = an | 0; fiOf[j] = ri - i0; faOf[j] = an - a0; k0Of[j] = (a0 % A) * n + i0; k1Of[j] = ((a0 + 1) % A) * n + i0; }
    }
    const d = img.data, L = p.light, D = p.shade, V = F.cur; let lo = h, hi = -1;      // (lo..hi: the rows with any light in them)
    for (let i = 0; i < n; i++) { const r = g.far * Math.pow((i + 1) / n, POW); fall[i] = p.amp * (0.3 + 0.7 * Math.exp(-r / p.soft)) * smooth((r - p.hole * 0.4) / p.hole); }
    for (let y = 0; y < h; y++) {
      const row = p.rows ? p.rows((y + 0.5) / h) : 1; if (row > 0.003) { if (y < lo) lo = y; hi = y; }
      for (let x = 0; x < w; x++) {
        const j = y * w + x, q = j * 4; if (row <= 0.003) { d[q + 3] = 0; continue; }
        const fi = fiOf[j], fa = faOf[j], k0 = k0Of[j], k1 = k1Of[j], i0 = k0 % n;
        const v = ((V[k0] * (1 - fi) + V[k0 + 1] * fi) * (1 - fa) + (V[k1] * (1 - fi) + V[k1 + 1] * fi) * fa) * (fall[i0] * (1 - fi) + fall[i0 + 1] * fi) * row;
        const up = v > 0, col = up ? L : D; d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2];
        d[q + 3] = (up ? UP[Math.min(1023, v * 400 | 0)] : DOWN[Math.min(1023, -v * 400 | 0)]) + speck[j];
      }
    }
    // the newest picture goes into one of two sheets, and the one that is shown melts into it over the next frames (F.melt)
    was ^= 1; two[was].getContext('2d').putImageData(img, 0, 0); two[was].rows = [lo, hi]; if (first) { two[was ^ 1].getContext('2d').putImageData(img, 0, 0); two[was ^ 1].rows = [lo, hi]; } F.part = first ? 1 : 0;
  };
  F.melt = d => { F.part = Math.min(1, F.part + d); };
  // Each sheet is laid only over the rows that have light in them, with a clear row to spare on either side (the same picture: elsewhere it is clear).
  const layOne = (X, cv, w, h) => { const r = cv.rows, H = cv.height; if (r && r[1] < r[0]) return; const y0 = r ? Math.max(0, r[0] - 1) : 0, y1 = r ? Math.min(H, r[1] + 2) : H; X.drawImage(cv, 0, y0, cv.width, y1 - y0, 0, y0 * h / H, w, (y1 - y0) * h / H); };
  F.lay = (X, w, h, a) => { if (!F.cv || a < 0.004) return; a = Math.min(1, a); if (F.part < 1) { X.globalAlpha = a * (1 - F.part); layOne(X, two[was ^ 1], w, h); } if (F.part > 0) { X.globalAlpha = a * F.part; layOne(X, two[was], w, h); } X.globalAlpha = 1; };
  F.forget = () => { F.fresh = true; g = null; };
  return F;
}

// ---------- the colours of a rainbow ----------
// The eye's answer to one wavelength (the usual short formulas for the CIE 1931 curves).
const bell = (x, m, a, b) => { const t = (x - m) / (x < m ? a : b); return Math.exp(-0.5 * t * t); };
const eye = l => [1.056 * bell(l, 599.8, 37.9, 31) + 0.362 * bell(l, 442, 16, 26.7) - 0.065 * bell(l, 501.1, 20.4, 26.2), 0.821 * bell(l, 568.8, 46.9, 40.5) + 0.286 * bell(l, 530.9, 16.3, 31.1), 1.217 * bell(l, 437, 11.8, 36) + 0.681 * bell(l, 459, 26, 13.8)];
// How bright and which colour the bow is at `n` places across it, red side first: blur = how far the colours run into each
// other (a share of the band), red = how much of its blue the light of a low sun has lost.
function spectrum(n, blur, red) {
  const out = []; let top = 0;
  for (let i = 0; i < n; i++) {
    const at = -0.35 + 1.7 * i / (n - 1), s = [0, 0, 0];                 // 0 = deepest red, 1 = violet, and a little beyond both ends
    for (let l = 400; l <= 690; l += 5) { const p = Math.pow((690 - l) / 290, 0.9), k = Math.exp(-0.5 * ((at - p) / blur) ** 2) * (1 - red * smooth((600 - l) / 170)), e = eye(l); s[0] += e[0] * k; s[1] += e[1] * k; s[2] += e[2] * k; }
    const [x, y, z] = s, rgb = [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z];
    const low = Math.min(...rgb), lift = low < 0 ? -low * 0.8 : 0; for (let j = 0; j < 3; j++) rgb[j] = Math.max(0, rgb[j] + lift);      // a colour no screen can show is paled until it can be
    out.push(rgb); top = Math.max(top, ...rgb);
  }
  return out.map(v => v.map(q => 255 * Math.pow(q / top, 1 / 2.0)));
}

// through(x, y): how much sunlight the clouds let pass at a place of the sky (1 = all).
export function createLight(through) {
  const far = fan(40, 132), near = fan(56, 100), GW = 48;
  let seen = 1, seenTo = 1, frame = 0, grid = null, gh = 0, foot = 0, farOn = 0, nearOn = 0, farAt = null, nearAt = null;

  // ----- the beams -----
  // The shade that far clouds under the edge of the world give a ray: they stand in a row and drift with the wind (gone), so the beams between them lean over as they pass.
  const beyondAt = (a, gone) => { const x = Math.cos(a * TAU) / Math.max(0.16, Math.abs(Math.sin(a * TAU))); return rough(x * 3.1 + 40 - gone * 0.035); };
  // How strongly beams show in the sky and down among the trees: what hangs in the air and how high the sun is.
  function strength(st, more) {
    const w = st.w, wx = st.wx, low = smooth(1 - st.alt / 18), rest = more.rest || 0, up = smooth((st.alt + 2.8) / 3.6);
    const air = clamp(0.46 + 0.42 * wx.haze + 0.25 * low + 0.4 * w.mist + 0.42 * w.dust + 0.42 * w.open + 0.25 * w.wet + 0.25 * w.rain, 0, 1.1);
    return {
      far: air * up * lerp(1, 0.5, smooth((st.alt - 18) / 34)) * (1 - 0.6 * rest) * (1 - 0.85 * w.snow) * (1 - 0.6 * w.fog) * (1 - 0.6 * w.storm) * (1 - 0.8 * (more.cloud || 0)),
      near: clamp(0.95 * w.mist + 0.75 * st.mist + 0.62 * w.dust + 0.42 * w.open + 0.3 * w.fog + 0.2 * w.steam + 0.16 * wx.haze * low + 0.1 * low, 0, 1) * smooth((st.alt + 0.2) / 3) * (1 - 0.75 * smooth((st.alt - 24) / 26)) * (1 - 0.6 * rest) * (1 - 0.8 * w.storm) * (1 - 0.7 * w.snow) * (1 - 0.8 * (more.cloud || 0)),
    };
  }
  // A little of the work in every frame. box = { w, hy, s, h: the whole picture's height, horizon }, sun = { sx, sy }, box.top = how far a film's camera has lifted the top of that sky into the picture, more = { rest, cloud, rays: a film's
  // first light 0..1, things(): what stands in the garden, as [x, y, half its width, half its height, how dense] ovals, at once: all of it now }.
  function work(st, box, sun, t, more) {
    const { w, hy, s } = box, k = strength(st, more), rays = more.rays || 0;
    // far clouds beyond the edge of the world shade the first and the last light of a day, when there are such clouds
    const beyond = Math.max(rays, 0.8 * smooth((st.wx.deck - 0.1) / 0.4) * smooth((st.alt + 4.5) / 2) * (1 - smooth((st.alt - 0.5) / 2.5)) * (1 - st.cast)), dusk = 0.5 * beyond * smooth((st.alt + 4.5) / 2.5);
    farOn = Math.max(k.far, dusk, 0.95 * rays); nearOn = k.near;
    const ox = rays > 0.02 ? lerp(sun.sx, clamp(sun.sx, w * 0.22, w * 0.78), rays) : sun.sx, oy = rays > 0.02 ? lerp(sun.sy, hy + 4 * s, rays) : sun.sy, low = smooth(1 - st.alt / 16), R = st.sunR * s;
    const turn = more.now ? -1 : frame++ % 12, easeF = more.now ? 1 : 0.75;
    if (turn <= 0) {
      let sum = 0; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = R * 0.9 * Math.sqrt(i / 9); sum += through(sun.sx + Math.cos(a) * r, sun.sy + Math.sin(a) * r); }
      seenTo = sum / 9;
    }
    seen = more.now ? seenTo : seen + (seenTo - seen) * 0.04;
    // The beams do not stop where the sky does: they fall before the far hills too and die away down to the hills' foot. (Cut off at the sky's edge they left a line across the hills.)
    foot = hy + Math.max(0, (box.below || 0) - 8 * s);
    if (more.noBeams) { far.forget(); near.forget(); return; }      // (the class garden never lays the beams: only how much of the sun is seen counts there)
    if (farOn > 0.015) {
      if (turn <= 0) far.cast({ ox, oy, far: Math.hypot(Math.max(ox, w - ox), Math.max(oy, foot - oy)) * 1.02, air: 7, wide: 11, knee: 0.06, seen: seenTo, mem: hy * lerp(0.8, 1.1, low), thick: hy, over: 0.72, inside: (x, y) => y < foot + 2 * s && y > -40 * s, block: (x, y) => 1 - through(x, Math.min(y, hy)),
        start: beyond > 0.01 ? a => lerp(1.8, 0.85, rays) * beyond * smooth((beyondAt(a, more.gone || 0) - 0.34) / lerp(0.3, 0.45, rays)) : null }, turn < 0 ? undefined : 0, turn < 0 ? undefined : 4);
      else if (turn < 4) far.cast(null, turn, 4);
      else if (turn === 4) far.sum();
      far.melt(1 / 12);
      if (turn === -1 || turn === 5) far.paint({ w, h: foot, light: mix(mix(st.sunCol, [255, 250, 238], 0.35), st.glow.col, 0.22 * low), shade: mix(mix(st.mid, [58, 70, 104], 0.62), [86, 66, 96], 0.35 * low * st.pm), amp: lerp(1.5 + 1.3 * (1 - seen), 0.9, rays), soft: hy * lerp(0.6, 0.9, low), hole: R * lerp(1.4, 4, rays), rows: y => (box.top > 1 ? smooth(y * foot / hy / 0.55) : 1) * (1 - smooth((y * foot - hy * 0.84) / (foot - hy * 0.84))) }, easeF);
    } else far.forget();
    if (nearOn > 0.02) {
      const H = box.h, line = box.horizon;
      if (turn === -1 || turn === 6) {
        gh = Math.ceil(GW * H / w) + 1; if (!grid || grid.length !== GW * gh) grid = new Float32Array(GW * gh); grid.fill(0);
        const u = GW / w;
        for (const [x, y, rx, ry, dense] of more.things ? more.things() : []) {
          const x0 = Math.max(0, Math.floor((x - rx) * u)), x1 = Math.min(GW - 1, Math.ceil((x + rx) * u)), y0 = Math.max(0, Math.floor((y - ry) * u)), y1 = Math.min(gh - 1, Math.ceil((y + ry) * u));
          for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const dx = ((i + 0.5) / u - x) / rx, dy = ((j + 0.5) / u - y) / ry, q = dx * dx + dy * dy; if (q < 1) { const v = dense * smooth((1 - q) * 2.2) * (0.5 + 0.5 * hash(i * 3.7 + j * 7.9 + Math.round(x * u - i) * 1.3)); if (v > grid[j * GW + i]) grid[j * GW + i] = v; } }      // (leaves let some of it through)
        }
        const at = (x, y) => { const i = x * u | 0, j = y * u | 0; return i < 0 || j < 0 || i >= GW || j >= gh ? 0 : grid[j * GW + i]; };
        near.cast({ ox: sun.sx, oy: sun.sy, far: Math.hypot(Math.max(sun.sx, w - sun.sx), Math.max(sun.sy, H - sun.sy)) * 1.02, mem: H * 0.3, thick: H * 0.08, fine: [0.15, 1.9], t: t * 0.01, inside: (x, y) => y < H + 4 && y > -40 * s, block: (x, y, fine) => (y < line ? Math.max(1 - through(x, y), fine * at(x, y)) : fine * at(x, y)) }, turn < 0 ? undefined : 0, turn < 0 ? undefined : 4);
      } else if (turn > 6 && turn < 10) near.cast(null, turn - 6, 4);
      else if (turn === 10) near.sum();
      near.melt(1 / 12);
      if (turn === -1 || turn === 11) { const f = line / H; near.paint({ w, h: H, light: mix(mix(st.sunCol, [255, 248, 232], 0.25), st.glow.col, 0.35 * low), shade: mix(mix(st.air, [50, 62, 84], 0.75), [60, 44, 60], 0.3 * low * st.pm), amp: 1, soft: H * 0.5, hole: R * 1.6, rows: y => (y < f ? 0.12 + 0.5 * smooth((y - f + 0.22) / 0.22) : 0.62 + 0.38 * smooth((y - f) / 0.1) - 0.5 * smooth((y - 0.72) / 0.28)) }, easeF); }
    } else near.forget();
  }
  const sky = (c, box, k) => far.lay(c, box.w, foot || box.hy, 1.35 * farOn * (k == null ? 1 : k));      // (k: how much of them)
  const land = (c, box, k) => near.lay(c, box.w, box.h, 1.3 * nearOn * (k == null ? 1 : k));

  // ----- the rainbow -----
  const RN = 420, OUT = 1.36;                                            // the ring's picture: RN dots from its middle to its edge, which is OUT times the bow's own radius
  let ring = null, ringKey = '', veil = null, vc = null, vi = null, bowCv = null, bc = null, tick = 0, stood = 0, filmed = false;
  function ringOf(drop, red) {
    const key = Math.round(drop * 5) + '.' + Math.round(red * 6); if (key === ringKey) return ring; ringKey = key;
    drop = Math.round(drop * 5) / 5; red = Math.round(red * 6) / 6;
    const n = 96, band = lerp(0.13, 0.105, drop), one = spectrum(n, lerp(0.22, 0.135, drop), red * 0.85), two = spectrum(n, 0.2, red * 0.85), wide = 1.7, K = 900, lut = new Float32Array((K + 2) * 3);
    // across the ring, from its middle to its edge: the sky inside is a little brighter; the bow (red outside); a gap; the faint second bow, its colours turned round
    const take = (arr, f) => { if (f <= 0 || f >= 1) return null; const p = f * (n - 1), i = p | 0, q = p - i; return [0, 1, 2].map(j => arr[i][j] * (1 - q) + arr[Math.min(n - 1, i + 1)][j] * q); };
    for (let i = 0; i <= K + 1; i++) {
      const r = i / K * OUT, v = [0, 0, 0], a = take(one, ((1 + band * 0.35 - r) / band) / wide), b = take(two, ((r - (1.215 - band * 0.6)) / (band * 1.75)) / wide), inside = 15 * smooth((r - 0.25) / 0.6) * smooth((1 - band * 0.4 - r) / (band * 0.9));
      for (let j = 0; j < 3; j++) lut[i * 3 + j] = v[j] + (a ? a[j] : 0) + (b ? 0.26 * b[j] : 0) + inside;
    }
    if (!ring) ring = sheet(RN * 2, RN);
    const c = ring.getContext('2d'), im = c.createImageData(RN * 2, RN), d = im.data;
    for (let y = 0; y < RN; y++) for (let x = 0; x < RN * 2; x++) {
      const r = Math.hypot(x + 0.5 - RN, RN - y - 0.5) / RN; if (r >= 1) continue;
      const p = r * K, i = p | 0, f = p - i, q = (y * RN * 2 + x) * 4, e = smooth((1 - r) / 0.03), R = lut[i * 3] * (1 - f) + lut[i * 3 + 3] * f, G = lut[i * 3 + 1] * (1 - f) + lut[i * 3 + 4] * f, B = lut[i * 3 + 2] * (1 - f) + lut[i * 3 + 5] * f, m = Math.max(R, G, B, 1);
      d[q] = 255 * R / m; d[q + 1] = 255 * G / m; d[q + 2] = 255 * B / m; d[q + 3] = Math.min(255, m * e + hash(q * 0.37));
    }
    c.putImageData(im, 0, 0);
    return ring;
  }
  // a = how strong (0..1); o = { x, y: its middle, R: its radius } (a film's own), else it stands opposite the sun.
  function bow(c, st, box, t, a, o) {
    const { w, hy } = box, film = !!o;
    const k = film ? a : a * smooth((st.alt - 0.5) / 3) * (1 - smooth((st.alt - 34) / 8)) * (1 - st.night) * (1 - 0.5 * st.w.snow); if (k < 0.01) { tick = 0; return; }
    if (!o) {
      // its middle is as far under the horizon as the sun is above it: a great arch when the sun is low, a flat one when it is higher, none above 42
      // degrees. The picture shows the sun's side of the sky, so it takes the side away from the sun.
      const side = st.sun.x > 0.5 ? -1 : 1, R = hy * 0.92, down = st.sun.up * hy * 0.9, x0 = w * (0.5 + side * 0.3) + side * R * 0.16, foot = w * (st.sun.x + side * 0.27) + side * R;
      o = { x: side < 0 ? Math.min(x0, foot) : Math.max(x0, foot), y: hy + down, R };      // (its near foot keeps well away from the sun)
    }
    // It stands still in the land: where it was when it came out, behind the garden's back wall, and whoever walks on leaves it behind (box.at = how far the wall has passed).
    if (tick === 0 || film !== filmed) { stood = box.at || 0; filmed = film; }
    o.x += stood - (box.at || 0); if (o.x + o.R * OUT < 0 || o.x - o.R * OUT > w) return;
    const red = smooth((9 - st.alt) / 9), drop = clamp(0.35 + 0.65 * Math.max(st.w.rain * 1.4, 0.75 * st.w.open, film ? 0.8 : 0)), rg = ringOf(drop, red), E = o.R * OUT, bw = Math.round(Math.min(760, E)), bh = Math.round(bw / 2);
    if (!bowCv) { bowCv = sheet(bw, bh); bc = bowCv.getContext('2d'); veil = sheet(64, 32); vc = veil.getContext('2d'); vi = vc.createImageData(64, 32); }
    if (tick++ % 8 === 0 || bowCv.width !== bw) {
      if (bowCv.width !== bw || bowCv.height !== bh) { bowCv.width = bw; bowCv.height = bh; }
      // where along the arch rain hangs in the sun: curtains that drift, denser where there is cloud behind; when the rain is nearly gone only pieces are left
      const M = 72, along = new Float32Array(M + 2), gone = clamp(1 - 1.5 * st.w.rain - (film ? 0.5 : 0)), seed = (st.wx.seed || 0) % 97, lean = noise(seed * 3.3 + t * 0.004) - 0.5;
      for (let i = 0; i <= M + 1; i++) {
        const f = i / M, an = Math.PI * (1 - f), px = o.x + Math.cos(an) * o.R, py = o.y - Math.sin(an) * o.R, q = rough(f * 4.2 + seed * 7.1 + t * 0.011);
        const rain = smooth((q - lerp(0.12, 0.3, gone)) / lerp(0.5, 0.42, gone)), cloud = film || py < 0 ? 0.6 : 1 - through(px, py);
        along[i] = clamp((lerp(0.24, 0.06, gone) + lerp(0.76, 0.94, gone) * rain) * (0.62 + 0.38 * cloud) * (1 + 1.1 * lean * (f - 0.5)) * (0.8 + 0.2 * Math.abs(2 * f - 1)));
      }
      const d = vi.data;
      for (let y = 0; y < 32; y++) for (let x = 0; x < 64; x++) { const f = clamp(1 - Math.atan2(31.5 - y + 0.5, x + 0.5 - 32) / Math.PI) * M, i = f | 0, q = (y * 64 + x) * 4; d[q] = d[q + 1] = d[q + 2] = 255; d[q + 3] = 255 * (along[i] * (1 - f + i) + along[i + 1] * (f - i)); }
      vc.putImageData(vi, 0, 0);
      bc.globalCompositeOperation = 'copy'; bc.imageSmoothingQuality = 'high'; bc.drawImage(rg, 0, 0, bw, bh); bc.globalCompositeOperation = 'destination-in'; bc.drawImage(veil, 0, 0, bw, bh);
    }
    // (light added to the sky; and a little of it laid over, so that its colours hold before a white cloud)
    c.imageSmoothingQuality = 'high'; c.globalAlpha = Math.min(1, 0.3 * k); c.drawImage(bowCv, o.x - E, o.y - E, E * 2, E);
    c.globalCompositeOperation = 'screen'; c.globalAlpha = Math.min(1, 0.72 * k); c.drawImage(bowCv, o.x - E, o.y - E, E * 2, E);
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = 'low';      // (put back: left on, every picture drawn after it would cost more)
  }
  return { work, sky, land, bow, nearly: () => nearOn, seen: () => seen, forget() { far.forget(); near.forget(); tick = 0; }, _fans: () => [far, near], _state: () => ({ far: +farOn.toFixed(2), near: +nearOn.toFixed(2), seen: +seen.toFixed(2) }) };
}
