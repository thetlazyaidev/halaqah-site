// Domes and finials of real-looking metal. Each is a turned shape (a radius for every height) of which
// every point's slope is worked out once; then, whenever the light has changed or the clouds have moved,
// each point looks up what it would mirror: the sky above it, the dark line of trees and walls at the
// horizon, the lawn below, the clouds, the sun or the moon as a glint. HANDOFF.md 11.2 (G2).
import { clamp, lerp, smooth, hash } from './sky.js';
import { onForget } from './fresh.js';
import { FAIR, lightKey, unwash } from './env.js';

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };

// col: what the metal does to the light it mirrors; mirror: how much it mirrors (the rest is plain
// colour, as on old copper); body: that plain colour; soft: how wide the glints are; own: how much of the
// colour of what it mirrors gives way to its own (gold under a blue sky stays golden, not green).
export const METALS = {
  gold: { col: [1.1, 0.82, 0.37], mirror: 0.9, body: [214, 150, 48], soft: 1, own: 0.8 },
  copper: { col: [1.04, 0.62, 0.44], mirror: 0.86, body: [176, 92, 58], soft: 1.1, own: 0.78 },
  silver: { col: [0.94, 0.96, 1], mirror: 0.94, body: [176, 184, 194], soft: 0.9, own: 0.25 },
  green: { col: [0.6, 0.86, 0.76], mirror: 0.36, body: [104, 168, 146], soft: 2.2, own: 0.6, old: true },
};

// ---------- the shapes ----------
const DOME = [[0, 0.9], [0.07, 0.962], [0.18, 1], [0.32, 0.992], [0.46, 0.945], [0.6, 0.84], [0.73, 0.678], [0.84, 0.474], [0.92, 0.272], [0.97, 0.12], [1, 0.02]];
function along(P, h) {                                                     // a smooth line through the points
  let i = 0; while (i < P.length - 2 && h > P[i + 1][0]) i++;
  const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], t = clamp((h - b[0]) / (c[0] - b[0])), m1 = (c[1] - a[1]) / Math.max(1e-4, c[0] - a[0]) * (c[0] - b[0]), m2 = (d[1] - b[1]) / Math.max(1e-4, d[0] - b[0]) * (c[0] - b[0]), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m2;
}
// A finial: a small bell, then balls, each smaller than the one below, then a needle. w = its greatest width.
function finial(h, w, H) {
  const R = w / 2, balls = [[0.27, 1], [0.5, 0.74], [0.68, 0.5], [0.8, 0.3]];
  let r = Math.max(0.16 * R * (1 - h), 0.05 * R);
  if (h < 0.13) r = Math.max(r, R * 1.05 * Math.pow(1 - h / 0.13, 1.6));
  for (const [at, k] of balls) { const d = (h - at) * H, b = R * k; if (Math.abs(d) < b) r = Math.max(r, Math.sqrt(b * b - d * d)); }
  return r;
}

// Noise that repeats, for the clouds and for the unevenness of the metal.
const NS = 64, NOISE = (() => {
  const a = new Float32Array(NS * NS), rnd = (x, y, n) => hash(((x % n) + n) % n * 1.7 + ((y % n) + n) % n * 37.3 + n);
  for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) {
    let v = 0, k = 0.5;
    for (const n of [4, 8, 16, 32]) { const fx = x / NS * n, fy = y / NS * n, ix = Math.floor(fx), iy = Math.floor(fy), u = smooth(fx - ix), w = smooth(fy - iy); v += k * lerp(lerp(rnd(ix, iy, n), rnd(ix + 1, iy, n), u), lerp(rnd(ix, iy + 1, n), rnd(ix + 1, iy + 1, n), u), w); k *= 0.5; }
    a[y * NS + x] = v;
  }
  return a;
})();
function noise(x, y) {
  x = (x % 1 + 1) % 1 * NS; y = (y % 1 + 1) % 1 * NS; const ix = x | 0, iy = y | 0, u = x - ix, w = y - iy, jx = (ix + 1) & 63, jy = (iy + 1) & 63;
  return (NOISE[iy * NS + ix] * (1 - u) + NOISE[iy * NS + jx] * u) * (1 - w) + (NOISE[jy * NS + ix] * (1 - u) + NOISE[jy * NS + jx] * u) * w;
}

// Works a shape out. o = { w, h (its size), res (pixels for one unit), ribs (0 = smooth), kind: 'dome' | 'finial' }
export function turned(o) {
  const pad = 2, w = o.w, h = o.h, res = o.res, q = o.kind === 'finial' ? res : Math.min(res, 1.35), N = 96;
  const rad = o.kind === 'finial' ? v => finial(v, w, h) : v => along(DOME, v) * w / 2;
  const tab = new Float32Array(N + 2); for (let i = 0; i <= N; i++) tab[i] = rad(i / N); tab[N + 1] = tab[N];
  const mw = Math.ceil((w + pad * 2) * q), mh = Math.ceil((h + pad * 2) * q), n = mw * mh;
  const s = { w, h, pad, res, q, mw, mh, N3: new Float32Array(n * 3), dark: new Float32Array(n), up: new Float32Array(n), low: sheet(mw, mh), cv: sheet((w + pad * 2) * res, (h + pad * 2) * res), ribs: o.ribs || 0, kind: o.kind, key: '', at: -9 };
  s.lc = s.low.getContext('2d'); s.img = s.lc.createImageData(mw, mh); s.c = s.cv.getContext('2d');
  const R = v => { const f = clamp(v) * N, i = f | 0; return tab[i] + (tab[i + 1] - tab[i]) * (f - i); };
  s.radius = R;
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
    const k = j * mw + i, v = clamp((h + pad - (j + 0.5) / q) / h), x = (i + 0.5) / q - pad - w / 2, r = Math.max(0.12, R(v)), u = clamp(x / r, -0.985, 0.985);
    const slope = (R(Math.min(1, v + 0.012)) - R(Math.max(0, v - 0.012))) / (0.024 * h);
    let th = Math.asin(u), ny = -slope, dark = 1;
    if (s.ribs) {                                                          // each rib swells outwards; a dark line lies between two of them
      const f = th * s.ribs / (Math.PI * 2) + 0.5, fr = f - Math.floor(f), a = fr * 2 - 1, flat = clamp(1 - v * 1.02);
      th += a * 0.55 * Math.min(1, flat * 3); dark = 1 - 0.62 * Math.pow(Math.abs(a), 7) * Math.min(1, flat * 4);
      const plate = Math.floor(f) * 7.3 + Math.floor(v * 11) * 3.1;      // the plates it is made of do not lie quite alike
      ny += (hash(plate) - 0.5) * 0.07; th += (hash(plate + 9) - 0.5) * 0.05;
      const seam = Math.abs(v * 11 - Math.round(v * 11)); if (v < 0.86) dark *= 1 - 0.1 * clamp(1 - seam * 9);
    }
    ny += (noise(x * 0.021, v * 0.9) - 0.48) * 0.16;
    const nx = Math.sin(th), nz = Math.cos(th), l = 1 / Math.hypot(nx, ny, nz);
    s.N3[k * 3] = nx * l; s.N3[k * 3 + 1] = ny * l; s.N3[k * 3 + 2] = nz * l; s.up[k] = v;
    s.dark[k] = dark * (o.kind === 'finial' ? 1 : (1 - 0.42 * Math.exp(-v * 13)) * (1 - 0.25 * Math.pow(Math.abs(u), 10)));
  }
  return s;
}

// What fog or dust lays over the palace itself (the air before it is weather.js's): [colour, strength].
export const hazeOf = e => { const d = 1 - e.night, l = e.skyLow; return [e.dust > e.fog ? [214 * d + 30, 182 * d + 28, 138 * d + 30] : [l[0] * 0.5 + 110 * d + 12, l[1] * 0.5 + 112 * d + 14, l[2] * 0.5 + 116 * d + 22], 0.26 * Math.max(e.dust, e.fog)]; };

// Paints the shape as it looks in this moment. raw: the colours are laid out so that the wash of the hour,
// which comes later, turns them into the right ones (for things that are drawn with the rest of the land).
// points: only so many of its points now, the next ones at the next call (the picture is renewed when all are there; until then: false).
export function shine(s, id, env, raw, points) {
  const job = points ? s.job || (s.job = { k: 0, id, env }) : null; if (job) { id = job.id; env = job.env; } else s.job = null;
  const m = METALS[id] || METALS.gold, e = env || FAIR, d = s.img.data, n = s.mw * s.mh, N3 = s.N3, t = e.t || 0;
  const low = e.skyLow, mid = e.skyMid, top = e.skyTop, gr = e.ground, night = e.night, gain = 1.2 + 0.3 * e.warm - 0.26 * e.rain - 0.2 * e.rest, mir = m.mirror * (1 - 0.45 * e.dust) * (1 - 0.3 * e.fog) * (1 - 0.25 * e.rest);
  const day = 1 - night, lamps = e.lamps || 0;
  // the sun stands before us in the picture; its glint is where a round thing would show it to somebody in front
  const al = Math.max(2, e.sunAlt) * Math.PI / 180, sun = e.sun * (1 - 0.85 * e.rain) * (1 - 0.6 * e.fog);
  let sx = e.sunX * 1.15, sy = 0.22 + 1.1 * Math.sin(al), sz = 0.72, l = 1 / Math.hypot(sx, sy, sz); sx *= l; sy *= l; sz *= l;
  const ma = Math.max(5, e.moonAlt) * Math.PI / 180; let mx = e.moonX * 1.1, my = 0.25 + 1.1 * Math.sin(ma), mz = 0.7; l = 1 / Math.hypot(mx, my, mz); mx *= l; my *= l; mz *= l;
  const moon = e.moonLit * 0.9, sc = e.sunCol, tight = 150 / m.soft, wide = 16 / m.soft;
  const tree = [lerp(38, 8, night) + e.warm * 22, lerp(54, 12, night) + e.warm * 4, lerp(40, 24, night)], stone = [lerp(232, 30, night), lerp(208, 32, night), lerp(168, 52, night)];
  const cl = e.cloud * (1 - 0.6 * night), clc = [lerp(250, low[0], 0.35 + 0.4 * e.warm), lerp(250, low[1], 0.35 + 0.4 * e.warm), lerp(252, low[2], 0.35 + 0.4 * e.warm)], grey = e.cast * 0.6;
  const body = [0, 1, 2].map(i => m.body[i] / 255 * (day * (150 + 90 * e.sun * (i === 2 ? 0.86 : 1)) + night * [26, 34, 62][i] + 0.25 * low[i] * e.warm));
  const [hazeC, haze] = hazeOf(e), flash = e.flash * 190;
  const own = m.own * (1 - 0.3 * e.warm);                              // (but the colours of a sunset do show in it)
  const lift = m.old ? 0 : 0.42 * day * (0.3 + 0.7 * sun) * (1 - e.rain);   // in full daylight a polished dome shines brighter than a deep blue sky
  const washA = raw ? Math.min(0.9, e.washA) : 0, wk = 1 / (1 - washA), drift = t * 0.004 * (0.4 + e.wind), coverAt = 1.02 - 0.98 * e.cover;
  const k0 = job ? job.k : 0, k1 = job ? Math.min(n, k0 + points) : n;
  for (let k = k0, p = k0 * 4, i3 = k0 * 3; k < k1; k++, p += 4, i3 += 3) {
    const nx = N3[i3], ny = N3[i3 + 1], nz = N3[i3 + 2], rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1, v = s.up[k];
    let r, g, b;
    if (ry >= 0) {
      const f = Math.sqrt(ry), a = f < 0.5 ? f * 2 : 1, c = f < 0.5 ? 0 : f * 2 - 1;
      r = low[0] + (mid[0] - low[0]) * a; g = low[1] + (mid[1] - low[1]) * a; b = low[2] + (mid[2] - low[2]) * a;
      if (c > 0) { r += (top[0] - r) * c; g += (top[1] - g) * c; b += (top[2] - b) * c; }
      if (cl > 0.02 && ry > 0.06) {
        const q = clamp((noise(rx * 0.34 / (0.35 + ry) + drift, rz * 0.3 / (0.35 + ry) + drift * 0.3) - 0.62 + 0.3 * cl) * 5) * Math.min(1, (ry - 0.06) * 6) * Math.min(1, cl * 1.6);
        r += (clc[0] - r) * q; g += (clc[1] - g) * q; b += (clc[2] - b) * q;
      }
      if (grey > 0) { const y = (r + g + b) / 3 * 0.86; r += (y - r) * grey; g += (y - g) * grey; b += (y - b) * grey; }
    } else {                                                             // below: the lawn, and nearer by the pale stone of the roofs
      const a = Math.min(1, -ry * 1.7), c = Math.min(1, v * 4 + 0.3);
      r = gr[0] + (stone[0] * 0.8 - gr[0]) * a * c; g = gr[1] + (stone[1] * 0.78 - gr[1]) * a * c; b = gr[2] + (stone[2] * 0.74 - gr[2]) * a * c;
    }
    const line = ry - 0.02 - 0.05 * noise(rx * 0.8 + 0.3, 0.2), q = line > 0 ? Math.max(0, 1 - line * 9) : Math.max(0, 1 + line * 7);   // the dark line of trees and walls
    if (q > 0) { const a = q * 0.86; r += (tree[0] - r) * a; g += (tree[1] - g) * a; b += (tree[2] - b) * a; }
    { let y = r * 0.36 + g * 0.5 + b * 0.14; y += (206 - y) * lift * (ry > 0 ? 1 : 0.4); r += (y * 1.1 - r) * own; g += (y * 1.04 - g) * own; b += (y - b) * own; }
    const edge = Math.pow(1 - nz, 4) * 0.55;
    let R = r * gain * (m.col[0] + (1 - m.col[0]) * edge), G = g * gain * (m.col[1] + (1 - m.col[1]) * edge), B = b * gain * (m.col[2] + (1 - m.col[2]) * edge), M = mir;
    const lit = 0.62 + 0.38 * ny + (nx * sx + nz * sz) * 0.3 * sun;
    let o0 = body[0], o1 = body[1], o2 = body[2];
    if (m.old) { const w = noise(nx * 0.31 + v * 0.1, v * 0.24); if (w > 0.46) { const a = Math.min(1, (w - 0.46) * 5) * 0.62; o0 += (o0 * 0.98 - 4 - o0) * a; o1 *= 1 - 0.3 * a; o2 *= 1 - 0.34 * a; } }
    if (e.wet > 0.02) { const a = e.wet * 0.3, w = noise(Math.asin(nx) * 1.1, v * 0.16 + t * 0.06); o0 *= 1 - a; o1 *= 1 - a; o2 *= 1 - a; const st = 1 - e.wet * 0.5 * clamp((w - 0.45) * 5); R *= st; G *= st; B *= st; }
    R = R * M + o0 * lit * (1 - M); G = G * M + o1 * lit * (1 - M); B = B * M + o2 * lit * (1 - M);
    if (sun > 0.01) {
      const c = rx * sx + ry * sy + rz * sz;
      if (c > 0) { const a = sun * (Math.pow(c, tight) * 2.6 + Math.pow(c, wide) * 0.4) * (m.old ? 0.35 : 1), h = sun * Math.pow(c, 3) * 0.12; R += (a + h) * sc[0] * (0.45 + 0.55 * m.col[0]); G += (a + h) * sc[1] * (0.5 + 0.5 * m.col[1]); B += (a + h * 0.6) * sc[2] * (0.5 + 0.5 * m.col[2]) * 0.9; }
    }
    if (moon > 0.01) { const c = rx * mx + ry * my + rz * mz; if (c > 0) { const a = moon * (Math.pow(c, tight * 0.6) * 1.4 + Math.pow(c, 7) * 0.2); R += a * 170 * m.col[0]; G += a * 186 * m.col[1]; B += a * 216 * (0.4 + 0.6 * m.col[2]); } }
    if (lamps > 0.01) { const a = lamps * Math.max(0, 0.6 - ny * 0.7) * Math.max(0, 1 - v * 0.9) * (0.55 + 0.6 * nz) * 1.1 + lamps * 0.07; R += a * 255 * m.col[0] * 0.86; G += a * 168 * m.col[1]; B += a * 78 * m.col[2]; }
    if (flash > 1) { const a = flash * (0.35 + 0.65 * Math.max(0, ny)) * (0.5 + 0.5 * nz); R += a * 0.9; G += a * 0.94; B += a; }
    const dk = s.dark[k]; R *= dk; G *= dk; B *= dk;
    if (e.cover > 0.01) {                                                // snow lies where it can: on what looks up
      const a = clamp((ny + (noise(nx * 0.7 + 0.4, v * 0.8) - 0.5) * 0.7 + v * 0.25 - coverAt) * 5);
      if (a > 0) { const y = (day * (178 + 66 * Math.max(0, 0.4 + 0.6 * (nx * sx + ny * sy + nz * sz))) + night * 70) * (0.9 + 0.1 * dk); R += (y * 0.98 + e.warm * 18 - R) * a; G += (y - 2 - G) * a; B += (y + 8 + night * 22 - B) * a; }
    }
    if (haze > 0.01) { R += (hazeC[0] - R) * haze; G += (hazeC[1] - G) * haze; B += (hazeC[2] - B) * haze; }
    if (washA) { R = (R - e.wash[0] * washA) * wk; G = (G - e.wash[1] * washA) * wk; B = (B - e.wash[2] * washA) * wk; }
    d[p] = R; d[p + 1] = G; d[p + 2] = B; d[p + 3] = 255;                  // (the picture's own store keeps them within 0..255)
  }
  if (job) { job.k = k1; if (k1 < n) return false; s.job = null; }
  s.lc.putImageData(s.img, 0, 0);
  const c = s.c, W = s.w + s.pad * 2, H = s.h + s.pad * 2;
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, s.cv.width, s.cv.height);
  c.imageSmoothingEnabled = true; c.drawImage(s.low, 0, 0, s.mw, s.mh, 0, 0, s.mw / s.q * s.res, s.mh / s.q * s.res);
  c.setTransform(s.res, 0, 0, s.res, (s.w / 2 + s.pad) * s.res, (s.h + s.pad) * s.res);
  if (s.ribs) {                                                          // the lines between the ribs, sharp
    c.strokeStyle = 'rgba(40,22,10,.34)'; c.lineWidth = Math.max(0.35, s.w / 190);
    for (let i = 0; i < s.ribs; i++) { const a = ((i + 0.5) / s.ribs - 0.5) * Math.PI * 2; if (Math.abs(a) > Math.PI / 2 - 0.04) continue; c.beginPath(); for (let j = 0; j <= 22; j++) { const v = j / 22, x = Math.sin(a) * s.radius(v), y = -v * s.h; if (j) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
  }
  c.globalCompositeOperation = 'destination-in'; c.fillStyle = '#000'; outline(c, s); c.fill(); c.globalCompositeOperation = 'source-over';
  return s.cv;
}
function outline(c, s) {
  const n = s.kind === 'finial' ? 90 : 48; c.beginPath(); c.moveTo(-s.radius(0), 0.3);
  for (let j = 0; j <= n; j++) c.lineTo(-s.radius(j / n), -j / n * s.h); for (let j = n; j >= 0; j--) c.lineTo(s.radius(j / n), -j / n * s.h); c.closePath();
}
// Puts it down with the middle of its foot at (x, y).
export const put = (c, s, x, y) => c.drawImage(s.cv, x - s.w / 2 - s.pad, y - s.h - s.pad, s.cv.width / s.res, s.cv.height / s.res);

// ---------- for everything else that has a dome or a finial (builds.js, build.js, scene.js) ----------
// Kept by size, metal and number of ribs; painted again when the light has changed, or every second for its clouds.
const kept = new Map(); onForget(() => kept.clear());
export function metal(c, kind, x, y, w, h, o) {
  const e = o.env || FAIR, id = (o.look && o.look.dome) || 'gold', m = c.getTransform ? c.getTransform() : { a: 2, b: 0 }, px = Math.hypot(m.a, m.b), res = px < 0.9 ? 0.9 : px < 1.6 ? 1.6 : px < 2.6 ? 2.6 : 4;
  const key = [kind, w, h, o.ribs || 0, res, id].join('|'); let s = kept.get(key);
  if (!s) { if (kept.size > 70) kept.clear(); s = turned({ w, h, res, ribs: kind === 'dome' ? (o.ribs == null ? 16 : o.ribs) : 0, kind }); kept.set(key, s); }
  const k = lightKey(e) + (o.raw === false ? 'n' : ''); if (k !== s.key || Math.abs(e.t - s.at) > 1.1) { s.key = k; s.at = e.t; shine(s, id, e, o.raw !== false); }
  put(c, s, x, y);
}
export const metalColour = (look, e, k) => { const m = METALS[look && look.dome] || METALS.gold, c = m.body.map(v => Math.min(255, v * (k || 1))); return e ? unwash(c, e) : c; };
