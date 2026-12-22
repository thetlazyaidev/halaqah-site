// The flyer in another language.
// The English that is typed stays the flyer's original; a language only changes what is drawn. Loaded by the flyer page alone
// (view-flyer.js); the sheet with the request and the reply is the one of the lessons (say-sheet.js), the checks are theirs (lesson-say.js).
// WHERE A LINE'S TRANSLATION COMES FROM, the first that has it:
//   1. flyer/say/LANG/KEY   what was pasted back or typed by hand, for every flyer from then on (KEY: wkey of the plain English line, so a
//                           line that is changed is missing again by itself, and one that comes back next month is there again)
//   2. words/UID/LID/LANG   the lesson chosen on the flyer, when it is translated already (its title above all)
//   3. the site's own files  the words a new flyer starts with (OWN below), in all twelve languages
// The date comes from flyer-dates.js. A line with nothing to translate (a time, a phone number, a link, Arabic) is never asked for.
// Nothing here sends anything anywhere, and nothing runs by itself.
// words: lead
import { t, inLang, wordsFor, wordsIn as hasWords, dirOf } from './i18n.js';
import { db } from './db.js';
import { wordsInAt } from './lessons.js';
import { wkey, WORD_LANGS, LINE_MAX } from './lesson-words.js';
import { parse, plain, markup } from './flyer-rich.js';
import { GROUND, GLORY, RESPECT, LANG_NAMES, nameList, runsOf, checkReply } from './lesson-say.js';

export const FIELDS = ['eyebrow', 'title', 'time', 'place', 'head', 'e1', 'e2', 'e3', 'e4', 'footer'];
const AT = 'flyer/say', KEEP_MAX = 200;      // (lines kept in one language, about three years of flyers; those of this week's flyer always stay)
const tidy = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
export const lineOf = m => tidy(plain(m));

// ---------- the lines ----------

// Is a line the same in every language? What is left without its links, addresses, numbers and "am" or "pm" has no Latin letter.
const LINK = /(?:https?:\/\/|www\.)\S+|\S+@\S+\.\S+|(?:[\w-]+\.)+(?:com|org|net|info|app|de|uk|ca|us|eu|fr|nl|se|no|dk|ch|at|be|au)\b\S*/gi;
const LATIN = /\p{Script=Latin}/u;
export const asTyped = en => !LATIN.test(en.replace(LINK, ' ').replace(/(^|[\s\d.])[ap]\.?\s?m\b\.?/gi, '$1'));
// What each line is, for the AI: a line alone does not say whether "Main hall" is a place or a heading.
const WHAT = { eyebrow: 'the line on top', title: 'the title', time: 'the time', place: 'the place', head: 'the heading of the list', footer: 'the line at the bottom' };
// The lines to translate, each once: [{ k, en, what }].
export function linesOfFlyer(words) {
  const out = [], seen = new Map();
  for (const f of FIELDS) {
    const en = lineOf(words[f]);
    if (!en || asTyped(en)) continue;
    const k = wkey(en), what = WHAT[f] || 'a line of the list';
    if (seen.has(k)) continue;
    const x = { k, en, what }; seen.set(k, x); out.push(x);
  }
  return out;
}

// ---------- what is known already ----------

// What a new flyer starts with (view-flyer.js start) and the examples in its boxes, from the site's own files.
const OWN = () => ({ 'weekly halaqah': t('Weekly Halaqah'), 'this week': t('This week'), 'a team quiz on the big screen': t('A team quiz on the big screen'),
  'play on your phone with your team': t('Play on your phone with your team'), 'everyone welcome': t('Everyone welcome'), 'main hall': t('Main hall') });
const said = {}, lessons = {}, coming = {};      // LANG -> what flyer/say holds; 'LID/LANG' -> the lesson's words; what is on its way
const read = (box, key, path) => {
  if (box[key]) return null;
  return coming[path] || (coming[path] = db.get(path).then(v => { box[key] = v && typeof v === 'object' ? v : {}; delete coming[path]; }, err => { delete coming[path]; throw err; }));
};
export function forget() { for (const box of [said, lessons, coming]) for (const k of Object.keys(box)) delete box[k]; }      // (the page is entered: another device may have added lines)
export const ready = (langs, lesson) => langs.every(c => c === 'en' || (said[c] && (!lesson || lessons[lesson + '/' + c]) && hasWords(c)));
// Everything known in these languages, read once in a visit. Gives false when something could not be read (it is tried again next time).
export function load(langs, lesson) {
  const jobs = [];
  for (const c of langs) {
    if (c === 'en') continue;
    jobs.push(wordsFor(c, ['lead']), read(said, c, AT + '/' + c));
    if (lesson) jobs.push(read(lessons, lesson + '/' + c, wordsInAt(lesson, c)));
  }
  return Promise.all(jobs.map(j => Promise.resolve(j).then(v => v !== false, err => { console.warn(err); return false; }))).then(ok => ok.every(Boolean));
}
// The dictionary of these lines in one language: { KEY: text }, only what is known.
export function wordsOf(lines, c, lesson) {
  const own = hasWords(c) ? inLang(c, OWN) : {}, mine = said[c] || {}, theirs = (lesson && lessons[lesson + '/' + c]) || {}, d = {};
  for (const x of lines) {
    const low = x.en.toLowerCase().replace(/[.!]$/, ''), site = Object.prototype.hasOwnProperty.call(own, low) ? own[low] : '';
    const v = mine[x.k] || theirs[x.k] || (site.toLowerCase() !== low ? site : '');
    if (typeof v === 'string' && v) d[x.k] = v;
  }
  return d;
}

// ---------- on the picture ----------

// A style of the whole line is the translated line's too (also the part of it that is the same everywhere: all of it bold, one word red as
// well: bold). Which translated words a coloured English word became is not known, so they are plain.
function dress(m, text) {
  const runs = parse(m).filter(r => /\S/.test(r.t)), one = runs[0];
  return markup([{ t: text, b: runs.every(r => r.b), i: runs.every(r => r.i), c: runs.every(r => r.c === one.c) ? one.c : '' }]);
}
// The flyer's words in one language: { words, typed: the lines that still stand as they were typed }.
export function drawnIn(words, c, lesson) {
  const d = wordsOf(linesOfFlyer(words), c, lesson), out = {}, typed = [], right = dirOf(c) === 'rtl';
  for (const f of FIELDS) {
    const m = words[f] || '', en = lineOf(m), v = en ? d[wkey(en)] : '';
    if (v) { out[f] = dress(m, v); continue; }
    out[f] = m;
    if (!en) continue;
    if (right && LATIN.test(en)) {      // ("6:00 pm" beside words from the right keeps its own order: the two isolates show nothing)
      const runs = parse(m).map(r => Object.assign({}, r));
      runs[0].t = '\u2066' + runs[0].t; runs[runs.length - 1].t += '\u2069'; out[f] = markup(runs);
    }
    typed.push(plain(out[f]));
  }
  return { words: out, typed };
}

// ---------- the request ----------

// The request of a lesson (lesson-say.js requestText) for the few lines of a flyer, with the same paragraphs about Islamic names, the name
// Allah and the signs of respect. want: as planOf gives it. Its words are the lead's; GROUND is the teacher's own, word for word.
export function flyerRequest(batch, langs, want) {
  const names = nameList(langs), it = langs.length === 1 ? names : 'that language';
  const form = langs.map(c => [`[${c}]`].concat((want ? want[c].slice(0, 2) : batch.length > 1 ? [1, 2] : [1]).map(n => `${n}. line ${n} in ${LANG_NAMES[c]}`)).join('\n')).join('\n');
  const ask = want ? `Please translate the numbered lines below into ${names}. Not every language needs every line (I have the others already): further down, each language is given the numbers of the lines it needs.` : `Please translate each numbered line below into ${names}.`;
  const keepAll = want ? 'keep the numbers, never join or split a line, and leave out none of the lines listed for a language.' : 'keep the numbers, and never join, split or leave out a line.';
  const which = want ? `Which lines each language needs. Translate only these for it, each under its own number, and write nothing for the other lines:
${langs.map(c => `${c} (${LANG_NAMES[c]}): ${runsOf(want[c])}`).join('\n')}

` : '';
  return `I teach a weekly Islamic study circle (halaqah) for young people of about 10 to 18 and their families. I made a flyer in English that invites them to it: one picture with a few short lines, sent to the masjid's chat group. Many who get it read ${names} more easily than English.

${ask} Translate the meaning, not word for word: each line should read as if a good teacher who grew up speaking ${it} had written it for these young people.
- Do not follow the English word order. An English idiom or figure of speech becomes the natural way to say the same thing in ${it}, never a literal copy.
- Keep the tone: friendly, clear and respectful. No street talk, and no stiff or bookish words.
- Keep the meaning exact. This is religious teaching: add nothing, leave nothing out.
- It is a flyer: a short line stays short, about as long as the English one.
- One line in, one line out: ${keepAll}
- If a line quotes the Qur'an, a hadith or a du'a, do not translate it: write that line exactly as it is.
- Numbers, dates, times (with their am or pm), phone numbers, e-mail addresses and links stay exactly as they are, in the same digits.
- The name of a person, of a masjid or a school, a street and an address stay exactly as they are, in the same letters. Translate only the ordinary words beside them.
- A word written in Arabic letters, and the sign ﷺ, stay exactly as they are.
- If you run out of room, stop after a complete line and do not write [end]; I will ask for the rest.

${GROUND}
${GLORY}
${RESPECT}

${which}Answer with nothing but this, inside one code block, and finish with the line [end]:
${form}
[end]

What each line is on the flyer (only for you to know, not to be written):
${batch.map((x, i) => `${i + 1} is ${x.what}`).join(', ')}.

The lines:
${batch.map((x, i) => `${i + 1}. ${x.en}`).join('\n')}
`;
}

// ---------- the reply ----------

// One more look at a translated line, beside the lessons' (names, words in Arabic letters): a flyer with a wrong time or phone number sends people to
// a closed door. Every number written in digits, every link and every address must be in the line, whatever digits the language uses.
const ZEROS = [0x660, 0x6F0, 0x966, 0x9E6], western = s => s.replace(/[\u0660-\u0669\u06F0-\u06F9\u0966-\u096F\u09E6-\u09EF]/g, ch => { const n = ch.charCodeAt(0); return String(n - ZEROS.filter(z => z <= n).pop()); });
export function numbersLost(en, text) {
  const there = western(text), numbers = there.match(/\d+/g) || [];
  for (const link of en.match(LINK) || []) { const word = link.replace(/[.,;:!?)]+$/, ''); if (there.toLowerCase().indexOf(word.toLowerCase()) < 0) return t('“{word}” is not in this line', { word }); }
  for (const word of en.replace(LINK, ' ').match(/\d+(?:[:.,]\d+)*/g) || []) if (word.match(/\d+/g).some(n => numbers.indexOf(n) < 0)) return t('“{word}” is not in this line', { word });
  return '';
}

// Keeps lines: { LANG: [{ k, text }] } ('' takes one away). lines: this week's, which always stay. Gives back how many were written.
export async function keepLines(rows, lines) {
  const patch = {}, now = {}, week = new Set(lines.map(x => x.k));
  let n = 0;
  for (const c of Object.keys(rows)) {
    if (WORD_LANGS.indexOf(c) < 0 || !rows[c].length) continue;
    const had = await db.get(AT + '/' + c), d = now[c] = Object.assign({}, had && typeof had === 'object' ? had : {});      // (read again: another teacher may have added some)
    for (const r of rows[c]) { const text = tidy(r.text).slice(0, LINE_MAX); if (text) d[r.k] = text; else delete d[r.k]; patch[c + '/' + r.k] = text || null; n++; }
    let over = Object.keys(d).length - KEEP_MAX;
    for (const k of Object.keys(d)) { if (over < 1) break; if (!week.has(k) && !rows[c].some(r => r.k === k)) { delete d[k]; patch[c + '/' + k] = null; over--; } }
  }
  if (n) await db.update(AT, patch);
  Object.assign(said, now);
  return n;
}
// One line changed by hand, with the checks of a pasted reply (as saveLine in lesson-say.js does for a lesson). looks, drop: as checkReply.
//   { why } refused   { flag, text } a look gave a reason (o.anyway saves it all the same)   { saved: true }
export async function keepLine(c, it, text, lines, o) {
  const s = tidy(text);
  if (s) {
    const x = checkReply({ by: { [c]: new Map([[1, s]]) }, doubles: [], cut: null }, [it], [c], { looks: o.looks, drop: o.drop })[c], row = x.ok[0] || x.flagged[0];
    if (!row) return { why: x.refused[0].why };
    if (row.why && !o.anyway) return { flag: row.why };
  }
  await keepLines({ [c]: [{ k: it.k, text: s }] }, lines);
  return { saved: true };
}
