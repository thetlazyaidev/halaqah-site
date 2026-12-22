// The palace as a solid building: where each of its walls stands in the ground plan, and how that looks from where we are.
// Every wall is painted once, flat (palace-parts.js), and lit by itself (palace-kit.js); here it is put in its place in space.
// So the hall stands before the side halls, one looks into the galleries and down on the roofs, and side walls come into view
// as one walks along the garden. x across, y up is minus, z towards us; z = FRONT is the foot of the terrace, where it meets the lawn:
// what lies there is drawn exactly as it was painted.
export const FRONT = 34, EYE = 303, FAR = 860;                             // FAR: how far away we are. EYE: how high we look from; it is the height the lawn is seen from ((366 - 152) / (0.527 * HOUSE_SCALE), model.js), so that the whole depth of the building lies on the ground and moves with it
export const sizeAt = z => FAR / (FAR + FRONT - z);
// a point of the building as it is seen: [x, y, size]. cx: where we stand, left or right of its middle
export const see = (x, y, z, cx) => { const f = sizeAt(z); return [cx + (x - cx) * f, (y + EYE) * f - EYE, f]; };
// Where we stand: exactly as far to the side as the garden says. The lawn, the paths and the paved court lean by this very measure
// (PX in scene.js), so the palace must not turn by any other, nor stop turning: else its walls and the floor under them part company,
// which shows wherever the picture is wide (a phone held sideways).
export const standing = off => off;
// the same for a whole upright plane: lays the canvas so that x, y are the plane's own
export const inPlane = (c, z, cx) => { const f = sizeAt(z); c.translate(cx * (1 - f), -EYE * (1 - f)); c.scale(f, f); };
// On the steps and in the court the depth is painted already (y > 0 is nearer to us); walking by, the nearer rows only slide further.
export const SLIDE = 1 / EYE;

// The ground plan. Right side; the left is its mirror.
// One front, and nothing slides behind anything: the side halls begin exactly where the great hall's slanting corner ends (side, cut), and the
// towers and the wings go on from them in the same line. (Earlier the side halls lay 34 farther back: walking by, the great hall slid
// over them, and they looked like another building.) hallIn, hallCol: the first and the last column of a side hall, hallOut: its end wall (wingA, wingCol, wingB: the same of a wing). towerX: the middle of a tower.
export const PLAN = { corner: 64, side: 86, cut: -26, back: -130, halls: -26, hallIn: 87, hallCol: 157, hallOut: 160.6, hallBack: -96, gallery: -52, wing: -26, wingIn: -50, wingBack: -76, wingA: 202, wingCol: 237.4, wingB: 240.6, tower: -28, towerX: 179, drum: -66, foot: -61, roofGarden: -50, recess: -36, vault: -9, roofRoom: -14, pav: -14, pavBack: -44 };

// Draws one painted wall. w: { cv, box: [x0, y0, x1, y1], res, z | a, b (its two ends in the plan) | round: { x, r, z } | slide }
export function place(c, w, cx) {
  const [x0, y0, x1, y1] = w.box, W = x1 - x0, H = y1 - y0, cv = w.cv;
  if (w.slide) {                                                         // (plain numbers, for the helper has to hand them over: { lean } | { by } | { steps, rise, y1 })
    const S = w.slide, part = (ya, yb, dx) => c.drawImage(cv, 0, (ya - y0) * w.res, W * w.res, (yb - ya) * w.res, x0 + dx, ya, W, yb - ya); c.save();
    if (S.steps) { part(-16, -15, 0); for (let i = 0; i < S.steps; i++) part(-15 + S.rise * i, -15 + S.rise * (i + 1), -cx * SLIDE * S.y1 * (i + 1) / S.steps); }
    else { if (S.lean) c.transform(1, 0, -cx * SLIDE, 1, 0, 0); else c.translate(-cx * SLIDE * S.by, 0); c.drawImage(cv, x0, y0, W, H); }
    c.restore(); return;
  }
  if (w.slope) { slope(c, w, cx); return; }
  if (!w.a && !w.round) { c.save(); inPlane(c, w.z, cx); c.drawImage(cv, x0, y0, W, H); c.restore(); return; }
  const lean = w.round ? 0 : Math.abs(sizeAt(w.a[1]) - sizeAt(w.b[1])) * H, n = w.round ? w.round.n || (w.round.r > 40 ? 12 : 9) : w.fine ? Math.max(2, Math.min(6, Math.ceil(lean / 1.5), Math.ceil(Math.abs(see(w.b[0], 0, w.b[1], cx)[0] - see(w.a[0], 0, w.a[1], cx)[0]) / 2.5))) : Math.max(1, Math.min(8, Math.ceil(lean / 3.6))), mid = (y0 + y1) / 2, R = w.round, at = u => (R ? [u, R.z + R.r * Math.sqrt(Math.max(0, 1 - ((u - R.x) / R.r) ** 2))] : [w.a[0] + (w.b[0] - w.a[0]) * (u - x0) / W, w.a[1] + (w.b[1] - w.a[1]) * (u - x0) / W]);
  let ua = x0, pa = at(ua), qa = see(pa[0], mid, pa[1], cx);
  if (!R) { const e = see(w.b[0], mid, w.b[1], cx); if (e[0] - qa[0] < (w.fine ? 0.9 : 0.2)) return; }   // it is turned away from us (an end wall seen edge on is left out too: only a hair of it would show)
  for (let i = 1; i <= n; i++) {
    const ub = R ? (i === n ? x1 : R.x - Math.cos(Math.PI * i / n) * Math.max(R.r, W / 2)) : x0 + W * i / n, pb = at(ub), qb = see(pb[0], mid, pb[1], cx), du = ub - ua;
    if (du > 0.01 && qb[0] > qa[0]) {
      const kx = (qb[0] - qa[0]) / du, f = (qa[2] + qb[2]) / 2, more = i < n ? Math.min(x1 - ub, 0.8 / Math.max(0.15, kx)) : 0;      // (each strip reaches a little under the next: no seams)
      c.save(); c.transform(kx, (qb[1] - qa[1]) / du, 0, f, qa[0], qa[1]); c.drawImage(cv, (ua - x0) * w.res, 0, (du + more) * w.res, H * w.res, 0, y0 - mid, du + more, H); c.restore();
    }
    ua = ub; qa = qb;
  }
}
// A roof's slope. Towards us: { y0, z0, y1, z1 }, from its eaves (y0) up to its top (y1), x as it is. To a side: { x0, y0, x1, y1, a, b },
// its eaves at x0 and its top at x1, the picture's left end at depth a and its right end at depth b.
function slope(c, w, cx) {
  const [bx0, by0, bx1, by1] = w.box, W = bx1 - bx0, H = by1 - by0, S = w.slope, r = w.res, cv = w.cv;
  if (S.x0 == null) {
    const n = Math.max(6, Math.min(18, Math.ceil(Math.abs(S.z1 - S.z0) / 4))), mid = (bx0 + bx1) / 2, at = y => { const u = (y - S.y0) / (S.y1 - S.y0), z = S.z0 + (S.z1 - S.z0) * u, f = sizeAt(z); return [f, (y + EYE) * f - EYE]; };
    for (let i = 0; i < n; i++) {
      const ya = by0 + H * i / n, yb = by0 + H * (i + 1) / n, p = at(ya), q = at(yb), f = (p[0] + q[0]) / 2; if (q[1] - p[1] < 0.02) continue;
      const h = yb - ya, more = i < n - 1 ? 0.3 : 0; c.save(); c.transform(f, 0, (mid - cx) * (q[0] - p[0]) / h, (q[1] - p[1]) / h, cx + (mid - cx) * p[0], p[1]); c.drawImage(cv, 0, (ya - by0) * r, W * r, (h + more) * r, bx0 - mid, 0, W, h + more); c.restore();
    }
    return;
  }
  const n = Math.max(3, Math.min(9, Math.ceil(Math.abs(S.b - S.a) / 14))), X = y => S.x0 + (S.x1 - S.x0) * (y - S.y0) / (S.y1 - S.y0), col = u => { const z = S.a + (S.b - S.a) * (u - bx0) / W; return [see(X(by0), by0, z, cx), see(X(by1), by1, z, cx)]; };
  let ua = bx0, A = col(ua);
  for (let i = 1; i <= n; i++) {
    const ub = bx0 + W * i / n, B = col(ub), du = ub - ua, tx = (B[0][0] - A[0][0] + B[1][0] - A[1][0]) / 2 / du, ty = (B[0][1] - A[0][1] + B[1][1] - A[1][1]) / 2 / du, vx = (A[1][0] - A[0][0] + B[1][0] - B[0][0]) / 2 / H, vy = (A[1][1] - A[0][1] + B[1][1] - B[0][1]) / 2 / H;
    if (tx * vy - ty * vx > 0.004) {                                      // (else it is turned away from us)
      const mx = (A[0][0] + A[1][0] + B[0][0] + B[1][0]) / 4, my = (A[0][1] + A[1][1] + B[0][1] + B[1][1]) / 4, more = i < n ? Math.min(bx1 - ub, 0.9) : 0;
      c.save(); c.transform(tx, ty, vx, vy, mx - tx * du / 2 - vx * H / 2, my - ty * du / 2 - vy * H / 2); c.drawImage(cv, (ua - bx0) * r, 0, (du + more) * r, H * r, 0, 0, du + more, H); c.restore();
    }
    ua = ub; A = B;
  }
}
// A dome on its ring: seen a little from above, its foot curves towards us. That is the same from wherever we stand, so it is
// made once for each look of the dome: s = its picture (palace-metal.js), m = { y, z, w, h }. Gives { cv, x0, y0, w, h } in units.
export function bent(s, m, old) {
  const { res, pad } = s, n = 16, W = m.w + pad * 2, high = m.h + pad * 2, r = m.w * 0.45, f = sizeAt(m.z), foot = (m.y + EYE) * f, dip = u => ((m.y + EYE) * sizeAt(m.z + r * Math.sqrt(Math.max(0, 1 - (u / (m.w / 2)) ** 2))) - foot) / f, more = dip(0);
  const cv = old && old.cv || document.createElement('canvas'), cw = Math.ceil(W * res), ch = Math.ceil((high + more) * res); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cw, ch); let ua = -W / 2;
  for (let i = 1; i <= n; i++) {
    const ub = -Math.cos(Math.PI * i / n) * W / 2, a = dip(ua), b = dip(ub), du = ub - ua, over = i < n ? Math.min(W / 2 - ub, 0.8) : 0;
    c.setTransform(res, 0, 0, res * (1 + (a + b) / 2 / m.h), (ua + W / 2) * res, 0); c.drawImage(s.cv, (ua + W / 2) * res, 0, (du + over) * res, high * res, 0, 0, du + over, high); ua = ub;
  }
  return { cv, x0: -W / 2, y0: -m.h - pad, w: cw / res, h: ch / res, at: s.drawn };
}
