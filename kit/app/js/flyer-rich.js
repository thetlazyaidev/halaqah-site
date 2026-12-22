// Words on the flyer with some of them bold, slanted or coloured.
// A line is kept as short markup: plain text with <b>..</b>, <i>..</i> and <c=#rrggbb>..</c> (or <c=a>: the theme's
// highlight colour, so it follows when the theme changes); a "<" or "&" typed is kept as &lt; or &amp;. Plain text from
// before stays as it is. parse() turns it into runs { t, b, i, c } for the canvas (flyer-art.js), toHtml() and fromDom()
// carry it into and out of the boxes on the flyer screen (view-flyer.js).

export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const unesc = s => s.replace(/&lt;/g, '<').replace(/&amp;/g, '&');

const CACHE = new Map();
export function parse(m) {
  m = String(m == null ? '' : m);
  if (CACHE.has(m)) return CACHE.get(m);
  const out = [], cs = [], re = /<(\/?)(b|i|c)(?:=(a|#[0-9a-fA-F]{6}))?>|[^<]+|</g;
  let b = 0, i = 0, x;
  while ((x = re.exec(m))) {
    if (x[2]) {
      const d = x[1] ? -1 : 1;
      if (x[2] === 'b') b = Math.max(0, b + d); else if (x[2] === 'i') i = Math.max(0, i + d); else if (d < 0) cs.pop(); else cs.push(x[3] || '');
      continue;
    }
    const r = { t: unesc(x[0]), b: b > 0, i: i > 0, c: cs.length ? cs[cs.length - 1] : '' }, p = out[out.length - 1];
    if (p && p.b === r.b && p.i === r.i && p.c === r.c) p.t += r.t; else out.push(r);
  }
  if (CACHE.size > 200) CACHE.clear();
  CACHE.set(m, out);
  return out;
}
export const plain = m => parse(m).map(r => r.t).join('');

export function markup(runs) {
  const merged = [];
  for (const r of runs) { const p = merged[merged.length - 1]; if (p && p.b === r.b && p.i === r.i && p.c === r.c) p.t += r.t; else if (r.t) merged.push(Object.assign({}, r)); }
  return merged.map(r => { let s = esc(r.t); if (r.i) s = `<i>${s}</i>`; if (r.b) s = `<b>${s}</b>`; if (r.c) s = `<c=${r.c}>${s}</c>`; return s; }).join('');
}

// Into a box on the page: accent is the theme's highlight colour, shown for <c=a>.
export function toHtml(m, accent) {
  return parse(m).map(r => {
    let s = r.t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (r.i) s = `<i>${s}</i>`; if (r.b) s = `<b>${s}</b>`;
    if (r.c) s = `<font color="${r.c === 'a' ? accent : r.c}">${s}</font>`;
    return s;
  }).join('');
}

const hexOf = v => {
  v = String(v || '').trim().toLowerCase();
  let m = /^#([0-9a-f]{6})$/.exec(v); if (m) return '#' + m[1];
  m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/.exec(v); if (m) return '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3];
  m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(v); if (m) return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('');
  return '';
};
// Out of a box: whatever the browser made of Bold, Italic and a colour (<b>, <strong>, <font color>, style="…").
export function fromDom(el, accent) {
  const runs = [], acc = hexOf(accent);
  const walk = (n, st) => {
    if (n.nodeType === 3) { const t = n.nodeValue.replace(/\s+/g, ' '); if (t) runs.push(Object.assign({ t }, st)); return; }
    if (n.nodeType !== 1 || n.nodeName === 'BR') return;
    const s = Object.assign({}, st), tag = n.nodeName, css = n.style || {}, fw = String(css.fontWeight || '');
    if (tag === 'B' || tag === 'STRONG' || fw === 'bold' || +fw >= 600) s.b = true;
    if (fw === 'normal' || fw === '400') s.b = false;
    if (tag === 'I' || tag === 'EM' || css.fontStyle === 'italic') s.i = true;
    if (css.fontStyle === 'normal') s.i = false;
    const col = hexOf((n.getAttribute && n.getAttribute('color')) || css.color);
    if (col) s.c = col === acc ? 'a' : col;
    for (const ch of n.childNodes) walk(ch, s);
  };
  for (const ch of el.childNodes) walk(ch, { b: false, i: false, c: '' });
  return markup(runs);
}
