// The big screen. stage(model) draws whatever the leader is showing right now.
// The same drawing is reused for the small preview in the lesson builder.
//
// model: { title, code, joinHost, joinUrl, autoNames, pub, teams, marks }
import { html, raw, arr } from './ui.js';
import { db } from './db.js';
import { rosette } from './themes.js';
import { icon, star, chip, shape, burst, LETTERS } from './icons.js';
import { TYPES, blankParts, optionTexts, optLook } from './blocks.js';
import { imgSrc } from './images.js';
import { spotStage } from './spot.js';
import { clueStage, clueHave, pointsAt, clueFit } from './clues.js';
import { cleanAt, placing } from './slide-pic.js';
import { qrSvg } from './qr.js';
import { APP_NAME } from './brand.js';
import { closing } from './settings.js';
import { toolStage } from './tools.js';
import { cloudStage } from './cloud.js';
import { memStage } from './memorise.js';
import { mosaicBoard } from './mosaic.js';
import { turnsStage } from './top-turns.js';
import { buzzerStage } from './buzzer.js';
import { t, tn, lang } from './i18n.js';
import { lw, lwPub, asWritten } from './lesson-words.js';

const clip = (s, n) => String((s == null ? '' : s)).slice(0, n);
const size = (text, steps) => { const n = String(text || '').length; for (const [max, cls] of steps) if (n <= max) return cls; return ''; };
const lines = body => String(body || '').split('\n').map(l => l.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
// The big screen's fixed words go through t() / tn() as BASE sentences (the big screen loads only the base file; i18n.js), in the
// halaqah's own language (view-tv.js, meta.lang). A sentence with a bold part (a number, a name, the code) keeps {x} where it goes:
// K fills every placeholder with itself (so a name keeps its own direction in another language), and bold() puts the parts in.
const K = { n: '{n}', all: '{all}', name: '{name}', half: '{half}', code: '{code}', place: '{place}' };
const bold = (s, v) => s.split(/\{(\w+)\}/).map((x, i) => (i % 2 ? (Object.prototype.hasOwnProperty.call(v, x) ? v[x] : '{' + x + '}') : x));
// What kind of question it is, in the big screen's language (blocks.js TYPES keeps the English; view-play.js KIND is the same list).
const KIND = {
  choice: () => t('Multiple choice'), truefalse: () => t('True or false'), blank: () => t('Fill in the blank'), match: () => t('Matching'),
  order: () => t('Put in order'), guess: () => t('Closest guess'), short: () => t('Short answer'), poll: () => t('Poll'), top: () => t('Top Answers'),
  cloud: () => t('Word cloud'), clues: () => t('Clue by clue'), spot: () => t('Find it on the picture'), buzzer: () => t('Buzzer round'),
};
const kindOf = type => (KIND[type] ? KIND[type]() : TYPES[type].label);
// The garden's caption ("only a reminder") is never translated: on a page in another language it says it is English.
const EN = raw(' lang="en"');
const asEn = () => (lang() === 'en' ? '' : EN);

// A team's name as the room may see it: only once approved, unless names are auto-approved.
export function teamName(m, id) {
  const approved = m.pub && m.pub.names && m.pub.names[id];
  const name = approved || (m.autoNames && m.teams && m.teams[id] && m.teams[id].name) || '';
  return clip(name, 24);
}

export function ranking(m) {
  const scores = (m.pub && m.pub.scores) || {}, res = (m.pub && m.pub.last && m.pub.last.res) || {};
  const rows = Object.entries(m.teams || {}).map(([id, team]) => ({
    id, team, name: teamName(m, id) || t('New team'), score: +scores[id] || 0, delta: (res[id] && +res[id].d) || 0,
  }));
  rows.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  rows.forEach((r, i) => { r.rank = i; });
  return rows;
}

const qrCache = new Map();
function qr(url) {
  if (!qrCache.has(url)) { let s = ''; try { s = qrSvg(url); } catch { s = ''; } qrCache.set(url, s); }
  return raw(qrCache.get(url));
}

export function stage(m) {
  const p = lwPub(m.pub) || {}, idx = (p.idx == null ? -1 : p.idx), b = p.block;
  if ((p.garden && p.garden.g) || shown) setTimeout(syncGarden, 0); // a shown garden: start or stop its picture after drawing
  const inLobby = idx < 0 || !b;
  const key = inLobby ? 'lobby' : `${b.id}-${p.step === 'ready' ? 'r' : 'l'}`;
  const prog = !inLobby && p.total ? ((idx + 1) / p.total) * 100 : 0;
  return html`<div class="stage">
    <div class="st-top">
      <span class="ttl">${star()}<span dir="auto">${clip(m.title ? lw(m.title) : APP_NAME, 60)}</span></span>
      ${!inLobby && m.code ? html`<span class="join">${bold(t('Join at {place} with code {code}', { place: m.joinHost, code: '{code}' }), { code: html`<b>${m.code}</b>` })}</span>` : ''}
    </div>
    <div class="st-main" data-key="${key}">${inLobby ? lobby(m) : main(m, b, p)}</div>
    ${p.season ? season(p.season, m) : p.board || p.ended ? board(m, p) : ''}
    ${p.spot ? html`<div class="spot"><div class="spot-in"><div class="eyebrow">${icon('chat')} ${t('A question from the room')}</div><p class="${size(p.spot.text, [[120, 'lg'], [1e9, 'md']])}" dir="auto">${clip(p.spot.text, 400)}</p></div></div>` : ''}
    ${p.tool ? toolStage(m, p.tool) : ''}
    ${p.garden && p.garden.g ? shownGarden(p.garden) : ''}
    <i class="st-prog" style="width:${prog.toFixed(1)}%"></i>
  </div>`;
}

// ---------- a student's garden, put up by the leader from the remote (pub.garden) ----------
// pub.garden = { name, at, g: snapshot (garden/model.js), sky: { lat, lon } | null, season }. The picture is
// a canvas the page keeps (data-keep); the drawing code is loaded only when a garden is shown.
let shown = null, wanted = null; // shown: { host, garden }; wanted: the pub.garden on screen now

function shownGarden(sg) {
  const key = `sg${+sg.at || 0}-${clip(sg.name, 24)}`;
  wanted = sg;
  return html`<div class="sg" data-key="${key}">
    <div class="sg-host" data-keep></div>
    <div class="sg-cap">${sg.common ? t('Our class garden') : t('{name}’s garden', { name: clip(sg.name, 24) })}${sg.g && typeof sg.g.name === 'string' && sg.g.name.trim() ? html`<span class="sg-gname" dir="auto">${clip(sg.g.name.trim(), 24)}</span>` : ''}<small${asEn()}>This garden is only a reminder. The real reward is with Allah\u00A0ﷻ.</small></div>
  </div>`;
}

function syncGarden() {
  const host = document.querySelector('.stage .sg-host');
  if (shown && shown.host !== host) { try { if (shown.garden) shown.garden.destroy(); } catch (err) { console.warn(err); } shown = null; }
  if (!host || shown) return;
  const me = shown = { host, garden: null };
  const canvas = document.createElement('canvas');
  host.appendChild(canvas);
  const ours = !!(wanted && wanted.common && wanted.n != null);      // the class garden is a scene of its own
  import(ours ? './garden/lake.js' : './garden/scene.js').then(mod => {
    if (shown !== me) return;
    const sg = wanted || {};
    if (ours) { me.garden = mod.createLake(canvas, { still: true, tour: true }); me.garden.set({ n: +sg.n || 0, day: sg.day || {}, sky: sg.sky && isFinite(sg.sky.lat) && isFinite(sg.sky.lon) ? { lat: +sg.sky.lat, lon: +sg.sky.lon } : null }); me.garden.start(); return; }
    me.garden = mod.createGarden(canvas, { readonly: true, tour: true });
    // look: the student's colours (in the copy they offered); season: 'ramadan' | 'eid' | '' (the teacher's setting, sent by the remote)
    const g = sg.g || {};
    me.garden.set({ g, sky: sg.sky && isFinite(sg.sky.lat) && isFinite(sg.sky.lon) ? { lat: +sg.sky.lat, lon: +sg.sky.lon } : null, rest: 0, lines: [],
      look: g.look && typeof g.look === 'object' ? g.look : {}, lawn: +sg.lawn || 0, season: sg.season === 'ramadan' || sg.season === 'eid' ? sg.season : '', feast: sg.feast || null,
      // as the student chose (HANDOFF.md 10.2 P1.3): at sunrise, at sunset or at night; else the real hour. The tour begins at g.fav.
      when: g.when === 'rise' || g.when === 'set' || g.when === 'night' ? g.when : null });
    if (me.garden.start) me.garden.start();
  }).catch(err => {
    console.warn('The garden picture could not load:', err);
    if (shown !== me) return;
    host.innerHTML = '<div class="sg-wait"><div class="card"></div></div>'; host.querySelector('.card').textContent = t('The garden is being prepared');
  });
}
window.addEventListener('resize', () => { if (shown && shown.garden && shown.garden.resize) shown.garden.resize(); });
// The big screen is left: a garden on it stops and gives its memory back (it went on drawing, unseen, sixty times a second).
export function stageLeave() { if (shown) { try { if (shown.garden) shown.garden.destroy(); } catch (err) { console.warn(err); } shown = null; } wanted = null; }

function lobby(m) {
  // (m.solo: everyone uses their own phone, so it speaks of people, not of teams; --tk: the more there are, the smaller their names, so that all stand in the room)
  const ids = Object.keys(m.teams || {}), n = ids.length, solo = m.solo;
  return html`<div class="lobby">
    <div class="lobby-join ${m.joinUrl ? 'has-qr' : ''}">
      <div class="eyebrow">${t('Join the halaqah')}</div>
      ${m.hi ? html`<p class="lobby-hi" dir="auto">${clip(m.hi, 80)}</p>` : ''}
      ${m.joinUrl
        ? html`<div class="lobby-step">${solo ? t('Scan with your camera') : t('One phone per team: scan with your camera')}</div>
      <div class="qr">${qr(m.joinUrl)}</div>
      <div class="lobby-step">${bold(t('or go to {place} and enter', { place: '{place}' }), { place: html`<b class="lobby-url" dir="ltr">${m.joinHost}</b>` })}</div>`
        : html`<div class="lobby-step">${solo ? t('On your phone, go to') : t('On one phone per team, go to')}</div>
      <div class="lobby-url" dir="ltr">${m.joinHost}</div>
      <div class="lobby-step">${t('and enter the code')}</div>`}
      <div class="lobby-code" dir="ltr" aria-label="${m.code}">${[...String(m.code || '')].map((ch, i) => html`<span style="--i:${i}">${ch}</span>`)}</div>
    </div>
    <div class="lobby-teams">
      <h2>${n ? (solo ? t('{n} in so far', { n }) : tn(n, '{n} team is in', '{n} teams are in')) : html`${solo ? t('Waiting for everyone to join') : t('Waiting for teams')}<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>`}</h2>
      <div class="teamgrid" style="--tk:${n > 32 ? .48 : n > 20 ? .58 : n > 14 ? .7 : n > 10 ? .84 : 1}">${ids.map(id => {
        const name = teamName(m, id);
        return html`<span class="tchip ${name ? '' : 'pending'}" data-key="${id}">${chip(m.teams[id])}<span class="nm" dir="auto">${name || (solo ? t('Someone new') : t('New team'))}</span></span>`;
      })}</div>
    </div>
  </div>`;
}

function main(m, b, p) {
  switch (b.type) {
    case 'title': return html`<div class="s-title">
      <div class="rosette">${raw(rosette())}</div>
      <h1 class="${size(b.title, [[18, 'xl'], [40, 'lg'], [1e9, 'md']])}" dir="auto">${b.title}</h1>
      ${b.subtitle ? html`<div class="divider">${star()}</div><p dir="auto">${b.subtitle}</p>` : ''}
    </div>`;
    case 'slide': return slide(b, m.edit);
    case 'board': return grid(m, b, p);
    case 'memorise': return memStage(b, p);
    case 'buzzer': return buzzerStage(m, b, p);
    case 'ayah': return html`<div class="s-ayah"><div class="frame">
      <div class="kind">${b.kind === 'hadith' ? t('Hadith') : t('Qur’an')}</div>
      ${b.arabic ? html`<p class="arabic ${size(b.arabic, [[90, 'lg'], [200, 'md'], [1e9, 'sm']])}" dir="rtl" lang="ar">${b.arabic}</p>` : ''}
      ${b.arabic && b.translation ? html`<div class="divider">${star()}</div>` : ''}
      ${b.translation ? html`<p class="trans ${size(b.translation, [[160, 'lg'], [320, 'md'], [1e9, 'sm']])}" dir="auto">${b.translation}</p>` : ''}
      ${b.reference ? html`<p class="ref" dir="auto">${b.reference}</p>` : ''}
    </div></div>`;
    default: return activity(m, b, p);
  }
}

function slide(b, edit) {
  const pts = lines(b.body), src = imgSrc(b.image), hasText = !!(b.heading || pts.length);
  const many = pts.length > 4 || pts.join('').length > 220;
  const at = src ? cleanAt(b.at) : null, pl = at && placing(at), grip = edit && src ? html`<i class="s-grip" title="Pull to change the size"></i>` : '';
  if (at) return html`<div class="s-slide placed ${pl.side} ${edit ? 'edit' : ''}">
    ${hasText ? html`<div class="s-text ${many ? 'many' : ''}" style="${pl.words}">${b.heading ? html`<h1 dir="auto">${b.heading}</h1>` : ''}
      ${pts.length ? html`<ul>${pts.map((l, i) => html`<li style="--i:${i}" dir="auto">${l}</li>`)}</ul>` : ''}</div>` : ''}
    <figure style="${pl.fig}"><img src="${src}" alt="" draggable="false">${b.caption ? html`<figcaption dir="auto">${b.caption}</figcaption>` : ''}${grip}</figure></div>`;
  return html`<div class="s-slide ${src && hasText ? 'with-img' : ''} ${src && !hasText ? 'only-img' : ''} ${edit ? 'edit' : ''}">
    ${hasText ? html`<div class="s-text ${many ? 'many' : ''}">
      ${b.heading ? html`<h1 dir="auto">${b.heading}</h1>` : ''}
      ${pts.length ? html`<ul>${pts.map((l, i) => html`<li style="--i:${i}" dir="auto">${l}</li>`)}</ul>` : ''}
    </div>` : ''}
    ${src ? html`<figure><img src="${src}" alt="" draggable="false">${b.caption ? html`<figcaption dir="auto">${b.caption}</figcaption>` : ''}${grip}</figure>` : ''}
  </div>`;
}

// Question Board: the grid of categories and points. catEn: a category's English (asWritten keeps its capitals when it shows as written).
const catEn = (m, ci) => { const b = m.pub && m.pub.block, c = b && arr(b.cats)[ci]; return c && c.name; };
function grid(m, b, p) {
  const cats = arr(b.cats), done = p.done || {}, rows = Math.max(1, ...cats.map(c => arr(c.tiles).length));
  const turn = p.turn && m.teams && m.teams[p.turn] ? p.turn : null;
  const left = cats.reduce((n, c) => n + arr(c.tiles).filter(x => !done[x.id]).length, 0);
  return html`<div class="qb">
    <div class="qb-top">
      <h1 dir="auto">${b.title && b.title !== 'Question Board' ? b.title : t('Question Board')}</h1>
      ${!left ? html`<span class="qb-turn">${t('Every question has been played')}</span>`
        : turn ? html`<span class="qb-turn" data-key="${turn}">${chip(m.teams[turn])}${bold(t('{name} picks next', K), { name: html`<b dir="auto">${teamName(m, turn) || t('Next team')}</b>` })}</span>` : ''}
    </div>
    <div class="qb-grid ${rows > 4 ? 'full' : ''}" style="--cols:${Math.max(1, cats.length)};--rows:${rows}">
      ${cats.map((c, ci) => html`<div class="qb-col" style="--i:${ci}">
        <div class="qb-cat ${size(c.name, [[14, 'lg'], [1e9, 'md']])}" dir="auto"${c.name ? asWritten(catEn(m, ci)) : ''}>${c.name || t('Category {n}', { n: ci + 1 })}</div>
        ${arr(c.tiles).map(x => html`<div class="qb-tile ${done[x.id] ? 'done' : ''}" data-key="${x.id}">${done[x.id] ? star() : x.points}</div>`)}
      </div>`)}
    </div>
  </div>`;
}

// Top Answers: the hidden answers, flipped over one at a time.
function topRows(m, b, p, rev) {
  const rows = arr(p.reveal && p.reveal.rows), n = b.n || rows.length;
  return html`<div class="ta ${n > 5 ? 'two' : ''}" style="--n:${n > 5 ? Math.ceil(n / 2) : n}">${Array.from({ length: n }, (_, i) => {
    const r = rev ? rows[i] || {} : {}, open = r.text != null;
    return html`<div class="ta-row ${open ? 'open' : ''}" data-key="${i}-${open ? 'o' : 'c'}" style="--i:${i}">
      <span class="ta-n">${i + 1}</span>
      ${open ? html`<span class="ta-text" dir="auto">${clip(r.text, 90)}</span><span class="ta-teams">${arr(r.teams).map(id => chip(m.teams && m.teams[id]))}</span><span class="ta-pts">${r.pts}</span>`
        : html`<span class="ta-hidden">${star()}${star()}${star()}</span>${rev && r.pts ? html`<span class="ta-pts dim">${r.pts}</span>` : ''}`}
    </div>`;
  })}</div>`;
}

function activity(m, b, p) {
  const now = db.now ? db.now() : Date.now();
  const ready = p.step === 'ready', live = p.step === 'live', rev = p.step === 'reveal';
  const nTeams = Object.keys(m.teams || {}).length;
  let q;
  if (b.type === 'blank') {
    const [before, after] = blankParts(b.sentence);
    const ans = rev && p.reveal ? p.reveal.answer : '';
    q = html`${before}<span class="blank ${ans ? 'filled' : ''}" ${ans ? raw('dir="auto"') : ''}>${ans || raw('&nbsp;')}</span>${after}`;
  } else q = b.question;
  const qText = b.type === 'blank' ? b.sentence : b.question;
  const by = p.by && m.teams && m.teams[p.by] ? p.by : null, who = by ? teamName(m, by) || t('Next team') : '';      // (Question Board: the team that picked this one)
  const pts = n => tn(n, '{n} point', '{n} points');
  const fit = b.type === 'clues' && !ready ? clueFit(b, p) : '';      // (Clue by clue: '' when the usual look has room for the clues)
  return html`<div class="act t-${b.type} ${p.step}${fit ? ' many' : ''}">
    <div class="act-top">
      <span class="pill" dir="auto"${b.cat ? asWritten(m.pub && m.pub.block && m.pub.block.cat) : ''}>${b.cat || kindOf(b.type)}</span>
      ${p.worth ? html`<span class="pill gold">${pts(b.type === 'clues' && live && p.clue ? pointsAt(p.worth, p.clue.n, p.clue.k) : p.worth)}</span>` : ''}
      ${by ? html`<span class="pill qb-by">${chip(m.teams[by])}${bold(t('{name} picked this one', K), { name: html`<b dir="auto">${who}</b>` })}</span>` : ''}
      ${b.type === 'top' ? html`<span class="pill gold">${tn(b.n, '{n} answer on the board', '{n} answers on the board')}</span>` : ''}
    </div>
    <h1 class="act-q ${size(qText, [[50, 'xl'], [110, 'lg'], [200, 'md'], [1e9, 'sm']])}" dir="auto">${q}</h1>
    <div class="act-body">${ready ? html`<p class="getready">${b.type === 'clues' ? tn(b.n, '{n} clue. The earlier you know it, the more points you get', '{n} clues. The earlier you know it, the more points you get') : t('Get ready')}</p>${by && nTeams > 1 && p.worth ? html`<p class="qb-rule">${bold(nTeams > 2 ? t('{all} points for {name}, {half} for every other team that is right. If {name} misses it, the others can win all {all}.', K) : t('{all} points for {name}, {half} for the other team. If {name} misses it, the other team can win all {all}.', K), { all: html`<b>${p.worth}</b>`, half: html`<b>${Math.round(p.worth / 2)}</b>`, name: who })}</p>` : ''}` : body(m, b, p, rev, fit)}</div>
    ${live && !b.turns ? html`<div class="act-status">${timer(p, now)}${b.type === 'clues' ? html`<div class="locked">${bold(t('{n} of {all} have it', K), { n: html`<b>${clueHave(p).length}</b>`, all: nTeams })}</div>` : nTeams && (m.marks || 0) >= nTeams ? html`<div class="locked all" data-key="all">${icon('check')} ${t('All locked in')}</div>` : html`<div class="locked">${bold(t('{n} of {all} locked in', K), { n: html`<b>${m.marks || 0}</b>`, all: nTeams })}</div>`}</div>` : ''}
  </div>`;
}

function body(m, b, p, rev, fit) {
  if (b.type === 'choice' || b.type === 'poll' || b.type === 'truefalse') return options(b, p, rev);
  if (b.type === 'top' && b.turns) return turnsStage(m, b, p, topRows, teamName);
  if (b.type === 'top') return topRows(m, b, p, rev);
  if (b.type === 'cloud') return cloudStage(p, rev);
  if (b.type === 'spot') { const res = (p.last && p.last.id === b.id && p.last.res) || {}; return spotStage(b, rev ? p.reveal || {} : null, Object.keys(res).map(id => ({ id, chip: chip(m.teams && m.teams[id]), name: teamName(m, id) || t('Team'), res: res[id] }))); }
  if (b.type === 'match' || b.type === 'order' || b.type === 'guess') return puzzle(m, b, p, rev);
  // The big screen never names who was right or wrong, only how many: phones tell each team privately.
  if (b.type === 'clues' && !rev) return clueStage(b, p, false, '', fit); // "N of M have it" stands in the status line
  if (b.type === 'blank' || b.type === 'clues') {
    if (!rev) return html`<p class="getready">${t('Type your answer on your phone')}</p>`;
    const clues = b.type === 'clues';
    const res = (p.last && p.last.res) || {};
    const ids = Object.keys(res);
    const teams = tally(res, ids);
    return clues ? clueStage(b, p, true, teams, fit) : teams;
  }
  const wall = Object.entries(p.wall || {});
  if (!wall.length) return html`<p class="getready">${rev ? t('Thank you for your answers') : t('Write your answer on your phone')}</p>`;
  const res = (p.last && p.last.id === b.id && p.last.res) || {};
  return html`<div class="wall n${Math.min(wall.length, 6)}">${wall.map(([id, w]) => html`<div class="note ${res[id] && res[id].d > 0 ? 'starred' : ''}" data-key="${id}" style="--c:${w.col || 'var(--accent)'}"><p dir="auto">${clip(w.text, 280)}</p>${w.name ? html`<small dir="auto">${clip(w.name, 24)}</small>` : ''}${res[id] && res[id].d > 0 ? html`<span class="note-star">${star()} +${res[id].d}</span>` : ''}</div>`)}</div>`;
}

// How many teams were right, with no names: "3 of 5 teams got it". whole: a puzzle, where right means "got it all right".
function tally(res, ids, whole) {
  const n = ids.filter(id => res[id] && res[id].ok).length, of = ids.length;
  const say = !of ? t('No answers came in')
    : n === of ? (of === 1 ? (whole ? t('The team got it all right!') : t('The team got it!')) : of === 2 ? (whole ? t('Both teams got it all right!') : t('Both teams got it!'))
      : whole ? t('All {n} teams got it all right!', { n: of }) : t('All {n} teams got it!', { n: of }))
    : !n ? t('No team got this one')
    : bold(whole ? tn(of, '{n} of {all} team got it all right', '{n} of {all} teams got it all right', K) : tn(of, '{n} of {all} team got it', '{n} of {all} teams got it', K), { n: html`<b>${n}</b>`, all: of });
  return html`<p class="getready stage-tally">${say}</p>`;
}

const numText = v => (typeof v === 'number' && Number.isFinite(v) ? String(Math.round(v * 1e4) / 1e4) : '–');

// Matching, put in order and closest guess: the puzzle while teams work on it, the answer after.
function puzzle(m, b, p, rev) {
  const r = rev ? p.reveal || {} : null, res = (p.last && p.last.id === b.id && p.last.res) || {}, ids = Object.keys(res);
  const near = ids.filter(id => res[id].ok && typeof res[id].v === 'number').map(id => res[id].v);
  const close = [...new Set(near.map(numText))];
  const teams = !r ? '' : b.type !== 'guess' ? tally(res, ids, true)
    : !ids.length ? html`<p class="getready">${t('No answers came in')}</p>`
    : near.length ? html`<p class="getready stage-tally">${bold(t('Closest guess: {n}', K), { n: html`<b>${close.length > 1 ? t('{a} and {b}', { a: close[0], b: close.slice(1).join(', ') }) : close[0]}</b>` })}</p>` : '';
  if (b.type === 'guess') return r
    ? html`<div class="pz"><div class="gs-num"><b>${numText(+r.answer)}</b>${r.unit ? html`<span dir="auto">${clip(r.unit, 40)}</span>` : ''}</div>${teams}</div>`
    : html`<p class="getready">${t('Agree on a number and type it on your phone')}</p>`;
  if (b.type === 'match') {
    const left = r ? arr(r.pairs).map(x => x.a) : arr(b.left), right = r ? arr(r.pairs).map(x => x.b) : arr(b.right);
    return html`<div class="pz"><div class="mt ${r ? 'done' : ''} ${r || left.length > 4 ? 'many' : ''}">${left.map((x, i) => html`<div class="mt-row" style="--i:${i}">
      <span class="mt-a"><i>${i + 1}</i><span dir="auto">${clip(x, 90)}</span></span>
      <span class="mt-b">${r ? '' : html`<i>${'ABCDEF'[i]}</i>`}<span dir="auto">${clip(right[i] || '', 90)}</span></span></div>`)}</div>${teams}</div>`;
  }
  const items = r ? arr(r.order) : arr(b.items);
  return html`<div class="pz"><div class="od ${r ? 'done' : ''} ${r || items.length > 4 ? 'many' : ''}">${items.map((x, i) => html`<div class="od-row" style="--i:${i}">${r ? html`<i>${i + 1}</i>` : ''}<span dir="auto">${clip(x, 90)}</span></div>`)}</div>${teams}</div>`;
}

function options(b, p, rev) {
  const opts = b.type === 'truefalse' ? [t('True'), t('False')] : optionTexts(b), r = rev ? p.reveal || {} : null;
  const counts = r ? opts.map((_, i) => +((r.counts || [])[i]) || 0) : null;
  const total = counts ? counts.reduce((a, c) => a + c, 0) : 0;
  const hasRight = r && typeof r.correct === 'number';
  const long = opts.some(o => o.length > 46);
  return html`<div class="opts n${opts.length} ${long ? 'long' : ''}">${opts.map((o, i) => {
    const pct = total ? Math.round((counts[i] / total) * 100) : 0;
    const state = !r ? '' : !hasRight ? 'shown' : r.correct === i ? 'right' : 'wrong';
    const look = optLook(b, i);
    return html`<div class="opt c${look} ${state}" style="--i:${i};--p:${r ? pct : 0}%">
      <i class="fill"></i><span class="shape">${shape(look)}</span><span class="txt" dir="auto">${o}</span>
      ${r ? html`<span class="cnt" data-count="${hasRight ? counts[i] : pct}" data-from="0" data-post="${hasRight ? '' : '%'}" data-keep>${hasRight ? counts[i] : pct + '%'}</span>` : ''}
      ${state === 'right' ? html`<span class="tick">${icon('check')}${burst(12, 3.4)}</span>` : ''}
    </div>`;
  })}</div>`;
}

function timer(p, now) {
  // The number is a fresh element each second, which is what makes it tick.
  if (now < (p.opensAt || 0)) {
    const n = Math.ceil((p.opensAt - now) / 1000);
    return html`<div class="timer discuss"><span class="num" data-key="n${n}">${n}</span><span class="lbl">${t('Talk it over')}</span></div>`;
  }
  if (!p.endsAt) return html`<div class="timer open nolimit"><span class="lbl">${t('Answer now')}</span></div>`;
  const left = Math.max(0, Math.ceil((p.endsAt - now) / 1000));
  const frac = Math.max(0, Math.min(1, (p.endsAt - now) / Math.max(1, p.endsAt - p.opensAt)));
  return html`<div class="timer ${left ? 'open' : 'done'} ${left && left <= 5 ? 'hurry' : ''}" style="--f:${frac.toFixed(3)}">
    <span class="num" data-key="n${left}">${left}</span><span class="lbl">${left ? t('Answer now') : t('Time is up')}</span>
  </div>`;
}

// A slow fall of small stars behind the final standings. It runs a few times, then stops.
// The places are worked out from the count, not at random, so nothing jumps when the screen redraws.
const shower = () => raw(`<div class="shower" aria-hidden="true">${Array.from({ length: 28 }, (_, i) =>
  `<i style="left:${(i * 37 + 11) % 100}%;--s:${(0.8 + ((i * 7) % 5) * 0.32).toFixed(2)};--t:${(5.5 + ((i * 13) % 7) * 0.8).toFixed(1)}s;--w:${(((i * 29) % 45) / 10).toFixed(1)}s"></i>`).join('')}</div>`);

function board(m, p) {
  if (p.mosaic) return mosaicBoard(m, p, shower); // "Play together": the shared mosaic instead of a ranking
  const rows = ranking(m), n = Math.max(rows.length, 1);
  const rh = Math.min(6.4, 42 / n).toFixed(2);
  const byId = rows.slice().sort((a, b) => (a.id < b.id ? -1 : 1));
  return html`<div class="board ${p.ended ? 'final' : ''}">
    ${p.ended ? shower() : ''}
    <div class="board-in" style="--rh:calc(var(--u) * ${rh});--n:${n}">
      <div class="board-ttl">${icon('trophy')}<span>${p.ended ? t('Final standings') : t('Leaderboard')}</span></div>
      ${rows.length ? html`<div class="rows">${byId.map(r => html`<div class="row ${r.rank === 0 && r.score > 0 ? 'top1' : ''} ${r.rank < 3 && r.score > 0 ? 'medal' : ''}" data-key="${r.id}" style="--r:${r.rank}">
        <span class="rk">${r.rank + 1}</span>${chip(r.team)}<span class="nm" dir="auto">${r.name}</span>
        ${r.delta > 0 ? html`<span class="dl">+${r.delta}</span>` : ''}<span class="sc" data-count="${r.score}" data-from="${Math.max(0, r.score - r.delta)}" data-keep>${r.score}</span>
      </div>`)}</div>` : html`<p class="getready">${t('No teams yet')}</p>`}
      ${p.ended ? html`<p class="closing" dir="auto">${closing(m)}</p>` : ''}
    </div>
  </div>`;
}

// The season's table, which the leader can put up after the final standings.
function season(s, m) {
  const rows = arr(s.rows), n = Math.max(rows.length, 1), weeks = +s.n || 0;
  const rh = Math.min(6.4, 42 / n).toFixed(2);
  return html`<div class="board final" data-key="season">
    <div class="board-in" style="--rh:calc(var(--u) * ${rh});--n:${n}">
      <div class="board-ttl">${icon('trophy')}<span>${t('Points this season')}</span></div>
      <p class="board-sub"><span dir="auto">${clip(s.name, 40)}</span>${weeks ? ` · ${tn(weeks, '{n} halaqah so far', '{n} halaqahs so far')}` : ''}</p>
      ${rows.length ? html`<div class="rows">${rows.map((r, i) => html`<div class="row ${i === 0 && r.pts > 0 ? 'top1' : ''} ${i < 3 && r.pts > 0 ? 'medal' : ''}" style="--r:${i}">
        <span class="rk">${i + 1}</span>${chip(r)}<span class="nm" dir="auto">${clip(r.name, 24)}</span>
        <span class="wk">${tn(r.weeks, '{n} week', '{n} weeks')}</span><span class="sc" data-count="${r.pts}" data-from="0" data-keep>${r.pts}</span>
      </div>`)}</div>` : html`<p class="getready">${t('No points yet this season')}</p>`}
      <p class="closing" dir="auto">${closing(m)}</p>
    </div>
  </div>`;
}

export { LETTERS, arr };
