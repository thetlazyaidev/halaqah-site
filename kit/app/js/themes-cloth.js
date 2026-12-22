// Ready themes, part CLOTH: books and cloth (14 themes, group 'book'). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals or any living figure, never writing. The middle of a scene (x 280..1320, y 150..720) stays faint or empty.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. No Math.random (random(seed) gives the same picture every time).
//   In add(): R many, E one for each of a list, P path, S line, C circle, K circle in the middle, B box, G group, L stroke, I a named piece, U its copy,
//   M moved, X scaled, T a repeating fill, Z a strip of it, F a flower of n petals, both: left side and its mirror image, veil: calms the drawing
//   under the line of words at the top, half: one in the middle of a tile and one on each corner.
//   For a place: Y a shape from its corners, V an oval, o its strength, u a named fade as a fill; lin, fade (one colour), ramp (two colours) make the
//   named fades; ray a path of light, glow a lamp or the sun, floor a floor or table from y down, folds the dark lines of hanging cloth, cut: only inside d.
//   Every theme is a small place whose one thing stands, hangs or lies somewhere, with light from one side. Strength 0: pattern plain.
import { mix, ngon, tile } from './themes.js';
import { W, H, n1, star, random } from './scenes.js';

export function add({ PATTERNS, SCENES, READY }) {
  const R = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const P = (d, f = 'none', a = '') => `<path d="${d}" fill="${f}" ${a}/>`;
  const C = (x, y, r, f = 'none', a = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${f}" ${a}/>`;
  const B = (y, h, f, x = 0, w = W, a = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${a}/>`;
  const G = (a, s) => `<g ${a}>${s}</g>`;
  const L = (c, w, a = '') => `stroke="${c}" stroke-width="${w}" ${a}`, S = (d, ...a) => P(d, 'none', L(...a)), round = 'stroke-linecap="round"';
  const E = (list, f) => list.map(f).join('');
  const D = s => `<defs>${s}</defs>`, I = (id, s) => D(G(`id="${id}"`, s));
  const M = (x, y, s, k = 1, r = 0, l = Math.abs(k)) => G(`transform="translate(${n1(x)} ${n1(y)}) rotate(${r}) scale(${k} ${l})"`, s);
  const U = (id, ...a) => M(a[0], a[1], `<use href="#${id}"/>`, ...a.slice(2));
  const T = (id, w, h, s, a = '') => D(`<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" ${a}>${s}</pattern>`);
  const K = (...a) => C(0, 0, ...a), X = (...a) => M(0, 0, ...a);
  const F = (n, l, w, c, o = 0, a = '') => P(R(n, i => {
    const p = (o + (i * 360) / n) * Math.PI / 180, q = (x, y) => `${n1(x * Math.cos(p) - y * Math.sin(p))} ${n1(x * Math.sin(p) + y * Math.cos(p))} `;
    return `M0 0C${q(w, -l * 0.35)}${q(w, -l * 0.8)}${q(0, -l)}C${q(-w, -l * 0.8)}${q(-w, -l * 0.35)}0 0`;
  }), c, a);
  const both = s => I('si', s) + U('si', 0, 0) + U('si', W, 0, -1);
  const four = (s, id) => E([0, s], x => U(id, x, 0) + U(id, x, s)), half = (s, f) => I('a', f) + U('a', s / 2, s / 2) + four(s, 'a');
  const theme = (line, op, pn, pattern, sn, scene) => {
    const k = line[0], make = f => t => f(t.accent, t.brand, t.bg1, t.bg2, mix(t.bg2, '#000000', 0.32));
    PATTERNS[k] = { name: pn, make: make(pattern) }; SCENES[k] = { name: sn, make: make(scene) };
    READY.push([...line.slice(0, 2), 'book', ...line.slice(2), op ? k : 'plain', op, k]);
  };
  const cream = '#fff3dc';
  const leaf = c => P('M0 0C-6 -60 40 -112 116 -104C146 -100 150 -66 124 -62C132 -80 108 -86 88 -72C62 -54 44 -10 0 0Z', c) + S('M6 -12C16 -56 52 -88 104 -92', cream, 3);
  const vine = (c, f) => S('M0 0C6 -46 74 -56 78 -14C80 14 40 20 36 -8', c, 3) + E([[20, -42, -46], [77, -20, 50], [52, 12, 160]], ([x, y, r]) => M(x, y, P('M0 0C4 -16 20 -22 32 -16C24 -12 20 -8 20 -2C26 -4 32 -2 36 4C24 10 8 8 0 0Z', c), 0.8, r)) + M(40, -12, F(5, 13, 6, f) + K(3, c));
  const u = id => `url(#${id})`, o = a => `opacity="${a}"`, Y = (p, f, a = 1) => `<polygon points="${p}" fill="${f}" ${o(a)}/>`;
  const V = (x, y, r, q, f, a = 1) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${q}" fill="${f}" ${o(a)}/>`;
  const stops = l => E(l, ([p, c, a]) => `<stop offset="${p}" stop-color="${c}" stop-opacity="${a}"/>`);
  const lin = (id, l, a = 'x2="0" y2="1"') => D(`<linearGradient id="${id}" ${a}>${stops(l)}</linearGradient>`);
  const fade = (id, c, a, z, x) => lin(id, [[0, c, a], [1, c, z]], x), ramp = (id, a, z, x) => lin(id, [[0, a, 1], [1, z, 1]], x);
  const ray = (id, c, a, z, p, x) => fade(id, c, a, z, x) + Y(p, u(id));
  const glow = (x, y, r, c, a, l = 1) => D(`<radialGradient id="g${x}">${stops([[0, c, a], [0.4, c, a * 0.45], [1, c, 0]])}</radialGradient>`) + V(x, y, r, r * l, u('g' + x));
  const folds = (x, w, q, k, l) => lin('f', l.map((a, i) => [n1(i * 100 / (l.length - 1)) + '%', k, a]), `gradientUnits="userSpaceOnUse" x1="${x}" x2="${x + w}" y1="0" y2="${q}"`);
  const floor = (y, a, z) => ramp('t', a, z) + B(y, H - y, u('t')), cut = (d, s) => D(`<clipPath id="u"><path d="${d}"/></clipPath>`) + G('clip-path="url(#u)"', s);
  const veil = (g, a) => fade('ve', g, a, 0) + B(0, 130, u('ve'));

  theme(['suzani', 'Suzani', 'light', '#fcf2e1', '#ecd2b6', '#33141f', '#a5384a', '#50678f'], 0,
    'Round embroidered flowers', (c, b, g) => tile(132, 132, half(132, F(4, 47, 6, b, 45) + F(12, 27, 5, c) + K(16, g) + F(6, 14, 4, b))),
    'Embroidery in its hoop', (c, b, g, d) => {
      const w = '#a87b50', rose = mix(c, g, 0.45), linen = mix(g, d, 0.3);
      return ray('w', '#fff', 0.85, 0, '0 90 250 150 700 780 330 780 0 420', 'x2="1" y2=".6"') + floor(780, mix(d, w, 0.5), mix(d, w, 0.85)) + Y('330 780 700 780 860 900 420 900', '#fff', 0.3)
      + V(1300, 842, 290, 26, '#5a3020', 0.25) + P('M1100 700C1090 780 1040 826 930 862C1060 886 1230 888 1370 836Z', linen) + S('M1112 740C1100 800 1050 842 990 860', mix(linen, w, 0.4), 5)
      + C(1526, 836, 28, c) + S('M1504 822Q1530 816 1548 836M1500 838Q1524 830 1540 856', rose, 3)
      + I('l', leaf('#8b8c55')) + M(1290, 640, K(196, mix(g, '#ffffff', 0.5)) + E([20, 110, 200, 290], a => X(M(98, -104, F(8, 26, 8, rose) + K(8, c)) + U('l', 60, -136, 0.5, 40) + U('l', 150, -20, 0.5, 120, -0.5), 1, a))
      + F(16, 122, 20, rose) + F(16, 100, 17, c) + K(66, g) + F(8, 58, 15, b, 22.5) + F(8, 48, 11, rose) + K(17, c) + K(196, 'none', L(w, 20)) + B(-222, 28, w, -14, 28));
    });

  theme(['ikat', 'Ikat Silk', 'dark', '#532a76', '#1f0b32', '#fbf4ff', '#dcb878', '#9a72c4'], 0.06,
    'Feathered silk zigzags', c => {
      const r = random(5), up = y => R(24, i => `V${Math.round(y + Math.abs(i - 11.5) * 4 + r() * 9)}h${y % 2 ? -4 : 4}`), z = y => P(`M0 ${y}${up(y)}${up(y + 15)}z`, c);
      return tile(96, 128, z(-14) + z(114) + z(50));
    },
    'Hanging silk', (c, b, g, d, k) => {
      const at = (u, v) => [1330 - 125 * v * v + 18 * Math.sin(v * 6) + (240 + 150 * v * v) * u, v * H + Math.sin(u * 22 + 1) * (9 + 9 * v) + 30 * u];
      const band = (n, f, a, z) => 'M' + E([...Array(n * 2).keys()], i => (i ? 'L' : '') + (i < n ? f(i, a) : f(n * 2 - 1 - i, z)).map(Math.round).join(' ')) + 'z';
      const strip = (a, z, f, o) => P(band(16, (i, u) => at(u, i / 13 - 0.1), a, z), f, `opacity="${o}"`);
      const zig = (v, h, f, o) => P(R(5, j => band(41, (i, e) => at(i / 40, j * 0.25 - 0.2 + e + Math.abs(((i / 20) % 1) - 0.5) * 0.2 + (i % 2) * 0.009), v, v + h)), f, `opacity="${o}"`);
      return strip(-0.12, 1.1, k, 0.16) + strip(-0.06, 1.05, k, 0.22) + strip(0, 1, mix(g, b, 0.26), 1) + zig(0, 0.12, b, 0.32) + zig(0.035, 0.05, b, 0.45) + zig(0.18, 0.008, c, 0.6)
      + folds(1290, 300, 28, k, [0.4, 0, 0.45, 0.75, 0.1, 0, 0.35, 0.8, 0.2, 0, 0.5, 0.7, 0.05, 0.4]) + strip(0, 1, u('f'), 0.8) + fade('h', k, 0, 0.5) + strip(0, 1, u('h'), 0.9);
    });

  const steps = (n, at) => R(4, q => R(2 * n + 2, i => { let x = n + 0.5 - (i >> 1), y = (i >> 1) + (i % 2) - 0.5; for (let j = 0; j < q; j++) [x, y] = [-y, x]; return (q + i ? 'L' : 'M') + at(x, y); })) + 'z';
  theme(['kilim', 'Kilim', 'dark', '#5b2a34', '#260d11', '#fff6ec', '#f2b67c', '#b0563a'], 0,
    'Stepped diamonds', c => tile(160, 160, half(160, E([[7, 9, 'none'], [4, 7, c]], ([n, k, f]) => P(steps(n, (x, y) => `${x * k} ${y * k}`), f, f === c ? '' : L(c, 2))))),
    'Rug in evening light', (c, b, g, d, k) => {
      const at = (u, v) => { const s = 1 / (2.14 - v * 0.0285); return `${Math.round(800 + u * 34 * s)} ${Math.round(430 + 545 * s)} `; };
      const box = (a, e, f, z) => Y(at(-a, e) + at(a, e) + at(a, 40 - e) + at(-a, 40 - e), f, z), dia = (n, u, v, f, z = 1) => P(steps(n, (x, y) => at(u + x, v + y)), f, o(z));
      const red = '#8c3527', wine = '#4a1620', gold = mix(red, c, 0.35);
      return floor(651, mix(d, b, 0.32), d)
      + box(21, -0.5, k, 0.5) + S(R(34, i => `M${at(i * 1.21 - 20, 0)}v-7`), c, 2, o(0.5)) + box(20, 0, red) + box(18.6, 1.4, wine) + box(16.6, 3.4, gold) + box(16.1, 3.9, red)
      + E([[-11.5, 9], [11.5, 9], [-11.5, 31], [11.5, 31]], a => dia(3, ...a, wine, 0.75) + dia(1.5, ...a, c, 0.4)) + E([[14, wine], [12, gold], [9, red], [7, wine], [4, c, 0.6]], ([n, ...f]) => dia(n, 0, 20, ...f))
      + ray('b', c, 0.42, 0.05, '0 120 0 400 470 900 1130 900 800 659 560 659', 'x2="1" y2="1"') + ray('p', '#ffd9a0', 0.5, 0.12, '560 659 800 659 1130 900 470 900');
    });

  theme(['ebru', 'Ebru Marbling', 'light', '#f4f2ec', '#d3dade', '#1d2c40', '#3f6d8c', '#b4685c'], 0,
    'Combed paper', (c, b) => tile(96, 96, R(7, i => P(`M0 ${120 - i * 24}${'q8 44 16 0'.repeat(6)}V-60H0z`, [c, cream, '#dfa038', b][i % 4]))),
    'Marbling tray', (c, b, g, d) => {
      const r = random(12), w = '#a98c74', wood = mix(w, '#5c4030', 0.45), foam = '#f8f3e8', cols = [mix(c, g, 0.3), foam, mix(c, g, 0.62), mix(b, g, 0.4), foam, '#d9b98c', mix(c, g, 0.5)];
      const drop = ([x, y, s]) => { const a = r() * 6; return E(cols, (f, i) => Y(R(27, j => { const t = j * Math.PI / 13.5, z = s * (1 - i / 7.4) * (1 + 0.2 * Math.sin(3 * t + a + i * 0.35) + 0.12 * Math.sin(5 * t + a * 2 - i * 0.3)); return `${Math.round(x + z * Math.cos(t))} ${Math.round(y + z * Math.sin(t) * 0.36)} `; }), f)); };
      return ray('w', '#fff', 0.95, 0.1, '1600 90 1600 430 1130 700 620 700 1290 130', 'x1="1" x2="0" y2=".8"') + floor(700, mix(d, w, 0.55), mix(d, w, 0.95)) + Y('620 700 1130 700 840 900 180 900', '#fff', 0.22)
      + Y('150 762 860 762 960 900 10 900', wood, 0.3) + Y('176 734 854 734 930 886 42 886', wood)
      + cut('M206 752H824L880 868H92Z', B(740, 140, cols[2]) + E([[250, 770, 170], [700, 850, 210], [480, 800, 190], [840, 760, 120], [230, 872, 150]], drop)) + Y('640 752 800 752 620 868 380 868', '#fff', 0.24)
      + E([[1064, 762, 0.9, c], [1190, 806, 1.15, b], [1330, 756, 0.8, '#d09a4c']], ([x, y, s, f]) => M(x, y, V(0, 34, 52, 11, wood, 0.35) + P('M-46 -8C-44 24 -24 36 0 36S44 24 46 -8Z', mix(g, w, 0.4)) + V(0, -8, 46, 14, g) + V(0, -8, 38, 11, mix(f, g, 0.18)), s))
      + S('M1392 846L1560 800', wood, 9) + S('M1392 846L1356 858', c, 13, round);
    });

  const og = 'M0 -230C24 -180 78 -176 100 -128C146 -104 146 -40 158 0C146 40 146 104 100 128C78 176 24 180 0 230C-24 180 -78 176 -100 128C-146 104 -146 40 -158 0C-146 -40 -146 -104 -100 -128C-78 -176 -24 -180 0 -230Z';
  theme(['binding', 'Leather Binding', 'dark', '#6e3018', '#2a1109', '#fff1dc', '#dfb25a', '#5f7434'], 0.13,
    'Stamped knots', c => tile(84, 84, G(`fill="none" ${L(c, 1.4)}`, half(84, E([0, 90], r => X('<path d="M-13 0C-13 -9 -4 -9 0 0S13 9 13 0S4 -9 0 0S-13 9 -13 0Z"/>', 1, r))) + '<path d="M12 30L30 12M54 72L72 54M12 54L30 72M54 12L72 30"/>')),
    'Tooled book cover', (c, b, g, d, k) => {
      const gold = L(c, 4);
      const lobes = 'M0 0H330C322 34 286 26 270 56C236 50 222 74 214 100C178 96 160 120 158 152C122 154 102 178 100 214C74 222 50 236 56 270C26 286 34 322 0 330Z';
      return I('l', vine(c, c)) + I('c', P(lobes, k, gold) + X(S(lobes, c, 2), 0.9) + U('l', 22, 50, 1, 18) + U('l', 118, 62, 0.8, 0) + U('l', 50, 116, -0.8, -90)) + I('h', P(og, k, gold))
      + T('s', 40, 40, M(20, 20, F(4, 18, 8, 'none', 45, L(c, 1.8)) + K(2.5, c)) + P('M-4 20l4 -5l4 5l-4 5zM36 20l4 -5l4 5l-4 5z', c))
      + P('M0 0H1600V900H0ZM20 84V880H1580V84Z', k) + P('M20 84H1580V880H20ZM60 124V840H1540V124Z', u('s'), 'opacity=".75"') + E([[20, 4], [28, 1.5], [60, 4], [70, 1.5]], ([x, w]) => B(x + 64, 836 - 2 * x, 'none', x, W - 2 * x, L(c, w)))
      + E([1, -1], y => U('c', 70, 482 - y * 348, 0.45, 0, y * 0.45) + U('c', 1530, 482 - y * 348, -0.45, 0, y * 0.45) + M(800, 482 - y * 255, P('M0 0C10 -20 34 -24 30 -48C26 -66 8 -66 0 -82C-8 -66 -26 -66 -30 -48C-34 -24 -10 -20 0 0Z', k, L(c, 3)), 0.9, 0, y * 0.9))
      + G('opacity=".2"', U('h', 800, 482, 1, 0, 1.13) + R(8, i => U('l', 800, 482, 1.2, i * 45)));
    });

  theme(['maghribpage', 'Maghrib Page', 'light', '#fbf0d6', '#e2c99a', '#33230f', '#8d5a1e', '#4d6f73'], 0,
    'Linked knotwork', (c, b, g, d) => tile(80, 80, D('<path id="o" fill="none" d="M-50 -21V21L-21 50H21L50 21V-21L21 -50H-21ZM35 -36l10 10M36 35l-10 10M-35 36l-10 -10M-36 -35l10 -10"/>') + G(L(c, 10), four(80, 'o')) + G(L(mix(g, d, 0.5), 7), four(80, 'o')) + I('s', star(0, 0, 8, 22, 0.7, `fill="${b}"`)) + four(80, 's')),
    'Book on its stand', (c, b, g, d) => {
      const w = '#7d5130', sun = '#fffaf0', ivory = mix(g, sun, 0.55), gold = '#c39443', inner = 'M-34 6C-90 -20 -190 -26 -296 -6L-326 86C-210 66 -100 70 -34 98Z';
      return fade('w', sun, 0.95, 0.15) + P('M150 587V280C150 200 210 185 255 156C300 208 360 262 360 332V639Z', u('w')) + ray('b', sun, 0.5, 0, '255 156 360 600 560 830 1100 760', 'x2="1" y2=".7"')
      + floor(812, mix(d, w, 0.28), mix(d, w, 0.6)) + V(800, 886, 480, 34, '#4a2c14', 0.28)
      + both(P('M400 750L800 900H680L396 768Z', w) + M(800, 730, P('M0 12C-60 -28 -190 -34 -322 -8L-370 130C-226 102 -74 112 0 160Z', mix(d, w, 0.35)) + P('M0 0C-60 -40 -190 -46 -318 -22L-362 116C-226 88 -74 98 0 146Z', ivory)
      + S(inner, mix(ivory, gold, 0.55), 11) + S(inner, ivory, 5, 'stroke-dasharray="9 7"') + G('transform="matrix(1 -.06 -.2 .5 -186 36)"', K(62, mix(ivory, gold, 0.3)) + star(0, 0, 8, 54, 0.7, `fill="${gold}" ${o(0.6)}`) + star(0, 0, 8, 38, 0.72, `fill="${b}" ${o(0.55)}`) + F(8, 24, 6, ivory))))
      + S('M800 732V874', mix(d, w, 0.5), 3) + glow(800, 780, 420, sun, 0.35, 0.4);
    });

  theme(['lapis', 'Lapis and Gold', 'dark', '#1d3b86', '#0a1440', '#f5f7ff', '#efc068', '#c9765a'], 0,
    'Curling stems', (c, b) => tile(208, 124, I('a', vine(c, b)) + U('a', 4, 72) + U('a', 108, 102, 1, 0, -1) + U('a', 108, -22, 1, 0, -1)),
    'Doors standing open', (c, b, g, d) => {
      const warm = '#ffcf88', arch = 'M188 900V280C188 170 480 160 800 92C1120 160 1412 170 1412 280V900';
      return glow(800, 740, 640, c, 0.42, 0.72) + floor(780, mix(d, c, 0.42), d) + ray('p', warm, 0.6, 0.08, '752 780 848 780 1130 900 470 900') + glow(801, 740, 150, warm, 0.5) + P('M758 780V728C758 704 784 696 800 682C816 696 842 704 842 728V780Z', warm, o(0.6))
      + P(arch + 'H1600V0H0V900Z', mix(d, g, 0.35)) + S(arch, c, 3, o(0.8)) + I('v', vine(c, mix(c, b, 0.4))) + ramp('s', mix(g, d, 0.45), g, '')
      + both(P('M0 0L188 104V776L0 900Z', u('s')) + E(['M18 40L170 122V760L18 862Z', 'M30 62L158 132V750L30 840Z'], (q, i) => S(q, c, 3 - i * 2, o(0.7))) + G(o(0.62), R(5, i => G(`transform="matrix(1 -.1 0 1 ${48 + (i % 2) * 6} ${232 + i * 128})"`, '<use href="#v"/>'))) + C(172, 470, 7, c));
    });

  theme(['album', 'Mughal Album', 'light', '#fdeae6', '#ecc9c3', '#40201f', '#96652a', '#5f8470'], 0.12,
    'Gold flecks', (c, b) => { const r = random(21), p = () => 8 + r() * 184; return tile(200, 200, R(20, i => `<polygon points="${ngon(p(), p(), 3 + (i % 3), 2 + r() * 4, r() * 90)}" fill="${i % 5 ? c : b}"/>`)); },
    'Album page', (c, b, g, d) => {
      const p = mix('#cf7f86', d, 0.25), e = mix(b, d, 0.4), m = mix(d, c, 0.12), gold = '#c79a55';
      return P('M0 0H1600V900H0ZM78 82V816H1522V82Z', m) + fade('w', '#fff', 0.6, 0, 'x2="1" y2="1"') + B(82, 734, u('w'), 78, 1444) + E([[78, 5, gold], [89, 1.6, p]], ([x, w, f]) => B(x + 4, H - 2 * x - 8, 'none', x, W - 2 * x, L(f, w)))
      + E([['p', F(7, 27, 9, p) + F(7, 15, 5, g) + K(5, c)], ['q', F(5, 29, 13, mix(p, g, 0.35)) + F(5, 17, 6, p, 36) + K(5, gold)], ['r', F(5, 17, 6, mix(g, p, 0.3)) + K(4, gold)], ['l', F(1, 34, 8, e)]], a => I(...a))
      + both(S('M790 860C740 840 690 878 640 858S540 842 492 860S390 872 340 852S220 846 170 860S60 860 44 790S22 700 36 640S46 560 34 500S26 420 38 360S44 280 34 220S30 150 38 100', e, 3)
      + E([715, 858, 612, 846, 492, 862, 372, 848, 262, 860, 150, 846, 38, 726, 30, 610, 42, 500, 32, 398, 40, 290, 32, 190, 38, 108], (x, i, l) => { const y = l[i + 1], v = i > 11; return i % 2 ? '' : U('l', x + (v ? 4 : 30), y + (v ? 44 : 4), 0.8, v ? 40 : -60) + U('qrpr'[(i / 2) % 4], x, y, 1.05, i * 20); }))
      + U('p', 800, 858, 1.3) + veil(g, 0.55);
    });

  const cone = 'M0 0C-46 0 -66 -38 -58 -80C-48 -134 0 -146 46 -190C34 -150 62 -120 62 -70C62 -28 40 0 0 0Z';
  theme(['paisley', 'Paisley', 'dark', '#642446', '#230a1a', '#fff0f4', '#eda766', '#7f5f9e'], 0,
    'Leaning leaf cones', c => tile(96, 160, I('a', S(cone, c, 6) + M(4, -62, F(6, 32, 12, c))) + U('a', 26, 72, 0.32) + U('a', 74, 152, -0.32)),
    'Folded shawls', (c, b, g, d, k) => {
      const w = '#6b3a34', teal = '#3d6f78', plum = '#8a3566', dim = mix(plum, d, 0.45), fall = 'M1066 600C1062 580 1080 566 1104 566H1330C1352 566 1364 580 1362 600L1372 900H1052Z';
      const roll = ([x, y, l, h, f]) => B(y, h, mix(f, d, 0.3), x, l, `rx="${h / 2}" ${L(c, 1.5, 'stroke-opacity=".35"')}`);
      return M(W, 0, glow(1500, 560, 520, c, 0.5) + ramp('s', mix(w, k, 0.5), mix(w, c, 0.25), '') + B(712, 26, u('s'), 930, 670) + E([[990, 652, 430, 60, teal], [1008, 594, 396, 58, b], [1026, 540, 360, 54, plum]], roll)
      + I('c', P(cone, mix(plum, c, 0.42)) + X(P(cone, dim), 0.86, 0, 0.88) + M(2, -16, P(cone, 'none', L(c, 4, `stroke-dasharray=".1 10" ${round}`)), 0.68) + S('M2 -26V-96', teal, 4) + E([40, 66], y => M(2, -y, F(3, 26, 7, teal, 60))) + M(2, -102, F(6, 16, 6, c)))
      + P(fall, mix(plum, d, 0.12)) + cut(fall, U('c', 1146, 830, 1.02) + U('c', 1290, 760, 0.86) + M(1290, 870, F(8, 34, 10, mix(plum, c, 0.4)) + K(8, teal)) + B(850, 8, c, 1040, 340, o(0.6)))
      + folds(1060, 310, 0, k, [0.6, 0, 0.3, 0, 0.45, 0.1, 0, 0.4, 0, 0.55]) + P(fall, u('f'), o(0.75))
      + glow(1501, 640, 130, '#ffe0a8', 0.75) + P('M1470 712C1450 690 1466 668 1482 660H1518C1534 668 1550 690 1530 712Z', mix(w, k, 0.35)) + P('M1500 656C1482 636 1496 622 1500 598C1506 622 1518 636 1500 656Z', '#ffe0a8'), -1, 0, 1);
    });

  theme(['kaftan', 'Ottoman Kaftan', 'dark', '#7c1c30', '#29070f', '#fffaf4', '#eebf7c', '#4d5c8c'], 0,
    'Balls and waves', c => tile(132, 132, I('a', E([[0, -11], [-11, 8], [11, 8]], a => C(...a, 8, c))) + I('b', P('M-32 -4C-20 -20 -10 -14 0 -4S20 8 32 -8C22 14 10 14 0 6S-20 -6 -32 -4Z', c)) + U('a', 33, 33) + U('a', 99, 99) + E([[99, 33], [33, 99]], ([x, y]) => U('b', x, y - 8) + U('b', x, y + 10))),
    'Robe in its niche', (c, b, g, d, k) => {
      const silk = '#8f2136', tint = a => mix(silk, c, a), arch = 'M1146 830V330C1146 200 1282 170 1370 96C1458 170 1594 200 1594 330V830', rod = 'M1168 556H1572';
      const body = 'M1206 538H1334L1370 580L1406 538H1534V618H1462C1464 690 1482 750 1500 802H1240C1258 750 1276 690 1278 618H1206Z';
      return ramp('n', mix(g, k, 0.45), mix(g, c, 0.4)) + P(arch, u('n'), L(c, 2.5)) + glow(1370, 620, 330, c, 0.38, 1.1) + floor(830, mix(d, c, 0.25), d) + ray('p', c, 0.5, 0, '1180 830 1560 830 1420 900 820 900')
      + S('M1186 556L1370 96L1554 556', tint(0.6), 4) + S(rod, k, 20, round) + S(rod, tint(0.8), 13, round)
      + I('m', P(og, tint(0.42)) + X(P(og, mix(silk, d, 0.45)), 0.9) + X(P(og, tint(0.14)), 0.72) + F(6, 110, 26, tint(0.45)))
      + P(body, silk) + cut(body, R(27, i => U('m', 1192 + (i % 9) * 44.5, 570 + (i % 9 % 2 + (i / 9 | 0) * 2) * 94, 0.25)) + folds(1240, 260, 0, k, [0, 0.6, 0.1, 0.45, 0, 0.45, 0.1, 0.6, 0]) + B(538, 270, u('f'), 1190, 360, o(0.7)))
      + S('M1334 538L1370 580L1406 538M1370 580V800M1209 538V618M1531 538V618M1242 799H1498', c, 5);
    });

  theme(['batik', 'Batik', 'dark', '#66482a', '#20130a', '#fffbf0', '#f3bd77', '#51618f'], 0,
    'Four ovals', c => tile(84, 84, G(`fill="none" ${L(c, 1.5)}`, R(4, i => M(42, 42, '<ellipse cx="29" rx="24" ry="14"/><ellipse cx="29" rx="17" ry="8"/><path d="M22 0h3M33 0h3"/>', 1, 45 + i * 90)) + E([0, 84], x => C(x, 0, 5) + C(x, 84, 5)) + C(42, 42, 4))),
    'Cloth on bamboo', (c, b, g, d, k) => {
      const w = '#a87a48', tan = mix(g, c, 0.38), deep = mix(d, g, 0.2), cloth = 'M112 566Q250 580 388 566L396 846Q250 862 104 846Z', pole = (x, y, a, l) => M(x, y, B(-8, 16, u('m'), 0, l), 1, a);
      return fade('b', c, 0.4, 0.02, 'x1="1" x2="0" y2=".9"') + R(4, i => Y(`1600 ${110 + i * 120} 1600 ${176 + i * 120} ${860 - i * 40} 800 ${700 - i * 60} 800`, u('b'), 0.8 - i * 0.12)) + floor(800, mix(d, g, 0.6), d)
      + ramp('m', mix(w, c, 0.4), mix(w, k, 0.4)) + pole(74, 566, 90, 320) + pole(426, 566, 90, 320) + pole(34, 566, 0, 432)
      + I('c', P('M2 92C-8 58 10 42 26 32C38 24 40 14 32 2C56 10 62 36 44 52C28 66 12 68 2 92Z', tan))
      + T('w', 62, 124, B(0, 94, deep) + B(94, 30, mix(b, d, 0.45)) + U('c', 4, 0, 0.94) + U('c', -58, 0, 0.94) + B(92, 3, tan) + B(121, 3, tan) + P('M10 108l10 -7l10 7l-10 7zM41 108l10 -7l10 7l-10 7z', tan), 'patternTransform="translate(0 40) rotate(-38)"')
      + P(cloth, u('w')) + cut(cloth, B(816, 60, deep, 90, 400) + B(820, 4, tan, 90, 400) + folds(104, 290, 24, k, [0.6, 0.05, 0.4, 0, 0.5, 0.15, 0, 0.45, 0.1, 0.55]) + B(560, 300, u('f'), 90, 400, o(0.75)))
      + glow(760, 850, 120, '#ff9a4a', 0.6, 0.7) + P('M716 850C718 880 734 890 760 890S802 880 804 850Z', mix(k, w, 0.2)) + V(760, 850, 44, 11, mix(w, k, 0.4)) + V(760, 850, 36, 8, '#ffb868') + S('M772 848L838 780', w, 7);
    });

  theme(['songket', 'Songket Gold', 'dark', '#43205c', '#150824', '#fdf1fb', '#f2c465', '#a0568c'], 0,
    'Flower in a diamond', c => tile(96, 96, half(96, F(8, 18, 5, c)) + S('M48 0L96 48L48 96L0 48Z', c, 2) + S('M48 8L88 48L48 88L8 48Z', c, 1.2, 'stroke-dasharray="3 3"')),
    'Cloth on the loom', (c, b, g, d, k) => {
      const w = '#5c2f2c', silk = '#5e1f56', gold = mix(silk, c, 0.72), pale = mix(silk, c, 0.45), cloth = 'M96 716H1504L1560 872H40Z', beam = (y, h) => B(y, h, u('m'), 20, 1560);
      return glow(180, 520, 620, c, 0.4) + lin('z', [[0, c, 0.04], [0.6, c, 0.1], [1, c, 0.5]], 'gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="110" y2="716"') + S(R(71, i => `M${n1(142 + i * 18.8)} 112L${100 + i * 20} 716`), u('z'), 2)
      + I('v', X(F(8, 56, 15, gold) + F(8, 34, 9, silk, 22.5) + K(11, silk) + K(7, c), 1, 0, 0.62)) + I('w', X(F(4, 22, 7, pale, 45), 1, 0, 0.6)) + P(cloth, silk)
      + cut(cloth, R(6, i => U('v', 176 + i * 250, 793 + (i % 2) * 8, 1 + (i % 2) * 0.12) + U('w', 301 + i * 250, 742) + U('w', 301 + i * 250, 848)))
      + fade('q', k, 0, 0.6, '') + P(cloth, u('q')) + ramp('m', mix(w, c, 0.35), mix(w, k, 0.5)) + beam(698, 20) + beam(862, 38) + beam(88, 24) + both(B(80, 820, mix(w, k, 0.2), 14, 36));
    });

  const sew = (w, h, f, cols) => G('fill="none" stroke-width=".84" stroke-dasharray=".84 .16"', E(cols, (c, k) => {
    let d = '';
    for (let y = 0; y < h; y++) for (let x = 0, n; x < w; x += n || 1) { n = 0; while (x + n < w && f(x + n, y) === k) n++; if (n) d += `M${x} ${y + 0.5}h${n}`; }
    return `<path d="${d}" stroke="${c}"/>`;
  }));
  const rose = (x, y) => { const a = Math.abs(x), b = Math.abs(y), p = Math.max(a, b), q = Math.min(a, b); return p === q ? (p > 4 ? -1 : p ? 1 : 2) : !q ? (p < 3 ? 1 : -1) : p - q < 5 && q < 5 ? 0 : -1; };
  const tree = (x, y) => { x = Math.abs(x); return y < 0 || y > 15 ? -1 : y > 12 ? (x && (y < 15 || x > 3) ? -1 : 0) : x > [0, 1, 1, 2, 2, 3, 3, 4, 4, 4, 3, 3, 2][y] ? -1 : (x + y) % 4 || !y ? 3 : 1; };
  theme(['tatreez', 'Tatreez', 'dark', '#2b1719', '#0c0606', '#fdf1ec', '#d9675c', '#8c2830'], 0.07,
    'Stitched stars and trees', c => tile(126, 126, X(sew(42, 42, (x, y) => ((y > 20) !== (x > 20) ? tree((x % 21) - 10, (y % 21) - 2) : rose((x % 21) - 10, (y % 21) - 10)), [c, c, c, c]), 3)),
    'Stitched corner stars', (c, b, g) => I('q', M(-20.5, -20.5, sew(41, 41, (x, y) => {
      x = Math.abs(x - 20); y = Math.abs(y - 20);
      const p = Math.max(x, y), q = Math.min(x, y), e = p - q, d = Math.min(q, e, 10 - q, 10 - e);
      return d >= 0 ? (d > 2 ? 1 : d ? 0 : 2) : Math.abs(p - 16) + Math.min(q, Math.abs(q - 16)) < 4 ? 2 : -1;
    }, [b, mix(b, c, 0.28), mix(g, b, 0.55)]))) + E([[0, 0], [W, 0], [0, H], [W, H]], ([x, y]) => U('q', x ? W - 74 : 74, y ? H - 74 : 74, 8)) + veil(g, 0.4));

  const medal = (c, b) => K(38, 'none', L(b, 2)) + star(0, 0, 8, 34, 0.62, `fill="${c}" ${L(b, 1.6)}`) + K(10, 'none', L(b, 2)) + K(4, b);
  theme(['ajrak', 'Ajrak', 'dark', '#33457f', '#111838', '#f8f3ec', '#f0a070', '#a5463c'], 0,
    'Printed star rounds', (c, b) => tile(96, 96, M(48, 48, medal(c, b)) + I('a', F(4, 24, 8, c, 45, L(b, 1.4)) + K(4, b)) + four(96, 'a') + E([0, 96], x => C(x, 48, 4, b) + C(48, x, 4, b))),
    'Awning by the river', (c, b, g, d, k) => {
      const awn = 'M0 0H1600V126C1420 176 1140 206 800 200S190 172 0 118Z', blue = mix(g, d, 0.55), pale = mix(blue, c, 0.42), sun = '#ffd9a8';
      return lin('y', [[0, b, 0], [0.6, b, 0.45], [1, c, 0.8]]) + B(300, 430, u('y')) + glow(330, 722, 420, '#ffc890', 0.7, 0.7) + C(330, 716, 46, sun) + P('M0 706C150 676 300 700 470 712S800 690 1010 704S1400 660 1600 690V740H0Z', mix(d, b, 0.42))
      + lin('t', [[0, mix(b, c, 0.45), 1], [0.35, mix(g, b, 0.35), 1], [1, d, 1]]) + B(732, 168, u('t')) + S('M282 748H384M246 766H400M300 786H362M262 808H420', sun, 5, round + ' ' + o(0.55)) + P('M0 846C300 800 620 868 900 860S1400 820 1600 850V900H0Z', k) + both(Y('36 110 44 110 52 872 40 872', mix(k, b, 0.18)))
      + I('q', F(8, 16, 5, pale)) + T('b', 96, 96, B(0, 96, blue) + M(48, 48, medal(mix(blue, b, 0.6), pale)) + four(96, 'q'), 'patternTransform="translate(16 -26)"')
      + P(awn, u('b')) + E([[pale, 28], [mix(b, blue, 0.2), 23]], a => S('M0 104C190 158 460 186 800 186S1420 162 1600 112', ...a))
      + folds(0, W, 60, k, [0.55, 0.1, 0.4, 0.05, 0.35, 0.1, 0.4, 0, 0.35, 0.1, 0.45, 0.1, 0.55]) + P(awn, u('f'), o(0.8)) + fade('v', k, 0.55, 0) + P(awn, u('v'));
    });
}
