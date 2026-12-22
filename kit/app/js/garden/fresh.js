// A phone may take back the memory of all pictures (while the app is in the background, or when memory runs short).
// Every kept picture is empty then. Files that keep pictures from one garden to the next say here how to forget them:
// onForget(fn). scene.js (createGarden) notices the loss, calls forget() and paints the garden again.
const list = [];
export const onForget = fn => { list.push(fn); };
export function forget() { for (const fn of list) { try { fn(); } catch (e) { /* the others still */ } } }
// Gives a picture's memory back at once, not when the browser gets round to it.
export function release(cv) { if (!cv) return; if (cv.close) cv.close(); else if (cv.width) cv.width = cv.height = 0; }

// A picture that is only there to be looked at: when it has gone empty, so have all the others.
let probe = null, eye = null;
export function watchPictures() {
  probe = document.createElement('canvas'); probe.width = probe.height = 300; const c = probe.getContext('2d'); if (c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 300, 300); }
}
export function picturesGone() {
  if (!probe) { watchPictures(); return false; }
  try {
    if (!eye) { const cv = document.createElement('canvas'); cv.width = cv.height = 1; eye = cv.getContext('2d', { willReadFrequently: true }); }
    eye.clearRect(0, 0, 1, 1); eye.drawImage(probe, 100, 100, 100, 100, 0, 0, 1, 1); return eye.getImageData(0, 0, 1, 1).data[3] < 128;
  } catch (e) { return false; }
}