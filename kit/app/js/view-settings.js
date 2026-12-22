// Settings (#/lead/settings), for teachers: everything about lessons, students, gardens and the site that can be
// changed without touching any file. Four tabs, each with a few
// parts (PARTS): one part is one card, so that it fits a phone. Switches are kept at classroom/set (settings.js); the gardens' place,
// weather, prayer times and looks at classroom/garden, with the same parts view-class.js always had for them.
// words: lead
import { html, raw, invalidate } from './ui.js';
import { fit, scrolls, lettersRow, subTabs } from './pages.js';
import { fullRow } from './full.js';
import { db } from './db.js';
import { icon, star } from './icons.js';
import { wayBack } from './logo.js';
import { themeGroups } from './theme-pick.js';
import { isOn, lessonSet, loadSet, saveSwitch, saveLesson, wordsOf, saveWord, WORDS, BYE, remindOf, saveRemind } from './settings.js';
import { STARTERS, DEEDS, deedsOf } from './week.js';
import { FIRST, keepBrand } from './brand.js';
import * as Class from './view-class.js';
import { addSample, backup, restore, openFile } from './lesson-files.js';
import { installGuide, standalone } from './install.js';
import { canLeave, askLeave, leaveSheet, dropLeave } from './account-delete.js';
import { can } from './roles.js';
import { screenName, langList } from './lesson-help.js';
import { LANGUAGES, hasFile, setOffers, offers, lang, dirOf, nameOf, t, tn } from './i18n.js';
import { readOffers, openLang, langSheet } from './lang-button.js';

const LEAF = raw('<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21V11"/><path d="M12 12c-4 0-7-3-7-7 4 0 7 3 7 7z"/><path d="M12 14c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6z"/></svg>');
let tab = 'lessons', sub = {}, S = {};     // sub: which part of each tab is open
const TABS = () => [['lessons', t('Lessons'), 'book'], ['students', t('Students'), 'users'], ['gardens', t('Gardens'), 'leaf'], ['site', t('This site'), 'lock']];

// Only the parts of classroom this page uses, and only for a teacher with "Settings" (roles.js); every teacher keeps the page itself.
export function enter() {
  S = { msg: '', phone: false, themes: null, d: {}, deeds: null, name: undefined, screens: undefined };
  db.get('settings/name').then(v => { S.name = v || {}; invalidate(); }, () => {});
  readOffers();      // which languages are switched on: "Language on this device" shows only then (lang-button.js)
  Class.enter(can('settings') ? ['set', 'garden', 'students'] : []);
  if (can('settings')) db.get('themes').then(v => { S.themes = v || {}; invalidate(); }).catch(() => {});
}
export function leave() { Class.leave(); loadSet(); dropLeave(); }

const set = () => Class.part('set');
const row = (title, hint, on, flip) => html`<label class="cg-switch stg-row"><span><b>${title}</b><small>${hint}</small></span>
  <input type="checkbox" role="switch" ${on ? 'checked' : ''} ${Class.busy() ? 'disabled' : ''} data-onchange="${flip}"><i aria-hidden="true"></i></label>`;
const sw = (k, title, hint, after) => { const on = isOn(set(), k); return row(title, hint, on, () => Class.run(async () => { await saveSwitch(k, !on); if (on && after) await after(); }, on ? t('Switched off.') : t('Switched on.'))); };
const le = (k, title, hint) => { const on = lessonSet(set())[k]; return row(title, hint, on, () => Class.run(() => saveLesson(k, !on), t('Saved.'))); };
const card = (title, sub, body) => html`<section class="card hist-card cg-card"><h2>${title}</h2>${sub ? html`<p class="fld-h">${sub}</p>` : ''}${body}</section>`;
// a choice of a few buttons, and a line of text with its own Save
const choose = (title, hint, now, list, pick) => html`<div class="stg-line"><span><b>${title}</b><small>${hint}</small></span>
  <div class="team-btns">${list.map(([k, w]) => html`<button class="btn sm ${now === k ? 'on' : ''}" aria-pressed="${now === k}" ${Class.busy() ? 'disabled' : ''} data-onclick="${() => (now === k ? null : pick(k))}">${w}</button>`)}</div></div>`;
const keep = (k, v) => Class.run(() => saveLesson(k, v), t('Saved.'));
const line = (k, title, hint, now, first, most, save) => {
  const v = (S.d[k] == null ? now : S.d[k]), changed = v.trim() !== now;
  return html`<form class="stg-text" data-onsubmit="${() => changed && Class.run(() => save(v), t('Saved.')).then(ok => { if (ok !== false) delete S.d[k]; invalidate(); })}"><label class="fld"><span class="fld-l">${title}</span>
    <input type="text" dir="auto" maxlength="${most}" placeholder="${first}" value="${v}" data-oninput="${e => { S.d[k] = e.target.value; }}"></label>
    ${changed ? html`<button class="btn primary" type="submit" ${Class.busy() ? 'disabled' : ''}>${t('Save')}</button>` : ''}${hint ? html`<small>${hint}</small>` : ''}</form>`;
};
const say = m => { S.msg = m || ''; invalidate(); };

function lessons() {
  const v = lessonSet(set()), mine = Object.entries(S.themes || {}).filter(([, t]) => t);
  return { start: () => card(t('For every new lesson'), t('Used when you make or paste a lesson. You can still change it in each lesson.'), html`
      <label class="fld stg-pick"><span class="fld-l">${t('Theme')}</span><select data-onchange="${e => Class.run(() => saveLesson('theme', e.target.value), t('Saved.'))}">${themeGroups().map(([name, list]) => html`<optgroup label="${name}">${list.map(([k, th]) => html`<option value="${k}" ${v.theme === k ? 'selected' : ''}>${th.name}</option>`)}</optgroup>`)}${mine.length ? html`<optgroup label="${t('My themes')}">${mine.map(([k, th]) => html`<option value="my:${k}" ${v.theme === 'my:' + k ? 'selected' : ''}>${th.name || t('My theme')}</option>`)}</optgroup>` : ''}</select></label>
      <div class="stg-line"><span><b>${t('Time for new questions')}</b><small>${t('How long teams get to talk and answer. Questions you already have stay as they are.')}</small></span>
        <div class="team-btns">${[['quick', t('Shorter')], ['usual', t('Usual')], ['calm', t('Longer')]].map(([k, w]) => html`<button class="btn sm ${v.pace === k ? 'on' : ''}" aria-pressed="${v.pace === k}" data-onclick="${() => Class.run(() => saveLesson('pace', k), t('Saved.'))}">${w}</button>`)}</div></div>
      ${choose(t('Points for a new question'), t('Questions you already have stay as they are.'), v.points, [[50, '50'], [100, '100'], [150, '150'], [200, '200']], k => keep('points', k))}
      ${choose(t('Later questions are worth more'), t('Each question gives this much more than the one before, so every team can still catch up.'), v.rising ? v.rise : 0, [[0, t('No')], [5, '5%'], [10, '10%'], [20, '20%']], k => Class.run(async () => { await saveLesson('rising', k > 0); if (k) await saveLesson('rise', k); }, t('Saved.')))}
      ${le('mosaic', t('Play together'), t('No competition: all teams fill one mosaic, with no leaderboard.'))}`),
    begin: () => card(t('When you start a lesson'), t('You can change the first three again each time you press Start.'), html`
      ${le('approve', t('I approve team names first'), t('A name shows on the big screen only after you tap it.'))}
      ${le('solo', t('Everyone uses their own phone'), t('Off: one phone for each team.'))}
      ${le('slides', t('Also show slides on the phones'), t('For a room without a big screen.'))}
      ${le('auto', t('Show the answer automatically'), t('As soon as every team has answered. Off: you press the button.'))}
      ${le('buzz', t('Buzz on phones'), t('A short buzz and a soft glow, for example when a question opens. Never a sound.'))}
      ${choose(t('Extra points you can give'), t('The amounts on the buttons beside each team while you present. One more button takes points away.'), v.bonus, [['small', '10 · 25 · 50'], ['usual', '25 · 50 · 100'], ['big', '50 · 100 · 200']], k => keep('bonus', k))}`),
    words: () => card(t('Welcome and closing words'), t('Shown on the big screen and on the phones.'), html`
      ${line('hi', t('While teams join'), '', wordsOf(set()).hi, t('For example: Sit with your team and choose a name'), WORDS.hi, x => saveWord('hi', x))}
      ${line('bye', t('At the end'), t('Leave it empty to use the words in grey.'), wordsOf(set()).bye, BYE, WORDS.bye, x => saveWord('bye', x))}${byePart()}`) };
}

// The teacher's own closing words in the languages of the screens that are on: which have them, and the sheet that asks for the others (bye-say.js).
function byePart() {
  const w = wordsOf(set()), on = offers();
  if (!w.bye || !on.length) return '';
  const have = on.filter(c => w.byes[c]);
  return html`<div class="stg-bye">${have.length ? html`<small>${t('Translations kept')}: ${have.length > 3 ? tn(have.length, '{n} language', '{n} languages') : langList(have)}</small>` : ''}
    <button type="button" class="btn sm" data-onclick="${sayBye}">${icon('globe')} ${t('Translate the closing words')}</button></div>`;
}
function sayBye() {
  const mine = S;
  return import('./bye-say.js').then(m => { if (S === mine) { S.msg = ''; S.say = { m, o: m.openByeSay(set, offers()) }; } })
    .catch(err => { console.warn(err); if (S === mine) say(t('That could not be opened. Check the connection and try again.')); });
}
const byeSheet = () => (S.say ? S.say.m.saySheet(S.say.o, null, { onClose: () => { S.say = null; }, done: m => { S.say = null; say(m); } }) : '');

// The screens in other languages (settings/langs/CODE = true, i18n.js; PLAN.md C5 step 2): which languages phones may choose on the join
// page, and in which teams may type their answers once a lesson is translated. Only languages with a file in
// app/lang are listed. Read when this part is first shown, and passed on to this device's own language button at once. (The checking page #/check/CODE is no longer linked here: no speaker checks the files, decision 14.)
function screensCard() {
  if (S.screens === undefined) { S.screens = null; db.get('settings/langs').then(v => { S.screens = v || {}; invalidate(); }, () => { S.screens = {}; invalidate(); }); }
  const list = LANGUAGES.filter(l => hasFile(l.code)), offered = S.screens || {};
  const flip = (k, on) => Class.run(async () => {
    await (on ? db.remove('settings/langs/' + k) : db.set('settings/langs/' + k, true));
    const v = Object.assign({}, S.screens); if (on) delete v[k]; else v[k] = true; S.screens = v; setOffers(v);
  }, on ? t('Switched off.') : t('Switched on.'));
  return card(t('The screens in other languages'), t('Phones can then choose this language on the join page. Once a lesson is translated, teams can also type their answers in it. English stays the first choice.'), html`
    ${S.screens === null ? html`<div class="center"><div class="spinner"></div></div>` : list.map(l => {
      const on = offered[l.code] === true;
      return row(html`${screenName(l.code)} <span lang="${l.code}" dir="auto">(${l.name})</span>`, '', on, () => flip(l.code, on));
    })}`);
}

// The good deeds to tap on "Students' work": a list of the teacher's own.
const saveDeeds = list => { const l = list.map(([t, n]) => ({ t: String(t).replace(/\s+/g, ' ').trim().slice(0, 120), n })).filter(x => x.t).slice(0, DEEDS); return l.length && JSON.stringify(l.map(x => [x.t, x.n])) !== JSON.stringify(STARTERS) ? db.set(`classroom/set/deeds`, l) : db.remove(`classroom/set/deeds`); };
function deeds() {
  const now = deedsOf(set()), list = S.deeds || now, own = now !== STARTERS, rows = list.length < DEEDS ? list.concat([['', 5]]) : list;
  const edit = (i, v) => { S.deeds = list.map(x => x.slice()); S.deeds[i] = v; };
  const save = l => Class.run(() => saveDeeds(l), t('The list is saved.')).then(() => { S.deeds = null; invalidate(); });
  return card(t('Suggested good deeds'), t('The list you pick from when you set the goals for a week. The number is how many times in that week.'), html`
    <div class="stg-deeds">${rows.map(([d, n], i) => html`<div data-key="dd${i}"><input type="text" dir="auto" maxlength="120" aria-label="${t('Good deed {n}', { n: i + 1 })}" placeholder="${i === list.length ? t('Another good deed') : ''}" value="${d}" data-oninput="${e => edit(i, [e.target.value, n])}">
      <select aria-label="${t('Times a week')}" data-onchange="${e => edit(i, [d, +e.target.value])}">${[1, 2, 3, 4, 5, 6, 7].map(k => html`<option value="${k}" ${n === k ? 'selected' : ''}>${k}×</option>`)}</select>
      ${i < list.length ? html`<button class="btn sm ghost" title="${t('Take it off the list')}" aria-label="${t('Take “{name}” off the list', { name: d })}" data-onclick="${() => { S.deeds = list.filter((x, j) => j !== i); }}">${icon('x')}</button>` : html`<i></i>`}</div>`)}</div>
    <div class="cg-acts">${S.deeds ? html`<button class="btn primary" ${Class.busy() ? 'disabled' : ''} data-onclick="${() => save(S.deeds)}">${t('Save the list')}</button><button class="btn sm ghost" data-onclick="${() => { S.deeds = null; }}">${t('Cancel')}</button>`
      : own ? html`<button class="btn sm ghost" data-onclick="${() => save([])}">${icon('refresh')} ${t('Use the first list again')}</button>` : ''}</div>`);
}

function students() {
  const n = Class.students().length;
  return { join: () => card(t('Joining the class'), '', html`
      ${sw('join', t('New students may sign up'), t('Nobody is in the class until you let them in on the People page.'))}
      <div class="hist-acts"><a class="btn" href="#/lead/people">${icon('users')} ${t('See who is in the class')}</a></div>
      <p class="fld-h">${tn(n, '{n} student in the class.', '{n} students in the class.')}</p>`),
    can: () => card(t('What students can do'), t('Switching something off hides it on their page. Nothing they made is lost.'), html`
      ${sw('qotd', t('Question of the day'), t('One question from the last halaqah each day, on “My tasks”.'))}
      ${sw('ask', t('Ask my teacher'), t('They can send you a question. Only you see it.'))}
      ${sw('make', t('Make a lesson'), t('They can make a lesson with the same tools as yours and send it to you.'))}
      ${sw('own', t('Set their own goals'), t('Up to three good deeds they choose themselves. Only they can see them.'))}
      ${sw('visit', t('Visit a classmate'), t('They can open their garden to each other. Off: open gardens close, and each student opens theirs again later if they like.'), () => db.remove('classroom/visit'))}
      <div class="stg-line"><span><b>${t('Suggested time for a daily reminder')}</b><small>${t('Students who want a reminder can choose another time.')}</small></span>
        <input type="time" aria-label="${t('Time for a daily reminder')}" value="${remindOf(set())}" data-onchange="${e => (e.target.value ? Class.run(() => saveRemind(e.target.value), t('Saved.')) : null)}"></div>
      <div class="hist-acts"><a class="btn" href="#/lead/class">${icon('target')} ${t('Goals, homework and attendance')}</a></div>`),
    deeds };
}

function weather() {
  const g = Class.part('garden'), now = g.weather !== false ? 'real' : g.fair ? 'fair' : 'own', place = g.lat != null;
  const put = k => Class.run(() => db.update('classroom/garden', { weather: k === 'real' ? null : false, fair: k === 'fair' ? true : null }), t('The weather is changed in every garden.'));
  const pick = (k, title, hint) => html`<button type="button" class="stg-opt ${now === k ? 'on' : ''}" aria-pressed="${now === k}" ${Class.busy() ? 'disabled' : ''} data-onclick="${() => (now === k ? null : put(k))}"><b>${title}</b><small>${hint}</small></button>`;
  const [by, after] = t('Weather data by {link}. Only your rough location is sent, nothing about a student.').split('{link}');
  return card(t('Weather in the gardens'), '', html`<div class="stg-opts">
      ${pick('real', t('The real weather'), t('The same as outside where your class is: clear, cloudy, rain, snow, storm or fog.'))}
      ${pick('own', t('Made-up weather'), t('A different sky each day, with rain, mist or snow now and then.'))}
      ${pick('fair', t('Always calm'), t('Only sunshine and clouds.'))}</div>
    ${now === 'real' ? html`<p class="fld-h">${place ? '' : t('First set where your class is, under “Town”.') + ' '}${by}<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo.com</a>${after || ''}</p>` : ''}`);
}

const gardens = () => ({ weather,
  in: () => card(t('In the gardens'), '', html`
    ${sw('lake', t('Our class garden'), t('A landscape that the whole class grows together.'))}
    ${sw('album', t('Garden album'), t('A small picture of each garden once a week, which only that student can see.'))}
    ${sw('seeds', t('Surprise seeds'), t('Now and then a student finds a seed that grows into a special tree.'))}
    ${Class.cards.pause()}${Class.cards.season()}`),
  town: () => card(t('Your class’s town'), '', Class.cards.place()),
  dua: () => card(t('Du’a'), '', Class.cards.lines()),
  pray: Class.cards.pray, times: Class.cards.times, date: () => card(t('Islamic date'), '', Class.cards.date()) });

// The site's name and a line under it, for everyone who opens the site.
function nameCard() {
  const n = S.name; if (!n) return '';
  const put = (k, x) => { const v = { ...n }, w = x.replace(/\s+/g, ' ').trim(); if (k === 'ar' ? w === FIRST.ar : !w || w === FIRST[k]) delete v[k]; else v[k] = w; return (Object.keys(v).length ? db.set('settings/name', v) : db.remove('settings/name')).then(() => { S.name = v; keepBrand(Object.keys(v).length ? v : null); }); };
  return card(t('Name of the site'), t('Shown at the top of each page. The address and the icon on a phone’s home screen stay “{name}”.', { name: FIRST.en }), html`
    ${line('en', t('In English'), '', n.en || FIRST.en, FIRST.en, 24, x => put('en', x))}
    ${line('ar', t('In Arabic'), t('You can leave this empty.'), (n.ar == null ? FIRST.ar : n.ar), '', 24, x => put('ar', x))}
    ${line('ln', t('Short text under the name'), t('Anyone can read this on the first page, so leave out names and addresses.'), n.line || '', t('Weekly Halaqah'), 80, x => put('line', x))}`);
}

// This device's own language (lang-button.js): the same list as on the start page, in a sheet. Shown only while a language is on.
// Not the same as This site > Languages, which switches languages on for everyone.
const langCard = () => (offers().length ? card(t('Language on this device'), t('This changes only this device. Each phone chooses its own.'), html`
  <div class="stg-line"><span><b lang="${lang()}" dir="${dirOf(lang())}">${nameOf(lang())}</b></span>
    <div class="team-btns"><button type="button" class="btn sm" aria-haspopup="dialog" data-onclick="${openLang}">${icon('globe')} ${t('Change')}</button></div></div>`) : '');

const site = () => ({
  look: () => html`${langCard()}${card(t('Letters'), '', lettersRow())}${fullRow() ? html`<section class="card hist-card cg-card">${fullRow()}</section>` : ''}${standalone() ? '' : card(t('{name} on your phone', { name: FIRST.en }), '', installGuide())}${card(t('Help'), '', html`<div class="hist-acts"><a class="btn" href="#/guide">${icon('book')} ${t('How to use this')}</a></div>`)}`,
  name: nameCard,
  langs: screensCard,
  copy: () => card(t('Back up your lessons'), t('Save a copy once a month and keep it somewhere safe.'), html`
    <div class="hist-acts"><button class="btn" data-onclick="${() => backup().then(say, () => say(t('The copy could not be made. Check the connection and try again.')))}">${icon('download')} ${t('Back up all lessons')}</button>
      <label class="btn">${icon('upload')} ${t('Restore from a backup')}<input type="file" accept=".json,application/json" hidden data-onchange="${e => { const f = e.target.files[0]; e.target.value = ''; return restore(f).then(say); }}"></label>
      <label class="btn">${icon('upload')} ${t('Add a lesson from a file')}<input type="file" accept=".json,application/json" hidden data-onchange="${e => { const f = e.target.files[0]; e.target.value = ''; return openFile(f).then(say); }}"></label>
      <button class="btn" data-onclick="${() => addSample().then(say, () => say(t('That could not be saved. Check the internet connection and try again.')))}">${icon('book')} ${t('Add the example lessons')}</button></div>`),
  account: () => html`${card(t('Your account'), '', html`
    ${db.mode === 'online' ? html`<p class="fld-h">${t('Signed in as {email}', { email: db.auth.email() })}</p>` : html`<p class="notice"><b>${t('Not online yet.')}</b> ${t('Everything is saved in this browser on this computer.')}</p>`}
    <div class="hist-acts">${db.mode === 'online' ? html`<button class="btn" data-onclick="${async () => { await db.auth.signOut(); location.hash = '#/'; }}">${t('Sign out')}</button>` : ''}
      ${can('people') ? html`<a class="btn" href="#/lead/people">${icon('users')} ${t('Teachers and sign-in options')}</a>` : ''}
      ${canLeave() ? html`<button class="btn ghost" data-onclick="${() => askLeave()}">${icon('trash')} ${t('Delete my account')}</button>` : ''}</div>`)}
  ${card(t('Keeping the site safe'), '', html`<ul class="stg-list"><li>${t('Turn on 2-step verification for the Google account that owns this site.')}</li><li>${t('Use a long password for {name} that you use nowhere else.', { name: FIRST.en })}</li><li>${t('Make someone a teacher only while they are next to you with their account open: a teacher can see the students’ work.')}</li></ul>`)}` });

const PARTS = () => ({
  lessons: [lessons, [['start', t('New lessons')], ['begin', t('Starting')], ['words', t('Welcome')]]],
  students: [students, [['join', t('Joining')], ['can', t('What they can do')], ['deeds', t('Good deeds')]]],
  gardens: [gardens, [['weather', t('Weather')], ['in', t('Features')], ['town', t('Town')], ['dua', t('Du’a')], ['pray', t('Prayer times')], ['times', t('Adjust times')], ['date', t('Islamic date')]]],
  site: [site, [['look', t('General')], ['name', t('Name')], ['langs', t('Languages')], ['copy', t('Backups')], ['account', t('Account and safety')]]],
});

// The tick each part needs (roles.js); a part with none here is for every teacher. A tab with no part for this teacher is not shown.
const NEED = { start: 'settings', begin: 'settings', langs: 'settings', words: 'settings', copy: 'lessons', join: 'settings', can: 'settings', deeds: 'settings',
  weather: 'settings', in: 'settings', town: 'settings', dua: 'settings', pray: 'settings', times: 'settings', date: 'settings', name: 'settings' };
const allowed = k => !NEED[k] || can(NEED[k]);
const partsOf = k => PARTS()[k][1].filter(([p]) => allowed(p));
const tabsOn = () => TABS().filter(([k]) => partsOf(k).length);

export function view() {
  if (!Class.ready()) return html`<div class="lead hist ${fit()}"><div class="center"><div class="spinner"></div></div></div>`;
  if (!partsOf(tab).length) tab = tabsOn()[0][0];
  const all = PARTS()[tab][0], list = partsOf(tab), at = list.some(([p]) => p === sub[tab]) ? sub[tab] : list[0][0], body = all()[at]();
  return html`<div class="lead hist cl-page stg-page ${fit()}">
    <header class="lead-head">${wayBack('#/lead', t('Teacher dashboard'))}<h1>${t('Settings')}</h1></header>
    ${fit() ? html`<div class="cl-notes">${Class.notes()}</div>` : Class.notes()}
    ${S.msg ? html`<p class="notice ok" data-key="msg">${S.msg}</p>` : ''}
    <nav class="seg stg-tabs" aria-label="${t('Settings')}">${tabsOn().map(([k, w, ic]) => html`<button type="button" class="${tab === k ? 'on' : ''}" aria-pressed="${tab === k}" data-onclick="${() => { tab = k; S.msg = ''; window.scrollTo(0, 0); }}">${ic === 'leaf' ? LEAF : icon(ic)} <span>${w}</span></button>`)}</nav>
    ${subTabs(list, at, k => { sub[tab] = k; S.msg = ''; window.scrollTo(0, 0); })}
    ${fit() ? scrolls('set-' + tab + at, body) : html`<div class="stg-body" data-key="tab-${tab}${at}">${body}</div>`}
    ${leaveSheet()}${langSheet()}${byeSheet()}
  </div>`;
}
