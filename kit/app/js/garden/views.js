// What is seen beyond the garden's walls (HANDOFF.md 10.2 PART 1C): four settings, each made of a few
// ranges, one behind the other, that pass at their own pace as you walk. air.js asks for them, gives
// them the colour of the hour and lays them down. No people, no animals, no places of prayer.
//
// A range is a strip of land that meets itself at its ends. Its heights are worked out on a grid
// (x along it, d into the distance), lit by a sun that stands to the left, and looked at slantwise from
// a little above: every column is walked from near to far, and what is nearer hides what is farther.
// Trees and houses are then set on the ground that can be seen. All of it is painted ONCE, in daylight
// colours, a few thousandths of a second at a time (the painters are generators), and never in a frame.
import { TAU, clamp, smooth, mix, css } from './sky.js';
import { rng } from './clouds.js';
import { tone, turn, frost, LIES, bareIn } from './season.js';

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };

// ---------- smooth noise that meets itself after `per` cells ----------
const PERM = (() => { const r = rng(1234), p = new Uint8Array(512), a = []; for (let i = 0; i < 256; i++) a.push(i); for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } for (let i = 0; i < 512; i++) p[i] = a[i & 255]; return p; })();
const GX = [1, 0.92, 0.7, 0.38, 0, -0.38, -0.7, -0.92, -1, -0.92, -0.7, -0.38, 0, 0.38, 0.7, 0.92], GY = [0, 0.38, 0.7, 0.92, 1, 0.92, 0.7, 0.38, 0, -0.38, -0.7, -0.92, -1, -0.92, -0.7, -0.38];
function noise(u, v, per, sd) {                                          // -1 .. 1
  const xi = Math.floor(u), yi = Math.floor(v), fx = u - xi, fy = v - yi;
  let x0 = xi % per; if (x0 < 0) x0 += per; const x1 = x0 + 1 === per ? 0 : x0 + 1, y0 = (yi + sd) & 255, y1 = (yi + sd + 1) & 255;
  const a = PERM[PERM[(x0 + sd * 7) & 255] + y0] & 15, b = PERM[PERM[(x1 + sd * 7) & 255] + y0] & 15, c = PERM[PERM[(x0 + sd * 7) & 255] + y1] & 15, d = PERM[PERM[(x1 + sd * 7) & 255] + y1] & 15;
  const sx = fx * fx * fx * (fx * (fx * 6 - 15) + 10), sy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  const p = GX[a] * fx + GY[a] * fy, q = GX[b] * (fx - 1) + GY[b] * fy, s = GX[c] * fx + GY[c] * (fy - 1), t = GX[d] * (fx - 1) + GY[d] * (fy - 1), top = p + (q - p) * sx;
  return (top + (s + (t - s) * sx - top) * sy) * 1.5;
}
// Several noises, each finer and fainter. cell = the size of the largest, in units; LEN a whole number of them.
const fbm = (x, d, len, cell, oct, sd) => { let s = 0, a = 1, t = 0, n = Math.max(2, Math.round(len / cell)); for (let i = 0; i < oct; i++) { s += a * noise(x / len * n, d * n / len, n, sd + i * 13); t += a; a *= 0.5; n *= 2; } return s / t; };
// The same with sharp crests, and the valleys left smooth: mountains.
const ridged = (x, d, len, cell, oct, sd) => { let s = 0, a = 1, t = 0, w = 1, n = Math.max(2, Math.round(len / cell)); for (let i = 0; i < oct; i++) { let v = 1 - Math.abs(noise(x / len * n, d * n / len, n, sd + i * 17)); v *= v; s += a * v * w; t += a; w = clamp(v * 1.5); a *= 0.52; n *= 2; } return s / t; };
// A rise round a place of the strip (it comes round the ends): 1 at `at`, 0 from `wide` on.
const bump = (x, at, wide, len) => { let q = Math.abs(x - at) % len; if (q > len / 2) q = len - q; return q >= wide ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * q / wide); };

// ---------- trees, foot at (0, 0), 150 to 320 units high, lit from the left ----------
// (also the tall trees just behind the garden's walls: scene.js)
const leafy = (c, r, x, y, s, col, a) => { c.fillStyle = css(col, a == null ? 1 : a); c.beginPath(); for (let k = 0; k < 3; k++) { const q = r() * TAU, e = s * (0.5 + 0.6 * r()), X = x + Math.cos(q) * s * 0.6, Y = y + Math.sin(q) * s * 0.45; c.moveTo(X + e, Y); c.ellipse(X, Y, e, e * 0.66, q, 0, TAU); } c.fill(); };
// A cloud of leaves: dark below and behind, light where the sun is. tones = [dark, middle, light]
function crown(c, r, x, y, rx, ry, n, s, tones, see) {
  for (let pass = 0; pass < 3; pass++) for (let i = 0, m = Math.round(n * [0.9, 1.15, 0.8][pass]); i < m; i++) {
    const a = r() * TAU, q = Math.sqrt(r()) * (pass ? 0.95 : 1), px = Math.cos(a) * q, py = Math.sin(a) * q, li = -0.62 * px - 0.78 * py + (r() - 0.5) * 0.7;
    if (pass === 1 && li < -0.5) continue; if (pass === 2 && li < 0.16) continue;
    leafy(c, r, x + px * rx, y + py * ry, s * (pass === 2 ? 0.72 : 1) * (0.75 + 0.5 * r()), mix(tones[pass], pass ? tones[pass - 1] : tones[1], r() * 0.4), pass === 0 && see ? see : 1);
  }
}
const trunk = (c, pts, w0, w1, col) => { for (const [dx, k, al] of [[0, 0, 1], [-0.22, 0.3, 0.55]]) { c.strokeStyle = css(k ? mix(col, [255, 236, 200], k) : col, al); c.lineCap = 'round'; c.lineJoin = 'round'; for (let i = 0; i + 1 < pts.length; i++) { const w = w0 + (w1 - w0) * (i + 0.5) / (pts.length - 1); c.lineWidth = k ? w * 0.34 : w; c.beginPath(); c.moveTo(pts[i][0] + dx * w, pts[i][1]); c.lineTo(pts[i + 1][0] + dx * w, pts[i + 1][1]); c.stroke(); } } };
// A tree without its leaves (winter): boughs that divide again and again, from (x, y) in the direction a.
function boughs(c, r, x, y, a, L, w, n, col, wide) {
  const b = a + (r() - 0.5) * 0.3, mx = x + Math.cos(a) * L * 0.5, my = y + Math.sin(a) * L * 0.5, X = mx + Math.cos(b) * L * 0.5, Y = my + Math.sin(b) * L * 0.5;
  c.lineCap = 'round'; c.strokeStyle = css(n < 2 ? mix(col, [150, 128, 112], 0.3) : col); c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(mx, my, X, Y); c.stroke();
  if (w > 2) { c.strokeStyle = css(mix(col, [255, 236, 206], 0.34), 0.6); c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(x - w * 0.2, y); c.quadraticCurveTo(mx - w * 0.2, my, X - w * 0.15, Y); c.stroke(); }
  if (!n) return; const m = n > 2 ? 3 : 2 + (r() < 0.5 ? 1 : 0);
  for (let i = 0; i < m; i++) { const s = (i / (m - 1) - 0.5) * 2, up = b + s * wide * (0.75 + 0.5 * r()), t = up + (-Math.PI / 2 - up) * 0.12; boughs(c, r, i === 1 && m === 3 ? X : lerpTo(mx, X, 0.5 + 0.5 * r()), i === 1 && m === 3 ? Y : lerpTo(my, Y, 0.5 + 0.5 * r()), t, L * (0.62 + 0.2 * r()), Math.max(0.8, w * 0.6), n - 1, col, wide); }
}
const lerpTo = (a, b, t) => a + (b - a) * t;
// Which of these lose their leaves, and the colours they turn in fall (season.js, 0 crimson .. 1 gold), three of each.
const TURNING = { round: [0.3, 0.5, 0.86], poplar: [0.74, 0.8, 0.68], shrub: [0.36, 0.62, 0.48] };
// The colours of the season on a finished tree (sprite.js and `land` below). n: which of the three it is.
export function seasonTree(cv, kind, n, sea) { const t = TURNING[kind]; if (!sea || !TREE[kind] || kind === 'tuft') return cv; return turn(cv, sea, { how: t ? 'tree' : 'ever', u: 0.5, v: t ? (sea === 'spring' ? ((kind === 'round' && n < 2) || (kind === 'shrub' && n === 2) ? 0.9 : 0.3) : t[n % 3]) : 0.5 }); }
export const TREE = {
  cypress(c, seed) {
    const r = rng(seed * 91 + 3), h = 262 + 58 * r(), w = 27 + 8 * r(), half = f => w * Math.pow(Math.sin(Math.PI * Math.pow(clamp(f), 0.62)), 0.8) * (1 - 0.12 * f);
    trunk(c, [[0, 2], [0, -26]], 8, 7, [96, 74, 52]);
    c.fillStyle = 'rgb(30,70,50)'; c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(-half(i / 24) * 0.94, -12 - (h - 12) * i / 24); for (let i = 24; i >= 0; i--) c.lineTo(half(i / 24) * 0.94, -12 - (h - 12) * i / 24); c.fill();
    for (let i = 0; i < 560; i++) {                                       // small sprays, all reaching upward
      const f = Math.pow(r(), 0.85), hw = half(f), x = (r() * 2 - 1) * hw, y = -12 - (h - 14) * f, li = clamp(0.5 - 0.62 * x / (hw + 1) + (r() - 0.5) * 0.55), L = 8 + 9 * r(), lean = x / (w + 1) * 3.4 + (r() - 0.5) * 2;
      c.strokeStyle = css(li < 0.45 ? mix([22, 56, 44], [42, 92, 60], li / 0.45) : mix([42, 92, 60], [112, 152, 90], (li - 0.45) / 0.55)); c.lineWidth = 1.6 + 1.9 * r(); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * 0.7, y - L * 0.6, x + lean * 0.5, y - L); c.stroke();
    }
  },
  poplar(c, seed, sea) {
    const r = rng(seed * 57 + 11), h = 246 + 50 * r(), w = 25 + 6 * r(), half = f => w * Math.pow(Math.sin(Math.PI * clamp(0.1 + 0.88 * f)), 0.62);
    trunk(c, [[0, 2], [1, -h * 0.5], [0, -h * 0.9]], 7, 2, [122, 106, 84]);
    if (bareIn(sea)) { for (let i = 0; i < 46; i++) { const f = 0.12 + 0.8 * (i / 46), s = i % 2 ? 1 : -1; boughs(c, r, 0, -h * f, -Math.PI / 2 + s * (0.42 + 0.16 * r()), (half(f) + 8) * (0.8 + 0.5 * r()), 2.6 - 1.4 * f, 2, [112, 96, 82], 0.34); } return; }
    for (let pass = 0; pass < 3; pass++) for (let i = 0; i < 230; i++) {
      const f = r(), hw = half(f), q = r() * 2 - 1, x = q * hw * (pass ? 0.92 : 1) + 2 * Math.sin(f * 17 + seed), y = -h * (0.1 + 0.88 * f), li = -0.7 * q + (r() - 0.5) * 0.9;
      if (pass === 2 && li < 0.1) continue;
      leafy(c, r, x, y, (pass === 2 ? 2.5 : 3.7) * (0.7 + 0.6 * r()), mix([[50, 92, 56], [86, 134, 72], [156, 188, 104]][pass], [64, 112, 62], r() * 0.5));
    }
  },
  round(c, seed, sea) {
    const r = rng(seed * 73 + 5), h = 150 + 46 * r(), R = 50 + 12 * r();
    if (bareIn(sea)) { trunk(c, [[0, 2], [3, -h * 0.34]], 12, 8, [96, 78, 66]); for (const a of [-0.78, -0.34, 0.06, 0.42, 0.84]) boughs(c, r, 3, -h * (0.3 + 0.06 * r()), -Math.PI / 2 + a, R * (0.74 - 0.16 * Math.abs(a)), 6, 5, [96, 78, 66], 0.5); return; }
    trunk(c, [[0, 2], [3, -h * 0.35], [-2, -h * 0.75]], 12, 6, [98, 76, 54]);
    for (const d of [-1, 1]) trunk(c, [[2, -h * 0.38], [d * R * 0.5, -h * 0.82]], 6, 3, [98, 76, 54]);
    for (const [x, y, k] of [[0.6, 0.02, 0.62], [-0.62, 0.06, 0.6], [0.28, -0.34, 0.66], [-0.3, -0.3, 0.68], [0, 0.08, 0.7]]) crown(c, r, x * R, -h + y * R * 1.3, R * k, R * k * 0.82, 74, 5.6, [[34, 78, 50], [66, 120, 66], [142, 176, 92]]);
  },
  olive(c, seed) {
    const r = rng(seed * 41 + 7), h = 118 + 26 * r(), R = 52 + 10 * r(), k = r() < 0.5 ? -1 : 1;
    trunk(c, [[0, 2], [k * 6, -h * 0.22], [k * -2, -h * 0.5], [k * 5, -h * 0.8]], 17, 6, [112, 98, 80]);
    for (const d of [-1, 1]) trunk(c, [[k * 2, -h * 0.4], [d * R * 0.34, -h * 0.62], [d * R * 0.62, -h * 0.9]], 8, 3, [112, 98, 80]);
    for (const [x, y, q] of [[0.62, 0.02, 0.5], [-0.66, 0, 0.52], [0.34, -0.36, 0.54], [-0.3, -0.4, 0.56], [0.02, -0.08, 0.6]]) crown(c, r, x * R, -h + y * R, R * q, R * q * 0.74, 64, 4.2, [[62, 84, 66], [110, 130, 98], [188, 198, 158]], 0.85);
  },
  pine(c, seed) {                                                        // an umbrella pine of the coast
    const r = rng(seed * 29 + 17), h = 226 + 50 * r(), R = 70 + 12 * r(), b = (r() - 0.5) * 34;
    trunk(c, [[0, 2], [b * 0.7, -h * 0.36], [b, -h * 0.7], [b * 0.9, -h * 0.9]], 12, 6, [134, 96, 70]);
    for (const [d, f] of [[-0.62, 0.88], [0.6, 0.86], [-0.26, 0.95], [0.3, 0.97]]) trunk(c, [[b, -h * 0.68], [b + d * R * 0.55, -h * (f - 0.07)], [b + d * R, -h * f]], 5, 2.4, [134, 96, 70]);
    for (const [x, y, q] of [[-0.62, 0.06, 0.42], [0.64, 0.07, 0.4], [-0.28, -0.1, 0.5], [0.3, -0.09, 0.5], [0, 0, 0.56]]) crown(c, r, b + x * R, -h * 0.93 + y * R, R * q, R * q * 0.44, 70, 4.8, [[32, 74, 52], [62, 112, 64], [136, 168, 88]]);
  },
  palm(c, seed) {
    const r = rng(seed * 83 + 23), h = 190 + 60 * r(), b = (r() - 0.5) * 46, P = f => [b * f * f, -h * f];
    const pts = []; for (let i = 0; i <= 10; i++) pts.push(P(i / 10)); trunk(c, pts, 11, 7.5, [132, 104, 74]);
    c.strokeStyle = 'rgba(78,58,40,.5)'; c.lineWidth = 1.4; for (let i = 1; i < 26; i++) { const [x, y] = P(i / 26), w = 5.4 - 1.6 * i / 26; c.beginPath(); c.moveTo(x - w, y - 1.5); c.quadraticCurveTo(x, y + 2, x + w, y - 1.5); c.stroke(); }
    const n = 22, list = []; for (let i = 0; i < n; i++) { const a = -Math.PI * 0.5 + (i / (n - 1) - 0.5) * Math.PI * 1.62 + (r() - 0.5) * 0.12; list.push([a, 62 + 22 * r(), i % 2]); }
    list.sort((p, q) => Math.abs(q[0] + Math.PI / 2) - Math.abs(p[0] + Math.PI / 2));
    for (const [a, L, back] of list) {                                    // each frond arches out and hangs; its leaflets fall from it
      const x0 = b, y0 = -h - 3, up = Math.sin(a), ex = x0 + Math.cos(a) * L, ey = y0 + up * L * 0.7 + L * (0.26 + 0.3 * Math.abs(Math.cos(a))), mx = x0 + Math.cos(a) * L * 0.55, my = y0 + up * L * 0.86 - 4;
      const li = clamp(0.5 - 0.5 * Math.cos(a) + (back ? -0.22 : 0.12)), col = mix([40, 86, 54], [150, 178, 98], li * 0.85);
      c.strokeStyle = css(col); c.lineCap = 'round'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
      c.lineWidth = 1.25; c.beginPath();
      for (let k = 2; k < 19; k++) { const t = k / 19, u = 1 - t, X = u * u * x0 + 2 * u * t * mx + t * t * ex, Y = u * u * y0 + 2 * u * t * my + t * t * ey, q = 17 * Math.sin(Math.PI * Math.pow(t, 0.75)) + 3, s = Math.cos(a) >= 0 ? 1 : -1; c.moveTo(X, Y); c.quadraticCurveTo(X + s * q * 0.35, Y + q * 0.3, X + s * q * 0.5, Y + q); c.moveTo(X, Y); c.quadraticCurveTo(X + s * q * 0.42, Y - q * 0.12, X + s * q * 0.85, Y + q * 0.34); }
      c.stroke();
    }
    crown(c, r, b, -h + 8, 9, 7, 16, 3, [[128, 78, 34], [178, 116, 48], [216, 160, 78]]);
  },
  fir(c, seed) {
    const r = rng(seed * 37 + 29), h = 236 + 70 * r(), w = 44 + 12 * r();
    trunk(c, [[0, 2], [0, -h * 0.9]], 8, 2, [92, 70, 52]);
    const tiers = 15;
    for (let i = 0; i < tiers; i++) {                                     // bough over bough, each drooping, the lowest first
      const f = i / (tiers - 1), y = -h * (0.09 + 0.87 * f), hw = w * Math.pow(1 - f, 0.85) + 2.5;
      for (let k = 0, n = Math.round(13 + hw * 0.75); k < n; k++) {
        const q = (r() * 2 - 1), x = q * hw, li = clamp(0.5 - 0.5 * q + (r() - 0.5) * 0.5), L = 7 + 6 * r();
        c.strokeStyle = css(mix([22, 54, 48], li > 0.62 ? [104, 142, 102] : [48, 94, 70], li)); c.lineWidth = 2.1 + 1.3 * r(); c.lineCap = 'round';
        c.beginPath(); c.moveTo(x * 0.5, y - 8 + Math.abs(q) * 5); c.quadraticCurveTo(x * 0.8, y - 3 + Math.abs(q) * 6, x, y + Math.abs(q) * 8 + (r() - 0.3) * L * 0.5); c.stroke();
      }
    }
    c.strokeStyle = 'rgb(58,104,78)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, -h * 0.93); c.lineTo(0, -h - 3); c.stroke();
  },
  cedar(c, seed) {                                                       // broad and level, shelf over shelf
    const r = rng(seed * 47 + 31), h = 190 + 36 * r(), R = 74 + 12 * r();
    trunk(c, [[0, 2], [2, -h * 0.5], [0, -h * 0.93]], 15, 4, [104, 82, 62]);
    for (let i = 0; i < 8; i++) { const f = i / 7, s = i % 2 ? 1 : -1, y = -h * (0.34 + 0.62 * f), hw = R * (1 - 0.72 * f) * (0.85 + 0.2 * r()), x = s * hw * 0.34 * (1 - f); trunk(c, [[0, y + 12], [x + s * hw * 0.5, y + 3]], 4.5, 2, [104, 82, 62]); crown(c, r, x, y, hw * 0.78, 8.5 + 2 * r(), 62, 4.6, [[28, 66, 56], [58, 104, 80], [128, 160, 112]]); }
  },
  shrub(c, seed, sea) { const r = rng(seed * 19 + 37); if (bareIn(sea)) { for (let i = 0; i < 13; i++) boughs(c, r, (i - 6) * 1.6, 0, -Math.PI / 2 + (i - 6) * 0.17, 13 + 5 * r(), 2, 2, [112, 88, 74], 0.42); return; } for (const [x, y, q] of [[-16, -12, 17], [16, -11, 16], [0, -20, 20]]) crown(c, r, x, y, q, q * 0.72, 30, 4.4, [[44, 82, 54], [84, 122, 70], [158, 178, 104]]); },
  tuft(c, seed) { const r = rng(seed * 23 + 41); c.lineCap = 'round'; for (let i = 0; i < 46; i++) { const x = (r() - 0.5) * 22, L = 14 + 18 * r(), q = x * 0.9 + (r() - 0.5) * 12; c.strokeStyle = css(mix([124, 116, 66], [200, 188, 122], r())); c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + q * 0.2, -L * 0.7, x + q, -L); c.stroke(); } },
};
// Small houses of the country: pale walls, a tiled or a flat roof, a few dark windows, trees nearby.
const HOME = {
  tiled(c, seed) { const r = rng(seed * 61 + 43), w = 62 + 22 * r(), h = 34 + 12 * r(), t = 24; c.fillStyle = 'rgb(238,222,190)'; c.fillRect(-w / 2, -h, w * 0.62, h); c.fillStyle = 'rgb(196,174,142)'; c.fillRect(-w / 2 + w * 0.62, -h, w * 0.38, h); c.fillStyle = 'rgb(204,116,78)'; c.beginPath(); c.moveTo(-w / 2 - 4, -h + 2); c.lineTo(-w / 2 + 10, -h - t); c.lineTo(w * 0.12, -h - t); c.lineTo(w * 0.12 + 2, -h + 2); c.fill(); c.fillStyle = 'rgb(160,84,58)'; c.beginPath(); c.moveTo(w * 0.12 - 1, -h + 2); c.lineTo(w * 0.12, -h - t); c.lineTo(w / 2 + 4, -h + 2); c.fill(); c.fillStyle = 'rgb(92,74,60)'; for (const x of [-0.36, -0.16, 0.28]) c.fillRect(x * w - 3, -h * 0.66, 6, 9); },
  flat(c, seed) { const r = rng(seed * 67 + 47), w = 54 + 24 * r(), h = 40 + 22 * r(); for (const [x, ww, hh] of [[-w * 0.2, w, h], [w * 0.42, w * 0.62, h * 0.66]]) { c.fillStyle = 'rgb(250,244,230)'; c.fillRect(x - ww / 2, -hh, ww * 0.64, hh); c.fillStyle = 'rgb(206,204,204)'; c.fillRect(x + ww * 0.14, -hh, ww * 0.36, hh); c.fillStyle = 'rgb(255,252,242)'; c.fillRect(x - ww / 2 - 1, -hh - 4, ww + 2, 4); c.fillStyle = 'rgb(78,104,128)'; for (const q of [-0.34, -0.08]) c.fillRect(x + q * ww - 3, -hh * 0.7, 6, 10); } },
  mud(c, seed) { const r = rng(seed * 71 + 53), w = 60 + 26 * r(), h = 34 + 20 * r(); for (const [x, ww, hh] of [[-w * 0.24, w, h], [w * 0.44, w * 0.7, h * 0.7]]) { c.fillStyle = 'rgb(224,184,136)'; c.fillRect(x - ww / 2, -hh, ww * 0.62, hh); c.fillStyle = 'rgb(176,132,94)'; c.fillRect(x + ww * 0.12, -hh, ww * 0.38, hh); c.fillStyle = 'rgb(236,202,156)'; for (let i = 0; i < 5; i++) c.fillRect(x - ww / 2 + i * ww / 4.6, -hh - 4, ww / 9, 5); c.fillStyle = 'rgb(84,58,42)'; for (const q of [-0.34, -0.06]) c.fillRect(x + q * ww - 2.5, -hh * 0.66, 5, 8); } },
};

// ---------- a range of land ----------
// R = { len, depth, tilt, q, tall, light?, h(x, d) the ground's height (0 or less: nothing there),
//       col(h, slope, n, x, d) its own colour, plants(put, vis, r) }
// sea, id: the season ('' = summer) and the setting it belongs to (season.js)
function* land(R, seed, sea, id) {
  const W = R.len, D = R.depth, q = R.q, H = new Float32Array(W * D), pw = Math.round(W * q), ph = Math.round(R.tall * q), cv = sheet(pw, ph), c = cv.getContext('2d');
  for (let d = 0; d < D; d++) { const o = d * W, dd = d * (R.stepD || 1); for (let x = 0; x < W; x++) H[o + x] = R.h(x, dd, d / D); if (d % 6 === 5) yield; }
  // the sun stands to the left: what is behind a higher crest lies in its shade
  const S = new Float32Array(W * D), drop = R.sun == null ? 0.62 : R.sun;
  for (let d = 0; d < D; d++) { const o = d * W; let top = -1e9; for (let k = 0; k < W + 260; k++) { const x = k % W, h = H[o + x]; top -= drop; S[o + x] = clamp((h - top) / 5 + 1); if (h > top) top = h; } if (d % 30 === 29) yield; }
  // colours on the grid
  const C = new Uint8ClampedArray(W * D * 3), rel = R.relief || 1, sd = R.stepD || 1;
  const white = sea === 'snow' ? LIES[id] || 0.8 : 0, own = sea ? (a, x, d) => tone(a, sea, 0.5 + 0.7 * noise(x / W * 9, d / 70, 9, 77)) : a => a;
  for (let d = 0; d < D; d++) {
    const o = d * W, up = d + 1 < D ? o + W : o, dn = d ? o - W : o, g = up === dn ? 1 : (up - dn) / W * sd;
    for (let x = 0; x < W; x++) {
      const h = H[o + x], hx = (H[o + (x + 1 === W ? 0 : x + 1)] - H[o + (x ? x - 1 : W - 1)]) * 0.5 * rel, hd = (H[up + x] - H[dn + x]) / g * rel, m = 1 / Math.sqrt(hx * hx + hd * hd + 1);
      const dif = clamp((0.66 * hx + 0.24 * hd + 0.62) * m), li = dif * S[o + x], slope = 1 - m, n = noise(x / W * Math.round(W / 5), d * 0.22, Math.round(W / 5), seed & 63); let a = own(R.col(h, slope, n, x, d * sd), x, d * sd);
      if (white) { const k = clamp((white * 1.5 - 0.35 + 0.34 * n + 0.5 * noise(x / W * 22, d * sd / 30, 22, 51)) * 1.4) * (1 - smooth((slope - 0.42 + 0.14 * n) / 0.2) * 0.72); a = mix(a, SNOW, 0.94 * k); }      // the snow of winter: not where it is steep
      const am = 0.5 + 0.1 * m + 0.05 * n, p = (o + x) * 3;
      C[p] = a[0] * (am * 0.86 + li * 0.8); C[p + 1] = a[1] * (am * 0.96 + li * 0.72); C[p + 2] = a[2] * (am * 1.16 + li * 0.5);
    }
    if (d % 5 === 4) yield;
  }
  // every column from near to far
  const im = c.createImageData(pw, ph), px = im.data, vis = new Uint8Array(W * D), tilt = R.tilt, lift = R.lift || 0;
  for (let X = 0; X < pw; X++) {
    const gx = X / q, x0 = Math.floor(gx) % W, x1 = x0 + 1 === W ? 0 : x0 + 1, f = gx - Math.floor(gx), own = f < 1 / q;
    let top = lift * q, pr = 0, pg = 0, pb = 0, py = -1;
    for (let d = 0; d < D; d++) {
      const o = d * W, h = H[o + x0] + (H[o + x1] - H[o + x0]) * f;
      if (h <= 0 && R.sea) { py = -1; continue; }
      const y = (lift + h + d * sd * tilt) * q, a = (o + x0) * 3, b = (o + x1) * 3, r = C[a] + (C[b] - C[a]) * f, g = C[a + 1] + (C[b + 1] - C[a + 1]) * f, bl = C[a + 2] + (C[b + 2] - C[a + 2]) * f;
      if (y > top) {
        if (own) vis[o + x0] = 1;
        const from = Math.floor(top), to = Math.min(ph - 1, y), low = py < 0 ? from : py;
        for (let Y = from; Y < to; Y++) { const k = py < 0 || y <= low ? 1 : clamp((Y + 0.5 - low) / (y - low)), i = ((ph - 1 - Y) * pw + X) * 4; px[i] = pr + (r - pr) * k; px[i + 1] = pg + (g - pg) * k; px[i + 2] = pb + (bl - pb) * k; px[i + 3] = Y + 1 > y ? 255 * (y - Y) : 255; }
        top = y;
      }
      pr = r; pg = g; pb = bl; py = y;
    }
    if (X % 90 === 89) yield;
  }
  c.putImageData(im, 0, 0);
  yield;
  // what grows and stands on it
  if (R.plants) {
    const r = rng(seed * 7 + 1), list = [], pics = new Map();
    const put = (kind, x, d, size, dark) => { x = ((x % W) + W) % W; const xi = x | 0, di = clamp(Math.round(d / sd), 0, D - 1); if (!vis[di * W + xi] || H[di * W + xi] <= (R.sea ? 2 : 0)) return false; list.push({ kind, x, d: di, y: lift + H[di * W + xi] + di * sd * tilt, s: size, v: (r() * 3) | 0, dark: dark == null ? 1 - S[di * W + xi] : dark }); return true; };
    R.plants(put, r, (x, d) => { x = ((Math.round(x) % W) + W) % W; return H[clamp(Math.round(d / sd), 0, D - 1) * W + x]; });
    yield;
    list.sort((a, b) => b.d - a.d);
    let n = 0;
    for (const t of list) {                                               // size = how high a tree of 200 units is drawn here
      const s = t.s / 200, big = Math.ceil(Math.log2(Math.max(6, t.s * q)) * 1.5), hue = sea === 'fall' && TURNING[t.kind] ? (t.x * 0.73 | 0) % 3 : t.v, key = t.kind + t.v + '|' + big + '|' + hue;
      let p = pics.get(key);
      if (!p) { const k = Math.pow(2, big / 1.5) / 200 * 1.15; p = { k, cv: sheet(230 * k, 350 * k) }; const pc = p.cv.getContext('2d'); pc.setTransform(k, 0, 0, k, 115 * k, 336 * k); (TREE[t.kind] || HOME[t.kind])(pc, t.v * 3.3 + 1, sea); if (sea) { seasonTree(p.cv, t.kind, hue, sea); if (white) frost(p.cv, 0.45 + 0.5 * white, !TREE[t.kind]); } pics.set(key, p); yield; }
      for (const dx of t.x < 40 ? [0, W] : t.x > W - 40 ? [0, -W] : [0]) {
        const X = (t.x + dx) * q, Y = ph - t.y * q;
        c.fillStyle = 'rgba(24,40,44,0.2)'; c.beginPath(); c.ellipse(X + 26 * s * q, Y, 46 * s * q, 9 * s * q, 0, 0, TAU); c.fill();
        c.globalAlpha = 1; c.drawImage(p.cv, X - 115 * s * q, Y - 336 * s * q, 230 * s * q, 350 * s * q);
      }
      if (++n % 40 === 0) yield;
    }
    for (const p of pics.values()) p.cv.width = p.cv.height = 1;
  }
  return cv;
}
// The sea: only its small waves, light and dark; air.js paints the water under them in the sky's own colours.
function* sea(R, seed) {
  const q = R.q, W = R.len * q, H = R.tall * q, cv = sheet(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H), px = im.data;
  for (let y = 0; y < H; y++) {
    const f = (y + 0.5) / H, dep = 1 / (0.05 + f), n = Math.round(6 + 30 * dep), v = dep * 42;
    for (let x = 0; x < W; x++) {
      const a = noise(x / W * n, v, n, 3) + 0.6 * noise(x / W * n * 3, v * 1.9, n * 3, 9), big = noise(x / W * 5, f * 5, 5, 21), t = a * (0.6 + 0.4 * f) + 0.5 * big, i = (y * W + x) * 4;
      if (t > 0) { px[i] = 214; px[i + 1] = 238; px[i + 2] = 240; px[i + 3] = 255 * clamp(t * t * 0.62); } else { px[i] = 8; px[i + 1] = 44; px[i + 2] = 84; px[i + 3] = 255 * clamp(-t * 0.34); }
    }
    if (y % 8 === 7) yield;
  }
  c.putImageData(im, 0, 0);
  return cv;
}

// ---------- the four settings ----------
const L = 1280;
const near = (x, at) => { let q = x - at; q = ((q % L) + L * 1.5) % L - L / 2; return q; };
// par: how fast a range passes as we walk (the garden's back wall passes at 0.42). far: how much of the
// air's colour it takes. flat: its middle colour, toward which it falls back when no sun lies on it.
const SNOW = [222, 229, 242],SEA_TOP = 104;
export const VIEWS = {
  hills: [
    { par: 0.02, len: L, depth: 46, stepD: 3, tilt: 0.1, q: 1.25, tall: 150, far: 0.6, flat: [104, 128, 158], sun: 0.5, relief: 1.2,
      h: (x, d, f) => Math.sin(Math.PI * clamp(f * 1.25 + 0.05)) * (84 + 34 * bump(x, 130, 300, L) + 26 * bump(x, 1120, 260, L) + 22 * bump(x, 700, 300, L)) * (0.62 + 0.5 * ridged(x, d, L, 320, 4, 5)) + 8,
      col: (h, s, n) => mix([104, 132, 120], [136, 134, 138], clamp(h / 110 + s)) },
    { par: 0.045, len: L, depth: 150, stepD: 1.4, tilt: 0.16, q: 1.5, tall: 148, far: 0.34, flat: [112, 136, 96], relief: 1.25,
      h: (x, d, f) => 26 + smooth(f * 1.35) * (46 + 34 * bump(x, -100, 250, L) + 30 * bump(x, 215, 190, L) + 22 * bump(x, 640, 240, L)) + 15 * fbm(x, d, L, 220, 4, 11) * (0.5 + f),
      col: FIELDS(1, 21), plants: groves(1) },
    { par: 0.08, len: L, depth: 130, stepD: 1.2, tilt: 0.16, q: 1.75, tall: 118, far: 0.18, flat: [98, 128, 78], relief: 1.3,
      h: (x, d, f) => 16 + smooth(f * 1.4) * (26 + 40 * bump(x, 180, 210, L) + 30 * bump(x, -190, 240, L) + 26 * bump(x, 620, 260, L)) + 11 * fbm(x, d, L, 160, 4, 31),
      col: FIELDS(1.5, 33), plants: groves(1.6) },
    { par: 0.14, len: L, depth: 30, stepD: 1, tilt: 0.3, q: 1.75, tall: 84, far: 0.07, flat: [78, 112, 66],
      h: (x, d) => 12 + 5 * fbm(x, d, L, 130, 3, 41) + d * 0.1, col: (h, s, n) => mix([104, 134, 70], [138, 152, 84], clamp(0.5 + n)),
      plants(put, r) { for (let i = 0; i < 150; i++) { const x = r() * L, k = r(), z = noise(x / L * 12, 3.3, 12, 8); put(z > 0.12 ? 'cypress' : k < 0.5 ? 'olive' : k < 0.72 ? 'round' : k < 0.8 ? 'poplar' : 'shrub', x, r() * 28, z > 0.12 ? 26 + 14 * r() : 24 + 12 * r()); } } },
  ],
  coast: [
    { par: 0.012, len: L, tall: SEA_TOP, q: 1, kind: 'sea', far: 0.1 },
    { par: 0.02, len: L, depth: 40, stepD: 3, tilt: 0.02, lift: SEA_TOP - 9, q: 1.25, tall: 168, far: 0.62, flat: [112, 134, 150], sun: 0.5, sea: true, relief: 1.3,
      h: (x, d, f) => (58 * bump(x, -112, 116, L) + 30 * bump(x, 0, 80, L) + 26 * bump(x, 420, 130, L) + 50 * bump(x, 560, 110, L) + 40 * bump(x, 860, 100, L)) * Math.sin(Math.PI * clamp(f + 0.12)) * (0.5 + 0.7 * ridged(x, d, L, 160, 4, 15)) - 5,
      col: (h, s) => mix([120, 138, 108], [182, 170, 146], clamp(s * 2.4)) },
    { par: 0.05, len: L, depth: 190, stepD: 1.5, tilt: 0.3, q: 1.5, tall: 178, far: 0.24, flat: [128, 138, 106], sea: true, relief: 1.1,
      h: CAPE, col: SHORE, plants(put, r, at) {
        for (let i = 0; i < 1500; i++) { const x = r() * L, d = r() * 270, h = at(x, d); if (h < 12 || noise(x / L * 22, d / 46, 22, 5) < -0.3) continue; const k = r(); put(k < 0.34 ? 'pine' : k < 0.44 ? 'cypress' : k < 0.6 ? 'round' : 'shrub', x, d, (k < 0.6 ? 8 + 4 * r() : 13) * (1 - 0.0012 * d)); }
        for (const [x0, d0] of [[112, 92], [600, 100], [1010, 96]]) for (let i = 0; i < 26; i++) { const x = x0 + (r() - 0.5) * 66, d = d0 + (r() - 0.5) * 70; if (at(x, d) > 5) put('flat', x, d, 17 + 5 * r(), 0); }
      } },
    { par: 0.14, len: L, depth: 30, stepD: 1, tilt: 0.3, q: 1.75, tall: 86, far: 0.06, flat: [112, 124, 78],
      h: (x, d) => 11 + 5 * fbm(x, d, L, 110, 3, 43) + d * 0.1, col: (h, s, n) => mix([150, 152, 92], [198, 184, 134], clamp(0.45 + n)),
      plants(put, r) { for (let i = 0; i < 118; i++) { const x = r() * L, k = r(), z = noise(x / L * 14, 5.3, 14, 12); if (z < -0.3) continue; put(k < 0.32 ? 'pine' : k < 0.42 ? 'palm' : k < 0.52 ? 'cypress' : k < 0.66 ? 'olive' : 'shrub', x, r() * 28, 24 + 12 * r()); } } },
  ],
  desert: [
    { par: 0.02, len: L, depth: 60, stepD: 2.4, tilt: 0.08, q: 1.25, tall: 158, far: 0.52, flat: [176, 142, 130], sun: 0.5, relief: 1,
      h: MESA, col: (h, s, n, x, d) => { const b = noise(h * 0.16 + 0.4 * noise(x / L * 20, d * 0.05, 20, 3), 0.5, 256, 9); return mix(mix([206, 146, 112], [232, 188, 146], clamp(0.5 + b * 1.1)), [226, 190, 148], clamp(0.8 - s * 3)); } },
    { par: 0.045, len: L, depth: 190, stepD: 1.5, tilt: 0.1, q: 1.5, tall: 142, far: 0.22, flat: [206, 160, 114], sun: 0.4, relief: 1.35,
      h: (x, d, f) => 18 + Math.sin(Math.PI * clamp(0.1 + f * 0.78)) * (22 + 30 * bump(x, 150, 250, L) + 24 * bump(x, -230, 220, L) + 24 * bump(x, 640, 260, L)) + (0.5 + 0.5 * f) * DUNE(x, d, 212, 44, 63), col: SANDS },
    { par: 0.08, len: L, depth: 140, stepD: 1.2, tilt: 0.12, q: 1.75, tall: 92, far: 0.1, flat: [210, 164, 112], sun: 0.42, relief: 1.35,
      h: (x, d, f) => 12 + Math.sin(Math.PI * clamp(0.1 + f * 0.78)) * (6 + 16 * bump(x, -130, 220, L) + 12 * bump(x, 350, 240, L) + 14 * bump(x, 760, 260, L)) + (0.5 + 0.5 * f) * DUNE(x + 70, d, 182, 30, 61), col: SANDS,
      plants(put, r, at) { for (let i = 0; i < 260; i++) { const x = r() * L, d = r() * 150; if (noise(x / L * 18, d / 60, 18, 9) > 0.1) put('tuft', x, d, 22 + 12 * r()); } } },
    { par: 0.14, len: L, depth: 34, stepD: 1, tilt: 0.3, q: 1.75, tall: 92, far: 0.05, flat: [186, 160, 108],
      h: (x, d) => 10 + 5 * fbm(x, d, L, 120, 3, 45) + d * 0.1, col: (h, s, n) => mix([176, 160, 96], [228, 194, 140], clamp(0.6 + n)),
      plants(put, r) {
        for (const x0 of [-206, 206, 560, 930]) for (let i = 0; i < 4; i++) put('mud', x0 + i * 16 + 5 * r(), 22 + 8 * r(), 46 + 10 * r(), 0);
        for (let i = 0; i < 170; i++) { const x = r() * L, z = noise(x / L * 11, 2.7, 11, 6), k = r(); if (z < -0.18 && k < 0.8) { if (k < 0.3) put('tuft', x, r() * 30, 34); continue; } put(k < 0.66 ? 'palm' : k < 0.82 ? 'shrub' : 'tuft', x, r() * 32, 30 + 16 * r()); }
      } },
  ],
  peaks: [
    { par: 0.02, len: L, depth: 128, stepD: 2.5, tilt: 0.04, q: 1.5, tall: 206, far: 0.34, flat: [150, 164, 190], sun: 0.85, relief: 1,
      h: (x, d, f) => 14 + (1 - Math.pow(Math.abs(clamp(f) - 0.66) / 0.66, 1.5)) * (46 + 104 * peak(x, -84, 190) + 78 * peak(x, 118, 170) + 60 * peak(x, 300, 150) + 92 * peak(x, 500, 190) + 70 * peak(x, 700, 170) + 100 * peak(x, 900, 200) + 56 * peak(x, 1080, 140)) * (0.64 + 0.62 * ridged(x + 16 * fbm(x, d, L, 120, 2, 71), d + 16 * fbm(x, d, L, 120, 2, 75), L, 142, 5, 63)),
      col: (h, s, n, x, d) => { const line = 46 + 14 * noise(x / L * 16, d / 60, 16, 13) + 8 * n, k = smooth((h - line) / 22) * (1 - smooth((s - 0.54 + 0.2 * n) / 0.12) * 0.66); return mix(mix([104, 114, 104], [124, 118, 122], clamp((h - 34) / 40 + s)), SNOW, k); } },
    { par: 0.045, len: L, depth: 150, stepD: 1.5, tilt: 0.1, q: 1.5, tall: 140, far: 0.26, flat: [108, 128, 116], sun: 0.7, relief: 1.2,
      h: (x, d, f) => 18 + smooth(f * 1.15) * (30 + 50 * bump(x, 210, 170, L) + 44 * bump(x, -210, 170, L) + 34 * bump(x, 660, 220, L)) * (0.5 + 0.75 * ridged(x, d, L, 210, 5, 83)),
      col: (h, s, n, x, d) => mix(mix([92, 118, 74], [130, 124, 110], clamp((h - 52) / 34 + s * 1.2 + n * 0.2)), SNOW, smooth((h - 84 + 10 * n) / 18) * 0.8),
      plants(put, r, at) { for (let i = 0; i < 2600; i++) { const x = r() * L, d = r() * 215, h = at(x, d); if (h > 74 + 10 * r() || noise(x / L * 18, d / 60, 18, 4) < -0.2) continue; put('fir', x, d, 9 + 4 * r()); } } },
    { par: 0.08, len: L, depth: 120, stepD: 1.2, tilt: 0.16, q: 1.75, tall: 112, far: 0.16, flat: [74, 104, 78], relief: 1.2,
      h: (x, d, f) => 14 + smooth(f * 1.3) * (20 + 36 * bump(x, -150, 200, L) + 24 * bump(x, 260, 200, L) + 26 * bump(x, 700, 260, L)) + 10 * fbm(x, d, L, 150, 4, 91),
      col: (h, s, n) => mix([96, 128, 68], [136, 152, 84], clamp(0.5 + n)),
      plants(put, r, at) { for (let i = 0; i < 2000; i++) { const x = r() * L, d = r() * 144; if (noise(x / L * 14, d / 60, 14, 7) < -0.02) continue; const k = r(); put(k < 0.86 ? 'fir' : k < 0.94 ? 'cedar' : 'poplar', x, d, 14 + 7 * r()); } for (const [x0, d0] of [[96, 60], [-70, 70], [640, 60]]) for (let i = 0; i < 4; i++) put('tiled', x0 + i * 11 + 4 * r(), d0 + 16 * r(), 28, 0); } },
    { par: 0.14, len: L, depth: 30, stepD: 1, tilt: 0.3, q: 1.75, tall: 92, far: 0.06, flat: [60, 92, 66],
      h: (x, d) => 11 + 5 * fbm(x, d, L, 120, 3, 47) + d * 0.1, col: (h, s, n) => mix([96, 130, 66], [134, 154, 82], clamp(0.5 + n)),
      plants(put, r) { for (let i = 0; i < 170; i++) { const x = r() * L, k = r(), z = noise(x / L * 13, 4.1, 13, 14); if (z < -0.24) continue; put(k < 0.62 ? 'fir' : k < 0.78 ? 'cedar' : k < 0.86 ? 'poplar' : 'shrub', x, r() * 28, 28 + 18 * r()); } } },
  ],
};
// The tall trees just behind the garden's walls, for each setting (TREE): [kind, how many of a hundred]
export const BEHIND = { hills: [['cypress', 52], ['olive', 14], ['round', 18], ['poplar', 16]], coast: [['pine', 48], ['cypress', 34], ['palm', 18]], desert: [['palm', 78], ['cypress', 12], ['olive', 10]], peaks: [['fir', 56], ['cedar', 22], ['poplar', 22]] };

// Fields, meadows and groves, divided by hedges.
function FIELDS(k, sd) {
  const TONE = [[150, 164, 90], [206, 186, 112], [122, 150, 78], [176, 140, 98], [140, 160, 84], [188, 180, 106], [132, 150, 88]];
  return (h, s, n, x, d) => {
    const u = x / L * Math.round(22 / k) + 0.5 * noise(x / L * 9, d / 90, 9, sd), v = d / (46 * k) + 0.6 * noise(x / L * 7, d / 120, 7, sd + 4), i = Math.floor(v), uu = u + (i & 1) * 0.45, j = Math.floor(uu), per = Math.round(22 / k), id = PERM[(((j % per) + per) % per) * 7 + i * 31 & 255] % 7, e = Math.min(uu - j, 1 - uu + j, (v - i) * 0.8, (1 - v + i) * 0.8);
    const furrow = 0.06 * Math.sin((id & 1 ? x : d * 2) * 2.1 / k);
    return mix(mix(TONE[id], [116, 144, 80], clamp(h / 220 + s)), e < 0.06 ? [74, 100, 60] : [236, 226, 160], e < 0.06 ? 0.8 : clamp(0.12 * n + furrow + 0.05));
  };
}
function groves(k) {
  return (put, r, at) => {
    for (let d = 4; d < 206 / k; d += 8.5 * k) for (let x = 0; x < L; x += 8.5 * k) { const z = noise(x / L * 12, d / 70, 12, 17); if (z > 0.04 && r() > 0.12) put('olive', x + (r() - 0.5) * 3, d + (r() - 0.5) * 3, (6 + 2 * r()) * k); }
    for (let i = 0; i < 260 / k; i++) { const x = r() * L, d = r() * 206 / k, z = noise(x / L * 30, d / 36, 30, 27); if (z > 0.22) put(r() < 0.7 ? 'cypress' : 'round', x, d, (9 + 5 * r()) * k); }
    for (const [x0, d0] of [[-104, 96], [96, 120], [330, 80], [610, 110], [900, 90]]) { for (let i = 0; i < 3; i++) put('tiled', x0 + i * 7 * k, d0 / k + 8 * r(), 15 * k, 0); for (let i = 0; i < 4; i++) put('cypress', x0 - 10 * k + i * 11 * k, d0 / k + 12, (13 + 4 * r()) * k, 0); }
  };
}
// The coast: capes that run out into the water, their cliffs pale, a strand of sand between them.
function CAPE(x, d, f) {
  const c1 = near(x, 168) - 0.26 * (d - 60), c2 = near(x, 640), c3 = near(x, 985) + 0.2 * (d - 60), w = 16 * fbm(x, d, L, 90, 4, 101);
  const a = smooth(1 - Math.abs(c1 + w) / (150 - 0.16 * d)) * smooth((250 - d) / 60), b = smooth(1 - Math.abs(c2 + w) / 130) * smooth((230 - d) / 60), c = smooth(1 - Math.abs(c3 + w) / 110) * smooth((250 - d) / 60), m = Math.max(a, b * 0.9, c), top = 8 + 46 * smooth((m - 0.2) / 0.5) + 16 * m;
  return Math.max(smooth((m - 0.08) / 0.3) * top * (0.86 + 0.3 * fbm(x, d, L, 130, 4, 107)), (14 - d * 0.4 + 5 * noise(x / L * 14, 1.5, 14, 3))) - 2.6;
}
function SHORE(h, s, n, x, d) {
  if (h < 1.6) return [246, 250, 246];                                    // the foam at the water's edge
  if (h < 6) return mix([236, 218, 176], [214, 190, 146], clamp((h - 2) / 4));
  return mix(mix([122, 142, 84], [168, 164, 104], clamp(0.45 + 0.9 * n)), mix([226, 208, 176], [178, 158, 132], clamp(0.5 + n)), smooth((s - 0.2) / 0.16));
}
// Table mountains of red and sand-coloured stone.
function MESA(x, d, f) {
  const m = 46 * bump(x, -120, 110, L) + 34 * bump(x, -10, 70, L) + 58 * bump(x, 150, 120, L) + 40 * bump(x, 440, 120, L) + 54 * bump(x, 730, 150, L) + 38 * bump(x, 980, 110, L), w = 0.6 + 0.5 * fbm(x, d, L, 90, 5, 121), b = Math.sin(Math.PI * clamp(f * 1.1 + 0.05)), h = m * b * w * 1.5;
  let t = 0; for (const [at, up] of [[8, 16], [26, 20], [44, 22], [60, 16]]) t += up * smooth((h - at) / 3.4);
  return 62 + 0.3 * h + 0.92 * t + 8 * fbm(x, d, L, 200, 3, 125);
}
// A dune climbs slowly on the windward side, has a sharp crest, and falls steeply on the other.
function DUNE(x, d, wide, high, sd) {
  const n = Math.round(L / wide), t = x / L * n - d / (wide * 1.15) + 0.5 * fbm(x, d, L, 320, 2, sd) + 0.2 * Math.sin(d / 31 + x / L * TAU * 3 + sd), f = t - Math.floor(t), j = (Math.floor(t) % n + n) % n, id = noise(j * 3.7 + 0.5, d / 74 + j * 0.61, 256, sd), top = 0.62;
  const up = f < top ? Math.pow(f / top, 1.7) * (1.14 - 0.14 * f / top) : 1 - smooth((f - top) / (1 - top));
  return high * clamp(0.72 + 1.05 * id, 0.12, 1.5) * up + high * 0.2 * noise(x / L * n * 2, d / 60, n * 2, sd + 3);
}
function SANDS(h, s, n, x, d) { const rp = Math.sin(d * 1.7 + x * 0.35 + 5 * noise(x / L * 24, d / 26, 24, 8)); return mix([206, 154, 102], [226, 180, 126], clamp(0.5 + 0.3 * n + 0.22 * rp)); }
// A peak: steep and pointed, 1 at `at`, 0 from `wide` on.
function peak(x, at, wide) { let q = Math.abs(x - at) % L; if (q > L / 2) q = L - q; return q >= wide ? 0 : Math.pow(1 - q / wide, 1.5); }

export const buildRange = (R, seed, season, id) => (R.kind === 'sea' ? sea(R, seed) : land(R, seed, season || '', id));
