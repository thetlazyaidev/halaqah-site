// The weekly flyer (HANDOFF 9.1): one picture, drawn on a canvas in a lesson theme's colours, pattern and scene,
// square (whole in a WhatsApp chat) or tall (a phone screen). Nothing here runs on its own: drawFlyer() paints once.
// Safari 16: no letterSpacing on a canvas (spaced() spreads the letters by hand), no ?? or ?.
import { themeOf, mix, legible, contrast, PATTERNS, drawingsOf, patternOf, picBase } from './themes.js';
import { SCENES } from './scenes.js';
import { parse, markup } from './flyer-rich.js';
import { DATES } from './flyer-dates.js';

export const SHAPES = { square: { name: 'Square', w: 1080, h: 1080 }, tall: { name: 'Tall', w: 1080, h: 1920 } };
export const LAYOUTS = { arch: 'Arch', picture: 'Picture on top', card: 'Framed card', bold: 'Bold date', medallion: 'Medallion', border: 'Tiled border',
  moorish: 'Moorish arch', lantern: 'Lantern', domes: 'Domes', crescent: 'Crescent', ribbon: 'Ribbon', invitation: 'Invitation',
  calendar: 'Calendar page', split: 'Date panel', side: 'Tiled side', simple: 'Simple',
  arches: 'Three arches', scroll: 'Scroll', book: 'Open book', window: 'Window view', dome: 'Great dome', postcard: 'Postcard', programme: 'Programme',
  bunting: 'Bunting', diagonal: 'Slanted band', rosettes: 'Corner rosettes', bands: 'Poster bands', headline: 'Headline', note: 'Pinned note', banner: 'Hanging banner' };

// (Halaqah Signs first, as in base.css: the five signs of respect that other fonts lack, and nothing else.)
const MAIN = '"Halaqah Signs", "El Messiri", "Segoe UI", system-ui, sans-serif';
const BODY = '"Halaqah Signs", system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif';
// The flyer's language: 'en' as typed, or one of the twelve (view-flyer.js). It changes the date, the capitals and the
// side a flyer begins on. Set by drawFlyer for the one drawing that follows at once, as `careful` below.
let tongue = 'en', typed = null, HEAD = MAIN;      // typed: the lines that still stand in English on such a flyer (they keep English capitals)
const FROM_RIGHT = { ar: 1, ur: 1, fa: 1, ps: 1 };
// El Messiri draws the letters of Arabic, but perhaps not every one of Urdu, Persian and Pashto; a letter lent by another font would stand
// torn from its neighbours, so these three have one plain font for a whole word.
const headOf = lang => (lang === 'ur' || lang === 'fa' || lang === 'ps' ? BODY : MAIN);
const capitals = (s, lang) => (lang === 'en' ? s.toUpperCase() : s.toLocaleUpperCase(lang));      // (Turkish: i becomes a dotted capital)
const up = s => capitals(s, tongue);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// '2026-12-26' -> its parts, read as a day on the calendar (no time zone can move it).
// day, month: the words; day3, month3: short ones for a small place; line: the whole date.
export function dayParts(on, lang) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(on || ''), d = m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date();
  const w = d.getDay(), n = d.getMonth(), num = String(d.getDate()), L = DATES[lang || tongue];
  if (L) return { day: L.days[w], num, month: L.months[n], day3: L.short ? L.short[w] : L.days[w], month3: L.mshort ? L.mshort[n] : L.months[n],
    line: L.line.replace('{w}', L.days[w]).replace('{d}', num === '1' && L.first ? L.first : num).replace('{m}', L.months[n]) };
  return { day: DAYS[w], num, month: MONTHS[n], day3: DAYS[w].slice(0, 3), month3: MONTHS[n].slice(0, 3), line: `${DAYS[w]} ${num} ${MONTHS[n]}` };
}

// The headings' font must be there before a canvas can use it.
// (Its Arabic letters are a file of their own, fetched only when asked for by a text that has some; so are its letters such as the Turkish s with
// a tail, asked for by a flyer in another language, and the signs of respect.)
const SIGNS = /[\uFD41-\uFD44\uFD47]/;
export function fontsReady(text, small, lang) {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const sign = SIGNS.exec(text + small);
  if (sign || (lang && lang !== 'en')) return Promise.all([lang && lang !== 'en' ? fontsReady(text, '') : null, sign ? document.fonts.load('400 40px "Halaqah Signs"', sign[0]) : null]
    .concat(['500', '600', '700'].map(w => document.fonts.load(`${w} 40px "El Messiri"`, text)))).catch(() => {});
  return Promise.all(['500', '600', '700'].map(w => { const f = `${w} 40px "El Messiri"`; return RTL.test(text || '') ? Promise.all([document.fonts.load(f), document.fonts.load(f, text)]) : document.fonts.load(f); })).catch(() => {});
}

const pics = new Map();
function picture(src, isSvg) {
  if (pics.has(src)) return pics.get(src);
  const p = new Promise((ok, no) => {
    const url = isSvg ? URL.createObjectURL(new Blob([src], { type: 'image/svg+xml' })) : src, im = new Image();
    const done = () => { if (isSvg) URL.revokeObjectURL(url); };
    im.onload = () => { done(); ok(im); };
    im.onerror = () => { done(); pics.delete(src); no(new Error('picture')); };
    im.src = url;
  });
  if (pics.size > 30) pics.delete(pics.keys().next().value);
  pics.set(src, p);
  return p;
}
const tilesOf = t => (t.pat === 'plain' || !(t.patternOp > 0) ? PATTERNS.star8.make(t) : t.pattern(t));      // a theme with no pattern still has tiles for a border
const patternPic = (t, tiles, own) => { const p = own ? PATTERNS[own].make(t) : tiles ? tilesOf(t) : t.pattern(t); return p && (p.url || p.svg) ? picture(p.url || p.svg, !p.url).then(im => ({ im, w: p.w, h: p.h, own })) : Promise.reject(new Error('none')); };
const sceneOf = t => t.scene || (t.data && t.data.scene) || '';
// Behind an arch or a card, a scene stands where it belongs: what hangs or shines from the top, what stands on the ground at the
// bottom. Frames, arches and borders of their own would clash with the flyer's frame, so they are left out there.
const HANGS = ['lanterns', 'lanternsky', 'stars', 'garland', 'olive', 'pomegranate', 'jasmine', 'tulips',
  'dateharvest', 'figtree', 'almondboughs', 'frangipanibough'];
const STANDS = ['dunes', 'sunrise', 'sunset', 'sea', 'mountains', 'palms', 'tiles',
  'riverboats', 'farshore', 'cedarridge', 'bigmoon', 'wheatfield', 'newcrescent'];
const TOPS = ['lanterns', 'lanternsky', 'stars', 'garland',
  'dateharvest', 'almondboughs'];      // what stays in the top band: the only ones where words fill the page (noGround)
// Scenes that are one picture from edge to edge (a room, a courtyard, a valley with its sky) fill the whole flyer: page() below.
// Each says [cut, look, how]. cut: the row (of 900) where the picture is parted: what is above it stays at the top of the page, what is below
// it at the foot, and that row is drawn out between them (a wall, a pillar, the open sky). look: where its main shape is (of 1600), for
// a window and for a tall flyer. how: 'frame' never loses its sides; 'fit' is drawn out whole; 'cover' fills the page at its own shape,
// 'mirror' repeats the band above the cut, for what is patterned all over (150 high, or the fourth value: a strip's pieces must meet), and
// 'view' is seen only through an arch or a window, whole (half a robe beside a card says nothing), the page wearing the theme's own tiles. top: through an arch its upper part is seen, not its foot.
const PAGE = {
  lobearcade: [400, 480, 'frame'], wallfountain: [280, 1200, 'frame'], courtarcade: [60, 1150], trefoil: [600, 800, 'frame', 'top'], inlaycourt: [10, 350],
  mudtowers: [30, 1050], carveddoor: [460, 1300, 'frame'], fort: [100, 330], rawashin: [40, 1250], studdoor: [4, 1300], glasswindows: [40, 1200],
  stoneportal: [330, 1050, 'frame'], palmettes: [0, 0, 'cover'], brickminaret: [40, 1150], shorttower: [424, 1300], inlaidarch: [40, 1150],
  cypresspanels: [450, 0, 'frame'], redarches: [285, 1200, 'frame'], upturnedroof: [240, 1200, 'frame'], tieredmosque: [80, 330], stalactites: [0, 0, 'fit'],
  snowpeaks: [80, 1300], waterhole: [80, 250], rockarch: [0, 800, 'fit'], rainhills: [275, 1350, '', 'top'], ricesteps: [80, 1350], dhowsea: [60, 330],
  snowroofs: [420, 1300], starriver: [560, 300, 'frame', 'top'], rosebush: [80, 1400], orangetree: [500, 300, 'frame', 'top'], waterchannel: [80, 250],
  hyacinths: [80, 1400], lotuslake: [80, 300], grapevine: [440, 1300, 'frame', 'top'], poppymeadow: [80, 200], suzani: [40, 1300], ikat: [0, 1600, 'cover'],
  kilim: [40, 850], ebru: [40, 450], maghribpage: [40, 800], lapis: [378, 800, 'frame'], album: [450, 0, 'mirror'], paisley: [80, 350], kaftan: [40, 1370, 'view'],
  batik: [40, 350], songket: [400, 800, 'frame'], tatreez: [450, 0, 'frame'], ajrak: [300, 330, 'frame', 'top'], iftartable: [100, 500],
  sweets: [60, 1300], tents: [80, 1400], whitecloth: [40, 420], tentwall: [0, 800, 'fit'], prayerhall: [10, 800], itikafcorner: [450, 800, 'frame'], courtrows: [10, 800], dawnwindows: [10, 800], domeview: [10, 800], whitearches: [10, 800], leafpouches: [890, 1400, '', 'top'],
  // the ornaments of themes-ornament.js (the round ones at the sides stand low, beside the list and not behind the title)
  greatrose: [110, 0, 'frame'], halfmedals: [450, 0, 'frame'], silverknots: [650, 0, 'frame'], wovencorners: [450, 0, 'frame'], headpiece: [600, 0, 'frame'],
  sidemedals: [200, 0, 'frame'], cartouche: [450, 0, 'frame'], spandrels: [600, 0, 'frame'], roseline: [600, 0, 'frame'], inlay: [450, 0, 'mirror', 72],
  photo: [0, 800, 'cover', 'mid'],      // a picture of the teacher's own
};
// Such a theme wears no pattern on its slides, but one was drawn for it: the flyer uses it in its own pieces (a border, a banner, a stamp).
const OWN = {
  alhambra: 'lobenet', fez: 'sixteen', kairouan: 'lustre', cairo: 'twelvenet', damascus: 'inlay', timbuktu: 'relief', zanzibar: 'bosses', oman: 'beams',
  jeddah: 'turned', bluedoor: 'studs', windows: 'glasses', konya: 'knotstar', bursa: 'sixtiles', bukhara: 'bricks', khiva: 'scrollnet', agra: 'marblescreen',
  delhi: 'redscreen', xian: 'crackedice', tieredroofs: 'canework', muqarnas: 'vaultplan', roses: 'rosebud', oranges: 'orangeblossom', fourgardens: 'gardenplan',
  hyacinth: 'hyacinthsprig', lotus: 'lotusflower', vineyard: 'vinesprig', suzani: 'suzani', kilim: 'kilim', ebru: 'ebru', maghribpage: 'maghribpage',
  lapis: 'lapis', paisley: 'paisley', kaftan: 'kaftan', batik: 'batik', songket: 'songket', ajrak: 'ajrak', eidsweets: 'sugarbits', ihram: 'softweave',
  khayamiya: 'tentcloth', tarawih: 'nicherows', itikaf: 'turned', courtyardnight: 'nicherows', beforefajr: 'twelvenet', underdome: 'lobenet', whitehall: 'inlay', ketupat: 'leafweave',
};
// The themes named after an event have a scene of their own on a flyer, drawn for its shape (flyer-scenes.js, fetched only for them), so that one glance
// says what the flyer is for. The teacher: designs near the words, not right behind them, unless they are very faint. So a scene comes in two parts: its ground (calm: t.still, all that is ever
// behind words), its floor (t.floor, which slides down where words reach low) and its pieces, which stand along the edges (t.stage). An arch or a card on it is like smoked or frosted glass (pane).
// The number: how strongly the theme's own tiles pass behind the words (0: a plain ground); towards the two sides they grow clear (t.rim). IN: a room or a courtyard; a building from outside does not
// stand in it, so Domes and Great dome show the sky (FLYER.outside).
const STAGED = { prayerhall: 0.1, itikafcorner: 0, courtrows: 0, dawnwindows: 0.07, domeview: 0.12, whitearches: 0,
  whitecloth: 0.16, tents: 0, hajj: 0, iftartable: 0, sweets: 0.13, leafpouches: 0.12, newcrescent: 0 };
// The big words of such a flyer: the theme's own colour, this much darker.
const FIRM = { tents: 0.85, whitearches: 0.6, domeview: 0.5, whitecloth: 0.8, hajj: 0.75, sweets: 0.7, leafpouches: 0.75, prayerhall: 0.3, itikafcorner: 0.5, courtrows: 0.3, dawnwindows: 0.3, iftartable: 0.3, newcrescent: 0.3 };
const IN = ['prayerhall', 'itikafcorner', 'courtrows', 'dawnwindows', 'domeview', 'whitearches'];
const SLIM = { bold: -1, crescent: -1, headline: -1, diagonal: -1, calendar: 1, split: 1, banner: 1 };      // (words come close to this edge there (-1 left; the other one from the right), in the first four high up too: what stands there is slimmer)
const BARE = ['tents', 'whitecloth', 'hajj'];      // (nothing is in the two upper corners of these)
const STAGE = [0, 800, 'fit'];
// The formats in whose lower corners the small things of such a scene stand (a bowl of dates, the folded white cloths): not where a frame, a dome or a picture has them.
const FRONTS = ['arch', 'card', 'bold', 'medallion', 'moorish', 'lantern', 'crescent', 'ribbon', 'invitation', 'calendar', 'side', 'simple', 'scroll', 'book', 'postcard', 'programme', 'bunting', 'diagonal', 'headline', 'note', 'banner', 'picture'];
// The same for what hangs in the two upper corners (a lamp on its chain): only where those corners are free.
const HUNG = ['arch', 'card', 'bold', 'medallion', 'moorish', 'lantern', 'invitation', 'calendar', 'simple', 'picture'];
// Where words were written on the page: every fillText from here on is noted, until the list is given back.
function noteWords(c) {
  const list = [], write = c.fillText;
  c.fillText = function (text, x, y) { write.apply(c, arguments); const b = c.measureText(text), m = c.getTransform(), q = c.globalAlpha > 0.5 ? 1 : 0; if (q && text.trim()) list.push([m.a * (x - b.actualBoundingBoxLeft) + m.e, m.d * (y - b.actualBoundingBoxAscent) + m.f, m.a * (x + b.actualBoundingBoxRight) + m.e, m.d * (y + b.actualBoundingBoxDescent) + m.f]); };
  return () => { delete c.fillText; return list; };
}
// The small things in front, as large as the words leave room for; one that would become too small is left out.
function inFront(c, small, words, W, H, u) {
  const tall = H > W, foot = H - (tall ? 56 : 22) * u, gap = 16 * u;
  for (const { side, w, h, im, up } of small) for (let s = tall ? 1.45 : 1; s >= (tall ? 0.7 : 0.62); s -= 0.04) {
    const k = s * u, l = side < 0 ? 14 * u : W - 14 * u - w * k, end = up ? h * k : foot, top = up ? 0 : foot - h * k;
    if (words.some(([a, b, e, d]) => a - 34 * u < l + w * k && e + gap > l && b - gap < end && d + gap > top)) continue;
    c.drawImage(im, l - AIR * k, up ? 0 : foot - (h + 60) * k, (w + 2 * AIR) * k, (h + 90) * k); break;
  }
}
const AIR = 90;      // (room beside such a thing for the light round it)
// A place that fills the page (flyer-scenes.js, place): g: the page under the words, h: the clear picture, which fades towards the middle but along the foot. u: 1.5 on a tall page.
function aPlace(g, h, { veil, cap }, t, u) {
  const W = h.canvas.width, H = h.canvas.height, y = 1 - 230 * u * W / 1080 / H, m = document.createElement('canvas'), k = m.getContext('2d'); m.width = 270; m.height = Math.round(270 * H / W);
  g.globalAlpha = veil; g.drawImage(h.canvas, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = t.tone === 'dark' ? 'darken' : 'lighten'; g.fillStyle = cap(t); g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  const fade = (x1, y1, stops) => { const f = k.createLinearGradient(0, 0, x1, y1); for (const [a, q] of stops) f.addColorStop(q, `rgba(0, 0, 0, ${a})`); k.fillStyle = f; k.fillRect(0, 0, m.width, m.height); };
  fade(m.width, 0, [[1, 0], [1, 0.12], [0.6, 0.2], [0.22, 0.32], [0.06, 0.45], [0.06, 0.55], [0.22, 0.68], [0.6, 0.8], [1, 0.88], [1, 1]]); fade(0, m.height, [[0, 0], [0, y], [0.9, y + (1 - y) * 0.74], [0.9, 1]]);
  h.globalCompositeOperation = 'destination-in'; h.drawImage(m, 0, 0, W, H); h.globalCompositeOperation = 'source-over';
}
let kept = null, letGo = 0;      // the last such picture, painted once: the next word typed, or the next format, uses it again; let go of after half a minute
const eventOf = (t, theme) => (theme === 'hajj' ? 'hajj' : sceneOf(t));      // (Hajj Season shares its slide with Mountain Mist, which is no event)
const staged = (t, theme) => !t.custom && known(STAGED, eventOf(t, theme)) !== null, THROUGH = ['arches', 'window', 'postcard'];      // (THROUGH: the formats that show the slide's own scene too, in an opening or on a stamp; the others do not wait for it)
const stagePic = (t, theme, layout, W, H, scale, rtl) => {
  if (!staged(t, theme)) return null;
  const key = eventOf(t, theme);
  const name = (layout === 'domes' || layout === 'dome') && IN.indexOf(key) >= 0 ? 'outside' : key, faint = name === key ? STAGED[key] : 0;
  const k = Math.round(1080 * scale) / 1080, lone = layout === 'crescent', near = known(SLIM, layout) || 0, id = [theme, name, W, H, k, lone, near, near && rtl].join(' ');      // lone: the format has a moon of its own, so the scene shows none
  if (!kept || kept.id !== id) kept = { id, pic: import('./flyer-scenes.js').then(async m => {
    const svg = (w, h, view, body) => picture(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${view}">${body}</svg>`, true), whole = `0 0 ${W} ${H}`, [ground, pieces, foot, full] = m.FLYER[name], [deep, mid, body, over] = foot ? foot(t, W, H) : [0, 0, ''];
    // (the ground is only soft colours: half the size is enough)
    const [low, high, under, tiles, small] = await Promise.all([svg(W / 2, H / 2, whole, ground(t, W, H)), svg(W, H, whole, pieces(t, W, H, { lone, top: near < 0, side: rtl ? -near : near })), foot ? svg(W, Math.ceil(deep), `0 ${H - Math.ceil(deep)} ${W} ${Math.ceil(deep)}`, body) : null, faint ? patternPic(t, false, ownOf(theme)) : null,
      Promise.all((m.FRONT[key] ? m.FRONT[key](t) : []).map(([side, w, h, body, up]) => svg((w + 2 * AIR) * 1.5, (h + 90) * 1.5, `${-w / 2 - AIR} ${up ? 0 : -h - 60} ${w + 2 * AIR} ${h + 90}`, `<defs>${m.DEFS(t)}</defs>${body}`).then(im => ({ side, w, h, im, up }))))]);
    const sheet = () => { const cv = document.createElement('canvas'); cv.width = Math.round(W * k); cv.height = Math.round(H * k); return cv; }, still = sheet(), stage = sheet(), g = still.getContext('2d'), h = stage.getContext('2d');
    const z = k * (H > W ? 1.5 : 1.25), one = document.createElement('canvas'); if (tiles) { one.width = Math.round(tiles.w * z); one.height = Math.round(tiles.h * z); one.getContext('2d').drawImage(tiles.im, 0, 0, one.width, one.height); }      // (one tile painted once, then laid)
    const woven = (c, op, bits) => { c.globalAlpha = op; c.fillStyle = c.createPattern(one, 'repeat'); for (const [a, b] of bits) c.fillRect(W * k * a, 0, W * k * (b - a), H * k); c.globalAlpha = 1; };
    g.drawImage(low, 0, 0, still.width, still.height); let rim = null;
    if (tiles) {
      woven(g, faint, [[0, 1]]); rim = sheet(); const e = rim.getContext('2d'); woven(e, Math.min(0.75, faint * 3.4), [[0, 0.21], [0.79, 1]]); e.globalCompositeOperation = 'destination-out';
      for (const [a, b] of [[0.13, 0.21], [0.87, 0.79]]) { const f = e.createLinearGradient(rim.width * a, 0, rim.width * b, 0); f.addColorStop(0, 'rgba(0, 0, 0, 0)'); f.addColorStop(1, '#000'); e.fillStyle = f; e.fillRect(rim.width * Math.min(a, b) - 1, 0, rim.width * 0.08 + 2, rim.height); }
      if (foot && !over) e.clearRect(0, (H - deep) * k, rim.width, rim.height);      // (not on the carpet)
    }
    if (rim) h.drawImage(rim, 0, 0); h.drawImage(high, 0, 0, stage.width, stage.height); if (full) aPlace(g, h, full, t, H > W ? 1.5 : 1); let floor = null;
    if (foot) { floor = document.createElement('canvas'); floor.width = still.width; floor.height = Math.ceil(Math.ceil(deep) * k); floor.getContext('2d').drawImage(under, 0, 0, floor.width, floor.height); }
    return { stage, still, floor, mid, over: !!over, whole: !!full, rim, small, bare: BARE.indexOf(key) >= 0 };
  }).catch(() => null) };
  clearTimeout(letGo); letGo = setTimeout(() => { kept = null; }, 30000);
  return kept.pic.then(p => p && Object.assign({}, p, { small: p.small.filter(q => (q.up ? HUNG : FRONTS).indexOf(layout) >= 0) }));
};
// The scene's ground alone, as it is under words. (Its colours are chosen so that every small word keeps 4.5 : 1 on it.)
function calm(c, t, W, H, op) { c.save(); c.globalAlpha = op || 1; c.drawImage(t.still, 0, 0, W, H); c.restore(); }
const edges = (c, t, W, H) => { if (!t.rim) return; c.save(); c.globalAlpha *= 0.5; c.drawImage(t.rim, 0, 0, W, H); c.restore(); };      // (the tiles at the two sides, where long words may reach them)
// The whole scene. lines: where words will stand on it (found by a first go without a picture: dry); its pieces fade out softly round each line, and its floor begins below the last one.
let dry = false, holes = null;
function scenery(c, t, W, H, u, lines) {
  calm(c, t, W, H); let on = t.stage; const last = lines ? Math.max(0, ...lines.map(q => q[3])) + 16 * u : 0, floor = () => t.floor && c.drawImage(t.floor, 0, H - t.floor.height + Math.max(0, Math.min(last - H + t.mid * u, t.mid * u * 0.95)));
  if (!t.over) floor();
  if (lines) {
    if (!holes) holes = document.createElement('canvas'); if (!spare) spare = document.createElement('canvas');
    const k = 108 / W, m = holes.getContext('2d'); holes.width = 108; holes.height = Math.round(H * k);
    m.lineJoin = 'round';      // (round corners, and nine steps outward)
    if (t.whole) for (let j = 14, was = 0; j >= 0; j--) { const q = 1 - j / 15, now = q * q * (3 - 2 * q); m.globalAlpha = j ? (now - was) / (1 - was) : 1; was = now; m.lineWidth = 2 * (10 + 10.5 * j) * u * k; m.beginPath(); for (const [x0, y0, x1, y1] of lines) m.rect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k); m.stroke(); if (!j) m.fill(); }      // (a whole place: one wide, soft veil round all the lines together)
    else for (let j = 8; j >= 0; j--) { const z = 14 + 5 * j; m.globalAlpha = j ? 0.24 : 1; m.lineWidth = 2 * z * u * k; for (const [x0, y0, x1, y1] of lines) { m.beginPath(); m.rect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k); m.fill(); m.stroke(); } }
    spare.width = W; spare.height = H; const g = spare.getContext('2d'); g.drawImage(on, 0, 0, W, H); g.globalCompositeOperation = 'destination-out'; g.drawImage(holes, 0, 0, W, H); on = spare;
  }
  c.drawImage(on, 0, 0, W, H); if (spare) spare.width = spare.height = 1; if (t.over) floor();
}
// The same through a sheet of glass: inside the path that path() draws, on fill.
function pane(c, t, W, H, path, fill, op) {
  if (!t.stage || dry) return;
  c.save(); path(); c.clip(); c.fillStyle = fill; c.fillRect(0, 0, W, H); calm(c, t, W, H, op || 0.62); edges(c, t, W, H); c.restore();
}
const ownOf = k => (Object.prototype.hasOwnProperty.call(OWN, k) ? OWN[k] : '');
const placeOf = t => { if (t.stage) return STAGE; const k = sceneOf(t); return Object.prototype.hasOwnProperty.call(PAGE, k) ? PAGE[k] : null; };
function behind(c, t, scene, W, H, noGround) {
  const key = sceneOf(t), h = W * 900 / 1600;
  if (!scene) return;
  if ((noGround ? TOPS : HANGS).indexOf(key) >= 0) c.drawImage(scene, 0, 0, W, h);
  else if (!noGround && STANDS.indexOf(key) >= 0) c.drawImage(scene, 0, H - h, W, h);
}
// The picture of a theme of the teacher's own (o.pic: { src, veil }), cut to a scene's shape. Under words it is as faint as its own veil asks for (mytheme.js: the
// thinnest one at which every word can be read), and never clearer than a scene.
const photos = new Map();
function photoPic(src) {
  if (photos.has(src)) return photos.get(src);
  const p = picture(src).then(im => { const cv = document.createElement('canvas'), k = Math.max(1600 / im.naturalWidth, 900 / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; cv.width = 1600; cv.height = 900; cv.getContext('2d').drawImage(im, (1600 - w) / 2, (900 - h) / 2, w, h); return cv; });
  if (photos.size > 1) photos.delete(photos.keys().next().value);
  photos.set(src, p); p.catch(() => photos.delete(src)); return p;
}
const scenePic = t => {
  const key = sceneOf(t);
  if (!key || !Object.prototype.hasOwnProperty.call(SCENES, key)) return Promise.reject(new Error('none'));
  return picture(`<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">${SCENES[key].make(t).replace(/\n/g, '')}</svg>`, true);
};

// ---------- small pieces ----------

const px = (w, size, fam) => `${w} ${Math.round(size)}px ${fam}`;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`; };

// Words with the letters spread apart, centred on x (or starting at x).
// (Letters that join are not spread: a day or a month in such a language stands as one word.)
function spaced(c, text, x, y, gap, left) {
  if (tongue !== 'en' && (RTL.test(text) || JOINED.test(text))) { const was = c.textAlign; c.textAlign = left ? 'left' : 'center'; c.fillText(text, x, y); c.textAlign = was; return; }
  const chars = Array.from(text), ws = chars.map(ch => c.measureText(ch).width);
  let at = left ? x : x - (ws.reduce((p, q) => p + q, 0) + gap * (chars.length - 1)) / 2;
  const was = c.textAlign; c.textAlign = 'left';
  chars.forEach((ch, i) => { c.fillText(ch, at, y); at += ws[i] + gap; });
  c.textAlign = was;
}
// The font for a word drawn with spaced(): in another language than English it is smaller when the word is wider than its place (w).
function fitted(c, weight, size, text, gap, w) {
  c.font = px(weight, size, HEAD);
  if (tongue === 'en') return;
  const wide = c.measureText(text).width + (RTL.test(text) || JOINED.test(text) ? 0 : gap * (Array.from(text).length - 1));
  if (wide > w) c.font = px(weight, Math.floor(size * w / wide), HEAD);
}
// An eight-point star of two squares (the khatam of the tiles).
function khatam(c, x, y, r) {
  if (suit && !(suit.kind[0] === 'star' && suit.kind[1] === 8)) { motif(c, x, y, r, suit.kind); return; }
  for (const turn of [0, Math.PI / 4]) {
    c.beginPath();
    for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2; c[i ? 'lineTo' : 'moveTo'](x + r * Math.cos(a), y + r * Math.sin(a)); }
    c.closePath(); c.fill();
  }
}
function divider(c, x, y, half, u, colour, left) {
  c.save(); c.strokeStyle = colour; c.fillStyle = colour; c.lineWidth = 2 * u; c.globalAlpha = 0.85;
  if (left) {
    c.beginPath(); c.moveTo(x + 40 * u, y); c.lineTo(x + half * 1.6, y); c.stroke();
    c.globalAlpha = 1; khatam(c, x + 14 * u, y, 14 * u); c.beginPath(); c.arc(x + half * 1.6, y, 4 * u, 0, Math.PI * 2); c.fill();
  } else {
    c.beginPath(); c.moveTo(x - half, y); c.lineTo(x - 26 * u, y); c.moveTo(x + 26 * u, y); c.lineTo(x + half, y); c.stroke();
    c.globalAlpha = 1; khatam(c, x, y, 14 * u);
    for (const sd of [-1, 1]) { c.beginPath(); c.arc(x + sd * half, y, 4 * u, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}

function backdrop(c, t, W, H) {
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, t.bg1); g.addColorStop(1, t.bg2);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const r = c.createRadialGradient(W / 2, H * 0.32, 0, W / 2, H * 0.32, Math.max(W, H) * 0.7);
  r.addColorStop(0, t.tone === 'dark' ? rgba(t.accent, 0.16) : 'rgba(255, 255, 255, .45)'); r.addColorStop(1, 'rgba(255, 255, 255, 0)');
  c.fillStyle = r; c.fillRect(0, 0, W, H);
}
function lay(c, pat, t, W, H, u, strength) {
  if (!pat) return;
  const op = (pat.own ? 0.13 : t.patternOp != null ? t.patternOp : 0.15) * strength;
  if (op <= 0) return;
  const k = 2.1 * u * ((t.data && t.data.size) || 1);
  c.save(); c.globalAlpha = Math.min(1, op); c.scale(k, k);
  c.fillStyle = c.createPattern(pat.im, 'repeat'); c.fillRect(0, 0, W / k, H / k);
  c.restore();
}

// A whole scene over the whole page. On a tall page it is drawn larger, round its main shape.
function page(c, t, scene, W, H, op) {
  if (t.stage) { if (dry) return; if (op < 1) calm(c, t, W, H); else scenery(c, t, W, H, W / 1080); return; }
  const [cut, look, how, top] = placeOf(t), part = top > 0 ? top : 150, z = H > W * 1.4 && !how ? 1.5 : 1, k = W * z / 1600, w = W / k, x = Math.max(0, Math.min(1600 - w, look - w / 2)), up = cut * k, low = (900 - cut) * k, gap = H - up - low;
  c.save(); c.globalAlpha = op;
  if (how === 'fit') c.drawImage(scene, 0, 0, W, H);
  else if (how === 'cover') { const q = Math.max(W / 1600, H / 900), v = W / q; c.drawImage(scene, Math.max(0, Math.min(1600 - v, look - v / 2)), 0, v, 900, 0, 0, W, H); }
  else {
    const o = Math.round(up), e = Math.round(H - low);
    if (cut) c.drawImage(scene, x, 0, w, cut, 0, 0, W, o);
    c.drawImage(scene, x, cut, w, 900 - cut, 0, e, W, H - e);
    if (gap > 0 && how === 'mirror') {
      const h = Math.min(part * k, gap), n = Math.max(1, Math.round(gap / h / 2)) * 2, g = (e - o) / n;      // (an even number of bands, every other one upside down: no seam)
      for (let i = 0; i < n; i++) { const y0 = Math.round(o + i * g), y1 = Math.round(o + (i + 1) * g); c.save(); c.translate(0, i % 2 ? y0 : y1); if (i % 2 === 0) c.scale(1, -1); c.drawImage(scene, 0, cut - part, 1600, part, 0, 0, W, y1 - y0); c.restore(); }
    } else if (gap > 0) c.drawImage(scene, x, cut, w, 1, 0, o, W, e - o);
  }
  c.restore();
}
// The page under everything else: the theme's tiles, or its scene when that is a whole picture (open: words stand straight on it, so it is
// faint). low: where a building begins that hides what is below.
const OPEN = 0.35, FAINT = { rockarch: 0.2, carveddoor: 0.3, headpiece: 0.2, cartouche: 0.2, halfmedals: 0.25, sidemedals: 0.25, spandrels: 0.25 };      // (measured: the small words keep 4.5 : 1 on every scene)
const opOf = t => (t.seen != null ? t.seen : FAINT[sceneOf(t)] || OPEN);
// The accent for words that stand on the page itself: a little clearer where a scene shines through behind them.
// In a dressed format (suit) every small word stands 4.5 : 1 on what is behind it, with a little to spare where tiles or a scene pass faintly under it.
const small = min => (suit ? 5.2 : plainer ? 4.8 : min);
// The accent on a coloured fill beside words in ink: pale or deep as they are, never the other way (black beside white), else the ink itself.
// What small words on the page itself stand on: its two colours and, on a dark page, the light of the highlight colour in its middle (backdrop).
const lit = t => (t.tone === 'dark' ? [t.bg1, t.bg2, mix(mix(t.bg1, t.bg2, 0.25), t.accent, 0.15)] : [t.bg1, t.bg2]), backs = t => (suit ? lit(t) : [t.bg1, t.bg2]);
// A colour as a panel under small words: a little deeper (or paler, under dark words), until the ink stands clearly on it.
const firm = (fill, ink, min) => { const to = contrast(ink, '#000000') > contrast(fill, '#000000') ? '#000000' : '#ffffff'; for (let i = 0; i <= 12; i++) { const b = mix(fill, to, i * 0.03); if (contrast(ink, b) >= (min || 5)) return b; } return mix(fill, to, 0.36); };
const beside = (t, fill, ink, min) => { const good = t.stage ? 6.2 : 5; if (!suit) return legible(t.accent, [fill], t.stage ? good : min); let a = legible(t.accent, [fill], 4); const up = x => contrast(x, '#000000') > contrast(fill, '#000000'); if (up(a) !== up(ink)) return ink; for (let i = 1; i <= 5; i++) { const m = mix(a, ink, i / 5); if (contrast(a, fill) >= good) break; if (contrast(m, fill) > contrast(a, fill)) a = m; } return a; };
const accentOn = t => legible(t.accent, backs(t), t.stage ? 6.4 : small(placeOf(t) ? 4 : 3));
function ground(c, pat, t, scene, W, H, u, strength, open, low) {
  const whole = (scene || t.stage) && placeOf(t);
  if (whole && whole[2] !== 'view') {
    const h = low && !whole[2] ? low : H; page(c, t, scene, W, h, open ? opOf(t) : 1);
    if (h < H) c.drawImage(scene, 0, 898, 1600, 1, 0, h - 1, W, H - h + 1);
    if (t.patternOp > 0) lay(c, pat, t, W, H, u, strength * 0.6);
  } else if (whole || !pat || !pat.own) lay(c, pat, t, W, H, u, strength);
}

// ---------- the words ----------
// Each line may have words in bold, slanted or in a colour of their own (flyer-rich.js): it is drawn piece by piece.
const has = runs => runs.some(r => /\S/.test(r.t));
const upper = runs => { const lang = tongue !== 'en' && typed && typed.has(runs.map(r => r.t).join('')) ? 'en' : tongue; return runs.map(r => Object.assign({}, r, { t: capitals(r.t, lang) })); };
const fontFor = (base, r) => (r.i ? 'italic ' : '') + (r.b ? base.replace(/^\d+/, w => String(Math.max(700, +w))) : base);
const tint = (r, def, col) => (r.c ? (r.c === 'a' ? col.accent : r.c) : def);
// Words of Arabic, Urdu, Persian, Pashto or Hebrew run from the right. A line without any of them takes none of the steps for them,
// so it is drawn exactly as before they came. The signs of respect alone (\uFDFA and the like) do not make a line such a line.
const RTL = /[\u0590-\u065F\u066E-\u06EF\u06FA-\u08FF\uFB1D-\uFD3D\uFD50-\uFDF9\uFE70-\uFEFC]/, LTR = /[A-Za-z\u00C0-\u024F\u0370-\u058F\u0900-\u1FFF]/;
// Letters that carry marks above and below or grow together (Bengali, Hindi, Tamil, Thai ...): never pulled apart one by one,
// and a title in them gets more height (in every format).
const JOINED = /[\u0300-\u036F\u0900-\u109F\u1780-\u17FF]/;
// Of these, the ones whose marks stand high above a line (Bengali, Hindi and their like): the line on top keeps further from a title in them (newer formats only).
const HIGH = /[\u0900-\u109F\u1780-\u17FF]/;
// The sixteen formats place words from the left exactly as they always did; every newer one also leaves no lone word on a second line, puts the place under the time when both do not fit in one line,
// and makes a word or a line on top smaller when it is wider than its place.
let careful = false;
// The few flyers of the formats that are not dressed whose small words stood too faintly on a lively pattern or a light accent: the accent is stronger there,
// and the pattern fades behind the words. (Every other flyer of these formats stays as it is.)
const PLAINER = { eid: ['picture square', 'picture tall', 'arches tall', 'window square', 'window tall'], garland: ['arches square', 'arches tall', 'window square', 'window tall'], manuscript: ['picture square', 'dome tall'] };
let plainer = null;      // { t, W, H, u } on such a flyer
function plain(c, x, y, w, h) {
  const { t, W, H, u } = plainer;
  if (!spare) spare = document.createElement('canvas');
  spare.width = W; spare.height = H; const g = spare.getContext('2d'); backdrop(g, t, W, H); g.globalCompositeOperation = 'destination-in'; g.imageSmoothingEnabled = true;
  g.drawImage(softBox('#000', x, y, w, h, 70 * u, W, H), 0, 0, W, H);
  c.save(); c.globalAlpha = 0.85; c.drawImage(spare, 0, 0); c.restore(); spare.width = spare.height = 1;
}
const raw = runs => runs.map(r => r.t).join('');
// Mostly words from the right? (as many of each: what comes first decides)
function fromRight(list) {
  let n = 0, first = 0;
  for (const p of list.join(' ').split(/\s+/)) { const k = RTL.test(p) ? 1 : LTR.test(p) ? -1 : 0; n += k; first = first || k; }
  return n > 0 || (n === 0 && first > 0);
}
// The whole flyer: on which side a format "from the left" begins. A flyer shown in a language begins on that language's side, whatever is still in English on it.
const rtlDoc = d => (tongue !== 'en' ? !!FROM_RIGHT[tongue] : typedRight(d));
const typedRight = d => fromRight([d.eyebrow, d.title, d.time, d.place, d.head, d.footer].concat(d.expect || []).map(m => raw(parse(m))));
// words: each a list of pieces { t, r }, the spaces between them taken out
function tokens(runs) {
  const out = []; let cur = [];
  for (const r of runs) for (const p of r.t.split(/(\s+)/)) { if (!p) continue; if (/^\s+$/.test(p)) { if (cur.length) { out.push(cur); cur = []; } } else cur.push({ t: p, r }); }
  if (cur.length) out.push(cur);
  return out;
}
function lineW(c, base, line) {
  c.font = base; const sp = c.measureText(' ').width; let w = 0;
  line.forEach((wd, i) => { if (i) w += sp; for (const g of wd) { c.font = fontFor(base, g.r); w += c.measureText(g.t).width; } });
  return w;
}
function lineRich(c, base, line, x, y, left, def, col, rtl) {
  const tw = lineW(c, base, line); c.font = base; const sp = c.measureText(' ').width, was = c.textAlign;
  let at = left ? x : x - tw / 2; c.textAlign = 'left';
  if (rtl || line.some(wd => wd.some(g => RTL.test(g.t)))) { bidiLine(c, base, line, at, y, tw, sp, def, col, rtl); c.textAlign = was; return tw; }
  line.forEach((wd, i) => { if (i) at += sp; for (const g of wd) { c.font = fontFor(base, g.r); c.fillStyle = tint(g.r, def, col); c.fillText(g.t, at, y); at += c.measureText(g.t).width; } });
  c.textAlign = was;
  return tw;
}
// A line with words from the right in it. In one style the browser puts them in order; with styled words they are placed one by one:
// what runs against the line's own way (English in an Arabic line, Arabic in an English one) keeps its own order inside it.
function bidiLine(c, base, line, x, y, tw, sp, def, col, rtl) {
  const one = line[0][0].r, wasDir = c.direction;
  if (line.every(wd => wd.every(g => g.r.b === one.b && g.r.i === one.i && g.r.c === one.c))) {
    c.direction = rtl ? 'rtl' : 'ltr'; c.font = fontFor(base, one); c.fillStyle = tint(one, def, col);
    c.fillText(line.map(raw).join(' '), x, y); c.direction = wasDir; return;
  }
  const own = rtl ? RTL : LTR, other = rtl ? LTR : RTL, kind = line.map(wd => { const s = raw(wd); return other.test(s) ? 2 : own.test(s) ? 1 : 0; }), order = [];
  for (let i = 0; i < line.length; i++) {
    let end = i;
    if (kind[i] === 2) for (let j = i; j < line.length && kind[j] !== 1; j++) if (kind[j] === 2) end = j;
    for (let j = end; j >= i; j--) order.push([line[j], kind[i] === 2 ? !rtl : !!rtl]);
    i = end;
  }
  if (rtl) order.reverse();
  order.forEach(([wd, right], i) => {
    if (i) x += sp;
    c.direction = right ? 'rtl' : 'ltr';
    for (const g of right ? wd.slice().reverse() : wd) { c.font = fontFor(base, g.r); c.fillStyle = tint(g.r, def, col); c.fillText(g.t, x, y); x += c.measureText(g.t).width; }
  });
  c.direction = wasDir;
}
function wrapRich(c, base, runs, maxW) {
  const lines = []; let line = [];
  for (const wd of tokens(runs)) { const next = line.concat([wd]); if (!line.length || lineW(c, base, next) <= maxW) line = next; else { lines.push(line); line = [wd]; } }
  if (line.length) lines.push(line);
  return lines;
}
// The same number of lines, as even as they can be (no lone word on the last line).
function evenRich(c, base, runs, maxW) {
  const lines = wrapRich(c, base, runs, maxW);
  if (lines.length < 2) return lines;
  let lo = maxW * 0.4, hi = maxW;
  for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (wrapRich(c, base, runs, mid).length > lines.length) lo = mid; else hi = mid; }
  return wrapRich(c, base, runs, hi);
}
// Letters spread apart (the line on top, the list's heading), centred on x or starting at it (left: 'end', ending at it). Letters that
// join are not spread. room: how wide it may be (newer formats only).
function spacedRich(c, base, runs, x, y, gap, left, def, col, room) {
  const s = raw(runs), fit = !!room;
  if (RTL.test(s) || JOINED.test(s)) {
    base = base.replace(/(\d+)px/, (m, n) => Math.round(n * 1.2) + 'px');      // (without the capitals and the room between them they look smaller)
    const line = tokens(runs); let w = lineW(c, base, line);
    if (fit && w > room) { base = base.replace(/(\d+)px/, (m, n) => Math.floor(n * room / w) + 'px'); w = lineW(c, base, line); }
    lineRich(c, base, line, left === 'end' ? x - w : x, y, left, def, col, fromRight([s])); return;
  }
  if (fit) {
    let w = 0, n = 0; for (const r of runs) for (const ch of Array.from(r.t)) { c.font = fontFor(base, r); w += c.measureText(ch).width + gap; n++; }
    if ((tongue !== 'en' || suit) && n > 1 && w - gap > room) { const g = Math.max(gap * 0.3, gap - (w - gap - room) / (n - 1)); w -= n * (gap - g); gap = g; }      // (the letters move closer before they become smaller)
    if (w - gap > room) { const k = room / (w - gap); gap *= k; base = base.replace(/(\d+)px/, (m, n) => Math.floor(n * k) + 'px'); }
  }
  const chars = []; for (const r of runs) for (const ch of Array.from(r.t)) chars.push({ ch, r });
  const ws = chars.map(o => { c.font = fontFor(base, o.r); return c.measureText(o.ch).width; });
  const all = ws.reduce((p, q) => p + q, 0) + gap * (chars.length - 1);
  let at = left === 'end' ? x - all : left ? x : x - all / 2;
  const was = c.textAlign; c.textAlign = 'left';
  chars.forEach((o, i) => { c.font = fontFor(base, o.r); c.fillStyle = tint(o.r, def, col); c.fillText(o.ch, at, y); at += ws[i] + gap; });
  c.textAlign = was;
}

// d: { eyebrow, title, on, time, place, head (above the list), expect: [..], footer }: what is empty is left out. Laid out in the middle of box (o.top: at its
// top), centred or (o.left) from its left edge, smaller until they fit. o.noDate: the date is shown elsewhere. o.big: the title's size.
// Words mostly from the right (or o.rtl) begin at the right edge of the box where o.left would begin at the left one. o.air: room under the title where there is no line (o.noRule).
// o.grow: how large they may begin (few words in much room). o.under: the line on top was drawn just above the box.
function words(c, d, box, col, u0, o) {
  const left = !!o.left, w = box.w;
  const eyebrow = upper(parse(d.eyebrow)), title = parse(d.title), footer = parse(d.footer), head = upper(parse(d.head == null ? 'This week' : d.head));
  const tp = parse(d.time), pl = parse(d.place), when = has(tp) && has(pl) ? tp.concat([{ t: ' · ', b: false, i: false, c: '' }], pl) : has(tp) ? tp : pl;
  const list = (d.expect || []).map(parse).filter(has);
  const end = left && (o.rtl == null ? rtlDoc(d) : o.rtl), edge = box.x + w, sd = end ? 'end' : left;
  const row = (f, l, y, def, rtl, x) => lineRich(c, f, l, end ? edge - (x - box.x) - lineW(c, f, l) : x, y, left, def, col, rtl);
  const wrap = careful ? evenRich : wrapRich;      // (no lone word on a second line)
  const ways = { title: fromRight([raw(title)]), when: fromRight([raw(when)]), footer: fromRight([raw(footer)]) };
  for (let s = o.grow || (o.tall ? 1.4 : 1); ; s -= 0.04) {
    const u = u0 * s, plan = [], x = left ? box.x : box.x + w / 2;
    const add = (h, draw) => plan.push({ h, draw });
    const gap = h => add(h * u, () => {});
    if (has(eyebrow)) { add(34 * u, y => spacedRich(c, px(600, 30 * u, HEAD), eyebrow, end ? edge : x, y + 28 * u, 7 * u, sd, col.accent, col, o.topRoom || w)); gap(20); }
    const big = (o.big || (o.tall ? 96 : 90)) * u;
    let size = big, tf = px(600, size, HEAD), lines = evenRich(c, tf, title, w);
    while (lines.length > 3 && size > 40 * u) { size *= 0.9; tf = px(600, size, HEAD); lines = evenRich(c, tf, title, w); }
    while (careful && size > 14 * u && lines.some(l => lineW(c, tf, l) > w)) { size *= 0.94; tf = px(600, size, HEAD); lines = evenRich(c, tf, title, w); }
    if (careful && lines.length && (has(eyebrow) || o.under) && HIGH.test(raw(title))) add(size * 0.2, () => {});
    if (lines.length) {
      const lh = size * (ways.title || JOINED.test(raw(title)) ? 1.3 : 1.12), f = tf;
      add(lh * lines.length, y => lines.forEach((l, i) => row(f, l, y + lh * i + size * 0.9, col.title, ways.title, x)));
      if (!o.noRule) {
        gap(30); add(24 * u, y => { const half = Math.min(w * 0.36, 230 * u); if (!end) { divider(c, x, y + 12 * u, half, u, col.accent, left); return; } c.save(); c.translate(edge, 0); c.scale(-1, 1); divider(c, 0, y + 12 * u, half, u, col.accent, true); c.restore(); }); gap(30);
      } else if (o.air) gap(o.air);
    }
    if (!o.noDate && d.on) { let ds = 56 * u; c.font = px(600, ds, HEAD); while (ds > (careful ? 16 : 30) * u && c.measureText(dayParts(d.on).line).width > w) { ds -= u; c.font = px(600, ds, HEAD); } const df = c.font; add(ds + 6 * u, y => { c.font = df; c.fillStyle = col.ink; const dl = dayParts(d.on).line; c.fillText(dl, end ? edge - c.measureText(dl).width : x, y + ds * 0.9); }); }
    if (has(when)) { const f = px(400, 36 * u, BODY), wl = careful && has(tp) && has(pl) && lineW(c, f, tokens(when)) > w ? evenRich(c, f, tp, w).concat(evenRich(c, f, pl, w)) : wrapRich(c, f, when, w); add(46 * u * wl.length + 6 * u, y => wl.forEach((l, i) => row(f, l, y + 40 * u + 46 * u * i, col.ink2, ways.when, x))); }
    if (list.length) {
      if (plan.length) gap(o.tall ? 56 : 34);
      if (has(head)) { add(30 * u, y => spacedRich(c, px(600, 26 * u, HEAD), head, end ? edge : x, y + 24 * u, 6 * u, sd, col.accent, col, w)); gap(14); }
      // A line smaller (down to 28) before it is broken in two; only an item's first row has a star.
      let fs = 35 * u;
      while (fs > 28 * u && list.some(item => lineW(c, px(400, fs, BODY), tokens(item)) > w - 60 * u)) fs -= u;
      while (careful && fs > 12 * u && list.some(item => tokens(item).some(wd => lineW(c, px(400, fs, BODY), [wd]) > w - 60 * u))) fs -= u;
      const lf = px(400, fs, BODY), rows = [];
      for (const item of list) wrap(c, lf, item, w - 60 * u).forEach((l, i) => rows.push({ l, first: !i, rtl: fromRight([raw(item)]) }));
      add(fs * 1.43 * rows.length, y => rows.forEach((r, i) => {
        const sg = !left && r.rtl ? -1 : 1, ty = y + fs * 1.09 + fs * 1.43 * i, tw = row(lf, r.l, ty, col.ink, r.rtl, left ? x + 36 * u : x + sg * 14 * u);
        if (r.first) { c.fillStyle = col.accent; khatam(c, end ? edge - 12 * u : left ? x + 12 * u : sg > 0 ? x + 14 * u - tw / 2 - 26 * u : x - 14 * u + tw / 2 + 26 * u, ty - fs * 0.34, 9 * u); }
      }));
    }
    if (has(footer)) { if (plan.length) gap(o.tall ? 56 : 30); const f = px(500, 28 * u, BODY), fl = wrap(c, f, footer, w); add(34 * u * fl.length, y => fl.forEach((l, i) => row(f, l, y + 28 * u + 34 * u * i, col.ink2, ways.footer, x))); }
    const h = plan.reduce((p, q) => p + q.h, 0);
    if (h <= box.h || s < 0.5) {
      let y = box.y + (o.top ? 0 : Math.max(0, (box.h - h) / 2));
      if (plainer && plainer.under) plain(c, box.x, y, w, plainer.under < 2 ? 60 * u : h);
      c.textAlign = left ? 'left' : 'center'; c.textBaseline = 'alphabetic';
      for (const p of plan) { p.draw(y); y += p.h; }
      return;
    }
  }
}

// ---------- a format dressed in its theme (day) ----------
// "Make each format be reasonably influenced by a theme" (the teacher): a flyer shows more of a theme than its colours. Most formats use these:
//   setting()  the theme's scene over the whole page: clear along the edges, faint under the words (their boxes are given)
//   laid()     the theme's own tiles inside a shape: a band, a cloth, a cover, a lantern's collar
//   khatam()   the small ornament (dividers, the stars of the list, corners): in the theme's own motif, see KINDS
//   rim()      the edge of a round medal: rays, lobes, petals or beads, after the same motif
// Picture on top, Moorish arch, Three arches, Window view and Great dome follow their theme by themselves: `suit` is null there.
let suit = null;      // { t, pl: the tiles for its pieces (none on a plain theme of the teacher's own), band: the ones for a narrow band, kind: [motif, number] }
// A pattern that is scattered (a sky, a few flowers) says nothing in a narrow band: that one wears these.
const BAND = { nights: 'star8small', album: 'petals', lapis: 'star8', burst: 'star8', frangipaniflower: 'petals' };
// (marbled paper is all colour: cut in one ink it would be a plain patch, so the pieces wear these)
const INSTEAD = { ebru: 'ogee' };
// The motif that goes with a pattern, and how many points or petals it has.
const KINDS = {
  star8: ['star', 8], star8small: ['star', 8], hex6: ['flower', 6], girih: ['star', 12], circles: ['flower', 6], diamonds: ['gem', 8], petals: ['flower', 8], ogee: ['bud', 8], nights: ['star', 8], burst: ['star', 16],
  lobenet: ['flower', 8], sixteen: ['star', 16], lustre: ['gem', 8], twelvenet: ['star', 12], relief: ['gem', 8], bosses: ['bead', 8], beams: ['gem', 8], turned: ['bead', 8], studs: ['bead', 8], glasses: ['flower', 8],
  knotstar: ['star', 10], sixtiles: ['flower', 6], bricks: ['gem', 8], scrollnet: ['bud', 8], starflowers: ['flower', 8], redscreen: ['flower', 6], crackedice: ['gem', 8], canework: ['gem', 8], vaultplan: ['star', 16],
  rosebud: ['flower', 5], figleaf: ['leaf', 8], orangeblossom: ['flower', 5], hyacinthsprig: ['bud', 8], lotusflower: ['bud', 8], vinesprig: ['leaf', 8], frangipaniflower: ['flower', 5],
  suzani: ['flower', 12], ikat: ['gem', 8], kilim: ['gem', 8], ebru: ['bead', 8], binding: ['star', 12], maghribpage: ['star', 12], paisley: ['bud', 8], kaftan: ['bud', 8], batik: ['flower', 8], songket: ['gem', 8], ajrak: ['star', 16],
  inlay: ['flower', 8], marblescreen: ['star', 8], gardenplan: ['flower', 8], lapis: ['star', 8], cobalt: ['leaf', 8], slatesilver: ['gem', 8], onyxjade: ['bead', 8], album: ['flower', 8], tatreez: ['star', 8],
  sugarbits: ['gem', 8], softweave: ['bead', 8], tentcloth: ['flower', 8], nicherows: ['bud', 8], leafweave: ['gem', 8],
  copperteal: ['star', 10], violet: ['flower', 6], turquoise: ['flower', 6], ivoryebony: ['gem', 8], saffron: ['flower', 12], amber: ['flower', 8], olivebrass: ['bud', 8],
};
// A theme that is a landscape has no pattern: the tiles and the motif that go with its scene.
const SUITS = {
  dunes: ['nights'], sunrise: ['circles', 'star', 16], sunset: ['diamonds', 'star', 16], sea: ['circles', 'bead', 8], jasmine: ['petals', 'flower', 5], palms: ['diamonds', 'leaf', 8], lanternsky: ['girih', 'star', 8], stars: ['nights'],
  riverboats: ['diamonds', 'leaf', 8], farshore: ['ogee'], snowpeaks: ['hex6'], waterhole: ['diamonds', 'leaf', 8], rockarch: ['diamonds', 'star', 16], rainhills: ['circles', 'bead', 8], cedarridge: ['hex6', 'leaf', 8], ricesteps: ['circles', 'leaf', 8],
  dhowsea: ['circles', 'bead', 8], snowroofs: ['star8small'], starriver: ['nights'], bigmoon: ['circles', 'bead', 8], dateharvest: ['diamonds', 'leaf', 8], almondboughs: ['petals', 'flower', 5], wheatfield: ['diamonds', 'leaf', 8],
  poppymeadow: ['petals', 'flower', 5], iftartable: ['star8'], tents: ['diamonds'], newcrescent: ['nights'],
};
const MOTIFS = { olive: ['leaf', 8], pomegranate: ['flower', 5], tulips: ['bud', 8], figtree: ['leaf', 8] };      // (the scene says more than the pattern)
const CORE = { andalus: 'star8', ramadan: 'nights', eid: 'burst', iznik: 'ogee', desert: 'hex6', manuscript: 'star8' };
const known = (list, k) => (Object.prototype.hasOwnProperty.call(list, k) ? list[k] : null);
// What a theme's pieces wear: its own pattern, the one that goes with its scene, or (a plain theme of the teacher's own) nothing.
function suitOf(t, key) {
  const s = sceneOf(t), own = ownOf(key), pat = own || (t.patternOp > 0 && (t.pat || (t.data && t.data.pattern) || known(CORE, key))) || '', to = known(SUITS, s) || [], name = pat && pat !== 'plain' ? pat : to[0] || '';
  const inst = known(INSTEAD, name);
  return { name: inst || name, mine: !inst && !!pat && pat !== 'plain', kind: known(MOTIFS, s) || (to[1] && !own ? to.slice(1) : known(KINDS, name) || ['star', 8]) };
}

// The motif, r from its middle to its tips, in the colour that is set.
function motif(c, x, y, r, kind) {
  const [what, n] = kind;
  if (what === 'star') {
    const inner = n > 12 ? 0.8 : n > 10 ? 0.74 : 0.68; c.beginPath();
    for (let i = 0; i < 2 * n; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * inner : r; c[i ? 'lineTo' : 'moveTo'](x + q * Math.cos(a), y + q * Math.sin(a)); }
    c.closePath(); c.fill();
  } else if (what === 'flower') {
    const wide = Math.min(0.3, 1.7 / n);
    for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n - Math.PI / 2; c.beginPath(); c.ellipse(x + r * 0.56 * Math.cos(a), y + r * 0.56 * Math.sin(a), r * 0.46, r * wide, a, 0, Math.PI * 2); c.fill(); }
    c.beginPath(); c.arc(x, y, r * 0.24, 0, Math.PI * 2); c.fill();
  } else if (what === 'gem') { c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r * 0.78, y); c.lineTo(x, y + r); c.lineTo(x - r * 0.78, y); c.closePath(); c.fill(); }
  else if (what === 'bead') { c.beginPath(); c.arc(x, y, r * 0.82, 0, Math.PI * 2); c.fill(); }
  else if (what === 'bud') {      // a tulip: a cup with three points
    c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 0.95, y + r * 0.7, x - r * 0.95, y - r * 0.2, x - r * 0.72, y - r * 0.85); c.quadraticCurveTo(x - r * 0.42, y - r * 0.62, x - r * 0.3, y - r * 0.3);
    c.quadraticCurveTo(x - r * 0.2, y - r * 0.75, x, y - r); c.quadraticCurveTo(x + r * 0.2, y - r * 0.75, x + r * 0.3, y - r * 0.3); c.quadraticCurveTo(x + r * 0.42, y - r * 0.62, x + r * 0.72, y - r * 0.85);
    c.bezierCurveTo(x + r * 0.95, y - r * 0.2, x + r * 0.95, y + r * 0.7, x, y + r); c.closePath(); c.fill();
  } else for (const [a, q] of [[0, 1], [-0.95, 0.92], [0.95, 0.92]]) {      // three leaves on one stem
    const tx = x + 2 * r * 0.95 * q * Math.sin(a), ty = y + r * 0.95 - 2 * r * 0.95 * q * Math.cos(a), bx = x, by = y + r * 0.95, sx = (ty - by) * 0.3, sy = -(tx - bx) * 0.3, mx = (tx + bx) / 2, my = (ty + by) / 2;
    c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(mx + sx, my + sy, tx, ty); c.quadraticCurveTo(mx - sx, my - sy, bx, by); c.closePath(); c.fill();
  }
}
// The path of a round edge between r0 and r1, after the motif: rays, lobes, pointed petals, or small steps.
function rim(c, x, y, r0, r1, kind) {
  const [what, k] = kind, n = what === 'star' ? (k === 8 ? 16 : k === 10 ? 20 : k === 12 ? 12 : 32) : what === 'flower' ? (k < 6 ? 15 : k < 12 ? 2 * k : 24) : what === 'bead' ? 28 : what === 'gem' ? 24 : 16, s = Math.PI / n, at = (r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (2 * i - 1) * s, p0 = at(r0, a), p1 = at(r1, a + s), p2 = at(r0, a + 2 * s);
    if (!i) c.moveTo(p0[0], p0[1]);
    if (what === 'star') { c.lineTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); }
    else if (what === 'gem') { for (const [r, q] of [[r1, 0.35], [r1, 1.65], [r0, 1.65], [r0, 2]]) { if (r === r1 && q < 1) { const e = at(r0, a + q * s); c.lineTo(e[0], e[1]); } const e = at(r, a + q * s); c.lineTo(e[0], e[1]); } }
    else if (what === 'flower' || what === 'bead') { const h = 2 * r0 * Math.sin(s) / 2; c.arc(x + r0 * Math.cos(s) * Math.cos(a + s), y + r0 * Math.cos(s) * Math.sin(a + s), h, a + s - Math.PI / 2, a + s + Math.PI / 2); }
    else { const u1 = at(r0 + (r1 - r0) * 0.75, a + s * 0.15), u2 = at(r0 + (r1 - r0) * 0.75, a + s * 1.85); c.quadraticCurveTo(u1[0], u1[1], p1[0], p1[1]); c.quadraticCurveTo(u2[0], u2[1], p2[0], p2[1]); }
  }
  c.closePath();
}

// A soft box of one colour, a picture of a few dots that is drawn large: b is how far its edge fades out, outside the box.
let soft = null, spare = null;
function softBox(colour, x, y, w, h, b, W, H) {
  if (!soft) soft = document.createElement('canvas');
  const k = 72 / W, mw = 72, mh = Math.round(H * k), g = soft.getContext('2d'); soft.width = mw; soft.height = mh;
  g.fillStyle = colour; g.fillRect(0, 0, mw, mh); g.globalCompositeOperation = 'destination-in';
  for (const [p0, p1, all, across] of [[x, x + w, W, true], [y, y + h, H, false]]) {
    const f = g.createLinearGradient(0, 0, across ? mw : 0, across ? 0 : mh), at = v => Math.max(0, Math.min(1, v / all)), hold = v => Math.max(0, Math.min(1, v));
    f.addColorStop(at(p0 - b), `rgba(0, 0, 0, ${hold((b - p0) / b)})`); if (p0 > 0) f.addColorStop(at(p0), '#000'); f.addColorStop(at(p1), '#000'); f.addColorStop(at(p1 + b), `rgba(0, 0, 0, ${p1 + b > all ? hold(1 - (all - p1) / b) : 0})`);
    g.fillStyle = f; g.fillRect(0, 0, mw, mh);
  }
  return soft;
}
// Colour under words, soft all round.
function veil(c, colour, a, x, y, w, h, b, W, H) { const m = softBox(colour, x, y, w, h, b, W, H); c.save(); c.globalAlpha = a; c.imageSmoothingEnabled = true; c.drawImage(m, 0, 0, W, H); c.restore(); }

// The older scenes over a whole page. [cut, how]: what is above the cut (of 900 rows) stays at the top, what is below it at the foot, nothing between them; 'sides': the same,
// with that row drawn out between them; 'round': its frame goes round the page and the rosette of its middle (rows from, high) stands in
// the middle; 'down': a border this wide (of 1600) runs down both sides, narrower than on a slide; 'across': what is on the right stays at the top, what is on the left at the foot; 'fit': drawn out whole.
const FULL = { corners: [450], belt: [450], gate: [560, 'sides'], court: [560, 'sides'], stones: [0, 'fit'], lattice: [165, 'down'], carpet: [122, 'down', [30, 840]], frame: [450, 'round'], page: [450, 'round', [50, 800]], binding: [450, 'round', [140, 620]],
  lanterns: [500], lanternsky: [500], stars: [450], garland: [300], olive: [450], pomegranate: [450], jasmine: [450], tulips: [0], dateharvest: [560], figtree: [640], almondboughs: [500], frangipanibough: [0, 'across'],
  dunes: [500], sunrise: [0], sunset: [0], sea: [500], mountains: [0], palms: [0], tiles: [0], riverboats: [0], farshore: [0], cedarridge: [0], bigmoon: [0], wheatfield: [0], newcrescent: [0] };
// moonless: only what stands on the ground (the flyer has a moon of its own)
function spread(c, t, scene, W, H, op, moonless) {
  if (placeOf(t)) { if (placeOf(t)[2] !== 'view') page(c, t, scene, W, H, op); return true; }
  const f = known(FULL, sceneOf(t)), k = W / 1600;
  if (!f) return false;
  const [cut, how, middle] = f, put = (from, to, y) => { if (to > from) c.drawImage(scene, 0, from, 1600, to - from, 0, y, W, (to - from) * k); };
  const heart = () => c.drawImage(scene, 390, middle[0], 820, middle[1], 390 * k, (H - middle[1] * k) / 2, 820 * k, middle[1] * k);
  c.save(); c.globalAlpha = op;
  if (how === 'fit') c.drawImage(scene, 0, 0, W, H);
  else if (how === 'across') { c.drawImage(scene, 800, 0, 800, 900, W / 2, 0, W / 2, 900 * k); c.drawImage(scene, 0, 0, 800, 900, 0, H - 900 * k, W / 2, 900 * k); }
  else if (how === 'down') {
    const q = k * 0.62, w = cut * q, n = Math.max(1, Math.round(H / (900 * q))), h = H / n;
    for (let i = 0; i < n; i++) for (const [from, x] of [[0, 0], [1600 - cut, W - w]]) c.drawImage(scene, from, 0, cut, 900, x, Math.round(i * h), w, Math.round((i + 1) * h) - Math.round(i * h));
    if (middle) heart();
  } else if (how === 'round') {
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(330 * k, 260 * k, W - 660 * k, H - 520 * k); c.clip('evenodd');
    put(0, cut, 0); put(cut, 900, H - (900 - cut) * k);
    const y0 = Math.floor(cut * k), y1 = Math.ceil(H - (900 - cut) * k), gap = y1 - y0, n = Math.max(1, Math.round(gap / (150 * k) / 2)) * 2, h = gap / n;
    for (let i = 0; gap > 0 && i < n; i++) { const a = Math.round(y0 + i * h), b = Math.round(y0 + (i + 1) * h); c.save(); c.translate(0, i % 2 ? a : b); if (i % 2 === 0) c.scale(1, -1); c.drawImage(scene, 0, cut - 150, 1600, 150, 0, 0, W, b - a); c.restore(); }
    c.restore();
    if (middle) heart();
  } else {
    const dark = moonless && MOONS.indexOf(sceneOf(t)) >= 0;
    if (!dark) put(0, cut, 0);
    if (!dark || cut !== 450) put(cut, 900, H - (900 - cut) * k);
    if (how === 'sides') { const y0 = Math.floor(cut * k), y1 = Math.ceil(H - (900 - cut) * k); if (y1 > y0) c.drawImage(scene, 0, cut, 1600, 1, 0, y0, W, y1 - y0); }
  }
  c.restore();
  return true;
}
const MOONS = ['stars', 'dunes', 'sea'];      // (their moon hangs above the cut)
// A moon that hangs low or stands in the top of a whole picture is taken out softly: [x, y, r] of it, or the rows between which the sky fades out.
const MOONLIT = { shorttower: [255, 155, 170], bigmoon: [735, 800], newcrescent: [650, 740] };
function noMoon(g, t, W, H) {
  const m = known(MOONLIT, sceneOf(t)), k = W / 1600; if (!m || (m.length > 2 && H > W * 1.4)) return;
  g.save();
  if (m.length > 2) { const f = g.createRadialGradient(m[0] * k, m[1] * k, m[2] * k * 0.55, m[0] * k, m[1] * k, m[2] * k); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0, 0, 0, 0)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = f; }
  else { const y0 = H - 900 * k, f = g.createLinearGradient(0, y0 + m[0] * k, 0, y0 + m[1] * k); f.addColorStop(0, 'rgba(0, 0, 0, 0)'); f.addColorStop(1, '#000'); g.globalCompositeOperation = 'destination-in'; g.fillStyle = f; }
  g.fillRect(0, 0, W, H); g.restore();
}
// The page in its theme. boxes: where words stand straight on it, each [x, y, w, h]: the scene is faint there (as faint as ever: opOf) and clear
// round them (o.edge). No boxes: nothing stands on it but a card or a building.
function setting(c, t, pat, scene, W, H, u, strength, boxes, o) {
  const place = placeOf(t), op = o || {}, photo = sceneOf(t) === 'photo', clear = photo ? 0.7 : op.edge || 0.85, full = !!scene && !(place && place[2] === 'view') && !!(place || known(FULL, sceneOf(t)));
  const wide = full ? t.patternOp > 0 : place || !pat || !pat.own, k = strength * (full && place ? 0.6 : 1), loud = wide && t.patternOp * k > 0.26;      // (loud: a pattern so strong that it is calmed under the words)
  if (t.stage) { if (!dry) scenery(c, t, W, H, u, boxes && t.lines); return; }      // (its pieces are clear all round, and gone where words are)
  if (!boxes) { if (full) spread(c, t, scene, W, H, 1, op.moonless); if (wide) lay(c, pat, t, W, H, u, k); return; }
  const layer = (draw, under, over) => {
    if (!spare) spare = document.createElement('canvas');
    spare.width = W; spare.height = H; const g = spare.getContext('2d'); draw(g);
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 1 - under;
    for (const [x, y, w, h] of boxes) g.drawImage(softBox('#000', x, y, w, h, (photo ? 150 : place ? 130 : 80) * u, W, H), 0, 0, W, H);      // (a photo has no quiet places of its own: it fades more slowly)
    c.save(); c.globalAlpha = over; c.drawImage(spare, 0, 0); c.restore();
    spare.width = spare.height = 1;
  };
  if (full) layer(g => { spread(g, t, scene, W, H, 1, op.moonless); if (op.moonless) noMoon(g, t, W, H); }, (place ? opOf(t) * 0.6 : sceneOf(t) === 'stones' ? 0.06 : 0.14) / clear, clear);      // (a striped arch would run through the title)
  if (loud) layer(g => lay(g, pat, t, W, H, u, k), Math.min(1, 0.2 / (t.patternOp * k)), 1);
  else if (wide) lay(c, pat, t, W, H, u, k);
}

// The tiles of the suit in one colour, for a ground that has their own (gold on gold would not be seen).
const inks = new Map();
function inkTiles(pl, colour) {
  const key = colour, had = inks.get(pl.im); if (had && had[key]) return had[key];
  const k = 2, cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(pl.w * k)); cv.height = Math.max(1, Math.round(pl.h * k));
  const g = cv.getContext('2d'); g.drawImage(pl.im, 0, 0, cv.width, cv.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, cv.width, cv.height);
  if (inks.size > 6) inks.delete(inks.keys().next().value);
  const list = inks.get(pl.im) || {}; list[key] = cv; inks.set(pl.im, list); return cv;
}
// The theme's tiles inside the path that is there now, one of them centred on (x, y). ink: all in this colour.
function laid(c, u, x, y, op, size, ink, band) {
  const pl = suit && (band ? suit.band : suit.pl); if (!pl) return false;
  const d = suit.t.data, z = size * u * ((d && d.size) || 1), one = ink && !(d && d.solid), im = one ? inkTiles(pl, ink) : pl.im, e = one ? im.width / pl.w : 1;
  c.save(); c.clip(); c.globalAlpha = op; c.translate(x - pl.w * z / 2, y - pl.h * z / 2); c.scale(z / e, z / e); c.fillStyle = c.createPattern(im, 'repeat'); c.fillRect(-4000 / size * e, -4000 / size * e, 8000 / size * e, 8000 / size * e); c.restore();
  return true;
}
const rectPath = (c, x, y, w, h) => { c.beginPath(); c.rect(x, y, w, h); };
// A band of tiles between two shapes (each draws its path into the one that is begun).
function belt(c, u, W, H, outer, inner, op, size, ink, fill) {
  if (!suit || !suit.pl) return false;
  c.save(); outer(); c.clip(); c.beginPath(); inner(); c.rect(W, 0, -W, H); c.clip('evenodd');
  if (fill) { c.fillStyle = fill; c.fillRect(0, 0, W, H); }
  rectPath(c, 0, 0, W, H); laid(c, u, W / 2, H / 2, op, size, ink, true); c.restore();
  return true;
}
// How large the tiles are drawn so that one row of them (two halves of a very large one) stands in a band of this height (in 1/1080 of the width).
const rowSize = high => { const pl = suit && suit.band; if (!pl) return 1; const b = Math.min(pl.w, pl.h); return high * Math.max(1, Math.round(b / 110)) / b / ((suit.t.data && suit.t.data.size) || 1); };
// One row of the theme's tiles along a strip, whole ones from end to end.
function row(c, u, x, y, w, h, op, ink) {
  const pl = suit && suit.band; if (!pl) return false;
  const d = suit.t.data, up = h > w, b = Math.min(pl.w, pl.h), z = Math.min(w, h) * Math.max(1, Math.round(b / 110)) / b, long = up ? h / pl.h : w / pl.w, zl = long / Math.max(1, Math.round(long / z)), zx = up ? z : zl, zy = up ? zl : z;
  const one = ink && !(d && d.solid), im = one ? inkTiles(pl, ink) : pl.im, e = one ? im.width / pl.w : 1;
  c.save(); rectPath(c, x, y, w, h); c.clip(); c.globalAlpha = op; c.translate(up ? x + w / 2 - pl.w * zx / 2 : x, up ? y : y + h / 2 - pl.h * zy / 2); c.scale(zx / e, zy / e); c.fillStyle = c.createPattern(im, 'repeat'); c.fillRect(-2 * im.width, -2 * im.height, W4 / Math.min(zx, zy) * e, W4 / Math.min(zx, zy) * e); c.restore();
  return true;
}
const W4 = 4000;
// The same all round a rectangle, wide from its edge inwards.
function frame(c, u, x0, y0, x1, y1, wide, op, ink) {
  for (const y of [y0, y1 - wide]) row(c, u, x0, y, x1 - x0, wide, op, ink);
  for (const x of [x0, x1 - wide]) row(c, u, x, y0 + wide, wide, y1 - y0 - 2 * wide, op, ink);
}
// Dark enough on the accent, light enough on it: the colour of what is cut into a gold band.
const cutIn = t => t.accentInk;
// The motif as a stud where two lines meet, with a small round eye (a leaf or a tulip has none).
function stud(c, x, y, r, colour, eye) {
  c.fillStyle = colour; khatam(c, x, y, r); if (['bud', 'leaf'].indexOf(suit.kind[0]) >= 0) return;
  c.fillStyle = eye; c.beginPath(); c.arc(x, y, r * 0.27, 0, Math.PI * 2); c.fill();
}
// A great number in one colour with the theme's tiles cut into it (the font and the side are set before).
function cutText(c, t, u, text, x, y, colour) {
  c.fillStyle = colour; c.fillText(text, x, y); const pl = suit && suit.pl; if (!pl || (suit.t.data && suit.t.data.solid)) return;
  const im = inkTiles(pl, mix(colour, t.tone === 'dark' ? t.bg2 : '#ffffff', 0.85)), z = 1.0 * u * pl.w / im.width * ((suit.t.data && suit.t.data.size) || 1);
  c.save(); c.globalAlpha = 0.3; c.scale(z, z); c.fillStyle = c.createPattern(im, 'repeat'); c.font = c.font.replace(/([\d.]+)px/, (m, q) => q / z + 'px'); c.fillText(text, x / z, y / z); c.restore();
}

// ---------- the layouts ----------

function arch(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, dark = t.tone === 'dark';
  setting(c, t, pat, scene, W, H, u, 1.3);
  const x0 = 100 * u, x1 = W - 100 * u, cx = W / 2, w = x1 - x0, apex = (tall ? 150 : 80) * u, rise = (tall ? 340 : 230) * u, bottom = H - (tall ? 150 : 70) * u;
  const ring = d0 => {
    const a = apex + d0 * 1.5, s = apex + rise, l = x0 + d0, r = x1 - d0, b = bottom - d0;
    c.moveTo(l, b); c.lineTo(l, s);
    c.bezierCurveTo(l, s - rise * 0.55, cx - w * 0.26, a + rise * 0.12, cx, a);
    c.bezierCurveTo(cx + w * 0.26, a + rise * 0.12, r, s - rise * 0.55, r, s);
    c.lineTo(r, b); c.closePath();
  }, path = d0 => { c.beginPath(); ring(d0); };
  const fill = dark ? mix(t.bg2, '#000000', 0.32) : t.panel;
  c.save(); c.shadowColor = 'rgba(0, 0, 0, .35)'; c.shadowBlur = 50 * u; c.shadowOffsetY = 12 * u;
  path(0); c.fillStyle = rgba(fill, dark ? 0.9 : 0.96); c.fill(); c.restore();
  pane(c, t, W, H, () => path(0), fill);
  const band = belt(c, u, W, H, () => path(0), () => ring(38 * u), 0.85, rowSize(48), '', t.stage && fill);      // (a band of the theme's tiles goes round it)
  c.strokeStyle = t.accent; c.lineWidth = 5 * u; path(0); c.stroke();
  c.lineWidth = 2 * u; c.globalAlpha = 0.7; path((band ? 38 : 16) * u); c.stroke(); c.globalAlpha = 1;
  c.fillStyle = t.accent; khatam(c, cx, apex - 4 * u, 30 * u); c.fillStyle = fill; c.beginPath(); c.arc(cx, apex - 4 * u, 9 * u, 0, Math.PI * 2); c.fill();
  const col = dark ? { title: t.ink, ink: t.ink, ink2: t.ink2, accent: legible(t.accent, [fill], t.stage ? 6.4 : small(3)) }
    : { title: legible(t.brand, [fill]), ink: t.panelInk, ink2: t.panelInk2, accent: legible(t.accent, [fill], t.stage ? 6.4 : small(3)) };
  words(c, d, { x: x0 + 70 * u, y: apex + rise * 0.5, w: w - 140 * u, h: bottom - 50 * u - (apex + rise * 0.5) }, col, u, { tall, topRoom: 0.78 * (w - 140 * u) });
}

function pictureTop(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, bh = W * 900 / 1600;
  if (t.stage) {      // (its own picture, drawn for this shape)
    setting(c, t, pat, scene, W, H, u, 1, []); const y = H * (tall ? 0.27 : 0.3);
    words(c, d, { x: 90 * u, y, w: W - 180 * u, h: H * (tall ? 0.93 : 0.945) - y }, { title: t.ink, ink: t.ink, ink2: t.ink2, accent: accentOn(t) }, u, { tall }); return;
  }
  if (scene && (tall || (placeOf(t) || [])[2] !== 'view')) c.drawImage(scene, 0, 0, W, bh);      // (on a square the words and the fade would cut what must be seen whole)
  else { c.save(); c.beginPath(); c.rect(0, 0, W, bh); c.clip(); lay(c, pat, t, W, H, u, 2.4); c.restore(); }
  if (!pat || !pat.own) lay(c, pat, t, W, H, u, scene ? 0.5 : 0.6);
  const photo = sceneOf(t) === 'photo', top = bh * (tall ? (photo ? 0.4 : 0.55) : photo ? 0.1 : 0.3), low = bh * (tall ? (photo ? 0.86 : 0.98) : photo ? 0.5 : 0.72), at = mix(t.bg1, t.bg2, low / H);
  const g = c.createLinearGradient(0, top, 0, low); g.addColorStop(0, rgba(at, 0)); g.addColorStop(1, rgba(at, 0.94));
  c.fillStyle = g; c.fillRect(0, top, W, low - top); c.fillStyle = rgba(at, 0.94); c.fillRect(0, low, W, H - low);
  const col = { title: t.ink, ink: t.ink, ink2: t.ink2, accent: accentOn(t) };
  const y0 = tall ? bh * 0.86 : bh * 0.5;
  words(c, d, { x: 90 * u, y: y0, w: W - 180 * u, h: H - (tall ? 110 : 40) * u - y0 }, col, u, { tall });
}

// A card on such a scene is of glass: a dark theme's words stand on it as on the page.
const glass = t => (t.tone === 'dark' ? Object.assign({}, t, { panel: deep(t), panelInk: t.ink, panelInk2: t.ink2, brand: t.ink, brandInk: t.bg2 }) : t);
function card(c, t, pat, scene, W, H, u, d) {
  if (t.stage) t = glass(t);
  const tall = H > W, r = (tall ? 124 : 100) * u, x0 = 90 * u, x1 = W - 90 * u, y0 = (tall ? 250 : 150) * u, y1 = H - (tall ? 170 : 60) * u;
  setting(c, t, pat, scene, W, H, u, 1.5);
  const round = (l, tp, rr, b, k) => { c.beginPath(); c.moveTo(l + k, tp); c.arcTo(rr, tp, rr, b, k); c.arcTo(rr, b, l, b, k); c.arcTo(l, b, l, tp, k); c.arcTo(l, tp, rr, tp, k); c.closePath(); };
  c.save(); c.shadowColor = 'rgba(0, 0, 0, .35)'; c.shadowBlur = 50 * u; c.shadowOffsetY = 14 * u;
  round(x0, y0, x1, y1, 30 * u); c.fillStyle = t.panel; c.fill(); c.restore(); pane(c, t, W, H, () => round(x0, y0, x1, y1, 30 * u), t.panel);
  frame(c, u, x0 + 20 * u, y0 + 20 * u, x1 - 20 * u, y1 - 20 * u, 32 * u, 0.9, legible(t.accent, [t.panel], 2.6));
  c.strokeStyle = t.accent; c.lineWidth = 4 * u; round(x0 + 18 * u, y0 + 18 * u, x1 - 18 * u, y1 - 18 * u, 16 * u); c.stroke();
  c.lineWidth = 1.5 * u; { const q = (suit.pl ? 52 : 30) * u; round(x0 + q, y0 + q, x1 - q, y1 - q, 8 * u); } c.stroke();
  for (const [x, y] of [[x0 + 18 * u, y0 + 18 * u], [x1 - 18 * u, y0 + 18 * u], [x0 + 18 * u, y1 - 18 * u], [x1 - 18 * u, y1 - 18 * u]]) {
    stud(c, x, y, 24 * u, t.accent, t.panel);
  }
  // The date in a round medal over the card's top edge.
  const p = dayParts(d.on), cx = W / 2;
  c.save(); c.shadowColor = 'rgba(0, 0, 0, .3)'; c.shadowBlur = 24 * u; c.shadowOffsetY = 6 * u;
  c.fillStyle = t.accent; rim(c, cx, y0, r - 2 * u, r + 14 * u, suit.kind); c.fill(); c.restore();
  c.strokeStyle = t.panel; c.lineWidth = 6 * u; c.beginPath(); c.arc(cx, y0, r - 12 * u, 0, Math.PI * 2); c.stroke();
  c.fillStyle = t.accentInk; c.textAlign = 'center';
  c.font = px(600, 24 * u * r / (100 * u), HEAD); spaced(c, up(p.day3), cx, y0 - r * 0.36, 4 * u);
  c.font = px(700, 80 * u * r / (100 * u), HEAD); c.fillText(p.num, cx, y0 + r * 0.32);
  c.font = px(600, 24 * u * r / (100 * u), HEAD); spaced(c, up(p.month3), cx, y0 + r * 0.62, 4 * u);
  const col = { title: legible(t.brand, [t.panel]), ink: t.panelInk, ink2: t.panelInk2, accent: legible(t.accent, [t.panel], t.stage ? 6.4 : small(3)) };
  words(c, d, { x: x0 + 70 * u, y: y0 + r + 24 * u, w: x1 - x0 - 140 * u, h: y1 - 60 * u - (y0 + r + 24 * u) }, col, u, { tall, noDate: true });
}

// A big day number with the day and month beside it, then the words from the left.
function bold(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, m = 110 * u, p = dayParts(d.on), n = (tall ? 400 : 300) * u, top = (tall ? 200 : 80) * u, ly = top + n + 10 * u;
  setting(c, t, pat, scene, W, H, u, 1, [[m, ly - 40 * u, (tall ? 860 : 720) * u, H - (tall ? 160 : 60) * u - ly + 40 * u], [m, top, (tall ? 880 : 760) * u, n]].map((q, i) => ((i ? FROM_RIGHT[tongue] : rtlDoc(d)) ? [W - q[0] - q[2], q[1], q[2], q[3]] : q)));
  const accent = accentOn(t);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  if (FROM_RIGHT[tongue]) {      // (the same row from the right: the number, the line, the day over the month)
    c.textAlign = 'right'; c.font = px(700, n, HEAD); cutText(c, t, u, p.num, W - m + n * 0.04, top + n * 0.82, accent);
    const sr = W - m - c.measureText(p.num).width - 36 * u, my = top + n * 0.5;
    c.fillRect(sr + 15 * u, top + n * 0.2, 3 * u, n * 0.62);
    c.font = px(600, (tall ? 64 : 54) * u, HEAD); c.fillStyle = t.ink; c.fillText(p.day, sr - 6 * u, my - 8 * u);
    c.font = px(500, (tall ? 50 : 40) * u, HEAD); c.fillStyle = t.ink2; c.fillText(p.month, sr - 6 * u, my + (tall ? 64 : 52) * u);
    c.textAlign = 'left';
  } else {
  c.font = px(700, n, HEAD); cutText(c, t, u, p.num, m - n * 0.04, top + n * 0.82, accent);
  const nw = c.measureText(p.num).width, sx = m + nw + 36 * u, mid = top + n * 0.5;
  c.fillStyle = accent; c.fillRect(sx - 18 * u, top + n * 0.2, 3 * u, n * 0.62);
  fitted(c, 600, (tall ? 64 : 54) * u, up(p.day), 6 * u, W - 60 * u - sx); c.fillStyle = t.ink; spaced(c, up(p.day), sx + 6 * u, mid - 8 * u, 6 * u, true);
  fitted(c, 500, (tall ? 50 : 40) * u, up(p.month), 6 * u, W - 60 * u - sx); c.fillStyle = t.ink2; spaced(c, up(p.month), sx + 6 * u, mid + (tall ? 64 : 52) * u, 6 * u, true);
  }
  c.fillStyle = accent; c.globalAlpha = 0.8; c.fillRect(m, ly, W - 2 * m, 3 * u); c.globalAlpha = 1; khatam(c, FROM_RIGHT[tongue] ? m : W - m, ly + 1.5 * u, 14 * u);
  const col = { title: t.ink, ink: t.ink, ink2: t.ink2, accent };
  words(c, d, { x: m, y: ly + 50 * u, w: W - 2 * m, h: H - (tall ? 160 : 60) * u - (ly + 50 * u) }, col, u, { tall, left: true, noDate: true, top: true });
}

// A round medal of sixteen rays with the title inside, and the rest below it.
function medallion(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, dark = t.tone === 'dark', r = (tall ? 300 : 215) * u, cx = W / 2, cy = (tall ? 560 : 290) * u;
  const below = cy + r + 70 * u;
  setting(c, t, pat, scene, W, H, u, 1.3, [[130 * u, below, W - 260 * u, H - (tall ? 120 : 30) * u - below]]);
  const fill = dark ? mix(t.bg2, '#000000', 0.3) : t.panel;
  c.save(); c.shadowColor = 'rgba(0, 0, 0, .35)'; c.shadowBlur = 40 * u; c.shadowOffsetY = 10 * u;
  c.fillStyle = t.accent; rim(c, cx, cy, r + 14 * u, r + 46 * u, suit.kind); c.fill(); c.restore();
  c.fillStyle = fill; c.beginPath(); c.arc(cx, cy, r + 4 * u, 0, Math.PI * 2); c.fill(); pane(c, t, W, H, () => { c.beginPath(); c.arc(cx, cy, r + 4 * u, 0, Math.PI * 2); }, fill, 0.4);
  // a ring of the theme's tiles inside the edge
  const tr = (tall ? 42 : 26) * u, band = belt(c, u, W, H, () => { c.beginPath(); c.arc(cx, cy, r + 4 * u, 0, Math.PI * 2); }, () => c.arc(cx, cy, r - tr, 0, Math.PI * 2), 0.85, rowSize(tall ? 54 : 35));
  c.strokeStyle = t.accent; c.lineWidth = 3 * u; c.beginPath(); c.arc(cx, cy, r - (band ? tr : 14 * u), 0, Math.PI * 2); c.stroke();
  c.lineWidth = 1.2 * u; c.globalAlpha = 0.7; c.beginPath(); c.arc(cx, cy, r - (band ? tr + 9 * u : 24 * u), 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  const inner = dark ? { title: t.ink, ink: t.ink, ink2: t.ink2, accent: legible(t.accent, [fill], t.stage ? 6.4 : small(3)) }
    : { title: legible(t.brand, [fill]), ink: t.panelInk, ink2: t.panelInk2, accent: legible(t.accent, [fill], t.stage ? 6.4 : small(3)) };
  // the words stay inside the ring: the line on top is as wide as the round leaves room for there
  const ir = r - (band ? tr + 9 * u : 24 * u), half = ir * 0.78;
  put(c, { eyebrow: d.eyebrow, title: d.title }, { x: cx - half, y: cy - ir * 0.7, w: half * 2, h: ir * 1.4 }, inner, u, { tall, noRule: true, big: tall ? 80 : 70, topRoom: ir * 1.34 });
  const col = { title: t.ink, ink: t.ink, ink2: t.ink2, accent: accentOn(t) };
  words(c, { on: d.on, time: d.time, place: d.place, head: d.head, expect: d.expect, footer: d.footer }, { x: 100 * u, y: below, w: W - 200 * u, h: H - (tall ? 120 : 30) * u - below }, col, u, { tall });
}

// A wide frame of the theme's own tiles round the edge, the words in the plain middle.
function border(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, dark = t.tone === 'dark', b = (tall ? 110 : 88) * u;
  setting(c, t, pat, scene, W, H, u, 0.5, [[b + 40 * u, b + 40 * u, W - 2 * b - 80 * u, H - 2 * b - 80 * u]], { edge: 0.7 });
  if (suit.pl) pat = suit.pl;
  c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(b, b, W - 2 * b, H - 2 * b); c.clip('evenodd');
  c.fillStyle = dark ? mix(t.bg2, '#000000', 0.3) : mix(t.bg2, t.brand, 0.2); c.fillRect(0, 0, W, H);
  if (pat) { const k = 1.5 * u, op = Math.min(0.9, Math.max(0.45, (t.patternOp || 0.15) * 4)); c.globalAlpha = op; c.scale(k, k); c.fillStyle = c.createPattern(pat.im, 'repeat'); c.fillRect(0, 0, W / k, H / k); }
  c.restore();
  c.strokeStyle = t.accent; c.lineWidth = 5 * u; c.strokeRect(b, b, W - 2 * b, H - 2 * b);
  c.lineWidth = 1.5 * u; c.globalAlpha = 0.75; c.strokeRect(b + 14 * u, b + 14 * u, W - 2 * b - 28 * u, H - 2 * b - 28 * u); c.globalAlpha = 1;
  for (const [x, y] of [[b, b], [W - b, b], [b, H - b], [W - b, H - b]]) { stud(c, x, y, 26 * u, t.accent, dark ? t.bg2 : t.bg1); }
  const col = { title: dark ? t.ink : legible(t.brand, [t.bg1, t.bg2]), ink: t.ink, ink2: t.ink2, accent: accentOn(t) };
  words(c, d, { x: b + 60 * u, y: b + 50 * u, w: W - 2 * b - 120 * u, h: H - 2 * b - 100 * u }, col, u, { tall });
}

// ---------- the ten added ----------

const rrect = (c, l, tp, r, b, k) => { c.beginPath(); c.moveTo(l + k, tp); c.arcTo(r, tp, r, b, k); c.arcTo(r, b, l, b, k); c.arcTo(l, b, l, tp, k); c.arcTo(l, tp, r, tp, k); c.closePath(); };
const lift = (c, u, k) => { c.shadowColor = 'rgba(0, 0, 0, .33)'; c.shadowBlur = k * u; c.shadowOffsetY = k * u / 4; };
const onBack = t => ({ title: t.ink, ink: t.ink, ink2: t.ink2, accent: accentOn(t) });
const onPanel = (t, fill) => (t.tone === 'dark' && fill !== t.panel ? { title: t.ink, ink: t.ink, ink2: t.ink2, accent: legible(t.accent, [fill], t.stage ? 6.4 : small(3)) }
  : { title: legible(t.brand, [fill || t.panel]), ink: t.panelInk, ink2: t.panelInk2, accent: legible(t.accent, [fill || t.panel], t.stage ? 6.4 : small(3)) });
const deep = t => (t.tone === 'dark' ? mix(t.bg2, '#000000', 0.32) : t.panel);
const rest = d => ({ on: d.on, time: d.time, place: d.place, head: d.head, expect: d.expect, footer: d.footer });
// The day, its number and its month, one above the other, centred on cx from top. Returns where it ends.
function dateStack(c, p, cx, top, n, main, sub) {
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  c.font = px(600, n * 0.19, HEAD); c.fillStyle = sub; spaced(c, up(p.day), cx, top + n * 0.19, n * 0.035);
  c.font = px(700, n, HEAD); c.fillStyle = main; c.fillText(p.num, cx, top + n * 1.08);
  c.font = px(600, n * 0.19, HEAD); c.fillStyle = sub; spaced(c, up(p.month), cx, top + n * 1.42, n * 0.035);
  return top + n * 1.48;
}
function tiles(c, pat, t, u, op) {
  if (!pat) return;
  const k = 1.5 * u; c.save(); c.globalAlpha = op; c.scale(k, k); c.fillStyle = c.createPattern(pat.im, 'repeat'); c.fillRect(0, 0, 4000, 4000); c.restore();
}

// A horseshoe arch in a square frame of tiles, its curve of stones in two colours (as in Cordoba).
function moorish(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, R = (tall ? 430 : 360) * u, cx = W / 2, cy = (tall ? 620 : 440) * u, g = 0.9, bottom = H - (tall ? 140 : 40) * u;
  const sx = R * Math.sin(g), dark = t.tone === 'dark', fill = deep(t), band = dark ? mix(t.bg2, '#000000', 0.3) : mix(t.bg2, t.brand, 0.22);
  if (t.stage) setting(c, t, pat, scene, W, H, u, 1); else { ground(c, pat, t, scene, W, H, u, 1.1); behind(c, t, scene, W, H); }
  const fl = cx - R - 46 * u, fr = cx + R + 46 * u, ft = cy - R - 46 * u, fb = cy + R * Math.cos(g) + 50 * u;
  c.save(); lift(c, u, 40); c.fillStyle = band; c.fillRect(fl, ft, fr - fl, fb - ft); c.restore();
  c.save(); c.beginPath(); c.rect(fl, ft, fr - fl, fb - ft); c.clip(); tiles(c, pat, t, u, 0.75); c.restore();
  c.strokeStyle = t.accent; c.lineWidth = 4 * u; c.strokeRect(fl, ft, fr - fl, fb - ft);
  const shape = (rr, k) => { c.beginPath(); c.moveTo(cx - rr * Math.sin(g), bottom - k); c.lineTo(cx - rr * Math.sin(g), cy + rr * Math.cos(g)); c.arc(cx, cy, rr, Math.PI / 2 + g, Math.PI / 2 - g); c.lineTo(cx + rr * Math.sin(g), bottom - k); c.closePath(); };
  // the stones: wedges round the curve, in turn the highlight colour and the light one
  const n = 19, a0 = Math.PI / 2 + g, span = 2 * Math.PI - 2 * g;
  for (let i = 0; i < n; i++) {
    const a = a0 + span * i / n, b = a0 + span * (i + 1) / n;
    c.beginPath(); c.arc(cx, cy, R + 34 * u, a, b); c.arc(cx, cy, R, b, a, true); c.closePath();
    c.fillStyle = i % 2 ? t.accent : (dark ? mix(t.ink, t.bg2, 0.15) : t.panel); c.fill();
  }
  c.strokeStyle = mix(t.accent, '#000000', 0.25); c.lineWidth = 2 * u; c.beginPath(); c.arc(cx, cy, R + 34 * u, a0, a0 + span); c.stroke();
  shape(R, 0); c.fillStyle = fill; c.fill(); pane(c, t, W, H, () => shape(R, 0), fill);
  c.strokeStyle = t.accent; c.lineWidth = 2 * u; c.globalAlpha = 0.7; shape(R - 18 * u, 18 * u); c.stroke(); c.globalAlpha = 1;
  words(c, d, { x: cx - sx + 50 * u, y: cy - R * 0.6, w: 2 * sx - 100 * u, h: bottom - 60 * u - (cy - R * 0.6) }, onPanel(t, fill), u, { tall });
}

// A hanging lantern in the theme's own make: its glass shows the theme's scene (or its tiles) with the light behind the words, its two
// collars are pierced with the theme's tiles, and its cap, shoulders and foot follow the motif.
function lantern(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, cx = W / 2, l = (tall ? 120 : 150) * u, r = W - l, tp = (tall ? 330 : 165) * u, b = H - (tall ? 210 : 70) * u, ch = (tall ? 110 : 80) * u;
  const fill = deep(t), dark = t.tone === 'dark', what = suit.kind[0], make = what === 'flower' || what === 'bud' || what === 'leaf' ? 'round' : what === 'gem' || what === 'bead' ? 'step' : 'cut';
  setting(c, t, pat, scene, W, H, u, 1.2, null, { moonless: !tall });
  const body = k => {
    const L = l + k, R = r - k, T = tp + k, B = b - k, q = ch - k * 0.6; c.beginPath();
    if (make === 'round') { c.moveTo(l + ch, T); c.lineTo(r - ch, T); c.bezierCurveTo(r - ch * 0.5, T + ch * 0.12, R, T + ch * 0.55, R, T + ch * 1.5); c.lineTo(R, B - ch * 1.5); c.bezierCurveTo(R, B - ch * 0.55, r - ch * 0.5, B - ch * 0.12, r - ch, B); c.lineTo(l + ch, B); c.bezierCurveTo(l + ch * 0.5, B - ch * 0.12, L, B - ch * 0.55, L, B - ch * 1.5); c.lineTo(L, T + ch * 1.5); c.bezierCurveTo(L, T + ch * 0.55, l + ch * 0.5, T + ch * 0.12, l + ch, T); }
    else if (make === 'step') { const h = ch * 0.5; c.moveTo(l + ch + k * 0.4, T); c.lineTo(r - ch - k * 0.4, T); c.lineTo(r - ch - k * 0.4, T + h); c.lineTo(R - h, T + h); c.lineTo(R - h, T + 2 * h); c.lineTo(R, T + 2 * h); c.lineTo(R, B - 2 * h); c.lineTo(R - h, B - 2 * h); c.lineTo(R - h, B - h); c.lineTo(r - ch - k * 0.4, B - h); c.lineTo(r - ch - k * 0.4, B); c.lineTo(l + ch + k * 0.4, B); c.lineTo(l + ch + k * 0.4, B - h); c.lineTo(L + h, B - h); c.lineTo(L + h, B - 2 * h); c.lineTo(L, B - 2 * h); c.lineTo(L, T + 2 * h); c.lineTo(L + h, T + 2 * h); c.lineTo(L + h, T + h); c.lineTo(l + ch + k * 0.4, T + h); }
    else { c.moveTo(L + q, T); c.lineTo(R - q, T); c.lineTo(R, T + q); c.lineTo(R, B - q); c.lineTo(R - q, B); c.lineTo(L + q, B); c.lineTo(L, B - q); c.lineTo(L, T + q); }
    c.closePath();
  };
  // chain and ring
  const capH = (tall ? 120 : 80) * u, ring = tp - capH - 18 * u;
  c.strokeStyle = t.accent; c.lineWidth = 4 * u; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, ring - 14 * u); c.stroke();
  c.beginPath(); c.arc(cx, ring, 14 * u, 0, Math.PI * 2); c.stroke();
  c.save(); lift(c, u, 50); body(0); c.fillStyle = fill; c.fill(); c.restore();
  // the glass
  const wx = l + 80 * u, wy = tp + 90 * u, ww = r - l - 160 * u, wh = b - tp - (tall ? 175 : 150) * u, cy = (tp + b) / 2;
  c.save(); body(0); c.clip();
  if (t.stage) pane(c, t, W, H, () => body(0), fill);
  else if (scene && STANDS.concat('tulips').indexOf(sceneOf(t)) >= 0 || (scene && placeOf(t) && placeOf(t)[2] !== 'view')) { c.save(); c.globalAlpha = dark ? 0.8 : 0.75; through(c, t, suit.pl, scene, l, tp, r - l, b - tp, u); c.restore(); }
  else { rectPath(c, l, tp, r - l, b - tp); laid(c, u, cx, cy, dark ? 0.5 : 0.6, 1.5); }
  if (!t.stage) veil(c, fill, 0.94, wx + 36 * u, wy, ww - 72 * u, wh, 104 * u, W, H);
  const glow = c.createRadialGradient(cx, cy, 0, cx, cy, (r - l) * 0.7);
  glow.addColorStop(0, rgba(t.accent, dark ? 0.2 : 0.1)); glow.addColorStop(1, rgba(t.accent, 0)); c.fillStyle = glow; c.fillRect(l, tp, r - l, b - tp);
  // the collars, above and below the glass
  const co = (tall ? 78 : 54) * u, metal = dark ? mix(t.accent, fill, 0.62) : mix(t.accent, fill, 0.72);
  for (const [y, h] of [[tp, co], [b - co * 0.8, co * 0.8]]) {
    c.fillStyle = metal; c.fillRect(l, y, r - l, h);
    if (!row(c, u, l, y, r - l, h, 0.95, dark ? mix(t.accent, '#ffffff', 0.25) : mix(t.accent, '#000000', 0.1))) for (let i = -6; i <= 6; i++) { c.fillStyle = t.accent; khatam(c, cx + i * h, y + h / 2, h * 0.24); }
    c.fillStyle = t.accent; c.fillRect(l, y === tp ? y + h : y - 4 * u, r - l, 4 * u);
  }
  c.restore();
  // the cap, the foot, the frame
  c.fillStyle = t.accent; c.beginPath();
  if (make === 'round') { c.moveTo(l + ch * 0.75, tp + 4 * u); c.bezierCurveTo(l + ch * 0.7, tp - capH * 0.75, cx - 190 * u, tp - capH * 0.55, cx - 70 * u, tp - capH * 0.72); c.quadraticCurveTo(cx - 16 * u, tp - capH * 0.8, cx, tp - capH - 4 * u); c.quadraticCurveTo(cx + 16 * u, tp - capH * 0.8, cx + 70 * u, tp - capH * 0.72); c.bezierCurveTo(cx + 190 * u, tp - capH * 0.55, r - ch * 0.7, tp - capH * 0.75, r - ch * 0.75, tp + 4 * u); }
  else if (make === 'step') for (const [i, q] of [[0, 1], [1, 0.72], [2, 0.4]]) { const hw = (r - l - 2 * ch + 40 * u) / 2 * q; c.rect(cx - hw, tp + 4 * u - capH * (i + 1) / 3, hw * 2, capH / 3 + 1); }
  else { c.moveTo(l + ch * 0.6, tp + 4 * u); c.bezierCurveTo(l + ch, tp - capH * 0.9, cx - 60 * u, tp - capH, cx, tp - capH - 4 * u); c.bezierCurveTo(cx + 60 * u, tp - capH, r - ch, tp - capH * 0.9, r - ch * 0.6, tp + 4 * u); }
  c.closePath(); c.fill(); laid(c, u, cx, tp - capH * 0.4, 0.3, tall ? 0.8 : 0.6, cutIn(t));
  const fh = (tall ? 110 : 52) * u; c.fillStyle = t.accent; c.beginPath();
  if (make === 'round') { c.moveTo(cx - 100 * u, b - 4 * u); c.bezierCurveTo(cx - 80 * u, b + fh * 0.6, cx - 20 * u, b + fh * 0.5, cx, b + fh); c.bezierCurveTo(cx + 20 * u, b + fh * 0.5, cx + 80 * u, b + fh * 0.6, cx + 100 * u, b - 4 * u); }
  else if (make === 'step') for (const [i, q] of [[0, 110], [1, 70], [2, 32]]) c.rect(cx - q * u, b - 4 * u + fh * i / 3, 2 * q * u, fh / 3 + 1);
  else { c.moveTo(cx - 90 * u, b - 4 * u); c.lineTo(cx + 90 * u, b - 4 * u); c.lineTo(cx, b + fh); }
  c.closePath(); c.fill();
  c.strokeStyle = t.accent; c.lineWidth = 6 * u; body(0); c.stroke(); c.lineWidth = 2 * u; c.globalAlpha = 0.6; body(18 * u); c.save(); c.clip(); c.beginPath(); c.rect(l, tp + co, r - l, b - tp - co * 1.8); c.clip(); body(18 * u); c.stroke(); c.restore(); c.globalAlpha = 1;
  const col = onPanel(t, fill); if (t.stage) col.accent = legible(col.accent, [mix(fill, t.accent, 0.16)], 5.6);
  words(c, d, { x: wx, y: wy, w: ww, h: wh }, col, u, { tall });
}

// Domes and minarets along the bottom, the words in the sky above them.
function domes(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, k = (tall ? 1 : 0.6) * u, base = H, dark = t.tone === 'dark';
  const top = (tall ? 130 : 60) * u, sky = base - 60 * k - 210 * k * 0.7 - 210 * k * 2.1 - (tall ? 70 : 40) * u;
  setting(c, t, pat, scene, W, H, u, 1, [[130 * u, top, W - 260 * u, sky - top]]);
  const ink = dark ? mix(t.bg2, '#000000', 0.5) : mix(t.brand, t.bg2, 0.12);
  c.fillStyle = ink;
  const light = dark ? mix(t.accent, ink, 0.25) : mix(t.panel, ink, 0.2), dress = (x, y, op, size) => { laid(c, u, x, y, op, size, light); c.fillStyle = ink; };      // (its walls and domes are laid with the theme's tiles)
  const dome = (x, r) => {
    const y0 = base - 60 * k - r * 0.7;
    rectPath(c, x - r * 0.95, y0, r * 1.9, base - y0); c.fill(); dress(x, base, 0.22, 0.6);
    c.beginPath(); c.moveTo(x - r, y0); c.bezierCurveTo(x - r * 1.2, y0 - r * 0.95, x - r * 0.22, y0 - r * 1.15, x, y0 - r * 1.75); c.bezierCurveTo(x + r * 0.22, y0 - r * 1.15, x + r * 1.2, y0 - r * 0.95, x + r, y0); c.closePath(); c.fill(); dress(x, y0 - r * 0.6, 0.5, r / u / 170); c.fillStyle = light; c.fillRect(x - r, y0 - 2 * k, r * 2, 4 * k); c.fillStyle = ink;
    c.fillRect(x - 3 * k, y0 - r * 2.05, 6 * k, r * 0.32); c.beginPath(); c.arc(x, y0 - r * 2.08, 9 * k, 0, Math.PI * 2); c.fill();
    return y0;
  };
  const minaret = (x, h, w) => {
    const top = base - h; rectPath(c, x - w / 2, top, w, h); c.fill(); dress(x, base, 0.3, w / u / 90);
    c.fillRect(x - w * 0.85, top + h * 0.22, w * 1.7, w * 0.32); c.fillRect(x - w * 0.75, top + h * 0.5, w * 1.5, w * 0.28);
    c.beginPath(); c.moveTo(x - w * 0.62, top); c.lineTo(x, top - w * 2.2); c.lineTo(x + w * 0.62, top); c.closePath(); c.fill();
    c.fillRect(x - 2 * k, top - w * 2.6, 4 * k, w * 0.45);
  };
  minaret(150 * u, 560 * k, 50 * k); minaret(W - 150 * u, 560 * k, 50 * k);
  const side = dome(320 * u, 120 * k), side2 = dome(W - 320 * u, 120 * k), main = dome(W / 2, 210 * k);
  c.fillRect(0, base - 60 * k, W, 60 * k);
  // small lit windows
  c.fillStyle = rgba(t.accent, 0.85);
  const win = (x, y, w, h) => { c.beginPath(); c.moveTo(x - w / 2, y + h); c.lineTo(x - w / 2, y + w / 2); c.arc(x, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w / 2, y + h); c.closePath(); c.fill(); };
  for (const dx of [-110, -37, 37, 110]) win(W / 2 + dx * k, main + 40 * k, 30 * k, 70 * k);
  for (const x of [320 * u, W - 320 * u]) for (const dx of [-40, 40]) win(x + dx * k, side + 34 * k, 24 * k, 50 * k);
  void side2;
  words(c, d, { x: 110 * u, y: top, w: W - 220 * u, h: sky - top }, onBack(t), u, { tall });
}

// A crescent and a few stars at the top, the words from the left. For words from the right the moon and its stars stand on the left,
// so that the line on top has its place on the right, above the others.
function crescent(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, R = (tall ? 200 : 150) * u, rtl = rtlDoc(d), cx = rtl ? (tall ? 300 : 260) * u : W - (tall ? 300 : 260) * u, cy = (tall ? 360 : 230) * u, accent = accentOn(t);
  const m0 = 110 * u, y0 = cy + R + (tall ? 130 : 50) * u;
  setting(c, t, pat, scene, W, H, u, 0.9, [[m0, y0, (tall ? 760 : 700) * u, H - (tall ? 150 : 60) * u - y0], [rtl ? W - m0 - 470 * u : m0, cy - R * 0.4, 470 * u, R * 0.6], [cx - R * 1.05, cy - R * 1.05, R * 2.1, R * 2.1]].map(q => (rtl && q[1] === y0 ? [W - q[0] - q[2], q[1], q[2], q[3]] : q)), { moonless: true });
  const glow = c.createRadialGradient(cx, cy, R * 0.4, cx, cy, R * 2.6); glow.addColorStop(0, rgba(t.accent, 0.22)); glow.addColorStop(1, rgba(t.accent, 0));
  c.fillStyle = glow; c.fillRect(cx - R * 2.6, cy - R * 2.6, R * 5.2, R * 5.2);
  // the moon less a smaller circle beside it, cut inside the moon's own outline
  c.save(); c.translate(cx, cy); if (rtl) c.scale(-1, 1); c.rotate(-0.35); c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.clip();
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.moveTo(R * 0.42 + R * 0.86, -R * 0.22); c.arc(R * 0.42, -R * 0.22, R * 0.86, 0, Math.PI * 2);
  c.fillStyle = accent; c.fill('evenodd'); c.save(); c.clip('evenodd'); rectPath(c, -R, -R, 2 * R, 2 * R); laid(c, u, -R * 0.5, R * 0.3, 0.34, tall ? 0.85 : 0.68, legible(cutIn(t), [accent], 3)); c.restore(); c.restore();
  c.fillStyle = accent;      // (the second star stands clear of a long line on top)
  for (const [x, y, r] of [[cx + R * 0.95, cy - R * 0.55, 18], [cx - R * 1.9, cy - R * 0.85, 11], [cx + R * 0.3, cy + R * 1.35, 9], [cx - R * 1.2, cy + R * 0.9, 7], [cx + R * 1.45, cy + R * 0.7, 8]]) khatam(c, rtl ? 2 * cx - x : x, y, r * u);
  const eb = upper(parse(d.eyebrow));
  if (has(eb)) { spacedRich(c, px(600, 30 * u, HEAD), eb, rtl ? W - m0 : m0, cy - R * 0.1, 7 * u, rtl ? 'end' : true, accent, { accent }, (rtl ? W - m0 - cx : cx - m0) - R - 44 * u); c.fillStyle = accent; c.fillRect(rtl ? W - m0 - 120 * u : m0, cy + 18 * u, 120 * u, 3 * u); }
  words(c, Object.assign({}, d, { eyebrow: '' }), { x: m0, y: y0, w: W - 2 * m0, h: H - (tall ? 150 : 60) * u - y0 }, onBack(t), u, { tall, left: true, top: !tall, rtl });
}

// A ribbon across the top with the date on it.
function ribbon(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, y = (tall ? 230 : 90) * u, h = (tall ? 140 : 120) * u, x0 = 150 * u, x1 = W - 150 * u, tail = 110 * u, drop = 34 * u;
  const top = y + h + drop + (tall ? 110 : 60) * u;
  setting(c, t, pat, scene, W, H, u, 1.2, [[130 * u, top, W - 260 * u, H - (tall ? 140 : 50) * u - top]], { moonless: true });
  const dim = mix(t.accent, '#000000', 0.28);
  for (const sd of [-1, 1]) {
    const e = sd < 0 ? x0 : x1, inn = e - sd * 40 * u, out = e + sd * tail;
    c.fillStyle = dim; c.beginPath(); c.moveTo(inn, y + drop); c.lineTo(out, y + drop); c.lineTo(out - sd * 46 * u, y + drop + h / 2); c.lineTo(out, y + drop + h); c.lineTo(inn, y + drop + h); c.closePath(); c.fill(); laid(c, u, (inn + out) / 2, y + drop + h / 2, 0.45, 0.62, mix(t.accent, '#ffffff', 0.45));
    c.fillStyle = mix(t.accent, '#000000', 0.5); c.beginPath(); c.moveTo(e, y + h); c.lineTo(inn, y + h); c.lineTo(inn, y + h + drop); c.closePath(); c.fill();
  }
  c.save(); lift(c, u, 24); c.fillStyle = t.accent; c.fillRect(x0, y, x1 - x0, h); c.restore();
  // the theme's tiles are woven into its two ends
  c.save(); rectPath(c, x0, y, x1 - x0, h); laid(c, u, W / 2, y + h / 2, t.stage ? 0.14 : 0.34, 0.7, cutIn(t)); rectPath(c, x0, y, x1 - x0, h); c.clip(); const fade = c.createLinearGradient(x0, 0, x1, 0); for (const [q, a] of [[0, 0], [0.05, 0.1], [0.17, 1], [0.83, 1], [0.95, 0.1], [1, 0]]) fade.addColorStop(q, rgba(t.accent, a)); c.fillStyle = fade; c.fillRect(x0, y, x1 - x0, h); c.restore();
  c.strokeStyle = rgba(t.accentInk, 0.35); c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x0, y + 12 * u); c.lineTo(x1, y + 12 * u); c.moveTo(x0, y + h - 12 * u); c.lineTo(x1, y + h - 12 * u); c.stroke();
  let fs = (tall ? 62 : 56) * u; c.font = px(600, fs, HEAD);
  const line = d.on ? dayParts(d.on).line : '';
  while (c.measureText(line).width > x1 - x0 - 80 * u && fs > 30 * u) { fs -= 2 * u; c.font = px(600, fs, HEAD); }
  c.fillStyle = t.accentInk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(line, W / 2, y + h / 2 + 3 * u); c.textBaseline = 'alphabetic';
  words(c, d, { x: 110 * u, y: top, w: W - 220 * u, h: H - (tall ? 140 : 50) * u - top }, onBack(t), u, { tall, noDate: true });
}

// An invitation card with a tear-off part for the date, time and place.
function invitation(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, l = 90 * u, r = W - 90 * u, tp = (tall ? 170 : 70) * u, b = H - (tall ? 170 : 70) * u, k = 28 * u, n = 34 * u, stub = (tall ? 430 : 270) * u, sep = b - stub;
  setting(c, t, pat, scene, W, H, u, 1.4);
  const path = () => {
    c.beginPath(); c.moveTo(l + k, tp); c.lineTo(r - k, tp); c.arcTo(r, tp, r, tp + k, k); c.lineTo(r, sep - n); c.arc(r, sep, n, -Math.PI / 2, Math.PI / 2, true);
    c.lineTo(r, b - k); c.arcTo(r, b, r - k, b, k); c.lineTo(l + k, b); c.arcTo(l, b, l, b - k, k); c.lineTo(l, sep + n); c.arc(l, sep, n, Math.PI / 2, -Math.PI / 2, true);
    c.lineTo(l, tp + k); c.arcTo(l, tp, l + k, tp, k); c.closePath();
  };
  c.save(); lift(c, u, 50); path(); c.fillStyle = t.panel; c.fill(); c.restore();
  c.save(); path(); c.clip(); c.fillStyle = rgba(t.brand, 0.08); c.fillRect(l, sep, r - l, b - sep);
  // the theme on the part that is torn off: its tiles, or its scene, at both ends
  rectPath(c, l, sep, r - l, b - sep); laid(c, u, W / 2, (sep + b) / 2, t.stage ? 0.2 : 0.5, 0.95, legible(t.brand, [t.panel], 2)); veil(c, mix(t.panel, t.brand, 0.08), 0.97, l + 120 * u, sep - 60 * u, r - l - 240 * u, b - sep + 120 * u, 70 * u, W, H); c.restore();
  frame(c, u, l + 23 * u, tp + 23 * u, r - 23 * u, sep - 27 * u, 30 * u, 0.9, legible(t.accent, [t.panel], 2.6));
  c.strokeStyle = t.accent; c.lineWidth = 3 * u; rrect(c, l + 22 * u, tp + 22 * u, r - 22 * u, sep - 26 * u, 14 * u); c.stroke(); if (suit.pl) { c.lineWidth = 1.5 * u; c.strokeRect(l + 54 * u, tp + 54 * u, r - l - 108 * u, sep - tp - 112 * u); }
  c.strokeStyle = rgba(t.panelInk2, 0.55); c.lineWidth = 3 * u; c.setLineDash([16 * u, 12 * u]); c.beginPath(); c.moveTo(l + n + 16 * u, sep); c.lineTo(r - n - 16 * u, sep); c.stroke(); c.setLineDash([]);
  const col = onPanel(t, t.panel);
  words(c, { eyebrow: d.eyebrow, title: d.title, head: d.head, expect: d.expect, footer: d.footer }, { x: l + 80 * u, y: tp + 70 * u, w: r - l - 160 * u, h: sep - tp - 140 * u }, col, u, { tall });
  words(c, { on: d.on, time: d.time, place: d.place }, { x: l + 80 * u, y: sep + 20 * u, w: r - l - 160 * u, h: stub - 40 * u }, col, u, { tall });
}

// A page torn from a calendar, and the words beside it (square) or under it (tall).
function calendar(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, p = dayParts(d.on), cw = (tall ? 470 : 380) * u, chh = (tall ? 560 : 460) * u;
  const x = tall ? (W - cw) / 2 : 100 * u, y = tall ? 190 * u : (H - chh) / 2 + 10 * u, band = chh * 0.24;
  const wx = tall ? 110 * u : x + cw + 70 * u, wy = tall ? y + chh + 90 * u : 80 * u;
  setting(c, t, pat, scene, W, H, u, 1.1, [[wx, wy, (tall ? W - 110 * u : W - 80 * u) - wx, H - (tall ? 150 : 80) * u - wy]], { moonless: !tall });
  c.save(); lift(c, u, 44); rrect(c, x, y, x + cw, y + chh, 26 * u); c.fillStyle = t.panel; c.fill(); c.restore();
  c.save(); rrect(c, x, y, x + cw, y + chh, 26 * u); c.clip(); c.fillStyle = t.brand; c.fillRect(x, y, cw, band); rectPath(c, x, y, cw, band); laid(c, u, x + cw / 2, y + band / 2, 0.4, tall ? 0.85 : 0.7, legible(t.accent, [t.brand], 2)); veil(c, t.brand, 0.95, x + cw * 0.14, y + band * 0.34, cw * 0.72, band * 0.36, 34 * u, W, H);
  // a strip of the theme's tiles along the foot of the sheet
  const st = chh * 0.075; row(c, u, x, y + chh - st, cw, st, 0.9, legible(t.accent, [t.panel], 2.4)); if (suit.pl) { c.fillStyle = t.accent; c.fillRect(x, y + chh - st - 3 * u, cw, 3 * u); } c.restore();
  c.textAlign = 'center'; fitted(c, 600, band * 0.34, up(p.month), 6 * u, cw - 50 * u); c.fillStyle = legible(t.brandInk || '#ffffff', [t.brand]); spaced(c, up(p.month), x + cw / 2, y + band * 0.64, 6 * u);
  for (const rx of [x + cw * 0.28, x + cw * 0.72]) {
    c.fillStyle = mix(t.brand, '#000000', 0.35); c.beginPath(); c.arc(rx, y + band * 0.18, 11 * u, 0, Math.PI * 2); c.fill();
    c.strokeStyle = t.accent; c.lineWidth = 9 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(rx, y + band * 0.18); c.lineTo(rx, y - 34 * u); c.stroke(); c.lineCap = 'butt';
  }
  const nb = chh - band, num = nb * 0.56;
  c.font = px(700, num, HEAD); c.fillStyle = legible(t.brand, [t.panel]); c.fillText(p.num, x + cw / 2, y + band + nb * (suit.pl ? 0.63 : 0.66));
  fitted(c, 600, nb * 0.11, up(p.day), 5 * u, cw - 50 * u); c.fillStyle = t.panelInk2; spaced(c, up(p.day), x + cw / 2, y + band + nb * (suit.pl ? 0.84 : 0.88), 5 * u);
  if (tall) { const y0 = wy; words(c, d, { x: 110 * u, y: y0, w: W - 220 * u, h: H - 150 * u - y0 }, onBack(t), u, { tall, noDate: true }); }
  else { const x0 = wx; words(c, d, { x: x0, y: 80 * u, w: W - 80 * u - x0, h: H - 160 * u }, onBack(t), u, { left: true, noDate: true }); }
}

// A band of the second colour holding the date, the words beside it (square) or under it (tall).
function split(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, p = dayParts(d.on), fill = t.brand, on = legible(t.brandInk || '#ffffff', [fill]), acc = beside(t, fill, on, 2.5);

  const bw = tall ? W : 380 * u, bh = tall ? 700 * u : H;
  const wx = tall ? 110 * u : bw + 80 * u, wy = tall ? bh + 110 * u : 80 * u;
  setting(c, t, pat, scene, W, H, u, 0.8, [[wx, wy, W - (tall ? 110 : 80) * u - wx, H - (tall ? 150 : 80) * u - wy]].concat(tall ? [] : [[0, 0, wx, H * 0.72]]), { moonless: !tall });
  c.fillStyle = fill; c.fillRect(0, 0, bw, bh);
  c.save(); c.beginPath(); c.rect(0, 0, bw, bh); c.clip(); rectPath(c, 0, 0, bw, bh); laid(c, u, bw / 2, bh / 2, 0.5, tall ? 1.5 : 1.3, legible(t.accent, [fill], 1.8));
  veil(c, fill, 0.94, bw / 2 - (tall ? 270 : 110) * u, bh / 2 - (tall ? 200 : 170) * u, (tall ? 540 : 220) * u, (tall ? 400 : 340) * u, 120 * u, W, H);
  const sh = c.createLinearGradient(0, 0, tall ? 0 : bw, tall ? bh : 0); sh.addColorStop(0, 'rgba(0, 0, 0, 0)'); sh.addColorStop(1, contrast(on, '#000000') < contrast(fill, '#000000') ? 'rgba(0, 0, 0, .05)' : 'rgba(0, 0, 0, .18)'); c.fillStyle = sh; c.fillRect(0, 0, bw, bh); c.restore();
  c.fillStyle = t.accent; if (tall) c.fillRect(0, bh, W, 10 * u); else c.fillRect(bw, 0, 10 * u, H);
  const n = tall ? 300 * u : 230 * u, top = tall ? 110 * u : (H - n * 1.48) / 2;
  c.fillStyle = acc; khatam(c, bw / 2, top - 46 * u, 18 * u);
  dateStack(c, p, bw / 2, top, tongue === 'en' ? n : stackFor(c, p, n, bw - 60 * u), on, acc);
  if (tall) { const y0 = bh + 110 * u; words(c, d, { x: 110 * u, y: y0, w: W - 220 * u, h: H - 150 * u - y0 }, onBack(t), u, { tall, noDate: true }); }
  else { const x0 = bw + 80 * u; words(c, d, { x: x0, y: 80 * u, w: W - 80 * u - x0, h: H - 160 * u }, onBack(t), u, { left: true, noDate: true }); }
}

// A band of tiles down the left side, the words beside it.
function side(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, bw = (tall ? 200 : 180) * u, dark = t.tone === 'dark';
  const x0 = bw + 90 * u;
  setting(c, t, pat, scene, W, H, u, 0.5, [[x0, (tall ? 160 : 70) * u, W - 110 * u - x0, H - (tall ? 320 : 140) * u], [0, 0, x0, H * 0.72]]);      // (no cut-off piece of the scene beside the strip)
  if (suit.pl) pat = suit.pl;
  c.save(); c.beginPath(); c.rect(0, 0, bw, H); c.clip(); c.fillStyle = dark ? mix(t.bg2, '#000000', 0.3) : mix(t.bg2, t.brand, 0.22); c.fillRect(0, 0, bw, H);
  tiles(c, pat, t, u, Math.min(0.9, Math.max(0.45, (t.patternOp || 0.15) * 4))); c.restore();
  c.fillStyle = t.accent; c.fillRect(bw, 0, 5 * u, H); c.globalAlpha = 0.7; c.fillRect(bw + 16 * u, 0, 2 * u, H); c.globalAlpha = 1;
  for (const y of [H * 0.12, H * 0.88]) { stud(c, bw + 2 * u, y, 28 * u, t.accent, t.bg1); }
  words(c, d, { x: x0, y: (tall ? 160 : 70) * u, w: W - 90 * u - x0, h: H - (tall ? 320 : 140) * u }, onBack(t), u, { tall, left: true });
}

// Plenty of room, fine corners and the words alone.
function simple(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, m = (tall ? 90 : 70) * u, L = (tall ? 170 : 130) * u, acc = accentOn(t);
  setting(c, t, pat, scene, W, H, u, 0.35, [[m + 90 * u, m + 70 * u, W - 2 * m - 180 * u, H - 2 * m - 140 * u]], { edge: 0.6 });
  c.strokeStyle = acc; c.lineWidth = 4 * u;
  for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
    if (t.stage && (sy < 0 || !t.bare)) continue;      // (something of the scene stands or hangs in that corner)
    c.beginPath(); c.moveTo(x, y + sy * L); c.lineTo(x, y); c.lineTo(x + sx * L, y); c.stroke();
    c.fillStyle = acc; khatam(c, x + sx * 34 * u, y + sy * 34 * u, 20 * u);
  }
  words(c, d, { x: m + 90 * u, y: m + 70 * u, w: W - 2 * m - 180 * u, h: H - 2 * m - 140 * u }, onBack(t), u, { tall, big: tall ? 110 : 100 });
}

// ---------- seven added (A) ----------

// A pointed arch standing on base, w wide round cx: straight up to spring, then curved to its point at apex.
function pointed(c, cx, w, base, spring, apex) { c.beginPath(); pointedIn(c, cx, w, base, spring, apex); }
function pointedIn(c, cx, w, base, spring, apex) {
  const h = w / 2, r = spring - apex;
  c.moveTo(cx - h, base); c.lineTo(cx - h, spring);
  c.bezierCurveTo(cx - h, spring - r * 0.6, cx - h * 0.42, apex + r * 0.2, cx, apex); c.bezierCurveTo(cx + h * 0.42, apex + r * 0.2, cx + h, spring - r * 0.6, cx + h, spring);
  c.lineTo(cx + h, base); c.closePath();
}
// What is seen through an opening (cut to it before): the theme's scene, or its tiles large. one: a single window, narrower than the
// scene: it looks at the scene's right side (a branch hangs on the left one), close to what hangs there (the middle of a scene is kept empty for words).
function through(c, t, pat, scene, l, tp, w, h, u, one) {
  const dark = t.tone === 'dark', key = sceneOf(t), g = c.createLinearGradient(0, tp, 0, tp + h);
  g.addColorStop(0, dark ? mix(t.bg1, t.accent, 0.12) : mix(t.bg1, t.brand, 0.2)); g.addColorStop(1, dark ? mix(t.bg2, t.accent, 0.3) : mix(t.bg1, '#ffffff', 0.35));
  c.fillStyle = g; c.fillRect(l, tp, w, h);
  const whole = scene && placeOf(t);
  if (whole && !((whole[2] === 'frame' || whole[2] === 'mirror') && t.patternOp > 0)) { const k = Math.max(w / 1600, h / 900), v = w / k, y = 900 - h / k; c.drawImage(scene, Math.max(0, Math.min(1600 - v, whole[1] - v / 2)), whole[3] === 'mid' ? y / 2 : whole[3] ? 0 : y, v, h / k, l, tp, w, h); return; }
  if (scene && (HANGS.indexOf(key) >= 0 || STANDS.indexOf(key) >= 0)) {
    const up = HANGS.indexOf(key) >= 0 && key !== 'tulips', k = Math.max(w / (one && up ? 620 : 1600), h / 900), sw = 1600 * k, sh = 900 * k;
    c.drawImage(scene, l - (sw - w) * (!one ? 0.5 : ['olive', 'pomegranate', 'jasmine'].indexOf(key) >= 0 ? 0 : up ? 1 : key === 'tulips' ? 0.98 : 0.86), up ? tp : tp + h - sh, sw, sh);
  } else if (pat) { const k = 2.4 * u; c.save(); c.globalAlpha = 0.85; c.translate(l, tp); c.scale(k, k); c.fillStyle = c.createPattern(pat.im, 'repeat'); c.fillRect(0, 0, w / k, h / k); c.restore(); }
}
// Without a list the words have more room, and may be larger.
const grow = (d, tall) => ((d.expect || []).some(x => has(parse(x))) ? 0 : tall ? 1.9 : 1.55);
// The size of a dateStack whose longest word (WEDNESDAY, SEPTEMBER) stays within w.
function stackFit(c, p, n, w) {
  c.font = px(600, n * 0.19, HEAD);
  const wide = Math.max(...[p.day, p.month].map(x => c.measureText(up(x)).width + (x.length - 1) * n * 0.035));
  return Math.min(n, n * w / wide);
}
const wall = t => (t.tone === 'dark' ? mix(t.bg2, '#000000', 0.32) : mix(t.bg2, t.brand, 0.24));

// Three pointed arches on slender columns: the date in the middle one, the scene or the tiles through the others.
function arches(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, cx = W / 2, l = 60 * u, r = W - 60 * u, bot = (tall ? 900 : 486) * u, top = (tall ? 150 : 52) * u, low = (tall ? 290 : 124) * u;
  const mw = (tall ? 380 : 330) * u, cw = 24 * u, a = l + 40 * u, b = cx - mw / 2 - cw / 2, sw = b - a - cw, sx = (a + b) / 2, block = mw / 2 + cw + 22 * u;
  if (!pat || !pat.own) lay(c, pat, t, W, H, u, 0.6);
  const outline = () => { c.beginPath(); c.moveTo(l, bot); c.lineTo(l, low); c.lineTo(cx - block, low); c.lineTo(cx - block, top); c.lineTo(cx + block, top); c.lineTo(cx + block, low); c.lineTo(r, low); c.lineTo(r, bot); c.closePath(); };
  c.save(); lift(c, u, 40); outline(); c.fillStyle = wall(t); c.fill(); c.restore();
  c.save(); outline(); c.clip(); tiles(c, pat, t, u, 0.5); c.restore();
  c.strokeStyle = t.accent; c.lineWidth = 4 * u; outline(); c.stroke();
  const mid = () => pointed(c, cx, mw, bot, top + (tall ? 260 : 176) * u, top + 34 * u), near = sd => pointed(c, cx + sd * (cx - sx), sw, bot, low + (tall ? 210 : 142) * u, low + 34 * u);
  for (const sd of [-1, 1]) { c.save(); near(sd); c.clip(); through(c, t, pat, scene, l, low, r - l, bot - low, u); c.restore(); c.strokeStyle = t.accent; c.lineWidth = 5 * u; near(sd); c.stroke(); }
  const fill = deep(t), col = onPanel(t, fill);
  mid(); c.fillStyle = fill; c.fill(); c.lineWidth = 6 * u; c.stroke();
  c.save(); mid(); c.clip(); c.globalAlpha = 0.6; c.lineWidth = 2 * u; pointed(c, cx, mw - 30 * u, bot + 40 * u, top + (tall ? 262 : 178) * u, top + 56 * u); c.stroke(); c.restore();
  // the columns, each with its capital and its foot
  const shaft = mix(t.panel, t.accent, 0.25), cap = tall ? 560 * u : 326 * u;
  for (const x of [a, b, W - b, W - a]) {
    const g = c.createLinearGradient(x - cw / 2, 0, x + cw / 2, 0); g.addColorStop(0, mix(shaft, '#000000', 0.28)); g.addColorStop(0.4, shaft); g.addColorStop(1, mix(shaft, '#000000', 0.4));
    c.fillStyle = g; c.fillRect(x - cw / 2, cap, cw, bot - cap);
    c.fillStyle = t.accent; c.beginPath(); c.moveTo(x - cw * 0.5, cap + 26 * u); c.lineTo(x - cw * 0.95, cap); c.lineTo(x + cw * 0.95, cap); c.lineTo(x + cw * 0.5, cap + 26 * u); c.closePath(); c.fill();
    c.fillRect(x - cw * 1.05, cap - 9 * u, cw * 2.1, 9 * u); c.fillRect(x - cw * 0.8, bot - 18 * u, cw * 1.6, 18 * u);
  }
  c.fillStyle = t.accent; c.fillRect(l - 14 * u, bot, r - l + 28 * u, 12 * u); khatam(c, cx, top, 20 * u); c.fillStyle = fill; c.beginPath(); c.arc(cx, top, 6 * u, 0, Math.PI * 2); c.fill();
  const p = dayParts(d.on), n = stackFit(c, p, (tall ? 215 : 172) * u, mw - 62 * u);
  dateStack(c, p, cx, bot - n * 1.48 - (tall ? 110 : 34) * u, n, col.title, col.accent);
  const y0 = bot + (tall ? 100 : 56) * u;
  words(c, d, { x: 90 * u, y: y0, w: W - 180 * u, h: H - (tall ? 110 : 46) * u - y0 }, onBack(t), u, { tall, noDate: true, noRule: !tall, air: 20, grow: grow(d, tall) });
}

// A sheet of paper between two rolls.
function scroll(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, l = (tall ? 124 : 140) * u, r = W - l, rh = (tall ? 96 : 76) * u, y0 = (tall ? 190 : 100) * u, y1 = H - y0, p = t.panel, out = (tall ? 32 : 44) * u, roll = mix(p, t.accent, 0.14), dim = mix(t.accent, '#000000', 0.62);
  setting(c, t, pat, scene, W, H, u, 1.5);
  c.save(); lift(c, u, 46); c.fillStyle = p; c.fillRect(l, y0, r - l, y1 - y0); c.restore();
  // the paper darkens a little towards its edges and under the rolls
  for (const [x, x2] of [[l, l + 46 * u], [r, r - 46 * u]]) { const g = c.createLinearGradient(x, 0, x2, 0); g.addColorStop(0, 'rgba(0, 0, 0, .1)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)'); c.fillStyle = g; c.fillRect(Math.min(x, x2), y0, 46 * u, y1 - y0); }
  c.strokeStyle = t.accent; c.lineWidth = 2.5 * u; for (const x of [l, r - 34 * u]) { row(c, u, x, y0, 34 * u, y1 - y0, 0.85, legible(t.accent, [p], 2.4)); }      // (the theme's tiles down both edges)
  c.globalAlpha = 0.8; for (const x of [l + (suit.pl ? 34 : 24) * u, r - (suit.pl ? 34 : 24) * u]) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); } c.globalAlpha = 1;
  for (const y of [y0, y1]) {
    const s = c.createLinearGradient(0, y + rh * 0.45, 0, y + rh * 0.45 + 34 * u); s.addColorStop(0, 'rgba(0, 0, 0, .26)'); s.addColorStop(1, 'rgba(0, 0, 0, 0)');
    if (y === y0) { c.fillStyle = s; c.fillRect(l, y + rh * 0.45, r - l, 34 * u); }
    for (const sd of [-1, 1]) {      // the rod's end: a neck and a knob
      const x = sd < 0 ? l - out : r + out; c.fillStyle = mix(t.accent, '#000000', 0.25); c.fillRect(Math.min(x, x + sd * 22 * u), y - rh * 0.2, 22 * u, rh * 0.4);
      c.fillStyle = t.accent; c.beginPath(); c.arc(x + sd * 30 * u, y, rh * 0.27, 0, Math.PI * 2); c.fill();
    }
    c.save(); lift(c, u, 26); rrect(c, l - out, y - rh / 2, r + out, y + rh / 2, 20 * u);
    const g = c.createLinearGradient(0, y - rh / 2, 0, y + rh / 2); g.addColorStop(0, mix(roll, dim, 0.26)); g.addColorStop(0.3, mix(roll, '#ffffff', 0.6)); g.addColorStop(0.62, mix(roll, dim, 0.06)); g.addColorStop(1, mix(roll, dim, 0.44));
    c.fillStyle = g; c.fill(); c.restore();
    row(c, u, l - out + 30 * u, y - rh / 2, r - l + 2 * out - 60 * u, rh, 0.45, legible(t.brand, [roll], 2.4));
    c.strokeStyle = t.accent; c.lineWidth = 3 * u; for (const x of [l - out + 30 * u, r + out - 30 * u]) { c.beginPath(); c.moveTo(x, y - rh / 2); c.lineTo(x, y + rh / 2); c.stroke(); }
  }
  const pad = rh / 2 + (tall ? 70 : 34) * u;
  words(c, d, { x: l + 50 * u, y: y0 + pad, w: r - l - 100 * u, h: y1 - y0 - pad * 2 }, onPanel(t, p), u, { tall, grow: grow(d, tall) });
}

// An open book: the date on one page, the words on the other (and, on a tall flyer, the rest below). In a language from the right the first page is the right one.
function book(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, cx = W / 2, pw = 462 * u, few = grow(d, tall), more = has(parse(d.time)) || has(parse(d.place)), below = few ? more || has(parse(d.footer)) : true;
  // (on a tall flyer with little or nothing to stand below it, the book comes lower and is larger)
  const y0 = (tall ? (!few ? 210 : below ? 260 : 440) : 104) * u, y1 = (tall ? (!few ? 980 : below ? 1180 : 1450) : 934) * u, dip = 26 * u, p = t.panel, first = rtlDoc(d) ? 1 : -1;
  const re = y1 + (tall ? 120 : 92) * u, foot = re + 50 * u;
  setting(c, t, pat, scene, W, H, u, tall ? 0.6 : 1.3, tall && below ? [[130 * u, foot, W - 260 * u, H - 130 * u - foot]] : null);
  const page = (sd, k) => {
    const xo = cx + sd * (pw + k * 0.8), b = y1 + k;
    c.beginPath(); c.moveTo(cx, y0 + dip); c.bezierCurveTo(cx + sd * pw * 0.16, y0 - dip * 0.9, cx + sd * pw * 0.5, y0 - dip * 0.3, xo, y0);
    c.lineTo(xo, b); c.bezierCurveTo(cx + sd * pw * 0.5, b - dip * 0.3, cx + sd * pw * 0.16, b - dip * 0.9, cx, b + dip); c.closePath();
  };
  c.save(); lift(c, u, 50); rrect(c, cx - pw - 30 * u, y0 - 16 * u, cx + pw + 30 * u, y1 + 46 * u, 18 * u); c.fillStyle = mix(t.brand, '#000000', 0.15); c.fill(); c.restore(); rrect(c, cx - pw - 30 * u, y0 - 16 * u, cx + pw + 30 * u, y1 + 46 * u, 18 * u); laid(c, u, cx, H / 2, 0.5, 0.6, t.accent);
  c.strokeStyle = t.accent; c.lineWidth = 3 * u; rrect(c, cx - pw - 24 * u, y0 - 10 * u, cx + pw + 24 * u, y1 + 40 * u, 14 * u); c.stroke();
  for (const sd of [-1, 1]) {
    for (let i = 4; i >= 0; i--) { page(sd, i * 5 * u); c.fillStyle = i % 2 ? mix(p, '#000000', 0.26) : mix(p, '#000000', i ? 0.08 : 0); c.fill(); }
    const g = c.createLinearGradient(cx, 0, cx + sd * pw * 0.26, 0); g.addColorStop(0, 'rgba(0, 0, 0, .3)'); g.addColorStop(0.35, 'rgba(0, 0, 0, .1)'); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    page(sd, 0); c.fillStyle = g; c.fill();
  }
  // the ribbon that marks the page
  const rx = cx - 14 * u; c.fillStyle = t.accent;
  c.beginPath(); c.moveTo(rx, y1 - 6 * u); c.lineTo(rx + 28 * u, y1 - 6 * u); c.lineTo(rx + 28 * u, re); c.lineTo(rx + 14 * u, re - 18 * u); c.lineTo(rx, re); c.closePath(); c.fill();
  const col = onPanel(t, p), dx = cx + first * pw * 0.53, pt = dayParts(d.on), n = stackFit(c, pt, (tall ? 236 : 226) * u, 292 * u), top = (y0 + y1 + 60 * u - n * 1.48 - (more && !tall ? 130 * u : 0)) / 2;
  // a thin arch round the date, as a page's ornament
  belt(c, u, W, H, () => pointed(c, dx, 372 * u, y1 - 46 * u, y0 + 198 * u, y0 + 30 * u), () => pointedIn(c, dx, 318 * u, y1 - 74 * u, y0 + 203 * u, y0 + 66 * u), 0.85, rowSize(34), legible(t.accent, [p], 2.4));
  c.strokeStyle = col.accent; c.lineWidth = 3 * u; c.globalAlpha = 0.9; pointed(c, dx, 350 * u, y1 - 56 * u, y0 + 200 * u, y0 + 44 * u); c.stroke(); c.lineWidth = 1.5 * u; c.globalAlpha = 0.6; pointed(c, dx, 328 * u, y1 - 68 * u, y0 + 202 * u, y0 + 60 * u); c.stroke(); c.globalAlpha = 1;
  c.fillStyle = col.accent; khatam(c, dx, top - 58 * u, 15 * u);
  dateStack(c, pt, dx, top, n, col.title, col.accent);
  const wx = cx - first * pw * 0.53 - 192 * u;
  if (tall) {
    words(c, { eyebrow: d.eyebrow, title: d.title }, { x: wx, y: y0 + 50 * u, w: 384 * u, h: y1 - y0 - 110 * u }, col, u, { noRule: true, big: 100, grow: few && 1.4 });
    const b = foot; if (below) words(c, Object.assign(rest(d), { on: '' }), { x: 110 * u, y: b, w: W - 220 * u, h: H - 130 * u - b }, onBack(t), u, { tall, noDate: true, grow: few });
  } else {
    const two = has(parse(d.time)) && has(parse(d.place));      // the time and the place under each other: together they are wider than the page
    words(c, { time: d.time, place: two ? '' : d.place }, { x: dx - 148 * u, y: top + n * 1.48 + 28 * u, w: 296 * u, h: 54 * u }, col, u, { top: true });
    if (two) words(c, { place: d.place }, { x: dx - 148 * u, y: top + n * 1.48 + 84 * u, w: 296 * u, h: 54 * u }, col, u, { top: true });
    words(c, { eyebrow: d.eyebrow, title: d.title, head: d.head, expect: d.expect, footer: d.footer }, { x: wx, y: y0 + 40 * u, w: 384 * u, h: y1 - y0 - 90 * u }, col, u, { left: true, rtl: first > 0, noDate: true, grow: few });
  }
}

// An arched window with open shutters and a sill, the scene (or the tiles) outside it.
function windowView(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, cx = W / 2, w = (tall ? 520 : 400) * u, top = (tall ? 130 : 90) * u, sill = (tall ? 760 : 494) * u, spring = top + (tall ? 260 : 184) * u, dark = t.tone === 'dark', wood = t.brand;
  if (!pat || !pat.own) lay(c, pat, t, W, H, u, 0.6);
  // the shutters, folded back against the wall
  const sw = (tall ? 170 : 176) * u, sy = spring - 24 * u;
  for (const sd of [-1, 1]) {
    const x = sd < 0 ? cx - w / 2 - 26 * u - sw : cx + w / 2 + 26 * u;
    c.save(); lift(c, u, 24); c.fillStyle = wood; c.fillRect(x, sy, sw, sill - sy); c.restore();
    const hs = (sill - sy - 54 * u) / 2;
    for (const y of [sy + 18 * u, sy + 36 * u + hs]) {
      c.save(); c.beginPath(); c.rect(x + 18 * u, y, sw - 36 * u, hs); c.clip(); c.fillStyle = mix(wood, '#000000', 0.24); c.fillRect(x, y, sw, hs);
      c.strokeStyle = mix(wood, dark ? t.accent : '#ffffff', 0.45); c.lineWidth = 3 * u; const q = 30 * u; c.beginPath();
      for (let k = -30; k < 30; k++) { c.moveTo(x + k * q, y); c.lineTo(x + k * q + hs, y + hs); c.moveTo(x + k * q, y); c.lineTo(x + k * q - hs, y + hs); } c.stroke(); c.restore();
      c.strokeStyle = t.accent; c.lineWidth = 2.5 * u; c.strokeRect(x + 18 * u, y, sw - 36 * u, hs);
    }
  }
  // the frame, the view and the line round it
  c.save(); lift(c, u, 40); pointed(c, cx, w + 60 * u, sill, spring, top - 42 * u); c.fillStyle = dark ? mix(t.panel, t.accent, 0.3) : t.panel; c.fill(); c.restore();
  c.strokeStyle = t.accent; c.lineWidth = 4 * u; pointed(c, cx, w + 60 * u, sill, spring, top - 42 * u); c.stroke();
  c.save(); pointed(c, cx, w, sill, spring, top); c.clip(); through(c, t, pat, scene, cx - w / 2, top, w, sill - top, u, true);
  c.strokeStyle = 'rgba(0, 0, 0, .3)'; c.lineWidth = 16 * u; pointed(c, cx, w, sill + 20 * u, spring, top); c.stroke(); c.restore();
  c.strokeStyle = t.accent; c.lineWidth = 5 * u; pointed(c, cx, w, sill, spring, top); c.stroke();
  // the sill
  const sl = cx - w / 2 - 70 * u, sr = cx + w / 2 + 70 * u, sc = dark ? mix(t.panel, t.accent, 0.3) : t.panel;
  c.save(); lift(c, u, 26); c.fillStyle = mix(sc, '#000000', 0.16); c.fillRect(sl + 14 * u, sill, sr - sl - 28 * u, 34 * u); c.fillStyle = sc; rrect(c, sl, sill - 12 * u, sr, sill + 14 * u, 8 * u); c.fill(); c.restore();
  c.strokeStyle = t.accent; c.lineWidth = 2.5 * u; rrect(c, sl, sill - 12 * u, sr, sill + 14 * u, 8 * u); c.stroke();
  const y0 = sill + (tall ? 100 : 74) * u, side = (tall ? 72 : 90) * u;
  words(c, d, { x: side, y: y0, w: W - 2 * side, h: H - (tall ? 110 : 44) * u - y0 }, onBack(t), u, { tall, noRule: !tall, air: 22, grow: grow(d, tall) });
}

// What is seen behind the great dome: the theme's scene, with its ground at low (where the wall begins) and its sky at the very top;
// or, from a scene that is a frame or an arch, its upper half, the sides of it running on down the page.
function around(c, t, scene, W, H, low) {
  const key = sceneOf(t), k = W / 1600, cut = key === 'dunes' || key === 'sea' ? 500 : 0, put = (from, to, y) => c.drawImage(scene, 0, from, 1600, to - from, 0, y, W, (to - from) * k);
  if (!scene || placeOf(t)) return;
  if (HANGS.indexOf(key) >= 0 && key !== 'tulips') behind(c, t, scene, W, H);
  else if (key === 'tiles') return;      // (a band along the floor: the building stands before it)
  else if (key === 'stones') { const y = Math.max(0, low - 1500 * k); c.drawImage(scene, 0, y, W, low - y); }      // (its two feet stand on the wall)
  else if (key === 'tulips' || STANDS.indexOf(key) >= 0) {
    c.save(); if (key === 'tulips') { c.beginPath(); c.rect(0, 0, 232 * k, H); c.rect(W - 232 * k, 0, 232 * k, H); c.clip(); }      // (only those that stand clear of the dome)
    if (low < 900 * k + 1) put(0, 900, low - 900 * k);
    else { if (cut) put(0, cut, 0); put(cut, 900, low - (900 - cut) * k); }
    c.restore();
    if (key === 'tulips') { c.fillStyle = mix(t.bg2, t.brand, 0.16); c.fillRect(0, low - 3, W, H - low + 3); }      // (the bed they stand in)
    else c.drawImage(scene, 0, 898, 1600, 1, 0, low - 1, W, H - low + 1);
  } else {      // (its last rows again and again, every other time upside down, so that no seam shows)
    const end = key === 'gate' || key === 'court' ? 700 : 450, h = 150 * k; put(0, end, 0);
    for (let y = end * k, up = true; y < H; y += h, up = !up) { c.save(); c.translate(0, up ? y + h : y); if (up) c.scale(1, -1); c.drawImage(scene, 0, end - 150, 1600, 150, 0, 0, W, h + 0.5); c.restore(); }
  }
}
// One great dome over a wall: the title in the dome, a row of small windows, the rest on the wall. The dome, its drum and the wall are
// laid with the theme's tiles, which grow faint behind the words.
function greatDome(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, cx = W / 2, r = (tall ? 390 : 330) * u, h = (tall ? 640 : 396) * u, yb = (tall ? 880 : 482) * u, dh = (tall ? 110 : 84) * u, fill = deep(t), col = onPanel(t, fill), yw = yb + dh, l = 70 * u;
  ground(c, pat, t, scene, W, H, u, 1.6, false, yw + 40 * u); around(c, t, scene, W, H, yw + (sceneOf(t) === 'stones' ? 0 : 40 * u));
  if (!(pat && pat.own) && (!(t.patternOp > 0) || t.pat === 'plain' || (t.data && t.data.pattern === 'plain'))) pat = null;      // a plain theme: a plain dome
  const shape = (x, y, rr, hh) => { c.moveTo(x - rr, y); c.bezierCurveTo(x - rr * 1.3, y - hh * 0.46, x - rr * 0.62, y - hh * 0.8, x, y - hh); c.bezierCurveTo(x + rr * 0.62, y - hh * 0.8, x + rr * 1.3, y - hh * 0.46, x + rr, y); };
  const spire = (x, y, k) => { c.fillStyle = t.accent; c.fillRect(x - 2.5 * k, y - 62 * k, 5 * k, 66 * k); for (const [dy, q] of [[8, 13], [30, 9], [46, 6]]) { c.beginPath(); c.arc(x, y - dy * k, q * k, 0, Math.PI * 2); c.fill(); } };
  const small = (tall ? 62 : 50) * u, dr = r + 24 * u, sx = [l + small + 24 * u, W - l - small - 24 * u];
  // the theme's tiles inside the path that is there now, k times as strong as on the page, one of them centred on (x, y); veil() then dims them
  const tiled = (x, y, op, size, veil) => {
    if (!pat) return;
    const z = size * u * ((t.data && t.data.size) || 1);
    c.save(); c.clip(); c.save(); c.globalAlpha = op; c.translate(x - pat.w * z / 2, y - pat.h * z / 2); c.scale(z, z);
    c.fillStyle = c.createPattern(pat.im, 'repeat'); c.fillRect(-3000, -3000, 6000, 6000); c.restore();
    if (veil) { c.fillStyle = veil; c.fillRect(0, 0, W, H); } c.restore();
  };
  const building = () => { c.beginPath(); shape(cx, yb, r, h); c.lineTo(cx + dr, yb); c.lineTo(cx + dr, yw); c.lineTo(W - l, yw); c.lineTo(W - l, H + 20 * u); c.lineTo(l, H + 20 * u); c.lineTo(l, yw); c.lineTo(cx - dr, yw); c.lineTo(cx - dr, yb); c.closePath(); };
  for (const x of sx) { c.save(); lift(c, u, 20); c.beginPath(); shape(x, yw, small, small * 1.7); c.closePath(); c.fillStyle = fill; c.fill(); c.restore(); tiled(x, yw, 0.5, 0.7); c.strokeStyle = t.accent; c.lineWidth = 3 * u; c.stroke(); spire(x, yw - small * 1.7, 0.55 * u); }
  c.save(); lift(c, u, 50); building(); c.fillStyle = fill; c.fill(); c.restore();
  const rim = (pat ? (tall ? 40 : 34) : 22) * u, size = tall ? 1.55 : 1.3, ty = yb - h * 0.36, v = c.createRadialGradient(0, 0, r * 0.45, 0, 0, r * 1.02), side = c.createLinearGradient(l, 0, W - l, 0);
  for (const [q, a] of [[0, 0.92], [0.6, 0.8], [1, 0.15]]) v.addColorStop(q, rgba(fill, a));
  for (const [q, a] of [[0, 0], [0.12, 0.93], [0.88, 0.93], [1, 0]]) side.addColorStop(q, rgba(fill, a));
  c.beginPath(); shape(cx, yb, r, h); c.closePath(); c.save(); c.clip(); c.beginPath(); c.rect(0, 0, W, H); tiled(cx, ty, 0.55, size);
  c.translate(cx, ty); c.scale(1, 0.8); c.fillStyle = v; c.fillRect(-W, -H, 2 * W, 2 * H); c.restore();
  // its rim: a band of the same tiles, small and clear, between the outline and the thin line inside it
  if (pat) { c.save(); c.beginPath(); shape(cx, yb, r, h); c.closePath(); c.clip(); c.beginPath(); shape(cx, yb + 20 * u, r - rim, h - rim * 1.5); c.closePath(); c.rect(W, 0, -W, H); c.clip('evenodd'); c.fillStyle = fill; c.fillRect(0, 0, W, H); c.beginPath(); c.rect(0, 0, W, H); tiled(cx, yb - h / 2, 0.85, tall ? 0.8 : 0.66); c.restore(); }
  c.beginPath(); c.rect(cx - dr, yb, 2 * dr, dh); tiled(cx, yb + dh / 2, 0.4, 0.7);
  c.beginPath(); c.rect(l, yw, W - 2 * l, H - yw); tiled(cx, yw, 0.5, size, side);
  c.strokeStyle = t.accent; c.lineWidth = 5 * u; building(); c.stroke();
  spire(cx, yb - h, (tall ? 1.3 : 0.95) * u);
  c.save(); c.globalAlpha = 0.65; c.lineWidth = 2 * u; c.beginPath(); c.rect(0, 0, W, yb); c.clip(); c.beginPath(); if (pat) shape(cx, yb + 20 * u, r - rim, h - rim * 1.5); else shape(cx, yb - 16 * u, r - 22 * u, h - 50 * u); c.stroke(); c.restore();
  // the drum: a line above, a line below, and its windows
  c.fillStyle = t.accent; c.fillRect(cx - dr - 10 * u, yb - 4 * u, 2 * dr + 20 * u, 8 * u); c.fillRect(l - 12 * u, yw - 5 * u, W - 2 * l + 24 * u, 10 * u);
  const nw = 11, step = 2 * dr / nw;
  for (let i = 0; i < nw; i++) { pointed(c, cx - dr + step * (i + 0.5), step * 0.5, yw - 14 * u, yb + dh * 0.5, yb + 16 * u); c.fillStyle = i % 2 ? t.accent : mix(t.accent, fill, 0.45); c.fill(); }
  // a line on top too long for the dome up there stands in two short ones, clear of the rim
  const eb = upper(parse(d.eyebrow)), z = u * (tall ? 1.1 : 1), long = has(eb) && lineW(c, px(600, 30 * z, HEAD), tokens(eb)) + (RTL.test(raw(eb)) || JOINED.test(raw(eb)) ? 0 : 7 * z * raw(eb).length) > r * 1.25;
  const y1 = long ? put(c, { eyebrow: d.eyebrow }, { x: cx - r * 0.4, y: yb - h * 0.655, w: r * 0.8, h: h * 0.28 }, col, u, { tall, top: true }) + 4 * u : yb - h * 0.66;
  words(c, { eyebrow: long ? '' : d.eyebrow, title: d.title }, { x: cx - r * 0.73, y: y1, w: r * 1.46, h: yb - h * 0.04 - y1 }, col, u * (tall ? 0.86 : 1), { tall, noRule: true, grow: grow(d, tall) && 1.6 });
  const y0 = yw + (tall ? 80 : 40) * u;
  words(c, rest(d), { x: l + 60 * u, y: y0, w: W - 2 * l - 120 * u, h: H - (tall ? 110 : 44) * u - y0 }, col, u, { tall, grow: grow(d, tall) });
}

// A postcard: a stamp with the date, wavy postmark lines, and a fine line that sets the list apart.
function postcard(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, few = grow(d, tall), l = 60 * u, r = W - 60 * u, tp = (tall ? (few ? 400 : 160) : 130) * u, b = H - tp, p = t.panel, col = onPanel(t, p), rtl = rtlDoc(d), pt = dayParts(d.on);
  setting(c, t, pat, scene, W, H, u, 1.4);
  c.save(); lift(c, u, 46); c.fillStyle = p; c.fillRect(l, tp, r - l, b - tp); c.restore();
  const e2 = (suit.pl ? 48 : 32) * u; frame(c, u, l + 21 * u, tp + 21 * u, r - 21 * u, b - 21 * u, 26 * u, 0.9, legible(t.accent, [p], 2.6));
  c.strokeStyle = t.accent; c.lineWidth = 5 * u; c.strokeRect(l + 20 * u, tp + 20 * u, r - l - 40 * u, b - tp - 40 * u); c.lineWidth = 1.8 * u; c.strokeRect(l + e2, tp + e2, r - l - 2 * e2, b - tp - 2 * e2);
  // the stamp: small round bites all along its edge
  const sw = (tall ? 250 : 196) * u, sh = sw * 1.2, sx = r - 62 * u - sw, sy = tp + 62 * u, nx = 10, ny = 12, q = sw / nx * 0.28, gx = sw / nx, gy = sh / ny;
  c.save(); lift(c, u, 16); c.beginPath(); c.moveTo(sx, sy);
  for (let i = 0; i < nx; i++) c.arc(sx + gx * (i + 0.5), sy, q, Math.PI, 0, true); c.lineTo(sx + sw, sy);
  for (let i = 0; i < ny; i++) c.arc(sx + sw, sy + gy * (i + 0.5), q, -Math.PI / 2, Math.PI / 2, true); c.lineTo(sx + sw, sy + sh);
  for (let i = nx - 1; i >= 0; i--) c.arc(sx + gx * (i + 0.5), sy + sh, q, 0, Math.PI, true); c.lineTo(sx, sy + sh);
  for (let i = ny - 1; i >= 0; i--) c.arc(sx, sy + gy * (i + 0.5), q, Math.PI / 2, -Math.PI / 2, true);
  c.closePath(); c.fillStyle = mix(p, '#ffffff', 0.7); c.fill(); c.restore();
  const m = sw * 0.09, on = legible(t.brandInk || '#ffffff', [t.brand], small(3)), scx = sx + sw / 2;
  c.fillStyle = t.brand; c.fillRect(sx + m, sy + m, sw - 2 * m, sh - 2 * m);
  c.save(); c.beginPath(); c.rect(sx + m, sy + m, sw - 2 * m, sh - 2 * m); c.clip();
  // on the stamp: the theme's scene, or its tiles, calm behind the number
  if (scene && placeOf(t) || known(FULL, sceneOf(t)) && scene && !FULL[sceneOf(t)][1]) { c.globalAlpha = 0.6; through(c, t, suit.pl, scene, sx + m, sy + m, sw - 2 * m, sh - 2 * m, u * 0.5, true); c.globalAlpha = 1; }
  else { rectPath(c, sx + m, sy + m, sw - 2 * m, sh - 2 * m); laid(c, u, scx, sy + sh / 2, 0.55, sw / u / 190, legible(t.accent, [t.brand], 2)); }
  veil(c, t.brand, 0.95, scx - sw * 0.27, sy + sh * 0.24, sw * 0.54, sh * 0.56, sw * 0.18, W, H); c.restore();
  c.strokeStyle = on; c.globalAlpha = 0.5; c.lineWidth = 2 * u; c.strokeRect(sx + m * 1.7, sy + m * 1.7, sw - 3.4 * m, sh - 3.4 * m); c.globalAlpha = 1;
  c.textAlign = 'center'; c.fillStyle = on; c.font = px(700, sw * 0.5, HEAD); c.fillText(pt.num, scx, sy + sh * 0.58);
  c.font = px(600, sw * 0.17, HEAD); spaced(c, up(pt.month3), scx, sy + sh * 0.78, sw * 0.03);
  // the postmark
  const wl = (tall ? 330 : 132) * u, wx = sx - wl - 22 * u; c.strokeStyle = col.ink2; c.globalAlpha = 0.5; c.lineWidth = 3.5 * u;
  for (let i = 0; i < 5; i++) { const y = sy + sh * 0.26 + i * 22 * u, n = tall ? 6 : 3, s = wl / n; c.beginPath(); c.moveTo(wx, y); for (let j = 0; j < n; j++) c.bezierCurveTo(wx + s * (j + 0.33), y - 15 * u, wx + s * (j + 0.67), y + 15 * u, wx + s * (j + 1), y); c.stroke(); }
  c.globalAlpha = 1;
  const pad = 78 * u, list = { head: d.head, expect: d.expect || [], footer: d.footer }, any = list.expect.some(x => has(parse(x))) || has(parse(d.footer)), main = { eyebrow: d.eyebrow, title: d.title, on: d.on, time: d.time, place: d.place };
  c.strokeStyle = col.accent; c.fillStyle = col.accent; c.lineWidth = 2.5 * u;
  if (tall) {
    const dy = !any ? b : few ? b - 170 * u : tp + (b - tp) * (list.expect.filter(x => has(parse(x))).length > 3 ? 0.62 : 0.67), y0 = sy + sh + 50 * u;
    if (any) { c.beginPath(); c.moveTo(l + pad, dy); c.lineTo(r - pad, dy); c.stroke(); khatam(c, W / 2, dy, 13 * u); words(c, list, { x: l + pad, y: dy + 40 * u, w: r - l - 2 * pad, h: b - 76 * u - dy - 40 * u }, col, u, { tall, left: true, rtl }); }
    words(c, main, { x: l + pad, y: y0, w: r - l - 2 * pad, h: dy - 50 * u - y0 }, col, u, { tall, left: true, rtl, grow: few });
  } else {
    const dx = l + 520 * u, y0 = sy + sh + 40 * u;
    c.beginPath(); c.moveTo(dx, tp + 74 * u); c.lineTo(dx, b - 74 * u); c.stroke(); khatam(c, dx, (tp + b) / 2, 12 * u);
    words(c, main, { x: l + 68 * u, y: tp + 60 * u, w: dx - l - 112 * u, h: b - tp - 120 * u }, col, u, { left: true, rtl, grow: few });
    if (few) { c.globalAlpha = 0.45; for (let i = 0; i < 4; i++) { const y = y0 + (64 + i * 78) * u; c.beginPath(); c.moveTo(dx + 40 * u, y); c.lineTo(r - 70 * u, y); c.stroke(); } c.globalAlpha = 1; }      // (nothing announced: the lines for an address)
    if (any) words(c, few ? { footer: d.footer } : list, few ? { x: dx + 34 * u, y: b - 160 * u, w: r - 62 * u - dx - 34 * u, h: 90 * u } : { x: dx + 34 * u, y: y0, w: r - 62 * u - dx - 34 * u, h: b - 56 * u - y0 }, col, u, { left: true, rtl });
  }
}

// The list as the week's programme: numbered stars down a line, the title above in a band of the second colour, the date in a pill.
function programme(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, cx = W / 2, list = (d.expect || []).map(parse).filter(has), n = list.length, rtl = rtlDoc(d), foot = has(parse(d.footer)), when = has(parse(d.time)) || has(parse(d.place));
  const some = when || foot, hh = (n ? (tall ? 560 : 312) : some ? (tall ? 1050 : 620) : (tall ? 1300 : 760)) * u, on = legible(t.brandInk || '#ffffff', [t.brand], small(3)), back = onBack(t);
  const ph = (tall ? 120 : 92) * u, top = (tall ? 120 : 44) * u;
  setting(c, t, pat, scene, W, H, u, 0.45, [[110 * u, hh, W - 220 * u, H - hh - 50 * u]]);
  c.save(); lift(c, u, 30); c.fillStyle = t.brand; c.fillRect(0, 0, W, hh); c.restore();
  c.save(); c.beginPath(); c.rect(0, 0, W, hh); c.clip(); rectPath(c, 0, 0, W, hh); laid(c, u, cx, hh / 2, 0.5, tall ? 1.3 : 1.05, legible(t.accent, [t.brand], 1.8)); veil(c, t.brand, 0.93, 130 * u, top, W - 260 * u, hh - top - ph / 2, 130 * u, W, H); c.restore();
  c.fillStyle = t.accent; c.fillRect(0, hh, W, 8 * u);
  words(c, { eyebrow: d.eyebrow, title: d.title }, { x: 90 * u, y: top, w: W - 180 * u, h: hh - ph / 2 - (tall ? 50 : 24) * u - top }, { title: on, ink: on, ink2: on, accent: beside(t, t.brand, on, 3) }, u, { tall, noRule: true, grow: grow(d, tall) });
  // the pill
  let fs = ph * 0.5; const line = dayParts(d.on).line; c.font = px(600, fs, HEAD); const pw = c.measureText(line).width / 2 + 56 * u;
  c.save(); lift(c, u, 22); rrect(c, cx - pw, hh + 4 * u - ph / 2, cx + pw, hh + 4 * u + ph / 2, ph / 2 - 1); c.fillStyle = t.accent; c.fill(); c.restore();
  c.strokeStyle = rgba(t.accentInk, 0.4); c.lineWidth = 2 * u; rrect(c, cx - pw + 9 * u, hh + 13 * u - ph / 2, cx + pw - 9 * u, hh - 5 * u + ph / 2, ph / 2 - 10 * u); c.stroke();
  c.fillStyle = t.accentInk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(line, cx, hh + 7 * u); c.textBaseline = 'alphabetic';
  let y = hh + ph / 2 + (tall ? 36 : 20) * u, end = H - (tall ? 120 : 46) * u;
  if (!n) {      // nothing to announce: an ornament closes the page
    const oy = some ? H - (tall ? 210 : 110) * u : (y + end) / 2; divider(c, cx, oy, 250 * u, u * 1.3, back.accent);
    if (some) words(c, { time: d.time, place: d.place, footer: d.footer }, { x: 100 * u, y, w: W - 200 * u, h: oy - 50 * u - y }, back, u, { tall, grow: tall ? 1.7 : 1.3 });
    return;
  }
  if (when) { const h = (tall ? 80 : 54) * u; words(c, { time: d.time, place: d.place }, { x: 100 * u, y, w: W - 200 * u, h }, back, u, { tall }); y += h; }
  if (foot) { const h = (tall ? 70 : 44) * u; words(c, { footer: d.footer }, { x: 100 * u, y: end - h, w: W - 200 * u, h }, back, u, { tall }); end -= h + (tall ? 30 : 16) * u; }
  const head = upper(parse(d.head == null ? 'This week' : d.head));
  const hy = has(head) ? (tall ? 100 : 66) * u : 0;
  y += (tall ? 40 : 20) * u; end -= hy;
  // the steps, as large as the room allows
  const big = n < 3 ? 1.15 : 1, r = (tall ? 46 : 34) * u * big, side = 110 * u + r, x0 = side + r + 34 * u, w = W - x0 - 100 * u;
  let size = (tall ? 60 : 44) * u * big, rows, f;
  while (size > (tall ? 42 : 36) * u && list.some(it => lineW(c, px(500, size, BODY), tokens(it)) > w)) size -= u;      // (a little smaller before a step takes two lines)
  for (;;) { f = px(500, size, BODY); rows = list.map(it => evenRich(c, f, it, w)); if (size < 20 * u || (rows.reduce((p, q) => p + Math.max(q.length * size * 1.3, r * 2) + 14 * u, 0) <= end - y && rows.every(q => q.length < 3 && q.every(l => lineW(c, f, l) <= w)))) break; size -= u; }
  const hs = rows.map(q => Math.max(q.length * size * 1.3, r * 2)), gap = Math.min((tall ? 90 : 46) * u * (n < 3 ? 2 : 1), (end - y - hs.reduce((p, q) => p + q, 0)) / n), sum = hs.reduce((p, q) => p + q, 0) + gap * (n - 1);
  y += Math.max(0, (end - y - sum) / 2);
  if (hy) { spacedRich(c, px(600, (tall ? 38 : 28) * u, HEAD), head, cx, y + (tall ? 36 : 28) * u, 7 * u, false, back.accent, back, W - 200 * u); y += hy; }
  const nx = rtl ? W - side : side, ys = []; let yy = y;
  hs.forEach(h => { ys.push(yy + h / 2); yy += h + gap; });
  c.strokeStyle = back.accent; c.lineWidth = 4 * u; c.globalAlpha = 0.6; if (n > 1) { c.beginPath(); c.moveTo(nx, ys[0]); c.lineTo(nx, ys[n - 1]); c.stroke(); } c.globalAlpha = 1;
  rows.forEach((q, i) => {
    c.fillStyle = t.accent; rim(c, nx, ys[i], r * 0.8, r * 1.02, suit.kind); c.fill(); c.textAlign = 'center'; c.font = px(700, r * 0.95, HEAD); c.fillStyle = t.accentInk; c.fillText(String(i + 1), nx, ys[i] + r * 0.34);
    const y1 = ys[i] - (q.length - 1) * size * 0.65 + size * 0.35, way = fromRight([raw(list[i])]);
    q.forEach((l, j) => lineRich(c, f, l, rtl ? W - x0 - lineW(c, f, l) : x0, y1 + j * size * 1.3, true, back.ink, back, way));
  });
}

// ---------- seven added (B) ----------

// Words on a block of colour: light ones wherever they are clear enough, so that the number and the small words beside it belong together.
const onFill = (t, fill) => { const w = legible('#ffffff', [fill], 3), ink = w === '#ffffff' && legible(t.brandInk || w, ['#000000'], 7) !== t.brandInk ? w : legible(t.brandInk || w, [fill], 3), a = beside(t, fill, ink, 3); return { title: ink, ink, ink2: ink, accent: a }; };
// The title's size for words(): no larger than lets its longest word stand whole in w. s: the scale words() begins with.
function sizeFor(c, d, w, big, u, s) {
  const b = big * u * s, f = px(600, b, HEAD);
  const most = tokens(parse(d.title)).reduce((m, wd) => Math.max(m, lineW(c, f, [wd])), 0);
  return most > w ? big * w / most * 0.98 : big;
}
// How tall words() makes these words in a box of w by h: laid out once on a canvas nobody sees, which only notes the lowest line.
let probe = null;
function heightOf(d, w, h, u, o) {
  if (!probe) probe = document.createElement('canvas').getContext('2d');
  let low = 0; probe.fillText = (x, a, b) => { low = Math.max(low, b); };
  words(probe, d, { x: 0, y: 0, w, h }, { title: '#000000', ink: '#000000', ink2: '#000000', accent: '#000000' }, u, Object.assign({}, o, { top: true }));
  return low ? low + 8 * u : 0;
}
// words() with a title that never runs out of the box, and a line on top that is made smaller, or broken in two, when it is too long for it.
// With o.top it says where the words end. o.rtl: from the right (what is left out here is looked up in these words alone).
function put(c, d, box, col, u, o) {
  const s = o.tall ? 1.4 : 1, eb = upper(parse(d.eyebrow)), f = px(400, 36 * u * s, BODY);
  const longest = [d.time, d.place, d.footer].reduce((m, x) => tokens(parse(x)).reduce((q, wd) => Math.max(q, lineW(c, f, [wd])), m), 1), k = Math.min(1, box.w / longest);
  u *= k;      // (a time or a place as long as the box: everything but the title a little smaller; words() sees to the list)
  const opt = Object.assign({}, o, { big: sizeFor(c, d, box.w, (o.big || (o.tall ? 96 : 90)) / k, u, s) });
  const wide = (runs, z) => { const base = px(600, 30 * z, HEAD), all = raw(runs); if (RTL.test(all) || JOINED.test(all)) return lineW(c, px(600, 36 * z, HEAD), tokens(runs)); return runs.reduce((q, g) => { c.font = fontFor(base, g); return q + Array.from(g.t).reduce((p, ch) => p + c.measureText(ch).width + 7 * z, 0); }, 0); };
  const room0 = o.topRoom || box.w;      // (inside a round there is less room for it than for the title)
  if (!has(eb) || wide(eb, u * s) <= room0) { words(c, d, box, col, u, opt); return o.top ? box.y + heightOf(d, box.w, box.h, u, opt) : 0; }
  const wds = tokens(eb), join = l => { const out = []; l.forEach((wd, i) => { if (i) out.push(Object.assign({}, l[i - 1][0].r, { t: ' ' })); for (const g of wd) out.push(Object.assign({}, g.r, { t: g.t })); }); return out; };
  let z = u * (o.tall ? 1.2 : 1), rows = [eb];
  if (wide(eb, z) > box.w * 1.3 && wds.length > 1) {
    let best = Infinity;
    for (let i = 1; i < wds.length; i++) { const two = [join(wds.slice(0, i)), join(wds.slice(i))], m = Math.max(wide(two[0], z), wide(two[1], z)); if (m < best) { best = m; rows = two; } }
  }
  z = Math.min(z, z * box.w / Math.max(...rows.map(q => wide(q, z))), box.h * 0.82 / (42 * rows.length + 12));
  opt.under = true;      // (the line on top stands above it all the same)
  const more = Object.assign({}, d, { eyebrow: '' }), top = (42 * rows.length + 12) * z;
  const h = heightOf(more, box.w, box.h - top, u, opt), y = box.y + (o.top ? 0 : Math.max(0, (box.h - top - h) / 2)), end = o.left && (o.rtl == null ? rtlDoc(d) : o.rtl), x = end ? box.x + box.w : o.left ? box.x : box.x + box.w / 2;
  rows.forEach((q, i) => spacedRich(c, px(600, 30 * z, HEAD), q, x, y + (28 + 42 * i) * z, 7 * z, end ? 'end' : !!o.left, col.accent, col));
  words(c, more, { x: box.x, y: y + top, w: box.w, h: box.h - top - (y - box.y) }, col, u, Object.assign(opt, { top: true, rtl: end }));
  return y + top + h;
}

// dateStack's size: no larger than lets the longest of its words (WEDNESDAY, SEPTEMBER) stand in w.
function stackFor(c, p, n, w) {
  c.font = px(600, n * 0.19, HEAD);
  const most = Math.max(...[p.day, p.month].map(x => c.measureText(up(x)).width + n * 0.035 * (x.length - 1)));
  return most > w ? n * w / most : n;
}

// Draws the other way round, as in a mirror, for words from the right (never a word in it).
function mirror(c, W, rtl, draw) { c.save(); if (rtl) { c.translate(W, 0); c.scale(-1, 1); } draw(); c.restore(); }

// Two swags of pennants and stars on a cord across the top, the words below them.
function bunting(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, y0 = (tall ? 120 : 46) * u, sag = (tall ? 170 : 112) * u, size = (tall ? 128 : 96) * u, n = tall ? 7 : 9, back = [t.bg1, t.bg2];
  const w = W - 220 * u, top = y0 + sag + size + (tall ? 90 : 26) * u;
  setting(c, t, pat, scene, W, H, u, 0.7, [[130 * u, top, w - 40 * u, H - (tall ? 150 : 60) * u - top]], { moonless: true });
  const one = legible(t.accent, back, 2), two = legible(t.brand, back, 2), mid = mix(t.accent, t.brand, 0.5), three = legible(mix(mid, t.tone === 'dark' ? '#ffffff' : '#000000', 0.2), back, 2), cols = [one, two, three];
  const cord = legible(mix(t.ink2, t.bg1, 0.25), back, 2);
  // the pennants are cut after the theme's motif: a point, a tongue, two tails, or a pointed leaf
  const what = suit.kind[0], flag = (q, z) => {
    c.beginPath(); c.moveTo(-q, 0); c.lineTo(q, 0);
    if (what === 'flower' || what === 'bead') { c.lineTo(q, z * 0.52); c.bezierCurveTo(q, z * 0.98, -q, z * 0.98, -q, z * 0.52); }
    else if (what === 'gem') { c.lineTo(q, z * 0.88); c.lineTo(0, z * 0.62); c.lineTo(-q, z * 0.88); }
    else if (what === 'bud' || what === 'leaf') { c.lineTo(q, z * 0.36); c.quadraticCurveTo(q * 0.9, z * 0.74, 0, z); c.quadraticCurveTo(-q * 0.9, z * 0.74, -q, z * 0.36); }
    else c.lineTo(0, z);
    c.closePath();
  };
  const swag = (xa, xb, low, k, sz, from) => {
    const at = q => ({ x: xa + (xb - xa) * q, y: y0 + low * 4 * q * (1 - q) });
    c.strokeStyle = cord; c.lineWidth = 4 * u; c.beginPath();
    for (let i = 0; i <= 40; i++) { const p = at(i / 40); c[i ? 'lineTo' : 'moveTo'](p.x, p.y); }
    c.stroke();
    for (let i = 0; i < k; i++) {
      const q = (i + 0.85) / (k + 0.7), p = at(q), slope = Math.atan2(low * 4 * (1 - 2 * q), xb - xa), col = cols[(i + from) % 3], half = sz * 0.36;
      c.save(); c.translate(p.x, p.y); c.rotate(slope * 0.75);
      if (i % 3 === 1) {      // a star on a short thread
        c.strokeStyle = cord; c.lineWidth = 2.5 * u; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, sz * 0.36); c.stroke();
        c.fillStyle = col; motif(c, 0, sz * 0.66, sz * 0.33, suit.kind);
      } else {
        c.fillStyle = col; flag(half, sz); c.fill(); laid(c, u, 0, sz * 0.34, 0.42, sz / u / 170, legible(mix(col, '#ffffff', 0.45), [col], 1.7)); flag(half, sz); c.save(); c.clip();
        c.fillStyle = 'rgba(0, 0, 0, .12)'; c.fillRect(0, 0, half, sz); c.restore();
        c.fillStyle = 'rgba(255, 255, 255, .28)'; c.fillRect(-half, 0, half * 2, sz * 0.085);
      }
      c.restore();
    }
  };
  swag(-30 * u, W / 2, sag, n, size, 0); swag(W / 2, W + 30 * u, sag, n, size, 1);
  c.fillStyle = one; khatam(c, W / 2, y0, 24 * u); c.fillStyle = mix(t.bg1, t.bg2, 0.2); c.beginPath(); c.arc(W / 2, y0, 7 * u, 0, Math.PI * 2); c.fill();
  put(c, d, { x: 110 * u, y: top, w, h: H - (tall ? 150 : 60) * u - top }, onBack(t), u, { tall });
}

// A wide stripe cut across the upper corner with a thin one beside it; the date in a block that stands on it, straight.
function diagonal(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, m = 100 * u, k = (tall ? 0.86 : 0.47), y1 = (tall ? 850 : 400) * u, th = (tall ? 330 : 200) * u, p = dayParts(d.on), rtl = rtlDoc(d);
  const top = (tall ? 930 : 440) * u, w = W - 2 * m, low = H - (tall ? 140 : 56) * u;
  setting(c, t, pat, scene, W, H, u, 0.55, [[rtl ? m + 60 * u : m, top, w - 60 * u, low - top]]);
  // a stripe between two lines that fall from the top edge to the left one: a, b are where they meet the left edge
  const stripe = (a, b) => { c.beginPath(); c.moveTo(0, a); c.lineTo(a / k, 0); c.lineTo(b / k, 0); c.lineTo(0, b); c.closePath(); };
  mirror(c, W, rtl, () => {
    c.save(); stripe(0, y1 - th); c.clip(); c.fillStyle = mix(t.brand, t.bg1, 0.55); c.fillRect(0, 0, W, H); stripe(0, y1 - th); laid(c, u, 0, 0, 0.75, tall ? 1.4 : 1, t.tone === 'dark' ? '' : legible(t.brand, [mix(t.brand, t.bg1, 0.55)], 2)); c.restore();
    stripe(y1 - th, y1); c.fillStyle = t.accent; c.fill(); laid(c, u, 0, y1 - th / 2, 0.3, tall ? 1.3 : 0.9, cutIn(t));
    c.strokeStyle = rgba(t.accentInk, 0.4); c.lineWidth = 2 * u; for (const z of [y1 - th + 22 * u, y1 - 22 * u]) { c.beginPath(); c.moveTo(0, z); c.lineTo(z / k, 0); c.stroke(); }
    stripe(y1 + 24 * u, y1 + 38 * u); c.fillStyle = legible(t.brand, [t.bg1, t.bg2], 1.6); c.fill();
  });
  const bw = (tall ? 400 : 270) * u, bh = (tall ? 500 : 330) * u, bx = rtl ? m : W - m - bw, by = (tall ? 170 : 64) * u, n = stackFor(c, p, (tall ? 270 : 178) * u, bw - 44 * u), col = onFill(t, t.brand);
  c.save(); lift(c, u, 36); c.fillStyle = t.brand; c.fillRect(bx, by, bw, bh); c.restore();
  c.fillStyle = col.accent; c.fillRect(bx, by + bh - 12 * u, bw, 12 * u);
  dateStack(c, p, bx + bw / 2, by + (bh - 12 * u - n * 1.42) / 2, n, col.ink, col.accent);
  const back = onBack(t);
  const head = { eyebrow: d.eyebrow, title: d.title }, more = Object.assign(rest(d), { on: '' }), any = [d.time, d.place, d.footer].concat(d.expect || []).some(x => has(parse(x)));
  if (!any) { put(c, head, { x: m, y: top, w, h: low - top }, back, u, { left: true, rtl, noRule: true, big: tall ? 190 : 140 }); return; }
  const y2 = put(c, head, { x: m, y: top, w, h: (tall ? 400 : 264) * u }, back, u * (tall ? 1.25 : 1), { left: true, rtl, noRule: true, top: true, big: tall ? 98 : 90 }) + (tall ? 60 : 34) * u;
  put(c, more, { x: m, y: y2, w, h: low - y2 }, back, u, { tall, left: true, rtl, top: true });
}

// A quarter of a many-ringed rosette in each corner, fine lines between them, the words in the middle.
function rosettes(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, R = (tall ? 330 : 212) * u, back = [t.bg1, t.bg2], a = legible(t.accent, back, 2.2), b = legible(t.brand, back, 1.6), g = mix(t.bg1, t.bg2, 0.5);
  ground(c, pat, t, scene, W, H, u, 0.35, true);
  // The rosette is built on the theme's motif: its edge, the petals of its wide ring and its heart; the ring inside is laid with the theme's tiles.
  const [what, k] = suit.kind, n = what === 'star' ? (k === 12 ? 12 : k === 10 ? 20 : 16) : what === 'flower' ? (k < 6 ? 15 : k < 12 ? 2 * k : 24) : what === 'leaf' ? 24 : 16;
  const petals = (r0, r1, wide, fill) => {
    c.fillStyle = fill;
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) * 2 * Math.PI / n, s = Math.PI / n * wide, len = r1 - r0, mid = (r0 + r1) / 2, half = mid * Math.sin(s);
      c.save(); c.rotate(q); c.beginPath();
      if (what === 'flower') { c.moveTo(r0, 0); c.bezierCurveTo(r0 + len * 0.1, -half, r0 + len * 0.45, -half * 1.35, r1 - half, -half); c.bezierCurveTo(r1 + half * 0.35, -half, r1 + half * 0.35, half, r1 - half, half); c.bezierCurveTo(r0 + len * 0.45, half * 1.35, r0 + len * 0.1, half, r0, 0); }
      else if (what === 'gem') { c.moveTo(r0, 0); c.lineTo(mid, -half); c.lineTo(r1, 0); c.lineTo(mid, half); }
      else if (what === 'bead') { const h = Math.min(half, len / 2); c.arc(mid, 0, h, 0, Math.PI * 2); }
      else if (what === 'leaf') { c.moveTo(r0, half * 0.7); c.quadraticCurveTo(mid - len * 0.1, -half * 1.6, r1, -half * 0.5); c.quadraticCurveTo(mid + len * 0.25, half * 1.5, r0, half * 0.7); }
      else if (what === 'bud') { c.moveTo(r0, 0); c.bezierCurveTo(r0 + len * 0.05, -half * 1.1, mid, -half * 1.2, r1 - len * 0.06, -half * 0.95); c.lineTo(r1 - len * 0.3, -half * 0.36); c.lineTo(r1, 0); c.lineTo(r1 - len * 0.3, half * 0.36); c.lineTo(r1 - len * 0.06, half * 0.95); c.bezierCurveTo(mid, half * 1.2, r0 + len * 0.05, half * 1.1, r0, 0); }
      else { c.moveTo(r0, 0); c.quadraticCurveTo(r0 + len * 0.12, -half * 0.9, r0 + len * 0.45, -half); c.quadraticCurveTo(r0 + len * 0.78, -half * 0.8, r1, 0); c.quadraticCurveTo(r0 + len * 0.78, half * 0.8, r0 + len * 0.45, half); c.quadraticCurveTo(r0 + len * 0.12, half * 0.9, r0, 0); }
      c.closePath(); c.fill(); c.restore();
    }
  };
  const disc = (r, fill) => { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); };
  for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) {
    c.save(); c.translate(x, y);
    c.fillStyle = a; rim(c, 0, 0, R * 0.9, R, suit.kind); c.fill();
    disc(R * 0.87, g); disc(R * 0.84, b); petals(R * 0.56, R * 0.83, 0.94, g); petals(R * 0.61, R * 0.775, 0.55, a);
    disc(R * 0.57, a); disc(R * 0.545, deep(t));
    if (!laid(c, u, 0, 0, 0.9, tall ? 0.95 : 0.7, legible(a, [deep(t)], 2))) { disc(R * 0.545, g); petals(R * 0.27, R * 0.52, 0.8, b); }
    disc(R * 0.28, a); disc(R * 0.25, g); c.fillStyle = b; khatam(c, 0, 0, R * 0.2);
    c.restore();
  }
  c.strokeStyle = a; c.fillStyle = a;
  const m1 = 34 * u, m2 = 46 * u, s = R + 18 * u;
  for (const [m, lw] of [[m1, 3.5], [m2, 1.5]]) {
    c.lineWidth = lw * u; c.beginPath();
    c.moveTo(s, m); c.lineTo(W - s, m); c.moveTo(s, H - m); c.lineTo(W - s, H - m); c.moveTo(m, s); c.lineTo(m, H - s); c.moveTo(W - m, s); c.lineTo(W - m, H - s); c.stroke();
  }
  const x = (tall ? 130 : 172) * u, y = (tall ? 340 : 150) * u, w = W - 2 * x;
  put(c, d, { x, y, w, h: H - 2 * y }, onBack(t), u, { tall });
}

// The page in bands: the line on top, the title, the day with its date and time in cells, the list, the last line.
function bands(c, t, pat, scene, W, H, u, d) {
  t = Object.assign({}, t, { accent: firm(t.accent, t.accentInk) });
  const tall = H > W, m = 90 * u, p = dayParts(d.on), list = (d.expect || []).some(x => has(parse(x))), eb = has(parse(d.eyebrow)), fo = has(parse(d.footer)), rtl = rtlDoc(d), at = x => (rtl ? W - x : x);      // (the cells begin on the side where reading begins)
  const top = (eb ? (tall ? 150 : 96) : 44) * u, foot = (fo ? (tall ? 150 : 96) : 44) * u, ch = (tall ? 330 : 216) * u;
  const free = H - top - foot - ch, y1 = top + (has(parse(d.title)) ? free * (list ? (tall ? 0.48 : 0.46) : 1) : 40 * u), y2 = y1 + ch, y3 = H - foot;
  setting(c, t, pat, scene, W, H, u, 0.45, [[110 * u, top + 30 * u, W - 220 * u, y1 - top - 60 * u], [170 * u, y2 + 20 * u, W - 340 * u, y3 - y2 - 40 * u]]);
  const acc = { title: t.accentInk, ink: t.accentInk, ink2: t.accentInk, accent: legible(t.accentInk, [t.accent], small(3)) };
  c.fillStyle = t.accent; c.fillRect(0, 0, W, top); c.fillRect(0, y3, W, foot);
  // the theme's tiles in the two bands, calm in the middle where words stand
  const long = (x, gap) => { const s = raw(parse(x)); c.font = px(600, 34 * u * (tall ? 1.2 : 1), HEAD); return Math.max(250 * u, Math.min(W / 2, c.measureText(s).width / 2 + s.length * gap / 2 + 30 * u)); };
  for (const [y, h, on] of [[0, top, eb && long(d.eyebrow, 11 * u)], [y3, foot, fo && long(d.footer, 0)]]) { c.save(); rectPath(c, 0, y, W, h); c.clip(); row(c, u, 0, y, W, h, 0.5, cutIn(t)); if (on) veil(c, t.accent, 0.96, W / 2 - on, y - 60 * u, 2 * on, h + 120 * u, 150 * u, W, H); c.restore(); }
  if (eb) put(c, { eyebrow: d.eyebrow }, { x: m, y: 0, w: W - 2 * m, h: top }, acc, u * (tall ? 1.3 : 1.1), {});
  if (fo) put(c, { footer: d.footer }, { x: m, y: y3 + 4 * u, w: W - 2 * m, h: foot - 8 * u }, acc, u * (tall ? 1.3 : 1.05), {});
  const line = legible(t.accent, [t.bg1, t.bg2], 2);
  c.fillStyle = line; c.fillRect(0, top + 10 * u, W, 3 * u); c.fillRect(0, y3 - 13 * u, W, 3 * u);
  const back = onBack(t), tw = W - 2 * m, pad = 40 * u;
  put(c, { title: d.title }, { x: m, y: top + pad, w: tw, h: y1 - top - 2 * pad }, back, u, { noRule: true, big: tall ? 170 : 124 });
  // the cells
  const on = onFill(t, t.brand); c.fillStyle = t.brand; c.fillRect(0, y1, W, ch);
  c.fillStyle = on.accent; c.fillRect(0, y1, W, 5 * u); c.fillRect(0, y2 - 5 * u, W, 5 * u);
  const when = [d.time, d.place].filter(x => has(parse(x))), cells = when.length ? 3 : 2, cw = when.length ? W * 0.3 : W / 2, x3 = cw * 2, w3 = W - x3 - 60 * u, cy = y1 + ch / 2;
  c.globalAlpha = 0.7; for (let i = 1; i < cells; i++) c.fillRect(at(cw * i) - 1.5 * u, y1 + 34 * u, 3 * u, ch - 68 * u); c.globalAlpha = 1;
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  let fs = (tall ? 62 : 56) * u; c.font = px(600, fs, HEAD); while (c.measureText(p.day).width > cw - 60 * u) { fs -= u; c.font = px(600, fs, HEAD); }
  c.fillStyle = on.accent; khatam(c, at(cw / 2), cy - fs * 0.85, 13 * u); c.fillStyle = on.ink; c.fillText(p.day, at(cw / 2), cy + fs * 0.55);
  const nb = ch * 0.56; c.font = px(700, nb, HEAD); c.fillText(p.num, at(cw * 1.5), y1 + ch * 0.6);
  let ms = ch * 0.15; c.font = px(600, ms, HEAD); while (c.measureText(up(p.month)).width + 4 * u * p.month.length > cw - 50 * u) { ms -= u; c.font = px(600, ms, HEAD); }
  c.fillStyle = on.accent; spaced(c, up(p.month), at(cw * 1.5), y1 + ch * 0.83, 4 * u);
  if (when.length) { const longest = Math.max(1, ...tokens(parse(when[1])).map(wd => lineW(c, px(500, 28 * u, BODY), [wd]) / u)), cu = u * Math.min(tall ? 1.3 : 1.1, w3 / u / longest), one = lineW(c, px(600, 50 * u, HEAD), tokens(parse(when[0]))) / (50 * u);      // (the time on one line if it can be)
    put(c, { title: when[0], footer: when[1] }, { x: rtl ? W - x3 - 30 * u - w3 : x3 + 30 * u, y: y1 + 20 * u, w: w3, h: ch - 40 * u }, on, cu, { noRule: true, big: Math.max(34, Math.min(tall ? 50 : 48, w3 / one / cu * 0.98)) }); }
  if (list) put(c, { head: d.head, expect: d.expect }, { x: m, y: y2 + 26 * u, w: tw, h: y3 - y2 - 62 * u }, back, u * (tall ? 1 : 1.12), { tall });
}

// All type: the title as large as the page allows, the date in a pill, the rest small.
function headline(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, m = 90 * u, w = W - 2 * m, col = onBack(t), title = parse(d.title), rtl = rtlDoc(d), list = (d.expect || []).filter(x => has(parse(x))).length;
  setting(c, t, pat, scene, W, H, u, 0.3, [[m, (tall ? 110 : 40) * u, w, H - (tall ? 270 : 110) * u]], { moonless: !tall });
  // a belt of the theme's tiles along the top edge
  const bh = (tall ? 64 : 34) * u; if (suit.pl) { c.fillStyle = t.accent; c.fillRect(0, 0, W, bh); row(c, u, 0, 0, W, bh, 0.7, cutIn(t)); }
  let y = (tall ? 170 : 80) * u;
  if (has(parse(d.eyebrow))) { const k = tall ? 1.25 : 1; y = put(c, { eyebrow: d.eyebrow }, { x: m, y, w, h: 200 * u }, col, u * k, { left: true, rtl, top: true }) + 22 * u * k; }
  c.fillStyle = col.accent; c.fillRect(rtl ? W - m - (tall ? 210 : 160) * u : m, y, (tall ? 210 : 160) * u, (tall ? 24 : 18) * u); y += (tall ? 74 : 50) * u;
  const low = H - (tall ? 160 : 70) * u, small = { time: d.time, place: d.place, head: d.head, expect: d.expect, footer: d.footer };
  const any = list || [d.time, d.place, d.footer].some(x => has(parse(x))), restH = !any ? 0 : (list ? (tall ? 560 : list > 3 ? 376 : 340) : (tall ? 240 : 130)) * u, ph = (tall ? 112 : 84) * u;
  const room = low - restH - ph - (tall ? 110 : 66) * u - y;
  // the largest size that stands in the room in four lines at most (letters with tall marks get a little more air)
  const lh = title.some(r => /[\u0590-\u1dff\u2c00-\ud7ff\ufb1d-\ufeff]/.test(r.t)) ? 1.24 : 1.04;
  let size = (tall ? 300 : 230) * u, lines = [];
  for (; size > 40 * u; size *= 0.97) { const f = px(600, size, HEAD); lines = evenRich(c, f, title, w); if (lines.length <= 4 && lines.length * lh * size <= room && lines.every(l => lineW(c, f, l) <= w)) break; }
  for (const l of lines) {
    const runs = []; l.forEach((wd, i) => { if (i) runs.push({ t: ' ', b: false, i: false, c: '' }); for (const g of wd) runs.push(Object.assign({}, g.r, { t: g.t })); });
    put(c, { title: markup(runs) }, { x: rtl ? m - 4 * u : m, y, w: w + 4 * u, h: size * 2 }, col, u, { left: true, rtl, top: true, noRule: true, big: size / u }); y += lh * size;
  }
  y += (tall ? 60 : 34) * u;
  // the date
  const line = dayParts(d.on).line; let fs = (tall ? 60 : 46) * u; c.font = px(600, fs, HEAD);
  while (c.measureText(line).width > w - 90 * u) { fs -= u; c.font = px(600, fs, HEAD); }
  const pw = c.measureText(line).width + 90 * u, px0 = rtl ? W - m - pw : m;
  rrect(c, px0, y, px0 + pw, y + ph, ph / 2 - 1); c.fillStyle = t.accent; c.fill(); const gap = (tall ? 60 : 46) * u; if (pw < w - gap * 3.7) { const e = rtl ? px0 - gap : px0 + pw + gap; c.fillStyle = col.accent; for (const [i, q] of [[0, 20], [1, 14], [2, 9]]) khatam(c, e + (rtl ? -1 : 1) * i * gap, y + ph / 2, q * u * (tall ? 1.3 : 1)); }
  c.fillStyle = t.accentInk; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(line, px0 + pw / 2, y + ph / 2 + 3 * u); c.textBaseline = 'alphabetic';
  if (!any) return;
  // In a square the small words grow into the room under the pill (as far as their usual size), the rule moving up with them.
  let k = tall ? 1 : 0.95, h = restH;
  if (!tall) for (let q = 1; q > 0.7; q -= 0.02) { const need = heightOf(small, w, H, u * q, { left: true, rtl }) + 24 * u; if (need <= low - y - ph - 36 * u) { k = q; h = need; break; } }
  c.fillStyle = col.accent; c.globalAlpha = 0.6; c.fillRect(m, low - h, w, 2 * u); c.globalAlpha = 1;
  put(c, small, { x: m, y: low - h + 24 * u, w, h: h - 24 * u }, col, u * k, { tall, left: true, rtl, top: true });
}

// A sheet of paper with a folded corner under a round pin, the date on a smaller note over its upper corner.
function note(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, l = 90 * u, r = W - 90 * u, tp = (tall ? 230 : 110) * u, b = H - (tall ? 200 : 70) * u, fold = (tall ? 130 : 96) * u, col = onPanel(t, t.panel), dark = t.tone === 'dark', rtl = rtlDoc(d);
  c.fillStyle = dark ? 'rgba(0, 0, 0, .18)' : rgba(t.brand, 0.14); c.fillRect(0, 0, W, H);
  setting(c, t, pat, scene, W, H, u, 1.5);
  mirror(c, W, rtl, () => {
    c.save(); lift(c, u, 48); c.fillStyle = t.panel; c.beginPath(); c.moveTo(l, tp); c.lineTo(r, tp); c.lineTo(r, b - fold); c.lineTo(r - fold, b); c.lineTo(l, b); c.closePath(); c.fill(); c.restore();
    c.save(); c.shadowColor = 'rgba(0, 0, 0, .28)'; c.shadowBlur = 16 * u; c.shadowOffsetX = (rtl ? 4 : -4) * u; c.shadowOffsetY = -4 * u;
    c.beginPath(); c.moveTo(r, b - fold); c.lineTo(r - fold, b - fold); c.lineTo(r - fold, b); c.closePath(); c.fillStyle = mix(t.panel, t.brand, 0.22); c.fill(); c.restore();
    c.beginPath(); c.moveTo(r, b - fold); c.lineTo(r - fold, b - fold); c.lineTo(r - fold, b); c.closePath(); laid(c, u, r - fold, b - fold, 0.6, 0.6, t.brand);      // (the back of the sheet has the theme's tiles)
    row(c, u, l, tp, r - l, 30 * u, 0.8, legible(t.accent, [t.panel], 2.4));
  });
  const pin = (x, y, k, fill) => {
    c.save(); lift(c, u, 14); c.fillStyle = fill; c.beginPath(); c.arc(x, y, k, 0, Math.PI * 2); c.fill(); c.restore();
    c.strokeStyle = 'rgba(0, 0, 0, .22)'; c.lineWidth = 2 * u; c.beginPath(); c.arc(x, y, k * 0.62, 0, Math.PI * 2); c.stroke();
    c.fillStyle = 'rgba(255, 255, 255, .6)'; c.beginPath(); c.arc(x - k * 0.28, y - k * 0.3, k * 0.2, 0, Math.PI * 2); c.fill();
  };
  // the date's own note
  const p = dayParts(d.on), nw = (tall ? 330 : 250) * u, nh = (tall ? 400 : 300) * u, nx = r + 40 * u - nw, ny = tp - (tall ? 90 : 56) * u, n = stackFor(c, p, (tall ? 200 : 150) * u, nw - 40 * u), on = onFill(t, t.brand), dx = rtl ? W - nx - nw : nx;
  c.save(); lift(c, u, 30); c.fillStyle = t.brand; c.fillRect(dx, ny, nw, nh); c.restore();
  c.save(); rectPath(c, dx, ny, nw, nh); c.clip(); rectPath(c, dx, ny, nw, nh); laid(c, u, dx + nw / 2, ny + nh / 2, 0.5, tall ? 0.95 : 0.75, on.accent); veil(c, t.brand, 0.97, dx + nw * 0.12, ny + nh * 0.16, nw * 0.76, nh * 0.72, 36 * u, W, H); c.restore();
  dateStack(c, p, dx + nw / 2, ny + (nh - n * 1.42) / 2 + 16 * u, n, on.ink, on.accent);
  pin(dx + nw / 2, ny + 24 * u, (tall ? 20 : 16) * u, on.accent);
  pin(rtl ? W - (l + nx) / 2 : (l + nx) / 2, tp + 30 * u, (tall ? 34 : 26) * u, t.accent);
  const x = l + 70 * u, y = tp + (tall ? 130 : 90) * u, w1 = nx - x - 36 * u, x1 = rtl ? W - x - w1 : x, w = r - l - 140 * u, end = b - (tall ? 100 : 40) * u;
  const more = Object.assign(rest(d), { on: '' }), any = [d.time, d.place, d.footer].concat(d.expect || []).some(z => has(parse(z)));
  if (tall || !any || !has(parse(d.title)) || sizeFor(c, d, w1, 86, u, 1) < 64) {      // the line on top, the time and the place beside the date, then the title over the whole width
    put(c, { eyebrow: d.eyebrow, time: d.time, place: d.place }, { x: x1, y, w: w1, h: ny + nh - y }, col, u, { tall, left: true, rtl, top: true });
    const y2 = ny + nh + (tall ? 70 : 34) * u;
    put(c, { title: d.title, head: d.head, expect: d.expect, footer: d.footer }, { x, y: y2, w, h: end - y2 }, col, u, { tall, left: true, rtl, big: any || tall ? 104 : 140, noRule: !any });
    return;
  }
  // the title beside the date, and the rest below them both (as far down as the title's own lines need)
  const end1 = put(c, { eyebrow: d.eyebrow, title: d.title }, { x: x1, y, w: w1, h: 340 * u }, col, u, { left: true, rtl, top: true, noRule: true, big: 86 });
  const y2 = Math.max(ny + nh + 40 * u, end1 + 36 * u);
  c.fillStyle = col.accent; c.fillRect(x, y2, w, 3 * u);
  put(c, more, { x, y: y2 + 30 * u, w, h: end - y2 - 30 * u }, col, u * 1.08, { left: true, rtl });
}

// A cloth banner with a swallow tail hanging from a rod, the date on it; the words beside it (square) or under it (tall).
function banner(c, t, pat, scene, W, H, u, d) {
  const tall = H > W, rtl = rtlDoc(d), bw = (tall ? 540 : 340) * u, x = tall ? (W - bw) / 2 : rtl ? W - 90 * u - bw : 90 * u, cx = x + bw / 2, ry = (tall ? 130 : 96) * u, b = (tall ? 850 : 970) * u, tail = (tall ? 105 : 100) * u, fill = t.brand, on = onFill(t, fill), rod = legible(t.accent, [t.bg1, t.bg2], 2);
  const wx = tall ? 110 * u : rtl ? 64 * u : 90 * u + bw + 90 * u, wy = tall ? b + 64 * u : 80 * u;
  setting(c, t, pat, scene, W, H, u, 0.7, [[wx, wy, (tall ? W - 220 * u : W - 154 * u - bw - 90 * u), H - (tall ? 140 : 80) * u - wy]], { moonless: true });
  c.strokeStyle = rod; c.lineWidth = 4 * u; c.beginPath(); c.moveTo(x + 40 * u, ry); c.lineTo(cx, -30 * u); c.lineTo(x + bw - 40 * u, ry); c.stroke();
  // its foot after the theme's motif: two tails, a pointed leaf, three tongues, or steps
  const what = suit.kind[0], edge = k => {
    const L = x + k, R = x + bw - k, y = b - tail; c.moveTo(L, ry + k); c.lineTo(R, ry + k);
    if (what === 'star') { c.lineTo(R, b - k * 1.9); c.lineTo(cx, b - tail - k * 0.9); c.lineTo(L, b - k * 1.9); }
    else if (what === 'bud' || what === 'leaf') { c.lineTo(R, y - k * 0.4); c.quadraticCurveTo(cx + bw * 0.12, y + tail * 0.2 - k * 0.6, cx, b - k * 1.2); c.quadraticCurveTo(cx - bw * 0.12, y + tail * 0.2 - k * 0.6, L, y - k * 0.4); }
    else if (what === 'gem') { const e = tail / 3; c.lineTo(R, y); for (let i = 1; i < 4; i++) { const z = R - (bw / 2 - k) * i / 4; c.lineTo(z, y + e * (i - 1) - (i > 1 ? k * 0.8 : k * 0)); c.lineTo(z, y + e * i - k * 0.8); } for (let i = 3; i > 0; i--) { const z = L + (bw / 2 - k) * i / 4; c.lineTo(z, y + e * i - k * 0.8); c.lineTo(z, y + e * (i - 1) - (i > 1 ? k * 0.8 : 0)); } c.lineTo(L, y); }
    else { const q = (R - L) / 3; c.lineTo(R, y); for (let i = 0; i < 3; i++) c.bezierCurveTo(R - q * i, y + tail * 0.75 - k * 0.6, R - q * (i + 1), y + tail * 0.75 - k * 0.6, R - q * (i + 1), y); }
    c.closePath();
  }, cloth = k => { c.beginPath(); edge(k); };
  c.save(); lift(c, u, 40); cloth(0); c.fillStyle = fill; c.fill(); c.restore();
  c.save(); cloth(0); c.clip();
  rectPath(c, x, ry, bw, b - ry); laid(c, u, cx, ry, 0.1, 1.2, on.accent);
  const g = c.createLinearGradient(x, 0, x + bw, 0); for (const [q, z] of [[0, 0.16], [0.18, 0], [0.4, 0.09], [0.62, 0], [0.84, 0.1], [1, 0.2]]) g.addColorStop(q, `rgba(0, 0, 0, ${z})`);
  c.fillStyle = g; c.fillRect(x, ry, bw, b - ry); const s = c.createLinearGradient(0, ry, 0, ry + 60 * u); s.addColorStop(0, 'rgba(0, 0, 0, .3)'); s.addColorStop(1, 'rgba(0, 0, 0, 0)'); c.fillStyle = s; c.fillRect(x, ry, bw, 60 * u); c.restore();
  const hem = (suit.pl ? 40 : 22) * u; belt(c, u, W, H, () => cloth(0), () => edge(hem), 0.85, rowSize(tall ? 56 : 50), on.accent);      // (a woven hem of the theme's tiles)
  c.strokeStyle = on.accent; c.lineWidth = 3 * u; cloth(hem); c.stroke();
  c.save(); lift(c, u, 14); rrect(c, x - 30 * u, ry - 13 * u, x + bw + 30 * u, ry + 13 * u, 12 * u); c.fillStyle = rod; c.fill();
  for (const e of [x - 34 * u, x + bw + 34 * u]) { c.beginPath(); c.arc(e, ry, 22 * u, 0, Math.PI * 2); c.fill(); } c.restore();
  const p = dayParts(d.on), n = stackFor(c, p, (tall ? 300 : 230) * u, bw - (suit.pl ? 128 : 84) * u), top = ry + (tall ? 122 : 215) * u;
  c.fillStyle = on.accent; khatam(c, cx, ry + (tall ? 82 : 130) * u, (tall ? 22 : 26) * u);
  const end = dateStack(c, p, cx, top, n, on.ink, on.accent);
  if (!tall) { c.fillStyle = on.accent; khatam(c, cx, end + 85 * u, 26 * u); }
  if (tall) { const y0 = b + 64 * u, w = W - 220 * u; put(c, d, { x: 110 * u, y: y0, w, h: H - 140 * u - y0 }, onBack(t), u, { tall, noDate: true }); }
  else { const x0 = 90 * u + bw + 90 * u, w = W - 64 * u - x0; put(c, d, { x: rtl ? 64 * u : x0, y: 80 * u, w, h: H - 160 * u }, onBack(t), u, { left: true, rtl, noDate: true }); }
}

const DRAW = { arch, picture: pictureTop, card, bold, medallion, border, moorish, lantern, domes, crescent, ribbon, invitation, calendar, split, side, simple,
  arches, scroll, book, window: windowView, dome: greatDome, postcard, programme,
  bunting, diagonal, rosettes, bands, headline, note, banner };
const TILED = ['border', 'moorish', 'side', 'arches', 'window'], WHITE = ['diagonal', 'bands', 'note', 'banner'], BYSELF = ['picture', 'moorish', 'arches', 'window', 'dome'];      // the first need tiles even when the theme has no pattern; WHITE: white words on the strong colour (onFill)

// Paints the flyer into canvas (its size is set here; scale 0.3 for a small copy). Returns the canvas. o.lang: the language its words are given in
// (none: English); o.typed: which of them (plain) are still English there. o.pic: { src, veil, tone }, the picture of a theme that has one of the teacher's
// own (tone: only for a picture that is the whole theme, 'pic:KEY').
export async function drawFlyer(canvas, o) {
  const w0 = o.words, lang = DATES[o.lang] ? o.lang : 'en';
  await Promise.all([fontsReady([w0.eyebrow, w0.title, w0.head].concat(lang === 'en' ? [] : dayParts(w0.on, lang).line).join(' '), [w0.time, w0.place, w0.footer].concat(w0.expect || []).join(' '), lang), drawingsOf(o.theme), patternOf(ownOf(o.theme)), o.pic && o.pic.tone ? drawingsOf(picBase(o.pic.tone)) : null]);
  const S = SHAPES[o.shape] || SHAPES.square, k = o.scale || 1, W = Math.round(S.w * k), H = Math.round(S.h * k), u = W / 1080, layout = LAYOUTS[o.layout] ? o.layout : 'arch';
  let t = themeOf(o.pic && o.pic.tone ? picBase(o.pic.tone) : o.theme);
  const own = t.data && t.data.pic, photo = o.pic && o.pic.src ? o.pic : own && t.data.thumb ? { src: t.data.thumb, veil: Math.max(t.data.dim, t.data.floor) } : null;      // (the small copy stands in until the large one is there)
  if (photo) t = Object.assign({}, t, { scene: 'photo', seen: 0.75 * Math.max(0.05, Math.min(OPEN, 1 - photo.veil)) }, photo.tone ? { patternOp: 0 } : null);
  if (placeOf(t)) t = Object.assign({}, t, { ink2: mix(t.ink2, t.ink, 0.65) });      // (the small words stand on more than one plain colour)
  const [pat, scene, stage] = await Promise.all([patternPic(t, TILED.indexOf(layout) >= 0, ownOf(o.theme)).catch(() => null), photo ? photoPic(photo.src).catch(() => null) : staged(t, o.theme) && THROUGH.indexOf(layout) < 0 ? null : scenePic(t).catch(() => null), photo ? null : stagePic(t, o.theme, layout, S.w, S.h, k, lang === 'en' ? typedRight(w0) : !!FROM_RIGHT[lang])]);
  if (stage) {      // (its big words and its bands of colour are firm enough for what is written in them and on them)
    const deep = mix(t.brand, t.tone === 'dark' ? t.panelInk : t.ink, known(FIRM, eventOf(t, o.theme)) || 0);
    t = Object.assign({}, t, stage, { brand: deep, brandInk: contrast('#ffffff', deep) >= 4 ? '#ffffff' : t.brandInk, accent: firm(t.accent, t.accentInk, 5.6), ink2: mix(t.ink2, t.ink, 0.35), panelInk2: legible(t.panelInk2, [t.panel], 6.2) });
  }
  if (BYSELF.indexOf(layout) < 0 || stage) t = Object.assign({}, t, { ink2: legible(t.ink2, lit(t), 5.2), panelInk2: legible(t.panelInk2, [t.panel], 5.2), brand: firm(t.brand, WHITE.indexOf(layout) >= 0 && contrast('#ffffff', t.brand) >= 3 ? '#ffffff' : t.brandInk || '#ffffff') });      // (see small)
  // (the pieces of a dressed format wear the theme's own pattern, or the one that goes with its scene)
  const by = BYSELF.indexOf(layout) >= 0 ? null : suitOf(t, o.theme);
  if (by) {
    by.pl = !by.name ? null : by.mine && pat ? pat : await patternPic(t, false, by.name).catch(() => null);
    by.band = by.pl && known(BAND, by.name) ? await patternPic(t, false, BAND[by.name]).catch(() => by.pl) : by.pl;
  }
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.direction = 'ltr';      // (else it is the page's own way, and on a page in Arabic an English "welcome!" came out as "!welcome")
  careful = Object.keys(LAYOUTS).indexOf(layout) > 15 || lang !== 'en';      // (translated words are often longer: every format makes room for them)
  tongue = lang; typed = new Set(lang === 'en' ? [] : o.typed || []); HEAD = headOf(lang); if (by) by.t = t; suit = by;
  plainer = known(PLAINER, o.theme) && PLAINER[o.theme].indexOf(layout + ' ' + (o.shape === 'tall' ? 'tall' : 'square')) >= 0 ? { t, W, H, u, under: layout === 'dome' ? 0 : layout === 'picture' ? 1 : 2 } : null;
  if (t.stage) {
    const none = document.createElement('canvas').getContext('2d'), written = noteWords(none); none.canvas.width = none.canvas.height = 1; none.direction = 'ltr'; dry = true;
    try { DRAW[layout](none, t, pat, scene, W, H, u, o.words); } finally { dry = false; t.lines = written(); }
    calm(c, t, W, H); edges(c, t, W, H);      // (Three arches and Window lay no scene over the page)
  } else backdrop(c, t, W, H);
  try { DRAW[layout](c, t, pat, scene, W, H, u, o.words); if (t.stage) inFront(c, t.small, t.lines, W, H, u); } finally { suit = plainer = null; }
  return canvas;
}
