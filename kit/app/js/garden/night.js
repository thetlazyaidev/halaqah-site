// The night sky: which sky a night has (the same for the whole class), its stars and the Milky Way, the rare lights
// (northern lights, a red arc, the zodiacal light) and the moon with its real seas and craters. sky.js draws it all in order.
// It is painted a little in every frame, and then only laid on; the stars turn slowly about the pole of the sky, as the earth does.
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const hex = h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv; };

// ---------- the skies ----------
// sky: five colours from the top down to the horizon. milky: how strong the Milky Way is; lean: how far it leans (degrees, to
// the right is more); at: where it meets the horizon (-0.5 left .. 0.5 right); wide; out, mid, core: its colours from the edge
// to its bright heart. low: [left, right, how strong, how high] the light along the horizon. fields: soft clouds of colour
// [across, up, half as wide, half as high, colour, strength]. cloud: [body, lit edge] of the clouds. land: the night on the ground.
const L = o => Object.assign(o, { sky: o.sky.map(hex) });
export const NIGHTS = {
  violet: L({ sky: ['0a0a1e', '110f2c', '211a42', '3f2c58', '6d4a68'], milky: 1.05, lean: -13, at: 0.06, wide: 0.15, out: [86, 78, 190], mid: [158, 92, 218], core: [255, 208, 214], low: [[255, 186, 104], [226, 122, 148], 0.42, 0.13], fields: [[0.25, 0.22, 0.5, 0.12, [190, 80, 130], 0.16]], cloud: [[52, 36, 70], [168, 108, 132]], land: [24, 18, 58] }),
  ember: L({ sky: ['0b1030', '171748', '332363', '623768', '9c5750'], milky: 0.95, lean: 34, at: -0.3, wide: 0.15, out: [74, 78, 200], mid: [122, 92, 222], core: [255, 150, 112], low: [[255, 176, 64], [255, 196, 70], 0.6, 0.12], fields: [[-0.45, 0.36, 0.34, 0.14, [214, 60, 86], 0.26]], cloud: [[78, 38, 66], [250, 128, 72]], land: [30, 20, 52] }),
  pearl: L({ sky: ['0d0f3a', '171d62', '28388a', '4c58a4', '8a7cb8'], milky: 1.05, lean: 5, at: 0, wide: 0.16, out: [64, 112, 232], mid: [134, 126, 248], core: [255, 206, 232], low: [[255, 132, 184], [64, 222, 196], 0.55, 0.24], fields: [[0.5, 0.3, 0.3, 0.3, [30, 150, 190], 0.28], [-0.5, 0.34, 0.3, 0.3, [190, 50, 170], 0.24]], cloud: [[66, 58, 118], [236, 154, 200]], land: [18, 24, 70] }),
  rose: L({ sky: ['061c2c', '0a2c40', '17344e', '43324e', '864642'], milky: 1.15, lean: -20, at: 0.1, wide: 0.17, out: [196, 62, 112], mid: [240, 92, 138], core: [255, 196, 206], low: [[255, 138, 48], [255, 120, 52], 0.62, 0.17], fields: [[-0.4, 0.72, 0.3, 0.26, [20, 130, 150], 0.3], [0.42, 0.8, 0.34, 0.3, [16, 110, 140], 0.26], [0.2, 0.3, 0.4, 0.2, [200, 50, 80], 0.2]], cloud: [[62, 40, 62], [240, 124, 96]], land: [14, 26, 52] }),
  silver: L({ sky: ['0a0f2e', '10163a', '151c46', '1f2954', '2c3a68'], milky: 1, lean: 42, at: -0.36, wide: 0.15, out: [84, 108, 206], mid: [146, 164, 236], core: [255, 232, 206], low: [[96, 128, 200], [110, 124, 196], 0.22, 0.14], fields: [], cloud: [[24, 31, 66], [92, 108, 162]], land: [14, 20, 60] }),
  // added: five more, so that a sky comes back only after ten nights
  emerald: L({ sky: ['061a26', '08262f', '0d373c', '1c4a4c', '3f5f5a'], milky: 0.9, lean: 22, at: -0.16, wide: 0.15, out: [46, 130, 150], mid: [96, 188, 176], core: [236, 240, 206], low: [[96, 196, 150], [214, 190, 110], 0.4, 0.16], fields: [[-0.3, 0.5, 0.5, 0.1, [40, 150, 110], 0.2], [0.35, 0.3, 0.5, 0.08, [60, 160, 120], 0.2]], cloud: [[20, 52, 58], [110, 170, 148]], land: [8, 32, 48] }),
  sapphire: L({ sky: ['040b2c', '06164a', '0a2670', '17409a', '3f68b0'], milky: 1.1, lean: -28, at: 0.2, wide: 0.12, out: [40, 96, 236], mid: [104, 168, 255], core: [240, 246, 255], low: [[110, 170, 240], [214, 150, 190], 0.42, 0.16], fields: [[0.1, 0.6, 0.5, 0.3, [20, 70, 210], 0.22]], cloud: [[24, 44, 100], [130, 168, 232]], land: [8, 20, 70] }),
  plum: L({ sky: ['120820', '22103a', '3a1a54', '5a2a66', '8a4c74'], milky: 1.1, lean: 14, at: -0.06, wide: 0.19, out: [120, 50, 170], mid: [214, 96, 200], core: [255, 222, 240], low: [[240, 130, 150], [200, 110, 190], 0.46, 0.15], fields: [[0.4, 0.55, 0.3, 0.3, [60, 70, 200], 0.24], [-0.45, 0.3, 0.3, 0.2, [200, 50, 120], 0.18]], cloud: [[58, 28, 72], [204, 112, 160]], land: [28, 16, 56] }),
  mist: L({ sky: ['141a30', '1c2540', '2a3653', '43506c', '6f7688'], milky: 0.6, lean: -36, at: 0.3, wide: 0.22, out: [120, 130, 180], mid: [170, 176, 214], core: [244, 236, 226], low: [[200, 190, 190], [150, 166, 200], 0.4, 0.22], fields: [[0, 0.5, 0.7, 0.16, [130, 140, 190], 0.14]], cloud: [[44, 52, 76], [140, 148, 180]], land: [20, 26, 56] }),
  lagoon: L({ sky: ['050f24', '08203c', '0c3a5a', '2a4f78', '6a5c90'], milky: 1.05, lean: -8, at: -0.1, wide: 0.16, out: [30, 130, 190], mid: [150, 120, 236], core: [255, 214, 232], low: [[70, 200, 206], [236, 130, 180], 0.46, 0.18], fields: [[-0.4, 0.5, 0.36, 0.3, [20, 150, 170], 0.26], [0.45, 0.45, 0.3, 0.26, [180, 60, 170], 0.22]], cloud: [[28, 48, 84], [150, 150, 214]], land: [10, 26, 62] }),
  // the rare ones
  aurora: L({ rare: 1, say: 'Northern lights · a rare night', sky: ['040e1e', '061628', '082634', '0c3c3c', '1f5c44'], milky: 0.3, lean: 24, at: -0.2, wide: 0.16, out: [70, 110, 170], mid: [110, 150, 190], core: [190, 220, 220], low: [[90, 220, 110], [170, 236, 84], 0.42, 0.14], fields: [], cloud: [[12, 40, 48], [70, 170, 116]], land: [8, 34, 50], aurora: 1 }),
  arc: L({ rare: 1, say: 'A red arc · a rare night', sky: ['0a0716', '140a1e', '260f22', '43192a', '6c3a30'], milky: 0.62, lean: 3, at: 0.02, wide: 0.13, out: [200, 80, 110], mid: [240, 140, 150], core: [255, 206, 180], low: [[220, 150, 90], [255, 120, 60], 0.4, 0.16], fields: [], cloud: [[48, 20, 36], [190, 70, 70]], land: [32, 16, 44], arc: 1 }),
  cone: L({ rare: 1, say: 'Zodiacal light · sunlight on dust far out in space', sky: ['070b13', '0c131e', '162130', '2c2a32', '6a402a'], milky: 0, lean: 12, at: 0.08, wide: 0.2, out: [0, 0, 0], mid: [0, 0, 0], core: [0, 0, 0], low: [[214, 112, 52], [230, 130, 64], 0.42, 0.14], fields: [], cloud: [[34, 32, 44], [150, 104, 80]], land: [16, 22, 46], cone: 1 }),
};
// The same skies once the last of the sunset is gone: no warm light is left along the horizon. sky.js goes from one to the other while the sun sinks from 8 to 15 degrees under the horizon. Their name ends in ~.
const DEEP = {
  violet: L({ sky: ['0a0a1e', '100e2a', '1a1638', '261f4a', '302a5a'], core: [236, 208, 236], low: [[112, 104, 190], [132, 104, 182], 0.22, 0.14], fields: [[0.25, 0.22, 0.5, 0.12, [120, 80, 170], 0.13]], cloud: [[34, 30, 62], [122, 108, 164]], land: [18, 18, 58] }),
  ember: L({ sky: ['0b1030', '131640', '1d1e50', '27285c', '303266'], core: [246, 204, 206], low: [[104, 104, 190], [116, 108, 190], 0.22, 0.14], fields: [[-0.45, 0.36, 0.34, 0.14, [130, 66, 160], 0.18]], cloud: [[32, 32, 66], [118, 112, 168]], land: [16, 18, 58] }),
  pearl: L({ sky: ['0d0f3a', '151b58', '202f76', '2f3e86', '40498c'], low: [[150, 120, 200], [70, 170, 196], 0.36, 0.2], cloud: [[48, 50, 106], [168, 146, 204]], land: [16, 22, 66] }),
  rose: L({ sky: ['061c2c', '09283c', '10304a', '1c3656', '293f60'], core: [244, 204, 220], low: [[92, 120, 170], [104, 118, 170], 0.22, 0.16], fields: [[-0.4, 0.72, 0.3, 0.26, [20, 130, 150], 0.3], [0.42, 0.8, 0.34, 0.3, [16, 110, 140], 0.26], [0.2, 0.3, 0.4, 0.2, [130, 60, 120], 0.15]], cloud: [[26, 40, 62], [108, 122, 156]], land: [10, 24, 54] }),
  emerald: L({ sky: ['061a26', '08232d', '0c2f38', '143c44', '1e4950'], low: [[80, 160, 150], [90, 150, 150], 0.26, 0.16], cloud: [[18, 44, 52], [96, 146, 140]], land: [8, 28, 46] }),
  sapphire: L({ sky: ['040b2c', '061444', '0a2060', '133076', '1e4084'], low: [[90, 140, 220], [96, 140, 220], 0.26, 0.16], cloud: [[20, 38, 86], [116, 148, 212]], land: [8, 18, 66] }),
  plum: L({ sky: ['120820', '1e0f34', '2e1848', '3c2256', '4a2e62'], low: [[130, 90, 180], [140, 90, 180], 0.24, 0.15], fields: [[0.4, 0.55, 0.3, 0.3, [60, 70, 200], 0.24], [-0.45, 0.3, 0.3, 0.2, [150, 50, 150], 0.15]], cloud: [[44, 26, 64], [146, 104, 164]], land: [22, 14, 54] }),
  mist: L({ sky: ['141a30', '1a233e', '242f4c', '303c5a', '3c4866'], low: [[130, 140, 176], [130, 142, 180], 0.26, 0.2], cloud: [[38, 46, 70], [122, 130, 164]], land: [18, 24, 54] }),
  lagoon: L({ sky: ['050f24', '081c36', '0c2e4e', '1a3e62', '2a4a72'], low: [[70, 150, 180], [120, 110, 190], 0.28, 0.17], cloud: [[22, 42, 74], [118, 134, 186]], land: [10, 24, 60] }),
  arc: L({ sky: ['0a0716', '120a1e', '1e0f24', '28162e', '2e1e36'], low: [[120, 76, 120], [130, 66, 96], 0.22, 0.14], cloud: [[36, 20, 38], [128, 66, 84]], land: [24, 16, 44] }),
  cone: L({ sky: ['070b13', '0b121d', '121b2a', '1a2434', '232e40'], low: [[96, 104, 130], [104, 108, 132], 0.2, 0.14], cloud: [[26, 30, 44], [98, 104, 126]], land: [14, 20, 46] }),
};
const LATE = {}; for (const id of Object.keys(DEEP)) LATE[id] = Object.assign({}, NIGHTS[id], DEEP[id]);
export const lateName = (id, late) => (late > 0.5 && LATE[id] ? id + '~' : id);
const skyOf = name => (name.endsWith('~') ? LATE[name.slice(0, -1)] : NIGHTS[name]), plainName = name => name.replace('~', '');
// the colours of night `id`, so far (0..1) into the deep of it
const blends = new Map(), part = (a, b, t) => a.map((v, i) => (Array.isArray(v) ? part(v, b[i], t) : lerp(v, b[i], t)));
export function nightLook(id, late) {
  const a = NIGHTS[id], b = LATE[id], k = Math.round(clamp(late) * 24); if (!b || k === 0) return a; if (k === 24) return b;
  const key = id + k; let v = blends.get(key); if (!v) { const t = k / 24; v = Object.assign({}, a); for (const q of ['sky', 'low', 'cloud', 'land']) v[q] = part(a[q], b[q], t); blends.set(key, v); } return v;
}
const COMMON = ['violet', 'ember', 'pearl', 'rose', 'silver', 'emerald', 'sapphire', 'plum', 'mist', 'lagoon'], LAST = COMMON.length - 1;

// Which sky the night of `date` has. A night belongs to the evening it began on (it does not change at midnight). Ten skies take
// turns in an order of their own, never the same twice running; about one night in nine has a rare light instead.
// own: the sky a student chose to have every night (looks.js `night`); the rare lights come all the same.
export const nightNo = date => { const d = new Date(date.getTime() - 43200000); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
// How far the stars have turned since ten in the evening (radians): the earth turns once a day, so 15 degrees an hour. We look toward
// the sun's side of the sky, so north of the equator they go from left to right, and south of it the other way.
export const turnOf = (hour, south) => ((hour < 12 ? hour + 24 : hour) - 22) * 15 * RAD * (south ? -1 : 1);
export function nightOf(date, own, lit) {
  const n = nightNo(date);
  const r = hash(n * 3.17 + SEED); if (r < 0.065) return 'aurora'; if (r < 0.105) return 'arc'; if (r < 0.15 && !(lit > 0.4)) return 'cone';      // (the zodiacal light needs a dark sky)
  if (own && NIGHTS[own]) return own;
  const turn = b => { const a = COMMON.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(hash(b * 7.7 + i * 1.3) * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  const b = Math.floor(n / (LAST + 1)), a = turn(b), was = turn(b - 1)[LAST]; if (a[0] === was) { a[0] = a[2]; a[2] = was; }
  return a[n - b * (LAST + 1)];
}
const SEED = 102.99;                                                     // (with this number the first northern lights come)

// ---------- noise ----------
const LAT = new Float32Array(65536); for (let i = 0; i < 65536; i++) LAT[i] = hash(i * 0.7310585 + 0.113);
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = (yi & 255) << 8, b = ((yi + 1) & 255) << 8, x0 = xi & 255, x1 = (xi + 1) & 255, p = LAT[a + x0], q = LAT[b + x0];
  const m = p + (LAT[a + x1] - p) * u; return m + (q + (LAT[b + x1] - q) * u - m) * v;
}
function fbm(x, y, n) { let v = 0, a = 0.5, s = 0; for (let i = 0; i < n; i++) { v += a * noise(x, y); s += a; a *= 0.55; const t = x * 1.62 - y * 1.18 + 17.3; y = x * 1.18 + y * 1.62 + 9.1; x = t; } return v / s; }

// ---------- the painted part: colours, Milky Way, stars ----------
// No two nights are alike: the same sky comes back with its Milky Way somewhere else, wider or narrower, and with other stars.
// Two parts. `base` stands still: the soft colours and the light along the horizon. The other, with the Milky Way and the stars, turns
// about the pole of the sky, which lies POLE (in heights of the sky) below the horizon. It is painted for one moment, a little larger
// than the sky, and drawn a little turned; every STEP it is painted again, in the same places, so nobody sees the change.
const POLE = 0.9, STEP = 4 * RAD, ROOM = 0.085;
function vary(o, id, seed) {
  const r = k => hash(seed * 1.37 + k * 5.1 + id.charCodeAt(0)), flip = r(1) < 0.4 ? -1 : 1;
  return Object.assign({}, o, { lean: flip * o.lean + (r(2) - 0.5) * 26, at: flip * o.at + (r(3) - 0.5) * 0.3, wide: o.wide * (0.78 + 0.5 * r(4)), milky: o.milky * (0.78 + 0.34 * r(5)), fields: o.fields.map((f, i) => [f[0] + (r(10 + i) - 0.5) * 0.5, f[1] + (r(20 + i) - 0.5) * 0.24, f[2], f[3], f[4], f[5] * (0.6 + 0.8 * r(30 + i))]), many: 0.72 + 0.6 * r(6), knots: 3 + Math.floor(6 * r(7)), turn: (r(8) - 0.5) * 36 * RAD });
}
// A generator: it paints a few rows at a time. Gives { base, cv, neb, stars } (stars: the bright ones, which twinkle).
function* paintNight(id, w, h, s, seed, ang, south) {
  const deep = id.endsWith('~'), o = vary(skyOf(id), id, seed); id = plainName(id);
  const q = Math.max(1.5, Math.sqrt(w * h / 74000)), nw = Math.ceil(w / q), nh = Math.ceil(h / q), base = sheet(nw, nh), bc = base.getContext('2d'); let im = bc.createImageData(nw, nh), D = im.data;
  const span = Math.min(w / h, 1.5), half = w / h / 2, broad = smooth((w / h - 1) / 1), way = o.lean < 0 ? -1 : 1, lean = (o.lean + way * (o.cone ? 8 : Math.max(0, 48 - Math.abs(o.lean)) * 0.7) * broad) * RAD, bx = (o.at - way * 0.3 * broad) * span, sn = Math.sin(lean), cs = Math.cos(lean), k0 = hash(id.length * 3.3 + id.charCodeAt(0) + (seed % 977) * 0.73) * 90;
  for (let j = 0; j < nh; j++) {
    const up = 1 - (j + 0.5) / nh, lowA = Math.exp(-up / o.low[3]) * o.low[2];
    for (let i = 0; i < nw; i++) {
      const x = ((i + 0.5) / nw - 0.5) * 2 * half, side = (i + 0.5) / nw, slow = fbm(x * 1.7 + k0, up * 1.7 + 4, 3); let R = 0, G = 0, B = 0;
      for (const [fx, fy, rx, ry, col, a] of o.fields) { const e = Math.exp(-(((x / half * 0.5 * span * 1.2 - fx) / rx) ** 2) - ((up - fy) / ry) ** 2) * a * (0.45 + 1.1 * slow) / 255; R += col[0] * e; G += col[1] * e; B += col[2] * e; }
      if (o.arc) {                                                         // a wide band of still red light across the sky, brightest on one side, orange where it nears the horizon
        const cx = x + 0.16 * span, r = Math.hypot(cx * 0.95, up + 0.28), e = Math.exp(-(((r - 0.82) / 0.3) ** 2)) * (0.5 + 0.5 * smooth((0.42 * span - x) / (0.55 * span))) * (0.72 + 0.56 * slow), g = Math.exp(-(((up - 0.2) / 0.22) ** 2)) * Math.exp(-(((x - 0.12 * span) / (0.34 * span)) ** 2));
        R += 0.72 * e + 0.5 * g; G += 0.028 * e + 0.17 * g; B += 0.17 * e + 0.03 * g;
      }
      if (o.cone) {                                                        // a tall leaning cone of pale light on the horizon, sunlight on fine dust
        const dx = x - bx, u = dx * sn + up * cs, v = dx * cs - up * sn, wd = 0.27 * span * Math.pow(clamp(1 - u / 1.05), 0.75) + 0.035, e = Math.exp(-Math.pow(Math.abs(v) / wd, 2)) * Math.exp(-u * 1.75) * smooth((1.08 - u) / 0.5) * (0.94 + 0.12 * slow), warm = Math.exp(-u / 0.16);
        R += e * lerp(0.6, deep ? 1 : 1.25, warm); G += e * lerp(0.76, 1.08, warm); B += e * lerp(0.92, 0.84, warm);
      }
      const le = lowA * (0.75 + 0.5 * slow) / 255, t = smooth(side); R += lerp(o.low[0][0], o.low[1][0], t) * le; G += lerp(o.low[0][1], o.low[1][1], t) * le; B += lerp(o.low[0][2], o.low[1][2], t) * le;
      const p = (j * nw + i) * 4, dz = (LAT[(i * 37 + j * 8191) & 65535] - 0.5) * 1.6;      // (a breath of grain, so that no steps show in the soft colours)
      D[p] = 255 * (1 - Math.exp(-R * 1.15)) + dz; D[p + 1] = 255 * (1 - Math.exp(-G * 1.15)) + dz; D[p + 2] = 255 * (1 - Math.exp(-B * 1.15)) + dz; D[p + 3] = 255;
    }
    if (j % 6 === 5) yield;
  }
  bc.putImageData(im, 0, 0); yield;
  // the part that turns. A place on the sheet: (x, y) from the middle of the horizon, in heights; (X, Y) the same place on the turning sky.
  const room = Math.ceil(ROOM * h), W = Math.round(w) + 2 * room, H = Math.round(h) + 2 * room, mw = Math.ceil(W / q), mh = Math.ceil(H / q), neb = sheet(mw, mh), nc = neb.getContext('2d'), dens = new Float32Array(mw * mh);
  const A = ang + o.turn, ca = Math.cos(A), sa = Math.sin(A), B2 = 96 * RAD * south, cb = Math.cos(B2), sb = Math.sin(B2); im = nc.createImageData(mw, mh); D = im.data;
  // the second crossing of the Milky Way: fainter and bluer, it rises as the first one sets
  const BANDS = [{ bx, sn, cs, k: k0, m: 1, heart: 1 }, { bx: -bx * 0.6, sn: -sn, cs, k: k0 + 31, m: 0.66, heart: 0.35 }];
  for (let j = 0; j < mh; j++) {
    const sy = 1 - ((j + 0.5) * q - room) / h + POLE;
    for (let i = 0; i < mw; i++) {
      const sx = ((i + 0.5) * q - room) / h - half, X = sx * ca - sy * sa, Y = sx * sa + sy * ca; let R = 0, G = 0, B = 0, body = 0, gap = 0; const slow = fbm(X * 1.7 + k0 + 50, Y * 1.7 + 4, 3);
      if (o.milky > 0.05) for (let n = 0; n < 2; n++) {
        const b = BANDS[n], bX = n ? X * cb + Y * sb : X, bY = (n ? Y * cb - X * sb : Y) - POLE;
        const dx = bX - b.bx, u = dx * b.sn + bY * b.cs, v0 = dx * b.cs - bY * b.sn; if (u < -0.9) continue;
        const v = v0 + 0.16 * (slow - 0.5) + 0.05 * (fbm(u * 6 + b.k, v0 * 6, 2) - 0.5), wide = o.wide * (1 + 0.45 * broad) * (1 + 0.7 * Math.exp(-(((u - 0.2) / 0.24) ** 2))) * clamp(1 - 0.18 * u, 0.6, 1.1), d = v / wide, dd = d * d; if (dd > 12) continue;
        const heart = b.heart * Math.exp(-(((u - 0.22) / 0.26) ** 2)), n1 = fbm(u * 5.2 + b.k * 1.7, v * 6.4 + 3, 5), n2 = fbm(u * 9 + 40, v * 9 + b.k, 4), one = Math.exp(-dd * 1.05), puff = Math.pow(smooth((n1 - 0.31) / 0.36), 1.35), halo = Math.exp(-dd * 0.3) * 0.16;
        // the dark lanes of dust: a broken rift along the middle, and threads that leave it
        const line = 0.12 * Math.sin(u * 5 + b.k) + 0.5 * (n2 - 0.5), rift = Math.exp(-(((d - line) / (0.2 + 0.22 * n1)) ** 2)) * smooth((fbm(u * 3.4 + 8, v * 4 + b.k, 3) - 0.3) / 0.16), thread = smooth((0.085 - Math.abs(n2 - 0.5)) / 0.085) * one * 0.5, hole = clamp(0.97 * rift + 1.5 * thread * smooth((0.68 - n1) / 0.3));
        const end = smooth((u + 0.9) / 0.5), lit = end * b.m * o.milky * ((one * (0.1 + 1.25 * puff) * (0.55 + 0.8 * heart)) * (1 - hole) + halo * (1 - 0.5 * hole)), c1 = smooth(one * 1.5 - 0.15), c2 = clamp(one * one * (0.1 + 0.95 * heart) * (0.15 + 1.1 * puff)) * (1 - 0.8 * hole), pink = smooth((n2 - 0.6) / 0.16) * one * 0.4, f = lit * 0.0041;
        R += lerp(lerp(o.out[0], o.mid[0], c1), o.core[0], c2) * f + 0.3 * pink * lit; G += lerp(lerp(o.out[1], o.mid[1], c1), o.core[1], c2) * f + 0.06 * pink * lit; B += lerp(lerp(o.out[2], o.mid[2], c1), o.core[2], c2) * f + 0.14 * pink * lit;
        if (one * end > body) { body = one * end; gap = hole; }
      }
      const p = (j * mw + i) * 4, dz = (LAT[(i * 37 + j * 8191) & 65535] - 0.5) * 1.2;
      D[p] = 255 * (1 - Math.exp(-R * 1.15)) + dz; D[p + 1] = 255 * (1 - Math.exp(-G * 1.15)) + dz; D[p + 2] = 255 * (1 - Math.exp(-B * 1.15)) + dz; D[p + 3] = 255;
      dens[j * mw + i] = (0.15 + 1.1 * body * (1 - 0.88 * gap)) * (0.6 + 0.8 * slow);
    }
    if (j % 3 === 2) yield;
  }
  nc.putImageData(im, 0, 0); yield;
  // the stars: very many faint ones, few bright ones, thick in the Milky Way, thin in its dark lanes and near the horizon. One in each
  // small square of the turning sky, so that each has its own place there for good.
  const st = sheet(W, H), sc = st.getContext('2d'), si = sc.createImageData(W, H), S = si.data, many = Math.round(clamp(w * h / (s * s) / 6, 6000, 46000) * o.many), stars = [], fine = Math.max(1, s * 0.5), step = Math.sqrt(w / h / many), few = clamp(46 / (many * 0.026), 0, 1), kk = k0 * 11;
  const put = (x, y, col, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const p = (y * W + x) * 4, b = S[p + 3] / 255, n = Math.min(1, b + a); if (n <= 0) return; for (let c = 0; c < 3; c++) S[p + c] = (S[p + c] * b + col[c] * a) / (a + b); S[p + 3] = n * 255; };
  const dot = (x, y, r, col, a) => { const X0 = Math.floor(x - r - 0.5), X1 = Math.ceil(x + r), Y0 = Math.floor(y - r - 0.5), Y1 = Math.ceil(y + r); for (let Y = Y0; Y <= Y1; Y++) for (let X = X0; X <= X1; X++) { const e = clamp(r + 0.5 - Math.hypot(X + 0.5 - x, Y + 0.5 - y)); if (e > 0.02) put(X, Y, col, a * e); } };
  const spot = (X, Y) => { const sx = X * ca + Y * sa, sy = Y * ca - X * sa; return [(sx + half) * h + room, (1 + POLE - sy) * h + room]; };      // from the turning sky to the sheet
  const lo = -half - ROOM, hi = half + ROOM, dn = POLE - ROOM, tp = 1 + POLE + ROOM, cor = [[lo, dn], [hi, dn], [lo, tp], [hi, tp]].map(([x, y]) => [x * ca - y * sa, x * sa + y * ca]), xs = cor.map(p => p[0]), ys = cor.map(p => p[1]);
  const tint = t => (t < 0.14 ? [255, 214, 178] : t < 0.24 ? [255, 236, 210] : t > 0.72 ? [190, 212, 255] : [250, 248, 255]); let done = 0;
  for (let a = Math.floor(Math.min(...xs) / step); a <= Math.max(...xs) / step; a++) for (let b = Math.floor(Math.min(...ys) / step); b <= Math.max(...ys) / step; b++) {
    const i = a * 157.31 + b * 113.97 + kk, [x, y] = spot((a + hash(i)) * step, (b + hash(i + 1.7)) * step); if (++done % 1500 === 0) yield;
    if (x < -2 || y < -2 || x > W + 2 || y > H + 2) continue;
    if (hash(i + 5.9) > dens[clamp((y / q) | 0, 0, mh - 1) * mw + clamp((x / q) | 0, 0, mw - 1)]) continue;
    const up = 1 - (y - room) / h, big = Math.pow(hash(i + 3.3), 9), fade = 0.25 + 0.75 * smooth(up / 0.3), col = tint(hash(i + 6.3));
    if (big > 0.5 && hash(i + 8.8) < few) { stars.push({ x: x - room, y: y - room, r: (0.5 + 1.15 * Math.pow((big - 0.5) * 2, 1.6)) * s, col, fade, sp: 0.7 + hash(i + 9) * 2, ph: i % 60 }); continue; }
    dot(x, y, fine * (0.34 + 0.42 * hash(i + 1.3) + 1.1 * big), col, (0.13 + 0.55 * hash(i + 2.9) ** 3 + 0.6 * big) * fade);
  }
  // a few small knots of stars that were born together, in a breath of blue light
  nc.globalCompositeOperation = 'lighter';
  for (let k = 0; k < o.knots * 4; k++) {
    const g = hash(k * 4.1 + kk) * TAU, far = POLE + 0.25 + 0.8 * hash(k * 2.3 + kk + 1), size = 0.018 + 0.03 * hash(k * 9.7 + kk), X = Math.sin(g) * far, Y = Math.cos(g) * far, [cx, cy] = spot(X, Y); if (cx < -40 || cy < -40 || cx > W + 40 || cy > H + 40) continue;
    const warm = hash(k * 1.9 + kk) < 0.3, col = warm ? [255, 224, 196] : [196, 216, 255], R = size * 1.7 * h / q, gr = nc.createRadialGradient(cx / q, cy / q, 0, cx / q, cy / q, R); gr.addColorStop(0, warm ? 'rgba(120,80,60,0.5)' : 'rgba(60,90,170,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); nc.fillStyle = gr; nc.fillRect(cx / q - R, cy / q - R, 2 * R, 2 * R);
    for (let m = 0; m < 22; m++) { const an = hash(k * 31 + m * 1.7) * TAU, rd = Math.pow(hash(k * 17 + m * 2.9), 0.8) * size, p = spot(X + Math.cos(an) * rd, Y + Math.sin(an) * rd), br = hash(k * 5 + m * 7.1) ** 2; dot(p[0], p[1], fine * (0.4 + 0.9 * br), col, 0.35 + 0.6 * br); }
  }
  sc.putImageData(si, 0, 0); yield;
  const cv = sheet(W, H), c = cv.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(neb, 0, 0, mw * q, mh * q); c.globalCompositeOperation = 'lighter'; c.drawImage(st, 0, 0);
  st.width = st.height = 0;
  return { base, cv, neb, stars, ang, room, nq: q };                       // (neb: the Milky Way without the stars, for behind the moon's dark side)
}
// ---------- the northern lights ----------
// Curtains of light that hang along slow waves: each is many soft upright strips, drawn small and laid on large.
function createAurora() {
  let ray = null, cv = null, c = null, at = -1;
  function strip() {
    ray = sheet(16, 96); const r = ray.getContext('2d'), im = r.createImageData(16, 96), d = im.data, K = [[0, [214, 255, 120], 0], [0.05, [190, 255, 110], 0.85], [0.14, [96, 246, 128], 1], [0.34, [46, 214, 136], 0.62], [0.6, [34, 150, 140], 0.28], [0.82, [92, 70, 160], 0.1], [1, [90, 50, 150], 0]];
    for (let y = 0; y < 96; y++) { const u = 1 - (y + 0.5) / 96; let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = clamp((u - a[0]) / (b[0] - a[0])); for (let x = 0; x < 16; x++) { const e = Math.exp(-(((x - 7.5) / 4.2) ** 2)), p = (y * 16 + x) * 4; for (let q = 0; q < 3; q++) d[p + q] = lerp(a[1][q], b[1][q], t); d[p + 3] = 255 * lerp(a[2], b[2], t) * e; } }
    r.putImageData(im, 0, 0);
  }
  //            foot (up), waves, tall, strong, seed, speed, from x, to x
  const BANDS = [[0.12, 0.05, 0.62, 0.5, 3, 0.6, -0.1, 1.1], [0.2, 0.13, 0.86, 0.74, 11, 1, -0.15, 0.62], [0.16, 0.1, 0.95, 0.78, 23, -0.8, 0.45, 1.15], [0.42, 0.1, 0.55, 0.24, 37, 0.5, 0, 1]];
  function work(aw, ah, t) {
    if (!ray) strip(); if (!cv || cv.width !== aw || cv.height !== ah) { cv = sheet(aw, ah); c = cv.getContext('2d'); at = -1; }
    if (at >= 0 && Math.abs(t - at) < 0.045) return; at = t;                // (some twenty times a second is plenty for something so slow)
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'copy'; c.fillStyle = '#000'; c.fillRect(0, 0, aw, ah); c.globalCompositeOperation = 'lighter';
    for (const [foot, wave, tall, strong, k, sp, xa, xb] of BANDS) {
      const n = Math.round(clamp(aw / 2.2, 40, 110) * (xb - xa)), T = t * sp, life = 0.8 + 0.2 * Math.sin(t * 0.11 + k);
      for (let i = 0; i <= n; i++) {
        const f = i / n, g = lerp(xa, xb, f), end = smooth(f / 0.16) * smooth((1 - f) / 0.16), fold = noise(g * 3.2 + k + T * 0.035, k + T * 0.02) - 0.5;
        const x = (g + 0.09 * fold + 0.03 * Math.sin(g * 11 + T * 0.16)) * aw, y = (1 - foot - wave * 2 * (noise(g * 2.3 + k * 2 + T * 0.03, T * 0.025 + k) - 0.5) - 0.05 * Math.sin(g * 7 + k + T * 0.09)) * ah;
        const soft = noise(g * 4 - T * 0.09, k + T * 0.03), rays = noise(g * 26 + T * 0.22, k * 3 + T * 0.06), a = strong * life * end * smooth((soft - 0.06) / 0.52) * (0.34 + 0.9 * rays); if (a < 0.015) continue;
        const hi = ah * tall * (0.45 + 0.5 * soft + 0.3 * rays), lean = (g - 0.5) * 0.55 * hi, wd = aw * (xb - xa) / n * 4.4;      // they spread out as they rise
        c.setTransform(wd / 16, 0, -lean / 96, hi / 96, x - wd / 2 + lean, y - hi); c.globalAlpha = clamp(a); c.drawImage(ray, 0, 0);
      }
    }
    c.globalAlpha = 1;
  }
  return { draw(X, w, h, t, a) { const aw = Math.round(clamp(w / 5, 90, 300)), ah = Math.round(aw * h / w); work(aw, ah, t); X.globalCompositeOperation = 'screen'; X.globalAlpha = clamp(a); X.drawImage(cv, 0, 0, w, h); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; }, clear() { cv = null; } };
}

// ---------- the moon ----------
// Its near side as it is: the dark seas and the well-known craters where they really lie [latitude, longitude, half as wide (degrees),
// how dark, stretched sideways], the bright rays of its young craters, and many small craters that show along the edge of the light.
const SEAS = [[33, -16, 19, 1, 1.1], [28, 18, 11.5, 1.05, 1], [8.5, 31, 14, 1.1, 1.15], [17, 59, 8, 1.1, 1.1], [-8, 51, 12, 0.85, 0.8], [-15, 35, 6, 0.85, 1], [-21, -17, 12, 0.85, 1.1], [-24, -39, 7, 1, 1], [20, -57, 15, 0.95, 0.8], [2, -50, 15, 0.95, 1.1], [-10, -24, 8, 0.8, 1.2], [7, -31, 9, 0.7, 1.2],
  [56, -28, 5, 0.75, 2.4], [57, 5, 5, 0.8, 3], [54, 28, 4.5, 0.65, 2], [13, 4, 5, 0.75, 1.2], [2, 1, 4.5, 0.6, 1.3], [38, -32, 8, 0.8, 1], [0, 22, 7, 0.8, 1], [-5.5, -68, 3.6, 1.2, 0.8], [51.6, -9.3, 2, 1.3, 1.3], [56, 82, 5, 0.5, 1], [-2, 86, 6, 0.5, 1]];
const RAYS = [[-43, -11, 46, 0.5, 14], [10, -20, 15, 0.34, 11], [8, -38, 9, 0.3, 9], [24, -47.5, 5, 0.55, 7], [16, 47, 7, 0.34, 6], [-9, 61, 8, 0.24, 8], [-11, 40, 5, 0.2, 7], [62, 60, 9, 0.22, 8]];      // Tycho, Copernicus, Kepler, Aristarchus, ...
const MAP = 240;
function* paintMoon() {
  const n = MAP, alb = new Float32Array(n * n), gx = new Float32Array(n * n), gy = new Float32Array(n * n), at = (la, lo) => [Math.cos(la * RAD) * Math.sin(lo * RAD), -Math.sin(la * RAD), Math.cos(la * RAD) * Math.cos(lo * RAD)];
  const seas = SEAS.map(([la, lo, r, d, wx]) => { const p = at(la, lo); return { p, e: [Math.cos(lo * RAD), 0, -Math.sin(lo * RAD)], r: r * RAD, d, wx }; }), rays = RAYS.map(([la, lo, r, a, k]) => ({ p: at(la, lo), r: r * RAD, a, k }));
  for (let j = 0; j < n; j++) {
    const y = (j + 0.5) / n * 2 - 1;
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) / n * 2 - 1, rr = x * x + y * y; if (rr > 1.03) continue; const z = Math.sqrt(Math.max(0, 1 - rr));
      const wob = fbm(x * 3.6 + 20, y * 3.6 + 7, 6) - 0.5, fine = fbm(x * 15 + 3, y * 15 + 60, 4) - 0.5, tone = fbm(x * 5 + 70, y * 5 + 31, 4) - 0.5; let sum = 0, deep = 0, ray = 0;
      for (const m of seas) {
        const dx = x - m.p[0], dy = y - m.p[1], dz = z - m.p[2], along = dx * m.e[0] + dz * m.e[2], far = dx * dx + dy * dy + dz * dz; if (far > 0.9) continue;
        const d = Math.sqrt(Math.max(0, far - along * along) + (along / m.wx) ** 2) / m.r; const e = Math.exp(-d * d * 0.8); sum += e; deep += e * m.d;
      }
      const sea = sum > 0.02 ? deep / sum * smooth((sum + 1.35 * wob - 0.47) / 0.32) * (0.85 + 0.15 * clamp(sum)) : 0;      // (neighbouring seas run into each other; their shores are ragged)
      for (const m of rays) {
        const dx = x - m.p[0], dy = y - m.p[1], dz = z - m.p[2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) / m.r; if (d > 1.6) continue;
        const an = Math.atan2(dy, dx), sp = Math.pow(noise(an * m.k / 2.2 + 50 + m.k, m.k + d * 0.6), 2.4) * 1.7; ray += m.a * Math.exp(-d * 2) * lerp(1.1, sp, smooth((d - 0.02) / 0.1)) * (0.5 + 1.2 * (fine + 0.5));
      }
      alb[j * n + i] = clamp(0.84 + 0.3 * fine + 0.2 * tone - sea * (0.36 + 0.3 * tone + 0.16 * fine) + ray * (0.42 + 0.4 * sea), 0.2, 1.1);
    }
    if (j % 4 === 3) yield;
  }
  for (let k = 0; k < 1700; k++) {                                          // craters: a ring that throws a shadow when the light comes from the side
    const a = hash(k * 3.7 + 1) * TAU, rd = Math.sqrt(hash(k * 5.3 + 2)) * 0.985, cx = Math.cos(a) * rd, cy = Math.sin(a) * rd, sq = Math.sqrt(1 - rd * rd), r = 0.009 + 0.046 * Math.pow(hash(k * 7.9 + 3), 8), south = 0.4 + 0.6 * smooth((cy + 0.5) / 0.9), h0 = 0.4 * south, ux = cx / (rd || 1), uy = cy / (rd || 1), b = Math.ceil(r * 1.5 * n / 2), ci = (cx + 1) / 2 * n, cj = (cy + 1) / 2 * n;
    for (let j = Math.max(0, Math.floor(cj - b)); j <= Math.min(n - 1, cj + b); j++) for (let i = Math.max(0, Math.floor(ci - b)); i <= Math.min(n - 1, ci + b); i++) {
      const dx = (i + 0.5 - ci) / n * 2, dy = (j + 0.5 - cj) / n * 2, al = (dx * ux + dy * uy) / Math.max(0.2, sq), ac = -dx * uy + dy * ux, d = Math.hypot(al, ac) / r; if (d > 1.45 || d < 0.01) continue;
      const slope = d < 1 ? Math.sin(Math.PI * Math.min(1, d * d)) * -1 : 0.6 * (1.45 - d) / 0.45, q = j * n + i, e = slope * h0 / (d * r); gx[q] += e * (al * ux - ac * uy); gy[q] += e * (al * uy + ac * ux); if (d < 0.9) alb[q] *= 1 - 0.07 * (1 - d); else if (d < 1.15) alb[q] *= 1.03;
    }
    if (k % 60 === 59) yield;
  }
  return { alb, gx, gy };
}
function createMoon() {
  let job = null, map = null; const kept = new Map();
  function work(ms, all) { if (map) return; job = job || paintMoon(); const t0 = performance.now(); do { const r = job.next(); if (r.done) { map = r.value; job = null; return; } } while (all || performance.now() - t0 < ms); }
  // the moon lit as on this night, upright (north up); col = the colour of its light. Only what the sun lights: the dark side is the sky itself
  function face(name, R, phase, col) {
    const key = [Math.round(R * 2), Math.round(phase * 360), col.map(v => v >> 3)].join('|'), old = kept.get(name); if (old && old.key === key) return old;
    const n = Math.ceil(R * 2) + 4, m = n / 2, lit = sheet(n, n), a = lit.getContext('2d'), A = a.createImageData(n, n), e = phase * TAU, lx = Math.sin(e), lz = -Math.cos(e), full = clamp(lz), side = 1 - full * 0.9, N = MAP, peak = lz < 0 ? Math.max(0.3, Math.abs(lx)) : 1, WARM = [1, 0.955, 0.87];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5 - m) / R, y = (j + 0.5 - m) / R, rr = Math.hypot(x, y), edge = clamp((1 - rr) * R + 0.5); if (edge <= 0) continue;
      const z = Math.sqrt(Math.max(0.0004, 1 - Math.min(1, rr) ** 2)), fx = clamp((x + 1) / 2 * N - 0.5, 0, N - 1.01), fy = clamp((y + 1) / 2 * N - 0.5, 0, N - 1.01), xi = fx | 0, yi = fy | 0, u = fx - xi, v = fy - yi, q = yi * N + xi;
      const mixd = F => (F[q] * (1 - u) + F[q + 1] * u) * (1 - v) + (F[q + N] * (1 - u) + F[q + N + 1] * u) * v, al = mixd(map.alb) || 0.8;
      // Brightest at its outer edge, darker and darker towards the shadow, where the rims of the craters catch the last light and their
      // floors are dark already: so the edge is rough, and it fades into the sky. A full moon is evenly bright.
      const l0 = x * lx + z * lz, near = side * smooth(1 - l0 / 0.5), nl = l0 + (0.34 + 0.5 * near) * side * (mixd(map.gx) * lx + 0.35 * mixd(map.gy) * lx), gate = smooth((l0 + 0.05) / 0.12);
      const fade = clamp(1.1 * Math.pow(clamp(nl / peak), 0.62)) * gate, even = nl > 0 ? clamp(Math.pow(clamp(nl / (nl + z * 0.9) * 1.9), 0.75) * (0.92 + 0.08 * z)) : 0, shine = lerp(fade, even, full), see = clamp(1.75 * Math.pow(shine, 0.9));
      if (name === 'great') {                                              // the full moon of a film, seen large: its grey seas, its rays, and its craters in a light that comes a little from the side; darker and softer toward its edge
        const r0 = clamp(0.5 + 0.34 * (mixd(map.gx) * -0.75 + mixd(map.gy) * -0.66), 0.12, 0.95), g = Math.pow(clamp(al / 1.02), 1.4) * (0.62 + 0.76 * r0) * (0.6 + 0.4 * Math.pow(z, 0.55)), p = (j * n + i) * 4, cool = clamp(1.5 - 2 * al);
        for (let c = 0; c < 3; c++) A.data[p + c] = Math.min(255, col[c] * (0.1 + 1.12 * g) * (1 + [-0.03, 0, 0.05][c] * cool)); A.data[p + 3] = 255 * smooth(edge); continue;
      }
      const p = (j * n + i) * 4, t = lerp(Math.pow(al, 0.85), 1, 0.42 * side * smooth((shine - 0.2) / 0.8)) * lerp(0.46, 1, smooth(shine * 1.05)), w = 0.9 * side * (1 - shine);
      for (let c = 0; c < 3; c++) { A.data[p + c] = Math.min(255, col[c] * t * 1.14 * (1 + (WARM[c] - 1) * w)); }
      A.data[p + 3] = 255 * edge * see;
    }
    a.putImageData(A, 0, 0); const out = { key, lit, n }; kept.set(name, out); return out;
  }
  return { ready: () => !!map, work, face };
}

// ---------- all of it, for sky.js ----------
export function createNight() {
  const moon = createMoon(), aurora = createAurora(); let now = null, was = null, job = null, jobKey = '', spark = null;
  const keyOf = (id, w, h, seed, ang) => id + '|' + Math.round(w) + 'x' + Math.round(h) + '|' + seed + '|' + Math.round(ang / STEP), free = v => { if (v) v.cv.width = v.cv.height = v.neb.width = v.neb.height = v.base.width = v.base.height = 0; };
  function twinkler() { spark = sheet(64, 64); const c = spark.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.1, 'rgba(255,255,255,0.95)'); g.addColorStop(0.2, 'rgba(255,255,255,0.3)'); g.addColorStop(0.45, 'rgba(255,255,255,0.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }
  let turn = 0, seen = null, rushed = false;
  // a little more of the painting; `all`: to the end, at once
  function want(id, w, h, s, all, t, o) {
    turn = o.turn || 0; const seed = o.seed || 0, same = now && now.id === id && now.seed === seed && Math.round(now.w) === Math.round(w) && Math.round(now.h) === Math.round(h);
    if (seen && t > seen.t) rushed = Math.abs(turn - seen.turn) / (t - seen.t) > 0.01; seen = { t, turn };      // (in a film the night rushes by: then it is not painted again)
    if (same && (Math.abs(turn - now.ang) <= STEP * 0.6 || (rushed && !all))) { job = null; jobKey = ''; return; }
    const ang = Math.round(turn / STEP) * STEP, key = keyOf(id, w, h, seed, ang);
    if (jobKey !== key) { job = paintNight(id, w, h, s, seed, ang, o.south ? -1 : 1); jobKey = key; }
    const t0 = performance.now(), ms = same && Math.abs(turn - now.ang) < STEP * 2 ? 1.5 : now ? 3.5 : 7; let r; do { r = job.next(); } while (!r.done && (all || performance.now() - t0 < ms));
    if (r.done) { free(was); was = now; now = Object.assign(r.value, { key, id, w, h, seed, born: all ? -99 : t, slow: same ? 6 : was && was.id !== id && plainName(was.id) === plainName(id) ? 9 : 1.1 }); job = null; jobKey = ''; }
  }
  // turn the canvas about the pole of the sky, for a sheet that was painted at v.ang
  const off = v => clamp(turn - v.ang, -STEP * 0.62, STEP * 0.62);      // (no further than ROOM allows, or an edge would show)
  function turned(c, v, w, h) { const px = w / 2, py = h * (1 + POLE); c.save(); c.translate(px, py); c.rotate(off(v)); c.translate(-px, -py); c.scale(w / v.w, h / v.h); }
  const COLS = new Map();
  function tinted(col) { const k = col.join(); let v = COLS.get(k); if (!v) { v = sheet(64, 64); const c = v.getContext('2d'); c.drawImage(spark, 0, 0); c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.6; c.fillStyle = 'rgb(' + k + ')'; c.fillRect(0, 0, 64, 64); COLS.set(k, v); } return v; }
  function lay(c, v, w, h, a, t, calm, moonAt) {
    if (a < 0.01) return; c.globalCompositeOperation = 'screen'; c.globalAlpha = clamp(a); c.drawImage(v.base, 0, 0, w, h); turned(c, v, w, h); c.drawImage(v.cv, -v.room, -v.room); c.restore(); c.globalCompositeOperation = 'lighter'; if (!spark) twinkler();
    const kx = w / v.w, ky = h / v.h, px = w / 2, py = h * (1 + POLE), ca = Math.cos(off(v)), sa = Math.sin(off(v));
    for (const q of v.stars) { const k = calm ? 0.8 : 0.62 + 0.38 * Math.sin(t * q.sp + q.ph), e = a * q.fade * k, dx = q.x * kx - px, dy = q.y * ky - py, X = px + dx * ca - dy * sa, Y = py + dx * sa + dy * ca; if (e < 0.03 || Y > h || (moonAt && Math.hypot(X - moonAt.x, Y - moonAt.y) < moonAt.r)) continue; const r = q.r * (4.6 + 1.4 * k); c.globalAlpha = clamp(e); c.drawImage(tinted(q.col), X - r, Y - r, r * 2, r * 2); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  return {
    // a: how strongly the stars shine (0..1); glow: the same for the rare lights, which a bright moon does not drown
    draw(c, id, w, h, s, t, o) {
      want(id, w, h, s, o.all, t, o); if (!now) return;
      if (t < now.born) now.born = t - 9; const f = now.born < 0 ? 1 : smooth((t - now.born) / now.slow);
      if (was && f < 1) lay(c, was, w, h, o.a * (1 - f), t, o.calm, o.moon); else if (was) { free(was); was = null; }
      lay(c, now, w, h, o.a * f, t, o.calm, o.moon);
    },
    // what moves before the stars and the moon
    lights(c, id, w, h, t, o) { if (skyOf(id).aurora && o.glow > 0.01) aurora.draw(c, w, h, o.calm ? 40 : t + 40, o.glow); },
    // the sky's colours without a star (inside a clip)
    plain(c, w, h, a) { if (!now || a < 0.01) return; c.globalCompositeOperation = 'screen'; c.globalAlpha = clamp(a); c.drawImage(now.base, 0, 0, w, h); turned(c, now, w, h); c.drawImage(now.neb, -now.room, -now.room, now.neb.width * now.nq, now.neb.height * now.nq); c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; },
    moonWork: moon.work, moonReady: moon.ready, face: moon.face,
    clear() { free(now); free(was); now = was = job = null; jobKey = ''; aurora.clear(); },
  };
}
