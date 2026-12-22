// What a phone or a fridge of some years ago does not know yet: rounded boxes on a drawing.
for (const C of [typeof CanvasRenderingContext2D === 'function' ? CanvasRenderingContext2D : null, typeof OffscreenCanvasRenderingContext2D === 'function' ? OffscreenCanvasRenderingContext2D : null]) {
  if (C && !C.prototype.roundRect) C.prototype.roundRect = function (x, y, w, h, r) { r = Math.min(Math.abs(+r || 0), Math.abs(w) / 2, Math.abs(h) / 2); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
}
export const old = true;