// Ready themes, part NIGHTS: the masjid in the nights of Ramadan, tarawih and i'tikaf (6 themes, group 'days'). themes.js calls add() once, when one of them is worn.
// Each scene is one place, drawn 1600 x 900 for the slides of a lesson. The same places on a flyer are drawn in flyer-scenes.js, at its edges.
// The pieces are in masjid-art.js. The rules of the other parts (themes-days.js) hold here too: never people, animals or writing, no kursi, grave or shrine; plain SVG;
// a slide up to 14,000 characters and 350 elements; Safari 16: no ?? and no ?. in the code.
import { mix } from './themes.js';
import { random } from './scenes.js';
import { R, J, p, l, e, r, at, n, grad, glow, dark, arch, bow, starry, lamp, lampGrad, light, both, curtain, lattice, bedding, mushaf, oil, carpet, column, moon } from './masjid-art.js';

const W = 1600, H = 900;
const box = (W, H) => `M0 0H${W}V${H}H0Z`, cut = (d, f, k) => p(d, f, `fill-rule="evenodd"${k ? ` opacity="${k}"` : ''}`);

// Tarawih Night: the hall from its last row, the carpet's rows running to the mihrab, a window with the new moon beside it, lamps between the columns.
export function hall(t) {
  const x = W / 2, a = t.accent, red = t.brand, wall = mix(t.bg1, t.bg2, 0.35), black = dark(wall, 0.42), far = 690, m = 1.2, w = 900, apex = 26, spring = 330, cw = 54;
  const wx = 150, wy = 300, ww = 120, wh = 250, stone = mix(wall, a, 0.42);
  const win = p(arch(wx, ww + 26, wy + wh, wy + wh * 0.36, wy - 20), mix(a, wall, 0.62)) + p(arch(wx, ww, wy + wh, wy + wh * 0.36, wy), 'url(#nt)') + lattice(wx, ww, wy + wh * 0.56, wy + wh, 3, mix(a, wall, 0.72), 4);
  const open = k => arch(x, w - k, spring + 40, spring, apex + k * 0.8), side = arch(0, 560, spring + 40, spring, 120) + arch(W, 560, spring + 40, spring, 120);
  return `<defs>${lampGrad(a)}${glow('gl', a, 0.55)}${glow('gm', a, 0.5)}${grad('w', [dark(wall, 0.25), mix(wall, a, 0.09)])}${grad('nt', ['#0b1838', '#27427a'])}${grad('mi', [dark(wall, 0.35), mix(mix(wall, red, 0.35), a, 0.32)])}${grad('fl', [[t.bg2, 0], [t.bg2, 0.4]])}${grad('c', [mix(wall, a, 0.4), mix(wall, a, 0.16), dark(wall, 0.45)], 'x2="1"')}</defs>`
    + r(0, 0, W, far, 'url(#w)') + light(x, far - 210 * m, 430 * m, 420 * m, 'gm') + r(0, far - 88 * m, W, 88 * m, mix(wall, red, 0.3)) + l(`M0 ${n(far - 88 * m)}H${W}M0 ${far - 10}H${W}`, a, 3, 0.45)
    + p(R(Math.ceil(W / 60) + 1, i => J('M', i * 60 - 30, far - 49 * m, 'l22-24 22 24-22 24Z')), a, 0.2)
    + p(arch(x, 330 * m, far, far - 260 * m, far - 470 * m), mix(wall, a, 0.3)) + p(arch(x, 292 * m, far, far - 258 * m, far - 446 * m), dark(wall, 0.25)) + p(arch(x, 252 * m, far, far - 252 * m, far - 414 * m), 'url(#mi)') + l(arch(x, 330 * m, far, far - 260 * m, far - 470 * m), a, 3, 0.6)
    + both(W, win, 'z') + moon(wx + 4, wy + wh * 0.25, ww * 0.23, -30, '#fdf3cf')
    + carpet({ x, y: 360 }, far, H + 10, x - W * 1.35, x + W * 1.35, 196, 1.2, { field: mix(red, t.bg2, 0.45), other: mix(red, t.bg2, 0.15), niche: mix(red, t.bg2, 0.12), line: a, band: mix(a, red, 0.45), plain: true })
    + light(x, far + 40, W * 0.6, 110, 'gm', 0.6)
    + cut(box(W, spring + 40) + arch(x, w, spring + 40, spring, apex) + side, black) + cut(open(0) + open(44), mix(wall, a, 0.2)) + l(bow(x, w + 26, spring + 30, apex - 21), a, 3, 0.5) + (side ? cut(side + arch(0, 520, spring + 40, spring, 152) + arch(W, 520, spring + 40, spring, 152), mix(wall, a, 0.2)) : '')
    + both(W, column(322, cw, spring + 30, H - 30, 'c', stone) + lamp(66, 176, 0.8, 0, a, 'gl'), 'y') + r(0, far, W, H - far, 'url(#fl)');
}

// I'tikaf Corner: a place of one's own beside a column of the masjid, its curtain half drawn: a folded blanket, a mushaf on its stand, a small lamp.
export function corner(t) {
  const a = t.accent, wood = mix(t.bg1, '#8a5a34', 0.45), wall = mix(t.bg1, t.bg2, 0.3), cloth = t.brand, floor = 690, cx = 118, cw = 62, rod = 74, k = 1, lx = 960, base = 846, cf = floor + (H - floor) * 0.5;
  const wx = 560, wy = 160, ww = 150, wh = 250, linen = mix('#ecdcc2', wall, 0.12);
  const sides = [[1130, W, 1236, W, 5], [0, 286, 0, 222, 3]];
  return `<defs>${glow('g', a, 0.62)}${glow('q', '#ffe2a8', 0.7)}${grad('w', [dark(wall, 0.3), mix(wall, a, 0.12)])}${grad('nt', ['#121a3a', '#33406e'])}${grad('f', [[t.bg2, 0], [t.bg2, 0.55]])}${grad('cu', [mix(cloth, a, 0.24), cloth, dark(cloth, 0.3)])}${grad('c', [mix(wood, a, 0.35), wood, dark(wood, 0.55)], 'x2="1"')}</defs>`
    + r(0, 0, W, floor, 'url(#w)') + light(lx + 30, base - 170 * k, 620 * k, 520 * k, 'g', 1)
    // a small window to the night, late: the moon is old
    + p(arch(wx, ww + 30, wy + wh, wy + wh * 0.4, wy - 22), mix(wall, a, 0.25)) + p(arch(wx, ww, wy + wh, wy + wh * 0.4, wy), 'url(#nt)') + moon(wx + ww * 0.05, wy + wh * 0.24, ww * 0.17, 155, '#fbe9c4') + lattice(wx, ww, wy + wh * 0.52, wy + wh, 3, mix(wood, wall, 0.3), 5)
    // the rug of the masjid runs on through the corner
    + carpet({ x: W / 2, y: 420 }, floor, H + 10, W / 2 - W * 1.1, W / 2 + W * 1.1, 250, 1.7, { field: mix(cloth, t.bg2, 0.62), other: mix(cloth, t.bg2, 0.4), niche: mix(cloth, t.bg2, 0.45), line: a, band: mix(a, wall, 0.55), strong: 0.34, plain: true })
    + l(`M0 ${floor}H${W}`, mix(wall, a, 0.35), 5, 0.7) + r(0, floor, W, H - floor, 'url(#f)') + light(lx + 60, base - 10, 560 * k, 120 * k, 'g', 0.8)
    + (bedding(500, base - 6, 1, cloth, linen, mix(a, '#8a4a2a', 0.45), wall) + at(lx, base, k * 1.02, e(0, 6, 150, 14, dark(wall, 0.75), 0.6) + mushaf(0, 0, 1, mix(wood, a, 0.2), mix(wood, a, 0.42), mix(cloth, a, 0.2), '#fff4dc')) + light(lx + 188 * k, base - 90 * k, 170 * k, 170 * k, 'q') + e(lx + 188 * k, base + 8, 60 * k, 9 * k, dark(wall, 0.75), 0.6) + oil(lx + 188 * k, base + 6, 0.92 * k, mix(a, '#7a4420', 0.35)))
    // the rod with the curtain, between two wooden columns under a carved beam
    + l(`M0 ${rod}H${W}`, mix(wood, a, 0.35), 9) + sides.map(q => curtain(q[0], q[1], rod + 8, q[2], q[3], cf, q[4], 'cu', dark(cloth, 0.55), mix(cloth, a, 0.6))).join('')
    + l(sides.map(q => R(q[4] + 1, i => J('M', q[0] + 12 + (q[1] - q[0] - 24) * i / q[4], rod - 12, 'v', 26))).join(''), mix(a, wood, 0.3), 5)
    + r(0, 0, W, 46, dark(wood, 0.35)) + p(R(Math.ceil(W / 80) + 1, i => J('M', i * 80 - 40, 23 , 'l', 26, -15, 26, 15, -26, 15, 'Z')), mix(wood, a, 0.4), 0.55) + r(0, 46, W, 8, mix(wood, a, 0.4), 0.8)
    + column(cx, cw, 120, H + 30, 'c', mix(wood, a, 0.3)) + column(W - cx, cw, 120, H + 30, 'c', mix(wood, a, 0.3));
}

// Courtyard Tarawih: the open court of a masjid, arcades running away on both sides, rugs laid out in rows under the stars.
export function court(t) {
  const x = W / 2, a = t.accent, vy = 560, far = 664, stone = mix(t.bg1, '#8d86b8', 0.22), next = random(77), hz = 5.2;
  // the left arcade stands on the line X = -D (as wide as the page at Z = 1); Y is up. at Z: x + X / Z, vy + Y / Z
  const D = 900, foot = (far - vy) * hz, up = 560, P = (z, y) => J(x - D / z, vy + y / z), bays = 6, z0 = 0.98, zs = i => z0 * Math.pow(hz / z0, i / bays);
  let walls = '', glowing = '', rims = '', lamps = '', tops = '';
  for (let i = 0; i < bays; i++) {
    const b = zs(i), c = zs(i + 1), q = k => 1 / (1 / b + (1 / c - 1 / b) * k), s = foot - up * 0.72, y = foot - up * 1.02;
    const d = (k0, sp, ap) => `M${P(q(k0), foot)}L${P(q(k0), sp)}Q${P(q(k0 + 0.02), sp + (ap - sp) * 0.72)} ${P(q(0.5), ap)}Q${P(q(0.98 - k0), sp + (ap - sp) * 0.72)} ${P(q(1 - k0), sp)}L${P(q(1 - k0), foot)}Z`;
    glowing += d(0.1, s, y); rims += d(0.05, s - 6, y - 26);
    const L = 1 / q(0.5), lx = x - D * L * 0.985, ly = vy + (y + up * 0.3) * L; lamps += lamp(lx, ly, up * 0.0011 * L, ly - up * 0.27 * L, a, i < 3 ? 'gl' : '');
  }
  const roof = foot - up * 1.22;
  walls = `M${P(z0, foot)}L${P(z0, roof)}L${P(hz, roof)}L${P(hz, foot)}Z`; tops = `M${P(z0, roof)}L${P(hz, roof)}L${P(hz, roof + up * 0.07)}L${P(z0, roof + up * 0.07)}Z`;
  const fx = D / hz, fh = far - (vy + roof / hz), s = fx / 170, my = far - fh;
  return `<defs>${lampGrad(a)}${glow('gl', a, 0.6)}${glow('gh', mix(a, t.brand, 0.35), 0.5)}${grad('s', [t.bg2, mix(t.bg1, t.bg2, 0.35), mix(t.bg1, t.brand, 0.3)])}${grad('i', [mix(stone, a, 0.5), mix(a, '#8a4a2a', 0.3)])}${grad('b', [dark(stone, 0.35), mix(stone, a, 0.14)], 'x2="1"')}${grad('fl', [[t.bg2, 0], [t.bg2, 0.5]])}</defs>`
    + r(0, 0, W, far, 'url(#s)') + light(x, far, W * 0.62, 380, 'gh') + starry(next, W, far * 0.7, 130, '#fff')
    + (moon(1230, 130, 44, -28, '#fff4d0') + light(1230, 130, 170, 170, 'gl', 0.4))
    // the far side: the prayer hall with its dome, its open gate and a minaret
    + p(J('M', x - 96 * s, my - 34 * s, 'C', x - 122 * s, my - 116 * s, x - 40 * s, my - 132 * s, x, my - 176 * s, 'C', x + 40 * s, my - 132 * s, x + 122 * s, my - 116 * s, x + 96 * s, my - 34 * s, 'V', my + 4, 'H', x - 96 * s, 'Z') + J('M', x - 2 * s, my - 206 * s, 'h', 4 * s, 'v', 40 * s, 'h', -4 * s, 'Z'), mix(stone, t.bg2, 0.25)) + p(J('M', x + 116 * s, my + 4, 'V', my - 210 * s, 'h', -8 * s, 'v', -12 * s, 'h', 8 * s, 'v', -40 * s, 'l', 14 * s, -38 * s, 14 * s, 38 * s, 'v', 40 * s, 'h', 8 * s, 'v', 12 * s, 'h', -8 * s, 'V', my + 4, 'Z'), mix(stone, t.bg2, 0.12))
    + r(x - fx, my, fx * 2, fh, mix(stone, a, 0.1)) + r(x - fx, my, fx * 2, 8 * s, mix(stone, a, 0.45)) + p([-1, 0, 1].map(i => arch(x + i * 108 * s, (i ? 74 : 100) * s, far, far - fh * 0.5, far - fh * (i ? 0.74 : 0.9))).join(''), mix(stone, a, 0.2)) + p(arch(x, 48 * s, far, far - fh * 0.34, far - fh * 0.6), mix(a, t.bg2, 0.72), 0.75)
    + r(0, far, W, H - far, mix(stone, t.bg2, 0.35)) + light(x, far + 10, W * 0.5, 90, 'gh')
    + carpet({ x, y: vy }, far + 10, H + 10, x - D * 0.8, x + D * 0.8, 236, 1.9, { field: mix(t.brand, t.bg2, 0.35), other: mix(t.brand, t.bg2, 0.05), niche: mix(t.brand, t.bg1, 0.12), line: a, band: mix(stone, t.bg2, 0.3), strong: 0.5, plain: true })
    + both(W, p(walls, 'url(#b)') + p(rims, mix(stone, a, 0.4)) + p(glowing, 'url(#i)') + p(tops, mix(stone, a, 0.42)) + lamps, 'z') + r(0, far, W, H - far, 'url(#fl)');
}

// Before Fajr: the last hour of a night of i'tikaf: high windows with the first light and the old, thin moon; it falls on the carpet, the lamp is turned low.
export function dawn(t) {
  const x = 800, a = t.accent, wall = mix(t.bg1, t.bg2, 0.55), sill = 640, far = sill + 50, rose = mix(mix(a, '#e58a8a', 0.4), t.bg1, 0.42), wins = [[800, 520, 40], [318, 260, 130], [1282, 260, 130]];
  const shape = (d, k) => wins.map(([q, w, y]) => arch(q, w + d, sill + k, y + (sill - y) * 0.36, y - d * 0.7)).join('');
  const fall = ([q, w]) => { const s = q - x, y0 = far + (H - far) * 0.1, y1 = far + (H - far) * 0.86; return J('M', q - w * 0.46 + s * 0.05, y0, 'H', q + w * 0.46 + s * 0.05, 'L', q + w * 0.62 + s * 0.5, y1, 'H', q - w * 0.62 + s * 0.5, 'Z'); };
  const lx = 150, rx = 1448, k = 0.95, base = 850;
  return `<defs>${glow('g', '#ffc98a', 0.55)}${glow('d', a, 0.75)}${grad('s', [mix(t.bg2, '#1d2350', 0.5), mix(t.bg1, t.brand, 0.25), [rose, 1, 0.74], [mix(mix(a, '#ffe7c4', 0.4), rose, 0.55), 1, 0.95]], `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="${sill}"`)}${grad('l', [[a, 0.5], [a, 0.1]])}${grad('w', [dark(wall, 0.45), mix(wall, a, 0.05)])}<clipPath id="o"><path d="${shape(0, 0)}"/></clipPath></defs>`
    + r(0, 0, W, far, 'url(#w)') + p(shape(56, 0), mix(wall, a, 0.13)) + p(shape(30, 0), mix(wall, a, 0.24)) + `<g clip-path="url(#o)">${r(0, 0, W, sill, 'url(#s)')}${light(800, sill, 760, 240, 'd', 0.55)}`
    + p(J('M', 0, sill - 46, 'C', W * 0.16, sill - 96, W * 0.28, sill - 78, W * 0.42, sill - 40, 'S', W * 0.7, sill - 74, W * 0.82, sill - 92, W, sill - 50, W, sill - 50, 'V', sill, 'H', 0, 'Z'), mix(t.bg2, t.brand, 0.35)) + moon(1348, 262, 32, 145, '#fff3dc', 0.24) + '</g>'
    // a lattice in the foot of each window, a line round it, and the sill
    + p(wins.map(([q, w, y]) => J('M', q - w / 2, y + (sill - y) * 0.76, 'h', w, 'V', sill, 'h', -w, 'Z')).join(''), dark(wall, 0.3), 0.5) + wins.map(([q, w, y], i) => lattice(q, w, y + (sill - y) * 0.76, sill, i ? 4 : 8, mix(wall, a, 0.1), 6)).join('') + l(shape(0, 0), mix(wall, a, 0.45), 4)
    + r(0, sill, W, 14, mix(wall, a, 0.34)) + r(0, sill + 14, W, far - sill - 14, dark(wall, 0.2))
    + carpet({ x, y: 430 }, far, H + 10, x - W, x + W, 250, 1.7, { field: mix(t.brand, t.bg2, 0.62), other: mix(t.brand, t.bg2, 0.4), niche: mix(t.brand, t.bg2, 0.46), line: a, band: mix(t.brand, a, 0.25), strong: 0.34, plain: true })
    + p(wins.map(fall).join(''), 'url(#l)', 0.95)
    + (light(lx, base - 80 * k, 190 * k, 190 * k, 'g') + e(lx, base + 4, 60 * k, 9 * k, t.bg2, 0.6) + oil(lx, base, k, mix(a, '#6a4030', 0.45), true) + e(rx, base + 6, 140 * k, 14 * k, t.bg2, 0.5) + mushaf(rx, base, k * 0.95, mix(wall, a, 0.3), mix(wall, a, 0.48), mix(t.brand, a, 0.2), '#fbe8d6'));
}

// Under the Dome: we stand on the carpet and look up: the ribs of a great dome, its ring of windows with the night in them, a ring of lamps hanging below it.
export function dome(t) {
  const x = W / 2, a = t.accent, ivory = t.bg1, sand = mix(t.bg2, a, 0.2), Rx = 770, Ry = 168, cy = 84, top = -26, far = 792, sp = 590, ap = 318;
  // a point of the dome: q from its foot (0) to its middle (1), at the angle z
  const P = (z, q) => { const k = Math.cos(q * Math.PI / 2) * 0.55 + (1 - q) * 0.45; return [x + Rx * k * Math.cos(z), cy + top * q + Ry * k * Math.sin(z)]; }, ring = q => { const [x1] = P(0, q), [, y1] = P(Math.PI / 2, q), [, y0] = P(-Math.PI / 2, q); return `<ellipse cx="${x}" cy="${n((y0 + y1) / 2)}" rx="${n(x1 - x)}" ry="${n((y1 - y0) / 2)}"`; };
  const ribs = 20, step = 2 * Math.PI / ribs, S = (...z) => z.map(v => J(...P(...v))), low = z => cy + Ry * Math.sin(z) > -30;
  const rib = R(ribs, i => { const z = (i + 0.5) * step; return `M${S([z, 0.2], [z, 0.45], [z, 0.7], [z, 0.88]).join('L')}`; });
  const petals = (q0, q1, w) => R(ribs, i => { const z = i * step, [p0, p1, p2, p3, p4] = S([z, q0], [z - step * w, q0 + (q1 - q0) * 0.3], [z, q1], [z + step * w, q0 + (q1 - q0) * 0.3], [z, q0]); return low(z) ? `M${p0}Q${p1} ${p2}Q${p3} ${p4}Z` : ''; });
  const panes = R(ribs * 2, i => { const z = (i + 0.5) * step / 2, w = step * 0.15; return low(z) ? `M${S([z - w, 0.025], [z - w, 0.1]).join('L')}Q${S([z - w * 0.8, 0.15], [z, 0.165]).join(' ')}Q${S([z + w * 0.8, 0.15], [z + w, 0.1]).join(' ')}L${S([z + w, 0.025])[0]}Z` : ''; });
  // the lamps hang from a ring of brass, on lines that come together under the dome
  const lamps = 18, ly = 146, lx = 690, lr = 48, hang = sd => R(lamps, i => { const z = (i + 0.5) * 2 * Math.PI / lamps, s = Math.sin(z); if ((s > 0) !== (sd > 0)) return ''; const k = 0.29 * (1 + s * 0.26); return `<use href="#la" transform="translate(${n(x + Math.cos(z) * lx)} ${n(ly + s * lr + 78 * k)}) scale(${n(k * 100) / 100})"/>`; });
  const mw = 150, mh = 230;
  return `<defs>${lampGrad(mix(a, '#ffb84a', 0.6))}${glow('gl', '#ffce78', 0.75)}${glow('gw', '#fffaea', 0.95)}${grad('w', [mix(sand, a, 0.1), mix(ivory, sand, 0.35), mix(t.bg2, ivory, 0.3)])}${grad('nt', [[mix(sand, '#7f8fb8', 0.22), 0], [mix(sand, '#7f8fb8', 0.3), 0.34], ['#34437a', 0.72], ['#24315f', 1]], 'gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="250"')}<radialGradient id="d" cy=".42" r=".6"><stop stop-color="${mix(ivory, '#ffffff', 0.75)}"/><stop offset=".55" stop-color="${mix(ivory, t.bg2, 0.5)}"/><stop offset="1" stop-color="${mix(sand, a, 0.16)}"/></radialGradient><g id="la">${e(0, 6, 160, 160, 'url(#gl)')}${l('M-26-54L0-104 26-54M0-78V-190', mix(a, '#5a3a14', 0.3), 5)}${p('M-31-58H31L17-18C54-8 58 34 20 50L29 68H-29L-20 50C-58 34-54-8-17-18Z', 'url(#lm)')}${p('M-31-58H31L27-46H-27ZM-22 48H22L29 68H-29Z', mix(a, '#6a4210', 0.25))}</g></defs>`
    + r(0, 0, W, H, 'url(#w)') + light(x, 560, W * 0.6, 380, 'gw')
    // the arches that carry it, the wall behind them with its mihrab
    + p(arch(x, mw * 2, far, far - mh * 0.55, far - mh), mix(sand, t.brand, 0.3), 0.6) + p(arch(x, mw * 1.66, far, far - mh * 0.54, far - mh * 0.9), mix(sand, ivory, 0.25)) + l(bow(x, mw * 2.14, far - mh * 0.55, far - mh * 1.05) , a, 3, 0.5)
    + cut(J('M', 0, 0, 'H', W, 'V', far, 'H', 0, 'Z') + arch(x, 1100, far, sp, ap) + (arch(20, 400, far, sp, ap + 44) + arch(W - 20, 400, far, sp, ap + 44)), mix(sand, ivory, 0.3)) + l(bow(x, 1100, sp, ap) + bow(x, 1140, sp, ap - 30), a, 3, 0.45)
    + both(W, column(224, 44, sp + 6, far + 30, 'c', mix(sand, a, 0.3)), 'z') + grad('c', [mix(sand, a, 0.22), ivory, mix(sand, a, 0.3)], 'x2="1"').replace(/^/, '<defs>') + '</defs>'
    + ring(-0.035) + ` fill="${mix(sand, a, 0.42)}"/>` + ring(0) + ` fill="${mix(sand, a, 0.12)}"/>` + p(panes, 'url(#nt)') + ring(0.2) + ` fill="url(#d)" stroke="${a}" stroke-width="5" stroke-opacity=".6"/>`
    + p(petals(0.24, 0.62, 0.46), t.brand, 0.16) + l(petals(0.24, 0.62, 0.46), a, 2, 0.4) + l(rib, a, 3, 0.32) + ring(0.66) + ` fill="none" stroke="${a}" stroke-width="3" opacity=".5"/>` + p(petals(0.7, 0.98, 0.4), t.brand, 0.55) + ring(0.93) + ` fill="${mix(ivory, a, 0.3)}"/>`
    + (l(R(8, i => { const z = (i + 0.5) * Math.PI / 4; return J('M', x, cy + top + 8, 'L', x + Math.cos(z) * lx, ly + Math.sin(z) * lr); }), mix(a, '#5a3a14', 0.4), 2, 0.3) + hang(-1) + `<ellipse cx="${x}" cy="${ly}" rx="${lx}" ry="${lr}" fill="none" stroke="${mix(a, ivory, 0.12)}" stroke-width="${7}"/>` + hang(1))
    + carpet({ x, y: 410 }, far, H + 10, x - W * 1.3, x + W * 1.3, 190, 0.74, { field: mix(t.brand, ivory, 0.42), other: mix(t.brand, ivory, 0.25), niche: mix(t.brand, ivory, 0.2), line: '#fff3d6', band: mix(a, ivory, 0.45), strong: 0.6, plain: true });
}

// White Prayer Hall: row behind row of white horseshoe arches, brass lamps in them, a pale carpet; the night is far away at the end.
export function arcades(t) {
  const a = t.accent, shade = mix(t.bg2, t.brand, 0.24), x = W / 2, vy = 560, high = 400, far = vy + high * 0.3, tones = [0.96, 0.72, 0.5, 0.3].map(k => mix(shade, '#ffffff', k));
  // each arcade is one bay, drawn once and set side by side. z: how near it is (1: the front one)
  const bay = (z, i) => {
    const q = 760 * z, w = q * 0.8, base = vy + high * z, sp = vy - 170 * z, ap = sp - q * 0.5, pw = q * 0.13, foot = sp + q * 0.05, h = q / 2 + 0.6, tone = tones[i], stone = mix(tone, a, 0.16), side = q * 0.157;
    return `<g id="b${i}">` + cut(J('M', -h, -400, 'H', h, 'V', foot, 'H', -h, 'Z') + arch(0, w, foot, sp, ap, 'shoe'), tone) + l(bow(0, w * 1.1, foot, ap - q * 0.05, 'shoe'), mix(a, shade, 0.35), Math.max(1.5, 5 * z), 0.55)
      + p(J('M', q / 2 - side, foot, 'h', side * 2, 'v', q * 0.022, 'L', q / 2 + pw * 0.55, foot + q * 0.09, 'h', -pw * 1.1, 'L', q / 2 - side, foot + q * 0.022, 'Z', 'M', q / 2 - pw * 0.8, base, 'v', -pw * 0.3, 'l', pw * 0.28, -pw * 0.3, 'h', pw * 1.04, 'l', pw * 0.28, pw * 0.3, 'v', pw * 0.3, 'Z'), stone) + r(q / 2 - pw / 2, foot + q * 0.09, pw, base - foot - q * 0.09 - pw * 0.55, `url(#c${i})`) + '</g>';
  };
  const row = (z, i) => {
    const q = 760 * z, off = i % 2 ? q / 2 : 0, k = Math.ceil(W / q / 2) + 1, xs = Array.from({ length: 2 * k + 1 }, (_, j) => x + (j - k) * q + off).filter(c => c > -q * 0.7 && c < W + q * 0.5), sp = vy - 170 * z;
    return xs.map(c => `<use href="#b${i}" x="${n(c)}"/>`).join('') + (i > 2 ? '' : `<defs><g id="k${i}">${lamp(0, sp + (i ? 0 : 20), z * 0.95, sp - q * 0.5, mix(a, '#d9962e', 0.5), 'gl')}</g></defs>` + xs.filter(c => c > 0 - q * 0.1 && c < W + q * 0.1 && (i || Math.abs(c - x) > 10)).map(c => `<use href="#k${i}" x="${n(c)}"/>`).join(''));
  };
  return `<defs>${lampGrad(mix(a, '#ffb648', 0.6))}${glow('gl', '#ffcf7a', 0.8)}${grad('n', [mix(shade, '#33407c', 0.55), mix(shade, a, 0.2)])}${tones.map((c, i) => grad('c' + i, [c, mix(c, shade, 0.2), mix(shade, t.brand, 0.22 - i * 0.03)], 'x2="1"')).join('')}${[1, 0.66, 0.44, 0.3].map(bay).join('')}</defs>`
    + r(0, 0, W, far, 'url(#n)') + r(0, far, W, H - far, mix(t.brand, t.bg1, 0.5))
    + carpet({ x, y: vy }, far, H + 10, x - W * 1.6, x + W * 1.6, 300, 1.5, { field: mix(t.brand, t.bg1, 0.52), other: mix(t.brand, t.bg1, 0.4), niche: mix(t.brand, t.bg1, 0.36), line: '#ffffff', band: mix(a, t.bg1, 0.5), strong: 0.6, plain: true })
    + row(0.3, 3) + row(0.44, 2) + row(0.66, 1) + row(1, 0);
}

export function add({ PATTERNS, SCENES, READY }) {
  void PATTERNS;
  for (const [k, name, f] of [['prayerhall', 'Prayer hall at night', hall], ['itikafcorner', 'Curtain and lamp', corner], ['courtrows', 'Rows in the courtyard', court], ['dawnwindows', 'Windows before dawn', dawn], ['domeview', 'Lamps under a dome', dome], ['whitearches', 'White arches', arcades]]) SCENES[k] = { name, make: f };
  READY.push(
    ['tarawih', 'Tarawih Night', 'days', 'dark', '#114744', '#061c1f', '#f3fbf5', '#ffc56e', '#8e3440', 'plain', 0, 'prayerhall'],
    ['itikaf', "I'tikaf Corner", 'days', 'dark', '#5a3524', '#1f100b', '#fff6e8', '#f7bf74', '#5d7a5e', 'plain', 0, 'itikafcorner'],
    ['courtyardnight', 'Courtyard Tarawih', 'days', 'dark', '#2f3678', '#0d1036', '#f7f5ff', '#ffc987', '#8f4668', 'plain', 0, 'courtrows'],
    ['beforefajr', 'Before Fajr', 'days', 'dark', '#4a4570', '#1b1932', '#fff7f2', '#f7bfa0', '#7a4f74', 'plain', 0, 'dawnwindows'],
    ['underdome', 'Under the Dome', 'days', 'light', '#fdf4e0', '#f1dab0', '#3a2212', '#95591c', '#2f7070', 'plain', 0, 'domeview'],
    ['whitehall', 'White Prayer Hall', 'days', 'light', '#f8f6fa', '#d9d8e8', '#25233f', '#87561a', '#56619a', 'plain', 0, 'whitearches'],
  );
}
