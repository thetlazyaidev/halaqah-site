// QR code maker for the join link. Byte mode, error-correction level M, versions 1 to 6
// (up to 106 characters), which is plenty for a web address plus a join code.

// [data codewords, error-correction codewords per block, blocks] for versions 1-6 at level M
const SPEC = [null, [16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];

const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
})();
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);

function rsGenerator(n) {
  let g = [1];
  for (let i = 0; i < n; i++) {
    const ng = new Array(g.length + 1).fill(0);
    for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); }
    g = ng;
  }
  return g;
}

export function rsEncode(data, n) {
  const g = rsGenerator(n), rem = new Array(n).fill(0);
  for (const d of data) {
    const f = d ^ rem.shift();
    rem.push(0);
    for (let j = 0; j < n; j++) rem[j] ^= mul(g[j + 1], f);
  }
  return rem;
}

export function formatBits(mask) {
  const data = mask; // level M is 00
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  return ((data << 10) | rem) ^ 0x5412;
}

const MASKS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x, y) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function drawFormat(g, n, mask) {
  const bits = formatBits(mask), bit = i => (bits >>> i) & 1;
  for (let i = 0; i <= 5; i++) g[i][8] = bit(i);
  g[7][8] = bit(6); g[8][8] = bit(7); g[8][7] = bit(8);
  for (let i = 9; i < 15; i++) g[8][14 - i] = bit(i);
  for (let i = 0; i < 8; i++) g[8][n - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) g[n - 15 + i][8] = bit(i);
  g[n - 8][8] = 1;
}

function penalty(g, n) {
  let p = 0;
  const lines = [];
  for (let i = 0; i < n; i++) { lines.push(g[i]); lines.push(g.map(r => r[i])); }
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && line[i] === line[i - 1]) run++;
      else { if (run >= 5) p += run - 2; run = 1; }
    }
    const s = line.join('');
    for (const pat of ['10111010000', '00001011101']) {
      let at = -1;
      while ((at = s.indexOf(pat, at + 1)) >= 0) p += 40;
    }
  }
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
    const c = g[y][x];
    if (c === g[y][x + 1] && c === g[y + 1][x] && c === g[y + 1][x + 1]) p += 3;
  }
  let dark = 0;
  for (const r of g) for (const c of r) dark += c;
  return p + Math.floor(Math.abs((dark * 100) / (n * n) - 50) / 5) * 10;
}

export function qrMatrix(text) {
  const bytes = Array.from(new TextEncoder().encode(text));
  let ver = 1;
  while (ver <= 6 && bytes.length > SPEC[ver][0] - 2) ver++;
  if (ver > 6) throw new Error('Too long for a QR code');
  const [nData, nEc, nBlocks] = SPEC[ver];

  // data bits: mode, length, bytes, terminator, padding
  const bits = [];
  const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, 8);
  for (const b of bytes) put(b, 8);
  put(0, Math.min(4, nData * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let pad = 0xec; data.length < nData; pad ^= 0xec ^ 0x11) data.push(pad);

  // split into blocks, add error correction, interleave
  const size = nData / nBlocks, blocks = [], ecs = [];
  for (let b = 0; b < nBlocks; b++) {
    const blk = data.slice(b * size, (b + 1) * size);
    blocks.push(blk); ecs.push(rsEncode(blk, nEc));
  }
  const cw = [];
  for (let i = 0; i < size; i++) for (const blk of blocks) cw.push(blk[i]);
  for (let i = 0; i < nEc; i++) for (const ec of ecs) cw.push(ec[i]);

  const n = 17 + 4 * ver;
  const m = Array.from({ length: n }, () => new Array(n).fill(0));
  const fn = Array.from({ length: n }, () => new Array(n).fill(false));
  const setF = (x, y, dark) => { m[y][x] = dark ? 1 : 0; fn[y][x] = true; };

  // finder patterns with their separators
  for (const [fx, fy] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    for (let dy = -1; dy <= 7; dy++) for (let dx = -1; dx <= 7; dx++) {
      const x = fx + dx, y = fy + dy;
      if (x < 0 || y < 0 || x >= n || y >= n) continue;
      const d = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      setF(x, y, d !== 2 && d <= 3);
    }
  }
  // timing patterns
  for (let i = 8; i < n - 8; i++) { setF(i, 6, i % 2 === 0); setF(6, i, i % 2 === 0); }
  // alignment pattern (versions 2-6 have exactly one)
  if (ver >= 2) {
    const c = n - 7;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setF(c + dx, c + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  // reserve the format areas and place the dark module
  for (let i = 0; i < 9; i++) { if (!fn[8][i]) setF(i, 8, false); if (!fn[i][8]) setF(8, i, false); }
  for (let i = 0; i < 8; i++) { setF(n - 1 - i, 8, false); setF(8, n - 1 - i, false); }
  setF(8, n - 8, true);

  // data, in the standard zigzag from the bottom-right corner
  let k = 0;
  const total = cw.length * 8;
  for (let right = n - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? n - 1 - v : v;
      if (fn[y][x]) continue;
      m[y][x] = k < total ? (cw[k >>> 3] >>> (7 - (k & 7))) & 1 : 0;
      k++;
    }
  }

  // try all eight masks, keep the most readable
  let best = null;
  for (let mask = 0; mask < 8; mask++) {
    const g = m.map(row => row.slice());
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fn[y][x] && MASKS[mask](x, y)) g[y][x] ^= 1;
    drawFormat(g, n, mask);
    const score = penalty(g, n);
    if (!best || score < best.score) best = { g, score, mask };
  }
  return best.g;
}

export function qrSvg(text, margin = 4) {
  const g = qrMatrix(text), n = g.length, s = n + margin * 2;
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (g[y][x]) d += `M${x + margin} ${y + margin}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges" role="img" aria-label="QR code to join"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
