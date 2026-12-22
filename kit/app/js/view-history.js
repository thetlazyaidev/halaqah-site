// After the halaqah: what each one showed you (which questions teams missed, what they asked),
// and the season's standings.
// words: lead
import { db } from './db.js';
import { html, arr, invalidate } from './ui.js';
import { t, tn, lang } from './i18n.js';
import { dayIn } from './dates.js';
import { fit, leaves, scrolls } from './pages.js';
import { wearMine } from './wear.js';
import { icon, star, chip } from './icons.js';
import { wayBack } from './logo.js';
import { TYPES, typeLabel } from './blocks.js';
import { buzzerTally } from './buzzer.js';
import { catchUp, loadHistory, lastHistory, standings, counted, startSeason, renameSeason, setCounts, removeRecord, renameTeam, share, toRevisit } from './history.js';

let tab = 'past';     // where the page fits the screen: past halaqahs or the season's points
let S;

// The page stands at once, with what it had last time (or the turning ring); the newest comes a moment later. The halaqah whose summary was never
// saved is looked for at the same time and added when it is there; it used to hold the whole page back, four questions to the server one after another.
export function enter(id) {
  wearMine();
  const data = lastHistory(), mine = (S = { id: id || '', data, show: data ? data.season.id : '', form: null, ask: false, team: null, adding: false, failed: false });
  const first = reload().catch(err => { console.error(err); if (S === mine) { mine.failed = true; invalidate(); } });
  catchUp(() => { if (S === mine) { mine.adding = true; invalidate(); } }).then(more => first.then(() => (more && S === mine ? reload() : null))).catch(err => console.error(err))
    .then(() => first).then(() => { if (S === mine) { mine.adding = false; mine.sure = true; invalidate(); } });
}
export function leave() { S = { ...S }; }      // (what is still on its way finds that its page is gone)

async function reload() {
  const mine = S, data = await loadHistory();
  if (mine !== S) return;
  S.data = data;
  if (!data.seasons.some(s => s.id === S.show)) S.show = data.season.id;
  invalidate();
}
// While nothing is known yet: the heading and the way back, and the ring. Without a connection it says so.
const waiting = () => (S.failed ? html`<p class="notice" role="status">${t('Check the internet connection, then try again.')} <button type="button" class="btn sm" data-onclick="${() => { enter(S.id); }}">${t('Try again')}</button></p>` : html`<div class="center"><div class="spinner"></div></div>`);

const day = at => dayIn(at, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const shortDay = at => dayIn(at, { weekday: 'short', day: 'numeric', month: 'short' });
// A translated sentence with markup in the place of its {placeholders}, in whatever order the language puts them.
const put = (s, vals) => html`${s.split(/(\{\w+\})/).map(x => { const m = /^\{(\w+)\}$/.exec(x); return m && Object.prototype.hasOwnProperty.call(vals, m[1]) ? vals[m[1]] : x; })}`;

// ---------- the season ----------

function nextName(name) {
  const m = String(name || '').match(/^(.*?)(\d+)\s*$/);
  return m ? `${m[1]}${+m[2] + 1}` : '';
}

function seasonCard() {
  const d = S.data, cur = d.season, shown = d.seasons.find(s => s.id === S.show) || cur, isCur = shown.id === cur.id;
  const table = standings(d.sessions, shown.id), n = counted(d.sessions, shown.id).length, f = S.form;
  return html`<section class="card hist-card">
    <div class="hist-top">
      <h2>${icon('trophy')} ${t('Points this season')}</h2>
      ${d.seasons.length > 1 ? html`<select aria-label="${t('Season')}" data-onchange="${e => { S.show = e.target.value; S.form = null; }}">
        ${d.seasons.map(s => html`<option value="${s.id}" ${s.id === shown.id ? 'selected' : ''}>${s.name}${s.id === cur.id ? ' ' + t('(now)') : ''}</option>`)}</select>` : ''}
    </div>
    <p class="muted"><span dir="auto">${shown.name}</span> · ${n ? (isCur ? tn(n, '{n} halaqah so far', '{n} halaqahs so far') : tn(n, '{n} halaqah in all', '{n} halaqahs in all')) : t('no halaqah yet')}${isCur ? '' : shown.endedAt ? ' · ' + t('ended {day}', { day: shortDay(shown.endedAt) }) : ''}</p>
    ${table.length ? html`<div class="st-rows">${table.map((r, i) => html`<div class="st-row ${i === 0 && r.pts > 0 ? 'top1' : ''}">
      <span class="rk">${i + 1}</span>${chip(r)}<b dir="auto">${r.name}</b><small>${tn(r.weeks, '{n} week', '{n} weeks')}</small><span class="sc">${r.pts}</span>
    </div>`)}</div>
    <p class="fld-h">${t('A team keeps its points by joining with the same name each week (capitals and “the” do not matter). If a team used another name one week, open that halaqah below and rename it there.')}</p>`
      : html`<p class="quick-empty">${t('No points yet this season. A halaqah is added when you press Finish at its end.')}</p>`}
    ${!isCur ? '' : f && f.kind === 'name' ? html`<form class="hist-form" data-onsubmit="${async () => { await renameSeason(f.name); S.form = null; await reload(); }}">
        <label class="fld"><span class="fld-l">${t('Name of this season')}</span><input type="text" maxlength="40" value="${f.name}" data-autofocus data-oninput="${e => { f.name = e.target.value; }}"></label>
        <div class="sheet-btns"><button type="button" class="btn sm" data-onclick="${() => { S.form = null; }}">${t('Cancel')}</button><button type="submit" class="btn sm primary">${t('Save the name')}</button></div>
      </form>`
      : f && f.kind === 'new' ? html`<form class="hist-form" data-onsubmit="${async () => { await startSeason(f.name); S.form = null; await reload(); S.show = S.data.season.id; }}">
        <p><b>${t('Start a new season?')}</b> ${put(t('Every team starts again from zero, so nobody is left behind for good. The halaqahs so far stay under “{name}”, where you can still look at them.'), { name: html`<span dir="auto">${cur.name}</span>` })}</p>
        <label class="fld"><span class="fld-l">${t('Name of the new season')}</span><input type="text" maxlength="40" dir="auto" placeholder="${t('For example: Ramadan, or Spring')}" value="${f.name}" data-autofocus data-oninput="${e => { f.name = e.target.value; }}"></label>
        <div class="sheet-btns"><button type="button" class="btn sm" data-onclick="${() => { S.form = null; }}">${t('Cancel')}</button><button type="submit" class="btn sm primary">${t('Start the new season')}</button></div>
      </form>`
      : html`<div class="hist-acts">
        <button class="btn sm" data-onclick="${() => { S.form = { kind: 'name', name: cur.name }; }}">${icon('pen')} ${t('Rename the season')}</button>
        <button class="btn sm" data-onclick="${() => { S.form = { kind: 'new', name: nextName(cur.name) }; }}">${icon('refresh')} ${t('Start a new season')}</button>
      </div>`}
  </section>`;
}

function listPage() {
  const d = S.data, cur = d && d.season;
  return html`<div class="lead hist ${fit()}">
    <header class="lead-head">${wayBack('#/lead', t('Teacher dashboard'))}<h1>${t('Results')}</h1>${d && !S.failed && (S.adding || !S.sure) ? html`<div class="hist-adding" aria-hidden="true"><div class="spinner"></div></div>` : ''}</header>
    ${fit() ? html`<nav class="seg stg-tabs" data-key="tabs" aria-label="${t('Parts of this page')}">${[['past', t('Past halaqahs')], ['points', t('Points this season')]].map(([k, lb]) => html`<button type="button" class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}" data-onclick="${() => { tab = k; }}"><span>${lb}</span></button>`)}</nav>` : ''}
    ${!d ? waiting() : scrolls('results-' + tab, html`${fit() && tab === 'past' ? '' : seasonCard()}
    ${fit() && tab === 'points' ? '' : html`<section class="card hist-card">
      <h2>${icon('book')} ${t('Past halaqahs')}</h2>
      ${S.failed ? waiting() : ''}
      ${d.sessions.length ? html`<div class="hist-list">${d.sessions.map(r => {
        const teams = arr(r.teams), top = teams[0], miss = toRevisit(r).length, asked = arr(r.asked).length, sea = d.seasons.find(s => s.id === r.season);
        return html`<a class="hist-row" href="#/lead/history/${r.id}" data-key="${r.id}">
          <span class="when">${shortDay(r.at)}</span>
          <span class="what"><b dir="auto">${r.title}</b><small>${tn(teams.length, '{n} team', '{n} teams')}${r.mosaic ? ' · ' + t('played together: {tiles} of {of} mosaic tiles', { tiles: r.mosaic.tiles, of: r.mosaic.of }) : top && top.score > 0 ? ' · ' + t('top: {name}, {score}', { name: top.name, score: top.score }) : ''}${sea && sea.id !== cur.id ? ` · ${sea.name}` : ''}</small></span>
          <span class="pills">
            ${r.counts === false ? html`<span class="pill-s">${t('not counted')}</span>` : ''}
            ${asked ? html`<span class="pill-s">${tn(asked, '{n} question asked', '{n} questions asked')}</span>` : ''}
            ${miss ? html`<span class="pill-s amber">${tn(miss, '{n} to revisit', '{n} to revisit')}</span>` : ''}
          </span>
          ${icon('next')}
        </a>`;
      })}</div>` : html`<p class="quick-empty">${t('Nothing here yet. At the end of a halaqah, press Finish on your remote. It then appears here with the questions the teams found hard and what they asked.')}</p>`}
    </section>`}`)}
  </div>`;
}

// ---------- one halaqah ----------

function tally(b, of) {
  const n = +b.n || 0, none = Math.max(0, of - n), tail = none ? ' · ' + tn(none, '{n} did not answer', '{n} did not answer') : '', ok = { ok: +b.ok || 0 };
  if (b.t === 'buzzer') return buzzerTally(b); // Buzzer round: who buzzed and got it, who answered wrong
  if (!n) return t('No team answered.');
  switch (b.t) {
    case 'choice': case 'truefalse': case 'blank': case 'clues': return tn(of, '{ok} of {n} team got it right', '{ok} of {n} teams got it right', ok) + tail;
    case 'match': case 'order': return tn(of, '{ok} of {n} team got it all right', '{ok} of {n} teams got it all right', ok) + ' · ' + (b.t === 'match' ? t('{avg}% of the pairs placed correctly', { avg: +b.avg || 0 }) : t('{avg}% of the items placed correctly', { avg: +b.avg || 0 })) + tail;
    case 'spot': return tn(of, '{ok} of {n} team found it or came closest', '{ok} of {n} teams found it or came closest', ok) + tail;
    case 'guess': return tn(n, '{n} team guessed', '{n} teams guessed') + tail;
    case 'poll': return tn(n, '{n} team voted', '{n} teams voted') + tail;
    case 'top': return tn(n, '{n} team played', '{n} teams played') + tail;
    default: return tn(n, '{n} team answered', '{n} teams answered') + tail;
  }
}

// How the answers fell: counts per option, what was typed, or what each team wrote.
function spread(b) {
  if (b.opts) {
    const counts = Array.isArray(b.counts) ? b.counts : [];
    return html`<ul class="tally">${arr(b.opts).map((o, i) => html`<li class="${i === b.right ? 'right' : ''}"><span class="num">${+counts[i] || 0}</span><span class="tx" dir="auto">${o}</span>${i === b.right ? html`<span class="tick">${icon('check')} ${t('correct')}</span>` : ''}</li>`)}</ul>`;
  }
  if (b.rows) return html`<p class="det">${t('How many teams found each answer:')}</p><ul class="tally">${arr(b.rows).map(r => html`<li><span class="num">${+r.n || 0}</span><span class="tx" dir="auto">${r.text}</span></li>`)}</ul>`;
  if (b.says) return html`<ul class="says">${arr(b.says).map(s => html`<li class="${s.star ? 'right' : ''}"><b dir="auto">${s.name}</b><span class="tx" dir="auto">${s.text}</span>${s.star ? html`<span class="tick">${icon('check')} ${b.t === 'guess' ? t('closest') : t('starred')}</span>` : ''}</li>`)}</ul>`;
  if (b.wrong) return html`<p class="det">${t('Also typed: {list}', { list: arr(b.wrong).join(' · ') })}</p>`;
  return '';
}

function question(b, of, key) {
  const ty = TYPES[b.t] || { label: '', icon: 'grid' }, s = share(b, of);
  return html`<div class="hq" data-key="${key}">
    <div class="hq-head">
      <span class="kind">${icon(ty.icon)} ${TYPES[b.t] ? typeLabel(b.t) : ''}${b.cat ? html` · <span dir="auto" lang="en">${b.cat}</span>` : ''}</span>
      ${s === null || !b.n ? '' : html`<span class="meter ${s < 0.6 ? 'low' : ''}" title="${t('{n}% right', { n: Math.round(s * 100) })}"><i style="width:${Math.round(s * 100)}%"></i></span>`}
    </div>
    <p class="hq-q" dir="auto">${b.q || t('A question with no words')}</p>
    ${b.key ? html`<p class="det">${put(t('Answer: {answer}'), { answer: html`<b dir="auto">${b.key}</b>` })}</p>` : ''}
    <p class="det">${tally(b, of)}</p>
    ${spread(b)}
  </div>`;
}

function teamRow(r, tm, i) {
  const e = S.team;
  if (e && e.i === i) return html`<form class="st-row edit" data-key="t${i}" data-onsubmit="${async () => { await renameTeam(r.id, i, e.name); S.team = null; await reload(); }}">
    <span class="rk">${i + 1}</span>${chip(tm)}
    <input type="text" maxlength="24" dir="auto" aria-label="${t('Team name')}" value="${e.name}" data-autofocus data-oninput="${ev => { e.name = ev.target.value; }}">
    <button type="submit" class="btn sm primary">${t('Save')}</button><button type="button" class="btn sm" data-onclick="${() => { S.team = null; }}">${t('Cancel')}</button>
  </form>`;
  return html`<div class="st-row ${tm.was ? 'was ' : ''}${i === 0 && tm.score > 0 ? 'top1' : ''}" data-key="t${i}">
    <span class="rk">${i + 1}</span>${chip(tm)}<b dir="auto">${tm.name}</b>
    ${tm.was ? html`<small>${t('joined as {name}', { name: tm.was })}</small>` : ''}
    <button class="btn sm ghost" title="${t('Rename this team')}" aria-label="${t('Rename {name}', { name: tm.name })}" data-onclick="${() => { S.team = { i, name: tm.name }; }}">${icon('pen')}</button>
    <span class="sc">${+tm.score || 0}</span>
  </div>`;
}

function detailPage(r) {
  const d = S.data, teams = arr(r.teams), blocks = arr(r.blocks), asked = arr(r.asked), of = teams.length;
  const miss = toRevisit(r), marked = blocks.filter(b => share(b, of) !== null).length, sea = d.seasons.find(s => s.id === r.season);
  return html`<div class="lead hist ${fit()}">
    <header class="lead-head">${wayBack('#/lead/history', t('All results'))}<h1 dir="auto">${r.title}</h1></header>
    ${leaves('res-' + r.id, html`
    <p class="hist-when">${day(r.at)} · ${t('code {code}', { code: r.code })}${sea ? ` · ${sea.name}` : ''}</p>
    ${r.endedAt ? '' : html`<p class="notice">${t('Finish was not pressed at the end of this halaqah, so this shows how far it got.')}</p>`}

    <section class="card hist-card">
      <h2>${icon('target')} ${t('Worth revisiting')}</h2>
      ${miss.length ? html`<p class="muted">${miss.length === 1 ? t('Fewer than 6 in 10 teams got this right. The hardest comes first.') : t('Fewer than 6 in 10 teams got these right. The hardest comes first.')}</p>
        <div class="hq-list">${miss.map((b, i) => question(b, of, 'm' + i))}</div>
        <p class="fld-h">${t('To ask them again next week: in the lesson builder choose Add a slide, question or game, then From another lesson, then Add a recap. The recap picks the questions teams found hardest.')}</p>`
        : marked ? html`<p class="quick-empty">${t('Nothing stands out: most teams got every marked question right.')}</p>`
        : html`<p class="quick-empty">${t('No marked question was played to the end, so there is nothing to compare.')}</p>`}
    </section>

    <section class="card hist-card">
      <h2>${icon('chat')} ${t('What they asked')}</h2>
      ${asked.length ? html`<ul class="asked">${asked.map(q => html`<li dir="auto">${q}</li>`)}</ul>` : html`<p class="quick-empty">${t('No questions came in through the question box.')}</p>`}
    </section>

    <section class="card hist-card">
      <h2>${icon('trophy')} ${t('Final standings')}</h2>
      ${r.mosaic ? html`<p class="muted">${t('Played together: the room laid {tiles} of {of} mosaic tiles. The room saw only the mosaic; these scores are for you.', { tiles: r.mosaic.tiles, of: r.mosaic.of })}</p>` : ''}
      <div class="st-rows">${teams.map((t, i) => teamRow(r, t, i))}</div>
      <label class="check"><input type="checkbox" ${r.counts === false ? '' : 'checked'} data-onchange="${async e => { await setCounts(r.id, e.target.checked); await reload(); }}">
        <span><b>${t('Count these points in the season')}</b><small>${t('Untick for a practice run or a special event, so its points stay out of the season.')}</small></span></label>
    </section>

    <section class="card hist-card">
      <h2>${icon('grid')} ${t('Every question')}</h2>
      ${blocks.length ? html`<div class="hq-list">${blocks.map((b, i) => question(b, of, 'q' + i))}</div>` : html`<p class="quick-empty">${t('No question was played to the end.')}</p>`}
    </section>

    <footer class="lead-foot">
      ${!db.auth.owner() ? html`<p class="muted">${t('Only the organizer of this site can remove a halaqah from Results.')}</p>` : S.ask ? html`<div class="confirm">${t('Remove this summary for good? Your lesson is not touched.')}
        <span class="two"><button class="btn sm" data-onclick="${() => { S.ask = false; }}">${t('Keep')}</button>
        <button class="btn sm danger" data-onclick="${async () => { await removeRecord(r.id); location.hash = '#/lead/history'; }}">${t('Remove')}</button></span></div>`
        : html`<button class="btn sm" data-onclick="${() => { S.ask = true; }}">${icon('trash')} ${t('Remove this summary')}</button>`}
    </footer>`)}
  </div>`;
}

export function view() {
  if (!S.id) return listPage();
  if (!S.data) return html`<div class="lead hist ${fit()}"><header class="lead-head">${wayBack('#/lead/history', t('All results'))}<h1>${t('Results')}</h1></header>${waiting()}</div>`;
  const r = S.data.sessions.find(x => x.id === S.id);
  if (r) return detailPage(r);
  if (S.failed || S.adding || !S.sure) return html`<div class="lead hist ${fit()}"><header class="lead-head">${wayBack('#/lead/history', t('All results'))}<h1>${t('Results')}</h1></header>${waiting()}</div>`;      // (it may be the one that is being saved)
  return html`<div class="lead hist">
    <header class="lead-head">${wayBack('#/lead/history', t('All results'))}<h1>${t('Results')}</h1></header>
    <p class="notice">${t('There is no summary for this halaqah. One is kept once a question has been played or points have been given, unless you removed it yourself.')}</p>
  </div>`;
}
