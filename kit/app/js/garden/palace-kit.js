// How the palace gets real light. Everything it is made of is painted three times with the same shapes:
// its colour (A), how far it stands towards us (D) and which way it faces (N). From the last two, point by
// point, come the soft dark of corners, the shadows that cornices, columns and towers throw when the sun
// stands here or there, and the pools of lamplight at night. All of it is worked out once, a little at a
// time, and kept; what changes with the hour is only how these pictures are laid over one another (`light`).
import { clamp, hash } from './sky.js';

const sheet = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; };
const ZK = 2.5;                                                          // D: grey 0..255 is 0..102 units towards us
const gz = z => { const v = Math.max(1, Math.min(255, Math.round(z * ZK))); return `rgb(${v},${v},${v})`; };
const gn = (x, y) => `rgb(${Math.round(128 + x * 126)},${Math.round(128 + y * 126)},255)`;
const FLAT = gn(0, 0);

// o: pad [left, top, right, bottom] room beside the picture for what stands there and throws its shadow on it (ghost); turn: which way
// the wall faces (0 towards us, 90 degrees to the right, as an angle); shade: how much of the sky's light reaches it; veil: [kit, gap],
// an arcade or an arch standing so far before it
export function createKit(res, box, o) {
  o = o || {}; const pad = o.pad || [0, 0, 0, 0], sb = { x0: box.x0 - pad[0], y0: box.y0 - pad[1], x1: box.x1 + pad[2], y1: box.y1 + pad[3] };
  const W = box.x1 - box.x0, H = box.y1 - box.y0, q = Math.min(res, 1.12), big = () => { const cv = sheet(W * res, H * res), c = cv.getContext('2d'); c.setTransform(res, 0, 0, res, -box.x0 * res, -box.y0 * res); c.lineJoin = 'round'; return c; };
  const small = () => { const cv = sheet((sb.x1 - sb.x0) * q, (sb.y1 - sb.y0) * q), c = cv.getContext('2d', { willReadFrequently: true }); c.setTransform(q, 0, 0, q, -sb.x0 * q, -sb.y0 * q); return c; };
  const A = big(), E = big(), D = small(), N = small(), w = D.canvas.width, h = D.canvas.height, kit = { A, E, res, q, box, W, H, lamps: [], halos: [] };
  let clipped = 0;
  const over = (c, cv) => c.drawImage(cv, (sb.x0 - box.x0) * res, (sb.y0 - box.y0) * res, w / q * res, h / q * res);      // a small picture over the whole large one
  // What stands beside this wall: only its depth, for the shadow and the dark corner it makes here.
  kit.ghost = (x0, y0, x1, y1, z) => { for (const [c, f] of [[D, gz(z)], [N, FLAT]]) { c.fillStyle = f; c.fillRect(Math.min(x0, x1), y0, Math.abs(x1 - x0), y1 - y0); } };

  const each = (path, a, d, n, rule) => {
    for (const [c, f] of [[A, a], [D, d], [N, n]]) { if (f == null) continue; c.fillStyle = f; c.beginPath(); path(c); c.fill(rule || 'nonzero'); }
    E.globalCompositeOperation = 'destination-out'; E.fillStyle = '#000'; E.beginPath(); path(E); E.fill(rule || 'nonzero'); E.globalCompositeOperation = 'source-over';
  };
  // A flat piece: path(c) draws its outline, z is how far it stands towards us, n = [sideways, up] if it is tilted.
  kit.fill = (path, col, z, n, rule) => each(path, col, gz(z), n ? gn(n[0], n[1]) : FLAT, rule);
  kit.rect = (x0, y0, x1, y1, col, z, n) => each(c => c.rect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)), col, gz(z), n ? gn(n[0], n[1]) : FLAT);
  // A round piece (a column, a tower, a niche if `hollow`): x0..x1 is its whole width, bulge how far its middle stands out.
  kit.round = (path, col, x0, x1, z, bulge, hollow) => {
    const gd = D.createLinearGradient(x0, 0, x1, 0), g = N.createLinearGradient(x0, 0, x1, 0);
    for (let i = 0; i <= 12; i++) { const t = i / 12, u = t * 2 - 1, r = Math.sqrt(Math.max(0, 1 - u * u)); gd.addColorStop(t, gz(z + (hollow ? -1 : 1) * bulge * r)); g.addColorStop(t, gn((hollow ? -1 : 1) * u * 0.97, 0)); }
    each(path, col, gd, g);
  };
  kit.drum = (x0, y0, x1, y1, col, z, bulge) => kit.round(c => c.rect(x0, y0, x1 - x0, y1 - y0), col, x0, x1, z, bulge);
  // A ball (clipped bushes, fruit, knobs).
  kit.ball = (x, y, rx, ry, col, z) => {
    each(c => c.ellipse(x, y, rx, ry, 0, 0, 7), col, gz(z), FLAT);
    for (let i = 1; i < 5; i++) { const k = 1 - i * 0.2; for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const t = a / 8 * Math.PI * 2 + i, f = k * 0.95; N.fillStyle = gn(Math.cos(t) * f, -Math.sin(t) * f); N.beginPath(); N.ellipse(x + Math.cos(t) * rx * (k - 0.1), y + Math.sin(t) * ry * (k - 0.1), rx * 0.3, ry * 0.3, 0, 0, 7); N.fill(); } D.fillStyle = gz(z + rx * 0.8 * Math.sqrt(1 - k * k)); D.beginPath(); D.ellipse(x, y, rx * k, ry * k, 0, 0, 7); D.fill(); }
    N.fillStyle = FLAT; N.beginPath(); N.ellipse(x, y, rx * 0.24, ry * 0.24, 0, 0, 7); N.fill();
  };
  // Colour only, on what is already there: joints, tiles, patterns. path: where it stays inside.
  kit.ink = (fn, path) => { A.save(); if (path) { A.beginPath(); path(A); A.clip(); } fn(A); A.restore(); };
  // Light of its own (a window at night), which everything painted later covers.
  kit.glow = (fn, path) => { E.save(); if (path) { E.beginPath(); path(E); E.clip(); } fn(E); E.restore(); };
  // Keeps all painting inside a shape until kit.open().
  kit.within = path => { for (const c of [A, D, N, E]) { c.save(); c.beginPath(); path(c); c.clip(); } clipped++; };
  kit.open = () => { if (clipped) { clipped--; for (const c of [A, D, N, E]) c.restore(); } };
  // A lamp: where it hangs, how far its light reaches, its colour, its strength. halo: the glow seen round it.
  kit.lamp = (x, y, z, r, col, k, halo) => { kit.lamps.push({ x, y, z, r, col, k }); if (halo) kit.halos.push([x, y, halo, col, k]); };

  // ---------- the light worked out ----------
  const n = w * h, Z = new Float32Array(n), NX = new Float32Array(n), NY = new Float32Array(n), ON = new Uint8Array(n), AO = new Float32Array(n);
  let open = null;
  const geo = kit.geo = { w, h, q, box, sb, Z, NX, NY, ON, AO, top: 0, turn: o.turn || 0, veil: o.veil ? [o.veil[0].geo, o.veil[1]] : null };
  kit.closed = (x, y) => closedOn(geo, x, y);
  const blur = (src, r) => {                                              // the mean of everything within r points, across and then down, twice
    let a = src, b = new Float32Array(n);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; const o = y * w; for (let x = -r; x <= r; x++) s += a[o + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { b[o + x] = s / (2 * r + 1); s += a[o + Math.min(w - 1, x + r + 1)] - a[o + Math.max(0, x - r)]; } }
      const c = new Float32Array(n);
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += b[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { c[y * w + x] = s / (2 * r + 1); s += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x]; } }
      a = c; b = new Float32Array(n);
    }
    return a;
  };
  const plain = () => { const cv = sheet(w, h); return cv.getContext('2d'); };
  kit.solve = function* () {
    const d = D.getImageData(0, 0, w, h).data, m = N.getImageData(0, 0, w, h).data;
    for (let i = 0; i < n; i++) { if (d[i * 4 + 3] > 90) { ON[i] = 1; Z[i] = d[i * 4] / ZK; if (Z[i] > geo.top) geo.top = Z[i]; NX[i] = (m[i * 4] - 128) / 126; NY[i] = (m[i * 4 + 1] - 128) / 126; } }
    yield;
    const near = blur(Z, Math.max(1, Math.round(1.6 * q))); yield; const mid = blur(Z, Math.round(5 * q)); yield; const far = blur(Z, Math.round(15 * q)); yield;
    if (o.veil) {                                                          // behind an arcade: the less open it is before a point, the less light of the sky comes in
      const V = new Float32Array(n); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) V[y * w + x] = o.veil[0].closed(sb.x0 + (x + 0.5) / q, sb.y0 + (y + 0.5) / q);
      open = blur(V, Math.round(Math.max(3, o.veil[1] * 0.3) * q)); for (let i = 0; i < n; i++) open[i] = 1 - 0.62 * open[i]; yield;
    }
    const c = plain(), img = c.createImageData(w, h), px = img.data, fall = o.shade || 1;
    for (let i = 0; i < n; i++) {
      const z = Z[i], a = 1 - clamp((near[i] - z) * 0.07, 0, 0.3) - clamp((mid[i] - z) * 0.034, 0, 0.36) - clamp((far[i] - z) * 0.014, 0, 0.26), worn = clamp((z - near[i]) * 0.05, 0, 0.1);
      AO[i] = Math.max(0.12, a) * (open ? open[i] : 1); const v = (AO[i] * (0.85 + 0.15 * NY[i]) + worn) * 255 * fall, deep = 1 - AO[i];
      px[i * 4] = v * (1 + 0.1 * deep); px[i * 4 + 1] = v; px[i * 4 + 2] = v * (1 - 0.1 * deep); px[i * 4 + 3] = 255;
    }
    c.putImageData(img, 0, 0); kit.amb = c.canvas; yield;
    // the lamps: every point adds up what reaches it
    const L3 = new Float32Array(n * 3); let k = 0;
    for (const l of kit.lamps) {
      const lx = (l.x - sb.x0) * q, ly = (l.y - sb.y0) * q, r = l.r * q, x0 = Math.max(0, Math.floor(lx - r)), x1 = Math.min(w - 1, Math.ceil(lx + r)), y0 = Math.max(0, Math.floor(ly - r)), y1 = Math.min(h - 1, Math.ceil(ly + r)), r2 = l.r * l.r;
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * w + x; if (!ON[i]) continue;
        const dx = (lx - x) / q, dy = (y - ly) / q, dz = l.z - Z[i], d2 = dx * dx + dy * dy + dz * dz; if (d2 > r2) continue;
        const di = Math.sqrt(d2) + 0.01, nx = NX[i], ny = NY[i], nl = (nx * dx + ny * dy + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * dz) / di, f = 1 - d2 / r2, a = l.k * Math.max(0, 0.28 + 0.72 * nl) * f * f / (1 + d2 / (r2 * 0.1)) * (0.35 + 0.65 * AO[i]);
        L3[i * 3] += a * l.col[0]; L3[i * 3 + 1] += a * l.col[1]; L3[i * 3 + 2] += a * l.col[2];
      }
      if (++k % 4 === 0) yield;
    }
    const g = plain(), gi = g.createImageData(w, h), go = gi.data;
    for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { const v = L3[i * 3 + j]; go[i * 4 + j] = 255 * (1 - Math.exp(-v / 190)); } go[i * 4 + 3] = 255; }
    g.putImageData(gi, 0, 0); yield;
    const G = sheet(A.canvas.width, A.canvas.height), G2 = G.getContext('2d'); G2.imageSmoothingQuality = 'high';
    over(G2, g.canvas); G2.globalCompositeOperation = 'multiply'; G2.drawImage(A.canvas, 0, 0);
    G2.globalCompositeOperation = 'destination-in'; G2.drawImage(A.canvas, 0, 0); G2.globalCompositeOperation = 'lighter'; G2.drawImage(E.canvas, 0, 0);
    kit.lit = G; kit.halos.forEach(v => { v[4] = Math.min(1, v[4]); });
    E.canvas.width = E.canvas.height = D.canvas.width = D.canvas.height = N.canvas.width = N.canvas.height = 1;   // no longer needed
  };
  geo.res = res; let lit = null; kit.sun = (sx, up) => sunOn(geo, sx, up);
  kit.light = (P, o2) => { if (!lit) lit = layer(kit); kit.light(P, o2); }; kit.ledges = c => { if (!lit) lit = layer(kit); kit.ledges(c); };
  return kit;
}
const closedOn = (g, x, y) => { const b = g.box; if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) return 0; return g.ON[(((y - g.sb.y0) * g.q) | 0) * g.w + (((x - g.sb.x0) * g.q) | 0)] || 0; };
  // The direct sun from one direction: sx -1..1 across, up 0..1 how high. Gives a picture: white where it falls.
export function* sunOn(g, sx, up) {
    const { w, h, q, sb, Z, NX, NY, ON, AO, top } = g, c0 = sheet(w, h);
    const ta = g.turn, X0 = sx * 1.02, X = X0 * Math.cos(ta) - 0.8 * Math.sin(ta), F = X0 * Math.sin(ta) + 0.8 * Math.cos(ta), Y = 0.3 + 0.95 * up;      // as this wall sees it
    if (F < 0.03) { const c = sheet(1, 1).getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1, 1); return c.canvas; }            // it lies in its own shade
    const l3 = 1 / Math.hypot(X, Y, F), lx = X * l3, ly = Y * l3, lz = F * l3, flat = Math.hypot(X, Y), ux = X / flat, uy = -Y / flat, rise = F / flat, gap = g.veil ? g.veil[1] : 0, vx = X / F * gap, vy = -Y / F * gap;
    const c = c0.getContext('2d'), img = c.createImageData(w, h), px4 = img.data, S = []; for (let s = 1.3; s < 95; s = s * 1.16 + 0.7) S.push(s);
    let since = performance.now();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x; let v = 0;
        if (ON[i]) {
          const nx = NX[i], ny = NY[i], nl = nx * lx + ny * ly + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * lz;
          if (nl > 0) {
            const z = Z[i] + 0.35; let dark = 0;
            for (let j = 0; j < S.length; j++) {
              const s = S[j], zr = z + s * rise; if (zr > top) break;
              const px = (x + ux * s * q + 0.5) | 0, py = (y + uy * s * q + 0.5) | 0; if (px < 0 || px >= w || py < 0) break;
              const a = (Z[py * w + px] - zr) / (0.5 + s * 0.075); if (a > dark) { dark = a; if (a >= 1) break; }
            }
            if (gap && dark < 1) { const ax = sb.x0 + (x + 0.5) / q + vx, ay = sb.y0 + (y + 0.5) / q + vy, f = (x2, y2) => closedOn(g.veil[0], x2, y2); dark = Math.max(dark, (f(ax, ay) + f(ax - 1.1, ay) + f(ax + 1.1, ay) + f(ax, ay - 1.1) + f(ax, ay + 1.1)) / 5); }      // the shadow of the arches before it
            if (dark < 1) v = nl * (1 - dark) * 1.22 * (0.55 + 0.45 * AO[i]) * 255;
          }
        }
        px4[i * 4] = px4[i * 4 + 1] = px4[i * 4 + 2] = v; px4[i * 4 + 3] = 255;
      }
      if ((y & 7) === 7 && performance.now() - since > 3) { yield; since = performance.now(); }
    }
    c.putImageData(img, 0, 0); return c.canvas;
  }
  // Where snow would lie (c: a canvas of the picture's full size): on what looks up, and on every edge that stands out from what is above it.
export function ledgesOn(geo) {
    const { w, h, q, Z, NY, ON } = geo, n = w * h;
    const g = sheet(w, h).getContext('2d'), img = g.createImageData(w, h), o = img.data, k = Math.max(1, Math.round(1.7 * q));
    for (let i = w * k; i < n; i++) { if (!ON[i]) continue; const a = Math.max(clamp((NY[i] - 0.3) * 2.2), clamp((Z[i] - Z[i - w * k] - 2) * 0.5)); if (a > 0.02) { const j = i * 4; o[j] = o[j + 1] = o[j + 2] = 255; o[j + 3] = 255 * a; } }
    g.putImageData(img, 0, 0); return g.canvas;
}
  // Lays the kept pictures over one another into `P`: amb and sun are colours 0..255 (the sun's two pictures
  // may be blended, k of the new one), wash the colour of the hour, lamps how strongly the lamplight shows.
function layer(k) {
  const { w, h, sb, box, res, q } = k.geo, A = k.A, T = sheet(w, h).getContext('2d'), T2 = sheet(w, h).getContext('2d'), kit = k;
  const over = (c, cv) => c.drawImage(cv, (sb.x0 - box.x0) * res, (sb.y0 - box.y0) * res, w / q * res, h / q * res);
  k.ledges = c => { c.imageSmoothingQuality = 'high'; over(c, k.snowy || ledgesOn(k.geo)); };
  k.light = (P, o) => {
    T2.globalCompositeOperation = 'copy'; T2.drawImage(kit.amb, 0, 0); T2.globalCompositeOperation = 'multiply'; T2.fillStyle = o.amb; T2.fillRect(0, 0, w, h);
    if (o.suns && o.sun) {
      T.globalCompositeOperation = 'copy'; T.globalAlpha = 1; T.drawImage(o.suns[0], 0, 0, w, h);
      if (o.suns[1] && o.k < 1) { T.globalCompositeOperation = 'source-over'; T.globalAlpha = 1 - o.k; T.drawImage(o.suns[1], 0, 0, w, h); T.globalAlpha = 1; }
      T.globalCompositeOperation = 'multiply'; T.fillStyle = o.sun; T.fillRect(0, 0, w, h);
      T2.globalCompositeOperation = 'lighter'; T2.drawImage(T.canvas, 0, 0);
    }
    const pw = A.canvas.width, ph = A.canvas.height;
    P.setTransform(1, 0, 0, 1, 0, 0); P.globalAlpha = 1; P.imageSmoothingQuality = 'high';
    P.globalCompositeOperation = 'copy'; over(P, T2.canvas);
    P.globalCompositeOperation = 'multiply'; P.drawImage(A.canvas, 0, 0);
    P.globalCompositeOperation = 'destination-in'; P.drawImage(A.canvas, 0, 0);
    if (o.washA > 0.003) { P.globalCompositeOperation = 'source-atop'; P.globalAlpha = o.washA; P.fillStyle = o.wash; P.fillRect(0, 0, pw, ph); }
    if (o.lamps > 0.01) { P.globalCompositeOperation = 'lighter'; P.globalAlpha = Math.min(1, o.lamps); P.drawImage(kit.lit, 0, 0); }
    P.globalAlpha = 1; P.globalCompositeOperation = 'source-over';
  };
  return k;
}
// ----- made by the helper beside the page (sprite-worker.js), so that the page need not wait, and kept on the phone (kept.js) -----
// What a set is, as pictures and plain facts: for each wall its colour (A), the sky's light (m), its lit windows (l), where snow lies (s), and its
// shape (g: depth, the way it faces, the dark of its corners), from which the sun's shadows can be worked out again at any hour.
export function packSet(S) {
  const walls = [], pics = {};
  for (const w of S.walls.values()) {
    const k = w.kit, g = k.geo, n = w.name, o = {}; for (const f of Object.keys(w)) if (f !== 'kit') o[f] = w[f];
    walls.push({ o, geo: { w: g.w, h: g.h, q: g.q, box: g.box, sb: g.sb, res: g.res, top: g.top, turn: g.turn, gap: g.veil ? g.veil[1] : 0 }, halos: k.halos });
    pics['A ' + n] = k.A.canvas; pics['m ' + n] = k.amb; pics['l ' + n] = k.lit; pics['s ' + n] = ledgesOn(g); pics['g ' + n + '#png'] = shapeOf(g);
  }
  return { walls, pics };
}
function shapeOf(g) {
  const c = sheet(g.w, g.h).getContext('2d'), im = c.createImageData(g.w, g.h), d = im.data;
  for (let i = 0, n = g.w * g.h; i < n; i++) { const j = i * 4; d[j + 3] = 255; if (!g.ON[i]) continue; d[j] = Math.max(1, Math.round(g.Z[i] * ZK)); d[j + 1] = 128 + g.NX[i] * 126; d[j + 2] = 128 + g.NY[i] * 126; }
  // (the dark of the corners in a second picture below the first: a picture has only three numbers to a point)
  const all = sheet(g.w, g.h * 2).getContext('2d'); c.putImageData(im, 0, 0); all.drawImage(c.canvas, 0, 0);
  for (let i = 0, n = g.w * g.h; i < n; i++) { const j = i * 4; d[j] = d[j + 1] = d[j + 2] = g.AO[i] * 255; } c.putImageData(im, 0, 0); all.drawImage(c.canvas, 0, g.h); return all.canvas;
}
// For the helper: the shapes again, from what was kept. Gives a Map of name -> geo.
export function shapesFrom(walls, pics) {
  const out = new Map();
  for (const { o, geo } of walls) {
    const n = geo.w * geo.h, g = Object.assign({}, geo, { Z: new Float32Array(n), NX: new Float32Array(n), NY: new Float32Array(n), ON: new Uint8Array(n), AO: new Float32Array(n), veil: null }), c = sheet(g.w, g.h * 2).getContext('2d', { willReadFrequently: true });
    c.drawImage(pics['g ' + o.name + '#png'], 0, 0); const d = c.getImageData(0, 0, g.w, g.h * 2).data;
    for (let i = 0; i < n; i++) { const j = i * 4; g.AO[i] = d[(i + n) * 4] / 255; if (!d[j]) continue; g.ON[i] = 1; g.Z[i] = d[j] / ZK; g.NX[i] = (d[j + 1] - 128) / 126; g.NY[i] = (d[j + 2] - 128) / 126; }
    out.set(o.name, g); if (o.veil) g.veil = [out.get(o.veil[0]), geo.gap];
  }
  return out;
}
// For the page: walls that can be lit, out of the helper's pictures.
export function wallsFrom(walls, pics) {
  const out = new Map();
  for (const { o, geo, halos } of walls) { const n = o.name; out.set(n, Object.assign({}, o, { kit: layer({ geo, halos, A: { canvas: pics['A ' + n] }, amb: pics['m ' + n], lit: pics['l ' + n], snowy: pics['s ' + n] }) })); }
  return out;
}

// All the walls of one stage. `on(name, box, how)` begins a wall or goes on with it; what is painted then belongs to it.
// how: { z | a, b | round | slide } its place (palace-view.js), { pad, turn, shade, veil: [name, gap] } its light (above).
export function createSet(res) {
  const walls = new Map(); let cur = null;
  const S = { res, walls, on(name, b, how) {
    let w = walls.get(name); if (!w) { how = how || {}; const veil = how.veil && walls.get(how.veil[0]); w = Object.assign({ name, box: b, res }, how); w.kit = createKit(res, { x0: b[0], y0: b[1], x1: b[2], y1: b[3] }, { pad: how.pad, turn: how.turn, shade: how.shade, veil: veil ? [veil.kit, how.veil[1]] : null }); w.late = !!veil; walls.set(name, w); }
    cur = w.kit; return true;
  } };
  for (const k of ['A', 'D', 'N', 'E']) Object.defineProperty(S, k, { get: () => cur[k] });
  for (const k of ['fill', 'rect', 'round', 'drum', 'ball', 'ink', 'glow', 'within', 'open', 'lamp', 'ghost']) S[k] = (...a) => cur[k](...a);
  S.solve = function* () { for (const late of [false, true]) for (const w of walls.values()) if (w.late === late) yield* w.kit.solve(); };
  S.sun = function* (sx, up) { const out = new Map(); for (const w of walls.values()) out.set(w.name, yield* w.kit.sun(sx, up)); return out; };
  return S;
}

// ---------- shapes and surfaces ----------
// An arch as a closed outline: x its middle, w half its width, its foot, where it begins to bend, its point.
// kind: 'point' (four-centred), 'shoe' (narrower at its foot, as in Andalus), 'lobe' (with small cusps).
export function arch(c, x, w, base, spring, apex, kind) {
  const h = spring - apex;
  if (kind === 'shoe') { const n = w * 0.86; c.moveTo(x - n, base); c.lineTo(x - n, spring + h * 0.34); c.bezierCurveTo(x - w * 1.06, spring + h * 0.12, x - w * 1.07, spring - h * 0.34, x - w * 0.74, spring - h * 0.64); c.quadraticCurveTo(x - w * 0.4, spring - h * 0.92, x, apex); c.quadraticCurveTo(x + w * 0.4, spring - h * 0.92, x + w * 0.74, spring - h * 0.64); c.bezierCurveTo(x + w * 1.07, spring - h * 0.34, x + w * 1.06, spring + h * 0.12, x + n, spring + h * 0.34); c.lineTo(x + n, base); c.closePath(); return; }
  if (kind === 'lobe') {
    c.moveTo(x - w, base); c.lineTo(x - w, spring); const P = []; for (let i = 0; i <= 4; i++) { const a = i / 4; P.push([x - w * Math.cos(a * Math.PI / 2), spring - h * Math.pow(Math.sin(a * Math.PI / 2), 0.92)]); }
    const M = []; for (let i = 0; i < 4; i++) { const a = P[i], b = P[i + 1]; M.push([(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.5, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.5]); }
    for (let i = 0; i < 4; i++) c.quadraticCurveTo(M[i][0], M[i][1], P[i + 1][0], P[i + 1][1]);
    for (let i = 3; i >= 0; i--) c.quadraticCurveTo(2 * x - M[i][0], M[i][1], 2 * x - P[i][0], P[i][1]);
    c.lineTo(x + w, base); c.closePath(); return;
  }
  c.moveTo(x - w, base); c.lineTo(x - w, spring); c.bezierCurveTo(x - w, spring - h * 0.46, x - w * 0.62, spring - h * 0.72, x, apex); c.bezierCurveTo(x + w * 0.62, spring - h * 0.72, x + w, spring - h * 0.46, x + w, spring); c.lineTo(x + w, base); c.closePath();
}
// The joints of cut stone, every block a little lighter or darker than the next.
export function stonework(c, x0, y0, x1, y1, course, seed, k) {
  k = k == null ? 1 : k; let row = 0;
  for (let y = y1; y > y0; y -= course, row++) {
    const long = course * 2.1; let x = x0 - long * (row % 2 ? 0.5 : 0) - 1;
    while (x < x1) {
      const b = long * (0.8 + 0.4 * hash(seed + row * 3.7 + x * 0.31)), v = hash(seed + row * 7.1 + x * 0.17);
      c.fillStyle = v < 0.5 ? `rgba(94,62,28,${(0.1 * (0.5 - v) * 2 * k).toFixed(3)})` : `rgba(255,252,240,${(0.2 * (v - 0.5) * 2 * k).toFixed(3)})`; c.fillRect(x, y - course, b, course);
      c.fillStyle = `rgba(88,60,32,${(0.2 * k).toFixed(3)})`; c.fillRect(x, y - course, 0.4, course); c.fillStyle = `rgba(255,255,248,${(0.26 * k).toFixed(3)})`; c.fillRect(x + 0.4, y - course, 0.4, course);
      x += b;
    }
    c.fillStyle = `rgba(88,60,32,${(0.24 * k).toFixed(3)})`; c.fillRect(x0, y - course, x1 - x0, 0.45); c.fillStyle = `rgba(255,255,248,${(0.3 * k).toFixed(3)})`; c.fillRect(x0, y - course + 0.45, x1 - x0, 0.45);
  }
}
// A field of eight-pointed stars and crosses, as on glazed tiles. s: the size of one; cols = [star, cross, line, heart]
export function starTiles(c, x0, y0, x1, y1, s, cols) {
  c.fillStyle = cols[1]; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  const nx = Math.max(1, Math.round((x1 - x0) / s)), ny = Math.max(1, Math.round((y1 - y0) / s)), sx = (x1 - x0) / nx, sy = (y1 - y0) / ny, star = (x, y, r, t) => { for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2 + (t || 0), k = i % 2 ? r * 0.76 : r; if (i) c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); else c.moveTo(x + k * Math.cos(a), y + k * Math.sin(a)); } c.closePath(); };
  c.save(); c.beginPath(); c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
  c.beginPath(); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) star(x0 + (i + 0.5) * sx, y0 + (j + 0.5) * sy, Math.min(sx, sy) * 0.54); c.fillStyle = cols[0]; c.fill(); c.strokeStyle = cols[2]; c.lineWidth = s * 0.09; c.stroke();
  if (cols[3]) { c.beginPath(); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) star(x0 + (i + 0.5) * sx, y0 + (j + 0.5) * sy, Math.min(sx, sy) * 0.24); for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) star(x0 + i * sx, y0 + j * sy, Math.min(sx, sy) * 0.15); c.fillStyle = cols[3]; c.fill(); }
  const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(10,20,50,.1)'); c.fillStyle = g; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  c.restore();
}
