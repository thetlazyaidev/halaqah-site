// Keeps this device's screen on while a halaqah is running on it, so the TV does not go dark
// and phones do not lock in the middle of a question. A browser that cannot do this is left alone.
let wanted = false, lock = null, asking = false, timer = 0;

async function grab() {
  if (!wanted || lock || asking || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
  asking = true;
  try {
    const l = await navigator.wakeLock.request('screen');
    if (!wanted) l.release().catch(() => {});
    else { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); }
  } catch { /* the device said no (a low battery, for one): carry on without it */ }
  asking = false;
}

// The browser lets go of the screen whenever the page is hidden, so ask again when it is back.
document.addEventListener('visibilitychange', grab);
document.addEventListener('pointerdown', grab);

// on: keep the screen awake. forMs: let go by itself after this long, in case nobody ends the halaqah.
export function keepAwake(on, forMs = 0) {
  clearTimeout(timer);
  wanted = !!on;
  if (!wanted) { if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } return; }
  if (forMs > 0) timer = setTimeout(() => keepAwake(false), Math.min(forMs, 2e9));
  grab();
}

// For a halaqah's pages: awake from the start until it is finished, and three hours at the most.
export function awakeFor(meta, now) {
  const left = meta && !meta.endedAt && !meta.rehearsal ? (meta.at || now) + 3 * 3600 * 1000 - now : 0;
  keepAwake(left > 0, left);
}
