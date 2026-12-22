// Signals: a buzz (on phones that can) and a soft visual pulse on the team phone when something
// changes in a live halaqah, so students learn the moments without looking. There is NO sound of any
// kind: no audio code lives here. iPhones cannot buzz from a web
// page, so the pulse is what they see. Nothing here ever throws: where vibration is blocked or
// missing, a signal simply does nothing more than the pulse.
//   signal(name)            one moment now (if this phone has signals switched on)
//   watchPhone(o)           compares each new pub with the last one and fires the moments that
//                           CHANGED: never on page load, a reconnect or a re-render
//   signalCard(pub, set)    the remote's "Buzz on phones" card; set(key, value) writes pub/sig/key
//   phoneQuiet(pub)         the student's own "Buzz on / Buzz off" button (kept on the device)
// The leader's choice lives at sessions/CODE/pub/sig/ph: 'buzz' (on, the default when missing) or 'off'.
// 'all' (from before, "buzz and sound") counts as 'buzz'. The old big-screen setting (tv) is ignored.
// 'off' stops the buzz and the pulse; the student's own button stops only the buzz on their phone.
// For testing, every fired moment is listed on window.__signals as { name, at, buzz, buzzed, pulse }
// (buzz: the settings allow it; buzzed: the phone was asked to vibrate; pulse: the pulse was shown).

import { html, raw, tip } from './ui.js';
import { isGraded, isActivity } from './blocks.js';
import { t } from './i18n.js';
import { tl } from './i18n-lead.js';

const MUTE_KEY = 'hl.sig.mute';
let on = true, buzzOn = true, touched = false;
const safe = fn => (...a) => { try { return fn(...a); } catch (e) { return undefined; } };

// Each moment's buzz (milliseconds on, off, on...) and how strong its pulse is (1 normal, 2 big).
const MOMENTS = {
  eyesUp:   { buzz: [140, 90, 140], pulse: 2 },           // double buzz
  eyesDown: { buzz: [30], pulse: 1 },
  question: { buzz: [250], pulse: 2 },                     // one long buzz
  timeUp:   { buzz: [40, 60, 40, 60, 40], pulse: 1 },      // a flutter
  right:    { buzz: [60, 50, 60, 50, 60], pulse: 2 },      // a happy triple
  wrong:    { buzz: [90], pulse: 1 },                      // one gentle buzz
  buzzOpen: { buzz: [40, 40, 220], pulse: 2 },
  first:    { buzz: [300, 80, 60], pulse: 2 },
  score:    { buzz: [70, 50, 70], pulse: 1 },
  end:      { buzz: [200, 100, 400], pulse: 2 },
};

function record(name, buzz, buzzed, pulse) {
  try { const w = window; (w.__signals = w.__signals || []).push({ name, at: Date.now(), buzz, buzzed, pulse }); if (w.__signals.length > 300) w.__signals.shift(); } catch (e) { /* nothing */ }
}

// The pulse: a soft glow around the edge of the phone's screen (css/signal.css), calm with "reduce motion".
let pulseEl = null;
function pulse(strength) {
  if (typeof document === 'undefined' || !document.body) return false;
  if (!pulseEl || !pulseEl.isConnected) { pulseEl = document.createElement('div'); pulseEl.className = 'sig-pulse'; pulseEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(pulseEl); }
  pulseEl.classList.remove('go', 'big');
  void pulseEl.offsetWidth; // start the animation again
  pulseEl.classList.add('go');
  if (strength > 1) pulseEl.classList.add('big');
  return true;
}

// One moment now, as far as this phone allows.
export const signal = safe(name => {
  const m = MOMENTS[name]; if (!m || !on) return;
  const canBuzz = buzzOn && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && hasTouched();
  let buzzed = false;
  if (canBuzz) { try { buzzed = navigator.vibrate(m.buzz) !== false; } catch (e) { buzzed = false; } }
  const shown = pulse(m.pulse);
  record(name, buzzOn, buzzed, shown);
});

// A short tick under the finger when a team picks or locks in an answer (no pulse: it is their own tap).
export const touch = safe(strong => {
  if (!buzzOn || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function' || !hasTouched()) return;
  navigator.vibrate(strong ? 24 : 12);
});

// A phone may buzz only after the page has been touched once.
function hasTouched() {
  try { if (navigator.userActivation) return navigator.userActivation.hasBeenActive || touched; } catch (e) { /* nothing */ }
  return touched;
}
if (typeof document !== 'undefined') for (const ev of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(ev, () => { touched = true; }, { capture: true, passive: true });

// ---------- settings ----------

const sigOf = pub => { const s = (pub && pub.sig) || {}; return { ph: s.ph === 'off' ? 'off' : 'buzz' }; };
export function quiet() { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch (e) { return false; } }
function setQuiet(v) { try { if (v) localStorage.setItem(MUTE_KEY, '1'); else localStorage.removeItem(MUTE_KEY); } catch (e) { /* nothing */ } }

function configure(pub) {
  on = sigOf(pub).ph !== 'off';
  buzzOn = on && !quiet();
}

// ---------- watching for changes ----------

// The timer of the question running now: [key, endsAt].
function timers(p, now) {
  const out = [], b = p && p.block;
  if (b && p.step === 'live' && p.endsAt && now >= (p.opensAt || 0)) out.push([`q:${b.id}:${p.tile || ''}:${p.endsAt}`, p.endsAt]);
  return out;
}

const blockKey = p => (p && p.block ? `${p.idx}:${p.block.id}:${p.tile || ''}` : '');
const isLive = p => !!(p && p.block && p.step === 'live');
const revealed = p => !!(p && p.block && p.step === 'reveal' && p.last && p.last.id === p.block.id);
const bzOf = p => (p && p.block && p.block.type === 'buzzer' && p.bz) || {};
// "Eyes up" on a phone: the leader's Eyes up switch, or a slide the phone does not show itself.
const eyes = (p, phoneSlides) => !!p && !p.tool && !p.ended && !p.board && (!!p.eyesUp
  || (!phoneSlides && ((p.idx == null ? -1 : p.idx)) >= 0 && !!p.block && !isActivity(p.block) && !['board', 'memorise', 'buzzer'].includes(p.block.type)));

// The phone. o = { now(), me(): this team's id or null before joining, answered(): already locked in, phoneSlides() }
export function watchPhone(o) {
  let prev = null, rightAt = 0;
  const armed = new Map();
  // Looked at when the question changes, when answers open, and 5 seconds before the end (a one-off timer, not a beat).
  let timer = 0;
  const check = safe(() => {
    clearTimeout(timer); timer = 0;
    if (!prev || !o.me()) return;
    const now = o.now(); let next = Infinity;
    for (const [key, endsAt] of timers(prev, now)) {
      const left = endsAt - now;
      if (!armed.has(key)) armed.set(key, left > 5500);
      else if (armed.get(key) && left <= 5000 && left > 0) { armed.set(key, false); if (!o.answered()) signal('timeUp'); }
      if (armed.get(key)) next = Math.min(next, left - 5000);
    }
    const p = prev; if (p.block && p.step === 'live' && p.endsAt && now < (p.opensAt || 0)) next = Math.min(next, p.opensAt - now);
    if (next < Infinity) timer = setTimeout(check, Math.max(0, next) + 20);
  });
  return {
    poke: check,      // (the team has just joined)
    see: safe(p => {
      configure(p);
      if (!p) return;
      const was = prev; prev = p; check();
      const me = o.me();
      if (!was || !me) return;
      const names = [];
      if (p.ended && !was.ended) names.push('end');
      if (revealed(p) && !(revealed(was) && was.block.id === p.block.id && blockKey(was) === blockKey(p))) {
        const r = p.last.res ? p.last.res[me] : null, graded = isGraded(p.block);
        if (r && (r.ok || r.d > 0 || r.n > 0)) names.push('right'); else if (graded) names.push('wrong');
      }
      const bz = bzOf(p), wbz = bzOf(was);
      if (bz.st === 'right' && bz.who === me && !(wbz.st === 'right' && wbz.who === me && wbz.i === bz.i)) names.push('right');
      if (bz.out && bz.out[me] && !(wbz.out && wbz.out[me])) names.push('wrong');
      if (bz.st === 'buzzed' && bz.who === me && !(wbz.st === 'buzzed' && wbz.who === me && wbz.i === bz.i)) names.push('first');
      const ps = !!(o.phoneSlides && o.phoneSlides()), up = eyes(p, ps), wasUp = eyes(was, ps);
      if (up && !wasUp) names.push('eyesUp');
      if (bz.st === 'open' && bz.open && bz.open !== wbz.open && !(bz.out && bz.out[me])) names.push('buzzOpen');
      if (isLive(p) && !(isLive(was) && blockKey(was) === blockKey(p))) names.push('question');
      const sc = +((p.scores || {})[me]) || 0, wsc = +((was.scores || {})[me]) || 0;
      if (sc > wsc) names.push('score');
      if (!up && wasUp) names.push('eyesDown');
      // One moment at a time: the most important. A score that comes with "right" is part of it.
      let name = names[0];
      if (name === 'right') rightAt = Date.now();
      else if (name === 'score' && Date.now() - rightAt < 4000) name = null;
      if (name) signal(name);
    }),
    stop: () => { clearTimeout(timer); timer = 0; prev = null; },
  };
}

// ---------- what people see ----------

const phoneIcon = off => raw(`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 17.5h2"/>${off ? '<path d="M3 3l18 18"/>' : '<path d="M3.5 9v6M20.5 9v6"/>'}</svg>`);

// The student's own switch, remembered on this phone.
export function phoneQuiet(pub) {
  if (sigOf(pub).ph === 'off') return '';
  const q = quiet();
  return html`<button class="btn sm ghost sig-me" aria-pressed="${q ? 'false' : 'true'}" title="${q ? t('Let this phone buzz again') : t('Stop this phone buzzing')}"
    data-onclick="${() => { setQuiet(!q); configure(pub); }}">${phoneIcon(q)} ${q ? t('Buzz off') : t('Buzz on')}</button>`;
}

// The remote's card. set(key, value) writes sessions/CODE/pub/sig/key.
export function signalCard(pub, set) {
  const s = sigOf(pub);
  const pick = (val, label) => html`<button class="btn sm ${s.ph === val ? 'on' : ''}" aria-pressed="${s.ph === val ? 'true' : 'false'}" data-onclick="${() => set('ph', val)}">${label}</button>`;
  return html`<section class="card rm-card sig-card">
    <div class="eyebrow">${phoneIcon(s.ph === 'off')} ${tl('Buzz on phones')}</div>
    <div class="team-btns">${pick('buzz', tl('On'))}${pick('off', tl('Off'))}</div>
    ${tip(tl('At each moment (a new question, Eyes up, time nearly up, right or wrong) the phones buzz and glow softly at the edges. There is no sound. iPhones cannot buzz from a web page, so they only glow. Each student can stop their own phone buzzing.'))}
  </section>`;
}
