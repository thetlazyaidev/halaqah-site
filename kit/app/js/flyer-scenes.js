// The scenes of the themes that are named after an event, drawn for a flyer (1080 x 1080 or 1080 x 1920), so that whoever sees the flyer for a second knows the occasion.
// flyer-art.js fetches this file only for a flyer in such a theme. The slide of the same theme is another picture (themes-nights.js, themes-days.js).
// The teacher: the words come first. Designs stand near them, in the corners, along the edges, at the top and the foot, never right behind them.
// And: an example shows an idea, it is not a pattern to copy. A flyer shows its theme's own scene at its real size: no miniature building, nothing invented. Three of them fill the page as one place (place, below).
// FLYER: scene -> [ground, pieces, floor]. ground (t, W, H): the page itself, soft colours only, all that is ever behind words. pieces (t, W, H, { lone, top, side }): what stands on it, on a clear page:
// nothing between 140 and 940 across, but at the very top (100 high). lone: the format has a moon of its own; top: words stand high up; side: they come close to this edge (-1 left, 1 right).
// floor (t, W, H) => [how high, how high in the middle, its drawing, 'over' when it stands before the pieces]: what lies along the foot; it slides down where words reach low.
// FRONT: the small things that stand before a card, in the corners. Never people, animals or writing. Safari 16: no ?? and no ?. here.
import { mix } from './themes.js';
import { random } from './scenes.js';
import { R, J, p, l, e, r, at, n, grad, glow, dark, light, moon, starry, arch, bow, lamp, lampGrad, both, column, carpet, curtain, lattice, bedding, mushaf, oil } from './masjid-art.js';
import { courtCorner, hallAisle } from './flyer-places.js';
import { sides, sidesGround, sidesFloor, campL, campR, shore, shoreGround, shoreFloor, pass, cloths, luggage } from './hajj-art.js';

const U = (W, H, tall) => (H > W * 1.4 ? tall : 1), down = (W, H, ...c) => `<defs>${grad('s', c)}</defs>` + r(0, 0, W, H, 'url(#s)');
// A strip of prayer carpet along the foot, its niches pointing away from us. high: how much of the page it takes.
const strip = (t, W, H, high, w, c, more) => { const x = W / 2, far = H - high; return [high + 4, high, carpet({ x, y: far - high * 2.6 }, far, H + 10, x - W * 0.75, x + W * 0.75, w, 1.5, Object.assign({ plain: true, strong: 0.6 }, c)) + r(0, far - 4, W, 6, c.edge) + (more || '')]; };
// Stars, but none inside the round of the moon.
const away = (stars, x, y, q) => stars.replace(/M(-?\d+) (-?\d+)h0/g, (m, a, b) => (Math.hypot(a - x, b - y) < q ? '' : m));
const wall = t => mix(t.bg1, t.bg2, 0.35);

// A whole place, drawn to its real size from edge to edge: [its ground, the place, no floor, { veil, cap }]. It is painted once; flyer-art.js (aPlace) lays it under the words very faintly (veil: how much of it;
// cap: no spot there is brighter, on a dark theme, or darker, on a light one, than this colour) and clearly at the page's two sides and along its foot.
const place = (view, veil, cap, base) => [base, view, 0, { veil, cap }];

export const FLYER = { tents: [sidesGround, sides, sidesFloor], whitecloth: [shoreGround, shore, shoreFloor] };
// Hajj Season: from high on a pass: the bare mountains on both sides, and far below the valley with its many small tents, the road going down to it (hajj-art.js).
FLYER.hajj = place(pass, 0.3, t => mix(t.bg1, t.brand, 0.26), (t, W, H) => down(W, H, mix(t.bg1, '#ffffff', 0.35), mix(t.bg1, '#fff6dd', 0.6), mix(t.bg2, t.bg1, 0.3)));

// The sky over a masjid, for the two formats that show one from outside (Domes, Great dome) in a theme that is a room.
FLYER.outside = [(t, W, H) => {
  const night = t.tone === 'dark', low = night ? mix(t.bg2, t.accent, 0.35) : mix(t.bg2, t.accent, 0.22);
  return `<defs>${glow('h', t.accent, 0.4)}</defs>` + down(W, H, night ? mix(t.bg2, '#0a1230', 0.5) : t.bg1, night ? mix(t.bg1, '#1a2a5a', 0.35) : mix(t.bg1, t.bg2, 0.5), low) + e(W / 2, H * 0.72, W * 0.8, H * 0.34, 'url(#h)');
}, (t, W, H) => {
  const next = random(41), c = t.tone === 'dark' ? '#fff6dc' : t.accent;
  return `<defs>${glow('m', c, 0.35)}</defs>` + R(70, () => { const x = next() * W, y = next() * H * 0.6, q = 1 + next() * 2.4; return e(x, y, q, q, c, 0.25 + next() * 0.6); }) + e(W * 0.86, 150, 190, 190, 'url(#m)') + moon(W * 0.86, 150, 54, -25, c);
}];

// Tarawih Night: we stand in the hall, under one of its arches, the rows of the carpet before us; the lamps hang in FRONT.
FLYER.prayerhall = [(t, W, H) => `<defs>${glow('g', t.accent, 0.16)}</defs>` + down(W, H, dark(wall(t), 0.32), mix(wall(t), t.accent, 0.03), dark(wall(t), 0.3)) + light(W / 2, H * 0.36, W * 0.66, H * 0.42, 'g'), (t, W, H) => {
  const u = U(W, H, 1.45), a = t.accent, x = W / 2, w = W - 116, sp = 400 * u, ap = 16 * u, stone = mix(wall(t), a, 0.42);
  return `<defs>${grad('c', [mix(wall(t), a, 0.42), mix(wall(t), a, 0.16), dark(wall(t), 0.4)], 'x2="1"')}${grad('k', [dark(wall(t), 0.62), dark(wall(t), 0.4)])}</defs>`
    + p(`M0 0H${W}V${n(sp)}H0Z` + arch(x, w, sp, sp, ap), 'url(#k)', 'fill-rule="evenodd"') + p(arch(x, w, sp, sp, ap) + arch(x, w - 34, sp, sp, ap + 26), mix(wall(t), a, 0.3), 'fill-rule="evenodd"') + l(bow(x, w + 22, sp, ap - 16), a, 3, 0.7)
    + both(W, column(36, 50, sp, H - 26 * u, 'c', stone), 'y');
}, (t, W, H) => { const u = U(W, H, 1.45), a = t.accent, red = q => mix(t.brand, t.bg2, q); return strip(t, W, H, 112 * u, 180 * u, { field: red(0.4), other: red(0.1), niche: red(0.05), line: a, band: mix(a, t.brand, 0.4), edge: mix(a, t.bg2, 0.35) }); }];

// I'tikaf Corner: a place of one's own in the masjid: a curtain gathered to one side under a carved beam, a wooden pillar on the other; blanket, mushaf and lamp are in FRONT.
FLYER.itikafcorner = [(t, W, H) => { const q = mix(t.bg1, t.bg2, 0.35); return `<defs>${glow('g', '#ffb45e', 0.3)}</defs>` + down(W, H, dark(q, 0.3), q, dark(q, 0.12)) + light(W * 0.9, H - 150, W * 0.95, H * 0.62, 'g'); }, (t, W, H, { side }) => {
  const u = U(W, H, 1.5), slim = side < 0, a = t.accent, wood = mix(t.bg1, '#8a5a34', 0.45), cloth = mix(t.brand, '#ffffff', 0.06), beam = 58 * u, rod = 84 * u, tie = H * 0.62, foot = H - 44 * u, shade = dark(cloth, 0.55), pale = mix(cloth, a, 0.6);
  return `<defs>${grad('u', [mix(cloth, a, 0.24), cloth, dark(cloth, 0.3)], 'x2="1"')}${grad('c', [mix(wood, a, 0.35), wood, dark(wood, 0.55)], 'x2="1"')}</defs>`
    + l(`M0 ${n(rod)}H${W}`, mix(wood, a, 0.4), 9)
    + curtain(-30, slim ? 72 : 168 * u, rod + 6, -24, slim ? 60 : 84, tie, 5, 'u', shade, pale) + curtain(-24, slim ? 60 : 84, tie - 4, -30, slim ? 80 : 128, foot, 4, 'u', shade, pale)
    + p(J('M', -10, tie - 16, 'Q', 50, tie + 14, 92, tie - 12, 'V', tie + 10, 'Q', 50, tie + 38, -10, tie + 12, 'Z'), mix(a, wood, 0.25)) + p(J('M', 80, tie, 'q', 16, 34, 6, 78, 'h', -22, 'q', 8, -44, 2, -74, 'Z'), mix(a, wood, 0.12))
    + l(R(slim ? 3 : 4, i => J('M', 6 + i * (slim ? 36 : 48 * u), rod - 12, 'v', 26)), mix(a, wood, 0.3), 5)
    + r(0, 0, W, beam, dark(wood, 0.35)) + p(R(Math.ceil(W / 80) + 1, i => J('M', i * 80 - 40, beam / 2, 'l', 26, -beam * 0.32, 26, beam * 0.32, -26, beam * 0.32, 'Z')), mix(wood, a, 0.4), 0.6) + r(0, beam, W, 8, mix(wood, a, 0.45), 0.9)
    + column(W - 38, 52, 118 * u, H - 18 * u, 'c', mix(wood, a, 0.3));
}, (t, W, H) => {
  const u = U(W, H, 1.5), a = t.accent, back = mix(t.bg1, t.bg2, 0.35), floor = H - 92 * u;
  return [92 * u, 92 * u, `<defs>${glow('g', '#ffc474', 0.55)}</defs>`
    + r(0, floor, W, H - floor, mix(mix(t.brand, t.bg2, 0.62), back, 0.2)) + r(0, floor, W, 6, mix(back, a, 0.35), 0.8) + p(R(Math.ceil(W / 60) + 1, i => J('M', i * 60 - 30, floor + 24 * u, 'l', 18, -11, 18, 11, -18, 11, 'Z')), a, 0.28) + l(`M0 ${n(floor + 48 * u)}H${W}`, a, 3, 0.35) + light(W - 120 * u, floor + 40 * u, 420, 90 * u, 'g', 0.7)];
}];

// Courtyard Tarawih: the court itself, as wide and as high as it is, its lit arcades running away on both sides (flyer-places.js).
FLYER.courtrows = place(courtCorner, 0.28, t => mix(mix(t.bg1, t.brand, 0.42), t.accent, 0.12), (t, W, H) => down(W, H, t.bg2, mix(t.bg1, t.bg2, 0.4), mix(t.bg1, t.brand, 0.28)));

// Before Fajr: the first light in the tall windows on both sides; it falls on the carpet. The lamp, turned low, and the mushaf are in FRONT.
FLYER.dawnwindows = [(t, W, H) => `<defs>${glow('g', mix(t.accent, '#e58a8a', 0.35), 0.24)}</defs>` + down(W, H, dark(wall(t), 0.42), wall(t), mix(wall(t), t.accent, 0.07)) + light(0, H * 0.62, W * 0.62, H * 0.5, 'g') + light(W, H * 0.62, W * 0.62, H * 0.5, 'g'), (t, W, H, { lone, side }) => {
  const u = U(W, H, 1.5), a = t.accent, q = wall(t), x = side ? 10 : 40, w = 150, y0 = 210 * u, y1 = H - 270 * u, sp = y0 + 150, rose = mix(mix(a, '#e58a8a', 0.4), t.bg1, 0.15), mid = y0 + (y1 - y0) * 0.72;
  const win = p(arch(x, w + 48, y1 + 14, sp, y0 - 44), mix(q, a, 0.16)) + p(arch(x, w + 20, y1 + 14, sp, y0 - 18), mix(q, a, 0.3)) + p(arch(x, w, y1, sp, y0), 'url(#d)')
    + p(J('M', x - w / 2, y1 - 60, 'q', w * 0.3, -44, w * 0.6, -20, 't', w * 0.4, -18, 'V', y1, 'H', x - w / 2, 'Z'), mix(t.bg2, t.brand, 0.35)) + lattice(x, w, mid, y1, 3, mix(q, a, 0.12), 6) + l(arch(x, w, y1, sp, y0), mix(q, a, 0.55), 4) + r(x - w / 2 - 30, y1, w + 60, 16, mix(q, a, 0.42));
  return `<defs>${grad('d', [mix(t.bg2, '#1d2350', 0.5), mix(t.bg1, t.brand, 0.25), [rose, 1, 0.72], [mix(a, '#ffe7c4', 0.45), 1, 0.95]])}</defs>`
    + both(W, win, 'z') + (lone ? '' : moon(W - 34, y0 + 128 * u, 24, 145, '#fff3dc', 0.3));
}, (t, W, H) => {
  const u = U(W, H, 1.5), a = t.accent, q = wall(t), high = 116 * u, far = H - high, c = k => mix(t.brand, t.bg2, k), fall = J('M', -60, far + 8, 'H', 130, 'L', 330 * u, H, 'H', 60, 'Z', 'M', W + 60, far + 8, 'H', W - 130, 'L', W - 330 * u, H, 'H', W - 60, 'Z');
  return strip(t, W, H, high, 176 * u, { field: c(0.55), other: c(0.3), niche: c(0.34), line: a, band: mix(t.brand, a, 0.3), edge: mix(q, a, 0.4) }, `<defs>${grad('l', [[a, 0.55], [a, 0.12]])}</defs>` + p(fall, 'url(#l)', 0.8));
}];

// Under the Dome: the foot of the great dome over our heads, with its ring of windows and the night in them; the lamps hang from it (FRONT), the carpet is at our feet.
FLYER.domeview = [(t, W, H) => `<defs>${glow('g', '#fffdf4', 0.9)}</defs>` + down(W, H, mix(t.bg2, t.bg1, 0.45), mix(t.bg1, t.bg2, 0.25), mix(t.bg1, t.bg2, 0.6)) + light(W / 2, H * 0.4, W * 0.72, H * 0.5, 'g'), (t, W, H, { top }) => {
  const u = U(W, H, 1.6), a = t.accent, sand = mix(t.bg2, a, 0.22), x = W / 2, Rx = 830, Ry = (top ? 150 : 200) * u, cy = -62 * u, bays = 44, step = 2 * Math.PI / bays, P = (z, k) => J(x + Rx * k * Math.cos(z), cy + Ry * k * Math.sin(z)), ring = (k, f, more) => `<ellipse cx="${x}" cy="${n(cy)}" rx="${n(Rx * k)}" ry="${n(Ry * k)}" fill="${f}"${more || ''}/>`;
  const list = Array.from({ length: bays / 2 }, (_, i) => (i + 0.5) * step), pane = (z, h, k0, k1, m) => `M${P(z - h, k0)}L${P(z - h, m)}Q${P(z - h * 0.8, k1 + 0.012)} ${P(z, k1)}Q${P(z + h * 0.8, k1 + 0.012)} ${P(z + h, m)}L${P(z + h, k0)}Z`, panes = list.map(z => pane(z, step * 0.33, 0.985, 0.76, 0.83)).join('');
  return `<defs>${grad('n', ['#4a5a94', '#26346a'])}<radialGradient id="d"><stop stop-color="#fffdf6"/><stop offset=".7" stop-color="${mix(t.bg1, t.bg2, 0.4)}"/><stop offset="1" stop-color="${sand}"/></radialGradient></defs>`
    + ring(1.075, dark(sand, 0.1), ' opacity=".35"') + ring(1.05, mix(sand, a, 0.35)) + ring(1.025, mix(t.bg1, sand, 0.35)) + p(panes, 'url(#n)') + l(panes, a, 3, 0.7)
    + ring(0.735, 'url(#d)', ` stroke="${a}" stroke-width="5"`) + p(list.map(z => `M${P(z, 0.71)}Q${P(z - step * 0.55, 0.58)} ${P(z, 0.36)}Q${P(z + step * 0.55, 0.58)} ${P(z, 0.71)}Z`).join(''), t.brand, 0.3) + l(list.map((z, i) => `M${P(i * step, 0.72)}L${P(i * step, 0.2)}`).join(''), a, 2.5, 0.45);
}, (t, W, H) => { const u = U(W, H, 1.45), a = t.accent, k = q => mix(t.brand, t.bg1, q); return strip(t, W, H, 112 * u, 180 * u, { field: k(0.36), other: k(0.2), niche: k(0.14), line: '#fff3d6', band: mix(a, t.bg1, 0.45), edge: mix(a, t.bg1, 0.3) }); }];

// White Prayer Hall: the hall itself: plain white horseshoe arches on round white columns, row behind row, lamps in the openings (flyer-places.js).
FLYER.whitearches = place(hallAisle, 0.3, t => mix('#ffffff', mix(t.brand, t.accent, 0.5), 0.26), (t, W, H) => `<defs>${glow('g', '#ffffff', 1)}</defs>` + down(W, H, mix(t.bg2, '#ffffff', 0.6), mix(t.bg2, '#ffffff', 0.78), mix(t.bg2, '#ffffff', 0.6)) + light(W / 2, H * 0.46, W * 0.8, H * 0.62, 'g'));

// Iftar: the last light over low hills; the table with the dates and the coffee stands ready, lanterns are lit (FRONT).
FLYER.iftartable = [(t, W, H) => `<defs>${glow('g', '#ff9a50', 0.38)}</defs>` + down(W, H, dark(t.bg1, 0.35), t.bg1, mix(t.bg2, t.bg1, 0.35), mix(t.bg2, '#a04a34', 0.3)) + light(0, H * 0.94, W * 0.6, H * 0.36, 'g') + light(W, H * 0.94, W * 0.6, H * 0.36, 'g'), (t, W, H) => {
  const u = U(W, H, 1.5), y = H - 92 * u, black = dark(mix(t.bg2, t.bg1, 0.4), 0.45), b = y, lit = '#ffc476', tower = (x, h, w) => J('M', x - w / 2, H, 'V', b - h, 'h', -w * 0.25, 'v', -w * 0.3, 'h', w * 0.25, 'v', -w * 0.9, 'Q', x - w * 0.4, b - h - w * 1.9, x, b - h - w * 2.5, 'Q', x + w * 0.4, b - h - w * 1.9, x + w / 2, b - h - w * 1.2, 'v', w * 0.9, 'h', w * 0.25, 'v', w * 0.3, 'h', -w * 0.25, 'V', H, 'Z');
  const dome = (x, h, w) => J('M', x - w / 2, H, 'V', b - h, 'h', w * 0.08, 'C', x - w * 0.62, b - h - w * 0.42, x - w * 0.2, b - h - w * 0.56, x, b - h - w * 0.8, 'C', x + w * 0.2, b - h - w * 0.56, x + w * 0.62, b - h - w * 0.42, x + w * 0.42, b - h, 'h', w * 0.08, 'V', H, 'Z');
  return starry(random(9), W, H * 0.4, 50, '#ffe8c8')
    + p(tower(66, 330 * u, 24) + dome(0, 180 * u, 120) + dome(W - 4, 210 * u, 150) + tower(W - 98, 250 * u, 20), black) + l(J('M', 66, b - 300 * u, 'v', 16, 'M', W - 98, b - 226 * u, 'v', 14, 'M', 22, b - 120 * u, 'v', 26, 'M', W - 34, b - 130 * u, 'v', 28), lit, 9, 'stroke-linecap="round"');
}, (t, W, H) => {
  const h = 92 * U(W, H, 1.5), y = H - h, c = mix(mix(t.bg2, '#6a3a22', 0.5), '#000000', 0.12);
  return [h, h, r(0, y, W, h, c) + r(0, y, W, 9, mix(c, t.accent, 0.4)) + l(R(3, i => J('M', 0, y + h * (0.3 + i * 0.26), 'H', W)), dark(c, 0.3), 3, 0.4), 'over'];
}];

// Eid: paper stars and crescents on strings, long in the two corners and short over the words, and a table with sweets and tea (FRONT).
FLYER.sweets = [(t, W, H) => `<defs>${glow('g', '#fffaf0', 0.95)}</defs>` + down(W, H, mix(t.bg1, '#ffffff', 0.3), mix(t.bg1, t.bg2, 0.35), mix(t.bg2, t.bg1, 0.35)) + light(W / 2, H * 0.4, W * 0.7, H * 0.44, 'g'), (t, W, H) => {
  const u = U(W, H, 1.5), thread = mix(t.accent, t.ink, 0.3), hues = [t.accent, dark(t.brand, 0.08), mix(t.accent, '#f0a050', 0.6)], z = 27 * u, rope = q => (8 + 60 * 4 * q * (1 - q)) * u;
  const star = (x, yy) => J('M', x, yy - z) + R(8, j => { const a = -Math.PI / 2 + (j + 0.5) * Math.PI / 4, b = a + Math.PI / 8; return J('L', x + Math.cos(a) * z * 0.6, yy + Math.sin(a) * z * 0.6, x + Math.cos(b) * z, yy + Math.sin(b) * z); }) + 'Z';
  const half = R(6, i => { const q = (i + 0.66) / 6.4, x = -20 + (W / 2 + 20) * q, y0 = rope(q), d = [150, 66, 56, 26, 10, 14][i] * u, c = hues[i % 3], yy = y0 + d + z; return l(J('M', x, y0, 'v', d), thread, 2.4 * u, 0.75) + (i % 2 ? moon(x, yy, z, -35, c, 0.42) : p(star(x, yy), c)); });
  return both(W, l(J('M', -20, 8 * u, 'Q', W / 4 - 10, 128 * u, W / 2, 8 * u), thread, 3 * u) + half, 'z');
}, (t, W, H) => {
  const u = U(W, H, 1.5), h = 104 * u, y = H - h;
  return [h + 3, h, `<defs>${grad('c', ['#fffaf2', mix(t.bg2, t.accent, 0.16)])}</defs>` + r(0, y, W, h, 'url(#c)') + l(`M0 ${n(y)}H${W}`, mix(t.bg2, t.accent, 0.4), 5) + p(R(Math.ceil(W / 90) + 1, i => J('M', i * 90 - 45, y + 24 * u, 'q', 45, 44 * u, 90, 0, 'v', 10 * u, 'q', -45, 44 * u, -90, 0, 'Z')), t.accent, 0.4)];
}];

// Ketupat: rice pouches woven of young palm leaf hang on their strands from the top (FRONT); palm leaves come in at the foot, a faint weave is behind the words.
const ketupat = (t, x, y, s, turn, end) => { const a = mix(t.accent, '#a8c850', 0.45), b = mix(a, '#f6f2b0', 0.62), d = dark(t.accent, 0.3), c = 6, z = 20; let up = '', down = ''; for (let i = 0; i < c; i++) for (let j = 0; j < c; j++) { const X = (i - j) * z, Y = (i + j - c + 1) * z, q = J('M', X, Y - z, 'L', X + z, Y, X, Y + z, X - z, Y, 'Z'); if ((i + j) % 2) up += q; else down += q; } return at(x, y, `${s}) rotate(${turn}`, (end ? l('M0-120V-1200', mix(d, a, 0.4), 5) : '') + p('M0-118C-16-150-44-150-52-176C-24-176-8-156 0-128C8-156 24-176 52-176C44-150 16-150 0-118ZM-8 112C-22 150-14 190-34 236C-8 214 4 160 4 112ZM8 112C14 156 34 180 30 226C48 196 34 146 20 108Z', mix(a, b, 0.3)) + p('M0-126L126 0 0 126-126 0Z', d) + p(up, a) + p(down, b) + l('M0-126L126 0 0 126-126 0Z', d, 4)); };
const palm = (t, x, y, s, turn, c) => at(x, y, `${s}) rotate(${turn}`, l('M0 0Q160-60 420 10', c, 7) + p(R(11, i => { const q = 40 + i * 34, y0 = -30 * Math.sin(q / 420 * 3), z = 120 - Math.abs(i - 5) * 9; return J('M', q, y0, 'q', 40, -z * 0.35, 66, -z, 'q', -56, z * 0.3, -66, z, 'M', q, y0, 'q', 46, z * 0.3, 74, z, 'q', -60, -z * 0.4, -74, -z, 'Z'); }), c));
FLYER.leafpouches = [(t, W, H) => `<defs>${glow('g', '#fffef2', 0.95)}</defs>` + down(W, H, mix(t.bg1, '#ffffff', 0.35), mix(t.bg1, t.bg2, 0.3), mix(t.bg1, t.bg2, 0.8)) + light(W / 2, H * 0.42, W * 0.7, H * 0.46, 'g'), (t, W, H, { side }) => {
  const u = U(W, H, 1.4), L = side < 0 ? 0.6 : 1, Q = side > 0 ? 0.6 : 1, c = [mix(t.accent, t.bg2, 0.5), mix(t.accent, t.bg2, 0.22), mix(t.accent, '#a8c850', 0.25)];
  return palm(t, -40, H - 250 * u, 0.62 * u * L, -62, c[0]) + palm(t, W + 40, H - 330 * u, 0.62 * u * Q, 236, c[0]) + palm(t, -60, H - 90 * u, 0.86 * u * L, L < 1 ? -56 : -36, c[1]) + palm(t, W + 50, H - 150 * u, 0.7 * u * Q, 214, c[1]) + (L < 1 ? '' : palm(t, -50, H + 26 * u, 0.9 * u, -13, c[2]));
}];

// New Moon: the thin moon in the clear evening, and low at the foot the masjid and the houses that have lit their lamps (FRONT).
FLYER.newcrescent = [(t, W, H) => `<defs>${glow('g', '#f0a07a', 0.2)}</defs>` + down(W, H, dark(t.bg1, 0.4), t.bg1, dark(mix(t.bg1, t.bg2, 0.7), 0.12), dark(mix(t.bg2, t.brand, 0.2), 0.26)) + light(W / 2, H, W * 0.8, H * 0.26, 'g'), (t, W, H, { lone }) => {
  const u = U(W, H, 1.5), next = random(31), mx = W - 112 * u, my = 108 * u, q = 66 * u;
  return `<defs>${glow('g', t.accent, 0.42)}</defs>` + away(starry(next, W, H * 0.55, 80, '#fff'), mx, my, q * 1.2)
    + (lone ? '' : light(mx, my, q * 2, q * 2, 'g') + e(mx, my, q, q, mix(t.bg1, t.accent, 0.16), 0.55) + moon(mx, my, q, 38, '#fffbe2', 0.17));
}, (t, W, H) => {
  const u = U(W, H, 1.5), black = dark(mix(t.bg1, t.bg2, 0.5), 0.52);
  const hill = (a, b, c) => J('M', 0, H - a, 'C', W * 0.2, H - a - 26 * u, W * 0.32, H - b, W * 0.5, H - b, 'S', W * 0.8, H - c - 30 * u, W, H - c, 'V', H, 'H', 0, 'Z');
  return [246 * u, 84 * u, `<defs>${glow('h', '#ffb488', 0.34)}</defs>` + light(W / 2, H - 50 * u, W * 0.6, 80 * u, 'h') + p(hill(210 * u, 84 * u, 180 * u), mix(black, t.brand, 0.42)) + p(hill(130 * u, 54 * u, 116 * u), mix(black, t.brand, 0.18)) + p(hill(52 * u, 30 * u, 46 * u), black), 'over'];
}];

// ---------- what stands or hangs in front ----------
// [side: -1 left, 1 right, its width, its height, its drawing, 'up' for what hangs]. A standing thing is drawn round the middle of its foot, a hanging one round the middle of the page's edge above it.
// flyer-art.js (inFront) finds the size, and leaves one out where words are.
const cup = (x, s, c, tea) => at(x, 0, s, e(0, 0, 34, 7, '#ffffff', 0.8) + p('M-19-70C-20-46-10-40-12-28C-14-14-14-6-10-2H10C14-6 14-14 12-28C10-40 20-46 19-70Z', tea) + p('M-22-84C-22-50-11-42-13-28C-15-14-15-6-10-2H10C15-6 15-14 13-28C11-42 22-50 22-84Z', '#ffffff', 0.35) + l('M-22-84H22', '#ffffff', 3, 0.9));
const pot = (x, s, c) => at(x, 0, s, p('M-46 0C-62-30-56-66-34-92C-24-104-24-116-26-128H26C24-116 24-104 34-92C56-66 62-30 46 0Z', c) + p('M-34-92C-58-104-64-132-98-146C-90-124-88-84-52-56ZM-28-128C-22-154-8-160 0-178C8-160 22-154 28-128Z', c) + l('M30-116C78-128 92-60 50-34', c, 11) + e(0, -182, 6, 7, c) + p('M10-124C10-108 12-98 22-86C40-62 42-30 30-4H42C58-32 50-66 32-90C24-102 22-112 24-124Z', '#ffffff', 0.28) + l('M-34-90H34M-50-24H50', dark(c, 0.4), 4, 0.6));
const dates = t => { const wood = mix('#c98a3c', t.accent, 0.4), next = random(4), one = (x, y, r, k) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(r)})">${e(0, 0, 27, 14.5, mix('#4a1c10', '#a8582a', k))}${l('M-15-5Q0-11 15-6', '#e8a868', 3.5, 0.6)}</g>`; return e(0, 2, 150, 13, '#000', 0.35) + [[4, -74], [3, -98], [2, -120], [1, -138]].map(([c, y], i) => R(c * 2 - 1, j => one((j - c + 1) * 34 + (i % 2) * 6, y + next() * 8, next() * 60 - 30, next()))).join('') + p('M-146-84C-140-30-96-12-60-10L-66 0H66L60-10C96-12 140-30 146-84C80-62-80-62-146-84Z', wood) + p('M40-14C96-20 132-44 140-80C112-70 90-68 70-66C74-40 60-24 40-14Z', '#fff2cc', 0.25) + l('M-140-66C-80-44 80-44 140-66', dark(wood, 0.35), 5, 0.6); };
const cakes = t => { const hues = [mix(t.brand, '#ffffff', 0.35), mix(t.accent, '#ffffff', 0.45), '#f3d489', '#fff4e0'], china = mix('#ffffff', t.accent, 0.1); return e(0, 3, 120, 11, t.ink, 0.25) + [[5, -92], [4, -128], [3, -162], [2, -194], [1, -224]].map(([c, y], i) => R(c, j => { const x = (j - (c - 1) / 2) * 50, h = hues[(i * 2 + j) % 4]; return e(x, y, 27, 24, dark(h, 0.12)) + e(x - 2, y - 3, 23, 19, h) + e(x - 7, y - 10, 7, 4.5, '#ffffff', 0.7); })).join('') + p('M-152-78C-120-46-60-40-18-38C-16-24-20-12-54 0H54C20-12 16-24 18-38C60-40 120-46 152-78Z', china) + p('M18-38C60-40 120-46 152-78H60C52-54 40-44 18-38Z', t.accent, 0.2) + l('M-152-78H152', mix(china, t.accent, 0.5), 5); };
const biscuits = t => at(-62, 0, 1, p('M-92-14C-70 2 70 2 92-14Z', mix('#ffffff', t.accent, 0.12)) + e(0, -15, 92, 11, mix('#ffffff', t.accent, 0.04)) + moon(-36, -34, 27, 100, '#dca860', 0.6) + moon(34, -34, 27, 82, '#e6b872', 0.6) + moon(0, -52, 27, 92, '#eec68a', 0.6));
// Lamps on their chains: [x, how low, size] each.
const hang = (side, w, h, a, list) => [side, w, h, list.map(([x, y, s]) => lamp(x, y, s, 0, a, 'g')).join(''), 'up'];
export const DEFS = t => glow('g', t.tone === 'dark' ? t.accent : '#ffcf7a', t.tone === 'dark' ? 0.5 : 0.4) + lampGrad(t.tone === 'dark' ? t.accent : mix(t.accent, '#ffb648', 0.6));
export const FRONT = {
  prayerhall: t => [hang(-1, 170, 236, t.accent, [[4, 166, 0.82]]), hang(1, 170, 236, t.accent, [[-4, 166, 0.82]])],
  itikafcorner: t => { const back = mix(t.bg1, t.bg2, 0.3), wood = mix(t.bg1, '#8a5a34', 0.45); return [[-1, 420, 150, bedding(-8, -10, 0.82, t.brand, mix('#ecdcc2', back, 0.12), mix(t.accent, '#8a4a2a', 0.45), back)],
    [1, 400, 150, e(-10, 2, 180, 12, '#000', 0.4) + mushaf(-54, 0, 1, mix(wood, t.accent, 0.2), mix(wood, t.accent, 0.42), mix(t.brand, t.accent, 0.2), '#fff4dc') + light(134, -80, 150, 150, 'g') + oil(134, 0, 0.95, mix(t.accent, '#7a4420', 0.35))]]; },
  dawnwindows: t => { const q = mix(t.bg1, t.bg2, 0.55); return [[-1, 170, 150, e(0, 2, 60, 9, '#000', 0.4) + light(0, -80, 170, 170, 'g') + oil(0, 0, 1, mix(t.accent, '#6a4030', 0.45), true)], [1, 300, 135, e(0, 3, 140, 12, '#000', 0.4) + mushaf(0, 0, 1, mix(q, t.accent, 0.3), mix(q, t.accent, 0.5), mix(t.brand, t.accent, 0.2), '#fbe8d6')]]; },
  domeview: t => { const a = mix(t.accent, '#d9962e', 0.35); return [hang(-1, 200, 262, a, [[-44, 196, 0.62], [44, 132, 0.52]]), hang(1, 200, 262, a, [[-44, 132, 0.52], [44, 196, 0.62]])]; },
  tents: t => [[-1, 430, 185, campL(t)], [1, 390, 160, campR(t)]],
  whitecloth: t => [[-1, 350, 150, cloths(t, 0, 0, 1)], [1, 360, 190, luggage(t, 0, 0, 1)]],
  iftartable: t => [[-1, 310, 165, dates(t)], [1, 290, 200, e(0, 2, 130, 11, '#000', 0.35) + pot(-24, 1, mix(t.accent, '#d8a040', 0.4)) + cup(98, 0.95, t.accent, '#b8602a')], hang(1, 230, 280, t.accent, [[50, 208, 0.74], [-58, 128, 0.52]])],
  sweets: t => [[-1, 320, 255, cakes(t)], [1, 310, 110, biscuits(t) + cup(108, 1.15, t.accent, '#a8452c')]],
  leafpouches: t => [[1, 330, 240, e(0, 2, 160, 11, t.ink, 0.25) + p('M-160-8C-90-30 90-30 160-8C90 10-90 10-160-8Z', dark(t.accent, 0.15)) + at(-62, -70, 1, ketupat(t, 0, 0, 0.6, 12)) + at(66, -68, 1, ketupat(t, 0, 0, 0.6, -10)) + ketupat(t, 4, -116, 0.6, 4)],
    [-1, 250, 300, ketupat(t, -52, 182, 0.6, -3, true) + ketupat(t, 62, 98, 0.5, 5, true), 'up'], [1, 250, 300, ketupat(t, 52, 178, 0.6, 4, true) + ketupat(t, -60, 86, 0.48, -5, true), 'up']],
  newcrescent: t => [[-1, 330, 210, village(t)]],
};
// A masjid with its lamps lit and a few houses beside it, dark before the evening sky.
function village(t) {
  const black = dark(mix(t.bg1, t.bg2, 0.5), 0.6), house = (x, w, h) => J('M', x, 6, 'V', -h, 'h', w, 'V', 6, 'Z');
  return p(house(70, 46, 44) + house(112, 50, 62) + house(-164, 40, 40), mix(black, t.brand, 0.22)) + at(-38, 0, 1.06, p('M-92 4V-52H-70C-92-96-40-116-26-140C-12-116 40-96 18-52H92V4ZM-28-164H-24V-138H-28ZM104 4V-150H98V-158H104V-176L114-196L124-176V-158H130V-150H124V4Z', black) + p('M-78 0V-22A9 9 0 0 1-60-22V0ZM-36 0V-28A11 11 0 0 1-14-28V0ZM10 0V-22A9 9 0 0 1 28-22V0ZM52 0V-22A9 9 0 0 1 70-22V0ZM110-158H118V-174H110Z', '#ffd58a', 0.95)) + l('M92-24v10M134-40v10M146-20v10M-146-20v9', '#ffd58a', 8);
}
