// The clouds of the garden's sky (sky.js asks for them and says how the light falls).
//
// A day's clouds are made ONCE, from that day's number: smooth noise is worked into "masks"
// (where there is cloud, and how much light reaches each part of it from the upper left, the
// upper right and from below). The masks are kept as pictures. Whenever the light has changed
// enough to see, a layer is coloured again from its masks (a handful of fills, no noise), and
// in between the coloured picture is only slid along. Nothing is ever worked out during a
// frame: the masks are built a little at a time between frames, and each layer fades in when
// it is ready. Four layers: high wisps, heaped cumulus, a far rippled deck that reaches down
// to the horizon, and a grey sheet for rain. This file knows nothing about the garden and
// imports nothing.

const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${+clamp(a).toFixed(3)})`;
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// The same row of numbers on every device for the same seed (whole-number sums only).
export function rng(seed) {
  let a = (Math.round(seed) | 0) ^ 0x9e3779b9;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- smooth noise ----------
// A grid of chance numbers, nx cells across (the left edge meets the right, so a picture made
// from it can be laid end to end) and as many rows as `FY` (which grid row each picture row
// falls on) needs.
function grid(W, nx, FY, rnd) {
  let rows = 2; for (let y = 0; y < FY.length; y++) if (FY[y] + 2 > rows) rows = Math.ceil(FY[y] + 2);
  const lat = new Float32Array(nx * rows); for (let i = 0; i < lat.length; i++) lat[i] = rnd();
  const X0 = new Int32Array(W), X1 = new Int32Array(W), SX = new Float32Array(W);
  for (let x = 0; x < W; x++) { const fx = x / W * nx, x0 = Math.floor(fx), t = fx - x0; X0[x] = x0 % nx; X1[x] = (x0 + 1) % nx; SX[x] = t * t * (3 - 2 * t); }
  return { lat, X0, X1, SX, nx };
}
// Adds rows y0..y1 of one such layer to the field f. kind 0 plain, 1 billows (rounded heaps), 2 ridges (threads).
function addRows(f, W, q, FY, AMP, kind, y0, y1) {
  const { lat, X0, X1, SX, nx } = q;
  for (let y = y0; y < y1; y++) {
    const amp = AMP[y]; if (amp <= 0) continue;
    const fy = FY[y], yi = Math.floor(fy), ty = fy - yi, sy = ty * ty * (3 - 2 * ty), r0 = yi * nx, r1 = r0 + nx, o = y * W;
    for (let x = 0; x < W; x++) {
      const a = lat[r0 + X0[x]], sx = SX[x], top = a + (lat[r0 + X1[x]] - a) * sx, c = lat[r1 + X0[x]], v = top + (c + (lat[r1 + X1[x]] - c) * sx - top) * sy;
      f[o + x] += amp * (kind === 1 ? Math.abs(2 * v - 1) : kind === 2 ? 1 - Math.abs(2 * v - 1) : v);
    }
  }
}
// Several layers on top of each other, each finer and fainter: octs = [[cells across, cells down, strength, kind], ...].
// Stops for breath every few rows.
function* fbm(f, W, H, octs, rnd) {
  for (const [nx, ny, amp, kind] of octs) {
    const FY = new Float32Array(H), AMP = new Float32Array(H); for (let y = 0; y < H; y++) { FY[y] = y / H * ny; AMP[y] = amp; }
    const q = grid(W, Math.max(1, Math.round(nx)), FY, rnd), step = Math.max(8, Math.round(70000 / W));
    for (let y = 0; y < H; y += step) { addRows(f, W, q, FY, AMP, kind, y, Math.min(H, y + step)); yield; }
  }
}
const total = octs => octs.reduce((s, o) => s + o[2], 0);
// Noise for a sheet of cloud seen from below at a slant: its lumps are B wide at the top of the picture
// and get smaller, and flatter, toward the horizon at the bottom. flat = how flat they are at the top;
// kinds = the kind of noise for each size, the largest first. Gives back what the strengths add up to in each row.
function* slanted(f, W, H, B, flat, kinds, rnd) {
  const Z0 = H + 16, norm = new Float32Array(H);
  for (let o = 0; o < kinds.length; o++) {
    const p = Math.pow(2, o), FY = new Float32Array(H), AMP = new Float32Array(H);
    for (let y = 0; y < H; y++) {
      const z = Z0 / (Z0 - y), u = o - Math.log2(z);                     // z: how far away this row is (1 at the top)
      FY[y] = Z0 * Math.log(z) / (flat * B) * p;
      AMP[y] = (u < 0 ? Math.max(0, 1 + u) : Math.pow(0.6, u)) * sstep(0.7, 1.7, flat * B / (p * z)); norm[y] += AMP[y];
    }
    const q = grid(W, Math.max(1, Math.round(W * p / B)), FY, rnd), step = Math.max(8, Math.round(70000 / W));
    for (let y = 0; y < H; y += step) { addRows(f, W, q, FY, AMP, kinds[o], y, Math.min(H, y + step)); yield; }
  }
  for (let y = 0; y < H; y++) norm[y] = Math.max(0.25, norm[y]);
  return norm;
}

// How brightly each part of a cloud is lit from one side. Two things decide it: how much cloud the
// light has had to come through (step from every point toward the light and add up what stands in
// the way), and whether the cloud's own heaps lean toward the light there or away from it (R = how
// far each part of the cloud stands out toward us). D = how thick the cloud is, 0..1. A cloud's
// thin edge always shines: the light comes through it. o = { dim: how fast the light is used up,
// pw, a, b, amb: how the two are weighed, rim: how brightly the thin edge shines }.
function* lightOf(D, R, W, H, dx, dy, stepOf, o) {
  const out = new Uint8ClampedArray(W * H), K = [1, 2, 3, 4.2, 5.6, 7.4, 10, 13.5], SEG = [1, 1, 1, 1.2, 1.4, 1.8, 2.6, 3.5];
  const chunk = Math.max(6, Math.round(22000 / W)), { dim, pw, a, b, amb, rim } = o;
  for (let y = 0; y < H; y++) {
    const st = stepOf(y), o = y * W, rd = Math.max(1.5, st * 0.5), ry = Math.round(y + dy * rd), rx = Math.round(dx * rd), ro = clamp(ry, 0, H - 1) * W;
    for (let x = 0; x < W; x++) {
      if (D[o + x] < 0.004) continue;
      let sh = 0;
      for (let k = 0; k < 8; k++) {
        const yy = Math.round(y + dy * st * K[k]); if (yy < 0 || yy >= H) break;
        let xx = Math.round(x + dx * st * K[k]) % W; if (xx < 0) xx += W;
        sh += D[yy * W + xx] * SEG[k];
      }
      let x2 = (x + rx) % W; if (x2 < 0) x2 += W;
      const lean = clamp(0.5 + 0.4 * (R[o + x] - R[ro + x2]) / rd), thin = D[o + x] < 0.75 ? rim * sstep(0.75, 0.12, D[o + x]) : 0;
      out[o + x] = 255 * Math.max(thin, Math.exp(-sh * dim * pw) * (a + b * lean) + amb);
    }
    if (y % chunk === chunk - 1) yield;
  }
  return out;
}
// A mask as a picture: white, as see-through as the numbers say (a = 0..255, or 0..1 times `scale`).
function maskOf(W, H, A, scale) {
  const cv = sheet(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), d = im.data;
  for (let i = 0, n = W * H; i < n; i++) { const j = i * 4; d[j] = d[j + 1] = d[j + 2] = 255; d[j + 3] = scale ? A[i] * scale : A[i]; }
  c.putImageData(im, 0, 0);
  return cv;
}

// The same cloud kept very small, as plain numbers 0..255: how much is in the way of the sun at each place (light.js asks for it).
const LOW = 8;
function lowOf(W, H, A, scale) {
  const w = W / LOW, h = H / LOW, d = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let j = 1; j < LOW; j += 2) for (let i = 1; i < LOW; i += 2) s += A[(y * LOW + j) * W + x * LOW + i]; d[y * w + x] = Math.min(255, s / 16 * scale); }
  return { w, h, d };
}
// A heaped cloud is full of places where it is thin and of holes at its ragged edges. They are worked into those small numbers, so they drift with the cloud,
// and each lets a beam out (light.js) that turns round the sun as the cloud goes by.
function* torn(q, rnd) {
  const F = new Float32Array(q.w * q.h); yield* fbm(F, q.w, q.h, [[q.w / 7, q.h / 6, 1, 0], [q.w / 3.4, q.h / 3, 0.7, 0]], rnd);
  for (let i = 0; i < F.length; i++) { const v = sstep(0.3, 0.66, F[i] / 1.7), d = q.d[i] / 255; q.d[i] = 255 * d * (0.12 + 0.88 * v + (1 - v) * 0.5 * d * d); }
  return q;
}
// The thin outer edge of a cloud, where the light of a sun behind it comes through: the cloud, less what is thick round about (its numbers, smoothed).
function* edgeOf(W, H, D, r) {
  const n = W * H, B = new Float32Array(n), C = new Float32Array(n), out = new Uint8ClampedArray(n), k = 1 / (2 * r + 1);
  for (let y = 0; y < H; y++) { const o = y * W; let s = 0; for (let x = -r; x <= r; x++) s += D[o + ((x + W) % W)]; for (let x = 0; x < W; x++) { B[o + x] = s * k; s += D[o + ((x + r + 1) % W)] - D[o + ((x - r + W) % W)]; } if (y % 32 === 31) yield; }
  for (let x = 0; x < W; x++) { let s = 0; for (let y = -r; y <= r; y++) s += y < 0 || y >= H ? 0 : B[y * W + x]; for (let y = 0; y < H; y++) { C[y * W + x] = s * k; s += (y + r + 1 < H ? B[(y + r + 1) * W + x] : 0) - (y - r >= 0 ? B[(y - r) * W + x] : 0); } if (x % 128 === 127) yield; }
  for (let i = 0; i < n; i++) { const t = 1 - C[i]; out[i] = 255 * D[i] * Math.min(1, 3 * t * t + 0.4 * t); }
  return maskOf(W, H, out);
}

// ---------- the four kinds ----------
// Heaped cumulus: each cloud is a row of round heaps on a flat base, with smaller heaps on their
// upper sides and smaller ones again on those, the way such a cloud really boils up; noise then
// pushes its edge about and tears it where it is thin. Near clouds (high in the picture) are
// large, far ones (low, toward the horizon) small. amount 0..1 = how much of the sky they take.
function* cumulus(L, seed, amount) {
  const W = L.W, H = L.H, n = W * H, rnd = rng(seed * 7919 + 11);
  const S = new Float32Array(n).fill(-80), R = new Float32Array(n), SW = new Float32Array(n), BASE = new Int16Array(n);
  const sizeAt = y => lerp(1, 0.34, sstep(150, 246, y));
  // (pad: as far as the noise below can push the outline; less, and the cloud is cut off square)
  // one round heap: the cloud's outline grows by it (S), and it stands out toward us like half a ball (R)
  const heap = (px, py, r, base, size) => {
    const pad = 34 * size + 4, ya = Math.max(0, Math.floor(py - r - pad)), yb = Math.min(H - 1, base + 10), xa = Math.floor(px - r - pad), xb = Math.ceil(px + r + pad), r2 = r * r;
    for (let y = ya; y <= yb; y++) {
      const dy = y - py, under = (base - y) * 1.4 + 3 * size, o = y * W;
      for (let x = xa; x <= xb; x++) {
        const dx = x - px, d2 = dx * dx + dy * dy, i = o + (((x % W) + W) % W), s = Math.min(r - Math.sqrt(d2), under);
        if (s > S[i]) { S[i] = s; BASE[i] = base; }
        if (d2 < r2) { const h = Math.sqrt(r2 - d2); if (h > R[i]) R[i] = h; }
      }
    }
  };
  // a soft swelling on the front of a heap
  const swell = (px, py, r, a) => {
    const ya = Math.max(0, Math.floor(py - r)), yb = Math.min(H - 1, Math.ceil(py + r)), xa = Math.floor(px - r), xb = Math.ceil(px + r), r2 = r * r;
    for (let y = ya; y <= yb; y++) { const dy = y - py, o = y * W; for (let x = xa; x <= xb; x++) { const dx = x - px, q = 1 - (dx * dx + dy * dy) / r2; if (q > 0) SW[o + (((x % W) + W) % W)] += a * q * q; } }
  };
  const shelves = [[lerp(1.1, 6.5, amount), 118, 168, 1], [lerp(1.6, 10, amount), 184, 214, 0.6], [lerp(3, 17, amount), 227, 247, 0.36]];
  for (const [count, ya, yb, size] of shelves) {
    const m = Math.max(1, Math.round(count * (0.8 + 0.4 * rnd())));
    for (let i = 0; i < m; i++) {
      const cx = (i + 0.15 + 0.7 * rnd()) / m * W, base = Math.round(lerp(ya, yb, rnd())), w = size * lerp(110, 290, rnd() * rnd() + 0.25 * rnd()) * (0.62 + 0.85 * amount);
      const np = Math.max(3, Math.round(w / (size * 36))), tall = 0.8 + 0.5 * rnd();
      for (let j = 0; j < np; j++) {
        const f = j / (np - 1), bell = Math.sin(Math.PI * (0.1 + 0.8 * f)), r = size * (13 + 27 * bell) * (0.75 + 0.5 * rnd()), px = cx + (f - 0.5) * w, py = base - r * 0.45 - bell * size * 16 * tall * rnd();
        heap(px, py, r, base, size);
        for (let k = 0, kids = 3 + ((rnd() * 3) | 0); k < kids; k++) {
          const a = -Math.PI * (0.1 + 0.8 * (k + rnd()) / kids), rc = r * (0.36 + 0.26 * rnd()), d = r * (0.7 + 0.32 * rnd()), kx = px + Math.cos(a) * d, ky = py + Math.sin(a) * d * (0.85 + 0.3 * bell * tall);
          heap(kx, ky, rc, base, size);
          for (let q = 1 + ((rnd() * 3) | 0); q > 0; q--) { const a2 = a + (rnd() - 0.5) * 2.4, rg = rc * (0.34 + 0.28 * rnd()), d2 = rc * (0.72 + 0.34 * rnd()); heap(kx + Math.cos(a2) * d2, ky + Math.sin(a2) * d2, rg, base, size); }
        }
        for (let q = 2 + ((rnd() * 3) | 0); q > 0; q--) { const a = rnd() * 6.283, d = r * 0.62 * Math.sqrt(rnd()), rb = r * (0.3 + 0.3 * rnd()); swell(px + Math.cos(a) * d, py + Math.sin(a) * d * 0.8, rb, rb * (0.35 + 0.3 * rnd())); }
      }
      for (let j = (rnd() * 2.4) | 0; j > 0; j--) {                      // a tower or two that rise above the rest
        const f = 0.25 + 0.5 * rnd(), r = size * (17 + 18 * rnd()), px = cx + (f - 0.5) * w, py = base - size * (34 + 40 * tall * rnd());
        heap(px, py, r, base, size);
        for (let k = 0; k < 4; k++) { const a = -Math.PI * (0.1 + 0.8 * (k + rnd()) / 4), rc = r * (0.4 + 0.25 * rnd()); heap(px + Math.cos(a) * r * 0.8, py + Math.sin(a) * r * 0.8, rc, base, size); }
      }
      yield;
    }
  }
  // noise: large billows for the near clouds, small ones for the far, fine threads for the torn edges
  const BIG = [[W / 128, H / 128, 0.5, 0], [W / 64, H / 64, 1, 1], [W / 32, H / 32, 0.55, 1], [W / 16, H / 16, 0.3, 1], [W / 8, H / 8, 0.16, 1], [W / 4, H / 4, 0.08, 0]];
  const SMALL = [[W / 46, H / 46, 0.5, 0], [W / 23, H / 23, 1, 1], [W / 11.5, H / 11.5, 0.55, 1], [W / 5.8, H / 5.8, 0.3, 1], [W / 2.9, H / 2.9, 0.15, 0]];
  const FINE = [[W / 26, H / 22, 1, 0], [W / 12, H / 10, 0.6, 0], [W / 5.5, H / 4.6, 0.35, 0]], SOFT = [[W / 220, H / 110, 1, 0], [W / 96, H / 60, 0.5, 0]];
  const N1 = new Float32Array(n), N2 = new Float32Array(n), N3 = new Float32Array(n), N4 = new Float32Array(n);
  yield* fbm(N1, W, H, BIG, rnd); yield* fbm(N2, W, H, SMALL, rnd); yield* fbm(N3, W, H, FINE, rnd); yield* fbm(N4, W, H, SOFT, rnd);
  const t1 = total(BIG), t2 = total(SMALL), t3 = total(FINE), t4 = total(SOFT), D = N1;         // D is written over N1 row by row
  for (let y = 0; y < H; y++) {
    const sz = sizeAt(y), far = sstep(150, 240, y), o = y * W, edge = sstep(0, 10, y), roof = 78 * (1 - sstep(0, 72, y)) * (1 - sstep(0, 72, y));
    for (let x = 0; x < W; x++) {
      const i = o + x;
      if (S[i] < -60) { D[i] = 0; R[i] = 0; continue; }
      const nz = lerp(N1[i] / t1, N2[i] / t2, far), soft = N4[i] / t4, fine = N3[i] / t3;
      let s = S[i] + (nz - 0.37) * 58 * sz - roof;                                              // (roof: a cloud that would grow out of the picture's top is rounded off below it)
      s = Math.min(s, (BASE[i] - y) * 1.15 + (3 + 7 * fine) * sz);                               // the base stays nearly flat
      const e = (1.3 + 7 * sstep(0.5, 0.82, soft) + 3.5 * sstep(14 * sz, 0, BASE[i] - y)) * sz;  // crisp heaps, a softer base, and soft places here and there
      let d = sstep(-e, e * 1.3, s);
      d *= 1 - 0.9 * sstep(0.5, 0.82, fine) * (1 - sstep(0.3, 0.85, d));                         // torn where it is thin
      D[i] = d * edge; R[i] += SW[i] + nz * 44 * sz;
    }
    if (y % 16 === 15) yield;
  }
  const stepOf = y => 5 * sizeAt(y) + 1;
  const DAY = { dim: 0.11, pw: 0.85, a: 0.26, b: 0.86, amb: 0.08, rim: 0.85 }, LOW = { dim: 0.3, pw: 1.5, a: 0.1, b: 1.05, amb: 0, rim: 0.8 };
  const ul = yield* lightOf(D, R, W, H, -0.62, -0.78, stepOf, DAY), ur = yield* lightOf(D, R, W, H, 0.62, -0.78, stepOf, DAY), dn = yield* lightOf(D, R, W, H, 0, 1, stepOf, LOW);
  yield;
  const rim = yield* edgeOf(W, H, D, 6);
  yield;
  for (let y = 0; y < H; y++) { const o = y * W, sz = 46 * sizeAt(y); for (let x = 0; x < W; x++) if (D[o + x] > 0) N2[o + x] = D[o + x] * (0.22 + 0.78 * sstep(0.35, 1.25, R[o + x] / sz)); else N2[o + x] = 0; }      // how thick it is there: little heaps and torn places let more of the sun through
  yield;
  const low = yield* torn(lowOf(W, H, N2, 255), rnd);
  return { a: maskOf(W, H, D, 255), ul: maskOf(W, H, ul), ur: maskOf(W, H, ur), dn: maskOf(W, H, dn), rim, low };
}

// High wisps: veils of fine combed threads that curve a little, in loose patches.
function* wisps(L, seed, amount) {
  const W = L.W, H = L.H, PAD = 60, HI = H + 2 * PAD, n = W * HI, rnd = rng(seed * 6007 + 23);
  const F = new Float32Array(n), P = new Float32Array(n), C = new Float32Array(n);
  const THREAD = [[W / 230, HI / 15, 0.55, 2], [W / 128, HI / 8.5, 1, 2], [W / 70, HI / 5, 0.8, 2], [W / 38, HI / 3.1, 0.5, 2], [W / 21, HI / 2, 0.25, 0]];
  const PATCH = [[W / 260, HI / 80, 1, 0], [W / 120, HI / 44, 0.6, 0], [W / 60, HI / 26, 0.3, 0]], COMB = [[W / 120, HI / 2.4, 1, 0], [W / 52, HI / 1.5, 0.6, 0]];
  yield* fbm(F, W, HI, THREAD, rnd); yield* fbm(P, W, HI, PATCH, rnd); yield* fbm(C, W, HI, COMB, rnd);
  const tf = total(THREAD), tp = total(PATCH), tc = total(COMB), OFF = new Float32Array(W), p1 = rnd() * 6.3, p2 = rnd() * 6.3, p3 = rnd() * 6.3, p4 = rnd() * 6.3;
  for (let x = 0; x < W; x++) { const a = x / W * Math.PI * 2; OFF[x] = PAD + 30 * Math.sin(a + p1) + 12 * Math.sin(a * 2 + p2) + 7 * Math.sin(a * 3 + p3) + 5 * Math.sin(a * 6 + p4); }
  const D = new Float32Array(W * H), core = new Uint8ClampedArray(W * H), cut = lerp(0.66, 0.3, amount);
  for (let y = 0; y < H; y++) {
    const o = y * W, band = sstep(0, 22, y) * sstep(H - 1, H - 36, y);
    for (let x = 0; x < W; x++) {
      const fy = y + OFF[x], y0 = Math.floor(fy), t = fy - y0, i0 = y0 * W + x, i1 = i0 + W;
      const f = lerp(F[i0], F[i1], t) / tf, p = lerp(P[i0], P[i1], t) / tp, cm = lerp(C[i0], C[i1], t) / tc;
      const thread = clamp((f - 0.52) / 0.3), d = sstep(cut, cut + 0.2, p) * (0.12 + 0.88 * thread * Math.sqrt(thread)) * (0.6 + 0.4 * clamp((cm - 0.3) / 0.4)) * band;
      D[o + x] = d; core[o + x] = 255 * sstep(0.45, 1, d);
    }
    if (y % 16 === 15) yield;
  }
  return { a: maskOf(W, H, D, 200), core: maskOf(W, H, core), low: lowOf(W, H, D, 34) };       // (high wisps hardly dim the sun)
}

// The far deck: a sheet of small rounded lumps with gaps between, seen from below at a slant, so that
// the lumps get smaller and closer toward the horizon. A thin deck keeps to the horizon; a full one
// reaches high (this is the sky that burns at sunset: every lump is lit from underneath).
function* deck(L, seed, amount) {
  const W = L.W, H = L.H, n = W * H, rnd = rng(seed * 4409 + 37), Z0 = H + 16, FLAT = 0.5, B = 96;
  const F = new Float32Array(n), P = new Float32Array(n);
  const NF = yield* slanted(F, W, H, B, FLAT, [1, 1, 1, 1, 0, 0], rnd), NP = yield* slanted(P, W, H, 380, FLAT, [0, 0, 0], rnd);
  const D = new Float32Array(n), up = new Uint8ClampedArray(n), dn = new Uint8ClampedArray(n), cut = lerp(0.42, 0.17, amount), top = lerp(H * 0.62, 0, sstep(0.15, 0.7, amount));
  for (let y = 0; y < H; y++) { const o = y * W; for (let x = 0; x < W; x++) F[o + x] = (F[o + x] / NF[y]) * (0.45 + 1.1 * P[o + x] / NP[y]); if (y % 32 === 31) yield; }
  for (let y = 0; y < H; y++) {
    const o = y * W, z = Z0 / (Z0 - y), band = sstep(top, top + 34, y) * (0.5 + 0.5 * sstep(H - 1, H - 12, y));
    const r = Math.round(clamp(0.3 * FLAT * B / (z * z), 1, 12)), oa = Math.max(0, y - r) * W, ob = Math.min(H - 1, y + r) * W;
    for (let x = 0; x < W; x++) {
      const v = F[o + x], d = sstep(cut, cut + 0.2, v) * band; D[o + x] = d;
      if (d < 0.004) continue;
      const thick = clamp((v - cut) / 0.34);
      up[o + x] = 255 * clamp((0.4 + 0.6 * sstep(0.2, 0.85, 0.5 + 3.2 * (v - F[oa + x]))) * (1 - 0.4 * thick) + 0.12);     // by day: bright where it is thin and where it leans to the light
      dn[o + x] = 255 * sstep(0.22, 0.9, 0.5 + 3.4 * (v - F[ob + x]) + 0.12 * (1 - thick));                              // at sunset: the side of each lump that looks down to the horizon
    }
    if (y % 16 === 15) yield;
  }
  return { a: maskOf(W, H, D, 242), up: maskOf(W, H, up), dn: maskOf(W, H, dn), low: lowOf(W, H, D, 130) };
}

// The grey sheet of a rainy sky: it covers everything, lighter here and darker there, and is seen at a slant too.
function* overcast(L) {
  const W = L.W, H = L.H, n = W * H, rnd = rng(90210), F = new Float32Array(n), G = new Float32Array(n);
  const NF = yield* slanted(F, W, H, 70, 0.62, [0, 1, 1, 0], rnd), NG = yield* slanted(G, W, H, 170, 0.62, [0, 0, 0], rnd);
  const cover = new Uint8ClampedArray(n), light = new Uint8ClampedArray(n);
  for (let y = 0; y < H; y++) { const o = y * W; for (let x = 0; x < W; x++) { const i = o + x; cover[i] = 255 * (0.84 + 0.16 * sstep(0.3, 0.7, G[i] / NG[y])); light[i] = 255 * sstep(0.2, 0.62, F[i] / NF[y] * (0.6 + 0.8 * G[i] / NG[y])); } }
  return { a: maskOf(W, H, cover), up: maskOf(W, H, light), low: lowOf(W, H, cover, 0.96) };
}

// ---------- the layers, kept, coloured and drawn ----------
// W x H = the size of a layer's pictures; ux, uy = how many units of the garden's picture one of
// their dots covers; speed = how fast it drifts (units a second in a wind of 1); along = how much
// it slides when the walker moves.
const KINDS = {
  wisps: { W: 1024, H: 160, ux: 2, uy: 1.4, speed: 1.7, along: 0.012, make: wisps },
  deck: { W: 1024, H: 128, ux: 2, uy: 1.7, speed: 0.9, along: 0.008, make: deck },
  cumulus: { W: 2048, H: 256, ux: 1, uy: 1, speed: 4.6, along: 0.034, make: cumulus },
  sheet: { W: 512, H: 128, ux: 4, uy: 3.2, speed: 7, along: 0.02, make: overcast },
  heap: { W: 1536, H: 256, ux: 1.5, uy: 1.36, speed: 6.5, along: 0.045, make: cumulus },      // great heaped clouds that the weather brings (weather.js): made when first asked for
};
const ORDER = ['deck', 'wisps', 'cumulus'];

// For the helper beside the page (sprite-worker.js): one layer's masks.
export function layerOf(kind, s, amount) { const L = Object.assign({ kind }, KINDS[kind]), run = L.make(L, s, amount); let r; do r = run.next(); while (!r.done); return r.value; }

// help(job, done): the helper makes a layer, and the phone keeps it; without one it is made here, a little at a time.
export function createClouds(help) {
  const layers = {}, scratch = { cv: null, c: null };
  for (const k of Object.keys(KINDS)) layers[k] = Object.assign({ kind: k, masks: null, cv: null, c: null, key: '', pat: null, patOf: null, born: 0, amount: 0, at: null, rim: null, rimOf: null }, KINDS[k]);
  let seed = null, job = null, timer = 0, sheetAsked = false, sheetJob = null, heapJob = null, heapSeed = null, made = 0;

  function take(L, masks, amount) {
    L.masks = masks; L.amount = amount; L.key = ''; L.pat = null; L.rim = null; L.at = null; L.born = masks ? now() : 0; made++;
    if (masks && !L.cv) { L.cv = sheet(L.W, L.H); L.c = L.cv.getContext('2d'); }
  }
  function* buildAll(s, w) {
    for (const k of ORDER) {
      const L = layers[k], amount = clamp(k === 'cumulus' ? w.cum : k === 'wisps' ? w.wisp : w.deck);
      if (amount < 0.03) { take(L, null, 0); continue; }
      const masks = yield* L.make(L, s, amount);
      take(L, masks, amount); yield;
    }
  }
  function pump() {
    timer = 0;
    const t0 = now();
    try {
      while (job || sheetJob || heapJob) {
        const j = job || sheetJob || heapJob, r = j.next();
        if (r.done) { if (j === job) job = null; else if (j === sheetJob) { take(layers.sheet, r.value, 1); sheetJob = null; } else { take(layers.heap, r.value, 0.8); heapJob = null; } }
        if (now() - t0 > 5) break;
      }
    } catch (e) { job = null; sheetJob = null; heapJob = null; if (typeof console !== 'undefined') console.warn('garden: the clouds could not be made', e); }
    if (job || sheetJob || heapJob) timer = setTimeout(pump, 10);
  }
  const go = () => { if (!timer && (job || sheetJob || heapJob)) timer = setTimeout(pump, 30); };

  // Says which day's clouds are wanted: s = that day's number, w = { cum, wisp, deck } each 0..1.
  let away = 0, turn = 0;
  // asks the helper for a layer; false when there is none
  function fetch(k, s, amount, mine) {
    if (!help) return false; amount = Math.round(amount * 40) / 40;
    const ok = help({ sky: k, s, amount }, got => {
      away--; if (mine != null && mine !== turn) return;
      if (got) take(layers[k], Object.assign({}, got.o, got.pics), amount); else { help = null; if (k === 'sheet') sheetJob = overcast(layers.sheet); else if (k === 'heap') heapJob = cumulus(layers.heap, s, 0.8); else if (last) job = buildAll(...last); go(); }
    });
    if (ok) away++; else help = null; return ok;
  }
  let last = null;
  function want(s, w) {
    const k = s + '|' + Math.round(clamp(w.cum) * 40) + '|' + Math.round(clamp(w.wisp) * 40) + '|' + Math.round(clamp(w.deck) * 40);
    if (k === seed) return;
    seed = k; turn++; last = [s, w]; job = null; let all = !!help;
    if (all) for (const n of ORDER) { const a = clamp(n === 'cumulus' ? w.cum : n === 'wisps' ? w.wisp : w.deck); if (a < 0.03) take(layers[n], null, 0); else if (!fetch(n, s, a, turn)) { all = false; break; } }
    if (!all) { turn++; job = buildAll(s, w); go(); }
  }
  // The rain sheet is only made when a rainy sky is first asked for.
  function wantSheet() { if (sheetAsked) return; sheetAsked = true; if (fetch('sheet', 0, 1)) return; sheetJob = overcast(layers.sheet); go(); }
  function wantHeap(s) { if (heapSeed !== null) return; heapSeed = s; if (fetch('heap', s * 3 + 11, 0.8)) return; heapJob = cumulus(layers.heap, s * 3 + 11, 0.8); go(); }
  // Finishes everything at once (for trying things out and for pictures taken by a script).
  function settle() {
    if (timer) { clearTimeout(timer); timer = 0; }
    if (away) { turn++; if (last) job = buildAll(...last); if (sheetAsked && !layers.sheet.masks) sheetJob = overcast(layers.sheet); if (heapSeed !== null && !layers.heap.masks) heapJob = cumulus(layers.heap, heapSeed * 3 + 11, 0.8); }
    try { while (job && !job.next().done); job = null; if (heapJob) { let r; do { r = heapJob.next(); } while (!r.done); take(layers.heap, r.value, 0.8); heapJob = null; } if (sheetJob) { let r; do { r = sheetJob.next(); } while (!r.done); take(layers.sheet, r.value, 1); sheetJob = null; } } catch (e) { job = null; sheetJob = null; if (typeof console !== 'undefined') console.warn('garden: the clouds could not be made', e); }
    for (const k of Object.keys(layers)) if (layers[k].masks) layers[k].born = -1e9;
  }

  const shown = () => { for (const k of Object.keys(layers)) if (layers[k].masks) layers[k].born = -1e9; };      // (they need not fade in)
  // Colours one layer from its masks. spec = { key, shade: [top, bottom], lights: [[mask, [top, bottom], strength], ...] }:
  // the whole cloud gets `shade`; each light is laid over it where its mask says that light reaches.
  function tint(k, spec) {
    const L = layers[k];
    if (!L.masks || spec.key === L.key) return false;
    L.key = spec.key;
    const c = L.c, W = L.W, H = L.H;
    const fillOf = (ctx, pair) => { if (!pair[1]) return css(pair[0]); const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, css(pair[0])); g.addColorStop(1, css(pair[1])); return g; };
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'copy'; c.drawImage(L.masks.a, 0, 0);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = fillOf(c, spec.shade); c.fillRect(0, 0, W, H);
    for (const [m, pair, strength] of spec.lights) {
      if (!(strength > 0.012) || !L.masks[m]) continue;
      if (!scratch.cv) { scratch.cv = sheet(KINDS.cumulus.W, KINDS.cumulus.H); scratch.c = scratch.cv.getContext('2d'); }
      const s = scratch.c;
      s.globalCompositeOperation = 'copy'; s.drawImage(L.masks[m], 0, 0);
      s.globalCompositeOperation = 'source-in'; s.fillStyle = fillOf(s, pair); s.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = Math.min(1, strength); c.drawImage(scratch.cv, 0, 0, W, H, 0, 0, W, H);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; L.pat = null;
    return true;
  }

  // Lays one layer across the sky. x = where its left edge would be (pixels, any number: it repeats),
  // y, h = its top and height, unit = pixels for one unit of the picture, wide = the sky's width.
  function draw(c, k, x, y, h, unit, wide, alpha, still) {
    const L = layers[k]; L.at = null;
    if (!L.masks || !L.key || alpha <= 0.004) return;
    const a = alpha * (still ? 1 : clamp((now() - L.born) / 1600));
    if (a <= 0.004) return;
    if (!L.pat || L.patOf !== c) { L.pat = c.createPattern(L.cv, 'repeat'); L.patOf = c; }
    const kx = L.ux * unit, ky = h / L.H, span = L.W * kx;
    x = ((x % span) + span) % span - span; L.at = { x, y, kx, ky, a };
    c.save(); c.translate(x, y); c.scale(kx, ky); c.globalAlpha = a; c.fillStyle = L.pat; c.fillRect(-x / kx, 0, wide / kx, L.H); c.restore();
  }

  // The same row of clouds once more, somewhere else (the class garden: some pass before the mountain); the light goes by the first.
  function again(c, k, x, y, h, unit, wide, alpha) { const L = layers[k], at = L.at; draw(c, k, x, y, h, unit, wide, alpha, false); L.at = at; }

  // How much sunlight comes through all the clouds at a place of the sky (1 = all of it), as they were last drawn.
  function through(px, py) {
    let left = 1;
    for (const k in layers) {
      const L = layers[k], at = L.at; if (!at || !L.masks || !L.masks.low) continue;
      const q = L.masks.low, v = (py - at.y) / at.ky / LOW - 0.5; if (v < -0.5 || v > q.h - 0.5) continue;
      let u = ((px - at.x) / at.kx / LOW - 0.5) % q.w; if (u < 0) u += q.w;
      const u0 = u | 0, fu = u - u0, u1 = (u0 + 1) % q.w, v0 = Math.max(0, Math.floor(v)), fv = clamp(v - v0), r0 = v0 * q.w, r1 = Math.min(q.h - 1, v0 + 1) * q.w, d = q.d;
      left *= 1 - at.a / 255 * ((d[r0 + u0] * (1 - fu) + d[r0 + u1] * fu) * (1 - fv) + (d[r1 + u0] * (1 - fu) + d[r1 + u1] * fu) * fv);
      if (left < 0.02) return 0;
    }
    return left;
  }
  // Heaped clouds between us and the sun (sx, sy), R wide round it: their thick parts are darker, for we see their shaded
  // side (dark = [colour, strength]), and their thin edges shine in the sun's colour.
  function edges(c, sx, sy, R, col, alpha, dark) {
    if (alpha < 0.01) return;
    const N = 200, f = N / (2 * R);
    for (const k of ['cumulus', 'heap']) for (const lit of [0, 1]) {
      const L = layers[k], at = L.at; if (!at || !L.masks || !L.masks.rim || (!lit && dark[1] < 0.02)) continue;
      const all = L.glow || (L.glow = []); if (!all[lit]) { const cv = sheet(N, N); all[lit] = { cv, g: cv.getContext('2d'), key: '' }; }
      // Each is a small picture, made again only when the cloud has gone one whole dot of it; in between it is laid where the cloud
      // really is (ox, oy: less than a dot off). So it goes with its cloud in every frame, and the same dots always meet the same cloud: nothing shimmers.
      const G = all[lit], hue = lit ? col : dark[0], px = (at.x - sx + R) * f, py = (at.y - sy + R) * f, ix = Math.round(px), iy = Math.round(py), ox = (px - ix) / f, oy = (py - iy) / f;
      const key = [made, ix, iy, (at.kx * f).toFixed(4), (at.ky * f).toFixed(4), hue.map(v => Math.round(v / 5)).join('.')].join('|');
      if (key !== G.key) {
        G.key = key;
        const g = G.g; if (!L.rim) L.rim = [g.createPattern(L.masks.a, 'repeat'), g.createPattern(L.masks.rim, 'repeat')];
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, N, N);
        g.save(); g.beginPath(); g.rect(0, Math.max(0, iy), N, L.H * at.ky * f); g.clip();
        g.setTransform(at.kx * f, 0, 0, at.ky * f, ix, iy); g.fillStyle = L.rim[lit]; g.fillRect(-ix / (at.kx * f), 0, N / (at.kx * f), L.H); g.restore();
        g.globalCompositeOperation = 'source-in';
        const gr = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2 - 1); gr.addColorStop(0, css(hue, 1)); gr.addColorStop(0.3, css(hue, 0.74)); gr.addColorStop(0.65, css(hue, 0.28)); gr.addColorStop(1, css(hue, 0)); g.fillStyle = gr; g.fillRect(0, 0, N, N);
      }
      c.globalCompositeOperation = lit ? 'screen' : 'source-over'; c.globalAlpha = Math.min(1, (lit ? alpha : dark[1]) * at.a); c.drawImage(G.cv, sx - R + ox, sy - R + oy, 2 * R, 2 * R);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  const where = k => layers[k].at || null;                                // (for a test: where a layer lies now)
  return { again, shown, where, want, wantSheet, wantHeap, settle, tint, draw, through, edges, has: k => !!layers[k].masks, busy: () => !!(job || sheetJob || heapJob || away > 0), made: () => made, speed: k => KINDS[k].speed, along: k => KINDS[k].along, tall: k => KINDS[k].H * KINDS[k].uy };
}
