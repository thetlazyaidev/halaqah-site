// Decorations for lesson themes: arches, lanterns, dunes, vines and the like, drawn here as one wide picture (1600 x 900)
// that stands behind a slide. No people, animals or writing. A scene takes the theme's colours, so it suits any theme.
// Words stand in the middle: what is drawn there stays faint, and css/mytheme.css fades the whole scene on slides with much to read.
// READY lists the ready themes that use them; themes.js turns each line into a full theme.
// More themes, with their patterns and scenes, are in themes-west.js, -east, -sky, -garden, -cloth, -days, -nights and -ornament: themes.js fetches each of them
// when it is needed and has it add its own to PATTERNS and SCENES; their lines and names are there from the start (themes-index.js). The pieces with `export` are there for those files too.
// themes.js must be the first of the two that anything imports (it uses READY as soon as it runs; nothing of themes.js is used here at the top).
import { mix, starPts, ngon } from './themes.js';

export const W = 1600, H = 900;
export const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const n1 = v => +v.toFixed(1);
export const star = (x, y, n, r, k, at) => `<polygon points="${starPts(x, y, n, r, r * k)}" ${at}/>`;
const mid = t => mix(t.bg1, t.bg2, 0.5);
const dark = t => t.tone === 'dark';

// ---------- pieces ----------

export const glow = (id, c, a = 0.55) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

export const lantern = (x, y, s, c, g) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="${c}" stroke-width="2" fill="none" stroke-linejoin="round">
<path d="M0 ${n1(-y / s)}V-12"/><circle cx="0" cy="46" r="100" fill="url(#gl)" stroke="none"/><circle cx="0" cy="-7" r="5"/>
<path d="M-17 14Q-15 0 0 -2Q15 0 17 14Z" fill="${c}"/><path d="M-21 14h42v6h-42z" fill="${c}"/>
<path d="M-17 20L-28 46L-17 80H17L28 46L17 20Z" fill="${g}" fill-opacity=".6"/><path d="M-8 20L-12 46L-8 80M8 20L12 46L8 80M-28 46H28"/>
${star(0, 46, 8, 10, 0.55, `fill="${c}" stroke="none"`)}<path d="M-21 80h42l-9 11h-24z" fill="${c}"/><path d="M0 91v9"/><circle cx="0" cy="104" r="4" fill="${c}"/></g>`;
const lanterns = (t, g = '#ffe2a0') => `<defs>${glow('gl', t.accent, dark(t) ? 0.5 : 0.3)}</defs>`
  + [[84, 250, 1.5], [214, 130, 1.1], [326, 60, 0.8], [1274, 70, 0.8], [1386, 150, 1.1], [1516, 270, 1.5]].map(([x, y, s]) => lantern(x, y, s, t.accent, g)).join('');

export const stars = (t, seed, n, low = 560, c = t.accent) => {
  const r = random(seed);
  return Array.from({ length: n }, (_, i) => {
    const x = n1(r() * W), y = n1(r() * low), a = n1(0.25 + r() * 0.65), q = 1 + r() * 2;
    return i % 9 ? `<circle cx="${x}" cy="${y}" r="${n1(q)}" fill="${c}" opacity="${a}"/>` : star(x, y, 4, 7 + q * 3, 0.2, `fill="${c}" opacity="${a}"`);
  }).join('');
};
export const crescent = (x, y, r, c) => `<defs>${glow('mo', c, 0.4)}</defs><circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#mo)"/><path d="M${x} ${y - r}A${r} ${r} 0 1 0 ${x} ${y + r}A${r * 1.28} ${r * 1.28} 0 0 1 ${x} ${y - r}Z" fill="${c}" transform="rotate(-30 ${x} ${y})"/>`;
export const sun = (x, y, r, c) => `<defs>${glow('su', c, 0.75)}</defs><circle cx="${x}" cy="${y}" r="${r * 4.2}" fill="url(#su)"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity=".9"/>`;

export const dunes = (a, b, c) => `<path d="M0 752C260 690 470 700 760 760S1290 826 1600 716V900H0Z" fill="${a}"/><path d="M0 806C320 750 560 850 860 812S1360 752 1600 806V900H0Z" fill="${b}"/><path d="M0 866C260 832 620 892 900 862S1400 846 1600 862V900H0Z" fill="${c}"/>`;
export const peaks = (a, b, c) => `<path d="M0 700L150 560L250 640L420 470L560 620L690 560L860 690L1010 600L1150 500L1290 610L1420 510L1600 660V900H0Z" fill="${a}"/><path d="M0 790L190 660L330 750L520 640L720 770L930 690L1120 780L1330 650L1600 770V900H0Z" fill="${b}"/><path d="M0 860C220 800 420 840 640 856S1160 800 1600 850V900H0Z" fill="${c}"/>`;

export const palm = (x, y, s, c, f = 1) => {
  const frond = a => `<path d="M0 0C26 -30 66 -32 104 6C70 -12 36 -10 0 0Z" transform="rotate(${a})"/><path d="M0 0C26 -30 66 -32 104 6C70 -12 36 -10 0 0Z" transform="scale(-1 1) rotate(${a})"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s * f} ${s})" fill="${c}"><path d="M-9 0C-2 -90 10 -170 26 -236L37 -234C24 -160 14 -90 13 0Z"/><g transform="translate(32 -238)">${[-52, -28, -4, 22, 48].map(frond).join('')}<circle cx="-7" cy="10" r="7"/><circle cx="7" cy="12" r="7"/><circle cx="0" cy="20" r="6"/></g></g>`;
};

// A branch that bends from a corner into the picture, with leaves on both sides and something on it.
export function branch(x, y, rot, flip, leaf, stem, bit, len = 620) {
  const P = [[0, 0], [len * 0.32, -70], [len * 0.62, 90], [len, 20]], out = [];
  const at = u => [0, 1].map(i => (1 - u) ** 3 * P[0][i] + 3 * (1 - u) ** 2 * u * P[1][i] + 3 * (1 - u) * u * u * P[2][i] + u ** 3 * P[3][i]);
  const n = 17;
  for (let i = 1; i <= n; i++) {
    const u = i / n, [a, b] = at(u), [c, d] = at(u - 0.02), dir = (Math.atan2(b - d, a - c) * 180) / Math.PI, l = 74 - 38 * u;
    for (const side of i === n ? [0] : [-1, 1]) out.push(`<path d="M0 0C${n1(l * 0.3)} ${n1(-l * 0.24)} ${n1(l * 0.75)} ${n1(-l * 0.2)} ${n1(l)} 0C${n1(l * 0.75)} ${n1(l * 0.2)} ${n1(l * 0.3)} ${n1(l * 0.24)} 0 0Z" transform="translate(${n1(a)} ${n1(b)}) rotate(${n1(dir + side * (48 - i % 3 * 6))})" fill="${leaf}" opacity="${side > 0 ? 0.78 : 0.95}"/>`);
    if (i % 3 === 2) out.push(`<g transform="translate(${n1(a)} ${n1(b + (i % 2 ? 24 : -24))}) scale(${n1(1.15 - 0.4 * u)})">${bit(i)}</g>`);
  }
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(1 ${flip})"><path d="M${P[0]}C${P[1]} ${P[2]} ${P[3]}" fill="none" stroke="${stem}" stroke-width="5" stroke-linecap="round"/>${out.join('')}</g>`;
}
export const branches = (leaf, stem, bit) => branch(-20, 40, 12, 1, leaf, stem, bit) + branch(20, -20, 62, -1, leaf, stem, bit, 420) + branch(1620, 860, 192, 1, leaf, stem, bit) + branch(1580, 920, 242, -1, leaf, stem, bit, 420);
export const blossom = (c, m) => () => [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-15" rx="8.5" ry="14" fill="${c}" transform="rotate(${a})"/>`).join('') + `<circle r="5" fill="${m}"/>`;

export const tulip = (x, h, s, lean, c, g) => `<g transform="translate(${x} 900)"><path d="M0 0C${lean * 0.2} ${-h * 0.4} ${lean} ${-h * 0.7} ${lean} ${-h}" fill="none" stroke="${g}" stroke-width="${5 * s}"/>
<path d="M0 0C${-40 * s} ${-h * 0.2} ${-44 * s} ${-h * 0.42} ${-20 * s + lean * 0.3} ${-h * 0.62}C${-18 * s} ${-h * 0.35} ${-6 * s} ${-h * 0.2} 0 0Z" fill="${g}"/>
<g transform="translate(${lean} ${-h}) scale(${s})"><path d="M0 8C-30 4 -34 -34 -26 -66C-16 -54 -8 -46 0 -78C8 -46 16 -54 26 -66C34 -34 30 4 0 8Z" fill="${c}"/><path d="M0 4C-12 -14 -10 -40 0 -62C10 -40 12 -14 0 4Z" fill="#fff" opacity=".28"/></g></g>`;

// A rosette of many layers, as at the beginning of an old book; in a corner only a quarter of it shows.
export const shamsa = (x, y, r, c, c2, a = 1) => `<g opacity="${a}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round">
${star(x, y, 24, r, 0.9, `fill="${c}" fill-opacity=".14"`)}<circle cx="${x}" cy="${y}" r="${n1(r * 0.82)}"/>
${Array.from({ length: 16 }, (_, i) => `<path d="M${x} ${n1(y - r * 0.8)}C${n1(x + r * 0.13)} ${n1(y - r * 0.66)} ${n1(x + r * 0.11)} ${n1(y - r * 0.52)} ${x} ${n1(y - r * 0.42)}C${n1(x - r * 0.11)} ${n1(y - r * 0.52)} ${n1(x - r * 0.13)} ${n1(y - r * 0.66)} ${x} ${n1(y - r * 0.8)}Z" fill="${i % 2 ? c : c2}" fill-opacity="${i % 2 ? 0.22 : 0.5}" transform="rotate(${i * 22.5} ${x} ${y})"/>`).join('')}
${star(x, y, 16, r * 0.42, 0.72, `fill="${c2}" fill-opacity=".45"`)}${star(x, y, 8, r * 0.26, 0.6, `fill="${c}" fill-opacity=".7"`)}</g>`;
export const corners = (c, c2, r = 300, a = 1) => [[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => shamsa(x, y, r, c, c2, a)).join('');

// The great pointed arch of a Persian gateway; what lies outside it is a shade deeper.
const GATE = 'M96 900V372C96 214 400 150 800 26C1200 150 1504 214 1504 372V900', GATE2 = 'M122 900V380C122 238 420 174 800 56C1180 174 1478 238 1478 380V900';
const gate = (t, fill, a = 0.6) => `<path d="M0 0H1600V900H0Z ${GATE}Z" fill="${fill}" fill-opacity="${a}" fill-rule="evenodd"/>${shamsa(250, 70, 110, t.accent, t.brand, 0.55)}${shamsa(1350, 70, 110, t.accent, t.brand, 0.55)}
<path d="${GATE}" fill="none" stroke="${t.accent}" stroke-width="7"/><path d="${GATE2}" fill="none" stroke="${t.accent}" stroke-width="2.5" stroke-dasharray="2 9" stroke-linecap="round"/>`;

// A horseshoe arch of red and pale stones.
const stones = (a, b) => {
  const n = 39, from = 158, to = 382, ri = 492, ro = 584, p = (r, d) => `${n1(r * Math.cos((d * Math.PI) / 180))} ${n1(r * Math.sin((d * Math.PI) / 180))}`;
  return `<g transform="translate(800 640) scale(1.36 1.02)">${Array.from({ length: n }, (_, i) => { const d = from + ((to - from) * i) / n, e = from + ((to - from) * (i + 1)) / n; return `<path d="M${p(ri, d)}A${ri} ${ri} 0 0 1 ${p(ri, e)}L${p(ro, e)}A${ro} ${ro} 0 0 0 ${p(ro, d)}Z" fill="${i % 2 ? b : a}"/>`; }).join('')}<path d="M${p(ri, from)}A${ri} ${ri} 0 1 1 ${p(ri, to)}" fill="none" stroke="${a}" stroke-width="4"/></g>${[58, 1402].map(x => `<rect x="${x}" y="822" width="140" height="16" fill="${a}"/><rect x="${x + 10}" y="838" width="120" height="10" fill="${b}"/><rect x="${x + 22}" y="848" width="96" height="52" fill="${mix(b, a, 0.3)}"/>`).join('')}`;
};

// A band of cut tiles.
const tiles = (id, s, line, fills) => `<pattern id="${id}" width="${s}" height="${s}" patternUnits="userSpaceOnUse"><rect width="${s}" height="${s}" fill="${fills[0]}"/>${star(s / 2, s / 2, 8, s * 0.46, 0.72, `fill="${fills[1]}" stroke="${line}" stroke-width="2.4"`)}${star(s / 2, s / 2, 8, s * 0.2, 0.6, `fill="${fills[2]}"`)}${[[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => `<polygon points="${ngon(x, y, 4, s * 0.2, 0)}" fill="${fills[2]}" stroke="${line}" stroke-width="2.4"/>`).join('')}</pattern>`;
const dado = (line, fills, edge) => `<defs>${tiles('ti', 60, line, fills)}</defs><g transform="translate(0 780)"><rect width="1600" height="120" fill="url(#ti)"/><rect y="-12" width="1600" height="12" fill="${edge}"/><rect y="-18" width="1600" height="3" fill="${edge}"/></g>`;

export const border = (c, c2, w = 26) => `<defs><pattern id="bo" width="40" height="40" patternUnits="userSpaceOnUse"><polygon points="${ngon(20, 20, 4, 11, 0)}" fill="${c}"/><circle cx="0" cy="20" r="3.5" fill="${c}"/><circle cx="40" cy="20" r="3.5" fill="${c}"/><circle cx="20" cy="0" r="3.5" fill="${c}"/><circle cx="20" cy="40" r="3.5" fill="${c}"/></pattern></defs>
<path d="M0 0H1600V900H0Z M${w} ${w}V${H - w}H${W - w}V${w}Z" fill="${c2}" fill-opacity=".6" fill-rule="evenodd"/><path d="M0 0H1600V900H0Z M${w} ${w}V${H - w}H${W - w}V${w}Z" fill="url(#bo)" fill-opacity=".85" fill-rule="evenodd"/>
<rect x="${w}" y="${w}" width="${W - 2 * w}" height="${H - 2 * w}" fill="none" stroke="${c}" stroke-width="3"/><rect x="${w + 8}" y="${w + 8}" width="${W - 2 * w - 16}" height="${H - 2 * w - 16}" fill="none" stroke="${c}" stroke-width="1.2"/>`;

const lattice = (t, w = 150) => `<defs><pattern id="la" width="75" height="75" patternUnits="userSpaceOnUse"><g fill="none" stroke="${t.accent}" stroke-width="3"><polygon points="${ngon(37.5, 37.5, 4, 37.5, 0)}"/><polygon points="${ngon(37.5, 37.5, 4, 37.5, 45)}"/></g>${star(37.5, 37.5, 8, 13, 0.6, `fill="${t.accent}"`)}</pattern></defs>
${[0, W - w].map(x => `<rect x="${x}" width="${w}" height="900" fill="${mix(t.bg2, '#000000', 0.35)}" fill-opacity=".7"/><rect x="${x}" width="${w}" height="900" fill="url(#la)" opacity=".7"/><rect x="${x ? x - 8 : w}" width="8" height="900" fill="${t.accent}" opacity=".8"/>`).join('')}`;

const carpet = t => [[0, 22, t.brand], [22, 70, mix(t.bg2, '#000000', 0.2)], [92, 16, t.brand]].map(([x, w, c]) => `<rect x="${x}" width="${w}" height="900" fill="${c}"/><rect x="${W - x - w}" width="${w}" height="900" fill="${c}"/>`).join('')
  + [57, W - 57].map(x => Array.from({ length: 9 }, (_, i) => { const y = 50 + i * 100; return star(x, y, 8, 30, 0.7, `fill="${t.accent}"`) + star(x, y, 8, 18, 0.6, `fill="${i % 2 ? t.brand : t.bg1}"`) + `<polygon points="${ngon(x, y + 50, 4, 12, 0)}" fill="${t.accent}" opacity=".7"/>`; }).join('')).join('')
  + [22, 92, 108, W - 22, W - 92, W - 108].map(x => `<path d="M${x} 0V900" stroke="${t.accent}" stroke-width="2.5"/>`).join('') + shamsa(800, 450, 400, t.accent, t.brand, 0.2);

const belt = t => `<defs><linearGradient id="be" x2="0" y2="1"><stop offset="0" stop-color="${mix(t.accent, '#ffffff', 0.35)}"/><stop offset=".5" stop-color="${t.accent}"/><stop offset="1" stop-color="${mix(t.accent, '#000000', 0.35)}"/></linearGradient></defs><rect y="752" width="1600" height="92" fill="url(#be)"/><rect y="738" width="1600" height="5" fill="${t.accent}"/><rect y="853" width="1600" height="5" fill="${t.accent}"/>`
  + Array.from({ length: 17 }, (_, i) => star(i * 100, 798, 8, 36, 0.7, `fill="${t.bg2}"`) + star(i * 100, 798, 8, 18, 0.6, `fill="${t.accent}"`) + `<polygon points="${ngon(i * 100 + 50, 798, 4, 13, 0)}" fill="${t.bg2}"/>`).join('') + corners(t.accent, t.brand, 170, 0.6).split('</g>').slice(0, 2).join('</g>') + '</g>';

const garland = cols => {
  const rope = (x0, x1, y, dip) => {
    const at = u => [x0 + (x1 - x0) * u, y + 4 * dip * u * (1 - u)], n = 9;
    return `<path d="M${x0} ${y}Q${(x0 + x1) / 2} ${y + 2 * dip} ${x1} ${y}" fill="none" stroke="${cols[3]}" stroke-width="3"/>` + Array.from({ length: n }, (_, i) => { const [a, b] = at((i + 0.5) / n); return i % 3 === 1 ? star(n1(a), n1(b + 22), 8, 20, 0.6, `fill="${cols[i % 3]}"`) : `<path d="M${n1(a - 21)} ${n1(b)}H${n1(a + 21)}L${n1(a)} ${n1(b + 50)}Z" fill="${cols[i % 3]}"/>`; }).join('');
  };
  return rope(-60, 560, 10, 74) + rope(520, 1080, -30, 50) + rope(1040, 1660, 10, 74);
};

const sea = t => {
  const row = (y, r, c, a, off) => `<path d="${Array.from({ length: Math.ceil(W / r) + 2 }, (_, i) => `M${i * r - off} ${y}a${r / 2} ${r / 2.6} 0 0 1 ${r} 0`).join('')}" fill="none" stroke="${c}" stroke-width="3" opacity="${a}"/>`;
  return `<path d="M0 690H1600V900H0Z" fill="${mix(t.bg2, t.brand, 0.35)}"/><path d="M0 690H1600" stroke="${t.accent}" stroke-width="2" opacity=".5"/>` + [[722, 60], [758, 76], [800, 94], [850, 116]].map(([y, r], i) => row(y, r, t.accent, 0.22 + i * 0.07, i % 2 ? r / 2 : 0)).join('')
    + [0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${1300 + (i % 2 ? 10 : -8)}" cy="${706 + i * 30}" rx="${44 + i * 14}" ry="4" fill="${t.accent}" opacity="${n1(0.75 - i * 0.1)}"/>`).join('');
};

// ---------- the scenes ----------
// name: what the theme maker calls it (My themes, "Decoration"). make(t) gives the inside of the drawing.

export const SCENES = {
  corners: { name: 'Corner rosettes', make: t => corners(t.accent, t.brand) },
  gate: { name: 'Great arch', make: t => gate(t, dark(t) ? mix(t.bg2, '#000000', 0.3) : mix(t.bg2, t.brand, 0.22)) },
  stones: { name: 'Striped arch', make: t => stones(t.accent, mix(t.bg1, '#ffffff', 0.5)) },
  tiles: { name: 'Band of tiles', make: t => dado(mix(t.bg1, '#ffffff', 0.7), [t.brand, t.accent, mix(t.bg1, t.accent, 0.16)], t.accent) },
  court: { name: 'Courtyard', make: t => gate(t, mix(t.bg2, t.brand, 0.3), 0.55) + dado(mix(t.bg1, '#ffffff', 0.6), [t.accent, mix(t.accent, '#ffffff', 0.35), t.brand], t.brand) },
  lattice: { name: 'Carved window screens', make: t => lattice(t) },
  lanterns: { name: 'Lanterns', make: t => lanterns(t) },
  lanternsky: { name: 'Lanterns and stars', make: t => stars(t, 77, 90) + lanterns(t) },
  stars: { name: 'Sky full of stars', make: t => stars(t, 4242, 230, 860) + crescent(1330, 190, 64, t.accent) },
  dunes: { name: 'Dunes at night', make: t => stars(t, 99, 110) + crescent(1330, 180, 58, t.accent) + dunes(mix(t.bg2, t.accent, 0.3), mix(t.bg2, t.accent, 0.19), mix(t.bg2, t.accent, 0.1)) },
  sunrise: { name: 'Sunrise', make: t => sun(800, 748, 84, t.accent) + dunes(mix(t.bg2, t.accent, 0.22), mix(t.bg2, '#000000', 0.15), mix(t.bg2, '#000000', 0.36)) },
  sunset: { name: 'Sunset with palms', make: t => sun(1230, 690, 92, t.accent) + dunes(mix(t.bg2, t.accent, 0.26), mix(t.bg2, '#000000', 0.2), mix(t.bg2, '#000000', 0.45)) + palm(90, 850, 1.75, mix(t.bg2, '#000000', 0.55)) + palm(240, 880, 1.05, mix(t.bg2, '#000000', 0.55), -1) + palm(1490, 870, 1.3, mix(t.bg2, '#000000', 0.55), -1) },
  sea: { name: 'Sea by moonlight', make: t => stars(t, 31, 100, 600) + crescent(1300, 190, 66, t.accent) + sea(t) },
  mountains: { name: 'Mountains', make: t => sun(1180, 330, 60, mix(t.bg1, '#ffffff', 0.7)) + peaks(mix(t.bg2, t.brand, 0.22), mix(t.bg2, t.brand, 0.42), mix(t.bg2, t.brand, 0.62)) },
  palms: { name: 'Palm grove', make: t => dunes(mix(t.bg2, t.brand, 0.2), mix(t.bg2, t.brand, 0.38), mix(t.bg2, t.brand, 0.58)) + [[84, 850, 1.75, 1], [236, 880, 1.05, -1], [360, 836, 0.7, 1], [1240, 836, 0.7, -1], [1364, 880, 1.05, 1], [1516, 850, 1.75, -1]].map(([x, y, s, f]) => palm(x, y, s, mix(t.brand, t.bg1, s > 1.5 ? 0.22 : 0.4), f)).join('') },
  olive: { name: 'Olive branches', make: t => branches(t.accent, t.brand, () => `<ellipse rx="10" ry="15" fill="${mix(t.accent, '#000000', 0.45)}"/><ellipse cx="-3" cy="-5" rx="2.5" ry="4" fill="#fff" opacity=".45"/>`) },
  pomegranate: { name: 'Pomegranates', make: t => branches(t.brand, mix(t.brand, '#3a2010', 0.6), () => `<path d="M-7 -20L-10 -35L-3 -28L0 -37L3 -28L10 -35L7 -20Z" fill="${mix(t.accent, '#000000', 0.15)}"/><circle r="23" fill="${t.accent}"/><circle cx="-8" cy="-8" r="6" fill="#fff" opacity=".25"/>`) },
  jasmine: { name: 'Jasmine', make: t => branches(dark(t) ? mix(t.brand, t.accent, 0.15) : t.brand, mix(t.brand, t.accent, 0.3), blossom(dark(t) ? '#ffffff' : mix(t.accent, '#ffffff', 0.35), t.accent)) },
  tulips: { name: 'Tulips', make: t => [[40, 300, 1.2, -14], [112, 210, 1, 12], [190, 330, 1.25, 10], [270, 180, 0.9, -8], [344, 240, 1, 16], [430, 130, 0.75, 6], [1170, 130, 0.75, -6], [1256, 240, 1, -16], [1330, 180, 0.9, 8], [1410, 330, 1.25, -10], [1488, 210, 1, -12], [1560, 300, 1.2, 14]].map(([x, h, s, l], i) => tulip(x, h, s, l, i % 3 === 1 ? t.brand : t.accent, mix('#2f7a4a', t.brand, 0.2))).join('') },
  frame: { name: 'Golden frame', make: t => border(t.accent, dark(t) ? mix(t.bg2, '#000000', 0.3) : t.brand) + corners(t.accent, t.brand, 150, 0.95) },
  page: { name: 'Old book page', make: t => corners(t.accent, t.brand, 230, 0.9) + border(t.accent, dark(t) ? mix(t.bg2, '#000000', 0.35) : t.brand, 20) + shamsa(800, 450, 410, t.accent, t.brand, 0.13) },
  carpet: { name: 'Carpet', make: carpet },
  belt: { name: 'Golden band', make: belt },
  garland: { name: 'Garlands', make: t => garland([t.accent, t.brand, '#e9a21c', mix(t.ink, mid(t), 0.3)]) },
};

export const sceneUrl = (key, t, address) => {
  const body = Object.prototype.hasOwnProperty.call(SCENES, key) ? SCENES[key].make(t).replace(/\n/g, '') : '';      // (empty: its file is not here yet, themes.js)
  return body ? `url("${address(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${body}</svg>`)}")` : 'none';
};

// ---------- the ready themes ----------
// [key, name, group, tone, background top, background bottom, words, highlight, second colour, pattern, its strength, scene]
export const GROUPS = { tiles: 'Tiles and arches', sky: 'Skies and landscapes', garden: 'Gardens', book: 'Books and cloth', days: 'Ramadan, Eid and Hajj' };
export const READY = [
  ['samarkand', 'Samarkand', 'tiles', 'dark', '#0f5f7a', '#062a40', '#f3fbfb', '#f0c25e', '#1a8a9a', 'girih', 0.2, 'corners'],
  ['isfahan', 'Isfahan Gate', 'tiles', 'dark', '#1f55a6', '#0c2050', '#f4f7ff', '#f2cf7a', '#2a7fc0', 'petals', 0.14, 'gate'],
  ['zellij', 'Moroccan Tiles', 'tiles', 'light', '#fbfaf3', '#e0eee6', '#12403a', '#1f7a5c', '#1d5f9e', 'star8small', 0.2, 'tiles'],
  ['cordoba', 'Cordoba Arch', 'tiles', 'light', '#fbf1df', '#f2deba', '#4a1d12', '#b8432c', '#8a5a2b', 'hex6', 0.14, 'stones'],
  ['marrakesh', 'Marrakesh Lanterns', 'tiles', 'dark', '#8f3f27', '#3f1610', '#fff1df', '#f0b45a', '#b5562b', 'star8', 0.16, 'lanterns'],
  ['courtyard', 'Sunny Courtyard', 'tiles', 'light', '#fbf0da', '#ecd7ae', '#3c2a18', '#1d6f8f', '#b0622e', 'diamonds', 0.1, 'court'],
  ['pearl', 'Wood and Pearl', 'tiles', 'dark', '#543524', '#20130c', '#fbf0dd', '#e9d8b4', '#8a5a36', 'star8', 0.1, 'lattice'],
  ['desertnight', 'Desert Night', 'sky', 'dark', '#22346b', '#0a1026', '#f3f0ff', '#f0cf86', '#3d5aa0', 'plain', 0, 'dunes'],
  ['dawn', 'First Light', 'sky', 'dark', '#34447f', '#6b3d5c', '#fff3ea', '#ffc79a', '#8a5a90', 'plain', 0, 'sunrise'],
  ['sunset', 'Palm Sunset', 'sky', 'dark', '#84332f', '#2d1133', '#fff0e0', '#ffb45e', '#b04a4a', 'plain', 0, 'sunset'],
  ['moonsea', 'Moonlit Sea', 'sky', 'dark', '#164d76', '#051a30', '#eef8ff', '#d6eaf7', '#2a7a9c', 'plain', 0, 'sea'],
  ['mountains', 'Mountain Mist', 'sky', 'light', '#f4f8fa', '#d3e0e8', '#1f3646', '#2f7288', '#4a6a80', 'circles', 0.07, 'mountains'],
  ['olive', 'Olive Branch', 'garden', 'light', '#f9faef', '#e3e8ce', '#2f3a1e', '#6b7d2e', '#8a6a2e', 'circles', 0.08, 'olive'],
  ['pomegranate', 'Pomegranate Garden', 'garden', 'light', '#fef6ec', '#f7e0cc', '#4a1520', '#b02a3a', '#3f6b3a', 'petals', 0.1, 'pomegranate'],
  ['jasmine', 'Jasmine Evening', 'garden', 'dark', '#23624e', '#0b2c26', '#f4fbf2', '#f7eec0', '#3f8f6a', 'plain', 0, 'jasmine'],
  ['tulips', 'Tulip Garden', 'garden', 'light', '#fbfdff', '#dfeaf7', '#14306a', '#c8372d', '#1c62b0', 'ogee', 0.1, 'tulips'],
  ['palms', 'Palm Grove', 'garden', 'light', '#fafae8', '#dcead0', '#1f3a20', '#a8741c', '#2f7a45', 'plain', 0, 'palms'],
  ['emerald', 'Emerald and Gold', 'book', 'dark', '#11623f', '#04241a', '#f3fbef', '#e6c15a', '#1f8a5a', 'girih', 0.17, 'frame'],
  ['indigo', 'Indigo Manuscript', 'book', 'dark', '#1f3278', '#0a1236', '#f7eed6', '#e5c06a', '#3a4fa0', 'star8small', 0.1, 'page'],
  ['illumination', 'Golden Page', 'book', 'light', '#fdf9ee', '#f3e8cb', '#1f2f6a', '#a97a1e', '#2347a0', 'petals', 0.1, 'page'],
  ['carpet', 'Silk Carpet', 'book', 'dark', '#82232a', '#360a10', '#fdf0dc', '#eec07a', '#2a4a7a', 'diamonds', 0.12, 'carpet'],
  ['blackgold', 'Black and Gold', 'book', 'dark', '#2a2a2a', '#0a0a0a', '#f8f0dc', '#d9b04c', '#6a5522', 'star8', 0.13, 'belt'],
  ['damask', 'Damask', 'book', 'dark', '#5c3568', '#240f2d', '#fbf0fb', '#e3b7c9', '#8a5a9a', 'ogee', 0.2, 'corners'],
  ['lanterns', 'Ramadan Lanterns', 'days', 'dark', '#44318c', '#140b35', '#f8f2ff', '#f6c765', '#7a55c0', 'plain', 0, 'lanternsky'],
  ['lastten', 'Last Ten Nights', 'days', 'dark', '#1a2c66', '#050a1e', '#eef4ff', '#e8edf8', '#4a6ac0', 'plain', 0, 'stars'],
  ['garland', 'Eid Garlands', 'days', 'light', '#fffbf2', '#dcf1ec', '#17494a', '#d9603a', '#1d8a86', 'burst', 0.22, 'garland'],
  ['hajj', 'Hajj Season', 'days', 'light', '#fcf6e9', '#eedfc1', '#42331c', '#8a6a2a', '#a8794a', 'hex6', 0.08, 'mountains'],
];
