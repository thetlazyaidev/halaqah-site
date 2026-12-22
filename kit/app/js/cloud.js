// Word cloud: each team sends up to three short words or phrases from its phone. They arrive
// on the leader's remote only, grouped so the same word from several teams counts once with a
// number. Nothing reaches the big screen until the leader taps it.
//
// A team's words travel as one answer (the usual answers/BLOCK/TEAM path), one word per line.
// The words the leader has put up are kept in priv/wall and pub/wall, keyed by the word:
// { w_KEY: { t: 'Calm', n: 3 } }, so "Run this again" and moving between blocks already
// clear and restore them with no extra code in host.js.
import { html, tip } from './ui.js';
import { icon, chip } from './icons.js';
import { normText } from './blocks.js';
import { t, tn } from './i18n.js';
import { tl, tln } from './i18n-lead.js';

export const CLOUD_MAX = 3, CLOUD_LEN = 24;

// One word's key in the database: the same for "Hope", "hope" and "the hope".
// normText keeps only letters, numbers, spaces and the vowel signs of Hindi and Bengali, so the key is always safe to store.
export function cloudKey(t) {
  const n = normText(t).replace(/ /g, '_').slice(0, 48);
  return n ? 'w_' + n : '';
}

// The words in one team's answer, tidied but otherwise as typed.
export const cloudWords = v => String((v == null ? '' : v)).split('\n').map(s => s.trim().replace(/\s+/g, ' ').slice(0, CLOUD_LEN)).filter(Boolean).slice(0, CLOUD_MAX);

// Every word that came in: [{ key, t, teams: [teamId] }], most teams first.
export function cloudGroups(answers) {
  const by = new Map();
  for (const [team, a] of Object.entries(answers || {})) {
    for (const t of cloudWords(a && a.v)) {
      const key = cloudKey(t);
      if (!key) continue;
      const g = by.get(key) || { key, t, teams: [] };
      if (!g.teams.includes(team)) g.teams.push(team);
      by.set(key, g);
    }
  }
  return [...by.values()].sort((x, y) => y.teams.length - x.teams.length || x.t.localeCompare(y.t));
}

const hash = s => { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

// ---------- the big screen ----------

export function cloudStage(p, rev) {
  const words = Object.entries(p.wall || {}).filter(([, w]) => w && w.t);
  if (!words.length) return html`<p class="getready">${rev ? t('Thank you for your words') : t('Send up to three words from your phone')}</p>`;
  const max = Math.max(...words.map(([, w]) => +w.n || 1));
  // A fixed order worked out from the words themselves: a new word slots in without the others moving.
  words.sort((a, b) => hash(a[0]) - hash(b[0]));
  return html`<div class="cloud">${words.map(([k, w]) => {
    // One size step per team that sent it (one team is s2, four or more is s5), a step smaller when the screen is full.
    const n = +w.n || 1, lv = Math.max(1, (max <= 1 ? 3 : Math.min(5, n + 1)) - (words.length > 16 ? 1 : 0));
    return html`<span class="cw s${lv} c${hash(k) % 3}" data-key="${k}" dir="auto">${String(w.t).slice(0, CLOUD_LEN)}</span>`;
  })}</div>`;
}

// Made-up words for the preview in the lesson builder.
export const demoCloud = () => ({ w_1: { t: 'Calm', n: 3 }, w_2: { t: 'Strong', n: 2 }, w_3: { t: 'Hard', n: 1 }, w_4: { t: 'Worth it', n: 2 }, w_5: { t: 'Quiet', n: 1 }, w_6: { t: 'Trust', n: 1 } });

// ---------- the team phone ----------

export function cloudInput(S, b, waiting, send) {
  if (!Array.isArray(S.draft)) S.draft = Array.from({ length: CLOUD_MAX }, () => '');
  const words = S.draft.map(w => w.trim()).filter(Boolean), off = waiting || S.busy;
  return html`<form class="ph-stack ph-more" data-onsubmit="${() => { if (words.length && !off) send(words.map(w => w.slice(0, CLOUD_LEN)).join('\n')); }}">
    <p class="hint">${t('Up to {n} words or short phrases. The teacher chooses which go on the big screen.', { n: CLOUD_MAX })}</p>
    ${S.draft.map((w, i) => html`<input type="text" dir="auto" maxlength="${CLOUD_LEN}" autocomplete="off" placeholder="${i ? t('Word {n} (if you like)', { n: i + 1 }) : t('Word {n}', { n: i + 1 })}" value="${w}" data-oninput="${e => { S.draft[i] = e.target.value; }}">`)}
    <button class="btn primary big" type="submit" ${off || !words.length ? 'disabled' : ''}>${icon('lock')} ${waiting ? t('Opens soon') : words.length ? tn(words.length, 'Send the word', 'Send {n} words') : t('Type a word')}</button>
  </form>`;
}

export const cloudSent = (b, big, starMark) => big(`sent-${b.id}`, starMark(), t('Sent'), t('Words soon on the big screen.'));

export function cloudResult(b, r, sent, big, starMark) {
  const key = `res-${b.id}`;
  if (r && r.d > 0) return big(key, html`<div class="mark ok">${icon('check')}</div>`, tn(r.d, '+{n} point', '+{n} points'), t('Thank you for taking part.'));
  return big(key, starMark(), sent ? t('Thank you for your words') : t('Words are closed'), t('See the big screen.'));
}

// ---------- the leader's remote ----------

// Words being put back in step: a word that more teams send after it went up grows on the big screen.
let syncing = false;

// ctx: { code, b, p, answers, teams, awards, act, nameOf, host }
export function cloudPanel(ctx) {
  const { code, b, p, answers, teams, awards, act, nameOf, host } = ctx;
  // Only teams still in the halaqah count (a removed team's words drop out).
  const sentBy = Object.keys(answers || {}).filter(id => teams[id]);
  const groups = cloudGroups(Object.fromEntries(sentBy.map(id => [id, answers[id]]))), wall = p.wall || {};
  const shown = k => !!(wall[k] && wall[k].t);
  const show = (g, on) => host.wallAnswer(code, b, g.key, on ? { t: g.t, n: g.teams.length } : null);
  // Keeping a shown word's count in step never changes its wording: the screen keeps the spelling
  // the leader tapped, even when another team sent the same word with other marks or symbols.
  const stale = groups.filter(g => shown(g.key) && +wall[g.key].n !== g.teams.length);
  if (stale.length && !syncing) {
    syncing = true;
    setTimeout(async () => { try { for (const g of stale) await host.wallAnswer(code, b, g.key, { t: wall[g.key].t, n: g.teams.length }); } catch (err) { console.error(err); } finally { syncing = false; } }, 0);
  }
  const hidden = groups.filter(g => !shown(g.key)), onWall = Object.keys(wall).filter(shown), anyShown = onWall.length > 0;
  const pts = +b.points || 0, given = sentBy.filter(id => awards && awards[id]);
  return html`<section class="card rm-card">
    <div class="rm-where"><span class="eyebrow">${tl('Words that came in')}</span>
      <span class="cl-all">
        ${anyShown ? html`<button class="btn sm" data-onclick="${() => act(async () => { for (const k of onWall) await host.wallAnswer(code, b, k, null); })}">${tl('Hide all')}</button>` : ''}
        ${hidden.length ? html`<button class="btn sm primary" data-onclick="${() => act(async () => { for (const g of hidden) await show(g, true); })}">${icon('tv')} ${tl('Show all')}</button>` : ''}
      </span></div>
    ${groups.length ? html`<div class="cl-list">${groups.map(g => html`<div class="cl-row ${shown(g.key) ? 'on' : ''}" data-key="${g.key}">
        <b class="cl-w" dir="auto">${g.t}</b>
        <span class="tag ${g.teams.length > 1 ? 'gold' : ''}" title="${g.teams.map(nameOf).join(', ')}">${tln(g.teams.length, '{n} team', '{n} teams')}</span>
        <span class="cl-who">${g.teams.map(id => chip(teams[id]))}</span>
        <button class="btn sm ${shown(g.key) ? 'on' : ''}" data-onclick="${() => act(() => show(g, !shown(g.key)))}">${icon('tv')} ${shown(g.key) ? tl('Big screen') : tl('Show')}</button>
      </div>`)}</div>
      ${tip(tl('Tap a word to put it on the big screen; tap it again to take it off. Words that several teams sent grow bigger.'))}`
      : html`<p class="muted">${p.step === 'live' ? tl('No words yet. They appear here first, and only here.') : tl('No words came in.')}</p>`}
    ${pts && sentBy.length ? html`<div class="rm-mini">
      <button class="btn sm ${given.length === sentBy.length ? 'on' : ''}" data-onclick="${() => act(async () => { const on = given.length !== sentBy.length; for (const id of sentBy) if (!!(awards && awards[id]) !== on) await host.starAnswer(code, ctx.lesson, p.idx, id, on); })}">★ ${given.length === sentBy.length ? tl('+{n} given to every team that took part', { n: pts }) : tl('Give +{n} to every team that took part', { n: pts })}</button>
    </div>` : ''}
  </section>`;
}

// ---------- the lesson builder ----------

// f: the builder's own form pieces { fld, area, timing }
export const cloudFields = (b, f) => html`
  ${f.fld(tl('Question'), f.area(b, 'question', tl('For example: One word for how patience feels'), 2), tl('Each team sends up to {n} short words. They come to your remote first; you tap the ones to show.', { n: CLOUD_MAX }))}
  ${f.timing(b, true, tl('Points for taking part'))}
  <p class="fld-h">${tl('Points for taking part: 0 means no points. Otherwise you can give them on your remote to every team that sent words.')}</p>`;
