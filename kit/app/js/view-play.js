// The team phone: join, answer, ask a question. One phone per team.
import { html, raw, invalidate, arr, QUIET, nextSecond, glide } from './ui.js';
import { db, scope, query } from './db.js';
import { applyTheme, rosette } from './themes.js';
import { icon, chip, shape, emblem, burst, star, EMBLEM_KEYS, TEAM_COLORS, closeX } from './icons.js';
import { TYPES, isActivity, blankParts, optionTexts, optLook } from './blocks.js';
import { ranking } from './stage.js';
import { imgSrc } from './images.js';
import { spotInput, spotResult } from './spot.js';
import { cluePhone } from './clues.js';
import { keepAwake, awakeFor } from './awake.js';
import { toolPhone } from './tools.js';
import { cloudInput, cloudSent, cloudResult, CLOUD_LEN } from './cloud.js';
import { memPhone } from './memorise.js';
import { mosaicPhone } from './mosaic.js';
import { closing } from './settings.js';
import { turnsPhone } from './top-turns.js';
import { buzzerPhone } from './buzzer.js';
import { wearSession } from './mytheme.js';
import { stayHome } from './view-home.js';
import { door } from './sure.js';
import { watchPhone, phoneQuiet, touch } from './signal.js';
import { t, tn, lang, hasFile } from './i18n.js';
import { langButton, langSheet, readOffers } from './lang-button.js';
import { lettersButton } from './pages.js';
import { startFit, stopFit, fitSoon, fitClass, fitStyle } from './phone-fit.js';      // every screen fits the phone
import { lwPub, sayFollow, sayLeave, asWritten } from './lesson-words.js';
// A team's own tap on an answer is felt at once: a light tick for picking, a firmer one for locking in.
if (typeof document !== 'undefined') document.addEventListener('click', e => {
  if (document.documentElement.dataset.view !== 'play' || !e.target || !e.target.closest) return;
  const el = e.target.closest('.ph-opt, .ph-it, .sp-p, .phone .btn.primary.big, .phone .ph-main .btn');
  if (el && !el.disabled && !el.matches('.ph-opt.sel')) touch(el.matches('.btn.primary.big'));      // (the answer already chosen: a tap on it changes nothing, so nothing answers)
}, { capture: true, passive: true });
let sig = null; // signal.js: a buzz and a soft glow when something changes (no sound)

let S, sc, tick, gate = null; // gate: a "no halaqah" from the watch is made certain before it is said (sure.js door)
const me = () => db.uid();
const base = () => `sessions/${S.code}`;
// The slides on this phone: when the teacher shows them on every phone; else as this phone chose itself ("Show the slides here",
// "Hide the slides": '1' or '0', kept for this lesson only, on this phone only); and while it chose nothing, by itself when this
// page's language is not the big screen's (meta.lang; none: English). Worked out anew at every draw, so a
// change of either language is followed; nothing listens or runs for it.
const OWN = code => `hl.slides.${code}`;
const ownSlides = code => { try { const v = sessionStorage.getItem(OWN(code)); return v === '1' ? true : v === '0' ? false : null; } catch { return null; } };
const otherLang = m => lang() !== (m.lang && hasFile(m.lang) ? m.lang : 'en');      // (a language with no file: the big screen is in English, i18n.js showIn)
const slidesHere = () => !!(S && S.meta && (S.meta.phoneSlides || (S.mine === null ? otherLang(S.meta) : S.mine)));
function mine(on) { S.mine = on; try { sessionStorage.setItem(OWN(S.code), on ? '1' : '0'); } catch { /* only for now */ } }

export function enter(code) {
  code = code.toUpperCase();
  S = { code, meta: undefined, pub: null, team: undefined, teams: {}, ans: null, block: null, pick: null, draft: '', busy: false,
        kept: undefined, lost: null, form: { name: '', e: null, c: null, err: '' }, ask: null, sure: null, wish: null, wished: '', toast: '', askedAt: 0, rose: '', calm: false, mine: ownSlides(code) };
  sc = scope();
  readOffers();      // the language button on the first screen, when the teacher offers another language (lang-button.js)
  if (sig) sig.stop();
  sig = watchPhone({ now: () => db.now(), me: () => (S.team ? me() : null), answered: () => !!S.ans, phoneSlides: slidesHere });
  if (gate) gate.leave();
  gate = door({ db, path: `${base()}/meta`, open: watchAll, none: () => metaSeen(null), draw: invalidate, shut: () => { sc.clear(); sayLeave(); } });      // (sayLeave: the next draw follows the lesson's words afresh)
  gate.start(); startFit();
  document.addEventListener('visibilitychange', onShow);
}
function metaSeen(v) { if (!gate.said(v)) return; S.meta = v; if (v) applyTheme(v.theme, v.look); wearSession(S.code, v, 'small'); stay(); if (v && !S.rose) checkIn(); if (v && S.team === null) comeBack(); invalidate(); }
// Everything this phone listens to. Opened again as a whole when the database had refused it (then S still holds what was there).
function watchAll() {
  sc.watch('meta', `${base()}/meta`, metaSeen);
  sc.watch('teams', `${base()}/teams`, v => { S.teams = v || {}; invalidate(); });
  sc.watch('team', `${base()}/teams/${me()}`, v => {
    S.team = v;
    const auto = query.get('auto');
    if (!v && auto && S.meta) joinAs(auto); else if (!v) comeBack();
    if (sig) sig.poke(); if (v) sendKept(); followWish(); invalidate(); soon();
  });
  sc.watch('pub', `${base()}/pub`, v => {
    // "Run this again" on the remote: the same question starts afresh, without the choices of the last time.
    if (v && v.step === 'ready' && S.pub && S.pub.step === 'reveal') { S.pick = null; S.draft = ''; S.selfSent = null; }
    S.pub = v;
    if (sig) sig.see(v);
    const id = (v && v.block && v.block.id) || null;
    if (id !== S.block) {
      S.block = id; S.ans = id ? undefined : null; S.pick = null; S.draft = ''; S.busy = false; S.selfSent = null; S.lost = null;
    }
    if (S.kept === undefined) bringBack();
    sc.watch('ans', id ? `${base()}/answers/${id}/${me()}` : null, a => { S.ans = a || null; sendKept(); invalidate(); });      // (nothing new while it is the same question)
    followWish(); timeUp(); stay(); invalidate(); soon();
  });
}

export function leave() { stopFit(); gate.leave(); sc.clear(); sayLeave(); clearTimeout(tick); tick = 0; clearTimeout(wishAt); glide(); document.removeEventListener('visibilitychange', onShow); keepAwake(false); if (sig) { sig.stop(); sig = null; } }

// What the team has put in for the question that runs is kept in this tab (sessionStorage), so that a page loaded afresh (a phone
// that put it away while it was locked, a pull downwards) still has it; an answer locked in while there was no connection, which only
// the page's memory held, is sent again. Only for the same opening of the same question: `run` below.
const KEPT = 'hl.answer';
const run = p => `${S.code}|${p.block.id}|${p.opensAt || 0}|${p.clue ? p.clue.k : ''}`;
let written = '';
function keepSoFar(p, sent) {
  const s = JSON.stringify({ run: run(p), pick: S.pick, draft: S.draft, sent: sent === undefined ? null : { v: sent } });
  if (s !== written) { written = s; try { sessionStorage.setItem(KEPT, s); } catch { /* only for now */ } }
}
function bringBack() {
  const p = S.pub; S.kept = null;
  if (!p || p.step !== 'live' || !p.block || !isActivity(p.block)) return;
  try {
    const k = JSON.parse(sessionStorage.getItem(KEPT) || 'null');
    if (k && k.run === run(p)) { S.pick = k.pick == null ? null : k.pick; if (k.draft != null) S.draft = k.draft; S.kept = k; }
  } catch { /* nothing kept */ }
}
function sendKept() {
  const k = S.kept, p = S.pub; if (!k || !k.sent || S.ans === undefined || !S.team) return;
  S.kept = null;
  if (!S.ans && p && p.step === 'live' && p.block && run(p) === k.run) send(p.block, k.sent.v).catch(err => console.warn(err));
}

// While a question runs, the phone is drawn again when the seconds shown change, and the time bar moves on in between (ui.js glide).
// For a few seconds after the time is up, what the team had is tried again four times a second until it is in (timeUp).
function soon() {
  clearTimeout(tick); tick = 0;
  const p = S.pub, now = db.now(), live = !!(p && p.step === 'live');
  const draw = live ? Math.min(nextSecond(p.opensAt, now), nextSecond(p.endsAt, now)) : Infinity;
  const late = live && p.endsAt && now >= p.endsAt && now < p.endsAt + 4000 ? 250 : Infinity;
  const still = live && p.endsAt && now >= p.endsAt + 4000 && now < p.endsAt + 9000 ? p.endsAt + 9000 - now : Infinity, ms = Math.min(draw, late, still);      // (still nothing new long after the end: does the line answer? db.look)
  if (ms < Infinity) tick = setTimeout(() => { tick = 0; if (still < Infinity && db.look) db.look(); timeUp(); if (draw <= late && !document.hidden) invalidate(); soon(); }, ms + 20);
  glide('.ph-bar', live && p.endsAt && now >= (p.opensAt || 0) && now < p.endsAt ? () => { const n = db.now(); return n < p.endsAt ? Math.max(0, Math.min(1, (p.endsAt - n) / Math.max(1, p.endsAt - p.opensAt))) : null; } : null);
}
function onShow() { if (!document.hidden && S) { invalidate(); soon(); } }
// The phone's screen is kept on only while there is something to do on it: a question ready or running, or a tool on the
// phones (and three hours at the most, awake.js). In between it may dim, slides on the phone included.
function stay() {
  const p = S.pub, m = S.meta;
  const busy = !!(p && (p.tool || (p.block && (p.step === 'ready' || p.step === 'live'))));
  if (busy) awakeFor(m, db.now()); else keepAwake(false);
}

// ---------- the halaqah rose ----------
// A student of the class who opens this lesson on their own phone while signed in is marked as having
// come that day, by themself: classroom/came/UID/DAY = CODE, DAY being the day the teacher started the
// lesson (meta.day). The rules allow it only for a real lesson of that day, started less than 12 hours
// ago, once per day (database.rules.json). The rose bush itself is planted on their page (hub.js).
// S.rose: '' not known yet, 'out' not signed in, 'no' not a student (or an old lesson), 'in' marked, 'fail'.
const HALF_DAY = 12 * 3600 * 1000;
async function checkIn() {
  const mine = S, m = S.meta;
  S.rose = 'wait';
  try {
    if (!db.auth || !db.auth.signedIn()) { mine.rose = 'out'; return; }
    if ((db.auth.leader && db.auth.leader()) || !m || !m.day || m.rehearsal || !(db.now() - (+m.at || 0) < HALF_DAY)) { mine.rose = 'no'; return; }
    const uid = me();
    if (!(await db.get(`classroom/students/${uid}`))) { mine.rose = 'no'; return; }
    const had = await db.get(`classroom/came/${uid}/${m.day}`);
    if (had == null) await db.set(`classroom/came/${uid}/${m.day}`, mine.code);
    mine.rose = 'in';
  } catch (err) { console.warn('check-in', err); mine.rose = 'fail'; }
  finally { if (mine === S) invalidate(); }
}

// "My team already has a phone": checked in, nothing to set up.
function calmScreen() {
  return html`<div class="phone"><main class="ph-main">
    <section class="ph-big ph-calm" data-key="calm">${starMark()}<h2>${t('You are checked in')}</h2>
      <p class="hint">${t('Put your phone away and enjoy the halaqah. A rose bush for coming is waiting in your garden.')}</p>
      <button class="btn sm ghost" data-onclick="${() => { S.calm = false; }}">${t('Set up a team on this phone instead')}</button></section>
  </main></div>`;
}
function roseLine() {
  if (S.rose === 'out') return html`<p class="ph-rose quiet">${t('Sign in to your student page on this phone, and coming to the halaqah brings a rose bush to your garden.')}</p>`;
  if (S.rose === 'in') return html`<div class="ph-rose"><p>${icon('check')} ${t('You are checked in: a rose bush for coming to the halaqah is waiting in your garden.')}</p>
    <button class="btn" data-onclick="${() => { S.calm = true; }}">${t('My team already has a phone')}</button></div>`;
  if (S.rose === 'fail') return html`<div class="ph-rose"><p class="quiet">${t('Your check-in could not be saved yet.')}</p>
    <button class="btn sm" data-onclick="${() => checkIn()}">${t('Try again')}</button></div>`;
  return '';
}

// ---------- joining ----------

function taken(kind) { return new Set(Object.entries(S.teams).filter(([id]) => id !== me()).map(([, t]) => t[kind])); }

async function joinAs(name) {
  // Rehearsal teams join at the same moment, so their look comes from the name, not from who is already in.
  const h = [...name].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  await db.set(`${base()}/teams/${me()}`, { name, e: EMBLEM_KEYS[h % EMBLEM_KEYS.length], c: h % TEAM_COLORS.length, at: db.now() });
}

// A name as it can be seen: without the invisible signs that would leave it empty on the big screen or turn the words after it round
// (the joiners that Persian, Hindi and some emoji need stay).
const seen = s => String(s).replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();

// The team this phone is, kept on the phone (localStorage) with a secret that only this phone and the halaqah know (sessions/CODE/keys).
// When the phone goes on under another sign-in (a student signs in or out during the halaqah), it is the same team: it comes back
// with its name, emblem and colour, shows the secret, and the remote gives it all it had (host.js moveTeam). Nothing to press.
const TEAM = 'hl.team';
function keepTeam(rec) {
  let key = ''; const had = kept();
  if (had && had.code === S.code && had.uid === me()) return;
  try { const a = new Uint8Array(12); crypto.getRandomValues(a); key = [...a].map(x => x.toString(16).padStart(2, '0')).join(''); localStorage.setItem(TEAM, JSON.stringify({ code: S.code, uid: me(), key, name: rec.name, e: rec.e, c: rec.c })); } catch { return; }
  db.set(`${base()}/keys/${me()}`, key).catch(() => {});
}
const kept = () => { try { return JSON.parse(localStorage.getItem(TEAM) || 'null'); } catch { return null; } };
let coming = false;
async function comeBack() {
  const k = kept();
  if (coming || !S.meta || S.team || query.get('auto') || !k || k.code !== S.code || k.uid === me() || !k.key || !k.name) return;
  coming = true;
  const mine = S, rec = { name: k.name, e: k.e, c: k.c, at: db.now() }, at = `${base()}/teams/${me()}`;
  try {
    const teams = (await db.get(`${base()}/teams`)) || {};
    if (mine !== S || S.team || !teams[k.uid]) return;      // (the teacher took that team out meanwhile: the form, as for anyone)
    await db.set(at, { ...rec, was: k.uid, key: k.key });
    if (mine === S) keepTeam(rec);
  } catch (err) { console.warn('come back', err); }
  finally { coming = false; }
}

async function join() {
  const f = S.form, name = seen(f.name);
  if (name.length < 2 || !/[\p{L}\p{N}\p{S}\p{P}]/u.test(name)) { f.err = S.meta.solo ? t('Type your name.') : t('Type a team name.'); return; }
  S.busy = true; invalidate();
  try { const rec = { name: name.slice(0, 20), e: f.e, c: f.c, at: db.now() }; await db.set(`${base()}/teams/${me()}`, rec); keepTeam(rec); }
  catch (err) { console.warn('join', err); f.err = t('That did not work. Try again.'); }
  finally { S.busy = false; }
}

function joinForm() {
  const f = S.form, solo = S.meta.solo;
  const usedE = taken('e'), usedC = taken('c');
  // Until the team chooses for itself, it is offered an emblem and a colour that nobody has taken,
  // and the offer moves on if another team takes it first. The starting offer differs from phone
  // to phone, so teams that set up at the same moment do not all look the same.
  const h = [...String(me())].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const offer = (all, used, n) => { const free = all.filter(x => !used.has(x)); return free.length ? free[n % free.length] : all[n % all.length]; };
  if (!f.pickedE && (f.e == null || usedE.has(f.e))) f.e = offer(EMBLEM_KEYS, usedE, h);
  if (!f.pickedC && (f.c == null || usedC.has(f.c))) f.c = offer(TEAM_COLORS.map((_, i) => i), usedC, h >>> 5);
  // "Aa" (larger letters) and the language button, when a language is offered, sit on the heading's line, at its end
  return html`<form class="ph-card join" data-key="join" data-onsubmit="${join}">
    <div class="join-top"><h2>${solo ? t('Join in') : t('Set up your team')}</h2>${lettersButton()}${langButton()}</div>
    <label class="fld"><span class="fld-l">${solo ? t('Your name') : t('Team name')}</span>
      <input type="text" dir="auto" maxlength="20" autocomplete="off" placeholder="${solo ? t('Your name') : t('Agree on a name together')}" value="${f.name}" data-oninput="${e => { f.name = e.target.value; f.err = ''; }}" data-autofocus></label>
    <div class="fld"><span class="fld-l">${t('Emblem')}</span>
      <div class="emb-grid">${EMBLEM_KEYS.map(k => html`<button type="button" class="emb ${f.e === k ? 'sel' : ''}" style="--c:${TEAM_COLORS[f.c]}" aria-label="${k}" data-onclick="${() => { f.e = k; f.pickedE = true; }}">${emblem(k)}</button>`)}</div></div>
    <div class="fld"><span class="fld-l">${t('Colour')}</span>
      <div class="col-row">${TEAM_COLORS.map((c, i) => html`<button type="button" class="col ${f.c === i ? 'sel' : ''} ${usedC.has(i) ? 'taken' : ''}" style="--c:${c}" aria-label="${t('Colour {n}', { n: i + 1 })}" data-onclick="${() => { f.c = i; f.pickedC = true; }}"></button>`)}</div></div>
    ${f.err ? html`<p class="err">${f.err}</p>` : ''}
    <button class="btn primary big" type="submit" ${S.busy ? 'disabled' : ''}>${t('Join')}</button>
  </form>`;
}

// ---------- screens ----------

// What kind of question it is (blocks.js TYPES holds the same names in English, for every screen; the phone's own words are here).
const KIND = {
  choice: () => t('Multiple choice'), truefalse: () => t('True or false'), blank: () => t('Fill in the blank'), match: () => t('Matching'),
  order: () => t('Put in order'), guess: () => t('Closest guess'), short: () => t('Short answer'), poll: () => t('Poll'), top: () => t('Top Answers'),
  cloud: () => t('Word cloud'), clues: () => t('Clue by clue'), spot: () => t('Find it on the picture'),
};
const kindOf = type => (KIND[type] ? KIND[type]() : TYPES[type].label);
// The answers to tap: True and False are the site's own words; every other answer is the teacher's.
const optsOf = b => (b.type === 'truefalse' ? [t('True'), t('False')] : optionTexts(b));
// A sentence with numbers in bold wherever the language puts them: '{n}' and the like are kept by t() and filled here.
// (a name in `plain` is filled as it is, not in bold; filled after splitting, so a name typed with braces stays as typed)
const bold = (s, v, plain) => s.split(/\{(\w+)\}/).map((x, i) => (i % 2 ? (plain && x in plain ? plain[x] : html`<b>${v[x]}</b>`) : x));
const pts = d => tn(d, '+{n} point', '+{n} points');
const big =(key, mark, title, sub) => html`<section class="ph-big" data-key="${key}">${mark}<h2>${title}</h2>${sub ? html`<p class="hint">${sub}</p>` : ''}</section>`;
const starMark = () => html`<div class="starmark">${raw(rosette())}</div>`;

function lobby() {
  const waitingName = !S.meta.autoNames && !(S.pub && S.pub.names && S.pub.names[me()]);
  // Who else has arrived: emblems only, because the names wait for the teacher.
  const ids = Object.keys(S.teams).sort((a, b) => (S.teams[a].at || 0) - (S.teams[b].at || 0)), n = ids.length;
  // "3 teams in so far", with the number in bold wherever the language puts it ({n} is kept and split there)
  const [pre, post] = (S.meta.solo ? t('{n} in so far', { n: '{n}' }) : tn(n, '{n} team in so far', '{n} teams in so far', { n: '{n}' })).split('{n}');
  return html`<section class="ph-big" data-key="lobby">${starMark()}<h2>${t('You are in')}</h2>${waitingName
    ? html`<p class="hint">${t('Your name will show on the big screen once the teacher approves it.')}</p>`
    : S.meta.hi ? html`<p class="hint" dir="auto">${S.meta.hi}</p>` : html`<p class="hint">${t('Watch the big screen. The halaqah will start soon.')}</p>`}
    <div class="ph-in"><div class="ph-in-row" aria-hidden="true">${ids.slice(-12).map(id => html`<span class="${id === me() ? 'me' : ''}" data-key="${id}">${chip(S.teams[id])}</span>`)}</div>
      <p class="hint">${pre}<b data-key="n${n}">${n}</b>${post || ''}</p></div></section>`;
}

// A slide on the phone. With the slides on this phone: the slide alone, no "Eyes up". Without: "Eyes up",
// and a quiet way to have the slides here, for whoever cannot see the big screen well.
function listen(b) {
  const lf = b.listen ? html`<div class="ph-card listen"><div class="eyebrow">${icon('listen')} ${t('Listen for')}</div><p dir="auto">${b.listen}</p></div>` : '';
  if (slidesHere()) return html`<section class="ph-big" data-key="listen-${b.id}">${phoneSlide(b)}${lf}${ownButton('the slides')}</section>`;
  return html`<section class="ph-big" data-key="listen-${b.id}">
    ${starMark()}<h2>${t('Big screen')}</h2>
    ${lf || html`<p class="hint">${t('Listen along.')}</p>`}
    ${ownButton('the slides')}
  </section>`;
}
// "Show the slides here" / "Hide the slides" (for Memorise: the words). The same choice for both, kept for this lesson on this phone.
// Nothing to choose when the teacher shows the slides on every phone. A phone that shows them by itself (its language) can hide them.
function ownButton(what) {
  if (S.meta.phoneSlides) return '';
  const words = what === 'the words';
  return slidesHere() ? html`<button type="button" class="btn sm ghost ph-own" data-onclick="${() => mine(false)}">${words ? t('Hide the words') : t('Hide the slides')}</button>`
    : html`<button type="button" class="btn sm ghost ph-own" data-onclick="${() => mine(true)}">${icon('eye')} ${words ? t('Show the words here') : t('Show the slides here')}</button>`;
}

function phoneSlide(b) {
  if (b.type === 'title') return html`<div class="ph-card slide"><h2 dir="auto">${b.title}</h2>${b.subtitle ? html`<p dir="auto">${b.subtitle}</p>` : ''}</div>`;
  if (b.type === 'ayah') return html`<div class="ph-card slide">${b.arabic ? html`<p class="arabic" dir="rtl" lang="ar">${b.arabic}</p>` : ''}${b.translation ? html`<p>${b.translation}</p>` : ''}${b.reference ? html`<p class="hint">${b.reference}</p>` : ''}</div>`;
  const src = imgSrc(b.image);
  return html`<div class="ph-card slide ${src ? 'pic' : ''}">${b.heading ? html`<h2 dir="auto">${b.heading}</h2>` : ''}${src ? html`<img src="${src}" alt="">` : ''}
    ${String(b.body || '').split('\n').filter(l => l.trim()).map(l => html`<p dir="auto">${l.replace(/^\s*[-•*]\s*/, '')}</p>`)}</div>`;
}

function question(b) {
  if (b.type !== 'blank') return html`<h2 class="ph-q" dir="auto">${b.question}</h2>`;
  const [before, after] = blankParts(b.sentence);
  return html`<h2 class="ph-q" dir="auto">${before}<span class="blank">${raw('&nbsp;')}</span>${after}</h2>`;
}

// Clue by clue: one try with every clue, until the team has it.
const clueRes = () => { const c = S.pub && S.pub.clue; return (c && c.res && c.res[me()]) || null; };
const again = b => b.type === 'clues' && !!S.pub.clue && !(clueRes() || {}).ok && (+S.ans.k || 1) < S.pub.clue.k;
function clueSent(b, p) {
  const r = clueRes(), c = p.clue || {};
  if (r && r.ok) return big(`has-${b.id}`, html`<div class="mark ok pop">${icon('check')}${burst()}</div>`, r.k === 1 ? t('You have it, on the very first clue!') : t('You have it!'), t('Keep it secret. The others are still guessing.'));
  if (!r || r.k < (+S.ans.k || 1)) return big(`sent-${b.id}`, html`<div class="mark ok wait">${icon('lock')}</div>`, t('Sent'), t('See the big screen.'));
  return big(`not-${b.id}-${r.k}`, html`<div class="mark no">${icon('x')}</div>`, t('Not this one'), c.k < c.n ? t('You can try again when the next clue comes.') : t('That was the last clue. Answer on the big screen.'));
}

async function send(b, v) {
  if (S.busy || (S.ans && !again(b))) return;
  const mine = S, p = S.pub;
  S.busy = true; S.lost = null; keepSoFar(p, v); invalidate();
  try {
    const at = `${base()}/answers/${b.id}/${me()}`, mark = `${base()}/marks/${b.id}/${me()}`;
    // (the mark leaves right behind the answer, not after its receipt: a page closed in between would leave the count too low)
    const sent = db.set(at, { v, at: db.now(), ...(b.type === 'clues' && S.pub.clue ? { k: S.pub.clue.k } : {}) }), told = db.set(mark, true).catch(() => false);
    try { await sent; } catch (err) {
      // Refused. On a line that broke just then it may have been in already, and only the second copy was refused.
      const has = await db.get(at).catch(() => null);
      if (!has) { if (mine === S && S.block === b.id) S.lost = { id: b.id, v }; throw err; }
    }
    if (await told === false) await db.set(mark, true).catch(() => {});
    if (b.type === 'clues') S.draft = '';
  } finally { if (mine === S) { S.busy = false; invalidate(); } }      // (drawn again: after a refusal nothing else would come, and the button would stay grey)
}
// An answer the team had put in reached the halaqah too late, because the connection was gone: the phone says so, with the answer, so
// that the teacher can give the points by hand (the remote, Teams).
function lost(b) {
  const v = S.lost.v, words = b.type === 'truefalse' ? (v ? t('True') : t('False')) : b.type === 'choice' ? optsOf(b)[v] : b.type === 'guess' ? `${v}${b.unit ? ' ' + b.unit : ''}`
    : b.type === 'match' || b.type === 'order' || b.type === 'spot' ? '' : String(v).split('\n').join(' · ');
  return html`<section class="ph-big" data-key="lost-${b.id}"><div class="mark no">${icon('clock')}</div><h2>${t('Your answer came too late')}</h2>
    <p class="hint">${words ? t('There was no connection. Show your answer to the teacher:') : t('There was no connection. Tell the teacher.')}</p>${words ? html`<p class="ph-q" dir="auto">${words}</p>` : ''}</section>`;
}

// What the team has put in so far, also when it is not finished or not locked in (null: nothing yet).
function soFar(b) {
  const d = S.draft, words = n => { const w = arr(d).map(x => String(x).trim()).filter(Boolean); return w.length ? w.map(x => x.slice(0, n)).join('\n') : null; };
  switch (b.type) {
    case 'choice': case 'poll': return S.pick == null ? null : S.pick;
    case 'truefalse': return S.pick == null ? null : S.pick === 0;
    case 'spot': return d ? String(d) : null;
    case 'guess': { const typed = String(d).trim().replace(',', '.'), num = Number(typed); return typed !== '' && Number.isFinite(num) ? num : null; }
    case 'match': return Array.isArray(d) && d.some(x => x >= 0) ? d.join(',') : null;
    case 'order': return Array.isArray(d) && d.length ? d.join(',') : null;
    case 'top': return Array.isArray(d) && !b.turns ? words(40) : null;
    case 'cloud': return Array.isArray(d) ? words(CLOUD_LEN) : null;
    case 'blank': case 'clues': return String(d).trim().slice(0, 60) || null;
    case 'short': return String(d).trim().slice(0, 280) || null;
    default: return null;
  }
}
// When the time is up, or the teacher closes the answers, what is there goes in by itself: nobody loses an answer for a button not pressed.
// (The rules take an answer until three seconds after the end; the remote waits a moment for it: host.js revealBlock.)
function timeUp() {
  const p = S.pub, b = p && p.block;
  if (!b || !S.team || p.step !== 'live' || !isActivity(b) || !p.endsAt || db.now() < p.endsAt || S.busy || S.ans === undefined || (S.ans && !again(b))) return;
  const v = soFar(b), key = `${b.id}:${p.endsAt}`; if (v == null || (S.tried && S.tried.key === key && S.tried.n > 2)) return;
  S.tried = { key, n: S.tried && S.tried.key === key ? S.tried.n + 1 : 1 }; S.selfSent = b.id;
  send(b, v).catch(err => console.warn(err));
}

// Question Board: the team whose turn it is picks its question on this phone. The phone only writes its wish (sessions/CODE/want/ME; the
// rules take it from that team alone, while the board waits); the teacher's remote opens the question (view-remote.js teamPicks). The wish
// is listened to while it is this team's turn, so that a page loaded afresh still knows it, and goes with whatever is opened or passed.
const picks = p => !!(p && S.team && p.block && p.block.type === 'board' && !p.tile && !p.ended && p.turn === me());
let wishAt = 0;
function followWish() {
  const on = picks(S.pub);
  if (!on || S.sure && S.sure.b !== S.pub.block.id) S.sure = null;
  if (!on) S.wished = '';
  sc.watch('wish', on ? `${base()}/want/${me()}` : null, w => {
    const had = S.wish && S.wish.at, mine = S; S.wish = w && w.t && S.pub && S.pub.block && w.b === S.pub.block.id ? w : null;
    if (!S.wish || S.wish.at !== had) {      // no remote opened it after a few seconds: the phone says so (once, no timer after that)
      clearTimeout(wishAt); S.waits = false;
      if (S.wish) wishAt = setTimeout(() => { if (S === mine) { S.waits = true; invalidate(); } }, Math.max(1500, Math.min(5000, S.wish.at + 5000 - db.now())));
    }
    invalidate();
  });
  if (!on) { S.wish = null; clearTimeout(wishAt); }
}
async function pick() {
  const w = S.sure, mine = S;
  if (!w || Date.now() - w.since < 450) return;      // (a tap that comes twice on a question never chooses it: the second one lands on this button)
  S.sure = null;
  if ( !picks(S.pub) || (S.pub.done && S.pub.done[w.t])) return;
  S.wished = 'on its way';
  try { await db.set(`${base()}/want/${me()}`, { b: w.b, t: w.t, at: db.now() }); if (mine === S && S.wished) S.wished = 'in'; }
  catch (err) { console.warn('pick', err); if (mine === S && picks(S.pub)) S.wished = 'no'; }      // (else the turn had passed: the board shows it)
}
// "Open this one?": one tap never chooses by itself.
function sureSheet() {
  const w = S.sure, shut = () => { S.sure = null; };
  return html`<div class="modal mid" data-key="sure" data-onclick="${e => { if (e.target.classList.contains('modal')) shut(); }}">
    <div class="sheet qb-sure" role="dialog" aria-label="${t('Open this one?')}">${closeX(shut)}
      <h2>${t('Open this one?')}</h2>
      <p class="qb-pick"><span dir="auto">${w.cat}</span><b>${tn(w.n, '{n} point', '{n} points')}</b></p>
      <div class="sheet-btns"><button type="button" class="btn" data-onclick="${shut}">${t('Choose another')}</button><button type="button" class="btn primary" data-onclick="${pick}">${t('Open it')}</button></div>
    </div></div>`;
}

// Question Board, between questions: everyone looks up while one team picks.
// The board itself is drawn under it, as on the big screen: each category with the points still to play (a played one is a faint star).
function boardWait(b, p) {
  const mine = p.turn === me(), who = p.turn && S.teams[p.turn] ? ranking({ pub: p, teams: S.teams, autoNames: S.meta.autoNames }).find(r => r.id === p.turn) : null;
  const wish = mine && S.wish && !(p.done && p.done[S.wish.t]) ? S.wish : null, off = db.connected && !db.connected();
  const said = wish ? (S.wished === 'on its way' && (S.waits || off) ? t('There is no connection. Tell the teacher which one you picked.') : S.waits ? t('Your pick is waiting. Tell the teacher: it opens as soon as their remote is awake.') : t('One moment: it is about to open.'))
    : S.wished === 'no' ? t('That did not work. Try again.') : S.meta.solo ? t('Tap the question you want.') : t('Agree on a question together, then tap it.');
  const cats = arr(b.cats), done = p.done || {}, left = cats.reduce((n, c) => n + arr(c.tiles).filter(t => !done[t.id]).length, 0);
  return html`<section class="ph-stack ph-split qb-ph" data-key="board-${b.id}-${p.turn || ''}">
    ${big('head', '', !left ? t('Every question has been played') : wish ? t('Your pick is sent') : mine ? t('Your pick!') : b.title && b.title !== 'Question Board' ? b.title : t('Question Board'),
      !left ? '' : mine ? said : who ? t('{name} picks next.', { name: who.name }) : '')}
    <div class="ph-card qb-cats ph-side ${mine ? 'can' : ''}">${cats.map((c, ci) => html`<div class="qb-ph-row">
      <div class="qb-ph-name" dir="auto">${c.name || t('Category {n}', { n: ci + 1 })}</div>
      <div class="qb-ph-tiles">${arr(c.tiles).map(x => mine && !done[x.id] ? html`<button type="button" class="qb-ph-t ${wish && wish.t === x.id ? 'sel' : ''}" data-key="${x.id}" aria-pressed="${!!(wish && wish.t === x.id)}" aria-label="${c.name || t('Category {n}', { n: ci + 1 })}, ${tn(x.points, '{n} point', '{n} points')}" data-onclick="${() => { S.sure = { b: b.id, t: x.id, cat: c.name || t('Category {n}', { n: ci + 1 }), n: +x.points || 0, since: Date.now() }; }}">${x.points}</button>` : html`<span class="qb-ph-t ${done[x.id] ? 'done' : ''}" data-key="${x.id}" aria-label="${done[x.id] ? t('Played') : tn(x.points, '{n} point', '{n} points')}">${done[x.id] ? star() : x.points}</span>`)}</div>
    </div>`)}</div>
  </section>`;
}

// On a Question Board: what a right answer is worth to this team.
function stake(p) {
  if (!p.by || !S.teams[p.by] || !p.worth || Object.keys(S.teams).length < 2) return '';
  if (p.by === me()) return html`<p class="hint">${bold(t('Your pick: {n} points if you are right.'), { n: p.worth })}</p>`;
  const who = (ranking({ pub: p, teams: S.teams, autoNames: S.meta.autoNames }).find(r => r.id === p.by) || {}).name || t('The other team');
  return html`<p class="hint">${bold(t('{name} picked this one. A right answer gives you {half} points, or all {all} if they miss it.'), { half: Math.round(p.worth / 2), all: p.worth }, { name: who })}</p>`;
}

// The question's card. A long question gives way before the answers do, on a phone too small for both (css/phone-fit.css, ph-lq).
const longQ = b => (b.type === 'blank' ? b.sentence : b.question || '').length > 70;

function activity(b, p) {
  const now = db.now(), label = b.cat || kindOf(b.type), solo = S.meta.solo;
  const en = b.cat ? asWritten(S.pub && S.pub.block && S.pub.block.cat) : '';      // a category shown as written keeps English capitals
  if (S.lost && S.lost.id === b.id && !S.ans && b.type !== 'poll' && b.type !== 'cloud' && (p.step === 'reveal' || (p.endsAt && now >= p.endsAt))) return lost(b);
  if (b.type === 'top' && b.turns && p.step !== 'reveal') return turnsPhone(b, p, me(), S.teams, big, starMark, id => (ranking({ pub: p, teams: S.teams, autoNames: S.meta.autoNames }).find(r => r.id === id) || {}).name || t('Next team'), topList(b, p));
  if (p.step === 'reveal') return result(b, p);
  if (p.step === 'ready') return html`<section class="ph-stack" data-key="r-${b.id}">
    <div class="ph-card"><div class="eyebrow" dir="auto"${en}>${label}</div>${question(b)}</div>
    ${stake(p)}<p class="ph-banner">${solo ? t('Get ready.') : t('Get ready. Read the question together.')}</p>
  </section>`;
  if (S.ans && b.type === 'cloud') return cloudSent(b, big, starMark);
  if (S.ans && b.type === 'clues' && !again(b)) return clueSent(b, p);
  if (S.ans && b.type !== 'clues') return big(`sent-${b.id}`, html`<div class="mark ok wait">${icon('lock')}</div>`, S.selfSent === b.id ? t('Time is up') : t('Locked in'), S.selfSent === b.id ? t('What you had was sent for you. Answer on the big screen.') : t('Answer coming up.'));
  const waiting = now < (p.opensAt || 0);
  if (!waiting && (S.pick != null || S.draft)) keepSoFar(p);
  if (p.endsAt && now >= p.endsAt) return big(`late-${b.id}`, html`<div class="mark no">${icon('clock')}</div>`, t('Time is up'), t('Answer coming up.'));
  const frac = p.endsAt && !waiting ? Math.max(0, (p.endsAt - now) / Math.max(1, p.endsAt - p.opensAt)) : 1;
  const secs = waiting ? Math.ceil((p.opensAt - now) / 1000) : 0;
  return html`<section class="ph-stack ph-ask ${b.type === 'clues' ? 'ph-cb' : ''}" data-key="a-${b.id}${b.type === 'clues' && p.clue ? p.clue.k : ''}" data-part="a-${b.id}">
    <div class="ph-card ${longQ(b) ? 'ph-lq' : ''}"><div class="eyebrow ${b.cat ? '' : 'kind'}" dir="auto"${en}>${label}</div>${question(b)}</div>
    ${waiting
      ? html`<p class="ph-banner">${(solo ? t('Think it over: answers open in {n}') : t('Talk it over with your team: answers open in {n}')).split('{n}').map((x, i) => (i ? html`<b data-key="c${secs}">${secs}</b>${x}` : x))}</p>`
      : p.endsAt ? html`<div class="ph-bar" style="--f:${frac.toFixed(4)}"><i></i><b></b></div>` : ''}
    ${b.type === 'clues' ? cluePhone(b, p) : ''}${input(b, waiting)}
  </section>`;
}

function input(b, waiting) {
  const off = waiting || S.busy ? 'disabled' : '';
  if (b.type === 'cloud') return cloudInput(S, b, waiting, v => send(b, v));
  if (b.type === 'top') {
    // Top Answers: a fixed number of guesses, sent together.
    const n = b.guesses || 3;
    if (!Array.isArray(S.draft)) S.draft = Array.from({ length: n }, () => '');
    const filled = S.draft.map(g => g.trim()).filter(Boolean);
    return html`<form class="ph-stack ph-more" data-onsubmit="${() => { if (filled.length) send(b, filled.map(g => g.slice(0, 40)).join('\n')); }}">
      <p class="hint">${tn(b.n, '{n} answer is hidden on the board.', '{n} answers are hidden on the board.')} ${tn(n, 'Your team has {n} guess.', 'Your team has {n} guesses.')}</p>
      ${S.draft.map((g, i) => html`<input type="text" dir="auto" maxlength="40" autocomplete="off" autocapitalize="off" placeholder="${t('Guess {n}', { n: i + 1 })}" value="${g}" data-oninput="${e => { S.draft[i] = e.target.value; }}">`)}
      <button class="btn primary big" type="submit" ${off} ${filled.length ? '' : 'disabled'}>${icon('lock')} ${waiting ? t('Opens soon') : t('Lock in {n} of {all}', { n: filled.length, all: n })}</button>
    </form>`;
  }
  if (b.type === 'match') {
    // Matching: tap one on the left, then its partner on the right. The next one is picked for you.
    const n = arr(b.left).length;
    if (!Array.isArray(S.draft)) S.draft = Array.from({ length: n }, () => -1);
    const picks = S.draft, next = picks.findIndex(x => x < 0), sel = S.pick != null && S.pick < n ? S.pick : next, done = next < 0;
    const join = pos => { if (sel < 0) return; const was = picks.indexOf(pos); if (was >= 0) picks[was] = -1; picks[sel] = pos; S.pick = null; };
    return html`<div class="ph-stack">
      <p class="hint">${t('Tap one on the left, then its match on the right.')}</p>
      <div class="ph-match ${waiting ? 'wait' : ''}">
        <div>${arr(b.left).map((t, i) => html`<button type="button" class="ph-it ${sel === i ? 'sel' : ''} ${picks[i] >= 0 ? 'set' : ''}" ${waiting ? 'disabled' : ''} data-onclick="${() => { if (S.pick === i) return QUIET; S.pick = i; }}"><i>${i + 1}</i><span dir="auto">${t}</span></button>`)}</div>
        <div>${arr(b.right).map((t, pos) => { const k = picks.indexOf(pos); return html`<button type="button" class="ph-it ${k >= 0 ? 'set' : ''}" ${waiting ? 'disabled' : ''} data-onclick="${() => join(pos)}"><i>${k >= 0 ? k + 1 : ''}</i><span dir="auto">${t}</span></button>`; })}</div>
      </div>
      <button class="btn primary big" ${off} ${done ? '' : 'disabled'} data-onclick="${() => send(b, picks.join(','))}">${icon('lock')} ${waiting ? t('Opens soon') : done ? t('Lock in') : t('Match all {n}', { n })}</button>
    </div>`;
  }
  if (b.type === 'order') {
    // Put in order: tap them first to last; tap one again to take it back.
    const n = arr(b.items).length;
    if (!Array.isArray(S.draft)) S.draft = [];
    const seq = S.draft, done = seq.length === n;
    const tap = pos => { const k = seq.indexOf(pos); if (k >= 0) seq.splice(k, 1); else seq.push(pos); };
    return html`<div class="ph-stack">
      <p class="hint">${t('Tap them in order, first to last. Tap one again to take it back.')}</p>
      <div class="ph-order ${waiting ? 'wait' : ''}">${arr(b.items).map((t, pos) => { const k = seq.indexOf(pos); return html`<button type="button" class="ph-it ${k >= 0 ? 'set' : ''}" ${waiting ? 'disabled' : ''} data-onclick="${() => tap(pos)}"><i>${k >= 0 ? k + 1 : ''}</i><span dir="auto">${t}</span></button>`; })}</div>
      <button class="btn primary big" ${off} ${done ? '' : 'disabled'} data-onclick="${() => send(b, seq.join(','))}">${icon('lock')} ${waiting ? t('Opens soon') : done ? t('Lock in') : t('{n} of {all} placed', { n: seq.length, all: n })}</button>
    </div>`;
  }
  if (b.type === 'spot') return spotInput(b, S, waiting, v => send(b, v));
  if (b.type === 'guess') {
    const typed = String(S.draft).trim().replace(',', '.'), num = Number(typed), ok = typed !== '' && Number.isFinite(num);
    return html`<form class="ph-stack ph-one" data-onsubmit="${() => { if (ok) send(b, num); }}">
      <div class="ph-num"><input type="text" dir="ltr" inputmode="decimal" maxlength="12" autocomplete="off" placeholder="${t('Your number')}" value="${S.draft}" data-oninput="${e => { S.draft = e.target.value; }}">${b.unit ? html`<span dir="auto">${b.unit}</span>` : ''}</div>
      <button class="btn primary big" type="submit" ${off} ${ok ? '' : 'disabled'}>${icon('lock')} ${waiting ? t('Opens soon') : t('Lock in')}</button>
    </form>`;
  }
  if (b.type === 'blank' || b.type === 'short' || b.type === 'clues') {
    const short = b.type === 'short', v = S.draft.trim();
    return html`<form class="ph-stack ${short ? '' : 'ph-one'}" data-onsubmit="${() => { if (v) send(b, v.slice(0, short ? 280 : 60)); }}">
      ${short
        ? html`<textarea rows="4" dir="auto" maxlength="280" placeholder="${t('Write your answer together')}" data-oninput="${e => { S.draft = e.target.value; }}">${S.draft}</textarea>`
        : html`<input type="text" dir="auto" maxlength="60" autocomplete="off" autocapitalize="off" placeholder="${b.type === 'clues' ? t('Your guess for this clue') : t('Type the missing word')}" value="${S.draft}" data-oninput="${e => { S.draft = e.target.value; }}">`}
      <button class="btn primary big" type="submit" ${off} ${v ? '' : 'disabled'}>${icon('lock')} ${waiting ? t('Opens soon') : t('Lock in')}</button>
    </form>`;
  }
  const opts = optsOf(b), val = i => (b.type === 'truefalse' ? i === 0 : i);
  return html`<div class="ph-stack">
    <div class="ph-opts ${waiting ? 'wait' : ''} ${S.pick != null ? 'dim' : ''}">${opts.map((t, i) => html`<button type="button" class="ph-opt c${optLook(b, i)} ${S.pick === i ? 'sel' : ''}" style="--i:${i}" ${waiting ? 'disabled' : ''} data-onclick="${() => { if (S.pick === i) return QUIET; S.pick = i; }}"><span class="shape">${shape(optLook(b, i))}</span><span dir="auto">${t}</span></button>`)}</div>
    <button class="btn primary big" ${off} ${S.pick == null ? 'disabled' : ''} data-onclick="${() => send(b, val(S.pick))}">${icon('lock')} ${waiting ? t('Opens soon') : S.pick == null ? t('Choose an answer') : t('Lock in')}</button>
  </div>`;
}

function result(b, p) {
  const r = p.last && p.last.id === b.id && p.last.res ? p.last.res[me()] : null;
  const rev = p.reveal || {}, key = `res-${b.id}`;
  if (b.type === 'cloud') return cloudResult(b, r, !!S.ans, big, starMark);
  if (b.type === 'poll') return pollResult(b, p);
  if (b.type === 'top') {
    // The board as the big screen shows it, turned over one answer at a time, under this team's own result.
    const rows = arr(rev.rows), all = rows.length > 0 && rows.every(x => x && x.text != null); // every answer is turned over
    const head = r && r.n ? big(key, '', all ? t('You found {n} of {all}', { n: r.n, all: rows.length }) : t('{n} found so far', { n: r.n }), pts(r.d))
      : big(key, '', all ? (S.ans ? t('None of your guesses were on the board') : t('Guessing is closed')) : S.ans ? t('The answers are being turned over') : t('Guessing is closed'), '');
    return html`<section class="ph-stack ph-split" data-key="${key}-w">${head}${topList(b, p)}</section>`;
  }
  if (b.type === 'short') return r && r.d > 0
    ? big(key, html`<div class="mark ok">${icon('check')}</div>`, pts(r.d), t('The teacher picked out your answer.'))
    : big(key, starMark(), S.ans ? t('Answer sent') : t('Answers are closed'), t('See the big screen.'));
  if (b.type === 'match' || b.type === 'order') {
    const up = t('Answer on the big screen.');
    if (!r) return big(key, html`<div class="mark no">${icon('clock')}</div>`, t('No answer sent'), up);
    return r.ok ? big(key, html`<div class="mark ok pop">${icon('check')}${burst()}</div>`, t('All correct'), r.d ? pts(r.d) : '')
      : r.n ? big(key, html`<div class="mark ok">${icon('check')}</div>`, t('{n} of {all} right', { n: r.n, all: r.of }), r.d ? `${pts(r.d)}. ${up}` : up)
      : big(key, html`<div class="mark no">${icon('x')}</div>`, t('Not this time'), up);
  }
  if (b.type === 'spot') return spotResult(b, r, rev, S.ans && S.ans.v, big, burst, key);
  if (b.type === 'guess') {
    const was = rev.answer != null ? t('The answer was {answer}.', { answer: `${rev.answer}${rev.unit ? ' ' + rev.unit : ''}` }) : '';
    if (!r) return big(key, html`<div class="mark no">${icon('clock')}</div>`, t('No answer sent'), was);
    return r.ok ? big(key, html`<div class="mark ok pop">${icon('check')}${burst()}</div>`, t('Closest!'), r.d ? `${pts(r.d)}. ${was}` : was)
      : big(key, html`<div class="mark no">${icon('x')}</div>`, t('Not the closest'), was);
  }
  const right = b.type === 'blank' || b.type === 'clues' ? rev.answer : optsOf(b)[rev.correct];
  if (!r) return big(key, html`<div class="mark no">${icon('clock')}</div>`, t('No answer sent'), right ? t('The answer was: {answer}', { answer: right }) : '');
  return r.ok
    ? big(key, html`<div class="mark ok pop">${icon('check')}${burst()}</div>`, b.type === 'clues' && r.k === 1 ? t('On the very first clue!') : t('Correct'), r.d ? `${pts(r.d)}${r.pick === 'half' ? '. ' + t('The team that picked was right too, so you get half') : r.pick === 'all' ? '. ' + t('The team that picked missed it, so you get them all') : ''}` : '')
    : big(key, html`<div class="mark no">${icon('x')}</div>`, t('Not this time'), right ? t('The answer was: {answer}', { answer: right }) : '');
}

// Poll: how the room voted, as on the big screen (each answer's share of the votes), with this team's own vote marked.
function pollResult(b, p) {
  const opts = optionTexts(b), r = p.reveal || {}, counts = opts.map((_, i) => +arr(r.counts)[i] || 0), total = counts.reduce((a, c) => a + c, 0);
  const mine = S.ans && typeof S.ans.v === 'number' ? S.ans.v : -1;
  return html`<section class="ph-stack ph-split" data-key="res-${b.id}">
    <div class="ph-card"><div class="eyebrow">${t('How the room voted')}</div><h2 class="ph-q" dir="auto">${b.question}</h2></div>
    <div class="ph-tally ph-side">${opts.map((o, i) => {
      const pct = total ? Math.round((counts[i] / total) * 100) : 0, look = optLook(b, i);
      return html`<div class="ph-tl c${look} ${mine === i ? 'me' : ''}" style="--k:${(pct / 100).toFixed(3)}"><i></i><span class="shape">${shape(look)}</span>
        <span class="t" dir="auto">${o}${mine === i ? html`<small>${t('Your vote')}</small>` : ''}</span><b>${pct}%</b></div>`;
    })}</div>
  </section>`;
}

// Top Answers: the board, as on the big screen. Hidden answers stay hidden; an answer this team found is marked, with who found it.
function topList(b, p) {
  const rows = arr(p.reveal && p.reveal.rows), n = b.n || rows.length;
  return html`<div class="ph-card ph-ta ph-side">${Array.from({ length: n }, (_, i) => {
    const r = rows[i] || {}, open = r.text != null, by = arr(r.teams).filter(id => S.teams[id]);
    return html`<div class="ph-ta-row ${open ? 'open' : ''} ${by.indexOf(me()) >= 0 ? 'me' : ''}" data-key="${i}-${open ? 'o' : 'c'}"><i>${i + 1}</i>
      ${open ? html`<span class="t" dir="auto">${r.text}</span>${by.map(id => chip(S.teams[id]))}` : html`<span class="t ph-ta-hid" aria-label="${t('Not turned over yet')}">${star()}${star()}${star()}</span>`}
      ${r.pts ? html`<b>${r.pts}</b>` : ''}</div>`;
  })}</div>`;
}

function rank(p) {
  if (p.mosaic) return mosaicPhone(p, S.teams, S.meta); // "Play together": the room's progress, no ranks
  const rows = ranking({ pub: p, teams: S.teams, autoNames: S.meta.autoNames });
  const mine = rows.find(r => r.id === me());
  const place = !mine ? '' : mine.rank === 0 ? t('1st') : mine.rank === 1 ? t('2nd') : mine.rank === 2 ? t('3rd') : t('{n}th', { n: mine.rank + 1 });
  return html`<section class="ph-stack ph-split" data-key="rank">
    <div class="ph-big">${starMark()}${p.ended ? html`<span class="ph-cheer" data-key="cheer">${burst(16, 6)}</span>` : ''}<h2 dir="auto">${p.ended ? closing(S.meta, 'Jazakum Allahu khayran') : mine ? t('You are {place}', { place }) : t('Leaderboard')}</h2>
      ${p.ended && mine ? html`<p class="hint">${t('You finished {place} with {n} points.', { place, n: mine.score })}</p>` : ''}</div>
    <div class="ph-card ranks ph-side">${rows.slice(0, 6).map((r, i) => html`<div class="rk-row ${r.id === me() ? 'me' : ''}" data-key="${r.id}" style="--i:${i}"><b>${r.rank + 1}</b>${chip(r.team)}<span dir="auto">${r.name}</span><b data-count="${r.score}" data-from="${Math.max(0, r.score - r.delta)}" data-keep>${r.score}</b></div>`)}</div>
  </section>`;
}

function screen() {
  const p = lwPub(S.pub || {}), b = p.block;      // the lesson's words in this phone's language, where the remote sent them (lesson-words.js)
  const tp = p.tool ? toolPhone({ pub: p, teams: S.teams, me: me(), autoNames: S.meta.autoNames, live: p.step === 'live' && isActivity(b) }) : null; if (tp) return tp;
  if (p.ended || p.board) return rank(p);
  if (p.eyesUp) return big('eyes', starMark(), t('Big screen'), t('Your phone can rest.'));
  if (((p.idx == null ? -1 : p.idx)) < 0 || !b) return lobby();
  if (b.type === 'board') return boardWait(b, p);
  if (b.type === 'memorise') return memPhone(b, p, big, starMark, slidesHere(), ownButton('the words'));
  if (b.type === 'buzzer') return buzzerPhone({ code: S.code, me: me(), pub: p, teams: S.teams, autoNames: S.meta.autoNames, solo: S.meta.solo, big, starMark });
  return isActivity(b) ? activity(b, p) : listen(b);
}

// ---------- ask a question ----------

async function sendQuestion() {
  const text = S.ask.text.trim();
  if (!text) return;
  S.ask = null; S.askedAt = Date.now(); S.toast = t('Sent to the teacher');
  setTimeout(() => { S.toast = ''; invalidate(); }, 2500); setTimeout(invalidate, 10050);      // (then Ask can be pressed again)
  try { await db.push(`${base()}/inbox`, { text: text.slice(0, 400), at: db.now() }); }
  catch (err) { console.warn(err); S.ask = { text }; S.askedAt = 0; S.toast = t('That was not sent. Try again.'); invalidate(); }      // (the words are not lost)
}

function askSheet() {
  return html`<div class="modal" data-onclick="${e => { if (e.target.classList.contains('modal')) S.ask = null; }}">
    <form class="sheet" data-onsubmit="${sendQuestion}">${closeX(() => { S.ask = null; })}
      <h2>${t('Ask a question')}</h2>
      <p class="hint">${t('Only the teacher sees this, and your team’s name is not shown with it.')}</p>
      <textarea rows="4" dir="auto" maxlength="400" placeholder="${t('Type your question')}" data-oninput="${e => { S.ask.text = e.target.value; }}" data-autofocus>${S.ask.text}</textarea>
      <div class="sheet-btns"><button type="button" class="btn" data-onclick="${() => { S.ask = null; }}">${t('Cancel')}</button><button type="submit" class="btn primary">${t('Send')}</button></div>
    </form>
  </div>`;
}

export function view() {
  sayFollow(sc, S.code);      // in English: one test, nothing attached (lesson-words.js)
  if (gate.state === 'lost') return html`<div class="phone"><section class="ph-big ph-alone" data-key="lost"><h2>${t('Could not connect')}</h2><p class="hint">${t('Check the internet connection, then try again.')}</p><button class="btn primary" data-onclick="${() => gate.again()}">${t('Try again')}</button><a class="btn" href="#/" data-onclick="${stayHome}">${t('Try another code')}</a></section></div>`;
  if (S.meta === undefined || (S.meta && S.team === undefined)) return html`<div class="phone"><div class="center"><div class="spinner"></div></div></div>`;
  if (!S.meta) return html`<div class="phone"><section class="ph-big ph-alone"><h2>${t('No halaqah is using the code {code}', { code: S.code })}</h2><a class="btn primary" href="#/" data-onclick="${stayHome}">${t('Try another code')}</a></section></div>`;
  if (!S.team && S.calm) return calmScreen();
  // a halaqah that is over takes nobody in any more: its code is only still on somebody's screen (a remote that opens it again opens this page too)
  if (!S.team && S.pub && S.pub.ended) return html`<div class="phone"><section class="ph-big ph-alone" data-key="over"><h2>${t('The halaqah has ended')}</h2><a class="btn primary" href="#/" data-onclick="${stayHome}">${t('Try another code')}</a></section></div>`;
  if (!S.team) return html`<div class="phone"><main class="ph-main">${S.rose === 'in' ? roseLine() : ''}${joinForm()}${S.rose === 'in' ? '' : roseLine()}</main>${langSheet()}</div>`;
  const score = (S.pub && S.pub.scores && S.pub.scores[me()]) || 0;
  const canAsk = Date.now() - S.askedAt > 10000;
  fitSoon();
  return html`<div class="${`phone ${fitClass()}`.trim()}" style="${fitStyle()}">
    <header class="ph-head">${chip(S.team)}<span class="nm" dir="auto">${S.team.name}</span>${S.pub && S.pub.mosaic ? '' : html`<span class="pts" data-count="${score}" data-keep>${score}</span>`}${lettersButton()}</header>
    <main class="ph-main">${screen()}</main>
    <footer class="ph-foot">
      ${S.toast ? html`<span class="toast">${icon('check')} ${S.toast}</span>`
        : html`<button class="btn sm" ${canAsk ? '' : 'disabled'} data-onclick="${() => { S.ask = { text: '' }; }}">${icon('chat')} ${t('Ask a question')}</button>`}
      ${phoneQuiet(S.pub)}
    </footer>
    ${S.ask ? askSheet() : S.sure ? sureSheet() : ''}
  </div>`;
}

export { arr };
