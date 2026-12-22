// The road to Makkah and the valley of Mina, and what a pilgrim takes with him: for Ihram White (its slide: road), Tents of Mina and Hajj Season on a flyer.
// The same rules as masjid-art.js, whose pieces it uses: plain SVG text, never people, animals or writing; Safari 16: no ?? and no ?. here.
import { mix } from './themes.js';
import { random } from './scenes.js';
import { R, J, p, l, e, r, at, n, grad, glow, light, dark } from './masjid-art.js';

// A range of hills from edge to edge: high at the sides (side) and low in the middle (mid), broken by next(); foot: how far down it is filled.
export function range(next, W, side, mid, rough, foot, steps) {
  const k = steps || 9, pts = Array.from({ length: k + 1 }, (_, i) => { const q = Math.abs(i / k - 0.5) * 2; return [W * i / k, mid + (side - mid) * Math.pow(q, 1.35) + (next() - 0.5) * rough]; });
  return J('M', -10, foot, 'L', -10, pts[0][1]) + pts.slice(1).map((v, i) => { const w = pts[i], m = (w[0] + v[0]) / 2; return J(' C', m - W * 0.012, w[1], m + W * 0.012, v[1], v[0], v[1]); }).join('') + J(' L', W + 10, foot, 'Z');
}
// Its folds in shadow: from each top a slope down to one side.
const folds = (next, W, top, h, count) => R(count, i => { const x = W * (i + 0.2 + next() * 0.6) / count, y = top + Math.pow(1 - Math.abs(x / W - 0.5) * 2, 1.35) * h * 1.4 + 18, w = 40 + next() * 60, d = h * (0.5 + next() * 0.4); return J('M', x, y, 'q', w * 0.5, d * 0.5, w * 0.4, d, 'q', w * 0.6, -d * 0.1, w * 1.3, 0, 'q', -w * 0.7, -d * 0.6, -w * 1.7, -d, 'Z'); });

// Two white cloths, folded, one end hanging over: the ihram.
export function cloths(t, x, y, s) {
  const sh = mix('#ffffff', mix(t.bg2, t.brand, 0.55), 0.55), edge = mix(sh, t.brand, 0.35), slab = (y, w, h, q) => p(J('M', q - w / 2 + 14, y, 'H', q + w / 2 - 8, 'q', 20, -h / 2, 0, -h, 'H', q - w / 2 + 14, 'q', -26, h / 2, 0, h, 'Z'), '#ffffff')
    + p(J('M', q - w / 2 + 14, y, 'H', q + w / 2 - 8, 'q', 9, -h * 0.12, 9, -h * 0.26, 'H', q - w / 2 + 4, 'q', 2, h * 0.16, 10, h * 0.26, 'Z'), sh, 0.8) + l(J('M', q - w / 2 + 4, y - h * 0.34, 'H', q + w / 2 - 1, 'M', q - w / 2 + 3, y - h * 0.67, 'H', q + w / 2 - 1), edge, 2.4, 0.7);
  return at(x, y, s, e(6, 2, 178, 13, dark(t.brand, 0.35), 0.28) + slab(0, 318, 74, 0) + slab(-74, 286, 64, 6)
    // the end that hangs over the front, in folds
    + at(58, 0, 1, p('M-78-140C-40-146 30-146 62-139C66-100 60-62 66-22C40-12 20-20 2-14C-22-7-50-18-74-10C-70-52-82-96-78-140Z', '#ffffff') + p('M-46-140C-40-96-50-54-44-14L-30-13C-34-56-26-98-30-142ZM18-142C24-98 14-56 22-16L36-18C30-60 40-100 36-141Z', sh, 0.75) + l('M-78-140C-82-96-70-52-74-10C-50-18-22-7 2-14C20-20 40-12 66-22C60-62 66-100 62-139M-74-26C-50-34-22-23 2-30C20-36 40-28 65-37', edge, 2.4, 0.75)));
}
// A pair of plain sandals and a small shoulder bag.
export function luggage(t, x, y, s) {
  const skin = mix(t.brand, '#6a4424', 0.55), deep = dark(skin, 0.35), pale = mix(skin, '#f4e2c4', 0.4), shoe = (x, y, q) => at(x, y, 1, `<g transform="rotate(${q})">` + p('M-66 8C-70-14-40-24-6-20C30-17 66-20 72 0C74 18 44 22 12 18C-20 15-60 26-66 8Z', deep) + p('M-66 2C-70-20-40-30-6-26C30-23 66-26 72-6C74 12 44 16 12 12C-20 9-60 20-66 2Z', pale) + l('M-8-27C6-46 24-44 34-24M-14 10C4-22 14-32 30-34M44 11C38-14 28-28 16-36', skin, 9, 'stroke-linecap="round"') + '</g>');
  return at(x, y, s, e(0, 4, 170, 14, dark(t.brand, 0.35), 0.28)
    // (a soft round bag with a long strap that lies over it)
    + p('M-46 0C-62-20-62-88-40-112C-20-124 130-124 150-112C172-88 172-20 156 0C130 6-20 6-46 0Z', skin) + p('M-46 0C-62-20-62-88-40-112C-30-118-14-119 0-120C-16-92-18-24-4 3C-22 3-38 2-46 0ZM156 0C172-20 172-88 150-112C142-116 130-118 118-119C132-92 134-24 122 3C136 3 148 2 156 0Z', dark(skin, 0.2)) + l('M0-104C40-112 80-112 116-104', deep, 4, 0.7) + l('M-14-78C30-172 104-176 132-78', deep, 10) + l('M20-119V4M96-119V4', pale, 6, 0.55)
    + shoe(-96, -14, -6) + shoe(-40, 2, 5));
}

// A desert road in the first light, between brown hills, to a pass far away.
export function road(t) {
  const W = 1600, H = 900, hz = 560, next = random(58), sand = mix(t.bg1, '#e9cfa0', 0.62), gold = '#ffe2a0', x = W * 0.5, hill = q => mix(mix(t.brand, '#b08458', 0.4), t.bg1, q);
  const bend = (a, b) => J(x + a * 5, hz + 34, 'C', x + a * 24 + 90, hz + 70, x + a * 60 - 190, hz + (H - hz) * 0.42, x + b - 60, H + 10);
  const near = range(random(5), W, hz - 330, hz + 90, 90, hz + 200, 7);
  return `<defs><clipPath id="k"><path d="${near}"/></clipPath>${grad('s', [mix(t.bg2, '#a9cfd0', 0.4), mix(t.bg1, '#ffffff', 0.4), mix(t.bg1, gold, 0.7)])}${glow('g', '#fff2c4', 1)}${grad('f', [mix(sand, '#fff4d8', 0.55), mix(sand, t.brand, 0.3)])}${grad('h', [hill(0.12), hill(0.5)])}${grad('i', [hill(0.42), hill(0.7)])}</defs>`
    + r(0, 0, W, H, 'url(#s)') + light(x + W * 0.16, hz - 80, W * 0.62, 340, 'g') + e(x + W * 0.16, hz - 74, 48, 48, '#fffbea')
    + p(range(next, W, hz - 200, hz - 20, 60, hz + 60, 11), hill(0.72)) + p(range(next, W, hz - 250, hz + 30, 74, hz + 90, 9), 'url(#i)') + p(near, 'url(#h)') + `<g clip-path="url(#k)">${p(folds(next, W, hz - 280, 210, 7), dark(hill(0.1), 0.2), 0.2)}</g>`
    + p(J('M', 0, hz + 84, 'C', W * 0.25, hz + 40, W * 0.4, hz + 24, W * 0.52, hz + 30, 'S', W * 0.8, hz + 40, W, hz + 90, 'V', H, 'H', 0, 'Z'), 'url(#f)')
    + `<path d="M${bend(-1, -W * 0.26)}H${n(x + W * 0.24)}C${J(x + 190, hz + (H - hz) * 0.42, x + 170, hz + 70, x + 5, hz + 34)}Z" fill="${mix(sand, '#ffffff', 0.62)}"/>`
    + l(R(5, i => { const y = hz + (H - hz) * (0.3 + i * 0.16), a = W * (0.06 + (i % 2) * 0.72); return J('M', a, y, 'q', W * 0.08, -14, W * 0.2, 0); }), mix(sand, t.brand, 0.5), 3, 0.4) + cloths(t, 300, 852, 1.12) + luggage(t, 1300, 850, 1.12);
}

// Tents of Mina with the words first: the page itself is bare warm light, the hills only come in from the two sides, and the tents stand in the lower corners (campL, campR).
const cloth = t => { const shade = mix(mix('#ffffff', t.brand, 0.3), t.bg2, 0.3), line = mix(shade, t.brand, 0.5); return p('M-43-20H43V14H-43Z', '#fffaf2') + p('M8-20H43V14H8Z', shade) + p('M-26 14V-8C-22-15-12-15-8-8V14Z', mix(shade, t.brand, 0.6)) + p('M-43-20H43V-14H-43Z', line, 0.7) + p('M-50-17C-32-24-13-36 0-53C13-36 32-24 50-17Z', '#ffffff') + p('M0-53C13-36 32-24 50-17H12C11-29 6-42 0-53Z', shade) + l('M-50-17C-32-24-13-36 0-53C13-36 32-24 50-17M0-52V-60', line, 1.6); };
const camp = (t, x, half, list) => { const c = cloth(t); return e(x, 6, half, 10, t.brand, 0.2) + list.map(([x, y, q]) => at(x, y - 14 * q, q, c)).join(''); };
export const campL = t => camp(t, -14, 200, [[-146, -104, 0.9], [-66, -110, 0.84], [4, -98, 0.76], [-104, -56, 1.2], [8, -50, 1.1], [104, -42, 0.95], [-150, 0, 1.6], [-8, 2, 1.5], [128, 2, 1.25]]);
export const campR = t => camp(t, 52, 142, [[132, -96, 0.86], [58, -92, 0.76], [96, -46, 1.15], [-10, -40, 0.98], [120, 0, 1.5], [-14, 2, 1.28]]);
// The page of such a flyer: its ground (soft colours only: words stand on it) and its pieces, low at the foot and along the two sides.
const rockOf = t => q => mix(mix(t.brand, '#c8926a', 0.6), t.bg1, q), tallOf = (W, H) => H > W * 1.4;
export const sidesGround = (t, W, H) => `<defs>${grad('s', [mix(t.bg1, '#ffffff', 0.35), mix(t.bg1, '#fff3df', 0.45), mix(t.bg2, '#fff0dc', 0.45)])}</defs>` + r(0, 0, W, H, 'url(#s)');
export function sides(t, W, H) {
  const tall = tallOf(W, H), u = tall ? 1.35 : 1, v = tall ? 0.95 : 1, rock = rockOf(t);
  const hill = (x, y, w) => { const g = x ? -1 : 1, X = d => x + g * d; return J('M', x, y, 'C', X(w * 0.2), y + 14 * u, X(w * 0.3), y + 130 * u, X(w * 0.48), y + 200 * u, 'S', X(w * 0.7), H - 110 * u, X(w), H - 60 * u, 'V', H, 'H', x, 'Z'); };
  return `<defs>${glow('g', '#fff6da', 0.95)}${grad('h', [rock(0.34), rock(0.62)])}${grad('i', [rock(0.6), rock(0.8)])}</defs>` + light(W / 2, 40 * u, W * 0.6, 260 * u, 'g')
    + p(hill(0, H - 640 * u, 330 * v) + hill(W, H - 560 * u, 300 * v), 'url(#i)') + p(hill(0, H - 470 * u, 440 * v) + hill(W, H - 400 * u, 400 * v), 'url(#h)');
}
export const sidesFloor = (t, W, H) => { const u = tallOf(W, H) ? 1.35 : 1; return [97 * u, 70 * u, p(J('M', 0, H - 96 * u, 'C', W * 0.3, H - 62 * u, W * 0.7, H - 62 * u, W, H - 96 * u, 'V', H, 'H', 0, 'Z'), mix(mix(t.bg2, '#c8926a', 0.22), t.bg1, 0.2)), 'over']; };

// Ihram White: a wide pale morning; low desert hills far off at the two sides, sand at the foot.
export const shoreGround = (t, W, H) => `<defs>${grad('s', [mix(t.bg2, t.bg1, 0.35), mix(t.bg1, '#ffffff', 0.45), mix(t.bg1, '#fbf0d8', 0.6)])}</defs>` + r(0, 0, W, H, 'url(#s)');
export function shore(t, W, H, near) {
  const u = tallOf(W, H) ? 1.5 : 1, rock = q => mix(mix(t.brand, '#b08458', 0.45), t.bg1, q), side = (x, h, w) => { const g = x ? -1 : 1, X = d => x + g * d; return J('M', x, H - h, 'C', X(w * 0.18), H - h * 1.04, X(w * 0.3), H - h * 0.8, X(w * 0.46), H - h * 0.66, 'S', X(w * 0.74), H - h * 0.4, X(w), H - 70 * u, 'V', H, 'H', x, 'Z'); };
  return `<defs>${grad('h', [rock(0.3), rock(0.62)])}${grad('i', [rock(0.55), rock(0.78)])}</defs>`
    + p(side(0, 400 * u, near.side < 0 ? 110 : 210) + side(W, 460 * u, near.side > 0 ? 110 : 230), 'url(#i)') + p(side(0, 270 * u, near.side < 0 ? 130 : 250) + side(W, 310 * u, near.side > 0 ? 120 : 270), 'url(#h)');
}
export function shoreFloor(t, W, H) {
  const u = tallOf(W, H) ? 1.5 : 1, sand = mix(t.bg1, '#e6c793', 0.7);
  return [136 * u, 64 * u, `<defs>${grad('f', [mix(sand, '#fff4d8', 0.4), mix(sand, t.brand, 0.24)])}</defs>`
    + p(J('M', 0, H - 128 * u, 'C', W * 0.24, H - 92 * u, W * 0.36, H - 64 * u, W * 0.5, H - 64 * u, 'S', W * 0.78, H - 96 * u, W, H - 134 * u, 'V', H, 'H', 0, 'Z'), 'url(#f)') + l(J('M', 0, H - 60 * u, 'q', W * 0.14, -20 * u, W * 0.3, 14 * u, 'M', W, H - 70 * u, 'q', -W * 0.14, -16 * u, -W * 0.32, 22 * u), mix(sand, t.brand, 0.5), 3 * u, 0.4), 'over'];
}

// Hajj Season: from high on a pass. Bare mountains in flat, angular planes, as on the slide, on both sides; far below them the valley, white with tents that grow smaller with the distance, and the road down to it.
// A range: its tops and dips from left to right, [x in parts of the width, height above the foot of the page] each, a top first; the light comes from the right, so the left side of every top lies in shade.
// low: where they stand, [at the left end, at the right end]; the near ones stand lower at the page's edge than towards the valley.
const crags = (W, H, u, list, low, c, shade) => {
  const pts = list.map(([x, y]) => [x * W, H - y * u]), a = pts[0], z = pts[pts.length - 1], base = x => H - u * (low[0] + (low[1] - low[0]) * Math.max(0, Math.min(1, (x - a[0]) / (z[0] - a[0])))); let dim = '';
  for (let i = 0; i < pts.length; i += 2) { const [x, y] = pts[i], q = pts[i - 1] || [x - W * 0.1, y + (base(x) - y) * 0.7], h = base(x) - y, w = x - q[0]; if (h < 24 * u) continue;
    dim += J('M', x, y, 'L', q[0], q[1], q[0] + w * 0.04, q[1] + (base(q[0]) - q[1]) * 0.45, q[0] - w * 0.16, base(q[0]), x - w * 0.3, base(x), x + w * 0.02, y + h * 0.66, x - w * 0.2, y + h * 0.44, x + w * 0.1, y + h * 0.2, 'Z'); }
  return p(J('M', a[0], base(a[0])) + pts.map(q => J('L', q[0], q[1])).join('') + J('L', z[0], base(z[0]), 'Z'), c) + p(dim, shade);
};
export function pass(t, W, H, o) {
  const u = tallOf(W, H) ? 1.55 : 1, rock = q => mix(mix(t.brand, '#8a5a34', 0.35), t.bg1, q), sand = mix(t.bg1, '#f0cf98', 0.55), next = random(31), hz = H - 268 * u, cloth = '#fffdf6', dim = mix(mix('#ffffff', t.brand, 0.42), t.bg2, 0.25);
  // the road: where its middle lies at the height y, and how wide it is there
  const way = y => { const q = (y - hz) / (H - hz); return [W * (0.5 + 0.1 * Math.sin(q * 5.2 + 0.4) * q - 0.02), 74 * u * q * q + 2]; };
  let roofs = '', shades = '', doors = '';
  for (let d = 40 * u, i = 0; hz + d < H + 40 * u; d *= 1.145, i++) {
    const y = hz + d, s = d * 0.15, w = s * 1.3, [m, road] = way(y), k = Math.ceil(W / w / 2) + 1;
    for (let j = -k; j <= k; j++) {
      const x = W / 2 + (j + (i % 2) * 0.5) * w + (next() - 0.5) * s * 0.2; if (x < -s || x > W + s || Math.abs(x - m) < road + s * 0.75 || next() < 0.06) continue;
      const a = s / 2, b = y - s * 0.3, z = y - s * 0.92, q = v => Math.round(v * 10) / 10;
      roofs += `M${q(x - a)} ${q(y)}V${q(b)}h${q(-a * 0.16)}Q${q(x - a * 0.3)} ${q(y - s * 0.52)} ${q(x)} ${q(z)}Q${q(x + a * 0.3)} ${q(y - s * 0.52)} ${q(x + a * 1.16)} ${q(b)}h${q(-a * 0.16)}V${q(y)}Z`; shades += `M${q(x + a * 0.16)} ${q(y)}V${q(b)}L${q(x)} ${q(z)}Q${q(x + a * 0.3)} ${q(y - s * 0.52)} ${q(x + a * 1.16)} ${q(b)}h${q(-a * 0.16)}V${q(y)}Z`;
      if (s > 17) doors += `M${q(x - a * 0.72)} ${q(y)}L${q(x - a * 0.44)} ${q(b + 1)} ${q(x - a * 0.16)} ${q(y)}Z`;
    }
  }
  const road = R(15, i => { const y = hz + (H + 12 - hz) * i / 14, [m, w] = way(y); return J(i ? 'L' : 'M', m - w, y); }) + R(15, i => { const y = hz + (H + 12 - hz) * (14 - i) / 14, [m, w] = way(y); return J('L', m + w, y); }) + 'Z', sx = W - 128 * u, sy = 128 * u;
  return `<defs>${glow('g', '#ffffff', 0.95)}${grad('v', [mix(sand, t.bg1, 0.12), mix(sand, t.brand, 0.4)])}${grad('z', [[t.bg1, 0], [mix(t.bg1, '#fff3d6', 0.5), 0.75], [t.bg1, 0]])}${grad('n', [rock(0.12), rock(0.3)])}</defs>`
    + (o.lone ? '' : light(sx, sy, 230 * u, 230 * u, 'g') + e(sx, sy, 46 * u, 46 * u, '#fffdf6'))
    + crags(W, H, u, [[-0.04, 560], [0.1, 470], [0.2, 545], [0.33, 395], [0.41, 430], [0.5, 345], [0.6, 415], [0.68, 380], [0.8, 520], [0.9, 455], [1.04, 580]], [240, 240], rock(0.8), rock(0.72))
    + crags(W, H, u, [[-0.05, 735], [0.05, 625], [0.12, 680], [0.215, 480], [0.265, 510], [0.35, 340], [0.385, 355], [0.45, 250]], [225, 235], rock(0.6), rock(0.5)) + crags(W, H, u, [[0.58, 250], [0.645, 330], [0.69, 390], [0.735, 370], [0.82, 560], [0.89, 480], [0.985, 660], [1.02, 610], [1.09, 690]], [235, 225], rock(0.6), rock(0.5))
    + r(0, hz - 40 * u, W, 90 * u, 'url(#z)') + r(0, hz + 22 * u, W, H, 'url(#v)') + p(road, mix(sand, '#fff6e0', 0.72)) + p(roofs, cloth) + p(shades, dim) + p(doors, mix(dim, t.brand, 0.55))
    + crags(W, H, u, [[-0.06, 560], [0.03, 440], [0.075, 480], [0.15, 300], [0.185, 322], [0.245, 190], [0.265, 196], [0.33, 128]], [42, 128], 'url(#n)', dark(rock(0.14), 0.12)) + crags(W, H, u, [[0.68, 122], [0.755, 205], [0.79, 262], [0.83, 232], [0.905, 420], [0.955, 360], [1.05, 520]], [122, 42], 'url(#n)', dark(rock(0.14), 0.12));
}
