// "Your own picture": a lesson theme made from a picture the leader chooses (lesson builder, Theme list).
//
// Where it lives:
//   pictures/KEY = { big, small, tone, dim, at }   teachers only; big and small are JPEG text (data URLs),
//                                                  shrunk in the browser as slide pictures are (images.js).
//   a lesson wears it as its theme "pic:KEY" (themes.js isPic).
//   while a halaqah is live: sessions/CODE/pic = { big, small } and sessions/CODE/meta/look = { tone, dim }
//   (host.js createSession), so the big screen and the phones never read the leader's own records.
//
// Words stay readable because a veil lies over the picture: dark or light, from the picture's average
// brightness, and wearing the colours of a built-in theme that suits it (themes.js picBase). The veil is
// never thinner than the "floor" worked out below: the thinnest veil at which every colour used for words
// on the background still reads at 4.5:1 on nine tenths of this picture and at 3:1 on its brightest and darkest
// spots. The floor is advice on the big screen (the teacher may go below it; words there get a thin dark or light edge,
// css/mytheme.css) and a rule on the phones and in the lesson builder, where words are small. The phones show the small
// copy under a stronger veil. The veil is even over the whole picture, so no patch of light shows behind the words;
// a made theme can ask for something else behind its words (`back`, themes.js cleanData).
//
// A theme the leader made ("my:KEY", view-themes.js) can have a picture too: its record names it (pic, dim), the
// veil and the words wear that theme's own colours, and a live halaqah carries the copies in the same place.
// The small picture of "your own pattern" is made here as well (patternFrom).
import { html, raw, invalidate, rid } from './ui.js';
import { db } from './db.js';
import { applyTheme, evenDim, isPic, isMine, picBase, themeOf, themeData, themeStyle, shotStyle, onDrawings, contrast, mix } from './themes.js';
import { openPicture, jpegOf } from './images.js';
import { stage } from './stage.js';
import { newBlock, publicBlock } from './blocks.js';
import { icon, chip, shape, closeX } from './icons.js';
import { lessonsOf } from './lessons.js';
import { tl } from './i18n-lead.js';

const BIG = { w: 1600, h: 900, q: 0.72, limit: 225000 };   // about 220 KB at most, for the big screen
const SMALL = { w: 540, h: 1200, q: 0.6, limit: 40000 };   // about 40 KB at most, for the phones
const MAX_DIM = 0.95;
const PHONE = d => Math.min(0.96, d + 0.12);               // the phones' veil is stronger
const SAFE = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const TEXT = ['--ink', '--ink2', '--accent-text', '--good-fg', '--bad-fg', '--warn-fg']; // words straight on the background

const toneOf = t => (t === 'light' ? 'light' : 'dark');
const clampDim = d => (Number.isFinite(d) ? Math.max(0, Math.min(MAX_DIM, d)) : 0.75);
// The veil of a stored picture or a live halaqah: { dim, floor }. Without a floor it was made before the veil became even.
const lookOf = l => (l.floor != null && Number.isFinite(+l.floor) ? { dim: clampDim(+l.dim), floor: clampDim(+l.floor) } : { dim: evenDim(clampDim(+l.dim)), floor: clampDim(+l.dim) });
export const picLook = rec => ({ tone: toneOf(rec.tone), ...lookOf(rec) });
// A good veil to begin with: what the words need, and never nothing at all.
export const startDim = floor => Math.max(0.35, Math.min(0.85, floor));
const veilHex = tone => { const t = themeOf(picBase(tone)); return tone === 'light' ? t.bg1 : t.bg2; };
const rgbOf = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const veil = (tone, dim, hex = veilHex(tone)) => `rgba(${rgbOf(hex).join(', ')}, ${clampDim(dim).toFixed(2)})`;
export const phoneDim = dim => PHONE(clampDim(dim));
export const edge = dim => clampDim(dim) * 0.5; // the veil towards the edges of the big screen, when it is to fade ('soft')
// Both ends of a veil for a made theme (d = its colours) or a plain picture (d left out).
export const veils = (tone, dim, d) => (!d ? [veil(tone, dim), veil(tone, dim)] : d.back === 'soft' ? [veil(tone, dim, veilOf(d)), veil(tone, edge(dim), veilOf(d))] : [veil(tone, dim, d.bg1), veil(tone, dim, d.bg2)]);
// A made theme's veil: the middle of its two background colours.
export const veilOf = d => mix(d.bg1, d.bg2, 0.5);

// ---------- wearing it ----------

let worn = '';
// Puts the picture behind the whole page (base.css body::before, see css/mytheme.css), with the theme that suits its veil.
// page: the page itself is for working on (the lesson builder), so there the veil never goes below the floor; its previews show the real one.
export function wearPicture(id, src, tone, dim, page = dim) {
  if (isMine(id)) applyTheme(id); else applyTheme(id, { tone: toneOf(tone) });
  const el = document.documentElement;
  if (typeof src !== 'string' || !SAFE.test(src)) { el.removeAttribute('data-pic'); el.removeAttribute('data-pic-pattern'); return; }
  if (worn !== src) { el.style.setProperty('--pic', `url("${src}")`); worn = src; }
  const d = isMine(id) ? themeOf(id) : undefined;
  for (const [k, v] of [['--pic-veil', page], ['--pic-see', dim]]) { const [a, b] = veils(tone, v, d); el.style.setProperty(k, a); el.style.setProperty(k + '2', b); }
  el.dataset.pic = toneOf(tone);
  el.toggleAttribute('data-pic-pattern', isMine(id) && (themeData(id) || {}).pattern !== 'plain');      // a made theme may have a pattern over its picture
}

// The big screen (size 'big') and the team phones (size 'small'), from the live halaqah's own copy.
let want = '', got = {};
export function wearSession(code, meta, size) {
  if (!meta || !meta.look || typeof meta.look !== 'object' || !(isPic(meta.theme) || (isMine(meta.theme) && meta.look.pic))) { want = ''; return; }
  const tone = toneOf(meta.look.tone), v = lookOf(meta.look), dim = size === 'small' ? PHONE(Math.max(v.dim, v.floor)) : v.dim;
  const key = `${code}/${size}/${meta.theme}`;
  if (want === key) { if (got[key]) wearPicture(meta.theme, got[key], tone, dim); return; }
  want = key;
  db.get(`sessions/${code}/pic/${size}`).then(src => {
    if (typeof src !== 'string') return;
    got = { [key]: src };
    if (want === key && location.hash.toUpperCase().includes(code.toUpperCase())) wearPicture(meta.theme, src, tone, dim);
  }, () => {});
}

// The picture a theme shows: its key under pictures/, or ''.
export const picKey = theme => (isPic(theme) ? theme.slice(4) : (isMine(theme) && (themeData(theme) || {}).pic) || '');

// The lesson builder: wears a lesson's picture, if its theme has one. Returns the stored record (or null).
// still() says whether the lesson still wears that theme once the picture has come.
export async function wearLesson(theme, still = () => true) {
  const key = picKey(theme);
  if (!key) return null;
  let rec = null;
  try { rec = await db.get('pictures/' + key); } catch { rec = null; }
  if (rec && rec.big && still()) { const v = lookOf(isPic(theme) ? rec : themeData(theme)); wearPicture(theme, rec.big, isPic(theme) ? rec.tone : themeOf(theme).tone, v.dim, Math.max(v.dim, v.floor)); }
  return rec;
}

// ---------- looking at a picture ----------

const hexOf = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
const lin = v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };

function varsOf(id) {
  const o = {};
  for (const part of themeStyle(id).split(';')) { const i = part.indexOf(':'); if (i > 0) o[part.slice(0, i)] = part.slice(i + 1); }
  return o;
}

// The colours of a picture: an even spread of them, its brightest and darkest, its average brightness.
export function sample(img) {
  const w = 160, h = Math.max(1, Math.min(360, Math.round(160 * img.naturalHeight / img.naturalWidth)));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h).data, px = [];
  let sum = 0;
  for (let i = 0; i < data.length; i += 4) {
    const L = 0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]);
    sum += L; px.push([L, hexOf(data[i], data[i + 1], data[i + 2])]);
  }
  px.sort((a, b) => a[0] - b[0]);
  const hex = list => list.map(p => p[1]);
  return { avg: sum / px.length, dark: hex(px.slice(0, 160)), light: hex(px.slice(-160)), spread: hex(px.filter((_, i) => i % Math.max(1, Math.floor(px.length / 240)) === 0)) };
}

onDrawings(shown => { if (shown) invalidate(); });      // (the pattern and scene of a theme on this page have just come: themes.js)
const LOW = 0.2;
// A true miniature of a lesson's title slide: the real big-screen drawing, wearing the lesson's theme, picture and pattern.
// Used for the lessons on the Teacher dashboard and the cards of My themes (css/mytheme.css .shot).
const smalls = new Map();
function smallOf(key) {      // the stored picture, as the big screen shows it, and its veil: fetched once
  if (!smalls.has(key)) {
    smalls.set(key, null);
    const at = k => db.get(`pictures/${key}/${k}`);
    Promise.all([at('big'), at('tone'), at('dim'), at('floor')]).then(([small, tone, dim, floor]) => { if (SAFE.test(small || '')) { smalls.set(key, { small, tone, dim, floor }); invalidate(); } }, () => {});
  }
  return smalls.get(key);
}
// A theme with an own pattern over a picture, saved earlier, still has the plain colour behind its pattern, which
// hides the picture. Opening it in the maker takes that colour away; this does the same to the saved theme, once, so that the
// dashboard and the big screen show what the maker shows. cut: the length of the pattern that has been looked at.
const mending = new Set();
export async function mendThemes(all) {
  for (const [k, d] of Object.entries(all || {})) {
    if (!d || !d.pic || d.pattern !== 'own' || typeof d.tile !== 'string' || d.solid || d.cut === d.tile.length || mending.has(k)) continue;
    mending.add(k);
    try { const c = await seeThrough(d.tile); await db.update('themes/' + k, c ? { ...c, cut: c.tile.length } : { cut: d.tile.length }); } catch (err) { console.warn(err); }
    mending.delete(k);
  }
}

export function themeShot(theme, title, sub = '') {
  const made = isMine(theme) ? themeData(theme) : null, key = picKey(theme);
  let src = made && made.thumb, style = shotStyle(theme), v = made, look = made;
  if (key) { const rec = smallOf(key); if (rec) { src = rec.small; if (!made) v = picLook(rec); } }      // until it is here: the theme's tiny copy
  if (key && src && !made) style = shotStyle(picBase(v.tone));
  if (key && src) { const [a, b] = veils(v.tone, v.dim, look || undefined); style += `;--pv:${a};--pve:${b};--pic-draft:url("${src}")`; }
  const words = made ? made.back : isPic(theme) ? 'clear' : '', b = { ...newBlock('title'), id: 'shot', title: title || tl('Untitled lesson'), subtitle: sub };
  return html`<span class="shot tm-prev ${key && src ? 'mypic-prev' : ''} ${key && src && made && made.pattern !== 'plain' ? 'pat' : ''}" ${words ? raw(`data-words="${words}"`) : ''} aria-hidden="true" style="${style}"><span class="preview">${stage({ title: title || tl('Untitled lesson'), code: 'DEMO', joinHost: tl('your site'), teams: {}, pub: { idx: 0, total: 0, block: publicBlock(b), step: 'show' } })}</span></span>`;
}

// The thinnest veil of colour V at which the words of theme `id` can still be read on this picture.
// ends: the parts of the picture that fight the words hardest.
export function floorOf(smp, id, V, ends = [...smp.dark, ...smp.light]) {
  const worst = [...new Set(ends)].map(rgbOf), most = smp.spread.map(rgbOf), V3 = rgbOf(V);
  const v = varsOf(id), light = c => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]), cols = TEXT.map(k => v[k]).filter(Boolean).map(c => light(rgbOf(c)));
  const contrast = (x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  const ok = a => {
    const at = P => light(P.map((p, i) => p + (V3[i] - p) * a));
    // the few brightest and darkest spots: as for large words (they also get a soft halo, css/mytheme.css); nearly everything else: as for small words
    if (!worst.every(P => { const c = at(P); return cols.every(T => contrast(T, c) >= 3); })) return false;
    return most.filter(P => { const c = at(P); return cols.some(T => contrast(T, c) < 4.5); }).length <= most.length * 0.1;
  };
  let floor;
  if (ok(LOW)) floor = LOW;
  else if (!ok(MAX_DIM)) floor = MAX_DIM;
  else { let lo = LOW, hi = MAX_DIM; for (let k = 0; k < 12; k++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; } floor = hi; }
  return Math.min(MAX_DIM, Math.max(LOW, Math.ceil(floor * 100) / 100));
}

// Dark or light veil, and the thinnest veil that keeps words readable on this picture.
export function analyse(img) {
  const smp = sample(img), tone = smp.avg > 0.2 ? 'light' : 'dark';
  return { tone, floor: floorOf(smp, picBase(tone), veilHex(tone), tone === 'dark' ? smp.light : smp.dark), avg: smp.avg };
}

// ---------- for "My themes" (view-themes.js) ----------

// A picture file, ready for a theme: { big, small, thumb, smp }.
export async function pictureFrom(file) {
  const img = await openPicture(file);
  const big = jpegOf(img, BIG.w, BIG.h, BIG.q, BIG.limit), small = jpegOf(img, SMALL.w, SMALL.h, SMALL.q, SMALL.limit);
  if (big.data.length > 300000 || small.data.length > 60000) throw new Error(tl('That picture could not be made small enough. Try another one.'));
  return { big: big.data, small: small.data, thumb: jpegOf(img, 360, 200, 0.6, 11000).data, smp: sample(img) };
}
// The same from a stored picture, so that its theme can be changed.
export async function pictureAt(key) {
  const rec = await db.get('pictures/' + key);
  if (!rec || !SAFE.test(rec.big || '') || !SAFE.test(rec.small || '')) return null;
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = rec.big; });
  return { big: rec.big, small: rec.small, thumb: jpegOf(img, 360, 200, 0.6, 11000).data, smp: sample(img) };
}
// Keeps a theme's picture and returns its key.
export async function storePicture(p, tone, dim, floor) {
  const key = 'p' + rid();
  await db.set('pictures/' + key, recordOf(p, tone, dim, floor, db.now()));
  return key;
}
const recordOf = (p, tone, dim, floor, at) => ({ big: p.big, small: p.small, tone: toneOf(tone), dim: +clampDim(dim).toFixed(2), ...(floor != null && Number.isFinite(+floor) ? { floor: +clampDim(+floor).toFixed(2) } : {}), at });

// Theme colours that go with a picture: its own average colour for the background, its liveliest one for the gold.
export function coloursFrom(smp) {
  const pts = smp.spread.map(rgbOf), n = pts.length, avg = hexOf(...[0, 1, 2].map(i => Math.round(pts.reduce((s, p) => s + p[i], 0) / n)));
  const live = p => { const hi = Math.max(...p), lo = Math.min(...p); return hi < 40 ? 0 : ((hi - lo) / hi) * Math.min(1, hi / 170); };
  const best = pts.reduce((a, b) => (live(b) > live(a) ? b : a), pts[0]), dark = smp.avg <= 0.2;
  const vivid = live(best) > 0.18 ? hexOf(...best) : '#c9972f';
  return { tone: dark ? 'dark' : 'light', bg1: mix(avg, dark ? '#000000' : '#ffffff', dark ? 0.6 : 0.84), bg2: mix(avg, dark ? '#000000' : '#ffffff', dark ? 0.8 : 0.7),
    ink: mix(avg, dark ? '#ffffff' : '#000000', dark ? 0.92 : 0.8), accent: dark ? mix(vivid, '#ffffff', 0.2) : mix(vivid, '#000000', 0.12), brand: mix(mix(avg, vivid, 0.35), '#000000', 0.4),
    panel: mix(avg, '#ffffff', 0.95), panelInk: mix(avg, '#000000', 0.82) };
}

// A small picture to repeat as a pattern: { tile, tileW, tileH }. See-through parts stay see-through.
// mirror: the picture, its mirror image beside it and both upside down below, so that all edges meet.
function tileOf(img, mirror) {
  let last = null;
  for (const side of [360, 280, 220, 160, 110]) {
    const k = Math.min(1, side / (mirror ? 2 : 1) / Math.max(img.naturalWidth, img.naturalHeight)), w = Math.max(8, Math.round(img.naturalWidth * k)), h = Math.max(8, Math.round(img.naturalHeight * k));
    const c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = mirror ? w * 2 : w; c.height = mirror ? h * 2 : h;
    for (const [x, y] of mirror ? [[0, 0], [1, 0], [0, 1], [1, 1]] : [[0, 0]]) { g.save(); g.translate(x * 2 * w, y * 2 * h); g.scale(x ? -1 : 1, y ? -1 : 1); g.drawImage(img, 0, 0, w, h); g.restore(); }
    for (const data of [c.toDataURL('image/png'), c.toDataURL('image/webp', 0.86)]) if (/^data:image\/(png|webp)/.test(data) && data.length <= 110000) return { tile: data, tileW: c.width, tileH: c.height };
    last = c;
  }
  return { tile: last.toDataURL('image/jpeg', 0.8), tileW: last.width, tileH: last.height };
}
export const patternFrom = async file => tileOf(await openPicture(file), false);
export async function mirrorTile(tile) {
  return tileOf(await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = tile; }), true);
}

// A pattern picture usually has a plain colour behind its design. Laid over a background picture, that colour would cover
// and dim it like a sheet of paper. This keeps the design and takes the plain colour away: { tile, tileW, tileH }, or null
// when the picture is see-through already or has no plain colour behind it (a photo).
export async function seeThrough(tile) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = tile; });
  for (let side = Math.max(img.naturalWidth, img.naturalHeight); side > 60; side = Math.round(side * 0.75)) {
    const k = side / Math.max(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
    c.width = Math.max(8, Math.round(img.naturalWidth * k)); c.height = Math.max(8, Math.round(img.naturalHeight * k));
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, c.width, c.height);
    const im = g.getImageData(0, 0, c.width, c.height), p = im.data, n = p.length / 4, bins = new Map();
    let clear = 0;
    for (let i = 0; i < p.length; i += 4) {
      if (p[i + 3] < 200) { clear++; continue; }
      const b = (p[i] >> 4) << 8 | (p[i + 1] >> 4) << 4 | p[i + 2] >> 4, x = bins.get(b) || [0, 0, 0, 0];
      x[0]++; x[1] += p[i]; x[2] += p[i + 1]; x[3] += p[i + 2]; bins.set(b, x);
    }
    if (clear > n * 0.05) return null;
    const top = [...bins.values()].reduce((a, b) => (b[0] > a[0] ? b : a)), B = [1, 2, 3].map(i => top[i] / top[0]);
    let same = 0;
    for (let i = 0; i < p.length; i += 4) {
      const far = Math.hypot(p[i] - B[0], p[i + 1] - B[1], p[i + 2] - B[2]), t = Math.max(0, Math.min(1, (far - 22) / 78)), a = t * t * (3 - 2 * t);
      if (far < 40) same++;
      for (let j = 0; j < 3; j++) p[i + j] = a > 0.02 ? Math.max(0, Math.min(255, B[j] + (p[i + j] - B[j]) / a)) : B[j];
      p[i + 3] = Math.round(a * p[i + 3]);
    }
    if (same < n * 0.2) return null;
    g.putImageData(im, 0, 0);
    for (const data of [c.toDataURL('image/png'), c.toDataURL('image/webp', 0.86)]) if (/^data:image\/(png|webp)/.test(data) && data.length <= 110000) return { tile: data, tileW: c.width, tileH: c.height };
  }
  return null;
}

async function fromFile(file) {
  const img = await openPicture(file);
  const big = jpegOf(img, BIG.w, BIG.h, BIG.q, BIG.limit), small = jpegOf(img, SMALL.w, SMALL.h, SMALL.q, SMALL.limit);
  if (big.data.length > 300000 || small.data.length > 60000) throw new Error(tl('That picture could not be made small enough. Try another one.'));
  const a = analyse(img);
  return { big: big.data, small: small.data, tone: a.tone, floor: a.floor, dim: startDim(a.floor) };
}

// A stored picture, looked at again so the slider knows how far it may go.
async function fromRecord(rec) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = rec.big; });
  const a = analyse(img);
  return { big: rec.big, small: rec.small, tone: a.tone, floor: a.floor, dim: lookOf(rec).dim };
}

// ---------- saving ----------

// Removes a stored picture unless another of your lessons or a made theme still uses it (a copy shares its picture). it
// sees only your own lessons: another teacher's lesson that wears the same key then shows its plain base theme (themes.js themeOf).
export async function dropIfUnused(theme, lessonId, themeKey, keep) {
  if (!isPic(theme)) return null;
  const [lessons, themes] = await Promise.all([db.get(lessonsOf()), db.get('themes')]);      // your own lessons; the themes are shared
  if (Object.entries(lessons || {}).some(([id, l]) => id !== lessonId && l && l.theme === theme)) return null;
  if (Object.entries(themes || {}).some(([k, t]) => k !== themeKey && t && t.pic === theme.slice(4))) return null;
  const rec = keep ? await db.get('pictures/' + theme.slice(4)) : null;
  await db.remove('pictures/' + theme.slice(4));
  return rec;
}

// ---------- in lesson files and backups ----------
// A lesson file and "Back up all lessons" carry every picture their lessons wear, as
// pictures: { KEY: { big, small, tone, dim, at } } next to lessons, images and themes (view-print.js,
// view-lead.js). Opening or restoring puts each picture back under its own key if that key is free
// (or already holds the same picture), under a new key otherwise, and the lesson wears it there.
// Files saved before this have no `pictures`: their lessons keep a picture only if it is still here.
const picOk = r => !!r && typeof r === 'object' && typeof r.big === 'string' && r.big.length <= 300000 && SAFE.test(r.big)
  && typeof r.small === 'string' && r.small.length <= 60000 && SAFE.test(r.small);

// Every picture these lessons wear (lessons: a list or an object of lessons).
export async function picturesOf(lessons) {
  const out = {};
  for (const l of Object.values(lessons || {})) {
    const key = l ? picKey(l.theme) : '';
    if (!key || out[key]) continue;
    const rec = await db.get('pictures/' + key).catch(() => null);
    if (picOk(rec)) out[key] = recordOf(rec, rec.tone, +rec.dim, rec.floor, +rec.at || 0);
  }
  return out;
}

// The theme a lesson from a file should wear: 'pic:KEY' (put back from the file when needed) or ''
// when the picture is neither in the file nor here. done: a Map shared by the lessons of one file.
export async function bringPicture(theme, pictures, done = new Map()) {
  if (!isPic(theme)) return '';
  const key = theme.slice(4);
  if (done.has(key)) return done.get(key);
  const rec = pictures && typeof pictures === 'object' && Object.prototype.hasOwnProperty.call(pictures, key) ? pictures[key] : null;
  let out = '';
  try {
    const here = await db.get('pictures/' + key).catch(() => null);
    if (!picOk(rec)) out = picOk(here) ? theme : '';
    else if (picOk(here) && here.big === rec.big) out = theme;
    else {
      const k = here ? 'p' + rid() : key;
      await db.set('pictures/' + k, recordOf(rec, rec.tone, +rec.dim, rec.floor, db.now()));
      out = 'pic:' + k;
    }
  } catch (e) { console.warn('picture', e); out = ''; }
  done.set(key, out);
  return out;
}

// A copy another teacher sent and you kept (lesson-files.js keepCopy) gets its own copy of "Your own picture", under a fresh key, so
// that the sender changing or removing theirs later never takes it from yours. 'pic:NEWKEY', or '' when the picture is gone.
export async function copyPicture(theme) {
  if (!isPic(theme)) return '';
  const rec = await db.get('pictures/' + theme.slice(4)).catch(() => null);
  if (!picOk(rec)) return '';
  const key = 'p' + rid();
  await db.set('pictures/' + key, recordOf(rec, rec.tone, +rec.dim, rec.floor, db.now()));
  return 'pic:' + key;
}

// A made theme from a file, ready to store: its picture is put back too, or the theme goes without one.
export async function bringTheme(d, pictures, done) {
  if (!d.pic) return d;
  const at = await bringPicture('pic:' + d.pic, pictures, done), out = { ...d };
  if (at) out.pic = at.slice(4); else { delete out.pic; delete out.dim; delete out.thumb; }
  return out;
}

// ---------- the sheet in the lesson builder ----------
// st = openSheet(lessonId, theme, keep); show picSheet(st, { onSaved(theme), onRemoved(), onClose() }) while it is open.
// keep: the lesson is another teacher's (worked on together, PLAN.md B2): a picture it no longer wears is never thrown away here.

export function openSheet(lessonId, theme, keep = false) {
  const st = { lessonId, keep, theme: isPic(theme) ? theme : '', draft: null, busy: isPic(theme) ? tl('Opening your picture…') : '', err: '', confirm: false };
  if (st.theme) {
    db.get('pictures/' + st.theme.slice(4)).then(rec => (rec && rec.big ? fromRecord(rec) : null)).then(d => {
      st.busy = ''; if (d) setDraft(st, d); invalidate();
    }, () => { st.busy = ''; invalidate(); });
  }
  return st;
}

// The picture being chosen, for the previews only.
export function showDraft(d) {
  const el = document.documentElement;
  el.style.setProperty('--pic-draft', `url("${d.big}")`);
  el.style.setProperty('--pic-draft-s', `url("${d.small}")`);
}
function setDraft(st, d) { st.draft = d; showDraft(d); }

async function pick(st, file) {
  if (!file) return;
  st.busy = tl('Making the picture smaller…'); st.err = ''; st.confirm = false; invalidate();
  try { setDraft(st, await fromFile(file)); } catch (e) { st.err = (e && e.message) || tl('That picture could not be used.'); }
  st.busy = ''; invalidate();
}

async function save(st, onSaved) {
  const d = st.draft;
  if (!d || st.busy) return;
  st.busy = tl('Saving…'); st.err = ''; invalidate();
  try {
    const theme = 'pic:p' + rid();
    await db.set('pictures/' + theme.slice(4), recordOf(d, d.tone, d.dim, d.floor, db.now()));
    wearPicture(theme, d.big, d.tone, d.dim, Math.max(d.dim, d.floor));
    const old = st.theme;
    await onSaved(theme);
    if (old && !st.keep) await dropIfUnused(old, st.lessonId).catch(() => {});
  } catch (e) { st.busy = ''; st.err = tl('The picture could not be saved. Try a smaller picture, or try again.'); invalidate(); }
}

async function removeIt(st, onRemoved) {
  st.busy = tl('Removing…'); invalidate();
  const old = st.theme;
  try { await onRemoved(); } catch (err) { console.warn(err); st.busy = ''; invalidate(); return; }
  applyTheme('andalus');
  if (old && !st.keep) await dropIfUnused(old, st.lessonId).catch(() => {});
}

const TEAMS = { d1: { name: 'Noor', e: 'lantern', c: 0 }, d2: { name: 'Sabr', e: 'crescent', c: 1 }, d3: { name: 'Ihsan', e: 'palm', c: 2 } };

function previews(d, title) {
  const t = { ...newBlock('title'), id: 'mp-t', title: title || tl('Your lesson'), subtitle: tl('How a slide looks on your picture') };
  const q = { ...newBlock('choice'), id: 'mp-q', question: tl('Which of these is a good way to start the day?'), options: [tl('A kind word'), tl('A glass of water'), tl('A short walk'), tl('All of these')] };
  const m = pub => stage({ title: tl('Preview'), code: 'DEMO', joinHost: tl('your site'), autoNames: true, teams: TEAMS, marks: 2, pub });
  const box = (label, body) => html`<figure class="tm-fig"><figcaption class="eyebrow">${label}</figcaption><div class="preview">${body}</div></figure>`;
  return html`<div class="tm-prev mypic-prev" data-words="clear" style="${themeStyle(picBase(d.tone))};--pv:${veil(d.tone, d.dim)};--pve:${veil(d.tone, d.dim)};--pv2:${veil(d.tone, PHONE(Math.max(d.dim, d.floor)))}">
    ${box(tl('A slide'), m({ idx: 0, total: 5, block: publicBlock(t), step: 'show' }))}
    ${box(tl('A question'), m({ idx: 1, total: 5, block: publicBlock(q), step: 'live', opensAt: 0, endsAt: null, worth: 100 }))}
    <figure class="tm-fig"><figcaption class="eyebrow">${tl('A team phone')}</figcaption>
      <div class="tm-phone">
        <header class="ph-head">${chip(TEAMS.d1)}<span class="nm">Noor</span><span class="pts">300</span></header>
        <div class="ph-card"><div class="eyebrow">${tl('Question {n}', { n: 2 })}</div><h2 class="ph-q">${q.question}</h2></div>
        <div class="ph-opts">${q.options.slice(0, 2).map((x, i) => html`<button type="button" class="ph-opt c${i}" tabindex="-1"><span class="shape">${shape(i)}</span><span>${x}</span></button>`)}</div>
      </div>
    </figure>
  </div>`;
}

export function picSheet(st, { title, onSaved, onRemoved, onClose }) {
  const d = st.draft;
  const chooser = label => html`<label class="btn ${d ? '' : 'primary'}">${icon('upload')} ${label}<input type="file" accept="image/*" hidden data-onchange="${e => { const f = e.target.files[0]; e.target.value = ''; pick(st, f); }}"></label>`;
  return html`<div class="modal mid" data-onclick="${e => { if (e.target.classList.contains('modal') && !st.busy) onClose(); }}">
    <div class="sheet xwide mypic">${closeX(onClose)}
      <h2>${tl('Your own picture')}</h2>
      <p class="mypic-lead">${tl('Choose a photo or picture for the background of this lesson. It is made smaller on this computer before it is saved, and it can be dimmed so the words stay easy to read. Choose a picture without people or animals in it.')}</p>
      ${st.err ? html`<p class="notice">${st.err}</p>` : ''}
      ${st.busy ? html`<div class="mypic-busy"><div class="spinner"></div><span>${st.busy}</span></div>` : ''}
      ${d ? html`
        ${previews(d, title)}
        <label class="mypic-dim"><span>${tl('Dim the picture')}<small>${d.tone === 'light' ? tl('A light veil suits this picture.') : tl('A dark veil suits this picture.')} ${d.dim < d.floor ? tl('Words may be hard to read from the back of the room; {n}% or more is easy.', { n: Math.round(d.floor * 100) }) : tl('Words are easy to read at this setting.')}</small></span>
          <input type="range" min="0" max="${MAX_DIM}" step="0.01" value="${d.dim}" aria-label="${tl('Dim the picture')}" data-oninput="${e => { d.dim = +e.target.value; }}"><output>${Math.round(d.dim * 100)}%</output></label>
        <p class="mypic-note">${tl('Phones show a smaller copy under a stronger veil.')}</p>` : ''}
      ${st.confirm ? html`<div class="confirm">${tl('Remove the picture? This lesson goes back to the Andalus theme.')}
        <span class="two"><button class="btn sm" data-onclick="${() => { st.confirm = false; }}">${tl('Keep')}</button>
        <button class="btn sm danger" data-onclick="${() => removeIt(st, onRemoved)}">${tl('Remove')}</button></span></div>` : ''}
      <div class="sheet-btns">
        ${st.theme ? html`<button class="btn ghost" ${st.busy ? 'disabled' : ''} data-onclick="${() => { st.confirm = true; }}">${icon('trash')} ${tl('Remove the picture')}</button>` : ''}
        ${st.busy && !d ? '' : chooser(d ? tl('Replace the picture') : tl('Choose a picture'))}
        <button class="btn" data-onclick="${onClose}">${tl('Cancel')}</button>
        ${d ? html`<button class="btn primary" ${st.busy ? 'disabled' : ''} data-onclick="${() => save(st, onSaved)}">${icon('check')} ${tl('Save and use it')}</button>` : ''}
      </div>
    </div>
  </div>`;
}
