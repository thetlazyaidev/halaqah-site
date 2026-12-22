// Polygons and stars as SVG points. A file of its own, so that the garden's drawings do not hang on the theme files: a change of a theme
// would otherwise change the mark of the kept garden pictures (tools/preload.ps1, garden/kept.js) and have every phone paint them again.
const DEG = Math.PI / 180;
const pt = (x, y) => x.toFixed(2) + ',' + y.toFixed(2);

// A regular polygon (square, triangle, octagon...) as SVG points.
export const ngon = (cx, cy, sides, r, rot = 0) =>
  Array.from({ length: sides }, (_, i) => { const a = (rot + (i * 360) / sides) * DEG; return pt(cx + r * Math.cos(a), cy + r * Math.sin(a)); }).join(' ');

// A star with n points, outer radius r1 and inner radius r2.
export const starPts = (cx, cy, n, r1, r2, rot = -90) =>
  Array.from({ length: n * 2 }, (_, i) => { const a = (rot + (i * 180) / n) * DEG, r = i % 2 ? r2 : r1; return pt(cx + r * Math.cos(a), cy + r * Math.sin(a)); }).join(' ');
