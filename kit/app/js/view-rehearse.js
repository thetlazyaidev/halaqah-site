// Rehearsal: run a lesson on this computer alone, with the big screen, your remote and
// two team phones side by side. Nothing here is seen by anyone else.
// words: lead
import { html, invalidate, arr } from './ui.js';
import { t, tvLangs, tvLast } from './i18n.js';
import { db } from './db.js';
import { createLocalDb } from './db-local.js';
import { applyTheme, loadMyThemes } from './themes.js';
import { icon } from './icons.js';
import { createSession } from './host.js';
import { wayBack, wayOut } from './logo.js';
import { loadSet, wordsOf } from './settings.js';
import { at as place, readDraft } from './classroom.js';
import { picPath } from './images.js';
import { letPhone } from './keyboard.js';
import { lessonAt, withAt, wordsAt } from './lessons.js';

let S, seen = null;

// On a phone (pages.css, "rehearsal on a phone") there is room for the big screen and ONE other device: a row of buttons says which.
// The big screen is always laid out as a real one, 1280 x 720, and made small as a whole (--rk); a tap shows it as large as the phone allows.
const WHO = () => [['remote', t('Your remote')], ['t1', t('Team {name}', { name: 'Noor' })], ['t2', t('Team {name}', { name: 'Sabr' })]];
// On a computer all four stand side by side on one screen: the remote and the two phones are real upright phones, 390 x 800, made small as a whole (--dk).
function size() {
  const box = document.querySelector('.reh-fit'); if (!box) return; rest();
  const grid = document.querySelector('.reh-grid'), room = grid.clientWidth - 24 - 3 * 14, high = innerHeight - grid.getBoundingClientRect().top - 12 - 30;
  document.documentElement.style.setProperty('--dk', Math.max(0.3, Math.min(1.1, high / 800, room * 0.54 / 3 / 390)).toFixed(4)); document.documentElement.style.setProperty('--tvw', Math.floor(Math.max(200, high * 16 / 9)) + 'px');
  const w = innerWidth, h = innerHeight, big = S && S.big && box.nextElementSibling.offsetWidth > 0;
  document.documentElement.style.setProperty('--rk', big ? (h > w ? Math.min(h / 1280, w / 720) : Math.min(w / 1280, h / 720)) : box.clientWidth / 1280);
}
// On a phone the remote and the two team phones lie on top of each other and one is shown (pages.css): the ones not shown
// hold their animations and time bar still (data-reh-off on their page, base.css and ui.js glide) until their tab is picked.
function rest() {
  for (const f of document.querySelectorAll('.reh-dev iframe')) {
    const off = getComputedStyle(f.closest('.reh-cell')).visibility === 'hidden', mark = () => { try { f.contentDocument.documentElement.toggleAttribute('data-reh-off', off); } catch (e) { /* not there yet */ } };
    mark(); if (!f._rest) { f._rest = true; f.addEventListener('load', () => rest()); }
  }
}
function watch() { size(); rest(); const box = document.querySelector('.reh-fit'); if (box && typeof ResizeObserver === 'function') { seen = new ResizeObserver(size); seen.observe(box); } window.addEventListener('resize', size); window.addEventListener('popstate', popped); }
// The phone's own way back makes the big screen small again too, so it has a step of its own in the browser's history.
const marked = () => !!(history.state && history.state.big);
const grow = on => () => { if (on) history.pushState({ big: 1 }, ''); else if (marked()) { history.back(); return; } S.big = on; setTimeout(size, 0); };
const popped = () => { if (S && S.big && !marked()) { S.big = false; invalidate(); setTimeout(size, 0); } };

// own: a student tries out the lesson they are making (#/class/practise/ID). by: the maker of a lesson another teacher lets you change
// (#/lead/rehearse/ID/MAKER, PLAN.md B2): it is read from the maker's place.
export async function enter(id, own, by) {
  letPhone(true);
  const maker = !own && by && by !== db.uid() ? by : '';
  S = { id, code: null, title: '', err: '', at: 'remote', big: false, home: own ? '#/class/lessons' : '#/lead', edit: own ? '#/class/lesson/' + id : '#/lead/edit/' + id + (maker ? '/' + maker : ''), own: !!own };
  // a lesson shared with you only while its maker lets you (asked here too: the local copy checks no rules); else "could not be found".
  // The organizer may read every teacher's lessons (the rules): without being let in, they only look at it ("Other teachers' lessons" on
  // the dashboard), so the page has no Edit button.
  // (everything the rehearsal needs is asked for at once, not one answer after another)
  const mine = S, themes = own ? null : loadMyThemes(p => db.get(p)), langs = db.get('settings/langs').catch(() => null), set = loadSet();      // themes: a theme the leader made
  const rec = !maker ? await db.get(own ? place('lessons', db.uid(), id) : lessonAt(id)) : await Promise.all([db.get(withAt(id, db.uid(), maker)), db.get(lessonAt(id, maker))]).then(([g, v]) => {
    if (g !== true && !db.auth.owner()) return null;
    if (g !== true) mine.look = true;
    return v;
  }).catch(() => null);
  const lesson = rec && own ? { id, rising: true, ...readDraft(rec) } : rec;
  if (!lesson) { S.err = 'gone'; return; }
  S.title = lesson.title || '';      // (none: "Untitled lesson", in the teacher's language, when drawn)
  await themes;
  applyTheme(lesson.theme);
  // Rehearsal always runs in this browser. If the site is online, copy the lesson across first.
  let local = db;
  if (db.mode !== 'local') {
    local = await createLocalDb();
    const pic = async k => { const p = await db.get(k); if (p) await local.set(k, p); };
    await Promise.all([local.set(lessonAt(id, local.uid()), lesson),      // where its remote looks: the in-browser host's own lessons
      ...[...new Set(arr(lesson.blocks).filter(b => b.image).map(b => picPath(b.image)))].map(pic)]);
    // its words in other languages, and which screen languages are on (PLAN.md C4): the same code then runs on the pretend screens
    if (!own && lesson.said) {
      const [w, on] = await Promise.all([db.get(wordsAt(id, maker || undefined)).catch(() => null), langs]);
      if (w) await local.set(wordsAt(id, local.uid()), w);
      await local.set('settings/langs', on && typeof on === 'object' ? on : null);
    }
  }
  // The pretend big screen speaks the language this device last chose for a big screen (the start sheet, the remote), while it is
  // still switched on; the rehearsal's remote can change it (its Tools tab), as in a real halaqah. None on: English, no key, as before.
  const on = await langs, tv = tvLast(tvLangs(on));
  if (local !== db && tvLangs(on).length && !(!own && lesson.said)) await local.set('settings/langs', on);
  S.local = local;
  // Clear out earlier rehearsals that were closed by shutting the page.
  for (const [code, s] of Object.entries((await local.get('sessions')) || {})) if (s && s.meta && s.meta.rehearsal) await local.remove('sessions/' + code);
  // (in the local copy the remote reads the lesson where it lives, the maker's place: meta.by; online it reads the in-browser copy above)
  S.code = await createSession(lesson, { autoNames: true, rehearsal: true, by: local === db ? maker : '', ...wordsOf(await set), ...(tv !== 'en' ? { lang: tv } : {}) }, local);
  invalidate(); setTimeout(watch, 60);
}

// A rehearsal leaves nothing behind.
export function leave() { letPhone(false); if (seen) seen.disconnect(); seen = null; window.removeEventListener('resize', size); window.removeEventListener('popstate', popped); if (S && S.code && S.local) S.local.remove('sessions/' + S.code).catch(() => {}); }

const frame = (label, src, cls = '') => html`<div class="reh-cell ${cls}"><span>${label}</span><div class="reh-dev"><iframe src="${src}" title="${label}" data-keep></iframe></div></div>`;
const bigScreen = src => html`<div class="reh-cell reh-tv"><span>${t('Big screen')}</span><div class="reh-fit"><iframe src="${src}" title="${t('Big screen')}" data-keep></iframe></div>
  <button class="reh-grow" type="button" aria-label="${S.big ? t('Make the big screen small again') : t('Show the big screen larger')}" data-onclick="${grow(!S.big)}"><i>${icon(S.big ? 'back' : 'expand')}${S.big ? ' ' + t('Back') : ''}</i></button></div>`;

export function view() {
  const where = S.own ? t('Your lessons') : t('Teacher dashboard'), toLesson = t('Back to the lesson');
  if (S.err) return html`<div class="lead"><p class="notice">${t('That lesson could not be found.')}</p><a class="btn" href="${S.home}">${icon('back')} ${where}</a></div>`;
  if (!S.code) return html`<div class="center"><div class="spinner"></div></div>`;
  // Back: a student's own lesson was opened from its builder, the only way in; a teacher's from the dashboard or the builder (logo.js).
  const [home, back] = S.own ? [S.edit, toLesson] : wayOut(S.home, where);
  // Each little screen is its own visitor (?as=NAME). The remote has no name: it is this computer's owner, so it needs no sign-in.
  const u = (who, hash, extra = '') => `./?local=1${who ? '&as=' + who : ''}${extra}#/${hash}/${S.code}`;
  const title = S.title ? html`<span dir="auto">${S.title}</span>` : t('Untitled lesson'), reh = t('Rehearsal: {title}', { title: '{title}' }).split('{title}');
  return html`<div class="reh at-${S.at} ${S.big ? 'big' : ''}">
    <header class="reh-top"><a class="btn sm ghost" href="${home}" aria-label="${back === toLesson ? back : t('Back: {where}', { where: back })}">${icon('back')}</a><b>${reh[0]}${title}${reh[1]}</b>${S.look ? '' : html`<a class="btn sm" href="${S.edit}">${icon('pen')} ${t('Edit')}</a>`}</header>
    <header class="ed-top">
      <div class="lh-row">${wayBack(home, back)}${S.look ? '' : html`<a class="btn sm" href="${S.edit}">${icon('pen')} ${t('Edit the lesson')}</a>`}</div>
      <b class="reh-ttl">${reh[0]}${title}${reh[1]}</b>
      <span class="muted">${t('Press the big button on your remote, and answer as the two teams.')}</span>
    </header>
    <div class="reh-grid">
      ${bigScreen(u('tv', 'tv'))}
      <nav class="seg reh-tabs" aria-label="${t('Which device')}">${WHO().map(([k, label]) => html`<button type="button" class="${S.at === k ? 'on' : ''}" aria-pressed="${S.at === k}" data-onclick="${() => { S.at = k; setTimeout(rest, 0); }}">${label}</button>`)}</nav>
      ${frame(t('Your remote'), u('', 'lead/run'), 'reh-remote')}
      <div class="reh-phones">
        ${frame(t('Team phone: {name}', { name: 'Noor' }), u('t1', 'play', '&auto=Noor'), 'reh-t1')}
        ${frame(t('Team phone: {name}', { name: 'Sabr' }), u('t2', 'play', '&auto=Sabr'), 'reh-t2')}
      </div>
    </div>
  </div>`;
}
