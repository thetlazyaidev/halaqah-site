// What the scenes of a masjid at night are made of: arches, columns, a prayer carpet in rows, lamps, a mihrab, windows, a curtain, a mushaf on its stand.
// Plain SVG text, like scenes.js. Used by themes-nights.js (the slides of a lesson) and flyer-scenes.js (the same places on a flyer, square or tall);
// neither is fetched before such a theme is worn. Never people, animals or writing. Safari 16: no ?? and no ?. here.
import { mix } from './themes.js';

export const n = v => +(+v).toFixed(1);
export const R = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('');
export const o = k => (k === undefined || k === 1 ? '' : +k === +k ? ` opacity="${+(+k).toFixed(3)}"` : ' ' + k);
export const p = (d, f, k) => `<path d="${d}" fill="${f}"${o(k)}/>`;
export const l = (d, c, w, k) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${n(w)}"${o(k)}/>`;
export const e = (x, y, a, b, f, k) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(a)}" ry="${n(b)}" fill="${f}"${o(k)}/>`;
export const r = (x, y, w, h, f, k) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${f}"${o(k)}/>`;
export const at = (x, y, s, b, k) => `<g transform="translate(${n(x)} ${n(y)}) scale(${s === +s ? +s.toFixed(3) : s})"${o(k)}>${b}</g>`;
// A gradient from one colour to the next (down; way: 'x2="1"' and the like): [colour, strength, where] each.
export const grad = (id, stops, way) => `<linearGradient id="${id}" ${way || 'x2="0" y2="1"'}>${stops.map((s, i) => { const [c, a, q] = [].concat(s); return `<stop offset="${n((q === undefined ? i / (stops.length - 1) : q) * 100)}%" stop-color="${c}"${a === undefined || a === 1 ? '' : ` stop-opacity="${a}"`}/>`; }).join('')}</linearGradient>`;
export const glow = (id, c, a) => `<radialGradient id="${id}"><stop stop-color="${c}" stop-opacity="${a}"/><stop offset=".45" stop-color="${c}" stop-opacity="${+(a * 0.36).toFixed(3)}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
export const dark = (c, k) => mix(c, '#000000', k);
export const J = (...a) => a.map(v => (+v === v ? n(v) : v)).join(' ');

// An opening, w wide round x, standing on base, straight up to spring and closed at apex. kind: 'point' (a pointed arch) or 'shoe' (a round horseshoe).
export function arch(x, w, base, spring, apex, kind) {
  const h = w / 2, q = spring - apex;
  if (kind === 'shoe') { const i = h * 0.86; return J('M', x - i, base, 'V', spring, 'C', x - h * 1.24, spring - q * 0.5, x - h * 0.78, apex, x, apex, 'S', x + h * 1.24, spring - q * 0.5, x + i, spring, 'V', base, 'Z'); }
  return J('M', x - h, base, 'V', spring, 'C', x - h, spring - q * 0.55, x - h * 0.45, apex + q * 0.2, x, apex, 'C', x + h * 0.45, apex + q * 0.2, x + h, spring - q * 0.55, x + h, spring, 'V', base, 'Z');
}
// Only its curve, for a line round it.
export const bow = (x, w, spring, apex, kind) => { const d = arch(x, w, spring, spring, apex, kind); return 'M' + d.slice(d.indexOf('V') + 1).replace(/^ ?[\d.-]+/, m => (d.slice(2).split(' ')[0]) + ' ' + m.trim()).replace(/ ?V [\d.-]+ Z$/, ''); };
// Many small stars as three lines of dots: next() gives the places. [how many, how high they reach].
export const starry = (next, W, high, count, c) => [[1.6, 0.4, 0.5], [2.6, 0.65, 0.35], [4, 0.9, 0.15]].map(([q, k, part]) => l(R(Math.round(count * part), () => `M${Math.round(next() * W)} ${Math.round(next() * high)}h0`), c, q, `opacity="${k}" stroke-linecap="round"`)).join('');
// A mosque lamp of glass on its chain: the middle of its body at x, y; top: where the chain begins. g: the id of its glow (or '').
export const lamp = (x, y, s, top, c, g) => l(J('M', x, top, 'V', y - 108 * s, 'M', x - 27 * s, y - 56 * s, 'L', x, y - 108 * s, 'L', x + 27 * s, y - 56 * s), mix(c, '#3a2410', 0.35), Math.max(1.5, 2.4 * s))
  + (g ? e(x, y, 210 * s, 210 * s, `url(#${g})`) : '')
  + at(x, y, s, p('M-31-58H31L17-18C54-8 58 34 20 50L29 68H-29L-20 50C-58 34-54-8-17-18Z', 'url(#lm)') + p('M-31-58H31L28-48H-28ZM-17-20H17L20-12H-20ZM-22 48H22L29 68H-29Z', mix(c, '#5a3010', 0.3)) + e(0, 14, 17, 20, '#fffdf0', 0.75));
export const lampGrad = c => grad('lm', [mix(c, '#fff6dc', 0.75), mix(c, '#fff0c8', 0.45), mix(c, '#b8602a', 0.25)]);

// A soft light on a wall or a floor (g: the id of a glow).
export const light = (x, y, a, b, g, k) => e(x, y, a, b, `url(#${g})`, k);
// A drawing and its mirror image on a page W wide (id: a name of its own in the picture).
export const both = (W, b, id) => `<g id="${id}">${b}</g><use href="#${id}" transform="matrix(-1 0 0 1 ${W} 0)"/>`;
// A curtain in soft folds from its rod (x0 to x1 at top) to its foot (y0 to y1); g: the id of a gradient across it, d: its shade, k: its light.
export function curtain(x0, x1, top, y0, y1, foot, folds, g, d, k) {
  const X = (q, z) => x0 + (x1 - x0) * q + ((y0 + (y1 - y0) * q) - (x0 + (x1 - x0) * q)) * z, one = (q, z, thin) => J('M', X(q, 0), top, 'C', X(q, 0), top + (foot - top) * 0.4, X(q, 1), top + (foot - top) * 0.6, X(q, 1), foot, 'H', X(z, 1), 'C', X(z, 1), top + (foot - top) * 0.6, X(thin, 0), top + (foot - top) * 0.4, X(thin, 0), top, 'Z');
  let a = '', b = '', c = '', q = 0; for (let i = 0; i < folds; i++) { const w = (1 + 0.35 * Math.sin(i * 2.4)) / folds, e = Math.min(1, q + w); a += one(q, q + w * 0.34, q + w * 0.2); c += one(q + w * 0.1, q + w * 0.2, q + w * 0.13); b += one(q + w * 0.62, q + w * 0.74, q + w * 0.7); q = e; }
  let hem = J('M', X(0, 1), foot - 2); for (let i = 0; i < folds * 2; i++) { const z = (i + 1) / folds / 2; hem += J('Q', X(z - 0.25 / folds, 1), foot + (i % 2 ? 3 : 13), X(z, 1), foot); }
  return p(one(0, 1, 1), `url(#${g})`) + p(hem + 'Z', d) + p(a, d, 0.42) + p(c, d, 0.35) + p(b, k, 0.2);
}
// The wooden lattice in the foot of a window: k small panes beside each other, crossed slantwise, between y0 and y1 (never upright bars across each other).
export function lattice(x, w, y0, y1, k, c, thick) {
  const a = w / k, rows = Math.max(1, Math.round((y1 - y0) / a / 1.15)), b = (y1 - y0) / rows;
  return l(J('M', x - w / 2, y0, 'h', w) + R(rows * k, i => J('M', x - w / 2 + (i % k) * a, y0 + Math.floor(i / k) * b, 'l', a, b, 'm', -a, 0, 'l', a, -b)), c, thick);
}
// A mushaf open on its folding stand, seen from the front (no writing: a few pale lines). c: the wood, k: its light side, b: the cover, q: the paper.
export const mushaf = (x, y, s, c, k, b, q) => at(x, y, s, p('M-104-86L-88-92 70 0H44C30-14 12-18 0-18Z', c) + p('M104-86L88-92-70 0H-44C-30-14-12-18 0-18Z', k)
  + p('M0-48C-34-78-84-92-128-88L-134-104C-86-110-34-96 0-64C34-96 86-110 134-104L128-88C84-92 34-78 0-48Z', b) + p('M0-58C-36-88-84-102-126-98L-120-126C-82-130-34-116 0-88Z', q) + p('M0-58C36-88 84-102 126-98L120-126C82-130 34-116 0-88Z', mix(q, '#000000', 0.08))
  + l('M-104-112C-74-114-40-104-18-90M-106-105C-74-107-40-96-18-81M104-112C74-114 40-104 18-90M106-105C74-107 40-96 18-81', mix(q, c, 0.5), 2.4, 0.6) + l('M0-88V-52', mix(q, c, 0.6), 2.5));
// A thin mat with a folded blanket and a pillow on it. c: the mat, linen and warm: the blankets.
export function bedding(x, y, s, c, linen, warm, back) {
  const fold = (y, h, q, f) => p(J('M', -150 + q, y, 'H', 140 - q, 'q', 26, -h / 2, 0, -h, 'H', -150 + q, 'q', -16, h / 2, 0, h, 'Z'), f) + l(J('M', -146 + q, y - h / 2, 'H', 146 - q), dark(f, 0.25), 2.5, 0.5);
  return at(x, y, s, e(10, 14, 250, 20, dark(back, 0.7), 0.5) + p('M-230 0L-196-44H214L252 0Z', mix(c, back, 0.2)) + p('M-230 0H252V16H-230Z', dark(c, 0.45)) + at(-6, -14, 1, fold(0, 34, 0, linen) + fold(-34, 30, 8, warm) + fold(-64, 28, 4, linen) + p('M-112-92C-128-122-118-140-96-140H78C104-140 112-120 96-92Z', mix(linen, '#ffffff', 0.35)) + p('M-112-92C-60-104 40-104 96-92L88-88H-104Z', dark(linen, 0.3), 0.6)));
}
// An oil lamp with a glass chimney that stands on the floor; low: its flame is turned down.
export const oil = (x, y, s, c, low) => at(x, y, s, p('M-34 0H34L26-12H-26ZM-24-14C-44-26-40-54-14-60H14C40-54 44-26 24-14Z', c) + p('M-15-62C-34-86-26-120-13-140H13C26-120 34-86 15-62Z', '#fff3d6', 0.34) + p(low ? 'M0-68C-8-76-5-84 0-94C5-84 8-76 0-68Z' : 'M0-66C-14-80-8-94 0-112C8-94 14-80 0-66Z', '#ffe9b0') + r(-18, -64, 36, 6, mix(c, '#ffffff', 0.3)));
// The floor of a prayer hall, seen from its last row: rows of niches that all point to the wall in front.
// v: { x, y } the point where all lines meet; far, near: the floor's edges on the page; left, right: its sides at the near edge; w: one niche there; deep: the length of a
// niche beside its width; c: { field, niche, line, band }.
export function carpet(v, far, near, left, right, w, deep, c) {
  const n = Math.round, h = near - v.y, end = h / (far - v.y), dz = deep * w / 1000, rows = Math.ceil((end - 1) / dz), at0 = (X, Z) => n(v.x + (X - v.x) / Z) + ' ' + n(v.y + h / Z);
  let fields = '', niches = '', lines = '', bands = '';
  for (let i = 0; i < rows; i++) {
    const z0 = 1 + i * dz, z1 = Math.min(end, z0 + dz); if (z1 - z0 < dz * 0.3) continue;
    const Z = q => Math.min(end, z0 + q * dz), first = Math.floor((left - v.x) / w - 0.5), last = Math.ceil((right - v.x) / w + 0.5);
    if (i % 2) fields += `M${at0(left - w, z0)}L${at0(right + w, z0)} ${at0(right + w, z1)} ${at0(left - w, z1)}Z`;
    bands += `M${at0(left - w, Z(0))}L${at0(right + w, Z(0))} ${at0(right + w, Z(0.09))} ${at0(left - w, Z(0.09))}Z`;
    for (let k = first; k < last; k++) {
      const X = v.x + (k + 0.5) * w, side = (at1, q) => at0(X + at1 * w, Z(q));
      if ((Math.abs(X - v.x) - w / 2) / Z(1) > v.x) continue;      // (beside the page: v.x is its middle)
      const one = (a, b, s, t) => `M${side(-a, b)}L${side(-a, s)}Q${side(-a, s + (t - s) * 0.62)} ${side(-a * 0.42, s + (t - s) * 0.78)}Q${side(-a * 0.12, s + (t - s) * 0.88)} ${side(0, t)}Q${side(a * 0.12, s + (t - s) * 0.88)} ${side(a * 0.42, s + (t - s) * 0.78)}Q${side(a, s + (t - s) * 0.62)} ${side(a, s)}L${side(a, b)}Z`;
      niches += one(0.4, 0.15, 0.6, 0.95); if (i < rows * 0.6) lines += one(0.33, 0.2, 0.58, 0.87);
    }
  }
  return p(J('M', left, near, 'L', right, near, 'L', v.x + (right - v.x) / end, far, 'L', v.x + (left - v.x) / end, far, 'Z'), c.field) + p(fields, c.other || c.niche, 0.35) + p(bands, c.band, 0.7)
    + p(niches, c.niche, `stroke="${c.line}" stroke-opacity="${c.strong || 0.55}" stroke-width="${n(w * 0.013)}"`) + (c.plain ? '' : l(lines, c.line, w * 0.007, (c.strong || 0.55) * 0.6));
}
// A column between top and base, lit from one side (sd: -1 from the left, 1 from the right); g: the id of its gradient.
export const column = (x, w, top, base, g, stone) => r(x - w / 2, top, w, base - top, `url(#${g})`) + p(J('M', x - w * 0.5, top + w * 0.75, 'L', x - w * 0.86, top, 'V', top - w * 0.26, 'H', x + w * 0.86, 'V', top, 'L', x + w * 0.5, top + w * 0.75, 'Z', 'M', x - w * 0.5, base - w * 0.5, 'H', x + w * 0.5, 'L', x + w * 0.78, base - w * 0.2, 'V', base, 'H', x - w * 0.78, 'V', base - w * 0.2, 'Z'), stone) + r(x - w * 0.62, top + w * 0.75, w * 1.24, w * 0.13, stone);
// A thin moon of radius q, its light side turned (0: to the right, 180: to the left); thin: how much of its half is light.
export const moon = (x, y, q, turn, c, thin) => `<path d="M0 ${n(-q)}A${n(q)} ${n(q)} 0 0 1 0 ${n(q)}A${n(q * (1 - (thin || 0.32)))} ${n(q)} 0 0 0 0 ${n(-q)}Z" fill="${c}" transform="translate(${n(x)} ${n(y)}) rotate(${turn})"/>`;
