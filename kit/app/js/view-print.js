// Print a lesson, and share a lesson as a file.
//   #/lead/print/ID   two layouts: "My run sheet" (everything, for the leader) and
//                     "Handout for students" (questions with lines to write on, no answers, no notes).
// Also saveLessonFile() and openLessonFile(), used by the "Your lessons" page, so that two
// teachers can swap a lesson by email or USB stick. Loaded only when needed.
// The fixed words on the print-outs are in the teacher's language; the lesson's own words are printed as written.
// In another language ("Language" on the page: English, then each language the lesson has words in, words/UID/LID/LANG):
// the lesson's words go through textIn (lesson-words.js, the same line by line mapping as the phones), only where the phones
// translate them (never an ayah, a hadith or a du'a, Memorise, a part marked "Keep this part as written", typed answers or the
// notes); a line not translated yet stays English and is marked lang="en". The fixed words of the paper come from that language's
// files (inLang, i18n.js) and the paper reads right to left in Arabic, Urdu, Persian and Pashto; the page's own buttons stay in
// the teacher's language.
// words: lead
import { html, invalidate, arr, rid, raw } from './ui.js';
import { t, tn, inLang, wordsFor, wordsIn, nameOf, dirOf, lang } from './i18n.js';
import { textIn, WORD_LANGS } from './lesson-words.js';
import { db } from './db.js';
import { themeStyle, THEMES, isMine, isPic, themeData, cleanData } from './themes.js';
import { wearMine } from './wear.js';
import { picturesOf, bringPicture, bringTheme } from './mytheme.js';
import { APP_NAME } from './brand.js';
import { icon } from './icons.js';
import { TYPES, typeLabel, answerKey, cleanOptions, cleanPairs, cleanItems, topAnswers, publicBlock, blankParts, summary, worthOf } from './blocks.js';
import { imgSrc, putImage } from './images.js';
import { spotPicture } from './spot.js';
import { cleanClues } from './clues.js';
import { buzzQuestions } from './buzzer.js';
import { wayBack } from './logo.js';
import { lessonAt, withAt, wordsAt } from './lessons.js';
import { imageIds, cleanBlocks, swapImages, lessonFrom, cleanWords } from './lesson-files.js';

let S;

// by: the maker of a lesson another teacher lets you change (#/lead/print/ID/MAKER, PLAN.md B2).
export async function enter(id, by) {
  const maker = by && by !== db.uid() ? by : '';
  S = { id, tail: maker ? '/' + maker : '', lesson: undefined, layout: S && S.layout === 'handout' ? 'handout' : 'sheet', W: {}, paper: 'en' };
  // a lesson shared with you only while its maker lets you (asked here too: the local copy checks no rules); else "could not be found"
  // and its words in other languages (none when they cannot be read: the lesson prints in English). All of it is asked for at once.
  const mine = S, [l, W] = await Promise.all([
    !maker ? db.get(lessonAt(id)) : Promise.all([db.get(withAt(id, db.uid(), maker)), db.get(lessonAt(id, maker))]).then(([g, v]) => (g === true ? v : null)).catch(() => null),
    db.get(wordsAt(id, maker || undefined)).catch(err => { if (!maker) console.warn(err); return null; }),
  ]);
  if (mine !== S) return;
  S.W = W && typeof W === 'object' ? W : {};
  S.lesson = l && typeof l === 'object' ? l : null;
  wearMine();
  document.documentElement.setAttribute('data-printing', '');
}
export function leave() { document.documentElement.removeAttribute('data-printing'); }

// ---------- small helpers ----------

const str = v => (v == null ? '' : typeof v === 'string' ? v : typeof v === 'number' || typeof v === 'boolean' ? String(v) : '');
const has = v => !!str(v).trim();
const label = b => (TYPES[b.type] && typeLabel(b.type)) || (str(b.type).charAt(0).toUpperCase() + str(b.type).slice(1)) || t('Block');
// The paper's language: P.c ('en': the lesson as written), P.d its words, P.done the lines that came out translated, P.skip while a
// part is drawn whose words are never translated (asis: "Keep this part as written").
let P = { c: 'en', d: null, done: new Set(), skip: false };
// w: a lesson field in the paper's language (as written when there is no translation). ln: ' lang="en"' on lesson words that are
// still English on a translated paper (the words of a part never translated too: the teacher's notes, typed answers).
const w = s => { if (!P.d || P.skip || typeof s !== 'string' || !s) return s; const r = textIn(P.d, s); if (r !== s) P.done.add(r); return r; };
const EN = raw(' lang="en"'), AR = raw(' lang="ar"');      // (AR: the Arabic of an ayah or a hadith, on a translated paper)
const ln = v => (P.c !== 'en' && has(v) && !P.done.has(str(v)) ? EN : '');
// Every piece of the leader's own text keeps its line breaks and its direction (Arabic reads right to left). (Named tx, not t: t() is the translation.)
// tx: a lesson field the phones translate (in the paper's language); asWritten: one they never do (the ayah's words, the notes).
const tx = (v, cls = '') => { const s = w(str(v)); return has(s) ? html`<p class="${cls}" dir="auto"${ln(s)}>${s}</p>` : ''; };
const asWritten = (v, cls = '') => (has(v) ? html`<p class="${cls}" dir="auto"${ln(v)}>${str(v)}</p>` : '');
// one translated line inside a list or a table, in a span of its own direction
// (on an English paper just the words, as before, so that the line around them takes their direction)
const lx = v => { const s = w(str(v)); return P.c === 'en' ? s : html`<span dir="auto"${ln(s)}>${s}</span>`; };
// a list item: its own direction on an English paper (an Arabic option reads right to left); on a translated paper the paper's
// (a line still in English sits in its own span, so the numbers and circles stay on the paper's side)
// (in a span of its own direction always, where the line shares its place with a box or a letter)
const sx = v => { const s = w(str(v)); return html`<span dir="auto"${ln(s)}>${s}</span>`; };
const DA = raw(' dir="auto"');
const da = () => (P.c === 'en' ? DA : '');
const lines = n => html`<div class="pr-lines">${Array.from({ length: n }, () => html`<i></i>`)}</div>`;
const textOf = x => (x && typeof x === 'object' ? str(x.text) : str(x));

// The words a block of a kind this page does not know about puts on screen: its common fields.
const WORD_KEYS = ['title', 'heading', 'subtitle', 'question', 'statement', 'prompt', 'sentence', 'text', 'body', 'arabic', 'translation', 'reference', 'caption'];
function commonWords(b) {
  return WORD_KEYS.filter(k => has(b[k])).map(k => tx(b[k], k === 'arabic' ? 'pr-ar' : k === 'title' || k === 'heading' ? 'pr-h' : ''));
}
const LIST_KEYS = ['options', 'items', 'words', 'choices'];
const listOf = b => { for (const k of LIST_KEYS) { const l = arr(b[k]).map(textOf).filter(has); if (l.length) return l; } return []; };

// ---------- "My run sheet": everything, in order ----------

function timesOf(b, worth) {
  const bits = [];
  if (b.type === 'top' && b.turns) return ''; // taking turns out loud has no timer
  if (b.type === 'buzzer') return ''; // a Buzzer round has no timer; each question shows its own points
  if (+b.discuss > 0) bits.push(t('Talk {n}s', { n: +b.discuss }));
  if (+b.seconds > 0) bits.push(t('Answer {n}s', { n: +b.seconds }));
  else if ('seconds' in b) bits.push(t('No time limit'));
  if (worth > 0) bits.push(tn(worth, '{n} point', '{n} points')); // what it is really worth, with "later questions are worth more"
  return bits.join(' · ');
}

const right = words => html`<p class="pr-key"${da()}><b>${t('Answer:')}</b> ${words}</p>`;
// a typed answer (never translated: the phones check what the teams type against it)
const typed = v => (P.c === 'en' ? str(v) : html`<span dir="auto"${ln(v)}>${str(v)}</span>`);
const keyOf = x => (x.type === 'truefalse' || x.type === 'spot' ? answerKey(x) : x.type === 'guess' ? html`${str(x.answer)} ${lx(x.unit)}` : typed(answerKey(x)));
const arrow = () => (dirOf(P.c === 'en' ? lang() : P.c) === 'rtl' ? '←' : '→');

function screenWords(b) {
  switch (b.type) {
    case 'title': return html`${tx(b.title, 'pr-h')}${tx(b.subtitle)}`;
    case 'slide': return html`${tx(b.heading, 'pr-h')}${tx(b.body)}${b.image ? html`<figure class="pr-img"><img src="${imgSrc(b.image)}" alt="">${tx(b.caption, 'pr-cap')}</figure>` : tx(b.caption)}`;
    case 'ayah': return html`${has(b.arabic) ? html`<p class="pr-ar" dir="auto"${P.c !== 'en' ? AR : ''}>${str(b.arabic)}</p>` : ''}${asWritten(b.translation)}${asWritten(b.reference, 'pr-ref')}`;
    case 'choice': case 'poll': {
      const ok = b.type === 'choice' ? (b.correct | 0) : -1;
      return html`${tx(b.question)}<ol class="pr-opts">${cleanOptions(b).map(o => html`<li class="${o.i === ok ? 'ok' : ''}"${da()}>${lx(o.text)}${o.i === ok ? html` <b class="pr-tick">✓ ${t('right answer')}</b>` : ''}</li>`)}</ol>`;
    }
    case 'truefalse': return html`${tx(b.question)}${right(answerKey(b))}`;
    case 'blank': return html`${tx(b.sentence)}${right(keyOf(b))}`;
    case 'match': return html`${tx(b.question)}<table class="pr-pairs">${cleanPairs(b).map(p => html`<tr><td${da()}>${lx(p.a)}</td><td>${arrow()}</td><td${da()}><b>${lx(p.b)}</b></td></tr>`)}</table><p class="pr-key">${t('The right-hand side is mixed up on the screen.')}</p>`;
    case 'order': return html`${tx(b.question)}<p class="pr-key"><b>${t('Right order:')}</b></p><ol class="pr-opts">${cleanItems(b).map(x => html`<li${da()}>${lx(x)}</li>`)}</ol>`;
    case 'spot': return html`${tx(b.question)}${b.image ? html`<figure class="pr-img">${spotPicture(b.image, { spot: b.spot, cls: 'sp-x' })}</figure>` : ''}`;
    case 'guess': return html`${tx(b.question)}${right(keyOf(b))}`;
    case 'clues': return html`${tx(b.question)}<ol class="pr-opts">${cleanClues(b).map(c => html`<li${da()}>${lx(c)}</li>`)}</ol>${right(keyOf(b))}`;
    case 'short': return tx(b.question);
    case 'top': return html`${tx(b.question)}<table class="pr-pairs">${topAnswers(b).map((a, i) => html`<tr><td>${i + 1}.</td><td${da()}><b>${lx(a.text)}</b>${has(a.alts) ? html` <small dir="auto">${t('(also: {alts})', { alts: str(a.alts) })}</small>` : ''}</td><td>${+a.points || 0}</td></tr>`)}</table>${b.turns ? html`<p class="pr-key"><b>${t('Take turns out loud:')}</b> ${t('phones do not type. Teams take turns to say a guess; you tap the answer it matches, or Not on the board. Three misses and a team sits out.')}</p>` : +b.guesses ? html`<p class="pr-key">${tn(+b.guesses, '{n} guess per team.', '{n} guesses per team.')}</p>` : ''}`;
    case 'board': return html`${tx(b.title || 'Question Board', 'pr-h')}${arr(b.cats).map(c => html`<div class="pr-cat"><p class="pr-sub"${da()}>${c && has(c.name) ? lx(c.name) : t('Category')}</p>
      ${arr(c && c.tiles).filter(x => x && typeof x === 'object').map(x => html`<div class="pr-tile"><span class="pr-pts">${+x.points || 0}</span><div>${tx(summary(x))}${x.type === 'choice' ? html`<ol class="pr-opts">${cleanOptions(x).map(o => html`<li class="${o.i === (x.correct | 0) ? 'ok' : ''}"${da()}>${lx(o.text)}${o.i === (x.correct | 0) ? html` <b class="pr-tick">✓</b>` : ''}</li>`)}</ol>` : ''}${answerKey(x) && x.type !== 'choice' ? right(keyOf(x)) : ''}</div></div>`)}</div>`)}`;
    case 'buzzer': { // Buzzer round: each question with its answer and points
      const qs = buzzQuestions(b);
      return html`${tx(b.title, 'pr-h')}${qs.length ? html`<table class="pr-pairs">${qs.map((x, i) => html`<tr><td>${i + 1}.</td><td${da()}>${lx(x.q)}${x.a ? html`<br><b${da()}>${lx(x.a)}</b>` : ''}</td><td>${x.points}</td></tr>`)}</table>`
        : html`<p class="pr-key"><b>${t('Open buzzer:')}</b> ${tn(+b.points || 0, 'you ask the questions aloud. {n} point for each right answer.', 'you ask the questions aloud. {n} points for each right answer.')}</p>`}`;
    }
    default: { // a kind added later: show what it has
      const l = listOf(b), key = answerKey(b) || [b.answer, ...arr(b.answers).map(textOf)].filter(has).map(str).join(' / ');
      // any other list in it (say, questions with their answers), one line per entry: this sheet is only for you
      const more = Object.keys(b).filter(k => Array.isArray(b[k]) && !LIST_KEYS.includes(k) && k !== 'answers').flatMap(k => b[k])
        .map(x => (x && typeof x === 'object' ? Object.keys(x).filter(k => k !== 'id').map(k => str(x[k])).filter(has).join(' · ') : str(x))).filter(has);
      return html`${commonWords(b)}${l.length ? html`<ol class="pr-opts">${l.map(x => html`<li${da()}>${x}</li>`)}</ol>` : ''}${more.length ? html`<ol class="pr-opts">${more.map(x => html`<li${da()}>${x}</li>`)}</ol>` : ''}${key ? right(key) : ''}`;
    }
  }
}

function sheetBlock(b, i, worth) {
  const when = timesOf(b, worth);
  P.skip = !!b.asis;
  return html`<section class="pr-block">
    <header class="pr-bh"><span class="pr-n">${i + 1}</span><b>${label(b)}</b>${when ? html`<span class="pr-time">${when}</span>` : ''}</header>
    <div class="pr-words">${screenWords(b)}</div>
    ${has(b.listen) ? html`<p class="pr-listen"${da()}><b>${t('Listen for:')}</b> ${lx(b.listen)}</p>` : ''}
    ${has(b.notes) ? html`<div class="pr-notes"><b>${t('Your notes')}</b>${asWritten(b.notes)}</div>` : ''}
  </section>`;
}

// ---------- "Handout for students": questions with room to write, no answers ----------

function handoutBlock(b, q, top) {
  if (top) P.skip = !!b.asis;
  const p = publicBlock(b), Q = words => html`<p class="pr-q"${da()}><span class="pr-qn">${q.n}.</span> ${words}</p>`;
  const circles = list => html`<ul class="pr-circles">${list.map(x => html`<li${da()}>${lx(x)}</li>`)}</ul>`;
  const fixed = list => html`<ul class="pr-circles">${list.map(x => html`<li${da()}>${x}</li>`)}</ul>`;
  const head = (tag, cls, v) => { const s = w(str(v)); return tag === 'h2' ? html`<h2 class="${cls}" dir="auto"${ln(s)}>${s}</h2>` : html`<h3 class="${cls}" dir="auto"${ln(s)}>${s}</h3>`; };
  switch (b.type) {
    case 'title': return has(b.title) ? head('h2', 'pr-sec', b.title) : '';
    case 'slide': return has(b.heading) ? head('h3', 'pr-sh', b.heading) : '';
    case 'ayah': return has(b.reference) ? html`<h3 class="pr-sh" dir="auto"${ln(b.reference)}>${str(b.reference)}</h3>` : '';
    case 'choice': case 'poll': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}${circles(p.options)}</section>`;
    case 'truefalse': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}${fixed([t('True'), t('False')])}</section>`;
    case 'blank': { q.n++; const s = w(p.sentence), [a, z] = blankParts(s); const gap = html`${a}<span class="pr-gap"></span>${z}`; return html`<section class="pr-block">${Q(P.c === 'en' ? gap : html`<span dir="auto"${ln(s)}>${gap}</span>`)}</section>`; }
    case 'match': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}<table class="pr-pairs pr-match"><tr><th></th><th>${t('Match it with')}</th></tr>${p.left.map((x, i) => html`<tr><td${da()}>${lx(x)}</td><td><span class="pr-box"></span> ${String.fromCharCode(65 + i)}. ${sx(p.right[i])}</td></tr>`)}</table><p class="pr-hint">${t('Write a letter in each box.')}</p></section>`;
    case 'order': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}<ul class="pr-boxes">${p.items.map(x => html`<li><span class="pr-box"></span> ${sx(x)}</li>`)}</ul><p class="pr-hint">${t('Number the boxes in the right order.')}</p></section>`;
    case 'spot': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}${b.image ? html`<figure class="pr-img">${spotPicture(b.image, { cls: 'sp-x' })}</figure><p class="pr-ans">${t('Mark the place on the picture.')}</p>` : ''}</section>`;
    case 'guess': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}<p class="pr-ans">${t('Your answer:')} <span class="pr-gap wide"></span> ${p.unit ? lx(p.unit) : ''}</p></section>`;
    case 'clues': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}<ol class="pr-opts">${cleanClues(b).map(c => html`<li${da()}>${lx(c)}</li>`)}</ol><p class="pr-ans">${t('Your answer:')} <span class="pr-gap wide"></span></p></section>`;
    case 'short': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}${lines(3)}</section>`;
    case 'top': q.n++; return html`<section class="pr-block">${Q(lx(p.question))}${lines(Math.max(2, Math.min(8, p.guesses || 3)))}</section>`;
    case 'board': return html`${head('h2', 'pr-sec', p.title)}${arr(b.cats).map(c => { const tiles = arr(c && c.tiles).filter(x => x && typeof x === 'object' && has(summary(x))); return tiles.length ? html`${head('h3', 'pr-sh', c.name)}${tiles.map(x => handoutBlock(x, q))}` : ''; })}`; // questions not yet written are left out
    case 'buzzer': { // Buzzer round: the questions with a line each, never the answers
      const qs = buzzQuestions(b);
      return html`${has(b.title) ? head('h3', 'pr-sh', b.title) : ''}${qs.map(x => { q.n++; return html`<section class="pr-block">${Q(lx(x.q))}${lines(1)}</section>`; })}`;
    }
    default: { // a kind added later: a question gets room to answer; anything else just its heading. Nothing named as an answer is printed.
      const words = ['question', 'statement', 'prompt', 'sentence'].map(k => p[k] || b[k]).find(has);
      if (!words) { const h = summary(b); return has(h) ? head('h3', 'pr-sh', h) : ''; }
      q.n++;
      const l = arr(p.options || b.options).map(textOf).filter(has);
      return html`<section class="pr-block">${Q(lx(str(words)))}${l.length ? circles(l) : lines(2)}</section>`;
    }
  }
}

// ---------- the page ----------

// The languages the lesson has words in (English first, then in the order of WORD_LANGS), each by its own name.
const papersOf = () => WORD_LANGS.filter(c => S.W[c] && typeof S.W[c] === 'object' && Object.keys(S.W[c]).length);
function choose(c) {
  S.paper = c;
  if (!wordsIn(c)) wordsFor(c, ['lead']).then(() => { if (S.paper === c) invalidate(); });
}
// The paper itself: its words in the chosen language, drawn in one go (P is set for this drawing only).
function paper(l, list, sheet) {
  const c = S.paper, q = { n: 0 };
  P = { c, d: c !== 'en' ? S.W[c] : null, done: new Set(), skip: false };
  const rtl = c !== 'en' && dirOf(c) === 'rtl';
  const draw = () => {
    const title = w(str(l.title));
    // (the paper keeps the colours it always had, whatever theme the teacher's pages wear: wear.js)
    return html`<article class="pr-paper card ${sheet ? 'is-sheet' : 'is-handout'}" style="${themeStyle('andalus')}"${c !== 'en' ? raw(` lang="${c}" dir="${rtl ? 'rtl' : 'ltr'}"`) : ''}>
      ${title ? html`<h1 class="pr-title" dir="auto"${ln(title)}>${title}</h1>` : html`<h1 class="pr-title">${t('Untitled lesson')}</h1>`}
      ${sheet ? html`<p class="pr-sub">${tn(list.length, '{n} part', '{n} parts')} · ${t('run sheet')}${l.mosaic ? ' · ' + t('Play together: one shared mosaic instead of a leaderboard') : ''}</p>${list.map((b, i) => sheetBlock(b, i, worthOf({ ...l, blocks: list }, i)))}`
        : html`<p class="pr-name">${t('Name or team:')} <span class="pr-gap wide"></span></p>${list.map(b => handoutBlock(b, q, true))}`}
    </article>`;
  };
  const out = c !== 'en' ? inLang(c, draw) : draw();
  P = { c: 'en', d: null, done: new Set(), skip: false };
  return out;
}

export function view() {
  if (S.lesson === undefined) return html`<div class="center"><div class="spinner"></div></div>`;
  if (!S.lesson) return html`<div class="lead"><p class="notice">${t('That lesson could not be found.')}</p><a class="btn" href="#/lead">${icon('back')} ${t('Teacher dashboard')}</a></div>`;
  const l = S.lesson, list = arr(l.blocks).filter(b => b && typeof b === 'object'), sheet = S.layout === 'sheet', langs = papersOf();
  if (S.paper !== 'en' && langs.indexOf(S.paper) < 0) S.paper = 'en';
  return html`<div class="lead pr">
    <header class="pr-bar">
      <div class="lh-row">${wayBack('#/lead', t('Teacher dashboard'))}${db.auth.can('lessons') ? html`<a class="btn sm ghost" href="#/lead/edit/${S.id}${S.tail}">${icon('pen')} ${t('Edit')}</a>` : ''}</div>
      <div class="seg sm" role="group" aria-label="${t('What to print')}">${[['sheet', t('My run sheet')], ['handout', t('Handout for students')]].map(([k, x]) => html`<button type="button" class="${S.layout === k ? 'on' : ''}" aria-pressed="${String(S.layout === k)}" data-onclick="${() => { S.layout = k; }}">${x}</button>`)}</div>
      <button class="btn primary sm" ${wordsIn(S.paper) ? '' : 'disabled'} data-onclick="${() => window.print()}">${t('Print')}</button>
    </header>
    ${langs.length ? html`<div class="pr-langs" role="group" aria-label="${t('Language')}"><span class="pr-ll">${t('Language')}</span>
      <div class="seg sm">${['en'].concat(langs).map(c => html`<button type="button" lang="${c}" class="${S.paper === c ? 'on' : ''}" aria-pressed="${String(S.paper === c)}" data-onclick="${() => choose(c)}">${nameOf(c)}</button>`)}</div></div>` : ''}
    <p class="pr-say muted">${sheet ? t('Everything for you: the words on the big screen, the right answers, your notes and the times. Keep it with you in case your phone runs out.') : t('For the students: the questions with room to write, and the slide headings. No answers and none of your notes.')}${S.paper !== 'en' ? ' ' + t('A line that is not translated yet is printed in English, and an ayah, a hadith or a du’a as it is written.') : ''}</p>
    ${wordsIn(S.paper) ? paper(l, list, sheet) : html`<div class="center"><div class="spinner"></div></div>`}
  </div>`;
}

// ---------- share a lesson as a file ----------
// The same family of file as "Back up all lessons": { app: 'halaqah-live', version: 1, lessons, images },
// with kind: 'lesson' and exactly one lesson in it.

const APP = 'halaqah-live';
const MAX_FILE = 30 * 1024 * 1024, MAX_IMG = 900000;
// What is kept of a lesson from a file is cleaned in lesson-files.js (cleanBlocks), the same way as a copy another teacher sent.

const fileName = title => (str(title).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 50) || 'lesson');

export async function saveLessonFile(l) {
  const images = {};
  for (const id of imageIds(arr(l.blocks))) { const rec = await db.get('images/' + id); if (rec) images[id] = rec; }
  const themes = {}, look = isMine(l.theme) ? themeData(l.theme) : null; // a theme you made goes with it, as in a backup
  if (look) themes[l.theme.slice(3)] = look;
  const pictures = await picturesOf([l]); // "Your own picture" goes with it too (mytheme.js)
  const said = l.said ? cleanWords(await db.get(wordsAt(l.id)).catch(() => null)) : null;      // and its words in other languages, as in a backup
  const blob = new Blob([JSON.stringify({ app: APP, version: 1, kind: 'lesson', savedAt: new Date().toISOString(), lessons: { [l.id]: l }, images, themes, pictures, ...(said ? { words: { [l.id]: said } } : {}) })], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${fileName(l.title)}.halaqah-lesson.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// Pictures: only the kinds of picture this app makes itself, within its own sizes.
const okPicture = d => typeof d === 'string' && d.length < MAX_IMG
  && (/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || /^data:image\/svg\+xml;charset=utf-8,[A-Za-z0-9%_.!~*'()-]+$/.test(d));

// Returns the words to show the leader.
export async function openLessonFile(file) {
  if (!file) return '';
  const nope = t('That file is not a {app} lesson file.', { app: APP_NAME });
  if (file.size > MAX_FILE) return t('That file is too large to be a lesson.');
  let data;
  try { data = JSON.parse(await file.text()); } catch { return nope; }
  if (!data || typeof data !== 'object' || data.app !== APP || !data.lessons || typeof data.lessons !== 'object') return nope;
  if (data.kind !== 'lesson') return t('That file is a backup of all lessons, not one lesson. To bring it back, use “Restore from a backup” in Settings.');
  const src = Object.values(data.lessons)[0];
  if (!src || typeof src !== 'object' || !Array.isArray(src.blocks)) return nope;

  // Only kinds of block this site knows; each one gets a fresh id (and so does each question on a board).
  const { blocks, left } = cleanBlocks(src.blocks);
  if (!blocks.length) return t('That lesson file has nothing this site can use.');

  // Pictures get fresh ids too, so a picture from the file can never replace one of yours.
  const pics = data.images && typeof data.images === 'object' ? data.images : {}, ids = {};
  let noPic = 0;
  for (const id of imageIds(blocks)) {
    const rec = Object.prototype.hasOwnProperty.call(pics, id) ? pics[id] : null;
    if (!rec || !okPicture(rec.data)) { noPic++; continue; }
    const nid = 'i' + rid(), put = { data: rec.data };
    if (Number.isFinite(rec.w) && Number.isFinite(rec.h)) { put.w = Math.round(rec.w); put.h = Math.round(rec.h); }
    await putImage(nid, put);
    ids[id] = nid;
  }
  swapImages(blocks, id => ids[id] || '');

  // The theme: a built-in one by name; a made one only if you have it already or the file brings it
  // (stored cleaned, never replacing one of yours); otherwise the standard theme.
  let theme = str(src.theme);
  if (isPic(theme)) theme = await bringPicture(theme, data.pictures); // "Your own picture": brought from the file, or '' (the standard theme)
  else if (isMine(theme) && theme.charAt(3) !== '-') { // ("my:-..." is a preview-only theme, never stored)
    const key = theme.slice(3), brought = data.themes && typeof data.themes === 'object' && Object.prototype.hasOwnProperty.call(data.themes, key) ? data.themes[key] : null;
    if (!(await db.get('themes/' + key))) { if (brought && typeof brought === 'object') await db.set('themes/' + key, await bringTheme(cleanData(brought), data.pictures)); else theme = ''; }
  } else if (!Object.prototype.hasOwnProperty.call(THEMES, theme)) theme = '';
  const lesson = lessonFrom(src, theme, blocks), title = lesson.title;
  await db.set(lessonAt(lesson.id), lesson);
  const words = cleanWords(data.words && typeof data.words === 'object' ? data.words[src.id] : null);      // the words in other languages the file brought (saveLessonFile)
  if (words) await db.set(wordsAt(lesson.id), words).catch(err => console.warn(err));
  invalidate();
  return t('“{title}” was added to your lessons.', { title: title || t('Untitled lesson') })
    + (left ? ' ' + tn(left, '{n} part of a kind this site does not have yet was left out.', '{n} parts of a kind this site does not have yet were left out.') : '')
    + (noPic ? ' ' + tn(noPic, '{n} picture could not be used and was left out.', '{n} pictures could not be used and were left out.') : '')
    + (isPic(str(src.theme)) && !isPic(lesson.theme) ? ' ' + t('Its own picture was not in the file, so it uses the standard look.') : '');
}
