// What moves at the water wheel (solids.js): the wooden wheel itself with its clay jars, the trestle that holds it, and the water.
// It is drawn each time, standing upright in the basin, and put in its place in space like the walls round it (palace-view.js).
import { TAU, clamp, smooth, back } from './plants.js';
import { see, inPlane } from './palace-view.js';

const X = -24, Y = -80, R = 66, N = 16, WATER = -8, LIP = -140;            // its middle and its size; the water in the basin; the channel
const WOOD = { walnut: ['#4a2f1b', '#7d5231', '#b07f4c', '#dcae78'], teal: ['#123f42', '#1f6467', '#3c9092', '#8cc7c4'], green: ['#1c3f25', '#2f6238', '#55905a', '#a4cba0'], blue: ['#1c3152', '#2f4d7c', '#5378ac', '#a8c0de'], red: ['#4e1a16', '#7f2e28', '#b1554a', '#e0a194'] };
const seg = (p, a, b) => clamp((p - a) / (b - a));

// one ring of the wheel with its spokes, about (0, 0)
function ring(c, w, far) {
  const [dark, mid, light, edge] = w, line = (lw, col) => { c.lineWidth = lw; c.strokeStyle = far ? dark : col; c.stroke(); };
  c.beginPath(); for (let i = 0; i < N; i++) { const a = i * TAU / N, b = a + TAU / N / 2, e = a + TAU / N; c.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); c.lineTo(Math.cos(b) * R * 0.92, Math.sin(b) * R * 0.92); c.lineTo(Math.cos(e) * 34, Math.sin(e) * 34); } line(1.7, mid);
  c.beginPath(); for (let i = 0; i < N; i++) { const a = i * TAU / N; c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.lineTo(Math.cos(a) * R, Math.sin(a) * R); } line(3.2, dark); line(2.3, mid); if (!far) { c.lineWidth = 0.7; c.strokeStyle = light; c.stroke(); }
  for (const [r, l] of [[R * 0.95, 5.6], [34, 3.8]]) { c.beginPath(); c.arc(0, 0, r, 0, TAU); line(l, dark); line(l * 0.74, mid); if (far) continue; c.lineWidth = l * 0.3; c.strokeStyle = light; c.beginPath(); c.arc(0, 0, r + l * 0.1, 0, TAU); c.stroke(); c.lineWidth = 0.5; c.strokeStyle = edge; c.beginPath(); c.arc(0, 0, r + l * 0.34, 0, TAU); c.stroke(); }
  if (!far) { c.fillStyle = '#d9a945'; c.beginPath(); for (let i = 0; i < N; i++) { const a = i * TAU / N; for (const r of [R * 0.95, 34]) { c.moveTo(Math.cos(a) * r + 1.1, Math.sin(a) * r); c.arc(Math.cos(a) * r, Math.sin(a) * r, 1.1, 0, TAU); } } c.fill(); }
}
// o = { part(n): how far part n is (0..1), t, cx, look, flow, e (the light) }
export function wheelLive(c, o) {
  const p3 = o.part(3), p4 = o.part(4), p5 = o.part(5), f = clamp(o.flow) * p5, wet = f > 0.03, t = o.t, cx = o.cx, w = WOOD[o.look && o.look.door] || WOOD.walnut; if (p3 <= 0) return;
  const A = c.globalAlpha, k = p3 < 1 ? back(seg(p3, 0, 0.8)) : 1, turn = p5 >= 1 && wet ? t * 0.32 : 0; c.lineCap = 'butt'; c.lineJoin = 'round';
  // nothing of it is seen below the water (or the floor of the dry basin)
  const L = [-106, 52], top = -260, y = p5 > 0 ? WATER : -1, P = [[L[0], 0], [L[1], 0], [L[1], -16], [L[0], -16]].map(([x, z]) => see(x, y, z, cx));
  const beam = (z, pts, lw) => { c.save(); inPlane(c, z, cx); c.beginPath(); pts.forEach(([x, v], i) => (i ? c.lineTo(x, v) : c.moveTo(x, v))); c.strokeStyle = w[0]; c.lineWidth = lw; c.stroke(); c.strokeStyle = w[1]; c.lineWidth = lw * 0.76; c.stroke(); c.strokeStyle = w[2]; c.lineWidth = lw * 0.24; c.stroke(); c.restore(); };
  const under = z => { const q = see(0, y, z, cx); c.beginPath(); c.rect(-400, top, 800, q[1] - top); c.clip(); };
  c.globalAlpha = A * seg(p3, 0.2, 0.7); c.save(); under(-18); beam(-18, [[X, Y], [-58, 2]], 5); beam(-18, [[X, Y], [10, 2]], 5); c.restore();
  const wheel = (z, far) => { c.save(); under(z); inPlane(c, z, cx); c.translate(X, Y); c.globalAlpha = A * Math.min(1, k * 3); c.scale(k, k); c.rotate(turn); if (far) ring(c, w, true); else { for (let i = 0; i < N; i++) { const a = i * TAU / N; c.save(); c.rotate(a); c.fillStyle = w[1]; c.fillRect(R - 2, -4.6, 10, 9.2); c.fillStyle = w[2]; c.fillRect(R - 2, -4.6, 10, 1.3); c.restore(); } ring(c, w, false); } c.restore(); };
  wheel(-13, true);
  // the boards between the two rings, and the axle
  c.save(); c.globalAlpha = A * Math.min(1, k * 3); under(-6); c.lineCap = 'butt'; for (let i = 0; i < N; i++) { const a = i * TAU / N + turn, x = X + Math.cos(a) * R * 0.97 * k, v = Y + Math.sin(a) * R * 0.97 * k, m = see(x, v, -13, cx), q = see(x, v, 0, cx); c.strokeStyle = w[0]; c.lineWidth = 3.6; c.beginPath(); c.moveTo(m[0], m[1]); c.lineTo(q[0], q[1]); c.stroke(); c.strokeStyle = w[2]; c.lineWidth = 1.6; c.stroke(); } c.restore();
  if (p4 > 0) { c.save(); under(-6); inPlane(c, -6, cx); c.translate(X, Y); c.rotate(turn);      // the clay jars, tied between the rings
    for (let i = 0; i < N; i++) { const j = p4 < 1 ? back(seg(p4, i * 0.04, 0.36 + i * 0.04)) : 1; if (j < 0.03) continue; c.save(); c.rotate((i + 0.5) * TAU / N); c.translate(R * 0.97, 0); c.scale(j, j); const g = c.createLinearGradient(-5, 0, 6, 0); g.addColorStop(0, '#8c4527'); g.addColorStop(0.6, '#c4714a'); g.addColorStop(1, '#e7a27a'); c.fillStyle = g; c.beginPath(); c.ellipse(0.5, 0, 4.8, 6.2, 0, 0, TAU); c.fill(); c.fillRect(-3.2, -8.8, 6.4, 3.8); c.fillStyle = '#d98d66'; c.fillRect(-4.2, -10, 8.4, 2); if (wet) { c.fillStyle = '#a9dbe9'; c.fillRect(-3.2, -9.6, 6.4, 1); } c.restore(); } c.restore(); }
  wheel(0, false);
  c.save(); c.globalAlpha = A * seg(p3, 0.2, 0.7); under(5); beam(5, [[X, Y], [-62, 2]], 6.4); beam(5, [[X, Y], [14, 2]], 6.4); beam(5, [[-49, -27], [1, -27]], 3.6); c.save(); inPlane(c, 6, cx); for (const [r, col] of [[8.4, w[0]], [6.6, w[2]], [3, '#d9a945'], [1.4, '#f6dd93']]) { c.fillStyle = col; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); } c.restore(); c.restore();
  if (!wet) { c.globalAlpha = A; return; }
  // the water: out of the jars into the channel, along it, from the tower's mouth into the bowl; rings and lights in the basin
  const day = 1 - 0.6 * o.e.night, pour = (a, b, c1, lw, n) => { c.lineCap = 'round'; for (const [q, col, dash] of [[1, `rgba(176,220,236,${0.8 * day})`, 0], [0.34, `rgba(255,255,255,${0.85 * day})`, 1]]) { c.strokeStyle = col; c.lineWidth = lw * q; if (dash) { c.setLineDash([6, 5]); c.lineDashOffset = -t * 58 - n; } c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(c1[0], c1[1], b[0], b[1]); c.stroke(); } c.setLineDash([]); c.lineCap = 'butt'; };
  c.globalAlpha = A * f;
  const j0 = see(X + 12, Y - R - 4, -8, cx), j1 = see(X + 20, LIP, -34, cx); pour(j0, j1, [j1[0], j0[1] - 1], 2.6, 0); const j2 = see(X + 4, Y - R - 6, -8, cx), j3 = see(X + 12, LIP, -34, cx); pour(j2, j3, [j3[0], j2[1] - 1], 1.6, 4);
  const q0 = see(84, -54, 9, cx), q1 = see(84, -14, 30, cx); pour(q0, q1, [q1[0], q0[1] + 2], 3.4, 2);
  c.fillStyle = `rgba(255,255,255,${0.8 * day})`; for (let i = 0; i < 7; i++) { const u = (t * 20 + i * 23) % 160, a = see(-106 + u, LIP, -38 - (i % 3) * 3, cx); c.fillRect(a[0], a[1], 5, 0.7); }
  { const b = see(84, -15, 30, cx); c.fillStyle = css([150, 206, 222], day); c.beginPath(); c.ellipse(b[0], b[1], 14.6, 2.7, 0, 0, TAU); c.fill(); for (let i = 0; i < 2; i++) { const u = (t * 0.9 + i / 2) % 1; c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - u) * day})`; c.lineWidth = 0.6; c.beginPath(); c.ellipse(b[0], b[1], 2 + 11 * u, 0.5 + 2 * u, 0, 0, TAU); c.stroke(); } }
  c.save(); c.beginPath(); [[-105, 31], [51, 31], [51, -19], [-105, -19]].forEach(([x, z], i) => { const a = see(x, WATER, z, cx); if (i) c.lineTo(a[0], a[1]); else c.moveTo(a[0], a[1]); }); c.closePath(); c.clip();
  for (let i = 0; i < 5; i++) { const u = (t * 0.3 + i / 5) % 1, a = see(X, WATER, 4, cx); c.strokeStyle = `rgba(255,255,255,${0.6 * (1 - u) * day})`; c.lineWidth = 0.8; c.beginPath(); c.ellipse(a[0], a[1], 12 + u * 62, 1.6 + u * 8, 0, 0, TAU); c.stroke(); }
  c.fillStyle = `rgba(255,255,255,${0.75 * day})`; for (let i = 0; i < 22; i++) { const u = (i * 0.618) % 1, v = (i * 0.381) % 1, a = see(-104 + ((u * 154 + t * (3 + 4 * v)) % 154), WATER, 28 - 46 * v, cx); c.globalAlpha = A * f * (0.2 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * (1.3 + u) + i * 2.1), 3)); c.fillRect(a[0], a[1], 3 + 4 * u, 0.6); }
  c.restore(); c.globalAlpha = A;
}
const css = (v, k) => `rgb(${v.map(n => Math.round(n * (0.4 + 0.6 * k)))})`;
export { smooth };
