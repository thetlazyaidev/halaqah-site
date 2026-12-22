// Top Answers, "Take turns out loud" (block.turns). Phones do not type: the big screen shows
// whose turn it is, that team says a guess aloud, and the leader taps the matching hidden answer
// (the team scores it) or "Not on the board" (a miss). Three misses and a team sits out the rest
// of this board. The round ends when the board is cleared or every team is out.
//
// The leader's records: priv/turns/BLOCK = { got: { answer: team }, miss: { team: n }, now: team, prev }
// What the room sees: pub.turns = { live, now, miss } next to the usual pub.reveal rows.
import { html, arr, tip } from './ui.js';
import { icon, chip } from './icons.js';
import { topAnswers } from './blocks.js';
import { t } from './i18n.js';
import { tl, tln } from './i18n-lead.js';

export const OUT_AFTER = 3;

// Teams take turns in the order they joined (the same order as the Question Board).
export const turnOrder = teams => Object.entries(teams || {}).sort((x, y) => (x[1].at || 0) - (y[1].at || 0) || (x[0] < y[0] ? -1 : 1)).map(x => x[0]);
export const isOut = (miss, id) => (+((miss || {})[id]) || 0) >= OUT_AFTER;

// The next team after `from` that is still in (from itself if it is the only one left), or null.
export function nextTurn(order, miss, from) {
  const k = order.indexOf(from);
  for (let s = 1; s <= order.length; s++) { const id = order[(k + s + order.length) % order.length]; if (!isOut(miss, id)) return id; }
  return null;
}

// The board rows, each team's result and the points to award, from who found what.
export function turnsMark(b, shown, got) {
  const list = topAnswers(b), res = {}, awards = {};
  const rows = list.map((a, i) => {
    const team = got && got[i] != null ? got[i] : null;
    if (team) {
      const pts = +a.points || 0;
      res[team] = res[team] || { d: 0, n: 0 };
      res[team].d += pts; res[team].n++;
      if (pts) awards[team] = (awards[team] || 0) + pts;
      return { pts, text: a.text, teams: [team] };
    }
    return shown && shown[i] ? { pts: +a.points || 0, text: a.text, left: true } : { pts: 0 }; // never empty: an empty row would not be stored, and the rows would shift
  });
  return { rows, res, awards };
}


// ---------- the big screen ----------

export function turnsStage(m, b, p, topRows, teamName) {
  const tu = p.turns || {}, live = p.step === 'live', miss = tu.miss || {}, order = turnOrder(m.teams);
  const rows = arr(p.reveal && p.reveal.rows), cleared = b.n > 0 && rows.filter(r => r && arr(r.teams).length).length >= b.n;
  const now = tu.now && m.teams && m.teams[tu.now] ? tu.now : null;
  let banner;
  if (p.step === 'ready') banner = html`<span class="tt-say">${t('Teams take turns to say a guess out loud')}</span>`;
  else if (live && now) { const [a, b] = t('{name}, your turn: say a guess out loud', { name: '{name}' }).split('{name}'); banner = html`<span class="qb-turn tt-now" data-key="turn-${now}">${chip(m.teams[now])}<span>${a}<b dir="auto">${teamName(m, now) || t('Next team')}</b>${b}</span></span>`; }
  else banner = html`<span class="tt-say">${cleared ? t('Every answer has been found') : live && order.some(id => !isOut(miss, id)) ? t('Teams take turns to say a guess out loud') : live ? t('Every team is out of turns on this board') : t('Here is what was left on the board')}</span>`;
  return html`<div class="tt">
    ${topRows(m, b, p, true)}
    <div class="tt-bar">
      ${banner}
      <div class="tt-teams">${order.map(id => html`<span class="tt-team ${id === now && live ? 'now' : ''}" data-key="${id}">${chip(m.teams[id])}<span class="nm" dir="auto">${teamName(m, id) || t('Team')}</span></span>`)}</div>
    </div>
  </div>`;
}

// ---------- the phones ----------

// The question on top, as on the big screen, then whose turn it is, then the board (board: the rows drawn by view-play.js topList),
// so a team that cannot see the big screen well still has all of it.
export function turnsPhone(b, p, me, teams, big, starMark, nameOf, board) {
  const tu = p.turns || {}, miss = +((tu.miss || {})[me]) || 0, key = `tt-${b.id}`;
  const q = html`<div class="ph-card"><div class="eyebrow">${t('Top Answers')} · ${t('{n} on the board', { n: b.n })}</div><h2 class="ph-q" dir="auto">${b.question}</h2></div>`;
  const wrap = (k, status, withBoard) => html`<section class="ph-stack ph-split tt-ph" data-key="${k}">${q}${status}${withBoard ? board : ''}</section>`;
  if (p.step === 'ready') return wrap(`${key}-r`, html`<p class="ph-banner">${t('Taking turns: this round is played out loud. Your turn will show here.')}</p>`, false);
  if (tu.now === me) return wrap(`${key}-me-${miss}`, big('me', html`<div class="mark ok pop">${icon('chat')}</div>`, t('Your turn!'), t('Agree on a guess together, then say it out loud to the teacher.')), true);
  if (isOut(tu.miss, me)) return wrap(`${key}-out`, big('out', '', t('Sitting out this board'), `${t('{n} misses.', { n: OUT_AFTER })} ${tu.now ? t('Listen in: the other teams are still guessing.') : t('The answers are being turned over.')}`), true);
  const who = tu.now && teams[tu.now] ? nameOf(tu.now) : '';
  return wrap(`${key}-w-${tu.now || ''}`, big('w', '', who ? t('{name}’s turn', { name: who }) : t('Listen in'), `${who ? t('Listen in, and get your next guess ready.') + ' ' : ''}${miss ? t('Your team has {n} of {all} misses.', { n: miss, all: OUT_AFTER }) : ''}`), true);
}

// ---------- the remote ----------

// The big button: Start, then "Reveal the rest" whenever you are ready to end the round.
export function turnsPrimary(b, p, run) {
  if (p.step === 'ready') return { label: tl('Start taking turns'), icon: 'play', run: run.start };
  if (p.step === 'live') return { label: tl('Reveal the rest'), icon: 'eye', run: run.end };
  return null;
}

// A sentence with buttons' names in bold: each {key} in it is put in <b>, filled from v (the sentence stays one key to translate).
const bolds = (s, v) => s.split(/(\{\w+\})/).map(x => (/^\{\w+\}$/.test(x) && v[x.slice(1, -1)] != null ? html`<b>${v[x.slice(1, -1)]}</b>` : x));

// c: { teams, nameOf, act, state (priv/turns/BLOCK), run: { hit(i), miss(), pass(), undo() } }
export function turnsPanel(b, p, c) {
  const t = p.turns || {}, st = c.state || {}, got = st.got || {}, miss = st.miss || {}, live = p.step === 'live';
  const now = live && t.now && c.teams[t.now] ? t.now : null, order = turnOrder(c.teams), list = topAnswers(b);
  const left = list.filter((_, i) => got[i] == null).length;
  if (p.step === 'ready') return html`<section class="card rm-card"><div class="eyebrow">${tl('Taking turns out loud')}</div>
    <p>${bolds(tl('Press {start}. The big screen shows whose turn it is. When that team says a guess, tap the answer it matches, or {miss}.'), { start: tl('Start taking turns'), miss: tl('Not on the board') })}</p>
    ${tip(html`${bolds(tl('After {n} misses a team sits out the rest of this board. The round ends when the board is cleared or every team is out; then press {rest}.', { n: OUT_AFTER }), { rest: tl('Reveal the rest') })}`)}</section>`;
  return html`
    ${live ? html`<section class="card rm-card tt-rm">
      <div class="rm-where"><span class="eyebrow">${tl('Whose turn')}</span>${st.prev ? html`<button class="btn sm" data-onclick="${() => c.act(c.run.undo)}">${icon('back')} ${tl('Undo last tap')}</button>` : ''}</div>
      ${now ? html`<div class="tt-rm-now">${chip(c.teams[now])}<b dir="auto">${c.nameOf(now)}</b></div>
        ${tip(tl('Listen to their guess, then tap the answer it matches below.'))}
        <div class="rm-mini"><button class="btn danger" data-onclick="${() => c.act(c.run.miss)}">${icon('x')} ${tl('Not on the board')}</button>
          <button class="btn sm" data-onclick="${() => c.act(c.run.pass)}">${tl('Pass to the next team')}</button></div>`
        : left && order.some(id => !isOut(miss, id)) // a team joined late, or the team whose turn it was left
          ? html`<p class="rm-status">${tl('Nobody has the turn.')}</p><div class="rm-mini"><button class="btn primary" data-onclick="${() => c.act(c.run.pass)}">${tl('Give the next team a turn')}</button></div>`
          : html`<p class="rm-status">${bolds(left ? tl('Every team is out of turns. Press {rest}.') : tl('The board is cleared. Press {rest}.'), { rest: tl('Reveal the rest') })}</p>`}
    </section>` : ''}
    <section class="card rm-card"><div class="eyebrow">${tl('The board')}</div>
      ${list.map((a, i) => html`<div class="ta-key" data-key="${i}"><div class="team-top"><span class="tag ${got[i] != null ? 'gold' : ''}">${i + 1}</span><b dir="auto">${a.text}</b><span class="sc">${+a.points || 0}</span>
        ${got[i] != null ? html`<span class="tt-by">${chip(c.teams[got[i]])} ${c.nameOf(got[i])}</span>`
          : now ? html`<button class="btn sm primary" data-onclick="${() => c.act(() => c.run.hit(i))}">${icon('check')} ${tl('{name} said this', { name: c.nameOf(now) })}</button>` : ''}</div>
        ${a.alts ? html`<p class="muted tt-alts">${tl('Also: {words}', { words: a.alts })}</p>` : ''}</div>`)}
    </section>
    <section class="card rm-card"><div class="eyebrow">${tl('Misses')}</div>
      ${order.length ? html`<div class="resps">${order.map(id => html`<div class="resp" data-key="${id}">${chip(c.teams[id])}<div class="tx"><b dir="auto">${c.nameOf(id)}</b><span>${isOut(miss, id) ? tl('Sitting out this board') : tln(OUT_AFTER, '{had} of {n} miss', '{had} of {n} misses', { had: +miss[id] || 0 })}</span></div></div>`)}</div>` : html`<p class="muted">${tl('No teams have joined.')}</p>`}
    </section>`;
}

export { arr };
