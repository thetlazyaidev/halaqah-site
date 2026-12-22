// Pictures in lessons. A picture is shrunk when it is added, stored once, and lessons
// point to it by id, so duplicating a lesson does not duplicate its pictures.
import { db } from './db.js';
import { invalidate, rid } from './ui.js';
import { tl } from './i18n-lead.js';

const cache = new Map();

// A picture in a student's own lesson (classroom.js) is kept under their account: its id is s~UID~p0 to p59.
export const MY_PIC = /^s~([\w-]{1,128})~(p[0-5]?[0-9])$/;
export const picPath = id => { const m = MY_PIC.exec(id); return m ? `lessonpics/${m[1]}/${m[2]}` : 'images/' + id; };
export async function saveMyImage(file, id) { const rec = await toRecord(file); await db.set(picPath(id), rec); cache.set(id, link(rec.data)); return id; }

// The picture's address for an <img>. Loads it the first time it is asked for. It is a short blob: link made once from the stored text,
// so the page's markup stays small: the picture itself (up to 480 KB as text) used to travel inside every redraw of the page.
function link(data) {
  if (!data || typeof Blob !== 'function' || !URL.createObjectURL) return data || '';
  try {
    const comma = data.indexOf(','), head = data.slice(5, comma).split(';'), body = data.slice(comma + 1);
    if (data.slice(0, 5) !== 'data:' || comma < 0) return data;
    let bytes;
    if (head.indexOf('base64') >= 0) { const s = atob(body); bytes = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i); }
    else bytes = new TextEncoder().encode(decodeURIComponent(body));
    return URL.createObjectURL(new Blob([bytes], { type: head[0] || 'image/jpeg' }));
  } catch (e) { return data; }
}
export function imgSrc(id) {
  if (!id) return '';
  if (!cache.has(id)) {
    cache.set(id, '');
    // (asked for while there was no connection: asked again when the screen is drawn next, as it is when the connection is back;
    // a picture this visitor may not see is not asked for twice)
    Promise.resolve().then(() => db.get(picPath(id))).then(v => { cache.set(id, link(v && v.data)); invalidate(); }, err => { if (/offline|disconnect|network/i.test(String(err && err.message))) cache.delete(id); });
  }
  return cache.get(id);
}

export async function saveImage(file) {
  const rec = await toRecord(file);
  const id = 'i' + rid();
  await db.set('images/' + id, rec);
  cache.set(id, link(rec.data));
  return id;
}

export function putImage(id, rec) { cache.set(id, link(rec.data)); return db.set('images/' + id, rec); }

async function toRecord(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error(tl('That file is not a picture.'));
  if (file.type === 'image/svg+xml') {
    const text = await file.text();
    if (text.length > 300000) throw new Error(tl('That drawing is too large.'));
    return { data: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text) };
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error(tl('That file could not be read as a picture.')));
      i.src = url;
    });
    let scale = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    for (let attempt = 0; ; attempt++) {
      const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const g = c.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.drawImage(img, 0, 0, w, h);
      const data = c.toDataURL('image/jpeg', 0.82);
      if (data.length < 480000 || attempt >= 5) return { data, w, h };
      scale *= 0.75;
    }
  } finally { URL.revokeObjectURL(url); }
}

// The first picture in a paste or a drop, if there is one.
export function imageFrom(dataTransfer) {
  if (!dataTransfer) return null;
  for (const f of dataTransfer.files || []) if (/^image\//.test(f.type)) return f;
  for (const it of dataTransfer.items || []) if (it.kind === 'file' && /^image\//.test(it.type)) return it.getAsFile();
  return null;
}

// A picture file opened for drawing (used by "Your own picture", mytheme.js). The caller shrinks it with jpegOf.
export async function openPicture(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error(tl('That file is not a picture.'));
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => (i.naturalWidth && i.naturalHeight ? res(i) : rej(new Error(tl('That file could not be read as a picture.'))));
      i.onerror = () => rej(new Error(tl('That file could not be read as a picture.')));
      i.src = url;
    });
  } finally { setTimeout(() => URL.revokeObjectURL(url), 60000); } // kept a while: some browsers redraw from it
}

// The picture as JPEG text, at most maxW x maxH, as in toRecord: the quality, then the size, comes down until it fits in limit.
export function jpegOf(img, maxW, maxH, q, limit, fill = '#fff') {
  let scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight), quality = q, out = null;
  for (let attempt = 0; attempt < 9; attempt++) {
    const w = Math.max(1, Math.round(img.naturalWidth * scale)), h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = fill; g.fillRect(0, 0, w, h);
    g.drawImage(img, 0, 0, w, h);
    out = { data: c.toDataURL('image/jpeg', quality), w, h };
    if (out.data.length <= limit) return out;
    if (quality > q - 0.15) quality -= 0.08; else scale *= 0.8;
  }
  return out;
}
