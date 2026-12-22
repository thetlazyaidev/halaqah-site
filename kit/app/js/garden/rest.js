// How often the gardens are drawn (scene.js, lake.js). The pace is steady: a garden never slows down while somebody looks at it. A strong phone gets
// sixty pictures a second (and as many as its screen can while a finger moves the view), an old one thirty, evenly. What is saved is saved inside a
// picture: what has not changed is not painted again (the sky, the hills and the lawn are kept for a moment while the view stands still).
//   restPace(since, { calm, dozing, tour }) : milliseconds between two pictures: 0 = as often as the screen can, ASLEEP = none
//   wind(since, o)                          : how much still moves (1 .. 0), so that it comes to rest softly
//   createTurns({ draw, pace, wake })       : calls draw(at) at that pace; kick() wakes it at once
//   strength                                : is this an old phone? tired() when the pictures come too slowly; save(on) the student's own switch
export const ASLEEP = Infinity, FULL = 16.6, HALF = 33.3;
const Q = typeof location !== 'undefined' ? location.search : '', trial = /[?&]phone=1/.test(Q);      // (phone=1, for a test on a computer: as if it were a phone on its battery; pace=30: as if it were an old one)
const touch = trial || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches), N = typeof navigator !== 'undefined' ? navigator : {};
export const power = { plugged: false, low: false, knows: false };
try { if (navigator.getBattery) navigator.getBattery().then(b => { const look = () => { power.knows = true; power.plugged = b.charging && !trial; power.low = !b.charging && b.level < 0.15; }; look(); b.addEventListener('chargingchange', look); b.addEventListener('levelchange', look); }, () => { /* not told */ }); } catch (e) { /* not told */ }

const read = k => { try { return localStorage.getItem('halaqah-' + k); } catch (e) { return null; } }, keep = (k, v) => { try { if (v == null) localStorage.removeItem('halaqah-' + k); else localStorage.setItem('halaqah-' + k, v); } catch (e) { /* not kept */ } };
const today = () => Math.floor(Date.now() / 864e5);
export const strength = {                                                    // (what was found out holds for three days, then the phone may try again)
  weak: /[?&]pace=30/.test(Q) || (N.deviceMemory && N.deviceMemory <= 2) || (N.hardwareConcurrency && N.hardwareConcurrency <= 2) || today() - (+read('slow') || -99) < 3, saving: read('save') === '1',
  get half() { return this.weak || this.saving || power.low; }, tired() { this.weak = true; keep('slow', String(today())); }, save(on) { this.saving = !!on; keep('save', on ? '1' : null); },
};

// When it falls asleep: a phone that lies untouched on its battery for five minutes, a garden behind an open sheet after one; what hangs on a cable never does.
const bed = o => (o.tour ? ASLEEP : o.dozing ? 60000 : o.calm ? 12000 : (touch || power.knows) && !power.plugged ? 300000 : ASLEEP);
export const restPace = (since, o) => (since > bed(o) ? ASLEEP : o.calm ? 250 : o.dozing || strength.half ? HALF : FULL);
export const wind = (since, o) => { const left = bed(o) - since; return left > 6000 ? 1 : left < 0 ? 0 : left / 6000; };

// A picture on the screen's own beat, evenly: every one, every second one .. as the pace asks. Between slow pictures nothing runs, not even the beat.
const awake = new Set(); if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const f of awake) f(); });
export function createTurns({ draw, pace, wake }) {
  let raf = 0, wait = 0, on = false, slow = false, last = 0, seen = 0, gap = 16.7;
  const beat = at => {
    raf = 0; if (!on) return; const now = at > 0 ? at : performance.now(), was = slow, p = pace(); slow = false; const g = now - seen; seen = now; if (g > 3 && g < 40) gap += (g - gap) * (g < gap ? 0.3 : 0.03);
    if (was || p >= 40 || now - last >= p - gap * 0.5) { last = now; try { draw(now, was); } finally { next(); } } else next();
  };
  const next = () => { if (!on || raf || wait) return; const p = pace(); if (p < 40) raf = requestAnimationFrame(beat); else { slow = true; wait = setTimeout(() => { wait = 0; if (on && !raf) raf = requestAnimationFrame(beat); }, p === ASLEEP ? 60000 : p - 10); } };      // (asleep: one picture a minute, for the light of the day goes on)
  return { start() { if (!on) { on = true; if (wake) awake.add(wake); next(); } }, stop() { on = false; awake.delete(wake); cancelAnimationFrame(raf); clearTimeout(wait); raf = wait = 0; }, kick() { if (on && wait) { clearTimeout(wait); wait = 0; slow = false; raf = requestAnimationFrame(beat); } }, resting: () => !!wait };
}

// How many dots a picture may have: a hand's screen looks no sharper with more than this, and every dot costs.
export const PIXELS = touch ? 1.2e6 : 2.6e6;
// How fine this phone could draw last time: it starts there, and does not stutter again each time until it has found out.
export const remembered = { get(k) { return Math.max(0, Math.min(5, +read(k) || 0)); }, set(k, v) { keep(k, String(v)); } };