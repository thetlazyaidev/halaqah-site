// On-the-spot tools for the leader, usable at any moment of a live halaqah: pick a team,
// pick from a list, a countdown, sort into groups, the join code made big, pick a number.
//
// What is on screen lives at sessions/CODE/pub/tool, written only by the leader's remote
// (the host), so the big screen and the phones simply draw it. Every random result is
// decided once on the remote and written down; no screen works it out for itself.
// The remote's own settings (the list, the timer label, who has had a turn) are kept at
// sessions/CODE/priv/tools, so they survive a reload of the remote.
//
//   toolsTab(c)   the "Tools" tab on the remote       c: { code, pub, priv, teams, nameOf, act, goTools }
//   toolBar(c)    the strip in the remote's footer while a tool is on screen
//   toolStage(m, tool)  the overlay on the big screen  m: the stage model
//   toolPhone(c)  what a team phone shows, or null    c: { pub, teams, me, autoNames }
import { html, raw, tip, invalidate, arr, nextSecond, glide, stepFor } from './ui.js';
import { db } from './db.js';
import { chip, TEAM_COLORS } from './icons.js';
import { qrSvg } from './qr.js';
import { t } from './i18n.js';
import { tl, tln } from './i18n-lead.js';

const base = code => `sessions/${code}`;
const now = () => (db.now ? db.now() : Date.now());
const rnd = n => Math.floor(Math.random() * n);
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const newId = () => Math.random().toString(36).slice(2, 8);
const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Small line icons of our own, drawn like the ones in icons.js.
const IC = {
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  timer: '<circle cx="12" cy="13.500" r="8"/><path d="M12 9.500v4l2.500 2M9.500 2.500h5"/>',
  groups: '<circle cx="7" cy="8" r="3"/><circle cx="17" cy="8" r="3"/><path d="M1.500 20c0-3 2.300-5 5.500-5s5.500 2 5.500 5M11.500 20c0-3 2.300-5 5.500-5s5.500 2 5.500 5"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM21 14v.01M14 21h.01M17.500 21H21v-3.500"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M8 8h.01M16 16h.01M12 12h.01M16 8h.01M8 16h.01"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  pause: '<path d="M9 5v14M15 5v14"/>',
  play: '<path d="M7 4.500 19 12 7 19.500z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
};
const tic = name => raw(`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[name] || ''}</svg>`);

export const TOOLS = [
  { k: 'team', label: 'Pick a team', ic: 'shuffle' },
  { k: 'list', label: 'Pick from a list', ic: 'list' },
  { k: 'timer', label: 'Countdown', ic: 'timer' },
  { k: 'groups', label: 'Sort into groups', ic: 'groups' },
  { k: 'join', label: 'Big join code', ic: 'qr' },
  { k: 'number', label: 'Pick a number', ic: 'dice' },
];
// The tools' names as the teacher reads them, in the teacher's language (TOOLS keeps the English).
function toolLabel(k) {
  switch (k) {
    case 'team': return tl('Pick a team');
    case 'list': return tl('Pick from a list');
    case 'timer': return tl('Countdown');
    case 'groups': return tl('Sort into groups');
    case 'join': return tl('Big join code');
    case 'number': return tl('Pick a number');
  }
  return tl('A tool');
}

// Groups are named by colour. Each uses a team colour, deep enough for white words on it.
export const GROUPS = [['Green', 2], ['Blue', 1], ['Red', 0], ['Gold', 3], ['Purple', 4], ['Teal', 5]].map(([name, c]) => ({ name, col: TEAM_COLORS[c] }));

// ---------- keeping moving things moving ----------
// A drawing that is mid-shuffle or counting down asks to be drawn again soon; the page
// redraws only while something asks, so nothing runs when no tool is moving.
let fastUntil = 0, slowUntil = 0, beat = 0, beats = 0;
const need = fast => { const t = Date.now() + 700; if (fast) fastUntil = t; else slowUntil = t; if (!beats) beats = setInterval(step, 90); };
function step() { beat++; const t = Date.now(); if (t < fastUntil || (t < slowUntil && beat % 3 === 0)) invalidate(); else if (t >= slowUntil) { clearInterval(beats); beats = 0; } }
// A running countdown is drawn again only when its seconds change (one timer for the next one, asked for by each drawing of it).
let secT = 0, secAt = 0;
function second(endsAt) {
  const ms = nextSecond(endsAt, now()); if (ms === Infinity) return;
  const at = Date.now() + ms; if (secT && secAt <= at + 5) return;
  clearTimeout(secT); secAt = at; secT = setTimeout(() => { secT = 0; invalidate(); }, ms + 20);
}

// A shuffle is a written list of steps that ends on the result. Every screen walks the same
// steps from the same starting time, slowing down as it goes, so they all land together.
const stillPlease = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const stepMs = (i, n) => 80 + 380 * Math.pow(i / Math.max(1, n - 1), 2);
function rollNow(t) {
  const roll = arr(t.roll), n = roll.length;
  if (!n) return { cur: t.pick, landed: true };
  if (stillPlease()) return { cur: roll[n - 1], landed: true }; // less movement asked for: go straight to the result
  let e = now() - (+t.at || 0);
  for (let i = 0; i < n - 1; i++) { e -= stepMs(i, n); if (e < 0) { need(true); return { cur: roll[i], landed: false }; } }
  return { cur: roll[n - 1], landed: true };
}
// Random steps (never the same twice in a row) that end on the result.
function randomRoll(values, pick, len = 14) {
  if (values.length < 2) return [pick];
  const r = [pick];
  while (r.length < len) { let v; do { v = values[rnd(values.length)]; } while (v === r[r.length - 1]); r.push(v); }
  return r.reverse();
}
// Steps that go round the teams in order, like a light moving along them, ending on the result.
function walkRoll(n, pick) {
  if (n < 2) return [pick];
  const len = Math.max(10, Math.min(16, n * 2 + 4));
  return Array.from({ length: len }, (_, j) => (((pick - (len - 1 - j)) % n) + n) % n);
}

// ---------- the host: deciding and writing ----------

const put = (code, tool) => db.set(`${base(code)}/pub/tool`, tool || null);
const change = (code, patch) => db.update(`${base(code)}/pub/tool`, patch);
const pref = (c, key) => ((c.priv && c.priv.tools) || {})[key];
const setPref = (code, key, v) => db.set(`${base(code)}/priv/tools/${key}`, v == null || v === '' ? null : v);
export const closeTool = code => put(code, null);

const teamOrder = teams => Object.entries(teams || {}).sort((x, y) => (x[1].at || 0) - (y[1].at || 0) || (x[0] < y[0] ? -1 : 1)).map(x => x[0]);

async function pickTeam(c) {
  const ids = teamOrder(c.teams);
  if (!ids.length) return;
  const fair = !!pref(c, 'fair');
  let had = Object.assign({}, pref(c, 'had') || {});
  for (const id of Object.keys(had)) if (!ids.includes(id)) delete had[id];
  let pool = fair ? ids.filter(id => !had[id]) : ids;
  if (!pool.length) { had = {}; pool = ids.length > 1 ? ids.filter(id => id !== pref(c, 'last')) : ids; } // a new round never starts with the team just picked
  const pick = pool[rnd(pool.length)];
  had[pick] = true;
  await setPref(c.code, 'had', had);
  await setPref(c.code, 'last', pick);
  await put(c.code, { kind: 'team', id: newId(), at: now(), ids, roll: walkRoll(ids.length, ids.indexOf(pick)), pick });
}

const listLines = (text, max = 60) => String(text || '').split('\n').map(l => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean).map(l => clip(l, 120)).slice(0, max);

async function pickList(c, text) {
  const items = listLines(text);
  if (!items.length) return;
  const pick = rnd(items.length), take = !!pref(c, 'take');
  await setPref(c.code, 'list', text);
  await put(c.code, { kind: 'list', id: newId(), at: now(), items, roll: randomRoll(items.map((_, i) => i), pick, 12), pick });
  if (take) {
    const rest = listLines(text, 1e4); rest.splice(pick, 1); // lines past the first 60 stay on the list too
    R.list = rest.join('\n');
    await setPref(c.code, 'list', R.list);
  }
}

async function pickNumber(c, max) {
  max = Math.max(2, Math.min(999, Math.round(+max) || 6));
  const pick = 1 + rnd(max);
  await setPref(c.code, 'max', max);
  await put(c.code, { kind: 'number', id: newId(), at: now(), max, roll: randomRoll(Array.from({ length: max }, (_, i) => i + 1), pick, 13), pick });
}

async function sortGroups(c, n) {
  const ids = teamOrder(c.teams);
  if (ids.length < 2) return;
  n = Math.max(2, Math.min(6, n | 0, ids.length));
  for (let i = ids.length - 1; i > 0; i--) { const j = rnd(i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  // Dealt round, so the groups differ by one team at most; who gets the extra one is random too.
  const start = rnd(n), of = {};
  ids.forEach((id, i) => { of[id] = (start + i) % n; });
  await setPref(c.code, 'groups', n);
  await put(c.code, { kind: 'groups', id: newId(), at: now(), n, of });
}

async function startTimer(c, secs, label) {
  const ms = Math.round(Math.max(5, Math.min(3600 * 2, secs)) * 1000);
  await setPref(c.code, 'label', label);
  await put(c.code, { kind: 'timer', id: newId(), at: now(), label: clip(label, 40) || null, total: ms, endsAt: now() + ms });
}
function timerLeft(t) { return t.endsAt ? Math.max(0, t.endsAt - now()) : Math.max(0, +t.left || 0); }
const pauseTimer = (c, t) => change(c.code, { left: timerLeft(t), endsAt: null });
const resumeTimer = (c, t) => change(c.code, { endsAt: now() + (+t.left || 0), left: null });
function addMinute(c, t) {
  const left = timerLeft(t);
  if (t.endsAt && !left) return change(c.code, { total: 60000, endsAt: now() + 60000, left: null }); // time was up: one more minute
  return change(c.code, t.endsAt ? { endsAt: t.endsAt + 60000, total: (+t.total || 0) + 60000 } : { left: left + 60000, total: (+t.total || 0) + 60000 });
}

// ---------- the remote: the "Tools" tab ----------

let R = { code: null };
function ui(c) {
  if (R.code !== c.code) R = { code: c.code, open: (c.pub.tool && c.pub.tool.kind) || 'team', list: null, label: null, max: null, mins: '', n: null };
  return R;
}
const val = (draft, saved, dflt) => (draft != null ? draft : saved != null ? saved : dflt);

export function toolsTab(c) {
  const r = ui(c), t = c.pub.tool || null, live = t ? t.kind : null;
  return html`
    <section class="card rm-card">
      <div class="eyebrow">${tl('Tools for the big screen')}</div>
      <div class="tl-tiles">${TOOLS.map(x => html`<button class="tl-tile ${r.open === x.k ? 'on' : ''} ${live === x.k ? 'live' : ''}" data-onclick="${() => { r.open = x.k; }}">
        ${tic(x.ic)}<span>${toolLabel(x.k)}</span>${live === x.k ? html`<i class="tl-dot" aria-label="${tl('On the big screen')}"></i>` : ''}</button>`)}</div>
      ${tip(tl('Each one shows over whatever is on the big screen. Close it with one tap to go back.'))}
    </section>
    <section class="card rm-card tl-panel" data-key="tl-${r.open}">${panel(c, r, t)}</section>`;
}

function panel(c, r, t) {
  const on = t && t.kind === r.open, nTeams = Object.keys(c.teams || {}).length;
  const go = fn => () => c.act(fn);
  const close = on ? html`<button class="btn" data-onclick="${go(() => closeTool(c.code))}">${tic('x')} ${tl('Close')}</button>` : '';
  const heading = html`<div class="rm-where"><span class="eyebrow">${toolLabel(r.open)}</span>${on ? html`<span class="tag gold">${tl('On screen')}</span>` : ''}</div>`;

  if (r.open === 'team') {
    const fair = !!pref(c, 'fair'), had = pref(c, 'had') || {}, ids = teamOrder(c.teams);
    const n = ids.filter(id => had[id]).length;
    return html`${heading}
      ${tip(tl('A short shuffle on the big screen lands on one team.'))}
      <label class="check"><input type="checkbox" ${fair ? 'checked' : ''} data-onchange="${e => setPref(c.code, 'fair', e.target.checked || null)}">
        <span>${tl('Every team has a turn first')}<small>${tl('No team is picked twice until every team has been picked.')}</small></span></label>
      ${fair && ids.length ? html`<p class="muted">${n >= ids.length ? tl('Every team has had a turn. The next pick starts a new round.') : tln(ids.length, '{had} of {n} team had a turn this round.', '{had} of {n} teams had a turn this round.', { had: n })}
        ${n ? html`<button class="btn sm" data-onclick="${go(() => setPref(c.code, 'had', null))}">${tl('Start a new round')}</button>` : ''}</p>` : ''}
      ${on && t.pick ? html`<p class="tl-result">${chip(c.teams[t.pick])} <b dir="auto">${c.nameOf(t.pick)}</b></p>` : ''}
      ${nTeams ? '' : html`<p class="muted">${tl('No teams have joined yet.')}</p>`}
      <div class="tl-row"><button class="btn primary big" ${nTeams ? '' : 'disabled'} data-onclick="${go(() => pickTeam(c))}">${tic('shuffle')} ${on ? tl('Pick again') : tl('Pick a team')}</button>${close}</div>`;
  }

  if (r.open === 'list') {
    const text = val(r.list, pref(c, 'list'), ''), n = listLines(text).length, take = !!pref(c, 'take');
    const items = on ? arr(t.items) : [];
    return html`${heading}
      <label class="fld"><span class="fld-l">${tl('One per line: topics, names, questions')}</span>
        <textarea rows="5" maxlength="4000" dir="auto" placeholder="${tl('Patience') + '\n' + tl('Gratitude') + '\n' + tl('Honesty')}" data-oninput="${e => { r.list = e.target.value; }}"
          data-onchange="${e => setPref(c.code, 'list', e.target.value)}">${text}</textarea></label>
      <label class="check"><input type="checkbox" ${take ? 'checked' : ''} data-onchange="${e => setPref(c.code, 'take', e.target.checked || null)}">
        <span>${tl('Take each pick off the list')}<small>${tl('So the same one is not picked twice.')}</small></span></label>
      ${on && items[t.pick] != null ? html`<p class="tl-result"><b dir="auto">${items[t.pick]}</b></p>` : ''}
      <div class="tl-row"><button class="btn primary big" ${n ? '' : 'disabled'} data-onclick="${go(() => pickList(c, val(r.list, pref(c, 'list'), '')))}">${tic('shuffle')} ${n ? tl('Pick one of {n}', { n }) : tl('Type a list first')}</button>${close}</div>`;
  }

  if (r.open === 'timer') {
    const label = val(r.label, pref(c, 'label'), '');
    const start = secs => go(() => startTimer(c, secs, val(r.label, pref(c, 'label'), '').trim()));
    const mins = String(r.mins).trim().replace(',', '.'), typed = +mins > 0 && +mins <= 120;
    const left = on ? timerLeft(t) : 0;
    if (on && t.endsAt && left) second(t.endsAt);
    return html`${heading}
      ${on ? html`<div class="tl-clock ${left ? '' : 'up'}"><b>${left ? mmss(left) : tl('Time is up')}</b>${t.label ? html`<span dir="auto">${t.label}</span>` : ''}${!t.endsAt && left ? html`<span>${tl('Paused')}</span>` : ''}</div>
        <div class="tl-row three">
          ${!left ? '' : t.endsAt ? html`<button class="btn big" data-onclick="${go(() => pauseTimer(c, t))}">${tic('pause')} ${tl('Pause')}</button>`
            : html`<button class="btn primary big" data-onclick="${go(() => resumeTimer(c, t))}">${tic('play')} ${tl('Carry on')}</button>`}
          <button class="btn big" data-onclick="${go(() => addMinute(c, t))}">${tic('plus')} ${tl('1 minute')}</button>
          <button class="btn big" data-onclick="${go(() => closeTool(c.code))}">${tic('x')} ${tl('Stop')}</button>
        </div>` : ''}
      <label class="fld"><span class="fld-l">${tl('Words under the clock (you can leave this empty)')}</span>
        <input type="text" maxlength="40" dir="auto" placeholder="${tl('Talk it over')}" value="${label}" data-oninput="${e => { r.label = e.target.value; }}" data-onchange="${e => setPref(c.code, 'label', e.target.value.trim())}"></label>
      <div class="tl-sugg">${[tl('Talk it over'), tl('Break'), tl('Think quietly')].map(s => html`<button class="btn sm ${label === s ? 'on' : ''}" data-onclick="${() => { r.label = s; return setPref(c.code, 'label', s); }}">${s}</button>`)}</div>
      <span class="fld-l">${on ? tl('Start a new countdown') : tl('Start a countdown')}</span>
      <div class="tl-times">${[[30, tl('30 sec')], [60, tl('1 min')], [120, tl('2 min')], [180, tl('3 min')], [300, tl('5 min')]].map(([s, l]) => html`<button class="btn big ${on ? '' : 'primary'}" data-onclick="${start(s)}">${l}</button>`)}</div>
      <form class="tl-row" data-onsubmit="${() => (typed ? c.act(() => startTimer(c, +mins * 60, val(r.label, pref(c, 'label'), '').trim())) : null)}">
        <input type="text" inputmode="decimal" maxlength="5" placeholder="${tl('Minutes')}" value="${r.mins}" aria-label="${tl('Minutes')}" data-oninput="${e => { r.mins = e.target.value; }}">
        <button class="btn big" type="submit">${tl('Start')}</button></form>
      ${tip(tl('It ends with a soft glow on the big screen, with no sound.'))}`;
  }

  if (r.open === 'groups') {
    const n = Math.max(2, Math.min(6, val(r.n, pref(c, 'groups'), 2)));
    const of = on ? t.of || {} : {}, cnt = on ? +t.n || n : n;
    return html`${heading}
      <span class="fld-l">${tl('How many groups?')}</span>
      <div class="tl-nums">${[2, 3, 4, 5, 6].map(k => html`<button class="btn big ${n === k ? 'on' : ''}" ${k > Math.max(2, nTeams) ? 'disabled' : ''} data-onclick="${() => { r.n = k; }}">${k}</button>`)}</div>
      ${nTeams < 2 ? html`<p class="muted">${tl('At least two teams need to have joined.')}</p>` : tip(tln(nTeams, 'The {n} team that joined are shared out at random, as evenly as they go. Each phone shows its own group.', 'The {n} teams that joined are shared out at random, as evenly as they go. Each phone shows its own group.'))}
      ${on ? html`<div class="tl-groups">${GROUPS.slice(0, cnt).map((g, gi) => html`<div class="tl-grp" style="--c:${g.col}"><b>${groupName(gi)}</b>
        ${Object.keys(of).filter(id => of[id] === gi && c.teams[id]).map(id => html`<span>${chip(c.teams[id])} ${c.nameOf(id)}</span>`)}</div>`)}</div>` : ''}
      <div class="tl-row"><button class="btn primary big" ${nTeams < 2 ? 'disabled' : ''} data-onclick="${go(() => sortGroups(c, n))}">${tic('shuffle')} ${on ? tl('Shuffle again') : tl('Sort into groups')}</button>
        ${on ? html`<button class="btn big" data-onclick="${go(() => closeTool(c.code))}">${tic('x')} ${tl('Clear')}</button>` : ''}</div>`;
  }

  if (r.open === 'join') {
    return html`${heading}
      ${tip(tl('The QR code and the join code, as big as they go, for rooms where it is hard to scan from the seats.'))}
      <div class="tl-row">${on ? html`<button class="btn big" data-onclick="${go(() => closeTool(c.code))}">${tic('x')} ${tl('Take it off the screen')}</button>`
        : html`<button class="btn primary big" data-onclick="${go(() => put(c.code, { kind: 'join', id: newId(), at: now() }))}">${tic('qr')} ${tl('Show the join code big')}</button>`}</div>`;
  }

  // Pick a number
  const max = val(r.max, pref(c, 'max'), 6), ok = Math.round(+max) >= 2 && Math.round(+max) <= 999;
  return html`${heading}
    <label class="fld"><span class="fld-l">${tl('From 1 up to')}</span>
      <input type="number" min="2" max="999" inputmode="numeric" value="${max}" data-oninput="${e => { r.max = e.target.value; }}"></label>
    ${on ? html`<p class="tl-result"><b>${t.pick}</b> <span class="muted">${tl('from 1 to {n}', { n: t.max })}</span></p>` : ''}
    <div class="tl-row"><button class="btn primary big" ${ok ? '' : 'disabled'} data-onclick="${go(() => pickNumber(c, val(r.max, pref(c, 'max'), 6)))}">${tic('dice')} ${on ? tl('Pick again') : tl('Pick a number')}</button>${close}</div>`;
}

// The strip above Eyes up and Leaderboard while a tool is on the big screen: close it from any tab.
export function toolBar(c) {
  const t = c.pub && c.pub.tool;
  if (!t) return '';
  let extra = '';
  if (t.kind === 'timer') {
    const left = timerLeft(t);
    if (t.endsAt && left) second(t.endsAt);
    extra = left ? (t.endsAt ? mmss(left) : tl('{time}, paused', { time: mmss(left) })) : tl('Time is up');
  }
  const onAt = tl('On screen: {x}').split('{x}');
  return html`<div class="tl-bar">
    <button class="tl-bar-l" data-onclick="${() => { if (c.goTools) c.goTools(); R.open = t.kind; }}">${tic((TOOLS.find(x => x.k === t.kind) || {}).ic || 'list')}<span>${extra ? html`<b>${extra}</b> · ` : ''}${onAt[0]}<b>${toolLabel(t.kind)}</b>${onAt[1] || ''}</span></button>
    ${t.kind === 'timer' && timerLeft(t) ? html`<button class="btn sm" aria-label="${t.endsAt ? tl('Pause') : tl('Carry on')}" data-onclick="${() => c.act(() => (t.endsAt ? pauseTimer(c, t) : resumeTimer(c, t)))}">${tic(t.endsAt ? 'pause' : 'play')}</button>` : ''}
    <button class="btn sm primary" data-onclick="${() => c.act(() => closeTool(c.code))}">${tic('x')} ${tl('Close')}</button>
  </div>`;
}

// ---------- the big screen ----------

const nameFor = (m, id) => clip((m.pub && m.pub.names && m.pub.names[id]) || (m.autoNames && m.teams && m.teams[id] && m.teams[id].name) || t('New team'), 24);

const qrCache = new Map();
function qr(url) {
  if (!qrCache.has(url)) { let s = ''; try { s = qrSvg(url); } catch (e) { s = ''; } qrCache.set(url, s); }
  return raw(qrCache.get(url));
}

export function toolStage(m, tool) {
  if (!tool || !tool.kind) return '';
  return html`<div class="tl-ov k-${tool.kind}" data-key="tool-${tool.kind}"><div class="tl-in" data-key="${tool.id || tool.kind}">${stageBody(m, tool)}</div></div>`;
}

function stageBody(m, k) {      // (k: the tool; t() is a sentence in the big screen's language)
  if (k.kind === 'team') {
    const ids = arr(k.ids).filter(id => m.teams && m.teams[id]), all = arr(k.ids), { cur, landed } = rollNow(k);
    const on = all[cur];
    return html`<div class="tl-ttl">${tic('shuffle')}<span>${landed ? t('Picked') : t('Picking a team')}</span></div>
      <div class="tl-chips ${landed ? 'landed' : ''}" style="--tk:${ids.length > 26 ? .46 : ids.length > 16 ? .56 : ids.length > 9 ? .74 : 1}">${ids.map(id => html`<span class="tchip ${id === on ? 'on' : ''}" data-key="${id}">${chip(m.teams[id])}<span class="nm" dir="auto">${nameFor(m, id)}</span></span>`)}</div>
      ${landed && m.teams && m.teams[k.pick] ? html`<p class="tl-big" data-key="up-${k.id}">${t('{name}, you are up', { name: nameFor(m, k.pick) })}</p>` : html`<p class="tl-big wait" data-key="wait-${k.id}">&nbsp;</p>`}`;
  }
  if (k.kind === 'list') {
    const items = arr(k.items), { cur, landed } = rollNow(k), text = clip(items[cur], 120);
    return html`<div class="tl-ttl">${tic('list')}<span>${landed ? t('Picked') : t('Picking one')}</span></div>
      <div class="tl-card ${landed ? 'landed' : ''} ${text.length > 40 ? 'long' : ''}" data-key="${landed ? 'land' : 'roll'}"><span data-key="i${cur}" dir="auto">${text}</span></div>
      <p class="tl-sub">${landed ? t('One of {n}', { n: items.length }) : html`&nbsp;`}</p>`;
  }
  if (k.kind === 'number') {
    const { cur, landed } = rollNow(k);
    return html`<div class="tl-ttl">${tic('dice')}<span>${landed ? t('The number is') : t('Picking a number')}</span></div>
      <div class="tl-num ${landed ? 'landed' : ''}" data-key="${landed ? 'land' : 'roll'}"><b data-key="n${cur}">${cur}</b></div>
      <p class="tl-sub">${t('From 1 to {n}', { n: k.max })}</p>`;
  }
  if (k.kind === 'timer') {
    const left = timerLeft(k), total = Math.max(1, +k.total || 1), f = left ? Math.max(0, Math.min(1, left / total)) : 1; // a full ring glows when time is up
    const running = !!k.endsAt && left > 0;
    if (running) second(k.endsAt);      // (the ring moves on by itself in between, as the redraws moved it)
    glide('.tl-timer .arc', running ? () => { const l = timerLeft(k); return l > 0 ? Math.max(0, Math.min(1, l / total)) : null; } : null, (el, k) => { el.style.strokeDashoffset = (289.03 * (1 - k)).toFixed(2); }, el => stepFor(el.ownerSVGElement || el, total, 2.8903));
    const C = 289.03; // the ring's length: 2 × π × 46
    return html`<div class="tl-timer ${left ? '' : 'up'} ${running ? '' : left ? 'paused' : ''}">
      <svg class="tl-ring" viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="46"/>
        <circle class="arc" cx="50" cy="50" r="46" style="stroke-dasharray:${C};stroke-dashoffset:${(C * (1 - f)).toFixed(2)}"/></svg>
      <div class="tl-face">${left ? html`<b>${mmss(left)}</b>` : html`<b class="sm">${t('Time is up')}</b>`}
        ${k.label ? html`<span dir="auto">${k.label}</span>` : ''}${left && !running ? html`<em>${t('Paused')}</em>` : ''}</div>
    </div>`;
  }
  if (k.kind === 'groups') {
    const of = k.of || {}, n = Math.max(2, Math.min(6, +k.n || 2));
    const groups = GROUPS.slice(0, n).map((g, gi) => ({ ...g, ids: Object.keys(of).filter(id => of[id] === gi && m.teams && m.teams[id]) }));
    return html`<div class="tl-ttl">${tic('groups')}<span>${t('Your groups')}</span></div>
      <div class="tl-gs" style="--n:${n}">${groups.map((g, gi) => html`<div class="tl-g" style="--c:${g.col};--i:${gi}">
        <div class="tl-g-h">${groupName(gi)}</div>
        <div class="tl-g-b">${g.ids.length ? g.ids.map((id, k) => html`<span class="tl-g-t" style="--k:${k}">${chip(m.teams[id])}<span dir="auto">${nameFor(m, id)}</span></span>`) : html`<span class="tl-g-e">${t('No one yet')}</span>`}</div>
      </div>`)}</div>`;
  }
  if (k.kind === 'join') {
    return html`<div class="tl-join">
      ${m.joinUrl ? html`<div class="tl-qr">${qr(m.joinUrl)}</div>` : ''}
      <div class="tl-join-t">
        <div class="lobby-step">${t('On one phone per team, go to')}</div>
        <div class="tl-url" dir="ltr">${m.joinHost || ''}</div>
        <div class="lobby-step">${t('and enter the code')}</div>
        <div class="tl-code" dir="ltr">${[...String(m.code || '')].map((ch, i) => html`<span style="--i:${i}">${ch}</span>`)}</div>
      </div>
    </div>`;
  }
  return '';
}

// ---------- the team phone ----------

// A group's name in the phone's own language (GROUPS keeps the English, for the big screen and the remote).
const groupName = k => (k === 0 ? t('Green') : k === 1 ? t('Blue') : k === 2 ? t('Red') : k === 3 ? t('Gold') : k === 4 ? t('Purple') : k === 5 ? t('Teal') : GROUPS[k].name);
export function toolPhone(c) {
  const tl = c.pub && c.pub.tool;
  if (!tl) return null;
  const sec = (key, mark, title, sub) => html`<section class="ph-big tl-ph" data-key="tl-${key}">${mark}<h2>${title}</h2>${sub ? html`<p class="hint">${sub}</p>` : ''}</section>`;
  if (tl.kind === 'groups') {
    // Every group with who is in it, as on the big screen; this team's own group first and marked.
    const of = tl.of || {}, n = Math.max(2, Math.min(6, +tl.n || 2)), gi = of[c.me], g = gi != null ? GROUPS[gi] : null;
    const groups = GROUPS.slice(0, n).map((x, k) => ({ ...x, k, ids: Object.keys(of).filter(id => of[id] === k && c.teams && c.teams[id]) }));
    if (g) groups.sort((x, y) => (y.k === gi) - (x.k === gi));
    return html`<section class="ph-stack tl-ph" data-key="tl-g-${tl.id}-${gi == null ? '' : gi}">
      <div class="ph-big"><div class="tl-ph-disc sm" style="${g ? `--c:${g.col}` : ''}">${tic('groups')}</div><h2>${g ? t('You are in the {name} group', { name: groupName(gi) }) : t('Your groups')}</h2>${g ? '' : html`<p class="hint">${t('Ask the teacher which group to join.')}</p>`}</div>
      ${groups.map(x => html`<div class="tl-ph-g ${x.k === gi ? 'me' : ''}" style="--c:${x.col}"><div class="tl-ph-gh">${groupName(x.k)}</div>
        <div class="tl-ph-gb">${x.ids.length ? x.ids.map(id => html`<span class="tl-ph-gt">${chip(c.teams[id])}<span>${nameFor(c, id)}</span></span>`) : html`<span class="tl-ph-ge">${t('No one yet')}</span>`}</div></div>`)}
    </section>`;
  }
  if (tl.kind === 'team') {
    const landed = landedOnPhone(tl);
    if (!landed) return sec(`t-${tl.id}`, html`<div class="tl-ph-disc">${tic('shuffle')}</div>`, t('Picking a team'), t('See the big screen.'));
    if (tl.pick === c.me) return sec(`t-${tl.id}-me`, html`<div class="tl-ph-disc me">${tic('shuffle')}</div>`, t('Your team is up'), t('Eyes on the teacher.'));
    return sec(`t-${tl.id}-o`, html`<div class="tl-ph-disc">${tic('shuffle')}</div>`, t('{name} is up', { name: nameFor(c, tl.pick) }), t('See the big screen.'));
  }
  if (tl.kind === 'timer') {
    if (c.live) return null; // answers are open: the phone stays on the question, and the clock is on the big screen
    const left = timerLeft(tl);
    if (tl.endsAt && left) second(tl.endsAt);
    return sec(`c-${tl.id}`, html`<div class="tl-ph-clock ${left ? '' : 'up'}">${left ? mmss(left) : t('Time is up')}</div>`, tl.label || (left ? t('Countdown') : t('Big screen')), left && !tl.endsAt ? t('Paused') : '');
  }
  if (tl.kind === 'list' || tl.kind === 'number') {
    // What was picked, once the shuffle on the big screen has landed (the phone does not shuffle along: nothing moves here).
    const list = tl.kind === 'list', ic = html`<div class="tl-ph-disc sm">${tic(list ? 'list' : 'dice')}</div>`;
    if (!landedOnPhone(tl)) return sec(`p-${tl.id}`, ic, list ? t('Picking one') : t('Picking a number'), t('See the big screen.'));
    if (list) {
      const items = arr(tl.items), text = clip(items[tl.pick], 120);
      return html`<section class="ph-big tl-ph" data-key="tl-p-${tl.id}-in">${ic}<h2>${t('Picked')}</h2><div class="ph-card tl-ph-pick">${text}</div><p class="hint">${t('One of {n}', { n: items.length })}</p></section>`;
    }
    return html`<section class="ph-big tl-ph" data-key="tl-p-${tl.id}-in">${ic}<h2>${t('The number is')}</h2><div class="tl-ph-clock">${tl.pick}</div><p class="hint">${t('From 1 to {n}', { n: tl.max })}</p></section>`;
  }
  return null; // the join code: phones carry on as they were
}

// Has the shuffle on the big screen landed? A phone shows only the result, so instead of drawing every step it waits with ONE
// timer for the moment of landing (performance rule 1), and draws once then. The timer only redraws a team phone that is still open.
let landT = 0, landAt = 0;
function landedOnPhone(t) {
  const roll = arr(t.roll), n = roll.length;
  if (n < 2 || stillPlease()) return true;
  let ms = 0; for (let i = 0; i < n - 1; i++) ms += stepMs(i, n);
  const at = (+t.at || 0) + ms, wait = at - now();
  if (wait <= 0) return true;
  if (!landT || landAt !== at) { clearTimeout(landT); landAt = at; landT = setTimeout(() => { landT = 0; if (document.documentElement.dataset.view === 'play') invalidate(); }, wait + 30); }
  return false;
}
