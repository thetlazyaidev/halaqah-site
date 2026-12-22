// Two places in true perspective, seen from inside them, for the flyers of Courtyard Tarawih and White Prayer Hall: the same court and the same hall as on the slides (themes-nights.js: court, arcades),
// at their real size. The arches near us stand tall at the two sides of the page; the others grow smaller towards the middle, where the words are. All lengths are metres; lens() turns them into the page.
// The teacher: no building is made a miniature, nothing is invented that the slide does not have. Never people, animals or writing. Safari 16: no ?? and no ?. here.
import { mix } from './themes.js';
import { random } from './scenes.js';
import { R, J, p, l, r, n, grad, glow, dark, light, moon, starry, lamp, lampGrad } from './masjid-art.js';

const tallOf = (W, H) => H > W * 1.4;
// f: how long the lens is; eye: how high our eyes are; hz: where the horizon lies on the page; at: x of the point straight ahead.
const lens = (at, f, eye, hz) => (x, y, z) => [at + f * x / z, hz - f * (y - eye) / z];
const pt = q => n(q[0]) + ' ' + n(q[1]), poly = (...a) => 'M' + a.map(pt).join('L') + 'Z';
// An arch in a wall: m(s, y) is the point of the page s along the wall and y above the floor. c: its middle, h: half its width.
const point = (m, c, h, foot, sp, ap) => { const q = ap - sp, k = (s, y) => pt(m(c + s * h, y)); return `M${k(-1, foot)}L${k(-1, sp)}C${k(-1, sp + q * 0.55)} ${k(-0.45, ap - q * 0.2)} ${k(0, ap)}C${k(0.45, ap - q * 0.2)} ${k(1, sp + q * 0.55)} ${k(1, sp)}L${k(1, foot)}Z`; };
const shoe = (m, c, h, foot, sp, ap, open) => { const q = ap - sp, k = (s, y) => pt(m(c + s * h, y)); return `M${k(-0.86, foot)}L${k(-0.86, sp)}C${k(-1.24, sp + q * 0.5)} ${k(-0.78, ap)} ${k(0, ap)}C${k(0.78, ap)} ${k(1.24, sp + q * 0.5)} ${k(0.86, sp)}L${k(0.86, foot)}${open ? '' : 'Z'}`; };
const holes = (d, f, k) => p(d, f, `fill-rule="evenodd"${k ? ` opacity="${k}"` : ''}`);
// The rows of a prayer carpet on the floor: F(u, v) is a point of the page, u along a row, v from us to the front. Niches w wide and d deep that point away from us.
function rug(F, u0, u1, v0, v1, w, d, c, page) {
  const N = q => Math.round(q[0]) + ' ' + Math.round(q[1]), rows = Math.floor((v1 - v0) / d); let odd = '', bands = '', niches = '';
  const quad = (a, b) => `M${N(F(u0, a))}L${N(F(u1, a))} ${N(F(u1, b))} ${N(F(u0, b))}Z`;
  for (let i = 0; i < rows; i++) {
    const v = v0 + i * d; if (i % 2) odd += quad(v, v + d); bands += quad(v, v + d * 0.08);
    for (let u = u0 + ((u1 - u0) % w) / 2 + w / 2; u < u1 - w * 0.4; u += w) {
      const a = F(u - w / 2, v), b = F(u + w / 2, v); if (Math.max(a[0], b[0]) < -20 || Math.min(a[0], b[0]) > page[0] + 20 || Math.min(a[1], b[1], F(u, v + d)[1]) > page[1] || Math.abs(F(u, v + d)[1] - a[1]) + Math.abs(b[0] - a[0]) < 34) continue;      // (too far away to be seen)
      const k = (s, q) => N(F(u + s * w, v + q * d));
      niches += `M${k(-0.4, 0.15)}L${k(-0.4, 0.62)}Q${k(-0.4, 0.82)} ${k(-0.17, 0.87)}Q${k(-0.05, 0.9)} ${k(0, 0.96)}Q${k(0.05, 0.9)} ${k(0.17, 0.87)}Q${k(0.4, 0.82)} ${k(0.4, 0.62)}L${k(0.4, 0.15)}Z`;
    }
  }
  return p(quad(v0, v1), c.field) + p(odd, c.other, 0.35) + p(bands, c.band, 0.7) + p(niches, c.niche, `stroke="${c.line}" stroke-opacity="${c.strong || 0.5}" stroke-width="${c.thin || 2.5}"`);
}

// ---------- Courtyard Tarawih ----------
// One arcade of the court from a to b ([x, z] on the floor), k arches, lit from within, a lamp in each. out: which way its gallery lies (one metre long).
function arcade(t, P, a, b, k, out, o) {
  const g = t.accent, stone = mix(t.bg1, '#8d86b8', 0.26), at = (s, y, q) => { const z = s / k; return P(a[0] + (b[0] - a[0]) * z + out[0] * (q || 0), y, a[1] + (b[1] - a[1]) * z + out[1] * (q || 0)); };
  const m = q => (s, y) => at(s, y, q), all = (h, sp, ap, q) => R(k, i => point(m(q), i + 0.5, h, 0, sp, ap)), top = o.high, sp = top * 0.6, ap = top * 0.85, hole = all(0.4, sp, ap), wall = poly(at(0, 0), at(0, top), at(k, top), at(k, 0));
  let lamps = ''; for (let i = 0; i < k; i++) { const [x, y0] = at(i + 0.5, ap, o.lamp), y = at(i + 0.5, top * 0.56, o.lamp)[1], s = (at(i + 0.5, 0, o.lamp)[1] - y0) / ap / 126 * top * 0.155; if (x > -90 && x < o.W + 90) lamps += lamp(x, y, s, y0 - 20, g, s > 0.3 ? 'gl' : ''); }
  return holes(wall, `url(#i${o.id})`) + p(all(0.33, sp, ap - top * 0.1, 1.9), mix(g, '#8a4a2a', 0.42), 0.4) + holes(hole + all(0.4, sp, ap, 0.55), mix(stone, g, 0.34)) + lamps + holes(wall + hole, `url(#b${o.id})`) + holes(all(0.445, sp + 0.02 * top, ap + top * 0.035) + hole, mix(stone, g, 0.42))
    + p(poly(at(0, top), at(k, top), at(k, top * 0.93), at(0, top * 0.93)), mix(stone, g, 0.46)) + p(poly(at(0, top * 0.93), at(k, top * 0.93), at(k, top * 0.915), at(0, top * 0.915)), dark(stone, 0.35), 0.6);
}
const courtInk = t => { const a = t.accent, stone = mix(t.bg1, '#8d86b8', 0.26), i = w => grad('i' + w[0], [mix(stone, a, 0.62), mix(mix(stone, a, 0.55), '#a8602c', 0.24), mix(mix(stone, a, 0.5), '#8a4a2a', 0.45)]) + grad('b' + w[0], w[1] < 0 ? [mix(stone, a, 0.16), dark(stone, 0.3)] : [dark(stone, 0.3), mix(stone, a, 0.16)], 'x2="1"');
  return lampGrad(a) + glow('gl', a, 0.6) + glow('gh', mix(a, t.brand, 0.35), 0.5) + i(['l', 1]) + i(['r', -1]) + i(['f', 1]) + glow('gf', a, 0.32); };
const rugInk = t => ({ field: mix(t.brand, t.bg2, 0.35), other: mix(t.brand, t.bg2, 0.05), niche: mix(t.brand, t.bg1, 0.12), line: t.accent, band: mix(mix(t.bg1, '#8d86b8', 0.22), t.bg2, 0.3), strong: 0.55 });
// The prayer hall's dome (its foot at x, y, w wide) and a minaret, dark before the sky.
const far = (t, x, y, w, tx, ty, tw, th) => { const stone = mix(t.bg1, '#8d86b8', 0.26), h = w / 2; return p(J('M', x - h * 0.94, y + 20, 'V', y - h * 0.34, 'C', x - h * 1.24, y - h * 1.14, x - h * 0.4, y - h * 1.3, x, y - h * 1.72, 'C', x + h * 0.4, y - h * 1.3, x + h * 1.24, y - h * 1.14, x + h * 0.94, y - h * 0.34, 'V', y + 20, 'Z', 'M', x - 2, y - h * 2.02, 'h', 4, 'V', y - h * 1.6, 'h', -4, 'Z'), mix(stone, t.bg2, 0.25))
  + p(J('M', tx - tw / 2, ty + 20, 'V', ty - th * 0.68, 'h', -tw * 0.28, 'v', -tw * 0.42, 'h', tw * 0.28, 'V', ty - th * 0.86, 'L', tx, ty - th, tx + tw / 2, ty - th * 0.86, 'V', ty - th * 0.68 - tw * 0.42, 'h', tw * 0.28, 'v', tw * 0.42, 'h', -tw * 0.28, 'V', ty + 20, 'Z'), mix(stone, t.bg2, 0.12)); };
const sky = (t, W, H, mx, my, q, lone) => { const next = random(77), s = starry(next, W, H * 0.62, 130, '#fff').replace(/M(-?\d+) (-?\d+)h0/g, (m, a, b) => (Math.hypot(a - mx, b - my) < q * 1.4 ? '' : m)); return s + (lone ? '' : light(mx, my, q * 3.6, q * 3.6, 'gl', 0.5) + moon(mx, my, q, -28, '#fff4d0')); };

// We look into a corner of the court: its two arcades come towards us on both sides, wide and high; the dome and the minaret stand behind the left one.
export function courtCorner(t, W, H, o) {
  const T = tallOf(W, H), u = T ? 1.45 : 1, f = 1000, hz = H * 0.74, eye = T ? 2.1 : 2.2, high = T ? 7 : 5.8, a = 0.66, zc = T ? 11.5 : 13, g = (W / 2 - 48) / f, s0 = 2 * g * zc / (1 + g) / (Math.cos(a) + Math.sin(a)), C = [s0 * (Math.cos(a) + g * Math.sin(a)) - g * zc, zc], L = [-Math.cos(a), -Math.sin(a)], Q = [Math.sin(a), -Math.cos(a)], P = lens(W / 2, f, eye, hz), bay = s0 / 2.5, stone = mix(t.bg1, '#8d86b8', 0.26);
  const on = (d, s) => [C[0] + d[0] * s, C[1] + d[1] * s], [cx, cy] = P(C[0], high, C[1]), [, fy] = P(C[0], 0, C[1]), F = (x, y) => { const c = [C[0] + L[0] * x + Q[0] * y, C[1] + L[1] * x + Q[1] * y]; return P(c[0], 0, Math.max(2.2, c[1])); };
  // (the corner stands so that the third arch of each wall hangs its lamp right at the page's side)
  return `<defs>${courtInk(t)}</defs>` + sky(t, W, H, W - 96 * u, 92 * u, 46 * u, o.lone) + light(cx, fy, W * 0.8, H * 0.3, 'gh') + far(t, W * 0.31, cy + 26 * u, 230 * u, W * 0.075, cy - 10, 44 * u, 420 * u)
    + r(0, fy, W, H - fy, mix(stone, t.bg2, 0.4)) + rug((x, y) => F(x, 12 - y), 0.6, 10, 0, 11.4, 1.15, 1.9, rugInk(t), [W, H]) + light(W * 0.1, H * 0.98, W * 0.4, 190 * u, 'gf') + light(W * 0.9, H * 0.98, W * 0.4, 190 * u, 'gf')
    + arcade(t, P, on(L, bay * 3), C, 3, [Q[0] * -1, Q[1] * -1], { high, W, lamp: 0.4, id: 'l' }) + arcade(t, P, C, on(Q, bay * 3), 3, [L[0] * -1, L[1] * -1], { high, W, lamp: 0.4, id: 'r' });
}

// ---------- White Prayer Hall ----------
// The colours of the slide: white in front, more lilac the further away.
const hallInk = t => { const a = t.accent, shade = mix(t.bg2, t.brand, 0.24); return { a, shade, tone: k => mix(shade, '#ffffff', k), line: mix(a, shade, 0.35), defs: lampGrad(mix(a, '#ffb648', 0.6)) + glow('gl', '#ffcf7a', 0.8) + grad('n', [mix(shade, '#33407c', 0.5), mix(shade, a, 0.2)]),
  col: (id, c) => grad(id, [c, mix(c, shade, 0.2), mix(shade, t.brand, 0.2)], 'x2="1"'), lamp: mix(a, '#d9962e', 0.5),
  rug: { field: mix(t.brand, t.bg1, 0.52), other: mix(t.brand, t.bg1, 0.4), niche: mix(t.brand, t.bg1, 0.36), line: '#ffffff', band: mix(a, t.bg1, 0.5), strong: 0.6, thin: 3 } }; };
// A round column at x from its capital (top) to its base, w thick; q: how wide its capital is.
const pillar = (x, w, top, base, q, id, stone) => r(x - w / 2, top, w, base - top, `url(#${id})`) + p(J('M', x - q, top, 'h', q * 2, 'v', q * 0.14, 'L', x + w * 0.56, top + q * 0.6, 'h', -w * 1.12, 'L', x - q, top + q * 0.14, 'Z', 'M', x - w * 0.82, base, 'v', -w * 0.32, 'l', w * 0.28, -w * 0.32, 'h', w * 1.08, 'l', w * 0.28, w * 0.32, 'v', w * 0.32, 'Z'), stone);
const hallFloor = (P, c, W, H, z0, z1) => rug((x, z) => P(x, 0, z), -14, 14, z0, z1, 1.5, 2.1, c, [W, H]);

// We stand between two of its rows and look along them: the columns pass us on both sides, arch after arch, a lamp in each; behind them the next rows.
export function hallAisle(t, W, H) {
  const T = tallOf(W, H), c = hallInk(t), hz = T ? H * 0.7 : H * 0.69, f = T ? 1150 : 1000, D = T ? 2.7 : 3.1, eye = 1.7, spring = T ? 4.6 : 3.4, P = lens(W / 2, f, eye, hz), bay = T ? 2.2 : 2.5, z0 = D * f / (W / 2 - 52) - bay * 1.5, k = 7, top = spring + bay * 0.5 + (T ? 2.6 : 1.5), x = W / 2;
  const wall = (s, d, i, from) => {
    const at = (u, y, g) => P(s * (d + (g || 0)), y, from + bay * u), m = g => (u, y) => at(u, y, g), sp = spring, foot = sp - 0.18, h = 0.4, ap = sp + bay * 0.5, all = g => R(k, j => shoe(m(g), j + 0.5, h, foot, sp, ap)), tone = c.tone([0.94, 0.62][i]);
    let lamps = '', cols = ''; if (!i) for (let j = k - 1; j >= 0; j--) { const [lx, y0] = at(j + 0.5, ap, 0.06), y = at(j + 0.5, sp + 0.12, 0.06)[1], q = (y - y0) / (ap - sp - 0.12); if (lx > -60 && lx < W + 60) lamps += lamp(lx, y, q * 0.0044, y0 - 10, c.lamp, q > 45 ? 'gl' : ''); }
    for (let j = k; j >= 0; j--) { const [cx, cy] = at(j, foot, 0.25), by = at(j, 0, 0.25)[1], q = (by - cy) / foot; if (cx > -q && cx < W + q) cols += pillar(cx, q * 0.46, cy, by, q * 0.5, 'k' + i, mix(tone, c.a, 0.16)); }
    const face = poly(at(-0.2, foot), at(-0.2, top), at(k, top), at(k, foot));
    return (i ? '' : `<clipPath id="${s < 0 ? 'hl' : 'hr'}"><path d="${all(0)}"/></clipPath>` + holes(all(0) + all(0.45), mix(tone, c.shade, 0.5)).replace('/>', ` clip-path="url(#${s < 0 ? 'hl' : 'hr'})"/>`)) + lamps + holes(face + all(0), tone) + l(R(k, j => shoe(m(0), j + 0.5, h * 1.1, foot, sp, ap + bay * 0.05, true)), c.line, i ? 2 : 3.5, 0.6) + (i ? '' : l('M' + pt(at(-0.2, top - 0.2)) + 'L' + pt(at(k, top - 0.2)), c.line, 3, 0.5)) + cols;
  };
  const z1 = z0 + bay * (k - 0.5) , [, back] = P(0, 0, z1 + bay), pair = (d, i) => wall(-1, d, i, z0) + wall(1, d, i, z0);
  return `<defs>${c.defs}${c.col('k0', c.tone(0.96))}${c.col('k1', c.tone(0.62))}${grad('up', [c.tone(0.95), c.tone(0.7)])}${glow('gw', '#ffffff', 0.9)}</defs>` + r(0, 0, W, back, 'url(#n)') + r(0, back, W, H - back, c.rug.field) + hallFloor(P, c.rug, W, H, f * eye / (H + 30 - hz), z1 + bay)
    + pair(D * 3, 1) + p(poly(P(-D, top, z0), P(-D, top, z1), P(D, top, z1), P(D, top, z0)), 'url(#up)') + holes(poly(P(-D, 0, z1), P(-D, top, z1), P(D, top, z1), P(D, 0, z1)) + [-0.66, 0, 0.66].map(s => shoe((q, y) => P(q, y, z1), s * D, D * 0.29, 0, spring * 0.72, spring * 0.72 + D * 0.34)).join(''), c.tone(0.7)) + light(x, hz - 120, W * 0.24, H * 0.2, 'gw') + pair(D, 0);
}
