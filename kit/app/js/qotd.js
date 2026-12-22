// Question of the day: one question from the last halaqah, every day, on a student's "My tasks".
// When a halaqah ends (history.js) its multiple choice and true or false questions are kept here, the ones
// the teams found hardest first: classroom/quiz = { at, title, q: { 0: { q, o: ['…'], c }, … } }. Everyone in
// the class gets the same question on the same day. Answering it (right or wrong, the right answer is shown)
// counts as a good deed of the day in the garden: a tick called 'qotd', which nobody else can see.
// words: class
// (the student's card, quizCard, goes through t(): the class pack; the teacher's part, quizTeacher, through tl(): the lead pack)
import { html, arr } from './ui.js';
import { db } from './db.js';
import { icon } from './icons.js';
import { t } from './i18n.js';
import { tl, tln } from './i18n-lead.js';

export const QUIZ = 'classroom/quiz', MAX_DAYS = 7;
export const QGOAL = { gid: 'qotd', k: 'do', own: true, title: 'Question of the day', times: 7 };
const clip = (s, n) => String((s == null ? '' : s)).replace(/\s+/g, ' ').trim().slice(0, n);

// One block as a small question, or null.
function small(b) {
  if (!b || !clip(b.question, 9)) return null;
  if (b.type === 'truefalse') return { q: clip(b.question, 240), o: ['True', 'False'], c: b.correct === false ? 1 : 0 };
  if (b.type !== 'choice') return null;
  const all = arr(b.options).map((t, i) => ({ t: clip(t, 120), i })).filter(x => x.t).slice(0, 6), c = all.findIndex(x => x.i === +b.correct);
  return all.length > 1 && c >= 0 ? { q: clip(b.question, 240), o: all.map(x => x.t), c } : null;
}
// The questions of a lesson that can be asked again (a Question Board's too). rows: how each went (history.js), hardest first.
export function questionsOf(lesson, rows) {
  const list = [];
  for (const b of arr(lesson && lesson.blocks)) for (const x of b.type === 'board' ? arr(b.cats).flatMap(c => arr(c.tiles)) : [b]) { const s = small(x); if (s) list.push({ id: x.id, s }); }
  if (!rows) return list.slice(0, MAX_DAYS).map(x => x.s);
  const part = id => { const r = rows.find(y => y.id === id); return r ? (r.n ? (+r.ok || 0) / r.n : 1) : null; };
  return list.map(x => ({ ...x, p: part(x.id) })).filter(x => x.p !== null).sort((a, b) => a.p - b.p).slice(0, MAX_DAYS).map(x => x.s);
}
export const saveQuiz = (title, list, at) => db.set(QUIZ, { at, title: clip(title, 80), q: list });

// After a halaqah (called by history.js). Never moves back to an older halaqah, and leaves what the teacher chose later.
export async function quizAfter(lesson, rec) {
  if (!rec || (await db.get('classroom/set/qotd')) === false) return;
  const was = await db.get(QUIZ + '/at');
  if (+was >= rec.at) return;
  const list = questionsOf(lesson, arr(rec.blocks));
  if (list.length) await saveQuiz(rec.title, list, rec.at);
}

const midnight = t => { const d = new Date(t); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
export const listOf = quiz => (quiz ? Object.values(quiz.q || {}) : []).filter(x => x && x.q && arr(x.o).length > 1);
// Today's question: { ...question, n, of }, or null. After the last one they begin again, until the next halaqah.
export function questionOn(quiz, now = Date.now()) {
  const list = listOf(quiz);
  if (!list.length) return null;
  const n = Math.max(0, midnight(now) - midnight(+quiz.at || now)) % list.length;
  return { ...list[n], o: arr(list[n].o), n, of: list.length, title: quiz.title || '' };
}

// The card on "My tasks". pick: the answer tapped today (or null); ticked: it already grew something today.
export function quizCard({ x, pick, ticked, first, choose, grow }) {
  const open = pick == null && !ticked, right = pick === x.c;
  // a true or false question keeps 'True' and 'False' as its answers (small() above): those two are shown in the page's language
  const tf = x.o.length === 2 && x.o[0] === 'True' && x.o[1] === 'False', said = (o, i) => (tf ? (i ? t('False') : t('True')) : o);
  const from = x.title ? t('From “{title}”', { title: '{title}' }).split('{title}') : null;
  return html`<section class="pg-tk qd" aria-label="${t('Question of the day')}" data-key="qotd">
    <h3><span>${t('Question of the day')}</span><small class="${open ? '' : 'ok'}">${open ? t('new today') : ticked ? t('done') : t('answered')}</small></h3>
    <p class="qd-q" dir="auto">${x.q}</p>
    <div class="qd-o">${x.o.map((o, i) => html`<button type="button" class="${open ? '' : i === x.c ? 'ok' : i === pick ? 'no' : 'off'}" ${open ? '' : 'disabled'} data-onclick="${() => choose(i)}">
      <span dir="auto">${said(o, i)}</span>${!open && i === x.c ? icon('check') : !open && i === pick ? icon('x') : ''}</button>`)}</div>
    ${open ? (x.title ? html`<p class="hb-small" dir="auto">${from[0]}${x.title}${from.slice(1).join('')}</p>` : '') : html`<p class="qd-say">${pick == null ? t('You answered this one today.') : right ? t('Right, well remembered!') : t('Not quite. Now you know the answer.')} ${ticked ? t('A new question comes tomorrow.') : ''}</p>`}
    ${!open && !ticked ? html`<button type="button" class="btn primary" data-onclick="${grow}">${first ? t('Plant a tree for it') : t('Water a tree for it')}</button>` : ''}
  </section>`;
}

// For the teacher: what students are asked this week (on "Students' work"), and how to choose another lesson.
export function quizTeacher({ quiz, on, lessons, pick, setPick, use, stop, busy }) {
  const list = listOf(quiz), now = questionOn(quiz), can = Object.values(lessons || {}).map(l => ({ l, n: questionsOf(l).length })).filter(x => x.n).sort((a, b) => (b.l.updatedAt || 0) - (a.l.updatedAt || 0));
  const from = tl('From “{title}”').split('{title}');
  return html`<section class="card hist-card" data-key="quiz"><h2>${icon('board')} ${tl('Question of the day')}</h2>
    ${on ? '' : html`<p class="notice">${tl('This is switched off in Settings, so students do not see it.')}</p>`}
    <p class="fld-h">${tl('Every day students get one question from the last halaqah on “My tasks”. Answering it waters their garden. After each halaqah the questions are filled in by themselves, the hardest first.')}</p>
    ${list.length ? html`<p><b>${from[0]}<span dir="auto">${quiz.title}</span>${from.slice(1).join('')}</b>, ${tln(list.length, '{n} question', '{n} questions')}:</p>
      <ol class="qd-list">${list.map((x, i) => html`<li class="${now && now.n === i ? 'now' : ''}"><span dir="auto">${x.q}</span> <b dir="auto">${arr(x.o)[x.c]}</b>${now && now.n === i ? html` <small>${tl('today')}</small>` : ''}</li>`)}</ol>`
      : html`<p class="quick-empty">${tl('No questions yet. They come after your next halaqah, or choose a lesson now.')}</p>`}
    <div class="hist-acts">${can.length ? html`<select aria-label="${tl('Questions from a lesson')}" data-key="qs-${quiz ? quiz.at : 0}" data-onchange="${e => setPick(e.target.value)}"><option value="">${tl('Use another lesson…')}</option>${can.map(({ l, n }) => html`<option value="${l.id}" ${pick === l.id ? 'selected' : ''}>${l.title || tl('Untitled lesson')} (${n})</option>`)}</select>
      ${pick ? html`<button class="btn sm primary" ${busy ? 'disabled' : ''} data-onclick="${() => use(can.find(x => x.l.id === pick).l)}">${tl('Use its questions')}</button>` : ''}` : ''}
      ${list.length ? html`<button class="btn sm ghost" ${busy ? 'disabled' : ''} data-onclick="${stop}">${icon('x')} ${tl('Remove these questions')}</button>` : ''}</div>
  </section>`;
}
