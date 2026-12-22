// "Play together": instead of a leaderboard, every point any team earns lays tiles of one
// shared mosaic of eight-point stars and the crosses between them, in the theme's colours.
//
// The lesson switch is lesson.mosaic. While a halaqah runs, the leader's device publishes
// pub.mosaic = { per, shared }: the points one team could earn in the lesson, and the points
// that only one team can take (Top Answers taken in turns). The goal is 70% of what the room
// could earn, so a class that does well finishes the mosaic; points beyond it gild the tiles.
import { html, raw, arr } from './ui.js';
import { isGraded, worthOf, topAnswers } from './blocks.js';
import { closing } from './settings.js';
import { star, burst } from './icons.js';
import { buzzQuestions } from './buzzer.js';
import { t, tn } from './i18n.js';

export const SHARE = 0.7;

// ---------- how many points the lesson holds ----------

export function mosaicInfo(lesson) {
  if (!lesson || !lesson.mosaic) return null;
  let per = 0, shared = 0;
  arr(lesson.blocks).forEach((b, idx) => {
    if (!b) return;
    if (isGraded(b)) per += worthOf(lesson, idx);
    else if (b.type === 'top') {
      const pts = topAnswers(b).map(a => +a.points || 0).sort((x, y) => y - x);
      if (b.turns) shared += pts.reduce((s, p) => s + p, 0);
      else per += pts.slice(0, Math.max(1, +b.guesses || pts.length)).reduce((s, p) => s + p, 0);
    } else if (b.type === 'board') {
      for (const c of arr(b.cats)) for (const t of arr(c.tiles)) per += +(t && t.points) || 0;
    } else if (b.type === 'buzzer') { // a Buzzer round: each question's points go to one team at most
      const qs = buzzQuestions(b);
      shared += qs.length ? qs.reduce((s, q) => s + q.points, 0) : +b.points || 0;
    } else if (b.type !== 'short' && b.type !== 'poll' && +b.points > 0) shared += +b.points; // other scored rounds: count them once
  });
  return { per, shared, on: true };
}

export function mosaicGoal(mz, nTeams) {
  const n = Math.max(1, +(mz && mz.teams) || nTeams); // teams: how many were there when the lesson got going (host.js)
  const all = (+(mz && mz.per) || 0) * n + (+(mz && mz.shared) || 0);
  return all > 0 ? Math.max(10, Math.round(all * SHARE)) : 70 * n;
}

// ---------- the pattern ----------
// Eight-point stars on a square grid, touching point to point; the space between four stars is a
// cross, and the edges are closed with half and quarter crosses. Each piece is one tile.

const COLS = 6, ROWS = 4, U = 100, RO = 50, RI = 50 * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
const P = (x, y) => `${x.toFixed(1)},${y.toFixed(1)}`;
const at = (cx, cy, deg) => { const r = Math.round(deg / 22.5) % 2 ? RI : RO, a = (deg * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
const arc = (cx, cy, a0, a1) => { const out = []; for (let a = a0; a <= a1 + 0.01; a += 22.5) out.push(at(cx, cy, a)); return out; };
const sc = (i, j) => [i * U + U / 2, j * U + U / 2];

function build() {
  const tiles = [];
  const add = (kind, pts, cx, cy) => tiles.push({ kind, pts: pts.map(p => P(p[0], p[1])).join(' '), cx, cy });
  for (let i = 0; i < COLS; i++) for (let j = 0; j < ROWS; j++) { const [x, y] = sc(i, j); add('s', arc(x, y, 0, 337.5), x, y); }
  for (let i = 0; i < COLS - 1; i++) for (let j = 0; j < ROWS - 1; j++) {
    const [ax, ay] = sc(i, j);
    add('c', [...arc(ax, ay, 0, 67.5), ...arc(ax, ay + U, 270, 337.5), ...arc(ax + U, ay + U, 180, 247.5), ...arc(ax + U, ay, 90, 157.5)], ax + U / 2, ay + U / 2);
  }
  const W = COLS * U, H = ROWS * U;
  for (let i = 0; i < COLS - 1; i++) {
    const [ax, ay] = sc(i, 0), [bx, by] = sc(i, ROWS - 1);
    add('h', [...arc(ax, ay, 270, 360), ...arc(ax + U, ay, 202.5, 270)], ax + U / 2, U * 0.2);
    add('h', [...arc(bx, by, 0, 90), ...arc(bx + U, by, 90, 157.5)], bx + U / 2, H - U * 0.2);
  }
  for (let j = 0; j < ROWS - 1; j++) {
    const [ax, ay] = sc(0, j), [bx, by] = sc(COLS - 1, j);
    add('h', [...arc(ax, ay, 90, 180), ...arc(ax, ay + U, 180, 247.5)], U * 0.2, ay + U / 2);
    add('h', [...arc(bx, by + U, 270, 360), ...arc(bx, by, 0, 67.5)], W - U * 0.2, by + U / 2);
  }
  const corner = (i, j, a0, x, y) => { const [cx, cy] = sc(i, j); add('q', [...arc(cx, cy, a0, a0 + 90), [x, y]], (cx + x) / 2, (cy + y) / 2); };
  corner(0, 0, 180, 0, 0); corner(COLS - 1, 0, 270, W, 0); corner(0, ROWS - 1, 90, 0, H); corner(COLS - 1, ROWS - 1, 0, W, H);
  // Laid from the middle outwards, so even a few tiles look like the start of something.
  const mx = W / 2, my = H / 2;
  return tiles.map(t => ({ ...t, d: Math.hypot(t.cx - mx, (t.cy - my) * 1.15), a: Math.atan2(t.cy - my, t.cx - mx) }))
    .sort((x, y) => x.d - y.d || x.a - y.a);
}
const TILES = build();
export const TILE_COUNT = TILES.length;

// How far the room has got: points, tiles laid, tiles gilded, and the same just before the last answer.
export function mosaicState(mz, scores, teams, res) {
  const ids = Object.keys(teams || {}), N = TILES.length, goal = mosaicGoal(mz, ids.length);
  const total = Math.max(0, ids.reduce((s, id) => s + (+(scores || {})[id] || 0), 0));
  const delta = ids.reduce((s, id) => s + Math.max(0, +(res && res[id] && res[id].d) || 0), 0);
  const prev = Math.max(0, total - delta);
  const laid = x => Math.min(N, Math.floor((x / goal) * N + 1e-9));
  const gilt = x => (x > goal ? Math.min(N, Math.floor(((x - goal) / goal) * N + 1e-9)) : 0);
  return { N, goal, total, tiles: laid(total), was: laid(prev), gold: gilt(total), wasGold: gilt(prev), done: laid(total) >= N };
}

// Just the numbers, for the results page.
export function mosaicCount(mz, scores, nTeams) {
  const goal = mosaicGoal(mz, nTeams), total = Math.max(0, Object.values(scores || {}).reduce((s, v) => s + (+v || 0), 0));
  return { tiles: Math.min(TILES.length, Math.floor((total / goal) * TILES.length + 1e-9)), of: TILES.length };
}

const inlay = t => {
  const r = t.kind === 's' ? 20 : t.kind === 'c' ? 14 : 9;
  return `<polygon class="mz-gold ${t.kind === 's' ? 'on-s' : 'on-c'}" points="${Array.from({ length: 16 }, (_, k) => { const a = (k * 22.5 * Math.PI) / 180, rr = k % 2 ? r * 0.55 : r; return P(t.cx + rr * Math.cos(a), t.cy + rr * Math.sin(a)); }).join(' ')}"/>`;
};

// The mosaic as SVG. Newly laid tiles ease in one after another.
export function mosaicSvg(st, { animate = true } = {}) {
  const W = COLS * U, H = ROWS * U, pad = 14;
  const fresh = Math.max(0, st.tiles - st.was) + Math.max(0, st.gold - st.wasGold);
  const step = fresh ? Math.min(110, 2600 / fresh) : 0;
  let k = 0;
  const delay = () => `style="animation-delay:${Math.round(350 + k++ * step)}ms"`;
  let base = '', laid = '', gold = '';
  TILES.forEach((t, i) => {
    base += `<polygon class="mz-e" points="${t.pts}"/>`;
    if (i < st.tiles) laid += `<polygon class="mz-t ${t.kind === 's' ? 'mz-s' : 'mz-c'} ${animate && i >= st.was ? 'new' : ''}" ${animate && i >= st.was ? delay() : ''} points="${t.pts}"/>`;
  });
  TILES.forEach((t, i) => { if (i < st.gold) gold += animate && i >= st.wasGold ? inlay(t).replace('class="mz-gold', `${delay()} class="new mz-gold`) : inlay(t); });
  return raw(`<svg class="mz-svg ${st.done ? 'done' : ''}" viewBox="${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}" role="img" aria-label="${t('Mosaic: {n} of {all} tiles', { n: st.tiles, all: st.N })}">
    <rect class="mz-bed" x="0" y="0" width="${W}" height="${H}"/><rect class="mz-frame"x="${-pad / 2}" y="${-pad / 2}" width="${W + pad}" height="${H + pad}" rx="6"/>${base}${laid}${gold}</svg>`);
}

// ---------- the big screen ----------

export function mosaicBoard(m, p, shower) {
  const st = mosaicState(p.mosaic, p.scores, m.teams, p.last && p.last.res), end = !!p.ended;
  const line = st.done
    ? st.gold ? t('All {n} tiles laid, and {gold} inlaid with gold', { n: st.N, gold: st.gold }) : t('All {n} tiles laid', { n: st.N })
    : end ? t('Every point any team earned laid a tile') : t('Every point any team earns lays another tile');
  // "Our mosaic: 12 of 40 tiles", the number of tiles laid counting up in its own <b>.
  const count = t('Our mosaic: {n} of {all} tiles', { n: '{n}', all: st.N }).split('{n}').map((x, k) => (k ? html`<b data-count="${st.tiles}" data-from="${st.was}" data-keep>${st.tiles}</b>${x}` : x));
  return html`<div class="board mosaic ${end ? 'final' : ''}">
    ${end && st.done ? shower() : ''}
    <div class="board-in mz-in-wrap">
      <div class="board-ttl">${star()}<span>${st.done ? t('Our mosaic is complete') : count}</span></div>
      <p class="board-sub">${line}</p>
      <div class="mz-art">${mosaicSvg(st)}</div>
      ${end ? html`<p class="closing">${st.done ? t('Together you completed it.') : tn(st.tiles, 'Together you laid {n} tile.', 'Together you laid {n} tiles.')} <span dir="auto">${closing(m)}</span></p>` : ''}
    </div>
  </div>`;
}

// ---------- the phones ----------

export function mosaicPhone(p, teams, meta) {
  const st = mosaicState(p.mosaic, p.scores, teams, p.last && p.last.res), end = !!p.ended;
  const title = end ? closing(meta, 'Jazakum Allahu khayran') : t('Our mosaic: {n} of {all} tiles', { n: st.tiles, all: st.N });
  const sub = end ? (st.done ? t('Together you completed the mosaic: all {n} tiles.', { n: st.N }) : t('Together you laid {n} of {all} tiles.', { n: st.tiles, all: st.N }))
    : st.done ? t('The mosaic is complete. Points from now on inlay it with gold.') : t('Every point any team earns lays another tile. Eyes up.');
  return html`<section class="ph-stack ph-split" data-key="mosaic">
    <div class="ph-big">${end ? html`<span class="ph-cheer" data-key="cheer">${burst(16, 6)}</span>` : ''}<h2 ${end ? 'dir=auto' : ''}>${title}</h2><p class="hint">${sub}</p></div>
    <div class="ph-card mz-phone ph-side">${mosaicSvg(st)}</div>
  </section>`;
}
