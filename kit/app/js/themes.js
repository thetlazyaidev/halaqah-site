// Themes: each one is a set of colours plus a repeating pattern drawn from Islamic
// geometric and floral art. Patterns are generated here as small SVG tiles.
// To add a theme, add a line (and, if it has them, its pattern and scene) in one of the eight files themes-west.js, -east, -sky,
// -garden, -cloth, -days, -nights, -ornament: their headers say how. Then run tools/themes-index.js. tools/themes-test.js checks every theme.
// The eight files hold the drawings and are large, so they are fetched only when one of their themes is worn or shown ("the drawings that
// come later", below). Every theme's name and colours are here from the start (themes-index.js), so nothing ever shows in wrong colours.

import { SCENES, READY, sceneUrl } from './scenes.js';
import { tl } from './i18n-lead.js';
import { ngon, starPts } from './geometry.js';
export { ngon, starPts } from './geometry.js';
import { INDEX } from './themes-index.js';

export const tile = (w, h, body, attrs = '') => ({ w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" ${attrs}>${body}</svg>` });

// Eight-point star and cross tiling (khatam), the classic of Andalusian tilework.
function star8(c, s = 96) {
  const h = s / 2;
  const corners = [[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => `<polygon points="${ngon(x, y, 4, 7, 0)}"/>`).join('');
  return tile(s, s,
    `<polygon points="${ngon(h, h, 4, h, 0)}"/><polygon points="${ngon(h, h, 4, h, 45)}"/><polygon points="${starPts(h, h, 8, h * 0.36, h * 0.275, 22.5)}"/>${corners}`,
    `fill="none" stroke="${c}" stroke-width="1.3"`);
}

// Six-point stars on a triangular grid.
function hex6(c) {
  const w = 84, h = +(w * Math.sqrt(3)).toFixed(2), r = w / 2;
  const star = (x, y) => `<polygon points="${ngon(x, y, 3, r, 0)}"/><polygon points="${ngon(x, y, 3, r, 180)}"/>`;
  return tile(w, h, [[w / 2, h / 2], [0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => star(x, y)).join(''), `fill="none" stroke="${c}" stroke-width="1.2"`);
}

// A night sky: sparkles, a crescent and small stars.
function nights(c) {
  const s = 240;
  const spark = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;
  const dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const crescent = (x, y, r) => `<path d="M${x} ${y - r}A${r} ${r} 0 1 0 ${x} ${y + r}A${r * 1.32} ${r * 1.32} 0 0 1 ${x} ${y - r}Z" transform="rotate(-28 ${x} ${y})"/>`;
  return tile(s, s,
    crescent(178, 62, 20) + spark(46, 40, 11) + spark(120, 150, 8) + spark(210, 188, 12) + spark(70, 208, 6) +
    dot(18, 120, 1.6) + dot(96, 84, 1.4) + dot(150, 28, 1.8) + dot(228, 118, 1.5) + dot(164, 214, 1.4) + dot(30, 176, 1.3) + dot(112, 226, 1.7) + dot(200, 12, 1.2),
    `fill="${c}"`);
}

// Ogee lattice with a small tulip, after Iznik tiles.
function ogee(c, c2) {
  const w = 92, h = 144, m = w / 2, q = h / 2;
  const og = `M${m} 0C${w * 0.8} ${h * 0.2} ${w} ${h * 0.32} ${w} ${q}C${w} ${h * 0.68} ${w * 0.8} ${h * 0.8} ${m} ${h}C${w * 0.2} ${h * 0.8} 0 ${h * 0.68} 0 ${q}C0 ${h * 0.32} ${w * 0.2} ${h * 0.2} ${m} 0Z`;
  const tulip = (x, y) => `<path d="M${x} ${y - 13}c-8 7-8 17 0 25 8-8 8-18 0-25z" fill="${c2}" stroke="none"/><path d="M${x - 11} ${y - 4}c1 9 5 14 11 16M${x + 11} ${y - 4}c-1 9-5 14-11 16M${x} ${y + 12}v9"/>`;
  const dots = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" fill="${c2}" stroke="none"/>`).join('');
  return tile(w, h, `<path d="${og}"/>${tulip(m, q)}${dots}`, `fill="none" stroke="${c}" stroke-width="1.4" stroke-linecap="round"`);
}

// Festive scatter of small stars and dots.
function burst(cols) {
  const s = 220;
  const star = (x, y, r, i) => `<polygon points="${starPts(x, y, 8, r, r * 0.58)}" fill="${cols[i % cols.length]}"/>`;
  const dot = (x, y, r, i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cols[i % cols.length]}"/>`;
  const dia = (x, y, r, i) => `<polygon points="${ngon(x, y, 4, r, 0)}" fill="${cols[i % cols.length]}"/>`;
  return tile(s, s,
    star(36, 44, 13, 0) + star(150, 30, 8, 1) + star(190, 130, 14, 2) + star(84, 150, 9, 1) + star(26, 190, 7, 2) + star(128, 196, 11, 0) +
    dot(96, 62, 4, 2) + dot(206, 60, 3, 0) + dot(58, 108, 3, 1) + dot(150, 100, 4, 0) + dot(172, 182, 3, 1) + dot(70, 204, 3, 0) +
    dia(112, 116, 6, 2) + dia(14, 132, 5, 0) + dia(202, 204, 5, 1));
}

// Twelve-point rosettes with small six-point stars between them.
function girih(c) {
  const s = 100, h = s / 2;
  const corners = [[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => `<polygon points="${starPts(x, y, 6, 11, 6)}"/>`).join('');
  return tile(s, s, `<polygon points="${starPts(h, h, 12, h * 0.62, h * 0.42)}"/><circle cx="${h}" cy="${h}" r="${h * 0.2}"/>${corners}`,
    `fill="none" stroke="${c}" stroke-width="1.2"`);
}

// Interlaced circles on a triangular grid: the flower-like pattern of overlapping rings.
function circles(c) {
  const r = 26, w = r, h = +(r * Math.sqrt(3)).toFixed(2);
  let body = '';
  for (let j = -1; j <= 2; j++) for (let i = -2; i <= 3; i++) {
    const x = i * w + (j % 2 ? w / 2 : 0), y = (j * h) / 2;
    body += `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}"/>`;
  }
  return tile(w, h, body, `fill="none" stroke="${c}" stroke-width="1"`);
}

// Four petals and four small leaves, a simple floral tile.
function petals(c, c2) {
  const s = 84, h = s / 2;
  const petal = rot => `<path d="M${h} ${h}C${h - 11} ${h - 10} ${h - 9} ${h - 26} ${h} ${h - 30}C${h + 9} ${h - 26} ${h + 11} ${h - 10} ${h} ${h}Z" transform="rotate(${rot} ${h} ${h})"/>`;
  const leaf = rot => `<path d="M${h} ${h - 6}C${h - 4} ${h - 12} ${h - 3} ${h - 17} ${h} ${h - 19}C${h + 3} ${h - 17} ${h + 4} ${h - 12} ${h} ${h - 6}Z" fill="${c2}" stroke="none" transform="rotate(${rot} ${h} ${h})"/>`;
  const dots = [[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="${c2}" stroke="none"/>`).join('');
  return tile(s, s, [0, 90, 180, 270].map(petal).join('') + [45, 135, 225, 315].map(leaf).join('') + `<circle cx="${h}" cy="${h}" r="3"/>` + dots,
    `fill="none" stroke="${c}" stroke-width="1.3" stroke-linejoin="round"`);
}

// Nested diamonds, like a woven lattice.
function diamonds(c) {
  const s = 64, h = s / 2;
  return tile(s, s, `<polygon points="${ngon(h, h, 4, h, 0)}"/><polygon points="${ngon(h, h, 4, h * 0.55, 0)}"/><circle cx="${h}" cy="${h}" r="2.4" fill="${c}"/>`
    + [[0, 0], [s, 0], [0, s], [s, s]].map(([x, y]) => `<polygon points="${ngon(x, y, 4, h * 0.55, 0)}"/>`).join(''),
    `fill="none" stroke="${c}" stroke-width="1.2"`);
}

// The patterns a theme you make yourself can use. Each takes the theme's colours.
export const PATTERNS = {
  star8: { name: 'Eight-point stars', make: t => star8(t.accent) },
  star8small: { name: 'Small eight-point stars', make: t => star8(t.accent, 72) },
  hex6: { name: 'Six-point stars', make: t => hex6(t.accent) },
  girih: { name: 'Twelve-point rosettes', make: t => girih(t.accent) },
  circles: { name: 'Interlaced circles', make: t => circles(t.accent) },
  diamonds: { name: 'Diamonds', make: t => diamonds(t.accent) },
  petals: { name: 'Four petals', make: t => petals(t.accent, t.brand) },
  ogee: { name: 'Tulip lattice', make: t => ogee(t.brand, t.accent) },
  nights: { name: 'Night sky', make: t => nights(t.accent) },
  burst: { name: 'Festive stars', make: t => burst([t.accent, t.brand, t.ink]) },
  plain: { name: 'Plain (no pattern)', make: () => tile(8, 8, '') },
  own: { name: 'Your own pattern', make: t => (t.data && t.data.tile ? { w: t.data.tileW, h: t.data.tileH, url: t.data.tile } : tile(8, 8, '')) }, // a picture the leader added, repeated
};

export const THEMES = {
  andalus: {
    name: 'Andalus', tone: 'dark', bg1: '#0e4a47', bg2: '#06282b', ink: '#f8f1e1', ink2: '#b9d2c9',
    panel: '#fbf6ea', panelInk: '#17302d', panelInk2: '#5d726d', accent: '#e0b04a', accentInk: '#2b1d02',
    brand: '#0f6f60', brandInk: '#ffffff', pattern: t => star8(t.accent), patternOp: 0.17,
  },
  ramadan: {
    name: 'Ramadan Nights', tone: 'dark', bg1: '#1d2566', bg2: '#080b26', ink: '#f5f1ff', ink2: '#b9bde6',
    panel: '#f7f4ff', panelInk: '#1b1d44', panelInk2: '#646896', accent: '#f3cc6a', accentInk: '#2b2000',
    brand: '#4a4fc0', brandInk: '#ffffff', pattern: t => nights(t.accent), patternOp: 0.5,
  },
  eid: {
    name: 'Eid', tone: 'light', bg1: '#fff7ea', bg2: '#ffe0c7', ink: '#4a1942', ink2: '#8a5a80',
    panel: '#ffffff', panelInk: '#3a1838', panelInk2: '#8a6a86', accent: '#d93f76', accentInk: '#ffffff',
    brand: '#168f9e', brandInk: '#ffffff', pattern: () => burst(['#d93f76', '#168f9e', '#e9a21c']), patternOp: 0.42,
  },
  iznik: {
    name: 'Iznik', tone: 'light', bg1: '#f8fcfe', bg2: '#d9eaf5', ink: '#0f2f66', ink2: '#4f6f9b',
    panel: '#ffffff', panelInk: '#12305f', panelInk2: '#5a7397', accent: '#c8372d', accentInk: '#ffffff',
    brand: '#1456b0', brandInk: '#ffffff', pattern: () => ogee('#1456b0', '#18a7b5'), patternOp: 0.24,
  },
  desert: {
    name: 'Desert Journey', tone: 'light', bg1: '#f3e3c2', bg2: '#dcc08f', ink: '#40290f', ink2: '#7a5a36',
    panel: '#fffaf0', panelInk: '#3d2a17', panelInk2: '#7f6a55', accent: '#b5562b', accentInk: '#ffffff',
    brand: '#7a4b22', brandInk: '#ffffff', pattern: () => hex6('#8a5a2b'), patternOp: 0.22,
  },
  manuscript: {
    name: 'Manuscript', tone: 'light', bg1: '#f8efd6', bg2: '#e9d9b0', ink: '#1f2a52', ink2: '#5d6790',
    panel: '#fffdf6', panelInk: '#1f2a52', panelInk2: '#666e8f', accent: '#b8892b', accentInk: '#ffffff',
    brand: '#1f3f8f', brandInk: '#ffffff', pattern: t => star8(t.accent, 72), patternOp: 0.22,
  },
};

// The first six, which are also the menu colours a student can choose (view-portal.js). The others are added below from scenes.js.
export const CORE = Object.keys(THEMES);
for (const [k, group] of Object.entries({ andalus: 'tiles', iznik: 'tiles', desert: 'sky', manuscript: 'book', ramadan: 'days', eid: 'days' })) THEMES[k].group = group;

// Themes the leader made (ids like "my:abc123"). They are not in THEMES, so lists of the
// built-in themes stay as they are; registerTheme() adds one for this page.
const CUSTOM = new Map();
const look = id => (Object.prototype.hasOwnProperty.call(THEMES, id) ? THEMES[id] : CUSTOM.get(id));
const known = id => (isPic(id) ? picBase(PIC_TONE.get(id)) : look(id) ? id : 'andalus');

// "Your own picture" (mytheme.js): a lesson whose theme is "pic:KEY" shows the leader's picture under a veil,
// and wears the colours of a built-in theme that suits the veil: Andalus on a dark veil, Manuscript on a light one.
export const isPic = id => typeof id === 'string' && /^pic:[\w-]{1,40}$/.test(id);
export const picBase = tone => (tone === 'light' ? 'manuscript' : 'andalus');
const PIC_TONE = new Map(); // id -> 'dark' | 'light', learnt from applyTheme(id, { tone })

export const themeOf = id => (isPic(id) ? { ...THEMES[picBase(PIC_TONE.get(id))], name: tl('Your own picture') } : look(id) || THEMES.andalus);

// ---------- colour sums ----------
// A theme only has to name its main colours. Everything else (soft tints, button edges, the
// shade of a colour that is safe to use for words) is worked out here, so that every theme,
// including one you add yourself, ends up with text you can read and parts that match.

const full = h => (h.length === 4 ? '#' + [...h.slice(1)].map(c => c + c).join('') : h);
const rgbOf = hex => { const n = parseInt(full(hex).slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const hexOf = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const rgba = (hex, a) => `rgba(${rgbOf(hex).join(', ')}, ${a})`;

// One colour moved part of the way (t from 0 to 1) towards another.
export const mix = (a, b, t) => { const x = rgbOf(a), y = rgbOf(b); return hexOf(x.map((v, i) => v + (y[i] - v) * t)); };

const LUM = new Map();      // the same few colours are asked for again and again
const lum = hex => {
  let v = LUM.get(hex);
  if (v === undefined) { if (LUM.size > 4000) LUM.clear(); LUM.set(hex, v = lumOf(hex)); }
  return v;
};
const lumOf = hex => {
  const [r, g, b] = rgbOf(hex).map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

// How clearly one colour stands out from another: 1 is invisible, 21 is black on white.
// Words want 4.5 or more; large shapes and outlines want 3.
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// The same colour, deepened or lightened only as far as needed to be read on every given background.
export function legible(fg, bgs, min = 4.5) {
  const worst = c => Math.min(...bgs.map(b => contrast(c, b)));
  if (worst(fg) >= min) return full(fg);
  const to = bgs.reduce((s, b) => s + lum(b), 0) / bgs.length > 0.35 ? '#000000' : '#ffffff';
  // On a mid-tone the first way may not get there (white on mid-grey), so the other way is tried too.
  for (const way of [to, to === '#000000' ? '#ffffff' : '#000000']) {
    for (let t = 0.05; t < 1; t += 0.05) { const c = mix(fg, way, t); if (worst(c) >= min) return c; }
    if (worst(way) >= min) return way;
  }
  return worst('#000000') > worst('#ffffff') ? '#000000' : '#ffffff';
}

// A filled shape and the words on it. The theme's own choice is kept when a small nudge to the
// fill makes it readable; otherwise the words switch to whichever of dark or white reads best.
function pair(fill, ink) {
  const nudge = (f, k) => {
    const away = lum(k) > 0.5 ? '#000000' : '#ffffff';
    for (let t = 0; t <= 0.101; t += 0.02) { const c = mix(f, away, t); if (contrast(k, c) >= 4.5) return c; }
    return null;
  };
  const kept = nudge(fill, ink);
  if (kept) return [kept, full(ink)];
  const dark = mix(fill, '#000000', 0.86), best = contrast(dark, fill) >= contrast('#ffffff', fill) ? dark : '#ffffff';
  return [nudge(fill, best) || full(fill), best];
}

// The top edge of a filled button: lighter than the fill, but only as far as its words stay readable.
// When it cannot be lighter at all (white words on a mid-tone), the depth comes from a deeper foot instead.
function shade(fill, ink, most) {
  let top = fill;
  for (let k = most; k > 0.001; k -= 0.03) { const c = mix(fill, '#ffffff', k); if (contrast(ink, c) >= 4.5) { top = c; break; } }
  return [top, contrast(top, fill) < 1.06 ? mix(fill, '#000000', 0.14) : fill];
}

const derived = new Map();
function derive(key) {
  if (derived.has(key)) return derived.get(key);
  const t = look(key), d = t.made || compute(t);
  derived.set(key, d);
  return d;
}
// What is worked out for a theme: { worst, grounds, art, vars } (tools/themes-test.js, app/lab/themes.html).
export const derivedOf = id => derive(known(id));
derive.fresh = t => (t.made || compute(t)).vars;
// The variables of a theme that is being made, without keeping it (view-themes.js, while a colour is slid).
export const varsFor = data => derive.fresh(build(data));
// A drawing as an address in CSS: the text itself, or (for the small slides, of which a page shows a hundred) a short link made once.
const inText = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
const asLink = svg => { try { return URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); } catch { return inText(svg); } };
function compute(t, address = inText) {
  partsOf(t).forEach(fetchPart);      // (its drawings come later: then addPart has this worked out again)
  const p = t.pattern(t), dark = t.tone === 'dark', bgs = [t.bg1, t.bg2];
  const pSize = (t.data && t.data.size) || 1, pw = +(p.w * pSize).toFixed(2), ph = +(p.h * pSize).toFixed(2), pUrl = p.url || p.svg ? `url("${p.url || address(p.svg)}")` : 'none';
  const [accent, accentInk] = pair(t.accent, t.accentInk), [brand, brandInk] = pair(t.brand, t.brandInk);
  const panelHi = mix(t.panel, '#ffffff', 0.6), brandSoft = mix(t.panel, brand, 0.1), brandSoft2 = mix(t.panel, brand, 0.19);
  const brandText = legible(brand, [t.panel, panelHi, brandSoft, brandSoft2]);
  const [accentTop, accentBody] = shade(accent, accentInk, 0.24), [brandTop, brandBody] = shade(brand, brandInk, 0.18);
  // Every surface that words written "on the background" can land on: both ends of the background,
  // and the see-through panes that are laid over it (soft tints, frosted glass).
  // The glass pane is smoked on a dark theme and frosted on a light one, so words on it gain contrast either way.
  const pane = dark ? mix(t.bg2, '#000000', 0.4) : mix(t.panel, '#ffffff', 0.5), paneA = dark ? 0.62 : 0.8;
  // Soft surfaces on the background are nearly solid, so the pattern cannot show through the words on them.
  // Their colour is chosen so that they look the same as a light tint of the words colour would.
  const mid = mix(t.bg1, t.bg2, 0.6), SOLID = 0.86, tintOf = k => mix(mid, t.ink, k / SOLID);
  const pane2 = dark ? tintOf(0.15) : pane, pane2A = dark ? SOLID : 0.86;
  const glassOn = bgs.map(b => mix(b, pane, paneA));
  // The pattern is calmed behind the middle of the screen by a wash of the page's own colours
  // (base.css): what is left of it there is about the same for every theme, however strong it is at the edges.
  // A made theme can do without the wash (back: 'clear' or 'box', see cleanData): then its pattern is the same everywhere.
  const even = t.back === 'clear' || t.back === 'box', op = +t.patternOp || 0, wash = even ? 0 : Math.max(0, Math.min(0.85, 1 - 0.085 / Math.max(op, 0.001))), left = even ? Math.min(op, 0.12) : op * (1 - wash);
  const grounds = [...bgs.flatMap(b => [b, mix(b, t.accent, left), ...(p.url ? [mix(b, '#000000', left), mix(b, '#ffffff', left)] : []), mix(b, tintOf(0.09), SOLID), mix(b, tintOf(0.17), SOLID), mix(b, pane2, pane2A)]), ...glassOn];
  // A made theme's words must also read on the tints and glass panes, not only on the background.
  // A built-in theme's words are taken to 7:1 on all of these where a small shift of the colour gets there.
  const ink7 = legible(t.ink, grounds, 7), ink = t.custom ? legible(t.ink, grounds) : Math.min(...grounds.map(g => contrast(ink7, g))) >= 7 ? ink7 : legible(t.ink, grounds);
  const d = {
    worst: Math.min(...grounds.map(g => contrast(ink, g))), grounds,
    art: { b1: t.bg1, b2: t.bg2, accent, ...(t.data && t.data.thumb ? { pattern: `linear-gradient(${rgba(mid, t.data.dim * 0.85)}, ${rgba(mid, t.data.dim * 0.85)}), url("${t.data.thumb}")`, size: 'cover', op: 1 } : { pattern: pUrl, size: `${pw}px ${ph}px`, op: t.patternOp }) },
    vars: {
      '--bg1': t.bg1, '--bg2': t.bg2, '--ink': ink, '--ink2': legible(t.ink2, grounds),
      '--panel': t.panel, '--panel-hi': panelHi, '--panel-ink': t.panelInk, '--panel-ink2': legible(t.panelInk2, [t.panel, panelHi, brandSoft, mix(t.panel, t.panelInk, 0.07)]),      // (also on --panel-tint)
      '--accent': accent, '--accent-hi': mix(accent, '#ffffff', 0.24), '--accent-lo': mix(accent, '#000000', 0.26), '--accent-ink': accentInk,
      '--accent-top': accentTop, '--accent-body': accentBody,
      '--accent-text': legible(accent, grounds), '--accent-deep': legible(accent, ['#ffffff', t.panel, panelHi], 3),
      '--brand': brand, '--brand-hi': brandTop, '--brand-body': brandBody, '--brand-lo': mix(brand, '#000000', 0.25), '--brand-ink': brandInk,
      '--brand-text': brandText, '--brand-soft': brandSoft, '--brand-soft2': brandSoft2, '--brand-line': mix(t.panel, brand, 0.36),
      '--line': rgba(accent, 0.45), '--accent-soft': rgba(accent, 0.2), '--glow': rgba(accent, dark ? 0.42 : 0.3),
      '--tint': rgba(tintOf(0.09), SOLID), '--tint2': rgba(tintOf(0.17), SOLID), '--veil': rgba(t.bg2, 0.93),
      // a plate of the page colour, laid under words that would otherwise sit straight on the pattern
      '--plate': rgba(mid, dark ? 0.82 : 0.8), '--wash-op': String(+wash.toFixed(2)),
      '--word-sh': rgba(mix(t.bg1, t.bg2, 0.5), 0.9),      // a thin edge around words that stand straight on a picture or pattern
      '--glass': rgba(pane, paneA), '--glass2': rgba(pane2, pane2A),
      '--panel-tint': rgba(t.panelInk, 0.07), '--panel-line': rgba(t.panelInk, 0.18),
      // right, wrong and warning marks that sit straight on the background
      '--good-fg': legible(dark ? '#6ddba6' : '#1e7a52', grounds), '--bad-fg': legible(dark ? '#ff9d8f' : '#b3362e', grounds), '--warn-fg': legible(dark ? '#f2c14e' : '#8a5a00', grounds),
      // shadows take a little of the theme's own colour, so they never look like grey smudges
      '--sh1': dark ? 'rgba(0, 0, 0, .22)' : rgba(mix(t.ink, '#000000', 0.3), 0.14),
      '--sh2': dark ? 'rgba(0, 0, 0, .45)' : rgba(mix(t.ink, '#000000', 0.3), 0.3),
      '--vignette': dark ? 'rgba(0, 0, 0, .34)' : rgba(t.ink, 0.1),
      '--pattern': pUrl,
      '--pattern-size': `${pw}px ${ph}px`, '--pattern-op': String(t.patternOp),
      '--scene': t.scene && !(t.data && t.data.pic) ? sceneUrl(t.scene, t, address) : 'none',      // arches, lanterns, dunes... behind the slides (scenes.js)
      // the pattern drifts by exactly one tile, slowly, so the loop has no visible join
      // --pwn, --phn: the same without a unit, for screens and previews where the pattern grows with their width (css/mytheme.css)
      '--pwn': String(pw), '--phn': String(ph), '--pw': `${pw}px`, '--ph': `${ph}px`, '--drift': `${Math.round(Math.hypot(pw, ph) / 2.4)}s`,
    },
  };
  return d;
}

let applied = null;
// The file with the drawings of the theme worn last on this phone or screen: fetched at the start of the next visit within a day, so that
// a team phone or a big screen that is opened again during a halaqah has them before it knows its theme.
const LAST = 'hl.drawings';
function keepLast(t) {
  const x = PATTERNS[t.pat || (t.data && t.data.pattern)], s = SCENES[t.scene], part = (x && x.part) || (s && s.part);
  if (part) try { localStorage.setItem(LAST, part + ' ' + Date.now()); } catch { /* then it is fetched when the theme is known */ }
}
// data (optional) is a theme the leader made, as it travels with a live halaqah (see themeData),
// so that phones and the big screen can wear it without reading the leader's own records.
export function applyTheme(id, data) {
  if (data && typeof data === 'object' && isMine(id)) registerTheme(id, data);
  if (data && typeof data === 'object' && isPic(id)) PIC_TONE.set(id, data.tone === 'light' ? 'light' : 'dark');
  if (!isPic(id)) for (const a of ['data-pic', 'data-pic-pattern']) document.documentElement.removeAttribute(a); // any other theme takes the picture away (mytheme.js puts it up)
  const key = known(id), words = isPic(id) ? 'clear' : (isMine(id) && look(id) && look(id).back) || '';
  if (words) document.documentElement.dataset.words = words; else document.documentElement.removeAttribute('data-words');      // css/mytheme.css
  if (applied === key) return;
  applied = key;
  const t = look(key), el = document.documentElement;
  for (const [k, v] of Object.entries(derive(key).vars)) el.style.setProperty(k, v);
  el.dataset.theme = key; el.dataset.tone = t.tone;
  keepLast(t);
  el.toggleAttribute('data-scene', !!t.scene && !(t.data && t.data.pic));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', t.bg1);
}

// A small banner in a theme's own colours and pattern, for the lesson cards.
export function themeArt(id) {
  if (isBare(id)) bareShown = true;
  const a = derive(known(id)).art;
  return `--b1:${a.b1};--b2:${a.b2};--ba:${a.accent};--bp:${a.pattern};--bs:${a.size};--bo:${a.op}`;
}

// ---------- themes the leader makes ----------
// A made theme is stored as a few plain colours (this is also what travels with a live halaqah):
//   { name, tone: 'light' | 'dark', bg1, bg2, ink, accent, brand, panel, panelInk, pattern, strength, from }
// and, only when they are used:
//   size              how large the pattern is drawn (1 = as made)
//   tile, tileW, tileH   pattern 'own': the leader's own small picture, repeated (a data URL, see mytheme.js)
//   back              what lies behind the words: 'clear' (nothing; picture and pattern are the same everywhere), 'soft' (they fade
//                     in the middle of the screen) or 'box' (a pane under the words). css/mytheme.css
//   scene             a decoration behind the slides (scenes.js), when there is no picture
//   solid             the own pattern keeps its own background colour (otherwise it is made see-through over a picture)
//   floor             with a picture: the thinnest veil at which every word is easy to read; phones never go below it
//   pic, dim, thumb   a picture behind everything (and behind the pattern, if there is one): its key under pictures/, how strong the
//                     veil over it is, and a tiny copy for the cards. mytheme.js puts it up.
// Everything else is worked out by derive(), as for the built-in themes.

const HEX = /^#[0-9a-f]{6}$/i, PICTURE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const COLOURS = ['bg1', 'bg2', 'ink', 'accent', 'brand', 'panel', 'panelInk'];
const WORDS = ['clear', 'soft', 'box'];
// Earlier a veil was full in the middle and half as strong at the edges. Now it is even, so an older one is thinned to look much the same.
export const evenDim = dim => Math.round(dim * 70) / 100;
const within = (v, lo, hi, or) => (v != null && Number.isFinite(+v) ? Math.max(lo, Math.min(hi, +v)) : or);
export const isMine = id => typeof id === 'string' && /^my:[\w-]{1,40}$/.test(id);

// Dark or white words, whichever reads better on a fill.
const inkFor = fill => { const dark = mix(fill, '#000000', 0.86); return contrast(dark, fill) >= contrast('#ffffff', fill) ? dark : '#ffffff'; };

// ---------- the drawings that come later ----------
// The lines of the eight files of more themes, and the names of their patterns and scenes, are in themes-index.js. Until a file is here its
// drawings are empty: a theme shows its colours alone, a calm plain background. When it comes, whatever shows it is put right
// (addPart). PARTS: which themes each file has (app/lab/themes.html, tools/themes-test.js).
export const PARTS = {};
const waiting = new Set(Object.keys(INDEX)), NOTHING = { w: 96, h: 96, svg: '' };
for (const [part, { patterns, scenes, lines }] of Object.entries(INDEX)) {
  for (const [k, name] of Object.entries(patterns)) PATTERNS[k] = { name, part, make: () => NOTHING };
  for (const [k, name] of Object.entries(scenes)) SCENES[k] = { name, part, make: () => '' };
  READY.push(...lines);
  PARTS[part] = lines.map(line => line[0]);
}
// The files a theme still waits for.
function partsOf(t) {
  const p = PATTERNS[t.pat || (t.data && t.data.pattern)], s = SCENES[t.scene];
  return [...new Set([p && p.part, s && s.part])].filter(x => x && waiting.has(x));
}
// (each address written out: sw.js finds the files to keep on the phone by these texts)
const FILES = { west: './themes-west.js', east: './themes-east.js', sky: './themes-sky.js', garden: './themes-garden.js', cloth: './themes-cloth.js', days: './themes-days.js', nights: './themes-nights.js', ornament: './themes-ornament.js' };
const coming = new Map(), failed = new Map(), told = new Set();
// fn(shown) is called when more drawings have come, and when a file could not be fetched; shown: does this page show a theme without its own?
export const onDrawings = fn => { told.add(fn); };
let bareShown = false;      // (something on this page was given the style of a theme that still waits)
const tell = () => { const was = bareShown; bareShown = false; for (const fn of told) { try { fn(was); } catch (err) { console.error(err); } } };
// Without a connection it is tried again three times, and once more when the connection is back.
function fetchPart(part) {
  if (!waiting.has(part)) return Promise.resolve();
  if (!coming.has(part)) {
    const n = failed.get(part) || 0;      // (a browser may remember that a file failed, so it is asked for by another address then)
    coming.set(part, import(FILES[part] + (n ? '?again=' + n : '')).then(m => addPart(part, m.add)).catch(err => {
      failed.set(part, n + 1); console.warn(err);
      if (n < 3) setTimeout(() => { coming.delete(part); fetchPart(part); }, 3000 * (n + 1)); else addEventListener('online', () => { coming.delete(part); fetchPart(part); }, { once: true });
      tell();
    }));
  }
  return coming.get(part);
}
// Every drawing of a theme, or of all of them (the lists of themes). The promise ends well in any case, also without a connection.
export const drawingsOf = id => Promise.all(partsOf(look(known(id))).map(fetchPart));
// One pattern by its name, wherever it is drawn (a flyer's tiles may come from another file than its theme).
export const patternOf = name => Promise.all(partsOf({ pat: name }).map(fetchPart));
export const allDrawings = () => Promise.all([...waiting].map(fetchPart));
// Is a theme still without its drawings, and are they on their way?
export const isWaiting = id => partsOf(look(known(id))).some(p => !failed.has(p));
export const isBare = id => partsOf(look(known(id))).length > 0;
export function addPart(part, add) {
  if (!waiting.has(part)) return;
  const has = t => partsOf(t).includes(part), P = {}, S = {};
  const ready = Object.keys(THEMES).filter(k => has(THEMES[k])), made = [...CUSTOM].filter(([, t]) => has(t));
  add({ PATTERNS: P, SCENES: S, READY: [] });
  for (const k of Object.keys(P)) if (PATTERNS[k]) PATTERNS[k].make = P[k].make;
  for (const k of Object.keys(S)) if (SCENES[k]) SCENES[k].make = S[k].make;
  waiting.delete(part); failed.delete(part);
  for (const k of ready) { derived.delete(k); small.delete(k); }
  for (const [id, t] of made) { CUSTOM.set(id, build(t.data)); derived.delete(id); }
  if (ready.includes(applied) || made.some(([id]) => id === applied)) { const id = applied; applied = null; applyTheme(id); }
  tell();
}
for (const k of ['plain', 'own']) { const p = PATTERNS[k]; delete PATTERNS[k]; PATTERNS[k] = p; }      // (these two stay last in the maker's list)

// The ready themes of scenes.js and of the eight files: a line of colours each, the rest follows from them.
for (const [key, name, group, tone, bg1, bg2, ink, accent, brand, pat, patternOp, scene] of READY) {
  const panel = mix(accent, '#ffffff', 0.95), panelInk = mix(brand, '#000000', 0.68);
  THEMES[key] = { name, group, tone, bg1, bg2, ink, ink2: mix(ink, mix(bg1, bg2, 0.5), 0.26), panel, panelInk, panelInk2: mix(panelInk, panel, 0.38), accent, accentInk: inkFor(accent), brand, brandInk: inkFor(brand),
    pat, pattern: t => PATTERNS[pat].make(t), patternOp, scene };
}

// The plain colours of a theme, cleaned up: anything missing or broken comes from the theme it started from.
export function cleanData(data) {
  const d = data && typeof data === 'object' ? data : {};
  const from = Object.prototype.hasOwnProperty.call(THEMES, d.from) ? d.from : 'andalus', base = THEMES[from];
  const out = { name: String(d.name || 'My theme').slice(0, 40), tone: d.tone === 'light' ? 'light' : d.tone === 'dark' ? 'dark' : base.tone, from };
  for (const k of COLOURS) out[k] = typeof d[k] === 'string' && HEX.test(d[k]) ? d[k].toLowerCase() : full(base[k]);
  out.pattern = Object.prototype.hasOwnProperty.call(PATTERNS, d.pattern) ? d.pattern : 'star8';
  const s = +d.strength;
  out.strength = Number.isFinite(s) ? Math.max(0, Math.min(1, s)) : base.patternOp;
  const size = +d.size;
  if (Number.isFinite(size) && size > 0 && size !== 1) out.size = Math.max(0.3, Math.min(3, size));
  const side = v => Number.isFinite(+v) && +v >= 8 && +v <= 512;
  if (typeof d.tile === 'string' && d.tile.length <= 150000 && PICTURE.test(d.tile) && side(d.tileW) && side(d.tileH)) { out.tile = d.tile; out.tileW = Math.round(+d.tileW); out.tileH = Math.round(+d.tileH); }
  else if (out.pattern === 'own') out.pattern = 'plain';
  if (typeof d.pic === 'string' && /^[\w-]{1,40}$/.test(d.pic)) {
    out.pic = d.pic;
    const dim = within(d.dim, 0, 0.95, 0.75);
    out.dim = WORDS.includes(d.back) ? dim : evenDim(dim);
    out.floor = within(d.floor, 0, 0.95, dim);
    if (typeof d.thumb === 'string' && d.thumb.length <= 12000 && PICTURE.test(d.thumb)) out.thumb = d.thumb;
  }
  if (typeof d.scene === 'string' && Object.prototype.hasOwnProperty.call(SCENES, d.scene)) out.scene = d.scene;
  if (d.solid === true && out.tile) out.solid = true;
  out.back = WORDS.includes(d.back) ? d.back : out.pic || out.pattern === 'own' ? 'clear' : 'soft';
  return out;
}

// The starting colours for a new theme, copied from a built-in one.
export function dataFrom(builtIn) {
  const from = Object.prototype.hasOwnProperty.call(THEMES, builtIn) ? builtIn : 'andalus', t = THEMES[from];
  const pattern = { andalus: 'star8', ramadan: 'nights', eid: 'burst', iznik: 'ogee', desert: 'hex6', manuscript: 'star8small' }[from] || t.pat || 'star8';
  const d = { name: 'My ' + t.name, tone: t.tone, from, pattern, strength: t.patternOp, ...(t.scene ? { scene: t.scene } : {}) };
  for (const k of COLOURS) d[k] = full(t[k]);
  return d;
}

// A theme made from nothing: white, with no pattern.
export const blankData = () => ({ name: '', tone: 'light', from: 'manuscript', bg1: '#ffffff', bg2: '#f1f3f5', ink: '#20262e', accent: '#c08a1e', brand: '#2f5d73', panel: '#ffffff', panelInk: '#20262e', pattern: 'plain', strength: 0.2, back: 'clear' });

// A full theme from the plain colours. Words colours are kept readable here (derive() trusts them).
// Cards are always light: the right, wrong and warning marks on them (--good, --bad, --warn in
// base.css) are fixed dark colours, so a dark card colour is lightened until they can be read.
const CARD_MARKS = ['#176640', '#b0352e', '#835500'];
function build(data) {
  const d = cleanData(data), bgs = [d.bg1, d.bg2], panel = legible(d.panel, CARD_MARKS), panelHi = mix(panel, '#ffffff', 0.6);
  const ink = legible(d.ink, bgs), panelInk = legible(d.panelInk, [panel, panelHi, mix(panel, d.brand, 0.19)]);
  const P = PATTERNS[d.pattern];
  const t = {
    name: d.name, tone: d.tone, bg1: d.bg1, bg2: d.bg2, ink, ink2: mix(ink, mix(d.bg1, d.bg2, 0.5), 0.3),
    panel, panelInk, panelInk2: mix(panelInk, panel, 0.38), accent: d.accent, accentInk: inkFor(d.accent),
    brand: d.brand, brandInk: inkFor(d.brand), pattern: t => P.make(t), patternOp: d.strength, back: d.back, scene: d.scene, custom: true, data: d,
  };
  // "Light" or "Dark" also decides the glass panes. When the chosen one leaves words unreadable on
  // these backgrounds (a "Light" theme on near-black), the other one is used if it reads better.
  const here = compute(t);
  if (here.worst < 4.5) { const o = { ...t, tone: t.tone === 'dark' ? 'light' : 'dark' }, there = compute(o); if (there.worst > here.worst) return { ...o, made: there }; }
  return { ...t, made: here };
}

// Adds (or replaces) a made theme on this page, so applyTheme, themeOf and themeArt know it.
export function registerTheme(id, data) {
  if (!isMine(id)) return;
  const old = CUSTOM.get(id);
  if (old && JSON.stringify(old.data) === JSON.stringify(cleanData(data))) return;
  CUSTOM.set(id, build(data));
  derived.delete(id);
  if (applied === id) { applied = null; applyTheme(id); }
}
export function unregisterTheme(id) { CUSTOM.delete(id); derived.delete(id); }

// The made themes known on this page, as [id, theme] pairs, by name.
export const myThemes = () => [...CUSTOM.entries()].filter(([id]) => !id.startsWith('my:-')).sort((a, b) => a[1].name.localeCompare(b[1].name));

// The plain colours of a made theme, to send with a live halaqah or a backup (null for a built-in one).
export const themeData = id => (CUSTOM.has(id) ? { ...CUSTOM.get(id).data } : null);

// Fetches the leader's made themes (stored under "themes/KEY") and registers them.
// get is db.get; it is passed in so this file needs no database.
export async function loadMyThemes(get) {
  let all = null;
  try { all = await get('themes'); } catch { all = null; }
  registerAll(all);
  return all || {};
}
export function registerAll(all) {
  for (const [k, d] of Object.entries(all || {})) if (d && typeof d === 'object') registerTheme('my:' + k, d);
}

// Every colour a theme sets, as an inline style, so a preview can wear a theme the page does not.
export function themeStyle(id) {
  if (isBare(id)) bareShown = true;
  return styleOf(derive(known(id)).vars);
}
const styleOf = vars => Object.entries(vars).map(([k, v]) => `${k}:${v}`).join(';');

// The same for the small slides (mytheme.js themeShot): a ready theme's pattern and scene stand in it as short links, made once for each
// theme, so that a page with many of them stays small, and drawing it again costs next to nothing.
const small = new Map();
export function shotStyle(id) {
  const key = known(id);
  if (!Object.prototype.hasOwnProperty.call(THEMES, key)) return themeStyle(id);
  if (isBare(key)) bareShown = true;
  if (!small.has(key)) small.set(key, styleOf(compute(THEMES[key], asLink).vars));
  return small.get(key);
}

// Plain-English notes on colours that were adjusted so that words stay readable.
export function themeNotes(data) {
  const d = cleanData(data), t = build(d), v = derive.fresh(t), notes = [];
  const darker = (a, b) => lum(b) < lum(a);      // (each note is written out twice, darker and lighter, so it can be translated: i18n-lead.js)
  if (v['--ink'] !== d.ink) notes.push(darker(d.ink, v['--ink']) ? tl('The words colour is shown darker, so it can be read on both background colours.') : tl('The words colour is shown lighter, so it can be read on both background colours.'));
  if (t.tone !== d.tone) notes.push(t.tone === 'dark' ? tl('The see-through boxes are drawn as for a dark theme, so the words on them can be read.') : tl('The see-through boxes are drawn as for a light theme, so the words on them can be read.'));
  if (Math.max(...['#000000', '#ffffff'].map(c => Math.min(contrast(c, d.bg1), contrast(c, d.bg2)))) < 4.5) notes.push(tl('The two background colours are too far apart for any words colour to be read on both. Bring them a little closer together.'));
  if (t.panel !== d.panel) notes.push(tl('The card colour is shown lighter, so the green and red marks on cards can be read.'));
  if (t.panelInk !== d.panelInk) notes.push(darker(d.panelInk, t.panelInk) ? tl('The words on cards are shown darker, so they can be read on the card colour.') : tl('The words on cards are shown lighter, so they can be read on the card colour.'));
  if (v['--accent'] !== d.accent) notes.push(tl('The highlight colour is a shade different on its buttons, so the words on them can be read.'));
  else if (v['--accent-text'] !== d.accent) notes.push(darker(d.accent, v['--accent-text']) ? tl('Where the highlight colour is used for words on the background, it is shown darker, so it can be read.') : tl('Where the highlight colour is used for words on the background, it is shown lighter, so it can be read.'));
  if (v['--brand'] !== d.brand) notes.push(tl('The second colour is a shade different on its buttons, so the words on them can be read.'));
  else if (v['--brand-text'] !== d.brand) notes.push(darker(d.brand, v['--brand-text']) ? tl('Where the second colour is used for words on cards, it is shown darker, so it can be read.') : tl('Where the second colour is used for words on cards, it is shown lighter, so it can be read.'));
  if (contrast(d.bg1, t.panel) < 1.15 && contrast(d.bg2, t.panel) < 1.15) notes.push(tl('The card colour is very close to the background, so cards may be hard to tell apart.'));
  if (t.tone !== d.tone) { /* said above */ } else if (d.tone === 'dark' && lum(mix(d.bg1, d.bg2, 0.5)) > 0.4) notes.push(tl('These backgrounds are light: "Light" may suit them better than "Dark".'));
  else if (d.tone === 'light' && lum(mix(d.bg1, d.bg2, 0.5)) < 0.2) notes.push(tl('These backgrounds are dark: "Dark" may suit them better than "Light".'));
  return notes;
}

try { const [part, at] = (localStorage.getItem(LAST) || '').split(' '); if (Object.prototype.hasOwnProperty.call(FILES, part) && Date.now() - at < 864e5) fetchPart(part); } catch { /* nothing kept */ }

// The large star rosette behind title slides.
export function rosette() {
  let s = '';
  for (const r of [48, 37, 26]) for (const rot of [0, 22.5, 45, 67.5]) s += `<polygon points="${ngon(50, 50, 4, r, rot)}"/>`;
  return `<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width=".3" aria-hidden="true">${s}<circle cx="50" cy="50" r="48.4"/><circle cx="50" cy="50" r="14"/></svg>`;
}
