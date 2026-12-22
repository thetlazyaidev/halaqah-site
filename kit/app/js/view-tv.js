// The big screen page: open this on the laptop connected to the TV.
import { html, invalidate, nextSecond, glide, stepFor } from './ui.js';
import { db, scope } from './db.js';
import { applyTheme } from './themes.js';
import { icon } from './icons.js';
import { stage, stageLeave } from './stage.js';
import { keepAwake, awakeFor } from './awake.js';
import { wearSession } from './mytheme.js';
import { stayHome } from './view-home.js';
import { door } from './sure.js';
import { sayFollow, sayLeave } from './lesson-words.js';
import { t, showIn } from './i18n.js';

let S, sc, tick, gate = null; // gate: a "no halaqah" from the watch is made certain before it is said (sure.js door)
// the big screen makes no sound (signals buzz and glow on the phones only: signal.js)

export const joinHost = () => (location.host + location.pathname).replace(/index\.html$/, '').replace(/\/$/, '');
export const joinUrl = code => `${location.origin}${location.pathname}#/join/${code}`;

export function enter(code) {
  code = code.toUpperCase();
  S = { code, meta: undefined, pub: null, teams: {}, marks: 0, block: null };
  sc = scope();
  if (gate) gate.leave();
  gate = door({ db, path: `sessions/${code}/meta`, open: watchAll, none: () => metaSeen(null), draw: invalidate, shut: () => { sc.clear(); sayLeave(); } });      // (sayLeave: the next draw follows the lesson's words afresh)
  gate.start();
  document.addEventListener('visibilitychange', onShow);
}
function metaSeen(v) {
  if (!gate.said(v)) return;
  // The big screen speaks the halaqah's language (meta.lang, chosen by the teacher; none: English), whatever this computer chose for
  // itself (i18n.js showIn; the computer's own choice is kept and comes back on leave).
  S.meta = v; showIn(v ? v.lang || 'en' : null); if (v) applyTheme(v.theme, v.look); wearSession(S.code, v, 'big'); awakeFor(v, db.now()); invalidate();
}
// Everything the big screen listens to. Opened again as a whole when the database had refused it.
function watchAll() {
  const code = S.code;
  sc.watch('meta', `sessions/${code}/meta`, metaSeen);
  sc.watch('teams', `sessions/${code}/teams`, v => { S.teams = v || {}; invalidate(); });
  sc.watch('pub', `sessions/${code}/pub`, v => {
    S.pub = v;
    const id = (v && v.block && v.block.id) || null;
    if (id !== S.block) { S.block = id; S.marks = 0; }
    sc.watch('marks', id ? `sessions/${code}/marks/${id}` : null, m => { S.marks = m ? Object.keys(m).length : 0; invalidate(); });      // (nothing new while it is the same question)
    invalidate(); soon();
  });
}

export function leave() { gate.leave(); sc.clear(); sayLeave(); showIn(null); clearTimeout(tick); tick = 0; glide(); document.removeEventListener('visibilitychange', onShow); keepAwake(false); stageLeave(); }

// While a question runs, the screen is drawn again when the seconds shown change; the ring moves on in between (ui.js glide).
function soon() {
  clearTimeout(tick); tick = 0;
  const p = S.pub, now = db.now(), live = !!(p && p.step === 'live');
  // (nothing new nine seconds after the time was up: asked once whether the line still answers, db-firebase.js look)
  const still = live && p.endsAt && now >= p.endsAt && now < p.endsAt + 9000 ? p.endsAt + 9000 - now : Infinity;
  const ms = live ? Math.min(nextSecond(p.opensAt, now), nextSecond(p.endsAt, now), still) : Infinity;
  if (ms < Infinity) tick = setTimeout(() => { tick = 0; if (ms === still && db.look) db.look(); invalidate(); soon(); }, ms + 20);
  glide('.tv .timer.open', live && p.endsAt && now >= (p.opensAt || 0) && now < p.endsAt ? () => { const n = db.now(); return n < p.endsAt ? Math.max(0, Math.min(1, (p.endsAt - n) / Math.max(1, p.endsAt - p.opensAt))) : null; } : null, null, el => stepFor(el, p.endsAt - p.opensAt));
}
function onShow() { if (!document.hidden && S) { invalidate(); soon(); } }

export function view() {
  sayFollow(sc, S.code);      // the lesson's words in this browser's language: in English one test, nothing attached (lesson-words.js)
  if (gate.state === 'lost') return html`<div class="tv"><div class="tv-msg" data-key="lost"><h1>${t('Could not connect')}</h1><p>${t('Check the internet connection, then try again.')}</p><button class="btn primary" data-onclick="${() => gate.again()}">${t('Try again')}</button><a class="btn" href="#/" data-onclick="${stayHome}">${t('Back')}</a></div></div>`;
  if (S.meta === undefined) return html`<div class="tv"><div class="spinner"></div></div>`;
  if (!S.meta) return html`<div class="tv"><div class="tv-msg"><h1>${t('No halaqah is using the code {code}', { code: S.code })}</h1><a class="btn primary" href="#/" data-onclick="${stayHome}">${t('Back')}</a></div></div>`;
  return html`<div class="tv">
    ${stage({ title: S.meta.title, code: S.code, joinHost: joinHost(), joinUrl: joinUrl(S.code), autoNames: S.meta.autoNames, solo: S.meta.solo, hi: S.meta.hi, bye: S.meta.bye, byes: S.meta.byes, pub: S.pub, teams: S.teams, marks: S.marks })}
    <button class="tv-full" title="${t('Full screen')}" data-onclick="${() => { const el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen(); }}">${icon('expand')}</button>
  </div>`;
}
