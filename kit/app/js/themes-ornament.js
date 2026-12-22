// Ready themes, part ORNAMENT: quiet patterns with one small, exact, closed ornament, no place and no scene (groups 'tiles' and 'book'; the
// manner of Andalus, Emerald and Gold, Indigo Manuscript, Samarkand, Damask). themes.js calls add() once, when the site starts.
// The rules (tools/themes-test.js checks them; app/lab/themes.html shows the themes):
//   1. Everything goes inside add(). Imported functions are called only inside a make (when a theme is worn), never while add() itself runs.
//   2. A line of READY is [key, name, group, tone, bg1, bg2, ink, accent, brand, pattern, its strength, scene]. Keys: a-z only, unique on the site.
//   3. Never people, animals, writing, nothing that reads as a cross (also in the gaps of a tiling), no lone six-pointed star.
//      The middle of a scene (x 280..1320, y 150..720) stays empty or nearly so; what lies behind the line of words at the top (y 40..80) is calm.
//   4. Plain SVG: no filter, mask, text, image, style or animation. A pattern up to 3,000 characters, a scene up to 14,000 and 350 elements.
//   5. Safari 16: no ?? and no ?. in the code. Geometry is worked out, never placed by eye.
//   Points: a point is [x, y]. at: a point from its distance and angle (0 is up, clockwise). N: a list from n turns. poly: a regular polygon.
//   line: straight lines through points. cub: a curve through [start, control, control, point, ...]. fold: a half shape and its mirror image (over
//   the upright line, or by m). spin: a shape (x sideways, y outward) n times round a centre. zig: a star outline, n points between two distances.
//   ring: a closed lobed outline from half of one lobe, each point [distance, 0 at the lobe's tip .. 1 at the notch].
//   pic: polygons in contact: from the middle of every side two lines go in at the same angle to it and stop where they meet the next side's; it
//   takes sides(polygon), or any list of [from, to] going round clockwise. rose: a geometric rosette: [outline, long petals, inner star].
//   dash: a straight line through points that stays open. arcs: a scalloped ring of n equal arcs, cusps at distance r, each arc's radius k times
//   half its width (1 = half a circle). J: a list turned into one text.
//   rings: hexagon rings, each over and under its six neighbours: [tile width, height, drawing]. palm: half a palmette, four round lobes on one stem. soft: rounded corners of lines.
//   leaf: a pointed leaf, l long, half w wide. rumi: the split leaf of the illuminators, 100 long.
//   Drawing: P path, S line, K circle, G group, M moved (turned, scaled), I a named piece, U its copy, two: a piece and its mirror image,
//   wall: a piece on a centred lattice, for a tile. L stroke, o strength, fo strength of the fill (the three end with a space).
//   band: a strap, two thin lines with a core k between them. weave: the same for straps that cross: first the pieces that pass under, then
//   those that pass over (cut the straps halfway between two crossings;
//   braid in greatrose: each piece runs from one side of the ring to the other).
//   A drawing gets a accent, b brand, g and d the ground above and below, k a shade deeper than the ground, m the middle of the ground.
import { mix, tile } from './themes.js';
import { W, H, n1 } from './scenes.js';

export function add({ PATTERNS, SCENES, READY }) {
  const { sin, cos, tan, abs, hypot, sqrt } = Math, rad = Math.PI / 180, v = x => +x.toFixed(2);
  const N = (n, f) => [].concat(...Array.from({ length: n }, (_, i) => f(i))), R = (n, f) => N(n, f).join('');
  const pts = p => p.map(q => q.map(v).join(' ')), line = p => `M${pts(p).join('L')}Z`, cub = p => pts(p).map((q, i) => (['M', 'C'][i] || ' ') + q).join('');
  const at = (r, a) => [r * sin(a * rad), -r * cos(a * rad)], poly = (n, r, o = 0) => N(n, i => [at(r, o + (i * 360) / n)]), sides = p => p.map((q, i) => [q, p[(i + 1) % p.length]]);
  const fold = (p, m = ([x, y]) => [-x, y]) => [...p, ...p.slice(0, -1).reverse().map(m)];
  const spin = (n, p, o = 0, f = line) => R(n, i => { const a = (o + (i * 360) / n) * rad; return f(p.map(([x, y]) => [x * cos(a) + y * sin(a), x * sin(a) - y * cos(a)])); });
  const zig = (n, r, s, o = 0) => line(N(n * 2, i => [at(i % 2 ? s : r, o + (i * 180) / n)]));
  const ring = (n, p, o = 0) => cub(N(n, i => fold([...p].reverse(), ([r, f]) => [r, -f]).slice(i && 1).map(([r, f]) => at(r, o + ((f - 2 * i) * 180) / n)))) + 'Z';
  const pic = (e, deg) => {
    const c = cos(deg * rad), s = sin(deg * rad), q = e.map(([[a, b], [x, y]]) => { const l = hypot(x - a, y - b), u = (x - a) / l, w = (y - b) / l; return [(a + x) / 2, (b + y) / 2, u * c - w * s, w * c + u * s, -u * c - w * s, u * s - w * c]; });
    return N(q.length, i => { const [x, y, u, w] = q[i], [X, Y, , , U, V] = q[(i + 1) % q.length], z = u * V - w * U, t = abs(z) < 1e-6 ? hypot(X - x, Y - y) / 2 : ((X - x) * V - (Y - y) * U) / z; return [[x, y], [x + t * u, y + t * w]]; });
  };
  const rose = (n, r, s, deg, j) => {
    const h = 180 / n, [x, y] = at(-s, -h), t = tan(deg * rad), i = (s * cos(j * h * rad)) / cos((j - 1) * h * rad);
    return [zig(n, r, r / (1 / tan(h * rad) + 1 / t) / sin(h * rad)), spin(n, fold([[0, r], [x, r - x / t], [x, y], [0, i]])), zig(n, i, s)];
  };
  const L = (c, w, a = '') => `stroke="${c}" stroke-width="${v(w)}" ${a}`, P = (d, f = 'none', a = '') => `<path d="${d}" fill="${f}" ${a}/>`, S = (d, ...a) => P(d, 'none', L(...a));
  const K = (r, f = 'none', a = '') => `<circle r="${r}" fill="${f}" ${a}/>`, G = (a, s) => `<g ${a}>${s}</g>`, I = (id, s) => `<defs>${G(`id="${id}"`, s)}</defs>`;
  const M = (x, y, s, k = 1, l = k, r = 0) => G(`transform="translate(${v(x)} ${v(y)}) scale(${k} ${l}) rotate(${r})"`, s), U = (id, x, y, ...a) => M(x, y, `<use href="#${id}"/>`, ...a), two = s => s + M(0, 0, s, -1, 1);
  const wall = (w, h, s, n = 'a') => I(n, s) + J([[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2], [w / 2, -h / 2], [w / 2, h * 1.5]], p => U(n, ...p));
  const o = n => `opacity="${n}" `, fo = n => `fill-opacity="${n}" `;
  const band = (id, d, w, c, k, f = 'none', e = 1.3) => `<defs><path id="${id}" d="${d}"/></defs>` + J([[c, w, f], [k, w - 2 * e, 'none']], ([q, n, z]) => `<use href="#${id}" fill="${z}" ${L(q, n)}/>`);
  const weave = (id, under, over, ...a) => band(id + 'u', under, ...a) + band(id + 'o', over, ...a);
  const leaf = (l, w) => cub(fold([[0, 0], [w, l * 0.3], [w, l * 0.65], [0, l]]));
  const rumi = cub([[0, 0], [16, -4], [26, -34], [58, -34], [86, -34], [104, -10], [97, 16], [94, -2], [80, -12], [67, -7], [53, -2], [56, 14], [36, 22], [41, 10], [28, 2], [0, 0]]);
  const theme = (line, op, pn, pattern, scene, sn, draw) => {
    const k = line[0], make = f => t => f(t.accent, t.brand, t.bg1, t.bg2, t.tone === 'dark' ? mix(t.bg2, '#000000', 0.3) : mix(t.bg2, t.accent, 0.14), mix(t.bg1, t.bg2, 0.5));
    PATTERNS[k] = { name: pn, make: make(pattern) };
    SCENES[scene] = { name: sn, make: t => make(draw)(t).replace(/ d="[^"]+/g, d => d.replace(/-?\d+\.\d+/g, x => n1(+x))) };
    READY.push([...line, k, op, scene]);
  };
  const dash = p => line(p).slice(0, -1), J = (p, f) => p.map(f).join(''), soft = 'stroke-linejoin="round"';
  const arcs = (n, r, k, o = 0) => { const q = v(k * r * sin(Math.PI / n)); return `M${pts([at(r, o)])}` + R(n, i => `A${q} ${q} 0 0 1 ${pts([at(r, o + ((i + 1) * 360) / n)])}`) + 'Z'; };

  theme(['copperteal', 'Copper and Teal', 'tiles', 'dark', '#085466', '#022432', '#f9fdfb', '#d4855a', '#be7448'], 0.17,
    'Ten-point stars', a => {
      const r = 42, w = 4 * r * cos(36 * rad), h = 4 * r * sin(36 * rad), s = 2 * r * tan(18 * rad), x = s * sin(72 * rad), y = s * (0.5 - cos(72 * rad)), c = [[0, -y], [x, -s / 2], [x, s / 2], [0, y]];
      const bow = m => line(pic(sides(c).slice(0, 3), 54).map(([p, q]) => [m * p, q + h / 2]));
      return tile(v(w), v(h), wall(w, h, P(line(pic(sides(poly(10, r / cos(18 * rad))), 54)) + bow(1) + bow(-1), a, fo(0.1)) + S(zig(10, 15, 9.4, 18), a, 1)), L(a, 1.2, soft));
    },
    'greatrose', 'Great rosette', (c, b, g, d, k, m) => {
      const a = mix(c, m, 0.24), e = mix(m, k, 0.6), warm = mix(k, b, 0.5), pale = mix(m, a, 0.13);
      const set = (n, w, z, ...q) => J(rose(n, ...q), (d, i) => { const f = [e, pale, warm][i]; return band('r' + n + i, d, w, a, f, f, z); });
      const braid = q => R(80, i => { const j = i >> 1, s = (i + j) % 2 ? 9 : -9, t = j * 9; return i % 2 === q ? cub([at(284 + s, t), at(284 + s, t + 3.6), at(284 - s, t + 5.4), at(284 - s, t + 9)]) : ''; });
      return M(1600, 450, P(ring(40, [[334, 0], [324, 0.12], [317, 0.6], [313, 1]]), m, fo(0.7) + L(a, 1.2, o(0.5))) + K(306, e, L(a, 1.3, o(0.6))) + G(o(0.7), weave('w', braid(0), braid(1), 5, a, e))
        + K(262, m, L(a, 1.3)) + K(254, e, L(a, 1.3)) + set(20, 4.4, 1.3, 246, 122, 46, 7)
        + K(86, e, L(a, 1.3)) + set(10, 3.6, 1.1, 84, 38, 50, 3) + K(9, a), 0.94);
    });

  theme(['cobalt', 'Cobalt and White', 'tiles', 'dark', '#1541a2', '#071a5e', '#f6faff', '#d6e5fc', '#5f8fe6'], 0.14,
    'Overlapping scallops', a => {
      const r = 38, q = r - 5, t = Math.acos((q * q + r * r) / (2 * sqrt(2) * q * r)) / rad, arc = (r, a) => `M${pts([at(r, a)])}A${r} ${r} 0 0 1 ${pts([at(r, 360 - a)])}`;
      return tile(2 * r, 2 * r, wall(2 * r, 2 * r, S(arc(r, 90), a, 1.3) + S(arc(q, 45 + t), a, 0.8) + G(fo(0.25) + L(a, 0.9), P(cub(fold([[0, -17], [6, -9], [6, 1], [0, 11]])), a) + two(P(cub([[0, 15], [7, 14], [14, 7], [14, -5], [8, -1], [3, 5], [0, 15]]), a))) + S('M0 15V21', a, 0.9)), 'stroke-linecap="round" ' + soft);
    },
    'halfmedals', 'Two half medallions', (a, b, g, d, k, m) => {
      const e = mix(m, k, 0.3), f = mix(m, b, 0.4), out = cub(fold([[0, 140], [5, 122], [24, 116], [46, 110], [44, 104], [48, 100], [54, 98], [84, 104], [108, 84], [106, 60], [112, 58], [116, 54], [116, 48], [138, 42], [148, 22], [142, 0], [148, -8], [148, -16], [148, -30]]));
      return I('m', P(out, e, L(a, 2)) + M(0, 0, S(out, a, 1.1, o(0.6)), 0.91)
        + two(S('M12 4C32 -5 48 -1 63 8M6 12C34 6 66 12 76 33C84 28 98 32 100 43', a, 1.1) + M(62, 7, P(rumi, f, L(a, 1.9)), 0.6, 0.6, 14) + M(76, 32, P(rumi, f, L(a, 2)), 0.56, 0.56, 86) + M(100, 46, K(3, f, L(a, 1))))
        + J([[48, 70, 21], [0, 95, 34]], ([t, l, w]) => two(M(0, 4, P(leaf(l, w), f, L(a, 1.2)) + P(leaf(l * 0.72, w * 0.62), e, L(a, 0.8, o(0.8))) + P(leaf(l * 0.48, w * 0.32), a, fo(0.6)), 1, 1, t))) + K(13, e, L(a, 1.2)) + K(7, e, L(a, 1)) + K(3, a))
        + U('m', 800, 0) + U('m', 800, 900, 1, -1);
    });

  theme(['slatesilver', 'Slate and Silver', 'tiles', 'dark', '#3a4a5e', '#1b2630', '#fdfdff', '#d4d0ec', '#8e7ccc'], 0.15,
    'Linked three-armed shapes', a => {
      const n = 27, q = n * sqrt(3) / 2, arm = [[-n / 2, q], [-16.4, q + 11], [16.4, q + 11], [n / 2, q]];
      return tile(3 * n, v(6 * q), wall(3 * n, 6 * q, P(line(poly(6, n, 30)) + spin(3, arm) + spin(3, arm.map(([x, y]) => [x, 2 * q - y]), 60), a, fo(0.16) + 'fill-rule="evenodd"') + J([-1, 0, 1], i => M(0, 2 * q * i, S(spin(3, arm, 0, dash), a, 1.2)))));
    },
    'silverknots', 'Knotted silver line', (a, b, g, d, k, m) => {
      const c = mix(a, m, 0.15), part = s => J([[-84, 4, -62, -12, -40], [-40, 12, -20, -15, 0], [0, 15, 20, -12, 40], [40, 12, 62, -4, 84]], ([x, y, h, Y, X]) => `M${x} ${y * s}C${h} ${y * s} ${h} ${Y * s} ${X} ${Y * s}`);
      return I('f', S(J([16, 24], p => `M716 ${p}H40Q${p} ${p} ${p} 40V366`), c, 2)) + J([[0, 0, 1], [W, 0, -1, 1], [0, H, 1, -1], [W, H, -1]], q => U('f', ...q))
        + J([[800, 20, 0, g], [1580, 450, 90, m], [800, 880, 0, d], [20, 450, 90, m]], ([x, y, r, q], i) => M(x, y, weave('k' + i, part(1), part(-1), 7, q, c, 'none', 2.5), 1, 1, r));
    });

  const rings = (a, k) => {
    const h = 76, w = h * sqrt(3), q = [6, a, k, 'none', 1.2];
    return [v(w), h, wall(w, h, band('h', line(poly(6, 92 / sqrt(3), 30)), ...q) + S(line(poly(6, 13, 30)), a, 1)) + wall(w, h, band('o', spin(6, [[9.56, 46], [23.56, 46]], 0, dash), ...q), 'b')];
  };
  theme(['onyxjade', 'Onyx and Jade', 'tiles', 'dark', '#14261f', '#040a08', '#f2faf5', '#b0dac1', '#4a977a'], 0.13,
    'Interlaced hexagons', (a, b, g, d) => tile(...rings(a, d)),
    'wovencorners', 'Woven corners', (a, b, g, d, k, m) => {
      const [w, h, f] = rings(a, d), c = mix(a, m, 0.5), tri = 'M0 0H282L0 282Z', q = [6, c, k], saw = s => `M-235.2 ${199 - s}` + R(8, () => `l29.4 ${2 * s} 29.4 ${-2 * s}`);
      return `<defs><pattern id="t" width="${w}" height="${h}" patternUnits="userSpaceOnUse">${f}</pattern></defs>` + I('c', P(tri, mix(m, b, 0.12)) + P(tri, 'url(#t)', o(0.2))
        + M(0, 0, P('M-240 181H240V217H-240Z', k) + S('M-240 181H240M-240 217H240', c, 1.6) + band('x', saw(8.5), ...q) + band('y', saw(-8.5), ...q) + band('z', R(8, i => `M${58.8 * i - 227.85} 194.75l14.7 8.5`), ...q), 1, 1, -45)) + U('c', 0, 0) + U('c', W, H, -1);
    });

  const palm = 'M0 46C2 38 7 31 13 27A14 14 0 0 0 25 7A11 11 0 0 0 24 -12A8.5 8.5 0 0 0 16 -26A6 6 0 0 0 6 -30C2 -20 1.5 10 0 46Z', veins = 'M25 7C16 9 7 18 3 32M24 -12C14 -8 6 4 3 20M16 -26C10 -20 5 -8 3 6', bloom = ring(8, [[17, 0], [17, 0.6], [14, 1], [7, 1]]);
  theme(['olivebrass', 'Olive and Brass', 'book', 'dark', '#465019', '#161d06', '#fbf9ec', '#d4b24c', '#b0683f'], 0.15,
    'Palmettes back to back', a => tile(88, 116, wall(88, 116, two(S('M0 -58C0 -34 44 -24 44 0', a, 1.3) + P(palm, a, fo(0.2) + L(a, 1.2)) + S(veins, a, 0.8)) + S('M0 46V58', a, 1.3)), soft),
    'headpiece', 'Headpiece', (a, b, g, d, k, m) => {
      const c = mix(a, m, 0.12), lobe = (x, w, h) => fold([[-1, 0], [-1, 0.72], [-0.2, 0.62], [0, 1]]).map(([u, z]) => [x + u * w, 96 + z * h]);
      const edge = cub([...lobe(0, 132, 68).slice(3), ...N(7, i => lobe(...(i > 5 ? [800, 140, 68] : [176 + i * 88, 44, 30])).slice(1))]);
      const seal = M(0, 118, P(bloom, mix(m, b, 0.35), L(c, 1.1)) + K(3, c));
      return M(800, 0, two(P(edge + 'V0H0Z', mix(m, k, 0.7)) + M(0, -10, S(edge, c, 0.9, o(0.6))) + S(edge, c, 2.2) + R(6, i => M(176 + i * 88, 105, K(2.2, c))) + M(800, 0, seal)) + seal);
    });

  theme(['amber', 'Smoked Amber', 'book', 'dark', '#6e4002', '#2d1b00', '#fffbf2', '#fbd05a', '#cc9614'], 0.14,
    'Rayed medallions', a => tile(120, 120, wall(120, 120, P(spin(16, [[0, 26], [0, 34]], 0, dash) + arcs(16, 37, 1.1, 11.25)) + K(22) + P(bloom, a, fo(0.2)) + K(3, a) + M(0, 60, K(7) + K(2, a))), L(a, 1)),
    'sidemedals', 'Side medallions', (a, b, g, d, k, m) => {
      const c = mix(a, m, 0.2), ray = (r, x) => spin(12, [[-1.2, 148], [0, r], [1.2, 148]], x) + spin(12, fold([[0, r - 2], [2.6, r + 4], [2, r + 7], [0, r + 7]]), x, cub);
      const petals = (n, s, r, w, f, x) => J([[0, f, 1.3], [1, 'none', 0.8]], ([i, f, l]) => P(spin(n, fold([[0, 0], [1, 0.2], [1.1, 0.62], [0.6, 0.8], [0.3, 0.9], [0.1, 0.93], [0, 1]].map(([u, z]) => [u * (w - i * 5), s + i * 9 + z * (r - s - i * 17)])), x, cub), f, L(c, l)));
      return I('m', P(ray(182, 0) + ray(168, 15), c, o(0.8)) + P(arcs(24, 148, 1.1), k, L(c, 1.4)) + K(140, mix(m, k, 0.4), L(c, 0.9)) + petals(12, 48, 136, 28, mix(m, b, 0.16), 15) + petals(12, 48, 116, 23, mix(m, k, 0.35), 0)
        + K(62, k, L(c, 1.3)) + petals(8, 12, 58, 13, mix(m, b, 0.3), 22.5) + P(arcs(8, 22, 1.1), k, L(c, 1.2)) + K(12, mix(m, b, 0.3), L(c, 0.9)) + K(4, c)) + U('m', 0, 450) + U('m', W, 450);
    });

  theme(['violet', 'Violet Ink', 'book', 'light', '#f7f2fc', '#e2d5f1', '#2c1650', '#5a2f96', '#8f6b22'], 0.2,
    'Six-lobed clouds', (a, b) => {
      const w = 90, h = v(w * sqrt(3));
      return tile(w, h, wall(w, h, S(ring(6, [[43, 0], [39, 0.05], [38, 0.17], [37, 0.3], [41, 0.42], [40, 0.95], [27, 1]]), a, 1.3, 'id="c"') + U('c', 0, 0, 0.84) + P(ring(6, [[17, 0], [15, 0.8], [12, 0.9], [5, 1]], 30), b, fo(0.2) + L(b, 0.9)) + K(2.4, b)), soft);
    },
    'cartouche', 'Lobed cartouche', (a, b, g, d, k, m) => {
      const half = [[800, 24], [600, 24], [400, 24], [246, 24], [230, 24], [220, 34], [220, 52], [220, 88], [192, 110], [158, 108], [166, 120], [173, 148], [178, 178]];
      const way = [...fold(half, ([x, y]) => [y, x]).slice(0, -3), [24, 300], [24, 400], [24, 450]].reverse(), all = cub(fold(fold(way, ([x, y]) => [W - x, y]), ([x, y]) => [x, H - y])) + 'Z';
      const twig = S('M18 128C24 108 44 106 58 114C74 123 100 122 100 148C100 164 88 174 76 174C64 174 56 165 56 156C56 148 62 142 69 142C75 142 79 146 79 151', a, 1.3) + G(fo(0.16) + L(a, 1), M(35, 110.5, P(leaf(30, 7), a), 1, 1, 205) + M(46.7, 110, P(leaf(23, 5), a), 1, 1, -12));
      const spray = q => G(o(q), two(twig)) + M(0, 134, P(leaf(36, 7), a, 'transform="translate(0 24)" ' + fo(0.12) + L(a, 0.8, o(0.7))) + P(ring(6, [[23, 0], [20, 0.8], [16, 0.9], [7, 1]]), b, fo(0.2) + L(b, 1.3)) + K(3.2, b));
      return P(`M0 0H${W}V${H}H0Z` + all, mix(k, m, 0.3), 'fill-rule="evenodd"') + band('c', all, 9, a, mix(m, a, 0.06), 'none', 1.7) + J([[0, 0, 1, 1, 0.34], [W, 0, -1, 1, 0.34], [0, H, 1, -1, 0.6], [W, H, -1, -1, 0.6]], ([x, y, f, l, q]) => M(x, y, M(0, 0, spray(q), 1, 1, -45), f, l));
    });

  // a triangle whose sides are sine waves
  const blade = s => spin(3, fold([[-0.5, 0], [-0.288, 0.16], [-0.212, 0.16], [0, 0]], ([x, y]) => [-x, -y]).map(([x, y]) => [s * x, s * (y + sqrt(1 / 12))]), 60, cub).replace(/(?!^)M[^C]+/g, '') + 'Z';
  theme(['turquoise', 'Turquoise Glaze', 'tiles', 'light', '#e0f7f5', '#a6dcdd', '#06363d', '#00545e', '#b85a1e'], 0.2,
    'Curved triangles', (a, b) => {
      const w = 76, h = w * sqrt(3);
      return tile(w, v(h), wall(w, h, P(blade(w), a, fo(0.24) + L(a, 1.2)) + P(ring(6, [[7, 0], [6.2, 0.8], [4.8, 0.9], [2.3, 1]]), b, fo(0.45))) + U('a', w * 1.5, h / 2), 'stroke-linejoin="round"');
    },
    'spandrels', 'Tiled spandrels', (a, b, g, d, k, m) => {
      const s = 60, half = [[-16, 352], [-14, 226], [70, 158], [190, 126], [330, 89], [470, 80], [620, 64], [700, 55], [756, 44], [800, 12]], arch = cub(fold(half, ([x, y]) => [W - x, y]));
      const tiles = R(105, n => { const i = n % 15, j = (n - i) / 15, x = (i + (j % 2) / 2) * s, y = (j - 0.3) * s * sqrt(0.75); return y < 300 - x / 2 || y < 60 ? U('t' + ((i + j * 2 - (j >> 1)) % 3), x, y) : ''; });
      return I('s', `<clipPath id="q"><path d="${cub(half)}V0H-16Z"/></clipPath>` + [[m, a, 0.05], [m, a, 0.13], [mix(g, '#ffffff', 0.5), b, 0.2]].map(([f, c, n], i) => I('t' + i, P(blade(s), mix(f, c, n), L(mix(m, a, 0.3), 1)))).join('')
        + G('clip-path="url(#q)"', P('M0 0H800V340H0Z', mix(m, g, 0.5)) + tiles)) + U('s', 0, 0) + U('s', W, 0, -1, 1) + band('b', arch, 17, a, mix(m, g, 0.7)) + S(arch, b, 2);
    });

  theme(['ivoryebony', 'Ivory and Ebony', 'tiles', 'light', '#fcf8ee', '#ece1cd', '#1f1510', '#33231a', '#8c5a2e'], 0.17,
    'Small inlaid triangles', (a, b) => {
      const u = 12, e = u * sqrt(0.75), w = 6 * e + 6, h = w * sqrt(3);
      const f = (lo, hi) => R(49, i => { const q = (i % 7) - 3, r = (i - (i % 7)) / 7 - 3, d = Math.max(q + 1, r + 1, q + r + 1, -q, -r, -q - r); return d > lo && d <= hi ? line([[q, r], [q + 1, r], [q, r + 1]].map(([q, r]) => [e * (q + r), (u / 2) * (r - q)])) : ''; });
      return tile(v(w), v(h), wall(w, h, P(f(2, 3), a, fo(0.5)) + P(f(0, 2), b, fo(0.65)) + S(line(poly(6, 38)), a, 1.3)));
    },
    'inlay', 'Inlaid strip', (a, b, g) => {
      const bar = (x, w, c) => P(`M${x} 0h${w}V${H}h-${w}Z`, c), teeth = (n, p, l, x, w, c) => P(R(n, i => `M${x} ${v(i * p - l)}l-${w} ${l}l${w} ${l}Z`), c), rim = (e, w, c) => S(`M39 ${e}H${W - e}V${H - e}H39`, c, w);
      return I('z', [[18, a], [13, g], [9, b], [3.6, g]].map(([k, c]) => P(line([[0, -k], [k * 0.51, 0], [0, k], [-k * 0.51, 0]]), c)).join('')) + rim(16, 8, g) + rim(13.3, 2.6, a) + rim(19.2, 1.4, b)
        + M(20, 0, two(bar(-1, 21, g) + bar(17.2, 2.8, a) + bar(15.2, 1, b) + bar(9.2, 0.8, a) + teeth(101, 9, 4.5, 14.6, 4.2, a) + teeth(26, 36, 10.8, 8.4, 5.4, b))) + R(25, i => U('z', 20, i * 36 + 18)) + U('z', W - 16, 16, 1, 1, 45) + U('z', W - 16, H - 16, 1, 1, -45);
    });

  theme(['saffron', 'Saffron Paper', 'book', 'light', '#fde7b6', '#f0bb5e', '#43160a', '#7a2a12', '#1f6a66'], 0.2,
    'Long-petalled rosettes', (a, b) => {
      const r = 46, w = 2 * r, h = w * sqrt(3), [out, petals, star] = rose(12, r, 20, 52, 5), tri = m => line(pic(sides(poly(3, r * 0.3094)), 38).map(([x, y]) => [x, m * (y - h / 3)]));
      return tile(w, v(h), wall(w, h, S(out, a, 1) + P(petals, a, fo(0.14) + L(a, 1)) + P(star + tri(1) + tri(-1), b, fo(0.3) + L(a, 1))), 'stroke-linejoin="round"');
    },
    'roseline', 'Line of rosettes', (a, b, g, d, k, m) => {
      const [out, petals, star] = rose(12, 58, 25, 52, 5), y = 812, strap = (id, d, f) => band(id, d, 3.6, a, g, f, 1);
      return I('r', P(line(poly(12, 62 / cos(15 * rad), 15)), mix(m, a, 0.2), L(a, 1.6)) + strap('o', out, mix(m, b, 0.25)) + strap('p', petals, mix(m, g, 0.6)) + strap('x', star, mix(m, b, 0.7)) + K(5, a)
        + P(spin(2, fold([[0, 62], [7, 71], [7, 107], [0, 116]]), 90), mix(m, b, 0.35), L(a, 1.4)))
        + S(`M0 ${y - 4}H${W}M0 ${y + 4}H${W}`, a, 1.3) + [0, 800, 1600].map(x => U('r', x, y)).join('');
    });
}
